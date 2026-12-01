#include "BthomeBroadcaster.h"

#include "Log.h"

bool BthomeBroadcaster::Begin(const char* deviceName, int8_t txPower) {
  _bthome.Begin(deviceName, txPower);
  _started = true;
  Log::Info(String("BTHome advertising as '") + deviceName + "'");
  return _started;
}

void BthomeBroadcaster::SetManufacturerData(const uint8_t* data, uint8_t length) {
  BTHomeBLE* backend = _bthome.Backend();
  if (backend != nullptr) backend->SetManufacturerData(data, length);
}

void BthomeBroadcaster::BeginPacket() {
  _bthome.ResetMeasurement();
  _bthome.AddMeasurement(BthomeId::Packet, static_cast<uint64_t>(_packetId++));
}

void BthomeBroadcaster::AddTemperature(float celsius) {
  _bthome.AddMeasurement(BthomeId::Temperature, celsius);
  if (_debugLogging) Log::Debug("BTHome: temperature=" + String(celsius) + "C");
}

void BthomeBroadcaster::AddHumidity(float percentRelative) {
  _bthome.AddMeasurement(BthomeId::Humidity, percentRelative);
  if (_debugLogging)
    Log::Debug("BTHome: humidity=" + String(percentRelative) + "%");
}

void BthomeBroadcaster::AddTemperaturePrecise(float celsius) {
  _bthome.AddMeasurement(BthomeId::TemperaturePrecise, celsius);
  if (_debugLogging) Log::Debug("BTHome: temperature=" + String(celsius) + "C");
}

void BthomeBroadcaster::AddHumidityPrecise(float percentRelative) {
  _bthome.AddMeasurement(BthomeId::HumidityPrecise, percentRelative);
  if (_debugLogging)
    Log::Debug("BTHome: humidity=" + String(percentRelative) + "%");
}

void BthomeBroadcaster::AddVoltage(float volts) {
  _bthome.AddMeasurement(BthomeId::Voltage, volts);
  if (_debugLogging) Log::Debug("BTHome: voltage=" + String(volts) + "V");
}

void BthomeBroadcaster::AddCurrentAmps(float amps) {
  _bthome.AddMeasurement(BthomeId::Current, amps);
  if (_debugLogging) Log::Debug("BTHome: current=" + String(amps, 3) + "A");
}

void BthomeBroadcaster::AddBatteryPercent(uint8_t percent) {
  _bthome.AddMeasurement(BthomeId::Battery, static_cast<uint64_t>(percent));
  if (_debugLogging)
    Log::Debug("BTHome: battery=" + String(percent) + "%");
}

void BthomeBroadcaster::AddPowerState(bool on) {
  _bthome.AddMeasurementState(BthomeId::StatePowerOn, on ? 1 : 0);
  if (_debugLogging) Log::Debug(String("BTHome: powerState=") + (on ? "ON" : "OFF"));
}

void BthomeBroadcaster::AddDurationSeconds(uint32_t seconds) {
  _bthome.AddMeasurement(BthomeId::Duration, static_cast<uint64_t>(seconds));
  if (_debugLogging) Log::Debug("BTHome: duration=" + String(seconds) + "s");
}

void BthomeBroadcaster::AddDistanceMillimeters(uint32_t millimeters) {
  _bthome.AddMeasurement(BthomeId::Distance, static_cast<uint64_t>(millimeters));
  if (_debugLogging)
    Log::Debug("BTHome: distance=" + String(millimeters) + "mm");
}

void BthomeBroadcaster::AddCo2(uint16_t ppm) {
  _bthome.AddMeasurement(BthomeId::Co2, static_cast<uint64_t>(ppm));
  if (_debugLogging) Log::Debug("BTHome: co2=" + String(ppm) + "ppm");
}

void BthomeBroadcaster::AddPm25(float microgramsPerM3) {
  _bthome.AddMeasurement(BthomeId::Pm25, microgramsPerM3);
  if (_debugLogging)
    Log::Debug("BTHome: pm2.5=" + String(microgramsPerM3) + "ug/m3");
}

void BthomeBroadcaster::AddPm10(float microgramsPerM3) {
  _bthome.AddMeasurement(BthomeId::Pm10, microgramsPerM3);
  if (_debugLogging)
    Log::Debug("BTHome: pm10=" + String(microgramsPerM3) + "ug/m3");
}

void BthomeBroadcaster::Send() {
  if (!_started) {
    return;
  }
  if (_bthome.SendPacket()) {
    Log::Info("BTHome packet sent");
  }
}
