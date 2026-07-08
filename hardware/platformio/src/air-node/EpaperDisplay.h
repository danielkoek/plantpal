#pragma once
#include "driver.h"      // must precede Seeed_GFX so the panel combo is set
#include "TFT_eSPI.h"    // Seeed_GFX fork; provides the EPaper class

#include "AirHistory.h"
#include "AirReading.h"

/// How to push the framebuffer to the panel.
/// Partial is fast + low-flicker but ghosts over time, so we force a Full
/// refresh every few cycles (handled inside EpaperDisplay).
enum class RefreshMode { Full, Partial };

/// Renders PlantPal air data to the 4.26" e-paper. Owns the panel, the rolling
/// history behind the sparklines, and the refresh strategy. Always renders
/// *something* — a fault/placeholder screen when there is no valid reading — so
/// the panel is never blank.
///
/// Refresh strategy (e-paper ghosts on partial refreshes and full refreshes
/// flash, so we minimise both):
///  - The value + sparkline strip only refreshes when a displayed value changes
///    or a new history point is added — not every cycle.
///  - A thin progress bar under the title fills one segment per cycle, so you
///    can see how long until the next full refresh; only its strip refreshes.
///  - A single full refresh every FullRefreshEvery cycles clears ghosting and
///    empties the bar.
class EpaperDisplay {
 public:
  bool Begin();

  /// Draws the reading (or a "no data" placeholder if !IsValid) and refreshes.
  /// Only the changed regions are pushed to the panel. `time` is drawn as a
  /// small clock top-right; pass "" to hide it.
  void ShowReading(const AirReading& reading, const String& time = "",
                   RefreshMode mode = RefreshMode::Partial);

  /// Full-refresh fault screen, e.g. when a sensor fails to initialise.
  void ShowFault(const String& message);

  void Sleep();

 private:
  static constexpr uint8_t RowCount = AirHistory::MetricCount;

  void BuildValues(const AirReading& reading, String* values);
  void RenderReading(const AirReading& reading, const String& time,
                     const String* values);
  void DrawClock(const String& time);
  void DrawSparkline(const MetricHistory& history, int32_t x, int32_t y,
                     int32_t w, int32_t h);
  void DrawProgressBar();
  void RefreshFrame(RefreshMode mode, bool contentChanged);

  EPaper _epaper;
  AirHistory _history;
  bool _ready = false;
  bool _firstRender = true;
  uint8_t _segments = 0;           // progress-bar ticks since last full refresh
  uint16_t _sampleCounter = 0;     // cycles since last history sample
  String _lastValues[RowCount];    // last drawn value text, to skip idle redraws

  // One full refresh every this many cycles (~1 min at a 1s cycle) clears
  // ghosting; the progress bar fills over exactly this many segments.
  static constexpr uint8_t FullRefreshEvery = 60;

  // Append a history point (one sparkline pixel) this often. 30 cycles * 120
  // points ≈ a 1-hour window at a 1s cycle.
  static constexpr uint16_t SampleEveryCycles = 30;

  // Thin progress bar sitting just under the title.
  static constexpr int32_t BarY = 56;
  static constexpr int32_t BarHeight = 12;

  // Per-row layout: label (left), right-aligned value, then a sparkline box.
  static constexpr int32_t ValueRight = 300;
  static constexpr int32_t SparkX = 310;
  static constexpr int32_t SparkW = 160;
  static constexpr int32_t SparkH = 44;

  // Region refreshed when values/graphs change (covers values + sparklines).
  // Labels sit left of ValueX and stay put, so they never need refreshing.
  static constexpr int32_t ValueX = 150;
  static constexpr int32_t ValueY = 110;
  static constexpr int32_t ValueH = 632;
};
