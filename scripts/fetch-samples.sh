#!/usr/bin/env bash
# Baja las muestras de piano y de bajo eléctrico de los juegos (FluidR3_GM, de Frank Wen, CC BY 3.0; ver
# THIRD_PARTY_NOTICES.md) a apps/playground/public/samples/. Las de guitarra de nailon ya están en el repo y son las
# mismas de acordia_render. Solo hace falta correrlo para regenerarlas: los mp3 quedan versionados.
# Fuente: https://github.com/gleitz/midi-js-soundfonts (FluidR3_GM convertido a mp3).
set -euo pipefail
cd "$(dirname "$0")/.."
BASE="https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM"
FLAT=(C Db D Eb E F Gb G Ab A Bb B)
fetch() {  # instrumento de origen, carpeta de destino, nota MIDI mínima, nota MIDI máxima
  local inst="$1" dest="apps/playground/public/samples/$2" lo="$3" hi="$4" m name
  mkdir -p "${dest}"
  for m in $(seq "${lo}" "${hi}"); do
    name="${FLAT[$((m % 12))]}$((m / 12 - 1))"
    [ -s "${dest}/${name}.mp3" ] && continue
    curl -fsS --retry 2 -o "${dest}/${name}.mp3" "${BASE}/${inst}-mp3/${name}.mp3"
  done
  echo "$2: $(ls "${dest}" | wc -l | tr -d ' ') notas, $(du -sh "${dest}" | cut -f1)"
}
fetch acoustic_grand_piano piano 36 84      # C2 a C6
fetch electric_bass_finger bass-electric 28 72  # E1 a C5: las notas de los juegos neutros también suenan
