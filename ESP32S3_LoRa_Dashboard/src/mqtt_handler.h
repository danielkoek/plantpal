#ifndef MQTT_HANDLER_H
#define MQTT_HANDLER_H
#include <ArduinoJson.h>
#include <PubSubClient.h>
#include <WiFiClient.h>

WiFiClient espClient;
PubSubClient mqttClient(espClient);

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

void echoRelayStates() {
  StaticJsonDocument<256> doc;
  doc["device"] = device_name;
  for (int i = 0; i < 4; i++) {
    doc["relay" + String(i + 1)] = relayStates[i];
  }
  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(mqtt_status_topic, buffer);
}

void handleRelayControl(const String& payload) {
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, payload);

  if (error) {
    Serial.println("Failed to parse JSON for relay control");
    return;
  }

  if (doc.containsKey("device") && String(doc["device"]) != device_name) {
    return;  // Not for this device
  }

  for (int i = 0; i < 4; i++) {
    String key = "relay" + String(i + 1);
    if (doc.containsKey(key)) {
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

#endif