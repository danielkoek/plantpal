# PlantPal firmware (PlatformIO)

Firmware for PlantPal field nodes. Arduino framework on the **Adafruit nRF52 core**
(Bluefruit + FreeRTOS), built with PlatformIO. Code style: C#-like OOP — see
[`../../CLAUDE.md`](../../CLAUDE.md).

## Nodes (PlatformIO envs)

| Env         | MCU                | Does                                                        |
|-------------|--------------------|------------------------------------------------------------|
| `air-node`  | Seeed XIAO nRF52840 | SEN66 air sensor → 4.26" e-paper + BTHome (extended adv) BLE |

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
adafruit-nrfutil dfu genpkg --dev-type 0x0052 `
    --application .pio/build/air-node/firmware.hex `
    air-node_dfu.zip
```

(`pip install adafruit-nrfutil` if missing. `0x0052` = nRF52.)

Then push the zip over BLE with the **nRF Device Firmware Update** app (Android/iOS,
preferred) or **nRF Connect**:
- select the device (DFU advert name e.g. `XIAO_DFU`), pick `air-node_dfu.zip`, start.
- Android: enable High MTU + PRN(30) for speed. iOS is capped at 20-byte packets.

### Entering DFU
Double-tap RESET within ~0.5s. With OTAFIX, a device with no valid app enters OTA
automatically. Because our firmware never hangs on a failed sensor (it keeps
advertising), a bricked-by-bad-sensor node stays reachable — but a bad *app* flash
still needs the double-tap.

---

## Adding a node (future)

Today everything is in `src/` for the single air node. When a second node arrives:

1. Move shared classes (`Log`, DTOs, `BthomeBroadcaster`, sensor wrappers) into `lib/`
   so both nodes reference them — like a shared C# class library.
2. Give each node its own `main.cpp` + `App` under a per-node folder and use
   `build_src_filter` in that env to compile only its folder + shared code.
3. Add the `[env:<node>]` block (a `pump-node` stub is commented in `platformio.ini`).

## Converting the existing Arduino sketches

The `../Arduino/*` sketches (BTHome_AIR, FAN, etc.) can move here as envs. Each becomes
an `App`-style class using the shared `BthomeBroadcaster` + a sensor wrapper, dropping
the per-sketch copies of RTC/INA3221 logic into reusable `lib/` classes. Do this
incrementally, one node at a time, after `air-node` is proven on hardware.
