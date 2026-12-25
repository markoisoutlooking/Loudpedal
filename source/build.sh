#!/bin/bash
cd "$(dirname "$0")"; out=${1:-dist/Loud_Pedal.html}; LC_ALL=C; export LC_ALL; cat src/[0-9]* > "$out"; echo "$out $(wc -c <"$out")"
