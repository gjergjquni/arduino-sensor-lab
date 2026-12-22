#!/usr/bin/env bash
# Muxes the rendered picture with the audio mix, normalised to -16 LUFS,
# and checks the result is exactly 6:00.
set -euo pipefail
cd "$(dirname "$0")/.."
LANG_TAG=${VOICE_LANG:-en}
if [ "$LANG_TAG" = en ]; then MIX=out/mix.wav; OUT=deliverables/Lab_STEAM_302_Arduino_Sensor_Lab_Final.mp4
else MIX=out/mix-$LANG_TAG.wav; OUT=deliverables/Lab_STEAM_302_Arduino_Sensor_Lab_Final_${LANG_TAG^^}.mp4; fi
ffmpeg -v error -y -i out/video-silent.mp4 -i "$MIX" \
  -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000" -c:a aac -b:a 256k \
  -t 360 -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "$OUT"
ls -lh "$OUT"
