# Incizimi i zërit shqip — teksti për secilin

Secili incizon **4 pjesë**. Çdo pjesë duhet të zgjasë **më pak se 28 sekonda**. Lexoni qetë, si në prezantim, jo si lajme.

**Si të incizoni (me telefon):**
- Në një dhomë të qetë, me dyer e dritare të mbyllura, larg frigoriferit dhe ventilatorit.
- Mbajeni telefonin rreth 20 cm larg gojës, pak anash që të mos fryni direkt në mikrofon.
- Përdorni aplikacionin e incizimit të zërit (Voice Memos / Recorder). Një skedar për çdo pjesë, me emrin p.sh. `s01_gjergj.m4a`.
- Lini 1 sekondë heshtje para dhe pas. Nëse gaboni, filloni pjesën nga e para.
- Kur të keni mbaruar, m'i dërgoni të 12 skedarët. Pastrimin, kohët, muzikën dhe titrat i bëj unë.

## Gjergj Çuni

**s01 · 0:00 · The problem** (< 28 s)

> Po sikur një laborator universitar të ishte më shumë se një dhomë plot pajisje? Po sikur burimet e tij të lidheshin me një sistem digjital që i ndihmon studentët të mësojnë dhe mësimdhënësit t'i menaxhojnë pajisjet? Të dish çka ka, ku ndodhet dhe kush e përdor, nuk duhet të varet nga kujtesa ose listat në letër. Në Universitetin e Prishtinës, ekipi ynë e trajtoi këtë sfidë përmes Internetit të Gjërave, duke e kthyer Lab STEAM 302 në një mjedis mësimor të lidhur.

**s04 · 1:30 · Interactive 3D learning** (< 28 s)

> Për ta bërë elektronikën më të afrueshme, zhvilluam edhe një simulator interaktiv 3D. Studentët mund të eksplorojnë qarqe, të kuptojnë komponentët, të ndjekin udhëzimet e lidhjes dhe të shohin si ndikon kodi i Arduinos në harduerin virtual. Kështu lidhen softueri dhe elektronika para eksperimenteve fizike. Të njëjtat parime inxhinierike i zbatuam edhe ne, kur zhvilluam sistemin RFID që i lidh pajisjet e laboratorit me platformën tonë.

**s07 · 3:00 · Sensor Kit checkout** (< 28 s)

> Këtu bashkohen sistemi fizik dhe ai digjital. Një tag RFID është regjistruar për një Sensor Kit. Kur tagu skanohet për ta huazuar pajisjen, LabTrack e njeh atë dhe e regjistron daljen. Numëruesi i daljeve rritet, statusi i pajisjes ndryshon në jashtë, dhe lëvizja bëhet pjesë e historisë së regjistruar të sistemit.

**s10 · 4:30 · Returning both devices** (< 28 s)

> Kur pajisja kthehet, tagu i saj RFID skanohet sërish. Në Quick mode, LabTrack e kupton që pajisja është aktualisht e huazuar dhe e regjistron kthimin. Numëruesi i hyrjeve rritet, dhe pajisja regjistrohet përsëri në zonën e saj. Së bashku, këto veprime e plotësojnë një cikël të menaxhimit të pajisjeve, nga huazimi te kthimi, përmes një sistemi të vetëm të lidhur.

## Jeta Krasniqi

**s02 · 0:30 · The integrated solution** (< 28 s)

> Ne e dizajnuam Arduino Sensor Lab si një platformë që lidh dy aspekte thelbësore të laboratorit: mësimin dhe menaxhimin e burimeve. Studentët mund ta eksplorojnë Arduinon, t'i kuptojnë sensorët dhe të ushtrojnë me aktivitete interaktive, ndërsa mësimdhënësit menaxhojnë pajisjet dhe ndjekin lëvizjet e regjistruara. Në vend të mjeteve të ndara, ndërtuam një sistem të integruar që i lidh aktivitetet mësimore me burimet fizike të laboratorit.

**s05 · 2:00 · RFID hardware construction** (< 28 s)

> Në nivelin e harduerit, përdorim mikrokontrollerin Arduino Uno dhe lexuesin RFID RC522. Lexuesi komunikon me Arduinon përmes ndërfaqes SPI, me pina të veçantë për të dhënat, orën dhe zgjedhjen e çipit, si dhe me ushqim prej tre pikë tre voltësh, kurrë pesë volt. Dy tagje RFID i identifikojnë pajisjet tona të demonstrimit, dhe një kabllo USB e lidh mikrokontrollerin me kompjuterin.

**s08 · 3:30 · iPad checkout** (< 28 s)

> I njëjti proces vlen edhe për burime të tjera të regjistruara. Këtu, një tag i dytë RFID është i lidhur me një iPad. Kur skanohet, sistemi e identifikon tabletin veçmas nga Sensor Kit-i dhe e përditëson numëruesin e vet të lëvizjeve. Kjo tregon si një stacion i vetëm RFID mund të menaxhojë kategori të ndryshme pajisjesh pa i ngatërruar identitetet ose historitë e tyre.

**s11 · 5:00 · Management and practical value** (< 28 s)

> Për mësimdhënësit, platforma i bashkon në një vend inventarin, huazimet, lëvizjet e regjistruara dhe mjetet e menaxhimit. Studentët dhe profesorët kanë ndërfaqe të ndryshme, sipas rolit të tyre. Meqë çdo gjendje del nga ngjarjet e regjistruara të skanimit, historia dhe vendndodhja e pajisjeve mbeten të qëndrueshme. Dizajni modular mundëson edhe regjistrimin e pajisjeve dhe zonave të reja në të ardhmen.

## Armelë Thaçi

**s03 · 1:00 · Learning through exploration** (< 28 s)

> Platforma jonë mësimore i njofton studentët me tridhjetë e shtatë modulet e Arduino Sensor Kit. Faqja e secilit modul shpjegon qëllimin, si funksionon, lidhjet dhe zbatimet praktike. Kuizet interaktive, kartelat mësimore dhe idetë për projekte e mbështesin mësimin, ndërsa shembujt e kodit i ndihmojnë studentët ta lidhin teorinë me inxhinierinë reale. Platforma nxit eksplorimin, jo mësimin përmendsh.

**s06 · 2:30 · Firmware and data flow** (< 28 s)

> Kur një tag RFID afrohet te lexuesi, identifikuesi i tij unik kapet nga RC522 dhe përpunohet nga firmware-i ynë në Arduino. Identifikuesi dërgohet përmes USB serial, me nëntëmijë e gjashtëqind baud, te kompjuteri. Përmes lidhjes Web Serial të shfletuesit, LabTrack e njeh pajisjen e regjistruar dhe e interpreton skanimin sipas modit aktual, duke e përditësuar gjendjen e pajisjes në sistemin tonë digjital.

**s09 · 4:00 · The interactive digital laboratory** (< 28 s)

> Përtej numëruesve, krijuam një paraqitje digjitale interaktive të laboratorit. Kabineti tredimensional pasqyron zonat e ruajtjes, dy dyer me nga tri rafte, dhe u lejon përdoruesve të eksplorojnë raftet, të kërkojnë pajisje dhe ta kuptojnë disponueshmërinë e tyre të regjistruar. Harta përdor të njëjtat ngjarje skanimi si numëruesi, duke i lidhur lëvizjet fizike të pajisjeve me një pamje vizuale të laboratorit.

**s12 · 5:30 · The outcome and team** (< 28 s)

> Lab STEAM 302 tregon si Interneti i Gjërave mund t'i lidhë burimet fizike me përvoja digjitale kuptimplota. Së bashku, kombinuam inxhinierinë e harduerit, zhvillimin e softuerit dhe mësimin interaktiv për të zgjidhur një sfidë reale të laboratorit. Nga pajisjet fizike te dija digjitale, ky është Arduino Sensor Lab.
