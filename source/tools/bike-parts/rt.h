/* a small ray marcher for the pictures of a motorcycle's parts. Lengths in cm, x right, y up, z towards you */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z){ V r = {x, y, z}; return r; }
static inline V add(V a, V b){ return v(a.x+b.x, a.y+b.y, a.z+b.z); }
static inline V sub(V a, V b){ return v(a.x-b.x, a.y-b.y, a.z-b.z); }
static inline V mul(V a, float k){ return v(a.x*k, a.y*k, a.z*k); }
static inline V mulv(V a, V b){ return v(a.x*b.x, a.y*b.y, a.z*b.z); }
static inline float dot(V a, V b){ return a.x*b.x + a.y*b.y + a.z*b.z; }
static inline float len(V a){ return sqrtf(dot(a, a)); }
static inline V nrm(V a){ return mul(a, 1.f/(len(a)+1e-9f)); }
static inline V crs(V a, V b){ return v(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x); }
static inline V lerp3(V a, V b, float t){ return add(mul(a, 1-t), mul(b, t)); }
static inline float cl(float x, float a, float b){ return x < a ? a : x > b ? b : x; }
static inline float mx(float a, float b){ return a > b ? a : b; }
static inline float mn(float a, float b){ return a < b ? a : b; }
static inline float ss(float a, float b, float x){ x = cl((x-a)/(b-a), 0, 1); return x*x*(3-2*x); }
static inline float mixf(float a, float b, float t){ return a + (b-a)*t; }
static inline float smin(float a, float b, float k){ float h = cl(.5f+.5f*(b-a)/k, 0, 1); return mixf(b, a, h) - k*h*(1-h); }
static inline float smax(float a, float b, float k){ return -smin(-a, -b, k); }
static inline V rx(V p, float a){ float c = cosf(a), s = sinf(a); return v(p.x, p.y*c+p.z*s, -p.y*s+p.z*c); }
static inline V ry(V p, float a){ float c = cosf(a), s = sinf(a); return v(p.x*c-p.z*s, p.y, p.x*s+p.z*c); }
static inline V rz(V p, float a){ float c = cosf(a), s = sinf(a); return v(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
static inline float box(V p, V b, float r){ V q = v(fabsf(p.x)-b.x+r, fabsf(p.y)-b.y+r, fabsf(p.z)-b.z+r); return len(v(mx(q.x,0), mx(q.y,0), mx(q.z,0))) + mn(mx(q.x, mx(q.y, q.z)), 0) - r; }
static inline float cylz(V p, float r, float h, float e){ float a = hypotf(p.x, p.y)-r+e, b = fabsf(p.z)-h+e; return mn(mx(a, b), 0) + hypotf(mx(a, 0), mx(b, 0)) - e; }
static inline float cylx(V p, float r, float h, float e){ return cylz(v(p.y, p.z, p.x), r, h, e); }
static inline float cyly(V p, float r, float h, float e){ return cylz(v(p.x, p.z, p.y), r, h, e); }
static inline float ringz(V p, float r0, float r1, float h, float e){ return smax(cylz(p, r1, h, e), r0 - hypotf(p.x, p.y), e*.7f+.001f); }
static inline float cap(V p, V a, V b, float r){ V pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba)/dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - r; }
static inline float cap2(V p, V a, V b, float r0, float r1){ V pa = sub(p, a), ba = sub(b, a); float h = cl(dot(pa, ba)/dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - mixf(r0, r1, h); }
static inline float torz(V p, float R, float r){ return hypotf(hypotf(p.x, p.y)-R, p.z) - r; }
static inline float tory(V p, float R, float r){ return hypotf(hypotf(p.x, p.z)-R, p.y) - r; }
/* n copies round z: p as if in the first one, which lies along +x */
static inline V pol(V p, int n, float off, int *id){ float a = atan2f(p.y, p.x) - off, s = 6.2831853f/n, k = roundf(a/s), b = a - k*s, r = hypotf(p.x, p.y); if (id) *id = ((int)k % n + n) % n; return v(cosf(b)*r, sinf(b)*r, p.z); }
static inline float hexz(V p, float r, float h, float e){ int i; V q = pol(p, 6, 0, &i); float a = q.x - r, b = fabsf(p.z) - h; return mn(mx(a, b), 0) + hypotf(mx(a, 0), mx(b, 0)) - e; }
static inline float h1(float x){ float s = sinf(x*127.1f)*43758.547f; return s - floorf(s); }
static inline float h3(int x, int y, int z){ unsigned n = x*374761393u + y*668265263u + z*2147483647u; n = (n^(n>>13))*1274126177u; return ((n^(n>>16)) & 0xffff)/65535.f; }
static float noi(V p){ int X = floorf(p.x), Y = floorf(p.y), Z = floorf(p.z); float x = p.x-X, y = p.y-Y, z = p.z-Z; x = x*x*(3-2*x); y = y*y*(3-2*y); z = z*z*(3-2*z);
#define L(a,b,t) ((a)+((b)-(a))*(t))
  return L(L(L(h3(X,Y,Z),h3(X+1,Y,Z),x), L(h3(X,Y+1,Z),h3(X+1,Y+1,Z),x), y), L(L(h3(X,Y,Z+1),h3(X+1,Y,Z+1),x), L(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),x), y), z); }
static float fbm(V p){ return .5f*noi(p) + .25f*noi(mul(p, 2.03f)) + .125f*noi(mul(p, 4.1f)) + .0625f*noi(mul(p, 8.3f)); }
typedef struct { V c; float metal, rough, coat, glow; } M;
static inline M mat(float r, float g, float b, float metal, float rough, float coat){ M m = { {r, g, b}, metal, rough, coat, 0 }; return m; }
typedef struct { float d; int m; } H;
static inline void U(H *h, float d, int m){ if (d < h->d){ h->d = d; h->m = m; } }
extern H map(V p); extern M look(int m, V p, V n);
static inline float sph(V p, float r){ return len(p) - r; }
extern float FAR, BOUND; extern V CAM, AIM; extern float FOV, ORTHO; extern int W_, H_; extern float EXPO; extern void setup(int argc, char **argv); extern float bump(int m, V p);
