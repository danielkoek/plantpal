#ifndef WIFI_SETUP_H
#define WIFI_SETUP_H

#include <ESPAsyncWebServer.h>
#include <WiFi.h>


const char* ssid = "your_wifi_ssid";
const char* password = "your_wifi_password";
AsyncWebServer server(80);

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

#endif
