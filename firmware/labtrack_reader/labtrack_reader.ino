// LabTrack RFID reader v2: Arduino Uno + RC522 (13.56 MHz).
//
// What it prints (9600 baud, one line each):
//   READY LabTrack v2      after power-on or reset
//   RC522:OK 0x92          the RC522 answered (0x91, 0x92 or 0x88 are normal)
//   RC522:NOT_FOUND 0x00   the RC522 did not answer: check the wiring (see below)
//   UID:04A1B2C3           a card or tag was held on the reader
//   PONG                   answer to PING
//
// What it accepts from the web app (Web Serial, Chrome or Edge):
//   PING   -> prints PONG (the web app uses it to check the sketch is running)
//   OK     -> short confirmation beep
//   ALERT  -> long triple buzz + red LED (overdue item)
//   TEST   -> re-checks the RC522 and prints RC522:… again
//
// Library: "MFRC522" by GithubCommunity, version 1.4.x
// (Arduino IDE → Tools → Manage Libraries → search "MFRC522").
// Do not use "MFRC522v2": it has a different API.
//
// Wiring (RC522 → Uno). The RC522 runs on 3.3 V: NEVER connect it to 5V.
//   SDA  -> D10   (SPI chip select, sometimes labelled SS or NSS)
//   SCK  -> D13
//   MOSI -> D11
//   MISO -> D12
//   IRQ  -> not connected
//   GND  -> GND
//   RST  -> D9
//   3.3V -> 3.3V
// Optional KY-012 active buzzer from the sensor kit: S -> D8, - -> GND.
// Optional red LED (with a 220 Ω resistor) or KY-016 red channel: D7.

#include <SPI.h>
#include <MFRC522.h>

const byte SS_PIN = 10;
const byte RST_PIN = 9;
const byte BUZZER_PIN = 8;
const byte LED_RED_PIN = 7;

// The RC522 reports the same tag many times while it stays on the reader.
const unsigned long REPEAT_WINDOW_MS = 1500;
// Re-check the RC522 every few seconds so a loose wire shows up in the web app.
const unsigned long HEALTH_CHECK_MS = 5000;

MFRC522 rfid(SS_PIN, RST_PIN);
String lastUid = "";
unsigned long lastReadAt = 0;
unsigned long lastHealthAt = 0;
bool chipOk = false;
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

// Reads the RC522 version register. 0x00 or 0xFF means nobody answered on SPI.
void checkChip(bool always) {
  byte v = rfid.PCD_ReadRegister(MFRC522::VersionReg);
  bool ok = v != 0x00 && v != 0xFF;
  if (always || ok != chipOk) {
    Serial.print(ok ? "RC522:OK 0x" : "RC522:NOT_FOUND 0x");
    if (v < 0x10) Serial.print("0");
    Serial.println(v, HEX);
  }
  if (ok && !chipOk) rfid.PCD_Init();  // came back after a loose wire
  chipOk = ok;
}

void handleCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd == "ALERT") {
    beepAlert();
  } else if (cmd == "OK") {
    beepOk();
  } else if (cmd == "PING") {
    Serial.println("PONG");
  } else if (cmd == "TEST") {
    checkChip(true);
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
  delay(50);
  Serial.println("READY LabTrack v2");
  checkChip(true);
  beepOk();
}

void loop() {
  pollSerial();

  unsigned long now = millis();
  if (now - lastHealthAt > HEALTH_CHECK_MS) {
    lastHealthAt = now;
    checkChip(false);
  }

  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  now = millis();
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
