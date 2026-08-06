#include "App.h"

#include <Log.h>
#include <Wire.h>

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal pump node starting");

  Wire.begin();
  _pumpRelay.Begin(RelayPin);

  // A missing sensor must not stop us: log it and keep advertising a
  // heartbeat, so the node stays reachable for OTA (see CLAUDE.md).
  if (!_power.Begin()) {
    Log::Warn("INA3221 not found - power readings will be zero");
  }

  _broadcaster.Begin(DeviceName);
  _broadcaster.SetDebugLogging(true);
}

void App::Loop() {
  const float solarVoltage = _power.ReadBusVoltage(SolarInChannel);
  const float solarCurrentMa = _power.ReadCurrentMilliAmps(SolarInChannel);
  const float batteryVoltage = _power.ReadBusVoltage(ToBatteryChannel);
  const float batteryCurrentMa = _power.ReadCurrentMilliAmps(ToBatteryChannel);
  const float loadVoltage = _power.ReadBusVoltage(LoadChannel);
  const float loadCurrentMa = _power.ReadCurrentMilliAmps(LoadChannel);

  const float clampedBatteryVoltage =
      constrain(loadVoltage, MinBatteryVoltage, MaxBatteryVoltage);
  const int batteryPercent =
      map(clampedBatteryVoltage * 100, MinBatteryVoltage * 100,
          MaxBatteryVoltage * 100, 0, 100);

  bool shouldBeOn = true;  // always run...
  if (batteryPercent < BatteryCutoffPercent) {
    shouldBeOn = false;  // ...unless the battery is too low.
    Log::Info("Battery below cutoff, pump OFF");
  }
  _pumpRelay.Set(shouldBeOn);

  // 9 measurements don't fit one legacy (23-byte) BTHome packet. Restarting
  // BLE advertising twice in the same cycle is unreliable on this stack (the
  // SoftDevice reliably refuses a stop/start that comes < CycleDelayMs after
  // the last one), so instead of two sends per loop we alternate which half
  // goes out each loop — one stop/start per cycle, same as before the split.
  _broadcaster.BeginPacket();
  if (_sendLoadPacketNext) {
    _broadcaster.AddVoltage(loadVoltage);
    _broadcaster.AddCurrentAmps(loadCurrentMa / 1000.0f);
    _broadcaster.AddPowerState(_pumpRelay.IsOn());
  } else {
    _broadcaster.AddBatteryPercent(static_cast<uint8_t>(batteryPercent));
    _broadcaster.AddVoltage(solarVoltage);
    _broadcaster.AddCurrentAmps(solarCurrentMa / 1000.0f);
    _broadcaster.AddVoltage(batteryVoltage);
    _broadcaster.AddCurrentAmps(batteryCurrentMa / 1000.0f);
  }
  _broadcaster.Send();
  _sendLoadPacketNext = !_sendLoadPacketNext;

  delay(CycleDelayMs);
}
