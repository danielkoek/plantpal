#pragma once
#include <Arduino.h>

/// Latching solenoid valve driven by an H-bridge: a brief reverse-polarity
/// pulse opens it, another pulse (reverse direction) closes it, and no power
/// is needed to hold either position. Owns the pulse timing state machine;
/// callers (the App) decide *when* to open/close based on schedule and flow
/// safety checks, this class only handles *how*.
enum class ValveState {
  ClosedIdle,
  OpeningPulse,
  OpenRunning,
  ClosingPulse,
  FaultLockout
};

class IrrigationValve {
 public:
  void Begin(uint8_t hBridgeIn1Pin, uint8_t hBridgeIn2Pin);

  /// Starts the open pulse. No-op if faulted or not currently closed.
  void BeginOpen(const char* reason, unsigned long nowMs);

  /// Starts the close pulse. `setFault` latches a fault (the node will not
  /// open again until power-cycled) — used for safety trips, not normal closes.
  /// No-op if already closing/closed.
  void BeginClose(const char* reason, bool setFault, unsigned long nowMs);

  /// Advances the pulse timing state machine. Call every loop.
  void Update(unsigned long nowMs);

  /// True once, the loop after a close pulse completes; false afterwards
  /// until the next close. Lets the App know when to reset its schedule timer.
  bool ConsumeCycleFinished();

  bool IsOpenOrOpening() const {
    return _state == ValveState::OpeningPulse || _state == ValveState::OpenRunning;
  }
  bool IsFaultActive() const { return _faultActive; }
  const char* FaultReason() const { return _faultReason; }
  ValveState State() const { return _state; }
  unsigned long OpenedAtMs() const { return _cycleOpenedAtMs; }

 private:
  void DriveStop();
  void DrivePulseOpen();
  void DrivePulseClose();

  uint8_t _in1Pin = 0;
  uint8_t _in2Pin = 0;

  ValveState _state = ValveState::ClosedIdle;
  unsigned long _pulseStartedAtMs = 0;
  unsigned long _cycleOpenedAtMs = 0;
  bool _cycleFinished = false;

  bool _faultActive = false;
  const char* _faultReason = "none";

  // Latching valve drive pulse length (reverse polarity to close).
  static constexpr unsigned long ValvePulseMs = 120;
};
