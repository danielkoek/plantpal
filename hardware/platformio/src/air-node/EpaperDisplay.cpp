#include "EpaperDisplay.h"

#include <string.h>

#include "Log.h"

bool EpaperDisplay::Begin() {
  _epaper.begin();
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers the whole buffer; fillScreen can clip
  _epaper.update();  // one clean full refresh on boot
  _ready = true;
  Log::Info("E-paper ready (" + String(Width()) + "x" + String(Height()) + ")");
  return _ready;
}

void EpaperDisplay::ShowMessage(const String& title, const String& detail) {
  if (!_ready) return;
  _epaper.fillSprite(TFT_WHITE);
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);
  _epaper.setTextDatum(TL_DATUM);
  _epaper.setTextSize(3);
  _epaper.drawString(title, 20, 20);
  _epaper.setTextSize(2);
  _epaper.drawString(detail, 20, 90);
  _epaper.update();
}

void EpaperDisplay::WriteBytes(uint32_t offset, const uint8_t* data, uint32_t length) {
  if (!_ready) return;
  const uint32_t size = _epaper.SizeBytes();
  if (offset >= size) return;
  if (length > size - offset) length = size - offset;

  uint8_t* destination = _epaper.Pixels() + offset;
  for (uint32_t i = 0; i < length; i++) {
    destination[i] = InvertIncomingBits ? static_cast<uint8_t>(~data[i]) : data[i];
  }
}

void EpaperDisplay::WriteRectRow(uint16_t x, uint16_t y, const uint8_t* data,
                                 uint16_t byteCount) {
  if (y >= Height()) return;
  WriteBytes(static_cast<uint32_t>(y) * _epaper.StrideBytes() + x / 8, data, byteCount);
}

void EpaperDisplay::RefreshFull() {
  if (!_ready) return;
  _epaper.update();
}

void EpaperDisplay::RefreshRect(uint16_t x, uint16_t y, uint16_t width, uint16_t height) {
  if (!_ready) return;
  _epaper.updataPartial(x, y, width, height);
}

void EpaperDisplay::Sleep() {
  if (_ready) _epaper.sleep();
}
