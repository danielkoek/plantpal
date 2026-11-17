#include "BTHomeBLE_Bluefruit.h"

#include <string.h>

#include "Log.h"

bool BTHomeBLE_Bluefruit::Init(const char* deviceName, int8_t txPower) {
  // Allow the largest ATT MTU so a connected client (e.g. an e-paper image
  // push) can use big writes. Must be configured before begin().
  Bluefruit.configPrphConn(MaxAttMtu, BLE_GAP_EVENT_LENGTH_DEFAULT,
                           BLE_GATTS_HVN_TX_QUEUE_SIZE_DEFAULT,
                           BLE_GATTC_WRITE_CMD_TX_QUEUE_SIZE_DEFAULT);
  Bluefruit.begin();
  Bluefruit.autoConnLed(false);
  Bluefruit.setTxPower(txPower);
  Bluefruit.setName(deviceName);

  // One-time advertising config. Re-applying these on every packet (as part
  // of the old stop/reconfigure/start cycle) reconfigures the advertising
  // set while it's being torn down and rebuilt — with two packets per loop
  // only ~150ms apart, that was enough to make the SoftDevice reject the
  // second start() outright, not just intermittently.
  Bluefruit.Advertising.restartOnDisconnect(true);
  Bluefruit.Advertising.setFastTimeout(30);
  return true;
}

bool BTHomeBLE_Bluefruit::UpdateAdvertising(const uint8_t* serviceData,
                                             uint16_t len,
                                             uint16_t interval625Us) {
  // A connected client owns the only peripheral link; connectable adverts
  // cannot restart until it disconnects.
  if (Bluefruit.connected()) return false;

  // Legacy overhead: 3(flags) + 2(AD header) = 5; leaves 26 bytes for svc data
  if (len > 26) {
    Log::Info("BTHomeBLE: svc_data_len=" + String(len) + " -> EXTENDED path");
    return UpdateExtended(serviceData, len, interval625Us);
  }
  Log::Info("BTHomeBLE: svc_data_len=" + String(len) + " -> LEGACY path");
  return UpdateLegacy(serviceData, len, interval625Us);
}

bool BTHomeBLE_Bluefruit::UpdateLegacy(const uint8_t* serviceData,
                                        uint16_t len,
                                        uint16_t interval625Us) {
  if (Bluefruit.Advertising.isRunning()) {
    Bluefruit.Advertising.stop();
  }
  Bluefruit.Advertising.clearData();
  Bluefruit.ScanResponse.clearData();

  Bluefruit.Advertising.addFlags(BLE_GAP_ADV_FLAGS_LE_ONLY_GENERAL_DISC_MODE);

  if (!Bluefruit.Advertising.addData(BLE_GAP_AD_TYPE_SERVICE_DATA, serviceData,
                                      len)) {
    Log::Error("BTHomeBLE: addData failed, svc_data_len=" + String(len));
    return false;
  }

  Bluefruit.ScanResponse.addName();
  Bluefruit.ScanResponse.addTxPower();
  Bluefruit.Advertising.setInterval(interval625Us, interval625Us);

  // stop() above only requests a stop; the SoftDevice may not have released
  // the radio yet, so an immediate start() can fail. Retry with a short
  // backoff rather than dropping the packet.
  for (uint8_t attempt = 0; attempt < 3; attempt++) {
    if (Bluefruit.Advertising.start(0)) return true;
    delay(10);
  }
  return false;
}

bool BTHomeBLE_Bluefruit::UpdateExtended(const uint8_t* serviceData,
                                          uint16_t len,
                                          uint16_t interval625Us) {
  // Stop any existing advertising on our extended handle
  if (_extAdvHandle != BLE_GAP_ADV_SET_HANDLE_NOT_SET) {
    sd_ble_gap_adv_stop(_extAdvHandle);
  }

  // Also stop legacy advertising if running
  if (Bluefruit.Advertising.isRunning()) {
    Bluefruit.Advertising.stop();
  }

  // Build full AD payload: Flags + Service Data
  // MUST be static - SoftDevice reads from this buffer while advertising
  static uint8_t advPayload[BLE_GAP_ADV_SET_DATA_SIZE_EXTENDED_MAX_SUPPORTED];
  uint16_t pos = 0;

  // Flags AD structure
  advPayload[pos++] = 0x02;  // length
  advPayload[pos++] = 0x01;  // type: Flags
  advPayload[pos++] = 0x06;  // LE General Discoverable + BR/EDR Not Supported

  // Service Data AD structure
  constexpr uint16_t payloadCapacity = sizeof(advPayload);
  if (pos + 2 + len > payloadCapacity) return false;
  advPayload[pos++] = static_cast<uint8_t>(len + 1);  // AD length
  advPayload[pos++] = 0x16;  // type: Service Data - 16-bit UUID
  memcpy(&advPayload[pos], serviceData, len);
  pos += len;

  // Complete Local Name AD structure
  char name[32];
  uint8_t nameLen = Bluefruit.getName(name, sizeof(name));
  if (nameLen > 0 && pos + 2 + nameLen <= payloadCapacity) {
    advPayload[pos++] = nameLen + 1;  // AD length
    advPayload[pos++] = 0x09;         // type: Complete Local Name
    memcpy(&advPayload[pos], name, nameLen);
    pos += nameLen;
  }

  // TX Power Level AD structure
  if (pos + 3 <= payloadCapacity) {
    advPayload[pos++] = 0x02;  // AD length
    advPayload[pos++] = 0x0A;  // type: TX Power Level
    advPayload[pos++] = static_cast<uint8_t>(Bluefruit.getTxPower());
  }

  // Manufacturer Specific Data AD structure (optional)
  if (_manufacturerDataLen > 0 && pos + 2 + _manufacturerDataLen <= payloadCapacity) {
    advPayload[pos++] = _manufacturerDataLen + 1;  // AD length
    advPayload[pos++] = 0xFF;                      // type: Manufacturer Specific Data
    memcpy(&advPayload[pos], _manufacturerData, _manufacturerDataLen);
    pos += _manufacturerDataLen;
  }

  // Configure extended advertising via SoftDevice directly.
  // Use CONNECTABLE type so iOS/CoreBluetooth reports the device
  // (NONSCANNABLE_NONSCANNABLE is invisible to iOS and some proxies).
  ble_gap_adv_params_t advParams = {};
  advParams.properties.type =
      BLE_GAP_ADV_TYPE_EXTENDED_CONNECTABLE_NONSCANNABLE_UNDIRECTED;
  advParams.p_peer_addr = NULL;
  advParams.filter_policy = BLE_GAP_ADV_FP_ANY;
  advParams.interval = interval625Us;
  advParams.duration = 0;  // advertise indefinitely
  advParams.primary_phy = BLE_GAP_PHY_1MBPS;
  advParams.secondary_phy = BLE_GAP_PHY_1MBPS;

  static ble_gap_adv_data_t gapAdv;
  gapAdv.adv_data.p_data = advPayload;
  gapAdv.adv_data.len = pos;
  gapAdv.scan_rsp_data.p_data = NULL;
  gapAdv.scan_rsp_data.len = 0;

  uint32_t err =
      sd_ble_gap_adv_set_configure(&_extAdvHandle, &gapAdv, &advParams);
  if (err != NRF_SUCCESS) {
    Log::Error("BTHomeBLE: adv_set_configure failed err=0x" + String(err, HEX));
    return false;
  }

  err = sd_ble_gap_tx_power_set(BLE_GAP_TX_POWER_ROLE_ADV, _extAdvHandle,
                                 Bluefruit.getTxPower());
  if (err != NRF_SUCCESS) {
    Log::Error("BTHomeBLE: tx_power_set failed err=0x" + String(err, HEX));
    return false;
  }

  err = sd_ble_gap_adv_start(_extAdvHandle, CONN_CFG_PERIPHERAL);
  if (err != NRF_SUCCESS) {
    Log::Error("BTHomeBLE: adv_start failed err=0x" + String(err, HEX));
    return false;
  }

  Log::Info("BTHomeBLE: Extended ADV started, payload=" + String(pos) +
             " bytes, handle=" + String(_extAdvHandle));
  return true;
}

void BTHomeBLE_Bluefruit::SetManufacturerData(const uint8_t* data, uint8_t len) {
  _manufacturerDataLen = (len > MaxManufacturerDataLen) ? MaxManufacturerDataLen : len;
  if (_manufacturerDataLen > 0) memcpy(_manufacturerData, data, _manufacturerDataLen);
}

bool BTHomeBLE_Bluefruit::GetAddress(uint8_t addr[6]) {
  ble_gap_addr_t gapAddr;
  if (sd_ble_gap_addr_get(&gapAddr) != NRF_SUCCESS) return false;
  memcpy(addr, gapAddr.addr, 6);
  return true;
}
