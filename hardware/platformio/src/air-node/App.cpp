#include "App.h"

#include "Log.h"

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal air node starting");

  _display.Begin();
  _broadcaster.Begin(DeviceName);
  _clock.Begin();  // clock-less if the DS3231 is missing; node still runs

  // A missing sensor must not stop us: show a fault, keep advertising a
  // heartbeat, and stay reachable for OTA (see CLAUDE.md).
  if (!_sensor.Begin()) {
    _display.ShowFault("SEN66 not found - check wiring");
  }
}

void App::Loop() {
  AirReading reading;
  _sensor.TryRead(reading);  // reading.IsValid == false on failure; that's fine

  String time;
  _clock.TryFormatTime(time);  // stays "" when clock-less; display hides it

  _display.ShowReading(reading, time);

  // Display ticks every cycle (1s) for a smooth progress bar; BLE only needs
  // to go out every few seconds, so throttle it.
  if (++_broadcastCounter >= BroadcastEveryCycles) {
    _broadcaster.BeginPacket();
    if (reading.IsValid) {
      _broadcaster.AddTemperaturePrecise(reading.Temperature);
      _broadcaster.AddHumidityPrecise(reading.Humidity);
      _broadcaster.AddCo2(reading.Co2);
      _broadcaster.AddPm25(reading.Pm2p5);
      _broadcaster.AddPm10(reading.Pm10p0);
      // TODO: VOC/NOx indices and PM1/PM4 have no native BTHome object id.
      // Carry them to the C# app over the planned GATT/text channel.
    }
    _broadcaster.Send();
    _broadcastCounter = 0;
  }

  delay(CycleDelayMs);
}
