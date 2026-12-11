#!/bin/bash
# Genera app/aprende/img/ (AVIF + WebP, dos anchos) a partir de las capturas de tools/aprende/capturas.py.
set -e
C=${CAPTURAS:-/tmp/aprende-capturas}
O="$(cd "$(dirname "$0")/../.." && pwd)/app/aprende/img"
mkdir -p "$O"
rm -f "$O"/*
mk() { # src nombre ancho
  magick "$1" -resize "$3x" -strip -quality 74 -define webp:method=6 "$O/$2-$3.webp"
  magick "$1" -resize "$3x" -strip -quality 52 -define heic:speed=2 "$O/$2-$3.avif"
}
for n in inversiones reparto ahorro plazo crisis; do mk "$C/$n.png" "$n" 360; mk "$C/$n.png" "$n" 720; done
for f in "$O"/*.webp; do magick identify -format "%f %wx%h\n" "$f"; done
du -sh "$O"
