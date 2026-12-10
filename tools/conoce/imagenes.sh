#!/bin/bash
# Genera las imágenes de app/conoce/img/ (AVIF + WebP, dos anchos) a partir de las capturas.
set -e
C=${CAPTURAS:-/tmp/conoce-capturas}   # carpeta de salida de capturas.py
O="$(cd "$(dirname "$0")/../.." && pwd)/app/conoce/img"
mkdir -p "$O"
rm -f "$O"/*
mk() { # src nombre ancho
  magick "$1" -resize "$3x" -strip -quality 74 -define webp:method=6 "$O/$2-$3.webp"
  magick "$1" -resize "$3x" -strip -quality 52 -define heic:speed=2 "$O/$2-$3.avif"
}
for L in es en; do
  for n in inicio noticias crisis; do mk "$C/$L/$n.png" "$n-$L" 390; mk "$C/$L/$n.png" "$n-$L" 780; done
  mk "$C/$L/semana.png" "semana-$L" 358; mk "$C/$L/semana.png" "semana-$L" 716
  # el recorte del informe no trae margen: se le da uno blanco para que el texto no toque el borde
  magick "$C/$L/informe.png" -bordercolor white -border 36 "$C/$L/informe-margen.png"
  mk "$C/$L/informe-margen.png" "informe-$L" 360; mk "$C/$L/informe-margen.png" "informe-$L" 720
  mk "$C/$L/computador.png" "computador-$L" 960; mk "$C/$L/computador.png" "computador-$L" 1600
  mk "$C/$L/computador-dinero.png" "dinero-$L" 650; mk "$C/$L/computador-dinero.png" "dinero-$L" 1298
done
ls -la "$O" | awk '{print $5, $9}'
du -sh "$O"
