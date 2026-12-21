import type { Bilingual } from '../types/labtrack'
import type { Lesson, LessonStep, PartDef, Wire } from './types'

const B = (sq: string, en: string): Bilingual => ({ sq, en })

export const WIRE_COLORS = {
  red: '#dc2626',
  black: '#1f2937',
  yellow: '#eab308',
  green: '#16a34a',
  blue: '#2563eb',
  orange: '#ea580c',
  white: '#e5e7eb',
  purple: '#7c3aed',
}

// ---------- Shared parts ----------

const resistor = (id = 'r1', a = 'bb:b8', b = 'bb:b12'): PartDef => ({
  id,
  kind: 'resistor',
  label: B('Rezistor 220 Ω', 'Resistor 220 Ω'),
  ohms: 220,
  legs: { a, b },
})

const led = (color: PartDef['color'] = 'red', id = 'led1', anode = 'bb:d12', cathode = 'bb:d13'): PartDef => ({
  id,
  kind: 'led',
  color,
  label:
    color === 'blue'
      ? B('LED blu', 'Blue LED')
      : color === 'green'
        ? B('LED i gjelbër', 'Green LED')
        : color === 'yellow'
          ? B('LED i verdhë', 'Yellow LED')
          : B('LED i kuq', 'Red LED'),
  legs: { anode, cathode },
})

const buzzer = (id = 'bz1', plus = 'bb:e20', minus = 'bb:e23'): PartDef => ({
  id,
  kind: 'buzzer',
  label: B('Buzzer aktiv', 'Active buzzer'),
  legs: { plus, minus },
})

const button = (id = 'btn1', a = 'bb:e17', b = 'bb:e19'): PartDef => ({
  id,
  kind: 'button',
  label: B('Butoni', 'Push button'),
  legs: { a, b },
})

const flame = (): PartDef => ({
  id: 'flame',
  kind: 'flame',
  label: B('KY-026 Flaka', 'KY-026 Flame'),
  at: { x: 12, z: -54 },
  legs: { AO: 'flame:AO', G: 'flame:G', '+': 'flame:+', DO: 'flame:DO' },
})

// ---------- Shared wiring + steps for "LED on D13" ----------

const ledWires = (pin = 'ard:D13', color = WIRE_COLORS.yellow): Wire[] => [
  { id: 'w-pin', a: pin, b: 'bb:a8', color },
  { id: 'w-gnd', a: 'ard:GND1', b: 'bb:tn3', color: WIRE_COLORS.black },
  { id: 'w-ret', a: 'bb:a13', b: 'bb:tn13', color: WIRE_COLORS.black },
]

const introStep: LessonStep = {
  title: B('Njihu me pjesët', 'Meet the parts'),
  text: B(
    'Majtas është Arduino Uno, djathtas breadboard-i. Në breadboard, 5 vrimat e një kolone (a–e ose f–j) janë të lidhura brenda me njëra-tjetrën. Shinat e gjata lart e poshtë (+ e kuqe, − blu) lidhin gjithë rreshtin. Rrotullo pamjen me maus ose gisht dhe kalo mbi vrima për të parë emrat e tyre.',
    'The Arduino Uno is on the left, the breadboard on the right. On the breadboard, the 5 holes of one column (a–e or f–j) are connected inside. The long rails at the top and bottom (red +, blue −) connect the whole row. Rotate the view with the mouse or a finger and hover over holes to see their names.',
  ),
}

const ledPartsStep = (pinLabel: string): LessonStep => ({
  title: B('Rezistori dhe LED-i', 'The resistor and the LED'),
  text: B(
    `Rezistori 220 Ω është në kolonat 8 → 12. LED-i ka këmbën e gjatë (+, anoda) në kolonën 12 dhe këmbën e shkurtër (−, katoda) në kolonën 13. Rryma do të shkojë: ${pinLabel} → rezistori → LED → GND. Rezistori e kufizon rrymën që LED-i të mos digjet.`,
    `The 220 Ω resistor sits in columns 8 → 12. The LED has its long leg (+, anode) in column 12 and its short leg (−, cathode) in column 13. Current will flow: ${pinLabel} → resistor → LED → GND. The resistor limits the current so the LED does not burn.`,
  ),
  focus: ['bb:b8', 'bb:b12', 'bb:d12', 'bb:d13'],
})

const ledWireSteps = (pinLabel: string, colorName: Bilingual): LessonStep[] => [
  {
    title: B(`Tela nga ${pinLabel} te breadboard-i`, `Wire from ${pinLabel} to the breadboard`),
    text: B(
      `Lidh pinin ${pinLabel} të Arduino-s me vrimën a8 (${colorName.sq}). Tani pini dhe rezistori janë në të njëjtën kolonë.`,
      `Connect Arduino pin ${pinLabel} to hole a8 (${colorName.en}). Now the pin and the resistor share a column.`,
    ),
    wires: ['w-pin'],
    focus: [`ard:${pinLabel}`, 'bb:a8'],
  },
  {
    title: B('GND te shina −', 'GND to the − rail'),
    text: B(
      'Lidh një pin GND të Arduino-s me shinën − (blu) lart, në vrimën e kolonës 3. Kështu e gjithë shina bëhet GND.',
      'Connect an Arduino GND pin to the top − rail (blue), in the hole of column 3. Now the whole rail is GND.',
    ),
    wires: ['w-gnd'],
    focus: ['ard:GND1', 'bb:tn3'],
  },
  {
    title: B('Mbyll qarkun', 'Close the circuit'),
    text: B(
      'Lidh vrimën a13 (kolona e katodës së LED-it) me shinën −. Tani rryma ka rrugë të plotë: pin → rezistor → LED → GND.',
      'Connect hole a13 (the LED cathode column) to the − rail. Now the current has a full path: pin → resistor → LED → GND.',
    ),
    wires: ['w-ret'],
    focus: ['bb:a13', 'bb:tn13'],
  },
]

const runStep: LessonStep = {
  title: B('Ngarko kodin dhe shtyp ▶', 'Upload the code and press ▶'),
  text: B(
    'Qarku është gati. Lexo kodin djathtas, pastaj shtyp “Nis simulimin”. Rreshti i kodit që po ekzekutohet ndriçohet, dhe Serial Monitor tregon mesazhet.',
    'The circuit is ready. Read the code on the right, then press “Run”. The running line of code is highlighted and the Serial Monitor shows the messages.',
  ),
}

// ---------- Lessons ----------

export const lessons: Lesson[] = [
  {
    id: 'led-ndiz',
    order: 1,
    level: 'beginner',
    minutes: 10,
    title: B('Ndiz një LED', 'Turn on an LED'),
    summary: B(
      'Qarku i parë: Arduino ndez një LED përmes një rezistori.',
      'Your first circuit: the Arduino turns on an LED through a resistor.',
    ),
    goal: B(
      'Të kuptosh rrugën e rrymës (pin → rezistor → LED → GND) dhe komandat pinMode e digitalWrite.',
      'Understand the current path (pin → resistor → LED → GND) and the pinMode and digitalWrite commands.',
    ),
    parts: [resistor(), led('red')],
    solution: ledWires(),
    steps: [introStep, ledPartsStep('D13'), ...ledWireSteps('D13', B('tel i verdhë', 'yellow wire')), runStep],
    code: {
      sq: `// Mësimi 1: Ndiz një LED
const int ledPin = 13;   // LED-i është në pinin 13

void setup() {
  pinMode(ledPin, OUTPUT);     // pini 13 bëhet dalje
  digitalWrite(ledPin, HIGH);  // 5V në pin → LED ndizet
}

void loop() {
  // Asgjë: LED-i mbetet i ndezur.
}
`,
      en: `// Lesson 1: Turn on an LED
const int ledPin = 13;   // the LED is on pin 13

void setup() {
  pinMode(ledPin, OUTPUT);     // pin 13 becomes an output
  digitalWrite(ledPin, HIGH);  // 5V on the pin → LED turns on
}

void loop() {
  // Nothing: the LED stays on.
}
`,
    },
    explain: [
      B('setup() ekzekutohet një herë kur Arduino ndizet.', 'setup() runs once when the Arduino powers on.'),
      B('pinMode(ledPin, OUTPUT) i thotë Arduino-s që pini do të nxjerrë tension.', 'pinMode(ledPin, OUTPUT) tells the Arduino the pin will output voltage.'),
      B('digitalWrite(ledPin, HIGH) vendos 5V në pin. LOW do ta fikte.', 'digitalWrite(ledPin, HIGH) puts 5V on the pin. LOW would turn it off.'),
      B('loop() përsëritet pa fund, por këtu është bosh.', 'loop() repeats forever, but here it is empty.'),
    ],
    challenges: [
      B('Ndrysho HIGH në LOW. Çfarë ndodh?', 'Change HIGH to LOW. What happens?'),
      B('Fshi rreshtin pinMode dhe nise sërish. Pse LED-i ndriçon aq pak?', 'Delete the pinMode line and run again. Why is the LED so dim?'),
      B('Te “Ndërto vetë”, lidh LED-in pa rezistor (D13 → a12). Çfarë i ndodh LED-it?', 'In “Build it”, wire the LED without the resistor (D13 → a12). What happens to the LED?'),
    ],
  },
  {
    id: 'led-5-sekonda',
    order: 2,
    level: 'beginner',
    minutes: 10,
    title: B('LED që pulson çdo 5 sekonda', 'LED that blinks every 5 seconds'),
    summary: B(
      'I njëjti qark, por tani kodi e ndez LED-in për 1 sekondë çdo 5 sekonda.',
      'The same circuit, but now the code turns the LED on for 1 second every 5 seconds.',
    ),
    goal: B('Të mësosh delay() dhe si funksionon loop().', 'Learn delay() and how loop() works.'),
    parts: [resistor(), led('green')],
    solution: ledWires(),
    steps: [ledPartsStep('D13'), ...ledWireSteps('D13', B('tel i verdhë', 'yellow wire')), runStep],
    code: {
      sq: `// Mësimi 2: LED-i pulson çdo 5 sekonda
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);          // hap Serial Monitor
}

void loop() {
  digitalWrite(ledPin, HIGH);  // ndize
  Serial.println("LED: ndezur");
  delay(1000);                 // prit 1 sekondë

  digitalWrite(ledPin, LOW);   // fike
  Serial.println("LED: fikur");
  delay(4000);                 // prit 4 sekonda → gjithsej 5 s
}
`,
      en: `// Lesson 2: the LED blinks every 5 seconds
const int ledPin = 13;

void setup() {
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);          // open the Serial Monitor
}

void loop() {
  digitalWrite(ledPin, HIGH);  // turn it on
  Serial.println("LED: on");
  delay(1000);                 // wait 1 second

  digitalWrite(ledPin, LOW);   // turn it off
  Serial.println("LED: off");
  delay(4000);                 // wait 4 seconds → 5 s in total
}
`,
    },
    explain: [
      B('loop() fillon sërish sa herë që mbaron, pa fund.', 'loop() starts again every time it ends, forever.'),
      B('delay(1000) e ndal programin 1000 milisekonda = 1 sekondë.', 'delay(1000) pauses the program for 1000 milliseconds = 1 second.'),
      B('1 s ndezur + 4 s fikur = një cikël 5 sekondash.', '1 s on + 4 s off = one 5-second cycle.'),
      B('Serial.println() shkruan tekst në Serial Monitor, i dobishëm për të kontrolluar programin.', 'Serial.println() writes text to the Serial Monitor, useful for checking the program.'),
    ],
    challenges: [
      B('Bëje që të pulsojë çdo 2 sekonda (0.5 s ndezur).', 'Make it blink every 2 seconds (0.5 s on).'),
      B('Përdor shpejtësinë ×5 për ta parë më shpejt pa e ndryshuar kodin.', 'Use the ×5 speed to see it faster without changing the code.'),
      B('Bëj dy pulsime të shpejta, pastaj pauzë 3 sekonda.', 'Make two quick blinks, then a 3-second pause.'),
    ],
  },
  {
    id: 'led-buzzer',
    order: 3,
    level: 'beginner',
    minutes: 15,
    title: B('LED + buzzer së bashku', 'LED + buzzer together'),
    summary: B(
      'Shto një buzzer: LED-i ndizet sa herë që bie buzzer-i.',
      'Add a buzzer: the LED lights up every time the buzzer beeps.',
    ),
    goal: B('Të kontrollosh dy dalje në të njëjtën kohë.', 'Control two outputs at the same time.'),
    parts: [resistor(), led('red'), buzzer()],
    solution: [
      ...ledWires(),
      { id: 'w-bz', a: 'ard:D8', b: 'bb:a20', color: WIRE_COLORS.orange },
      { id: 'w-bzg', a: 'bb:a23', b: 'bb:tn23', color: WIRE_COLORS.black },
    ],
    steps: [
      ledPartsStep('D13'),
      ...ledWireSteps('D13', B('tel i verdhë', 'yellow wire')),
      {
        title: B('Buzzer-i', 'The buzzer'),
        text: B(
          'Buzzer-i aktiv ka këmbën + (më e gjatë, me shenjën +) në kolonën 20 dhe − në kolonën 23. Ai bie vetë kur merr 5V, nuk ka nevojë për rezistor.',
          'The active buzzer has its + leg (longer, marked +) in column 20 and − in column 23. It beeps by itself when it gets 5V and needs no resistor.',
        ),
        focus: ['bb:e20', 'bb:e23'],
      },
      {
        title: B('D8 → buzzer +', 'D8 → buzzer +'),
        text: B('Lidh pinin D8 me vrimën a20 (tel portokalli).', 'Connect pin D8 to hole a20 (orange wire).'),
        wires: ['w-bz'],
        focus: ['ard:D8', 'bb:a20'],
      },
      {
        title: B('Buzzer − → GND', 'Buzzer − → GND'),
        text: B('Lidh vrimën a23 me shinën −.', 'Connect hole a23 to the − rail.'),
        wires: ['w-bzg'],
        focus: ['bb:a23', 'bb:tn23'],
      },
      runStep,
    ],
    code: {
      sq: `// Mësimi 3: LED-i ndizet bashkë me buzzer-in
const int ledPin = 13;
const int buzzerPin = 8;

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  // Bip: të dyja ndizen
  digitalWrite(buzzerPin, HIGH);
  digitalWrite(ledPin, HIGH);
  Serial.println("BIP!");
  delay(300);

  // Qetësi: të dyja fiken
  digitalWrite(buzzerPin, LOW);
  digitalWrite(ledPin, LOW);
  delay(1700);                 // një bip çdo 2 sekonda
}
`,
      en: `// Lesson 3: the LED lights up together with the buzzer
const int ledPin = 13;
const int buzzerPin = 8;

void setup() {
  pinMode(ledPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  // Beep: both turn on
  digitalWrite(buzzerPin, HIGH);
  digitalWrite(ledPin, HIGH);
  Serial.println("BEEP!");
  delay(300);

  // Quiet: both turn off
  digitalWrite(buzzerPin, LOW);
  digitalWrite(ledPin, LOW);
  delay(1700);                 // one beep every 2 seconds
}
`,
    },
    explain: [
      B('Çdo dalje ka pinin e vet dhe pinMode-in e vet.', 'Each output has its own pin and its own pinMode.'),
      B('Dy digitalWrite njëri pas tjetrit ndodhin pothuajse në të njëjtën kohë.', 'Two digitalWrite calls in a row happen almost at the same time.'),
      B('300 ms zë + 1700 ms qetësi = një bip çdo 2 sekonda.', '300 ms sound + 1700 ms quiet = one beep every 2 seconds.'),
    ],
    challenges: [
      B('Ndize zërin në kompjuter (🔊) dhe dëgjo bipin.', 'Turn on the sound (🔊) and listen to the beep.'),
      B('Bëj 3 bipa të shpejta (SOS fillim), pastaj pauzë.', 'Make 3 quick beeps, then a pause.'),
      B('Zëvendëso digitalWrite(buzzerPin, …) me tone(buzzerPin, 1000) dhe noTone(buzzerPin). Provo frekuenca të tjera.', 'Replace digitalWrite(buzzerPin, …) with tone(buzzerPin, 1000) and noTone(buzzerPin). Try other frequencies.'),
    ],
  },
  {
    id: 'buton-led',
    order: 4,
    level: 'beginner',
    minutes: 15,
    title: B('Butoni ndez LED-in', 'A button turns on the LED'),
    summary: B(
      'Lexo një hyrje: sa kohë mban butonin të shtypur, LED-i ndriçon.',
      'Read an input: while you hold the button, the LED is on.',
    ),
    goal: B('Të mësosh digitalRead, INPUT_PULLUP dhe if/else.', 'Learn digitalRead, INPUT_PULLUP and if/else.'),
    parts: [resistor(), led('yellow'), button()],
    inputs: { button: true },
    solution: [
      ...ledWires(),
      { id: 'w-btn', a: 'ard:D2', b: 'bb:a17', color: WIRE_COLORS.green },
      { id: 'w-btng', a: 'bb:a19', b: 'bb:tn19', color: WIRE_COLORS.black },
    ],
    steps: [
      ledPartsStep('D13'),
      ...ledWireSteps('D13', B('tel i verdhë', 'yellow wire')),
      {
        title: B('Butoni', 'The button'),
        text: B(
          'Butoni ka dy këmbë: në kolonën 17 dhe 19. Kur e shtyp, i lidh të dyja kolonat.',
          'The button has two legs: in column 17 and 19. Pressing it connects the two columns.',
        ),
        focus: ['bb:e17', 'bb:e19'],
      },
      {
        title: B('D2 → butoni', 'D2 → button'),
        text: B('Lidh pinin D2 me vrimën a17 (tel i gjelbër).', 'Connect pin D2 to hole a17 (green wire).'),
        wires: ['w-btn'],
        focus: ['ard:D2', 'bb:a17'],
      },
      {
        title: B('Butoni → GND', 'Button → GND'),
        text: B(
          'Lidh vrimën a19 me shinën −. Kur shtyp butonin, D2 lidhet me GND dhe lexon LOW.',
          'Connect hole a19 to the − rail. When you press the button, D2 connects to GND and reads LOW.',
        ),
        wires: ['w-btng'],
        focus: ['bb:a19', 'bb:tn19'],
      },
      {
        title: B('Nise dhe shtyp butonin', 'Run it and press the button'),
        text: B(
          'Shtyp ▶, pastaj mbaj të shtypur butonin në 3D (ose butonin “Shtyp butonin” poshtë pamjes).',
          'Press ▶, then hold the button in 3D (or the “Press button” control below the view).',
        ),
      },
    ],
    code: {
      sq: `// Mësimi 4: butoni ndez LED-in
const int buttonPin = 2;
const int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);  // rezistor i brendshëm drejt 5V
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int state = digitalRead(buttonPin);

  if (state == LOW) {          // i shtypur → lidhur me GND
    digitalWrite(ledPin, HIGH);
    Serial.println("Butoni: SHTYPUR");
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(100);
}
`,
      en: `// Lesson 4: a button turns on the LED
const int buttonPin = 2;
const int ledPin = 13;

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);  // internal resistor to 5V
  pinMode(ledPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int state = digitalRead(buttonPin);

  if (state == LOW) {          // pressed → connected to GND
    digitalWrite(ledPin, HIGH);
    Serial.println("Button: PRESSED");
  } else {
    digitalWrite(ledPin, LOW);
  }
  delay(100);
}
`,
    },
    explain: [
      B('INPUT_PULLUP e mban pinin HIGH kur butoni nuk shtypet.', 'INPUT_PULLUP keeps the pin HIGH while the button is not pressed.'),
      B('Kur shtyp butonin, pini lidhet me GND dhe digitalRead kthen LOW.', 'When you press the button, the pin connects to GND and digitalRead returns LOW.'),
      B('if (…) { … } else { … } zgjedh çfarë të bëjë sipas leximit.', 'if (…) { … } else { … } chooses what to do based on the reading.'),
    ],
    challenges: [
      B('Ndrysho INPUT_PULLUP në INPUT. Pse leximet bëhen të rastësishme? (pin “pluskues”)', 'Change INPUT_PULLUP to INPUT. Why do readings become random? (a “floating” pin)'),
      B('Bëje LED-in të ndizet kur butoni NUK është i shtypur.', 'Make the LED turn on when the button is NOT pressed.'),
      B('Numëro shtypjet dhe shkruaji në Serial Monitor.', 'Count the presses and print them in the Serial Monitor.'),
    ],
  },
  {
    id: 'alarm-flake',
    order: 5,
    level: 'intermediate',
    minutes: 25,
    title: B('Alarm zjarri: flakë + LED + buzzer', 'Fire alarm: flame + LED + buzzer'),
    summary: B(
      'Si në laborator: sensori KY-026 sheh flakën, LED-i blu ndizet dhe buzzer-i bie.',
      'Like in the lab: the KY-026 sensor sees a flame, the blue LED turns on and the buzzer sounds.',
    ),
    goal: B('Të bashkosh një sensor (hyrje) me dy dalje në një sistem të vërtetë alarmi.', 'Combine a sensor (input) with two outputs into a real alarm system.'),
    parts: [resistor(), led('blue'), buzzer(), flame()],
    inputs: { flame: true },
    projectId: 'alarm-zjarri',
    solution: [
      { id: 'f-vcc', a: 'flame:+', b: 'ard:5V', color: WIRE_COLORS.red },
      { id: 'f-gnd', a: 'flame:G', b: 'ard:GND2', color: WIRE_COLORS.black },
      { id: 'f-do', a: 'flame:DO', b: 'ard:D2', color: WIRE_COLORS.green },
      ...ledWires('ard:D7', WIRE_COLORS.blue),
      { id: 'w-bz', a: 'ard:D8', b: 'bb:a20', color: WIRE_COLORS.orange },
      { id: 'w-bzg', a: 'bb:a23', b: 'bb:tn23', color: WIRE_COLORS.black },
    ],
    steps: [
      {
        title: B('Sensori i flakës KY-026', 'The KY-026 flame sensor'),
        text: B(
          'Sensori ka 4 pina: AO (analog), G (GND), + (5V) dhe DO (dalje digjitale). Potenciometri blu cakton pragun. Kur sheh flakë, DO bëhet LOW dhe ndizet LED-i i dytë në modul.',
          'The sensor has 4 pins: AO (analog), G (GND), + (5V) and DO (digital output). The blue potentiometer sets the threshold. When it sees a flame, DO goes LOW and the module’s second LED turns on.',
        ),
        focus: ['flame:AO', 'flame:G', 'flame:+', 'flame:DO'],
      },
      {
        title: B('Rryma e sensorit', 'Power the sensor'),
        text: B(
          'Lidh + të sensorit me 5V (tel i kuq) dhe G me GND (tel i zi). LED-i i rrymës në modul ndizet.',
          'Connect the sensor’s + to 5V (red wire) and G to GND (black wire). The power LED on the module turns on.',
        ),
        wires: ['f-vcc', 'f-gnd'],
        focus: ['flame:+', 'ard:5V', 'flame:G', 'ard:GND2'],
      },
      {
        title: B('Sinjali DO → D2', 'Signal DO → D2'),
        text: B('Lidh DO të sensorit me pinin D2 (tel i gjelbër).', 'Connect the sensor’s DO to pin D2 (green wire).'),
        wires: ['f-do'],
        focus: ['flame:DO', 'ard:D2'],
      },
      {
        title: B('LED-i blu në D7', 'Blue LED on D7'),
        text: B(
          'Lidh D7 me a8 (rezistori), GND me shinën −, dhe a13 (katoda) me shinën −.',
          'Connect D7 to a8 (the resistor), GND to the − rail, and a13 (cathode) to the − rail.',
        ),
        wires: ['w-pin', 'w-gnd', 'w-ret'],
        focus: ['ard:D7', 'bb:a8', 'bb:a13'],
      },
      {
        title: B('Buzzer-i në D8', 'Buzzer on D8'),
        text: B('Lidh D8 me a20 (buzzer +) dhe a23 (buzzer −) me shinën −.', 'Connect D8 to a20 (buzzer +) and a23 (buzzer −) to the − rail.'),
        wires: ['w-bz', 'w-bzg'],
        focus: ['ard:D8', 'bb:a20', 'bb:a23'],
      },
      {
        title: B('Testo me flakë', 'Test with a flame'),
        text: B(
          'Shtyp ▶, pastaj afro flakën me rrëshqitësin “Flaka”. Kur kalon pragun, LED-i blu ndizet dhe buzzer-i bie.',
          'Press ▶, then bring the flame closer with the “Flame” slider. When it passes the threshold, the blue LED turns on and the buzzer sounds.',
        ),
      },
    ],
    code: {
      sq: `// Mësimi 5: alarm zjarri me KY-026
const int flamePin = 2;    // DO i sensorit
const int ledPin = 7;      // LED-i blu
const int buzzerPin = 8;   // buzzer aktiv

void setup() {
  pinMode(flamePin, INPUT);
  pinMode(ledPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int fire = digitalRead(flamePin);

  if (fire == LOW) {               // KY-026: LOW = ka flakë
    digitalWrite(ledPin, HIGH);
    digitalWrite(buzzerPin, HIGH);
    Serial.println("ZJARR! Flaka u detektua");
  } else {
    digitalWrite(ledPin, LOW);
    digitalWrite(buzzerPin, LOW);
  }
  delay(200);
}
`,
      en: `// Lesson 5: fire alarm with KY-026
const int flamePin = 2;    // sensor DO
const int ledPin = 7;      // blue LED
const int buzzerPin = 8;   // active buzzer

void setup() {
  pinMode(flamePin, INPUT);
  pinMode(ledPin, OUTPUT);
  pinMode(buzzerPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int fire = digitalRead(flamePin);

  if (fire == LOW) {               // KY-026: LOW = flame
    digitalWrite(ledPin, HIGH);
    digitalWrite(buzzerPin, HIGH);
    Serial.println("FIRE! Flame detected");
  } else {
    digitalWrite(ledPin, LOW);
    digitalWrite(buzzerPin, LOW);
  }
  delay(200);
}
`,
    },
    explain: [
      B('Sensori dërgon një sinjal digjital: HIGH = s’ka flakë, LOW = ka flakë (aktiv LOW).', 'The sensor sends a digital signal: HIGH = no flame, LOW = flame (active LOW).'),
      B('digitalRead(flamePin) e lexon atë sinjal çdo 200 ms.', 'digitalRead(flamePin) reads that signal every 200 ms.'),
      B('Nëse ka flakë, kodi ndez LED-in dhe buzzer-in; përndryshe i fik.', 'If there is a flame, the code turns on the LED and the buzzer; otherwise it turns them off.'),
      B('Në hardware të vërtetë, rrotullo potenciometrin blu derisa LED-i i sinjalit në modul të fiket pa flakë.', 'On real hardware, turn the blue potentiometer until the module’s signal LED is off with no flame.'),
    ],
    challenges: [
      B('Lexo edhe AO me analogRead(A0) dhe shfaq vlerën në Serial Monitor (lidh AO → A0).', 'Also read AO with analogRead(A0) and print it (connect AO → A0).'),
      B('Bëje alarmin të pulsojë (LED + buzzer ndizen e fiken) kur ka flakë.', 'Make the alarm pulse (LED + buzzer on and off) when there is a flame.'),
      B('Shiko projektin “Alarm zjarri” dhe ndërtoje në laborator.', 'Open the “Fire alarm” project and build it in the lab.'),
    ],
  },
  {
    id: 'semafor',
    order: 6,
    level: 'beginner',
    minutes: 20,
    title: B('Semafori me 3 LED', 'Traffic light with 3 LEDs'),
    summary: B(
      'I kuqi, i verdhi dhe i gjelbri ndizen me radhë, si në rrugë.',
      'Red, yellow and green light up in turn, like on the street.',
    ),
    goal: B(
      'Të kontrollosh tri dalje me radhë dhe të shkruash funksionin tënd.',
      'Control three outputs in sequence and write your own function.',
    ),
    parts: [
      resistor('r1', 'bb:b2', 'bb:b6'),
      led('red', 'led1', 'bb:d6', 'bb:d7'),
      resistor('r2', 'bb:b10', 'bb:b14'),
      led('yellow', 'led2', 'bb:d14', 'bb:d15'),
      resistor('r3', 'bb:b18', 'bb:b22'),
      led('green', 'led3', 'bb:d22', 'bb:d23'),
    ],
    solution: [
      { id: 't-gnd', a: 'ard:GND1', b: 'bb:tn3', color: WIRE_COLORS.black },
      { id: 't-red', a: 'ard:D12', b: 'bb:a2', color: WIRE_COLORS.red },
      { id: 't-redg', a: 'bb:a7', b: 'bb:tn7', color: WIRE_COLORS.black },
      { id: 't-yel', a: 'ard:D11', b: 'bb:a10', color: WIRE_COLORS.yellow },
      { id: 't-yelg', a: 'bb:a15', b: 'bb:tn15', color: WIRE_COLORS.black },
      { id: 't-grn', a: 'ard:D10', b: 'bb:a18', color: WIRE_COLORS.green },
      { id: 't-grng', a: 'bb:a23', b: 'bb:tn23', color: WIRE_COLORS.black },
    ],
    steps: [
      {
        title: B('Tri LED, tri rezistorë', 'Three LEDs, three resistors'),
        text: B(
          'Çdo LED ka rezistorin e vet 220 Ω: i kuqi në kolonat 2 → 6/7, i verdhi 10 → 14/15, i gjelbri 18 → 22/23. Çdo LED lidhet me një pin tjetër, që kodi t’i ndezë veç e veç.',
          'Each LED has its own 220 Ω resistor: red in columns 2 → 6/7, yellow 10 → 14/15, green 18 → 22/23. Each LED goes to a different pin so the code can turn them on separately.',
        ),
        focus: ['bb:d6', 'bb:d14', 'bb:d22'],
      },
      {
        title: B('GND te shina −', 'GND to the − rail'),
        text: B(
          'Lidh GND të Arduino-s me shinën − lart (kolona 3). Të tri LED-ët do ta përdorin këtë shinë.',
          'Connect the Arduino GND to the top − rail (column 3). All three LEDs will share this rail.',
        ),
        wires: ['t-gnd'],
        focus: ['ard:GND1', 'bb:tn3'],
      },
      {
        title: B('I kuqi në D12', 'Red on D12'),
        text: B(
          'Lidh D12 me a2 (rezistori i të kuqit), pastaj a7 (katoda) me shinën −.',
          'Connect D12 to a2 (the red resistor), then a7 (cathode) to the − rail.',
        ),
        wires: ['t-red', 't-redg'],
        focus: ['ard:D12', 'bb:a2', 'bb:a7'],
      },
      {
        title: B('I verdhi në D11', 'Yellow on D11'),
        text: B('Lidh D11 me a10, pastaj a15 me shinën −.', 'Connect D11 to a10, then a15 to the − rail.'),
        wires: ['t-yel', 't-yelg'],
        focus: ['ard:D11', 'bb:a10', 'bb:a15'],
      },
      {
        title: B('I gjelbri në D10', 'Green on D10'),
        text: B('Lidh D10 me a18, pastaj a23 me shinën −.', 'Connect D10 to a18, then a23 to the − rail.'),
        wires: ['t-grn', 't-grng'],
        focus: ['ard:D10', 'bb:a18', 'bb:a23'],
      },
      runStep,
    ],
    code: {
      sq: `// Mësimi 6: semafori
const int redPin = 12;
const int yellowPin = 11;
const int greenPin = 10;

// Funksioni ynë: ndez vetëm dritat që i japim
void setLights(int red, int yellow, int green) {
  digitalWrite(redPin, red);
  digitalWrite(yellowPin, yellow);
  digitalWrite(greenPin, green);
}

void setup() {
  pinMode(redPin, OUTPUT);
  pinMode(yellowPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  setLights(HIGH, LOW, LOW);    // I KUQ: ndal
  Serial.println("I kuq - ndal");
  delay(4000);

  setLights(HIGH, HIGH, LOW);   // I KUQ + I VERDHË: bëhu gati
  Serial.println("I kuq + i verdhë - gati");
  delay(1000);

  setLights(LOW, LOW, HIGH);    // I GJELBËR: ec
  Serial.println("I gjelbër - ec");
  delay(4000);

  setLights(LOW, HIGH, LOW);    // I VERDHË: kujdes
  Serial.println("I verdhë - kujdes");
  delay(1500);
}
`,
      en: `// Lesson 6: traffic light
const int redPin = 12;
const int yellowPin = 11;
const int greenPin = 10;

// Our own function: turns on only the lights we pass in
void setLights(int red, int yellow, int green) {
  digitalWrite(redPin, red);
  digitalWrite(yellowPin, yellow);
  digitalWrite(greenPin, green);
}

void setup() {
  pinMode(redPin, OUTPUT);
  pinMode(yellowPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  setLights(HIGH, LOW, LOW);    // RED: stop
  Serial.println("Red - stop");
  delay(4000);

  setLights(HIGH, HIGH, LOW);   // RED + YELLOW: get ready
  Serial.println("Red + yellow - get ready");
  delay(1000);

  setLights(LOW, LOW, HIGH);    // GREEN: go
  Serial.println("Green - go");
  delay(4000);

  setLights(LOW, HIGH, LOW);    // YELLOW: caution
  Serial.println("Yellow - caution");
  delay(1500);
}
`,
    },
    explain: [
      B('Çdo dritë ka pinin e vet: 12, 11 dhe 10.', 'Each light has its own pin: 12, 11 and 10.'),
      B(
        'setLights() është funksion që e shkruajmë vetë: me një rresht vendosim të tri dritat.',
        'setLights() is a function we write ourselves: one line sets all three lights.',
      ),
      B(
        'loop() kalon nëpër 4 gjendje: i kuq → i kuq + i verdhë → i gjelbër → i verdhë, pastaj fillon nga e para.',
        'loop() goes through 4 states: red → red + yellow → green → yellow, then starts over.',
      ),
      B('Një cikël zgjat 4 + 1 + 4 + 1.5 = 10.5 sekonda.', 'One cycle lasts 4 + 1 + 4 + 1.5 = 10.5 seconds.'),
    ],
    challenges: [
      B('Bëje dritën e gjelbër të zgjasë dyfish më shumë.', 'Make the green light last twice as long.'),
      B(
        'Shto “modin e natës”: vetëm i verdhi pulson çdo gjysmë sekonde.',
        'Add a “night mode”: only the yellow light blinks every half second.',
      ),
      B(
        'Bëje të gjelbrin të pulsojë 3 herë para se të bëhet i verdhë.',
        'Make the green light blink 3 times before it turns yellow.',
      ),
    ],
  },
  {
    id: 'laborator-i-lire',
    order: 7,
    level: 'intermediate',
    minutes: 30,
    title: B('Laborator i lirë', 'Free lab'),
    summary: B(
      'Të gjitha pjesët në tavolinë, pa udhëzime: lidh telat dhe shkruaj kodin tënd.',
      'All parts on the table, no instructions: wire them and write your own code.',
    ),
    goal: B('Të provosh idetë e tua para se t’i ndërtosh në laborator.', 'Try your own ideas before building them in the lab.'),
    parts: [
      resistor('r1', 'bb:b8', 'bb:b12'),
      led('red', 'led1', 'bb:d12', 'bb:d13'),
      resistor('r2', 'bb:i8', 'bb:i12'),
      led('green', 'led2', 'bb:g12', 'bb:g13'),
      buzzer('bz1', 'bb:e20', 'bb:e23'),
      button('btn1', 'bb:g20', 'bb:g22'),
      flame(),
    ],
    inputs: { flame: true, button: true },
    solution: [],
    steps: [
      {
        title: B('Pjesët', 'The parts'),
        text: B(
          'Ke dy LED me rezistorë (i kuqi lart, i gjelbri poshtë), një buzzer (kolonat 20/23), një buton (g20/g22) dhe sensorin e flakës. Lidhi si të duash te “Ndërto vetë” dhe shkruaj kodin.',
          'You have two LEDs with resistors (red at the top, green at the bottom), a buzzer (columns 20/23), a button (g20/g22) and the flame sensor. Wire them as you like in “Build it” and write the code.',
        ),
      },
    ],
    code: {
      sq: `// Laborator i lirë: shkruaj kodin tënd
void setup() {
  Serial.begin(9600);
  Serial.println("Përshëndetje nga Arduino!");
}

void loop() {

}
`,
      en: `// Free lab: write your own code
void setup() {
  Serial.begin(9600);
  Serial.println("Hello from Arduino!");
}

void loop() {

}
`,
    },
    explain: [
      B('Çdo LED ka nevojë për rezistor në seri.', 'Every LED needs a resistor in series.'),
      B('Lidh gjithmonë GND të pjesëve me GND të Arduino-s.', 'Always connect the parts’ GND to the Arduino GND.'),
    ],
    challenges: [
      B('Semafor me dy LED: i kuq 3 s, i gjelbër 3 s.', 'A two-LED traffic light: red 3 s, green 3 s.'),
      B('Butoni ndërron LED-in që ndriçon.', 'The button switches which LED is on.'),
    ],
  },
]

export function getLesson(id: string | undefined) {
  return lessons.find((l) => l.id === id)
}
