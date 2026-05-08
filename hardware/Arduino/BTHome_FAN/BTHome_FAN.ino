#include <Wire.h>

#include "BTHome.h"

const float maxBatteryVoltage = 12.6;  // Full 3S LiPo
const float minBatteryVoltage = 9.0;   // Empty 3S LiPo

#define RELAY_PIN D1
#define SOLAR_IN 0
#define TO_BATTERY 1
#define LOAD_CHANNEL 2
#define TEMP_HUM
#define MAX_RUN_LOGS 144
#define MAX_POWER_LOGS 50
#define DELAY_MS 10000  // 10s
// AIR, the air pump
char device_name[] = "AIR-FAN";

// ---- INA3221 bare I2C (addr 0x40) ----
#define INA3221_ADDR 0x40
#define INA3221_REG_CONFIG 0x00
#define INA3221_SHUNT_RESISTANCE 0.1f  // 0.1 Ohm shunt

static bool ina3221_write16(uint8_t reg, uint16_t value) {
  Wire.beginTransmission(INA3221_ADDR);
  Wire.write(reg);
  Wire.write((value >> 8) & 0xFF);
  Wire.write(value & 0xFF);
  return Wire.endTransmission() == 0;
}

static bool ina3221_read16(uint8_t reg, uint16_t *value) {
  Wire.beginTransmission(INA3221_ADDR);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((uint8_t)INA3221_ADDR, (uint8_t)2) != 2) return false;
  *value = (Wire.read() << 8) | Wire.read();
  return true;
}

static bool ina3221_init() {
  if (!ina3221_write16(INA3221_REG_CONFIG, 0x8000)) return false;  // reset
  delay(1);
  // Enable all 3 channels | 1 sample avg | 8.244ms bus conv | 8.244ms shunt
  // conv | continuous shunt+bus
  uint16_t config = 0b0111000111111111;
  return ina3221_write16(INA3221_REG_CONFIG, config);
}

static float ina3221_getBusVoltage(int channel) {
  uint16_t raw;
  if (!ina3221_read16(0x02 + channel * 2, &raw)) return 0;
  return (int16_t)raw / 1000.0f;
}

static float ina3221_getCurrentAmps(int channel) {
  uint16_t raw;
  if (!ina3221_read16(0x01 + channel * 2, &raw)) return 0;
  float shuntVoltage = (int16_t)raw * 40.0f / 8.0f / 1000000.0f;
  return shuntVoltage / INA3221_SHUNT_RESISTANCE;
}

// ---- SHT4x bare I2C (addr 0x44) ----
#define SHT4X_ADDR 0x44
#define SHT4X_CMD_MEASURE_HIGH 0xFD

static uint8_t sht4x_crc(const uint8_t *data, uint8_t len) {
  uint8_t crc = 0xFF;
  for (uint8_t i = 0; i < len; i++) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; b++) {
      crc = (crc & 0x80) ? (crc << 1) ^ 0x31 : (crc << 1);
    }
  }
  return crc;
}

static bool sht4x_init() {
  Wire.beginTransmission(SHT4X_ADDR);
  return Wire.endTransmission() == 0;
}

static bool sht4x_read(float *temperature, float *humidity) {
  Wire.beginTransmission(SHT4X_ADDR);
  Wire.write(SHT4X_CMD_MEASURE_HIGH);
  if (Wire.endTransmission() != 0) return false;
  delay(10);  // high-precision measurement time
  if (Wire.requestFrom((uint8_t)SHT4X_ADDR, (uint8_t)6) != 6) return false;
  uint8_t buf[6];
  for (int i = 0; i < 6; i++) buf[i] = Wire.read();
  if (sht4x_crc(buf, 2) != buf[2]) return false;
  if (sht4x_crc(buf + 3, 2) != buf[5]) return false;
  uint16_t rawTemp = (buf[0] << 8) | buf[1];
  uint16_t rawHum = (buf[3] << 8) | buf[4];
  *temperature = -45.0f + 175.0f * rawTemp / 65535.0f;
  *humidity = -6.0f + 125.0f * rawHum / 65535.0f;
  return true;
}

BTHome bthome;

void printToSerial(const String &msg) {
  Serial.println(msg);
}

void setup() {
  pinMode(PIN_LED, OUTPUT);
  pinMode(LED_BLUE, OUTPUT);
  // setup relay
  pinMode(RELAY_PIN, OUTPUT);
  // default to low
  digitalWrite(RELAY_PIN, LOW);

  Wire.begin();
#ifdef TEMP_HUM
  if (!sht4x_init()) {
    Serial.println("Couldn't find SHT4x");
    while (1) delay(1);
  }
  Serial.println("Found SHT4x sensor");
#endif
  if (!ina3221_init()) {
    Serial.println("Couldn't init INA3221");
    while (1) delay(1);
  }
  Serial.println("Found INA3221");
  bthome.begin(device_name);
}

void loop() {
#ifdef SOLAR_IN
  float solar_in_voltage = ina3221_getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221_getCurrentAmps(SOLAR_IN);
  Serial.print("Solar In: ");
  Serial.print(solar_in_voltage);
  Serial.print("V, ");
  Serial.print(solar_in_current);
  Serial.println("A");
  bthome.addMeasurement(ID_VOLTAGE, solar_in_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, solar_in_current);  // 3
#endif
#ifdef TO_BATTERY
  float to_battery_voltage = ina3221_getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221_getCurrentAmps(TO_BATTERY);
  Serial.print("To Battery: ");
  Serial.print(to_battery_voltage);
  Serial.print("V, ");
  Serial.print(to_battery_current);
  Serial.println("A");
  bthome.addMeasurement(ID_VOLTAGE, to_battery_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, to_battery_current);  // 3
#endif
  float load_voltage = ina3221_getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221_getCurrentAmps(LOAD_CHANNEL);
  Serial.print("Load: ");
  Serial.print(load_voltage);
  Serial.print("V, ");
  Serial.print(load_current);
  Serial.println("A");
  float batteryVoltage = load_voltage;
  batteryVoltage =
    constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  int batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100,
                           maxBatteryVoltage * 100, 0, 100);
  Serial.print("Battery: ");
  Serial.print(batteryPercent);
  Serial.println("%");
  bthome.addMeasurement(ID_BATTERY, (uint64_t)batteryPercent);  // 3
  bthome.addMeasurement(ID_VOLTAGE, load_voltage);              // 3
  bthome.addMeasurement(ID_CURRENT, load_current);              // 3
  // send it
  bthome.sendPacket();
#ifdef TEMP_HUM
  float temperature, humidity;
  if (sht4x_read(&temperature, &humidity)) {
    Serial.print("Temp: ");
    Serial.print(temperature);
    Serial.print("C, Humidity: ");
    Serial.print(humidity);
    Serial.println("%");
    bthome.addMeasurement(ID_TEMPERATURE, temperature);  // 3
    bthome.addMeasurement(ID_HUMIDITY, humidity);        // 3
  }
#endif
  bool relayStatus = digitalRead(RELAY_PIN);
  bool shouldBeOn = false;
  if (load_voltage < 10) {
    printToSerial("Voltage below 10V, not turning on");
  } else {
    shouldBeOn = true;
  }
  if (relayStatus != shouldBeOn) {
    digitalWrite(RELAY_PIN, shouldBeOn);
  }
  Serial.print("Relay: ");
  Serial.println(digitalRead(RELAY_PIN) ? "ON" : "OFF");
  bthome.addMeasurement_state(STATE_POWER_ON, digitalRead(RELAY_PIN));  // 1
  // make sure you sent it anyway
  bthome.sendPacket();

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));

  delay(DELAY_MS);  // Check every 10 seconds
}
