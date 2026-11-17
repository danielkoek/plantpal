## Hardware plan

### Repeater nodes

- MCU: Seeed XIAO ESP32-S3.
- Radio: SX1262 868MHz module with SMA or u.FL.
- Antenna: roof-mounted 868MHz high-gain antenna.
- Power: small 12V to 5V buck module and separate fuse.
- Keep both repeaters separate from pump and fan switching.

### Pump node

- MCU: XIAO ESP32-C3 or ESP32-S3.
- 12V supply from the nearby 120W solar setup.
- Switch: 30A or 40A automotive relay first.
- Voltage + current: INA3221 if you want to stay close to current code, INA226 if you want one simpler channel.
- Timekeeping: DS3231 RTC.
- Tank sensor: XKC-Y23A-V DC5V preferred over XKC-Y25, but only if the output is ESP32-safe or easy to pull down to 3.3V logic.
- Power: 12V to 5V buck module.
- Protection: inline fuse near battery.

### Greenhouse node

- MCU: ESP32-C3 for simple control, ESP32-S3 if also driving display.
- 12V supply from the nearby 400W setup.
- Temp + humidity: SHT41 preferred, BME280 acceptable.
- Bilge blower output: 10A+ relay or a DC-rated MOSFET module with headroom.
- Circulation fans: one grouped output first, not per-fan control.
- Optional display: Waveshare e-paper module, same direction as existing configs.

### Coldframe at home

- MCU: XIAO ESP32-C6 is already a good fit here.
- 3 temp sensors: DS18B20 for inside, outside, and second inside point.
- Temp + humidity: SHT3xD or SHT41.
- Backup box sensor: BME280 if you want enclosure conditions too.
- Fan: PWM output if it is a PWM-capable fan, otherwise a MOSFET output.
- Heater: relay output or SSR depending on the heater load.
- Light: relay or MOSFET output depending on the light type.
- Light level sensor: BH1750 first choice, VEML7700 also fine.
- Linear actuator: 12V actuator is fine at 250mA, drive it with a polarity-reversing motor driver or 2-relay reversing board.
- End stops: use the actuator's built-in limit switches if present, otherwise add open and closed limit switches.

### Cable starting point

- Pump power: 2.5 mm2 minimum, 4 mm2 preferred, roughly 13-11 AWG, so buy 12 AWG or 10 AWG.
- Blower power: 1.5 mm2, roughly 15 AWG, so buy 14 AWG.
- Circulation fan trunk: 1.0-1.5 mm2, roughly 17-15 AWG, so buy 16 AWG or 14 AWG.
- Circulation fan branches: 0.75 mm2, roughly 18 AWG, so buy 18 AWG.

### Power parts

- 120W panel side: 12V LiFePO4 battery with MPPT in the 15A class.
- 400W panel side: 12V LiFePO4 battery with MPPT in the 40A class.
- Use blade fuses, proper ring terminals, and waterproof junction boxes.

### Keep simple first

- One pump schedule.
- One tank-low lockout.
- One extractor output.
- One grouped circulation output.
- One coldframe fan output.
- One coldframe heater output.
- One coldframe light output.
- One coldframe actuator open and close control.
- One telemetry format across all nodes.

### Best-fit first picks

- Repeater: XIAO ESP32-S3 + SX1262.
- Pump: ESP32-C3 or S3 + DS3231 + INA3221 + 40A relay + XKC-Y23A-V if the signal level is safe for ESP32 GPIO.
- Greenhouse: ESP32-C3 + SHT41 + grouped fan output.
- Coldframe: XIAO ESP32-C6 + 3 x DS18B20 + SHT3xD + BH1750 + relay outputs + small 12V actuator driver.
- E-paper: add only after repeaters and core control are stable.
