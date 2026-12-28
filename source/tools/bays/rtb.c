#include "bay.h"
extern __thread float PC;
__thread int CAMRAY, HIT; int WANT = -1, X0 = 0, Y0 = 0, X1 = 1 << 20, Y1 = 1 << 20;
float FAR = 400, BOUND = 1e9, FOV = 20, ORTHO = 0, EXPO = 1; V CAM = {0, 0, 200}, AIM = {0, 0, 0}; int W_ = 1176, H_ = 672; static int AA = 3; float KEY = 1, PAR = .022f;
extern __thread int LASTO; static V norm(V p, float e){ float a = map(v(p.x+e, p.y-e, p.z-e)).d, b = map(v(p.x-e, p.y-e, p.z+e)).d, c = map(v(p.x-e, p.y+e, p.z-e)).d, d = map(v(p.x+e, p.y+e, p.z+e)).d; return nrm(v(a-b-c+d, -a-b+c+d, -a+b-c+d)); }
static int march(V o, V d, float tmax, float *T, int *m){ float t = *T; for (int i = 0; i < 400 && t < tmax; i++){ H h = map(add(o, mul(d, t))); if (h.d < .0012f*(1+t*.004f)){ *T = t; *m = h.m; if (CAMRAY) HIT = LASTO; return 1; } t += h.d*.82f; } return 0; }
static float shade_(V o, V d, float tmax, float k){ float r = 1, t = .08f; for (int i = 0; i < 70 && t < tmax; i++){ float h = map(add(o, mul(d, t))).d; if (h < .001f) return 0; r = mn(r, k*h/t); t += cl(h*.9f, .03f, 6); } return r*r*(3-2*r); }
static float ao(V p, V n, float s){ float o = 0, w = 1; for (int i = 1; i <= 6; i++){ float h = s*i*i/36.f + .01f; o += (h - map(add(p, mul(n, h))).d)*w/s; w *= .82f; } return cl(1 - .62f*o, 0, 1); }
/* the garage as metal sees it: a big soft lamp up left, a strip on the right, warm wall, dark floor. b = how rough the metal is */
static V env(V d, float b){
  float e = .03f + b*.55f; V c = lerp3(v(.055f,.047f,.043f), v(.16f,.17f,.19f), ss(-.5f-e, .9f+e, d.y));
  float wall = ss(-.35f-e, .02f, d.y)*(1-ss(.10f, .42f+e, d.y)); c = add(c, mul(v(.34f,.20f,.13f), wall*.55f));
  #define SOFT(cx,cy,cz,w,h,col,g) { V f = nrm(v(cx,cy,cz)), r = nrm(crs(v(0,1,0), f)), u = crs(f, r); float z = dot(d, f); if (z > 0){ float X = fabsf(dot(d, r)/z), Y = fabsf(dot(d, u)/z), s = (1-ss(w-e, w+e, X))*(1-ss(h-e, h+e, Y))*(w*h/((w+e*.6f)*(h+e*.6f))); c = add(c, mul(col, g*s)); } }
  SOFT(-.55f,.80f,.55f, .62f,.40f, v(1.f,.95f,.86f), 3.1f) SOFT(.95f,.28f,.42f, .13f,.75f, v(.82f,.92f,1.f), 1.7f) SOFT(-.95f,.05f,.10f, .10f,.6f, v(1.f,.80f,.58f), .9f) SOFT(.15f,.55f,-1.f, .8f,.12f, v(.9f,.95f,1.f), 1.1f) SOFT(.2f,.1f,1.f, .5f,.16f, v(.9f,.9f,.95f), .35f)
  return c; }
static V lit(V p, V d, V n, M m, int depth){
  V r = sub(d, mul(n, 2*dot(d, n))), L1 = nrm(v(-.50f,.82f,.58f)), L2 = nrm(v(.80f,.30f,.55f)); V q = add(p, mul(n, .015f));
  float a = ao(p, n, 1.6f)*.55f + ao(p, n, 7.f)*.45f, k1 = mx(0, dot(n, L1)), k2 = mx(0, dot(n, L2)); if (k1 > 0) k1 *= shade_(q, L1, 70, 9); if (k2 > 0) k2 *= shade_(q, L2, 40, 7);
  float up = .5f + .5f*n.y; V amb = lerp3(v(.15f,.115f,.09f), v(.27f,.28f,.31f), up); V dif = add(add(mul(v(1.f,.94f,.84f), 1.55f*k1*KEY), mul(v(.70f,.82f,1.f), .42f*k2)), mul(amb, a));
  float fr = powf(1 - mx(0, -dot(d, n)), 5); V F0 = lerp3(v(.04f,.04f,.04f), m.c, m.metal); V F = add(F0, mul(sub(v(1,1,1), F0), fr*(1-m.rough*.8f)));
  V sp = env(nrm(add(r, mul(p, PAR))), m.rough); float occ = ao(p, r, 5.f)*.6f + a*.4f;
  if (depth < 2 && m.rough < .5f){ float t = .06f; int hm; if (march(q, r, 60, &t, &hm)){ V p2 = add(q, mul(r, t)), n2 = norm(p2, .004f); M m2 = look(hm, p2, n2); V c2 = lit(p2, r, n2, m2, depth + 2); float w = 1 - ss(.15f, .5f, m.rough); sp = lerp3(mul(sp, .45f), c2, w); } }
  V out = add(mulv(mul(m.c, (1-m.metal)), dif), mul(mulv(sp, F), mixf(.35f, 1, occ)));
  if (m.metal > 0) out = add(out, mul(mulv(m.c, dif), .16f*m.metal*(.4f+m.rough)));
  /* highlights of the lamp on rough things */ { V h = nrm(sub(L1, d)); float e = mixf(900, 12, sqrtf(m.rough)), s = powf(mx(0, dot(n, h)), e)*(e+8)/60.f*k1; out = add(out, mulv(mul(v(1.f,.95f,.86f), s*.5f), F)); }
  if (m.coat > 0){ float f = .04f + .96f*fr; out = add(mul(out, 1-f*m.coat*.5f), mul(env(nrm(add(r, mul(p, PAR*.7f))), .04f), f*m.coat*mixf(.3f, 1, occ))); }
  if (m.glow > 0) out = add(out, mul(m.c, m.glow)); return out; }
static float tone(float x){ x *= EXPO*.92f; x = (x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f); return powf(cl(x, 0, 1), 1/2.2f); }
int main(int c, char **a){ const char *out = a[1]; if (getenv("AA")) AA = atoi(getenv("AA")); setup(c-2, a+2); if (getenv("Q")){ int q = atoi(getenv("Q")); W_ /= q; H_ /= q; X0 /= q; X1 /= q; Y0 /= q; Y1 /= q; } V f = nrm(sub(AIM, CAM)), r = nrm(crs(f, v(0,1,0))), u = crs(r, f); unsigned char *B = malloc(W_*H_*4), *D = calloc(W_*H_, 4); float th = tanf(FOV*.5f*3.14159f/180);
  /* two passes: one ray to a dot, then AA x AA rays only where a dot differs from one beside it */
  int AF = AA; unsigned char *B0 = 0, *D0 = 0; for (int pass = 0; pass < (AF > 1 ? 2 : 1); pass++){ if (pass){ B0 = malloc(W_*H_*4); D0 = malloc(W_*H_*4); memcpy(B0, B, W_*H_*4); memcpy(D0, D, W_*H_*4); } AA = pass ? AF : 1;
  #pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H_; y++) for (int x = 0; x < W_; x++){ if (pass && x >= X0 && x < X1 && y >= Y0 && y < Y1){ int far = 0; unsigned char *c0 = B0 + (y*W_+x)*4, *e0 = D0 + (y*W_+x)*4; for (int k = 0; k < 9 && !far; k++){ int xx = x + k%3 - 1, yy = y + k/3 - 1; if (xx < 0 || yy < 0 || xx >= W_ || yy >= H_) continue; unsigned char *c1 = B0 + (yy*W_+xx)*4, *e1 = D0 + (yy*W_+xx)*4; for (int z = 0; z < 4; z++) if (abs(c0[z] - c1[z]) > 9 || abs(e0[z] - e1[z]) > 9) far = 1; } if (!far) continue; }
    if (x < X0 || x >= X1 || y < Y0 || y >= Y1){ memset(B + (y*W_+x)*4, 0, 4); continue; } V s = {0,0,0}, s2 = {0,0,0}; float al = 0; for (int j = 0; j < AA*AA; j++){ float X = ((x + (j%AA+.5f)/AA)/W_*2-1), Y = 1-(y + (j/AA+.5f)/AA)/H_*2; V o, d; if (ORTHO > 0){ o = add(CAM, add(mul(r, X*ORTHO), mul(u, Y*ORTHO*H_/W_))); d = f; } else { o = CAM; d = nrm(add(f, add(mul(r, X*th), mul(u, Y*th*H_/W_)))); }
      float t = .01f; int m; CAMRAY = 1; int ok = march(o, d, FAR, &t, &m); CAMRAY = 0; if (ok && m != 99 && (WANT == -1 || HIT == WANT || WANT == -2 && O[HIT].layer == 2)){ V p = add(o, mul(d, t)), n = norm(p, .0035f); if (bump(m, p) != 0){ float e = .02f, b = bump(m, p); V g = v(bump(m, add(p, v(e,0,0)))-b, bump(m, add(p, v(0,e,0)))-b, bump(m, add(p, v(0,0,e)))-b); n = nrm(sub(n, mul(sub(g, mul(n, dot(g, n))), 1/e))); }
        PC = 0; M m0 = look(m, p, n); V q = lit(p, d, n, m0, 0); PC = .8f; M m1 = look(m, p, n); q = v(tone(q.x), tone(q.y), tone(q.z)); if (m1.c.x != m0.c.x){ V w = lit(p, d, n, m1, 0); s2 = add(s2, v(mx(0, tone(w.x) - q.x), mx(0, tone(w.y) - q.y), mx(0, tone(w.z) - q.z))); } s = add(s, q); al += 1; } }
    unsigned char *P = B + (y*W_+x)*4; if (al > 0){ s = mul(s, 1/al); s2 = mul(s2, 1/al); { unsigned char *Q = D + (y*W_+x)*4; Q[0] = s2.x*255+.5f; Q[1] = s2.y*255+.5f; Q[2] = s2.z*255+.5f; Q[3] = 255; } P[0] = s.x*255+.5f; P[1] = s.y*255+.5f; P[2] = s.z*255+.5f; P[3] = al/(AA*AA)*255+.5f; } else P[0]=P[1]=P[2]=P[3]=0; }
  }
  FILE *o = fopen(out, "wb"); fwrite(&W_, 4, 1, o); fwrite(&H_, 4, 1, o); fwrite(B, 4, W_*H_, o); fclose(o); { char n2[256]; snprintf(n2, 256, "%s.d", out); o = fopen(n2, "wb"); fwrite(&W_, 4, 1, o); fwrite(&H_, 4, 1, o); fwrite(D, 4, W_*H_, o); fclose(o); } return 0; }
