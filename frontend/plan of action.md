# Sensors

## Home

"Indoor eink"

- eink

"cold frame":

- Power in (INA)
- Power out
- Solar panel wattage
- Fan out <LATER>
- Water pump on/off (needs to be possible to disconnect) <LATER>
- Heater control (on off) <LATER>
- Temp inside the cold frame with temp probe (Dalas)
- Soil temp inside the cold frame with temp probe (Dalas)
- Temp/humidity inside cold frame (Waterproof sensor)
- Temp/outside outside cold frame (Dalas)

"Lora At Home":

- RSSI
- homebase to homeassistant

## Garden

"50w Solar panel"

- Power in
- Power out
- Solar panel wattage
- Turn off power out when power too low (no LORA needed)
- Temp inside (do we need a cutoff?)
- Temp/humidity outside (Waterproof sensor)
- Sent all over **LORA**
- "What doe we do with excess power" Fan maybe? Airpump?

"The water pump" (no need for a bit)

- On/off pump (sheduled)
- On/off airpump
- Selection between outside/inside water?
- Power out towards the pumps
- Needs time (GPS?)
- Sent all over **LORA** or make it smart so we can set it with wifi

"The repeater"

- Repeat any messages from anywhere
- Temp?
- Time?

"Green house monitor"

- Fan on/off (bilge pump)
- Heater on/off (might be the element, might be another type of heater)
- Power control when too little power, don't turn on stuff
- Temp sensors for pots (2x)
- Humidity/temp inside (2x) (bme280/waterproof?)
- Humidity/temp outside (Waterproof)
- Sent all over **LORA** or make it smart so we can set it with wifi

### future:

"Home solar idea"

- Ebyte wiring
- on/off heater element x2
- power out with shunt
- Battery monitor (shunt)
- on/off backup power
