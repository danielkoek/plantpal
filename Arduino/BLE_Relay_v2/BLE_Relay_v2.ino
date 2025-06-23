#include <bluefruit.h>
#include <Wire.h>
#include <RTClib.h>
#include <ArduinoJson.h>
#include <Adafruit_INA3221.h>
#include <InternalFileSystem.h>
#include <Adafruit_LittleFS.h>
using namespace Adafruit_LittleFS_Namespace;
const float maxBatteryVoltage = 12.6;  // Full 3S LiPo
const float minBatteryVoltage = 9.0;   // Empty 3S LiPo
#define RELAY_PIN D1
#define LOAD_CHANNEL 1
#define SOLAR_IN 0
#define TO_BATTERY 2
#define MAX_RUN_LOGS 144
#define MAX_POWER_LOGS 50
char DATETIME_FORMAT[20] = "DD-MM-YYYY hh:mm:ss";
char daysOfTheWeek[7][12] = { "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" };
char device_name[] = "XIAO-AIR";

RTC_DS3231 rtc;
Adafruit_INA3221 ina3221;
//BLE services
BLEUart bleuart;
BLEDfu bledfu;  // OTA DFU service
BLEDis bledis;  // device information

struct Schedule {
  bool enabled;
  uint8_t startHour;
  uint8_t startMinute;
  uint8_t endHour;
  uint8_t endMinute;
};

struct RunLog {
  String dateTime;
  uint16_t durationMinutes;
};

struct PowerLog {
  String dateTime;
  float busVoltage;
  float shuntCurrent;
};

Schedule programs[3];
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

File file(InternalFS);
void checkI2CPorts() {
  byte error, address;
  int nDevices;
  Serial.println("Scanning...");

  nDevices = 0;
  for (address = 1; address < 127; address++) {
    // The i2c_scanner uses the return value of
    // the Write.endTransmisstion to see if
    // a device did acknowledge to the address.
    Wire.beginTransmission(address);
    error = Wire.endTransmission();

    if (error == 0) {
      Serial.print("I2C device found at address 0x");
      if (address < 16)
        Serial.print("0");
      Serial.print(address, HEX);
      Serial.println("  !");

      nDevices++;
    } else if (error == 4) {
      Serial.print("Unknown error at address 0x");
      if (address < 16)
        Serial.print("0");
      Serial.println(address, HEX);
    }
  }
  if (nDevices == 0)
    Serial.println("No I2C devices found\n");
}

void saveSchedules() {
  JsonDocument doc;
  for (int i = 0; i < 3; i++) {
    String key = "P" + String(i + 1);
    JsonObject prog = doc[key].to<JsonObject>();
    prog["enabled"] = programs[i].enabled;
    prog["start"] = String(programs[i].startHour) + ":" + String(programs[i].startMinute);
    prog["end"] = String(programs[i].endHour) + ":" + String(programs[i].endMinute);
  }
  file.open("/schedule.json", FILE_O_WRITE);
  serializeJson(doc, file);
  file.close();
}

void loadSchedules() {
  file.open("/schedule.json", FILE_O_READ);
  if (!file) return;
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, file);
  file.close();
  if (err) return;

  for (int i = 0; i < 3; i++) {
    String key = "P" + String(i + 1);
    if (!doc[key].is<String>()) continue;
    JsonObject prog = doc[key];
    programs[i].enabled = prog["enabled"];
    sscanf(prog["start"], "%hhu:%hhu", &programs[i].startHour, &programs[i].startMinute);
    sscanf(prog["end"], "%hhu:%hhu", &programs[i].endHour, &programs[i].endMinute);
  }
}

bool isWithinSchedule(DateTime now, Schedule s) {
  int nowMin = now.hour() * 60 + now.minute();
  int startMin = s.startHour * 60 + s.startMinute;
  int endMin = s.endHour * 60 + s.endMinute;
  return nowMin >= startMin && nowMin < endMin;
}

void logRun(DateTime start, DateTime end) {
  uint16_t durationMin = (uint16_t)((end - start).totalseconds() / 60);
  if (durationMin < 1) return;
  if (start.unixtime() == lastRunStart) return;
  runHistory[logIndex % MAX_RUN_LOGS] = { start.toString(DATETIME_FORMAT), durationMin };
  lastRunStart = start.unixtime();
  logIndex++;
}

void logPower() {
  Serial.println("Checking power output");
  float batteryVoltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  batteryVoltage = constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  // Map battery voltage to percentage
  int batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100, maxBatteryVoltage * 100, 0, 100);
  float load_voltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221.getCurrentAmps(LOAD_CHANNEL) * 1000;
  // Log to serial
  Serial.printf("LOAD_CHANNEL: %.2f V, %.1f mA\n", load_voltage, load_current);
  Serial.print("BATTERY: ");
  Serial.print(batteryPercent, DEC);
  Serial.println("%");
  float solar_in_voltage = ina3221.getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221.getCurrentAmps(SOLAR_IN) * 1000;
  Serial.printf("SOLAR_IN: %.2f V, %.1f mA\n", solar_in_voltage, solar_in_current);
  float to_battery_voltage = ina3221.getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221.getCurrentAmps(TO_BATTERY) * 1000;
  Serial.printf("TO_BATTERY: %.2f V, %.1f mA\n", to_battery_voltage, to_battery_current);

  if (bleuart.available()) {
    bleuart.printf("LOAD_CHANNEL: %.2f V I=%.3fA \n", load_voltage, load_current);
    bleuart.printf("BATTERY: %d", batteryPercent);
    bleuart.printf("SOLAR_IN: %.2f V I=%.3fA\n", solar_in_voltage, solar_in_current);
    bleuart.printf("TO_BATTERY: %.2f V I=%.3fA\n", to_battery_voltage, to_battery_current);
  }
  bool significantChange = fabs(load_voltage - lastLoggedVoltage) >= 0.5 || load_current >= 1.0;
  if (significantChange) {
    powerHistory[powerIndex % MAX_POWER_LOGS] = { rtc.now().toString(DATETIME_FORMAT), load_voltage, load_current };
    powerIndex++;
    lastLoggedVoltage = load_voltage;
    lastLoggedCurrent = load_current;
  }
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

void checkSchedules() {
  Serial.print("Checking shedule, it is currently");
  DateTime now = rtc.now();
  Serial.print(' ');
  Serial.print(daysOfTheWeek[now.dayOfTheWeek()]);
  Serial.print(' ');
  Serial.print(now.day(), DEC);
  Serial.print('/');
  Serial.print(now.month(), DEC);
  Serial.print('/');
  Serial.print(now.year(), DEC);
  Serial.print(' ');
  Serial.print(now.hour(), DEC);
  Serial.print(':');
  Serial.print(now.minute(), DEC);
  Serial.print(':');
  Serial.println(now.second(), DEC);
  if (manualOverride) return;

  bool shouldRun = false;
  for (int i = 0; i < 3; i++) {
    if (programs[i].enabled && isWithinSchedule(now, programs[i])) {
      shouldRun = true;
      break;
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
}

void parseCommand(String cmd) {
  // make sure we can get anything with either small or big letters
  cmd.trim();
  cmd.toUpperCase();
  if (cmd.startsWith("SET TIME")) {
    int y, M, d, h, m, s;
    if (sscanf(cmd.c_str(), "SET TIME %d-%d-%d %d:%d:%d", &y, &M, &d, &h, &m, &s) == 6) {
      rtc.adjust(DateTime(y, M, d, h, m, s));
      bleuart.print("RTC SET\n");
    } else {
      bleuart.print("ERR\n");
    }
  } else if (cmd.startsWith("SET")) {
    int pNum;
    char state[4];
    int sh, sm, eh, em;
    if (sscanf(cmd.c_str(), "SET P%d %3s %d:%d %d:%d", &pNum, state, &sh, &sm, &eh, &em) >= 2) {
      if (pNum >= 1 && pNum <= 3) {
        programs[pNum - 1].enabled = (String(state) == "ON");
        if (strlen(state) > 2) {
          programs[pNum - 1].startHour = sh;
          programs[pNum - 1].startMinute = sm;
          programs[pNum - 1].endHour = eh;
          programs[pNum - 1].endMinute = em;
        }
        saveSchedules();
        bleuart.print("OK\n");
        return;
      }
    }
    bleuart.print("ERR\n");
  } else if (cmd.startsWith("GET STATUS")) {
    for (int i = 0; i < 3; i++) {
      bleuart.printf("P%d: %s %02d:%02d-%02d:%02d\n", i + 1,
                     programs[i].enabled ? "ON" : "OFF",
                     programs[i].startHour, programs[i].startMinute,
                     programs[i].endHour, programs[i].endMinute);
    }
  } else if (cmd.startsWith("GET LOG")) {
    for (int i = 0; i < min(logIndex, MAX_RUN_LOGS); i++) {
      RunLog log = runHistory[i];
      bleuart.printf("Run at %lu for %d min\n", log.dateTime, log.durationMinutes);
    }
  } else if (cmd.startsWith("GET POWER")) {
    for (int i = 0; i < min(powerIndex, MAX_POWER_LOGS); i++) {
      PowerLog log = powerHistory[i];
      bleuart.printf("Time %lu: V=%.2fV I=%.3fA \n", log.dateTime, log.busVoltage, log.shuntCurrent);
    }
  } else if (cmd.startsWith("GET POWER JSON")) {
    exportPowerJson();
  } else if (cmd.startsWith("GET RUN JSON")) {
    exportRunJson();
  } else if (cmd.startsWith("CLEAR RUNS")) {
    clearRunLogs();
  } else if (cmd.startsWith("CLEAR POWER")) {
    clearPowerLogs();
  } else if (cmd.startsWith("RUN ON")) {
    manualOverride = true;
    relayOnTime = rtc.now();
    digitalWrite(RELAY_PIN, HIGH);
    relayState = true;
    bleuart.print("Relay ON\n");
  } else if (cmd.startsWith("RUN OFF")) {
    manualOverride = false;
    if (relayState) logRun(relayOnTime, rtc.now());
    digitalWrite(RELAY_PIN, LOW);
    relayState = false;
    bleuart.print("Relay OFF\n");
  }
}
void startAdv(void) {
  // Advertising packet
  Bluefruit.Advertising.addFlags(BLE_GAP_ADV_FLAGS_LE_ONLY_GENERAL_DISC_MODE);

  // Advertising with only board ID
  struct ATTR_PACKED {
    uint16_t mfr_id;

    uint8_t field_len;
    uint16_t field_key;
    uint16_t field_value;
  } mfr_adv;

  mfr_adv.mfr_id = UUID16_COMPANY_ID_ADAFRUIT;
  mfr_adv.field_len = 4;
  mfr_adv.field_key = 1;  // board id
  mfr_adv.field_value = USB_PID;

  Bluefruit.Advertising.addManufacturerData(&mfr_adv, sizeof(mfr_adv));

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
void setup() {
  Serial.begin(115200);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
  Wire.begin();
  rtc.begin();
  // following line sets the RTC to the date & time this sketch was compiled
  if (rtc.lostPower()) rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
  ina3221.begin(0x40, &Wire);

  // Initialize Internal File System
  InternalFS.begin();

  loadSchedules();
  // BLE Init
  Bluefruit.begin();
  Bluefruit.setTxPower(8);  // Check bluefruit.h for supported values
  Bluefruit.setName(device_name);
  //Bluefruit.Periph.setConnectCallback(connect_callback);
  //Bluefruit.Periph.setDisconnectCallback(disconnect_callback);

  // To be consistent OTA DFU should be added first if it exists
  bledfu.begin();
  // set dfu
  bleuart.begin();
  // Configure and Start Device Information Service
  bledis.setManufacturer("PlantPal.ie");
  // set defice info
  bledis.begin();
  // Set up and start advertising
  startAdv();
}

void loop() {
  digitalWrite(LED_GREEN, HIGH);
  if (Serial.available()) {
      checkI2CPorts();
  }
  checkSchedules();
  logPower();
  if (bleuart.available()) {
    String cmd = bleuart.readStringUntil('\n');
    parseCommand(cmd);
  }
  delay(30);
  digitalWrite(LED_GREEN, LOW);
  delay(3000);  // Check every 3 seconds
}
