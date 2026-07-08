#pragma once
#include <stdint.h>

/// Bare-I2C driver for the Sensirion SHT4x temperature/humidity sensor
/// (no vendor library dependency — mirrors the original bare-metal sketch
/// code, just wrapped as a class).
class Sht4xSensor {
 public:
  /// Probes the sensor at its fixed I2C address. Returns false if absent.
  bool Begin();

  /// Reads temperature (degC) and humidity (%RH). Returns false (and leaves
  /// the outputs untouched) if the read or its CRC check failed.
  bool TryRead(float& temperature, float& humidity) const;

 private:
  static constexpr uint8_t Address = 0x44;
  static constexpr uint8_t MeasureHighPrecisionCommand = 0xFD;

  static uint8_t Crc8(const uint8_t* data, uint8_t len);
};
