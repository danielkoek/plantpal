#pragma once
#include "BthomeBroadcaster.h"
#include "EpaperDisplay.h"
#include "OpenDisplayLink.h"
#include "OpenDisplayReceiver.h"
#include "Sen66Sensor.h"

/// The air node's controller. The node is deliberately "dumb":
///  - it measures with the SEN66 and broadcasts the values over BTHome;
///  - it shows whatever Home Assistant pushes over the OpenDisplay protocol.
/// All layout and refresh decisions live in Home Assistant.
/// main.cpp does nothing but forward to Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  void MeasureAndBroadcast();
  void AdvertiseDisplayService();

  Sen66Sensor _sensor;
  EpaperDisplay _display;
  BthomeBroadcaster _broadcaster{true};  // extended advertising — full SEN66 set fits one packet
  OpenDisplayLink _link;
  OpenDisplayReceiver _receiver{_link, _display};

  uint32_t _nextMeasureMs = 0;
  uint16_t _broadcastCounter = 0;

  // Starts with "OD": OpenDisplay's browser tools list devices by that prefix.
  static constexpr const char* DeviceName = "OD-PLANTPAL-AIR";
  static constexpr uint32_t MeasureEveryMs = 1000;
  static constexpr uint16_t BroadcastEveryMeasurements = 5;  // broadcast BLE every ~5s
  static constexpr uint32_t LoopIdleMs = 5;
};
