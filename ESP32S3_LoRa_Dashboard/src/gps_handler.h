#ifndef GPS_HANDLER_H
#define GPS_HANDLER_H

#include <TinyGPSPlus.h>
TinyGPSPlus gps;

void setupGPS() {
  Serial1.begin(9600, SERIAL_8N1, 18, 17);  // RX=18, TX=17
}

void gpsTask(void *pvParameters) {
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

#endif
