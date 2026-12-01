# PlantPal firmware (PlatformIO)

Firmware for PlantPal field nodes. Arduino framework on the **Adafruit nRF52 core**
(Bluefruit + FreeRTOS), built with PlatformIO. Code style: C#-like OOP — see
[`../../CLAUDE.md`](../../CLAUDE.md).

## Nodes (PlatformIO envs)

| Env               | MCU                 | Does                                                                                                           |
| ----------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `air-node`        | Seeed XIAO nRF52840 | SEN66 → BTHome (ext. adv); e-paper driven by HA (OpenDisplay)                                                  |
| `fan-node`        | Seeed XIAO nRF52840 | INA3221 solar/battery/load power + SHT4x climate → ventilation relay + BTHome                                  |
| `pump-node`       | Seeed XIAO nRF52840 | INA3221 solar/battery/load power → always-on irrigation pump (battery cutoff) + BTHome                         |
| `irrigation-node` | Seeed XIAO nRF52840 | Latching valve + YF-B1 flow sensor → scheduled drip irrigation with no-flow/over-runtime safety trips + BTHome |
| `ultrasonic-node` | Seeed XIAO nRF52840 | DS18B20 water temp + JSN-SR04T tank level + battery gauge → BTHome                                             |

Every node advertises under a fixed BTHome device name that Home Assistant/the
C# app key off of: `PLANTPAL-AIR`, `AIR-FAN`, `ALWAYS-ON`, `WATER-IRRIGATION`,
`ULTRASONIC` respectively (unchanged from the original Arduino sketches).

## Toolchain

- **PlatformIO Core** (already installed): `pio --version`.
- On first build PlatformIO downloads the Seeed nRF52 platform, the Adafruit core,
  and all `lib_deps`. No Arduino IDE needed.

### Board / platform note

`platformio.ini` uses the **Seeed** platform (`platform-seeedboards`), which ships the
XIAO nRF52840 board defs on the Adafruit core. The stock `nordicnrf52` platform does
**not** have this board. If Seeed's platform ever breaks, the community fallback (in a
comment in `platformio.ini`) is `maxgerhardt/platform-nordicnrf52` +
`board = xiaoblesense_adafruit`.

> The owner's board is the "XIAO nRF52840 **Plus**". If `pio run` reports an unknown
> board id, run `pio boards xiao` and swap `board =` for the matching Plus variant.

### Display config

The panel is selected by [`src/driver.h`](src/driver.h) (`BOARD_SCREEN_COMBO 506`,
EN05 driver board). `build_flags = -I src` puts it on the include path so Seeed_GFX
finds it. Include order matters: `driver.h` **before** `TFT_eSPI.h`
(handled in `EpaperDisplay.h`). To change panels, regenerate `driver.h` from the
Seeed_GFX online config tool rather than hand-editing.

### air-node display (OpenDisplay)

The node does no layout. Home Assistant's OpenDisplay integration renders the
picture and pushes it over BLE; the firmware only implements the receiver side
(`OpenDisplayReceiver`): config/version reads, full-frame upload (0x70-0x72) and
rectangle upload (0x76). Not supported: compression, the pipe (0x80) transfer,
encryption. The advert carries OpenDisplay's manufacturer data (company id
0x2446) so HA discovers it; BTHome sensor values keep flowing as before.
If an image shows inverted, flip `InvertIncomingBits` in `EpaperDisplay.h`.

## Build / flash / monitor

```powershell
cd hardware/platformio
pio run -e air-node                 # compile
pio run -e air-node -t upload       # flash over USB (double-tap reset first)
pio device monitor -b 115200        # serial log
```

---

## BLE OTA (OTAFIX bootloader)

Nodes update wirelessly using the **OTAFIX** fork of the Adafruit nRF52 bootloader
(<https://github.com/oltaco/Adafruit_nRF52_Bootloader_OTAFIX>). It fixes stock-bootloader
OTA pain points: falls back to OTA DFU when no valid app is present, higher BLE MTU,
faster/lazy flash erase, better iOS throughput, and a max-TX-power DFU advert.

### One-time: flash the OTAFIX bootloader (USB, per device)

1. Download `update-<board>.uf2` from the OTAFIX releases page.
2. Double-tap RESET on the XIAO → it mounts as a USB mass-storage drive.
3. Drag the `.uf2` onto that drive. It reboots into the new bootloader.

> This replaces only the bootloader, not your app. Do it once per board.

### Every release: build → package → send

PlatformIO builds the app; package it into a signed DFU zip with `adafruit-nrfutil`:

```powershell
pio run -e air-node                                  # produces .pio/build/air-node/firmware.hex
adafruit-nrfutil dfu genpkg --dev-type 0x0052  --application .pio/build/air-node/firmware.hex air-node_dfu.zip


pio run -e fan-node
adafruit-nrfutil dfu genpkg --dev-type 0x0052  --application .pio/build/fan-node/firmware.hex fan-node_dfu.zip
```

(`pip install adafruit-nrfutil` if missing. `0x0052` = nRF52.)

Then push the zip over BLE with the **nRF Device Firmware Update** app (Android/iOS,
preferred) or **nRF Connect**:

- select the device (DFU advert name e.g. `XIAO_DFU`), pick `air-node_dfu.zip`, start.
- Android: enable High MTU + PRN(30) for speed. iOS is capped at 20-byte packets.

### Entering DFU

Double-tap RESET within ~0.5s. With OTAFIX, a device with no valid app enters OTA
automatically. Because our firmware never hangs on a failed sensor (it keeps
advertising), a bricked-by-bad-sensor node stays reachable — but a bad _app_ flash
still needs the double-tap.

---

## Adding a node

Each node is a folder under `src/<node>/` with its own `main.cpp` + `App`, and a
matching `[env:<node>]` in `platformio.ini` whose `build_src_filter` compiles only
that folder plus everything under `lib/PlantPalCommon` (`Log`, `BthomeBroadcaster`,
`Ina3221Sensor`, `Sht4xSensor`, `Relay` — shared across nodes, like a shared C#
class library). Node-specific classes (e.g. `FanController`, `IrrigationValve`)
stay local to that node's folder.

To add a new node: create `src/<node>/` with `main.cpp` + `App.h/.cpp`, add its
`[env:<node>]` block (copy an existing one as a template), and add any node-only
`lib_deps`.

## Flashing a specific node

### fan node

For the fan node, which is the fans in the greenhouse

```powershell
pio run -e fan-node -t upload          # swap the env for whichever node
pio device monitor -b 115200
```

### always-node

For always on node, that basically runs all the time

```powershell
pio run -e always-node -t upload          # swap the env for whichever node
pio run -e always-node -t upload -t monitor (to monitor straight away)
pio device monitor -b 115200
```

### air node

For the air node that displays the air quality

```powershell
pio run -e air-node -t upload          # swap the env for whichever node
pio device monitor -b 115200
```

### irrigation node

small pump that will pump up water

```powershell
pio run -e irrigation-node -t upload          # swap the env for whichever node
pio device monitor -b 115200
```
