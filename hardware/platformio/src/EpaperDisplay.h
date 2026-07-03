#pragma once
#include "driver.h"      // must precede Seeed_GFX so the panel combo is set
#include "TFT_eSPI.h"    // Seeed_GFX fork; provides the EPaper class

#include "AirReading.h"

/// How to push the framebuffer to the panel.
/// Partial is fast + low-flicker but ghosts over time, so we force a Full
/// refresh every few cycles (handled inside EpaperDisplay).
enum class RefreshMode { Full, Partial };

/// Renders PlantPal air data to the 4.26" e-paper. Owns the panel and its
/// refresh strategy. Always renders *something* — a fault/placeholder screen
/// when there is no valid reading — so the panel is never blank.
///
/// Refresh strategy (e-paper ghosts on partial refreshes, and full refreshes
/// flash badly, so we minimise both):
///  - Values only redraw when their displayed text actually changes, and only
///    that column strip is refreshed — not the whole panel.
///  - A bottom progress bar fills one segment per cycle, so you can see how
///    long since the last full refresh; only its small strip refreshes.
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
  static constexpr uint8_t RowCount = 9;

  void BuildValues(const AirReading& reading, String* values);
  void RenderReading(const AirReading& reading, const String& time,
                     const String* values);
  void DrawClock(const String& time);
  void DrawProgressBar();
  void DrawRow(const char* label, const String& value, int32_t y);
  void RefreshFrame(RefreshMode mode, bool valuesChanged);

  EPaper _epaper;
  bool _ready = false;
  bool _firstRender = true;
  uint8_t _segments = 0;           // progress-bar ticks since last full refresh
  String _lastValues[RowCount];    // last drawn value text, to skip idle redraws

  // One full refresh every this many cycles (~1 min at a 1s cycle) clears
  // ghosting; the progress bar fills over exactly this many segments.
  static constexpr uint8_t FullRefreshEvery = 60;

  // Geometry of the region that actually changes (the value column) and the
  // progress bar. Labels/title sit left of ValueX and never need refreshing.
  static constexpr int32_t ValueX = 210;
  static constexpr int32_t ValueY = 115;
  static constexpr int32_t ValueH = RowCount * 72;

  // Thin progress bar sitting just under the title.
  static constexpr int32_t BarY = 56;
  static constexpr int32_t BarHeight = 12;
};
