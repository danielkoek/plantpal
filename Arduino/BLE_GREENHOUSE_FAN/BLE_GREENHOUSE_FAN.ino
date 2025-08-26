#include <Adafruit_INA3221.h>
#include <Adafruit_LittleFS.h>
#include <ArduinoJson.h>
#include <RTClib.h>
#include <Wire.h>
#include <bluefruit.h>

#include "Adafruit_SHT4x.h"

const float maxBatteryVoltage = 12.6;  // Full 3S LiPo
const float minBatteryVoltage = 9.0;   // Empty 3S LiPo
const int BATTERY_CUTOFF_PERCENT = 15;
#define RELAY_PIN D1
#define MANUAL_BUTTON D10
#define LOAD_CHANNEL 1
#define SOLAR_IN 0
#define TO_BATTERY 2
#define MAX_RUN_LOGS 144
#define MAX_POWER_LOGS 50
#define DELAY_MS 3000        //
#define HOW_LONG_MANUAL 100  // HOW_LONG_MANUAL*DELAY_MS, for now 300s, or 5 min

char DATETIME_FORMAT[20] = "DD-MM-YYYY hh:mm:ss";
struct Schedule {
  bool enabled;
  uint8_t startHour;
  uint8_t startMinute;
  uint8_t endHour;
  uint8_t endMinute;
};
char daysOfTheWeek[7][12] = {
  "Sunday",     // Sunday,
  "Monday",     // Monday
  "Tuesday",    // Tuesday
  "Wednesday",  // Wednesday
  "Thursday",   // Thursday
  "Friday",     // Friday
  "Saturday"    // Saturday
};
// Greenhouse FAN
char device_name[] = "XIAO-GREENHOUSE-FAN";
const uint8_t CUSTOM_UUID[] = { 0x3c, 0x6e, 0x9a, 0x8f, 0x8c, 0x3b, 0xa7, 0x8f,
                                0x6c, 0x4e, 0x32, 0x52, 0xdf, 0xf1, 0x12, 0x3a };
const int programLength = 24;
Schedule programs[programLength] = {
  { false, 0, 0, 0, 10 },    // 12 AM to 12:10 AM
  { false, 1, 0, 1, 10 },    // 1 AM to 1:10 AM
  { false, 2, 0, 2, 10 },    // 2 AM to 2:10 AM
  { false, 3, 0, 3, 10 },    // 3 AM to 3:10 AM
  { false, 4, 0, 4, 20 },    // 4 AM to 4:20 AM
  { false, 5, 0, 5, 10 },    //  5 AM to 5:10 AM
  { false, 6, 0, 6, 10 },    // 6 AM to 6:10 AM
  { false, 7, 0, 7, 10 },    // 7 AM to 7:10 AM
  { false, 8, 0, 8, 10 },    // 8 AM to 8:10 AM
  { false, 9, 0, 9, 10 },    // 9 AM to 9:10 AM
  { true, 10, 0, 10, 10 },   // 10 AM to 10:10 AM
  { false, 11, 0, 11, 10 },  // 11 AM to 11:10 AM
  { false, 12, 0, 12, 10 },  // 12 PM to 12:10 PM
  { false, 13, 0, 13, 10 },  // 1 PM to 1:10 PM
  { false, 14, 0, 14, 10 },  // 2 PM to 2:10 PM
  { false, 15, 0, 15, 10 },  // 3 PM to 3:10 PM
  { false, 16, 0, 16, 10 },  // 4 PM to 4:10 PM
  { false, 17, 0, 17, 15 },  // 5 PM to 5:15 PM
  { false, 18, 0, 18, 10 },  // 6 PM to 6:10 PM
  { false, 19, 0, 19, 10 },  // 7 PM to 7:10 PM
  { false, 20, 0, 20, 10 },  // 8 PM to 8:10 PM
  { false, 21, 0, 21, 10 },  // 9 PM to 9:10 PM
  { false, 22, 0, 22, 10 },  // 10 PM to 10:10 PM
  { false, 23, 0, 23, 10 }   // 11 PM to 11:10 PM
};
Adafruit_SHT4x sht4 = Adafruit_SHT4x();
RTC_DS3231 rtc;
Adafruit_INA3221 ina3221;
BLEUuid uuid = BLEUuid(CUSTOM_UUID);
BLEDfu bledfu;  // OTA DFU service
BLEBas blebas;  // battery
int manualOverride = 0;

// Helper for consistent output
void printToSerial(const String& msg) {
  Serial.println(msg);
}

void checkI2CPorts() {
  byte error, address;
  int nDevices = 0;
  Serial.println("Scanning...");
  for (address = 1; address < 127; address++) {
    Wire.beginTransmission(address);
    error = Wire.endTransmission();
    if (error == 0) {
      Serial.print("I2C device found at address 0x");
      if (address < 16) Serial.print("0");
      Serial.print(address, HEX);
      Serial.println("  !");
      nDevices++;
    } else if (error == 4) {
      Serial.print("Unknown error at address 0x");
      if (address < 16) Serial.print("0");
      Serial.println(address, HEX);
    }
  }
  if (nDevices == 0) Serial.println("No I2C devices found\n");
}

// Returns 0 if currently within schedule, >0 if minutes until next start, -1 if
// not scheduled today
int isWithinSchedule(const DateTime& now, const Schedule& s) {
  int nowMin = now.hour() * 60 + now.minute();
  int startMin = s.startHour * 60 + s.startMinute;
  int endMin = s.endHour * 60 + s.endMinute;
  if (nowMin >= startMin && nowMin < endMin) {
    return 0;  // currently running
  } else if (nowMin < startMin) {
    return startMin - nowMin;  // minutes until next start
  } else {
    return -1;  // already passed for today
  }
}

float getAndLogPower() {
  float batteryVoltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  batteryVoltage =
    constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  int batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100,
                           maxBatteryVoltage * 100, 0, 100);

  float load_voltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221.getCurrentAmps(LOAD_CHANNEL) * 1000;
  float solar_in_voltage = ina3221.getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221.getCurrentAmps(SOLAR_IN) * 1000;
  float to_battery_voltage = ina3221.getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221.getCurrentAmps(TO_BATTERY) * 1000;

  printToSerial("LOAD_CHANNEL: " + String(load_voltage, 2) + " V " + String(load_current, 1) + " mA");
  printToSerial("SOLAR_IN: " + String(solar_in_voltage, 2) + " V " + String(solar_in_current, 1) + " mA");
  printToSerial("TO_BATTERY: " + String(to_battery_voltage, 2) + " V " + String(to_battery_current, 1) + " mA");
  printToSerial("BATTERY: " + String(batteryPercent, DEC) + "%");
  return batteryPercent;
}

void startAdv(void) {
  // Advertising packet
  Bluefruit.Advertising.addFlags(BLE_GAP_ADV_FLAGS_LE_ONLY_GENERAL_DISC_MODE);
  Bluefruit.Advertising.addTxPower();
  Bluefruit.Advertising.addUuid(uuid);

  Bluefruit.Advertising.addName();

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
}
unsigned long lastISRmillis = 0L;
void ISR_button_pressed(void) {
  if (millis() > lastISRmillis + 200)  // 200 mS debounce time
  {
    if (manualOverride != 0) {
      manualOverride = 0;
      digitalWrite(RELAY_PIN, LOW);
    } else {
      manualOverride = 100;
      digitalWrite(RELAY_PIN, HIGH);
    }
    lastISRmillis = millis();
  }
}

void setup() {
  pinMode(LED_RED, OUTPUT);
  pinMode(LED_BLUE, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  // setup relay
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
  // setup button
  pinMode(MANUAL_BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(MANUAL_BUTTON), ISR_button_pressed,
                  RISING);
  Wire.begin();
  rtc.begin();
  // Get build time as DateTime
  DateTime buildTime(F(__DATE__), F(__TIME__));
  DateTime now = rtc.now();

  // If RTC lost power OR RTC time is before build time, set RTC to build time
  if (rtc.lostPower() || now < buildTime) {
    rtc.adjust(buildTime);
  }
  ina3221.begin(0x40, &Wire);
  sht4.begin();
  // You can have 3 different precisions, higher precision takes longer
  sht4.setPrecision(SHT4X_HIGH_PRECISION);
  switch (sht4.getPrecision()) {
    case SHT4X_HIGH_PRECISION:
      Serial.println("High precision");
      break;
    case SHT4X_MED_PRECISION:
      Serial.println("Med precision");
      break;
    case SHT4X_LOW_PRECISION:
      Serial.println("Low precision");
      break;
  }

  // You can have 6 different heater settings
  // higher heat and longer times uses more power
  // and reads will take longer too!
  sht4.setHeater(SHT4X_NO_HEATER);
  switch (sht4.getHeater()) {
    case SHT4X_NO_HEATER:
      Serial.println("No heater");
      break;
    case SHT4X_HIGH_HEATER_1S:
      Serial.println("High heat for 1 second");
      break;
    case SHT4X_HIGH_HEATER_100MS:
      Serial.println("High heat for 0.1 second");
      break;
    case SHT4X_MED_HEATER_1S:
      Serial.println("Medium heat for 1 second");
      break;
    case SHT4X_MED_HEATER_100MS:
      Serial.println("Medium heat for 0.1 second");
      break;
    case SHT4X_LOW_HEATER_1S:
      Serial.println("Low heat for 1 second");
      break;
    case SHT4X_LOW_HEATER_100MS:
      Serial.println("Low heat for 0.1 second");
      break;
  }
  Bluefruit.begin();
  Bluefruit.setTxPower(14);
  Bluefruit.setName(device_name);
  bledfu.begin();
  blebas.begin();
  blebas.write(100);
  startAdv();
}

void loop() {
  sensors_event_t humidity, temp;
  sht4.getEvent(&humidity, &temp);
  Serial.print("Temperature: ");
  Serial.print(temp.temperature);
  Serial.println(" degrees C");
  Serial.print("Humidity: ");
  Serial.print(humidity.relative_humidity);
  Serial.println("% rH");
  float battery = getAndLogPower();
  blebas.write(battery);
  digitalWrite(LED_GREEN, !digitalRead(LED_GREEN));
  digitalWrite(LED_BLUE, !digitalRead(LED_BLUE));
  bool relayStatus = digitalRead(RELAY_PIN);
  bool shouldBeOn = false;
  DateTime now = rtc.now();
  for (int i = 0; i < programLength; i++) {
    if (!programs[i].enabled) continue;
    int sched = isWithinSchedule(now, programs[i]);
    if (sched == 0) {
      shouldBeOn = true;
      break;
    }
  }
  if (relayStatus != shouldBeOn) {
    printToSerial("Schedule change, going to go to " + String(shouldBeOn));
    if (manualOverride > 0) {
    } else {
      digitalWrite(RELAY_PIN, shouldBeOn);
    }
  }
  if (manualOverride > 0) {
    printToSerial("Manual on is on for: " + String(manualOverride * DELAY_MS) + "S");
  }
  digitalWrite(LED_BLUE, !digitalRead(LED_BLUE));
  digitalWrite(LED_GREEN, !digitalRead(LED_GREEN));

  if (manualOverride > 0) {
    manualOverride--;
  }
  delay(DELAY_MS);  // Check every 3 seconds
}
