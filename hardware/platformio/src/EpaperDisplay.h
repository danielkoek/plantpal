#pragma once
#include "driver.h"      // must precede Seeed_GFX so the panel combo is set
#include "TFT_eSPI.h"    // Seeed_GFX fork; provides the EPaper class

#include "AirReading.h"

/// How to push the framebuffer to the panel.
/// Partial is fast + low-flicker but ghosts over time, so we force a Full
/// refresh every few partials (handled inside EpaperDisplay).
enum class RefreshMode { Full, Partial };

/// Renders PlantPal air data to the 4.26" e-paper. Owns the panel and its
/// refresh strategy. Always renders *something* — a fault/placeholder screen
/// when there is no valid reading — so the panel is never blank.
class EpaperDisplay {
 public:
  bool Begin();

  /// Draws the reading (or a "no data" placeholder if !IsValid) and refreshes.
  /// Uses partial refresh by default; auto-promotes to full every Nth call.
  void ShowReading(const AirReading& reading, RefreshMode mode = RefreshMode::Partial);

  /// Full-refresh fault screen, e.g. when a sensor fails to initialise.
  void ShowFault(const String& message);

  void Sleep();

 private:
  void RenderReading(const AirReading& reading);
  void Refresh(RefreshMode mode);
  void DrawRow(const char* label, const String& value, int32_t y);

  EPaper _epaper;
  bool _ready = false;
  uint8_t _partialCount = 0;

  // After this many partials, do a full refresh to clear ghosting.
  static constexpr uint8_t FullRefreshEvery = 10;
};
