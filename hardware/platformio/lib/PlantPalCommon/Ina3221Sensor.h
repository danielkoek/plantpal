#pragma once
#include <stdint.h>

/// Bare-I2C driver for the INA3221 3-channel current/voltage monitor
/// (no vendor library dependency — mirrors the original bare-metal sketch
/// code, just wrapped as a class). One instance per physical chip; pass the
/// channel (0-2) you want to each read.
class Ina3221Sensor {
 public:
  explicit Ina3221Sensor(uint8_t i2cAddress = DefaultAddress) : _address(i2cAddress) {}

  /// Resets the chip and enables continuous bus+shunt conversion on all three
  /// channels. Returns false if the chip did not acknowledge.
  bool Begin();

  /// Bus voltage on `channel` (0-2), in volts.
  float ReadBusVoltage(uint8_t channel) const;

  /// Load current on `channel` (0-2), in milliamps.
  float ReadCurrentMilliAmps(uint8_t channel) const;

  static constexpr uint8_t DefaultAddress = 0x40;

 private:
  bool Write16(uint8_t reg, uint16_t value) const;
  bool Read16(uint8_t reg, uint16_t& value) const;

  static constexpr uint8_t ConfigRegister = 0x00;
  static constexpr float ShuntResistanceOhms = 0.1f;

  uint8_t _address;
};
