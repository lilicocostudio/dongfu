// 手機的模型額度（分區，12/26）：走近才載的法寶，載進來的總量超過額度時，先放掉離人最遠、沒在用的那幾件；走回去會再載一次（檔案在瀏覽器快取裡）。
// 電腦不走這裡（on=false 時什麼都不做）。
// 不放的：有自己點光源的（晶球大劍：燈數一變，全場 shader 要重編）、零件搬到屋頂的（托卡馬克）、程式產生的（記憶挑戰）、正在細看或等著細看的、機器還在運轉的。
// 材質刻意不 dispose：留著編好的 shader，再載回來時不用重編、不會卡；真正佔記憶體的是幾何和貼圖。
const MB=1048576;
/* 手機版模型：幾何一樣，貼圖先縮到 512（tools/phoneglb.mjs 產生）。原檔要先解開 2048 的貼圖才縮，霜龍那一下約 108 MB */
export const PHONE_GLB={'models/dragon.glb':'models/m/dragon.glb','models/jasmine.glb':'models/m/jasmine.glb','models/beacon.glb':'models/m/beacon.glb',/* 座艙最重的三個零件減過面（tools/phonegeo.mjs） */'models/cockpit.glb':'models/m/cockpit.glb'};
export function sizeOf(root){const G=new Set(),T=new Set();let b=0;root.traverse(o=>{const g=o.geometry;if(g&&!G.has(g)){G.add(g);for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute)continue;const n=a.array?a.array.byteLength:(a._by||0);b+=a.array?n*(g.userData.lite&&k!=='position'&&n>=24000?1:2):n;/* 法線、UV 傳上顯示卡後 JS 那份就放掉（lite.js），任何時候都只有一份；還沒畫到的件以前算成兩份，額度被虛佔 */}if(g.index&&g.index.array)b+=g.index.array.byteLength*2;}   /* 還留著 JS 那份的算兩份 */
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k in m){const t=m[k];if(t&&t.isTexture&&t.userData.sz&&!T.has(t)){T.add(t);b+=t.userData.sz[0]*t.userData.sz[1]*4*1.333;}}});return b;}
export function disposeModel(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k in m){const t=m[k];if(t&&t.isTexture&&t.userData.sz)t.dispose();}});}   /* 只放模型檔自己帶的貼圖（lite.js 處理過的有 sz）；光暈、環境貼圖是全場共用的，不能放 */
export function createStream({list,ins,camera,on,budget=66*MB/* 上限是 70，留 4 MB 給第一次載入前估不準的件 */}){
 const RUN=['model','p','pw','halos','legs','legs2','l3','wk','pet','petU','iy0','wscale','detail','kitH','kitP','olHost'],stat={used:0,freed:0,budget};
 /* 誰可以待在記憶體裡：離人近的先佔額度，一路排到放不下為止（want）。已經載好的算近 2 公尺，免得在邊界上反覆放掉又載回。第一次載之前不知道大小，重的幾件先寫死（MB） */
 const HEAVY={cockpit:16,dragon:19,jasmine:17,pestle:13,ritual:11,dagger:10,throne:9,beacon:9,badge:7,token:7},est=r=>r.by||(HEAVY[r.it.id]||6)*MB;let want=new Set();
 /* first：[x,z,半徑]，人在這個圈子裡時一定先載（外府出生點第一眼的霜龍和王座，在 33 公尺外，照距離輪不到它們） */
 const front=r=>{const f=r.it.first;return !!f&&Math.hypot(camera.position.x-f[0],camera.position.z-f[1])<f[2];};
 const near=r=>front(r)?99:r.it.small?16:20,reach=r=>want.has(r)?1e9:-1;
 const dist=r=>{const e=r.g.matrixWorld.elements;return Math.hypot(e[12]-camera.position.x,e[14]-camera.position.z);};
 const locked=(r,i)=>r.keep||/* keep：拿在手上的（層羽），離原位再遠都不放 */r.it.orbs||r.it.roofPlant||r.it.proc||(ins.on&&ins.r===r)||ins.want===i||r.grow<1||(r.pw&&(r.pw.dir>0||r.pw.p>0));
 function drop(r){const m=r.model;if(r.wk){r.g.position.x=r.wk.hx;r.g.position.z=r.wk.hz;}/* 靈寵放掉前先回到家：下次載回來才不會把走到一半的地方當成新的家 */r.by=sizeOf(m);r.g.remove(m);disposeModel(m);for(const k of RUN)delete r[k];r.model=null;r.state='idle';r.prog=0;r.grow=0;r.lod=false;r.seen=false;if(r.g.userData.beam)r.g.userData.beam.visible=true;stat.freed++;}
 let acc=0;
 return {on,stat,near,reach,drop,
  /* 可不可以載：排進名單的一定可以；在高空往下看時，另外載放得進額度的 */
  allow(r,d){return !on||want.has(r)||stat.used+est(r)<budget;},
  tick(dt){if(!on)return;acc+=dt;if(acc<.5)return;acc=0;let u=0,k=0,need=0;const c=[],w=new Set();
   list.forEach((r,i)=>{const has=r.state==='ready'&&!!r.model;if(has){r.by=sizeOf(r.model);u+=r.by;}if(has&&locked(r,i)){k+=r.by;w.add(r);return;}if(r.failed)return;if(r.state==='loading'){/* 載到一半、人已經走開的也會進來，先算進去 */const b=est(r);k+=b;need+=b;w.add(r);return;}c.push([front(r)?dist(r)*.01:dist(r)-(has?2:0),r,has]);});
   c.sort((a,b)=>a[0]-b[0]);for(const [d,r,has] of c){if(d>=near(r))continue;const b=est(r);if(k+b>budget)continue;k+=b;w.add(r);if(!has)need+=b;}
   want=w;for(let i=c.length-1;i>=0&&u+need>budget;i--){const [,r,has]=c[i];if(has&&!w.has(r)){u-=r.by;drop(r);}}stat.used=u;}};
}
