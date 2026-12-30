# PlantPal refocus (15 Nov 2026)

One document that says what PlantPal is for, what exists today, what gets built next, and
what is parked. Diagrams: `diagrams/PlantPal-refocus.drawio` (3 pages: as-is, target, phases).
Supersedes `archive/Hardware plan.md`, `archive/System spec.md`, `archive/What and how.md`.

## 1. What it is actually for

| Site | Jobs | Must work when I'm not there |
|---|---|---|
| Allotment (Bandon) | Water on a schedule, block when the tank is low. Ventilate the greenhouse on temp/RH. See battery state of both Victron MPPT setups. Know *whether* watering/venting happened. | Yes. Control logic must survive loss of the uplink. |
| Cold frame (home) | Germination: inside/outside temps, heater, fan, light, lid actuator. | No, it's at home. |
| Home (Farnivane) | Weather, air quality (SEN66 + e-paper). | No. |

Everything else (public website, custom mobile app, LoRa mesh, dash0) is optional on top of that.

## 2. What exists today (surveyed 15 Nov 2026)

Four repos, three of them half-connected. See as-is diagram.

**Works**
- nRF52 BTHome nodes in this repo (`air-node`, `fan-node`, `always-node`, `irrigation-node`). Local control logic is on-node and good.
- 12 ESPHome yamls in `hardware/esphome/config` (`green-house-fan`, `water-pump`, `coldframe`, `epever`, `solar-node`, ...). Most mature assets in the project, and they overlap with the nRF nodes: fan, pump and irrigation each exist twice.
- MeshCore fork (`C:\Dev\Research\MeshCore`, branch `AddShedule`): `ble_gateway` (nRF52, BTHome → LoRa group datagram `0xFF01`), `allotment_repeater`, `farnivane_repeater_eth` (XIAO S3 + W5500, companion over TCP 5000 into home HA).
- Home HA + `meshcore-ha` → HiveMQ Cloud → `plantpal.ie` Durable Object → D1 → device charts. Telemetry uplink is real.
- `plantpal.ie` garden planner, seed catalogue, planting calendar. No hardware dependency. Keep.

**Half done**
- `water_scheduler` (MeshCore fork): schedule via remote CLI only; pump command `0xFF02` has a receiver but nothing ever sends it.
- `plantpal.ie` schedule editor + command queue: API exists, no UI, no consumer. Nothing polls `/api/bridge/sync`.
- Tank-low lockout: designed, never wired.
- Victron MPPT data: not read by anything.

**Dead**
- `plantpal-bridge` (C#): referenced in `BRIDGE.md` and the `ble_gateway` README. The repo does not exist. The website got its data via MQTT instead, so the bridge idea is already obsolete.
- `dot-net-meshcore`: speaks JSON lines over serial, not the MeshCore companion protocol. Cannot talk to a real radio.
- `bluefruit-bthome` local clone is empty (the lib lives in `hardware/platformio/lib/BTHome` here).

**Security, fix first**
- `BRIDGE_API_KEY` is committed in `plantpal-frontend/BRIDGE.md` line 13. Rotate it in Cloudflare, scrub the file.
- `plantpal-frontend/description of garden.md` ends with a claude.ai artifact share link containing its `sk=` key. Remove.
- `MeshCore/platformio.local.ini` holds the admin password + channel PSK in plaintext. Gitignored, acceptable, just know it.

## 3. Why it feels like chaos

The one link that must work unattended (Bandon → Farnivane) runs through five pieces of custom code in three languages: nRF gateway app, MeshCore fork, HA integration, MQTT hop, Worker Durable Object. Control in the other direction was never finished because every option (remote CLI, `0xFF02`, command queue) needs yet another custom piece. Meanwhile ESPHome + Home Assistant already do all of this with yaml.

## 4. Decision

**Put a Home Assistant box at the allotment, on 4G. Treat it exactly like the one at home.**

- Local control lives on the allotment HA plus on-device fallbacks in ESPHome. Nothing depends on the uplink.
- Nodes that switch things (fan, pump) become ESPHome on ESP32-C3. The yamls already exist.
- Nodes that only sense on battery stay nRF52 BTHome (tank level, soil). HA reads them natively.
- The air node (USB powered, home) moves to ESPHome on the same XIAO nRF52840, talking the native API over **Thread** (`hardware/esphome/config/air-node.yaml`, 15 Dec 2026). ESPHome 2027.1-dev supports OpenThread + mcumgr OTA over UDP on nRF52. Home border router is in place; a spare nRF52840 can be flashed as one if needed.
- Victron MPPTs: HA core `victron_ble` integration, no extra hardware. Enable Instant Readout in VictronConnect, copy the key.
- Remote access: Cloudflare Tunnel (`cloudflared` HA add-on) + Cloudflare Access, `allotment.plantpal.ie` and `home.plantpal.ie`. Free, outbound-only, you already live on Cloudflare. Tailscale is the fallback if Access annoys the companion app.
- Phone: HA Companion app with two servers. No custom mobile app in v1. The BTHome nodes have nothing to configure over BLE, and DFU is covered by the nRF DFU app.
- MeshCore: parked. Keep the hardware; it is a nice backup chat link. It is not in the critical path.
- plantpal.ie: keep planner/seeds. Freeze the bridge/telemetry half. If you later want a public page, read HA's REST API from the Worker.
- dash0: phase 5. HA exposes a Prometheus endpoint; an OTel collector scrapes it. Not before the garden works.

**Cost.** The €20/month you balked at is not the going rate.

| Item | Price | Note |
|---|---|---|
| 48 prepay (via Switcher.ie) | ~€11/month, 100 GB | Use for the build phase. Check hotspot/router use is allowed. |
| 1NCE Lifetime Flat | €12 once, 10 years, 500 MB | Standard LTE SIM, 1 Mbit/s. Fine once traffic is measured and HA/ESPHome updates happen on-site. Confirm Ireland on their coverage map. |
| HA Green | ~€99 | 12 V DC input, ~2 W. Runs straight off the big battery. |
| TP-Link TL-MR6400 or Teltonika RUT241 | €60 / €120 | Both 12 V DC. RUT241 is the industrial pick (WireGuard, 9-30 V, -40 °C). |

Power: brain ~2 W + router ~3 W ≈ 120 Wh/day from the 400 W side. A 100 Ah LiFePO4 covers a dark Irish week. Pump stays on its own 120 W battery.

**Rejected alternative, kept honest.** Finish the LoRa path: the uplink works and `meshcore-ha` can send remote CLI to the `water_scheduler`. Cost €0/month. Rejected because every missing feature (tank lockout feedback, Victron data, a UI for the schedule, acks) needs more custom code on a fork you then maintain, and the link itself is the single point of failure with no way to see the garden when it drops.

## 5. Phases

Each phase ends with something usable. Rule: no new repo, no new protocol, no new language until phase 4 is done.

**Phase 0, stop the bleeding (one evening)**
1. Rotate `BRIDGE_API_KEY`, scrub `BRIDGE.md` and the garden note.
2. Add a PARKED banner to the MeshCore branch README, `dot-net-meshcore`, and `BRIDGE.md`.
3. Order: HA Green (or Pi 4 + 12 V→5 V buck), 4G router, SIM, 2× XIAO ESP32-C3, 40 A automotive relay + driver, float switch, SHT4x.
4. VictronConnect: enable Instant Readout on both MPPTs, write down both encryption keys.

**Phase 1, allotment brain on the kitchen table (weekend)**
1. HA Green + router + SIM on a bench 12 V supply.
2. `cloudflared` add-on → `allotment.plantpal.ie`, Cloudflare Access with your Google login.
3. Companion app: add the second server.
4. `victron_ble` with one MPPT on the bench.
5. Read the router's data counter after a week. That number picks the SIM.

**Phase 2, greenhouse ventilation (weekend)**
1. ESPHome C3 from `green-house-fan.yaml`: SHT4x, blower relay, grouped circulation relay.
2. On-device fallback automation: fan on above 28 °C or 85 % RH, off below, no HA needed.
3. HA: automation with the real thresholds, dashboard card, "fan ran today" history.
4. Install at the allotment with the brain on the big battery.

**Phase 3, watering (weekend)**
1. ESPHome C3 from `water-pump.yaml` minus LoRa: 40 A relay, float switch, INA226 optional.
2. On-device fallback: fixed schedule + tank-low lockout, no HA needed.
3. HA: schedule helper, "tank low" push notification, manual run button, run log.
4. Done when you can water from the sofa and see why it didn't.

**Phase 4, home (weekend)**
1. `coldframe.yaml` on home HA: heater, fan, light, actuator open/close, three DS18B20, BH1750.
2. Germination profiles as HA automations (day/night setpoints).
3. `air-node` on ESPHome over Thread (`air-node.yaml`). Weather via the Met Éireann integration.

**Phase 5, nice to have, never blocks 0-4**
- dash0 via HA Prometheus endpoint + OTel collector.
- .NET MAUI BLE utility only if a real BLE configuration need shows up (pick MAUI over Flutter: you are .NET first, Shiny.BluetoothLE covers it).
- MeshCore back as a backup telemetry path.
- plantpal.ie reading HA data for a public page.

## 6. What this repo becomes

- `hardware/esphome/config`: the main firmware folder. Fan, pump, cold frame, Bluetooth proxy.
- `hardware/platformio`: nRF52 BTHome sensors only (tank/battery sensors). The PlatformIO `air-node` env stays until `air-node.yaml` is proven on hardware, then it is superseded too. `fan-node`, `always-node`, `irrigation-node` stay in git but are superseded by the ESPHome versions.
- `ha/`: exported HA automations/dashboards for both sites, so the config is in git.
- `diagrams/`: this plan's draw.io.

## 7. Open questions (answer when you get there, not before)

- Does 48 allow router/hotspot use on the Switcher promo? If not, Three prepay or 1NCE straight away.
- HA Green vs Pi 4: Green if you want zero fiddling, Pi if you already own one.
- Tank sensor: float switch (binary, dead simple) first. Ultrasonic level nRF node only if you want litres.

## 8. Allotment brain: parts and budget (16 Nov 2026, prices checked on senetic.ie)

Everything runs from the big 12 V LiFePO4 through a blade-fuse block. Router prices are
senetic.ie incl. 23 % VAT, in stock, 24 h dispatch, on 16 Nov 2026. Check ComReg's outdoor
coverage map (comreg.ie/coveragemap) for the allotment Eircode **before** buying a SIM:
48/Lyca = Three, Clear = Vodafone, GoMo = Eir.

### Router: MikroTik current lineup (hAP ax lite LTE6 and SXT LTE6 are gone)

| Model | Senetic.ie | Power in | LTE | Ports / WiFi | Notes |
|---|---|---|---|---|---|
| **LtAP mini LTE kit (2024)** `RB912R-2nD-LTm&EC200A-EU` | **€93.48** (5 pcs) | **8–30 V DC jack**, 802.3af/at PoE-in 12–57 V | Cat 4, FDD 1/3/5/7/8/20/**28** | 1× 10/100, WiFi 4 2.4 GHz | IP54, **2 SIM slots** (48 + 1NCE failover), 8 W max, -40…70 °C. **First pick.** |
| wAP LTE kit (2024) `wAPR-2nD&EC200A-EU` | €92.87 (41–50) | 9–30 V DC / passive PoE / automotive | Cat 4, same bands | 1× 10/100, WiFi 4 | IP54 outdoor, 1 SIM, 7 W. Same thing in a wall-mount shell. |
| SXT LTE7 kit `SXTR&R11e-LTE7` | €103.94 (50+) | 12–57 V 802.3af/at PoE-in | Cat 7, adds band 32 | 2× 10/100 (ether2 = passive PoE-out), **no WiFi** | Directional dish, 2 SIM. Only if ComReg says fringe. Needs a separate AP for the ESP32s. |
| Chateau LTE7 `D53G-5HacD2HnD-TC&R11e-LTE7` | €111.32 (11–20) | **12–28 V** DC jack | Cat 7 | 5× GbE, dual-band WiFi 5 | Indoor IP20, 14 W. Minimum 12 V: a sagging LiFePO4 (11.5 V under load) browns it out. Needs a regulated 12 V or boost. |
| LtAP LTE7 kit `LtAP-2HnD&R11e-LTE7` | €168.51 (9) | 12–30 V | Cat 7 | 1× GbE, WiFi 4, GPS, 3 SIM | Overkill. |
| wAP ax LTE7 kit | €161.13 | 12–30 V | Cat 7 | WiFi 6 | Overkill. |
| KNOT LR8G kit / wAP LR8G kit | €164 / €130 | 8–30 V | Cat-M / none | LoRa = **LoRaWAN** concentrator | Not MeshCore. New protocol. Skip. |

Why LtAP mini: 8 V floor survives battery sag, two SIMs give carrier failover for free, Cat 4
is 100× what a tunnel needs, 2.4 GHz is all an ESP32 can use anyway, and one Ethernet port is
exactly one HA box. Senetic shows 5 in stock; wAP LTE kit is the identical fallback.

Non-MikroTik fallback: Teltonika RUT241 (~€120, 9–30 V, simpler UI).

### Compute (not on Senetic; buy inside the EU to avoid the post-July-2026 €3/item duty + VAT on arrival)

| Option | Where / price | Power in | Idle | Verdict |
|---|---|---|---|---|
| **ODROID-M1 4 GB + 16 GB eMMC** | Kubii FR ~€129 incl. VAT (in stock), Galaxus DE/NL ~€100–125; Hardkernel $76 + Korea shipping + VAT + €3 duty. eMMC module ~€20. | **7.5–15.5 V DC jack** (LiFePO4 range incl. 14.6 V charge) | ~1.3 W | Officially HAOS-supported (HA docs list it next to N2+). eMMC slot, GbE, no SD needed. No BT/WiFi: ESPHome Bluetooth proxy. HA docs: update firmware once before eMMC boot. **First pick while Green is out of stock, and the better DC range anyway.** |
| Home Assistant Green | Domadoo FR €179 / Shelly EU €199.90, **out of stock 16 Nov 2026**; Seeed $198.90 + duties; Pi Hut UK is over the €150 IOSS limit so VAT + duty land on delivery | 12 V DC jack | ~1.7 W | Same idea as the M1 with Nabu Casa support. Take it if it comes back in stock before you order. |
| ODROID-M1S 4 GB | Hardkernel now $139 (2 GB Lite $99, 8 GB $189); Galaxus EU ~€90–130 | 5 V USB-C only (needs DDR-15G-5) | ~1.1 W | HAOS-supported, 64 GB soldered eMMC. Costs the same as an M1 plus a buck, and loses the wide DC input. |
| ODROID-M2 8 GB | Hardkernel $240; odroid.co.uk €368 | 7.5–15.5 V | ~1.3 W headless | **No HAOS image.** RK3588S2 only runs HA Supervised on Debian/Armbian, with AppArmor networking problems reported. Fails the "supported board" rule, and 3× the price for CPU a shed never uses. |
| ODROID-N2+ 4 GB | Hardkernel out of stock; odroid.co.uk (UK, customs) €147 bundle | 7.5–18 V | ~2.3 W | The old HA Blue board. Fine if found cheap, no reason to chase it. |
| Raspberry Pi 4 4 GB | RS Ireland €73.80 incl. VAT, IE stock | 5 V via buck | ~3 W | Cheapest supported HAOS. Boot from USB SSD (~€25), not SD. |
| Raspberry Pi 5 4 GB | Farnell IE ~€63 incl. VAT (volatile) | 5 V, wants 5 A PD | ~3 W | No gain over Pi 4 for HAOS. |
| Odroid M1S 8 GB | ~€100 | 5 V | ~1.1 W | Most efficient, HAOS images from Hardkernel not the HA team. |
| N100 mini PC | €130–160 | 12–19 V | 6–12 W | 3–5× the draw. Winter solar says no. |

### Common bits

| Item | Where / price | Why |
|---|---|---|
| Mean Well DDR-15G-5 (9–36 V → 5 V 3 A, DIN rail) | Farnell IE €26 ex VAT, 319 in stock | One per 5 V device (Pi build only). Not an LM2596 board: those cook at 10 W. |
| 6-way blade fuse block + 1 A / 2 A / 3 A fuses | ~€15 | One fuse per device off the battery. |
| IP65 enclosure ~300×200 mm + DIN rail + glands | ~€35 | Router, fuse block, Green in one box in the shed. |
| XIAO ESP32-C3 ×3 (BT proxy, fan node, pump node) | Seeed $4.90 each; Pi Hut under IOSS | `bluetooth-proxy.yaml` exists. Green has no Bluetooth. |
| SIM (48 prepay to start) | ~€11/month | Second slot: 1NCE €12/10 yr once traffic is measured. |
| Patch lead, 1.5 mm² 12 V wire, ring terminals | ~€15 | |

MikroTik's bundled injector is **passive 24 V**, not 802.3af. Don't PoE-power a Pi from it.
The LtAP mini's own PoE-in *is* 802.3af/at, so it could later be fed from a PoE switch if the box moves.

### Three builds

| Build | Parts | Total | Draw | Wh/day |
|---|---|---|---|---|
| **A. Zero-fiddle (recommended)** | LtAP mini LTE kit €93 + ODROID-M1 4 GB €129 + 16 GB eMMC €20 + box/fuses/wire €65 + BT proxy €8 (HA Green €179 instead of M1+eMMC if back in stock) | **~€315** | ~4.5 W | ~110 |
| B. Lean | LtAP mini €93 + Pi 4 4 GB €74 + USB SSD €25 + case €10 + DDR-15G-5 €32 + box/fuses €65 + BT proxy €8 | ~€310 | ~6 W | ~145 |
| C. Weak signal | Build A, router swapped for SXT LTE7 kit €104 on a pole + wAP LTE kit-less AP (hAP lite ~€30) | ~€390 | ~7 W | ~170 |

A and B both fit the 400 W side in a dark Irish December (~150–300 Wh/day harvest) with a 100 Ah
LiFePO4 as buffer. A is now cheaper than B and needs no buck. Go A.

### Why not a mini PC or an Orange Pi at the allotment

- **Mini PC (N100):** 6–12 W idle = 150–290 Wh/day, the entire December harvest. Input is 12 V ±5 % or 19 V,
  so a LiFePO4 at 13.3–14.4 V needs a buck-boost in front. Right box for **home** on mains (x86 HAOS, NVMe,
  room for Frigate / OTel collector), wrong box for a shed on solar.
- **Orange Pi:** not on the HAOS supported list. Means Armbian + HA Supervised (unsupported) or HA Container
  (no add-ons: cloudflared, ESPHome dashboard, Mosquitto become hand-run Docker). Linux admin on a box 40 min
  away is the fiddling this plan removes. Power is fine, gain is nil.
- **ODROID:** yes, but only the HAOS-supported ones (N2+, C4, M1, M1S). The M1 is the standout for a shed:
  7.5–15.5 V input means the battery feeds it directly, 1.3 W idle, eMMC, supplied until 2036. M1S is 5 V only.
- **Rule:** shed on solar = lowest idle W, wide DC input, HAOS-supported, no SD. Home on mains = mini PC.
