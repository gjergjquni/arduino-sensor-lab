"""Fits segments that run past 28.5 s into their 30 s scene.

eleven_v3 ignores the speed setting, so a long take is sped up locally with
ffmpeg atempo (pitch kept) and its character timestamps are scaled to match.
The untouched take is kept as <id>.raw.mp3. Usage: VOICE_LANG=sq python3 scripts/fit_voices.py
"""
import json
import os
import shutil
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = os.environ.get('VOICE_LANG', 'en')
d = os.path.join(ROOT, 'public', 'voice' if LANG == 'en' else f'voice-{LANG}')
TARGET = 28.3

for f in sorted(os.listdir(d)):
    if not f.endswith('.json'):
        continue
    sid = f[:-5]
    meta = json.load(open(os.path.join(d, f)))
    mp3, raw = os.path.join(d, f'{sid}.mp3'), os.path.join(d, f'{sid}.raw.mp3')
    if meta['duration'] <= 28.5 and not os.path.exists(raw):
        continue
    if not os.path.exists(raw):
        shutil.move(mp3, raw)
    src_dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw]))
    tempo = src_dur / TARGET
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'atempo={tempo:.4f}', '-c:a', 'libmp3lame', '-b:a', '128k', mp3], check=True)
    a = meta.get('raw_alignment') or meta['alignment']
    meta['raw_alignment'] = a
    meta['alignment'] = {**a, **{k: [t / tempo for t in a[k]] for k in ('character_start_times_seconds', 'character_end_times_seconds')}}
    meta['duration'] = src_dur / tempo
    meta['atempo'] = round(tempo, 4)
    json.dump(meta, open(os.path.join(d, f), 'w'))
    print(sid, f'atempo {tempo:.3f}', f'{src_dur:.2f}s -> {meta["duration"]:.2f}s')
