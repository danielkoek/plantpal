#include <Adafruit_INA3221.h>
#include <Adafruit_LittleFS.h>
#include <ArduinoJson.h>
#include <RTClib.h>
#include <Wire.h>
#include <bluefruit.h>
#include "BLECharacteristic.h"
#include "BLEService.h"

const float maxBatteryVoltage = 12.6;  // Full 3S LiPo
const float minBatteryVoltage = 9.0;   // Empty 3S LiPo
const int BATTERY_CUTOFF_PERCENT = 15;
#define RELAY_PIN D1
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
// AIR, the air pump
char device_name[] = "XIAO-AIR";
const uint8_t CUSTOM_UUID[] = { 0x3c, 0x6e, 0x9a, 0x8f, 0x8c, 0x3b, 0xa7, 0x8f,
                                0x6c, 0x4e, 0x32, 0x52, 0xdf, 0xf1, 0x12, 0x3a };
const int programLength = 24;
Schedule programs[24] = {
  { true, 0, 0, 0, 10 },    // 12 AM to 12:10 AM
  { true, 1, 0, 1, 10 },    // 1 AM to 1:10 AM
  { true, 2, 0, 2, 10 },    // 2 AM to 2:10 AM
  { true, 3, 0, 3, 10 },    // 3 AM to 3:10 AM
  { true, 4, 0, 4, 10 },    // 4 AM to 4:10 AM
  { true, 5, 0, 5, 10 },    //  5 AM to 5:10 AM
  { true, 6, 0, 6, 10 },    // 6 AM to 6:10 AM
  { true, 7, 0, 7, 10 },    // 7 AM to 7:10 AM
  { true, 8, 0, 8, 10 },    // 8 AM to 8:10 AM
  { true, 9, 0, 9, 10 },    // 9 AM to 9:10 AM
  { true, 10, 0, 10, 10 },  // 10 AM to 10:10 AM
  { true, 11, 0, 11, 10 },  // 11 AM to 11:10 AM
  { true, 12, 0, 12, 10 },  // 12 PM to 12:10 PM
  { true, 13, 0, 13, 10 },  // 1 PM to 1:10 PM
  { true, 14, 0, 14, 10 },  // 2 PM to 2:10 PM
  { true, 15, 0, 15, 10 },  // 3 PM to 3:10 PM
  { true, 16, 0, 16, 10 },  // 4 PM to 4:10 PM
  { true, 17, 0, 17, 10 },  // 5 PM to 5:10 PM
  { true, 18, 0, 18, 10 },  // 6 PM to 6:10 PM
  { true, 19, 0, 19, 10 },  // 7 PM to 7:10 PM
  { true, 20, 0, 20, 10 },  // 8 PM to 8:10 PM
  { true, 21, 0, 21, 10 },  // 9 PM to 9:10 PM
  { true, 22, 0, 22, 10 },  // 10 PM to 10:10 PM
  { true, 23, 0, 23, 10 }   // 11 PM to 11:10 PM
};
RTC_DS3231 rtc;
Adafruit_INA3221 ina3221;
BLEUuid uuid = BLEUuid(CUSTOM_UUID);
BLEDfu bledfu;  // OTA DFU service
BLEBas blebas;  // battery
BLEDis bledis;  // DIS (Device Information Service) helper class instance

BLEService service = BLEService(0x2100);
BLECharacteristic on_off_Characteristic = BLECharacteristic(0x0001);
BLECharacteristic solar_in_voltage_Characteristic = BLECharacteristic(0x0111);
BLECharacteristic solar_in_current_Characteristic = BLECharacteristic(0x0112);
BLECharacteristic to_battery_voltage_Characteristic = BLECharacteristic(0x0121);
BLECharacteristic to_battery_current_Characteristic = BLECharacteristic(0x0122);
BLECharacteristic load_voltage_Characteristic = BLECharacteristic(0x0121);
BLECharacteristic load_current_Characteristic = BLECharacteristic(0x0122);
int manualOverride = 0;
int batteryPercent = 100;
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



void startAdv(void) {

  // Advertising packet
  Bluefruit.Advertising.addFlags(BLE_GAP_ADV_FLAGS_LE_ONLY_GENERAL_DISC_MODE);
  Bluefruit.Advertising.addTxPower();
  Bluefruit.Advertising.addUuid(uuid);

  // Include HRM Service UUID
  Bluefruit.Advertising.addService(service);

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

void connect_callback(uint16_t conn_handle) {
  // Get the reference to current connection
  BLEConnection* connection = Bluefruit.Connection(conn_handle);

  char central_name[32] = { 0 };
  connection->getPeerName(central_name, sizeof(central_name));

  Serial.print("Connected to ");
  Serial.println(central_name);
}

/**
 * Callback invoked when a connection is dropped
 * @param conn_handle connection where this event happens
 * @param reason is a BLE_HCI_STATUS_CODE which can be found in ble_hci.h
 */
void disconnect_callback(uint16_t conn_handle, uint8_t reason) {
  (void)conn_handle;
  (void)reason;

  Serial.print("Disconnected, reason = 0x");
  Serial.println(reason, HEX);
  Serial.println("Advertising!");
}

void cccd_notify_callback(uint16_t conn_hdl, BLECharacteristic* chr, uint16_t cccd_value) {
  // Display the raw request packet
  Serial.print("CCCD Updated: ");
  Serial.print(cccd_value);
  Serial.println("");

  if (chr == &on_off_Characteristic) {
    bool enabled = (cccd_value == 0x0001);
    bool disabled = (cccd_value == 0x0000);
    if (enabled)
      manualOverride = 100;
    if (disabled)
      manualOverride = 100;
  }
}
void SetupBleService(void) {
  service.begin();

  on_off_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  on_off_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  on_off_Characteristic.setFixedLen(1);
  on_off_Characteristic.setCccdWriteCallback(cccd_notify_callback);
  on_off_Characteristic.begin();


  solar_in_voltage_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  solar_in_voltage_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  solar_in_voltage_Characteristic.setFixedLen(sizeof(float));
  solar_in_voltage_Characteristic.begin();

  solar_in_current_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  solar_in_current_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  solar_in_current_Characteristic.setFixedLen(sizeof(float));
  solar_in_current_Characteristic.begin();


  to_battery_voltage_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  to_battery_voltage_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  to_battery_voltage_Characteristic.setFixedLen(sizeof(float));
  to_battery_voltage_Characteristic.begin();

  to_battery_current_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  to_battery_current_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  to_battery_current_Characteristic.setFixedLen(sizeof(float));
  to_battery_current_Characteristic.begin();


  load_voltage_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  load_voltage_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  load_voltage_Characteristic.setFixedLen(sizeof(float));
  load_voltage_Characteristic.begin();

  load_current_Characteristic.setProperties(CHR_PROPS_NOTIFY);
  load_current_Characteristic.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  load_current_Characteristic.setFixedLen(sizeof(float));
  load_current_Characteristic.begin();
}

void setup() {
  pinMode(LED_RED, OUTPUT);
  pinMode(LED_BLUE, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  // setup relay
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);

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
  // Config the peripheral connection with maximum bandwidth
  // more SRAM required by SoftDevice
  // Note: All config***() function must be called before begin()
  Bluefruit.configPrphBandwidth(BANDWIDTH_MAX);
  Bluefruit.configUuid128Count(15);
  Bluefruit.begin();
  // Set the connect/disconnect callback handlers
  Bluefruit.Periph.setConnectCallback(connect_callback);
  Bluefruit.Periph.setDisconnectCallback(disconnect_callback);
  bledis.setManufacturer("XIAO");
  bledis.setModel("");
  bledis.begin();
  SetupBleService();
  Bluefruit.setTxPower(14);
  Bluefruit.setName(device_name);
  bledfu.begin();
  blebas.begin();
  blebas.write(batteryPercent);
  startAdv();
}
void updateSubscribedCharacteristics(void) {
  if (on_off_Characteristic.notifyEnabled())
    on_off_Characteristic.notify8(digitalRead(RELAY_PIN));

  float solar_in_voltage = ina3221.getBusVoltage(SOLAR_IN);
  float solar_in_current = ina3221.getCurrentAmps(SOLAR_IN) * 1000;
  printToSerial("SOLAR_IN: " + String(solar_in_voltage, 2) + " V " + String(solar_in_current, 1) + " mA");
  if (solar_in_voltage_Characteristic.notifyEnabled())
    solar_in_voltage_Characteristic.notify32(solar_in_voltage);
  if (solar_in_current_Characteristic.notifyEnabled())
    solar_in_current_Characteristic.notify32(solar_in_current);

  float to_battery_voltage = ina3221.getBusVoltage(TO_BATTERY);
  float to_battery_current = ina3221.getCurrentAmps(TO_BATTERY) * 1000;
  printToSerial("TO_BATTERY: " + String(to_battery_voltage, 2) + " V " + String(to_battery_current, 1) + " mA");
  if (to_battery_voltage_Characteristic.notifyEnabled())
    to_battery_voltage_Characteristic.notify32(to_battery_voltage);
  if (to_battery_current_Characteristic.notifyEnabled())
    to_battery_current_Characteristic.notify32(to_battery_current);

  float load_voltage = ina3221.getBusVoltage(LOAD_CHANNEL);
  float load_current = ina3221.getCurrentAmps(LOAD_CHANNEL) * 1000;
  printToSerial("LOAD_CHANNEL: " + String(load_voltage, 2) + " V " + String(load_current, 1) + " mA");
  if (load_voltage_Characteristic.notifyEnabled())
    load_voltage_Characteristic.notify32(load_voltage);
  if (load_current_Characteristic.notifyEnabled())
    load_current_Characteristic.notify32(load_current);
  float batteryVoltage = load_voltage;
  batteryVoltage = constrain(batteryVoltage, minBatteryVoltage, maxBatteryVoltage);
  batteryPercent = map(batteryVoltage * 100, minBatteryVoltage * 100, maxBatteryVoltage * 100, 0, 100);
  printToSerial("BATTERY: " + String(batteryPercent, DEC) + "%");
  blebas.write(batteryPercent);
}
void loop() {
  digitalWrite(LED_GREEN, !digitalRead(LED_GREEN));
  digitalWrite(LED_BLUE, !digitalRead(LED_BLUE));
  if (Bluefruit.connected()) {
    updateSubscribedCharacteristics();
  }
  bool relayStatus = digitalRead(RELAY_PIN);
  bool shouldBeOn = false;
  DateTime now = rtc.now();
  for (int i = 0; i < programLength; i++) {
    if (!programs[i].enabled) continue;
    int sched = isWithinSchedule(now, programs[i]);
    if (sched == 0) {
      if (batteryPercent < BATTERY_CUTOFF_PERCENT) {
        printToSerial("Voltage below 15%");
        break;
      }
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
