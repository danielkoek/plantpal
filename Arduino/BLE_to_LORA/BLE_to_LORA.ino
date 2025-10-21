#include <Arduino.h>
#include <NimBLEDevice.h>
#include <RadioLib.h>

int scanTime = 5 * 1000;  // In milliseconds
NimBLEScan *pBLEScan;
#define LORA_CS 41
#define LORA_DIO1 39
#define LORA_RST 42
#define LORA_BUSY 40

// LoRa parameters
#define FREQUENCY 868.0      // EU868 example
#define DUTY_CYCLE_MS 60000  // 60s between sends
// LoRa module instance
SX1262 radio = new Module(LORA_CS, LORA_DIO1, LORA_RST, LORA_BUSY);
// save transmission state between loops
int transmissionState = RADIOLIB_ERR_NONE;

// flag to indicate that a packet was sent
volatile bool transmittedFlag = false;

// this function is called when a complete packet
// is transmitted by the module
// IMPORTANT: this function MUST be 'void' type
//            and MUST NOT have any arguments!
ICACHE_RAM_ATTR
void setFlag(void) {
  // we sent a packet, set the flag
  transmittedFlag = true;
}

struct BTRecord {
  String mac;
  String dataHex;  // raw payload hex (or trimmed BTHome sensor data)
  int rssi;
};

std::vector<BTRecord> btRecords;
unsigned long lastSendTime = 0;

// Utility to convert bytes to hex string
String bytesToHex(const std::string &data) {
  String s;
  const uint8_t *buf = (const uint8_t *)data.data();
  for (size_t i = 0; i < data.size(); i++) {
    uint8_t b = buf[i];
    if (b < 16) s += "0";
    s += String(b, HEX);
  }
  s.toUpperCase();
  return s;
}

bool recordExists(const String &mac, const String &dataHex) {
  for (auto &r : btRecords) {
    if (r.mac == mac && r.dataHex == dataHex) {
      return true;
    }
  }
  return false;
}

class ScanCallbacks : public NimBLEScanCallbacks {
  void onResult(const NimBLEAdvertisedDevice *advertisedDevice) override {
    if (advertisedDevice->haveName()) {
      Serial.print("Device name: ");
      Serial.println(advertisedDevice->getName().c_str());
      //Serial.println("");
    }

    if (advertisedDevice->haveServiceUUID()) {
      NimBLEUUID devUUID = advertisedDevice->getServiceUUID();
      Serial.print("Found ServiceUUID: ");
      Serial.println(devUUID.toString().c_str());
      //Serial.println("");
    }

    NimBLEUUID bthomeUUID = (uint16_t)0xfcd2;
    if (advertisedDevice->getServiceUUID().equals(bthomeUUID)) {
      std::string serviceData = advertisedDevice->getServiceData(bthomeUUID);
      Serial.println("Found data");
    }
  }
} scanCallbacks;


void setup() {
  Serial.begin(115200);
  Serial.println("Scanning...");

  NimBLEDevice::init("");                      // Initialize the device, you can specify a device name if you want.
  pBLEScan = NimBLEDevice::getScan();          // Create the scan object.
  pBLEScan->setScanCallbacks(&scanCallbacks);  // Set the callback for when devices are discovered, no duplicates.
  pBLEScan->setActiveScan(true);               // Set active scanning, this will get more data from the advertiser.
  Serial.print(F("[SX1262] Initializing ... "));
  int state = radio.begin(FREQUENCY);
  if (state == RADIOLIB_ERR_NONE) {
    Serial.println(F("success!"));
  } else {
    Serial.print(F("failed, code "));
    Serial.println(state);
    while (true) { delay(10); }
  }
  radio.setRfSwitchPins(38, RADIOLIB_NC);
  radio.setPacketSentAction(setFlag);

  transmissionState = radio.startTransmit("INIT");
}
int count = 0;
void loop() {
  NimBLEScanResults foundDevices = pBLEScan->getResults(scanTime, false);
  Serial.print("Devices found: ");
  Serial.println(foundDevices.getCount());
  Serial.println("Scan done!");
  pBLEScan->clearResults();  // delete results scan buffer to release memory
  delay(2000);
  if (false && transmittedFlag) {
    // reset flag
    transmittedFlag = false;

    if (transmissionState == RADIOLIB_ERR_NONE) {
      // packet was successfully sent
      Serial.println(F("transmission finished!"));

      // NOTE: when using interrupt-driven transmit method,
      //       it is not possible to automatically measure
      //       transmission data rate using getDataRate()

    } else {
      Serial.print(F("failed, code "));
      Serial.println(transmissionState);
    }

    // clean up after transmission is finished
    // this will ensure transmitter is disabled,
    // RF switch is powered down etc.
    radio.finishTransmit();

    delay(10);

    // send another one
    Serial.print(F("[SX1262] Sending another packet ... "));

    // you can transmit C-string or Arduino string up to
    // 256 characters long
    String str = "Hello World! #" + String(count++);
    transmissionState = radio.startTransmit(str);

    // you can also transmit byte array up to 256 bytes long
    /*
      byte byteArr[] = {0x01, 0x23, 0x45, 0x67,
                        0x89, 0xAB, 0xCD, 0xEF};
      transmissionState = radio.startTransmit(byteArr, 8);
    */
  }
}
