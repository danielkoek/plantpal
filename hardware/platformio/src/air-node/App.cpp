#include "App.h"

#include "Log.h"
#include "OpenDisplayConfig.h"

void App::Setup() {
  Log::Begin();
  Log::Info("PlantPal air node starting");

  _display.Begin();
  AdvertiseDisplayService();
  _broadcaster.Begin(DeviceName);
  _link.Begin();  // needs the BLE stack that Begin() above brought up

  // A missing sensor must not stop us: say so on the panel, keep advertising a
  // heartbeat, and stay reachable for OTA (see CLAUDE.md).
  if (_sensor.Begin()) {
    _display.ShowMessage("PlantPal - Air", "Waiting for Home Assistant...");
  } else {
    _display.ShowMessage("PlantPal - Air", "SEN66 not found - check wiring");
  }
}

void App::Loop() {
  _receiver.Loop();

  if (static_cast<int32_t>(millis() - _nextMeasureMs) >= 0) {
    _nextMeasureMs = millis() + MeasureEveryMs;
    MeasureAndBroadcast();
  }

  delay(LoopIdleMs);
}

void App::AdvertiseDisplayService() {
  // Home Assistant's OpenDisplay integration discovers devices by this
  // manufacturer data, so it rides along in the BTHome advert.
  uint8_t advertisement[OpenDisplayConfig::AdvertisementSize];
  OpenDisplayConfig::BuildAdvertisement(advertisement);
  _broadcaster.SetManufacturerData(advertisement, sizeof(advertisement));
}

void App::MeasureAndBroadcast() {
  AirReading reading;
  _sensor.TryRead(reading);  // reading.IsValid == false on failure; that's fine

  // BLE only needs to go out every few seconds. While a client is connected
  // (an image upload), the single link is busy, so skip.
  if (++_broadcastCounter < BroadcastEveryMeasurements) return;
  _broadcastCounter = 0;
  if (_link.IsConnected()) return;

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
}
