// 展品說明面板的實拍照（里子 12/28：「每個真的有實體道具的都要放上作品照片」）：有實拍的那一件，「說明」下面放一張縮圖，點了開全螢幕看，再點一下、按 Esc 或返回就關。
// 省記憶體：打開那一件的面板才載縮圖（img/real/s/，長邊 300）；點了才載大張，手機用 img/real/m/（44 萬像素以內，解開不到 1.8 MB），關掉就放掉。
import {slipPhoto} from './codex_data.js';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
export function createSlipPhoto({phone}){
 let full=null,mini=null;const dl=document.querySelector('#slip dl'),more=document.getElementById('slipMore');
 function open(ph,name){if(full)return;full=el('div','rpFull');full.setAttribute('role','dialog');full.setAttribute('aria-label',name+'（'+ph.tag+'照片）');full.tabIndex=-1;
  const im=el('img');im.alt=name+'（'+ph.tag+'照片）';im.decoding='async';im.onerror=()=>close();im.src=phone?ph.phone:ph.src;const cap=el('p','rpCap');cap.append(el('b','',ph.tag),el('span','',name),el('i','','點一下關閉'));full.append(im,cap);
  for(const t of ['pointerdown','touchstart','mousedown','wheel'])full.addEventListener(t,e=>e.stopPropagation(),{passive:true});full.addEventListener('click',e=>{e.stopPropagation();close();});document.body.append(full);full.focus({preventScroll:true});
  try{history.pushState({rpFull:1},'');}catch(e){}}
 /* 返回鍵：打開時多記一筆瀏覽紀錄，按返回只會關照片，不會離開網站；用點的關掉就把那一筆退掉 */
 function close(back){if(!full)return;const f=full;full=null;const im=f.querySelector('img');im.onerror=null;im.removeAttribute('src');f.remove();if(!back)try{if(history.state&&history.state.rpFull)history.back();}catch(e){}}
 addEventListener('popstate',()=>close(true));
 return {get open(){return !!full;},close:()=>close(),
  clear(){close();if(mini){mini.remove();mini=null;}for(const e of dl.querySelectorAll('.rpCell'))e.remove();},
  show(it){this.clear();const ph=slipPhoto(it);if(!ph)return;const at=[...dl.children].find(e=>e.tagName==='DT'&&e.textContent==='說明');if(!at)return;const name=it.name;
   /* 手機：面板收合時說明那一區看不到，名稱右邊另外放一顆小縮圖，點了直接開全螢幕（里子 12/28：要一眼看到實體作品）。展開後由 CSS 藏起來 */
   if(more&&matchMedia('(max-width:760px)').matches){const m=mini=el('button','rpMini'),mi=el('img');m.type='button';m.setAttribute('aria-label','看'+name+'的'+ph.tag+'照片');mi.alt='';mi.decoding='async';mi.onerror=()=>m.remove();mi.src=ph.thumb;m.append(mi);m.onclick=e=>{e.stopPropagation();m.blur();open(ph,name);};more.after(m);}
   const c=el('dd','rpCell'),b=el('button','rpBtn'),im=el('img');b.type='button';b.setAttribute('aria-label','放大看'+name+'的'+ph.tag+'照片');im.alt='';im.decoding='async';im.onerror=()=>c.remove();im.src=ph.thumb;b.append(im,el('span','rpTag',ph.tag));b.onclick=e=>{e.stopPropagation();b.blur();open(ph,name);};c.append(b);at.nextElementSibling.after(c);}};}
