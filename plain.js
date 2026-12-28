// 白話小字和詢價按鈕（里子 12/28）：修仙名稱不改，旁邊加一行看得懂的小字。play.js 呼叫一次；錄影模式不會載到這裡，CSS 也另外擋（html:not(.rec)）。
import {quoteUrl} from './codex_data.js';
const $=id=>document.getElementById(id);
export function createPlain({sealed}){
 // 開陣、收陣、靈音的小字在 play.css（::after），這裡只補給讀螢幕軟體聽的名字
 const bs=$('bSnd'),say=()=>bs.setAttribute('aria-label','音樂（'+bs.textContent+'）');say();new MutationObserver(say).observe(bs,{childList:true,characterData:true,subtree:true});
 // 每件展品面板最下面一顆：做類似的作品 → 詢價，帶上是哪一件
 const q=document.createElement('a');q.id='slipQuote';q.className='btn';q.target='_blank';q.rel='noopener';q.textContent='做類似的作品 → 詢價';q.addEventListener('click',e=>e.stopPropagation());$('slipBtns').append(q);
 // 手機頂列的兩個圖示：第一次進來時下方標「音效」「音樂」，5 秒後淡掉。操作說明卡片還開著就先等它收
 let seen=false;try{seen=localStorage.getItem('df_cap')==='1';}catch(e){}
 if(!seen){let ok=0,tip=false;const iv=setInterval(()=>{const t=$('tip').classList.contains('on');if(sealed()||t){tip=tip||t;ok=0;return;}if(++ok<(tip?2:11))return;clearInterval(iv);document.body.classList.add('icoCap');try{localStorage.setItem('df_cap','1');}catch(e){}setTimeout(()=>document.body.classList.remove('icoCap'),6000);},250);}
 // 第一次打開展品面板：標題旁邊標「作品說明」；那一行已經有「你的最佳」時不加，免得疊在一起
 let shows=0;const h=document.querySelector('#slip h2');
 return {show(it,busy){q.href=quoteUrl(it.id);h.classList.toggle('first',!busy&&!shows++);}};}
