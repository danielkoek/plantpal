#pragma once

#include <stdint.h>

/// Max measurement payload size for legacy (BLE 4.x) advertising.
/// 31 - 3(flags) - 2(AD hdr) - 2(UUID) - 1(encrypt) = 23 bytes.
constexpr uint16_t BthomeLegacyMaxLen = 23;

/// Max measurement payload size for extended (BLE 5.0+) advertising.
/// 255 - 2(AD hdr) - 2(UUID) - 1(encrypt) - 2(safety) = 248 bytes.
constexpr uint16_t BthomeExtendedMaxLen = 248;

/// Abstract BLE radio backend for BTHome advertising. Implement this to add
/// support for a new BLE platform (see `BTHomeBLE_Bluefruit` for the nRF52
/// implementation).
class BTHomeBLE {
 public:
  virtual ~BTHomeBLE() {}

  /// Initializes the BLE stack under `deviceName`.
  /// txPower values (dBm): -40, -20, -16, -12, -8, -4, 0, +2, +3, +4, +5, +6, +7, +8
  virtual bool Init(const char* deviceName, int8_t txPower = 0) = 0;

  /// Updates the advertising payload and (re)starts advertising.
  /// `serviceData` is the raw BTHome service data:
  /// [UUID16_lo, UUID16_hi, device_info, measurements...].
  /// `interval625Us` is the advertising interval in units of 0.625 ms
  /// (default 160 = 100 ms).
  virtual bool UpdateAdvertising(const uint8_t* serviceData, uint16_t len,
                                  uint16_t interval625Us = 160) = 0;

  /// True if this backend supports extended advertising (BLE 5.0+).
  virtual bool SupportsExtended() { return false; }

  /// Optional manufacturer-specific data (AD type 0xFF) appended to extended
  /// adverts, e.g. so another app can recognise the device. `data` starts with
  /// the 2-byte little-endian company id. Pass len 0 to clear. Backends that
  /// cannot carry it ignore the call.
  virtual void SetManufacturerData(const uint8_t* data, uint8_t len) {}

  /// Writes the BLE MAC address (MSB first) to `addr`. Returns false if
  /// unavailable.
  virtual bool GetAddress(uint8_t addr[6]) { return false; }
};
