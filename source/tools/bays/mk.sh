# draws the engine bays (97r8i-bay-*): bash mk.sh L1 M V ...   A quick look: python3 prod.py L1 2 1
# L1 front engine, T sideways front engine, C classic, P pickup, V van and truck, M engine behind the seats, F its front trunk, E electric, R buggy, B bus, O 1934
cd "$(dirname "$0")"; gcc -O3 -march=native -ffast-math -fopenmp -I../bike-parts -o bay rtb.c bay.c -lm
for k in "$@"; do python3 prod.py $k 1 2; python3 pack.py $k; done
