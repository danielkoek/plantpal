#include <bluefruit.h>

#include "BTHome.h"


// Pins (change if needed for your board wiring)
#define FLOW_PIN D2
#define HBRIDGE_A_IN1 D3
#define HBRIDGE_A_IN2 D4

// Device name for BLE advertisements
char device_name[] = "WATER-IRRIGATION";

// Flow sensor calibration for YF-B1
// Formula from common datasheets: frequency(Hz) ~= 11 * flow(L/min)
// => pulses per liter ~= 11 * 60 = 660
const float FLOW_PULSES_PER_LITER = 660.0f;

// Watering behavior
const float TARGET_LITERS_PER_CYCLE = 12.0f;
const unsigned long WATER_INTERVAL_MS = 12UL * 60UL * 60UL * 1000UL;  // 12h
const bool RUN_IMMEDIATELY_ON_BOOT = false;

// Latching valve drive pulse length (reverse polarity to close)
const unsigned long VALVE_PULSE_MS = 120;

// Safety/failsafe
const unsigned long MAX_OPEN_RUNTIME_MS = 30UL * 60UL * 1000UL;  // 30 min
const unsigned long FLOW_STARTUP_GRACE_MS = 8000;
const float MIN_EXPECTED_LPM = 0.2f;

// Telemetry/report cadence
const unsigned long REPORT_INTERVAL_MS = 5000;

BTHome bthome;

volatile uint32_t g_flowPulses = 0;

enum ValveState {
  VALVE_CLOSED_IDLE,
  VALVE_OPENING_PULSE,
  VALVE_OPEN_RUNNING,
  VALVE_CLOSING_PULSE,
  VALVE_FAULT_LOCKOUT
};

ValveState valveState = VALVE_CLOSED_IDLE;

unsigned long pulseStartedAtMs = 0;
unsigned long cycleOpenedAtMs = 0;
unsigned long lastCycleFinishedAtMs = 0;
unsigned long lastReportAtMs = 0;

uint32_t cycleStartPulseCount = 0;
uint32_t lastReportPulseCount = 0;

bool faultActive = false;
const char *faultReason = "none";

void flowISR() { g_flowPulses++; }

uint32_t atomicReadPulses() {
  noInterrupts();
  uint32_t p = g_flowPulses;
  interrupts();
  return p;
}

float pulsesToLiters(uint32_t pulses) {
  return ((float)pulses) / FLOW_PULSES_PER_LITER;
}

void hBridgeStop() {
  digitalWrite(HBRIDGE_A_IN1, LOW);
  digitalWrite(HBRIDGE_A_IN2, LOW);
}

void hBridgePulseOpen() {
  digitalWrite(HBRIDGE_A_IN1, HIGH);
  digitalWrite(HBRIDGE_A_IN2, LOW);
}

void hBridgePulseClose() {
  digitalWrite(HBRIDGE_A_IN1, LOW);
  digitalWrite(HBRIDGE_A_IN2, HIGH);
}

bool valveIsOpenOrOpening() {
  return valveState == VALVE_OPENING_PULSE || valveState == VALVE_OPEN_RUNNING;
}

void beginOpenSequence(const char *reason) {
  if (faultActive || valveState != VALVE_CLOSED_IDLE) {
    return;
  }

  Serial.print("Opening valve: ");
  Serial.println(reason);

  cycleStartPulseCount = atomicReadPulses();
  pulseStartedAtMs = millis();
  hBridgePulseOpen();
  valveState = VALVE_OPENING_PULSE;
}

void beginCloseSequence(const char *reason, bool setFault) {
  if (valveState == VALVE_CLOSING_PULSE || valveState == VALVE_CLOSED_IDLE) {
    return;
  }

  Serial.print("Closing valve: ");
  Serial.println(reason);

  if (setFault) {
    faultActive = true;
    faultReason = reason;
  }

  pulseStartedAtMs = millis();
  hBridgePulseClose();
  valveState = VALVE_CLOSING_PULSE;
}

void reportTelemetry(unsigned long nowMs) {
  if (nowMs - lastReportAtMs < REPORT_INTERVAL_MS) {
    return;
  }

  uint32_t nowPulses = atomicReadPulses();
  uint32_t deltaPulses = nowPulses - lastReportPulseCount;
  float deltaLiters = pulsesToLiters(deltaPulses);
  float dtSec = (nowMs - lastReportAtMs) / 1000.0f;
  float flowLpm = 0.0f;
  if (dtSec > 0.0f) {
    flowLpm = (deltaLiters / dtSec) * 60.0f;
  }

  float totalLiters = pulsesToLiters(nowPulses);
  float cycleLiters = pulsesToLiters(nowPulses - cycleStartPulseCount);

  Serial.print("total_l=");
  Serial.print(totalLiters, 3);
  Serial.print(", cycle_l=");
  Serial.print(cycleLiters, 3);
  Serial.print(", flow_lpm=");
  Serial.print(flowLpm, 3);
  Serial.print(", valve=");
  Serial.print(valveIsOpenOrOpening() ? "OPEN" : "CLOSED");
  Serial.print(", fault=");
  Serial.println(faultReason);

  // Keep BLE payload to IDs already used in your other sketches.
  bthome.addMeasurement_state(STATE_POWER_ON, valveIsOpenOrOpening());

  unsigned long nextInSec = 0;
  if (!faultActive && valveState == VALVE_CLOSED_IDLE) {
    if (nowMs - lastCycleFinishedAtMs >= WATER_INTERVAL_MS) {
      nextInSec = 0;
    } else {
      nextInSec =
          (WATER_INTERVAL_MS - (nowMs - lastCycleFinishedAtMs)) / 1000UL;
    }
  }
  bthome.addMeasurement(ID_DURATION, (uint64_t)nextInSec);
  bthome.sendPacket();

  lastReportPulseCount = nowPulses;
  lastReportAtMs = nowMs;
}

void setup() {
  pinMode(PIN_LED, OUTPUT);

  pinMode(HBRIDGE_A_IN1, OUTPUT);
  pinMode(HBRIDGE_A_IN2, OUTPUT);
  hBridgeStop();

  pinMode(FLOW_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), flowISR, RISING);

  Serial.begin(115200);
  while (!Serial) delay(10);

  bthome.begin(device_name);

  unsigned long now = millis();
  lastReportAtMs = now;
  lastCycleFinishedAtMs = now;

  if (RUN_IMMEDIATELY_ON_BOOT) {
    beginOpenSequence("boot_run");
  }
}

void loop() {
  unsigned long now = millis();

  if (!faultActive && valveState == VALVE_CLOSED_IDLE) {
    if (now - lastCycleFinishedAtMs >= WATER_INTERVAL_MS) {
      beginOpenSequence("scheduled_interval");
    }
  }

  if (valveState == VALVE_OPENING_PULSE) {
    if (now - pulseStartedAtMs >= VALVE_PULSE_MS) {
      hBridgeStop();
      valveState = VALVE_OPEN_RUNNING;
      cycleOpenedAtMs = now;
      Serial.println("Valve open pulse done, now monitoring flow");
    }
  } else if (valveState == VALVE_OPEN_RUNNING) {
    uint32_t nowPulses = atomicReadPulses();
    float deliveredLiters = pulsesToLiters(nowPulses - cycleStartPulseCount);
    unsigned long openRuntime = now - cycleOpenedAtMs;

    if (deliveredLiters >= TARGET_LITERS_PER_CYCLE) {
      beginCloseSequence("target_volume_reached", false);
    } else if (openRuntime >= MAX_OPEN_RUNTIME_MS) {
      beginCloseSequence("max_runtime_exceeded", true);
    } else if (openRuntime >= FLOW_STARTUP_GRACE_MS) {
      float avgLpm = (deliveredLiters / (openRuntime / 1000.0f)) * 60.0f;
      if (avgLpm < MIN_EXPECTED_LPM) {
        beginCloseSequence("no_or_low_flow", true);
      }
    }
  } else if (valveState == VALVE_CLOSING_PULSE) {
    if (now - pulseStartedAtMs >= VALVE_PULSE_MS) {
      hBridgeStop();
      lastCycleFinishedAtMs = now;
      if (faultActive) {
        valveState = VALVE_FAULT_LOCKOUT;
        Serial.print("Fault lockout active: ");
        Serial.println(faultReason);
      } else {
        valveState = VALVE_CLOSED_IDLE;
        Serial.println("Cycle complete");
      }
    }
  }

  reportTelemetry(now);

  digitalWrite(PIN_LED, !digitalRead(PIN_LED));
  delay(100);
}
