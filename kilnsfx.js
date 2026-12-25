/* 開爐音效（里子 12/26：「開爐音效可以做跟入口動畫一樣的音效 只是可以刪到剩重點」）
   合成的寫法逐行抄自 pojin/pojin.js（env、osc、nz、pan、九聲擊破）；破禁頁本身沒有動。
   接在洞府自己的音效線路（fxBus）上，音量跟著音量滑桿。略過時 80 ms 內淡掉、所有發聲節點停掉。 */
function env(p,t,a,pk,d){p.setValueAtTime(.0001,t);p.exponentialRampToValueAtTime(pk,t+a);p.exponentialRampToValueAtTime(.0001,t+a+d);}
function osc(G,type,f,t,d,pk,a,dest,f2,ft){const c=G.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+(ft||d));
 env(g.gain,t,a||.005,pk,d);o.connect(g);g.connect(dest||G.bus);o.start(t);o.stop(t+(a||.005)+d+.05);return o;}
function nz(G,t,d,pk,ft,f,Q,a,dest,f2,fT){const c=G.ctx,s=c.createBufferSource();s.buffer=G.nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=ft;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+(fT||d));fl.Q.value=Q||.7;
 const g=c.createGain();env(g.gain,t,a||.005,pk,d);s.connect(fl);fl.connect(g);g.connect(dest||G.bus);s.start(t,Math.random()*1.5);s.stop(t+(a||.005)+d+.05);}
function pan(G,x){const p=G.ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,x));p.connect(G.bus);return p;}
const BRK=[
 (G,t)=>{ // 象 paper tear: dense crackle accelerating, rising band, final flap whoosh
  let tt=t;for(let i=0;i<110;i++){const k=i/110;nz(G,tt,.008+Math.random()*.012,.12+Math.random()*.22,'bandpass',1400+k*3200+Math.random()*800,1.2,.0008,pan(G,(Math.random()-.5)*.6));tt+=.0075*(1.15-k*.7)*(.5+Math.random());}
  nz(G,t,.55,.10,'bandpass',900,.9,.05,0,3500,.5);nz(G,tt,.35,.18,'bandpass',600,.8,.01,0,2400,.3);},
 (G,t)=>{ // 骨 shatter: crack transient + scattered inharmonic shards, thinning
  nz(G,t,.12,.5,'highpass',2500,.7,.001);nz(G,t,.06,.4,'bandpass',5000,1,.0005);
  for(let i=0;i<34;i++){const tt=t+.01+Math.pow(Math.random(),2.2)*.9,f=2200+Math.random()*5200,pn=pan(G,(Math.random()-.5)*1.6);
   osc(G,'sine',f,tt,.12+Math.random()*.3,.05,.001,pn);osc(G,'sine',f*2.76,tt,.08+Math.random()*.15,.025,.001,pn);}},
 (G,t)=>{ // 絲 layers slide apart, alternating L/R
  for(let i=0;i<6;i++){const tt=t+i*.075+Math.random()*.02,dir=i%2?1:-1;const p=pan(G,dir*.2);
   p.pan.setValueAtTime(dir*.1,tt);p.pan.linearRampToValueAtTime(dir*.95,tt+.35);
   nz(G,tt,.32,.20,'bandpass',700+i*120,3,.02,p,2600+i*200,.3);nz(G,tt,.05,.12,'highpass',4000,.7,.002,p);}},
 (G,t)=>{ // 魄 draining: sinking glugs + suction sweep down
  nz(G,t,1.15,.22,'lowpass',900,4,.06,0,140,1.1);nz(G,t+.15,.9,.10,'bandpass',500,6,.1,0,180,.85);
  for(let i=0;i<18;i++){const k=i/18,tt=t+k*1.0+Math.random()*.05,f=520-k*330+Math.random()*80;osc(G,'sine',f,tt,.07+k*.06,.11,.004,pan(G,(Math.random()-.5)*.4),f*.5,.06+k*.05);}
  osc(G,'sine',140,t+1.05,.18,.18,.01,0,60,.16);},
 (G,t)=>{ // 礪 grinder whine + sparks
  const c=G.ctx,o=c.createOscillator(),bp=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(1800,t);o.frequency.linearRampToValueAtTime(2900,t+.5);o.frequency.linearRampToValueAtTime(2200,t+1.);
  bp.type='bandpass';bp.frequency.value=2600;bp.Q.value=6;env(g.gain,t,.04,.07,.95);o.connect(bp);bp.connect(g);g.connect(G.bus);o.start(t);o.stop(t+1.1);
  nz(G,t,1.,.22,'bandpass',2400,4,.03,0,3800);
  for(let i=0;i<40;i++){const tt=t+.05+Math.random()*.95;nz(G,tt,.006+Math.random()*.01,.25+Math.random()*.25,'highpass',5500,.7,.0005,pan(G,(Math.random()-.5)*1.8));}},
 (G,t)=>{ // 彩 spray: psst attack, hiss spreading L/R
  nz(G,t,.06,.25,'bandpass',2200,1,.002);
  for(const d of [-1,1]){const p=pan(G,0);p.pan.setValueAtTime(0,t);p.pan.linearRampToValueAtTime(d*.9,t+1.);nz(G,t+.03,1.05,.16,'highpass',3500,.7,.06,p,7000,1.);}
  nz(G,t,.8,.08,'lowpass',1200,.7,.05,0,400);},
 (G,t)=>{ // 光 LEDs pop off one by one, random pan, thinning
  for(let i=0;i<26;i++){const k=i/26,tt=t+Math.pow(k,1.6)*1.1+Math.random()*.03,f=2600+Math.random()*2600,pn=pan(G,(Math.random()-.5)*1.8);
   osc(G,'sine',f,tt,.05,.09,.0008,pn,f*.45,.05);nz(G,tt,.008,.12,'highpass',6000,.7,.0005,pn);}
  osc(G,'sine',90,t+1.15,.2,.12,.005,0,50,.18);},
 (G,t)=>{ // 音 sub drop + crack
  osc(G,'sine',150,t,1.6,.95,.004,G.dist,30,1.4);osc(G,'sine',75,t,1.2,.5,.004,0,28,1.1);nz(G,t,1.4,.3,'lowpass',160,1,.01);
  nz(G,t,.25,.4,'highpass',1800,.7,.001);for(let i=0;i<18;i++){nz(G,t+Math.random()*.5,.02,.2,'bandpass',3000+Math.random()*3000,1,.001,pan(G,(Math.random()-.5)*1.8));}},
 (G,t)=>{ // 啟 heavy doors grind apart L/R, then airy light swell (no bells)
  for(const d of [-1,1]){const p=pan(G,d*.15);p.pan.setValueAtTime(d*.15,t);p.pan.linearRampToValueAtTime(d*.9,t+2.);
   const c=G.ctx,s=c.createBufferSource();s.buffer=G.nb;s.loop=true;const lp=c.createBiquadFilter();lp.type='bandpass';lp.frequency.value=180;lp.Q.value=2.5;
   const g=c.createGain();env(g.gain,t,.35,.45,1.9);const am=c.createOscillator();am.frequency.value=13+d*2;const ag=c.createGain();ag.gain.value=.18;am.connect(ag);ag.connect(g.gain);
   s.connect(lp);lp.connect(g);g.connect(p);s.start(t);s.stop(t+2.4);am.start(t);am.stop(t+2.4);
   osc(G,'sawtooth',48+d*3,t,2.,.05,.4,p,40,2.);}
  nz(G,t,2.3,.35,'lowpass',110,1,.3);
  const c=G.ctx;[220,277.2,329.6,440,554.4,659.3].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f*(1+(i%2?.003:-.003));env(g.gain,t+.6,1.4,.028,2.6);
   const tr=c.createOscillator();tr.frequency.value=4.5+i*.3;const tg=c.createGain();tg.gain.value=f*.004;tr.connect(tg);tg.connect(o.frequency);o.connect(g);g.connect(G.bus);o.start(t+.6);o.stop(t+4.8);tr.start(t+.6);tr.stop(t+4.8);});
  for(const d of [-1,1]){const p=pan(G,d*.7);nz(G,t+.7,3.,.05,'bandpass',3500,2,1.4,p,6500,2.5);}},
];
export function createKilnSfx(getAc,getDest){
 let G=null,live=new Set(),nb=null,ir=null;
 function build(){const ac=getAc();if(!ac||ac.state!=='running')return null;const track=n=>{live.add(n);n.addEventListener('ended',()=>live.delete(n));return n;};
  // 只把會發聲的來源記下來，其餘照原樣交給 AudioContext
  const c={get currentTime(){return ac.currentTime;},get sampleRate(){return ac.sampleRate;},createOscillator:()=>track(ac.createOscillator()),createBufferSource:()=>track(ac.createBufferSource()),createGain:()=>ac.createGain(),createBiquadFilter:()=>ac.createBiquadFilter(),createStereoPanner:()=>ac.createStereoPanner()};
  if(!nb){nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   ir=ac.createBuffer(2,ac.sampleRate*3.2,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2);}}
  const g={ctx:c,nb};g.out=ac.createGain();g.out.gain.value=.6;g.out.connect(getDest());
  const cv=ac.createConvolver();cv.buffer=ir;const rs=ac.createGain();rs.gain.value=.32;rs.connect(cv);cv.connect(g.out);
  g.bus=ac.createGain();g.bus.connect(g.out);g.bus.connect(rs);
  const ws=ac.createWaveShaper(),cu=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cu[i]=Math.tanh(x*3.2);}ws.curve=cu;g.dist=ws;ws.connect(g.bus);return g;}
 const run=f=>{try{if(!G)G=build();if(G)f(G,G.ctx.currentTime+.01);}catch(e){}};
 return {
  // 起手：破禁一開始蓄力那一聲
  start(){run((G,t)=>{nz(G,t,.5,.13,'bandpass',300,4,.45,0,4500,.55);osc(G,'sine',220,t,.55,.05,.4,0,900,.55);});},
  // 九道字卡：各配破禁同一重的擊破聲（低頻一擊加該重的質感）
  step(i){run((G,t)=>{osc(G,'sine',95,t,.45,i===7?.2:.8,.003,0,36,.35);nz(G,t,.25,.3,'lowpass',260,.7,.002);BRK[i](G,t);});},
  // 出爐：破禁 LOGO 終章那一下
  fin(){run((G,t)=>{osc(G,'sine',1568,t,1.4,.035,.08);osc(G,'sine',2093,t+.06,1.3,.025,.08);osc(G,'sine',60,t+.05,2.,.5,.05,0,38,1.8);nz(G,t+.1,1.8,.22,'lowpass',400,.7,.4,0,90,1.7);nz(G,t+.9,1.3,.3,'bandpass',200,1.5,.9,0,6000,1.2);});},
  // 略過、取消：80 ms 淡掉，接著把還在響的節點全部停掉
  stop(){const g=G;G=null;if(!g)return;try{const ac=getAc(),t=ac.currentTime,p=g.out.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+.08);}catch(e){}
   const L=[...live];setTimeout(()=>{for(const n of L){try{n.stop();}catch(e){}live.delete(n);}try{g.out.disconnect();}catch(e){}},95);},
  get state(){return {live:live.size,on:!!G,gain:G?G.out.gain.value:0};}};}
