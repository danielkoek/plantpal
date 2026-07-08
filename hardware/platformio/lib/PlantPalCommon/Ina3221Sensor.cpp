#include "Ina3221Sensor.h"

#include <Arduino.h>
#include <Wire.h>

bool Ina3221Sensor::Write16(uint8_t reg, uint16_t value) const {
  Wire.beginTransmission(_address);
  Wire.write(reg);
  Wire.write((value >> 8) & 0xFF);
  Wire.write(value & 0xFF);
  return Wire.endTransmission() == 0;
}

bool Ina3221Sensor::Read16(uint8_t reg, uint16_t& value) const {
  Wire.beginTransmission(_address);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(_address, (uint8_t)2) != 2) return false;
  value = (Wire.read() << 8) | Wire.read();
  return true;
}

bool Ina3221Sensor::Begin() {
  if (!Write16(ConfigRegister, 0x8000)) return false;  // reset
  delay(1);
  // Enable all 3 channels | 1 sample avg | 8.244ms bus conv | 8.244ms shunt
  // conv | continuous shunt+bus
  const uint16_t config = 0b0111000111111111;
  return Write16(ConfigRegister, config);
}

float Ina3221Sensor::ReadBusVoltage(uint8_t channel) const {
  uint16_t raw;
  if (!Read16(0x02 + channel * 2, raw)) return 0.0f;
  return (int16_t)raw / 1000.0f;
}

float Ina3221Sensor::ReadCurrentMilliAmps(uint8_t channel) const {
  uint16_t raw;
  if (!Read16(0x01 + channel * 2, raw)) return 0.0f;
  const float shuntVoltageMv = (int16_t)raw * 40.0f / 8.0f / 1000.0f;
  return shuntVoltageMv / ShuntResistanceOhms;
}
