/*
    Meshtastic send/receive client

    Connects to a Meshtastic node via WiFi or Serial (and maybe one day Bluetooth),
    and instructs it to send a text message every SEND_PERIOD milliseconds.
    The destination and channel to use can be specified.

    If the Meshtastic nodes receives a text message, it will call a callback function,
    which prints the message to the serial console.
*/

#include <Meshtastic.h>
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEScan.h>
#include <BLEAdvertisedDevice.h>
// Pins to use for SoftwareSerial. Boards that don't use SoftwareSerial, and
// instead provide their own Serial1 connection through fixed pins
// will ignore these settings and use their own.
#define SERIAL_RX_PIN 20
#define SERIAL_TX_PIN 21
// A different baud rate to communicate with the Meshtastic device can be specified here
#define BAUD_RATE 9600

// Send a text message every this many seconds
#define SEND_PERIOD 300
int scanTime = 5;  //In seconds
BLEScan* pBLEScan;
uint32_t next_send_time = 0;
bool not_yet_connected = true;

// This callback function will be called whenever the radio connects to a node
void connected_callback(mt_node_t* node, mt_nr_progress_t progress) {
  if (not_yet_connected)
    Serial.println("Connected to Meshtastic device!");
  not_yet_connected = false;
}

// This callback function will be called whenever the radio receives a text message
void text_message_callback(uint32_t from, uint32_t to, uint8_t channel, const char* text) {
  // Do your own thing here. This example just prints the message to the serial console.
  Serial.print("Received a text message on channel: ");
  Serial.print(channel);
  Serial.print(" from: ");
  Serial.print(from);
  Serial.print(" to: ");
  Serial.print(to);
  Serial.print(" message: ");
  Serial.println(text);
  if (to == 0xFFFFFFFF) {
    Serial.println("This is a BROADCAST message.");
  } else if (to == my_node_num) {
    Serial.println("This is a DM to me!");
  } else {
    Serial.println("This is a DM to someone else.");
  }
}
class MyAdvertisedDeviceCallbacks : public BLEAdvertisedDeviceCallbacks {
  void onResult(BLEAdvertisedDevice advertisedDevice) {
    Serial.printf("Advertised Device: %s \n", advertisedDevice.toString().c_str());
  }
};
void setup() {
  // Try for up to five seconds to find a serial port; if not, the show must go on
  Serial.begin(9600);
  while (true) {
    if (Serial) break;
    if (millis() > 5000) {
      Serial.print("Couldn't find a serial port after 5 seconds, continuing anyway");
      break;
    }
  }
  BLEDevice::init("");
  pBLEScan = BLEDevice::getScan();  //create new scan
  pBLEScan->setAdvertisedDeviceCallbacks(new MyAdvertisedDeviceCallbacks());
  pBLEScan->setActiveScan(true);  //active scan uses more power, but get results faster
  pBLEScan->setInterval(100);
  pBLEScan->setWindow(99);  // less or equal setInterval value
  Serial.print("Booted Meshtastic send/receive client in ");
  Serial.print("serial");
  mt_serial_init(SERIAL_RX_PIN, SERIAL_TX_PIN, BAUD_RATE);
  Serial.println(" mode");

  // Set to true if you want debug messages
  mt_set_debug(false);

  randomSeed(micros());

  // Initial connection to the Meshtastic device
  mt_request_node_report(connected_callback);

  // Register a callback function to be called whenever a text message is received
  set_text_message_callback(text_message_callback);
}
void printToSerial(const String& msg) {
  uint32_t dest = BROADCAST_ADDR;
  // Change this to another index if you want to send on a different channel
  uint8_t channel_index = 1;
  mt_send_text(msg.c_str(), dest, channel_index);
}
void loop() {
  // Record the time that this loop began (in milliseconds since the device booted)
  uint32_t now = millis();

  // Run the Meshtastic loop, and see if it's able to send requests to the device yet
  bool can_send = mt_loop(now);
  BLEScanResults* foundDevices = pBLEScan->start(scanTime, false);
  // If we can send, and it's time to do so, send a text message and schedule the next one.
  if (can_send && now >= next_send_time) {

    // Change this to a specific node number if you want to send to just one node

    int deviceCount = foundDevices->getCount();
    printToSerial("Found devices:" + String(foundDevices->getCount()));
    for (uint32_t i = 0; i < deviceCount; i++) {
      BLEAdvertisedDevice device = foundDevices->getDevice(i);

      printToSerial("Found devices:" + String(device.getName()));
    }
    pBLEScan->clearResults();  // delete results fromBLEScan buffer to release memory

    next_send_time = now + SEND_PERIOD * 1000;
  }
}
