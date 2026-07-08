#pragma once
#include <Arduino.h>

/// JSN-SR04T ultrasonic distance sensor in its UART mode: write 0x55 to
/// trigger a ping, then read back a 4-byte frame (high, low, checksum-low,
/// checksum) over the same serial line.
class UltrasonicDistanceSensor {
 public:
  void Begin(unsigned long baud = 9600) { Serial1.begin(baud, SERIAL_8N1); }

  /// Triggers a ping and reads the previous one's result. Returns false
  /// (leaving `outMillimeters` untouched) if no valid frame is ready yet.
  bool TryReadMillimeters(uint32_t& outMillimeters) {
    Serial1.write(0x55);  // start ping; result arrives in time for a later call

    if (Serial1.available() < 4) {
      return false;
    }

    uint8_t frame[4];
    Serial1.readBytes(frame, 4);
    const uint8_t checksum = (frame[0] + frame[1] + frame[2]) & 0x00FF;
    if (frame[3] != checksum) {
      return false;
    }

    outMillimeters = (static_cast<uint32_t>(frame[1]) << 8) + frame[2];
    return true;
  }
};
