#pragma once

#include <stdint.h>

#include "BTHomeBLE.h"
#include "BTHomeBLE_Bluefruit.h"
#include "BthomeIds.h"

constexpr uint8_t BthomeBindKeyLen = 16;
constexpr uint8_t BthomeNonceLen = 13;
constexpr uint16_t BthomeUuid16Service = 0xFCD2;
constexpr uint8_t BthomeNoEncrypt = 0x40;

/// Builds and sends BTHome v2 advertising packets. Callers add one or more
/// measurements via `AddMeasurement`/`AddMeasurementState`, then call
/// `SendPacket()` to advertise them; the buffer auto-flushes (and a caller
/// gets a warning in the log) if it fills up before that.
///
/// Construct with `useExtended = true` to advertise via raw SoftDevice
/// extended advertising, which fits much larger payloads (~248 bytes) than
/// legacy BLE 4.x advertising (~23 bytes) allows.
class BTHome {
 public:
  explicit BTHome(bool useExtended = false);
  BTHome(BTHomeBLE& backend, bool useExtended = false);

  /// Starts BLE advertising under `deviceName`.
  void Begin(const char* deviceName, int8_t txPower = 0);

  /// Advertises whatever measurements have been added since the last
  /// `SendPacket()`/`ResetMeasurement()`, then clears the buffer. Returns
  /// false if there was nothing to send or advertising failed to start.
  bool SendPacket();

  /// Clears the measurement buffer without sending it.
  void ResetMeasurement();

  void AddMeasurementState(BthomeId id, uint8_t state, uint8_t steps = 0);
  void AddMeasurement(BthomeId id, uint64_t value);
  void AddMeasurement(BthomeId id, float value);
  /// Adds raw TEXT/RAW object data.
  void AddMeasurement(BthomeId id, const uint8_t* value, uint8_t size);

  BTHomeBLE* Backend() { return _ble; }
  bool IsExtended() const { return _extended; }
  uint16_t MaxMeasurementLen() const {
    return _extended ? BthomeExtendedMaxLen : BthomeLegacyMaxLen;
  }

 private:
  bool StartAdvertising();
  uint8_t GetByteCount(BthomeId id) const;
  uint16_t GetScaleFactor(BthomeId id) const;
  void SortSensorData();

  /// Flushes (sends + clears) the buffer if `bytesNeeded` more bytes wouldn't
  /// fit, so every Add* overload gets the same "auto-flush and warn" behaviour
  /// from one place.
  void FlushIfWouldOverflow(uint16_t bytesNeeded);

  BTHomeBLE* _ble;
  bool _extended;
  uint16_t _sensorDataIdx;
  uint8_t _sensorData[BthomeExtendedMaxLen];
  bool _sortEnabled;
  BthomeId _lastObjectId;
};
