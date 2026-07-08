#pragma once
#include <stdint.h>

/// Fixed-size rolling window of recent samples for one metric, used to draw a
/// sparkline. Once full, the oldest sample drops off as new ones arrive — like
/// a queue with a capacity. No dynamic allocation: the buffer lives inline.
class MetricHistory {
 public:
  /// Appends a sample, evicting the oldest once the window is full.
  void Add(float value);

  uint16_t Count() const { return _count; }

  /// Chronological access: At(0) is the oldest kept sample, At(Count()-1) the
  /// newest. Index must be < Count().
  float At(uint16_t index) const;

  float Min() const;
  float Max() const;

  // ~1 hour of history at a 30s sample interval.
  static constexpr uint16_t Capacity = 120;

 private:
  float _samples[Capacity] = {};
  uint16_t _head = 0;    // next write slot
  uint16_t _count = 0;   // valid samples, capped at Capacity
};
