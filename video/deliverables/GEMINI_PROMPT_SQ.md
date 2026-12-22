# Prompt për Gemini: zëri shqip i videos (6:00)

## Si ta përdorni (lexojeni këtë fillimisht)

1. Hapni **Google AI Studio → Generate speech** (aistudio.google.com/generate-speech). Modeli: **Gemini 2.5 Pro TTS** ose më i ri.
2. **Gemini nuk e mban kohën me saktësi sekondash.** Nëse kërkoni një skedar 6-minutësh, zëri do të dalë para ose pas pamjes. Prandaj ka dy mënyra:
   - **Mënyra A (rekomandohet):** krijoni **12 audio të veçanta**, një për çdo pjesë. Përdorni promptin e shkurtër në fund dhe ndryshoni vetëm tekstin dhe zërin. M'i dërgoni këtu të 12 skedarët dhe unë i vendos saktë në sekondën e duhur, me muzikë dhe titra. Videoja del identike me atë angleze.
   - **Mënyra B:** ngjitni **SUPER PROMPTIN** më poshtë dhe merrni një skedar të vetëm. Ma dërgoni dhe unë e pres në 12 pjesë te pauzat dhe e rregulloj kohën.
3. AI Studio lejon **vetëm 2 folës** në një skedar. Ne kemi 3. Për Mënyrën B: zgjidhni **Single-speaker** dhe lëreni promptin të përshkruajë ndërrimet, ose bëjeni në tri skedarë, një për secilin folës (4 pjesë secili).
4. Zërat e propozuar të Gemini: **Gjergj → Orus** (ose Charon), **Jeta → Kore** (ose Leda), **Armelë → Aoede** (ose Zephyr). Dëgjoni një fjali para se ta gjeneroni gjithë tekstin.
5. Shkarkoni në **WAV** nëse mundeni.

---

## SUPER PROMPT (kopjojeni të gjithin)

```text
You are the voice director and narrators for a 6-minute university IoT project video, "Lab STEAM 302 — From Physical to Digital" (University of Prishtina). Produce the narration in ALBANIAN, spoken exactly as written below. Do not translate, add, skip or rephrase any word.

LANGUAGE AND ACCENT
- Speak natural, standard Albanian (gjuha standarde) with the soft, clear accent of educated young speakers from Prishtina, Kosovo. Absolutely no English or foreign accent on Albanian words.
- Pronounce every Albanian letter correctly: ë (short, schwa-like, nearly silent at word end), ç, q (soft, as in 'qytet'), gj, xh, zh, sh, dh, th, ll (dark L), rr (rolled), nj. Stress is normally on the second-to-last syllable.
- Technical terms are said the way Kosovo IT students say them: Arduino = 'ar-du-I-no'; Arduino Uno = 'ar-du-I-no U-no'; RFID = 'ar-ef-aj-di'; RC522 = 'ar-si pesë-dy-dy'; SPI = 'es-pi-aj'; USB = 'ju-es-bi'; 3D = 'tre-de'; iPad = 'aj-ped'; Sensor Kit, LabTrack, Web Serial, Quick mode, firmware, Lab STEAM = English pronunciation; 'Internet of Things' is said in Albanian as written: 'Interneti i Gjërave'.

VOICES (three different people; keep each voice identical every time it returns)
- GJERGJ: young man (about 22), warm, confident, mid-low pitch, friendly university presenter.
- JETA: young woman (about 21), bright, clear, engaged, medium pitch.
- ARMELË: young woman (about 21), calm, articulate, slightly lower and softer than Jeta, so the two women are easy to tell apart.

STYLE AND PACE
- Tone: a professional, inspiring documentary presentation to a professor. Not a TV advert, not robotic, not overly dramatic. Natural intonation, light smiles in the voice, clear sentence endings.
- Pace: calm and steady, about 135–145 words per minute. Each part below has a TARGET LENGTH; do not exceed it (each part must be under 28 seconds).
- Between parts: insert about 2.5 seconds of silence, so each part starts on its own 30-second slot. The whole file should be about 6:00 (360 seconds). Part 1 starts after 1 second of silence.
- No music, no sound effects, no breathing noises, no reading of the labels in brackets: labels like [PART 1 · GJERGJ] are directions, not text.

SCRIPT

[PART 1 · GJERGJ · starts at 0:01 · target 28 s, max 28 s]
Po sikur një laborator universitar të ishte më shumë se një dhomë plot pajisje? Po sikur burimet e tij të lidheshin me një sistem digjital që i ndihmon studentët të mësojnë dhe mësimdhënësit t'i menaxhojnë pajisjet? Të dish çka ka, ku ndodhet dhe kush e përdor, nuk duhet të varet nga kujtesa ose listat në letër. Në Universitetin e Prishtinës, ekipi ynë e trajtoi këtë sfidë përmes Internetit të Gjërave, duke e kthyer Lab STEAM 302 në një mjedis mësimor të lidhur.

[PART 2 · JETA · starts at 0:31 · target 28 s, max 28 s]
Ne e dizajnuam Arduino Sensor Lab si një platformë që lidh dy aspekte thelbësore të laboratorit: mësimin dhe menaxhimin e burimeve. Studentët mund ta eksplorojnë Arduinon, t'i kuptojnë sensorët dhe të ushtrojnë me aktivitete interaktive, ndërsa mësimdhënësit menaxhojnë pajisjet dhe ndjekin lëvizjet e regjistruara. Në vend të mjeteve të ndara, ndërtuam një sistem të integruar që i lidh aktivitetet mësimore me burimet fizike të laboratorit.

[PART 3 · ARMELË · starts at 1:01 · target 28 s, max 28 s]
Platforma jonë mësimore i njofton studentët me tridhjetë e shtatë modulet e Arduino Sensor Kit. Faqja e secilit modul shpjegon qëllimin, si funksionon, lidhjet dhe zbatimet praktike. Kuizet interaktive, kartelat mësimore dhe idetë për projekte e mbështesin mësimin, ndërsa shembujt e kodit i ndihmojnë studentët ta lidhin teorinë me inxhinierinë reale. Platforma nxit eksplorimin, jo mësimin përmendsh.

[PART 4 · GJERGJ · starts at 1:31 · target 27 s, max 28 s]
Për ta bërë elektronikën më të afrueshme, zhvilluam edhe një simulator interaktiv 3D. Studentët mund të eksplorojnë qarqe, të kuptojnë komponentët, të ndjekin udhëzimet e lidhjes dhe të shohin si ndikon kodi i Arduinos në harduerin virtual. Kështu lidhen softueri dhe elektronika para eksperimenteve fizike. Të njëjtat parime inxhinierike i zbatuam edhe ne, kur zhvilluam sistemin RFID që i lidh pajisjet e laboratorit me platformën tonë.

[PART 5 · JETA · starts at 2:01 · target 28 s, max 28 s]
Në nivelin e harduerit, përdorim mikrokontrollerin Arduino Uno dhe lexuesin RFID RC522. Lexuesi komunikon me Arduinon përmes ndërfaqes SPI, me pina të veçantë për të dhënat, orën dhe zgjedhjen e çipit, si dhe me ushqim prej tre pikë tre voltësh, kurrë pesë volt. Dy tagje RFID i identifikojnë pajisjet tona të demonstrimit, dhe një kabllo USB e lidh mikrokontrollerin me kompjuterin.

[PART 6 · ARMELË · starts at 2:31 · target 29 s, max 28 s]
Kur një tag RFID afrohet te lexuesi, identifikuesi i tij unik kapet nga RC522 dhe përpunohet nga firmware-i ynë në Arduino. Identifikuesi dërgohet përmes USB serial, me nëntëmijë e gjashtëqind baud, te kompjuteri. Përmes lidhjes Web Serial të shfletuesit, LabTrack e njeh pajisjen e regjistruar dhe e interpreton skanimin sipas modit aktual, duke e përditësuar gjendjen e pajisjes në sistemin tonë digjital.

[PART 7 · GJERGJ · starts at 3:01 · target 22 s, max 28 s]
Këtu bashkohen sistemi fizik dhe ai digjital. Një tag RFID është regjistruar për një Sensor Kit. Kur tagu skanohet për ta huazuar pajisjen, LabTrack e njeh atë dhe e regjistron daljen. Numëruesi i daljeve rritet, statusi i pajisjes ndryshon në jashtë, dhe lëvizja bëhet pjesë e historisë së regjistruar të sistemit.

[PART 8 · JETA · starts at 3:31 · target 24 s, max 28 s]
I njëjti proces vlen edhe për burime të tjera të regjistruara. Këtu, një tag i dytë RFID është i lidhur me një iPad. Kur skanohet, sistemi e identifikon tabletin veçmas nga Sensor Kit-i dhe e përditëson numëruesin e vet të lëvizjeve. Kjo tregon si një stacion i vetëm RFID mund të menaxhojë kategori të ndryshme pajisjesh pa i ngatërruar identitetet ose historitë e tyre.

[PART 9 · ARMELË · starts at 4:01 · target 28 s, max 28 s]
Përtej numëruesve, krijuam një paraqitje digjitale interaktive të laboratorit. Kabineti tredimensional pasqyron zonat e ruajtjes, dy dyer me nga tri rafte, dhe u lejon përdoruesve të eksplorojnë raftet, të kërkojnë pajisje dhe ta kuptojnë disponueshmërinë e tyre të regjistruar. Harta përdor të njëjtat ngjarje skanimi si numëruesi, duke i lidhur lëvizjet fizike të pajisjeve me një pamje vizuale të laboratorit.

[PART 10 · GJERGJ · starts at 4:31 · target 23 s, max 28 s]
Kur pajisja kthehet, tagu i saj RFID skanohet sërish. Në Quick mode, LabTrack e kupton që pajisja është aktualisht e huazuar dhe e regjistron kthimin. Numëruesi i hyrjeve rritet, dhe pajisja regjistrohet përsëri në zonën e saj. Së bashku, këto veprime e plotësojnë një cikël të menaxhimit të pajisjeve, nga huazimi te kthimi, përmes një sistemi të vetëm të lidhur.

[PART 11 · JETA · starts at 5:01 · target 26 s, max 28 s]
Për mësimdhënësit, platforma i bashkon në një vend inventarin, huazimet, lëvizjet e regjistruara dhe mjetet e menaxhimit. Studentët dhe profesorët kanë ndërfaqe të ndryshme, sipas rolit të tyre. Meqë çdo gjendje del nga ngjarjet e regjistruara të skanimit, historia dhe vendndodhja e pajisjeve mbeten të qëndrueshme. Dizajni modular mundëson edhe regjistrimin e pajisjeve dhe zonave të reja në të ardhmen.

[PART 12 · ARMELË · starts at 5:31 · target 23 s, max 28 s]
Lab STEAM 302 tregon si Interneti i Gjërave mund t'i lidhë burimet fizike me përvoja digjitale kuptimplota. Së bashku, kombinuam inxhinierinë e harduerit, zhvillimin e softuerit dhe mësimin interaktiv për të zgjidhur një sfidë reale të laboratorit. Nga pajisjet fizike te dija digjitale, ky është Arduino Sensor Lab.

END OF SCRIPT. Output one continuous audio file in this exact order.
```

---

## Prompti i shkurtër për Mënyrën A (një pjesë në një skedar)

Ndryshoni vetëm `[FOLËSI]`, `[SEKONDAT]` dhe tekstin. Folësit e secilës pjesë janë në listën poshtë.

```text
Read the following Albanian text exactly as written, in natural standard Albanian with the clear accent of an educated young speaker from Prishtina, Kosovo — no foreign accent. Pronounce ë, ç, q, gj, xh, ll, rr correctly. Say technical terms like Kosovo IT students: RFID = 'ar-ef-aj-di', SPI = 'es-pi-aj', USB = 'ju-es-bi', RC522 = 'ar-si pesë-dy-dy', 3D = 'tre-de', iPad = 'aj-ped'; Arduino, Sensor Kit, LabTrack, Web Serial, Quick mode in English. Voice: [FOLËSI]. Tone: calm, warm, professional university presentation, natural intonation, not robotic, not dramatic. Length: about [SEKONDAT] seconds, never more than 28 seconds. No music, no effects.

TEXT:
[ngjitni këtu tekstin e pjesës]
```

Përshkrimet e folësve për `[FOLËSI]`:

- Gjergj: `young man about 22, warm, confident, mid-low pitch`
- Jeta: `young woman about 21, bright, clear, engaged, medium pitch`
- Armelë: `young woman about 21, calm, articulate, slightly lower and softer`

| Pjesa | Folësi | Fillon | Sekondat (maks. 28) | Emri i skedarit |
|---|---|---|---|---|
| s01 | Gjergj Çuni | 0:01 | ~28 | `s01_gjergj.wav` |
| s02 | Jeta Krasniqi | 0:31 | ~28 | `s02_jeta.wav` |
| s03 | Armelë Thaçi | 1:01 | ~28 | `s03_armele.wav` |
| s04 | Gjergj Çuni | 1:31 | ~27 | `s04_gjergj.wav` |
| s05 | Jeta Krasniqi | 2:01 | ~28 | `s05_jeta.wav` |
| s06 | Armelë Thaçi | 2:31 | ~29 | `s06_armele.wav` |
| s07 | Gjergj Çuni | 3:01 | ~22 | `s07_gjergj.wav` |
| s08 | Jeta Krasniqi | 3:31 | ~24 | `s08_jeta.wav` |
| s09 | Armelë Thaçi | 4:01 | ~28 | `s09_armele.wav` |
| s10 | Gjergj Çuni | 4:31 | ~23 | `s10_gjergj.wav` |
| s11 | Jeta Krasniqi | 5:01 | ~26 | `s11_jeta.wav` |
| s12 | Armelë Thaçi | 5:31 | ~23 | `s12_armele.wav` |

Tekstet e secilës pjesë janë te SUPER PROMPTI më lart (PART 1 = s01, PART 2 = s02, …).
