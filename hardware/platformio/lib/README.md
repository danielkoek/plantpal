# lib/

Shared firmware classes reused across nodes go here — the firmware equivalent of a
shared C# class library. Empty for now: the single air node keeps everything in `src/`.

When a second node is added, move `Log`, the DTOs, `BthomeBroadcaster`, and the sensor
wrappers here so every node references one copy. See the repo `README.md` → "Adding a node".
