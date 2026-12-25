// 洞府玩法的接線：圖鑑、拍照模式、記憶挑戰紀錄。main.js 只呼叫一次 attachPlay。
import {createStore} from './codex_data.js';
import {createCodex} from './codex.js';
import {createPhoto} from './photo.js';
import {attachCracks} from './seal.js';
export function attachPlay({df,ui,relics,items,composer,phone}){
 let ls=null;try{ls=window.localStorage;}catch(e){}const store=createStore(ls);
 const kd=k=>e=>{const c=e.code||'';return c===k||(k==='Escape'&&e.key==='Escape');},isEsc=kd('Escape'),isK=kd('KeyK');
 const codex=createCodex({items,store,inspecting:()=>relics.ins.on,revisit:id=>{const i=relics.list.findIndex(r=>r.it.id===id);if(i>=0)relics.inspect(i);}});
 const photo=createPhoto({df,renderer:df.renderer,composer,camera:df.camera,scene:df.scene,canvas:df.renderer.domElement,perf:df.perf,phone,onEnter:()=>codex.hide()});
 const btns=document.querySelector('.top .btns');btns.append(codex.btn,photo.btn);
 // 記憶挑戰：玉簡上一行「你的最佳」
 const best=document.createElement('p');best.id='memBest';document.querySelector('#slip .en').after(best);
 const memLine=it=>{const m=store.data.mem,on=it&&it.game==='mem'&&m;best.style.display=on?'':'none';if(on)best.textContent='你的最佳 '+m.best.toFixed(1)+' 秒';};memLine(null);
 // 打開玉簡＝開始細看：收進圖鑑
 const show0=ui.showSlip;ui.showSlip=function(it){const r=show0.apply(this,arguments);try{memLine(it);if(!it.pending&&store.collect(it.id))codex.refresh();}catch(e){console.warn('codex',e);}return r;};
 relics.ins.onMem=g=>{const r=store.mem(g.time,g.tries);if(!r)return;memLine(relics.ins.r&&relics.ins.r.it);ui.hint(r.first?'全部過關，你的最佳 '+r.best.toFixed(1)+' 秒':r.record?'新紀錄 '+r.best.toFixed(1)+' 秒，上次最佳 '+r.prev.toFixed(1)+' 秒':'全部過關，你的最佳 '+r.best.toFixed(1)+' 秒');};
 // 鍵盤：搶在 main.js 前面。圖鑑開著時按鍵不傳給洞府；拍照時只擋會離開或叫出介面的鍵，移動照舊
 addEventListener('keydown',e=>{
  if(codex.open){if(isEsc(e))codex.hide();if(isEsc(e)||!(e.key==='Tab'||e.key==='Enter'||e.key===' '))e.preventDefault();e.stopImmediatePropagation();return;}
  if(photo.on){if(isEsc(e)){photo.previewing?photo.drop():photo.exit();e.stopImmediatePropagation();return;}if(isK(e)&&!e.repeat){photo.shoot();e.stopImmediatePropagation();return;}
   if(photo.previewing||['KeyH','KeyF','KeyE','KeyR','KeyG','KeyP','Enter','NumpadEnter'].includes(e.code))e.stopImmediatePropagation();return;}
  if(isK(e)&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target&&e.target.tagName||'')&&!df.sealed()){photo.enter();e.stopImmediatePropagation();}
 },true);
 // 封印裂痕：?crack=0–28 可以預覽某一天的樣子
 const cq=new URLSearchParams(location.search).get('crack'),calmQ=matchMedia('(prefers-reduced-motion: reduce)');let cracks=null;try{cracks=attachCracks(df.THREE,df.palaceObj,{phone,force:/^\d+$/.test(cq||'')?+cq:null,calm:()=>calmQ.matches});}catch(e){console.warn('play seal',e);}
 df.play={store,codex,photo,cracks};return df.play;}
