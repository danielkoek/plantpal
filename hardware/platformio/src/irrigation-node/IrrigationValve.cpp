#include "IrrigationValve.h"

#include <Log.h>

void IrrigationValve::Begin(uint8_t hBridgeIn1Pin, uint8_t hBridgeIn2Pin) {
  _in1Pin = hBridgeIn1Pin;
  _in2Pin = hBridgeIn2Pin;
  pinMode(_in1Pin, OUTPUT);
  pinMode(_in2Pin, OUTPUT);
  DriveStop();
}

void IrrigationValve::BeginOpen(const char* reason, unsigned long nowMs) {
  if (_faultActive || _state != ValveState::ClosedIdle) {
    return;
  }

  Log::Info(String("Opening valve: ") + reason);
  _pulseStartedAtMs = nowMs;
  DrivePulseOpen();
  _state = ValveState::OpeningPulse;
}

void IrrigationValve::BeginClose(const char* reason, bool setFault,
                                  unsigned long nowMs) {
  if (_state == ValveState::ClosingPulse || _state == ValveState::ClosedIdle) {
    return;
  }

  Log::Info(String("Closing valve: ") + reason);
  if (setFault) {
    _faultActive = true;
    _faultReason = reason;
  }

  _pulseStartedAtMs = nowMs;
  DrivePulseClose();
  _state = ValveState::ClosingPulse;
}

void IrrigationValve::Update(unsigned long nowMs) {
  switch (_state) {
    case ValveState::OpeningPulse:
      if (nowMs - _pulseStartedAtMs >= ValvePulseMs) {
        DriveStop();
        _state = ValveState::OpenRunning;
        _cycleOpenedAtMs = nowMs;
        Log::Info("Valve open pulse done, now monitoring flow");
      }
      break;

    case ValveState::ClosingPulse:
      if (nowMs - _pulseStartedAtMs >= ValvePulseMs) {
        DriveStop();
        _cycleFinished = true;
        if (_faultActive) {
          _state = ValveState::FaultLockout;
          Log::Warn(String("Fault lockout active: ") + _faultReason);
        } else {
          _state = ValveState::ClosedIdle;
          Log::Info("Cycle complete");
        }
      }
      break;

    default:
      break;
  }
}

bool IrrigationValve::ConsumeCycleFinished() {
  const bool finished = _cycleFinished;
  _cycleFinished = false;
  return finished;
}

void IrrigationValve::DriveStop() {
  digitalWrite(_in1Pin, LOW);
  digitalWrite(_in2Pin, LOW);
}

void IrrigationValve::DrivePulseOpen() {
  digitalWrite(_in1Pin, HIGH);
  digitalWrite(_in2Pin, LOW);
}

void IrrigationValve::DrivePulseClose() {
  digitalWrite(_in1Pin, LOW);
  digitalWrite(_in2Pin, HIGH);
}
