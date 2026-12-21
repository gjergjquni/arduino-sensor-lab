# Physical footage still to record

The video works without these clips: every slot shows a clearly labelled 3D animation instead.
Recording them turns the central moment of the presentation into real evidence.

## Before you record

- [ ] Flash `firmware/labtrack_reader/labtrack_reader.ino` (MFRC522 1.4.x by GithubCommunity). In the Serial Monitor at 9600 baud you should see `READY LabTrack v2`, then `RC522:OK 0x91/0x92/0x88`. **Close the Serial Monitor afterwards.**
- [ ] Check the wiring against the table: SDA→D10, SCK→D13, MOSI→D11, MISO→D12, RST→D9, GND→GND, **3.3V→3.3V**, IRQ left free.
- [ ] Sign in with an authorised professor account. On `/labtrack/counter`, click **Connect reader** (Chrome or Edge), choose the port, and check that it shows "RFID reader connected".
- [ ] Link the blue fob to **37 Sensor Kit #1** and the white card to **iPad #1**. To do this, scan the unknown tag, then click "Link tag … to this" on the card.
- [ ] Choose a borrower who has agreed to be shown (Quick mode needs one). Both items must show "IN THE LAB".
- [ ] Click **Start counting from zero**. This only resets the on-screen window: it does not delete history or close open loans.
- [ ] Keep test scans apart from real lab records. Use the demo backend, or reset afterwards with the professor's agreement.
- [ ] Make sure no passwords, API keys or private student data are visible on screen.

## Clips (1080p or 4K, 30 fps, landscape, steady tripod, reader in sharp focus)

| File to create | Shot | Length | Replaces |
|---|---|---|---|
| `public/real/scan1.mp4` | Close-up of the RC522. The blue fob (Sensor Kit) moves in, pauses about 1 s, and leaves. Keep the beep audible. | 6–8 s | Scene 7, left panel |
| `public/real/scan2.mp4` | The white card (iPad) is scanned the same way. | 6–8 s | Scene 8, left panel |
| `public/real/scan3.mp4` | The blue fob again (kit returned). | 5–6 s | Scene 10, first half |
| `public/real/scan4.mp4` | The white card again (iPad returned). | 5–6 s | Scene 10, second half |
| `screen/counter-real.mp4` | Screen recording of `/labtrack/counter` during the four scans, in English. | whole sequence | Optional: centre panel |
| `screen/arduino-ide.mp4` | Arduino IDE: sketch open, Upload, Serial Monitor at 9600 showing READY / RC522:OK / UID (mask the UID). | 15–20 s | Optional: scene 6 code panel |
| `photo/team.jpg` | Real photo of the three team members, if you want one in scene 12. | – | Optional |

**Best option:** film the reader and the laptop screen in the same shot, or with two cameras at once. That proves the scan causes the counter change.

## Putting a clip in

1. Copy the clip to `video/public/real/scan1.mp4` (and the others).
2. In `video/src/config.ts`, set `REAL_FOOTAGE.scan1 = 'real/scan1.mp4'` (and the others).
3. Each clip appears 100 frames (3.3 s) before the tag touches the reader. Trim it so the touch happens about 3.3 s in.
4. Re-render (see `README.md`). When a slot shows real footage, the "3D ANIMATION" label disappears automatically. If you replace the centre panel with your own recording, remove the "SIMULATED SCANS" badge in `src/scenes/Demo.tsx`.
