#include <Wire.h>
#include <bluefruit.h>

#include "../sensors/ina3221.h"
#include "../sensors/sht4x.h"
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
#define DELAY_MS 10000  // 5s
// AIR, the air pump
char device_name[] = "AIR-FAN";

// set to extended mode by setting to true, esphome does not support extended yet!
BTHome bthome(false);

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
  float solar_in_current = ina3221_getCurrentMilliAmps(SOLAR_IN);
  Serial.print("Solar In: ");
  Serial.print(solar_in_voltage);
  Serial.print("V, ");
  Serial.print(solar_in_current);
  Serial.println("mA");
  bthome.addMeasurement(ID_VOLTAGE, solar_in_voltage);           // 3
  bthome.addMeasurement(ID_CURRENT, solar_in_current / 1000);  // 3
#endif
#ifdef TO_BATTERY
  float to_battery_voltage = ina3221_getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221_getCurrentMilliAmps(TO_BATTERY);
  Serial.print("To Battery: ");
  Serial.print(to_battery_voltage);
  Serial.print("V, ");
  Serial.print(to_battery_current);
  Serial.println("mA");
  bthome.addMeasurement(ID_VOLTAGE, to_battery_voltage);           // 3
  bthome.addMeasurement(ID_CURRENT, to_battery_current / 1000);  // 3
#endif
  float load_voltage = ina3221_getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221_getCurrentMilliAmps(LOAD_CHANNEL);
  Serial.print("Load: ");
  Serial.print(load_voltage);
  Serial.print("V, ");
  Serial.print(load_current);
  Serial.println("mA");
  bthome.addMeasurement(ID_VOLTAGE, load_voltage);           // 3
  bthome.addMeasurement(ID_CURRENT, load_current / 1000);  // 3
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

  Serial.println("Sending info");
  bthome.sendPacket();
  delay(DELAY_MS);  // Check every 5 seconds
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

  Serial.println("Sending info");
  bthome.sendPacket();
  delay(DELAY_MS);  // Check every 5 seconds

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));
}
