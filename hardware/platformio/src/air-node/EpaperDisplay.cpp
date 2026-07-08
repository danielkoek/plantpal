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
  // last draw — a noisy reading that still rounds the same shouldn't trigger a
  // partial refresh (that's what ghosts the panel).
  String values[RowCount];
  BuildValues(reading, values);

  bool contentChanged = _firstRender;
  for (uint8_t i = 0; i < RowCount; i++) {
    if (values[i] != _lastValues[i]) contentChanged = true;
    _lastValues[i] = values[i];
  }

  // Periodically append to the rolling history that feeds the sparklines.
  if (reading.IsValid && ++_sampleCounter >= SampleEveryCycles) {
    _history.Add(reading);
    _sampleCounter = 0;
    contentChanged = true;  // the graphs moved, so the strip must refresh
  }

  _segments++;  // each cycle fills one more progress segment
  RenderReading(reading, time, values);
  RefreshFrame(mode, contentChanged);
}

void EpaperDisplay::ShowFault(const String& message) {
  if (!_ready) return;
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);
  _epaper.setTextDatum(TL_DATUM);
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
  // PM values share one unit (ug/m3); omitted per-row to leave room for the
  // sparklines (labels PM1/PM2.5/PM4/PM10 make the unit unambiguous).
  values[static_cast<uint8_t>(Metric::Temperature)] = Fmt(reading.Temperature, ok, " C");
  values[static_cast<uint8_t>(Metric::Humidity)]    = Fmt(reading.Humidity, ok, " %");
  values[static_cast<uint8_t>(Metric::Co2)]         = FmtInt(reading.Co2, ok, " ppm");
  values[static_cast<uint8_t>(Metric::Pm1p0)]       = Fmt(reading.Pm1p0, ok, "");
  values[static_cast<uint8_t>(Metric::Pm2p5)]       = Fmt(reading.Pm2p5, ok, "");
  values[static_cast<uint8_t>(Metric::Pm4p0)]       = Fmt(reading.Pm4p0, ok, "");
  values[static_cast<uint8_t>(Metric::Pm10p0)]      = Fmt(reading.Pm10p0, ok, "");
  values[static_cast<uint8_t>(Metric::Voc)]         = Fmt(reading.VocIndex, ok, "");
  values[static_cast<uint8_t>(Metric::Nox)]         = Fmt(reading.NoxIndex, ok, "");
}

void EpaperDisplay::RenderReading(const AirReading& reading, const String& time,
                                  const String* values) {
  _epaper.fillSprite(TFT_WHITE);  // fillSprite covers whole buffer (rotation-safe); fillScreen clips in portrait
  _epaper.setTextColor(TFT_BLACK, TFT_WHITE);

  _epaper.setTextSize(3);
  _epaper.setTextDatum(TL_DATUM);
  _epaper.drawString("PlantPal - Air", 20, 20);
  DrawClock(time);
  DrawProgressBar();

  if (!reading.IsValid) {
    _epaper.setTextSize(2);
    _epaper.drawString("Waiting for sensor data...", 20, 76);
  }

  static const char* labels[RowCount] = {"Temp", "Humidity", "CO2",  "PM1",  "PM2.5",
                                         "PM4",  "PM10",      "VOC",  "NOx"};
  int32_t y = 120;
  const int32_t rowHeight = 72;  // 9 rows fit the ~800px tall portrait screen
  for (uint8_t i = 0; i < RowCount; i++) {
    _epaper.setTextSize(3);
    _epaper.setTextDatum(TL_DATUM);
    _epaper.drawString(labels[i], 20, y);

    // Right-align the value so digits line up and never run into the sparkline.
    _epaper.setTextDatum(TR_DATUM);
    _epaper.drawString(values[i], ValueRight, y);
    _epaper.setTextDatum(TL_DATUM);

    DrawSparkline(_history.Get(static_cast<Metric>(i)), SparkX, y - 4, SparkW, SparkH);
    y += rowHeight;
  }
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

void EpaperDisplay::DrawSparkline(const MetricHistory& history, int32_t x,
                                  int32_t y, int32_t w, int32_t h) {
  _epaper.drawRect(x, y, w, h, TFT_BLACK);  // frame, so an empty graph still reads

  if (history.Count() < 2) return;

  const int32_t innerX = x + 2;
  const int32_t innerY = y + 2;
  const int32_t innerW = w - 4;
  const int32_t innerH = h - 4;

  const float min = history.Min();
  const float max = history.Max();
  const float range = max - min;
  const uint16_t n = history.Count();

  int32_t prevX = 0;
  int32_t prevY = 0;
  for (uint16_t i = 0; i < n; i++) {
    const int32_t px = innerX + static_cast<int32_t>(static_cast<float>(i) / (n - 1) * innerW);
    // Flat series (range ~0) draws down the middle instead of dividing by zero.
    const int32_t py = (range < 1e-6f)
        ? innerY + innerH / 2
        : innerY + innerH - static_cast<int32_t>((history.At(i) - min) / range * innerH);
    if (i > 0) _epaper.drawLine(prevX, prevY, px, py, TFT_BLACK);
    prevX = px;
    prevY = py;
  }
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

void EpaperDisplay::RefreshFrame(RefreshMode mode, bool contentChanged) {
  const bool full = (mode == RefreshMode::Full) || _firstRender ||
                    (_segments >= FullRefreshEvery);
  _firstRender = false;

  if (full) {
    _epaper.update();  // clean sweep: clears ghosting and empties the bar
    _segments = 0;
    return;
  }

  // Values + sparklines change only sometimes — refresh that strip only then.
  if (contentChanged) {
    _epaper.updataPartial(ValueX, ValueY, _epaper.width() - ValueX, ValueH);
  }
  // The progress bar advances every cycle, so refresh its small strip each time.
  _epaper.updataPartial(0, BarY, _epaper.width(), BarHeight);
}
