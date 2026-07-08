#pragma once
#include <Arduino.h>

/// Pulse-counting flow sensor (YF-B1 style: one pulse train on a digital
/// pin). Counts on a hardware interrupt, so reads must go through
/// PulseCount() (which disables interrupts briefly for an atomic read) —
/// never read the raw counter directly.
class FlowSensor {
 public:
  void Begin(uint8_t pin);

  /// Total pulses seen since Begin(), read atomically.
  uint32_t PulseCount() const;

  static float PulsesToLiters(uint32_t pulses) { return pulses / PulsesPerLiter; }

 private:
  static void OnPulseRising();

  static FlowSensor* _instance;
  volatile uint32_t _pulses = 0;

  // YF-B1 datasheet: frequency(Hz) ~= 11 * flow(L/min) => pulses/liter = 11*60.
  static constexpr float PulsesPerLiter = 660.0f;
};
