#pragma once
#include <BthomeBroadcaster.h>

#include "FlowSensor.h"
#include "IrrigationValve.h"

/// The drip irrigation node: opens the valve on a fixed interval, monitors
/// delivered volume via the flow sensor, and closes on target volume, max
/// runtime, or no/low flow (dry line, stuck valve). Reports telemetry over
/// BTHome. main.cpp does nothing but forward to Setup()/Loop().
class App {
 public:
  void Setup();
  void Loop();

 private:
  void ReportTelemetry(unsigned long nowMs);

  FlowSensor _flow;
  IrrigationValve _valve;
  BthomeBroadcaster _broadcaster{false};  // legacy adv — ESPHome BLE proxy compat

  uint32_t _cycleStartPulseCount = 0;
  uint32_t _lastReportPulseCount = 0;
  unsigned long _lastReportAtMs = 0;
  unsigned long _lastCycleFinishedAtMs = 0;

  static constexpr const char* DeviceName = "WATER-IRRIGATION";
  static constexpr uint8_t FlowPin = D2;
  static constexpr uint8_t HBridgeIn1Pin = D3;
  static constexpr uint8_t HBridgeIn2Pin = D4;

  static constexpr float TargetLitersPerCycle = 12.0f;
  static constexpr unsigned long WaterIntervalMs = 12UL * 60UL * 60UL * 1000UL;  // 12h
  static constexpr bool RunImmediatelyOnBoot = false;

  // Safety/failsafe.
  static constexpr unsigned long MaxOpenRuntimeMs = 30UL * 60UL * 1000UL;  // 30 min
  static constexpr unsigned long FlowStartupGraceMs = 8000;
  static constexpr float MinExpectedLpm = 0.2f;

  static constexpr unsigned long ReportIntervalMs = 5000;
};
