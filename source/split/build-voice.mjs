/* The engine as a file of its own beside the page, so an audio worklet can load it whatever the page's rules on made-up addresses are.
   Run it after split.py:  node build-voice.mjs path/to/src path/to/out */
import fs from 'fs';import path from 'path';import vm from 'vm';
const [src,out]=process.argv.slice(2),rd=f=>fs.readFileSync(path.join(src,f),'utf8'),b=rd('45b-live-engine.js');
const a=b.indexOf('const LIVE_PARAMS'),z=b.indexOf('function liveInit()');if(a<0||z<0)throw 'STOP: 45b-live-engine.js looks different';
const text=vm.runInNewContext(rd('21-engine-synth.js').split('/* ---- job queue')[0].replace(/<\/?script[^>]*>/g,'')+';'+rd('21c-live-voice.js')+';'+b.slice(a,z)+';liveSource()',{});
new vm.Script('class AudioWorkletProcessor{};var registerProcessor=()=>{},sampleRate=48000;'+text);
fs.writeFileSync(path.join(out,'voice.js'),text);
const ix=path.join(out,'index.html');let h=fs.readFileSync(ix,'utf8');const tag='<script>window.VOICE_FILE=1;</script>\n';if(!h.includes(tag)){const i=h.indexOf('<script');if(i<0)throw 'STOP: no script in index.html';h=h.slice(0,i)+tag+h.slice(i);fs.writeFileSync(ix,h)}
const fj=path.join(out,'files.json');let j=JSON.parse(fs.readFileSync(fj,'utf8'));const L=Array.isArray(j)?j:j.files||j;const size=n=>fs.statSync(path.join(out,n)).size;
if(Array.isArray(L)){const put=n=>{const o=L.find(q=>(q.as||q.file||q.name||q)===n);if(typeof L[0]==='string'){if(!o)L.push(n)}else{const k=L[0].as!==undefined?'as':L[0].file!==undefined?'file':'name';if(o){if(o.size!==undefined)o.size=size(n);if(o.bytes!==undefined)o.bytes=size(n)}else{const q=Object.assign({},L[0]);q[k]=n;if(q.size!==undefined)q.size=size(n);if(q.bytes!==undefined)q.bytes=size(n);if(q.path!==undefined)q.path=path.join(path.dirname(L[0].path),n);L.push(q)}}};put('voice.js');put('index.html')}else{L['voice.js']=size('voice.js');L['index.html']=size('index.html')}
fs.writeFileSync(fj,JSON.stringify(j,null,1));console.log('voice.js',size('voice.js'),'bytes');
