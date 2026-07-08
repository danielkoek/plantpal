#pragma once
#include <Arduino.h>

/// Reads LiPo battery voltage off a resistor-divider into an ADC pin
/// (nRF52 XIAO's VBAT sense: 2x 220k divider, 3.0V ADC reference).
class BatteryGauge {
 public:
  explicit BatteryGauge(uint8_t adcPin) : _pin(adcPin) {}

  void Begin() {
    analogReference(AR_INTERNAL_3_0);  // 3.0V reference (default is 3.6V)
    analogReadResolution(12);
  }

  float ReadMillivolts() const {
    const float raw = analogRead(_pin);
    // 2x 220k divider, 3.0V ADC range, 12-bit resolution => 3000mV/4096 * 2.
    return raw * (2.0f * 0.73242188f);
  }

  static uint8_t ToPercent(float millivolts) {
    if (millivolts < 3300.0f) {
      return 0;
    }
    if (millivolts < 3600.0f) {
      return static_cast<uint8_t>((millivolts - 3300.0f) / 30.0f);
    }
    return static_cast<uint8_t>(10.0f + (millivolts - 3600.0f) * 0.15f);
  }

 private:
  uint8_t _pin;
};
