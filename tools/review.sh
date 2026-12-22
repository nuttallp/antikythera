#!/bin/zsh
# tools/review.sh OUTDIR shot+sec,shot+sec,...   Renders review stills and a contact sheet.
cd "${0:h}/.." || exit 1
out="$1"; shots="$2"; cols="${3:-3}"; w="${4:-660}"
AK_MEM_GB=4 nice -n 10 node tools/filmstills.mjs "$out" 1280 720 "${N:-32}" "$shots" | tail -1
.venv/bin/python tools/sheet.py "$out" "$out/sheet.png" "$cols" "$w" ${(s:,:)shots}
