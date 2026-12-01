#pragma once
#include <BthomeBroadcaster.h>
#include <Ina3221Sensor.h>
#include <Relay.h>

#include "LightController.h"

/// The always-on node: a solar + battery system that switches a light on
/// once it's too dark for the panel to charge, and off again at daylight or
/// when the battery runs low (see LightController). Reports power telemetry
/// over BTHome. main.cpp does nothing but forward to Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  void ApplyLightState(bool shouldBeOn, float solarVoltage, int batteryPercent);

  Ina3221Sensor _power;  // channel 0 = solar in, 1 = load (light), 2 = to battery
  Relay _lightRelay;
  LightController _lightController;
  BthomeBroadcaster _broadcaster{false};  // legacy adv — ESPHome BLE proxy compat

  static constexpr const char* DeviceName = "ALWAYS-ON";
  static constexpr uint8_t RelayPin = D1;
  static constexpr uint8_t SolarInChannel = 0;
  static constexpr uint8_t LoadChannel = 1;
  static constexpr uint8_t ToBatteryChannel = 2;

  static constexpr float MinBatteryVoltage = 9.0f;   // Empty 3S LiPo
  static constexpr float MaxBatteryVoltage = 12.6f;  // Full 3S LiPo

  static constexpr uint32_t CycleDelayMs = 5000;  // 5s
  // >= one advertising interval (100ms default), so a scanner catches the
  // first packet before the radio restarts for the second.
  static constexpr uint32_t InterPacketDelayMs = 150;
};
