// 即時打點偵測（AudioWorklet，跑在音訊執行緒）：每 128 個取樣（48 kHz 時 2.7 毫秒）判斷一次。
// 三個頻段各自濾波 → 看能量「突然增加多少」（不是看能量多大）→ 比門檻高就送出一個打點。門檻跟著環境音量走。
// 只算數字，不存聲音、不送出聲音。
class Hits extends AudioWorkletProcessor{
 constructor(){super();const fs=sampleRate,bq=(type,f,q=.707)=>{const w=2*Math.PI*f/fs,c=Math.cos(w),a=Math.sin(w)/(2*q),n=1+a;return type==='lp'?{b0:(1-c)/2/n,b1:(1-c)/n,b2:(1-c)/2/n,a1:-2*c/n,a2:(1-a)/n}:{b0:(1+c)/2/n,b1:-(1+c)/n,b2:(1+c)/2/n,a1:-2*c/n,a2:(1-a)/n};};
  // 大鼓 40–120 Hz、小鼓／拍手 1–4 kHz、hi-hat 8 kHz 以上；每段兩級濾波。gap＝同一種鼓最短間隔，rel＝能量包絡放掉的時間，up＝要比背景高幾倍，re＝掉回背景幾倍以內才能再觸發，fl＝至少要有最近最大聲的幾成，a／d＝背景往上／往下跟的時間。數字是拿跨年清單五首歌掃出來的
  const B=[{f:[['hp',38],['lp',120],['lp',120]],gap:.09,rel:.020,up:1.6,re:1.05,fl:.35,a:.09,d:.03},{f:[['hp',1000],['hp',1000],['lp',4000]],gap:.09,rel:.012,up:1.8,re:1.15,fl:.2,a:.03,d:.05},{f:[['hp',8000],['hp',8000]],gap:.055,rel:.004,up:2.3,re:1.15,fl:.2,a:.03,d:.05}];
  this.b=B.map(o=>({...o,c:o.f.map(([t,f])=>({...bq(t,f),x1:0,x2:0,y1:0,y2:0})),env:0,bg:0,pk:0,last:-9,sum:0,arm:true}));this.sens=1;this.n=0;this.full=0;this.port.onmessage=e=>{if(e.data.sens)this.sens=e.data.sens;};}
 process(inp){const ch=inp[0];if(!ch||!ch.length)return true;const N=ch[0].length,dt=N/sampleRate,nc=ch.length;let tot=0;
  for(let i=0;i<this.b.length;i++){const o=this.b[i];let m=0;for(let s=0;s<N;s++){let v=ch[0][s];if(nc>1)v=(v+ch[1][s])*.5;if(i===0)tot+=v*v;for(const c of o.c){const y=c.b0*v+c.b1*c.x1+c.b2*c.x2-c.a1*c.y1-c.a2*c.y2;c.x2=c.x1;c.x1=v;c.y2=c.y1;c.y1=y;v=y;}const a=v<0?-v:v;if(a>m)m=a;o.sum+=v*v;}
   // env：瞬間上、慢慢放；bg：這一下之前的背景（上得慢、下得快一點），兩個一比就是「增加多少」
   o.env=Math.max(m,o.env*Math.exp(-dt/o.rel));o.pk=Math.max(o.env,o.pk*Math.exp(-dt/(i?6:12)),1e-5);const floor=Math.max(o.pk*o.fl,.0012/this.sens),up=1+(o.up-1)/Math.sqrt(this.sens);
   if(o.env<o.bg*o.re)o.arm=true;   // 放掉過才會再觸發，長音不會一直打
   if(o.arm&&o.env>o.bg*up&&o.env>floor&&currentTime-o.last>o.gap){o.last=currentTime;o.arm=false;this.port.postMessage({k:i,f:Math.min(1,.35+.65*o.env/o.pk),t:currentTime,w:Date.now()});if(i===0){this.wait=.012;this.top=0;}}
   if(i===0&&this.wait>0){this.top=Math.max(this.top,o.env);this.wait-=dt;if(this.wait<=0)this.port.postMessage({p:this.top,w:Date.now()});}   /* 大鼓觸發後 12 毫秒的峰值：這一下有多重，給 drop 判斷用 */
   o.bg+=(o.env-o.bg)*(1-Math.exp(-dt/(o.env>o.bg?o.a:o.d)));}
  this.full+=tot;this.n+=N;if(this.n>=2048){const r=x=>Math.sqrt(x/this.n);this.port.postMessage({lv:[r(this.b[0].sum),r(this.b[1].sum),r(this.b[2].sum),r(this.full)]});for(const o of this.b)o.sum=0;this.full=0;this.n=0;}
  return true;}
}
registerProcessor('df-hits',Hits);
