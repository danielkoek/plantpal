#ifndef LORA_HANDLER_H
#define LORA_HANDLER_H

#include <RadioLib.h>

#define LORA_CS 41
#define LORA_RST 42
#define LORA_IRQ 39

SX1262 radio = new Module(LORA_CS, LORA_IRQ, LORA_RST, 40);
bool repeaterMode = false;

void setupLora() {
  if (radio.begin() != RADIOLIB_ERR_NONE) {
    Serial.println("LoRa init failed");
    while (true)
      ;
  }
  radio.setRfSwitchPins(38, RADIOLIB_NC);
}

void loraReceiveTask(void *pvParameters) {
  while (1) {
    String recv = radio.receive();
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

#endif