// 圖鑑資料結構（不碰畫面、不碰 three.js，node 也能直接測）。
// 紀錄只存在訪客自己的瀏覽器（localStorage 的 df_play），不上傳。格式：
//   {v:1, seen:{法寶 id:第一次細看的時間}, eggs:{藏寶點 id:找到的時間}, own:{隨身法寶 id:拿到的時間}, mem:{best:秒, tries:按錯次數, at:時間, n:過關次數}}
export const KEY='df_play',VER=1;
export const QUOTE='https://lilicocostudio.github.io/quote?src=dongfu';
// 詢價帶上是從哪一件作品來的
export const quoteUrl=id=>QUOTE+(id?'&item='+encodeURIComponent(id):'');

// 分頁：四頁，照內外兩個世界分（里子 12/27）：洞府一頁，外府照草原、煉器坊、劍境分三頁。分頁名要短，手機才放得下；外府那三頁在分頁列上圈成一組，上面一個小字「外府」（GROUP），不用每頁重複寫（Mac 12/27）。紀錄只認法寶 id，不記區域，之後改分法不用搬紀錄。FINAL=false 會退回只有一頁。
// 每一頁只能放同一個世界的法寶（relics.json 的 world 欄位）；tools/playdata.mjs 會檢查。
export const FINAL=true;
export const AREAS=[
 {id:'field',name:'洞府',world:'in',ids:['lixi1','kexing','lieji']},
 {id:'meadow',name:'草原',world:'out',ids:['dragon','throne','jasmine','zipline','pipewall','stellarator','cockpit','beacon','memory','tokamak']},
 {id:'forge',name:'煉器坊',world:'out',ids:['ritual','armor','badge','clip','case','claw','censer','spectro','token']},
 {id:'realm',name:'劍境',world:'out',ids:['sword','sword_a','sword_b','sword_c','asura','dagger','flame','pestle']}];

// 快速導覽的順序（12/28 改）：先走外府、最後進洞府：寒霜區（霜龍 → 王座 → 茉莉）→ 第九汲站（滑索台 → 管線牆）→ 草原其他 → 煉器坊 → 劍境 → 洞府（殼行者、裂脊 → 大鋰烯）。只換一次世界，不來回跳。沒列到的公開法寶排在自己那個世界的最後
export const GROUP={out:'外府'};
export const TOUR=['dragon','throne','jasmine','zipline','pipewall','beacon','stellarator','cockpit','memory','tokamak','ritual','token','badge','armor','clip','case','claw','censer','spectro','sword_a','sword_b','pestle','sword_c','dagger','sword','flame','asura','kexing','lieji','lixi1'];
const wOf=x=>x.world==='out'?'out':'in';
export function tourOrder(items){const L=items.filter(x=>x&&x.id&&!x.pending),by=new Map(L.map(x=>[x.id,x])),out=TOUR.map(i=>by.get(i)).filter(Boolean);for(const x of L)if(!TOUR.includes(x.id))out.push(x);
 /* 保險：就算上面的順序寫錯、或法寶之後搬了家，也照世界分成兩段（同一段裡維持原順序） */
 return [...out.filter(x=>wOf(x)==='out'),...out.filter(x=>wOf(x)==='in')];}

// 導覽停在外府最後一站、後面只剩洞府的時候，多一行小字帶路（Mac 12/28）。照世界判斷，不寫死是哪一件；洞府先走的順序不會出現
export const GATE_NOTE='回禁制門，進洞府';
export function gateNote(L,i){const rest=L.slice(i+1);return !!L[i]&&wOf(L[i])==='out'&&rest.length>0&&rest.every(x=>wOf(x)==='in')?GATE_NOTE:'';}

// 名稱一律用 relics.json 的 name，同一件只有一個名字（里子 12/28）；官網標題裡的出處放 from，接在說明最前面。工法照 LILICOCO 官網作品集（12/26 對過）。kind＝官網的分類，spec＝官網的工法那一行。
// 官網沒列的作品不寫客戶名，只寫東西本身；說明用圖鑑自己的，不沿用玉簡裡的內部備註。
const OWN={
 throne:{from:'《寒霜啟示錄》',kind:'大型展覽模型',spec:'3D列印 × 分件組裝 × 手工塗裝',text:'金色的龍盤在椅背上，兩側是冰翅膀和冰柱。重建 3D 模型、標出實際尺寸，再分件雕刻與上色。'},
 dragon:{from:'《寒霜啟示錄》',kind:'大型展覽模型',spec:'3D列印 × 分件組裝 × 手工質感塗裝',text:'深灰藍的身體，胸腹是亮藍色大鱗片，角和背脊是帶裂冰紋的冰晶。模型原高約 1.8 公尺。'},
 jasmine:{from:'《寒霜啟示錄》',kind:'角色模型',spec:'3D列印 × 分件組裝 × 手工塗裝',text:'真人尺寸的角色立像。'},
 beacon:{from:'《鳴潮》',kind:'大型場景裝置',spec:'大型保麗龍 × FRP玻璃纖維 × 3D列印 × 燈條',text:'實體高 3.5 公尺。'},
 ritual:{from:'Netflix《乩身》',kind:'影視特殊道具',spec:'3D列印 × 竹筷骨架 × 黑蠟塑形 × 電路燈光',text:'人臉蠟燭燭台，燭台裡有燭光電路。'},
 pestle:{from:'Netflix《乩身》',kind:'影視特殊道具',spec:'3D列印 × 表面處理 × 金屬質感塗裝',text:'暗色的舊銀，只有稜線、刃緣和骷髏凸起的地方擦出銀光，凹處壓黑。'},
 token:{from:'Netflix《乩身》',kind:'影視特殊道具',spec:'3D 雕刻 × 翻模 × 做舊塗裝',text:'黑色石頭質感的浮雕，「令」字填紅漆，框線和火焰紋描金。'},
 badge:{from:'《逆水寒》× SUPER JUNIOR 銀赫・東海 專屬胸章',kind:'遊戲 IP 周邊',spec:'3D 雕刻 × 金屬胸章 × 藝人廣告配戴',text:'金屬件與藍寶石分件製作。'},
 tokamak:{kind:'科技展示模型',spec:'平板一鍵切換待機、點火、運轉',text:'3D 模擬，實體製作中。反應爐廠房、托卡馬克與線圈、發電區、變電儲能、AI 資料中心與地景。'},
 stellarator:{kind:'科技展示模型',spec:'50 組扭曲線圈，內建燈光呈現電漿點火到穩定',text:'W7-X 精密展示模型。3D 模擬，實體製作中。'},
 cockpit:{text:'原創座艙，展場道具的 3D 模型。'},
 armor:{text:'胸甲與護肩：人台打版、泡棉成形、鉚釘織帶、多層做舊。這件是照實物和設計稿復刻的 3D 版本。'},
 asura:{text:'影視道具。原型完成後開矽膠模翻製多把，再做金屬質感塗裝與做舊。'},
 clip:{text:'夾面嵌一顆藍寶石的領口夾。'},
 case:{text:'牙套收納盒，上下蓋用插銷連著開合，透明牙套放在盒裡。3D 列印原型。'},
 censer:{text:'影視道具：玉質檀香爐，實物約 6 × 6 × 15 公分。3D 建模、列印、塗裝做舊。'},
 dagger:{from:'Netflix《乩身》',kind:'影視特殊道具',spec:'3D 數位雕刻 × 列印白胚',text:'亮黑的握柄和護手，深藍的龍身盤在護手上，波浪形的刀身是亮面鋼。'},
 flame:{text:'影視道具。刀身做成一道道火舌，護手是古銅金。'}};
// 圖鑑照片（里子 12/27：「洞府的那些道具說明要附上真實作品完工照片這樣才能與真實世界有所連結」）：第一張放完工實拍、標「實體作品」，洞府裡的模型截圖（tools/codexshots.mjs）排第二張、標「模型」；沒有實拍的只有模型截圖。
// 實拍：官網作品集和里子作品集資料夾的成品照，tools/realphotos.mjs 轉成 webp、長邊 1200 以內、150 KB 以內，放 img/real/，在 REAL 加一行。模型截圖長邊 800、80 KB 以內。都是打開那一件的卡片才載入。
// 實拍逐張看過：畫面裡不能有客戶 logo、IP 名稱、人臉、個資。渲染圖、AI 修過背景的主視覺都不算實拍；白胚要標「實體白胚」，不能標「實體作品」。
export const REAL=Object.fromEntries(['lixi1','dragon','throne','jasmine','beacon','ritual','pestle','token','badge','clip','armor','asura','flame','spectro','case','dagger'].map(i=>[i,'img/real/'+i+'.webp']));
// 還沒上色的白胚（Mac 12/27：盤龍劍先用白胚照、標「實體白胚」，之後有完工照再換）
export const BLANK=['dagger'];
// 還沒有實體的標清楚（Mac 12/27）
const DOING='3D 設計・實體製作中',IDEA='原創設計・尚未實體化';
export const STATE={sword:DOING,stellarator:DOING,tokamak:DOING,sword_a:IDEA,sword_b:IDEA,sword_c:IDEA,cockpit:IDEA,pipewall:IDEA,zipline:IDEA,kexing:IDEA,lieji:IDEA,memory:IDEA};
export function photosOf(it){if(!it||it.pending)return [];return [...(REAL[it.id]?[{src:REAL[it.id],model:false,tag:BLANK.includes(it.id)?'實體白胚':'實體作品'}]:[]),{src:'img/codex/'+it.id+'.webp',model:true}];}
// 展品說明面板用的實拍：縮圖、手機大張、電腦大張（tools/slipphotos.mjs 產生前兩種）；沒有實拍就是 null
export function slipPhoto(it){const r=photosOf(it).find(q=>!q.model);return r?{...r,thumb:'img/real/s/'+it.id+'.webp',phone:'img/real/m/'+it.id+'.webp'}:null;}
// 保險：之後新增的法寶如果說明裡帶書名號、又沒在上面寫好官網寫法，整句先拿掉
const safe=s=>(String(s||'').match(/[^。]+。?/g)||[]).filter(x=>!/[《》]/.test(x)).join('');
export function entry(it){const o=OWN[it.id]||{};return {id:it.id,name:it.name,en:it.en||'',kind:o.kind||'',spec:o.spec||'',year:/待/.test(it.year||'')?'':it.year||'',text:(o.from?'出處：'+o.from+'。':'')+(o.text||safe(it.note)),state:REAL[it.id]?'':STATE[it.id]||''};}

// 隨身法寶：不算在作品件數裡
export const CARRY=[{id:'fly',title:'層羽御劍',en:'LAYERED PLUME · FLIGHT',text:'在劍境盡頭取得的層羽劍影，踩著它就能在洞府裡飛。原作「原創大劍・層羽」還在劍境的展台上。',clue:'劍境盡頭有一把發光的劍'}];
export const blank=()=>({v:VER,seen:{},eggs:{},own:{},mem:null});
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const times=x=>{const o={};for(const [k,v] of Object.entries(obj(x)))if(typeof v==='number'&&isFinite(v))o[k]=v;return o;};
const goodMem=m=>m&&typeof m==='object'&&isFinite(m.best)&&m.best>0?{best:+m.best,tries:+m.tries||0,at:+m.at||0,n:+m.n||1}:null;
// 讀進來的東西壞掉也不能讓洞府打不開：認得的留、不認得的丟
export function parse(txt){let j;try{j=JSON.parse(txt);}catch(e){return blank();}j=obj(j);return {v:VER,seen:times(j.seen),eggs:times(j.eggs),own:times(j.own),mem:goodMem(j.mem)};}
// 開兩個分頁時互相合併：時間取最早的，成績取最好的
export function merge(a,b){const early=(x,y)=>{const o={...x};for(const k in y)o[k]=k in o?Math.min(o[k],y[k]):y[k];return o;};
 const m=a.mem&&b.mem?{...(b.mem.best<a.mem.best?b.mem:a.mem),n:Math.max(a.mem.n,b.mem.n)}:a.mem||b.mem;return {v:VER,seen:early(a.seen,b.seen),eggs:early(a.eggs,b.eggs),own:early(a.own,b.own),mem:m};}

export function createStore(ls){let st=blank(),ok=true;const read=()=>{const t=ls.getItem(KEY);return t?parse(t):blank();};
 try{st=read();ls.setItem(KEY+'_t','1');ls.removeItem(KEY+'_t');}catch(e){ok=false;}   /* 無痕模式或關掉儲存：這次逛的還是會記，關掉網頁就沒了 */
 const save=()=>{if(!ok)return;try{st=merge(st,read());ls.setItem(KEY,JSON.stringify(st));}catch(e){ok=false;}};
 return {get data(){return st;},get persistent(){return ok;},
  collect(id,now=Date.now()){if(st.seen[id])return false;st.seen[id]=now;save();return true;},
  egg(id,now=Date.now()){if(st.eggs[id])return false;st.eggs[id]=now;save();return true;},
  take(id,now=Date.now()){if(st.own[id])return false;st.own[id]=now;save();return true;},
  // 回傳 {first, record, prev, best}
  mem(sec,tries,now=Date.now()){if(!(sec>0)||!isFinite(sec))return null;sec=Math.round(sec*10)/10;const p=st.mem,rec=!p||sec<p.best;st.mem=rec?{best:sec,tries,at:now,n:(p?p.n:0)+1}:{...p,n:p.n+1};save();return {first:!p,record:rec,prev:p?p.best:null,best:st.mem.best};}};}

// 公開的法寶分到各頁；沒列在 AREAS 的放最後一頁「其他」，不會消失
export function pages(items,final=FINAL){const L=items.filter(x=>x&&x.id&&!x.pending);if(!final)return [{id:'all',name:'全部',items:L}];
 const by=new Map(L.map(x=>[x.id,x])),out=AREAS.map(a=>({id:a.id,name:a.name,world:a.world,items:a.ids.map(i=>by.get(i)).filter(Boolean)}));const used=new Set(AREAS.flatMap(a=>a.ids)),rest=L.filter(x=>!used.has(x.id));if(rest.length)out.push({id:'other',name:'其他',items:rest});return out.filter(p=>p.items.length);}
export function progress(list,seen){const n=list.filter(x=>seen[x.id]).length;return {n,total:list.length,full:list.length>0&&n===list.length};}
