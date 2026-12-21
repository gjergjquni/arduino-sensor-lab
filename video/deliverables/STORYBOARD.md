# Lab STEAM 302: From Physical to Digital

**Storyboard and scene list.** Final cut: 6:00 (360 s), 1920×1080, 30 fps, 16:9.

The video has 12 scenes of exactly 30 s each. Every narrator opens 4 scenes, so each one has 2:00 of screen time.
Narration starts 1 s into each scene and always ends before the scene does.
Subtitles: `Lab_STEAM_302_Arduino_Sensor_Lab.en.srt`. They are timed from the ElevenLabs character timestamps, except scene 6, which is timed from the length of its audio.

| # | Time | Narrator (voice) | Theme | Visuals | On-screen labels | Source |
|---|---|---|---|---|---|---|
| 1 | 00:00–00:30 | Gjergj Çuni (Will) | The problem | 3D model of the lab cabinet (door A has 10 kits on A1–A3, door B has 15 iPads on B1–B3). The doors open and three questions appear. The scene cuts to the app's real 3D cabinet, then the title card. | ITS DIGITAL COUNTERPART | 3D render + footage `map3d-open` |
| 2 | 00:30–01:00 | Jeta Krasniqi (Sarah) | The integrated solution | Sign-in page, then two "pillars": LEARN (sensor library) ⇄ MANAGE (professor dashboard) | ARDUINO SENSOR LAB · ONE PLATFORM | footage `landing`, `sensors-library`, `dashboard` |
| 3 | 01:00–01:30 | Armelë Thaçi (Alice) | Learning through exploration | Scroll through the 37-module library, then the KY-026 detail page with callouts. A 2×2 grid follows: learn, quiz, flashcards, mini-projects. | 37 SENSOR MODULES | footage |
| 4 | 01:30–02:00 | Gjergj Çuni | Interactive 3D learning | Lesson list, then guided wiring and Run in the "LED that blinks every 5 seconds" lesson (virtual LED + serial output). It ends with an exploded view of the real hardware. | ARDUINO 3D SIMULATOR · CODE RUNS | footage + 3D |
| 5 | 02:00–02:30 | Jeta Krasniqi | RFID hardware construction | 3D exploded view of the Uno + RC522, then assembly. The 7 jumpers are drawn in firmware order, with a live wiring table and the 3.3 V warning. The USB cable runs to the laptop. | SPI COMMUNICATION · RC522 POWER SUPPLY: 3.3 V — NOT 5 V · USB SERIAL | 3D |
| 6 | 02:30–03:00 | Armelë Thaçi | Firmware and data flow | A tag enters the 13.56 MHz field, and its UID travels from the tag to the RC522, over MISO to the Uno, and over USB to the laptop. Next come the real sketch code (key lines lit), the Serial Monitor (`READY LabTrack v2`, `RC522:OK 0x92`, masked `UID:`) and the Web Serial "Connect reader" button. The scene ends with the architecture diagram. | RFID IDENTIFICATION · USB SERIAL | 3D + motion graphics + footage |
| 7 | 03:00–03:30 | Gjergj Çuni | Scan 1: Sensor Kit leaves | Split screen. Left: physical scan (3D animation). Centre: live counter. Right: 3D cabinet. The counter goes from 0 to 1 time out and the kit disappears from A1. A zoom with highlights follows. | LIVE EQUIPMENT COUNTER · REGISTERED CHECKOUT · DIGITAL LABORATORY MAP | footage `scan1-kit-out` + stills |
| 8 | 03:30–04:00 | Jeta Krasniqi | Scan 2: iPad leaves | Same split with the white MIFARE card. The iPad counter goes from 0 to 1 and the kit's counter stays unchanged. | TWO TAGS · TWO INDEPENDENT RECORDS | footage `scan2-ipad-out` |
| 9 | 04:00–04:30 | Armelë Thaçi | The digital laboratory | 3D cabinet: doors opening and rotating. Map focus on the iPad ("on loan… not in the cabinet"), then the 2D map and item history. | DIGITAL LABORATORY MAP | footage |
| 10 | 04:30–05:00 | Gjergj Çuni | Returns | Scan 3: the kit comes back IN to A1. Scan 4: the iPad comes back IN to B1. The final counter shows 1 in and 1 out for each. | REGISTERED RETURN · ONE COMPLETE CYCLE | footage `scan3-kit-in`, `scan4-ipad-in` |
| 11 | 05:00–05:30 | Jeta Krasniqi | Management and value | Professor dashboard, reports, item history, cabinet audit, QR labels, RFID setup guide, then the student vs professor interfaces side by side | Every state is derived from one recorded scan log. | footage |
| 12 | 05:30–06:00 | Armelë Thaçi | Outcome and team | Six-tile montage, then the end card: three names in identical type, university, course, mentor, lab, website and GitHub | TOGETHER, WE BUILT IT | 3D + footage |

## What is real, what is simulated

| Item | Status in the video |
|---|---|
| Website footage | Recorded from this repository (commit `7385f10`) running locally in **demo mode**, in English. The deployed site could not be reached from the production environment, but the UI is the same code. The URL bar shows the route only, not a domain. |
| Scans in scenes 7, 8 and 10 | Made with the app's own **“Simulate a scan”** button. A yellow badge says so on every frame of those scenes. The counter and map changes are real app behaviour, driven by the same event log. |
| "Physical scan" panel | A **3D animation**, labelled "3D ANIMATION · real footage to be recorded". |
| Arduino IDE | Not recorded. The code panel shows the real sketch text (`firmware/labtrack_reader/labtrack_reader.ino`), shortened, and the Serial Monitor lines are the firmware's real protocol strings. UIDs are masked. |
| Hardware | `docs/RFID-SETUP.md` says the sketch has **not yet been compiled or tested on real hardware**. The video makes no claim that it has. |
| Live sync between devices | The code shares events through **ntfy.sh** (`src/lib/liveRelay.ts`, `VITE_BACKEND=live`), not Supabase. The video mentions the relay once, in the architecture diagram, and does not demonstrate it. |
| Inventory quantities | 10 kits × 37 modules, 15 iPads and 2 Uno boards are the **configured** quantities in `src/data/labtrack/equipment.ts`. The 3D cabinet in scene 1 is labelled "stylised model". |
| Team faces | No photos were available, so no faces appear. None were generated. |
| Borrower shown in demo | "Armelë Thaçi", a demo student account from the repository's README. No real student data. |

## Check before presenting

1. **Professor's name.** The brief says "Krenare Nuci-Pireva"; the website says "Prof. Ass. Krenare Nuqi-Pireva". The video uses the website spelling. Change `CREDITS.professor` in `src/config.ts` if needed.
2. **Institution line.** The end card reads "University of Prishtina · FShMN", with "Real-world setting: Lab STEAM 302 · Faculty of Education".
3. **Speaking time.** Each narrator has 4 × 30 s on screen. Measured speech is Gjergj ≈ 100 s, Jeta ≈ 106 s and Armelë ≈ 107 s. The ElevenLabs quota ran out before Gjergj's scene 7 line could be lengthened, so Gjergj speaks about 6–7 s less (see `README.md` to regenerate).
