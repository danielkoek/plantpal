#include "BTHome.h"

#include <Arduino.h>
#include <string.h>

#include "Log.h"

static BTHomeBLE_Bluefruit gDefaultBackend;

BTHome::BTHome(bool useExtended)
    : _ble(&gDefaultBackend),
      _extended(useExtended),
      _sensorDataIdx(0),
      _sortEnabled(false),
      _lastObjectId(BthomeId::Packet) {
  memset(_sensorData, 0, sizeof(_sensorData));
}

BTHome::BTHome(BTHomeBLE& backend, bool useExtended)
    : _ble(&backend),
      _extended(useExtended),
      _sensorDataIdx(0),
      _sortEnabled(false),
      _lastObjectId(BthomeId::Packet) {
  memset(_sensorData, 0, sizeof(_sensorData));
}

void BTHome::Begin(const char* deviceName, int8_t txPower) {
  if (!_ble) {
    Log::Error("BTHome: No BLE backend available");
    return;
  }
  _ble->Init(deviceName, txPower);
}

void BTHome::ResetMeasurement() {
  _sensorDataIdx = 0;
  _lastObjectId = BthomeId::Packet;
  _sortEnabled = false;
}

void BTHome::AddMeasurementState(BthomeId id, uint8_t state, uint8_t steps) {
  if ((_sensorDataIdx + 2 + (steps > 0 ? 1 : 0)) > MaxMeasurementLen()) {
    Log::Warn(
        "BTHome: packet full, auto-flushing. Call SendPacket() earlier to "
        "avoid split.");
    SendPacket();
    AddMeasurementState(id, state, steps);
    return;
  }

  _sensorData[_sensorDataIdx++] = static_cast<uint8_t>(id);
  _sensorData[_sensorDataIdx++] = state;
  if (steps > 0) {
    _sensorData[_sensorDataIdx++] = steps;
  }
  if (!_sortEnabled && id < _lastObjectId) _sortEnabled = true;
  _lastObjectId = id;
}

void BTHome::AddMeasurement(BthomeId id, uint64_t value) {
  uint8_t size = GetByteCount(id);
  uint16_t factor = GetScaleFactor(id);
  if ((_sensorDataIdx + size + 1) > MaxMeasurementLen()) {
    Log::Warn(
        "BTHome: packet full, auto-flushing. Call SendPacket() earlier to "
        "avoid split.");
    SendPacket();
    AddMeasurement(id, value);
    return;
  }

  _sensorData[_sensorDataIdx++] = static_cast<uint8_t>(id);
  uint64_t scaled = value * factor;
  for (uint8_t i = 0; i < size; i++) {
    _sensorData[_sensorDataIdx++] =
        static_cast<uint8_t>((scaled >> (8 * i)) & 0xFF);
  }
  if (!_sortEnabled && id < _lastObjectId) _sortEnabled = true;
  _lastObjectId = id;
}

void BTHome::AddMeasurement(BthomeId id, float value) {
  uint8_t size = GetByteCount(id);
  uint16_t factor = GetScaleFactor(id);
  if ((_sensorDataIdx + size + 1) > MaxMeasurementLen()) {
    Log::Warn(
        "BTHome: packet full, auto-flushing. Call SendPacket() earlier to "
        "avoid split.");
    SendPacket();
    AddMeasurement(id, value);
    return;
  }

  uint64_t scaled = static_cast<uint64_t>(value * factor);
  _sensorData[_sensorDataIdx++] = static_cast<uint8_t>(id);
  for (uint8_t i = 0; i < size; i++) {
    _sensorData[_sensorDataIdx++] =
        static_cast<uint8_t>((scaled >> (8 * i)) & 0xFF);
  }
  if (!_sortEnabled && id < _lastObjectId) _sortEnabled = true;
  _lastObjectId = id;
}

void BTHome::AddMeasurement(BthomeId id, const uint8_t* value, uint8_t size) {
  if ((_sensorDataIdx + size + 1) > MaxMeasurementLen()) {
    Log::Warn(
        "BTHome: packet full, auto-flushing. Call SendPacket() earlier to "
        "avoid split.");
    SendPacket();
    AddMeasurement(id, value, size);
    return;
  }

  _sensorData[_sensorDataIdx++] = static_cast<uint8_t>(id);
  _sensorData[_sensorDataIdx++] = size;
  for (uint8_t i = 0; i < size; i++) {
    _sensorData[_sensorDataIdx++] = value[i];
  }
  if (!_sortEnabled && id < _lastObjectId) _sortEnabled = true;
  _lastObjectId = id;
}

void BTHome::SendPacket() {
  if (_sensorDataIdx > 0) {
    StartAdvertising();
    ResetMeasurement();
  }
}

void BTHome::SortSensorData() {
  struct DataBlock {
    uint8_t objectId;
    uint8_t data[4];
    uint8_t dataLen;
  };
  DataBlock blocks[BthomeExtendedMaxLen / 2 + 1];
  uint16_t blockCount = 0;

  for (uint16_t j = 0; j < _sensorDataIdx;) {
    DataBlock& block = blocks[blockCount++];
    block.objectId = _sensorData[j];
    if (_sensorData[j] == static_cast<uint8_t>(BthomeId::EventDimmer)) {
      block.dataLen =
          _sensorData[j + 1] == static_cast<uint8_t>(BthomeDimmerEvent::None)
              ? 1
              : 2;
    } else {
      block.dataLen = GetByteCount(static_cast<BthomeId>(_sensorData[j]));
    }
    for (uint8_t k = 0; k < block.dataLen; k++) {
      block.data[k] = _sensorData[j + 1 + k];
    }
    j += block.dataLen + 1;
  }

  if (blockCount > 1) {
    for (uint16_t i = 0; i < blockCount - 1; i++) {
      for (uint16_t j = 0; j < blockCount - 1 - i; j++) {
        if (blocks[j].objectId > blocks[j + 1].objectId) {
          DataBlock temp = blocks[j];
          blocks[j] = blocks[j + 1];
          blocks[j + 1] = temp;
        }
      }
    }
    uint16_t j = 0;
    for (uint16_t i = 0; i < blockCount && j < _sensorDataIdx; i++) {
      _sensorData[j] = blocks[i].objectId;
      for (uint8_t k = 0; k < blocks[i].dataLen; k++) {
        _sensorData[j + 1 + k] = blocks[i].data[k];
      }
      j += blocks[i].dataLen + 1;
    }
  }
}

void BTHome::StartAdvertising() {
  if (_sortEnabled) SortSensorData();

  // Build BTHome service data: UUID16(2) + device_info(1) + measurements
  uint8_t serviceData[BthomeExtendedMaxLen + 3];
  uint16_t pos = 0;

  // UUID16 little-endian
  serviceData[pos++] = BthomeUuid16Service & 0xFF;
  serviceData[pos++] = (BthomeUuid16Service >> 8) & 0xFF;
  // Device info byte (BTHome v2, no encryption)
  serviceData[pos++] = BthomeNoEncrypt;
  // Sensor measurements
  for (uint16_t i = 0; i < _sensorDataIdx; i++) {
    serviceData[pos++] = _sensorData[i];
  }

  String hexDump;
  for (uint16_t i = 0; i < _sensorDataIdx; i++) {
    if (_sensorData[i] < 0x10) hexDump += "0";
    hexDump += String(_sensorData[i], HEX) + " ";
  }
  Log::Info("BTHome: data_len=" + String(_sensorDataIdx) + " data=" + hexDump);

  if (!_ble) {
    Log::Error("BTHome: No BLE backend");
    return;
  }

  if (!_ble->UpdateAdvertising(serviceData, pos)) {
    Log::Error("BTHome: Failed to start advertising");
    return;
  }

  uint8_t mac[6];
  String macStr = "unknown";
  if (_ble->GetAddress(mac)) {
    macStr = "";
    for (int8_t i = 5; i >= 0; i--) {
      if (mac[i] < 0x10) macStr += "0";
      macStr += String(mac[i], HEX);
      if (i > 0) macStr += ":";
    }
  }
  Log::Info("BTHome: Advertising started | MAC: " + macStr);
}

uint8_t BTHome::GetByteCount(BthomeId id) const {
  switch (id) {
    case BthomeId::Packet:
    case BthomeId::Battery:
    case BthomeId::Count:
    case BthomeId::Humidity:
    case BthomeId::Moisture:
    case BthomeId::Uv:
    case BthomeId::StateBatteryLow:
    case BthomeId::StateBatteryCharging:
    case BthomeId::StateCo:
    case BthomeId::StateCold:
    case BthomeId::StateConnectivity:
    case BthomeId::StateDoor:
    case BthomeId::StateGarageDoor:
    case BthomeId::StateGasDetected:
    case BthomeId::StateGenericBoolean:
    case BthomeId::StateHeat:
    case BthomeId::StateLight:
    case BthomeId::StateLock:
    case BthomeId::StateMoisture:
    case BthomeId::StateMotion:
    case BthomeId::StateMoving:
    case BthomeId::StateOccupancy:
    case BthomeId::StateOpening:
    case BthomeId::StatePlug:
    case BthomeId::StatePowerOn:
    case BthomeId::StatePresence:
    case BthomeId::StateProblem:
    case BthomeId::StateRunning:
    case BthomeId::StateSafety:
    case BthomeId::StateSmoke:
    case BthomeId::StateSound:
    case BthomeId::StateTamper:
    case BthomeId::StateVibration:
    case BthomeId::StateWindow:
    case BthomeId::EventButton:
      return 1;
    case BthomeId::Duration:
    case BthomeId::Energy:
    case BthomeId::Gas:
    case BthomeId::Illuminance:
    case BthomeId::Power:
    case BthomeId::Pressure:
      return 3;
    case BthomeId::Count4:
    case BthomeId::Energy4:
    case BthomeId::Gas4:
    case BthomeId::Volume:
    case BthomeId::Water:
    case BthomeId::Timestamp:
      return 4;
    default:
      return 2;
  }
}

uint16_t BTHome::GetScaleFactor(BthomeId id) const {
  switch (id) {
    case BthomeId::DistanceM:
    case BthomeId::Rotation:
    case BthomeId::Temperature:
    case BthomeId::Voltage1:
    case BthomeId::Volume1:
    case BthomeId::Uv:
      return 10;
    case BthomeId::Dewpoint:
    case BthomeId::HumidityPrecise:
    case BthomeId::Illuminance:
    case BthomeId::Mass:
    case BthomeId::MassLb:
    case BthomeId::MoisturePrecise:
    case BthomeId::Power:
    case BthomeId::Pressure:
    case BthomeId::Speed:
    case BthomeId::TemperaturePrecise:
      return 100;
    case BthomeId::Current:
    case BthomeId::Duration:
    case BthomeId::Energy:
    case BthomeId::Energy4:
    case BthomeId::Gas:
    case BthomeId::Gas4:
    case BthomeId::Voltage:
    case BthomeId::Volume:
    case BthomeId::VolumeFlowRate:
    case BthomeId::Water:
      return 1000;
    default:
      return 1;
  }
}
