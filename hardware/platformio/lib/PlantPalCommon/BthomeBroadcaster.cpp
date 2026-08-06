#include "BthomeBroadcaster.h"

#include "Log.h"

bool BthomeBroadcaster::Begin(const char* deviceName, int8_t txPower) {
  _bthome.Begin(deviceName, txPower);
  _started = true;
  Log::Info(String("BTHome advertising as '") + deviceName + "'");
  return _started;
}

void BthomeBroadcaster::BeginPacket() {
  _bthome.ResetMeasurement();
  _bthome.AddMeasurement(BthomeId::Packet, static_cast<uint64_t>(_packetId++));
}

void BthomeBroadcaster::AddTemperature(float celsius) {
  _bthome.AddMeasurement(BthomeId::Temperature, celsius);
}

void BthomeBroadcaster::AddHumidity(float percentRelative) {
  _bthome.AddMeasurement(BthomeId::Humidity, percentRelative);
}

void BthomeBroadcaster::AddTemperaturePrecise(float celsius) {
  _bthome.AddMeasurement(BthomeId::TemperaturePrecise, celsius);
}

void BthomeBroadcaster::AddHumidityPrecise(float percentRelative) {
  _bthome.AddMeasurement(BthomeId::HumidityPrecise, percentRelative);
}

void BthomeBroadcaster::AddVoltage(float volts) {
  _bthome.AddMeasurement(BthomeId::Voltage, volts);
}

void BthomeBroadcaster::AddCurrentAmps(float amps) {
  _bthome.AddMeasurement(BthomeId::Current, amps);
}

void BthomeBroadcaster::AddBatteryPercent(uint8_t percent) {
  _bthome.AddMeasurement(BthomeId::Battery, static_cast<uint64_t>(percent));
}

void BthomeBroadcaster::AddPowerState(bool on) {
  _bthome.AddMeasurementState(BthomeId::StatePowerOn, on ? 1 : 0);
}

void BthomeBroadcaster::AddDurationSeconds(uint32_t seconds) {
  _bthome.AddMeasurement(BthomeId::Duration, static_cast<uint64_t>(seconds));
}

void BthomeBroadcaster::AddDistanceMillimeters(uint32_t millimeters) {
  _bthome.AddMeasurement(BthomeId::Distance, static_cast<uint64_t>(millimeters));
}

void BthomeBroadcaster::AddCo2(uint16_t ppm) {
  _bthome.AddMeasurement(BthomeId::Co2, static_cast<uint64_t>(ppm));
}

void BthomeBroadcaster::AddPm25(float microgramsPerM3) {
  _bthome.AddMeasurement(BthomeId::Pm25, microgramsPerM3);
}

void BthomeBroadcaster::AddPm10(float microgramsPerM3) {
  _bthome.AddMeasurement(BthomeId::Pm10, microgramsPerM3);
}

void BthomeBroadcaster::Send() {
  if (!_started) {
    return;
  }
  _bthome.SendPacket();
  Log::Info("BTHome packet sent");
}
