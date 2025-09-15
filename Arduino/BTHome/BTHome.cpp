#include "Arduino.h"
#include <string>
#include <vector>
#include <bluefruit.h>
#include "BTHome.h"


void BTHome::begin(const char* device_name) {
  Bluefruit.begin();
  Bluefruit.setName(device_name);
  Bluefruit.ScanResponse.addName();
  /* Start Advertising
   * - Enable auto advertising if disconnected
   * - Interval:  fast mode = 20 ms, slow mode = 152.5 ms
   * - Timeout for fast mode is 30 seconds
   * - Start(timeout) with timeout = 0 will advertise forever (until connected)
   * 
   * For recommended advertising interval
   * https://developer.apple.com/library/content/qa/qa1931/_index.html   
   */
  Bluefruit.Advertising.restartOnDisconnect(true);
  Bluefruit.Advertising.setInterval(32, 244);  // in unit of 0.625 ms
  Bluefruit.Advertising.setFastTimeout(30);    // number of seconds in fast mode
  Bluefruit.Advertising.start(0);              // 0 = Don't stop advertising after n seconds


  resetMeasurement();
}


void BTHome::resetMeasurement() {
  this->m_sensorDataIdx = 0;
  this->last_object_id = 0;
  this->m_sortEnable = false;
}

void BTHome::addMeasurement_state(uint8_t sensor_id, uint8_t state, uint8_t steps) {
  if ((this->m_sensorDataIdx + 2 + (steps > 0 ? 1 : 0)) <= MEASUREMENT_MAX_LEN - 0) {
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(sensor_id & 0xff);
    this->m_sensorDataIdx++;
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(state & 0xff);
    this->m_sensorDataIdx++;
    if (steps > 0) {
      this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(steps & 0xff);
      this->m_sensorDataIdx++;
    }
    if (!this->m_sortEnable) {
      if (sensor_id < this->last_object_id) this->m_sortEnable = true;
    }
    last_object_id = sensor_id;
  } else {
    sendPacket();
    addMeasurement_state(sensor_id, state, steps);
  }
}

void BTHome::addMeasurement(uint8_t sensor_id, uint64_t value) {
  uint8_t size = getByteNumber(sensor_id);
  uint16_t factor = getFactor(sensor_id);
  if ((this->m_sensorDataIdx + size + 1) <= MEASUREMENT_MAX_LEN) {
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(sensor_id & 0xff);
    this->m_sensorDataIdx++;
    for (uint8_t i = 0; i < size; i++) {
      this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(((value * factor) >> (8 * i)) & 0xff);
      this->m_sensorDataIdx++;
    }
    if (!this->m_sortEnable) {
      if (sensor_id < this->last_object_id) this->m_sortEnable = true;
    }
    last_object_id = sensor_id;
  } else {
    sendPacket();
    addMeasurement(sensor_id, value);
  }
}

void BTHome::addMeasurement(uint8_t sensor_id, float value) {
  uint8_t size = getByteNumber(sensor_id);
  uint16_t factor = getFactor(sensor_id);
  if ((this->m_sensorDataIdx + size + 1) <= MEASUREMENT_MAX_LEN) {
    uint64_t value2 = static_cast<uint64_t>(value * factor);
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(sensor_id & 0xff);
    this->m_sensorDataIdx++;
    for (uint8_t i = 0; i < size; i++) {
      this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>((value2 >> (8 * i)) & 0xff);
      this->m_sensorDataIdx++;
    }
    if (!this->m_sortEnable) {
      if (sensor_id < this->last_object_id) this->m_sortEnable = true;
    }
    last_object_id = sensor_id;
  } else {
    sendPacket();
    addMeasurement(sensor_id, value);
  }
}

// TEXT and RAW data
void BTHome::addMeasurement(uint8_t sensor_id, uint8_t* value, uint8_t size) {
  if ((this->m_sensorDataIdx + size + 1) <= MEASUREMENT_MAX_LEN) {
    // Add sensor id
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(sensor_id & 0xff);
    this->m_sensorDataIdx++;
    // Add data size, 1 byte
    this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(size & 0xff);
    this->m_sensorDataIdx++;
    // Add data bytes
    for (uint8_t i = 0; i < size; i++) {
      this->m_sensorData[this->m_sensorDataIdx] = static_cast<byte>(value[i] & 0xff);
      this->m_sensorDataIdx++;
    }
    if (!this->m_sortEnable) {
      if (sensor_id < this->last_object_id) this->m_sortEnable = true;
    }
    last_object_id = sensor_id;
  } else {
    sendPacket();
    addMeasurement(sensor_id, value, size);
  }
}
void BTHome::sendPacket(uint32_t delay_ms) {
  if (this->m_sensorDataIdx > 0) {
    addPacketToAdv();
    if (!isAdvertising()) start();
    delay(delay_ms);
    resetMeasurement();
  }
}

void BTHome::sortSensorData() {
  uint8_t i, j, k, data_block_num;

  struct DATA_BLOCK {
    byte object_id;
    byte data[4];
    uint8_t data_len;
  };
  struct DATA_BLOCK data_block[MEASUREMENT_MAX_LEN / 2 + 1];
  struct DATA_BLOCK temp_data_block;

  for (i = 0, j = 0, data_block_num = 0; j < this->m_sensorDataIdx; i++) {
    //copy the object id
    data_block[i].object_id = this->m_sensorData[j];
    data_block_num++;
    //copy the data length
    if (this->m_sensorData[j] == EVENT_DIMMER) {
      if (this->m_sensorData[j + 1] == EVENT_DIMMER_NONE)
        data_block[i].data_len = 1;
      else
        data_block[i].data_len = 2;
    } else {
      data_block[i].data_len = getByteNumber(this->m_sensorData[j]);
    }
    //copy the data
    for (k = 0; k < data_block[i].data_len; k++) {
      data_block[i].data[k] = this->m_sensorData[j + 1 + k];
    }
    //move to the next object id location
    j = j + data_block[i].data_len + 1;
  }

  if (data_block_num > 1) {
    //bubble sort
    for (i = 0; i < data_block_num - 1; i++) {
      for (j = 0; j < data_block_num - 1 - i; j++) {
        if (data_block[j].object_id > data_block[j + 1].object_id) {
          memcpy(&temp_data_block, &data_block[j], sizeof(struct DATA_BLOCK));
          memcpy(&data_block[j], &data_block[j + 1], sizeof(struct DATA_BLOCK));
          memcpy(&data_block[j + 1], &temp_data_block, sizeof(struct DATA_BLOCK));
        }
      }
    }
    //copy the new order to m_sensorData array
    for (i = 0, j = 0; i < data_block_num && j < this->m_sensorDataIdx; i++) {
      this->m_sensorData[j] = data_block[i].object_id;
      for (k = 0; k < data_block[i].data_len; k++) {
        this->m_sensorData[j + 1 + k] = data_block[i].data[k];
      }
      j = j + data_block[i].data_len + 1;
    }
  }
}

void BTHome::addPacketToAdv() {
  //the Object ids have to be applied in numerical order (from low to high)
  if (this->m_sortEnable) sortSensorData();

  std::string payloadData = "";
  std::string serviceData = "";
  uint8_t i;

  //head
  payloadData += FLAG1;
  payloadData += FLAG2;
  payloadData += FLAG3;

  serviceData += SERVICE_DATA;  // DO NOT CHANGE -- Service Data - 16-bit UUID
  serviceData += UUID1;         // DO NOT CHANGE -- UUID
  serviceData += UUID2;         // DO NOT CHANGE -- UUID
  serviceData += NO_ENCRYPT;
  for (i = 0; i < this->m_sensorDataIdx; i++) {
    serviceData += this->m_sensorData[i];  // Add the sensor data to the Service Data
  }

  byte sd_length = serviceData.length();  // Generate the length of the Service Data
  payloadData += sd_length;               // Add the length of the Service Data
  payloadData += serviceData;             // Finalize the packet

  std::vector<uint8_t> data(payloadData.begin(), payloadData.end());
  Bluefruit.Advertising.setData(data.data(), data.size());
}

void BTHome::stop() {

  Bluefruit.Advertising.stop();
}

void BTHome::start(uint32_t duration) {
  Bluefruit.Advertising.start(duration);
}

bool BTHome::isAdvertising() {
  return Bluefruit.Advertising.isRunning();
}

uint8_t BTHome::getByteNumber(uint8_t sens) {
  switch (sens) {
    case ID_PACKET:
    case ID_BATTERY:
    case ID_COUNT:
    case ID_HUMIDITY:
    case ID_MOISTURE:
    case ID_UV:
    case STATE_BATTERY_LOW:
    case STATE_BATTERY_CHARHING:
    case STATE_CO:
    case STATE_COLD:
    case STATE_CONNECTIVITY:
    case STATE_DOOR:
    case STATE_GARAGE_DOOR:
    case STATE_GAS_DETECTED:
    case STATE_GENERIC_BOOLEAN:
    case STATE_HEAT:
    case STATE_LIGHT:
    case STATE_LOCK:
    case STATE_MOISTURE:
    case STATE_MOTION:
    case STATE_MOVING:
    case STATE_OCCUPANCY:
    case STATE_OPENING:
    case STATE_PLUG:
    case STATE_POWER_ON:
    case STATE_PRESENCE:
    case STATE_PROBLEM:
    case STATE_RUNNING:
    case STATE_SAFETY:
    case STATE_SMOKE:
    case STATE_SOUND:
    case STATE_TAMPER:
    case STATE_VIBRATION:
    case STATE_WINDOW:
    case EVENT_BUTTON:
      return 1;
      break;
    case ID_DURATION:
    case ID_ENERGY:
    case ID_GAS:
    case ID_ILLUMINANCE:
    case ID_POWER:
    case ID_PRESSURE:
      return 3;
      break;
    case ID_COUNT4:
    case ID_ENERGY4:
    case ID_GAS4:
    case ID_VOLUME:
    case ID_WATER:
    case ID_TIMESTAMP:
      return 4;
      break;
    default:
      return 2;
  }
}

uint16_t BTHome::getFactor(uint8_t sens) {
  switch (sens) {
    case ID_DISTANCEM:
    case ID_ROTATION:
    case ID_TEMPERATURE:
    case ID_VOLTAGE1:
    case ID_VOLUME1:
    case ID_UV:
      return 10;
      break;
    case ID_DEWPOINT:
    case ID_HUMIDITY_PRECISE:
    case ID_ILLUMINANCE:
    case ID_MASS:
    case ID_MASSLB:
    case ID_MOISTURE_PRECISE:
    case ID_POWER:
    case ID_PRESSURE:
    case ID_SPD:
    case ID_TEMPERATURE_PRECISE:
      return 100;
      break;
    case ID_CURRENT:
    case ID_DURATION:
    case ID_ENERGY:
    case ID_ENERGY4:
    case ID_GAS:
    case ID_GAS4:
    case ID_VOLTAGE:
    case ID_VOLUME:
    case ID_VOLUMEFR:
    case ID_WATER:
      return 1000;
      break;
    default:
      return 1;
  }
}
