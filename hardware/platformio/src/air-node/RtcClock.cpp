#include "RtcClock.h"

#include "Log.h"

bool RtcClock::Begin() {
  _ready = _rtc.begin();  // RTClib begins Wire itself; safe if already started
  if (!_ready) {
    Log::Warn("DS3231 not found — running without a clock");
    return false;
  }

  // Seed from build time on a fresh/flat battery, or if the stored time is
  // clearly stale (before this build). A real time arrives later over BLE.
  const DateTime buildTime(F(__DATE__), F(__TIME__));
  if (_rtc.lostPower() || _rtc.now() < buildTime) {
    _rtc.adjust(buildTime);
    Log::Info("DS3231 seeded from build time");
  }

  Log::Info("DS3231 ready");
  return _ready;
}

bool RtcClock::TryFormatTime(String& out) {
  if (!_ready) {
    return false;
  }

  const DateTime now = _rtc.now();
  char buffer[6];  // "HH:MM" + terminator
  snprintf(buffer, sizeof(buffer), "%02u:%02u", now.hour(), now.minute());
  out = buffer;
  return true;
}
