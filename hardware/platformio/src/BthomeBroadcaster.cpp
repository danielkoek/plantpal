#include "BthomeBroadcaster.h"

#include "Log.h"

bool BthomeBroadcaster::Begin(const char* deviceName, int8_t txPower) {
  _bthome.begin(deviceName, txPower);
  _started = true;
  Log::Info(String("BTHome advertising as '") + deviceName + "'");
  return _started;
}

void BthomeBroadcaster::Broadcast(const AirReading& reading) {
  if (!_started) {
    return;
  }

  _bthome.resetMeasurement();

  // Heartbeat: always present so the node is discoverable even without sensor data.
  _bthome.addMeasurement(ID_PACKET, static_cast<uint64_t>(_packetId++));

  if (reading.IsValid) {
    _bthome.addMeasurement(ID_TEMPERATURE_PRECISE, reading.Temperature);
    _bthome.addMeasurement(ID_HUMIDITY_PRECISE, reading.Humidity);
    _bthome.addMeasurement(ID_CO2, static_cast<uint64_t>(reading.Co2));
    _bthome.addMeasurement(ID_PM25, reading.Pm2p5);
    _bthome.addMeasurement(ID_PM10, reading.Pm10p0);

    // TODO: VOC/NOx indices and PM1/PM4 have no native BTHome object id.
    // Carry them to the C# app over the planned GATT/text channel.
  }

  _bthome.sendPacket();
  Log::Info(reading.IsValid ? "BTHome packet sent (air data)"
                            : "BTHome packet sent (heartbeat only)");
}
