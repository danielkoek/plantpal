#pragma once
#include "driver.h"      // must precede Seeed_GFX so the panel combo is set
#include "TFT_eSPI.h"    // Seeed_GFX fork; provides the EPaper class

/// The Seeed_GFX panel plus read/write access to its 1-bit frame buffer, so a
/// client's raw image bytes can be copied straight in. Rows are packed
/// MSB-first, StrideBytes() bytes per row, in the panel's native orientation.
class EpaperFrame : public EPaper {
 public:
  uint8_t* Pixels() { return _img8; }
  uint32_t StrideBytes() const { return (static_cast<uint32_t>(_width) + 7) / 8; }
  uint32_t SizeBytes() const { return StrideBytes() * static_cast<uint32_t>(_height); }
};
