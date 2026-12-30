/* loads the game and gives a small painting kit that uses the game's own drawing code at any size */
const H=require('./h.js'),fs=require('fs'),N=require('@napi-rs/canvas');
exports.N=N;exports.boot=async(o={})=>{const g=await H.load(process.env.GAME||__dirname+'/game.html',Object.assign({wait:3000},o));const w=g.w;
 g.ev(`window.JK={env(cond,ppm,hz,sn){const G=PWS.env(cond,Object.assign({VW:800,VH:300,H0:80,Y0:200,ppm:20,lanes:[0],lanePx:20,hilly:0,zoom:1,topOff:20,botOff:20,dist:0}),"drive").G;const E={hd:1,th:{},cond,sn:sn||"summer",G,VW:800,VH:300,ppm,z:ppm/18,night:cond==="night",snow:cond==="snow",wet:cond==="rain",sp:[],tl:new Map(),px:0,lanePx:ppm*3,lotW:Math.ceil(11*ppm),roadH:80};E.every=m=>Math.round(m*ppm);E.s=[0,1,2,3,4,5,6,7].map(()=>ppm);E.T=E.s.map(()=>PWS.kit.tone(E,hz||0,1));return E},
 pic(E,k,v,seed){const d=PWS.P[k]||PWS.X[k];let o=d.b(E,4,v||0,seed===undefined?d.id*131+(v||0)*17+5:seed);if(o.d)PWS.kit.flush(o);try{o=PWS.kit.ink(E,4,o)}catch(e){}return o}}`);
 /* the real canvas behind a page canvas */
 g.real=cv=>cv.getContext('2d'); g.save=(cv,f)=>g.png(cv,f);
 g.cv=(a,b)=>{const c=w.document.createElement('canvas');c.width=a;c.height=b;return c};
 return g};
