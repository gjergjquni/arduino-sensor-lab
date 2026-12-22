# Arduino Sensor Lab + LabTrack

**[🇦🇱 Shqip](#-shqip) · [🇬🇧 English](#-english) · [🎓 Instalimi për profesoreshën / Install guide for the professor](#-udhëzime-për-profesoreshën--guide-for-the-professor)**

Uebfaqe edukative për **Arduino 37 Sensor Kit** dhe sistemi **LabTrack** për gjurmimin dhe huazimin e pajisjeve të laboratorit me **RFID (RC522 + Arduino Uno)**.
Projekt për lëndën **IoT (Internet of Things)**, Universiteti i Prishtinës.

An educational website for the **Arduino 37 Sensor Kit**, plus **LabTrack**, a system that tracks and lends the lab's equipment with **RFID (RC522 + Arduino Uno)**.
A project for the **IoT (Internet of Things)** course, University of Prishtina.

| Numëruesi live (profesoresha) | Merr pajisjen (studenti) |
|---|---|
| ![Numëruesi](docs/screenshots/numeruesi.png) | ![Merr pajisjen](docs/screenshots/merr-pajisjen.png) |

| Dollapi 3D | Kiti me 37 sensorë |
|---|---|
| ![Dollapi 3D](docs/screenshots/dollapi-3d.png) | ![Kiti](docs/screenshots/kit-37-sensore.png) |

---

## 🇦🇱 Shqip

### Përmbajtja

1. [Ekipi](#1-ekipi)
2. [Çka është projekti](#2-çka-është-projekti)
3. [Historia: si e ndërtuam](#3-historia-si-e-ndërtuam)
4. [Funksionet sipas rolit](#4-funksionet-sipas-rolit)
5. [RFID: hardware, lidhjet dhe kodi](#5-rfid-hardware-lidhjet-dhe-kodi)
6. [Si lidhet Arduino me uebfaqen](#6-si-lidhet-arduino-me-uebfaqen)
7. [Si funksionon LabTrack përbrenda](#7-si-funksionon-labtrack-përbrenda)
8. [Problemet që i hasëm dhe si i zgjidhëm](#8-problemet-që-i-hasëm-dhe-si-i-zgjidhëm)
9. [Arkitektura teknike](#9-arkitektura-teknike)
10. [Si ta nisësh projektin](#10-si-ta-nisësh-projektin)
11. [Skenari i demos](#11-skenari-i-demos)
12. [Kufizimet dhe hapat e ardhshëm](#12-kufizimet-dhe-hapat-e-ardhshëm)
13. [Mjetet dhe falënderimet](#13-mjetet-dhe-falënderimet)
14. [**Udhëzime për profesoreshën: instalimi në uebfaqen e saj**](#-shqip-instalimi-në-uebfaqen-tuaj)

### 1. Ekipi

| | |
|---|---|
| **Studentët** | Gjergj Çuni · Jeta Krasniqi · Armelë Thaçi |
| **Mentorja** | Prof. Ass. Krenare Nuqi-Pireva |
| **Lënda** | IoT (Internet of Things) |
| **Institucioni** | Universiteti i Prishtinës |
| **Koha** | Tetor – Dhjetor 2026 |

### 2. Çka është projekti

Projekti ka dy pjesë që jetojnë në të njëjtën uebfaqe:

1. **Arduino Sensor Lab**: bibliotekë mësimore për 37 sensorët e kitit (KY-001 … KY-040). Çdo sensor ka foto, përshkrim, qëllimin, mënyrën e lidhjes me Arduino, kod shembull dhe diagram lidhjeje. Ka edhe pjesën *Mëso* (IoT & Arduino), quiz, flashcards, mini-projekte dhe një **simulator 3D të Arduino-s** me mësime hap pas hapi.
2. **LabTrack**: sistemi i laboratorit. Çdo pajisje (Sensor Kit, iPad, Arduino) ka një **etiketë RFID**. Kur etiketa skanohet në lexuesin **RC522** të lidhur me **Arduino Uno**, uebfaqja e di menjëherë kush e mori, kur, dhe kur u kthye. Profesoresha i sheh të gjitha live te **Numëruesi**, në **hartën 3D të dollapit**, te raportet dhe te auditi.

**Problemi që zgjidh:** në laborator pajisjet huazohen me fjalë ose në letër, dhe shpesh nuk dihet ku është një kit apo një iPad. Me LabTrack mjafton një skanim.

### 3. Historia: si e ndërtuam

Historia më poshtë ndjek commit-et e repository-t.

**Faza 1 – Biblioteka e sensorëve (25–26 tetor 2026)**
- E nisëm me një Excel (`37_Sensor_Kit_Arduino.xlsx`) me të dhënat e 37 sensorëve: emri, kategoria, përshkrimi, qëllimi dhe lidhja me Arduino.
- Me `scripts/generate-sensors.py` e kthyem Excel-in në `src/data/sensors.json`, që e lexon uebfaqja.
- Fotot e sensorëve i shkarkuam me `scripts/fetch-sensor-images.py` dhe ua hoqëm background-in (`rembg` / u2net).
- Ndërtuam uebfaqen me **React + Vite + TypeScript**: biblioteka, kërkimi dhe filtrat, faqja e çdo sensori, *Mëso*, quiz, flashcards, projekte dhe *Krijuesit*.

**Faza 2 – Ideja LabTrack (30 nov – 1 dhjetor)**
- Shtuam LabTrack: harta e laboratorit, huazimet, vonesat dhe auditi i kabinetit, në shqip dhe anglisht.
- Shtuam hyrjen (Sign in / Sign up) dhe tre role: **student**, **profesoreshë** dhe **admin**. Secili sheh UI-n e vet.
- Backend-i u bë i ndërrueshëm: demo (në shfletues), Supabase, ose PHP + MySQL.

**Faza 3 – Backend-i për serverin e fakultetit (7–8 dhjetor)**
- Shkruam një API në **PHP + MySQL** (`api/`) dhe skriptin `npm run zip`, që krijon një ZIP gati për t'u ngarkuar në cPanel (shih `DEPLOY-PHP.md`).
- E bëmë **dollapin 3D** me Three.js: 2 dyer (A majtas, B djathtas), 3 rafte secila, plus tavolina e punës (W1) dhe pika e huazimit (D1).
- Shtuam butonin **"Shiko në dollap"**, që e hap hartën 3D drejt e te pajisja.
- Shtuam faqen e adminit: përdoruesit, rolet, fjalëkalimet, cilësimet dhe backup.

**Faza 4 – Simulatori 3D (21 dhjetor)**
- Simulator i Arduino-s me 7 mësime: ndiz një LED, LED që pulson, LED + buzzer, buton + LED, alarm flake, semafor, dhe laborator i lirë.

**Faza 5 – RFID i vërtetë (21–22 dhjetor)**
- Shkruam firmware-in `firmware/labtrack_reader/labtrack_reader.ino` dhe udhëzuesin hap pas hapi në faqe (`/labtrack/setup`), me diagramet e lidhjes (`docs/rfid/`).
- Uebfaqja e lexon Arduino-n direkt nga USB me **Web Serial** (Chrome/Edge). Nuk duhet asnjë program shtesë.
- **Modaliteti live**: skanimet ndahen mes pajisjeve përmes relay-t falas `ntfy.sh`. Kështu, skanimi në laptopin e laboratorit shfaqet edhe në kompjuterin e profesoreshës.
- **Numëruesi live**: karta të mëdha për iPad-in dhe Sensor Kit-in, që tregojnë sa herë hyri dhe sa herë doli secili.
- Dollapi u riorganizua: **10 Sensor Kit-e** pas derës A, **15 iPad-ë** pas derës B. Brenda çdo kiti janë 37 sensorët.
- E testuam me hardware-in e vërtetë. Dy etiketat tona u lidhën me pajisjet:

| Etiketa | UID | Pajisja |
|---|---|---|
| Karta e bardhë (MIFARE) | `EC F2 AE 89` | iPad #1 |
| Çelësi blu (key fob) | `83 10 B9 89` | Kit me 37 sensorë #1 |

- Gjatë testeve rregulluam problemet e vërteta që dolën (shih [seksionin 8](#8-problemet-që-i-hasëm-dhe-si-i-zgjidhëm)).

**Faza 6 – Studenti skanon vetë (22 dhjetor)**
- Faqja **"Merr pajisjen"**: studenti e merr ose e kthen vetë pajisjen duke skanuar kartën, në lexuesin e laboratorit ose me **NFC-në e telefonit**. Profesoresha e sheh menjëherë te Numëruesi.

**Rezultati:** prezantimi para profesoreshës u vlerësua me **10/10**.

### 4. Funksionet sipas rolit

| Roli | Çka sheh dhe çka bën |
|---|---|
| **Studenti** | **Merr pajisjen**: skanon kartën dhe e merr ose e kthen pajisjen. Sheh huazimet e veta dhe afatet, dërgon kërkesa për huazim, kërkon pajisjet në hartë, dhe ka bibliotekën, simulatorin dhe quiz-in. |
| **Profesoresha** | **Numëruesi live**, paneli (huazime të reja, kërkesat), harta 3D/2D, kontrolli i kabinetit (audit), raportet me eksport CSV, etiketat QR, udhëzuesi RFID dhe stacioni i skanimit. |
| **Admin** | Gjithçka që ka profesoresha, plus menaxhimi i përdoruesve, roleve, fjalëkalimeve dhe cilësimeve. |

**Faqet kryesore**

| URL | Faqja |
|---|---|
| `/` | Hyrja; pas hyrjes, faqja e studentit ose ridrejtim te paneli |
| `/labtrack/take` | **Merr pajisjen** (studenti) |
| `/labtrack/counter` | **Numëruesi live** (profesoresha) |
| `/labtrack` · `/labtrack/map-2d` | Harta 3D e dollapit · harta 2D |
| `/labtrack/admin` | Paneli i profesoreshës |
| `/labtrack/audit` | Kontrolli i një kabineti |
| `/labtrack/reports` | Statistika + eksport CSV |
| `/labtrack/labels` | Etiketa QR për pajisje dhe zona |
| `/labtrack/setup` | Udhëzuesi RFID hap pas hapi |
| `/labtrack/item/:id` | Historiku i një pajisjeje (për kitet: 37 sensorët brenda) |
| `/sensors` · `/sensors/:slug` | Biblioteka · faqja e një sensori |
| `/learn` · `/learn/quiz` · `/learn/flashcards` | Mëso · quiz · flashcards |
| `/projects` · `/simulator` | Mini-projekte · simulatori 3D |
| `/admin` | Faqja e adminit të sistemit |

### 5. RFID: hardware, lidhjet dhe kodi

#### 5.1 Pjesët

![Pjesët](docs/screenshots/pjeset-rfid.png)

| Sasia | Pjesa | Shënim |
|---|---|---|
| 1 | **Arduino Uno** (R3 ose klon me CH340) | Truri: lexon RC522 dhe ia dërgon UID-in laptopit |
| 1 | **Kabllo USB A–B** | Duhet të bartë të dhëna, jo vetëm rrymë |
| 1 | **Moduli RFID-RC522** (13.56 MHz, pllaka blu) | Lexuesi. Vjen me një kartë të bardhë dhe një çelës blu |
| 1+ | **Etiketa 13.56 MHz** (MIFARE Classic 1K ose NTAG213/215) | Një për çdo pajisje. Për më shumë pajisje: ngjitëse NFC të letrës |
| 7 | **Tela jumper mashkull–femër** | Nga RC522 te Arduino |
| 1 | **Breadboard** | Pinat e RC522 hyjnë në rreshtin A |
| 1 | Buzzer **KY-012** (opsional) | Bip te skanimi, alarm te vonesat |
| 1 | LED i kuq + rezistor 220 Ω (opsional) | Ndizet me alarmin |
| 1 | Laptop me **Chrome ose Edge** | Web Serial nuk punon në Firefox/Safari |

> ⚠️ Etiketat **125 kHz** (EM4100, T5577), etiketat **UHF** të rrobave (860–960 MHz) dhe etiketat kundër vjedhjes (EAS) **nuk lexohen** nga RC522. Duhen etiketa **13.56 MHz / ISO14443A**.

#### 5.2 Lidhjet (RC522 → Arduino Uno)

RC522 komunikon me Arduino përmes **SPI**. Pinat SPI të Uno-s janë fiks: D11 (MOSI), D12 (MISO), D13 (SCK).

| Pini i RC522 | Breadboard | Arduino Uno | Ngjyra e telit (diagrami) |
|---|---|---|---|
| SDA (SS) | C30 | **D10** | portokalli |
| SCK | C31 | **D13** | e verdhë |
| MOSI | C32 | **D11** | jeshile |
| MISO | C33 | **D12** | blu |
| IRQ | C34 | — (pa lidhur) | — |
| GND | C35 | **GND** | e zezë |
| RST | C36 | **D9** | vjollcë |
| 3.3V | C37 | **3.3V** ⚠️ **jo 5V** | e kuqe |

Opsionale: buzzer KY-012 `S → D8`, `− → GND`. LED: `D7 → 220 Ω → anoda (këmba e gjatë)`, katoda → GND.

| Hapi 1: RC522 në breadboard | Hapi 2: 7 tela te Arduino |
|---|---|
| ![Hapi 1](docs/rfid/step1.png) | ![Hapi 2](docs/rfid/step2.png) |

> ⚠️ RC522 punon me **3.3 V**. Nëse e lidhni në 5V, mund ta prishni. Mos përdorni shinat +/− të breadboard-it për të.

#### 5.3 Kodi në Arduino (firmware)

Skedari: [`firmware/labtrack_reader/labtrack_reader.ino`](firmware/labtrack_reader/labtrack_reader.ino)

1. Arduino IDE 2.x → *Tools → Manage Libraries* → instaloni **MFRC522** nga *GithubCommunity* (1.4.x), jo "MFRC522v2".
2. Board: **Arduino Uno**. Porti: ai ku është Uno-ja (te ne **COM8**; laptopi kishte edhe një Arduino tjetër në COM3).
3. **Upload**. Në Serial Monitor (9600 baud) duhet të shihni:

```
READY LabTrack v2
RC522:OK 0x92
UID:ECF2AE89
```

**Protokolli (Arduino ↔ uebfaqe), 9600 baud, një rresht për mesazh:**

| Drejtimi | Rreshti | Kuptimi |
|---|---|---|
| Arduino → ueb | `READY LabTrack v2` | Arduino u ndez ose u rinis |
| Arduino → ueb | `RC522:OK 0x92` | RC522 u përgjigj (0x91, 0x92, 0x88 janë normale) |
| Arduino → ueb | `RC522:NOT_FOUND 0x00` | RC522 nuk përgjigjet: kontrolloni telat |
| Arduino → ueb | `UID:ECF2AE89` | U afrua një kartë |
| Ueb → Arduino | `OK` | Bip i shkurtër: skanimi u pranua |
| Ueb → Arduino | `ALERT` | Tre bipa + LED i kuq: pajisja është me vonesë |
| Ueb → Arduino | `PING` / `TEST` | Kontroll që sketch-i punon / rikontroll i RC522 |

Uebfaqja pranon edhe formatin e sketch-eve shembull të RC522, si `UID: EC F2 AE 89` ose `Card UID: EC F2 AE 89`. Kështu funksionoi edhe sketch-i ynë i parë i testit (`final.ino`).

### 6. Si lidhet Arduino me uebfaqen

```
 Karta RFID ──13.56 MHz──▶ RC522 ──SPI (D10–D13)──▶ Arduino Uno ──USB / Serial 9600──▶ Chrome (Web Serial)
                                                                                         │
                                                                     uebfaqja LabTrack ◀─┘
                                                                         │
                                       relay ntfy.sh (modaliteti live) ◀─┴─▶ laptopi/telefoni i profesoreshës
```

1. Studenti ose profesoresha afron kartën te RC522.
2. Arduino lexon UID-in përmes SPI dhe e shkruan në USB si rresht teksti (`UID:ECF2AE89`).
3. Në Chrome/Edge, butoni **"Lidh lexuesin"** hap portin USB me **Web Serial API** (`navigator.serial`). Uebfaqja lexon rreshtat dhe gjen pajisjen me atë UID.
4. Skanimi ruhet si ngjarje (event) në regjistrin e LabTrack dhe ndahet me pajisjet e tjera. Numëruesi i profesoreshës përditësohet menjëherë.
5. Uebfaqja i kthen Arduino-s `OK` (bip) ose `ALERT` (alarm vonese).

**Me telefon (NFC):** në faqen *Merr pajisjen*, butoni **"Skano me telefon"** përdor **Web NFC** (`NDEFReader`), që punon vetëm në Chrome për Android. Telefoni lexon numrin serik të kartës (`ec:f2:ae:89`) dhe uebfaqja e kthen në të njëjtin UID (`ECF2AE89`). iPhone nuk e lejon NFC-në në shfletues, dhe disa telefona nuk i lexojnë kartat MIFARE Classic. Për ata mbetet lexuesi i laboratorit.

**Hapat praktikë:**
1. **Mbyllni Serial Monitor** në Arduino IDE (ose krejt IDE-në). Vetëm një program mund ta përdorë portin COM.
2. Hapni uebfaqen në **Chrome ose Edge** → *Numëruesi* (profesoresha) ose *Merr pajisjen* (studenti).
3. Zgjidhni baud-in (9600 për firmware-in tonë) → **Lidh lexuesin** → zgjidhni portin e saktë (p.sh. COM8).
4. Afroni kartën. Kutia **"Çka po dërgon Arduino"** te Numëruesi tregon çdo rresht që vjen; UID-të e njohura dalin me të gjelbër.

### 7. Si funksionon LabTrack përbrenda

- **Regjistri i ngjarjeve është burimi i vetëm i të vërtetës.** Çdo veprim është një ngjarje: `zone_scan`, `loan_created`, `checkout_scan`, `return_scan`, `tag_assigned` etj. Gjendja e çdo pajisjeje (ku është, kush e ka, a është me vonesë) llogaritet nga ky regjistër (`src/lib/labtrack.ts`).
- **Një skanim nxjerr, skanimi tjetër kthen.** Skanimi i parë krijon huazimin dhe pajisja **DOLI**. Skanimi tjetër e kthen, pajisja **HYRI** dhe vendoset te rafti i vet.
- **Studenti** mund të shkruajë vetëm ngjarje në emrin e vet: të marrë ose të kthejë pajisjen që e ka vetë, ose të dërgojë kërkesë. Rregulli është i njëjtë në të gjitha backend-et: `studentMayAppend` (demo/live), `student_may_append` (PHP) dhe politikat RLS (Supabase). Nëse pajisja është te një student tjetër, skanimi refuzohet.
- **Një kartë e mbajtur gjatë numërohet një herë.** RC522 e raporton të njëjtën kartë disa herë. Uebfaqja i injoron përsëritjet derisa karta të largohet (1.5 s).
- **Vendi dhe huazuesi janë dy fakte të ndara:** pas kthimit, pajisja mbetet te tavolina derisa të skanohet në një raft.
- **Vonesat:** kur skanohet një pajisje me vonesë, uebfaqja i dërgon Arduino-s `ALERT` (buzzer + LED).
- **Modaliteti live:** ngjarjet publikohen te një topic në `ntfy.sh` dhe çdo pajisje e hapur i merr menjëherë. Nëse interneti bie, ngjarjet ruhen në një *outbox* dhe dërgohen më vonë.

**Inventari** (`src/data/labtrack/equipment.ts`):

| Zona | Përmbajtja |
|---|---|
| A1 / A2 / A3 (dera majtas) | 10 Sensor Kit-e (4 / 3 / 3), secili me 37 sensorë |
| B1 / B2 / B3 (dera djathtas) | 15 iPad-ë (5 / 5 / 5) |
| W1 (tavolina e punës) | Arduino Uno #1 dhe #2 |
| D1 (pika e huazimit) | Pajisjet që sapo u kthyen |

### 8. Problemet që i hasëm dhe si i zgjidhëm

| Problemi | Shkaku | Zgjidhja |
|---|---|---|
| Serial Monitor tregonte `Firmware Version: 0x0` dhe `Reconnecting...` | Tel i lirë mes RC522 dhe Arduino (sidomos 3.3V, GND, SDA, MISO) | Telat u shtrënguan. Firmware-i e rikontrollon RC522 çdo 5 s dhe raporton `RC522:NOT_FOUND` |
| Uebfaqja ishte "e lidhur", por numri mbetej 0 | Sketch-i ynë shkruante `UID: EC F2 AE 89` (me hapësira), uebfaqja priste `UID:ECF2AE89` | Uebfaqja tani pranon të gjitha formatet e zakonshme dhe të gjitha mbarimet e rreshtave (`\n`, `\r\n`, `\r`) |
| Një skanim numërohej disa herë | Karta e mbajtur te lexuesi raportohet vazhdimisht | Përsëritjet injorohen derisa karta të largohet |
| Pika e kuqe, "Lidhja dështoi" | Porti COM8 ishte i zënë nga Serial Monitor i Arduino IDE | Mbyllet Serial Monitor. Uebfaqja tani tregon shkakun dhe hapat |
| Dy "Arduino UNO" në listë (COM3, COM8) | Në laptop ishin dy Arduino | Zgjidhet porti ku është RC522 (COM8) |
| Ideja e parë: etiketat e letrës si te rrobat | Ato janë UHF ose EAS, jo 13.56 MHz, dhe RC522 nuk i lexon | Ngjitëse NFC 13.56 MHz (NTAG213 / MIFARE 1K), po aq të lira |
| Sketch-i mund të përdorë shpejtësi tjetër | Baud-i i uebfaqes duhet të jetë si `Serial.begin(...)` | Zgjedhësi i baud-it te Numëruesi (9600 / 115200 / 57600) dhe paralajmërim për shkronja të çuditshme |

### 9. Arkitektura teknike

| Shtresa | Teknologjia |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| 3D | Three.js (dollapi 3D, simulatori) |
| Hardware ↔ ueb | Web Serial API (USB), Web NFC (Android) |
| QR | `qrcode` (etiketat), `jsqr` (skanimi me kamerë) |
| Backend (zgjidhet me `VITE_BACKEND`) | `demo` (localStorage), `live` (ntfy.sh, në Vercel), `php` (PHP 8.1 + MySQL), `supabase` (Postgres + RLS) |
| Firmware | Arduino C++ + libraria MFRC522 |
| Hosting | Vercel (demo publike) ose ZIP për cPanel (PHP) |

**Struktura e dosjeve**

```
firmware/labtrack_reader/   Sketch-i i Arduino-s për RC522
api/                        API në PHP + MySQL (database.sql, index.php)
supabase/schema.sql         Skema dhe politikat RLS për Supabase
docs/                       Udhëzuesi RFID, diagramet e lidhjeve, screenshot-et
scripts/                    Gjenerimi i sensorëve nga Excel, fotot, ZIP-i
public/sensors/ parts/      Fotot e sensorëve dhe të pjesëve
src/
  data/                     Sensorët, quiz, projektet, inventari i LabTrack, zonat, përkthimet
  hooks/useRfidReader.ts    Web Serial: lidhja me Arduino, leximi i UID-ve
  hooks/useNfcReader.ts     Web NFC: leximi me telefon
  lib/labtrack.ts           Logjika: huazimet, vonesat, kush mund të shkruajë çka
  lib/backend/              demo · live · php · supabase
  components/labtrack/      LabTrackProvider (skanimet), Cabinet3D, ScanPanel
  pages/                    Faqet (Numëruesi, Merr pajisjen, harta, raportet…)
  sim/                      Simulatori 3D i Arduino-s
```

### 10. Si ta nisësh projektin

```bash
npm install
npm run dev          # http://localhost:5173 (demo mode)
npm run build        # build për prodhim
npm run zip          # ZIP me React + PHP API për serverin e fakultetit (shih udhëzimet në fund)
```

**Llogaritë demo** (fjalëkalimi `demo1234`, kodi i profesoreshës `PROF-2026`):

| Roli | Email |
|---|---|
| Admin | admin@uni-pr.edu |
| Profesoreshë | profesoresha@uni-pr.edu |
| Student | gjergj.cuni@uni-pr.edu |
| Student | jeta.krasniqi@uni-pr.edu |
| Student | armele.thaci@uni-pr.edu |

**PHP + MySQL** (lokalisht; për serverin shih [udhëzimet në fund](#-shqip-instalimi-në-uebfaqen-tuaj)): importoni `api/database.sql`, kopjoni `api/config.example.php` → `api/config.php`, pastaj `cd api && php -S 127.0.0.1:8080 router.php` dhe `VITE_BACKEND=php` te `.env.local`. Detajet janë te [`DEPLOY-PHP.md`](DEPLOY-PHP.md).

**Supabase:** ekzekutoni `supabase/schema.sql`, pastaj vendosni `VITE_SUPABASE_URL` dhe `VITE_SUPABASE_ANON_KEY`.

**Rifreskimi i sensorëve nga Excel:** `python scripts/generate-sensors.py`. Fotot: `python scripts/fetch-sensor-images.py`.

### 11. Skenari i demos

1. **Profesoresha** hyn në laptopin e laboratorit → **Numëruesi** → *Lidh lexuesin* → COM8.
2. Afron **kartën e bardhë**: iPad #1 → **DOLI 1**, karta bëhet portokalli "JASHTË".
3. Afron prapë kartën: iPad #1 → **HYRI 1**, kthehet në raftin B1.
4. **Studenti** (p.sh. Gjergj) hyn në telefon ose në laptop → **Merr pajisjen** → skanon **çelësin blu**: "E more Kit me 37 sensorë #1".
5. Te Numëruesi i profesoreshës, Kit #1 shfaqet menjëherë: "JASHTË · te Gjergj Çuni".
6. Në **hartën 3D**, kërkimi "KY-026" ndriçon kitet që e kanë sensorin. Faqja e kitit tregon 37 sensorët brenda.

### 12. Kufizimet dhe hapat e ardhshëm

- **Web Serial** punon vetëm në Chrome/Edge në kompjuter. **Web NFC** punon vetëm në Chrome për Android.
- UID-ja e një karte MIFARE Classic mund të kopjohet me karta speciale ("magic cards"). Sistemi identifikon pajisjen, por nuk e mbron nga falsifikimi.
- Në modalitetin demo/live, llogaritë ruhen lokalisht në çdo shfletues. Për përdorim real duhet PHP + MySQL ose Supabase.
- Relay-i `ntfy.sh` është publik dhe falas. Për përdorim real duhet një server i fakultetit.
- **Hapat e ardhshëm:** etiketa RFID për të gjitha 10 kitet dhe 15 iPad-ët; lexues RFID me Wi-Fi (ESP32), pa laptop; njoftime me email për vonesat.

### 13. Mjetet dhe falënderimet

- Falënderojmë **Prof. Ass. Krenare Nuqi-Pireva** për mentorimin dhe idenë e projektit.
- Gjatë zhvillimit, ekipi përdori edhe **Claude Code** (asistent programimi me AI) për pjesë të kodit, testimin në shfletues dhe dokumentimin. Këto commit-e janë të shënuara në historinë e Git-it. Hardware-in, lidhjet, testimin me RC522 dhe prezantimin i bëri ekipi.
- Fotot e sensorëve janë foto produkti nga interneti, me background-in e hequr. Foto e Arduino Uno: SparkFun Electronics, Wikimedia Commons, CC BY 2.0.

---

## 🇬🇧 English

### Contents

1. [Team](#1-team)
2. [What the project is](#2-what-the-project-is)
3. [The story: how we built it](#3-the-story-how-we-built-it)
4. [Features by role](#4-features-by-role)
5. [RFID: hardware, wiring and code](#5-rfid-hardware-wiring-and-code)
6. [How the Arduino talks to the website](#6-how-the-arduino-talks-to-the-website)
7. [How LabTrack works inside](#7-how-labtrack-works-inside)
8. [Problems we hit and how we solved them](#8-problems-we-hit-and-how-we-solved-them)
9. [Technical architecture](#9-technical-architecture)
10. [Getting started](#10-getting-started)
11. [Demo script](#11-demo-script)
12. [Limitations and next steps](#12-limitations-and-next-steps)
13. [Tools and acknowledgements](#13-tools-and-acknowledgements)
14. [**Guide for the professor: installing it on her website**](#-english-installing-it-on-your-website)

### 1. Team

| | |
|---|---|
| **Students** | Gjergj Çuni · Jeta Krasniqi · Armelë Thaçi |
| **Mentor** | Prof. Ass. Krenare Nuqi-Pireva |
| **Course** | IoT (Internet of Things) |
| **Institution** | University of Prishtina |
| **Time** | October – December 2026 |

### 2. What the project is

The project has two parts that live on the same website:

1. **Arduino Sensor Lab**: a learning library for the 37 sensors of the kit (KY-001 … KY-040). Every sensor has a photo, description, purpose, Arduino wiring, sample code and a wiring diagram. There is also a *Learn* section (IoT & Arduino), a quiz, flashcards, mini-projects and a **3D Arduino simulator** with step-by-step lessons.
2. **LabTrack**: the lab system. Every item (Sensor Kit, iPad, Arduino) carries an **RFID tag**. When the tag is scanned on the **RC522** reader wired to an **Arduino Uno**, the website instantly knows who took it, when, and when it came back. The professor sees it all live on the **Counter**, on the **3D cabinet map**, in the reports and in the audit.

**The problem it solves:** in the lab, equipment was lent by word of mouth or on paper, and nobody knew where a kit or an iPad was. With LabTrack, one scan is enough.

### 3. The story: how we built it

The story below follows the repository's commits.

**Phase 1 – Sensor library (25–26 October 2026)**
- We started from an Excel file (`37_Sensor_Kit_Arduino.xlsx`) with the data of the 37 sensors: name, category, description, purpose and Arduino wiring.
- `scripts/generate-sensors.py` turns the Excel into `src/data/sensors.json`, which the website reads.
- We downloaded the sensor photos with `scripts/fetch-sensor-images.py` and removed their backgrounds (`rembg` / u2net).
- We built the website with **React + Vite + TypeScript**: the library, search and filters, a page per sensor, *Learn*, quiz, flashcards, projects and *Creators*.

**Phase 2 – The LabTrack idea (30 November – 1 December)**
- We added LabTrack: the lab map, loans, overdue tracking and the cabinet audit, in Albanian and English.
- We added sign-in (Sign in / Sign up) and three roles: **student**, **professor** and **admin**. Each one gets its own UI.
- The backend became swappable: demo (in the browser), Supabase, or PHP + MySQL.

**Phase 3 – A backend for the faculty server (7–8 December)**
- We wrote a **PHP + MySQL** API (`api/`) and `npm run zip`, which builds a ZIP ready to upload to cPanel (see `DEPLOY-PHP.md`).
- We built the **3D cabinet** with Three.js: 2 doors (A left, B right), 3 shelves each, plus the workbench (W1) and the checkout desk (D1).
- We added the **"Show in cabinet"** button, which opens the 3D map focused on the item.
- We added the admin page: users, roles, passwords, settings and backup.

**Phase 4 – 3D simulator (21 December)**
- An Arduino simulator with 7 lessons: turn on an LED, blinking LED, LED + buzzer, button + LED, flame alarm, traffic light, and a free-build lab.

**Phase 5 – Real RFID (21–22 December)**
- We wrote the firmware `firmware/labtrack_reader/labtrack_reader.ino` and the step-by-step guide in the site (`/labtrack/setup`), with wiring diagrams (`docs/rfid/`).
- The website reads the Arduino straight from USB with **Web Serial** (Chrome/Edge). No extra program is needed.
- **Live mode**: scans are shared between devices through the free `ntfy.sh` relay. A scan on the lab laptop also shows up on the professor's computer.
- **Live counter**: big cards for the iPad and the Sensor Kit, showing how many times each went out and came back.
- The cabinet was reorganized: **10 Sensor Kits** behind door A, **15 iPads** behind door B. Each kit holds the 37 sensors.
- We tested it with the real hardware. Our two tags were linked to items:

| Tag | UID | Item |
|---|---|---|
| White card (MIFARE) | `EC F2 AE 89` | iPad #1 |
| Blue key fob | `83 10 B9 89` | 37 Sensor Kit #1 |

- During testing we fixed the real problems that came up (see [section 8](#8-problems-we-hit-and-how-we-solved-them)).

**Phase 6 – Students scan for themselves (22 December)**
- The **"Take an item"** page: a student takes or returns an item by scanning its card, on the lab reader or with their **phone's NFC**. The professor sees it at once on the Counter.

**Result:** the presentation to the professor was graded **10/10**.

### 4. Features by role

| Role | What they see and do |
|---|---|
| **Student** | **Take an item**: scans a card to take or return an item. Sees their own loans and due dates, sends loan requests, finds items on the map, and has the library, simulator and quiz. |
| **Professor** | **Live counter**, dashboard (new loans, requests), 3D/2D map, cabinet audit, reports with CSV export, QR labels, the RFID guide and the scan station. |
| **Admin** | Everything the professor has, plus managing users, roles, passwords and settings. |

**Main pages**

| URL | Page |
|---|---|
| `/` | Sign-in; after sign-in, the student page or a redirect to the dashboard |
| `/labtrack/take` | **Take an item** (student) |
| `/labtrack/counter` | **Live counter** (professor) |
| `/labtrack` · `/labtrack/map-2d` | 3D cabinet map · 2D map |
| `/labtrack/admin` | Professor dashboard |
| `/labtrack/audit` | Check one cabinet |
| `/labtrack/reports` | Statistics + CSV export |
| `/labtrack/labels` | QR labels for items and zones |
| `/labtrack/setup` | Step-by-step RFID guide |
| `/labtrack/item/:id` | One item's history (for kits: the 37 sensors inside) |
| `/sensors` · `/sensors/:slug` | Library · one sensor |
| `/learn` · `/learn/quiz` · `/learn/flashcards` | Learn · quiz · flashcards |
| `/projects` · `/simulator` | Mini-projects · 3D simulator |
| `/admin` | System admin page |

### 5. RFID: hardware, wiring and code

#### 5.1 Parts

| Qty | Part | Note |
|---|---|---|
| 1 | **Arduino Uno** (R3 or a CH340 clone) | The brain: reads the RC522 and sends the UID to the laptop |
| 1 | **USB A–B cable** | Must carry data, not only power |
| 1 | **RFID-RC522 module** (13.56 MHz, blue board) | The reader. Comes with a white card and a blue fob |
| 1+ | **13.56 MHz tags** (MIFARE Classic 1K or NTAG213/215) | One per item. For more items: paper NFC stickers |
| 7 | **Male–female jumper wires** | From the RC522 to the Arduino |
| 1 | **Breadboard** | The RC522 pins go in row A |
| 1 | **KY-012** buzzer (optional) | Beeps on a scan, alarms on overdue items |
| 1 | Red LED + 220 Ω resistor (optional) | Lights up with the alarm |
| 1 | Laptop with **Chrome or Edge** | Web Serial does not work in Firefox/Safari |

> ⚠️ **125 kHz** tags (EM4100, T5577), **UHF** clothing tags (860–960 MHz) and anti-theft (EAS) tags are **not read** by the RC522. Use **13.56 MHz / ISO14443A** tags.

#### 5.2 Wiring (RC522 → Arduino Uno)

The RC522 talks to the Arduino over **SPI**. The Uno's SPI pins are fixed: D11 (MOSI), D12 (MISO), D13 (SCK).

| RC522 pin | Breadboard | Arduino Uno | Wire colour (diagram) |
|---|---|---|---|
| SDA (SS) | C30 | **D10** | orange |
| SCK | C31 | **D13** | yellow |
| MOSI | C32 | **D11** | green |
| MISO | C33 | **D12** | blue |
| IRQ | C34 | — (not connected) | — |
| GND | C35 | **GND** | black |
| RST | C36 | **D9** | purple |
| 3.3V | C37 | **3.3V** ⚠️ **not 5V** | red |

Optional: KY-012 buzzer `S → D8`, `− → GND`. LED: `D7 → 220 Ω → anode (long leg)`, cathode → GND.
Diagrams: [step 1](docs/rfid/step1.png) · [step 2](docs/rfid/step2.png).

> ⚠️ The RC522 runs on **3.3 V**. Connecting it to 5V can damage it. Don't use the breadboard's +/− rails for it.

#### 5.3 Arduino code (firmware)

File: [`firmware/labtrack_reader/labtrack_reader.ino`](firmware/labtrack_reader/labtrack_reader.ino)

1. Arduino IDE 2.x → *Tools → Manage Libraries* → install **MFRC522** by *GithubCommunity* (1.4.x), not "MFRC522v2".
2. Board: **Arduino Uno**. Port: the one the Uno is on (for us **COM8**; the laptop also had another Arduino on COM3).
3. **Upload**. The Serial Monitor (9600 baud) should show:

```
READY LabTrack v2
RC522:OK 0x92
UID:ECF2AE89
```

**Protocol (Arduino ↔ website), 9600 baud, one line per message:**

| Direction | Line | Meaning |
|---|---|---|
| Arduino → web | `READY LabTrack v2` | The Arduino started or was reset |
| Arduino → web | `RC522:OK 0x92` | The RC522 answered (0x91, 0x92, 0x88 are normal) |
| Arduino → web | `RC522:NOT_FOUND 0x00` | The RC522 is not answering: check the wires |
| Arduino → web | `UID:ECF2AE89` | A card was held on the reader |
| Web → Arduino | `OK` | Short beep: the scan was accepted |
| Web → Arduino | `ALERT` | Three beeps + red LED: the item is overdue |
| Web → Arduino | `PING` / `TEST` | Check the sketch runs / re-check the RC522 |

The website also accepts the format of the common RC522 example sketches, such as `UID: EC F2 AE 89` or `Card UID: EC F2 AE 89`. That is how our first test sketch (`final.ino`) worked too.

### 6. How the Arduino talks to the website

```
 RFID card ──13.56 MHz──▶ RC522 ──SPI (D10–D13)──▶ Arduino Uno ──USB / Serial 9600──▶ Chrome (Web Serial)
                                                                                        │
                                                                  LabTrack website ◀────┘
                                                                        │
                                       ntfy.sh relay (live mode) ◀──────┴──▶ professor's laptop/phone
```

1. A student or the professor holds the card on the RC522.
2. The Arduino reads the UID over SPI and writes it to USB as a line of text (`UID:ECF2AE89`).
3. In Chrome/Edge, the **"Connect reader"** button opens the USB port with the **Web Serial API** (`navigator.serial`). The website reads the lines and finds the item with that UID.
4. The scan is saved as an event in the LabTrack log and shared with the other devices. The professor's Counter updates at once.
5. The website sends back `OK` (beep) or `ALERT` (overdue alarm) to the Arduino.

**With a phone (NFC):** on the *Take an item* page, **"Scan with phone"** uses **Web NFC** (`NDEFReader`), which only works in Chrome on Android. The phone reads the card's serial number (`ec:f2:ae:89`) and the website turns it into the same UID (`ECF2AE89`). iPhones don't allow NFC in the browser, and some phones can't read MIFARE Classic cards. For those, the lab reader remains.

**In practice:**
1. **Close the Serial Monitor** in the Arduino IDE (or the whole IDE). Only one program can use the COM port.
2. Open the website in **Chrome or Edge** → *Counter* (professor) or *Take an item* (student).
3. Pick the baud (9600 for our firmware) → **Connect reader** → choose the right port (e.g. COM8).
4. Hold the card on the reader. The **"What the Arduino is sending"** box on the Counter shows every line that arrives; known UIDs show in green.

### 7. How LabTrack works inside

- **The event log is the single source of truth.** Every action is an event: `zone_scan`, `loan_created`, `checkout_scan`, `return_scan`, `tag_assigned` and so on. Each item's state (where it is, who has it, whether it is overdue) is computed from this log (`src/lib/labtrack.ts`).
- **One scan out, the next scan back.** The first scan creates the loan and the item goes **OUT**. The next scan returns it, the item comes **IN** and is placed on its own shelf.
- **Students** can only write events in their own name: take or return an item they hold, or send a request. The rule is the same in every backend: `studentMayAppend` (demo/live), `student_may_append` (PHP) and the RLS policies (Supabase). If the item is with another student, the scan is refused.
- **A card held on the reader counts once.** The RC522 reports the same card several times. The website ignores the repeats until the card is taken away (1.5 s).
- **Place and borrower are two separate facts:** after a return, the item stays on the desk until it is scanned onto a shelf.
- **Overdue items:** when an overdue item is scanned, the website sends `ALERT` to the Arduino (buzzer + LED).
- **Live mode:** events are published to an `ntfy.sh` topic and every open device receives them at once. If the internet drops, events wait in an *outbox* and are sent later.

**Inventory** (`src/data/labtrack/equipment.ts`):

| Zone | Contents |
|---|---|
| A1 / A2 / A3 (left door) | 10 Sensor Kits (4 / 3 / 3), each with 37 sensors |
| B1 / B2 / B3 (right door) | 15 iPads (5 / 5 / 5) |
| W1 (workbench) | Arduino Uno #1 and #2 |
| D1 (checkout desk) | Items just returned |

### 8. Problems we hit and how we solved them

| Problem | Cause | Fix |
|---|---|---|
| Serial Monitor showed `Firmware Version: 0x0` and `Reconnecting...` | A loose wire between the RC522 and the Arduino (especially 3.3V, GND, SDA, MISO) | Wires seated firmly. The firmware re-checks the RC522 every 5 s and reports `RC522:NOT_FOUND` |
| The website was "connected" but the count stayed 0 | Our sketch printed `UID: EC F2 AE 89` (with spaces); the website expected `UID:ECF2AE89` | The website now accepts all common formats and every line ending (`\n`, `\r\n`, `\r`) |
| One scan counted several times | A card held on the reader is reported over and over | Repeats are ignored until the card is taken away |
| Red dot, "Connection failed" | COM8 was held by the Arduino IDE Serial Monitor | Close the Serial Monitor. The website now shows the cause and the steps |
| Two "Arduino UNO" in the list (COM3, COM8) | The laptop had two Arduinos plugged in | Pick the port the RC522 is wired to (COM8) |
| First idea: paper tags like the ones on clothes | Those are UHF or EAS, not 13.56 MHz, so the RC522 cannot read them | 13.56 MHz NFC stickers (NTAG213 / MIFARE 1K), just as cheap |
| A sketch may use another speed | The website's baud must match `Serial.begin(...)` | Baud selector on the Counter (9600 / 115200 / 57600) and a warning for garbled text |

### 9. Technical architecture

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| 3D | Three.js (3D cabinet, simulator) |
| Hardware ↔ web | Web Serial API (USB), Web NFC (Android) |
| QR | `qrcode` (labels), `jsqr` (camera scanning) |
| Backend (picked with `VITE_BACKEND`) | `demo` (localStorage), `live` (ntfy.sh, on Vercel), `php` (PHP 8.1 + MySQL), `supabase` (Postgres + RLS) |
| Firmware | Arduino C++ + the MFRC522 library |
| Hosting | Vercel (public demo) or a ZIP for cPanel (PHP) |

The folder structure is in the [Albanian section](#9-arkitektura-teknike).

### 10. Getting started

```bash
npm install
npm run dev          # http://localhost:5173 (demo mode)
npm run build        # production build
npm run zip          # ZIP with React + the PHP API for the faculty server (see the guide at the end)
```

**Demo accounts** (password `demo1234`, professor code `PROF-2026`): `admin@uni-pr.edu`, `profesoresha@uni-pr.edu`, and the students `gjergj.cuni@uni-pr.edu`, `jeta.krasniqi@uni-pr.edu`, `armele.thaci@uni-pr.edu`.

**PHP + MySQL** (locally; for a server see [the guide at the end](#-english-installing-it-on-your-website)): import `api/database.sql`, copy `api/config.example.php` → `api/config.php`, then `cd api && php -S 127.0.0.1:8080 router.php` and set `VITE_BACKEND=php` in `.env.local`. Details are in [`DEPLOY-PHP.md`](DEPLOY-PHP.md).

**Supabase:** run `supabase/schema.sql`, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

**Refreshing the sensors from Excel:** `python scripts/generate-sensors.py`. Photos: `python scripts/fetch-sensor-images.py`.

### 11. Demo script

1. The **professor** signs in on the lab laptop → **Counter** → *Connect reader* → COM8.
2. Hold the **white card**: iPad #1 → **OUT 1**, and the card turns orange, "OUT".
3. Hold it again: iPad #1 → **IN 1**, back on shelf B1.
4. A **student** (e.g. Gjergj) signs in on a phone or the laptop → **Take an item** → scans the **blue fob**: "You took 37 Sensor Kit #1".
5. On the professor's Counter, Kit #1 shows up at once: "OUT · with Gjergj Çuni".
6. On the **3D map**, searching "KY-026" lights up the kits that hold that sensor. The kit's page lists the 37 sensors inside.

### 12. Limitations and next steps

- **Web Serial** only works in Chrome/Edge on a computer. **Web NFC** only works in Chrome on Android.
- A MIFARE Classic UID can be copied with special "magic" cards. The system identifies items but does not protect against forgery.
- In demo/live mode, accounts are stored locally in each browser. Real use needs PHP + MySQL or Supabase.
- The `ntfy.sh` relay is public and free. Real use needs a faculty server.
- **Next steps:** RFID tags on all 10 kits and 15 iPads; a Wi-Fi RFID reader (ESP32) with no laptop; email reminders for overdue items.

### 13. Tools and acknowledgements

- Thanks to **Prof. Ass. Krenare Nuqi-Pireva** for mentoring us and for the idea of the project.
- During development the team also used **Claude Code** (an AI coding assistant) for parts of the code, browser testing and documentation. Those commits are marked in the Git history. The team did the hardware, the wiring, the testing with the RC522 and the presentation.
- The sensor photos are product photos from the internet with their backgrounds removed. Arduino Uno photo: SparkFun Electronics, Wikimedia Commons, CC BY 2.0.

---

## 🎓 Udhëzime për profesoreshën · Guide for the professor

**[🇦🇱 Shqip](#-shqip-instalimi-në-uebfaqen-tuaj) · [🇬🇧 English](#-english-installing-it-on-your-website)**

### 🇦🇱 Shqip: instalimi në uebfaqen tuaj

E nderuar profesoreshë, ky udhëzues tregon si ta shkarkoni krejt projektin dhe si ta vendosni brenda uebfaqes suaj (cPanel), që studentët ta përdorin aty. Uebfaqja dhe API-ja punojnë bashkë me databazën tuaj **MySQL**: llogaritë, huazimet dhe skanimet ruhen te serveri juaj dhe shihen nga çdo kompjuter dhe telefon.

#### A. Çka duhet

| Duhet | Shënim |
|---|---|
| Hosting me **cPanel** | File Manager, MySQL Databases dhe phpMyAdmin |
| **PHP 8.1** ose më i ri, me `pdo_mysql` | cPanel → *Select PHP Version* / *MultiPHP Manager* |
| **MySQL** ose MariaDB | Një databazë e re, vetëm për këtë projekt |
| **HTTPS** (certifikatë SSL) | **E domosdoshme për lexuesin RFID**: Chrome e lejon Web Serial dhe Web NFC vetëm në `https://`. cPanel e jep falas me *SSL/TLS Status → Run AutoSSL* |
| Rreth **25 MB** hapësirë | ZIP-i ka 7 MB |

#### B. Zgjidhni ku do të jetë

I njëjti ZIP punon në të dyja mënyrat, pa ndryshuar asnjë rresht kodi:

| Mënyra | Adresa | Kur |
|---|---|---|
| **1. Nën-dosje** | `https://uebfaqja-juaj.edu/arduino-sensor-lab` | Më e thjeshta: është pjesë e uebfaqes suaj ekzistuese |
| **2. Subdomain** | `https://lab.uebfaqja-juaj.edu` | Nëse doni adresë më vete |

> ⚠️ **Mos e nxirrni ZIP-in drejt e në `public_html`**, pa dosje. Përndryshe `index.php` dhe `.htaccess` të projektit zëvendësojnë ato të uebfaqes suaj. ZIP-i e krijon vetë dosjen `arduino-sensor-lab/`.

#### C. Shkarkimi: dy rrugë

**Rruga 1 (rekomandohet): ZIP-i i gatshëm, pa asnjë program**

1. Shkarkoni: **[arduino-sensor-lab-php.zip](https://github.com/gjergjquni/arduino-sensor-lab/raw/main/download/arduino-sensor-lab-php.zip)**
   (ose në GitHub: dosja `download/` → `arduino-sensor-lab-php.zip` → butoni **Download raw file**).
2. Vazhdoni te [hapi D](#d-ngarkimi-në-cpanel).

> ℹ️ Butoni i gjelbër **Code → Download ZIP** në GitHub shkarkon **kodin burimor**, jo uebfaqen e gatshme. Mos e ngarkoni atë në server. Përdorni `arduino-sensor-lab-php.zip` nga dosja `download/`, ose ndërtojeni vetë me Rrugën 2.

**Rruga 2: klononi repository-n dhe ndërtojeni vetë** (për kodin e plotë, ose për të ndryshuar diçka)

Duhen [Git](https://git-scm.com/downloads) dhe [Node.js 22 LTS](https://nodejs.org/). Në terminal (Windows: *PowerShell*):

```bash
git clone https://github.com/gjergjquni/arduino-sensor-lab.git
cd arduino-sensor-lab
npm install
npm run zip
```

Pas `npm run zip`, në dosjen e projektit krijohet **`arduino-sensor-lab-php.zip`**, i njëjtë me atë të Rrugës 1. Vazhdoni te hapi D.

Për ta parë më parë në kompjuterin tuaj, pa server: `npm run dev` → <http://localhost:5173> (modaliteti demo, të dhënat ruhen vetëm në shfletues).

#### D. Ngarkimi në cPanel

1. Hyni në **cPanel** → **File Manager** → hapni **`public_html`**.
2. **Upload** → zgjidhni `arduino-sensor-lab-php.zip` → prisni 100%.
3. Klikoni me të djathtën mbi ZIP-in → **Extract** → **Extract Files**. Krijohet dosja **`public_html/arduino-sensor-lab`**.
4. Fshini ZIP-in nga serveri, sepse nuk duhet më.
5. *(Opsionale)* Klikoni me të djathtën mbi dosjen → **Rename**, p.sh. `lab-arduino`. Adresa bëhet `…/lab-arduino` dhe gjithçka përshtatet vetë.
6. *(Vetëm për subdomain)* cPanel → **Domains** (ose *Subdomains*) → **Create A New Domain** → `lab.uebfaqja-juaj.edu` → hiqni shenjën nga *Share document root* → **Document Root**: `public_html/arduino-sensor-lab` → **Submit**.

> Skedarët `.htaccess` janë të fshehur. Për t'i parë: File Manager → **Settings** (lart djathtas) → **Show Hidden Files (dotfiles)**. Duhet të ketë një `.htaccess` në dosjen kryesore dhe një në `api/`.

#### E. Databaza

1. cPanel → **MySQL® Database Wizard**.
2. **Hapi 1:** emri i databazës, p.sh. `labtrack`. cPanel shton para prefiksin tuaj, p.sh. **`cpuser_labtrack`**. Shënojeni emrin e plotë.
3. **Hapi 2:** përdoruesi, p.sh. `lab`, plus një fjalëkalim i fortë (*Password Generator*). Shënoni emrin e plotë (**`cpuser_lab`**) dhe fjalëkalimin.
4. **Hapi 3:** shënoni **ALL PRIVILEGES** → **Next Step**.
5. cPanel → **phpMyAdmin** → në të majtë klikoni databazën `cpuser_labtrack` → **Import** → **Choose File** → zgjidhni **`api/database.sql`** nga ZIP-i (e keni edhe në kompjuter, ose shkarkojeni nga File Manager) → **Import**.
6. Duhet të dalin 3 tabela: `app_settings`, `profiles`, `lab_events`.

#### F. Lidhja me databazën: `api/config.php`

File Manager → `public_html/arduino-sensor-lab/api/config.php` → klik me të djathtën → **Edit**. Ndryshoni **vetëm këto tre rreshta**, me emrat e plotë nga hapi E:

```php
'db_name' => 'cpuser_labtrack',
'db_user' => 'cpuser_lab',
'db_pass' => 'fjalekalimi-qe-e-zgjodhet',
```

`db_host` mbetet `localhost`. **`app_url` dhe `api_base` lërini bosh (`''`)**: uebfaqja e gjen vetë në cilën dosje ose subdomain është. **Save Changes**.

> 🔒 `config.php` dhe `database.sql` janë të mbrojtur: shfletuesi merr *403 Forbidden* nëse dikush provon t'i hapë.

#### G. Kontrolli

| Hapni | Duhet të shihni |
|---|---|
| `https://uebfaqja-juaj.edu/arduino-sensor-lab/api/` | `{"ok":true,"name":"LabTrack PHP API","mode":"php"}` |
| `https://uebfaqja-juaj.edu/arduino-sensor-lab/` | Faqja e hyrjes së Arduino Sensor Lab |

#### H. Hyrja e parë dhe siguria (e rëndësishme)

1. Hyni me **`admin@uni-pr.edu`** / **`demo1234`**.
2. Menuja → **Admin** → ndryshoni **fjalëkalimin e adminit** dhe **kodin e profesorit** (`PROF-2026`, kodi që kërkohet kur dikush regjistrohet si profesor).
3. Ndryshoni fjalëkalimin e **`profesoresha@uni-pr.edu`**, ose krijoni llogarinë tuaj dhe jepini rolin *profesor* ose *admin*.
4. Llogaritë e studentëve demo (Gjergj, Jeta, Armelë, me `demo1234`) mund t'i fshini ose t'u ndryshoni fjalëkalimin.
5. *(Opsionale)* Te Admin vendosni domenin e lejuar të email-it, p.sh. `uni-pr.edu` ose `student.uni-pr.edu`, që të regjistrohen vetëm studentët e universitetit.

Studentët regjistrohen vetë te faqja e hyrjes (*Regjistrohu*).

#### I. Lidhja nga uebfaqja juaj

Shtoni në menunë ose në një faqe të uebfaqes suaj një link ose buton te `https://uebfaqja-juaj.edu/arduino-sensor-lab/`, p.sh. *"Arduino Sensor Lab & LabTrack"*.

> ℹ️ Përdorni **link**, jo `<iframe>`. Brenda një iframe, Chrome e bllokon lidhjen me lexuesin USB, përveç nëse iframe-i ka `allow="serial"`.

#### J. Lexuesi RFID në laborator

1. Laptopi i laboratorit: **Chrome** ose **Edge**.
2. Ngarkoni një herë firmware-in në Arduino ([seksioni 5.3](#53-kodi-në-arduino-firmware)). Lidhjet janë te [seksioni 5.2](#52-lidhjet-rc522--arduino-uno).
3. Hapni uebfaqen në `https://…` → hyni si profesoreshë → **Numëruesi** → **Lidh lexuesin** → zgjidhni portin e Arduino-s (p.sh. COM8).
4. Studentët: **Merr pajisjen** → skanojnë kartën në lexues, ose me telefon Android (Chrome, NFC).

#### K. Përditësimi në një version të ri

1. Shkarkoni ZIP-in e ri (Rruga 1 ose 2).
2. **Ruani një kopje të `api/config.php`** (File Manager → klik me të djathtën → *Download*).
3. Ngarkoni dhe nxirrni ZIP-in e ri në të njëjtin vend (*Extract* e mbishkruan dosjen).
4. Kthejeni `api/config.php` tuaj në vend. **Databaza nuk preket**: llogaritë dhe historiku mbeten.

#### L. Nëse diçka nuk punon

| Çka shihni | Shkaku | Zgjidhja |
|---|---|---|
| `Not Found` kur rifreskoni një faqe (p.sh. `/labtrack`) | Mungon `.htaccess` ose `mod_rewrite` është i ndalur | Shfaqni skedarët e fshehur (hapi D) dhe kontrolloni të dy `.htaccess`; pyetni hostingun për `mod_rewrite` / `AllowOverride All` |
| `/api/` tregon `not_configured` | Mungon `api/config.php` | Kopjoni `config.example.php` si `config.php` dhe plotësojeni (hapi F) |
| `/api/` tregon `db_unavailable` | Emri, përdoruesi ose fjalëkalimi i databazës nuk është i saktë | Përdorni emrat e plotë me prefiks (`cpuser_…`) dhe kontrolloni ALL PRIVILEGES |
| Hyrja jep gabim pas importit | `database.sql` nuk u importua në databazën e saktë | phpMyAdmin → zgjidhni databazën në të majtë, pastaj Import |
| Faqe e bardhë ose *500* | PHP më i vjetër se 8.1 | cPanel → *MultiPHP Manager* → PHP 8.1+ për domenin |
| Butoni **Lidh lexuesin** mungon ose nuk punon | Faqja është në `http://`, ose shfletuesi nuk është Chrome/Edge | Aktivizoni SSL (AutoSSL) dhe hapeni me `https://` |
| Fotot ose dizajni nuk ngarkohen | ZIP-i u nxor pa dosjen ose pjesërisht | Fshini dosjen dhe nxirreni ZIP-in sërish (hapi D) |

Për pyetje: Gjergj Çuni, Jeta Krasniqi, Armelë Thaçi.

---

### 🇬🇧 English: installing it on your website

Dear Professor, this guide shows how to download the whole project and put it inside your website (cPanel), so students can use it there. The website and its API work together with your **MySQL** database: accounts, loans and scans are stored on your server and seen from every computer and phone.

#### A. What you need

| Need | Note |
|---|---|
| **cPanel** hosting | File Manager, MySQL Databases and phpMyAdmin |
| **PHP 8.1** or newer, with `pdo_mysql` | cPanel → *Select PHP Version* / *MultiPHP Manager* |
| **MySQL** or MariaDB | One new database, only for this project |
| **HTTPS** (SSL certificate) | **Required for the RFID reader**: Chrome only allows Web Serial and Web NFC on `https://`. cPanel gives it for free with *SSL/TLS Status → Run AutoSSL* |
| About **25 MB** of space | The ZIP is 7 MB |

#### B. Choose where it goes

The same ZIP works both ways, without changing a line of code:

| Option | Address | When |
|---|---|---|
| **1. Subfolder** | `https://your-site.edu/arduino-sensor-lab` | Simplest: it becomes part of your existing website |
| **2. Subdomain** | `https://lab.your-site.edu` | If you want an address of its own |

> ⚠️ **Do not extract the ZIP straight into `public_html`** without its folder, or the project's `index.php` and `.htaccess` will replace your website's. The ZIP creates the `arduino-sensor-lab/` folder itself.

#### C. Download: two ways

**Way 1 (recommended): the ready ZIP, no programs needed**

1. Download: **[arduino-sensor-lab-php.zip](https://github.com/gjergjquni/arduino-sensor-lab/raw/main/download/arduino-sensor-lab-php.zip)**
   (or on GitHub: the `download/` folder → `arduino-sensor-lab-php.zip` → the **Download raw file** button).
2. Go on to [step D](#d-upload-to-cpanel).

> ℹ️ GitHub's green **Code → Download ZIP** button downloads the **source code**, not the ready website. Don't upload that to the server. Use `arduino-sensor-lab-php.zip` from the `download/` folder, or build it yourself with Way 2.

**Way 2: clone the repository and build it yourself** (for the full code, or to change something)

You need [Git](https://git-scm.com/downloads) and [Node.js 22 LTS](https://nodejs.org/). In a terminal (Windows: *PowerShell*):

```bash
git clone https://github.com/gjergjquni/arduino-sensor-lab.git
cd arduino-sensor-lab
npm install
npm run zip
```

`npm run zip` creates **`arduino-sensor-lab-php.zip`** in the project folder, the same as in Way 1. Go on to step D.

To try it on your own computer first, without a server: `npm run dev` → <http://localhost:5173> (demo mode, data stays in the browser).

#### D. Upload to cPanel

1. Sign in to **cPanel** → **File Manager** → open **`public_html`**.
2. **Upload** → choose `arduino-sensor-lab-php.zip` → wait for 100%.
3. Right-click the ZIP → **Extract** → **Extract Files**. This creates **`public_html/arduino-sensor-lab`**.
4. Delete the ZIP from the server; it is no longer needed.
5. *(Optional)* Right-click the folder → **Rename**, e.g. `arduino-lab`. The address becomes `…/arduino-lab` and everything adapts by itself.
6. *(Subdomain only)* cPanel → **Domains** (or *Subdomains*) → **Create A New Domain** → `lab.your-site.edu` → untick *Share document root* → **Document Root**: `public_html/arduino-sensor-lab` → **Submit**.

> `.htaccess` files are hidden. To see them: File Manager → **Settings** (top right) → **Show Hidden Files (dotfiles)**. There must be one `.htaccess` in the main folder and one in `api/`.

#### E. Database

1. cPanel → **MySQL® Database Wizard**.
2. **Step 1:** the database name, e.g. `labtrack`. cPanel adds your prefix in front, e.g. **`cpuser_labtrack`**. Write down the full name.
3. **Step 2:** a user, e.g. `lab`, with a strong password (*Password Generator*). Write down the full name (**`cpuser_lab`**) and the password.
4. **Step 3:** tick **ALL PRIVILEGES** → **Next Step**.
5. cPanel → **phpMyAdmin** → click the database `cpuser_labtrack` on the left → **Import** → **Choose File** → pick **`api/database.sql`** from the ZIP (you have it on your computer, or download it from File Manager) → **Import**.
6. You should see 3 tables: `app_settings`, `profiles`, `lab_events`.

#### F. Connect to the database: `api/config.php`

File Manager → `public_html/arduino-sensor-lab/api/config.php` → right-click → **Edit**. Change **only these three lines**, with the full names from step E:

```php
'db_name' => 'cpuser_labtrack',
'db_user' => 'cpuser_lab',
'db_pass' => 'the-password-you-chose',
```

`db_host` stays `localhost`. **Leave `app_url` and `api_base` empty (`''`)**: the website works out by itself which folder or subdomain it is in. **Save Changes**.

> 🔒 `config.php` and `database.sql` are protected: a browser gets *403 Forbidden* if anyone tries to open them.

#### G. Check it

| Open | You should see |
|---|---|
| `https://your-site.edu/arduino-sensor-lab/api/` | `{"ok":true,"name":"LabTrack PHP API","mode":"php"}` |
| `https://your-site.edu/arduino-sensor-lab/` | The Arduino Sensor Lab sign-in page |

#### H. First sign-in and security (important)

1. Sign in with **`admin@uni-pr.edu`** / **`demo1234`**.
2. Menu → **Admin** → change the **admin password** and the **professor code** (`PROF-2026`, the code asked for when someone signs up as a professor).
3. Change the password of **`profesoresha@uni-pr.edu`**, or create your own account and give it the *professor* or *admin* role.
4. You can delete the demo student accounts (Gjergj, Jeta, Armelë, with `demo1234`) or change their passwords.
5. *(Optional)* In Admin, set the allowed email domain, e.g. `uni-pr.edu` or `student.uni-pr.edu`, so only university students can sign up.

Students sign up by themselves on the sign-in page (*Sign up*).

#### I. Linking from your website

Add a link or a button in your website's menu or on one of its pages to `https://your-site.edu/arduino-sensor-lab/`, e.g. *"Arduino Sensor Lab & LabTrack"*.

> ℹ️ Use a **link**, not an `<iframe>`. Inside an iframe, Chrome blocks the connection to the USB reader unless the iframe has `allow="serial"`.

#### J. The RFID reader in the lab

1. The lab laptop: **Chrome** or **Edge**.
2. Upload the firmware to the Arduino once ([section 5.3](#53-arduino-code-firmware)). The wiring is in [section 5.2](#52-wiring-rc522--arduino-uno).
3. Open the website on `https://…` → sign in as professor → **Counter** → **Connect reader** → choose the Arduino's port (e.g. COM8).
4. Students: **Take an item** → scan the card on the reader, or with an Android phone (Chrome, NFC).

#### K. Updating to a new version

1. Download the new ZIP (Way 1 or 2).
2. **Keep a copy of `api/config.php`** (File Manager → right-click → *Download*).
3. Upload and extract the new ZIP in the same place (*Extract* overwrites the folder).
4. Put your `api/config.php` back. **The database is not touched**: accounts and history stay.

#### L. If something doesn't work

| What you see | Cause | Fix |
|---|---|---|
| `Not Found` when you reload a page (e.g. `/labtrack`) | `.htaccess` is missing or `mod_rewrite` is off | Show hidden files (step D) and check both `.htaccess` files; ask the host for `mod_rewrite` / `AllowOverride All` |
| `/api/` shows `not_configured` | `api/config.php` is missing | Copy `config.example.php` to `config.php` and fill it in (step F) |
| `/api/` shows `db_unavailable` | The database name, user or password is wrong | Use the full names with the prefix (`cpuser_…`) and check ALL PRIVILEGES |
| Sign-in fails after the import | `database.sql` was not imported into the right database | phpMyAdmin → pick the database on the left first, then Import |
| White page or *500* | PHP older than 8.1 | cPanel → *MultiPHP Manager* → PHP 8.1+ for the domain |
| **Connect reader** is missing or does nothing | The page is on `http://`, or the browser is not Chrome/Edge | Turn on SSL (AutoSSL) and open it with `https://` |
| Photos or the design don't load | The ZIP was extracted without its folder, or only partly | Delete the folder and extract the ZIP again (step D) |

Questions: Gjergj Çuni, Jeta Krasniqi, Armelë Thaçi.
