#include "FanController.h"

bool FanController::Update(float loadVoltage, float temperature,
                            float humidity, unsigned long nowMs,
                            String& outReason) {
  // 1) Hysteresis: battery protection with recovery threshold.
  if (loadVoltage < VoltageTurnOff) {
    _lowVoltageLockout = true;
    outReason = "Voltage below cut-off, fan OFF";
    _fanIsOn = false;
    return _fanIsOn;
  }

  if (_lowVoltageLockout && loadVoltage < VoltageTurnBackOn) {
    outReason = "Low voltage lockout active, waiting for recovery";
    _fanIsOn = false;
    return _fanIsOn;
  }

  // Voltage recovered: exit lockout and proceed to normal logic
  _lowVoltageLockout = false;

  // 2) After turning on, hold ON briefly so readings can settle.
  const bool inSettleWindow =
      _fanIsOn && ((nowMs - _fanTurnedOnAtMs) < FanOnSettleMs);
  if (inSettleWindow) {
    outReason = "Settle window active, holding fan ON";
    return _fanIsOn;
  }

  const bool hasTemp = !isnan(temperature);
  const bool hasHumidity = !isnan(humidity);
  const bool tempHigh = hasTemp && (temperature >= TempThresholdOn);
  const bool tempLow = hasTemp && (temperature < TempLowCutoff);
  const bool tempMid =
      hasTemp && (temperature >= TempLowCutoff) && (temperature < TempThresholdOn);
  const bool humidityHigh = hasHumidity && (humidity >= HumidityHigh);
  const bool humidityLow = hasHumidity && (humidity < HumidityHigh);

  bool shouldBeOn;
  // 3) High humidity: always ON.
  if (humidityHigh) {
    outReason = "High humidity, fan ON";
    shouldBeOn = true;
  } else if (tempHigh) {
    // 4) High temperature: always ON.
    outReason = "High temperature, fan ON";
    shouldBeOn = true;
  } else if (tempMid) {
    // 5) Temperature between 15C and 18C: ON.
    outReason = "Temp 15-18C, fan ON";
    shouldBeOn = true;
  } else if (tempLow && humidityLow) {
    // 6) Turn OFF only when temp is low and humidity is low.
    outReason = "Temp low + humidity low, fan OFF";
    shouldBeOn = false;
  } else {
    // 7) For all other valid combinations, keep ventilation ON.
    outReason = "Defaulting fan ON for non-low-low conditions";
    shouldBeOn = true;
  }

  if (!_fanIsOn && shouldBeOn) {
    _fanTurnedOnAtMs = nowMs;
  }
  _fanIsOn = shouldBeOn;
  return _fanIsOn;
}
