#include "App.h"

#include <Log.h>
#include <Wire.h>

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal fan node starting");

  Wire.begin();
  _fanRelay.Begin(RelayPin);

  // A missing sensor must not stop us: log it and keep advertising a
  // heartbeat, so the node stays reachable for OTA (see CLAUDE.md).
  if (!_power.Begin()) {
    Log::Warn("INA3221 not found - power readings will be zero");
  }
  if (!_climate.Begin()) {
    Log::Warn("SHT4x not found - climate readings will be zero");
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

  float temperature = NAN;
  float humidity = NAN;
  const bool hasClimate = _climate.TryRead(temperature, humidity);

  const unsigned long now = millis();
  String reason;
  const bool fanShouldBeOn =
      _fanController.Update(loadVoltage, temperature, humidity, now, reason);
  Log::Info(reason);
  _fanRelay.Set(fanShouldBeOn);

  // Power + climate + state don't fit one legacy (23-byte) BTHome packet.
  // Restarting BLE advertising twice in the same cycle is unreliable on this
  // stack (the SoftDevice reliably refuses a stop/start that comes <
  // CycleDelayMs after the last one), so instead of two sends per loop we
  // alternate which half goes out each loop — one stop/start per cycle.
  _broadcaster.BeginPacket();
  if (_sendClimatePacketNext) {
    if (hasClimate) {
      _broadcaster.AddTemperature(temperature);
      _broadcaster.AddHumidity(humidity);
    }
    _broadcaster.AddPowerState(_fanRelay.IsOn());
  } else {
    _broadcaster.AddVoltage(solarVoltage);
    _broadcaster.AddCurrentAmps(solarCurrentMa / 1000.0f);
    _broadcaster.AddVoltage(batteryVoltage);
    _broadcaster.AddCurrentAmps(batteryCurrentMa / 1000.0f);
    _broadcaster.AddVoltage(loadVoltage);
    _broadcaster.AddCurrentAmps(loadCurrentMa / 1000.0f);
  }
  _broadcaster.Send();
  _sendClimatePacketNext = !_sendClimatePacketNext;

  delay(CycleDelayMs);
}
