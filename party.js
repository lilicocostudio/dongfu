// 洞府燈陣：整座洞府的燈陣。燈位由 ledfield.js 照地形算出來（閃電形折線，沿環形山脈一圈），這裡是燈效引擎：一顆燈一個點。
// 原則（跟現場一樣）：效果不整齊同步、要隨機不均勻；有鬆有滿、有喘息；不整片白光，疊太亮時照比例縮、保留色相。
import * as THREE from 'three';
const BPM=128,BEAT=60/BPM,SEC_BEATS=16;
// 一個循環 16 段，每段 16 拍：強度、有沒有 kick、種類
const PLAN=[[.12,0,'idle'],[.2,0,'idle'],[.5,1,'verse'],[.6,1,'verse'],[.7,1,'build'],[1,1,'drop'],[1,1,'peak'],[.28,0,'rest'],
 [.5,1,'verse'],[.65,1,'verse'],[.9,1,'peak'],[.25,0,'rest'],[.7,1,'build'],[1,1,'drop'],[.95,1,'peak'],[.2,0,'rest']];
const PALETTES=[[0,0,0,0,0,0,0,0],[1,1,0,1,1,0,1,0],[2,0,2,2,0,2,2,0],[3,3,0,3,0,3,3,3]];
const CR=[.86,.04,.12],EM=[1,.35,.12],VO=[.42,.32,1],WH=[1,1,1];
const fr=x=>x-Math.floor(x),hash=n=>fr(Math.sin(n*12.9898)*43758.5453),hash2=(a,b)=>fr(Math.sin(a*127.1+b*311.7)*43758.5453);
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function vn(x,y){const ix=Math.floor(x),iy=Math.floor(y);let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const a=hash2(ix,iy),b=hash2(ix+1,iy),c=hash2(ix,iy+1),d=hash2(ix+1,iy+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
const fbm=(x,y)=>.55*vn(x,y)+.3*vn(x*2.1+3.7,y*2.1+3.7)+.15*vn(x*4.3+9.1,y*4.3+9.1);

export function createParty({scene,glowTex,center,groundY,mobile,leds,sound}){
 const SCALE=leds.scale||5.5,FIELD=!!leds.order,n0=leds.n,step=FIELD?1:(mobile?2:1),N=Math.ceil(n0/step),XR=FIELD?3.7:3.2,YR=FIELD?6.8:3;   // 燈陣的手機版在布線時就減半了
 const P=new Float32Array(N*3),PORT=new Int16Array(N),AL=new Float32Array(N),LEN=new Float32Array(N),KIND=new Int8Array(N),RND=new Float32Array(N),ORD=new Float32Array(N),ANG=new Float32Array(N);
 for(let i=0,j=0;j<n0;i++,j+=step){P[i*3]=leds.p[j*3];P[i*3+1]=leds.p[j*3+1];P[i*3+2]=leds.p[j*3+2];PORT[i]=leds.s[j];AL[i]=leds.a[j];LEN[i]=leds.len[j];KIND[i]=leds.k[j];RND[i]=hash(j*1.37+.5);ORD[i]=FIELD?leds.order[j]:0;ANG[i]=Math.atan2(leds.p[j*3+2],leds.p[j*3]);}
 const BOLTS=[...new Set(Array.from(PORT).filter((p,i)=>KIND[i]===1))],PORTS=[...new Set(PORT)];
 // 每條燈帶在山谷的哪個方位（雷劈下來時，附近方位的燈條跟著閃）；高燈塔＝夠長的那幾條
 const PANG={},PLEN={};for(let i=0;i<N;i++){const p=PORT[i];if(PANG[p]===undefined){PANG[p]=ANG[i];PLEN[p]=LEN[i];}}const TOW=FIELD?BOLTS.filter(p=>PLEN[p]>1.8).sort((a,b)=>PANG[a]-PANG[b]):BOLTS,adiff=(a,b)=>Math.abs(((a-b+9.42478)%6.28318)-3.14159);
 // ---- 畫面：連續發光的燈條。相鄰的燈連成一條帶子（同一條燈帶、而且距離沒有突然跳遠），每顆燈兩個頂點，在螢幕上往兩側撐開成有粗度的線；
 //      中間是亮芯、外面一圈淡光暈，一次畫完。顏色每幀由下面的引擎算（每顆燈一個顏色，沿線內插）----
 const wp=new Float32Array(N*3),colA=new Float32Array(N*3);
 for(let i=0;i<N;i++){wp[i*3]=P[i*3]*SCALE;wp[i*3+1]=P[i*3+1]*SCALE+.4;wp[i*3+2]=-P[i*3+2]*SCALE;}
 const gap=i=>Math.hypot(wp[i*3]-wp[i*3+3],wp[i*3+1]-wp[i*3+4],wp[i*3+2]-wp[i*3+5]),gs=[];for(let i=0;i<N-1;i++)if(PORT[i]===PORT[i+1])gs.push(gap(i));gs.sort((x,y)=>x-y);const MED=gs[gs.length>>1]||.1;
 const LINK=new Uint8Array(N);let STRIPS=0;for(let i=0;i<N-1;i++){LINK[i]=PORT[i]===PORT[i+1]&&gap(i)<MED*3?1:0;if(!LINK[i])STRIPS++;}
 const VS='attribute vec3 nb,color;attribute vec3 sd;attribute float od;varying vec3 vc;varying float vv,vg;uniform float rise,wid,minPx;uniform vec2 res;uniform vec3 base;vec3 R(vec3 p){return p;}'+
  'void main(){vc=color+base*step(.5,sd.z)*0.+base*(sd.z>1.5?0.:1.);vv=sd.x;vg=smoothstep(od-.05,od+.03,rise*1.12);vec4 a=projectionMatrix*modelViewMatrix*vec4(R(position),1.),b=projectionMatrix*modelViewMatrix*vec4(R(nb),1.);vec2 d=(b.xy/b.w-a.xy/a.w)*res*sd.y;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);'+
  'float w=sd.z>1.5?sd.z-2.:1.;float px=max(minPx*min(1.,w+.3),wid*w*projectionMatrix[1][1]*res.y*.5/max(a.w,.1));a.xy+=vec2(-d.y,d.x)*sd.x*px*2./res*a.w;gl_Position=a;}',
  FS='varying vec3 vc;varying float vv,vg;uniform float rise,gain;void main(){float x=abs(vv),core=smoothstep(.34,.1,x),halo=exp(-x*x*4.2)*.3;gl_FragColor=vec4(vc*gain*(core+halo)*vg,1.);}';
 const pu={rise:{value:0},gain:{value:3},wid:{value:FIELD?.3:.17},minPx:{value:mobile?5:6},res:{value:new THREE.Vector2(innerWidth,innerHeight)},base:{value:new THREE.Vector3(.075,.04,.19)}};
 const ribbon=(n,pos,linkOf,wOf,ordOf)=>{const g=new THREE.BufferGeometry(),ro=new Float32Array(n*2),rp=new Float32Array(n*6),rn=new Float32Array(n*6),rs=new Float32Array(n*6),rc=new Float32Array(n*6),idx=[];
  const fill=()=>{for(let i=0;i<n;i++){const nx=linkOf(i),pv=i>0&&linkOf(i-1),j=nx?i+1:pv?i-1:i,dir=nx?1:-1;for(let q=0;q<2;q++){const v=(i*2+q)*3;rp[v]=pos[i*3];rp[v+1]=pos[i*3+1];rp[v+2]=pos[i*3+2];rn[v]=pos[j*3];rn[v+1]=pos[j*3+1];rn[v+2]=pos[j*3+2];rs[v]=q?1:-1;rs[v+1]=dir;rs[v+2]=wOf?2+wOf(i):1;}}};fill();
  for(let i=0;i<n-1;i++)if(linkOf(i))idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  g.setAttribute('position',new THREE.BufferAttribute(rp,3));g.setAttribute('nb',new THREE.BufferAttribute(rn,3));g.setAttribute('sd',new THREE.BufferAttribute(rs,3));if(ordOf)for(let i=0;i<n;i++)ro[i*2]=ro[i*2+1]=ordOf(i);g.setAttribute('od',new THREE.BufferAttribute(ro,1));g.setAttribute('color',new THREE.BufferAttribute(rc,3));g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:FS}));m.frustumCulled=false;return {m,g,rc,fill};};
 const strip=ribbon(N,wp,i=>LINK[i]===1,null,i=>ORD[i]),geo=strip.g,pts=strip.m;pts.visible=false;
 const root=new THREE.Group();root.position.set(center.x,groundY,center.z);root.add(pts);
 const dimPts={material:{opacity:0}};
 // ---- 空中的閃電：燈條之間用中點位移的碎形折線，加 2–4 條越來越細的分支。每次形狀都不一樣，只存在 0.08–0.25 秒 ----
 const AB=mobile?8:16,AP=33,airP=new Float32Array(AB*AP*3),airW=new Float32Array(AB*AP),air=[];for(let i=0;i<AB;i++)air.push({life:0,age:9,amp:0,n:0});
 const airR=ribbon(AB*AP,airP,i=>i%AP<AP-1,i=>airW[i]);airR.m.visible=false;root.add(airR.m);
 function frac(slot,A,B,n,disp,w0,w1){const o=slot*AP,pt=new Float32Array(AP*3),set=(i,v)=>{pt[i*3]=v[0];pt[i*3+1]=v[1];pt[i*3+2]=v[2];};set(0,A);set(n-1,B);
  const sub=(i0,i1,d)=>{if(i1-i0<2)return;const m=(i0+i1)>>1;for(let q=0;q<3;q++)pt[m*3+q]=(pt[i0*3+q]+pt[i1*3+q])/2+(Math.random()-.5)*d*(q===2?.6:1);sub(i0,m,d*.55);sub(m,i1,d*.55);};sub(0,n-1,disp);
  for(let i=0;i<AP;i++){const k=Math.min(i,n-1);airP[(o+i)*3]=pt[k*3];airP[(o+i)*3+1]=pt[k*3+1];airP[(o+i)*3+2]=pt[k*3+2];airW[o+i]=i<n?w0+(w1-w0)*i/(n-1):0;}return pt;}
 function airBolt(amp){const free=()=>{let b=-1,old=-1;for(let i=0;i<AB;i++){if(air[i].age>=air[i].life)return i;if(air[i].age>old){old=air[i].age;b=i;}}return b;};
  let ia=Math.floor(Math.random()*N);for(let q=0;q<20&&KIND[ia]!==1;q++)ia=Math.floor(Math.random()*N);let ib=ia,A=[wp[ia*3],wp[ia*3+1],wp[ia*3+2]];
  for(let q=0;q<30;q++){const j=Math.floor(Math.random()*N),d=Math.hypot(wp[j*3]-A[0],wp[j*3+1]-A[1],wp[j*3+2]-A[2]);if(PORT[j]!==PORT[ia]&&d>3&&d<(FIELD?26:13)){ib=j;break;}}
  const B=ib===ia?[A[0]+(Math.random()-.5)*5,Math.max(.3,A[1]-3-Math.random()*5),A[2]+(Math.random()-.5)*2]:[wp[ib*3],wp[ib*3+1],wp[ib*3+2]],len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]);
  const life=(.08+.17*Math.random())*(st.calm?2.4:1),a2=amp*(st.calm?.35:1),s0=free();air[s0]={life,age:0,amp:a2,n:AP};const main=frac(s0,A,B,AP,len*.2,1.5,.9);
  const nb=2+Math.floor(Math.random()*3);for(let k=0;k<nb;k++){const s1=free();if(s1===s0)break;const at=4+Math.floor(Math.random()*22),S=[main[at*3],main[at*3+1],main[at*3+2]],bl=len*(.2+.3*Math.random()),E=[S[0]+(B[0]-A[0])/len*bl*.5+(Math.random()-.5)*bl*1.2,S[1]+(B[1]-A[1])/len*bl*.5-Math.random()*bl*.6,S[2]+(Math.random()-.5)*bl*.7];air[s1]={life:life*(.6+.4*Math.random()),age:0,amp:a2*.7,n:17};frac(s1,S,E,17,bl*.22,.85,.2);}
  airR.fill();airR.g.attributes.position.needsUpdate=airR.g.attributes.nb.needsUpdate=airR.g.attributes.sd.needsUpdate=true;}
 function airStep(dt){let any=false;const c=airR.rc;for(let i=0;i<AB;i++){const b=air[i];let v=0;if(b.age<b.life){b.age+=dt;any=true;const u=b.age/b.life;v=b.amp*Math.sqrt(Math.max(0,1-u))*(st.calm?1:(.55+.45*hash(i*7.3+Math.floor(b.age*70))));}
   for(let k=0;k<AP;k++){const o=(i*AP+k)*6,w=k<b.n?v:0;c[o]=c[o+3]=w*.82;c[o+1]=c[o+4]=w*.78;c[o+2]=c[o+5]=w;}}airR.g.attributes.color.needsUpdate=true;airR.m.visible=any||airR.m.visible&&st.k>.01;}
 // 低霧
 const fu={t:{value:0},k:{value:0},c:{value:new THREE.Vector3(.16,.14,.3)}};
 const mist=new THREE.Mesh(new THREE.PlaneGeometry(FIELD?120:70,FIELD?120:46),new THREE.ShaderMaterial({uniforms:fu,transparent:true,depthWrite:false,fog:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float t,k;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=v*vec2(7.,4.6);float f=n(q+vec2(t*.05,t*.02))*.6+n(q*2.3-vec2(t*.04,0.))*.4;float e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.75,v.y);gl_FragColor=vec4(c,smoothstep(.3,.85,f)*e*k*.55);}'}));
 mist.rotation.x=-Math.PI/2;mist.position.set(0,.55,FIELD?0:9);mist.renderOrder=4;root.add(mist);scene.add(root);

 // ---- 引擎狀態 ----
 const st={on:false,k:0,t:0,clock:0,beat:-1,sec:-1,I:.12,kind:'idle',kick:0,snare:0,hat:0,lowslow:0,speed:1,bright:1,dens:.3,pal:0,auto:true,calm:false,
  K:new Float32Array(9),Kt:new Float32Array(9),strikes:[],packets:[],orb:{x:0,y:1.5,hit:0},scanT:9,scanAx:0,sparkSeed:1,glitchSeed:1,densSeed:1,hitflash:0,flashSeq:[],sweep:9,sweepDir:1,
  airQ:[],blinder:0,blackout:0,strobe:0,sphase:0,build:0,sparkBoost:0,glitchBoost:0,lr:0,cascade:null,dropT:-99,manual:{},held:new Set(),low:0,flash:0,lastKickBeat:-1,glow:[0,0,0],bolt:0};
 const man=(k)=>st.manual[k]!==undefined&&st.clock-st.manual[k]<20;      // 手動碰過 20 秒內，自動不搶
 /* now＝有音樂在帶的時候：先導（0.1–0.4 秒）跳過，主擊直接落在鼓點上，不然每一道雷都比鼓晚 */
 const leadOf=(amp,seed)=>(amp>1.2?.1+.1*hash(seed+7):.18+.22*hash(seed+7))*(st.calm?1.7:1);
 function strike(amp,ports,spread=0,now=false){for(const port of ports){if(st.strikes.length>(FIELD?30:8))st.strikes.shift();const seed=Math.random()*100;st.strikes.push({port,t:now?leadOf(amp,seed)-Math.random()*spread:-Math.random()*spread,seed,amp});}   // spread：每條各自晚一點點才開始，不要整排同時
  const n=ports.length>2?3+Math.floor(Math.random()*3):Math.random()<.6?1:0;for(let i=0;i<n;i++)st.airQ.push(st.clock+Math.random()*(spread+.12));if(!st.calm&&n)for(let i=0;i<1+Math.floor(Math.random()*2);i++)st.airQ.push(st.clock+spread+.15+.03+Math.random()*.2);}
 function fullStrike(now=false){st.strikes.length=0;if(FIELD){strike(1.5,TOW,now?0:.5,now);strike(1.1,BOLTS.filter(p=>PLEN[p]<=1.8).sort(()=>Math.random()-.5).slice(0,10),now?.12:.7,now);}else strike(1.5,BOLTS,now?0:.22,now);const c=st.clock;if(now){st.hitflash=1;for(let i=0;i<3;i++)st.airQ.push(c);}st.flashSeq=now?[c+.34+Math.random()*.05]:[c+.04,c+.13+Math.random()*.05,c+.3+Math.random()*.07];}
 function drop(now=false){st.dropT=st.clock;if(!now||st.driveK==='live')st.pal=(st.pal+1)%PALETTES.length;fullStrike(now);const k0=Math.floor(Math.random()*TOW.length),ps=FIELD?TOW.map((_,i)=>TOW[(i+k0)%TOW.length]):BOLTS.slice().sort(()=>Math.random()-.5);st.cascade={ports:ps.concat(ps),next:st.clock+.25,gap:.16};   /* 燈陣：沿著稜線一座接一座繞全場 */if(!st.calm)st.strobe=st.clock+1;pick(true);}
 function pick(force){const I=st.I,want=st.kind==='rest'||I<.35?1:I<.75?2:3;const pool=st.kind==='idle'?[1]:st.kind==='rest'?[1,2,7]:st.kind==='build'?[2,4,7,8]:st.kind==='verse'?[1,2,4,5,6,7]:[3,4,5,6,7,8,2];
  const ch=pool.slice().sort(()=>Math.random()-.5).slice(0,want);for(let i=1;i<=8;i++)st.Kt[i]=ch.includes(i)?(.75+.25*Math.random()):0;if(st.kind==='drop'||st.kind==='peak')st.Kt[3]=1;st.focusUntil=st.clock+6+Math.random()*6;}
 // 打點鍵（控燈台、鍵盤 1–8）
 const HITS=['雷擊','爆閃','掃描','閃爍','色塊','光球','全黑','蓄力'];
 function hit(i,down){st.manual.hit=st.clock;if(down)st.held.add(i);else st.held.delete(i);
  if(i===0&&down)fullStrike(true);if(i===1&&down&&!st.calm)st.strobe=st.clock+.7;if(i===2&&down){st.sweep=0;st.sweepDir=-st.sweepDir;}
  if(i===3&&down)st.sparkBoost=2;if(i===4&&down){st.glitchBoost=2;st.glitchSeed=Math.random()*99;}if(i===5&&down)hop(1);
  if(i===7&&!down){if(st.build>.15)drop();st.build=0;}}
 function hop(amp){const i=Math.floor(Math.random()*N);st.orb.x=P[i*3];st.orb.y=P[i*3+1];st.orb.hit=amp;}
 // ---- 節拍來源：先用內建 128 BPM＋段落編排；之後可以換成別的來源（介面：source(clock) 回傳 {kick,snare,hat,sec,I,kind} 的事件） ----
 let source=null;
 function clockStep(dt){st.clock+=dt;const bf=st.clock/BEAT,b=Math.floor(bf),sec=Math.floor(b/SEC_BEATS)%PLAN.length;
  if(sec!==st.sec){st.sec=sec;const pl=PLAN[sec];st.I=pl[0];st.kind=pl[2];st.hasKick=!!pl[1];pick(true);if(pl[2]==='drop')drop();st.densSeed=Math.random()*99;}
  const ev={kick:false,snare:false,hat:false};
  if(b!==st.beat){st.beat=b;const inSec=b%SEC_BEATS;
   if(st.hasKick&&!(st.kind==='build'&&inSec>=12))ev.kick=true;if(st.kind==='build'&&inSec>=8)ev.snare=true;else if(st.I>.45&&inSec%2===1)ev.snare=true;}
  const hb=Math.floor(bf*2);if(hb!==st.hb){st.hb=hb;if(hb%2===1&&st.I>.3)ev.hat=true;if(st.kind==='build'&&(st.beat%SEC_BEATS)>=12)ev.snare=true;}
  return ev;}
 function onEvents(ev){
  if(ev.kick){st.kick=1;st.low=1;sound&&sound.kick&&sound.kick();if(st.K[5]>.05&&Math.random()<.8)hop(.6+.4*Math.random());if(Math.random()<.3)st.densSeed=Math.random()*99;
   if(st.K[3]>.3&&Math.random()<(st.kind==='peak'||st.kind==='drop'?.5:.18))strike(1,[BOLTS[Math.floor(Math.random()*BOLTS.length)]]);
   if(st.K[4]>.05)launch(1.2,2.6+Math.random()*2);if(st.K[6]>.05&&st.beat%2===0){st.scanT=0;st.scanAx=Math.floor(Math.random()*3);}if(st.lrOn)st.lr=-(st.lr||1);}
  if(ev.snare){st.snare=1;sound&&sound.snare&&sound.snare();st.glitchSeed=Math.random()*99;if(st.K[4]>.05&&Math.random()<.6)launch(.7,4+Math.random()*3);}
  if(ev.hat){st.hat=1;sound&&sound.hat&&sound.hat();if(st.K[4]>.05&&Math.random()<.35)launch(.35,5+Math.random()*4);}}
 // ---- 有音樂在帶（director.js）：效果開關、疏密、速度照譜走，打點照鼓走；自己的 128 BPM 時鐘不用 ----
 function driven(D,dt){const e=D.ev,on=st.on;st.driveK=D.kind;st.clock+=dt;st.kick=D.kick;st.snare=D.snare;st.hat=D.hat;st.low=D.kick;st.lowslow=D.lowslow;st.I=D.I;st.kind=D.part;st.hasKick=true;st.focusUntil=st.clock+9;
  for(let i=1;i<=8;i++)st.K[i]=D.K[i];if(D.kind==='show')st.pal=D.pal%PALETTES.length;if(!man('build')&&!st.held.has(7))st.build=D.build;st.lr=D.lr;st.sdrive=D.strobe;st.blindD=D.blind;
  if(st.auto){if(!man('dens'))st.dens=D.dropAge<2?1:D.dens;if(!man('speed'))st.speed=D.speed;if(!man('bright'))st.bright+=(1-st.bright)*Math.min(1,dt*.5);}
  if(!on)return;if(e.drop){drop(true);st.strobe=0;}
  for(const a of e.strike)strike(a,[BOLTS[Math.floor(Math.random()*BOLTS.length)]],0,true);if(e.hop&&(st.K[5]>.05))hop(.6+.4*D.kick);if(e.scan>=0){st.scanT=0;st.scanAx=e.scan;}if(e.sweep){st.sweep=0;st.sweepDir=-st.sweepDir;}if(e.kick&&Math.random()<.3||e.col)st.densSeed=Math.random()*99;if(e.snare)st.glitchSeed=Math.random()*99;
  if(e.hat)st.sparkSeed=Math.random()*99;if(st.K[4]>.03)for(const p of e.packet){launch(1,1);const q=st.packets[st.packets.length-1];q.len=p[1]*(FIELD?1.6:1);q.spd=p[2]*(FIELD?1.4:1);q.amp=p[3]/99;}}
 function launch(len,spd){if(st.packets.length>20)st.packets.shift();st.packets.push({port:PORTS[Math.floor(Math.random()*PORTS.length)],head:0,len:len*(.5+Math.random()),spd:spd*(.6+.9*Math.random()),amp:.45+.55*Math.random(),jump:Math.random()<.3?.8+Math.random()*2.5:0});}
 // ---- 每顆燈的顏色 ----
 const c=[0,0,0],b0=[0,0,0],lc=[0,0,0],bolt=[0,0,0];
 function addc(k,col,w=1){c[0]+=k*col[0]*w;c[1]+=k*col[1]*w;c[2]+=k*col[2]*w;}
 function addmix(k,A,B,m){c[0]+=k*(A[0]+(B[0]-A[0])*m);c[1]+=k*(A[1]+(B[1]-A[1])*m);c[2]+=k*(A[2]+(B[2]-A[2])*m);}
 function tintLay(preset){   // 這一層（c−b0）換配色後，跟底下的 b0 疊：亮的那層顯自己的顏色，另一層只加四分之一
  let r=c[0]-b0[0],g=c[1]-b0[1],b=c[2]-b0[2];
  if(preset>0){const L=Math.max(r,g,b);if(L>1e-4){const w=Math.min(r,g,b)/L,q=r/(r+b+1e-4);let A=[.05,.55,1],B=[.3,1,.95];if(preset===2){A=[1,.55,.05];B=[1,.85,.3];}if(preset===3){A=[.35,1,.05];B=[.05,1,.5];}
    r=L*((B[0]+(A[0]-B[0])*q)*(1-w)+w);g=L*((B[1]+(A[1]-B[1])*q)*(1-w)+w);b=L*((B[2]+(A[2]-B[2])*q)*(1-w)+w);}}
  const la=Math.max(b0[0],b0[1],b0[2]),lb=Math.max(r,g,b),w=ss(-.15,.15,lb-la);
  c[0]=(b0[0]+.25*r)*(1-w)+(r+.25*b0[0])*w;c[1]=(b0[1]+.25*g)*(1-w)+(g+.25*b0[1])*w;c[2]=(b0[2]+.25*b)*(1-w)+(b+.25*b0[2])*w;b0[0]=c[0];b0[1]=c[1];b0[2]=c[2];}
 function render(dt){const show=st.show;if(show){pu.base.value.set(show.tint[0],show.tint[1],show.tint[2]).multiplyScalar(.01+.1*show.gain);fu.c.value.set(show.tint[0],show.tint[1],show.tint[2]).multiplyScalar(.03+.3*show.gain);}else{pu.base.value.set(.075,.04,.19);fu.c.value.set(.16,.14,.3);}const t=st.t,K=st.K,pal=PALETTES[st.pal],cov=st.dens,idle=st.kind==='idle'||st.kind==='rest';
  const strobeOn=!st.calm&&st.clock<st.strobe,sdim=strobeOn&&fr(st.clock*(globalThis.__SHOWX?3:9))>.5?1:!st.calm&&st.drv&&st.sdrive>.05&&fr(st.clock*3)>.5?st.sdrive:0   /* 頻閃每秒最多 3 次（光敏感，里子 12/25） */,hf=st.calm?0:st.hitflash,blind=st.calm?Math.min(st.blinder,.25):st.drv?Math.max(st.blinder,st.blindD*.85):st.blinder;
  const sw=st.sweep*1.6,smooth=st.calm?Math.min(1,dt*3):1;let lowSum=0,gR=0,gG=0,gB=0;
  /* 每道雷跟燈的位置無關的部分，一格只算一次（以前每顆燈都重算，雷多的時候每格多花十幾毫秒，後面的畫面排隊變慢）；已經暗到看不見的雷直接跳過 */
  const live=[];for(const sk of st.strikes){if(sk.t>3||sk.t<0)continue;const a2=Math.max(sk.amp,.8),L=(sk.amp>1.2?.1+.1*hash(sk.seed+7):.18+.22*hash(sk.seed+7))*(st.calm?1.7:1),u=sk.t-L;
   // 主擊瞬間全亮；之後回擊 1–3 下，間隔 30–120 毫秒不規則，一下比一下暗
   const nR=1+Math.floor(hash(sk.seed+3)*3),r1=.06+.03+.09*hash(sk.seed+1),r2=r1+.03+.09*hash(sk.seed+2),r3=r2+.03+.09*hash(sk.seed+4),main=u<0?0:u<.045?1:Math.exp(-(u-.045)*16);let flick=u<0?0:Math.max(main,u>r1?.75*Math.exp(-(u-r1)*28):0,nR>1&&u>r2?.5*Math.exp(-(u-r2)*30):0,nR>2&&u>r3?.32*Math.exp(-(u-r3)*32):0);if(st.calm)flick=u<0?0:.5*Math.exp(-u*4);
   if(u>=0&&flick<5e-4&&(st.calm||u>r3))continue;const stp=5+Math.floor(hash(sk.seed+5)*5),pr=sk.t/L,q=Math.floor(pr*stp);
   live.push({sk,a2,u,flick,pq:Math.min(1,(q+(hash(sk.seed+q*3.7)>.35?1:.4))/stp),tj:.3+.35*hash(sk.seed+Math.floor(sk.t*90)),bs:sk.port===8?0:sk.port>8.5?-1:1});}
  for(let i=0;i<N;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],port=PORT[i],al=AL[i],len=LEN[i],kind=KIND[i],rnd=RND[i],s=al*len;
   c[0]=c[1]=c[2]=b0[0]=b0[1]=b0[2]=bolt[0]=bolt[1]=bolt[2]=0;
   const segId=kind===2?port*53:Math.floor(s/.5)+port*53,hs=hash2(segId,st.densSeed),lit=Math.max(0,Math.min(1,(cov-hs)/.08+.5)),fs=fr(s/.5),soft=kind===2?1:ss(0,.15,fs)*ss(1,.85,fs),M=lit*(soft+(1-soft)*ss(.85,1,cov));
   // 1 呼吸：整組跟著慢慢起伏，像波一樣滾過舞台。待機時是紫色
   let k=K[1]*M;if(k>.001){const bw=.5+.5*Math.sin(6.2832*t*.18-(x*.35+y*.25)),b=(.06+.94*Math.pow(bw,1.6))*(.55+.45*st.lowslow);if(idle)addmix(k*(.55+b*1.1),VO,CR,.12+.1*Math.sin(t*.3+rnd*2));else addmix(k*b,CR,EM,.3+.3*Math.sin(t*.3+rnd*2));}tintLay(idle?0:pal[0]);
   // 2 蓄能：燈管裡飄移、結塊的光絲；礙子滿了會抖
   k=K[2]*M;if(k>.001){const ch=.45+.5*st.lowslow+.3*st.build,nn=fbm(s*2.2-t*.35,port*7.1+t*.12),body=ss(1-ch-.05,1-ch+.3,nn);if(kind===0)addmix(k*body*(.3+.7*ch),CR,EM,ch*nn);else if(kind===2)addmix(k*ch*(.6+.4*vn(t*12,port)),CR,WH,.4*ch*ch);else addmix(k*.45*body*ch*ss(.35,0,al),CR,EM,.3);}tintLay(pal[1]);
   // 3 放電：先導從閃電帶頂端竄下去，落地後整條一起亮、再回擊一兩次；同側燈管和礙子跟著閃
   k=K[3];if(st.strikes.length){let dr=0,dg=0,db=0;const side=Math.sign(x),ang=ANG[i];for(const {sk,a2,u,flick,pq,tj,bs} of live){
     if(kind===1&&port===sk.port){if(u<0){   // 先導：細、暗、一段一段往下竄，走走停停
       const tip=Math.exp(-Math.pow((al-pq)*len/.28,2))*tj,trail=al<pq&&hash2(Math.floor(s*5),sk.seed+Math.floor(sk.t*45))>.62?.1:0,v=a2*(tip+trail);bolt[0]+=v*.6;bolt[1]+=v*.5;bolt[2]+=v;}
      else{const v=a2*flick*(.85+.15*hash2(Math.floor(s*8),sk.seed+Math.floor(u*30)))*1.1;bolt[0]+=v*.8;bolt[1]+=v*.76;bolt[2]+=v;}}
     else if(kind===0&&(FIELD?adiff(ang,PANG[sk.port])<.6&&hash2(port*3.1,sk.seed)>.3:side===bs&&hash2(port*3.1,sk.seed)>.42)){const v=sk.amp*.9*flick*(.3+.7*ss(.2,1,al))*(.6+.4*hash(rnd*40+Math.floor(sk.t*30)));dr+=v*.6;dg+=v*.52;db+=v;}
     else if(kind===2&&hash2(rnd*50,Math.floor(sk.t*30)+sk.seed)>.25){const v=sk.amp*1.2*flick;dr+=v*.71;dg+=v*.66;db+=v;}}
    const kk=Math.max(k,.6);c[0]+=kk*Math.min(dr,1.5);c[1]+=kk*Math.min(dg,1.5);c[2]+=kk*Math.min(db,1.5);}tintLay(pal[2]);
   // 4 電流：一包一包的光沿燈帶跑，長短快慢都不一樣，會互相追過
   k=K[4];if(k>.001&&st.packets.length){let v=0;for(const pk of st.packets){if(pk.port!==port)continue;const tail=pk.head-pk.len;if(s>pk.head+.06||s<tail-.04)continue;v+=pk.amp*(1-ss(pk.head-.04,pk.head+.06,s))*ss(tail-.04,tail+.15*pk.len,s)*(.3+.7*Math.max(0,Math.min(1,(s-tail)/pk.len)));}if(v>0)addmix(k*Math.min(v,1.3),VO,WH,.35);}tintLay(pal[3]);
   // 5 光球：一小團光，每個 kick 跳到別的地方，落地閃一下
   k=K[5];if(k>.001||st.orb.hit>.02){const r=(.32+.45*st.kick)*(FIELD?2.6:1),dd=Math.hypot(x-st.orb.x,y-st.orb.y)/r,core=Math.exp(-Math.pow(dd/.5,2)),v=Math.exp(-dd*dd)+.8*core;addmix(Math.max(k,st.orb.hit*.6)*v*(.9+1.4*st.orb.hit),CR,WH,.2+.5*core*(.4+.6*st.orb.hit));}tintLay(pal[4]);
   // 6 掃描：一道光牆輪流沿左右、前後、高低掃過去
   k=K[6]*M;if(k>.001&&st.scanT<3){const cc=st.scanAx===0?(x+XR)/(2*XR):st.scanAx===1?(FIELD?(z+XR)/(2*XR):(z+1.6)/3.6):y/YR,v=Math.exp(-Math.pow((cc-st.scanT*.9)/.06,2))*Math.exp(-st.scanT*.4);addmix(k*v,VO,WH,.3);}tintLay(pal[5]);
   // 7 火花：隨機閃爍，hi-hat 越密越多
   k=Math.max(K[7],st.sparkBoost>0?1:0,st.drv?st.hat*.75:0);if(k>.001){const h=hash2(rnd*913+port,st.sparkSeed),dens=((st.drv?0:.03)+(st.drv?.3:.4)*st.hat+(st.sparkBoost>0?.3:0))*(.2+.8*cov);if(h>1-dens)addmix(k,EM,WH,.45*hash(h*77));}tintLay(pal[6]);
   // 8 色塊：燈帶一段一段亂跳，小鼓時爆開
   k=Math.max(K[8]*M,st.glitchBoost>0?lit:0);if(k>.001){const h=hash2(Math.floor(s*2.5)+port*37,st.glitchSeed);if(h>.72-.45*st.snare-(st.glitchBoost>0?.25:0))addc(k,h>.97?WH:h>.85?VO:CR);}tintLay(pal[7]);
   // 太亮：整個顏色照比例縮，不要每個色版各自截掉（截掉會變白）
   let pk=Math.max(c[0],c[1],c[2],1);c[0]/=pk;c[1]/=pk;c[2]/=pk;
   const gain=st.bright*(1-sdim*.9)*(.75+.25*st.I);c[0]*=gain;c[1]*=gain;c[2]*=gain;
   if(show){const l=Math.max(c[0],c[1],c[2]),w=show.mix;for(let q=0;q<3;q++)c[q]=(c[q]*(1-w)+l*show.tint[q]*w)*show.gain;}   /* 場景燈光新版：燈條跟著全場的配色和明暗走（main.js 每幀設定 show）；放在雷擊前面，雷擊照樣全亮 */
   c[0]+=Math.min(bolt[0],1.2);c[1]+=Math.min(bolt[1],1.2);c[2]+=Math.min(bolt[2],1.2);
   if(st.lr)for(let q=0;q<3;q++)c[q]*=.06+.94*ss(-.3,.3,x*st.lr);
   c[0]+=.6*hf*.2;c[1]+=.5*hf*.2;c[2]+=hf*.2;   // 全場閃白壓得很低：不要整片死白
   if(sw<.8){const cx=st.sweepDir<0?1-(x+XR)/(2*XR):(x+XR)/(2*XR),d=sw/.5-cx,v=(Math.exp(-Math.pow(d/.06,2))+(d>0?Math.exp(-d/.18)*.6:0))*(1-ss(.5,.8,sw));c[0]+=v;c[1]+=v;c[2]+=v;}
   if(blind>0){c[0]+=(1-c[0])*blind;c[1]+=(1-c[1])*blind;c[2]+=(1-c[2])*blind;}
   const bo=1-st.blackout;pk=Math.max(c[0],c[1],c[2],1);for(let q=0;q<3;q++){const v=c[q]/pk*bo*st.bright;colA[i*3+q]+=(v-colA[i*3+q])*smooth;}
   lowSum+=colA[i*3]+colA[i*3+1]+colA[i*3+2];gR+=colA[i*3];gG+=colA[i*3+1];gB+=colA[i*3+2];}
  st.glow[0]=gR/N;st.glow[1]=gG/N;st.glow[2]=gB/N;{let m=0;for(const sk of st.strikes)if(sk.t>0&&sk.t<1.2)m=Math.max(m,sk.amp*Math.exp(-Math.max(0,sk.t-.25)*5));st.bolt=m;}
  {const rc=strip.rc;for(let i=0;i<N;i++){const o=i*6,q=i*3;rc[o]=rc[o+3]=colA[q];rc[o+1]=rc[o+4]=colA[q+1];rc[o+2]=rc[o+5]=colA[q+2];}}geo.attributes.color.needsUpdate=true;st.flash=lowSum/(N*3);}
 // ---- 每幀 ----
 function update(dt,t,D){const drv=st.drv=!!(D&&D.on);const tgt=st.on?1:0;st.k+=(tgt-st.k)*Math.min(1,dt*(st.on?.9:1.4));if(st.k<.002&&!st.on){if(pts.visible){pts.visible=false;airR.m.visible=false;fu.k.value=0;}st.low=0;st.flash=0;return;}
  pts.visible=true;const rise=ss(.15,1,st.k);pu.rise.value=rise;pu.res.value.set(innerWidth,innerHeight);fu.k.value=st.k;fu.t.value=t;
  const sp=st.speed;st.t+=dt*sp;
  if(drv)driven(D,dt);else{const base=clockStep(dt),ev=source?source(st,dt,base):base;if(st.on)onEvents(ev);
  const d=Math.exp(-dt*8);st.kick*=d;st.snare*=Math.exp(-dt*10);st.hat*=Math.exp(-dt*16);st.low*=Math.exp(-dt*5);st.lowslow+=((st.hasKick?.9:.35)-st.lowslow)*Math.min(1,dt*.8);}st.orb.hit*=Math.exp(-dt/.3);
  if(!drv)for(let i=1;i<=8;i++)st.K[i]+=(st.Kt[i]-st.K[i])*Math.min(1,dt/(st.clock-st.dropT<1?.3:1.6));
  if(st.clock>(st.focusUntil||0))pick();
  for(const s of st.strikes)s.t+=dt;while(st.strikes.length&&st.strikes[0].t>3)st.strikes.shift();
  for(const p of st.packets){p.head+=p.spd*dt*(.7+.6*st.kick)*sp;if(p.jump&&p.head>p.jump){p.port=PORTS[Math.floor(Math.random()*PORTS.length)];p.head=0;p.jump=0;}}
  while(st.airQ.length&&st.clock>=Math.min(...st.airQ)){st.airQ.splice(st.airQ.indexOf(Math.min(...st.airQ)),1);airBolt(1);}airStep(dt);st.packets=st.packets.filter(p=>p.head-p.len<6);
  st.scanT+=dt*sp;st.sweep+=dt;st.sparkBoost-=dt;st.glitchBoost-=dt;if(!drv&&Math.floor(st.clock*20)!==st.sparkTick){st.sparkTick=Math.floor(st.clock*20);st.sparkSeed=Math.random()*99;}
  while(st.flashSeq.length&&st.clock>=st.flashSeq[0]){st.flashSeq.shift();st.hitflash=1;}st.hitflash*=Math.exp(-dt*14);
  if(st.cascade&&st.clock>=st.cascade.next){strike(1,[st.cascade.ports.pop()],0,drv);st.cascade.next=st.clock+st.cascade.gap;if(!st.cascade.ports.length)st.cascade=null;}
  st.blackout=st.held.has(6)?1:0;st.blinder=0;if(st.held.has(7))st.build=Math.min(1,st.build+dt/3);if(st.held.has(0)&&st.clock>(st.nextBolt||0)){strike(1,[BOLTS[Math.floor(Math.random()*BOLTS.length)]]);st.nextBolt=st.clock+.35;}
  // 自動模式：疏密、速度跟著段落走；手動碰過 20 秒內不搶
  if(st.auto&&!drv){if(!man('dens'))st.dens+=((st.kind==='idle'?.8:st.kind==='rest'?.3:st.clock-st.dropT<2?1:.22+.7*st.I)-st.dens)*Math.min(1,dt*1.2);if(!man('speed'))st.speed+=((.8+.4*st.I)*(st.clock-st.dropT<2?1.3:1)-st.speed)*Math.min(1,dt*.5);if(!man('bright'))st.bright+=(1-st.bright)*Math.min(1,dt*.5);}
  render(dt);}
 function open(){if(st.on)return;st.airQ.length=0;st.on=true;st.clock=0;st.beat=-1;st.sec=-1;st.hb=-1;st.dropT=-99;st.strikes.length=0;st.packets.length=0;st.manual={};st.held.clear();}
 function close(){st.on=false;st.held.clear();}
 return {root,st,HITS,update,open,close,toggle(){st.on?close():open();return st.on;},hit,
  set(k,v){st.manual[k]=st.clock;if(k==='pal')st.pal=((v|0)%PALETTES.length+PALETTES.length)%PALETTES.length;else if(k==='auto')st.auto=!!v;else if(k==='calm')st.calm=!!v;else st[k]=+v;},
  setSource(fn){source=fn;},setShow(s){st.show=s;},jump(sec){st.clock=sec*SEC_BEATS*BEAT-.05;st.beat=-1;st.sec=-1;st.hb=-1;st.strobe=0;st.dropT=-99;st.flashSeq=[];st.cascade=null;st.focusUntil=0;st.nextBolt=0;for(const k in st.manual)st.manual[k]=-99;},count:N,
  get on(){return st.on;},get k(){return st.k;},get low(){return st.low*st.k;},get flash(){return st.flash;},get strips(){return STRIPS;},get glow(){return st.glow;},get bolt(){return st.bolt*st.k;},get dropAge(){return st.clock-st.dropT;},get kind(){return st.kind;},get kickE(){return st.low;},get hatE(){return st.hat;},get driven(){return !!st.drv;},get beatf(){return st.clock/BEAT;},towers:leds.towers||[],get airLive(){return air.filter(b=>b.age<b.life).length;},airBolt};
}
