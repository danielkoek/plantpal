#pragma once
#include <stddef.h>
#include <stdint.h>

/// Describes this node to OpenDisplay clients (Home Assistant): the config
/// blob a client reads to learn the panel geometry and capabilities, and the
/// 16-byte manufacturer data that makes clients discover the device.
///
/// There is no flash-stored config: the panel is fixed, so both are built
/// from constants.
class OpenDisplayConfig {
 public:
  /// Native panel size (SSD1677 4.26" mono, landscape).
  static constexpr uint16_t PanelWidth = 800;
  static constexpr uint16_t PanelHeight = 480;

  static constexpr size_t MaxConfigSize = 160;
  static constexpr size_t AdvertisementSize = 16;

  /// Writes the outer config packet (header, packets, CRC) into `out` and
  /// returns its length, or 0 if `capacity` is too small.
  static size_t BuildConfig(uint8_t* out, size_t capacity);

  /// Writes the manufacturer data (company id first) used in adverts.
  static void BuildAdvertisement(uint8_t out[AdvertisementSize]);

  /// Firmware version reported to clients. Clients may gate features on it.
  static constexpr uint8_t FirmwareMajor = 1;
  static constexpr uint8_t FirmwareMinor = 4;
  static constexpr uint8_t FirmwarePatch = 0;
  static constexpr const char* FirmwareTag = "plantpal";
};
