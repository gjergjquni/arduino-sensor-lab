"""Builds subtitle cues from the narration.

Uses the ElevenLabs character timestamps (public/voice/<id>.json) when they
exist; otherwise estimates timing at a natural pace so the video and the SRT
still line up. Writes src/data/cues.json and deliverables/subtitles.srt.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = os.environ.get('VOICE_LANG', 'en')  # 'sq' = Albanian narration
SFX = '' if LANG == 'en' else f'.{LANG}'
VOICE_DIR = 'voice' if LANG == 'en' else f'voice-{LANG}'
cfg = json.load(open(os.path.join(ROOT, 'script', f'narration{SFX}.json'), encoding='utf-8'))
VOICE_OFFSET = 1.0  # narration starts 1 s into each 30 s scene
WPS = 2.45          # estimated pace without audio (~147 words/min)
MAX = 84            # characters per cue (two lines of ~42)


def chunks(text):
    out = []
    for sent in re.split(r'(?<=[.?!])\s+', text.strip()):
        words, cur = sent.split(), ''
        for w in words:
            if cur and len(cur) + 1 + len(w) > MAX:
                out.append(cur)
                cur = w
            else:
                cur = f'{cur} {w}'.strip()
        if cur:
            out.append(cur)
    # balance: avoid a tiny last chunk in a sentence
    return out


def two_lines(s):
    if len(s) <= 42:
        return s
    mid = len(s) // 2
    best = min((i for i, c in enumerate(s) if c == ' '), key=lambda i: abs(i - mid))
    return s[:best] + '\n' + s[best + 1:]


cues = []
for seg in cfg['segments']:
    base = seg['start'] + VOICE_OFFSET
    text = seg['text']
    parts = chunks(text)
    voice_json = os.path.join(ROOT, 'public', VOICE_DIR, f"{seg['id']}.json")
    align = None
    audio_dur = None
    if os.path.exists(voice_json):
        meta = json.load(open(voice_json)) or {}
        align = meta.get('alignment')
        audio_dur = meta.get('duration')
        if align and ''.join(align['characters']).strip() != text.strip():
            align = None  # audio was made from other text: fall back to its length
    pos = 0
    if align:
        chars = align['characters']
        starts = align['character_start_times_seconds']
        ends = align['character_end_times_seconds']
        spoken = ''.join(chars)
    total_chars = sum(len(p) for p in parts)
    dur_est = (audio_dur - 0.3) if audio_dur else len(text.split()) / WPS
    t = 0.0
    for p in parts:
        if align:
            i = spoken.find(p.split()[0], pos)
            j = i + len(p) - 1
            a, b = starts[max(0, i)], ends[min(len(ends) - 1, j)]
            pos = j
        else:
            a = t
            b = t + dur_est * len(p) / total_chars
            t = b
        cues.append({'start': round(base + a, 3), 'end': round(base + b + 0.15, 3), 'text': two_lines(p), 'narrator': seg['narrator']})

# no overlaps
for k in range(len(cues) - 1):
    cues[k]['end'] = min(cues[k]['end'], cues[k + 1]['start'] - 0.04)

os.makedirs(os.path.join(ROOT, 'src', 'data'), exist_ok=True)
json.dump(cues, open(os.path.join(ROOT, 'src', 'data', f'cues{SFX}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def ts(x):
    ms = int(round(x * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


os.makedirs(os.path.join(ROOT, 'deliverables'), exist_ok=True)
names = {k: v['name'] for k, v in cfg['voices'].items()}
with open(os.path.join(ROOT, 'deliverables', f'Lab_STEAM_302_Arduino_Sensor_Lab.{LANG}.srt'), 'w', encoding='utf-8') as f:
    for n, c in enumerate(cues, 1):
        f.write(f"{n}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n\n")
print(len(cues), 'cues', 'timed from audio' if any(os.path.exists(os.path.join(ROOT, 'public', VOICE_DIR, f"{s['id']}.json")) for s in cfg['segments']) else 'estimated')
