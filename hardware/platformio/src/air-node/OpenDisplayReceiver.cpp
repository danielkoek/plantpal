#include "OpenDisplayReceiver.h"

#include <string.h>

#include "Log.h"
#include "OpenDisplayConfig.h"

using OpenDisplay::Echo;
using OpenDisplay::PartialError;
using OpenDisplay::Status;

void OpenDisplayReceiver::Loop() {
  if (_link.TakeDisconnected()) Abort();

  OpenDisplayFrame frame;
  while (_link.TryReceive(frame)) {
    Handle(frame);
  }
}

void OpenDisplayReceiver::Handle(const OpenDisplayFrame& frame) {
  if (frame.Length < 2) return;

  const uint16_t opcode = (static_cast<uint16_t>(frame.Data[0]) << 8) | frame.Data[1];
  const uint8_t* payload = frame.Data + 2;
  const uint16_t length = frame.Length - 2;

  switch (static_cast<OpenDisplay::Command>(opcode)) {
    case OpenDisplay::Command::ConfigRead:
      HandleConfigRead();
      break;
    case OpenDisplay::Command::FirmwareVersion:
      HandleFirmwareVersion();
      break;
    case OpenDisplay::Command::ReadManufacturerData:
      HandleReadManufacturerData();
      break;
    case OpenDisplay::Command::DirectWriteStart:
      HandleDirectWriteStart(payload, length);
      break;
    case OpenDisplay::Command::DirectWriteData:
      HandleDirectWriteData(payload, length);
      break;
    case OpenDisplay::Command::DirectWriteEnd:
      HandleDirectWriteEnd(payload, length);
      break;
    case OpenDisplay::Command::PartialWriteStart:
      HandlePartialWriteStart(payload, length);
      break;
    default:
      Log::Warn("OpenDisplay: unsupported command 0x" + String(opcode, HEX));
      Reply(Status::Nack, static_cast<Echo>(opcode & 0xFF));
      break;
  }
}

void OpenDisplayReceiver::HandleConfigRead() {
  uint8_t config[OpenDisplayConfig::MaxConfigSize];
  const size_t total = OpenDisplayConfig::BuildConfig(config, sizeof(config));
  if (total == 0) {
    Reply(Status::Nack, Echo::ConfigRead);
    return;
  }

  // Reply format: [chunk number:2 LE]([total length:2 LE] on chunk 0)[config bytes].
  uint8_t chunk[ConfigChunkBytes];
  size_t offset = 0;
  uint16_t chunkNumber = 0;
  while (offset < total) {
    uint16_t used = 0;
    chunk[used++] = static_cast<uint8_t>(chunkNumber & 0xFF);
    chunk[used++] = static_cast<uint8_t>(chunkNumber >> 8);
    if (chunkNumber == 0) {
      chunk[used++] = static_cast<uint8_t>(total & 0xFF);
      chunk[used++] = static_cast<uint8_t>(total >> 8);
    }
    const size_t room = ConfigChunkBytes - 2 - used;  // 2 = status + echo
    const size_t count = (total - offset < room) ? (total - offset) : room;
    memcpy(chunk + used, config + offset, count);
    Reply(Status::Ack, Echo::ConfigRead, chunk, static_cast<uint16_t>(used + count));
    offset += count;
    chunkNumber++;
  }
}

void OpenDisplayReceiver::HandleFirmwareVersion() {
  const char* tag = OpenDisplayConfig::FirmwareTag;
  const uint8_t tagLength = static_cast<uint8_t>(strlen(tag));

  // [major][minor][tag length][tag][patch]
  uint8_t data[4 + 16];
  uint8_t used = 0;
  data[used++] = OpenDisplayConfig::FirmwareMajor;
  data[used++] = OpenDisplayConfig::FirmwareMinor;
  data[used++] = tagLength;
  memcpy(data + used, tag, tagLength);
  used += tagLength;
  data[used++] = OpenDisplayConfig::FirmwarePatch;
  Reply(Status::Ack, Echo::FirmwareVersion, data, used);
}

void OpenDisplayReceiver::HandleReadManufacturerData() {
  uint8_t advertisement[OpenDisplayConfig::AdvertisementSize];
  OpenDisplayConfig::BuildAdvertisement(advertisement);
  Reply(Status::Ack, Echo::ReadManufacturerData, advertisement, sizeof(advertisement));
}

void OpenDisplayReceiver::HandleDirectWriteStart(const uint8_t*, uint16_t length) {
  Abort();

  // A payload means the client compressed the image; we only advertise raw.
  if (length >= 4) {
    Log::Warn("OpenDisplay: compressed upload not supported");
    Reply(Status::Nack, Echo::DirectWriteStart);
    return;
  }

  _session = Session::FullFrame;
  _bytesReceived = 0;
  _expectedBytes = _display.FrameBytes();
  Reply(Status::Ack, Echo::DirectWriteStart);
}

void OpenDisplayReceiver::HandleDirectWriteData(const uint8_t* payload, uint16_t length) {
  if (length == 0) return;

  if (_session == Session::Partial) {
    if (!ConsumePartialBytes(payload, length)) {
      const uint8_t reason[] = {static_cast<uint8_t>(PartialError::BadStream), 0x00};
      Reply(Status::Nack, Echo::DirectWriteData, reason, sizeof(reason));
      Abort();
      return;
    }
    Reply(Status::Ack, Echo::DirectWriteData);
    return;
  }

  if (_session != Session::FullFrame) return;

  const uint32_t remaining = _expectedBytes - _bytesReceived;
  const uint32_t count = (length < remaining) ? length : remaining;
  _display.WriteBytes(_bytesReceived, payload, count);
  _bytesReceived += count;
  Reply(Status::Ack, Echo::DirectWriteData);
}

void OpenDisplayReceiver::HandleDirectWriteEnd(const uint8_t* payload, uint16_t length) {
  if (_session == Session::FullFrame) {
    FinishFullFrame(payload, length);
  } else if (_session == Session::Partial) {
    FinishPartial();
  }
}

void OpenDisplayReceiver::FinishFullFrame(const uint8_t* payload, uint16_t length) {
  if (_bytesReceived != _expectedBytes) {
    Log::Warn("OpenDisplay: full frame incomplete (" + String(_bytesReceived) + "/" +
              String(_expectedBytes) + ")");
    Reply(Status::Nack, Echo::DirectWriteEnd);
    Abort();
    return;
  }

  // END payload: [refresh mode][new etag:4 big-endian]? (etag is optional)
  const bool fast = length >= 1 && payload[0] == static_cast<uint8_t>(OpenDisplay::RefreshMode::Fast);
  const uint32_t etag = (length >= 5) ? ReadBigEndian32(payload + 1) : 0;

  Reply(Status::Ack, Echo::DirectWriteEnd);
  if (fast) {
    _display.RefreshRect(0, 0, _display.Width(), _display.Height());
  } else {
    _display.RefreshFull();
  }

  _displayedEtag = etag;
  _session = Session::None;
  Reply(Status::Ack, Echo::RefreshSuccess);
}

void OpenDisplayReceiver::HandlePartialWriteStart(const uint8_t* payload, uint16_t length) {
  Abort();

  // [flags:1][old etag:4][new etag:4][x:2][y:2][width:2][height:2], all big-endian.
  if (length < PartialHeaderBytes) {
    RejectPartial(PartialError::BadStream);
    return;
  }

  const uint8_t flags = payload[0];
  const uint32_t oldEtag = ReadBigEndian32(payload + 1);
  const uint32_t newEtag = ReadBigEndian32(payload + 5);
  Rect rect;
  rect.X = ReadBigEndian16(payload + 9);
  rect.Y = ReadBigEndian16(payload + 11);
  rect.Width = ReadBigEndian16(payload + 13);
  rect.Height = ReadBigEndian16(payload + 15);

  if (flags != 0) {  // bit 0 would mean a compressed stream
    RejectPartial(PartialError::UnsupportedFlags);
    return;
  }
  if (oldEtag == 0 || oldEtag != _displayedEtag || newEtag == 0) {
    RejectPartial(PartialError::EtagMismatch);
    return;
  }
  const uint32_t right = static_cast<uint32_t>(rect.X) + rect.Width;
  const uint32_t bottom = static_cast<uint32_t>(rect.Y) + rect.Height;
  if (rect.Width == 0 || rect.Height == 0 || right > _display.Width() ||
      bottom > _display.Height()) {
    RejectPartial(PartialError::RectOutOfBounds);
    return;
  }
  if ((rect.X & 7) != 0 || (rect.Width & 7) != 0) {
    RejectPartial(PartialError::RectNotAligned);
    return;
  }

  _session = Session::Partial;
  _rect = rect;
  _newEtag = newEtag;
  _planeBytes = static_cast<uint32_t>(rect.Width / 8) * rect.Height;
  _expectedBytes = _planeBytes * 2;
  _bytesReceived = 0;

  if (length > PartialHeaderBytes &&
      !ConsumePartialBytes(payload + PartialHeaderBytes, length - PartialHeaderBytes)) {
    RejectPartial(PartialError::BadStream);
    return;
  }
  Reply(Status::Ack, Echo::PartialWriteStart);
}

bool OpenDisplayReceiver::ConsumePartialBytes(const uint8_t* data, uint32_t length) {
  if (length > _expectedBytes - _bytesReceived) return false;

  const uint16_t rowBytes = _rect.Width / 8;
  uint32_t consumed = 0;
  while (consumed < length) {
    const uint32_t position = _bytesReceived + consumed;

    // First plane: the old rectangle. Skipped, the frame buffer already has it.
    if (position < _planeBytes) {
      const uint32_t skip = _planeBytes - position;
      consumed += (skip < length - consumed) ? skip : (length - consumed);
      continue;
    }

    // Second plane: the new rectangle, row after row.
    const uint32_t offset = position - _planeBytes;
    const uint16_t row = static_cast<uint16_t>(offset / rowBytes);
    const uint16_t column = static_cast<uint16_t>(offset % rowBytes);
    const uint32_t room = rowBytes - column;
    const uint32_t count = (room < length - consumed) ? room : (length - consumed);
    _display.WriteRectRow(_rect.X + column * 8, _rect.Y + row, data + consumed,
                          static_cast<uint16_t>(count));
    consumed += count;
  }
  _bytesReceived += length;
  return true;
}

void OpenDisplayReceiver::FinishPartial() {
  if (_bytesReceived != _expectedBytes) {
    Log::Warn("OpenDisplay: partial update incomplete");
    const uint8_t reason[] = {static_cast<uint8_t>(PartialError::BadStream), 0x00};
    Reply(Status::Nack, Echo::DirectWriteEnd, reason, sizeof(reason));
    Abort();
    return;
  }

  Reply(Status::Ack, Echo::DirectWriteEnd);
  _display.RefreshRect(_rect.X, _rect.Y, _rect.Width, _rect.Height);

  _displayedEtag = _newEtag;
  _session = Session::None;
  Reply(Status::Ack, Echo::RefreshSuccess);
}

void OpenDisplayReceiver::Abort() {
  // A half-written transfer leaves the frame buffer out of step with the panel,
  // so forget the etag: the client must then start over with a full frame.
  if (_session != Session::None) _displayedEtag = 0;
  _session = Session::None;
  _bytesReceived = 0;
}

void OpenDisplayReceiver::RejectPartial(PartialError error) {
  const uint8_t reason[] = {static_cast<uint8_t>(error), 0x00};
  Reply(Status::Nack, Echo::PartialWriteStart, reason, sizeof(reason));
  _session = Session::None;
  _displayedEtag = 0;
}

void OpenDisplayReceiver::Reply(Status status, Echo echo, const uint8_t* data,
                                uint16_t length) {
  uint8_t frame[ConfigChunkBytes + 2];
  if (length > ConfigChunkBytes) length = ConfigChunkBytes;
  frame[0] = static_cast<uint8_t>(status);
  frame[1] = static_cast<uint8_t>(echo);
  if (length > 0) memcpy(frame + 2, data, length);
  _link.Notify(frame, static_cast<uint16_t>(length + 2));
}

uint32_t OpenDisplayReceiver::ReadBigEndian32(const uint8_t* data) {
  return (static_cast<uint32_t>(data[0]) << 24) | (static_cast<uint32_t>(data[1]) << 16) |
         (static_cast<uint32_t>(data[2]) << 8) | data[3];
}

uint16_t OpenDisplayReceiver::ReadBigEndian16(const uint8_t* data) {
  return static_cast<uint16_t>((data[0] << 8) | data[1]);
}
