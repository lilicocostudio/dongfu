// 法寶圖鑑的畫面：右上「圖鑑」鈕打開，細看過的作品亮起來，點進去看說明和「我也想做一件」。
import {entry,pages,progress,QUOTE} from './codex_data.js';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
export function createCodex({items,store,eggs=[],carry=()=>[],revisit,inspecting}){
 const box=el('div');box.id='codex';box.setAttribute('role','dialog');box.setAttribute('aria-label','法寶圖鑑');
 const paper=el('div','cxPaper'),head=el('div','cxHead'),title=el('h2','','法寶圖鑑'),count=el('span','cxCount'),close=el('button','cxClose','收起');close.type='button';head.append(title,count,close);
 const tabs=el('div','cxTabs'),body=el('div','cxBody'),foot=el('p','cxFoot');paper.append(head,tabs,body,foot);box.append(paper);document.body.append(box);
 const btn=el('button');btn.id='bCodex';btn.type='button';
 const all=pages(items,false)[0].items;let page=0,open=false;
 const label=()=>{const p=progress(all,store.data.seen);btn.textContent='圖鑑 '+p.n+' / '+p.total;};
 const book=()=>{const P=pages(items),K=carry();if(K.length)P.push({id:'carry',name:'隨身法寶',items:K,carry:true});if(eggs.length)P.push({id:'eggs',name:'工作室日常',items:eggs,egg:true});return P;},got=q=>q.egg?store.data.eggs:q.carry?store.data.own:store.data.seen;
 function list(){const P=book();page=Math.min(page,P.length-1);const pg=P[page],seen=got(pg),p=progress(all,store.data.seen);count.textContent=p.n+' / '+p.total;
  tabs.replaceChildren();tabs.style.display=P.length>1?'':'none';if(P.length>1)P.forEach((q,i)=>{const r=progress(q.items,got(q)),b=el('button',i===page?'on':'',q.name+(r.full?' 已集滿':' '+r.n+' / '+r.total));b.type='button';b.onclick=()=>{page=i;list();};tabs.append(b);});
  const g=el('div','cxGrid');for(const it of pg.items){const on=!!seen[it.id],e=pg.egg?{name:it.title,en:'找到了'}:pg.carry?{name:it.title,en:it.en}:entry(it),c=el(on?'button':'div','cxCard'+(on?' on':''));if(on){c.type='button';c.onclick=()=>pg.egg||pg.carry?eggDetail(it,pg.carry):detail(it);}c.append(el('i'),el('b','',on?e.name:pg.egg||pg.carry?'還沒找到':'未收錄'),el('span','',on?e.en:pg.carry?it.clue:pg.egg?'藏在洞府某個角落':'走近點選，細看後收錄'));g.append(c);}
  body.replaceChildren(g);body.scrollTop=0;
  foot.textContent=store.persistent?'紀錄只存在你的瀏覽器裡，不會上傳。':'這個瀏覽器不能存紀錄，關掉網頁就會清空。';}
 function detail(it){const e=entry(it),d=el('div','cxDetail');d.append(el('h3','',e.name),el('div','cxEn',e.en));for(const x of [e.kind,e.spec,e.year])if(x)d.append(el('p','cxYear',x));d.append(el('p','cxText',e.text));
  const row=el('div','cxRow'),a=el('a','btn','我也想做一件');a.href=QUOTE;a.target='_blank';a.rel='noopener';row.append(a);
  if(!inspecting()){const r=el('button','','再看一次');r.type='button';r.onclick=()=>{hide();revisit(it.id);};row.append(r);}
  const b=el('button','','回圖鑑');b.type='button';b.onclick=list;row.append(b);d.append(row);tabs.style.display='none';body.replaceChildren(d);body.scrollTop=0;}
 function eggDetail(it,carry){const d=el('div','cxDetail'),im=carry?el('div','cxEn',it.en):el(it.photo?'img':'div','cxPhoto'+(it.photo?'':' none'),it.photo?undefined:it.title);if(it.photo){im.src=it.photo;im.alt=it.title;im.decoding='async';}if(carry)d.append(el('h3','',it.title),im);else d.append(im,el('h3','',it.title));if(it.text)d.append(el('p','cxText',it.text));
  const row=el('div','cxRow'),b=el('button','','回圖鑑');b.type='button';b.onclick=list;row.append(b);d.append(row);tabs.style.display='none';body.replaceChildren(d);body.scrollTop=0;}
 function showEgg(id){const it=eggs.find(x=>x.id===id);if(!it)return;page=book().length-1;show();eggDetail(it);}
 function show(){open=true;list();box.classList.add('on');}
 function hide(){open=false;box.classList.remove('on');}
 btn.onclick=e=>{e.stopPropagation();btn.blur();open?hide():show();};close.onclick=hide;box.addEventListener('click',e=>{if(e.target===box)hide();});label();
 return {btn,show,hide,showEgg,get open(){return open;},refresh(){label();if(open)list();}};}
