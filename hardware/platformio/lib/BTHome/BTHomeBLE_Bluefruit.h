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

 private:
  bool UpdateLegacy(const uint8_t* serviceData, uint16_t len,
                     uint16_t interval625Us);
  bool UpdateExtended(const uint8_t* serviceData, uint16_t len,
                       uint16_t interval625Us);

  uint8_t _extAdvHandle = BLE_GAP_ADV_SET_HANDLE_NOT_SET;
};
