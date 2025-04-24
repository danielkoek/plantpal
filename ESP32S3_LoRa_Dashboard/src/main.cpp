#include <Adafruit_BME280.h>
#include <Adafruit_BMP280.h>
#include <Adafruit_INA3221.h>
#include <Adafruit_SHT31.h>
#include <Adafruit_Sensor.h>
#include <ArduinoJson.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <ESPDash.h>
#include <ElegantOTA.h>
#include <PubSubClient.h>
#include <RadioLib.h>
#include <TinyGPSPlus.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <Wire.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>

#define LORA_CS 41
#define LORA_RST 42
#define LORA_IRQ 39
const char* ssid = "your_wifi_ssid";
const char* password = "your_wifi_password";

bool useBME = false;
bool useBMP = false;
bool useSHT = false;
bool useINA = false;

const char* mqtt_server = "your.mqtt.server";
const int mqtt_port = 1883;
const char* mqtt_user = "username";
const char* mqtt_pass = "password";
const char* mqtt_topic = "esp32s3/lora";
const char* mqtt_command_topic = "esp32s3/relay/set";
const char* mqtt_status_topic = "esp32s3/relay/status";
const char* device_name = "device1";  // Change for different devices

const int relayPins[4] = {21, 19, 18, 5};
bool relayStates[4] = {false, false, false, false};

WiFiClient espClient;
PubSubClient mqttClient(espClient);
Adafruit_BME280 bme;
Adafruit_SHT31 sht;
Adafruit_BMP280 bmp;
Adafruit_INA3221 ina;
TinyGPSPlus gps;
AsyncWebServer server(80);
ESPDash dashboard(&server);
Card tempCard(&dashboard, TEMPERATURE_CARD, "Temperature", "°C");
Card humCard(&dashboard, HUMIDITY_CARD, "Humidity", "%");
Card pressureCard(&dashboard, GENERIC_CARD, "Pressure", "hPa");
Card voltCard(&dashboard, GENERIC_CARD, "INA3221 V1", "V");
Card currentCards[3] = {Card(&dashboard, GENERIC_CARD, "INA3221 I1", "mA"),
                        Card(&dashboard, GENERIC_CARD, "INA3221 I2", "mA"),
                        Card(&dashboard, GENERIC_CARD, "INA3221 I3", "mA")};
Card voltCards[3] = {Card(&dashboard, GENERIC_CARD, "INA3221 V1", "V"),
                     Card(&dashboard, GENERIC_CARD, "INA3221 V2", "V"),
                     Card(&dashboard, GENERIC_CARD, "INA3221 V3", "V")};
Card powerCards[3] = {Card(&dashboard, GENERIC_CARD, "INA3221 P1", "mW"),
                      Card(&dashboard, GENERIC_CARD, "INA3221 P2", "mW"),
                      Card(&dashboard, GENERIC_CARD, "INA3221 P3", "mW")};
Card relayCards[4] = {Card(&dashboard, BUTTON_CARD, "Relay 1", ""),
                      Card(&dashboard, BUTTON_CARD, "Relay 2", ""),
                      Card(&dashboard, BUTTON_CARD, "Relay 3", ""),
                      Card(&dashboard, BUTTON_CARD, "Relay 4", "")};

SX1262 radio = new Module(LORA_CS, LORA_IRQ, LORA_RST, 40);

void setupGPS() {
  Serial1.begin(9600, SERIAL_8N1, 18, 17);  // RX=18, TX=17
}

void gpsTsk(void* pvParameters) {
  while (1) {
    while (Serial1.available() > 0) {
      gps.encode(Serial1.read());
    }

    if (gps.location.isUpdated()) {
      float lat = gps.location.lat();
      float lon = gps.location.lng();
      String gpsData = "LAT:" + String(lat, 6) + ",LON:" + String(lon, 6);
      radio.transmit(gpsData);
    }

    vTaskDelay(10000 / portTICK_PERIOD_MS);
  }
}

bool repeaterMode = false;

void setupLora() {
  if (radio.begin() != RADIOLIB_ERR_NONE) {
    Serial.println("LoRa init failed");
    while (true)
      ;
  }
  radio.setRfSwitchPins(38, RADIOLIB_NC);
}

void loraRxTsk(void* pvParameters) {
  while (1) {
    String recv;
    int state = radio.receive(recv);
    if (recv.length() > 0) {
      Serial.println("LORA IN: " + recv);

      if (recv.startsWith("RELAY_ON")) {
        int pin = recv.substring(9).toInt();
        digitalWrite(pin, HIGH);
      } else if (recv.startsWith("RELAY_OFF")) {
        int pin = recv.substring(10).toInt();
        digitalWrite(pin, LOW);
      } else if (recv == "REPEATER=1") {
        repeaterMode = true;
      } else if (recv == "REPEATER=0") {
        repeaterMode = false;
      }

      if (repeaterMode) {
        radio.transmit(recv);
      }
    }
    vTaskDelay(500 / portTICK_PERIOD_MS);
  }
}

void echoRelayStates() {
  JsonDocument doc;
  doc["device"] = device_name;
  for (int i = 0; i < 4; i++) {
    doc["relay" + String(i + 1)] = relayStates[i];
  }
  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(mqtt_status_topic, buffer);
}

void handleRelayControl(const String& payload) {
  JsonDocument doc;
  DeserializationError error = deserializeJson(doc, payload);

  if (error) {
    Serial.println("Failed to parse JSON for relay control");
    return;
  }

  if (doc["device"].is<String>() && doc["device"] != device_name) {
    return;  // Not for this device
  }

  for (int i = 0; i < 4; i++) {
    String key = "relay" + String(i + 1);
    if (doc["key"].is<bool>()) {
      bool state = doc[key];
      digitalWrite(relayPins[i], state ? HIGH : LOW);
      relayStates[i] = state;
      Serial.printf("Relay %d set to %s\n", i + 1, state ? "ON" : "OFF");
    }
  }

  echoRelayStates();
}

void mqttCallback(char* topic, byte* message, unsigned int length) {
  String payload;
  for (unsigned int i = 0; i < length; i++) {
    payload += (char)message[i];
  }
  if (String(topic) == mqtt_command_topic) {
    handleRelayControl(payload);
  }
}

void setupMQTT() {
  mqttClient.setServer(mqtt_server, mqtt_port);
  mqttClient.setCallback(mqttCallback);
  for (int i = 0; i < 4; i++) {
    pinMode(relayPins[i], OUTPUT);
    digitalWrite(relayPins[i], LOW);
  }
}

void mqttTask(void* pvParameters) {
  while (1) {
    if (!mqttClient.connected()) {
      while (!mqttClient.connected()) {
        if (mqttClient.connect("ESP32S3Client", mqtt_user, mqtt_pass)) {
          Serial.println("MQTT connected");
          mqttClient.subscribe(mqtt_command_topic);
          echoRelayStates();
        } else {
          Serial.println("MQTT connection failed. Retrying...");
          vTaskDelay(5000 / portTICK_PERIOD_MS);
        }
      }
    }
    mqttClient.loop();
    vTaskDelay(10 / portTICK_PERIOD_MS);
  }
}

void publishMQTT(const String& message) {
  if (mqttClient.connected()) {
    mqttClient.publish(mqtt_topic, message.c_str());
  }
}

void setupSensors() {
  if (bme.begin(0x76)) {
    useBME = true;
    Serial.println("BME280 detected.");
  } else if (bmp.begin(0x76)) {
    useBMP = true;
    Serial.println("BMP280 detected.");
  } else if (sht.begin(0x44)) {
    useSHT = true;
    Serial.println("SHT30 detected.");
  } else {
    Serial.println("No temperature/humidity sensor found.");
  }

  if (ina.begin()) {
    useINA = true;
    Serial.println("INA3221 detected.");
  } else {
    Serial.println("INA3221 not found.");
  }
}

void sensorTsk(void* pvParameters) {
  while (1) {
    float temp = NAN, hum = NAN, pres = NAN;
    float voltage[3], current[3], power[3];

    if (useBME) {
      temp = bme.readTemperature();
      hum = bme.readHumidity();
      pres = bme.readPressure() / 100.0F;
    } else if (useBMP) {
      temp = bmp.readTemperature();
      pres = bmp.readPressure() / 100.0F;
    } else if (useSHT) {
      temp = sht.readTemperature();
      hum = sht.readHumidity();
    }

    String payload =
        "T:" + String(temp) + ",H:" + String(hum) + ",P:" + String(pres);

    if (useINA) {
      for (int i = 0; i < 3; i++) {
        voltage[i] = ina.getBusVoltage(i + 1);
        current[i] = ina.getCurrentAmps(i + 1);
        power[i] = voltage[i] * current[i] / 1000.0;
        voltCards[i].update(voltage[i]);
        currentCards[i].update(current[i]);
        powerCards[i].update(power[i]);

        payload += ",V" + String(i + 1) + ":" + String(voltage[i]);
        payload += ",I" + String(i + 1) + ":" + String(current[i]);
        payload += ",P" + String(i + 1) + ":" + String(power[i]);
      }
    }

    radio.transmit(payload);

    tempCard.update(temp);
    humCard.update(hum);
    pressureCard.update(pres);

    vTaskDelay(5000 / portTICK_PERIOD_MS);
  }
}

void setupWebServer() {
  ElegantOTA.begin(&server);
  server.begin();

  for (int i = 0; i < 4; i++) {
    int relayPin = i + 2;  // GPIO 2-5 for relays
    pinMode(relayPin, OUTPUT);
    relayCards[i].attachCallback(
        [relayPin](bool state) { digitalWrite(relayPin, state); });
  }
}

void setupWiFi() {
  Serial.println("Connecting to WiFi...");
  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected");
}

void setupAP() {
  WiFi.softAP("ESP32_AP", "12345678");
  Serial.println("Access Point Started");
}
void setup() {
  Serial.begin(115200);
  setupWiFi();               // WiFi + fallback AP
  setupWebServer();          // OTA + Dashboard
  setupMQTT();               // MQTT setup
  setupLora();               // Lora radio setup
  setupSensors();            // Initialize sensors
  setupGPS();                // Optional GPS
  xTaskCreate(sensorTsk,     // Task function
              "SensorTask",  // Task name
              4096,          // Stack size (bytes)
              NULL,          // Task parameters
              1,    // Task priority (0-24, higher number = higher priority)
              NULL  // Task handle
  );
  xTaskCreate(loraRxTsk,      // Task function
              "LoraReceive",  // Task name
              4096,           // Stack size (bytes)
              NULL,           // Task parameters
              1,    // Task priority (0-24, higher number = higher priority)
              NULL  // Task handle
  );
  xTaskCreate(mqttTask,    // Task function
              "MqttTask",  // Task name
              4096,        // Stack size (bytes)
              NULL,        // Task parameters
              1,    // Task priority (0-24, higher number = higher priority)
              NULL  // Task handle
  );
  xTaskCreate(gpsTsk,        // Task function
              "GPSReceive",  // Task name
              4096,          // Stack size (bytes)
              NULL,          // Task parameters
              1,    // Task priority (0-24, higher number = higher priority)
              NULL  // Task handle
  );
}

void loop() {
  // Empty loop - FreeRTOS scheduler handles the tasks
  vTaskDelay(1000 / portTICK_PERIOD_MS);
}
