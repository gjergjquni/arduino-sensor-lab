# Lab STEAM 302: presentation video

This folder holds the six-minute presentation video for Arduino Sensor Lab / LabTrack.
It is a separate project from the website: nothing here is built or deployed with the app.

## Deliverables (`deliverables/`)

| File | What |
|---|---|
| `Lab_STEAM_302_Arduino_Sensor_Lab_Final.mp4` | Final video: 6:00, 1920×1080, 30 fps, H.264 + AAC, burned-in English subtitles. Not committed (too large for git); rebuild it with the steps below. |
| `Lab_STEAM_302_Arduino_Sensor_Lab.en.srt` | English subtitles (the same cues as the burned-in ones) |
| `voice/*_voiceover.wav` | One full-length 360 s narration track per team member |
| `Lab_STEAM_302_thumbnail.png` | Presentation thumbnail |
| `STORYBOARD.md` | Timestamped scene list, plus what is real and what is simulated |
| `FOOTAGE_TO_RECORD.md` | Physical shots still to film, and how to drop them in |

## Pipeline

```
capture/capture.cjs          Playwright: real app footage → public/footage/
scripts/generate_voices.py   ElevenLabs: 12 segments, 3 voices → public/voice/
scripts/make_cues.py         subtitle cues from the voice timestamps → src/data/cues.json + SRT
scripts/make_audio.py        original synthesised score + SFX + narration mix → out/mix.wav
scripts/render.mjs           Remotion render (React + three.js) → out/video-silent.mp4
scripts/finalize.sh          mux + loudness normalisation → deliverables/…Final.mp4
```

- Scenes: `src/scenes/*.tsx`, each exactly 900 frames.
- 3D hardware model, to scale and wired as in the firmware: `src/three/Hardware.tsx`.
- Credits and real-footage slots: `src/config.ts`.

## Rebuild

```bash
cd video && npm install
```

```bash
# website footage (needs the app running in demo mode in another terminal:
#   VITE_BACKEND=demo npx vite --port 5173   from the repository root)
node capture/capture.cjs
```

```bash
ELEVENLABS_API_KEY=... python3 scripts/generate_voices.py      # optional: only to change the narration
```

```bash
python3 scripts/make_cues.py && python3 scripts/make_audio.py && python3 scripts/export_voice_tracks.py
```

```bash
node scripts/render.mjs video && node scripts/render.mjs thumbnail && bash scripts/finalize.sh
```

Preview and edit interactively with `npx remotion studio src/index.ts`.

`scripts/render.mjs` points to the Chromium in this cloud container. On your own computer, delete the
`browserExecutable` lines (in `render.mjs` and `remotion.config.ts`) so Remotion uses its own browser.

## Notes

- Remotion's licence is free for individuals and teams of up to three people, which covers this student project.
- Voices: ElevenLabs "Will" (Gjergj), "Sarah" (Jeta), "Alice" (Armelë), model `eleven_multilingual_v2`.
- Fonts (Outfit, Source Sans 3, JetBrains Mono, the website's own) are bundled from npm (`@fontsource`).
