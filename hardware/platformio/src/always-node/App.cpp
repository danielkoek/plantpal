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
  if (!_climate.Begin()) {
    Log::Warn("SHT4x not found - no temperature/humidity");
  }

  _broadcaster.Begin(DeviceName);
  _broadcaster.SetDebugLogging(true);
}

void App::Loop() {
  const PowerReading power = ReadPower();
  // The load channel sits directly on the battery, so its voltage is used
  // for battery % (as the original sketch did).
  const uint8_t batteryPercent = CalculateBatteryPercent(power.LoadVoltage);

  const bool shouldBeOn =
      _lightController.Update(power.SolarVoltage, batteryPercent);
  ApplyLightState(shouldBeOn, power.SolarVoltage, batteryPercent);

  // Everything doesn't fit one legacy (23-byte) packet, so alternate two
  // packets per cycle. Each object type lives in only one of them: HA numbers
  // repeated objects (voltage 1/2/3) by position within a packet, so mixing a
  // type across packets would make those entities jump between values.
  if (_sendStatusNext) {
    SendStatusPacket(batteryPercent);
  } else {
    SendPowerPacket(power);
  }
  _sendStatusNext = !_sendStatusNext;

  delay(CycleDelayMs);
}

PowerReading App::ReadPower() const {
  PowerReading reading;
  reading.SolarVoltage = _power.ReadBusVoltage(SolarInChannel);
  reading.SolarCurrentMa = _power.ReadCurrentMilliAmps(SolarInChannel);
  reading.BatteryVoltage = _power.ReadBusVoltage(ToBatteryChannel);
  reading.BatteryCurrentMa = _power.ReadCurrentMilliAmps(ToBatteryChannel);
  reading.LoadVoltage = _power.ReadBusVoltage(LoadChannel);
  reading.LoadCurrentMa = _power.ReadCurrentMilliAmps(LoadChannel);
  return reading;
}

uint8_t App::CalculateBatteryPercent(float batteryVoltage) const {
  const float clamped =
      constrain(batteryVoltage, MinBatteryVoltage, MaxBatteryVoltage);
  const float fraction =
      (clamped - MinBatteryVoltage) / (MaxBatteryVoltage - MinBatteryVoltage);
  return static_cast<uint8_t>(lroundf(fraction * 100.0f));
}

void App::ApplyLightState(bool shouldBeOn, float solarVoltage,
                          uint8_t batteryPercent) {
  if (shouldBeOn == _lightRelay.IsOn()) return;

  _lightRelay.Set(shouldBeOn);
  Log::Info(String("Light ") + (shouldBeOn ? "ON" : "OFF") +
            " (solar=" + String(solarVoltage) + "V, battery=" +
            String(batteryPercent) + "%, dark=" +
            (_lightController.IsDark() ? "yes" : "no") + ", batteryLow=" +
            (_lightController.IsBatteryLow() ? "yes" : "no") + ")");
}

/// 20 bytes: packet id + 3 voltages + 3 currents. Order solar, battery, load
/// keeps HA's voltage/current 1/2/3 entities stable.
void App::SendPowerPacket(const PowerReading& power) {
  _broadcaster.BeginPacket();
  _broadcaster.AddVoltage(power.SolarVoltage);
  _broadcaster.AddCurrentAmps(power.SolarCurrentMa / 1000.0f);
  _broadcaster.AddVoltage(power.BatteryVoltage);
  _broadcaster.AddCurrentAmps(power.BatteryCurrentMa / 1000.0f);
  _broadcaster.AddVoltage(power.LoadVoltage);
  _broadcaster.AddCurrentAmps(power.LoadCurrentMa / 1000.0f);
  _broadcaster.Send();
}

/// 11 bytes: packet id + battery % + temperature + humidity + light state.
/// Temperature/humidity are skipped when the SHT4x read fails.
void App::SendStatusPacket(uint8_t batteryPercent) {
  _broadcaster.BeginPacket();
  _broadcaster.AddBatteryPercent(batteryPercent);

  float temperature = 0.0f;
  float humidity = 0.0f;
  if (_climate.TryRead(temperature, humidity)) {
    _broadcaster.AddTemperature(temperature);
    _broadcaster.AddHumidity(humidity);
  } else {
    Log::Warn("SHT4x read failed");
  }

  _broadcaster.AddPowerState(_lightRelay.IsOn());
  _broadcaster.Send();
}
