## System spec

### Phase order

1. Build allotment repeater.
2. Build home repeater / gateway.
3. Bring messages into MQTT / Home Assistant.
4. Add pump controller.
5. Add greenhouse controller.
6. Add coldframe controller.
7. Add website control layer.

### Decisions locked in

- Pump runs on fixed times only.
- Low tank level blocks pump and sends alert.
- Greenhouse control uses temperature and humidity.
- Website is for control as well as monitoring.
- Repeaters come before everything else.

### Architecture

- Node 1: allotment repeater.
- Node 2: home repeater.
- Node 3: pump controller.
- Node 4: greenhouse climate controller.
- Node 5: coldframe controller.
- Node 6: optional e-paper display.

### Rules

- Pump node stores schedule locally.
- Pump node reports voltage, current, run state, and tank-low state.
- Greenhouse node reports temp, humidity, fan state, and power state.
- Coldframe node reports temp, humidity, light level, fan state, heater state, light state, and actuator state.
- Website talks through MQTT / HA, not directly to field hardware.
