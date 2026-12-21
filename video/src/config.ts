/**
 * Credits and production switches. Edit here, then re-render.
 */
export const CREDITS = {
  title: 'Lab STEAM 302',
  subtitle: 'From Physical to Digital',
  project: 'Arduino Sensor Lab · LabTrack',
  university: 'University of Prishtina',
  academicUnit: 'FShMN', // as shown on the website's landing page
  lab: 'Lab STEAM 302 · Faculty of Education',
  course: 'Internet of Things (IoT)',
  // Spelling as on the website (src/pages/CreatorsPage.tsx). The brief wrote "Nuci-Pireva": confirm before presenting.
  professor: 'Prof. Ass. Krenare Nuqi-Pireva',
  website: 'arduino-sensor-lab.vercel.app',
  github: 'github.com/gjergjquni/arduino-sensor-lab',
  team: ['Gjergj Çuni', 'Jeta Krasniqi', 'Armelë Thaçi'],
  date: 'December 2026',
}

/**
 * Real hardware footage. Put a clip in public/real/ and set its path here
 * (e.g. 'real/scan1.mp4'); the split-screen then shows it instead of the
 * clearly labelled 3D animation.
 */
export const REAL_FOOTAGE: Record<'scan1' | 'scan2' | 'scan3' | 'scan4', string | null> = {
  scan1: null,
  scan2: null,
  scan3: null,
  scan4: null,
}
