"""Pre-build step: overwrite BLEAdvertising.cpp/.h inside the installed
framework-arduinoadafruitnrf52-seeed package with the latest upstream
versions from adafruit/Adafruit_nRF52_Arduino (as of commit 5b3721f7).

Why: Seeed's package is a fork with the XIAO board variants baked in, built
long before adafruit/Adafruit_nRF52_Arduino@4e22a13f ("fix dynamic data
advertising not update"). Without that fix, BLEAdvertising::_start() doesn't
re-stop the SoftDevice before reconfiguring, so restarting BLE advertising
twice in quick succession (as our BTHome broadcaster does) reliably fails
with "Failed to start advertising". bluefruit.h includes BLEAdvertising.h
with a quoted include, which resolves relative to its own directory first —
dropping a copy in our own lib/ would never be picked up, so we patch the
installed package file in place instead. We plan to send this fix upstream
to Seeed; until then this keeps every node building against a corrected
copy without touching the global PlatformIO package cache by hand.

`bluefruit.h`'s public API only gained methods between the installed
version and 5b3721f7 (verified: no removed/renamed public methods), so this
is a safe drop-in.
"""

from pathlib import Path
import shutil

Import("env")  # noqa: F821  (PlatformIO injects this)

PATCHED_FILES = ("BLEAdvertising.cpp", "BLEAdvertising.h")


def patch_bluefruit_advertising():
    # SCons execs this file rather than importing it, so __file__ isn't set —
    # anchor on the project dir (this script's parent) instead.
    patches_dir = Path(env["PROJECT_DIR"]) / "patches" / "Bluefruit52Lib"
    framework_dir = Path(
        env.PioPlatform().get_package_dir("framework-arduinoadafruitnrf52")
    )
    target_dir = framework_dir / "libraries" / "Bluefruit52Lib" / "src"

    for filename in PATCHED_FILES:
        source = patches_dir / filename
        dest = target_dir / filename
        if source.read_bytes() == dest.read_bytes():
            continue
        shutil.copyfile(source, dest)
        print(f"patch_bluefruit_advertising: updated {dest}")


patch_bluefruit_advertising()
