#pragma once
#include <Arduino.h>

/// Decides whether the greenhouse ventilation fan should be on, from load
/// voltage (battery protection), temperature and humidity. Stateful so it
/// can hold the fan on briefly after switch-on while readings settle.
class FanController {
 public:
  /// Returns the fan's new on/off state for this cycle and writes a
  /// human-readable reason to `outReason` (for logging).
  bool Update(float loadVoltage, float temperature, float humidity,
              unsigned long nowMs, String& outReason);

  bool IsOn() const { return _fanIsOn; }

 private:
  bool _fanIsOn = false;
  bool _lowVoltageLockout = false;
  unsigned long _fanTurnedOnAtMs = 0;

  // Hard cut-off: battery protection (3S LiPo safe minimum)
  static constexpr float VoltageTurnOff = 9.8f;
  // Recovery threshold: only exit lockout when solar recovers to this level
  static constexpr float VoltageTurnBackOn = 11.1f;
  // Turn fan on above this %RH.
  static constexpr float HumidityHigh = 75.0f;
  // Below this is considered low temp.
  static constexpr float TempLowCutoff = 15.0f;
  // Turn fan on above this temperature.
  static constexpr float TempThresholdOn = 18.0f;
  // After turning fan on, wait for readings to stabilize before re-deciding.
  static constexpr unsigned long FanOnSettleMs = 10UL * 1000UL;
};
