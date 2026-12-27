// 燈光導演：把「現在的音樂」變成一組控制值，燈條（party.js）和場景的燈（main.js）都看這一組，兩邊才會同一下亮。
// 兩種來源：
//   show：燈光譜（show/*.json，tools/bakeshow.py 用里子的 TD 的燈效引擎離線算好）＋播放位置。drop、換色、雷擊都落在歌的拍點上。
//   live：即時打點（ear.js 的 AudioWorklet）。沒有譜可以看，段落、蓄力、drop 用現場那套規則當場判斷。
// 手感（跟 TD 一樣）：大鼓 0 毫秒亮、約 120 毫秒暗掉；不把平滑過的能量直接推成亮度。
let LEAD=.025,SHOWN=.017;   // SHOWN：燈值算好到顯示卡真的畫完的時間（main.js 用 fence 實際量，電腦約 45 毫秒，不是一格）。LEAD：放歌時的提前量＝SHOWN＋0.3 格（事件平均會等半格才輪到，實測半格會早 5–7 毫秒）。譜是預先算好的，所以可以提前
const KD=.12,SD=.09,HD=.05;
export function createDirector(){
 const o={on:false,kind:'',pos:0,dt:0,kick:0,snare:0,hat:0,flash:0,I:0,dens:.6,speed:1,build:0,lowslow:0,strobe:0,lr:0,K:new Float32Array(9),blind:0,dark:0,dropAge:99,part:'idle',col:0,pal:0,beatf:0,ev:{kick:0,snare:0,hat:0,drop:false,col:false,strike:[],hop:0,scan:-1,sweep:false,packet:[]}};
 let S=null,src=null,est=0,init=false,lastFull=-9,soon=false,t0=0,L=null,ix={};
 const clearEv=()=>{const e=o.ev;e.kick=e.snare=e.hat=0;e.drop=e.col=e.sweep=false;e.hop=0;e.scan=-1;e.strike.length=0;e.packet.length=0;};
 // 整個場景的閃：光敏感的底線是每秒最多 3 次（里子 12/25）。鼓比這個密的時候，中間那幾下只輕輕帶過，燈條照樣每一下都打
 function hitFlash(f,now){if(now-lastFull>=.34&&!soon){lastFull=now;o.flash=Math.max(o.flash,f);}else o.flash=Math.max(o.flash,.32*f);}
 function decay(dt){o.kick*=Math.exp(-dt/KD);o.snare*=Math.exp(-dt/SD);o.hat*=Math.exp(-dt/HD);o.flash*=Math.exp(-dt/KD);o.dropAge+=dt;}
 function hit(k,f,now){const e=o.ev;if(k===0){o.kick=Math.max(o.kick,.4+.6*f);e.kick=Math.max(e.kick,f);hitFlash(.45+.55*f,now);}else if(k===1){o.snare=Math.max(o.snare,.4+.6*f);e.snare=Math.max(e.snare,f);if(f>.6)hitFlash(.5*f,now);}else{o.hat=Math.max(o.hat,.5+.5*f);e.hat=Math.max(e.hat,f);}}
 const seek=p=>{for(const k of ['kick','snare','hat','drop','col','pal','strike','hop','scan','sweep','packet']){const a=S[k];let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if((a[m][0]??a[m])<p*1000)lo=m+1;else hi=m;}ix[k]=lo;}
  o.dropAge=99;for(const d of S.drop)if(d/1000<=p)o.dropAge=p-d/1000;o.col=ix.col;o.pal=ix.pal?S.pal[ix.pal-1][1]:0;};
 function take(k,p,f){const a=S[k];while(ix[k]<a.length){const e=a[ix[k]],t=(e[0]??e)/1000;if(t>p)break;ix[k]++;f(e);}}
 function show(dt,now){const raw=src.pos();if(raw==null||!isFinite(raw))return false;LEAD+=(Math.min(.11,Math.max(SHOWN,dt)+dt*.3)-LEAD)*.05;const run=src.playing?src.playing():true,tgt=raw-(src.lat?src.lat():0)+LEAD;
  // 播放器回報的位置一格一格跳：自己順著走，慢慢往回報的位置靠；差太多（拖曳、換歌、循環）才直接跳過去
  if(!init||Math.abs(tgt-est)>.08){est=tgt;init=true;seek(est);}else if(run)est+=dt+(tgt-est-dt)*Math.min(1,dt*14);
  const p=Math.max(0,est);o.pos=p;decay(dt);soon=S.drop.some(d=>d/1000>p&&d/1000-p<.36);   /* drop 的全白也算一次大閃：前 0.36 秒的鼓只輕輕帶過，黑接全白才不會超過每秒 3 次 */
  if(run){take('kick',p,e=>hit(0,e[1]/99,now));take('snare',p,e=>hit(1,e[1]/99,now));take('hat',p,e=>hit(2,e[1]/99,now));
   take('drop',p+dt*.25,e=>{/* drop 再早四分之一格：寧可早一點點，不要晚 */o.ev.drop=true;o.dropAge=Math.max(0,p-e/1000);lastFull=now;});take('col',p,()=>{o.ev.col=true;o.col++;});take('pal',p,e=>{o.pal=e[1];});take('hop',p,()=>{o.ev.hop++;});take('scan',p,e=>{o.ev.scan=e[1];});take('sweep',p,()=>{o.ev.sweep=true;});take('packet',p,e=>{o.ev.packet.push(e);});take('strike',p,e=>{o.ev.strike.push(e[1]/99*1.5);});}
  const x=p*1000/S.step,n=S.rows[0].length,i=Math.min(n-1,Math.floor(x)),j=Math.min(n-1,i+1),u=x-i,g=q=>(S.rows[q][i]+(S.rows[q][j]-S.rows[q][i])*u)/99;
  for(let q=0;q<8;q++)o.K[q+1]=g(q);o.I=g(8);o.dens=g(9);o.speed=.2+3*g(11)*.55;o.build=g(12);o.lowslow=g(13);o.strobe=o.dropAge<2?0:g(14);const lr=S.rows[15][i];o.lr=lr<20?-1:lr>80?1:0;
  for(let q=0;q<S.drop.length;q++){const left=S.drop[q]/1000-p,len=S.build[q]/1000;if(left>0&&left<len&&len>.8)o.build=Math.max(o.build,Math.pow(1-left/len,1.3));}
  /* drop 前的靜音（譜裡的 hush，150 毫秒以上才有）：60 毫秒內全場壓到接近黑，drop 那一格放開 */
  o.dark=0;if(S.hush&&o.dropAge>.5)for(const h of S.hush){const a=h[0]/1000;if(p>=a&&p<h[1]/1000)o.dark=Math.min(1,(p-a)/.06);}
  if(o.dropAge<4)o.build=0;o.beatf=p*S.bpm/60;return true;}
 // ---- 即時：沒有譜，邊聽邊判斷（規則照 TD 引擎的 section_step／auto_hits） ----
 const live0=()=>({k:[],on:[],ref:1e-4,loud:0,low:0,lowRef:1e-4,I:0,quiet:-1,kRef:0,drop:-99,colT:0,build:0,beat:.5,n:0,lastK:-9,phr:0,K:new Float32Array(9)});
 function live(dt,now){o.dark=0;soon=false;decay(dt);const q=src.take();let top=0;for(const h of q){if(h.p!==undefined){top=Math.max(top,h.p);continue;}hit(h.k,h.f,now);if(h.k===0){const g=now-L.lastK;if(g>.28&&g<.8)L.beat+=(g-L.beat)*.12;L.lastK=now;L.k.push(now);L.n++;}else L.on.push(now);}
  while(L.k.length&&L.k[0]<now-3)L.k.shift();while(L.on.length&&L.on[0]<now-2)L.on.shift();
  const lv=src.level();L.ref=Math.max(lv[3],L.ref*Math.exp(-dt/40),2e-4);L.lowRef=Math.max(lv[0],L.lowRef*Math.exp(-dt/20),1e-4);const loud=Math.min(1,Math.max(0,(20*Math.log10(lv[3]/L.ref+1e-6)+20)/14)),lowN=lv[0]/L.lowRef;L.loud+=(loud-L.loud)*Math.min(1,dt/(loud>L.loud?.12:1.2));L.low+=(lowN-L.low)*Math.min(1,dt/(lowN>L.low?.05:.5));
  const kr=L.k.length/3,or=L.on.length/2,drive=Math.max(Math.min(1,Math.max(0,(kr-.7)/1.2)),.8*Math.min(1,Math.max(0,(or-2)/3))),tg=L.loud*(.3+.7*drive);L.I+=(tg-L.I)*Math.min(1,dt/(tg>L.I?.4:2.2));
  // 蓄力：低頻收掉、小鼓和 hi-hat 還在密集打 → 一路往上推；drop：低頻空了 2.5 秒以上，大鼓整個回來的「第一下」就算，不等
  const empty=L.low<.5&&L.loud>.15;if(empty){if(L.quiet<0)L.quiet=now;}
  L.build=empty&&or>3.5?Math.min(1,L.build+dt/7):Math.max(0,L.build-dt*(empty?.1:1.2));
  /* 這一下跟之前的大鼓一樣重才算（只看當下的低頻量會慢 50 毫秒以上）；一開始就沒有大鼓可以比的，要先蓄力過 */
  const big=top?(L.kRef>0?top>.5*L.kRef:L.build>.4):!src.peaks&&q.some(h=>h.k===0&&h.f>.7)&&lowN>.45;if(top&&L.quiet<0)L.kRef=Math.max(top,L.kRef*.985);
  if(big&&L.quiet>=0){const len=now-L.quiet;if(len>2.5&&now-L.drop>12){L.drop=now;o.ev.drop=true;o.dropAge=0;lastFull=now;L.I=Math.max(L.I,.9);L.build=0;o.col++;o.ev.col=true;o.pal=(o.pal+1)%4;L.colT=now;L.phr=0;}L.quiet=-1;L.low=Math.max(L.low,.5);if(top)L.kRef=Math.max(L.kRef,top);}else if(!empty&&L.low>.6)L.quiet=-1;
  if(o.ev.kick&&now-L.colT>32*L.beat){L.colT=now;o.col++;o.ev.col=true;}
  if(now>L.phr){L.phr=now+6+Math.random()*6;const I=L.I,n=I<.3?1:I<.7?2:3,pool=(I<.3?[1,2,5]:I<.7?[1,2,4,5,6,7]:[3,4,5,6,7,8]).sort(()=>Math.random()-.5).slice(0,n);L.K.fill(0);for(const k of pool)L.K[k]=.7+.3*Math.random();if(I>.6)L.K[3]=1;o.scanAx=(o.scanAx|0)+1;}
  for(let i=1;i<9;i++)o.K[i]+=(L.K[i]-o.K[i])*Math.min(1,dt/(now-L.drop<1?.2:1));
  o.I=L.I;o.build=L.build;o.lowslow=L.low;o.dens=o.dropAge<2?1:Math.min(1,.25+.6*L.I+.4*L.build);o.speed=.7+.6*L.I+L.build;o.strobe=L.build>.5?.6*L.build:0;o.lr=0;o.beatf+=dt/L.beat;
  const e=o.ev;if(e.kick&&Math.random()<.25+.55*L.I)e.strike.push(.45+.75*e.kick);if(e.snare&&L.I>.6&&Math.random()<.4)e.strike.push(.5+.4*e.snare);if(e.kick&&o.K[5]>.05)e.hop=1;if(e.snare&&o.K[6]>.05)e.scan=L.n%3;
  if(o.K[4]>.05){if(e.kick)e.packet.push([0,1.2,3.5,70,10]);if(e.snare)e.packet.push([0,.5,8,70,50]);if(e.hat&&Math.random()<.5)e.packet.push([0,.16,14,45,90]);}
  return true;}
 function update(dt,now){clearEv();o.dt=dt;if(!src){if(o.on){o.on=false;o.kind='';o.kick=o.snare=o.hat=o.flash=o.build=o.blind=o.dark=0;}return o;}
  o.on=src.kind==='show'?show(dt,now):live(dt,now);o.kind=src.kind;
  // drop：一拍全白，接著換色盤
  const beat=S&&src.kind==='show'?60/S.bpm:L?L.beat:.45,bl=Math.min(.45,Math.max(.3,beat));o.blind=o.dropAge<bl?1-Math.pow(o.dropAge/bl,3):0;
  o.part=o.dropAge<8*beat*2?'drop':o.build>.08?'build':o.I<.3?'rest':o.I>.72?'peak':'verse';return o;}
 return {o,update,/* 量到一次「幾毫秒後才畫完」 */shown(s){if(s>0&&s<.25)SHOWN+=(Math.min(.09,s)-SHOWN)*.08;},get lag(){return SHOWN;},get lead(){return LEAD;},use(s){if(s===src)return;src=s;init=false;S=s&&s.kind==='show'?s.show:null;L=s&&s.kind==='live'?live0():null;o.dropAge=99;o.beatf=0;o.K.fill(0);},get src(){return src;}};
}
// 燈光譜：用到才下載，抓過的留著
const got={};
export function loadShow(id){return got[id]||(got[id]=fetch('./show/'+id+'.json').then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>j&&j.v===1&&Array.isArray(j.rows)?j:null).catch(()=>{delete got[id];return null;}));}
