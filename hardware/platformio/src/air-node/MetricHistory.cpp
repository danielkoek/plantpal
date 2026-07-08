#include "MetricHistory.h"

void MetricHistory::Add(float value) {
  _samples[_head] = value;
  _head = (_head + 1) % Capacity;
  if (_count < Capacity) _count++;
}

float MetricHistory::At(uint16_t index) const {
  // Oldest kept sample sits `_count` slots behind the write head.
  const uint16_t start = (_head + Capacity - _count) % Capacity;
  return _samples[(start + index) % Capacity];
}

float MetricHistory::Min() const {
  float result = At(0);
  for (uint16_t i = 1; i < _count; i++) {
    const float v = At(i);
    if (v < result) result = v;
  }
  return result;
}

float MetricHistory::Max() const {
  float result = At(0);
  for (uint16_t i = 1; i < _count; i++) {
    const float v = At(i);
    if (v > result) result = v;
  }
  return result;
}
