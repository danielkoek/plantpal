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

void EpaperDisplay::ShowReading(const AirReading& reading, const String& time,
                                RefreshMode mode) {
  if (!_ready) return;

  // Work out the value strings once, and whether any actually changed since the
  // last draw — a noisy sensor reading that still rounds the same shouldn't
  // trigger a partial refresh (that's what ghosts the panel).
  String values[RowCount];
  BuildValues(reading, values);

  bool valuesChanged = _firstRender;
  for (uint8_t i = 0; i < RowCount; i++) {
    if (values[i] != _lastValues[i]) valuesChanged = true;
    _lastValues[i] = values[i];
  }

  _segments++;  // each cycle fills one more progress segment
  RenderReading(reading, time, values);
  RefreshFrame(mode, valuesChanged);
}

void EpaperDisplay::ShowFault(const String& message) {
  if (!_ready) return;
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);
  _epaper.setTextSize(3);
  _epaper.drawString("PlantPal - Air", 20, 20);
  _epaper.setTextSize(2);
  _epaper.drawString(message, 20, 90);
  _epaper.update();  // faults are rare — always a clean full refresh
  _segments = 0;
}

void EpaperDisplay::Sleep() {
  if (_ready) _epaper.sleep();
}

void EpaperDisplay::BuildValues(const AirReading& reading, String* values) {
  const bool ok = reading.IsValid;
  values[0] = Fmt(reading.Temperature, ok, " C");
  values[1] = Fmt(reading.Humidity, ok, " %");
  values[2] = FmtInt(reading.Co2, ok, " ppm");
  values[3] = Fmt(reading.Pm1p0, ok, " ug/m3");
  values[4] = Fmt(reading.Pm2p5, ok, " ug/m3");
  values[5] = Fmt(reading.Pm4p0, ok, " ug/m3");
  values[6] = Fmt(reading.Pm10p0, ok, " ug/m3");
  values[7] = Fmt(reading.VocIndex, ok, "");
  values[8] = Fmt(reading.NoxIndex, ok, "");
}

void EpaperDisplay::RenderReading(const AirReading& reading, const String& time,
                                  const String* values) {
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);

  _epaper.setTextSize(3);
  _epaper.drawString("PlantPal - Air", 20, 20);
  DrawClock(time);

  if (!reading.IsValid) {
    _epaper.setTextSize(2);
    _epaper.drawString("Waiting for sensor data...", 20, 70);
  }

  static const char* labels[RowCount] = {"Temp", "Humidity", "CO2",  "PM1", "PM2.5",
                                         "PM4",  "PM10",     "VOC",  "NOx"};
  int32_t y = 120;
  const int32_t rowHeight = 72;  // 9 rows fit the ~800px tall portrait screen
  for (uint8_t i = 0; i < RowCount; i++) {
    DrawRow(labels[i], values[i], y);
    y += rowHeight;
  }

  DrawProgressBar();
}

void EpaperDisplay::DrawClock(const String& time) {
  if (time.length() == 0) return;

  // Top-right, aligned to the same baseline as the title. Right-datum keeps it
  // pinned to the edge regardless of digit widths; reset to default after.
  _epaper.setTextSize(3);
  _epaper.setTextDatum(TR_DATUM);
  _epaper.drawString(time, _epaper.width() - 20, 20);
  _epaper.setTextDatum(TL_DATUM);
}

void EpaperDisplay::DrawProgressBar() {
  // A track filled one segment per cycle: shows how far we are toward the next
  // full refresh (it empties when that happens).
  const int32_t width = _epaper.width();
  const int32_t segWidth = width / FullRefreshEvery;

  _epaper.drawRect(0, BarY, segWidth * FullRefreshEvery, BarHeight, TFT_BLACK);
  for (uint8_t i = 0; i < _segments; i++) {
    _epaper.fillRect(i * segWidth + 1, BarY + 2, segWidth - 2, BarHeight - 4, TFT_BLACK);
  }
}

void EpaperDisplay::DrawRow(const char* label, const String& value, int32_t y) {
  // Label left, value right — value column at 220 fits the 480px-wide portrait.
  _epaper.setTextSize(3);
  _epaper.drawString(label, 20, y);
  _epaper.drawString(value, 220, y);
}

void EpaperDisplay::RefreshFrame(RefreshMode mode, bool valuesChanged) {
  const bool full = (mode == RefreshMode::Full) || _firstRender ||
                    (_segments >= FullRefreshEvery);
  _firstRender = false;

  if (full) {
    _epaper.update();  // clean sweep: clears ghosting and empties the bar
    _segments = 0;
    return;
  }

  // Values change only sometimes — refresh their column strip only when they do.
  if (valuesChanged) {
    _epaper.updataPartial(ValueX, ValueY, _epaper.width() - ValueX, ValueH);
  }
  // The progress bar advances every cycle, so refresh its small strip each time.
  _epaper.updataPartial(0, BarY, _epaper.width(), BarHeight);
}
