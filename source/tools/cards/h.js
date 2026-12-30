/* jsdom + real 2D canvas (napi). load(file,{ls,mods}) -> {w,errors,png(cv,path,scale)} */
const fs=require('fs'); const {JSDOM,VirtualConsole}=require('jsdom'); const N=require('@napi-rs/canvas');
exports.load=function(file,opt={}){ return new Promise(res=>{
 const errors=[]; const vc=new VirtualConsole(); const push=s=>{ if(!errors.includes(s)) errors.push(s); };
 vc.on('jsdomError',e=>push('jsdomError: '+(e.detail&&e.detail.stack||e.stack||e.message).toString().split('\n').slice(0,5).join(' | ')));
 vc.on('error',(...a)=>push('console.error: '+a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,500))); vc.on('warn',(...a)=>push('console.warn: '+a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,300)));
 if(process.env.LOG) vc.on('log',(...a)=>console.log('log:',...a));
 let html=fs.readFileSync(file,'utf8'); if(!global.__f){ global.__f=1; for(const m of html.matchAll(/@font-face\s*\{([^}]*)\}/g)){ const f=/font-family:\s*["']?([^;"']+)/.exec(m[1]), b=/base64,([^)"']+)/.exec(m[1]); if(f&&b){ try{ N.GlobalFonts.register(Buffer.from(b[1],'base64'),f[1]); }catch(e){} } } }
 if(opt.mods) html=html.replace(/<\/body>(?![\s\S]*<\/body>)/,()=>opt.mods.map(m=>m.endsWith('.html')?fs.readFileSync(m,'utf8'):'<script>\n'+fs.readFileSync(m,'utf8')+'\n</script>').join('\n')+'\n</body>');
 const noop=()=>{}; const back=new WeakMap();
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'https://game.test/',beforeParse(w){
  if(opt.ls) for(const k in opt.ls) w.localStorage.setItem(k,opt.ls[k]);
  const P=w.HTMLCanvasElement.prototype;
  const real=cv=>{ let r=back.get(cv); if(!r){ r={cv:N.createCanvas(cv.width||300,cv.height||150)}; r.x=r.cv.getContext('2d'); back.set(cv,r);} return r; };
  for(const dim of ['width','height']){ const d=Object.getOwnPropertyDescriptor(P,dim); Object.defineProperty(P,dim,{configurable:true,get(){return d.get.call(this);},set(v){ v=Math.max(0,Math.floor(v)||0); d.set.call(this,v); const r=back.get(this); if(r){ r.cv[dim]=Math.max(1,v); } }}); }
  const un=a=>a&&a.tagName==='CANVAS'?real(a).cv:a&&a.tagName==='IMG'?(a.__n||a):a;
  { const IP=w.HTMLImageElement.prototype, d=Object.getOwnPropertyDescriptor(IP,'src'); Object.defineProperty(IP,'src',{configurable:true,get(){return this.__s||'';},set(v){ this.__s=v; if(!/^data:image\/(png|webp|jpe?g)/.test(v)) return; N.loadImage(Buffer.from(v.slice(v.indexOf(',')+1),'base64')).then(im=>{ this.__n=im; if(this.onload) this.onload(new w.Event('load')); this.dispatchEvent(new w.Event('load')); }).catch(e=>push('img '+e.message)); }});
    for(const [k,q] of [['naturalWidth','width'],['naturalHeight','height'],['width','width'],['height','height']]) Object.defineProperty(IP,k,{configurable:true,get(){return this.__n?this.__n[q]:0;}}); Object.defineProperty(IP,'complete',{configurable:true,get(){return !!this.__n;}}); IP.decode=function(){ return new Promise(r=>{ const t=()=>this.__n?r():setTimeout(t,20); t(); }); }; }
  P.getContext=function(k){ if(k!=='2d') return null; const r=real(this),cv=this; return r.p||(r.p=new Proxy(r.x,{get(t,k){ if(k==='canvas') return cv; const v=t[k]; if(typeof v!=='function') return v;
     if(k==='drawImage') return (im,...a)=>{ const u=un(im); if(u&&u.tagName) return; if(u&&(!u.width||!u.height)) return; if(a.some(q=>!isFinite(q))) return; try{t.drawImage(u,...a);}catch(e){} };
     if(k==='createPattern') return (im,m)=>t.createPattern(un(im),m);
     if(k==='createImageData') return (a,b)=>typeof a==='object'?t.createImageData(a.width,a.height):t.createImageData(Math.max(1,a|0),Math.max(1,b|0));
     if(k==='getImageData') return (x,y,a,b)=>t.getImageData(x,y,Math.max(1,a|0),Math.max(1,b|0));
     return v.bind(t); }, set(t,k,v){ try{ t[k]=v; }catch(e){} return true; }})); };
  P.toDataURL=()=> 'data:image/png;base64,'; P.toBlob=function(cb){cb(new w.Blob([]));};
  w.OffscreenCanvas=function(a,b){ const c=w.document.createElement('canvas'); c.width=a; c.height=b; return c; };
  const pn=['gain','frequency','detune','Q','playbackRate','pan','delayTime','threshold','knee','ratio','attack','release','offset','positionX','positionY','positionZ'];
  const node=()=>new Proxy({},{get(t,k){ if(k in t) return t[k]; if(pn.includes(k)) return t[k]={value:0,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,setTargetAtTime:noop,cancelScheduledValues:noop,cancelAndHoldAtTime:noop,setValueCurveAtTime:noop}; if(k==='connect') return n=>n||node(); if(k==='buffer'||k==='curve'||k==='onended') return t[k]; return noop; }, set(t,k,v){t[k]=v;return true;}});
  function AC(){ return new Proxy({currentTime:0,sampleRate:44100,state:'running',destination:node(),listener:node()},{get(t,k){ if(k in t) return t[k]; if(k==='createBuffer') return (c,l,r)=>({numberOfChannels:c,length:l,sampleRate:r,duration:l/r,getChannelData:()=>new Float32Array(l),copyToChannel:noop}); if(k==='decodeAudioData') return ()=>Promise.resolve({duration:1,getChannelData:()=>new Float32Array(10)}); if(k==='resume'||k==='suspend'||k==='close') return ()=>Promise.resolve(); if(k==='createPeriodicWave') return ()=>({}); if(String(k).startsWith('create')) return ()=>node(); return noop; }}); }
  w.AudioContext=AC; w.webkitAudioContext=AC; w.OfflineAudioContext=function(){ const a=AC(); a.startRendering=()=>Promise.resolve({getChannelData:()=>new Float32Array(10)}); return a; };
  w.Path2D=N.Path2D; w.ImageData=N.ImageData; w.FontFace=function(n,b,o){ try{ (N.__reg=N.__reg||new Set()).has(n+(o&&o.weight))||(N.__reg.add(n+(o&&o.weight)),N.GlobalFonts.register(Buffer.from(new Uint8Array(b)),n)); }catch(e){ push('font '+e.message); } this.family=n; this.load=()=>Promise.resolve(this); }; w.navigator.vibrate=()=>true; Object.defineProperty(w.document,'fonts',{value:{delete:()=>{},ready:Promise.resolve(),load:()=>Promise.resolve([]),check:()=>true,add:noop,addEventListener:noop}});
  w.matchMedia=q=>({matches:/landscape/.test(q),media:q,addListener:noop,removeListener:noop,addEventListener:noop,removeEventListener:noop});
  w.ResizeObserver=w.IntersectionObserver=function(){ return {observe:noop,unobserve:noop,disconnect:noop}; };
  w.PointerEvent=w.PointerEvent||w.MouseEvent; w.HTMLElement.prototype.scrollIntoView=noop; w.HTMLElement.prototype.setPointerCapture=noop;
  Object.defineProperty(w,'innerWidth',{value:844,writable:true}); Object.defineProperty(w,'innerHeight',{value:390,writable:true});
  const sz=w.__sz={mgCanvas:opt.vp||[940,330],gCanvas:[440,390],roadCanvas:[844,390]}; Object.defineProperty(w.HTMLElement.prototype,'offsetHeight',{configurable:true,get(){return this.id==='mgBar'?62:0;}}); Object.defineProperty(w.HTMLElement.prototype,'offsetLeft',{configurable:true,get(){return this.id==='mgTop'?(opt.vp||[940,330])[0]-352:0;}}); w.HTMLElement.prototype.animate=()=>({finished:Promise.resolve(),cancel:noop,addEventListener:noop}); w.HTMLElement.prototype.getAnimations=()=>[]; for(const [p,i] of [['clientWidth',0],['clientHeight',1]]) Object.defineProperty(w.HTMLElement.prototype,p,{configurable:true,get(){ return (sz[this.id]||(this.tagName==='CANVAS'?[this.width,this.height]:[380,390]))[i]; }});
  w.addEventListener('error',e=>push('window.error: '+(e.error&&e.error.stack||e.message).toString().split('\n').slice(0,5).join(' | ')));
 }});
 const w=dom.window;
 setTimeout(()=>res({w,errors,ev:s=>w.eval(s),png(cv,path,s=1){ const u=back.get(cv).cv; const o=N.createCanvas(u.width*s,u.height*s),x=o.getContext('2d'); x.imageSmoothingEnabled=false; x.drawImage(u,0,0,o.width,o.height); fs.writeFileSync(path,o.toBuffer('image/png')); }}),opt.wait||1500);
});};
