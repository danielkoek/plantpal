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

  _broadcaster.BeginPacket();
  _broadcaster.AddBatteryPercent(static_cast<uint8_t>(batteryPercent));
  _broadcaster.AddVoltage(solarVoltage);
  _broadcaster.AddCurrentAmps(solarCurrentMa / 1000.0f);
  _broadcaster.AddVoltage(batteryVoltage);
  _broadcaster.AddCurrentAmps(batteryCurrentMa / 1000.0f);
  _broadcaster.AddVoltage(loadVoltage);
  _broadcaster.AddCurrentAmps(loadCurrentMa / 1000.0f);
  _broadcaster.AddPowerState(_pumpRelay.IsOn());
  _broadcaster.Send();

  delay(CycleDelayMs);
}
