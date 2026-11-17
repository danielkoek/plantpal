#include "OpenDisplayConfig.h"

#include <string.h>

#include "OpenDisplayProtocol.h"

namespace {

// Wire layouts of the four packets a client requires (all little-endian).
// They mirror OpenDisplay's opendisplay_structs.h; sizes are asserted below.
#pragma pack(push, 1)
struct SystemConfig {
  uint16_t IcType;
  uint8_t CommunicationModes;
  uint8_t DeviceFlags;
  uint8_t PowerPin;
  uint8_t Reserved[15];
  uint8_t PowerPin2;
  uint8_t PowerPin3;
};

struct ManufacturerData {
  uint16_t ManufacturerId;
  uint8_t BoardType;
  uint8_t BoardRevision;
  uint16_t SimpleConfigDriverIndex;
  uint16_t SimpleConfigDisplayIndex;
  uint16_t SimpleConfigPowerIndex;
  uint8_t SimpleConfigConfiguredAt[6];
  uint8_t Reserved[6];
};

struct PowerOption {
  uint8_t PowerMode;
  uint8_t BatteryCapacityMah[3];
  uint16_t SleepTimeoutMs;
  uint8_t TxPower;
  uint8_t SleepFlags;
  uint8_t BatterySensePin;
  uint8_t BatterySenseEnablePin;
  uint8_t BatterySenseFlags;
  uint8_t CapacityEstimator;
  uint16_t VoltageScalingFactor;
  uint32_t DeepSleepCurrentUa;
  uint16_t DeepSleepTimeSeconds;
  uint8_t ChargeEnablePin;
  uint8_t ChargeStatePin;
  uint8_t ChargerFlags;
  uint16_t MinWakeTimeSeconds;
  uint8_t ScreenTimeoutSeconds;
  uint8_t Reserved[4];
};

struct DisplayConfig {
  uint8_t InstanceNumber;
  uint8_t DisplayTechnology;
  uint16_t PanelIcType;
  uint16_t PixelWidth;
  uint16_t PixelHeight;
  uint16_t ActiveWidthMm;
  uint16_t ActiveHeightMm;
  uint16_t LegacyTagType;
  uint8_t Rotation;
  uint8_t ResetPin;
  uint8_t BusyPin;
  uint8_t DcPin;
  uint8_t CsPin;
  uint8_t DataPin;
  uint8_t PartialUpdateSupport;
  uint8_t ColorScheme;
  uint8_t TransmissionModes;
  uint8_t ClkPin;
  uint8_t CsPin2;
  uint8_t ReservedPins[6];
  uint16_t FullUpdateMilliCoulombs;
  uint8_t Reserved[13];
};

struct PacketHeader {
  uint8_t Number;
  uint8_t Id;
};
#pragma pack(pop)

static_assert(sizeof(SystemConfig) == 22, "SystemConfig wire size");
static_assert(sizeof(ManufacturerData) == 22, "ManufacturerData wire size");
static_assert(sizeof(PowerOption) == 30, "PowerOption wire size");
static_assert(sizeof(DisplayConfig) == 46, "DisplayConfig wire size");

constexpr uint8_t ConfigVersion = 1;
constexpr uint8_t PinUnused = 0xFF;

enum class PacketId : uint8_t {
  System = 0x01,
  Manufacturer = 0x02,
  Power = 0x04,
  Display = 0x20,
};

constexpr uint16_t IcTypeNrf52840 = 1;
constexpr uint8_t CommunicationModeBle = 1u << 0;
constexpr uint8_t PowerModeUsb = 2;
constexpr uint8_t DisplayTechnologyEpaper = 1;
constexpr uint16_t PanelIcEp426Mono800x480 = 39;  // 4.26" B/W 800x480
constexpr uint8_t ColorSchemeMono = 0;
constexpr uint8_t PartialUpdateSupported = 1;
constexpr uint8_t TransmissionModeDirectWrite = 1u << 3;  // raw, uncompressed
constexpr uint8_t RotationNone = 0;
constexpr uint16_t ActiveWidthMm = 93;
constexpr uint16_t ActiveHeightMm = 56;

/// CRC-16/CCITT-FALSE, the checksum OpenDisplay uses over the config packet.
uint16_t Crc16(const uint8_t* data, size_t length, uint16_t crc) {
  for (size_t i = 0; i < length; i++) {
    crc ^= static_cast<uint16_t>(data[i]) << 8;
    for (uint8_t bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) ? static_cast<uint16_t>((crc << 1) ^ 0x1021)
                           : static_cast<uint16_t>(crc << 1);
    }
  }
  return crc;
}

/// Appends [number][id][payload] and returns the new write offset.
template <typename TPacket>
size_t AppendPacket(uint8_t* out, size_t offset, uint8_t number, PacketId id,
                    const TPacket& packet) {
  const PacketHeader header = {number, static_cast<uint8_t>(id)};
  memcpy(out + offset, &header, sizeof(header));
  memcpy(out + offset + sizeof(header), &packet, sizeof(packet));
  return offset + sizeof(header) + sizeof(packet);
}

}  // namespace

size_t OpenDisplayConfig::BuildConfig(uint8_t* out, size_t capacity) {
  constexpr size_t HeaderSize = 3;  // [length:2][version:1]
  constexpr size_t CrcSize = 2;
  constexpr size_t TotalSize =
      HeaderSize + 4 * sizeof(PacketHeader) + sizeof(SystemConfig) +
      sizeof(ManufacturerData) + sizeof(PowerOption) + sizeof(DisplayConfig) + CrcSize;
  static_assert(TotalSize <= MaxConfigSize, "raise MaxConfigSize");
  if (capacity < TotalSize) return 0;

  SystemConfig system = {};
  system.IcType = IcTypeNrf52840;
  system.CommunicationModes = CommunicationModeBle;
  system.PowerPin = PinUnused;
  system.PowerPin2 = PinUnused;
  system.PowerPin3 = PinUnused;

  ManufacturerData manufacturer = {};  // DIY, no presets

  PowerOption power = {};
  power.PowerMode = PowerModeUsb;
  power.BatterySensePin = PinUnused;
  power.BatterySenseEnablePin = PinUnused;
  power.ChargeEnablePin = PinUnused;
  power.ChargeStatePin = PinUnused;

  DisplayConfig display = {};
  display.DisplayTechnology = DisplayTechnologyEpaper;
  display.PanelIcType = PanelIcEp426Mono800x480;
  display.PixelWidth = PanelWidth;
  display.PixelHeight = PanelHeight;
  display.ActiveWidthMm = ActiveWidthMm;
  display.ActiveHeightMm = ActiveHeightMm;
  display.Rotation = RotationNone;
  display.ResetPin = display.BusyPin = display.DcPin = PinUnused;
  display.CsPin = display.DataPin = display.ClkPin = display.CsPin2 = PinUnused;
  display.PartialUpdateSupport = PartialUpdateSupported;
  display.ColorScheme = ColorSchemeMono;
  display.TransmissionModes = TransmissionModeDirectWrite;

  memset(out, 0, TotalSize);
  size_t offset = HeaderSize;
  out[2] = ConfigVersion;
  offset = AppendPacket(out, offset, 0, PacketId::System, system);
  offset = AppendPacket(out, offset, 1, PacketId::Manufacturer, manufacturer);
  offset = AppendPacket(out, offset, 2, PacketId::Power, power);
  offset = AppendPacket(out, offset, 3, PacketId::Display, display);

  // The checksum is computed as if the 2-byte length field were zero, then the
  // real total length (including the checksum) is patched in.
  const uint16_t crc = Crc16(out, offset, 0xFFFF);
  out[offset++] = static_cast<uint8_t>(crc & 0xFF);
  out[offset++] = static_cast<uint8_t>(crc >> 8);
  out[0] = static_cast<uint8_t>(offset & 0xFF);
  out[1] = static_cast<uint8_t>(offset >> 8);
  return offset;
}

void OpenDisplayConfig::BuildAdvertisement(uint8_t out[AdvertisementSize]) {
  // [company id:2][dynamic:11][chip temperature][battery low][status]
  memset(out, 0, AdvertisementSize);
  out[0] = static_cast<uint8_t>(OpenDisplay::CompanyId & 0xFF);
  out[1] = static_cast<uint8_t>(OpenDisplay::CompanyId >> 8);
  out[13] = 130;  // chip temperature, encoded (degrees C + 40) * 2 -> 25 C
}
