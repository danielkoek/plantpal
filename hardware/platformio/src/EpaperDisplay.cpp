#include "EpaperDisplay.h"

#include "Log.h"

namespace {
// Format a float to one decimal, or "--" when we have no valid reading.
String Fmt(float value, bool valid, const char* unit) {
  if (!valid) return String("--");
  return String(value, 1) + unit;
}
String FmtInt(uint16_t value, bool valid, const char* unit) {
  if (!valid) return String("--");
  return String(value) + unit;
}
}  // namespace

bool EpaperDisplay::Begin() {
  _epaper.begin();
  _epaper.setRotation(1);  // portrait: long side vertical (480 wide x 800 tall)
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.update();  // one clean full refresh on boot
  _ready = true;
  Log::Info("E-paper ready");
  return _ready;
}

void EpaperDisplay::ShowReading(const AirReading& reading, RefreshMode mode) {
  if (!_ready) return;
  RenderReading(reading);
  Refresh(mode);
}

void EpaperDisplay::ShowFault(const String& message) {
  if (!_ready) return;
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);
  _epaper.setTextSize(3);
  _epaper.drawString("PlantPal - Air", 20, 20);
  _epaper.setTextSize(2);
  _epaper.drawString(message, 20, 90);
  Refresh(RefreshMode::Full);
}

void EpaperDisplay::Sleep() {
  if (_ready) _epaper.sleep();
}

void EpaperDisplay::RenderReading(const AirReading& reading) {
  const bool ok = reading.IsValid;

  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);

  _epaper.setTextSize(3);
  _epaper.drawString("PlantPal - Air", 20, 20);

  if (!ok) {
    _epaper.setTextSize(2);
    _epaper.drawString("Waiting for sensor data...", 20, 70);
  }

  int32_t y = 120;
  const int32_t rowHeight = 72;  // 9 rows fit the ~800px tall portrait screen
  DrawRow("Temp",     Fmt(reading.Temperature, ok, " C"),   y); y += rowHeight;
  DrawRow("Humidity", Fmt(reading.Humidity, ok, " %"),      y); y += rowHeight;
  DrawRow("CO2",      FmtInt(reading.Co2, ok, " ppm"),      y); y += rowHeight;
  DrawRow("PM1",      Fmt(reading.Pm1p0, ok, " ug/m3"),     y); y += rowHeight;
  DrawRow("PM2.5",    Fmt(reading.Pm2p5, ok, " ug/m3"),     y); y += rowHeight;
  DrawRow("PM4",      Fmt(reading.Pm4p0, ok, " ug/m3"),     y); y += rowHeight;
  DrawRow("PM10",     Fmt(reading.Pm10p0, ok, " ug/m3"),    y); y += rowHeight;
  DrawRow("VOC",      Fmt(reading.VocIndex, ok, ""),        y); y += rowHeight;
  DrawRow("NOx",      Fmt(reading.NoxIndex, ok, ""),        y);
}

void EpaperDisplay::DrawRow(const char* label, const String& value, int32_t y) {
  // Label left, value right — value column at 220 fits the 480px-wide portrait.
  _epaper.setTextSize(3);
  _epaper.drawString(label, 20, y);
  _epaper.drawString(value, 220, y);
}

void EpaperDisplay::Refresh(RefreshMode mode) {
  const bool forceFull =
      (mode == RefreshMode::Full) || (_partialCount >= FullRefreshEvery);

  if (forceFull) {
    _epaper.update();
    _partialCount = 0;
  } else {
    // Refresh the whole content area as a partial region (fast, low flicker).
    // Use live width/height so this follows the current rotation.
    _epaper.updataPartial(0, 0, _epaper.width(), _epaper.height());
    _partialCount++;
  }
}
