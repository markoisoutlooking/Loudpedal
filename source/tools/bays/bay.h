/* the same small ray marcher as tools/bike-parts (rt.h), with whole objects that can be shown, hidden and cut out one by one */
#include "rt.h"
#define MAXO 96
typedef struct { const char *n; int layer; /* 0 back, 1 front of the engine, 2 a part you can take out, 3 only casts shadow */ V c, b; H (*f)(V p); } OBJ;
extern OBJ O[MAXO]; extern int NO; extern int SEE[MAXO], CAST_[MAXO];
extern __thread int CAMRAY, HIT;
