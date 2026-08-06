#pragma once
#include <Arduino.h>
// Pulls in the nRF52 core's bundled TinyUSB library so PlatformIO's library
// dependency finder wires up Serial-over-USB for every node (Adafruit's own
// examples do the same) — without this, Wire's nRF52 backend fails to find
// Adafruit_TinyUSB.h at compile time.
#include <Adafruit_TinyUSB.h>

/// Single, uniform logging path over Serial. Keeps log style consistent and
/// lets us compile logging out in one place. Prefer this over scattered
/// Serial.print calls (see CLAUDE.md).
namespace Log {

// Flip to 0 to compile all logging out (e.g. for a low-power production build).
#ifndef PLANTPAL_LOGGING
#define PLANTPAL_LOGGING 1
#endif

inline void Begin(uint32_t baud = 115200, uint32_t waitMs = 1500) {
#if PLANTPAL_LOGGING
  Serial.begin(baud);
  const uint32_t start = millis();
  while (!Serial && (millis() - start) < waitMs) {
    delay(10);  // give USB CDC a moment, but never hang a headless node
  }
#endif
}

inline void Info(const String& message) {
#if PLANTPAL_LOGGING
  Serial.print("[INFO] ");
  Serial.println(message);
#endif
}

inline void Warn(const String& message) {
#if PLANTPAL_LOGGING
  Serial.print("[WARN] ");
  Serial.println(message);
#endif
}

inline void Error(const String& message) {
#if PLANTPAL_LOGGING
  Serial.print("[ERR ] ");
  Serial.println(message);
#endif
}

inline void Debug(const String& message) {
#if PLANTPAL_LOGGING
  Serial.print("[DBG ] ");
  Serial.println(message);
#endif
}

}  // namespace Log
