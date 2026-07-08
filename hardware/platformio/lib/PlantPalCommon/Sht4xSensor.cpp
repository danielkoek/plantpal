#include "Sht4xSensor.h"

#include <Arduino.h>
#include <Wire.h>

uint8_t Sht4xSensor::Crc8(const uint8_t* data, uint8_t len) {
  uint8_t crc = 0xFF;
  for (uint8_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (crc << 1) ^ 0x31 : (crc << 1);
    }
  }
  return crc;
}

bool Sht4xSensor::Begin() {
  Wire.beginTransmission(Address);
  return Wire.endTransmission() == 0;
}

bool Sht4xSensor::TryRead(float& temperature, float& humidity) const {
  Wire.beginTransmission(Address);
  Wire.write(MeasureHighPrecisionCommand);
  if (Wire.endTransmission() != 0) return false;

  delay(10);  // high-precision measurement time

  if (Wire.requestFrom(Address, (uint8_t)6) != 6) return false;
  uint8_t buf[6];
  for (uint8_t i = 0; i < 6; i++) buf[i] = Wire.read();

  if (Crc8(buf, 2) != buf[2]) return false;
  if (Crc8(buf + 3, 2) != buf[5]) return false;

  const uint16_t rawTemp = (buf[0] << 8) | buf[1];
  const uint16_t rawHum = (buf[3] << 8) | buf[4];
  temperature = -45.0f + 175.0f * rawTemp / 65535.0f;
  humidity = -6.0f + 125.0f * rawHum / 65535.0f;
  return true;
}
