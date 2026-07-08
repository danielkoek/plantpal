#pragma once
#include <BthomeBroadcaster.h>

#include "BatteryGauge.h"
#include "DallasTempSensor.h"
#include "UltrasonicDistanceSensor.h"

/// The water-tank node: reports tank water temperature, tank level (via
/// ultrasonic distance-to-surface) and its own LiPo battery level over
/// BTHome. main.cpp does nothing but forward to Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  DallasTempSensor _waterTemp{OneWirePin};
  UltrasonicDistanceSensor _level;
  BatteryGauge _battery{VbatPin};
  BthomeBroadcaster _broadcaster{false};  // legacy adv — ESPHome BLE proxy compat

  static constexpr const char* DeviceName = "ULTRASONIC";
  static constexpr uint8_t OneWirePin = D9;
  static constexpr uint8_t VbatPin = A1;
  static constexpr uint32_t AdvertisingPeriodMs = 10000;  // 10s
};
