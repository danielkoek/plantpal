#include "Sen66Sensor.h"

#include <Wire.h>

#include "Log.h"

bool Sen66Sensor::Begin() {
  Wire.begin();
  _device.begin(Wire, SEN66_I2C_ADDR_6B);

  // A reset clears any half-started measurement from a previous power cycle.
  _device.deviceReset();
  delay(1200);  // SEN66 needs ~1s after reset before it accepts commands

  const int16_t error = _device.startContinuousMeasurement();
  _ready = (error == 0);

  if (_ready) {
    Log::Info("SEN66 started continuous measurement");
  } else {
    Log::Error("SEN66 not responding — running without air data");
  }
  return _ready;
}

bool Sen66Sensor::TryRead(AirReading& out) {
  out = AirReading{};  // reset to invalid by default

  if (!_ready) {
    return false;
  }

  float pm1p0, pm2p5, pm4p0, pm10p0, humidity, temperature, voc, nox;
  uint16_t co2;
  const int16_t error = _device.readMeasuredValues(
      pm1p0, pm2p5, pm4p0, pm10p0, humidity, temperature, voc, nox, co2);

  if (error != 0) {
    Log::Warn("SEN66 read failed");
    return false;
  }

  out.Pm1p0 = pm1p0;
  out.Pm2p5 = pm2p5;
  out.Pm4p0 = pm4p0;
  out.Pm10p0 = pm10p0;
  out.Humidity = humidity;
  out.Temperature = temperature;
  out.VocIndex = voc;
  out.NoxIndex = nox;
  out.Co2 = co2;
  out.IsValid = true;
  return true;
}
