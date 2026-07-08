#pragma once
#include "AirReading.h"
#include "MetricHistory.h"

/// The metrics we keep history for, in the same order they appear on screen.
/// Values double as indices into AirHistory, so keep this list and the display
/// rows in sync.
enum class Metric : uint8_t {
  Temperature,
  Humidity,
  Co2,
  Pm1p0,
  Pm2p5,
  Pm4p0,
  Pm10p0,
  Voc,
  Nox,
  Count  // sentinel: number of metrics
};

/// Rolling history of every air metric — one MetricHistory per value. Add a
/// reading each sample tick and the sparklines read straight out of here.
class AirHistory {
 public:
  /// Appends one sample per metric. No-op for an invalid reading so gaps don't
  /// pollute the graphs.
  void Add(const AirReading& reading);

  const MetricHistory& Get(Metric metric) const;

  static constexpr uint8_t MetricCount = static_cast<uint8_t>(Metric::Count);

 private:
  MetricHistory _metrics[MetricCount];
};
