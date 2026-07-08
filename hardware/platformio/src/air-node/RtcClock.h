#pragma once
#include <RTClib.h>

/// Wraps the DS3231 real-time clock. Owns the chip and hides RTClib behind a
/// C#-style TryGet API. On first power-up (or a dead backup battery) it seeds
/// itself from the firmware build time so callers see something sane until
/// the C# app pushes a real time over BLE.
class RtcClock {
 public:
  /// Starts the RTC. Returns false if the chip does not respond, in which case
  /// the node keeps running clock-less (see CLAUDE.md: degrade, don't hang).
  bool Begin();

  bool IsReady() const { return _ready; }

  /// Current time. Only valid when IsReady() — callers should check first.
  DateTime Now() { return _rtc.now(); }

  /// Formats the current time as "HH:MM" into `out`. Returns false when the RTC
  /// is unavailable, so callers can hide the clock instead of showing garbage.
  bool TryFormatTime(String& out);

 private:
  RTC_DS3231 _rtc;
  bool _ready = false;
};
