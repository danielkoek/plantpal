#include <RTClib.h>
#include <Wire.h>
#include <bluefruit.h>

#include "../sensors/ina3221.h"
#include "BTHome.h"
const float maxBatteryVoltage = 12.6;  // Full 3S LiPo
const float minBatteryVoltage = 9.0;   // Empty 3S LiPo
const int BATTERY_CUTOFF_PERCENT = 15;

#define RELAY_PIN D1
#define LOAD_CHANNEL 1
#define SOLAR_IN 0
#define TO_BATTERY 2
#define MAX_RUN_LOGS 144
#define MAX_POWER_LOGS 50
#define DELAY_MS 5000  // 5s
struct Schedule {
  bool enabled;
  uint8_t startHour;
  uint8_t startMinute;
  uint8_t endHour;
  uint8_t endMinute;
};
// AIR, the air pump
char device_name[] = "AIR-PUMP";
const int programLength = 24;
Schedule programs[24] = {
    {true, 0, 0, 0, 10},    // 12 AM to 12:10 AM
    {true, 1, 0, 1, 10},    // 1 AM to 1:10 AM
    {true, 2, 0, 2, 10},    // 2 AM to 2:10 AM
    {true, 3, 0, 3, 10},    // 3 AM to 3:10 AM
    {true, 4, 0, 4, 10},    // 4 AM to 4:10 AM
    {true, 5, 0, 5, 10},    //  5 AM to 5:10 AM
    {true, 6, 0, 6, 10},    // 6 AM to 6:10 AM
    {true, 7, 0, 7, 10},    // 7 AM to 7:10 AM
    {true, 8, 0, 8, 10},    // 8 AM to 8:10 AM
    {true, 9, 0, 9, 10},    // 9 AM to 9:10 AM
    {true, 10, 0, 10, 10},  // 10 AM to 10:10 AM
    {true, 11, 0, 11, 10},  // 11 AM to 11:10 AM
    {true, 12, 0, 12, 10},  // 12 PM to 12:10 PM
    {true, 13, 0, 13, 10},  // 1 PM to 1:10 PM
    {true, 14, 0, 14, 10},  // 2 PM to 2:10 PM
    {true, 15, 0, 15, 10},  // 3 PM to 3:10 PM
    {true, 16, 0, 16, 10},  // 4 PM to 4:10 PM
    {true, 17, 0, 17, 10},  // 5 PM to 5:10 PM
    {true, 18, 0, 18, 10},  // 6 PM to 6:10 PM
    {true, 19, 0, 19, 10},  // 7 PM to 7:10 PM
    {true, 20, 0, 20, 10},  // 8 PM to 8:10 PM
    {true, 21, 0, 21, 10},  // 9 PM to 9:10 PM
    {true, 22, 0, 22, 10},  // 10 PM to 10:10 PM
    {true, 23, 0, 23, 10}   // 11 PM to 11:10 PM
};
RTC_DS3231 rtc;
BTHome bthome;
// Helper for consistent output
void printToSerial(const String& msg) { Serial.println(msg); }

// Returns 0 if currently within schedule, >0 if minutes until next start, -1 if
// not scheduled today
int whenIsNextSheduleInSeconds(const DateTime& now, const Schedule& s) {
  int nowMin = now.hour() * 60 + now.minute();
  int startMin = s.startHour * 60 + s.startMinute;
  int endMin = s.endHour * 60 + s.endMinute;
  if (nowMin >= startMin && nowMin < endMin) {
    return 0;  // currently running
  } else if (nowMin < startMin) {
    return (startMin - nowMin) * 60;  // minutes until next start
  } else {
    return -1;  // already passed for today
  }
}

void setup() {
  pinMode(PIN_LED, OUTPUT);
  pinMode(LED_BLUE, OUTPUT);
  // setup relay
  pinMode(RELAY_PIN, OUTPUT);
  // default to low
  digitalWrite(RELAY_PIN, LOW);

  Wire.begin();

  // Scan and display all I2C addresses
  Serial.begin(115200);
  while (!Serial) delay(10);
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

  rtc.begin();
  // Get build time as DateTime
  DateTime buildTime(F(__DATE__), F(__TIME__));
  DateTime now = rtc.now();

  // If RTC lost power OR RTC time is before build time, set RTC to build time
  if (rtc.lostPower() || now < buildTime) {
    rtc.adjust(buildTime);
  }
  if (!ina3221_init()) {
    Serial.println("Couldn't init INA3221");
    while (1) delay(1);
  }
#ifdef TEMP_HUM
  if (!sht4x_init()) {
    Serial.println("Couldn't find SHT4x");
    while (1) delay(1);
  }
#endif
  bthome.begin(device_name);
}

void loop() {
#ifdef SOLAR_IN
  float solar_in_voltage = ina3221_getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221_getCurrentMilliAmps(SOLAR_IN);
  bthome.addMeasurement(ID_VOLTAGE, solar_in_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, solar_in_current);  // 3
#endif
#ifdef TO_BATTERY
  float to_battery_voltage = ina3221_getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221_getCurrentMilliAmps(TO_BATTERY);
  bthome.addMeasurement(ID_VOLTAGE, to_battery_voltage);  // 3
  bthome.addMeasurement(ID_CURRENT, to_battery_current);  // 3
#endif
  float load_voltage = ina3221_getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221_getCurrentMilliAmps(LOAD_CHANNEL);
  float batteryVoltage = load_voltage;
  batteryVoltage =
      constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  int batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100,
                           maxBatteryVoltage * 100, 0, 100);
  bthome.addMeasurement(ID_BATTERY, (uint64_t)batteryPercent);  // 3
  bthome.addMeasurement(ID_VOLTAGE, load_voltage);              // 3
  bthome.addMeasurement(ID_CURRENT, load_current);              // 3
  Serial.println("Sending info");
  bthome.sendPacket();
  delay(DELAY_MS);  // Check every 5 seconds
  bool relayStatus = digitalRead(RELAY_PIN);
  bool shouldBeOn = false;
  DateTime now = rtc.now();
  int soonest = 0;
  for (int i = 0; i < programLength; i++) {
    if (!programs[i].enabled) continue;
    int when = whenIsNextSheduleInSeconds(now, programs[i]);
    // if zero then we should run now
    if (when == 0) {
      if (batteryPercent < BATTERY_CUTOFF_PERCENT) {
        printToSerial("Voltage below 15%");
        break;
      }
      shouldBeOn = true;
      break;
    } else {
      //-1 means not today or already happened
      if (when != -1) {
        if (soonest == 0) {
          soonest = when;
        }
        if (when < soonest) {
          soonest = when;
        }
      }
    }
  }
  if (soonest != 0) {
    bthome.addMeasurement(ID_DURATION, (uint64_t)soonest);  // 3
  }
  if (relayStatus != shouldBeOn) {
    digitalWrite(RELAY_PIN, shouldBeOn);
  }
  bthome.addMeasurement_state(STATE_POWER_ON, digitalRead(RELAY_PIN));  // 1
  Serial.println("Sending info");
  bthome.sendPacket();
  delay(DELAY_MS);  // Check every 5 seconds

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));
}
