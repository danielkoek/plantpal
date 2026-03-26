## PlantPal

### Main setup

- Two top-priority nodes first: repeater at the allotment and repeater at home.
- Control and monitoring will end up on the website, not just metrics.
- Home Assistant / MQTT is the bridge layer, but the repeaters are the first dependency.

### Allotment

#### Pump

- 12V pump, roughly 8-10A.
- 120W panel is very close to the pump.
- Battery to pump run is about 1.5m max, with controller somewhere in between.
- Pump logic is fixed-time schedule only.
- If tank level is low, block pumping and send an alert to refill.
- Measure voltage and current.
- Switch with a proper relay / DC-rated high-current switch.

#### Greenhouse

- 400W panel is on top of the greenhouse, so power is very close.
- Main extractor is a 12V bilge blower, around 6A, mounted high.
- Control is based on both temperature and humidity.
- Add smaller circulation fans as needed.
- Typical fan run is about 2m.
- Circulation fan string could be closer to 4m total depending on layout.
- E-paper display is optional for local status.

### Comms

- Long-distance link is fine because both ends can use high-gain roof antennas.
- MeshCore / LoRa link carries status and control between allotment and home.
- Repeaters must be separate from pump / greenhouse control so comms stay up.

### Hardware direction

- ESP32-S3 is the best fit for repeater / gateway roles.
- Other sensor and control nodes can be ESP32, nRF, C3, or C6 depending on power and code simplicity.
- Keeping most nodes on ESP32 is probably simplest unless low-power nRF gives a clear benefit.

### Practical cable notes

- Pump feed: 2.5 mm2 minimum, 4 mm2 preferred.
- Blower feed: 1.5 mm2 is fine for the short run.
- Circulation fan trunk: 1.0 mm2 minimum, 1.5 mm2 preferred if several fans share the same cable.
- Small fan branches: 0.75 mm2 is enough.

### Open items

- Final fan count and exact current draw.
- Final relay / MOSFET choice for pump switching.
- Tank level sensor model and integration.
- What controls should be exposed directly on the website.
