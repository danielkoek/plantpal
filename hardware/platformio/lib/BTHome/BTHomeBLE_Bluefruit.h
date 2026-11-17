#pragma once

#include <bluefruit.h>

#include "BTHomeBLE.h"

/// nRF52 BLE backend, built on Adafruit's Bluefruit library. Advertises via
/// the normal Bluefruit API when the payload fits legacy limits, and drops
/// straight to the SoftDevice for extended (BLE 5.0+) advertising when it
/// doesn't.
class BTHomeBLE_Bluefruit : public BTHomeBLE {
 public:
  bool Init(const char* deviceName, int8_t txPower = 0) override;
  bool UpdateAdvertising(const uint8_t* serviceData, uint16_t len,
                          uint16_t interval625Us = 160) override;
  bool SupportsExtended() override { return true; }
  bool GetAddress(uint8_t addr[6]) override;
  void SetManufacturerData(const uint8_t* data, uint8_t len) override;

 private:
  bool UpdateLegacy(const uint8_t* serviceData, uint16_t len,
                     uint16_t interval625Us);
  bool UpdateExtended(const uint8_t* serviceData, uint16_t len,
                       uint16_t interval625Us);

  static constexpr uint16_t MaxAttMtu = 247;  // SoftDevice cap (244 payload)
  static constexpr uint8_t MaxManufacturerDataLen = 24;
  uint8_t _manufacturerData[MaxManufacturerDataLen] = {};
  uint8_t _manufacturerDataLen = 0;

  uint8_t _extAdvHandle = BLE_GAP_ADV_SET_HANDLE_NOT_SET;
};
