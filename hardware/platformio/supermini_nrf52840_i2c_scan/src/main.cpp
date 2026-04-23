#include <Arduino.h>
#include <Wire.h>

void setup() {
  Serial.begin(115200);
  while (!Serial && millis() < 5000)
    ;  // wait up to 5s for serial

  Wire.begin();
  Serial.println("nRF52840 I2C Scanner");
  Serial.println("--------------------");
}

void loop() {
  Serial.println("Scanning I2C bus...");

  int found = 0;

  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    uint8_t error = Wire.endTransmission();

    if (error == 0) {
      Serial.print("  Device at 0x");
      if (addr < 0x10) Serial.print("0");
      Serial.println(addr, HEX);
      found++;
    }
  }

  if (found == 0) {
    Serial.println("  No devices found");
  } else {
    Serial.print("  Total: ");
    Serial.print(found);
    Serial.println(" device(s)");
  }

  Serial.println();
  delay(3000);
}
