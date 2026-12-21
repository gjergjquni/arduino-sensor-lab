"""Exports one full-length (360 s) voice-over track per narrator, each segment
placed at its scene time, silence elsewhere: deliverables/voice/<name>.wav."""
import json
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, 'script', 'narration.json'), encoding='utf-8'))
out = os.path.join(ROOT, 'deliverables', 'voice')
os.makedirs(out, exist_ok=True)
for key, v in cfg['voices'].items():
    segs = [s for s in cfg['segments'] if s['narrator'] == key]
    inputs, filters = [], []
    for i, s in enumerate(segs):
        inputs += ['-i', os.path.join(ROOT, 'public', 'voice', f"{s['id']}.mp3")]
        ms = int((s['start'] + 1.0) * 1000)
        filters.append(f'[{i}:a]highpass=f=70,loudnorm=I=-18:TP=-2,aresample=48000,adelay={ms}|{ms}[a{i}]')
    mix = ''.join(f'[a{i}]' for i in range(len(segs))) + f'amix=inputs={len(segs)}:normalize=0,apad[o]'
    name = v['name'].replace('ç', 'c').replace('Ç', 'C').replace('ë', 'e').replace(' ', '_')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filters + [mix]), '-map', '[o]', '-ac', '1', '-t', '360',
                    os.path.join(out, f'{name}_voiceover.wav')], check=True)
    print(name, [s['id'] for s in segs])
