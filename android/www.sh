#!/bin/sh
# Builds the game from source into the app. Run from anywhere: sh android/www.sh
set -e
cd "$(dirname "$0")"
W="$PWD/app/src/main/assets/www"
rm -rf "$PWD/app/src/main/assets/www"
mkdir -p "$W"
(cd ../source && python3 split/split.py src "$W/" && node split/build-voice.mjs src "$W/")
cp app.js "$W/app.js"
python3 - "$W/index.html" <<'P'
import sys
p = sys.argv[1]; t = open(p, encoding="utf-8").read(); i = t.rfind("</body>")
i = i if i >= 0 else len(t)
open(p, "w", encoding="utf-8").write(t[:i] + '<script src="app.js"></script>\n' + t[i:])
P
