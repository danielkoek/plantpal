#pragma once
#include "BthomeBroadcaster.h"
#include "EpaperDisplay.h"
#include "Sen66Sensor.h"

/// The air node's controller. Wires the sensor, display and BLE broadcaster
/// together and runs the measure -> display -> broadcast cycle.
/// main.cpp does nothing but forward to Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  Sen66Sensor _sensor;
  EpaperDisplay _display;
  BthomeBroadcaster _broadcaster;

  static constexpr const char* DeviceName = "PLANTPAL-AIR";
  static constexpr uint32_t CycleDelayMs = 5000;  // 5s between cycles
};
