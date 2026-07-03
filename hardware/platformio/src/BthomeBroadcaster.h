#pragma once
#include <BTHome.h>

#include "AirReading.h"

/// Broadcasts an AirReading as a BTHome v2 advertisement.
///
/// Constructed in extended-advertising mode so the full payload fits one advert
/// (the BTHome lib routes to raw-SoftDevice extended adv automatically when the
/// service data exceeds the 26-byte legacy budget).
///
/// Only BTHome-native object IDs are broadcast here (temp, humidity, CO2, PM2.5,
/// PM10) so Home Assistant parses them for free. VOC/NOx indices and PM1/PM4
/// have no native BTHome object — carry those over the (future) GATT/text
/// channel to the C# app. See the TODO in Broadcast().
class BthomeBroadcaster {
 public:
  /// Starts BLE advertising under `deviceName`. Returns false if BLE init failed.
  bool Begin(const char* deviceName, int8_t txPower = 4);

  /// Publishes one packet. Always includes an incrementing packet id so the node
  /// stays visible (a heartbeat) even when `reading.IsValid` is false.
  void Broadcast(const AirReading& reading);

 private:
  BTHome _bthome{true};  // true => extended advertising
  bool _started = false;
  uint8_t _packetId = 0;
};
