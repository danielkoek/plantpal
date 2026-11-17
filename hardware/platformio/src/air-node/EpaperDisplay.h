#pragma once
#include "EpaperFrame.h"

/// Owns the 4.26" e-paper and does exactly what it is told. It has no layout or
/// refresh policy: Home Assistant renders the picture and decides when and how
/// much of the panel to refresh (see OpenDisplayReceiver).
///
/// The one thing it draws itself is a short status message, shown before the
/// first image arrives and on faults, so the panel is never blank.
class EpaperDisplay {
 public:
  bool Begin();

  uint16_t Width() { return _epaper.width(); }
  uint16_t Height() { return _epaper.height(); }
  uint32_t FrameBytes() const { return _epaper.SizeBytes(); }

  /// Replaces the whole panel with a title and one line of detail (full refresh).
  void ShowMessage(const String& title, const String& detail);

  /// Copies raw image bytes into the frame buffer at a byte offset. Nothing is
  /// shown until a Refresh call. Out-of-range bytes are dropped.
  void WriteBytes(uint32_t offset, const uint8_t* data, uint32_t length);

  /// Copies one row of a rectangle into the frame buffer. `x` is a pixel
  /// column and must be a multiple of 8.
  void WriteRectRow(uint16_t x, uint16_t y, const uint8_t* data, uint16_t byteCount);

  /// Pushes the whole frame buffer to the panel (flashes, clears ghosting).
  void RefreshFull();

  /// Pushes only a rectangle (fast, no flash, ghosts over time).
  void RefreshRect(uint16_t x, uint16_t y, uint16_t width, uint16_t height);

  void Sleep();

 private:
  // If an image shows inverted, flip this: clients send 1 = white, the panel
  // buffer may expect the opposite.
  static constexpr bool InvertIncomingBits = false;

  EpaperFrame _epaper;
  bool _ready = false;
};
