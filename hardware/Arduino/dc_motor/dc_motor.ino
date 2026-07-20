#include <Wire.h>

// TB6612FNG motor driver I2C protocol
const uint8_t MOTOR_DRIVER_ADDR = 0x14;

const uint8_t CMD_CW = 0x02;   // Clockwise
const uint8_t CMD_CCW = 0x03;  // Counter-clockwise
const uint8_t CMD_STANDBY = 0x04;

// Motor channels
const uint8_t MOTOR_A = 0;
const uint8_t MOTOR_B = 1;

void setup() {
  Wire.begin();
  Serial.begin(9600);
  Serial1.begin(9600);  // D6/D7 UART, e.g. sensor data on D7 (RX1)
  //init you have to set it to standby so it can receive messages
  SendCommand(CMD_STANDBY, 0);
}

void loop() {
  ForwardUart1ToSerial();
  delay(2000);
  Serial.println("Close valve");
  MotorRun(MOTOR_A, 255);
  MotorRun(MOTOR_B, 255);
  delay(200);
  // turn of the controller after 200ms, no need to sent more pulses to the solenoid
  SendCommand(CMD_STANDBY, 0);
  delay(10000);
  Serial.println("Open Valve");
  MotorRun(MOTOR_A, -255);
  MotorRun(MOTOR_B, -255);
  delay(200);
  // turn of the controller after 200ms, no need to sent more pulses to the solenoid
  SendCommand(CMD_STANDBY, 0);
}



/// Relays any bytes waiting on Serial1 (D6/D7 UART) out over the USB serial link
void ForwardUart1ToSerial() {
  while (Serial1.available()) {
    Serial.write(Serial1.read());
  }
}



/// Run a motor at the given speed (-255 to +255)
void MotorRun(uint8_t channel, int16_t speed) {
  if (speed > 255)
    speed = 255;
  else if (speed < -255)
    speed = -255;

  uint8_t cmd = (speed >= 0) ? CMD_CW : CMD_CCW;
  uint8_t absSpeed = (speed >= 0) ? speed : -speed;

  Wire.beginTransmission(MOTOR_DRIVER_ADDR);
  Wire.write(cmd);
  Wire.write(channel);
  Wire.write(absSpeed);
  Wire.endTransmission();
  delay(1);
}



/// Send a simple I2C command with one data byte
void SendCommand(uint8_t cmd, uint8_t data) {
  Wire.beginTransmission(MOTOR_DRIVER_ADDR);
  Wire.write(cmd);
  Wire.write(data);
  Wire.endTransmission();
  delay(1);
}
