#pragma once
#include <stdint.h>

/// Wire constants of the OpenDisplay BLE protocol (the subset this node
/// implements). Source of truth: OpenDisplay's opendisplay_protocol.h.
///
/// Requests are [opcode:2 big-endian][payload...]. Responses and notifications
/// are [status][opcode echo (low byte)][data...].
namespace OpenDisplay {

/// BLE company id (and GATT service / characteristic id) used by OpenDisplay.
constexpr uint16_t CompanyId = 0x2446;

/// Largest frame on the wire: the ATT MTU, counting opcode and handle.
constexpr uint16_t MaxFrameLength = 256;

enum class Command : uint16_t {
  ConfigRead = 0x0040,
  FirmwareVersion = 0x0043,
  ReadManufacturerData = 0x0044,
  DirectWriteStart = 0x0070,
  DirectWriteData = 0x0071,
  DirectWriteEnd = 0x0072,
  PartialWriteStart = 0x0076,
};

/// First byte of every response.
enum class Status : uint8_t {
  Ack = 0x00,
  Nack = 0xFF,
};

/// Second byte of a response: the low byte of the command it answers, plus two
/// unsolicited notifications that report how the panel refresh went.
enum class Echo : uint8_t {
  ConfigRead = 0x40,
  FirmwareVersion = 0x43,
  ReadManufacturerData = 0x44,
  DirectWriteStart = 0x70,
  DirectWriteData = 0x71,
  DirectWriteEnd = 0x72,
  RefreshSuccess = 0x73,
  RefreshTimeout = 0x74,
  PartialWriteStart = 0x76,
};

/// Reason byte of a NACK to PartialWriteStart. Scoped to that opcode: the same
/// values mean different things for other commands.
enum class PartialError : uint8_t {
  EtagMismatch = 0x01,
  RectOutOfBounds = 0x03,
  RectNotAligned = 0x04,
  UnsupportedFlags = 0x05,
  BadStream = 0x06,
  Unsupported = 0x07,
};

/// Meaning of the first payload byte of DirectWriteEnd.
enum class RefreshMode : uint8_t {
  Full = 0,
  Fast = 1,
};

}  // namespace OpenDisplay
