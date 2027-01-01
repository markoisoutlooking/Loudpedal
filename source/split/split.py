#!/usr/bin/env python3
"""Takes the big pictures and sounds out of the game and into packs beside it.

  python3 split.py SRC_DIR OUT_DIR [--config packs.json]

SRC_DIR holds the numbered files (joined in C order, as build.sh does). Nothing in it is changed.
OUT_DIR gets index.html, packs/*.json, img/* and files.json (the list to publish).
"""
import sys, os, re, json, glob, hashlib, fnmatch, base64, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if len(args) != 2: sys.exit(__doc__)
SRC, OUT = args
cfg = json.load(open(sys.argv[sys.argv.index('--config') + 1] if '--config' in sys.argv else os.path.join(HERE, 'packs.json'), encoding='utf-8'))
RUN = re.compile(r'((?:data:[\w.+/-]+;base64,)?)([A-Za-z0-9+/]{%d,}={0,2})' % cfg.get('min', 400))
KEY = re.compile(r'["\']?([\w$-]+)["\']?\s*[:=]\s*(?:\[[^"\'\]]*)?["\'`]$')
note = re.compile(r'@pack\s*(\{.*?\})\s*(?:\*/|-->)', re.S)
warn = []
files = sorted((f for f in os.listdir(SRC) if f[:1].isdigit()), key=lambda f: f.encode())
if not files: sys.exit('no numbered files in ' + SRC)

packs, order, places, nxt, names, pics = {}, [], {}, dict(cfg.get('next', {})), dict(cfg.get('names', {})), {}
rules = [dict(r) for r in cfg['packs']]
def use(place, pack):
    l = places.setdefault(place, [])
    if pack not in l: l.append(pack)

out, text = [], {}
for f in files: text[f] = open(os.path.join(SRC, f), encoding='utf-8').read()

# a file can carry its own rule: /* @pack {"name":"rally","for":["uiRally","mode:rally"],"title":"To the rally"} */
for f in files:
    for m in note.finditer(text[f]):
        try: r = json.loads(m.group(1))
        except ValueError as e: sys.exit(f'{f}: the @pack note is not good JSON: {e}')
        r['files'] = [f]; rules.insert(0, r)

for f in files:
    s = text[f]
    rs = [r for r in rules if any(fnmatch.fnmatch(f, p) for p in r['files'])]
    heavy = sum(len(m.group(2)) for m in RUN.finditer(s))
    if not rs:
        if heavy > 150000 and not any(fnmatch.fnmatch(f, p) for p in cfg.get('inline', [])): warn.append(f'{f}: {heavy//1024} KB of pictures or sounds stay in index.html. Give the file a @pack note (README) or add it to packs.json')
        out.append((f, s)); continue
    def sub(m):
        head, b = m.group(1), m.group(2)
        k = KEY.search(s[max(0, m.start() - 160):m.start()]); k = k.group(1) if k else ''
        r = next((r for r in rs if not r.get('keys') or re.fullmatch(r['keys'], k)), None)
        if not r: return m.group(0)
        if r.get('css'):                       # used by CSS: a plain file of its own
            raw = base64.b64decode(b + '=' * (-len(b) % 4)); ext = {'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg'}[head[5:].split(';')[0]]
            n = f"img/{k or 'pic'}-{hashlib.sha256(raw).hexdigest()[:8]}.{ext}"; pics[n] = raw; return n
        n = r['name']; p = packs.setdefault(n, []); p.append(b); return f'{head}~lpk~{n}~{len(p) - 1}~'
    t = RUN.sub(sub, s)
    if t == s: warn.append(f'{f}: has a rule, but nothing in it matched')
    out.append((f, t))
for r in rules:
    if r.get('css') or r['name'] not in packs: continue
    for pl in r.get('for', []): use(pl, r['name'])
    if r.get('title'):
        for pl in r.get('for', []): names.setdefault(pl, r['title'])
    for a in r.get('next', []): nxt.setdefault(a, []).extend(x for x in r.get('for', []) if x not in nxt.get(a, []))
for pl, l in cfg.get('places', {}).items():
    for n in l:
        if n in packs: use(pl, n)
keep = {r['name'] for r in rules if r.get('keep')}; soft = {r['name'] for r in rules if r.get('soft')}

# the doors: the function that opens a place waits until its packs are here
def gate(s, at, place):                         # at: just behind the { of the function
    return s[:at] + f'if(window.LPK&&LPK.hold({place},{{fn}},arguments))return;' + s[at:]
done = set()
for i, (f, s) in enumerate(out):
    for m in list(re.finditer(r'(?:U\.open\(|\$\()"(ui\w+)"\)(?:\.classList\.add\("open"\))?', s))[::-1]:
        pl = m.group(1)
        if m.group(0)[0] == '$' and not m.group(0).endswith('add("open")'): continue
        if pl not in places or f'LPK.hold("{pl}"' in s: done.add(pl) if pl in places else None; continue
        fn = [q for q in re.finditer(r'function (open\w*)\([^)]*\)\{', s[:m.start()])]
        if not fn: continue
        q = fn[-1]; s = gate(s, q.end(), f'"{pl}"').replace('{fn}', q.group(1), 1); done.add(pl)
    for pat, place in (('function driveNow(mode){', '"mode:"+mode'),):      # a drive from the start screen has no door: it starts at once and lpk.js (sweep) brings its packs
        k = s.find(pat)
        if k >= 0 and 'LPK.hold("mode:"' not in s[k:k + 200]: s = gate(s, k + len(pat), place).replace('{fn}', pat.split('(')[0][9:], 1); done.add('mode')
    for h in cfg.get('gates', []):              # doors with another shape: exact text in the source, checked
        if h['in'] in s and h['place'] in places: s = s.replace(h['in'], h['in'] + f'if(window.LPK&&LPK.hold("{h["place"]}",{h["fn"]},arguments))return;', 1); done.add(h['place'])
    out[i] = (f, s)
for pl in places:
    if pl.startswith('ui') and pl not in done: warn.append(f'{pl}: no door found (function open(...){{ ... U.open("{pl}") }}). Its packs load late, without the loading picture. Put LPK.hold in it by hand')
if 'mode' not in done: warn.append('driveNow not found: driving starts without waiting for packs')
for h in cfg.get('leave', []):                  # older screens that kept their big canvases: let go of them too
    n = 0
    for i, (f, s) in enumerate(out):
        if fnmatch.fnmatch(f, h['file']) and h['before'] in s: out[i] = (f, s.replace(h['before'], f"if(window.LPK)LPK.onLeave({json.dumps(h['places'])},function(){{{h['do']}}});\n" + h['before'], 1)); n = 1
    if not n: warn.append(f"{h['file']}: the text for its clean-up has changed (packs.json, leave). It keeps its canvases until that is updated")
hooks = os.path.join(HERE, 'hooks.html')

for d in ('packs', 'img'):
    shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
os.makedirs(os.path.join(OUT, 'packs'), exist_ok=True)
man = {'packs': {}, 'places': places, 'next': nxt, 'names': names}; listing = []
for n, l in packs.items():
    b = ('[' + ',\n'.join(json.dumps(x) for x in l) + ']').encode(); fn = f'packs/{n}-{hashlib.sha256(b).hexdigest()[:8]}.json'
    open(os.path.join(OUT, fn), 'wb').write(b); man['packs'][n] = {'file': fn, 'size': len(b), 'count': len(l)}
    if n in keep: man['packs'][n]['keep'] = 1
    if n in soft: man['packs'][n]['soft'] = 1
    listing.append(fn)
    if len(b) > 5e6: warn.append(f'pack {n} is {len(b)/1e6:.1f} MB: split it (keys) so a slow phone does not wait for all of it')
if pics: os.makedirs(os.path.join(OUT, 'img'), exist_ok=True)
for n, raw in pics.items(): open(os.path.join(OUT, n), 'wb').write(raw); listing.append(n)
game = ''.join(s for _, s in out); man['scripts'] = len(re.findall(r'<script[^>]*>', game)) + 1
js = open(os.path.join(HERE, 'lpk.js'), encoding='utf-8').read().replace('/*MANIFEST*/{ packs:{}, places:{}, next:{} }', json.dumps(man, separators=(',', ':')))
meta = os.path.join(HERE, 'search-meta.html')
add = ('' if 'name="claude:search"' in game or not os.path.exists(meta) else '\n' + open(meta, encoding='utf-8').read().strip()) + '\n<script>\n' + js + '</script>'
i = game.find('</title>')
if i < 0: sys.exit('no </title> in the game')
game = game[:i + 8] + add + game[i + 8:]
if os.path.exists(hooks):
    j = game.rfind('</body>'); h = open(hooks, encoding='utf-8').read(); game = game[:j] + h + game[j:] if j >= 0 else game + h
# comments that fill whole lines stay in the source; the page does not need them (about 330 KB)
game = re.sub(r'^[ \t]*/\*(?:(?!\*/).)*\*/[ \t]*\n', '', game, flags=re.S | re.M)
# the long scripts become files of their own, at the same spot and in the same order. The browser reads those while the page still comes in, beside the
# thread that draws, and keeps what it made of them for the next start. Text inside the page it reads on that one thread, every time again.
# They sit in packs/ because whoever copies the game copies that folder.
def code(m):
    b = m.group(1)
    if len(b) < cfg.get('code', 20000) or 'window.LPK = {' in b: return m.group(0)      # lpk.js stays in the page: it draws the loading picture
    b = b.strip('\n') + '\n'; k = f'packs/code-{len(codes):02d}-{hashlib.sha256(b.encode()).hexdigest()[:8]}.js'; codes.append(k)
    open(os.path.join(OUT, k), 'w', encoding='utf-8').write(b); return f'<script src="{k}" fetchpriority="{"high" if len(b) > 1e6 else "low"}"></script>'      # the big one runs first, so it comes first
codes = []; game = re.sub(r'<script>(.*?)</script>', code, game, flags=re.S); listing += codes
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(game); listing.insert(0, 'index.html')
rows = [{'as': n, 'bytes': os.path.getsize(os.path.join(OUT, n))} for n in listing]
json.dump({'files': rows, 'total': sum(r['bytes'] for r in rows)}, open(os.path.join(OUT, 'files.json'), 'w'), indent=1)
for r in rows: print(f"{r['bytes']:>10,}  {r['as']}")
print(f"{sum(r['bytes'] for r in rows):>10,}  all, {len(rows)} files")
if rows[0]['bytes'] > 15e6: warn.append('index.html is near 16 MB')
for w in warn: print('! ' + w)
