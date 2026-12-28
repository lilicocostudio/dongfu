// 洞府玩法的接線：圖鑑、拍照模式、記憶挑戰紀錄。main.js 只呼叫一次 attachPlay。
import {createStore,CARRY,tourOrder,gateNote,entry} from './codex_data.js';
import {createCodex} from './codex.js';
import {createPhoto} from './photo.js';
import {attachCracks} from './seal.js';
import {EGGS,activeEggs} from './eggs_data.js';
import {placeEggs} from './eggs.js';
import {createFlySword} from './flysword.js';
import {createSlipPhoto} from './slipphoto.js';
import {createPlain} from './plain.js';
export function attachPlay({df,ui,relics,items,composer,phone,hot,ground}){
 let ls=null;try{ls=window.localStorage;}catch(e){}const store=createStore(ls);
 const kd=k=>e=>{const c=e.code||'';return c===k||(k==='Escape'&&e.key==='Escape');},isEsc=kd('Escape'),isK=kd('KeyK');
 let fly=null;const eggs=activeEggs(EGGS,{host:location.hostname,query:location.search});
 const codex=createCodex({items,store,eggs,carry:()=>fly?CARRY:[],inspecting:()=>relics.ins.on,goto:id=>{tourStop();return df.goto&&df.goto(id,arrive(id));},tour:()=>tourStart(),revisit:id=>{const i=relics.list.findIndex(r=>r.it.id===id);if(i>=0)relics.inspect(i);}});
 /* 圖鑑的「前往」：到了那件法寶面前就算收錄（沒發現的也能前往）。小鋰烯不在法寶清單裡，這裡碰不到它 */
 function arrive(id){return ok=>{if(!ok)return;const it=items.find(x=>x.id===id);if(it&&!it.pending&&store.collect(id))codex.refresh();};}
 /* 快速導覽：照 TOUR 的順序一件一件帶過去，每件停 4 秒；按「停止導覽」、Esc、自己動一下、打開圖鑑都會停 */
 let tour=null;const tb=document.createElement('button');tb.id='cxTourStop';tb.type='button';tb.style.display='none';document.body.append(tb);const tn=document.createElement('p');tn.id='cxTourNote';tn.style.display='none';document.body.append(tn);const note=t=>{tn.textContent=t;tn.style.display=t?'block':'none';};tb.onclick=e=>{e.stopPropagation();tourStop();};
 function tourStart(){tourStop();if(!df.goto||df.sealed())return;const L=tourOrder(items);let i=0;tour={t:0,g:0};tb.style.display='block';
  const next=()=>{if(!tour)return;if(i>=L.length){tourStop();ui.hint('導覽結束，圖鑑裡可以再看每一件');setTimeout(()=>ui.hint(''),4000);return;}const k=i,it=L[i++];let fired=false;note('');tb.textContent='停止導覽（'+i+' / '+L.length+'）';
   const go=ok=>{if(fired||!tour)return;fired=true;clearTimeout(tour.g);if(ok){arrive(it.id)(true);ui.hint(entry(it).name);note(gateNote(L,k));}tour.t=setTimeout(next,ok?4000:60);};
   tour.g=setTimeout(()=>go(false),12000);if(!df.goto(it.id,go))go(false);};next();}
 function tourStop(){if(!tour)return;clearTimeout(tour.t);clearTimeout(tour.g);tour=null;tb.style.display='none';note('');df.gotoStop&&df.gotoStop();ui.hint('');}
 const photo=createPhoto({df,renderer:df.renderer,composer,camera:df.camera,scene:df.scene,canvas:df.renderer.domElement,perf:df.perf,phone,onEnter:()=>codex.hide()});
 const btns=document.querySelector('.top .btns');btns.append(codex.btn,photo.btn);codex.btn.addEventListener('click',()=>tourStop(),true);
 // 記憶挑戰：玉簡上一行「你的最佳」
 const best=document.createElement('p');best.id='memBest';document.querySelector('#slip .en').after(best);
 const memLine=it=>{const m=store.data.mem,on=it&&it.game==='mem'&&m;best.style.display=on?'':'none';if(on)best.textContent='你的最佳 '+m.best.toFixed(1)+' 秒';};memLine(null);
 // 說明面板的實拍照
 const shot=createSlipPhoto({phone}),plain=createPlain({sealed:()=>df.sealed()});const hide0=ui.hideSlip;ui.hideSlip=function(){shot.close();return hide0.apply(this,arguments);};
 // 打開玉簡＝開始細看：收進圖鑑
 const show0=ui.showSlip;ui.showSlip=function(it){const r=show0.apply(this,arguments);try{shot.show(it);memLine(it);plain.show(it,best.style.display!=='none');if(!it.pending&&store.collect(it.id))codex.refresh();}catch(e){console.warn('codex',e);}return r;};
 relics.ins.onMem=g=>{const r=store.mem(g.time,g.tries);if(!r)return;memLine(relics.ins.r&&relics.ins.r.it);ui.hint(r.first?'全部過關，你的最佳 '+r.best.toFixed(1)+' 秒':r.record?'新紀錄 '+r.best.toFixed(1)+' 秒，上次最佳 '+r.prev.toFixed(1)+' 秒':'全部過關，你的最佳 '+r.best.toFixed(1)+' 秒');};
 // 鍵盤：搶在 main.js 前面。圖鑑開著時按鍵不傳給洞府；拍照時只擋會離開或叫出介面的鍵，移動照舊
 addEventListener('keydown',e=>{
  if(shot.open){/* 全螢幕照片開著：Esc、Enter、空白鍵關照片，其他鍵不傳給洞府 */if(isEsc(e)||e.key==='Enter'||e.key===' '){e.preventDefault();shot.close();}e.stopImmediatePropagation();return;}
  if(tour&&(isEsc(e)||['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF'].includes(e.code))){tourStop();if(isEsc(e)){e.stopImmediatePropagation();return;}}
  if(codex.open){if(isEsc(e))codex.hide();if(isEsc(e)||!(e.key==='Tab'||e.key==='Enter'||e.key===' '))e.preventDefault();e.stopImmediatePropagation();return;}
  if(photo.on){if(isEsc(e)){photo.previewing?photo.drop():photo.exit();e.stopImmediatePropagation();return;}if(isK(e)&&!e.repeat){photo.shoot();e.stopImmediatePropagation();return;}
   if(photo.previewing||['KeyH','KeyF','KeyE','KeyR','KeyG','KeyP','Enter','NumpadEnter'].includes(e.code))e.stopImmediatePropagation();return;}
  if(isK(e)&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target&&e.target.tagName||'')&&!df.sealed()){photo.enter();e.stopImmediatePropagation();}
 },true);
 // 封印裂痕：?crack=0–28 可以預覽某一天的樣子
 const cq=new URLSearchParams(location.search).get('crack'),calmQ=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>calmQ.matches;let cracks=null;try{cracks=attachCracks(df.THREE,df.palaceObj,{phone,force:/^\d+$/.test(cq||'')?+cq:null,calm});}catch(e){console.warn('play seal',e);}
 // 藏寶點：點到就記下來，直接翻開那張照片。晚一點點才打開，免得手機同一下點擊又把圖鑑關掉
 let spots=null;try{spots=placeEggs({THREE:df.THREE,scene:df.scene,camera:df.camera,hot,ground,eggs,calm,found:id=>!!store.data.eggs[id],onOpen:id=>{store.egg(id);spots.paint();fly&&fly.paint();setTimeout(()=>codex.showEgg(id),80);}});}catch(e){console.warn('play eggs',e);}
 // 層羽御劍：main.js 沒有飛行開關（setFly）時整個不出現
 try{fly=createFlySword({df,THREE:df.THREE,scene:df.scene,camera:df.camera,hot,ground,phone,calm,ui,eggs,found:id=>!!store.data.eggs[id],owned:()=>!!store.data.own.fly,onTake:()=>{store.take('fly');codex.refresh();}});}catch(e){console.warn('play fly',e);}
 df.play={store,codex,photo,cracks,spots,fly,tourStart,tourStop,get touring(){return !!tour;}};return df.play;}
