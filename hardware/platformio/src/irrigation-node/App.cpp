#include "App.h"

#include <Log.h>
#include <Wire.h>  // pulls in the nRF52 core's USB-Serial dependency chain for the LDF

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal irrigation node starting");

  _flow.Begin(FlowPin);
  _valve.Begin(HBridgeIn1Pin, HBridgeIn2Pin);
  _broadcaster.Begin(DeviceName);

  const unsigned long now = millis();
  _lastReportAtMs = now;
  _lastCycleFinishedAtMs = now;

  if (RunImmediatelyOnBoot) {
    _cycleStartPulseCount = _flow.PulseCount();
    _valve.BeginOpen("boot_run", now);
  }
}

void App::Loop() {
  const unsigned long now = millis();

  if (!_valve.IsFaultActive() && _valve.State() == ValveState::ClosedIdle &&
      (now - _lastCycleFinishedAtMs) >= WaterIntervalMs) {
    _cycleStartPulseCount = _flow.PulseCount();
    _valve.BeginOpen("scheduled_interval", now);
  }

  _valve.Update(now);

  if (_valve.State() == ValveState::OpenRunning) {
    const uint32_t pulses = _flow.PulseCount();
    const float deliveredLiters =
        FlowSensor::PulsesToLiters(pulses - _cycleStartPulseCount);
    const unsigned long openRuntimeMs = now - _valve.OpenedAtMs();

    if (deliveredLiters >= TargetLitersPerCycle) {
      _valve.BeginClose("target_volume_reached", false, now);
    } else if (openRuntimeMs >= MaxOpenRuntimeMs) {
      _valve.BeginClose("max_runtime_exceeded", true, now);
    } else if (openRuntimeMs >= FlowStartupGraceMs) {
      const float avgLpm = (deliveredLiters / (openRuntimeMs / 1000.0f)) * 60.0f;
      if (avgLpm < MinExpectedLpm) {
        _valve.BeginClose("no_or_low_flow", true, now);
      }
    }
  }

  if (_valve.ConsumeCycleFinished()) {
    _lastCycleFinishedAtMs = now;
  }

  ReportTelemetry(now);
  delay(100);
}

void App::ReportTelemetry(unsigned long nowMs) {
  if (nowMs - _lastReportAtMs < ReportIntervalMs) {
    return;
  }

  const uint32_t nowPulses = _flow.PulseCount();
  const uint32_t deltaPulses = nowPulses - _lastReportPulseCount;
  const float deltaLiters = FlowSensor::PulsesToLiters(deltaPulses);
  const float dtSec = (nowMs - _lastReportAtMs) / 1000.0f;
  const float flowLpm = dtSec > 0.0f ? (deltaLiters / dtSec) * 60.0f : 0.0f;

  const float totalLiters = FlowSensor::PulsesToLiters(nowPulses);
  const float cycleLiters =
      FlowSensor::PulsesToLiters(nowPulses - _cycleStartPulseCount);

  Log::Info(String("total_l=") + totalLiters + ", cycle_l=" + cycleLiters +
            ", flow_lpm=" + flowLpm +
            ", valve=" + (_valve.IsOpenOrOpening() ? "OPEN" : "CLOSED") +
            ", fault=" + _valve.FaultReason());

  uint32_t nextInSec = 0;
  if (!_valve.IsFaultActive() && _valve.State() == ValveState::ClosedIdle) {
    const unsigned long sinceLastCycle = nowMs - _lastCycleFinishedAtMs;
    nextInSec = sinceLastCycle >= WaterIntervalMs
                    ? 0
                    : (WaterIntervalMs - sinceLastCycle) / 1000UL;
  }

  _broadcaster.BeginPacket();
  // Keep BLE payload to IDs already used by the other nodes.
  _broadcaster.AddPowerState(_valve.IsOpenOrOpening());
  _broadcaster.AddDurationSeconds(nextInSec);
  _broadcaster.Send();

  _lastReportPulseCount = nowPulses;
  _lastReportAtMs = nowMs;
}
