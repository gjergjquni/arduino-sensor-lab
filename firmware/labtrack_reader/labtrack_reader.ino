// LabTrack RFID reader: Arduino Uno + RC522 (13.56 MHz).
// Prints one line per tag, e.g. "UID:04A1B2C3", at 9600 baud.
// The web app reads these lines over USB (Web Serial, Chrome or Edge).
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

#include <SPI.h>
#include <MFRC522.h>

const byte SS_PIN = 10;
const byte RST_PIN = 9;
const byte BUZZER_PIN = 8;

// The RC522 reports the same tag many times while it stays on the reader.
const unsigned long REPEAT_WINDOW_MS = 1500;

MFRC522 rfid(SS_PIN, RST_PIN);
String lastUid = "";
unsigned long lastReadAt = 0;

void beep() {
  digitalWrite(BUZZER_PIN, HIGH);
  delay(80);
  digitalWrite(BUZZER_PIN, LOW);
}

void setup() {
  Serial.begin(9600);
  pinMode(BUZZER_PIN, OUTPUT);
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("READY");
}

void loop() {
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
    beep();
    lastUid = uid;
  }
  lastReadAt = now;

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
