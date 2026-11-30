# Arduino Sensor Lab

Uebfaqe edukative për **Arduino 37 Sensor Kit** - e ndërtuar me React, Vite dhe TypeScript.

Të dhënat e 37 sensorëve (emri, kategoria, përshkrimi, qëllimi, lidhja me Arduino) janë nxjerrë nga `37_Sensor_Kit_Arduino.xlsx`. Shembujt e kodit, projektet dhe quiz-et janë materiale shtesë edukative dhe janë të etiketuara si të tilla.

## Nisja lokale

```bash
cd arduino-sensor-lab
npm install
npm run dev
```

Hapni URL-në që shfaq Vite (zakonisht `http://localhost:5173`).

## Skripte

| Komanda        | Përshkrimi              |
|----------------|-------------------------|
| `npm run dev`  | Server zhvillimi         |
| `npm run build`| Build prodhimi          |
| `npm run preview` | Parapamje e build-it |

## Rifreskimi i të dhënave nga Excel

1. Eksportoni përsëri JSON nga Excel (ose rivendosni `src/data/sensors-raw.json`).
2. Ekzekutoni:

```bash
python scripts/generate-sensors.py
```

## Fotot e sensorëve

Fotot në `public/sensors/*.png` janë shkarkuar nga interneti (foto produkti KY) dhe u është hequr background-i (`rembg` / u2net).

```bash
python scripts/fetch-sensor-images.py
# opsionale: ripërtëritje për foto të gabuara
python scripts/refetch-bad-images.py
```

## Struktura

- `src/data/` - sensorë, projekte, quiz, learn
- `src/pages/` - faqet e aplikacionit
- `src/components/` - UI i ripërdorshëm
- `src/hooks/useProgress.ts` - progresi në `localStorage`

## Faqet

- `/` - landing
- `/sensors` - biblioteka + kërkim/filtra
- `/sensors/:slug` - detaje sensori
- `/learn` - IoT & Arduino
- `/learn/quiz` & `/learn/flashcards` - vlerësim interaktiv
- `/projects` - mini-projekte të sugjeruara
- `/labtrack` - harta e laboratorit (LabTrack)
- `/labtrack/admin` - paneli i profesoreshës
- `/labtrack/audit` - kontrolli i një kabineti
- `/labtrack/item/:id` - historiku i një pajisjeje

## LabTrack (Projekti IoT · RFID)

Sistemi për menaxhimin, gjurmimin dhe huazimin e pajisjeve të laboratorit përmes RFID. Ndërfaqja ka gjuhë shqip dhe anglisht (ndërruesi SQ / EN).

- **Regjistri i skanimeve** është burimi i vetëm i të dhënave (`localStorage`, çelësi `asl-labtrack-v1`). Vendi i fundit, huazuesi dhe vonesat llogariten nga ai (`src/lib/labtrack.ts`).
- **Vendi** dhe **huazuesi** janë dy fakte të ndara: pas kthimit, pajisja mbetet "te tavolina" derisa të skanohet në një zonë.
- **Rifillo demon** kthen të dhënat fillestare, me një huazim aktiv dhe një të vonuar.

### Placeholder-at që duhen zëvendësuar

| Çka | Ku |
|---|---|
| Fotoja e murit | Vendoseni në `public/labtrack/` dhe vendosni `WALL_PHOTO_URL` te `src/data/labtrack/zones.ts`, pastaj rregulloni pozicionet e zonave |
| Inventari | `src/data/labtrack/equipment.ts` (`placeholder: true` për pajisjet e pakonfirmuara) |
| ID-të e etiketave (`PH-…`) | Skanoni etiketën reale, pastaj "Lidh" te inventari në panel |
| Studentët dhe profesoresha | `src/data/labtrack/people.ts` |

### Lexuesi RFID (Arduino Uno + RC522)

1. Lidhni RC522 sipas komenteve në `firmware/labtrack_reader/labtrack_reader.ino` (rryma nga **3.3V**, jo 5V).
2. Instaloni librarinë **MFRC522** nga Library Manager dhe ngarkoni sketch-in.
3. Mbyllni Serial Monitor, hapni LabTrack në **Chrome ose Edge** dhe shtypni "Lidh lexuesin".

Pa lexues, përdorni **Simulimin** në panelin e skanimit. Sketch-i nuk është testuar ende në hardware.
