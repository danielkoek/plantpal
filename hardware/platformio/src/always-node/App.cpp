#include "App.h"

#include <Log.h>
#include <Wire.h>

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal always-on light node starting");

  Wire.begin();
  _lightRelay.Begin(RelayPin);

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

  const bool shouldBeOn = _lightController.Update(
      solarVoltage, static_cast<uint8_t>(batteryPercent));
  ApplyLightState(shouldBeOn, solarVoltage, batteryPercent);

  // 9 measurements don't fit one legacy (23-byte) BTHome packet, so we split
  // deliberately into two, each well under the cap. A short gap between
  // sends gives a scanner time to catch the first advert before we swap in
  // the second (the radio fully stops/restarts on each Send()).
  _broadcaster.BeginPacket();
  _broadcaster.AddBatteryPercent(static_cast<uint8_t>(batteryPercent));
  _broadcaster.AddVoltage(solarVoltage);
  _broadcaster.AddCurrentAmps(solarCurrentMa / 1000.0f);
  _broadcaster.AddVoltage(batteryVoltage);
  _broadcaster.AddCurrentAmps(batteryCurrentMa / 1000.0f);
  _broadcaster.Send();

  delay(InterPacketDelayMs);

  _broadcaster.BeginPacket();
  _broadcaster.AddVoltage(loadVoltage);
  _broadcaster.AddCurrentAmps(loadCurrentMa / 1000.0f);
  _broadcaster.AddPowerState(_lightRelay.IsOn());
  _broadcaster.Send();

  delay(CycleDelayMs);
}

void App::ApplyLightState(bool shouldBeOn, float solarVoltage,
                          int batteryPercent) {
  if (shouldBeOn == _lightRelay.IsOn()) return;

  _lightRelay.Set(shouldBeOn);
  Log::Info(String("Light ") + (shouldBeOn ? "ON" : "OFF") +
            " (solar=" + String(solarVoltage) + "V, battery=" +
            String(batteryPercent) + "%, dark=" +
            (_lightController.IsDark() ? "yes" : "no") + ", batteryLow=" +
            (_lightController.IsBatteryLow() ? "yes" : "no") + ")");
}
