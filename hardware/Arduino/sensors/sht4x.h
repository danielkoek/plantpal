#pragma once
#include <Wire.h>

// ---- SHT4x bare I2C (addr 0x44) ----
#define SHT4X_ADDR 0x44
#define SHT4X_CMD_MEASURE_HIGH 0xFD

static uint8_t sht4x_crc(const uint8_t *data, uint8_t len) {
  uint8_t crc = 0xFF;
  for (uint8_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (crc << 1) ^ 0x31 : (crc << 1);
    }
  }
  return crc;
}

static bool sht4x_init() {
  Wire.beginTransmission(SHT4X_ADDR);
  return Wire.endTransmission() == 0;
}

static bool sht4x_read(float *temperature, float *humidity) {
  Wire.beginTransmission(SHT4X_ADDR);
  Wire.write(SHT4X_CMD_MEASURE_HIGH);
  if (Wire.endTransmission() != 0) return false;
  delay(10);  // high-precision measurement time
  if (Wire.requestFrom((uint8_t)SHT4X_ADDR, (uint8_t)6) != 6) return false;
  uint8_t buf[6];
  for (int i = 0; i < 6; i++) buf[i] = Wire.read();
  if (sht4x_crc(buf, 2) != buf[2]) return false;
  if (sht4x_crc(buf + 3, 2) != buf[5]) return false;
  uint16_t rawTemp = (buf[0] << 8) | buf[1];
  uint16_t rawHum = (buf[3] << 8) | buf[4];
  *temperature = -45.0f + 175.0f * rawTemp / 65535.0f;
  *humidity = -6.0f + 125.0f * rawHum / 65535.0f;
  return true;
}
