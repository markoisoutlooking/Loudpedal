# pack.py kinds... : out/<kind>/bay.json into the game's numbered files
import sys,json,os
for k in sys.argv[1:]:
    d=json.load(open(f'out/{k}/bay.json')); n=k.lower()
    m=round(1320/d['w'])
    def g(q): return [round(v*m) if isinstance(v,(int,float)) else v for v in q] if q else q
    if m>1: d['back'],d['front'],d['hood']=g(d['back']),g(d['front']),[g(q) for q in d.get('hood') or []]; d['parts']={a:[g(q) for q in b] for a,b in d['parts'].items()}; d['w']*=m; d['h']*=m
    open(os.path.dirname(os.path.abspath(__file__))+f'/../../src/97r8i-bay-{n}-pics.html','w').write('<script>\n/* @pack {"name":"bay-%s","for":["bay:%s"],"title":"Opening the hood"} */\n/* one engine bay in layers, ray traced (tools/bays): back, front, hood from shut to open, and every part that comes off */\nwindow.BAY3D = window.BAY3D || {}; BAY3D["%s"] = %s;\n</script>\n'%(n,n,n,json.dumps(d,separators=(',',':'))))
