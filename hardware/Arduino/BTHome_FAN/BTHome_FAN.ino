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
const float VOLTAGE_TURN_OFF = 10.0f;  // Hard cut-off (under load)
const float VOLTAGE_TURN_ON =
  11.0f;  // Re-arm level (no-load voltage bounces up after cut-off)
const float MIN_TEMP_C =
  12.0f;                            // Below this it's too nippy — fan would only cool things down
const float HUMIDITY_HIGH = 75.0f;  // Turn fan on above this %RH
const float HUMIDITY_LOW = 60.0f;   // Turn fan off below this %RH (hysteresis)
const unsigned long FAN_COOLDOWN_MS =
  5UL * 60UL * 1000UL;  // Minimum off-time before fan can restart (5 min)
const unsigned long CIRCULATION_INTERVAL_MS =
  1UL * 60UL * 60UL * 1000UL;  // Run fan for circulation every 1 hour
const unsigned long CIRCULATION_DURATION_MS =
  15UL * 60UL * 1000UL;  // Run for 15 minutes each circulation cycle

// AIR, the air pump
char device_name[] = "AIR-FAN";

// set to extended mode by setting to true, esphome does not support extended
// yet!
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
  //scanI2C();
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
  bool relayStatus = digitalRead(RELAY_PIN);

  // Persistent state across loop iterations
  static bool fanIsOn = false;
  static unsigned long fanOffTime = 0;
  static unsigned long lastCirculationStart =
    0;  // millis() when last circulation run began
  static bool circulationRunning = false;

  bool shouldBeOn = fanIsOn;  // default: hold current state

  if (load_voltage < VOLTAGE_TURN_OFF) {
    // Battery too low — hard cut-off regardless of anything else
    shouldBeOn = false;
    circulationRunning = false;
    printToSerial("Voltage below cut-off, fan off");

  } else if (!isnan(temperature) && temperature < MIN_TEMP_C) {
    // Too cold — fan would just chill the greenhouse further
    shouldBeOn = false;
    circulationRunning = false;
    printToSerial("Too cold for ventilation");

  } else if (fanIsOn) {
    // Fan is running — keep it on until humidity drops to the lower threshold
    if (!isnan(humidity) && humidity < HUMIDITY_LOW) {
      shouldBeOn = false;
      printToSerial("Humidity acceptable, turning fan off");
    }

  } else {
    // Fan is off — check humidity trigger or periodic circulation
    unsigned long now = millis();
    bool cooldownDone = (now - fanOffTime) >= FAN_COOLDOWN_MS;

    if (circulationRunning) {
      // We're mid-circulation run — check if duration has elapsed
      if ((now - lastCirculationStart) >= CIRCULATION_DURATION_MS) {
        circulationRunning = false;
        printToSerial("Circulation run complete");
      } else {
        shouldBeOn = true;  // keep running until duration is up
      }
    } else if (cooldownDone && load_voltage >= VOLTAGE_TURN_ON) {
      if (!isnan(humidity) && humidity >= HUMIDITY_HIGH) {
        shouldBeOn = true;
        printToSerial("High humidity, turning fan on");
      } else if ((now - lastCirculationStart) >= CIRCULATION_INTERVAL_MS) {
        // Time for a periodic circulation run
        circulationRunning = true;
        lastCirculationStart = now;
        shouldBeOn = true;
        printToSerial("Periodic circulation run started");
      }
    }
  }

  // Record the moment the fan turns off so the cooldown timer starts
  if (fanIsOn && !shouldBeOn) {
    fanOffTime = millis();
  }
  fanIsOn = shouldBeOn;

  if (relayStatus != fanIsOn) {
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
