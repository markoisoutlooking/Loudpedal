#!/bin/bash
# mk.sh file scene : builds file.c and renders the scene to out/scene.png
cd /home/claude/w/rt; mkdir -p out bin; [ bin/$1 -nt $1.c ] && [ bin/$1 -nt rt.c ] || gcc -O3 -march=native -ffast-math -fopenmp -o bin/$1 rt.c $1.c -lm || exit 1
for s in "${@:2}"; do bin/$1 out/$s.raw $s && python3 pic.py out/$s.raw out/$s.png; rm -f out/$s.raw; done
