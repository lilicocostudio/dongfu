// 洞府的聲音匯流排：環境 BGM（loop）、機器音效（fx：點火 → 穩態循環 → 停機）。track() 留給之後的曲子。
// 全部聲音先過總音量（可到 150%）→ 壓縮器（防爆音）→ 喇叭。放送（SoundCloud）播放時呼叫 duck(true)，洞府自己的聲音全部停。
// 總限幅器：洞府的聲音和放送的歌（ear.js）相加之後才進來，最大不超過 −1 dBFS。
// −1.9 dBFS 以下完全不動，所以平常的音量和比例不變；只有超過的尖峰會被壓圓。瀏覽器內建的壓縮器會自動補增益，不能拿來當限幅器。
export const LIMIT={from:.8,top:.891,range:4};   // 從多大開始壓、上限、最多吃得下多大的輸入（4＝+12 dBFS）
export const limit=x=>{const a=Math.abs(x),k=LIMIT.top-LIMIT.from;return a<=LIMIT.from?x:Math.sign(x)*(LIMIT.from+k*Math.tanh((a-LIMIT.from)/k));};
let getBus=null;export const sharedBus=()=>getBus?getBus():null;   // {ac,out}：要跟洞府的聲音一起進限幅器的，接到 out
export function createMusic(){
 const AC=window.AudioContext||window.webkitAudioContext;let ac=null,lim=null,master=null,fxBus=null,loopBus=null,vol=1,ducked=false,hushed=false,bgm=null,trk=null,trkN=0,trkMute=false;const TB={};
 try{const v=parseFloat(localStorage.getItem('df_vol'));if(isFinite(v))vol=Math.min(1.5,Math.max(0,v));}catch(e){}
 function ctx(){if(!ac&&AC){ac=new AC();master=ac.createGain();const cp=ac.createDynamicsCompressor();cp.threshold.value=-10;cp.knee.value=6;cp.ratio.value=12;cp.attack.value=.003;cp.release.value=.2;
  {const ws=ac.createWaveShaper(),N=8192,c=new Float32Array(N+1);for(let i=0;i<=N;i++)c[i]=limit((i/N*2-1)*LIMIT.range);ws.curve=c;lim=ac.createGain();lim.gain.value=1/LIMIT.range;lim.connect(ws).connect(ac.destination);}
  master.connect(cp).connect(lim);fxBus=ac.createGain();fxBus.connect(cp);loopBus=ac.createGain();loopBus.connect(fxBus);/* 一直響的背景音（機器的穩態循環、開爐的嗡聲）另外走 loopBus：放派對歌或放送時淡出到 0，停了再淡回來（里子 12/25：「放派對歌的時候背景音一直持續很吵應該要切掉」）。單次音效和滑索聲留著，壓低一半 *//* 機器音效走自己的路：放送、開陣放音樂時洞府的 BGM 會讓路靜音，但機器啟動的聲音要照樣聽得到 */apply();}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});return ac;}
 getBus=()=>ctx()?{ac,out:lim}:null;
 function apply(){if(trk&&ac)trk.v.gain.setTargetAtTime(trkMute?0:vol,ac.currentTime,.08);if(master){const g=master.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);if(ducked||hushed)g.linearRampToValueAtTime(0,t+1);else g.setTargetAtTime(vol,t,.9);/* 讓路：1 秒內線性淡到完全 0（以前是指數趨近，1 秒時還剩 6%）；回來約 2–3 秒淡入 */fxBus.gain.setTargetAtTime(vol*(ducked?.3:1),ac.currentTime,.2);/* 放歌時單次音效壓到 30%（里子 12/26） */loopBus.gain.setTargetAtTime(ducked?0:1,ac.currentTime,ducked?.35:.9);}}   // 讓路時約 1 秒淡出，回來約 2–3 秒淡入
 async function load(url){const a=ctx();const buf=await (await fetch(url)).arrayBuffer();return await a.decodeAudioData(buf);}
 function start(buf,loop){const s=ac.createBufferSource();s.buffer=buf;s.loop=loop;const g=ac.createGain(),an=ac.createAnalyser();an.fftSize=2048;s.connect(g).connect(an).connect(master);s.start();return {s,g,an,t0:ac.currentTime,stop(){try{s.stop();}catch(e){}}};}
 // ---- 機器音效：audio/fx/<名字>_ignite.ogg、_loop.ogg、_off.ogg。第一次啟動才下載 ----
 const FX={};
 function fxGet(k){return FX[k]||(FX[k]={v:1,want:false,g:null,src:[],p:null,b:null});}
 function fxLoad(k){const f=fxGet(k);if(!f.p)f.p=Promise.all(['ignite','loop','off'].map(n=>load('audio/fx/'+k+'_'+n+'.ogg'))).then(b=>{f.b=b;}).catch(()=>{f.p=null;});return f.p.then(()=>f);}
 function fxKill(f,t){const g=f.g,src=f.src;f.g=null;f.src=[];if(!g)return;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.1);setTimeout(()=>{src.forEach(s=>{try{s.stop();}catch(e){}});try{g.disconnect();}catch(e){}},700);}
 function fxOn(k){const f=fxGet(k);f.want=true;if(!ctx())return;fxLoad(k).then(()=>{if(!f.b||!f.want)return;const t=ac.currentTime+.02,d=f.b[0].duration,X=.6;fxKill(f,t);
   const g=ac.createGain();g.gain.value=f.v;g.connect(loopBus);const mk=(buf,loop)=>{const s=ac.createBufferSource(),q=ac.createGain();s.buffer=buf;s.loop=loop;s.connect(q).connect(g);return [s,q];};
   const [a,ga]=mk(f.b[0],false),[l,gl]=mk(f.b[1],true);ga.gain.setValueAtTime(1,t+d-X);ga.gain.linearRampToValueAtTime(0,t+d);gl.gain.setValueAtTime(0,t+d-X);gl.gain.linearRampToValueAtTime(1,t+d);a.start(t);l.start(t+d-X);f.g=g;f.src=[a,l];f.state='on';});}
 function fxOff(k){const f=fxGet(k);f.want=false;if(!ac||!f.b||!f.g||f.state!=='on')return;const t=ac.currentTime;fxKill(f,t);const g=ac.createGain();g.gain.value=f.v;g.connect(fxBus);const s=ac.createBufferSource();s.buffer=f.b[2];s.connect(g);s.start(t);f.g=g;f.src=[s];f.state='off';s.onended=()=>{if(f.g===g){f.g=null;f.src=[];f.state='';try{g.disconnect();}catch(e){}}};}
 function fxVol(k,v){const f=fxGet(k);v=Math.max(0,Math.min(1,v));if(Math.abs(v-f.v)<.004)return;f.v=v;if(f.g&&ac)f.g.gain.setTargetAtTime(v,ac.currentTime,.12);}
 return {
  /* 開爐每一道的一聲短音：機關的提示音，很小聲，走音效那條線（跟著音量和靜音） */
  /* 開爐的低頻電流嗡聲：hum(true) 淡入、hum(false) 淡出後停掉。音量很低，走音效線 */
  hum(on){try{if(on){if(this._hum||!ctx()||ac.state!=='running')return;const t=ac.currentTime,g=ac.createGain(),lp=ac.createBiquadFilter(),o1=ac.createOscillator(),o2=ac.createOscillator(),o3=ac.createOscillator();lp.type='lowpass';lp.frequency.value=260;o1.type='sine';o1.frequency.value=55;o2.type='sawtooth';o2.frequency.value=110.4;o3.type='sine';o3.frequency.value=82.6;const g2=ac.createGain();g2.gain.value=.22;o2.connect(g2);g2.connect(lp);o1.connect(lp);o3.connect(lp);lp.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+1.6);g.connect(loopBus||master);o1.start();o2.start();o3.start();this._hum={g,o:[o1,o2,o3]};}else if(this._hum){const h=this._hum,t=ac.currentTime;this._hum=null;h.g.gain.cancelScheduledValues(t);h.g.gain.setValueAtTime(h.g.gain.value,t);h.g.gain.linearRampToValueAtTime(0,t+.9);h.o.forEach(o=>o.stop(t+1));}}catch(e){}},
  /* 滑索（里子 12/25 准用程式合成，開爐之外的另一個例外）：風聲是濾波噪音，鋼索嗡聲是低頻；v 是 0–1 的速度，越快越亮越大聲，v=0 淡出停掉。走音效線，跟著音量和靜音 */
  zip(v){try{if(v>0){if(!this._zip){if(!ctx()||ac.state!=='running')return;const g=ac.createGain(),n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=b;n.loop=true;
     const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=.7;const ng=ac.createGain();ng.gain.value=0;n.connect(bp).connect(ng).connect(g);const o=ac.createOscillator(),o2=ac.createOscillator(),og=ac.createGain(),lp=ac.createBiquadFilter();o.type='sawtooth';o2.type='sine';lp.type='lowpass';lp.frequency.value=380;og.gain.value=0;o.connect(lp);o2.connect(lp);lp.connect(og).connect(g);
     g.gain.value=0;g.connect(fxBus||master);n.start();o.start();o2.start();this._zip={g,bp,ng,o,o2,og,src:[n,o,o2]};}
    const z=this._zip,t=ac.currentTime;z.g.gain.setTargetAtTime(1,t,.1);z.bp.frequency.setTargetAtTime(350+1900*v,t,.15);z.ng.gain.setTargetAtTime(.015+.085*v*v,t,.15);z.o.frequency.setTargetAtTime(58+70*v,t,.15);z.o2.frequency.setTargetAtTime(116+140*v,t,.15);z.og.gain.setTargetAtTime(.01+.026*v,t,.15);}
   else if(this._zip){const z=this._zip,t=ac.currentTime;this._zip=null;z.g.gain.setTargetAtTime(0,t,.12);setTimeout(()=>{for(const s of z.src)try{s.stop();}catch(e){}try{z.g.disconnect();}catch(e){}},700);}}catch(e){}},
  /* 掛上滑索、落地的金屬「喀」一聲 */
  clank(){try{if(!ctx()||ac.state!=='running')return;const t=ac.currentTime;for(const [f,d,a] of [[1850,.09,.045],[2960,.06,.028],[640,.14,.04]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.82,t+d);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(fxBus||master);o.start(t);o.stop(t+d+.02);}}catch(e){}},
  blip(f,d=.6,g=.045){try{if(!ctx()||ac.state!=='running')return;const t=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),gn=ac.createGain();o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2.01;gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g,t+.02);gn.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(gn);o2.connect(gn);gn.connect(fxBus||master);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05);}catch(e){}},
  fxOn,fxOff,fxVol,fxState(k){const f=FX[k];return f?{state:f.state||'',want:f.want,loaded:!!f.b,v:+f.v.toFixed(3),live:!!f.g}:null;},
  get volume(){return vol;},set volume(v){vol=Math.min(1.5,Math.max(0,+v||0));try{localStorage.setItem('df_vol',String(vol));}catch(e){}apply();},
  duck(on){ducked=!!on;apply();},/* 開爐音效播放時只讓 BGM 淡出（音效線路照常），結束淡回來 */hush(on){hushed=!!on;apply();},get hushed(){return hushed;},get fxBus(){ctx();return fxBus;},resume(){if(ac)ctx();},
  // 環境 BGM：無縫循環的 ogg
  async loop(url){const buf=await load(url);if(bgm)bgm.stop();bgm=start(buf,true);bgm.g.gain.setValueAtTime(0,ac.currentTime);bgm.g.gain.linearRampToValueAtTime(.8,ac.currentTime+3);return bgm;},stopLoop(){if(!bgm)return;const b=bgm;bgm=null;b.g.gain.setTargetAtTime(0,ac.currentTime,.25);setTimeout(()=>b.stop(),1200);},get looping(){return !!bgm;},get ducked(){return ducked;},get buses(){return master?{bgm:master.gain.value,loop:loopBus.gain.value,fx:fxBus.gain.value,vol}:null;},
  // 派對陣法曲：固定 BPM，beats 是節拍時間表（秒）。回傳的物件有 an（AnalyserNode）和 time()，給燈網當節拍來源
  /* 走自己的線直接進限幅器：開陣時 BGM 會讓路（master 淡到 0），曲子不能跟著消失。lat() 是聲音送出去到聽得到的時間（藍牙可能 0.2 秒），燈要等它 */
  async track(url,meta){const id=trkN=(trkN||0)+1,buf=TB[url]||(TB[url]=await load(url));if(id!==trkN||!ctx())return null;if(trk)trk.stop();const s=ac.createBufferSource(),g=ac.createGain(),v=ac.createGain(),t0=ac.currentTime+.05;s.buffer=buf;s.loop=true;s.connect(g).connect(v).connect(lim);g.gain.value=(meta&&meta.gain)||.63;v.gain.value=vol*(trkMute?0:1);s.start(t0);
   trk={s,g,v,t0,meta:meta||{},time:()=>{const x=ac.currentTime-t0;return x<0?0:x%buf.duration;},stop(){const t=ac.currentTime;v.gain.cancelScheduledValues(t);v.gain.setValueAtTime(v.gain.value,t);v.gain.linearRampToValueAtTime(0,t+.5);setTimeout(()=>{try{s.stop();v.disconnect();}catch(e){}},600);}};return trk;},
  stopTrack(){trkN=(trkN||0)+1;if(trk)trk.stop();trk=null;},get trk(){return trk;},trackMute(m){trkMute=!!m;apply();},lat(){return ac?(ac.outputLatency||ac.baseLatency||0):0;},
  get ac(){return ac;}};
}
