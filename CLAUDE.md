# PlantPal firmware repo — working agreement

> **Read `REFOCUS.md` first.** It is the current plan (15 Nov 2026). The old
> `Hardware plan.md` / `System spec.md` / `What and how.md` live in `archive/` and
> no longer drive decisions.

This repo holds the **hardware/firmware** side of PlantPal. Current direction:

- **Home Assistant is the brain at both sites** (home, and an allotment HA box on 4G).
  Control logic lives in HA automations plus on-device ESPHome fallbacks.
- **ESPHome (`hardware/esphome/config`) is the primary firmware** for anything that
  switches a relay (greenhouse fan, pump, cold frame).
- **nRF52 BTHome nodes (`hardware/platformio`) are for battery-only sensors** (tank/soil
  sensors). HA reads BTHome natively; no bridge code.
- **The air node (SEN66 + e-paper) is moving to ESPHome over Thread** on the same XIAO
  nRF52840 (`hardware/esphome/config/air-node.yaml`, needs ESPHome 2027.1-dev+). The
  PlatformIO `air-node` env stays until the yaml is proven on hardware.
- **Parked, not in the critical path:** MeshCore/LoRa link, the C# bridge idea,
  the `plantpal.ie` telemetry/bridge API. Don't extend them without re-reading REFOCUS.md.

The owner is a **senior C# / JS developer**, not a C expert. So all firmware here is
written to read like **modern C# / OOP**, not like typical terse embedded C. Optimise
for readability and debuggability over cleverness.

## Golden rule
> If a C# developer can't skim the file and understand it, rewrite it.
> Prefer a named class/method over a macro or a clever one-liner.

---

## C#-style C++ conventions

These apply to **our** code (`hardware/platformio/src`, `lib/`), including the
`lib/BTHome` fork — it's ours to maintain now, so it follows these conventions too.
Other third-party libs (Bluefruit, Seeed_GFX, Sensirion) keep their own style — don't
touch.

### Structure
- **One class per file**, file name = class name (`Sen66Sensor.h` / `Sen66Sensor.cpp`).
  Like C#, but header/impl split.
- Group behaviour into **classes with a single responsibility**. No 500-line
  `loop()` with everything inline. `main.cpp` is a thin entry point that wires classes
  together and delegates — think `Program.Main`.
- Data-only bundles are `struct`s (DTOs), behaviour lives in classes.

### Naming (matches C#)
| Thing              | Style              | Example                 |
|--------------------|--------------------|-------------------------|
| Class / struct     | PascalCase         | `Sen66Sensor`           |
| Public method      | PascalCase         | `TryRead()`, `Begin()`  |
| Private field      | `_camelCase`       | `_lastReading`          |
| Local / parameter  | camelCase          | `deviceName`, `retryCount` |
| Constant / enum val| PascalCase         | `RefreshMode::Partial`  |
| Enum type          | PascalCase         | `enum class RefreshMode`|

- Use `enum class`, **not** `#define` constants, for our own enums.
- Use `constexpr` / `const`, **not** `#define`, for our own values.
- `#define` is only acceptable for include guards (prefer `#pragma once`) and for
  toggling platform features that must be macros.

### Types & safety
- Prefer `bool TryRead(AirReading& out)` (return success, out-param) over sentinel
  values — mirrors the C# `bool TryParse(out ...)` pattern the owner knows.
- Fixed-width ints (`uint16_t`, `int32_t`), never bare `int`/`long` for wire/sensor data.
- No raw `new`/`delete`. Objects live as members or on the stack. No dynamic allocation
  in `loop()`.
- Keep methods short. If a method needs a comment to explain a block, extract a method.

### Comments
- `///` doc-comment above every public class and non-obvious public method,
  like C# XML docs. Say **why**, not what.
- No commented-out code. Delete it; git remembers.

### Errors & logging
- One logging path. Use a small `Log` helper (wraps `Serial`) so log style is uniform
  and can be compiled out. Don't scatter raw `Serial.print` through logic.
- A device that can't init a required sensor should **degrade, not hang**. Avoid
  `while(1){}` lockups in shipping code — show a fault on the display / BLE instead,
  so the node stays reachable for OTA.

---

## Firmware architecture (target shape per node)

```
main.cpp            // entry: build App, App.Setup(), App.Loop()  — nothing else
App                 // orchestration: owns sensors, display, broadcaster; the "controller"
<Thing>Sensor       // one class per sensor; wraps the vendor lib, returns a DTO
<Thing>Reading      // plain struct DTO of one sample
EpaperDisplay       // rendering + refresh strategy (full/partial), fault screen
BthomeBroadcaster   // wraps the BTHome lib; maps DTO -> BTHome measurements
Log                 // uniform serial logging, compile-out-able
```

Each node is a **PlatformIO env** in one `platformio.ini` (see `hardware/platformio`).
Shared code lives in `lib/` so multiple nodes reuse it — same idea as a shared C#
class library referenced by several projects.

## BLE / telemetry
- Transport is **BTHome v2** via the owner's lib fork in `lib/BTHome`,
  which supports **extended advertising** (raw SoftDevice), so large payloads (e.g.
  all SEN66 values) fit one advert. Construct with `BTHome(true)` to force extended.
- Consumer is **Home Assistant's native BTHome integration** (via the HA box's own
  Bluetooth or an ESPHome Bluetooth proxy). Use standard BTHome object ids so HA
  names entities without custom mapping.

## OTA
- Nodes run the **OTAFIX** Adafruit nRF52 bootloader for BLE DFU. See
  `hardware/platformio/README.md` for flashing + packaging steps. Design firmware so a
  failed sensor never blocks the node from advertising (needed to stay OTA-reachable).

## Platform notes
- MCU for the display/air node: **Seeed XIAO nRF52840** (Adafruit nRF52 core + Bluefruit,
  **not** the mbed core). Mains/Wi-Fi relay nodes (fan, pump, cold frame) are **ESPHome
  on ESP32-C3/C6**, configured in yaml, not PlatformIO envs.
- Active PlatformIO nodes: **`air-node`** (SEN66 + e-paper) and **`always-node`**
  (solar/battery, INA3221 + SHT4x, switches a light on when dark with battery cutoff;
  local `LightController` decides, no HA needed). **`irrigation-node`** is the next
  project after always-node is finished.
- BLE debugging: **bthome.plantpal.ie** decodes BTHome adverts live over Web Bluetooth.
  Source lives in the `plantpal-frontend` repo (`src/js/BTHome/`, `wrangler.bthome.toml`);
  its object table mirrors `lib/BTHome/BthomeIds.h` — keep both in step.
- Windows dev box. PowerShell is the primary shell.
