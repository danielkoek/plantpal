#pragma once
#include <BthomeBroadcaster.h>
#include <Ina3221Sensor.h>
#include <Relay.h>
#include <Sht4xSensor.h>

#include "FanController.h"

/// The greenhouse fan node's controller: reads solar/battery/load power and
/// climate, decides whether ventilation should run, drives the relay, and
/// broadcasts everything over BTHome. main.cpp does nothing but forward to
/// Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  Ina3221Sensor _power;  // channel 0 = solar in, 1 = to battery, 2 = load
  Sht4xSensor _climate;
  Relay _fanRelay;
  BthomeBroadcaster _broadcaster{false};  // legacy adv — ESPHome BLE proxy compat
  FanController _fanController;

  static constexpr const char* DeviceName = "AIR-FAN";
  static constexpr uint8_t RelayPin = D1;
  static constexpr uint8_t SolarInChannel = 0;
  static constexpr uint8_t ToBatteryChannel = 1;
  static constexpr uint8_t LoadChannel = 2;
  static constexpr uint32_t CycleDelayMs = 5000;  // 5s
  // >= one advertising interval (100ms default), so a scanner catches the
  // first packet before the radio restarts for the second.
  static constexpr uint32_t InterPacketDelayMs = 150;
};
