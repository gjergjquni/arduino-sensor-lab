"""Generates the 12 narration segments with ElevenLabs (three voices).

Reads video/script/narration.json and writes, per segment:
  video/public/voice/<id>.mp3          the audio
  video/public/voice/<id>.json         character timestamps (for subtitles)
Key: env ELEVENLABS_API_KEY (any value works where a proxy injects the real key).
Usage: python3 video/scripts/generate_voices.py [segment ids...]
"""
import base64
import json
import os
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, 'script', 'narration.json'), encoding='utf-8'))
out_dir = os.path.join(ROOT, 'public', 'voice')
os.makedirs(out_dir, exist_ok=True)
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
only = set(sys.argv[1:])
MAX_SECONDS = 28.5


def tts(seg, speed):
    voice = cfg['voices'][seg['narrator']]
    body = {
        'text': seg['text'],
        'model_id': 'eleven_multilingual_v2',
        'voice_settings': {'stability': 0.55, 'similarity_boost': 0.75, 'style': 0.15, 'use_speaker_boost': True, 'speed': speed},
    }
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice['voiceId']}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(),
        headers={'xi-api-key': key, 'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)


def duration(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]).decode())


for seg in cfg['segments']:
    if only and seg['id'] not in only:
        continue
    speed = 1.0
    for attempt in range(3):
        res = tts(seg, speed)
        mp3 = os.path.join(out_dir, f"{seg['id']}.mp3")
        open(mp3, 'wb').write(base64.b64decode(res['audio_base64']))
        d = duration(mp3)
        print(seg['id'], seg['narrator'], f'speed={speed:.2f}', f'{d:.2f}s', flush=True)
        if d <= MAX_SECONDS:
            break
        speed = min(1.15, speed * d / (MAX_SECONDS - 0.5))
    json.dump({'duration': d, 'speed': speed, 'alignment': res.get('alignment')}, open(os.path.join(out_dir, f"{seg['id']}.json"), 'w'))
