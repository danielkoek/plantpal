#include "TFT_eSPI.h"
#include "image.h"
EPaper epaper;
void setup() {

  Serial.begin(115200);
  delay(2000);
  Serial.println("4.26\" E-Paper Bitmap Display Example");

  epaper.begin();

  // Clear screen to white
  epaper.fillScreen(TFT_WHITE);
  epaper.update();
  delay(1000);

  // Display bitmap image using drawBitmap API
  // drawBitmap(x, y, bitmap_data, width, height, fgcolor, bgcolor)
  epaper.drawBitmap(0, 0, gImage_4inch26, 800, 480, TFT_WHITE, TFT_BLACK);
  epaper.update();

  Serial.println("Bitmap displayed successfully");

  // Put display to sleep to save power
  epaper.sleep();
}

void loop() {
  // Nothing to do here
}
