#pragma once
#include <Wire.h>

// ---- INA3221 bare I2C (addr 0x40) ----
#define INA3221_ADDR 0x40
#define INA3221_REG_CONFIG 0x00
#define INA3221_SHUNT_RESISTANCE 0.1f  // 0.1 Ohm shunt

static bool ina3221_write16(uint8_t reg, uint16_t value) {
  Wire.beginTransmission(INA3221_ADDR);
  Wire.write(reg);
  Wire.write((value >> 8) & 0xFF);
  Wire.write(value & 0xFF);
  return Wire.endTransmission() == 0;
}

static bool ina3221_read16(uint8_t reg, uint16_t *value) {
  Wire.beginTransmission(INA3221_ADDR);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((uint8_t)INA3221_ADDR, (uint8_t)2) != 2) return false;
  *value = (Wire.read() << 8) | Wire.read();
  return true;
}

static bool ina3221_init() {
  if (!ina3221_write16(INA3221_REG_CONFIG, 0x8000)) return false;  // reset
  delay(1);
  // Enable all 3 channels | 1 sample avg | 8.244ms bus conv | 8.244ms shunt
  // conv | continuous shunt+bus
  uint16_t config = 0b0111000111111111;
  return ina3221_write16(INA3221_REG_CONFIG, config);
}

static float ina3221_getBusVoltage(int channel) {
  uint16_t raw;
  if (!ina3221_read16(0x02 + channel * 2, &raw)) return 0;
  return (int16_t)raw / 1000.0f;
}

static float ina3221_getCurrentMilliAmps(int channel) {
  uint16_t raw;
  if (!ina3221_read16(0x01 + channel * 2, &raw)) return 0;
  float shuntVoltage_mV = (int16_t)raw * 40.0f / 8.0f / 1000.0f;
  return shuntVoltage_mV / INA3221_SHUNT_RESISTANCE;
}
