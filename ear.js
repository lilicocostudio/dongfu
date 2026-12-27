// 聲音來源：麥克風（mic），或之後的自架音檔（media）。只在這台裝置上即時分析頻譜，不錄音、不存檔、不上傳。
// read() 每幀叫一次，回傳 {on,low,mid,high（0–1，已用滑動最大值正規化）,beat（kick 之後的衰減）,kick,snare,hat（這一幀有沒有打點）}
import {sharedBus} from './music.js';
export function createEar(){
 const AC=window.AudioContext||window.webkitAudioContext,out={on:false,kind:'',low:0,mid:0,high:0,beat:0,kick:false,snare:false,hat:false};
 let e=null,sens=1,onChange=null;const Q=[],lv=[0,0,0,0],lat={wait:0,n:0};const sess=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t;}catch(_){}};
 function attach(ac,node,kind,stream){const an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.1;node.connect(an);Q.length=0;lv.fill(0);worklet(ac,node);   // 只接到分析器，不接喇叭、不接錄音。打點由音訊執行緒的 earworklet.js 判斷；分析器給低中高的量，worklet 載不起來時也靠它打點
  e={kind,ac,an,stream,node,q:[[],[],[]],buf:new Uint8Array(an.frequencyBinCount),hz:ac.sampleRate/an.fftSize,pk:[.02,.02,.02],avg:[0,0,0],prev:[0,0,0],bt:[-9,-9,-9]};out.on=true;out.kind=kind;onChange&&onChange();}
 // 打點判斷放在音訊執行緒（每 2.7 毫秒一次），主執行緒每一格畫面拿走累積的打點
 async function worklet(ac,node){try{if(!ac.audioWorklet)return;if(!ac._dfHits)ac._dfHits=ac.audioWorklet.addModule('./earworklet.js');await ac._dfHits;if(!e||e.node!==node)return;const w=new AudioWorkletNode(ac,'df-hits',{numberOfInputs:1,numberOfOutputs:0});w.port.onmessage=m=>{const d=m.data;if(d.lv){for(let i=0;i<4;i++)lv[i]=d.lv[i];return;}d.at=performance.now();if(d.p===undefined){lat.wait=Date.now()-d.w;lat.n++;}Q.push(d);if(Q.length>64)Q.shift();};w.port.postMessage({sens});node.connect(w);e.wk=w;}catch(err){console.warn('worklet',err);}}
 function stop(){if(!e)return;try{if(e.wk){try{e.node.disconnect(e.wk);}catch(_){}e.wk.port.onmessage=null;}Q.length=0;if(e.kind==='file'){e.node.disconnect(e.an);}else{e.stream&&e.stream.getTracks().forEach(t=>t.stop());e.ac.close();}}catch(_){}e=null;out.on=false;out.kind='';out.low=out.mid=out.high=out.beat=0;out.kick=out.snare=out.hat=false;sess('playback');onChange&&onChange();}
 async function mic(){if(!AC||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return {ok:false,msg:'這個瀏覽器不能用麥克風，燈照原本的節拍跳。'};
  sess('play-and-record');let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}
  catch(err){sess('playback');return {ok:false,msg:(err&&(err.name==='NotFoundError'||err.name==='OverconstrainedError')?'找不到麥克風':'沒有拿到麥克風權限')+'，燈照原本的節拍跳。'};}
  stop();sess('play-and-record');let ac;try{ac=new AC({latencyHint:'interactive'});}catch(_){ac=new AC();}try{await ac.resume();}catch(_){}
  attach(ac,ac.createMediaStreamSource(stream),'mic',stream);for(const tr of stream.getAudioTracks())tr.addEventListener('ended',()=>{if(e&&e.stream===stream)stop();});
  return {ok:true,msg:'收音中'};}
 // 自架音檔：傳入 <audio> 元素（同網域或有 CORS）。聲音照常從喇叭出來，另外分一路給分析器。放送清單的「跨年現場」用這條。
 function media(el){stop();if(!el._ear){const b=sharedBus(),ac=b?b.ac:new AC(),src=ac.createMediaElementSource(el);src.connect(b?b.out:ac.destination);/* 跟洞府的聲音相加後一起過總限幅器（music.js），不然疊起來會破表 */el._ear={ac,src};}   // 一個 <audio> 只能接一次，接好就留著
  if(el._ear.ac.state==='suspended')el._ear.ac.resume().catch(()=>{});attach(el._ear.ac,el._ear.src,'file',null);return {ok:true};}
 function read(){out.kick=out.snare=out.hat=false;if(!e)return out;e.an.getByteFrequencyData(e.buf);const now=performance.now()/1000,R=[[30,150],[150,2000],[2000,10000]],v=[0,0,0],hit=[false,false,false];
  for(let i=0;i<3;i++){let s=0,n=0;for(let k=Math.max(1,Math.floor(R[i][0]/e.hz));k<=Math.min(e.buf.length-1,Math.ceil(R[i][1]/e.hz));k++){s+=e.buf[k];n++;}const raw=n?s/n/255:0;
   e.pk[i]=Math.max(raw,e.pk[i]*.9985);const x=Math.min(1,raw/Math.max(e.pk[i],.045/sens));v[i]=x;   // 滑動最大值正規化：安靜的房間和很吵的現場都跳得起來；靈敏度越高，越小聲也算數
   // 打點偵測：跟最近 0.18 秒的最低點比，升了一截而且還在升才算（用原始讀數，不用正規化後的值：很滿的音樂正規化後一直貼在 1，看不出起伏）。參數是拿跨年清單三首和測試鼓點量出來調的
   const q=e.q[i];q.push(now,raw);while(q.length>2&&now-q[0]>.18)q.splice(0,2);let mn=1;for(let k=1;k<q.length;k+=2)if(q[k]<mn)mn=q[k];if(raw-mn>.06&&raw>e.prev[i]+.004&&raw>.05/sens&&now-e.bt[i]>(i?.11:.26)){e.bt[i]=now;hit[i]=true;}e.prev[i]=raw;}
  out.low=v[0];out.mid=v[1];out.high=v[2];out.kick=hit[0];out.snare=hit[1];out.hat=hit[2];out.beat=Math.exp(-(now-e.bt[0])*6);return out;}
 addEventListener('pagehide',stop);sess('playback');
 return {mic,media,stop,read,out,/* 給 director.js：take() 拿走新的打點、level() 是三個頻段和全部的音量 */live:{kind:'live',get peaks(){return !!(e&&e.wk);},take(){if(e&&!e.wk){const r=[];if(out.kick)r.push({k:0,f:.8});if(out.snare)r.push({k:1,f:.8});if(out.hat)r.push({k:2,f:.8});return r;}return Q.splice(0);},level(){return e&&!e.wk?[out.low*.2,out.mid*.2,out.high*.1,(out.low+out.mid)*.1]:lv;}},lat,get worklet(){return !!(e&&e.wk);},get ac(){return e?e.ac:null;},get on(){return out.on;},set sens(v){sens=Math.min(4,Math.max(.2,+v||1));if(e&&e.wk)e.wk.port.postMessage({sens});},get sens(){return sens;},set onChange(f){onChange=f;}};
}
