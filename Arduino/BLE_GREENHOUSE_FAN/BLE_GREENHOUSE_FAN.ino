#include <Adafruit_INA3221.h>
#include <Adafruit_LittleFS.h>
#include <ArduinoJson.h>
#include <RTClib.h>
#include <Wire.h>
#include <bluefruit.h>
#include <BLEAdafruitService.h>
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
// PUMP
char device_name[] = "XIAO-GREENHOUSE-FAN";
const uint8_t CUSTOM_UUID[] = { 0x3c, 0x6e, 0x9a, 0x8f, 0x8c, 0x3b, 0xa7, 0x8f,
                                0x6c, 0x4e, 0x32, 0x52, 0xdf, 0xf1, 0x12, 0x3a };
Schedule programs[24] = {
  { false, 0, 0, 0, 10 },    // 12 AM to 12:10 AM
  { false, 1, 0, 1, 10 },    // 1 AM to 1:10 AM
  { false, 2, 0, 2, 10 },    // 2 AM to 2:10 AM
  { false, 3, 0, 3, 10 },    // 3 AM to 3:10 AM
  { false, 4, 0, 4, 20 },    // 4 AM to 4:20 AM
  { false, 5, 0, 5, 10 },    //  5 AM to 5:10 AM
  { false, 6, 0, 6, 10 },    // 6 AM to 6:10 AM
  { true, 7, 0, 7, 15 },     // 7 AM to 7:15 AM
  { false, 8, 0, 8, 10 },    // 8 AM to 8:10 AM
  { false, 9, 0, 9, 10 },    // 9 AM to 9:10 AM
  { false, 10, 0, 10, 10 },  // 10 AM to 10:10 AM
  { false, 11, 0, 11, 10 },  // 11 AM to 11:10 AM
  { true, 12, 0, 12, 10 },   // 12 PM to 12:10 PM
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
// BLE services
BLEUart bleuart;
BLEUuid uuid = BLEUuid(CUSTOM_UUID);
BLEDfu bledfu;                   // OTA DFU service
BLEBas blebas;                   // battery
BLEAdafruitHumid bleHumid;       //humid
BLEAdafruitTemperature bleTemp;  //temp

struct RunLog {
  String dateTime;
  uint16_t durationMinutes;
};

struct PowerLog {
  String dateTime;
  float busVoltage;
  float shuntCurrent;
};

RunLog runHistory[MAX_RUN_LOGS];
int logIndex = 0;
PowerLog powerHistory[MAX_POWER_LOGS];
int powerIndex = 0;
bool relayState = false;
bool manualOverride = false;
DateTime relayOnTime;

float lastLoggedVoltage = 0.0;
float lastLoggedCurrent = 0.0;
uint32_t lastRunStart = 0;

// Helper for consistent output
void printToSerialAndBle(const String& msg) {
  delay(10);
  Serial.println(msg);
  bleuart.println(msg);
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

void logRun(DateTime start, DateTime end) {
  uint16_t durationMin = (uint16_t)((end - start).totalseconds() / 60);
  if (durationMin < 1) return;
  if (start.unixtime() == lastRunStart) return;
  runHistory[logIndex % MAX_RUN_LOGS] = { start.toString(DATETIME_FORMAT),
                                          durationMin };
  lastRunStart = start.unixtime();
  logIndex++;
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

  printToSerialAndBle("LOAD_CHANNEL: " + String(load_voltage, 2) + " V " + String(load_current, 1) + " mA");
  printToSerialAndBle("SOLAR_IN: " + String(solar_in_voltage, 2) + " V " + String(solar_in_current, 1) + " mA");
  printToSerialAndBle("TO_BATTERY: " + String(to_battery_voltage, 2) + " V " + String(to_battery_current, 1) + " mA");
  printToSerialAndBle("BATTERY: " + String(batteryPercent, DEC) + "%");
  bool significantChange =
    fabs(load_voltage - lastLoggedVoltage) >= 0.5 || load_current >= 1.0;
  if (significantChange) {
    powerHistory[powerIndex % MAX_POWER_LOGS] = {
      rtc.now().toString(DATETIME_FORMAT), load_voltage, load_current
    };
    powerIndex++;
    lastLoggedVoltage = load_voltage;
    lastLoggedCurrent = load_current;
  }
  return batteryPercent;
}

void exportPowerJson() {
  JsonDocument doc;
  JsonArray arr = doc["power_logs"].to<JsonArray>();
  for (int i = 0; i < min(powerIndex, MAX_POWER_LOGS); i++) {
    JsonObject entry = arr.add<JsonObject>();
    entry["time"] = powerHistory[i].dateTime;
    entry["voltage"] = powerHistory[i].busVoltage;
    entry["current"] = powerHistory[i].shuntCurrent;
  }
  serializeJsonPretty(doc, bleuart);
}

void exportRunJson() {
  JsonDocument doc;
  JsonArray arr = doc["run_logs"].to<JsonArray>();
  for (int i = 0; i < min(logIndex, MAX_RUN_LOGS); i++) {
    JsonObject entry = arr.add<JsonObject>();
    entry["start"] = runHistory[i].dateTime;
    entry["duration_minutes"] = runHistory[i].durationMinutes;
  }
  serializeJsonPretty(doc, bleuart);
}

void clearRunLogs() {
  logIndex = 0;
  bleuart.print("Run logs cleared\n");
}

void clearPowerLogs() {
  powerIndex = 0;
  bleuart.print("Power logs cleared\n");
}

void checkSchedules(float cutoff) {
  DateTime now = rtc.now();
  String schedMsg = "Checking schedule, it is currently ";
  schedMsg += daysOfTheWeek[now.dayOfTheWeek()];
  schedMsg += " ";
  schedMsg += String(now.day(), DEC) + "/";
  schedMsg += String(now.month(), DEC) + "/";
  schedMsg += String(now.year(), DEC) + " ";
  schedMsg += String(now.hour(), DEC) + ":";
  schedMsg += String(now.minute(), DEC) + ":";
  schedMsg += String(now.second(), DEC);
  printToSerialAndBle(schedMsg);

  if (manualOverride) return;

  bool shouldRun = false;
  int nextRunInMin = -1;
  int stopRunningInMin = -1;
  for (int i = 0; i < 24; i++) {
    if (!programs[i].enabled) continue;
    int sched = isWithinSchedule(now, programs[i]);
    if (sched == 0) {
      // disable for the pump atm
      // if (cutoff < BATTERY_CUTOFF_PERCENT) {
      //   printToSerialAndBle("Voltage below 15%");
      //   break;
      // }
      shouldRun = true;
      int nowMin = now.hour() * 60 + now.minute();
      int endMin = programs[i].endHour * 60 + programs[i].endMinute;
      stopRunningInMin = endMin - nowMin;
      break;
    } else if (sched > 0) {
      if (nextRunInMin == -1 || sched < nextRunInMin) nextRunInMin = sched;
    }
  }

  if (shouldRun && !relayState) {
    digitalWrite(RELAY_PIN, HIGH);
    relayOnTime = now;
    relayState = true;
  } else if (!shouldRun && relayState) {
    digitalWrite(RELAY_PIN, LOW);
    logRun(relayOnTime, now);
    relayState = false;
  }

  if (shouldRun && stopRunningInMin > 0) {
    printToSerialAndBle("Schedule is running, will stop in " + String(stopRunningInMin) + " minutes.");
  } else if (!shouldRun && nextRunInMin > 0) {
    printToSerialAndBle("Next schedule will run in " + String(nextRunInMin) + " minutes.");
  }
}
void parseCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd.startsWith("SET TIME")) {
    int y, M, d, h, m, s;
    if (sscanf(cmd.c_str(), "SET TIME %d-%d-%d %d:%d:%d", &y, &M, &d, &h, &m,
               &s)
        == 6) {
      rtc.adjust(DateTime(y, M, d, h, m, s));
      bleuart.println("RTC SET");
    } else {
      bleuart.println("ERR");
    }
  } else if (cmd.startsWith("SET")) {
    int pNum;
    char state[4];
    int sh, sm, eh, em;
    if (sscanf(cmd.c_str(), "SET P%d %3s %d:%d %d:%d", &pNum, state, &sh, &sm,
               &eh, &em)
        >= 2) {
      if (pNum >= 1 && pNum <= 24) {
        programs[pNum - 1].enabled = (String(state) == "ON");
        if (strlen(state) > 2) {
          programs[pNum - 1].startHour = sh;
          programs[pNum - 1].startMinute = sm;
          programs[pNum - 1].endHour = eh;
          programs[pNum - 1].endMinute = em;
        }
        bleuart.println("OK");
        return;
      }
    }
    bleuart.println("ERR");
  } else if (cmd.startsWith("GET STATUS")) {
    for (int i = 0; i < 3; i++) {
      bleuart.printf("P%d: %s %02d:%02d-%02d:%02d\n", i + 1,
                     programs[i].enabled ? "ON" : "OFF", programs[i].startHour,
                     programs[i].startMinute, programs[i].endHour,
                     programs[i].endMinute);
    }
  } else if (cmd.startsWith("GET LOG")) {
    for (int i = 0; i < min(logIndex, MAX_RUN_LOGS); i++) {
      RunLog log = runHistory[i];
      bleuart.printf("Run at %s for %d min\n", log.dateTime.c_str(),
                     log.durationMinutes);
    }
  } else if (cmd.startsWith("GET POWER")) {
    for (int i = 0; i < min(powerIndex, MAX_POWER_LOGS); i++) {
      PowerLog log = powerHistory[i];
      bleuart.printf("Time %s: V=%.2fV I=%.3fA \n", log.dateTime.c_str(),
                     log.busVoltage, log.shuntCurrent);
    }
  } else if (cmd.startsWith("GET POWER JSON")) {
    exportPowerJson();
  } else if (cmd.startsWith("GET RUN JSON")) {
    exportRunJson();
  } else if (cmd.startsWith("CLEAR RUNS")) {
    clearRunLogs();
  } else if (cmd.startsWith("CLEAR POWER")) {
    clearPowerLogs();
  }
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
  if (millis() > lastISRmillis + 200)  //200 mS debounce time
  {
    if (manualOverride) {
      manualOverride = false;
      if (relayState) logRun(relayOnTime, rtc.now());
      digitalWrite(RELAY_PIN, LOW);
      relayState = false;
    } else {
      manualOverride = true;
      relayOnTime = rtc.now();
      digitalWrite(RELAY_PIN, HIGH);
      relayState = true;
    }
    lastISRmillis = millis();
  }
}
uint16_t measure_humid(uint8_t* buf, uint16_t bufsize) {
  float humid = sht30.readHumidity();
  memcpy(buf, &humid, 4);
  return 4;
}
uint16_t measure_temperature(uint8_t* buf, uint16_t bufsize) {
  float temp = CircuitPlayground.temperature();
  memcpy(buf, &temp, 4);
  return 4;
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
  pinMode(MANUAL_BUTTON, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(MANUAL_BUTTON), ISR_button_pressed, RISING);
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
  bleuart.begin();
  blebas.begin();
  blebas.write(100);
  bleTemp.begin(measure_temperature, 100);
  bleHumid.begin(measure_humid, 100);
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

  digitalWrite(LED_GREEN, HIGH);


  checkI2CPorts();

  float battery = getAndLogPower();
  blebas.write(battery);
  checkSchedules(battery);


  if (bleuart.notifyEnabled()) {
    String cmd = bleuart.readStringUntil('\n');
    parseCommand(cmd);
  }

  delay(30);
  digitalWrite(LED_GREEN, LOW);
  delay(3000);  // Check every 3 seconds
}
