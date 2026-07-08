#include "App.h"

#include <Log.h>
#include <Wire.h>  // pulls in the nRF52 core's USB-Serial dependency chain for the LDF

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal ultrasonic tank node starting");

  pinMode(PIN_LED, OUTPUT);
  digitalWrite(PIN_LED, LOW);

  _level.Begin();
  _battery.Begin();
  _waterTemp.Begin();
  NRF_POWER->DCDCEN = 1;  // enable DC-DC converter for lower idle draw

  _broadcaster.Begin(DeviceName);
}

void App::Loop() {
  float temperatureC = 0.0f;
  const bool hasTemperature = _waterTemp.TryRead(temperatureC);

  const float batteryMv = _battery.ReadMillivolts();
  const uint8_t batteryPercent = BatteryGauge::ToPercent(batteryMv);
  const float batteryVolts = batteryMv / 1000.0f;

  uint32_t distanceMm = 0;
  const bool hasDistance = _level.TryReadMillimeters(distanceMm);

  _broadcaster.BeginPacket();
  if (hasTemperature) {
    _broadcaster.AddTemperature(temperatureC);
  }
  _broadcaster.AddVoltage(batteryVolts);
  _broadcaster.AddBatteryPercent(batteryPercent);
  if (hasDistance) {
    _broadcaster.AddDistanceMillimeters(distanceMm);
  }
  _broadcaster.Send();

  __WFE();
  __WFI();
  delay(AdvertisingPeriodMs);
}
