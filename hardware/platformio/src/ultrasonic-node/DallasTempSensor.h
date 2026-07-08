#pragma once
#include <DallasTemperature.h>
#include <OneWire.h>

/// Wraps a single DS18B20-family OneWire temperature probe (water tank temp).
class DallasTempSensor {
 public:
  explicit DallasTempSensor(uint8_t oneWirePin)
      : _oneWire(oneWirePin), _sensors(&_oneWire) {}

  void Begin() { _sensors.begin(); }

  /// Returns false (leaving `outCelsius` untouched) if the probe is disconnected.
  bool TryRead(float& outCelsius) {
    _sensors.requestTemperatures();
    const float tempC = _sensors.getTempCByIndex(0);
    if (tempC == DEVICE_DISCONNECTED_C) {
      return false;
    }
    outCelsius = tempC;
    return true;
  }

 private:
  OneWire _oneWire;
  DallasTemperature _sensors;
};
