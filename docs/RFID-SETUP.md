# Prova e parë e LabTrack me RFID (një pajisje)

Ky është versioni me tekst i udhëzuesit në faqe (`/labtrack/setup`, hyr si profesoreshë → **RFID**).
Faqja ka edhe pjesën "live": shënon vetë hapat kur sheh lexuesin dhe skanimet.

## 1. Pjesët
| Sasia | Pjesa | Shënim |
|---|---|---|
| 1 | Arduino Uno (ose klon CH340) + kabllo USB | kabllo me të dhëna, jo vetëm karikim |
| 1 | Moduli RC522 (pllaka blu) + pin-et e saldosura | 13.56 MHz |
| 1 | Karta e bardhë MIFARE | bëhet "karta e raftit" |
| 1 | Çelësi blu (key fob) | bëhet "etiketa e pajisjes" |
| 7 | Kabllo femër–mashkull | |
| 1 | Buzzer KY-012 (opsional) | D8 |
| 1 | LED i kuq + rezistencë 220 Ω (opsional) | D7 |
| 1 | Laptop me Chrome ose Edge | Web Serial nuk punon në Firefox/Safari |

## 2. Lidhjet
| RC522 | Arduino Uno |
|---|---|
| SDA (SS) | D10 |
| SCK | D13 |
| MOSI | D11 |
| MISO | D12 |
| IRQ | — (pa lidhur) |
| GND | GND |
| RST | D9 |
| 3.3V | **3.3V** (kurrë 5V) |

Buzzer: `+` → D8, `−` → GND. LED: D7 → 220 Ω → anoda (këmba e gjatë), katoda → GND.

## 3. Softueri
1. Arduino IDE 2.x. Nëse porti nuk shfaqet, instalo driver-in CH340.
2. Library Manager → **MFRC522** nga *GithubCommunity* (1.4.x), jo "MFRC522v2".
3. Hap `firmware/labtrack_reader/labtrack_reader.ino` (ose shkarkoje nga faqja), Board: *Arduino Uno*, zgjidh portin, **Upload**.

## 4. Testi në Serial Monitor (9600 baud)
Pritet:
```
READY LabTrack v2
RC522:OK 0x92
```
(`0x91`, `0x92` ose `0x88` janë OK.) Afro kartën → `UID:A1B2C3D4`.
`RC522:NOT_FOUND` = lidhje e gabuar (kontrollo SDA/SCK/MOSI/MISO, 3.3V, GND). Mbylle Serial Monitor-in para hapit tjetër.

## 5. Në faqe
1. **Lidh lexuesin** → zgjidh portin. Duhet të shfaqen "firmware v2" dhe "RC522 OK".
2. **Karta e bardhë → rafti**: skano kartën, shtyp "🔗 Lidh … me raftin".
3. **Çelësi blu → pajisja** (p.sh. KY-026 Flame): skano, shtyp "🔗 Lidh".
4. **Vendose në raft**: mënyra "Vendos në zonë" → karta e bardhë → çelësi blu.
5. **Huazim i plotë**: Paneli → "Huazim i ri" → "Huazim" + çelësi → "Kthim" + çelësi → "Vendos në zonë" + karta + çelësi.

## Kufizimet
- Në modalitetin demo të dhënat ruhen vetëm në këtë shfletues (localStorage). Për disa kompjuterë lidhni PHP+MySQL ose Supabase (shih më lart në README).
- Sketch-i nuk është kompiluar/testuar ende në hardware real.
