#include "gps_handler.h"
#include "lora_handler.h"
#include "mqtt_handler.h"
#include "sensor_task.h"
#include "web_server.h"
#include "wifi_setup.h"

void setup() {
  Serial.begin(115200);
  setupWiFi();       // WiFi + fallback AP
  setupWebServer();  // OTA + Dashboard
  setupMQTT();       // MQTT setup
  setupLora();       // Lora radio setup
  setupSensors();    // Initialize sensors
  setupGPS();        // Optional GPS
  createTasks();     // Launch FreeRTOS tasks
}
void createTasks() {
  xTaskCreatePinnedToCore(sensorTsk, "SensorTask", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(loraRxTsk, "LoraReceive", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(gpsTsk, "GPSReceive", 4096, NULL, 1, NULL, 1);
}

void loop() {
  // Loop intentionally left empty, all logic is handled by FreeRTOS tasks
}