/* paints the maps of the ring road. Runs in the game page: needs RING and PWS */
(function(){
const W=640,Hh=300,L=RING.L,N=1296;
const P0=[[62,200],[74,150],[128,122],[178,84],[250,48],[330,66],[404,44],[500,44],[570,78],[576,140],[540,176],[578,226],[530,262],[440,240],[350,262],[262,244],[180,268],[98,254]];
function geo(){ const n=P0.length,q=[]; for(let i=0;i<n;i++){const a=P0[(i+n-1)%n],b=P0[i],c=P0[(i+1)%n],d=P0[(i+2)%n]; for(let k=0;k<60;k++){const t=k/60,t2=t*t,t3=t2*t; q.push([0,1].map(j=>.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3)));}}
 const cum=[0]; for(let i=1;i<=q.length;i++){const a=q[i-1],b=q[i%q.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));} const T=cum[q.length],o=[]; let j=0; for(let i=0;i<N;i++){const s=i/N*T; while(cum[j+1]<s)j++; const a=q[j],b=q[(j+1)%q.length],u=(s-cum[j])/(cum[j+1]-cum[j]); o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);} return o; }
const G=geo(); window.__G=G;
const nrm=i=>{const a=G[(i+N-3)%N],b=G[(i+3)%N],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);return [y/l,-x/l];}; /* outside: left of travel (clockwise on the screen) */
const ih=(a,b,c)=>{let h=(a*374761393+b*668265263+(c|0)*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const vn=(x,y,s)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);return (ih(X,Y,s)*(1-a)+ih(X+1,Y,s)*a)*(1-b)+(ih(X,Y+1,s)*(1-a)+ih(X+1,Y+1,s)*a)*b;};
const fb=(x,y,s)=>vn(x,y,s)*.55+vn(x*2.1,y*2.1,s+7)*.3+vn(x*4.3,y*4.3,s+13)*.15;
const near=new Int16Array(W*Hh),dist=new Float32Array(W*Hh),side=new Int8Array(W*Hh);
for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){let b=1e9,k=0;for(let i=0;i<N;i+=4){const d=(G[i][0]-x)**2+(G[i][1]-y)**2;if(d<b){b=d;k=i;}} const c=k;for(let i=c-4;i<=c+4;i++){const j=(i+N)%N,d=(G[j][0]-x)**2+(G[j][1]-y)**2;if(d<b){b=d;k=j;}} const n=nrm(k),q=y*W+x;near[q]=k;dist[q]=Math.sqrt(b);side[q]=((x-G[k][0])*n[0]+(y-G[k][1])*n[1])>0?1:-1;}
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
window.paintMap=function(mode,night){
 const cv=document.createElement("canvas");cv.width=W;cv.height=Hh;const g=cv.getContext("2d"),lights=[];
 const tn=(c,k)=>{let v=typeof c==="string"?hx(c):c;k=1+(k||0);v=v.map(a=>a*k);if(night){const l=v[0]*.3+v[1]*.5+v[2]*.2;v=[v[0]*.25+l*.07+8,v[1]*.29+l*.07+13,v[2]*.36+l*.11+30];}return v.map(a=>Math.max(0,Math.min(255,Math.round(a))));};
 const css=(c,k)=>{const v=tn(c,k);return "rgb("+v+")";};
 const R=(x,y,w,h,c,k)=>{g.fillStyle=css(c,k);g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 const RL=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 const theme=mode==="rushhour"?"rush":mode,isle=mode==="coast",dry=mode==="desert",mt=mode==="mountain",urban=mode==="city"||mode==="rushhour";
 const bio=[];for(let i=0;i<N;i++)bio.push(PWS.at(mode,i/N*L).name||"");const names=[...new Set(bio)];
 const at=(x,y)=>{const q=(y|0)*W+(x|0),k=near[q],d=dist[q],w=(fb(x/26,y/26,3)-.5)*(30+d*1.1);return bio[(((k+Math.round(w))%N)+N)%N];};
 /* water: the river of a river stretch crosses the road in its middle; lakes lie outside of theirs */
 const riv=[],lakes=[];let run=[];for(let i=0;i<N;){let j=i;while(j<N&&bio[j]===bio[i])j++;run.push([bio[i],i,j]);i=j;}
 run.forEach(r=>{const m=((r[1]+r[2])/2)|0;if(/River|parkway/.test(r[0])&&r[2]-r[1]>30&&riv.length<(urban?1:2))riv.push(m);if(/lake/.test(r[0])){const n=nrm(m);const sd=-1;lakes.push([G[m][0]+n[0]*sd*30,G[m][1]+n[1]*sd*30,24,13]);}});
 const rivD=(x,y)=>{let b=99;for(const m of riv){const n=nrm(m),dx=x-G[m][0],dy=y-G[m][1],al=dx*n[0]+dy*n[1],ac=-dx*n[1]+dy*n[0]+Math.sin(al/17)*7+Math.sin(al/41+1)*12-12*Math.sin(1);if(al<-150)continue;b=Math.min(b,Math.abs(ac)-(4.5+Math.sin(al/23)*1.2));}return b;};
 const lakeD=(x,y)=>{let b=99;for(const l of lakes){const d=Math.hypot((x-l[0])/l[2],(y-l[1])/l[3])+(fb(x/9,y/9,31)-.5)*.5;b=Math.min(b,(d-1)*12);}return b;};
 const seaD=(x,y)=>{if(!isle)return 99;const q=(y|0)*W+(x|0);return side[q]>0?38+(fb(x/20,y/20,41)-.5)*26-dist[q]:99;};
 const im=g.createImageData(W,Hh);const water=new Uint8Array(W*Hh);
 const GR={suburb:"#7fa35a",farm:"#93ab58",vine:"#87a053",woods:"#5d8748",hamlet:"#86a85c",lake:"#7aa05a",street:"#8e8c86",office:"#8a8d92",parkway:"#6f9a52",hwOpen:"#94ab5c",hwCity:"#8f8e88",hwRiver:"#7ea35c",hwWoods:"#5f8a4a",hwIndus:"#989488",valley:"#7fa060",cliff:"#94896f",alpine:"#a9ada6",pinewood:"#557d4a",beach:"#8fb064",headland:"#86a45c",marina:"#9aa58a",mesa:"#c98d57",dunes:"#dcb272",canyon:"#bd7646"};
 window.__names=(window.__names||{});window.__names[mode]=names;
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const q=y*W+x,b=at(x,y),t=ih(x,y,5);let c=hx(GR[b]||"#86a35c"),k=(fb(x/14,y/14,9)-.5)*.22+(t>.92?.06:t<.08?-.06:0);
  const rd=rivD(x,y),ld=lakeD(x,y),sd=seaD(x,y),wd=Math.min(rd,ld,sd);
  if(/farm|hwOpen|vine|valley/.test(b)){const a=.35,u=x*Math.cos(a)+y*Math.sin(a)*1.5,v=-x*Math.sin(a)+y*Math.cos(a)*1.5,fx=Math.floor(u/30+ih(Math.floor(v/22),1,3)),fy=Math.floor(v/22),f=ih(fx,fy,77),kind=b==="vine"?2:(f*4)|0;const cols=["#b9b45c","#7fa552","#c9b768","#6f9a4c"];c=hx(b==="vine"?"#7d9a50":cols[kind]);if((b==="vine"||kind===1||kind===2)&&((v|0)%3===0))k-=.13;const eu=(u/30+ih(fy,1,3))%1,ev=((v/22)%1+1)%1;if(eu<.05||ev<.06){c=hx("#5d7c3e");}}
  if(b==="mesa"||b==="canyon"){const s=fb(x/22,y/11,61);if((s*14|0)%3===0)k-=.10;}
  if(b==="dunes"){k+=Math.sin((x*.35+y*.9)/3.2+fb(x/18,y/18,8)*6)*.055;}
  if(b==="alpine"){const s=fb(x/12,y/9,15);if(s>.46)c=hx("#e8edf0");}
  if(b==="cliff"){const s=fb(x/10,y/7,15);if(s>.55)c=hx("#a89c82");if(s<.38)c=hx("#7d745e");}
  if(wd<0){water[q]=1;c=hx(sd<0?(sd<-26?"#2f77a8":sd<-10?"#3d8cba":"#5cabcb"):"#4a8fb8");k=((y+(vn(x/9,y/3,4)*5|0))%5===0&&vn(x/7,y/4,6)>.62)?.16:0;if(wd>-1.6)c=hx("#bfe0e4");}
  else if(wd<(sd<8?5+vn(x/9,y/9,3)*5:1.6))c=hx(sd<10?"#e6d29a":"#cdbf8a");
  const v=tn(c,k);im.data.set([v[0],v[1],v[2],255],q*4);}
 g.putImageData(im,0,0);
 /* town streets */
 const town=/street|office|hwCity|suburb|hamlet|marina/;const onSt=(x,y)=>{const b=at(x,y);if(!town.test(b))return false;const cw=/suburb|hamlet/.test(b)?34:24,ch=/suburb|hamlet/.test(b)?20:17;const X=x+Math.round(y*.0),Y=y;return ((X%cw)+cw)%cw<3||((Y%ch)+ch)%ch<2;};
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const q=y*W+x;if(!water[q]&&onSt(x,y)&&dist[q]<95+vn(x/12,y/12,2)*20){RL(x,y,1,1,css("#5b5e63",(ih(x,y,2)-.5)*.08));}}
 /* the road: shadow, kerb, tarmac, lines */
 const path=()=>{g.beginPath();G.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();};
 const wide=mode==="highway"?2.2:0,ring=(rad,c,k,oy)=>{const v=css(c,k);g.fillStyle=v;for(let y=0;y<Hh;y++)for(let x=0;x<W;x++)if(y>=(oy||0)&&dist[(y-(oy||0))*W+x]<=rad+.35)g.fillRect(x,y,1,1);};      /* by distance, so the kerb has no gaps */
 ring(6.6+wide,"#2c3126",0,1);ring(6+wide,"#d9d6c8");ring(5+wide,"#4a4d53");
 for(let i=0;i<N;i++){if(i%8<4)RL(G[i][0],G[i][1],1,1,css("#f2e9c0"));if(mode==="highway"&&i%8<4){const n=nrm(i);for(const s of[-3.2,3.2])RL(G[i][0]+n[0]*s,G[i][1]+n[1]*s,1,1,css("#e6e6e0"));}}
 for(const m of riv){const n=nrm(m),t=[n[1]*-1,n[0]];for(let k=-9;k<=9;k++)for(const s of[-7-wide,7+wide]){RL(G[m][0]+t[0]*k+n[0]*s,G[m][1]+t[1]*k+n[1]*s-1,1,3,css(k%3?"#c9ccd0":"#8c9298"));}}
 /* sprites, back to front */
 const O=[];const free=(x,y,r)=>{if(x<2||y<4||x>W-3||y>Hh-2)return false;const q=(y|0)*W+(x|0);return dist[q]>r+wide&&!water[q]&&!water[Math.min(Hh-1,(y+3)|0)*W+(x|0)];};
 const spots=RING.P.filter(p=>!(p.toll&&mode!=="highway")).map(p=>{const i=Math.round(p.at/L*N)%N,n=nrm(i),d=p.toll?0:19+wide;return {p,i,n,x:G[i][0]+n[0]*d,y:G[i][1]+n[1]*d*.92+5};});
 const clear=(x,y)=>spots.every(s=>Math.abs(x-s.x)>19||y-s.y>16||s.y-y>14+4);
 const lit=(x,y,r,c,a)=>{if(night)lights.push([x,y,r,c||"255,200,110",a||.5]);};
 const win=(x,y,w,h,c)=>{if(night){RL(x,y,w,h,c||"#ffd98a");}else R(x,y,w,h,"#5b7686");};
 const S={
  tree(x,y,s){const r=ih(x,y,3),c=["#4f7f3c","#5c8f45","#6b9a48","#47733a"][r*4|0],h=s||(3+r*2);RL(x-h+1,y,h*2,2,"rgba(10,20,10,.28)");R(x,y-2,1,3,"#5a4632");for(let j=0;j<h*1.7;j++){const w=Math.sqrt(Math.max(0,1-((j/(h*1.7)-.5)*2)**2))*h;R(x-w,y-2-j,w*2,1,c,j/(h*1.7)*.42-.18);}},
  pine(x,y,s){const h=s||(8+ih(x,y,4)*5),c=ih(x,y,6)>.5?"#3c6640":"#335c3a";RL(x-3,y,8,2,"rgba(10,20,10,.28)");for(let j=0;j<h;j++){const w=(j%4+j*.42)*.62;R(x-w,y-h+j,w,1,c,.22);R(x,y-h+j,w,1,c,-.1);}},
  palm(x,y){RL(x-3,y,7,1,"rgba(10,20,10,.25)");R(x,y-7,1,7,"#8a6c48");for(const d of[[-4,-6],[-3,-8],[0,-10],[3,-8],[4,-6]]){R(x+Math.min(0,d[0]),y+d[1]+(d[0]?1:0),Math.abs(d[0])+1,1,"#4d8a4a",.1);}},
  cact(x,y){R(x,y-6,2,6,"#5f8a4e");R(x-2,y-5,1,3,"#5f8a4e");R(x+3,y-4,1,2,"#6d9a58");R(x-2,y-3,3,1,"#4f7844");},
  rock(x,y,c){const w=3+ih(x,y,8)*4;RL(x-w,y,w*2+2,2,"rgba(20,16,10,.28)");for(let j=0;j<w;j++)R(x-w+j*.7,y-j,(w-j*.7)*2,1,c||"#a39a88",j/w*.3-.12);},
  mesa(x,y){const w=13+ih(x,y,8)*13,h=9+ih(x,y,9)*9;RL(x-w,y,w*2+8,4,"rgba(60,24,10,.30)");for(let j=0;j<h;j++){const q=w-j*.18*(j<h*.6?1.6:.4);R(x-q,y-j,q*2,1,["#b5653a","#c6794a","#a85a34"][(j/3|0)%3],j/h*.12);R(x+q*.45,y-j,q*.55,1,"#8c4a2c",0);}R(x-w*.8,y-h-1,w*1.6,2,"#dfa069");},
  peak(x,y,k){const h=24+ih(x,y,8)*26*(k||1),w=h*.82;RL(x-w*.8,y,w*2,4,"rgba(20,26,24,.25)");for(let j=0;j<h;j++){const t=j/h,q=w*(1-t),jx=(vn(j/4,x,3)-.5)*4,sn=t>.55+(vn(x+j,7,3)-.5)*.2;for(let u=-q;u<q;u+=1){const rid=u+jx*1.4<(vn(j/5,x+3,5)-.5)*8;const z=vn((x+u)/5,(y-j)/4,12);R(x+u,y-j,1,1,sn?(rid?"#f4f7f8":"#b9c6d2"):(rid?"#8f8b7c":"#66645c"),(z-.5)*.22);}}},
  house(x,y){const c=["#b5523c","#8f6b4a","#6d7c8c","#a8433a","#7d8a5a"][ih(x,y,5)*5|0],w=8+(ih(x,y,6)*4|0);RL(x-1,y,w+3,2,"rgba(14,16,12,.30)");R(x,y-5,w,5,"#ece4d2");R(x+w-2,y-5,2,5,"#c4baa4");for(let j=0;j<4;j++)R(x-1+j*.6,y-6-j,w+2-j*1.2,1,c,.12-j*.02);R(x-1,y-5,w+2,1,c,-.3);win(x+2,y-4,2,2);R(x+w-4,y-3,2,3,"#6b4a34");if(ih(x,y,7)>.4){win(x+w-4,y-4,1,1);}if(ih(x,y,9)>.6)R(x+w-3,y-11,1,3,"#8a5a48");lit(x+3,y-3,6,0,.32);},
  church(x,y){S.house(x,y);R(x-4,y-13,4,13,"#e6decb");R(x-1,y-13,1,13,"#bfb59e");for(let j=0;j<5;j++)R(x-4+j*.4,y-14-j,4-j*.8,1,"#59656f");win(x-3,y-10,1,2);},
  block(x,y,w,h,c){RL(x-1,y,w+4,2,"rgba(14,16,20,.35)");const f=Math.max(3,Math.round(w*.62));R(x,y-h,w,h,c);R(x+f,y-h,w-f,h,c,-.24);R(x,y-h-4,w,4,c,.22);R(x,y-h-4,w,1,c,.36);R(x+1,y-h-3,3,1,c,-.18);for(let j=2;j<h-2;j+=3)for(let u=1;u<w-1;u+=2){if(u===f||u===f-1&&0)continue;const on=ih(x+u,y+j,6);if(night){if(on>.52)RL(x+u,y-h+j,1,2,on>.86?"#cfe6ff":"#ffd98a");}else R(x+u,y-h+j,1,2,u>f?"#3f5464":"#56707f");}lit(x+w/2,y-h/2,w*.9,0,.16);},
  ware(x,y,c){const w=20,h=7;RL(x-1,y,w+4,2,"rgba(14,16,20,.32)");R(x,y-h,w,h,c||"#aeb4b8");for(let u=0;u<w;u+=2)R(x+u,y-h,1,h,c||"#aeb4b8",-.12);R(x,y-h-6,w,6,c||"#aeb4b8",.2);for(let u=2;u<w;u+=5)R(x+u,y-h-5,2,4,"#dfe8ec");R(x+3,y-5,4,5,"#59626b");R(x+11,y-5,4,5,"#59626b");lit(x+5,y-2,7,0,.4);},
  cont(x,y){for(let j=0;j<2;j++)for(let u=0;u<3;u++){const c=["#b8452f","#2f6f9a","#d09a2f","#4a8a5a","#8a8f96"][ih(x+u,y+j,5)*5|0];R(x+u*7,y-3-j*4,6,3,c);R(x+u*7,y-4-j*4,6,1,c,.3);}},
  tank(x,y){R(x,y-6,9,6,"#d7dbde");R(x+6,y-6,3,6,"#a9b0b6");R(x,y-8,9,2,"#eef1f3");RL(x,y,11,2,"rgba(14,16,20,.3)");},
  boat(x,y){R(x,y,7,2,"#f4f4f0");R(x+1,y+2,5,1,"#b8433a");R(x+3,y-5,1,5,"#c9c2b0");for(let j=0;j<4;j++)R(x+4,y-5+j,1+j,1,"#ffffff");lit(x+3,y-1,4,0,.35);},
  bale(x,y){R(x,y-2,3,2,"#d9bd62");R(x,y-2,3,1,"#ecd58a");},
  light(x,y){R(x-3,y-2,8,2,"#a39a88");for(let j=0;j<18;j++)R(x-1+j*.05,y-2-j,4-j*.1,1,(j/4|0)%2?"#d8493a":"#f3f1ea");R(x-1,y-22,3,2,"#2f3a44");RL(x,y-22,1,2,"#ffe9a0");lit(x,y-21,24,"255,236,170",.8);lit(x,y-21,7,"255,236,170",1);}
 };
 const add=(x,y,f)=>O.push([y,f]);
 /* mountains stand in the middle of the ring or away from the road */
 const big=(n,r,f,test)=>{const got=[];for(let i=0,t=0;i<n&&t<4000;t++){const x=30+ih(t,1,91)*(W-60),y=38+ih(t,2,92)*(Hh-44),q=(y|0)*W+(x|0);if(dist[q]<r(x,y)||water[q]||!test(at(x,y),x,y)||!clear(x,y))continue;if(got.some(p=>Math.abs(p[0]-x)<17&&Math.abs(p[1]-y)<8))continue;let bad=false;for(let u=6;u<34;u+=4){const yy=(y-u)|0;if(yy>0&&dist[yy*W+(x|0)]<9)bad=true;}if(bad)continue;got.push([x,y]);add(x,y,()=>f(x,y));i++;}};
 if(mt)big(70,()=>21,(x,y)=>S.peak(x,y,.8),()=>true);
 if(dry)big(34,()=>20,S.mesa,b=>b!=="dunes");
 const step=5;for(let gy=0;gy<Hh;gy+=step)for(let gx=0;gx<W;gx+=step){const x=Math.round(gx+ih(gx,gy,1)*step),y=Math.round(gy+ih(gx,gy,2)*step);if(!free(x,y,10)||!clear(x,y))continue;const b=at(x,y),r=ih(gx,gy,3),st=onSt(x,y);
  const T=(p,f)=>{if(r<p&&!st)add(x,y,()=>f(x,y));};
  if(b==="woods"||b==="hwWoods")T(.62,ih(x,y,14)>.4?S.tree:S.pine);else if(b==="pinewood")T(.66,S.pine);else if(b==="valley")T(.14,S.pine);else if(b==="cliff"){if(r<.12)T(.12,S.rock);else T(.2,S.pine);}else if(b==="alpine")T(.10,S.pine);
  else if(b==="parkway")T(.42,S.tree);else if(b==="suburb"||b==="hamlet")T(.22,S.tree);else if(/farm|hwOpen|vine/.test(b)){if(r<.05)T(.05,S.tree);else if(r<.075)T(.075,S.bale);}else if(b==="lake"||b==="hwRiver")T(.24,S.tree);else if(b==="hwIndus")T(.06,S.tree);
  else if(b==="beach"||b==="marina")T(.16,S.palm);else if(b==="headland")T(.20,ih(x,y,14)>.5?S.tree:S.rock);else if(b==="mesa"||b==="canyon"){if(r<.07)T(.07,S.cact);else T(.11,(a,c)=>S.rock(a,c,"#a8623c"));}else if(b==="dunes")T(.02,S.cact);
  else if(/street|office|hwCity/.test(b))T(.05,S.tree);}
 /* houses and blocks stand on the lots between the streets */
 for(let Y=0;Y<Hh;Y+=1)for(let X=0;X<W;X+=1){const b=at(X,Y);const sub=/suburb|hamlet/.test(b),cty=/street|office|hwCity/.test(b),mar=b==="marina";
  if(sub&&X%34===5&&Y%20===12){for(const q of[0,15]){const x=X+q,y=Y+(ih(x,Y,3)*3|0);if(free(x,y,13)&&free(x+10,y,13)&&free(x,y-9,12)&&clear(x+5,y)&&/suburb|hamlet/.test(at(x+10,y))&&ih(x,y,21)<(b==="hamlet"?.6:.92))add(x,y,()=>(b==="hamlet"&&ih(x,y,22)>.86?S.church:S.house)(x,y));}}
  if((cty||mar)&&X%24===4&&Y%17===15){for(const q of(b==="office"&&!mar?[0,10]:[0,7,14])){const x=X+q,y=Y,w=b==="office"?9:6,h=mar?6:b==="office"?13+ih(x,y,4)*20:7+ih(x,y,4)*(b==="hwCity"?17:10);if(!(free(x,y,12)&&free(x+w,y,12)&&clear(x+4,y)))continue;if(spots.some(s=>Math.abs(x+4-s.x)<20&&y>s.y&&y-s.y<h+18))continue;let ok=true;for(let u=0;u<h+5;u+=3)if(y-u<1||dist[(y-u)*W+x]<9+wide||dist[(y-u)*W+x+w]<9+wide)ok=false;if(!ok||ih(x,y,23)>.93)continue;const c=b==="office"?["#8fa3b2","#a9b3b8","#7c8c9a","#b8a894"][ih(x,y,5)*4|0]:["#b87a5a","#c9a884","#a4695a","#b9b3a6","#8f7f74","#d2c2a2"][ih(x,y,5)*6|0];add(x,y,()=>S.block(x,y,w,Math.round(h),c));}}
  if(b==="hwIndus"&&X%28===6&&Y%19===10&&free(X,Y,13)&&free(X+20,Y,13)&&free(X+10,Y-13,12)&&clear(X+10,Y)){const k=ih(X,Y,9);add(X,Y,()=>k<.5?S.ware(X,Y,["#aeb4b8","#9fb0a8","#b9a892"][k*6|0]):k<.8?S.cont(X,Y):(S.tank(X,Y),S.tank(X+11,Y)));}}
 if(isle){for(let i=0,t=0;i<26&&t<3000;t++){const x=20+ih(t,5,1)*(W-40),y=16+ih(t,6,1)*(Hh-24);if(water[(y|0)*W+(x|0)]&&dist[(y|0)*W+(x|0)]>52){add(x,y,()=>S.boat(x|0,y|0));i++;}}
  const hd=run.filter(r=>r[0]==="headland");if(hd[0]){const m=(hd[0][1]+hd[0][2])/2|0,n=nrm(m);for(let d=30;d>14;d--){const x=Math.round(G[m][0]+n[0]*d),y=Math.round(G[m][1]+n[1]*d);if(!water[y*W+x]&&clear(x,y)){add(x,y,()=>S.light(x,y));break;}}}}
 /* the places of the ring, a little bigger than life */
 const roof={garage:"#a8563c",store:"#4a5462",shop:"#2f6fb0",dealer:"#e4eaee",auction:"#6d5a80",crews:"#59616c",mine:"#8a5a3c"};
 spots.forEach(s=>{const x=Math.round(s.x),y=Math.round(s.y),p=s.p;
  /* the drive up to it */
  for(let k=0;k<=16;k++){const a=s.i,px=G[a][0]+(x-G[a][0])*k/16,py=G[a][1]+(y-2-G[a][1])*k/16;const o=dist[(Math.max(0,py|0))*W+(px|0)]>4.5+wide;if(o&&!p.toll)O.push([-1,()=>{for(let v=0;v<4;v++)for(let u=0;u<7;u++){const X=Math.round(px-3)+u,Y=Math.round(py-2)+v;if(X>=0&&Y>=0&&X<W&&Y<Hh&&dist[Y*W+X]>6.35+wide)R(X,Y,1,1,"#8d8c84");}}]);}      /* it stops at the kerb */
  if(p.toll){add(x,y+8,()=>{const t=[-s.n[1],s.n[0]];for(let k=-12;k<=12;k++){R(G[s.i][0]+s.n[0]*k-1,G[s.i][1]+s.n[1]*k-7,3,3,k%4<2?"#e2b43a":"#c9ced2");}for(const k of[-9,0,9])R(G[s.i][0]+s.n[0]*k-1,G[s.i][1]+s.n[1]*k-4,3,5,"#5c6b78");lit(x,y-4,14,"255,240,200",.6);});return;}
  if(p.gas){add(x,y,()=>{RL(x-13,y-1,28,3,"rgba(14,16,20,.3)");R(x-13,y-6,26,7,"#a8a79e");R(x-9,y-8,3,8,"#d9dde0");R(x+6,y-8,3,8,"#d9dde0");R(x-3,y-5,2,5,"#d13b2c");R(x+2,y-5,2,5,"#d13b2c");R(x-13,y-13,26,5,"#d13b2c");R(x-13,y-14,26,2,"#f6f5f0");R(x-13,y-9,26,1,"#8f1f16");lit(x,y-3,15,"235,245,255",.42);});return;}
  const c=roof[p.id]||"#777";add(x,y,()=>{const w=26,h=8,X=x-13;RL(X-1,y,w+4,3,"rgba(14,16,20,.35)");R(X,y-h,w,h,"#d9d2c2");R(X+w-5,y-h,5,h,"#b2aa98");R(X-1,y-h-8,w+2,8,c);R(X-1,y-h-8,w+2,1,c,.4);R(X-1,y-h-1,w+2,1,c,-.35);for(let u=3;u<w;u+=5)R(X+u,y-h-7,1,6,c,-.1);R(x-4,y-7,9,7,"#3a4049");if(night)RL(x-3,y-6,7,6,"#ffcf7a");else R(x-3,y-6,7,6,"#6d757e");R(X+2,y-6,4,3,"#5b7686");if(night)RL(X+2,y-6,4,3,"#ffd98a");lit(x,y-3,16,"255,205,120",.75);});});
 O.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
 if(night){const c2=document.createElement("canvas");g.globalCompositeOperation="lighter";for(let i=0;i<N;i+=18){const n=nrm(i);if(/street|office|hw|suburb|marina|hamlet|parkway|beach/.test(bio[i])){const x=G[i][0]-n[0]*7,y=G[i][1]-n[1]*7;lights.push([x,y,10,"255,196,110",.42]);lights.push([x,y,2.4,"255,232,180",.9]);}}
  for(const l of lights){const r=l[2],q=g.createRadialGradient(l[0],l[1],0,l[0],l[1],r);q.addColorStop(0,"rgba("+l[3]+","+l[4]+")");q.addColorStop(1,"rgba("+l[3]+",0)");g.fillStyle=q;g.fillRect(l[0]-r,l[1]-r,r*2,r*2);}g.globalCompositeOperation="source-over";}
 return cv;};
})();
