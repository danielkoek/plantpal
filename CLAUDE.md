# PlantPal firmware repo — working agreement

This repo holds the **hardware/firmware** side of PlantPal: field nodes that read
sensors, broadcast telemetry over BLE (BTHome v2), relay it over LoRa/MeshCore to a
base station, and drive local displays. Telemetry ends up in a separate C# app +
website (the `plantpal` repo) via Home Assistant / MQTT or a direct BLE receiver.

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
- Transport is **BTHome v2** via the owner's lib (`danielkoek/bluefruit-bthome`),
  which supports **extended advertising** (raw SoftDevice), so large payloads (e.g.
  all SEN66 values) fit one advert. Construct with `BTHome(true)` to force extended.
- Keep telemetry format consistent across nodes (the system spec wants one format).

## OTA
- Nodes run the **OTAFIX** Adafruit nRF52 bootloader for BLE DFU. See
  `hardware/platformio/README.md` for flashing + packaging steps. Design firmware so a
  failed sensor never blocks the node from advertising (needed to stay OTA-reachable).

## Platform notes
- MCU for the display/air node: **Seeed XIAO nRF52840** (Adafruit nRF52 core + Bluefruit,
  **not** the mbed core). ESP32 nodes (repeaters, pump) may come later — keep them as
  separate envs.
- Windows dev box. PowerShell is the primary shell.
