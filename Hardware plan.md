## Hardware plan

### Repeater nodes

- Use the higher-capability boards here first.
- Put both repeater nodes on their own stable power.
- Keep them separate from pump and fan switching.

### Pump node

- 12V supply from the nearby 120W solar setup.
- High-current relay or DC-rated solid-state switch.
- Voltage sensing.
- Current sensing.
- RTC or reliable retained time.
- Tank non-contact level sensor input.

### Greenhouse node

- 12V supply from the nearby 400W setup.
- Temp + humidity sensor.
- Bilge blower output.
- Circulation fan output, likely split into one grouped channel first.
- Optional e-paper output.

### Cable starting point

- Pump power: 2.5 mm2 minimum, 4 mm2 preferred.
- Blower power: 1.5 mm2.
- Circulation fan trunk: 1.0-1.5 mm2.
- Circulation fan branches: 0.75 mm2.

### Keep simple first

- One pump schedule.
- One tank-low lockout.
- One extractor output.
- One grouped circulation output.
- One telemetry format across all nodes.
