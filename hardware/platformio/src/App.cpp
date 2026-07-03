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
  _broadcaster.Broadcast(reading);

  delay(CycleDelayMs);
}
