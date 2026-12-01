#include "LightController.h"

bool LightController::Update(float solarVoltage, uint8_t batteryPercent) {
  UpdateDarkness(solarVoltage);
  UpdateBatteryProtection(batteryPercent);
  return _isDark && !_isBatteryLow;
}

void LightController::UpdateDarkness(float solarVoltage) {
  const bool wantsFlip = _isDark ? solarVoltage > DaylightAboveVolts
                                 : solarVoltage < DarkBelowVolts;
  if (!wantsFlip) {
    _cyclesWantingFlip = 0;
    return;
  }

  _cyclesWantingFlip++;
  if (_cyclesWantingFlip >= ConfirmCycles) {
    _isDark = !_isDark;
    _cyclesWantingFlip = 0;
  }
}

void LightController::UpdateBatteryProtection(uint8_t batteryPercent) {
  if (_isBatteryLow) {
    _isBatteryLow = batteryPercent < BatteryResumePercent;
  } else {
    _isBatteryLow = batteryPercent < BatteryCutoffPercent;
  }
}
