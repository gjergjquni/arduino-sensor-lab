// LabTrack RFID reader: Arduino Uno + RC522 (13.56 MHz).
// Prints one line per tag, e.g. "UID:04A1B2C3", at 9600 baud.
// The web app reads these lines over USB (Web Serial, Chrome or Edge)
// and can send back:
//   ALERT  -> long triple buzz (overdue item)
//   OK     -> short confirmation buzz
//
// NOT YET TESTED ON HARDWARE.
//
// Library: "MFRC522" by GithubCommunity (Arduino Library Manager).
//
// Wiring (RC522 -> Uno):
//   3.3V -> 3.3V   (never 5V: the RC522 is a 3.3 V module)
//   GND  -> GND
//   RST  -> D9
//   SDA  -> D10   (SPI chip select)
//   MOSI -> D11
//   MISO -> D12
//   SCK  -> D13
//   IRQ  -> not connected
// Optional KY-012 active buzzer from the sensor kit: S -> D8, - -> GND.
// Optional KY-016 RGB LED red channel: R -> D7 (through the module resistor).

#include <SPI.h>
#include <MFRC522.h>

const byte SS_PIN = 10;
const byte RST_PIN = 9;
const byte BUZZER_PIN = 8;
const byte LED_RED_PIN = 7;

// The RC522 reports the same tag many times while it stays on the reader.
const unsigned long REPEAT_WINDOW_MS = 1500;

MFRC522 rfid(SS_PIN, RST_PIN);
String lastUid = "";
unsigned long lastReadAt = 0;
String serialBuf = "";

void toneOn(unsigned long ms) {
  digitalWrite(BUZZER_PIN, HIGH);
  digitalWrite(LED_RED_PIN, HIGH);
  delay(ms);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_RED_PIN, LOW);
}

void beepOk() {
  toneOn(80);
}

void beepAlert() {
  for (byte i = 0; i < 3; i++) {
    toneOn(220);
    delay(120);
  }
}

void handleCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd == "ALERT") {
    beepAlert();
  } else if (cmd == "OK") {
    beepOk();
  }
}

void pollSerial() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      if (serialBuf.length() > 0) {
        handleCommand(serialBuf);
        serialBuf = "";
      }
    } else if (serialBuf.length() < 32) {
      serialBuf += c;
    }
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_RED_PIN, LOW);
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("READY");
}

void loop() {
  pollSerial();

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  unsigned long now = millis();
  if (uid != lastUid || now - lastReadAt > REPEAT_WINDOW_MS) {
    Serial.print("UID:");
    Serial.println(uid);
    // Soft click only; the web app may send ALERT / OK afterwards.
    beepOk();
    lastUid = uid;
  }
  lastReadAt = now;

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
