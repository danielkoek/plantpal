#pragma once
#include "EpaperDisplay.h"
#include "OpenDisplayLink.h"

/// The device side of the OpenDisplay protocol: turns client commands into
/// frame-buffer writes and panel refreshes. Home Assistant (the OpenDisplay
/// integration) is the intended client.
///
/// Supported: config/version/advert reads, full-frame upload (0x70-0x72) and
/// rectangle upload (0x76). Not supported: compression, the pipe (0x80)
/// transfer, encryption, LEDs, buzzer. Unknown commands get a NACK.
///
/// Refreshes block for seconds. That is fine: the BLE stack runs on its own
/// task, and the link queues frames until Loop() gets back to them.
class OpenDisplayReceiver {
 public:
  OpenDisplayReceiver(OpenDisplayLink& link, EpaperDisplay& display)
      : _link(link), _display(display) {}

  /// Handles every queued frame. Call often from the main loop.
  void Loop();

 private:
  enum class Session { None, FullFrame, Partial };

  struct Rect {
    uint16_t X = 0;
    uint16_t Y = 0;
    uint16_t Width = 0;
    uint16_t Height = 0;
  };

  void Handle(const OpenDisplayFrame& frame);
  void HandleConfigRead();
  void HandleFirmwareVersion();
  void HandleReadManufacturerData();
  void HandleDirectWriteStart(const uint8_t* payload, uint16_t length);
  void HandleDirectWriteData(const uint8_t* payload, uint16_t length);
  void HandleDirectWriteEnd(const uint8_t* payload, uint16_t length);
  void HandlePartialWriteStart(const uint8_t* payload, uint16_t length);

  bool ConsumePartialBytes(const uint8_t* data, uint32_t length);
  void FinishFullFrame(const uint8_t* payload, uint16_t length);
  void FinishPartial();
  void Abort();

  void Reply(OpenDisplay::Status status, OpenDisplay::Echo echo,
             const uint8_t* data = nullptr, uint16_t length = 0);
  void RejectPartial(OpenDisplay::PartialError error);

  static uint32_t ReadBigEndian32(const uint8_t* data);
  static uint16_t ReadBigEndian16(const uint8_t* data);

  // The client sends config in chunks of at most this many response bytes.
  static constexpr uint16_t ConfigChunkBytes = 100;
  // A partial stream is the old rectangle followed by the new one; only the
  // new one matters here because the frame buffer already holds the old image.
  static constexpr uint8_t PartialHeaderBytes = 17;

  OpenDisplayLink& _link;
  EpaperDisplay& _display;

  Session _session = Session::None;
  uint32_t _bytesReceived = 0;
  uint32_t _expectedBytes = 0;

  Rect _rect;
  uint32_t _planeBytes = 0;
  uint32_t _newEtag = 0;

  // Identifies the image on the panel. A client may only send a partial update
  // when its idea of "what is shown" matches; 0 means unknown.
  uint32_t _displayedEtag = 0;
};
