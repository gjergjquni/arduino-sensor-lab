"""Generates the 12 narration segments with ElevenLabs (three voices).

Reads video/script/narration.json and writes, per segment:
  video/public/voice/<id>.mp3          the audio
  video/public/voice/<id>.json         character timestamps (for subtitles)
Key: env ELEVENLABS_API_KEY (any value works where a proxy injects the real key).
Usage: [VOICE_LANG=sq] python3 video/scripts/generate_voices.py [segment ids...]
"""
import base64
import json
import os
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = os.environ.get('VOICE_LANG', 'en')  # 'sq' = Albanian version
SFX = '' if LANG == 'en' else f'.{LANG}'
cfg = json.load(open(os.path.join(ROOT, 'script', f'narration{SFX}.json'), encoding='utf-8'))
out_dir = os.path.join(ROOT, 'public', 'voice' if LANG == 'en' else f'voice-{LANG}')
# multilingual_v2 has no Albanian; eleven_v3 reads it (auto-detected: the API
# refuses language_code 'sq', so Albanian is not an officially listed language)
MODEL = os.environ.get('VOICE_MODEL', 'eleven_multilingual_v2' if LANG == 'en' else 'eleven_v3')
os.makedirs(out_dir, exist_ok=True)
key = os.environ.get('ELEVENLABS_API_KEY', 'proxy-injected')
only = set(sys.argv[1:])
MAX_SECONDS = 28.5


def tts(seg, speed):
    voice = cfg['voices'][seg['narrator']]
    tag = cfg.get('styleTag', '')
    body = {
        'text': f"{tag} {seg['text']}" if tag else seg['text'],
        'model_id': MODEL,
        'voice_settings': {'stability': voice.get('stability', 0.55 if MODEL != 'eleven_v3' else 0.5), 'similarity_boost': 0.75, 'style': 0.15, 'use_speaker_boost': True, 'speed': speed},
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
        if d <= MAX_SECONDS or MODEL == 'eleven_v3':  # v3 ignores speed: fit_voices.py fixes length
            break
        speed = min(1.15, speed * d / (MAX_SECONDS - 0.5))
    al = res.get('alignment')
    tag = cfg.get('styleTag', '')
    if al and tag and ''.join(al['characters']).startswith(tag):
        n = len(tag) + 1  # the direction tag is not spoken: drop it from the timing
        al = {k: v[n:] for k, v in al.items()}
    json.dump({'duration': d, 'speed': speed, 'alignment': al}, open(os.path.join(out_dir, f"{seg['id']}.json"), 'w'))
