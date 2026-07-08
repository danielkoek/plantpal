#pragma once
#include <Arduino.h>

/// Thin wrapper around a digital output driving a relay/mosfet. Exists so
/// node code reads as "turn the fan/pump on" rather than raw digitalWrite
/// calls, and so relay state can be queried without re-reading the pin.
class Relay {
 public:
  /// Configures `pin` as OUTPUT and defaults it to off.
  void Begin(uint8_t pin) {
    _pin = pin;
    pinMode(_pin, OUTPUT);
    Set(false);
  }

  void Set(bool on) {
    _on = on;
    digitalWrite(_pin, on ? HIGH : LOW);
  }

  bool IsOn() const { return _on; }

 private:
  uint8_t _pin = 0;
  bool _on = false;
};
