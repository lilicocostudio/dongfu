// 手機輕量版資源（里子 12/25：iPhone 12 mini 一進洞府就被系統砍掉，是記憶體超過上限）。
// 量到的：逛完全場貼圖約 307 MB、幾何約 118 MB（JS 和顯示卡各一份）。手機上：
//  1. 模型的貼圖最長邊縮到 MAX（512）：2048 的貼圖一張 21 MB，縮完 1.3 MB。手機螢幕寬不到 450 px，看不出差別。
//  2. 貼圖傳上顯示卡之後，把 JS 這邊那份放掉（縮小用的畫布清空、ImageBitmap 關掉）。
//  3. 幾何的法線、UV、切線、頂點色傳上顯示卡之後，JS 這邊那份放掉；位置和索引留著（點擊判定、包圍盒、拆件要用）。
// 代價：WebGL context 掉了（切到別的 App 很久再回來）貼圖補不回來，要重新整理頁面。電腦不走這裡。
export const LITE_TEX=512;
const KEYS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap','specularMap','clearcoatMap','transmissionMap','thicknessMap','sheenColorMap'];
function shrinkTex(t,max){if(!t||!t.isTexture||t.userData.lite||t.isCompressedTexture||t.isCubeTexture)return;const im=t.image;if(!im||!im.width||!im.height)return;t.userData.lite=1;
 const w=im.width,h=im.height,k=Math.min(1,max/Math.max(w,h));t.userData.sz=[Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))];
 if(k<1){try{const c=document.createElement('canvas');c.width=t.userData.sz[0];c.height=t.userData.sz[1];c.getContext('2d').drawImage(im,0,0,c.width,c.height);if(im.close)im.close();t.image=c;t.needsUpdate=true;}catch(e){t.userData.sz=[w,h];return;}}
 const prev=t.onUpdate;t.onUpdate=function(){if(prev)prev.apply(this,arguments);this.onUpdate=null;const i=this.image;try{if(i&&i.close)i.close();else if(i&&i.getContext){i.width=1;i.height=1;}}catch(e){}};}
function freeGeo(g){if(!g||g.userData.lite)return;g.userData.lite=1;for(const k of ['normal','uv','uv1','uv2','tangent','color']){const a=g.attributes[k];if(!a||a.isInterleavedBufferAttribute||!a.array||a.array.byteLength<24000)continue;a.onUploadCallback=function(){this._by=this.array?this.array.byteLength:0;this.array=null;/* 點選判斷打中三角形時，three 會順便讀 uv 和法線；那份已經放掉，一讀就丟例外，那一下點擊就沒反應。沒人用到那兩個值，回 0 就好 */this.getX=this.getY=this.getZ=this.getW=()=>0;};}}
export function liteScene(root,max=LITE_TEX){root.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine)return;if(o.geometry&&!o.isSkinnedMesh&&!(o.morphTargetInfluences&&o.morphTargetInfluences.length))freeGeo(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const k of KEYS)if(m[k])shrinkTex(m[k],max);}});return root;}
/* 包住 GLTFLoader：每個載進來的模型都先過 liteScene。on=false 時原樣回傳（電腦） */
export function liteLoader(loader,on,max=LITE_TEX){if(!on)return loader;const p0=loader.parse.bind(loader);loader.parse=(data,path,ok,err)=>p0(data,path,g=>{try{for(const s of g.scenes||[g.scene])liteScene(s,max);}catch(e){console.warn('lite',e);}ok(g);},err);return loader;}
