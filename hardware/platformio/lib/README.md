# lib/PlantPalCommon

Shared firmware classes reused across nodes — the firmware equivalent of a shared C#
class library: `Log`, `BthomeBroadcaster`, `Ina3221Sensor`, `Sht4xSensor`, `Relay`.

Classes only one node needs (e.g. `RtcClock` + `Sen66Sensor` for `air-node`,
`IrrigationValve` + `FlowSensor` for `irrigation-node`) stay local to that node's
`src/<node>/` folder instead. See the repo `README.md` → "Adding a node".
