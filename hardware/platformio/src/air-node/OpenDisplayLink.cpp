#include "OpenDisplayLink.h"

#include <string.h>

#include "Log.h"

OpenDisplayLink* OpenDisplayLink::_instance = nullptr;

bool OpenDisplayLink::Begin() {
  _instance = this;

  if (_service.begin() != NRF_SUCCESS) {
    Log::Error("OpenDisplay: GATT service failed to start");
    return false;
  }

  _characteristic.setProperties(CHR_PROPS_WRITE | CHR_PROPS_WRITE_WO_RESP | CHR_PROPS_NOTIFY);
  _characteristic.setPermission(SECMODE_OPEN, SECMODE_OPEN);
  _characteristic.setMaxLen(OpenDisplay::MaxFrameLength);
  _characteristic.setWriteCallback(OnWrite);
  if (_characteristic.begin() != NRF_SUCCESS) {
    Log::Error("OpenDisplay: GATT characteristic failed to start");
    return false;
  }

  Bluefruit.Periph.setDisconnectCallback(OnDisconnect);
  Log::Info("OpenDisplay: GATT service ready");
  return true;
}

bool OpenDisplayLink::TryReceive(OpenDisplayFrame& out) {
  if (_tail == _head) return false;
  out = _queue[_tail];
  _tail = (_tail + 1) % QueueCapacity;
  return true;
}

bool OpenDisplayLink::TakeDisconnected() {
  if (!_disconnected) return false;
  _disconnected = false;
  return true;
}

bool OpenDisplayLink::Notify(const uint8_t* data, uint16_t length) {
  for (uint8_t attempt = 0; attempt < NotifyAttempts; attempt++) {
    if (!Bluefruit.connected() || !_characteristic.notifyEnabled()) return false;
    if (_characteristic.notify(data, length)) return true;
    delay(NotifyRetryDelayMs);
  }
  Log::Warn("OpenDisplay: notify dropped, queue stayed full");
  return false;
}

void OpenDisplayLink::OnWrite(uint16_t, BLECharacteristic*, uint8_t* data, uint16_t length) {
  if (_instance != nullptr) _instance->Enqueue(data, length);
}

void OpenDisplayLink::OnDisconnect(uint16_t, uint8_t) {
  if (_instance != nullptr) _instance->_disconnected = true;
}

void OpenDisplayLink::Enqueue(const uint8_t* data, uint16_t length) {
  const uint8_t next = (_head + 1) % QueueCapacity;
  if (next == _tail || length == 0 || length > OpenDisplay::MaxFrameLength) {
    return;  // queue full: the client waits for an ack per chunk, so this is a bug on its side
  }
  memcpy(_queue[_head].Data, data, length);
  _queue[_head].Length = length;
  _head = next;
}
