"""Asks an OpenThread RCP for its version over Spinel (HDLC-lite) and prints it.

Usage:  python verify.py COM18
Needs:  pip install pyserial

Only run this against the RCP port. Any other firmware just gets ignored bytes.
"""
import sys
import time

import serial

FLAG, ESCAPE = 0x7E, 0x7D
NEEDS_ESCAPE = {0x7E, 0x7D, 0x11, 0x13, 0xF8}
CMD_PROP_VALUE_GET, CMD_PROP_VALUE_IS = 0x02, 0x06
PROP_PROTOCOL_VERSION, PROP_NCP_VERSION = 0x01, 0x02


def crc16(data):
    """CRC-16/X-25, the FCS used by Spinel HDLC-lite."""
    crc = 0xFFFF
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ 0x8408 if crc & 1 else crc >> 1
    return crc ^ 0xFFFF


def encode_frame(payload):
    body = payload + crc16(payload).to_bytes(2, "little")
    out = bytearray([FLAG])
    for byte in body:
        if byte in NEEDS_ESCAPE:
            out += bytes([ESCAPE, byte ^ 0x20])
        else:
            out.append(byte)
    out.append(FLAG)
    return bytes(out)


def decode_frames(raw):
    """Yields valid payloads found in a byte stream."""
    for chunk in raw.split(bytes([FLAG])):
        if len(chunk) < 3:
            continue
        body, escaped = bytearray(), False
        for byte in chunk:
            if escaped:
                body.append(byte ^ 0x20)
                escaped = False
            elif byte == ESCAPE:
                escaped = True
            else:
                body.append(byte)
        payload, fcs = bytes(body[:-2]), int.from_bytes(body[-2:], "little")
        if crc16(payload) == fcs:
            yield payload


def query(port, prop, tid):
    header = 0x80 | tid
    port.write(encode_frame(bytes([header, CMD_PROP_VALUE_GET, prop])))
    deadline, raw = time.time() + 3, b""
    while time.time() < deadline:
        raw += port.read(256)
        for payload in decode_frames(raw):
            if payload[0] == header and payload[1] == CMD_PROP_VALUE_IS and payload[2] == prop:
                return payload[3:]
    return None


def main():
    if crc16(b"123456789") != 0x906E:
        sys.exit("internal error: CRC self-check failed")
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with serial.Serial(sys.argv[1], 460800, timeout=0.2) as port:
        version = query(port, PROP_NCP_VERSION, tid=1)
        protocol = query(port, PROP_PROTOCOL_VERSION, tid=2)
    if version is None:
        sys.exit("FAIL: no Spinel reply. Wrong port, or not the RCP firmware.")
    print("PASS  NCP version  :", version.split(b"\0")[0].decode(errors="replace"))
    print("      Spinel proto :", list(protocol) if protocol else "no reply")


main()
