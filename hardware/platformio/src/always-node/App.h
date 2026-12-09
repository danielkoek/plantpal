#pragma once
#include <BthomeBroadcaster.h>
#include <Ina3221Sensor.h>
#include <Relay.h>
#include <Sht4xSensor.h>

#include "LightController.h"
#include "PowerReading.h"

/// The always-on node: a solar + battery system that switches a light on
/// once it's too dark for the panel to charge, and off again at daylight or
/// when the battery runs low (see LightController). Reports power, climate
/// and light state over BTHome. main.cpp does nothing but forward to
/// Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  PowerReading ReadPower() const;
  uint8_t CalculateBatteryPercent(float batteryVoltage) const;
  void ApplyLightState(bool shouldBeOn, float solarVoltage, uint8_t batteryPercent);
  void SendPowerPacket(const PowerReading& power);
  void SendStatusPacket(uint8_t batteryPercent);

  Ina3221Sensor _power;  // channel 0 = solar in, 1 = load (light), 2 = to battery
  Sht4xSensor _climate;
  Relay _lightRelay;
  LightController _lightController;
  BthomeBroadcaster _broadcaster{false};  // legacy adv — ESPHome BLE proxy compat
  bool _sendStatusNext = false;

  static constexpr const char* DeviceName = "ALWAYS-ON";
  static constexpr uint8_t RelayPin = D1;
  static constexpr uint8_t SolarInChannel = 0;
  static constexpr uint8_t LoadChannel = 1;
  static constexpr uint8_t ToBatteryChannel = 2;

  static constexpr float MinBatteryVoltage = 9.0f;   // Empty 3S LiPo
  static constexpr float MaxBatteryVoltage = 12.6f;  // Full 3S LiPo

  static constexpr uint32_t CycleDelayMs = 5000;  // 5s
};
