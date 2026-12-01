#pragma once
#include <stdint.h>

/// Decides whether the light should be on: on once it's dark (the solar panel
/// can no longer charge the battery), off in daylight, and always off when the
/// battery is too low. Pure logic, no hardware — App feeds it readings each
/// cycle and applies the answer to the relay.
///
/// Both decisions use hysteresis (separate on/off thresholds) so the light
/// doesn't flicker at dusk or when the battery voltage recovers after the
/// load is cut. Darkness also has to persist for ConfirmCycles in a row, so a
/// passing cloud doesn't switch it.
class LightController {
 public:
  /// Feeds one cycle of readings; returns true when the light should be on.
  bool Update(float solarVoltage, uint8_t batteryPercent);

  bool IsDark() const { return _isDark; }
  bool IsBatteryLow() const { return _isBatteryLow; }

 private:
  void UpdateDarkness(float solarVoltage);
  void UpdateBatteryProtection(uint8_t batteryPercent);

  bool _isDark = false;
  bool _isBatteryLow = false;
  uint8_t _cyclesWantingFlip = 0;

  // 18V panel: well above the 3S battery (~12.6V) while it can charge.
  // Tune these from the logged solar voltage at dusk/dawn.
  static constexpr float DarkBelowVolts = 12.0f;
  static constexpr float DaylightAboveVolts = 15.0f;
  static constexpr uint8_t ConfirmCycles = 12;  // x 5s cycle = 1 minute

  static constexpr uint8_t BatteryCutoffPercent = 15;
  static constexpr uint8_t BatteryResumePercent = 25;
};
