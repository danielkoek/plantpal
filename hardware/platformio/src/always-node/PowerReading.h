#pragma once

/// One sample of the three INA3221 channels: solar in, battery, load (light).
struct PowerReading {
  float SolarVoltage = 0.0f;
  float SolarCurrentMa = 0.0f;
  float BatteryVoltage = 0.0f;
  float BatteryCurrentMa = 0.0f;
  float LoadVoltage = 0.0f;
  float LoadCurrentMa = 0.0f;
};
