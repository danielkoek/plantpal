#ifndef WEB_SERVER_H
#define WEB_SERVER_H
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <ESPDash.h>
#include <ElegantOTA.h>
#include <WiFi.h>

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

#endif