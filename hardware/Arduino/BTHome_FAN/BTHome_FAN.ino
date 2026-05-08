#include <Adafruit_INA3221.h>

#include "Adafruit_SHT4x.h"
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
#ifdef TEMP_HUM
Adafruit_SHT4x sht4 = Adafruit_SHT4x();
#endif
Adafruit_INA3221 ina3221;
BTHome bthome;
// Helper for consistent output
void printToSerial(const String& msg) {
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
  if (!sht4.begin()) {
    Serial.println("Couldn't find SHT4x");
    while (1) delay(1);
  }
#endif
  Serial.println("Found SHT4x sensor");
  Serial.print("Serial number 0x");
  Serial.println(sht4.readSerial(), HEX);
  ina3221.begin(0x40, &Wire);
  bthome.begin(device_name);
}

void loop() {
#ifdef SOLAR_IN
  float solar_in_voltage = ina3221.getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221.getCurrentAmps(SOLAR_IN);
  bthome.addMeasurement(ID_VOLTAGE, solar_in_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, solar_in_current);  // 3
#endif
#ifdef TO_BATTERY
  float to_battery_voltage = ina3221.getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221.getCurrentAmps(TO_BATTERY);
  bthome.addMeasurement(ID_VOLTAGE, to_battery_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, to_battery_current);  // 3
#endif
  float load_voltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221.getCurrentAmps(LOAD_CHANNEL);
  float batteryVoltage = load_voltage;
  batteryVoltage =
    constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  int batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100,
                           maxBatteryVoltage * 100, 0, 100);
  bthome.addMeasurement(ID_BATTERY, (uint64_t)batteryPercent);  // 3
  bthome.addMeasurement(ID_VOLTAGE, load_voltage);              // 3
  bthome.addMeasurement(ID_CURRENT, load_current);              // 3
  // send it
  bthome.sendPacket();
#ifdef TEMP_HUM
  sensors_event_t humidity, temp;
  sht4.getEvent(&humidity, &temp);
  bthome.addMeasurement(ID_TEMPERATURE, temp.temperature);         // 3
  bthome.addMeasurement(ID_HUMIDITY, humidity.relative_humidity);  // 3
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
  bthome.addMeasurement_state(STATE_POWER_ON, digitalRead(RELAY_PIN));  // 1
  // make sure you sent it anyway
  bthome.sendPacket();

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));

  delay(DELAY_MS);  // Check every 10 seconds
}
