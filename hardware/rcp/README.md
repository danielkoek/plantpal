# PlantPal OpenThread RCP (XIAO nRF52840)

Radio co-processor for the Home Assistant OpenThread Border Router. The XIAO
runs OpenThread's RCP firmware and speaks Spinel over **USB CDC ACM**. HA's
OTBR add-on talks to it on `/dev/serial/by-id/...`. The XIAO has no BLE role
here.

Built from Nordic's `nrf/samples/openthread/coprocessor` (NCS), with our own
USB overlay and config in [`app/`](app/). Flashed with the Adafruit nRF52
bootloader by drag-and-drop UF2, same as the rest of the XIAO fleet.

## Files

| Path | Purpose |
| --- | --- |
| [`versions.env`](versions.env) | **The only place to bump versions.** `NCS_TAG` pins the SDK. |
| [`app/usb.overlay`](app/usb.overlay) | Routes Spinel (`zephyr,ot-uart`) to the USB CDC port. |
| [`app/usb.conf`](app/usb.conf) | CDC ACM on, console off (console output would corrupt Spinel). |
| [`build.ps1`](build.ps1) | Local Windows build. Writes `dist/plantpal-rcp-<tag>-<sha>.uf2`. |
| [`../../.github/workflows/rcp-firmware.yml`](../../.github/workflows/rcp-firmware.yml) | CI build. Uploads the UF2 as an artifact, and publishes a release on an `rcp-v*` tag. |

## Build locally (Windows)

Needs the NCS workspace at `C:\ncs\<NCS_TAG>` and its toolchain bundle under
`C:\ncs\toolchains` (both installed by `nrfutil sdk-manager`, already present here).

```powershell
cd hardware\rcp
.\build.ps1
```

Verified on this box with `NCS_TAG=v3.1.0`: builds to `dist\plantpal-rcp-v3.1.0-<sha>.uf2`
(279040 bytes, start address `0x27000`, the Adafruit/SoftDevice-v7 app slot).
The build log shows `zephyr,ot-uart = &board_cdc_acm_uart` and console off.

## Flash

1. Double-tap RESET on the XIAO. A drive appears.
2. Copy the `.uf2` onto it. The board reboots into the RCP.
3. Plug the USB into the HA box. Find the port:
   `ls /dev/serial/by-id/` (look for "PlantPal Thread RCP").

The XIAO must already have the Adafruit bootloader (OTAFIX is fine). This replaces
the app only, not the bootloader.

## Keeping it up to date

Version coupling is the real constraint. OTBR checks the RCP's Spinel/API
version at startup. If the HA OTBR add-on moves to a newer OpenThread and the
RCP doesn't match, you get an `RCP API version mismatch`. So:

1. When the HA OTBR add-on updates, check its changelog for the OpenThread version.
2. Bump `NCS_TAG` in `versions.env` to the NCS release that ships that OpenThread
   (check the NCS release notes). Commit on a branch and open a PR.
3. Run the build (locally or CI) and tag `rcp-vX.Y.Z` to publish the UF2 to GitHub
   Releases. Use the **tag** as the record of what shipped.
4. Flash the home XIAO now. The allotment box is on 4G with no drive access, so
   only update it while you're on site with the board. A bad flash there means a
   visit, which is why we don't auto-deploy.

## Status / verification

- [x] Local `build.ps1` build passes (`NCS_TAG=v3.1.0`).
- [ ] Flashed to a real XIAO and enumerates as a CDC port. **Not yet tested.**
- [ ] HA OTBR add-on sees the RCP and the Thread network comes up. **Not yet tested.**
- [ ] GitHub Actions workflow runs green. **Not yet run.** Expect a fix or two on
  the first run (toolchain install step is the likeliest).

## Open questions

- Board variant: `xiao_ble` is used. The owner's board is the XIAO nRF52840 **Plus**
  per the PlatformIO README. Same MCU, but check the UF2 family/board-id is accepted
  by the bootloader on first flash.
- The Nordic sample's CI matrix doesn't list `xiao_ble`. The build passes locally,
  but the RCP is not an officially supported target for this board.
- HA OTBR add-on serial settings (baud, flow control) are unverified for this RCP.
  USB CDC ignores baud, but check the add-on's options on first connect. Turn
  hardware flow control off.
