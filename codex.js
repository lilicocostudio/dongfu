// 法寶圖鑑的畫面：右上「圖鑑」鈕打開，細看過的作品亮起來，點進去看說明和「我也想做一件」。
import {entry,pages,progress,quoteUrl,photosOf,GROUP} from './codex_data.js';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
export function createCodex({items,store,eggs=[],carry=()=>[],revisit,inspecting,goto,tour}){
 const box=el('div');box.id='codex';box.setAttribute('role','dialog');box.setAttribute('aria-label','法寶圖鑑');
 const paper=el('div','cxPaper'),head=el('div','cxHead'),title=el('h2','','法寶圖鑑'),count=el('span','cxCount'),close=el('button','cxClose','收起');close.type='button';const tourB=el('button','cxTour','快速導覽');tourB.type='button';tourB.title='照順序一件一件帶你看，每件停幾秒，隨時可以停';tourB.onclick=()=>{hide();tour();};head.append(title,count);if(tour)head.append(tourB);head.append(close);
 const tabs=el('div','cxTabs'),body=el('div','cxBody'),foot=el('p','cxFoot');paper.append(head,tabs,body,foot);box.append(paper);document.body.append(box);
 const btn=el('button');btn.id='bCodex';btn.type='button';
 const all=pages(items,false)[0].items;let page=0,open=false,shows=0;
 const label=()=>{const p=progress(all,store.data.seen);btn.textContent='圖鑑 '+p.n+' / '+p.total;};
 const book=()=>{const P=pages(items),K=carry();if(K.length)P.push({id:'carry',name:'隨身',items:K,carry:true});/* 分頁名只寫「隨身」，手機五顆才排得進同一行（Mac 12/27） */if(eggs.length)P.push({id:'eggs',name:'工作室日常',items:eggs,egg:true});return P;},got=q=>q.egg?store.data.eggs:q.carry?store.data.own:store.data.seen;
 function list(){const P=book();page=Math.min(page,P.length-1);const pg=P[page],seen=got(pg),p=progress(all,store.data.seen);count.textContent=p.n+' / '+p.total;
  tabs.replaceChildren();tabs.style.display=P.length>1?'':'none';let grp=null,gw='';if(P.length>1)P.forEach((q,i)=>{const r=progress(q.items,got(q)),b=el('button',i===page?'on':'',q.name+(r.full?' 已集滿':' '+r.n+' / '+r.total));b.type='button';b.onclick=()=>{page=i;list();};
   /* 同一區（外府）的分頁圈成一組，上面一個小字 */const w=GROUP[q.world]?q.world:'';if(w&&w!==gw){grp=el('div','cxGrp');grp.append(el('span','cxGrpT',GROUP[w]));tabs.append(grp);}gw=w;(w?grp:tabs).append(b);});
  const g=el('div','cxGrid');for(const it of pg.items){const on=!!seen[it.id],e=pg.egg?{name:it.title,en:'找到了'}:pg.carry?{name:it.title,en:it.en}:entry(it),rel=!pg.egg&&!pg.carry,c=el(on&&!rel?'button':'div','cxCard'+(on?' on':''));if(on&&!rel){c.type='button';c.onclick=()=>eggDetail(it,pg.carry);}
   if(on&&rel){/* 收錄過的法寶卡片：整張可以點進去看說明，上面另外有一顆「前往」。按鈕裡不能再放按鈕，所以這張卡片是 div 當按鈕用 */c.setAttribute('role','button');c.tabIndex=0;c.onclick=()=>detail(it);c.onkeydown=ev=>{if(ev.target===c&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();detail(it);}};}c.append(el('i'),el('b','',on?e.name:pg.egg||pg.carry?'還沒找到':'未收錄'),el('span','',on?e.en:pg.carry?it.clue:pg.egg?'藏在洞府某個角落':'走近點選，細看後收錄'));if(goto&&rel){/* 還沒收錄的也能直接前往（里子 12/27：要讓沒耐心的人快速進入狀況）；到了就算收錄 */const b=el('button','cxGo','前往');b.type='button';b.onclick=ev=>{ev.stopPropagation();hide();goto(it.id);};c.append(b);}g.append(c);}
  body.replaceChildren(g);body.scrollTop=0;
  foot.textContent=store.persistent?'紀錄只存在你的瀏覽器裡，不會上傳。':'這個瀏覽器不能存紀錄，關掉網頁就會清空。';}
 function detail(it){const e=entry(it),d=el('div','cxDetail');d.append(el('h3','',e.name),el('div','cxEn',e.en));
  {const P=photosOf(it),S=el('div','cxShots');/* 照片：打開這張卡片才建 img，所以不會先載。完工實拍在前、模型截圖在後；排得下就並排，手機上下疊 */let line=null;const R=P.find(q=>!q.model);if(R)line=el('p','cxReal',R.tag==='實體白胚'?'實體白胚：第一張是還沒上色的列印件':'實體作品：第一張是完工後拍的照片');for(const ph of P){const w=el('div','cxShot'+(ph.model?'':' real')),im=el('img');im.alt=e.name+(ph.model?'（模型截圖）':'（'+ph.tag+'照片）');im.decoding='async';im.onerror=()=>{w.remove();if(!ph.model&&line)line.remove();};im.src=ph.src;w.append(im,el('span','cxTag',ph.model?'模型':ph.tag));S.append(w);}if(P.length)d.append(S);if(line)d.append(line);if(e.state)d.append(el('p','cxReal cxState',e.state));}for(const x of [e.kind,e.spec,e.year])if(x)d.append(el('p','cxYear',x));d.append(el('p','cxText',e.text));
  const row=el('div','cxRow'),a=el('a','btn','我也想做一件');a.href=quoteUrl(it.id);a.target='_blank';a.rel='noopener';row.append(a);
  if(goto){const g=el('button','cxGo','前往');g.type='button';g.onclick=()=>{hide();goto(it.id);};row.prepend(g);}
  if(!inspecting()){const r=el('button','','再看一次');r.type='button';r.onclick=()=>{hide();revisit(it.id);};row.append(r);}
  const b=el('button','','回圖鑑');b.type='button';b.onclick=list;row.append(b);d.append(row);tabs.style.display='none';body.replaceChildren(d);body.scrollTop=0;}
 function eggDetail(it,carry){const d=el('div','cxDetail'),im=carry?el('div','cxEn',it.en):el(it.photo?'img':'div','cxPhoto'+(it.photo?'':' none'),it.photo?undefined:it.title);if(it.photo){im.src=it.photo;im.alt=it.title;im.decoding='async';}if(carry)d.append(el('h3','',it.title),im);else d.append(im,el('h3','',it.title));if(it.text)d.append(el('p','cxText',it.text));
  const row=el('div','cxRow'),b=el('button','','回圖鑑');b.type='button';b.onclick=list;row.append(b);d.append(row);tabs.style.display='none';body.replaceChildren(d);body.scrollTop=0;}
 function showEgg(id){const it=eggs.find(x=>x.id===id);if(!it)return;page=book().length-1;show();eggDetail(it);}
 /* 圖鑑開著時把底下的法寶玉簡藏起來（不然「說明」「送回」會從半透明的底透出來，兩層疊在一起）；收起圖鑑就回來 */
 function show(){open=true;title.classList.toggle('first',!shows++);/* 第一次打開：標題下面多一行小字「作品」 */list();box.classList.add('on');document.documentElement.classList.add('cxOpen');}
 function hide(){open=false;box.classList.remove('on');document.documentElement.classList.remove('cxOpen');}
 btn.onclick=e=>{e.stopPropagation();btn.blur();open?hide():show();};close.onclick=hide;box.addEventListener('click',e=>{if(e.target===box)hide();});label();
 return {btn,show,hide,showEgg,get open(){return open;},refresh(){label();if(open)list();}};}
