"""Original soundtrack + sound effects + narration mix for the 360 s video.

Everything here is synthesised (no samples, no licences needed):
  * music: D-minor progression (Dm – B♭ – F – C), pad + arpeggio + bass + light
    percussion, arranged by section (curious → exploratory → technical →
    dynamic → conclusive)
  * effects: RC522/buzzer-style scan beep (the firmware's 80 ms beepOk),
    UI clicks, wire clicks, data blips, scene whooshes, cabinet door
  * narration: public/voice/sNN.mp3, loudness-matched per voice, placed at
    scene start + 1 s; music ducks under speech
Writes out/music.wav, out/sfx.wav, out/voice.wav and out/mix.wav (48 kHz stereo).
"""
import json
import os
import subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 360.0
N = int(SR * DUR)
rng = np.random.default_rng(302)
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)


def t_axis(n):
    return np.arange(n) / SR


def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(buf, start, sig, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= len(buf):
        return
    sig = sig[: len(buf) - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * l
    buf[i:i + len(sig), 1] += sig * r


# ---------------------------------------------------------------- music
CHORDS = [  # Dm, Bb, F, C  (root, third, fifth, octave/colour)
    [50, 53, 57, 62, 65],
    [46, 50, 53, 58, 62],
    [53, 57, 60, 65, 69],
    [48, 52, 55, 60, 64],
]
CH = 8.0  # seconds per chord
BPM = 96
BEAT = 60 / BPM


def section_levels(t):
    """pad, arp, bass, perc, shimmer levels at time t (s)."""
    keys = [
        (0, (0.55, 0.0, 0.0, 0.0, 0.35)),
        (28, (0.6, 0.0, 0.0, 0.0, 0.3)),
        (32, (0.55, 0.32, 0.0, 0.0, 0.2)),   # exploratory
        (88, (0.5, 0.35, 0.1, 0.0, 0.15)),
        (92, (0.45, 0.3, 0.32, 0.12, 0.1)),  # technical
        (178, (0.45, 0.3, 0.35, 0.15, 0.1)),
        (182, (0.5, 0.36, 0.4, 0.3, 0.12)),  # dynamic
        (298, (0.5, 0.36, 0.4, 0.3, 0.12)),
        (302, (0.62, 0.22, 0.25, 0.08, 0.3)),  # conclusive
        (345, (0.6, 0.12, 0.15, 0.0, 0.3)),
        (360, (0.0, 0.0, 0.0, 0.0, 0.0)),
    ]
    ts = [k[0] for k in keys]
    vals = np.array([k[1] for k in keys])
    return np.array([np.interp(t, ts, vals[:, j]) for j in range(5)])


music = np.zeros((N, 2))
n_chords = int(np.ceil(DUR / CH))
# pad: detuned soft saws (few harmonics), slow swell per chord
for c in range(n_chords):
    start = c * CH
    notes = CHORDS[c % 4] if start < 352 else [50, 54, 57, 62, 66]  # final: D major lift
    n = int((CH + 2.5) * SR)
    t = t_axis(n)
    sig = np.zeros(n)
    for k, m in enumerate(notes):
        f = midi(m)
        for det in (-0.12, 0.0, 0.11):
            ff = f * 2 ** (det / 12)
            for h, amp in ((1, 1.0), (2, 0.32), (3, 0.14), (4, 0.06)):
                sig += amp * np.sin(2 * np.pi * ff * h * t + rng.uniform(0, 6.28)) / (1 + k * 0.25)
    sig *= env_adsr(n, 2.2, 2.6) * 0.022
    lv = section_levels(start + CH / 2)[0]
    add(music, start, sig, pan=-0.15 if c % 2 else 0.15, gain=lv)

# shimmer: high sine bells on chord tones
for c in range(n_chords):
    for k in range(4):
        st = c * CH + k * 2.0 + 0.5
        m = CHORDS[c % 4][(k + c) % 5] + 24
        n = int(2.8 * SR)
        t = t_axis(n)
        sig = np.sin(2 * np.pi * midi(m) * t) * np.exp(-t * 1.6) * 0.03
        add(music, st, sig, pan=rng.uniform(-0.6, 0.6), gain=section_levels(st)[4])

# arpeggio: plucked tones, 8th notes
step = BEAT / 2
for i in range(int(DUR / step)):
    st = i * step
    lv = section_levels(st)[1]
    if lv < 0.01:
        continue
    c = int(st // CH) % 4
    pattern = [0, 2, 4, 3, 1, 2, 4, 2]
    m = CHORDS[c][pattern[i % 8]] + 12
    n = int(0.6 * SR)
    t = t_axis(n)
    f = midi(m)
    sig = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 7) * 0.05
    add(music, st, sig, pan=0.35 if i % 2 else -0.35, gain=lv)

# bass pulse: root on 8ths, soft
for i in range(int(DUR / step)):
    st = i * step
    lv = section_levels(st)[2]
    if lv < 0.01:
        continue
    c = int(st // CH) % 4
    m = CHORDS[c][0] - 12
    n = int(step * SR)
    t = t_axis(n)
    f = midi(m)
    sig = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 5) * 0.09
    sig *= env_adsr(n, 0.005, 0.03)
    add(music, st, sig, gain=lv * (1.0 if i % 2 == 0 else 0.7))

# percussion: soft kick on beats, closed hat on off-beats
for i in range(int(DUR / BEAT)):
    st = i * BEAT
    lv = section_levels(st)[3]
    if lv < 0.01:
        continue
    n = int(0.35 * SR)
    t = t_axis(n)
    f = 110 * np.exp(-t * 18) + 45
    kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.22
    add(music, st, kick, gain=lv)
    hn = int(0.06 * SR)
    hat = rng.standard_normal(hn) * np.exp(-t_axis(hn) * 70) * 0.03
    hat = np.diff(np.concatenate([[0], hat]))  # crude high-pass
    add(music, st + BEAT / 2, hat, pan=0.3, gain=lv)

music[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]

# ---------------------------------------------------------------- effects
sfx = np.zeros((N, 2))


def beep(start, ms=80, f=2700, gain=0.16):
    n = int(ms / 1000 * SR)
    t = t_axis(n)
    s = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + 0.5 * np.sin(2 * np.pi * f * t)
    add(sfx, start, s * env_adsr(n, 0.003, 0.01), gain=gain)


def click(start, gain=0.25, pan=0.0):
    n = int(0.025 * SR)
    t = t_axis(n)
    s = rng.standard_normal(n) * np.exp(-t * 400) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 300)
    add(sfx, start, s, pan=pan, gain=gain)


def blip(start, f=1200, gain=0.05):
    n = int(0.07 * SR)
    t = t_axis(n)
    add(sfx, start, np.sin(2 * np.pi * (f + 600 * t / t[-1]) * t) * np.exp(-t * 40), pan=rng.uniform(-0.4, 0.4), gain=gain)


def whoosh(start, dur=0.9, gain=0.06):
    n = int(dur * SR)
    t = t_axis(n)
    noise = rng.standard_normal(n)
    # sweep a band by mixing low-passed copies
    lo = np.convolve(noise, np.ones(40) / 40, mode='same')
    s = (noise - lo) * np.sin(np.pi * t / dur) ** 2
    add(sfx, start - dur / 2, s, gain=gain)


def door(start, gain=0.12):
    n = int(1.2 * SR)
    t = t_axis(n)
    f = 70 + 25 * np.sin(2 * np.pi * 1.3 * t)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.5) * 0.6
    s += np.convolve(rng.standard_normal(n), np.ones(200) / 200, mode='same') * np.exp(-t * 3) * 2
    add(sfx, start, s, gain=gain)


for k in range(1, 12):
    whoosh(k * 30.0)
door(200 / 30)
# wire connections in scene 5 (frames from scene start; IRQ step skipped)
for k in range(8):
    if k == 4:
        continue
    click(120 + (220 + k * 50 + 40) / 30, gain=0.3, pan=-0.2)
click(120 + 760 / 30, gain=0.35)  # USB plug
# scene 6: tag reaches the reader, UID travels
beep(150 + 120 / 30)
for i in range(14):
    blip(150 + 125 / 30 + i * 0.4, f=900 + 80 * i)
# the four scans (scene frame of the tag reaching the reader)
SCANS = [180 + 250 / 30, 210 + 230 / 30, 270 + 160 / 30, 270 + (380 + 140) / 30]
for s in SCANS:
    click(s - 0.02, gain=0.2, pan=0.2)  # "Simulate a scan" click in the footage
    beep(s + 0.05)
    blip(s + 0.5, f=1400, gain=0.06)
    blip(s + 1.5, f=1700, gain=0.06)

# ---------------------------------------------------------------- narration
LANG = os.environ.get('VOICE_LANG', 'en')  # 'sq' = Albanian narration
SFX = '' if LANG == 'en' else f'-{LANG}'
cfg = json.load(open(os.path.join(ROOT, 'script', 'narration.json' if LANG == 'en' else f'narration.{LANG}.json'), encoding='utf-8'))
voice = np.zeros((N, 2))
speech_mask = np.zeros(N)
for seg in cfg['segments']:
    mp3 = os.path.join(ROOT, 'public', 'voice' if LANG == 'en' else f'voice-{LANG}', f"{seg['id']}.mp3")
    if not os.path.exists(mp3):
        continue
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', mp3,
        '-af', 'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=9,aresample=48000',
        '-ac', '1', '-f', 'f32le', '-',
    ])
    v = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    st = seg['start'] + 1.0
    end = st + len(v) / SR
    if end > seg['start'] + 30:
        raise SystemExit(f"{seg['id']} overruns its 30 s scene ({end:.2f}s)")
    add(voice, st, v, gain=1.0)
    i0, i1 = int(st * SR), int(end * SR)
    speech_mask[i0:i1] = 1

# ducking envelope (smooth 0.4 s)
k = int(0.4 * SR)
smooth = np.convolve(speech_mask, np.ones(k) / k, mode='same')
duck = 1.0 - 0.55 * smooth
music *= duck[:, None]


def write(name, x):
    x = np.clip(x, -1, 1)
    pcm = (x * 32767).astype('<i2').tobytes()
    path = os.path.join(ROOT, 'out', name)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', path], input=pcm, check=True)
    return path


mix = music * 2.1 + sfx * 0.8 + voice * 0.95
peak = np.max(np.abs(mix))
if peak > 0.98:
    mix *= 0.98 / peak
write(f'music{SFX}.wav', music)
write(f'sfx{SFX}.wav', sfx)
write(f'voice{SFX}.wav', voice)
write(f'mix{SFX}.wav', mix)
print('mix written; peak', round(float(peak), 3), '| voices:', int(speech_mask.sum() / SR), 's of speech')
