#pragma once
#include <BTHome.h>

/// Wraps the BTHome v2 lib behind a small, typed API shared by every node.
/// Each node's App calls BeginPacket(), adds whatever measurements it has
/// this cycle, then Send() — so per-node code never touches raw BTHome
/// object IDs directly.
///
/// `extendedAdvertising = true` routes to raw-SoftDevice extended adverts so
/// large payloads (e.g. the air node's full SEN66 set) fit one packet.
/// ESPHome's BLE proxy does not parse extended adverts yet, so nodes that
/// need to stay ESPHome-compatible must pass false.
class BthomeBroadcaster {
 public:
  /// `extendedAdvertising` is fixed at construction (the underlying BTHome
  /// lib picks its radio backend from it up front).
  explicit BthomeBroadcaster(bool extendedAdvertising = true)
      : _bthome(extendedAdvertising) {}

  /// Adds manufacturer-specific data (company id first, little-endian) to every
  /// extended advert. Call before Begin()'s first Send(); ignored when the
  /// backend cannot carry it.
  void SetManufacturerData(const uint8_t* data, uint8_t length);

  /// Starts BLE advertising under `deviceName`. Returns false if BLE init failed.
  bool Begin(const char* deviceName, int8_t txPower = 4);

  /// Resets the measurement buffer and adds an incrementing packet id, so the
  /// node stays visible (a heartbeat) even in cycles with no sensor data.
  void BeginPacket();

  void AddTemperature(float celsius);
  void AddHumidity(float percentRelative);
  /// Higher-resolution BTHome object ids (0.01 step vs 0.1) — used by the air
  /// node, whose SEN66 readings warrant the extra precision.
  void AddTemperaturePrecise(float celsius);
  void AddHumidityPrecise(float percentRelative);
  void AddVoltage(float volts);
  void AddCurrentAmps(float amps);
  void AddBatteryPercent(uint8_t percent);
  void AddPowerState(bool on);
  void AddDurationSeconds(uint32_t seconds);
  void AddDistanceMillimeters(uint32_t millimeters);
  void AddCo2(uint16_t ppm);
  void AddPm25(float microgramsPerM3);
  void AddPm10(float microgramsPerM3);

  /// Sends the packet built up since BeginPacket().
  void Send();

  /// When true, every AddX() call also logs the value it added via
  /// `Log::Debug`. Off by default — flip on per-node while chasing a
  /// telemetry bug, not left on for normal operation.
  void SetDebugLogging(bool enabled) { _debugLogging = enabled; }

 private:
  BTHome _bthome;
  bool _started = false;
  uint8_t _packetId = 0;
  bool _debugLogging = false;
};
