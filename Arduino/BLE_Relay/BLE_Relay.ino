#include <bluefruit.h>
#include <Wire.h>
#include "Adafruit_INA3221.h"


#define RELAY_PIN D1 

Adafruit_INA3221 ina3221;

// BLE Service
BLEDfu bledfu;    // OTA DFU service
BLEDis bledis;    // device information
BLEUart bleuart;  // uart over ble

BLEService relayService = BLEService(0x180A);
BLECharacteristic relayChar = BLECharacteristic(0x2A57);  // Relay control (write)

// Voltage/Current Characteristics
BLECharacteristic ch2VoltageChar("2A58");  // example UUIDs
BLECharacteristic ch2CurrentChar("2A59");
BLECharacteristic ch3VoltageChar("2A5A");
BLECharacteristic ch3CurrentChar("2A5B");

void setup() {
  Serial.begin(115200);

  Wire.begin();
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);


  ina3221.begin(0x41, &Wire);

  ina3221.setAveragingMode(INA3221_AVG_16_SAMPLES);
  for (uint8_t i = 0; i < 3; i++) {
    ina3221.setShuntResistance(i, 0.05);
  }
  // Setup the BLE LED to be enabled on CONNECT
  // Note: This is actually the default behaviour, but provided
  // here in case you want to control this LED manually via PIN 19
  Bluefruit.autoConnLed(false);

  // Config the peripheral connection with maximum bandwidth
  // more SRAM required by SoftDevice
  // Note: All config***() function must be called before begin()
  Bluefruit.configPrphBandwidth(BANDWIDTH_MAX);

  // BLE Init
  Bluefruit.begin();
  Bluefruit.setTxPower(8);  // Check bluefruit.h for supported values
  Bluefruit.setName("XIAO-Relay");
  Bluefruit.Periph.setConnectCallback(connect_callback);
  Bluefruit.Periph.setDisconnectCallback(disconnect_callback);

  // To be consistent OTA DFU should be added first if it exists
  bledfu.begin();

  // Configure and Start Device Information Service
  bledis.setManufacturer("PlantPal.ie");
  bledis.begin();

  // Configure and Start BLE Uart Service
  bleuart.begin();

  // Relay control characteristic
  relayService.begin();

  // Properties = Read + Write
  // Permission = Open to read, Open to write
  // Fixed Len  = 1 (LED state)
  relayChar.setProperties(CHR_PROPS_READ | CHR_PROPS_WRITE);
  relayChar.setPermission(SECMODE_OPEN, SECMODE_OPEN);
  relayChar.setFixedLen(1);
  relayChar.begin();
  relayChar.write8(0x00);  // relay = off when connected

  relayChar.setWriteCallback(relay_write_callback);

  // Voltage/Current characteristics setup
  setupSensorCharacteristic(ch2VoltageChar, "CH2 Voltage (V)");
  setupSensorCharacteristic(ch2CurrentChar, "CH2 Current (mA)");
  setupSensorCharacteristic(ch3VoltageChar, "CH3 Voltage (V)");
  setupSensorCharacteristic(ch3CurrentChar, "CH3 Current (mA)");

  Bluefruit.Advertising.addService(relayService);
  Serial.println("BLE + OTA + INA3221 + Sensor Data ready!");

  // Set up and start advertising
  startAdv();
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

void loop() {
  if (Bluefruit.connected()) {
    //Serial.printf("Bluetooth connected \n");
  }

  static uint32_t lastMillis = 0;
  if (millis() - lastMillis > 2000) {
    lastMillis = millis();
    // checkI2CPorts();
    // Read INA3221
    float ch2_voltage = ina3221.getBusVoltage(1);
    float ch2_current = ina3221.getCurrentAmps(1) * 1000;

    float ch3_voltage = ina3221.getBusVoltage(2);
    float ch3_current = ina3221.getCurrentAmps(2) * 1000;

    // Log to serial
    //Serial.printf("CH2: %.2f V, %.1f mA\n", ch2_voltage, ch2_current);
    //Serial.printf("CH3: %.2f V, %.1f mA\n", ch3_voltage, ch3_current);

    // Update BLE characteristics
    char ch2_voltageStr[10];  // enough for "123.45\0"
    snprintf(ch2_voltageStr, sizeof(ch2_voltageStr), "%.2f", ch2_voltage);
    ch2VoltageChar.write(ch2_voltageStr);
    char ch2_currentStr[10];  // enough for "123.45\0"
    snprintf(ch2_currentStr, sizeof(ch2_currentStr), "%.2f", ch2_current);
    ch2CurrentChar.write(ch2_currentStr);
    char ch3_voltageStr[10];  // enough for "123.45\0"
    snprintf(ch3_voltageStr, sizeof(ch3_voltageStr), "%.2f", ch3_voltage);
    ch3VoltageChar.write(ch3_voltageStr);
    char ch3_currentStr[10];  // enough for "123.45\0"
    snprintf(ch3_currentStr, sizeof(ch3_currentStr), "%.2f", ch3_current);
    ch3CurrentChar.write(ch3_currentStr);
  }
}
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

// === BLE Callbacks ===
void setRelay(bool on, bool internal = false) {
  digitalWrite(RELAY_PIN, on ? HIGH : LOW);
  if (internal) {
    relayChar.write8(on);
  }
}

void relay_write_callback(uint16_t conn_hdl, BLECharacteristic* chr, uint8_t* data, uint16_t len) {
  (void)conn_hdl;
  (void)chr;
  (void)len;  // len should be 1

  // data = 1 -> LED = On
  // data = 0 -> LED = Off
  Serial.print("New data received:");
  Serial.println(data[0], HEX);
  setRelay(data[0], true);
}
void connect_callback(uint16_t conn_handle) {
  Serial.println("BLE Connected");
}

void disconnect_callback(uint16_t conn_handle, uint8_t reason) {
  Serial.print("BLE Disconnected, reason = ");
  Serial.println(reason);
}


void setupSensorCharacteristic(BLECharacteristic& chr, const char* name) {
  chr.setProperties(CHR_PROPS_READ | CHR_PROPS_NOTIFY);
  chr.setPermission(SECMODE_OPEN, SECMODE_NO_ACCESS);
  chr.setFixedLen(4);  // 4 bytes for float
  chr.begin();
}
