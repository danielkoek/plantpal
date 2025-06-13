#include <bluefruit.h>
#include <Wire.h>
#include <RTClib.h>
#include <ArduinoJson.h>
#include <Adafruit_INA3221.h>
#include <InternalFileSystem.h>
#include <Adafruit_LittleFS.h>

#define RELAY_PIN D1
#define MAX_RUN_LOGS 144
#define MAX_POWER_LOGS 50
using namespace Adafruit_LittleFS_Namespace;
RTC_DS3231 rtc;
Adafruit_INA3221 ina3221;

BLEDfu bledfu;
BLEDis bledis;
BLEUart bleuart;

struct Schedule {
  bool enabled;
  uint8_t startHour;
  uint8_t startMinute;
  uint8_t endHour;
  uint8_t endMinute;
};

struct RunLog {
  uint32_t epochStart;
  uint16_t durationMinutes;
};

struct PowerLog {
  uint32_t epochTime;
  float busVoltage;
  float shuntCurrent;
  float power;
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

void saveSchedules() {
  JsonDocument doc;
  for (int i = 0; i < 3; i++) {
    String key="P" + String(i + 1);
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
  runHistory[logIndex % MAX_RUN_LOGS] = { start.unixtime(), durationMin };
  lastRunStart = start.unixtime();
  logIndex++;
}

void logPower() {
  float bus = ina3221.getBusVoltage(1);
  float current = ina3221.getCurrentAmps(1) / 1000.0;
  float power = bus * current;
  bool significantChange = fabs(bus - lastLoggedVoltage) >= 0.5 || current >= 1.0;

  if (significantChange) {
    powerHistory[powerIndex % MAX_POWER_LOGS] = { rtc.now().unixtime(), bus, current, power };
    powerIndex++;
    lastLoggedVoltage = bus;
    lastLoggedCurrent = current;
  }
}

void exportPowerJson() {
  JsonDocument doc;
  JsonArray arr = doc["power_logs"].to<JsonArray>();
  for (int i = 0; i < min(powerIndex, MAX_POWER_LOGS); i++) {
    JsonObject entry = arr.add<JsonObject>();
    entry["time"] = powerHistory[i].epochTime;
    entry["voltage"] = powerHistory[i].busVoltage;
    entry["current"] = powerHistory[i].shuntCurrent;
    entry["power"] = powerHistory[i].power;
  }
  serializeJsonPretty(doc, bleuart);
}

void exportRunJson() {
  JsonDocument doc;
  JsonArray arr = doc["run_logs"].to<JsonArray>();
  for (int i = 0; i < min(logIndex, MAX_RUN_LOGS); i++) {
    JsonObject entry = arr.add<JsonObject>();
    entry["start"] = runHistory[i].epochStart;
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
  DateTime now = rtc.now();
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
  cmd.trim();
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
      bleuart.printf("Run at %lu for %d min\n", log.epochStart, log.durationMinutes);
    }
  } else if (cmd.startsWith("GET POWER")) {
    for (int i = 0; i < min(powerIndex, MAX_POWER_LOGS); i++) {
      PowerLog log = powerHistory[i];
      bleuart.printf("Time %lu: V=%.2fV I=%.3fA P=%.3fW\n", log.epochTime, log.busVoltage, log.shuntCurrent, log.power);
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

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
  Wire.begin();
  rtc.begin();
  ina3221.begin(0x41, &Wire);
  // Initialize Internal File System
  InternalFS.begin();

  loadSchedules();

  Bluefruit.begin();
  Bluefruit.setName("RelayScheduler");
  bleuart.begin();
  Bluefruit.Advertising.addFlags(BLE_GAP_ADV_FLAGS_LE_ONLY_GENERAL_DISC_MODE);
  Bluefruit.Advertising.addTxPower();
  Bluefruit.Advertising.addService(bleuart);
  Bluefruit.Advertising.start();
  Serial.println("BLE UART Ready");
}

void loop() {
  checkSchedules();
  logPower();
  if (bleuart.available()) {
    String cmd = bleuart.readStringUntil('\n');
    parseCommand(cmd);
  }
  delay(30000);  // Check every 30 seconds
}
