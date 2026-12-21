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

Pa MySQL, aplikacioni niset në **demo mode** (të dhënat në shfletues).

### Backend PHP + MySQL (për ZIP / profesoreshën)

```bash
# 1) Krijo databazën dhe importo api/database.sql (XAMPP/phpMyAdmin)
# 2) Kopjo api/config.example.php → api/config.php dhe plotëso kredencialet
# 3) Në një terminal (nga dosja api/):
cd api
php -S 127.0.0.1:8080 router.php

# 4) Në terminal tjetër:
#    krijo .env.local me:  VITE_BACKEND=php
npm run dev
```

Për paketën që i dërgohet profesoreshës:

```bash
npm run zip
```

Krijon `arduino-sensor-lab-php.zip` me React e ndërtuar + `api/` + `INSTALLO.md`.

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

- `/` - hyrja / regjistrimi (logo UP + Sign in / Sign up + Google)
- `/` (pas hyrjes) - studenti: huazimet e mia + kërkesa; profesoresha ridrejtohet te paneli
- `/sensors` - biblioteka + kërkim/filtra
- `/sensors/:slug` - detaje sensori
- `/learn` - IoT & Arduino
- `/learn/quiz` & `/learn/flashcards` - vlerësim interaktiv
- `/projects` - mini-projekte të sugjeruara
- `/labtrack` - harta e laboratorit (LabTrack)
- `/labtrack/admin` - paneli i profesoreshës
- `/labtrack/audit` - kontrolli i një kabineti
- `/labtrack/reports` - statistika + eksport CSV
- `/labtrack/labels` - etiketa QR për pajisje/zona
- `/labtrack/item/:id` - historiku i një pajisjeje

## Llogaritë (student / profesoreshë)

Pa Supabase, aplikacioni niset në **demo mode**: llogaritë dhe të dhënat mbeten në këtë shfletues.

Llogaritë demo (fjalëkalimi `demo1234`, kodi i profesoreshës `PROF-2026`):

| Roli | Emri | Email |
|---|---|---|
| Admin | Admin Sistemi | admin@uni-pr.edu |
| Profesoreshë | Profesoresha Demo | profesoresha@uni-pr.edu |
| Student | Jeta Krasniqi | jeta.krasniqi@uni-pr.edu |
| Student | Armelë Thaçi | armele.thaci@uni-pr.edu |
| Student | Gjergj Çuni | gjergj.cuni@uni-pr.edu |

Butoni **Vazhdo me Google** është gati. Kur të lidhet Google në Supabase, mund të kufizohet te domeni `.edu` me `VITE_ALLOWED_EMAIL_DOMAIN` (dhe `allowed_email_domain` në databazë).

## LabTrack (Projekti IoT · RFID)

Sistemi për menaxhimin, gjurmimin dhe huazimin e pajisjeve të laboratorit përmes RFID. Ndërfaqja ka gjuhë shqip dhe anglisht (ndërruesi SQ / EN).

- **Regjistri i skanimeve** është burimi i vetëm i të dhënave. Vendi i fundit, huazuesi dhe vonesat llogariten nga ai (`src/lib/labtrack.ts`).
- **Vendi** dhe **huazuesi** janë dy fakte të ndara: pas kthimit, pajisja mbetet "te tavolina" derisa të skanohet në një zonë.
- **Studenti** sheh vetëm UI-n e vet (huazimet + kërkesat). **Profesoresha** sheh panelin, auditin, raportet dhe stacionin RFID.
- Kur skanohet një pajisje e vonuar, uebi i dërgon Arduino-s komandën `ALERT` (buzzer + LED i kuq).

### Supabase (databaza e përbashkët)

1. Krijoni një projekt në [supabase.com](https://supabase.com).
2. Në SQL Editor ekzekutoni `supabase/schema.sql`.
3. Në `app_settings` ndryshoni `professor_code` dhe opsionalisht `allowed_email_domain` (p.sh. `uni-pr.edu`).
4. Authentication → Providers → aktivizoni **Email** dhe **Google**.
5. Kopjoni URL dhe anon key te `.env.local` (shih `.env.example`) dhe te Vercel → Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - opsionale: `VITE_ALLOWED_EMAIL_DOMAIN=uni-pr.edu`
6. Redeploy. Pa këto çelësa, faqja mbetet në demo mode.

### Placeholder-at që duhen zëvendësuar

| Çka | Ku |
|---|---|
| Fotoja e murit | Vendoseni në `public/labtrack/` dhe vendosni `WALL_PHOTO_URL` te `src/data/labtrack/zones.ts`, pastaj rregulloni pozicionet e zonave |
| Inventari | `src/data/labtrack/equipment.ts` (`placeholder: true` për pajisjet e pakonfirmuara) |
| ID-të e etiketave (`PH-…`) | Skanoni etiketën reale, pastaj "Lidh" te inventari në panel |
| Llogaritë reale | Regjistrohuni nga landing-u, ose lidhni Supabase + Google |

### Lexuesi RFID (Arduino Uno + RC522)

1. Lidhni RC522 sipas komenteve në `firmware/labtrack_reader/labtrack_reader.ino` (rryma nga **3.3V**, jo 5V).
2. Opsionale: KY-012 buzzer në D8, LED i kuq në D7.
3. Instaloni librarinë **MFRC522** nga Library Manager dhe ngarkoni sketch-in.
4. Mbyllni Serial Monitor, hapni LabTrack në **Chrome ose Edge** dhe shtypni "Lidh lexuesin".

**Udhëzuesi hap pas hapi:** si profesoreshë hapni **RFID** në menu (`/labtrack/setup`). Faqja ju çon në 11 hapa: nga pjesët dhe lidhjet deri te një huazim i plotë me një pajisje. Hapat me ⚡ shënohen vetë kur faqja sheh lexuesin, kartat dhe skanimet. Versioni me tekst: [`docs/RFID-SETUP.md`](docs/RFID-SETUP.md).

Protokolli serial (9600 baud): Arduino dërgon `READY LabTrack v2`, `RC522:OK 0x92` / `RC522:NOT_FOUND`, `UID:XXXXXXXX`, `PONG`; faqja dërgon `OK`, `ALERT`, `PING`, `TEST`.

Pa lexues, përdorni **Simulimin** ose kamerën QR. Sketch-i nuk është testuar ende në hardware.
