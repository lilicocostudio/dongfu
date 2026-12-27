// 放送：大鋰烯玉簡上的混音清單。只用 SoundCloud 官方嵌入播放器和它的 Widget API，不下載、不轉存音檔。
// 聽的人按下播放之前，不會連到 SoundCloud（iframe 和 api.js 都是按了才載入）。
// 燈光：曲目有節拍資料檔（mixes.json 的 beat 欄位）就照資料檔＋Widget 回報的播放位置對時；沒有就照 bpm 算。
// 節拍資料檔格式：{"step":0.05,"beats":[秒,…],"low":[0–1,…],"mid":[…],"high":[…]}，low/mid/high 每 step 秒一格。
// 里子 12/24 決定：即時燈光（節拍資料檔對時、分頁收音、現場模式）先不做。程式留著，REACTIVE 改成 true 才會接上；現在燈只照 bpm 輕微脈動。
const REACTIVE=false;
const API='https://w.soundcloud.com/player/api.js',PLAYER='https://w.soundcloud.com/player/';
export function createCast({onStart,onEnd,onLocal}){
 const $=id=>document.getElementById(id);let pend=0,mixes=[],cur=null,widget=null,playing=false,vol=100,lastVol=0,apiP=null,tl=null,pos0=0,at=0,bi=0;const out={beat:0,low:0,mid:0,high:0,synced:false};
 // 自架音檔（跨年現場）：audio/ny/list.json；還沒有就試 audio/ny_vocal/（只在本機預覽，公開版沒有這個資料夾）。點了才下載，用 <audio> 邊下邊播
 let locals=[],au=null,fadeT=0;const getList=d=>fetch('./'+d+'list.json').then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>(j.tracks||[]).filter(t=>t&&t.title&&/^[^\/\\]+\.ogg$/.test(t.file||'')).map(t=>({local:true,title:t.title,note:t.note||'',bpm:t.bpm||0,file:t.file,src:'./'+d+encodeURIComponent(t.file)})));
 getList('audio/ny/').catch(()=>getList('audio/ny_vocal/')).then(l=>{locals=l;render();}).catch(()=>{});
 const ok=u=>typeof u==='string'&&/^https:\/\/(on\.)?soundcloud\.com\/[^\s"'<>]+$/.test(u);
 fetch('./mixes.json').then(r=>r.json()).then(j=>{mixes=(Array.isArray(j)?j:j.tracks||[]).filter(m=>m&&ok(m.url)&&m.title);render();}).catch(()=>{mixes=[];render();});
 function render(){const L=$('castList');L.textContent='';const head=t=>{const d=document.createElement('div');d.className='castHead';d.textContent=t;L.appendChild(d);};
  if(locals.length){head('跨年現場');locals.forEach(m=>{const b=document.createElement('button');b.className='castItem local'+(cur===m?' on':'');b.textContent=(cur===m?(playing?'播放中　':'暫停　'):'')+m.title;b.onclick=()=>playLocal(m);L.appendChild(b);});head('SoundCloud');}
  if(!mixes.length){const d=document.createElement('div');d.className='castEmpty';d.textContent='清單準備中';L.appendChild(d);moreBtn();return;}
  mixes.forEach(m=>{const b=document.createElement('button');b.className='castItem sc'+(cur===m?' on':'');b.textContent=(cur===m?(playing?'播放中　':'暫停　'):'')+m.title;b.onclick=()=>play(m);L.appendChild(b);});moreBtn();}
 /* 清單預設只列前 3 首，其餘按「展開全部」才出來（正在播的那首一定看得到）；說明文字縮成一行，點了展開 */
 function moreBtn(){const L=$('castList'),a=$('castAll');if(!a)return;const n=L.querySelectorAll('.castItem').length;a.style.display=n>3?'block':'none';a.textContent=L.classList.contains('all')?'收合清單':'展開全部 '+n+' 首';if(!a._b){a._b=1;a.onclick=e=>{e.stopPropagation();L.classList.toggle('all');moreBtn();};const t=$('castIntro');if(t)t.onclick=e=>{e.stopPropagation();t.classList.toggle('clamp');};}}
 function loadApi(){return apiP||(apiP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=API;s.onload=()=>res();s.onerror=()=>{apiP=null;rej(new Error('api'));};document.head.appendChild(s);}));}
 const mark=ms=>{pos0=ms/1000;at=performance.now();};
 function playLocal(m){if(cur===m&&au){if(au.paused){pend=performance.now();au.play().catch(()=>{pend=0;});}else au.pause();return;}if(widget){try{widget.pause();}catch(e){}}widget=null;$('castFrame').textContent='';const was=playing;cur=m;playing=false;pend=performance.now();if(was)onEnd&&onEnd();
  if(!au){au=new Audio();au.preload='none';au.addEventListener('playing',()=>{if(!cur||!cur.local)return;if(!playing){playing=true;onStart&&onStart();onLocal&&onLocal(au,true);}render();});au.addEventListener('pause',()=>{if(!cur||!cur.local||au.ended)return;playing=false;pend=0;onLocal&&onLocal(au,false);onEnd&&onEnd();render();});
   au.addEventListener('ended',()=>{if(!cur||!cur.local)return;const n=locals[(locals.indexOf(cur)+1)%locals.length];playing=false;onLocal&&onLocal(au,false);onEnd&&onEnd();cur=null;if(n)playLocal(n);else render();});au.addEventListener('error',()=>{pend=0;if(cur&&cur.local){$('castNow').textContent='放送：這首載不到';}});}
  $('castBar').classList.add('on');$('castNow').textContent='放送：'+m.title;/* 切歌：正在播的那首先用 90 毫秒淡出再換檔，不然波形被硬切會「啪」一聲 */
  const go=()=>{if(cur!==m)return;au.src=m.src;au.volume=vol/100;au.play().catch(()=>{pend=0;$('castNow').textContent='放送：再點一次播放';});};
  if(!au.paused&&au.currentTime>0){const v0=au.volume;let n=0;clearInterval(fadeT);fadeT=setInterval(()=>{n++;au.volume=v0*Math.max(0,1-n/6);if(n>=6){clearInterval(fadeT);go();}},15);}else{clearInterval(fadeT);go();}render();}
 function play(m){if(cur===m&&widget){widget.toggle();return;}if(au&&cur&&cur.local){au.pause();}const was=playing;cur=m;playing=false;pend=performance.now();tl=null;bi=0;mark(0);if(was)onEnd&&onEnd();$('castBar').classList.add('on');$('castNow').textContent='放送：'+m.title;const box=$('castFrame');box.textContent='';widget=null;
  if(REACTIVE&&m.beat&&/^beats\/[\w.-]+\.json$/.test(m.beat))fetch('./'+m.beat).then(r=>r.ok?r.json():null).then(j=>{if(cur===m&&j&&j.step>0&&Array.isArray(j.low))tl=j;}).catch(()=>{});
  const f=document.createElement('iframe');f.allow='autoplay';f.title='SoundCloud 播放器';f.src=PLAYER+'?url='+encodeURIComponent(m.url)+'&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false&color=%23c9b26f';box.appendChild(f);render();
  loadApi().then(()=>{if(cur!==m||!window.SC)return;const w=window.SC.Widget(f),E=window.SC.Widget.Events;widget=w;
   /* 接上的時候可能已經在播了（開始播的事件先發生）：問一次現在的狀態補上 */const sync=()=>{try{w.isPaused(p=>{if(cur!==m||p||playing)return;at=performance.now();playing=true;onStart&&onStart();w.setVolume(vol);render();});}catch(e){}};w.bind(E.READY,sync);setTimeout(sync,1500);setTimeout(sync,4000);
   w.bind(E.PLAY,()=>{if(cur!==m)return;at=performance.now();if(!playing){playing=true;onStart&&onStart();}w.setVolume(vol);render();});
   w.bind(E.PLAY_PROGRESS,e=>{if(cur===m&&e&&typeof e.currentPosition==='number')mark(e.currentPosition);});w.bind(E.SEEK,e=>{if(cur===m&&e&&typeof e.currentPosition==='number'){mark(e.currentPosition);bi=0;}});
   w.bind(E.PAUSE,()=>{if(cur!==m)return;pos0=position();playing=false;pend=0;onEnd&&onEnd();render();});
   w.bind(E.FINISH,()=>{if(cur!==m)return;playing=false;onEnd&&onEnd();const n=mixes[(mixes.indexOf(m)+1)%mixes.length];if(n&&n!==m)play(n);else render();});
  }).catch(()=>{pend=0;$('castNow').textContent='放送：連不到 SoundCloud';});}
 let stop=function(){const was=playing;if(au&&cur&&cur.local){const l=true;cur=null;au.pause();onLocal&&onLocal(au,false);}if(widget){try{widget.pause();}catch(e){}}widget=null;cur=null;playing=false;pend=0;tl=null;$('castFrame').textContent='';$('castBar').classList.remove('on');if(was)onEnd&&onEnd();render();};
 function position(){return playing?pos0+(performance.now()-at)/1000:pos0;}
 // ---- 即時收音：分頁收音（讓燈直接聽音樂）和現場模式（?live=1，選音訊輸入）。聲音只在這台電腦上分析，不錄、不上傳 ----
 let ear=null;const say=t=>{$('castEar').textContent=t||'';};
 function hear(stream,kind){unhear();const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),an=ac.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.55;ac.createMediaStreamSource(stream).connect(an);ac.resume&&ac.resume();
  ear={kind,stream,ac,an,buf:new Uint8Array(an.frequencyBinCount),hz:ac.sampleRate/an.fftSize,pk:[.25,.25,.25],avg:0,bt:-9,prev:0};
  for(const tr of stream.getAudioTracks())tr.addEventListener('ended',()=>{if(ear&&ear.stream===stream){unhear();say('收音結束，燈回到照節奏表跳。');}});
  $('castBar').classList.add('on');if(!cur)$('castNow').textContent=kind==='live'?'現場模式：燈跟著輸入的聲音跳':'燈正在聽這個分頁的聲音';sync();}
 function unhear(){if(!ear)return;try{ear.stream.getTracks().forEach(t=>t.stop());ear.ac.close();}catch(e){}ear=null;if(!cur)$('castBar').classList.remove('on');sync();}
 function sync(){const h=$('castHear');if(h)h.textContent=ear&&ear.kind==='tab'?'停止收音':'讓燈直接聽音樂';const g=$('castLiveGo');if(g)g.textContent=ear&&ear.kind==='live'?'停止現場模式':'開始現場模式';}
 function bands(){const e=ear;e.an.getByteFrequencyData(e.buf);const band=(a,b,i)=>{let s=0,n=0;for(let k=Math.max(1,Math.floor(a/e.hz));k<=Math.min(e.buf.length-1,Math.ceil(b/e.hz));k++){s+=e.buf[k];n++;}const v=n?s/n/255:0;e.pk[i]=Math.max(v,e.pk[i]*.997,.12);return Math.min(1,v/e.pk[i]);};
  const now=performance.now()/1000,lo=band(30,150,0);out.low=lo;out.mid=band(150,2000,1);out.high=band(2000,10000,2);e.avg+=(lo-e.avg)*.04;if(lo>e.avg*1.35+.08&&lo>e.prev+.04&&now-e.bt>.18)e.bt=now;e.prev=lo;out.beat=Math.exp(-(now-e.bt)*6);out.synced=true;out.src=e.kind;return out;}
 const UA=navigator.userAgent,deskChromium=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)&&/Chrome\//.test(UA)&&!/Mobi|Android|iPhone|iPad/.test(UA);
 if(REACTIVE&&deskChromium){$('castTab').style.display='block';$('castHear').onclick=async()=>{if(ear&&ear.kind==='tab'){unhear();say('');return;}
   try{const st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:true});st.getVideoTracks().forEach(t=>t.stop());
    if(!st.getAudioTracks().length){st.getTracks().forEach(t=>t.stop());say('沒拿到聲音（要勾「分享分頁音訊」），燈照節奏表跳。');return;}hear(st,'tab');say('燈正在聽這個分頁的聲音。');}
   catch(e){say('沒有開始收音，燈照節奏表跳。');}};}
 if(REACTIVE&&new URLSearchParams(location.search).get('live')==='1'&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){$('castLive').style.display='block';const sel=$('castDev');
  const fill=async()=>{try{const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'),keep=sel.value;sel.textContent='';ds.forEach((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||('音訊輸入 '+(i+1));sel.appendChild(o);});if(keep)sel.value=keep;}catch(e){}};
  const go=async()=>{try{const st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:sel.value?{exact:sel.value}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});hear(st,'live');say('現場模式：燈跟著輸入的聲音跳。');await fill();}catch(e){say('沒有拿到音訊輸入。');}};
  $('castLiveGo').onclick=()=>{if(ear&&ear.kind==='live'){unhear();say('');}else go();};sel.onchange=()=>{if(ear&&ear.kind==='live')go();};fill();}
 const stopSong=stop;stop=function(){unhear();say('');stopSong();};
 $('castStop').onclick=()=>stop();
 return {get _au(){return au;},get _locals(){return locals;},get hasLocal(){return locals.length>0;},playRandom(){if(locals.length)playLocal(locals[Math.floor(Math.random()*locals.length)]);},get local(){return !!(cur&&cur.local);},_test(beat){if(mixes[0])mixes[0].beat=beat;},show(on){$('cast').style.display=on?'block':'none';},stop:()=>stop(),ear:()=>ear&&ear.kind,playing:()=>playing,/* 清單「在播或正要播」：洞府的 BGM 只看這個決定讓不讓路。點歌當下就算（最多等 20 秒，還沒出聲就當作沒播成） */active:()=>playing||(!!cur&&pend>0&&performance.now()-pend<20000),current:()=>cur,volume:()=>vol,position,
  // 每幀呼叫：dist 是聽的人離大鋰烯多遠。回傳節拍脈動和低／中／高頻能量（0–1）
  update(dist,o){out.src='';if(ear&&!(playing&&cur)){return bands();}if(!playing||!cur){out.beat=out.low=out.mid=out.high=0;out.synced=false;return out;}
   const v=Math.round(100*Math.min(1,(o&&o.vol!==undefined?o.vol:1))*(o&&o.open?1:Math.max(.4,Math.min(1,1-(dist-12)/155)))),now=performance.now();if(v!==vol&&now-lastVol>250){vol=v;lastVol=now;if(cur.local){if(au)au.volume=v/100;}else if(widget)try{widget.setVolume(v);}catch(e){}}
   if(cur.local){out.beat=out.low=out.mid=out.high=0;out.synced=false;out.src='file';return out;}
   if(ear)return bands();
   const p=position();
   if(tl){const x=p/tl.step,i=Math.max(0,Math.min(tl.low.length-1,Math.floor(x))),g=a=>Array.isArray(a)&&a.length?(a[Math.min(i,a.length-1)]||0):0;out.low=g(tl.low);out.mid=g(tl.mid);out.high=g(tl.high);
    const B=tl.beats||[];if(bi>=B.length||(bi>0&&B[bi-1]>p))bi=0;while(bi<B.length&&B[bi]<=p)bi++;out.beat=bi>0?Math.exp(-(p-B[bi-1])*6):0;out.synced=true;}
   else{const ph=(p*(+cur.bpm>0?+cur.bpm:128)/60)%1;out.beat=Math.exp(-ph*5);out.low=out.beat;out.mid=.3;out.high=.2;out.synced=false;}
   return out;}};
}
