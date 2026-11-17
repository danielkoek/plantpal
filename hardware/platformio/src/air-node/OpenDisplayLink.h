#pragma once
#include <bluefruit.h>

#include "OpenDisplayProtocol.h"

/// One raw frame written by the client, copied out of the BLE callback.
struct OpenDisplayFrame {
  uint8_t Data[OpenDisplay::MaxFrameLength];
  uint16_t Length = 0;
};

/// BLE transport of the OpenDisplay protocol: the GATT service the client
/// writes commands to and receives replies from.
///
/// Writes arrive on the SoftDevice callback task, but handling one can mean a
/// multi-second panel refresh. So the callback only queues the frame and the
/// main loop drains the queue (see OpenDisplayReceiver).
class OpenDisplayLink {
 public:
  /// Registers the service. Call after the BLE stack is up (BthomeBroadcaster::Begin).
  bool Begin();

  bool IsConnected() const { return Bluefruit.connected(); }

  /// Pops the oldest queued frame. Returns false when the queue is empty.
  bool TryReceive(OpenDisplayFrame& out);

  /// True once after each disconnect, so callers can drop half-finished transfers.
  bool TakeDisconnected();

  /// Sends a reply/notification to the client. Retries briefly when the
  /// SoftDevice notify queue is full.
  bool Notify(const uint8_t* data, uint16_t length);

 private:
  static void OnWrite(uint16_t connectionHandle, BLECharacteristic* characteristic,
                      uint8_t* data, uint16_t length);
  static void OnDisconnect(uint16_t connectionHandle, uint8_t reason);

  void Enqueue(const uint8_t* data, uint16_t length);

  static constexpr uint8_t QueueCapacity = 4;
  static constexpr uint8_t NotifyAttempts = 20;
  static constexpr uint8_t NotifyRetryDelayMs = 5;

  static OpenDisplayLink* _instance;  // BLE callbacks are plain functions

  BLEService _service{"2446"};
  BLECharacteristic _characteristic{"2446"};

  // Single producer (BLE task) / single consumer (loop): head and tail are only
  // written by their own side.
  OpenDisplayFrame _queue[QueueCapacity];
  volatile uint8_t _head = 0;
  volatile uint8_t _tail = 0;
  volatile bool _disconnected = false;
};
