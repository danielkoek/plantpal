#include "AirHistory.h"

void AirHistory::Add(const AirReading& reading) {
  if (!reading.IsValid) return;

  _metrics[static_cast<uint8_t>(Metric::Temperature)].Add(reading.Temperature);
  _metrics[static_cast<uint8_t>(Metric::Humidity)].Add(reading.Humidity);
  _metrics[static_cast<uint8_t>(Metric::Co2)].Add(static_cast<float>(reading.Co2));
  _metrics[static_cast<uint8_t>(Metric::Pm1p0)].Add(reading.Pm1p0);
  _metrics[static_cast<uint8_t>(Metric::Pm2p5)].Add(reading.Pm2p5);
  _metrics[static_cast<uint8_t>(Metric::Pm4p0)].Add(reading.Pm4p0);
  _metrics[static_cast<uint8_t>(Metric::Pm10p0)].Add(reading.Pm10p0);
  _metrics[static_cast<uint8_t>(Metric::Voc)].Add(reading.VocIndex);
  _metrics[static_cast<uint8_t>(Metric::Nox)].Add(reading.NoxIndex);
}

const MetricHistory& AirHistory::Get(Metric metric) const {
  return _metrics[static_cast<uint8_t>(metric)];
}
