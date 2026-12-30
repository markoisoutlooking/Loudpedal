# the painted layers become the data files of the game: python3 pack.py art2 src
import sys,os,glob,json,io,base64
from PIL import Image
A,OUT=sys.argv[1:3]
G=[('a','roads','The roads','drive city highway mountain coast desert offroad freeroam trip pass'),('b','races','The races','drag airace touge weave topspeed drift rally autocross crews'),('c','jobs','Jobs and fun','taxi delivery ambulance fire police stunt meet parking myshop bench auction'),('d','weather','The weather','sky')]
for L,n,t,ids in G:
    s='<script>\n/* @pack '+json.dumps({"name":"cards-"+n,"for":["uiModes","uiCareer"],"title":t,"soft":True})+' */\n/* '+t+' on the cards of the menus (98v2): sky, street and road in layers, cars in four turns of the wheels, m = [frames, wide, high, foot x, foot y, 0, nose tail roof belt]. Painted by tools/cards/bake2.js from the game\'s own drawings. No people */\nwindow.CARD_ART = window.CARD_ART || {};\n'
    for i in ids.split():
        m=json.load(open(f'{A}/{i}/meta.json'));P=[]
        for f in sorted(glob.glob(f'{A}/{i}/*.png')):
            k=os.path.basename(f)[len(i)+1:-4]
            if i=='bench' and k in('piston','rod','plug'):continue
            b=io.BytesIO();Image.open(f).save(b,'WEBP',lossless=True,quality=100,method=6);P.append(f'{k}:"data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}"')
        s+=f'CARD_ART.{i} = {{ '+',\n '.join(P)+',\n m:'+json.dumps({k[len(i)+1:]:v for k,v in m.items()},separators=(',',':'))+' };\n'
    s+='</script>\n';open(f'{OUT}/98v1{L}-cards-{n}.html','w').write(s);print(n,len(s))
