#include <Wire.h>
#include <bluefruit.h>
// override the default
#define INA3221_ADDR 0x44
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
#define DELAY_MS 5000  // 5s

// Fan control thresholds — tune these to suit the greenhouse
const float VOLTAGE_TURN_OFF = 10.0f;   // Hard cut-off (under load)
const float HUMIDITY_HIGH = 75.0f;      // Turn fan on above this %RH
const float TEMP_LOW_CUTOFF = 15.0f;    // Below this is considered low temp
const float TEMP_THRESHOLD_ON = 18.0f;  // Turn fan on above this temperature
const unsigned long FAN_ON_SETTLE_MS =
    10UL * 1000UL;  // After turning fan on, wait for readings to stabilize

// AIR, the air pump
char device_name[] = "AIR-FAN";

// set to extended mode by setting to true, esphome does not support extended
// yet!
BTHome bthome(false);

void printToSerial(const String &msg) { Serial.println(msg); }

bool decideFanState(float loadVoltage, float temperature, float humidity,
                    bool fanIsOn, unsigned long fanTurnedOnAt,
                    unsigned long now, const char *&reason) {
  // 1) Battery protection always wins, regardless of any other condition.
  if (loadVoltage < VOLTAGE_TURN_OFF) {
    reason = "Voltage below cut-off, fan OFF";
    return false;
  }

  // 2) After turning on, hold ON briefly so readings can settle.
  bool inSettleWindow = fanIsOn && ((now - fanTurnedOnAt) < FAN_ON_SETTLE_MS);
  if (inSettleWindow) {
    reason = "Settle window active, holding fan ON";
    return true;
  }

  bool hasTemp = !isnan(temperature);
  bool hasHumidity = !isnan(humidity);
  bool tempHigh = hasTemp && (temperature >= TEMP_THRESHOLD_ON);
  bool tempLow = hasTemp && (temperature < TEMP_LOW_CUTOFF);
  bool tempMid = hasTemp && (temperature >= TEMP_LOW_CUTOFF) &&
                 (temperature < TEMP_THRESHOLD_ON);
  bool humidityHigh = hasHumidity && (humidity >= HUMIDITY_HIGH);
  bool humidityLow = hasHumidity && (humidity < HUMIDITY_HIGH);

  // 3) High humidity: always ON.
  if (humidityHigh) {
    reason = "High humidity, fan ON";
    return true;
  }

  // 4) High temperature: always ON.
  if (tempHigh) {
    reason = "High temperature, fan ON";
    return true;
  }

  // 5) Temperature between 15C and 18C: ON.
  if (tempMid) {
    reason = "Temp 15-18C, fan ON";
    return true;
  }

  // 6) Turn OFF only when temp is low and humidity is low.
  if (tempLow && humidityLow) {
    reason = "Temp low + humidity low, fan OFF";
    return false;
  }

  // 7) For all other valid combinations, keep ventilation ON.
  reason = "Defaulting fan ON for non-low-low conditions";
  return true;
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
  }
  Serial.println("Found SHT4x sensor");
#endif
  if (!ina3221_init()) {
    Serial.println("Couldn't init INA3221");
  }
  Serial.println("Found INA3221");

  bthome.begin(device_name);
}
void scanI2C() {
  Serial.println("Scanning I2C bus...");
  int deviceCount = 0;
  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print("  Found device at 0x");
      if (addr < 16) Serial.print("0");
      Serial.println(addr, HEX);
      deviceCount++;
    }
  }
  if (deviceCount == 0) {
    Serial.println("  No I2C devices found.");
  } else {
    Serial.print("  Total devices found: ");
    Serial.println(deviceCount);
  }
}
void loop() {
  // enable to have simple scanning
  // scanI2C();
#ifdef SOLAR_IN
  float solar_in_voltage = ina3221_getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221_getCurrentMilliAmps(SOLAR_IN);
  Serial.print("Solar In: ");
  Serial.print(solar_in_voltage);
  Serial.print("V, ");
  Serial.print(solar_in_current);
  Serial.println("mA");
  bthome.addMeasurement(ID_VOLTAGE, solar_in_voltage);         // 3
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
  bthome.addMeasurement(ID_VOLTAGE, to_battery_voltage);         // 3
  bthome.addMeasurement(ID_CURRENT, to_battery_current / 1000);  // 3
#endif
  float load_voltage = ina3221_getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221_getCurrentMilliAmps(LOAD_CHANNEL);
  Serial.print("Load: ");
  Serial.print(load_voltage);
  Serial.print("V, ");
  Serial.print(load_current);
  Serial.println("mA");
  bthome.addMeasurement(ID_VOLTAGE, load_voltage);         // 3
  bthome.addMeasurement(ID_CURRENT, load_current / 1000);  // 3
  float temperature = NAN;
  float humidity = NAN;
#ifdef TEMP_HUM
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
  // Persistent state across loop iterations
  static bool fanIsOn = false;
  static unsigned long fanTurnedOnAt = 0;  // Track when fan was last turned on

  unsigned long now = millis();
  const char *decisionReason = "";
  bool shouldBeOn = decideFanState(load_voltage, temperature, humidity, fanIsOn,
                                   fanTurnedOnAt, now, decisionReason);
  printToSerial(decisionReason);

  if (!fanIsOn && shouldBeOn) {
    fanTurnedOnAt = now;
  }
  fanIsOn = shouldBeOn;

  if (digitalRead(RELAY_PIN) != fanIsOn) {
    digitalWrite(RELAY_PIN, fanIsOn);
  }
  Serial.print("Relay: ");
  Serial.println(digitalRead(RELAY_PIN) ? "ON" : "OFF");
  bthome.addMeasurement_state(STATE_POWER_ON, digitalRead(RELAY_PIN));  // 1

  Serial.println("Sending info");
  bthome.sendPacket();
  delay(DELAY_MS);  // Check every 5 seconds

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));
}
