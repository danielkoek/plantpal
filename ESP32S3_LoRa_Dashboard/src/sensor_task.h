#ifndef SENSOR_TASK_H
#define SENSOR_TASK_H

#include <Adafruit_BME280.h>
#include <Adafruit_BMP280.h>
#include <Adafruit_INA3221.h>
#include <Adafruit_SHT31.h>
#include <Adafruit_Sensor.h>
#include <Wire.h>

Adafruit_BME280 bme;
Adafruit_SHT31 sht;
Adafruit_BMP280 bmp;
Adafruit_INA3221 ina;

bool useBME = false;
bool useBMP = false;
bool useSHT = false;
bool useINA = false;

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

void sensorTask(void *pvParameters) {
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
        voltage[i] = ina.getBusVoltage_V(i + 1);
        current[i] = ina.getCurrent_mA(i + 1);
        power[i] = voltage[i] * current[i] / 1000.0;
        voltCards[i].update(voltage[i]);
        currentCards[i].update(current[i]);
        powerCards[i].update(power[i]);

        payload += ",V" + String(i + 1) + ":" + String(voltage[i]);
        payload += ",I" + String(i + 1) + ":" + String(current[i]);
        payload += ",P" + String(i + 1) + ":" + String(power[i]);
      }
    }

    lora.transmit(payload);

    tempCard.update(temp);
    humCard.update(hum);
    pressureCard.update(pres);

    vTaskDelay(5000 / portTICK_PERIOD_MS);
  }
}

void createTasks() {
  xTaskCreatePinnedToCore(sensorTask, "SensorTask", 4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(loraReceiveTask, "LoraReceive", 4096, NULL, 1, NULL,
                          1);
}

#endif