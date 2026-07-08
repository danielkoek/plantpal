#include "FlowSensor.h"

FlowSensor* FlowSensor::_instance = nullptr;

void FlowSensor::Begin(uint8_t pin) {
  _instance = this;
  pinMode(pin, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(pin), OnPulseRising, RISING);
}

uint32_t FlowSensor::PulseCount() const {
  noInterrupts();
  const uint32_t pulses = _pulses;
  interrupts();
  return pulses;
}

void FlowSensor::OnPulseRising() {
  if (_instance != nullptr) {
    _instance->_pulses++;
  }
}
