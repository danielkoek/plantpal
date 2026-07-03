#pragma once
#include <stdint.h>

/// One sample from the SEN66 air sensor. Plain data (DTO) — no behaviour.
/// `IsValid` is false when the sensor could not be read; consumers should
/// render a fallback and still broadcast a heartbeat.
struct AirReading {
  bool IsValid = false;

  float Pm1p0 = 0.0f;   // ug/m3
  float Pm2p5 = 0.0f;   // ug/m3
  float Pm4p0 = 0.0f;   // ug/m3
  float Pm10p0 = 0.0f;  // ug/m3
  float Humidity = 0.0f;     // %RH
  float Temperature = 0.0f;  // degC
  float VocIndex = 0.0f;     // 1..500 index
  float NoxIndex = 0.0f;     // 1..500 index
  uint16_t Co2 = 0;          // ppm
};
