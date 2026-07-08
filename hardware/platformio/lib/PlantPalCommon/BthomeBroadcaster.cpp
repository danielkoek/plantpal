#include "BthomeBroadcaster.h"

#include "Log.h"

bool BthomeBroadcaster::Begin(const char* deviceName, int8_t txPower) {
  _bthome.begin(deviceName, txPower);
  _started = true;
  Log::Info(String("BTHome advertising as '") + deviceName + "'");
  return _started;
}

void BthomeBroadcaster::BeginPacket() {
  _bthome.resetMeasurement();
  _bthome.addMeasurement(ID_PACKET, static_cast<uint64_t>(_packetId++));
}

void BthomeBroadcaster::AddTemperature(float celsius) {
  _bthome.addMeasurement(ID_TEMPERATURE, celsius);
}

void BthomeBroadcaster::AddHumidity(float percentRelative) {
  _bthome.addMeasurement(ID_HUMIDITY, percentRelative);
}

void BthomeBroadcaster::AddTemperaturePrecise(float celsius) {
  _bthome.addMeasurement(ID_TEMPERATURE_PRECISE, celsius);
}

void BthomeBroadcaster::AddHumidityPrecise(float percentRelative) {
  _bthome.addMeasurement(ID_HUMIDITY_PRECISE, percentRelative);
}

void BthomeBroadcaster::AddVoltage(float volts) {
  _bthome.addMeasurement(ID_VOLTAGE, volts);
}

void BthomeBroadcaster::AddCurrentAmps(float amps) {
  _bthome.addMeasurement(ID_CURRENT, amps);
}

void BthomeBroadcaster::AddBatteryPercent(uint8_t percent) {
  _bthome.addMeasurement(ID_BATTERY, static_cast<uint64_t>(percent));
}

void BthomeBroadcaster::AddPowerState(bool on) {
  _bthome.addMeasurement_state(STATE_POWER_ON, on);
}

void BthomeBroadcaster::AddDurationSeconds(uint32_t seconds) {
  _bthome.addMeasurement(ID_DURATION, static_cast<uint64_t>(seconds));
}

void BthomeBroadcaster::AddDistanceMillimeters(uint32_t millimeters) {
  _bthome.addMeasurement(ID_DISTANCE, static_cast<uint64_t>(millimeters));
}

void BthomeBroadcaster::AddCo2(uint16_t ppm) {
  _bthome.addMeasurement(ID_CO2, static_cast<uint64_t>(ppm));
}

void BthomeBroadcaster::AddPm25(float microgramsPerM3) {
  _bthome.addMeasurement(ID_PM25, microgramsPerM3);
}

void BthomeBroadcaster::AddPm10(float microgramsPerM3) {
  _bthome.addMeasurement(ID_PM10, microgramsPerM3);
}

void BthomeBroadcaster::Send() {
  if (!_started) {
    return;
  }
  _bthome.sendPacket();
  Log::Info("BTHome packet sent");
}
