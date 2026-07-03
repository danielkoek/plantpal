#pragma once
#include <SensirionI2cSen66.h>

#include "AirReading.h"

/// Wraps the Sensirion SEN66 driver behind a small, C#-style API.
/// Usage: Begin() once, then TryRead(out) each cycle.
class Sen66Sensor {
 public:
  /// Initialises I2C and starts continuous measurement.
  /// Returns false if the sensor did not acknowledge — the caller should keep
  /// running and broadcast/display a fault rather than hang (see CLAUDE.md).
  bool Begin();

  /// Reads all values. Returns true and fills `out` on success; on failure
  /// returns false and leaves `out.IsValid == false`.
  bool TryRead(AirReading& out);

  bool IsReady() const { return _ready; }

 private:
  SensirionI2cSen66 _device;
  bool _ready = false;
};
