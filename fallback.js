/* 防卡與 2D 備援頁（不靠 three.js、不是 module，比 main.js 早跑）
   3D 起不來（沒有 WebGL、main.js 或它的任何一個檔載入失敗、初始化丟出例外）時：
   破禁還在演 → PoJin.fail() 把靈力補滿，破完（或按 Esc）顯示備援頁；沒有破禁 → 直接顯示備援頁。 */
(function(){
var gl=null;try{var c=document.createElement('canvas');gl=c.getContext('webgl2')||c.getContext('webgl');}catch(e){}
window.__dfNoGL=!gl;var failed=false,shown=false;
function pjOn(){var el=document.getElementById('pj');return !!(window.PoJin&&el&&getComputedStyle(el).display!=='none'&&!window.__pjOver);}
function el(tag,css,txt){var d=document.createElement(tag);if(css)d.style.cssText=css;if(txt)d.textContent=txt;return d;}
var GOLD='#d8c58e',SANS='font-family:NotoSansTC,sans-serif;font-weight:400;',SERIF='font-family:NotoSerifTC,serif;font-weight:400;',GW='font-family:GenWan,serif;font-weight:600;';
function link(href,txt,css){var a=el('a',(css||'')+'color:'+GOLD+';text-decoration:none;border-bottom:1px solid rgba(216,197,142,.35);',txt);a.href=href;a.target='_blank';a.rel='noopener';return a;}
var LINKS={works:'https://lilicocostudio.github.io/?src=dongfu',quote:'https://lilicocostudio.github.io/quote?src=dongfu'};   /* ?src=dongfu 是追蹤用的，要留著 */
function head(t){return el('h2',GW+'font-size:17px;margin:26px 0 10px;color:#e9e4d6;letter-spacing:.08em',t);}
function show(){if(shown)return;shown=true;
 ['pj','seal','nogl','tip','hint'].forEach(function(i){var e=document.getElementById(i);if(e)e.style.display='none';});
 var d=el('div','position:fixed;inset:0;z-index:99;overflow:auto;-webkit-overflow-scrolling:touch;background:#07080d;color:#e9e4d6;'+SERIF+'line-height:1.8;touch-action:pan-y;user-select:text');d.id='dfFallback';
 /* 手機備案：最上面一段預錄影片（media/fallback.mp4，15 秒循環、靜音；檔案還沒放進去或播不了就只顯示 poster 那張圖），加「看作品」「估價」兩顆按鈕 */
 if(window.__dfLite){var hero=el('div','position:relative;width:100%;height:78vh;height:78svh;min-height:420px;overflow:hidden;background:#07080d url(media/poster.webp) center/cover no-repeat');hero.id='dfHero';
  var v=document.createElement('video');v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.setAttribute('loop','');v.poster='media/poster.webp';v.preload='metadata';v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none';
  v.addEventListener('loadeddata',function(){v.style.display='block';var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});});v.addEventListener('error',function(){v.style.display='none';});v.src='media/fallback.mp4';hero.appendChild(v);
  hero.appendChild(el('div','position:absolute;left:0;right:0;bottom:0;height:55%;background:linear-gradient(rgba(7,8,13,0),#07080d)'));
  var hb=el('div','position:absolute;left:0;right:0;bottom:0;padding:0 22px 18px;text-align:center');hb.appendChild(el('h1',GW+'font-size:30px;margin:0 0 6px;letter-spacing:.1em;color:#e9e4d6','里子洞府'));
  var why=window.__dfLiteWhy;hb.appendChild(el('p',SANS+'margin:0 0 16px;font-size:14px;opacity:.8',why==='crash'?'這支手機剛才撐不住 3D 洞府，先看這裡。':why==='low'?'這支手機跑 3D 洞府太卡，先看這裡。':'手機版 3D 還在調整，請用電腦走進洞府。'));
  var bs=el('div','display:flex;gap:12px;justify-content:center;flex-wrap:wrap'),BT='display:inline-flex;align-items:center;justify-content:center;min-width:132px;min-height:48px;padding:0 22px;font-size:16px;letter-spacing:.12em;text-decoration:none;box-sizing:border-box;'+GW;
  var b1=el('a',BT+'background:'+GOLD+';color:#14110a;border:1px solid '+GOLD,'看作品');b1.href=LINKS.works;b1.id='dfBtnWorks';var b2=el('a',BT+'background:rgba(7,8,13,.55);color:'+GOLD+';border:1px solid '+GOLD,'估價');b2.href=LINKS.quote;b2.id='dfBtnQuote';bs.appendChild(b1);bs.appendChild(b2);hb.appendChild(bs);{var b3=el('a',SANS+'display:inline-block;margin-top:14px;padding:14px 12px;font-size:14px;color:'+GOLD+';opacity:.8;text-decoration:underline',why?'再試一次 3D':'試試 3D（手機可能會卡）');b3.href='?m3d=1';b3.id='dfBtnRetry';hb.appendChild(b3);}hero.appendChild(hb);d.appendChild(hero);}
 var w=el('div','max-width:560px;margin:0 auto;padding:'+(window.__dfLite?'10px 22px':'44px 22px')+' calc(60px + env(safe-area-inset-bottom));text-align:center');d.appendChild(w);
 if(!window.__dfLite)w.appendChild(el('h1',GW+'font-size:30px;margin:0 0 12px;letter-spacing:.1em','里子洞府'));
 var p=el('p','margin:0;font-size:15px'+(window.__dfLite?';display:none':''));p.appendChild(document.createTextNode(window.__dfNoGL?'這個瀏覽器沒有開啟 3D，洞府打不開。':'洞府載入失敗。'));p.appendChild(el('br'));
 p.appendChild(document.createTextNode(window.__dfNoGL?'請開啟瀏覽器的「硬體加速」，或換一個瀏覽器再來。':'請重新整理，或換一個瀏覽器再來。'));w.appendChild(p);
 var nav=el('p','margin:18px 0 0;font-size:14px;display:flex;flex-wrap:wrap;gap:10px 22px;justify-content:center;'+SANS);
 nav.appendChild(link('https://lithiumsoundsystem.github.io/','LITHIUM SOUNDSYSTEM',GW+'letter-spacing:.2em;white-space:nowrap;'));
 nav.appendChild(link('https://lilicocostudio.github.io/','鋰鋰釦釦'));w.appendChild(nav);
 var s1=el('div','text-align:left');s1.id='dfFbCast';w.appendChild(s1);var s2=el('div','text-align:left');s2.id='dfFbMix';w.appendChild(s2);var s3=el('div','text-align:left');s3.id='dfFbWorks';w.appendChild(s3);
 document.body.appendChild(d);document.documentElement.classList.remove('pjOn','pjLive');document.body.style.overflow='hidden';
 var row='display:flex;align-items:center;gap:12px;width:100%;padding:9px 4px;border:0;border-bottom:1px solid rgba(233,228,214,.12);background:none;color:#e9e4d6;font-size:15px;text-align:left;cursor:pointer;'+SERIF;
 /* 放送：跨年 12 首，點了才下載，用 <audio> 邊下邊播 */
 fetch('./audio/ny/list.json').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
  var L=(j.tracks||[]).filter(function(t){return t&&t.title&&/^[^\/\\]+\.ogg$/.test(t.file||'');});if(!L.length)return;
  s1.appendChild(head('放送・跨年現場'));var au=el('audio','width:100%;height:40px;margin:2px 0 8px;display:none;color-scheme:dark');au.controls=true;au.preload='none';s1.appendChild(au);var cur=-1,rows=[];
  function mark(){rows.forEach(function(b,i){b.style.color=i===cur?GOLD:'#e9e4d6';b.firstChild.style.background=i===cur&&!au.paused?GOLD:'transparent';});}
  function play(i){if(i===cur){au.paused?au.play().catch(function(){}):au.pause();return;}cur=i;au.style.display='block';au.src='./audio/ny/'+encodeURIComponent(L[i].file);au.play().catch(function(){});mark();}
  au.addEventListener('play',mark);au.addEventListener('pause',mark);au.addEventListener('ended',function(){if(cur<L.length-1)play(cur+1);});
  L.forEach(function(t,i){var b=el('button',row);b.type='button';b.appendChild(el('i','flex:none;width:8px;height:8px;transform:rotate(45deg);border:1px solid '+GOLD));b.appendChild(el('span','flex:1;'+GW+'letter-spacing:.04em',t.title));/* 曲名用源雲明體：Noto Serif TC 缺「对、说、册」三個簡體字 */if(t.note)b.appendChild(el('span',SANS+'font-size:'+(window.__dfLite?14:12)+'px;opacity:.6;white-space:nowrap',String(t.note).split('（')[0]));b.onclick=function(){play(i);};s1.appendChild(b);rows.push(b);});
 }).catch(function(){});
 fetch('./mixes.json').then(function(r){return r.json();}).then(function(j){var ok=/^https:\/\/(on\.)?soundcloud\.com\/[^\s"'<>]+$/;
  var L=(Array.isArray(j)?j:j.tracks||[]).filter(function(m){return m&&m.title&&ok.test(m.url||'');});if(!L.length)return;s2.appendChild(head('放送・SoundCloud'));
  L.forEach(function(m){var a=link(m.url,m.title,'display:block;padding:7px 4px;font-size:15px;border-bottom:1px solid rgba(233,228,214,.12);color:#e9e4d6;'+SERIF);a.style.color='#e9e4d6';s2.appendChild(a);});
 }).catch(function(){});
 fetch('./models/relics.json').then(function(r){return r.json();}).then(function(j){var L=(Array.isArray(j)?j:[]).filter(function(r){return r&&r.name&&!r.pending;});if(!L.length)return;
  s3.appendChild(head('洞府裡的法寶'));var box=el('p','margin:0;font-size:15px;display:flex;flex-wrap:wrap;gap:6px 18px');
  L.forEach(function(r){box.appendChild(/^https:\/\//.test(r.link||'')?link(r.link,r.name):el('span','',r.name));});s3.appendChild(box);
  s3.appendChild(el('p',SANS+'margin:14px 0 0;font-size:14px;opacity:.65',window.__dfLite?'法寶的 3D 模型請用電腦開洞府看。':'法寶的 3D 模型要開啟 3D 才看得到。'));
 }).catch(function(){});
}
function fail(why){if(failed)return;failed=true;window.__dfFailed=true;try{console.warn('洞府 3D 起不來，改用備援頁：',why&&why.message||why);}catch(e){}
 if(pjOn()){try{PoJin.fail&&PoJin.fail();}catch(e){}var f=PoJin.onDone;PoJin.onDone=function(){window.__pjOver=1;show();};}else show();}
window.__dfFail=fail;window.__dfFallback=show;
/* 破禁先演完、main.js 還沒接手時記下來（網路慢時），main.js 接手後就知道不用再等破禁 */
if(window.PoJin&&!PoJin.onDone)PoJin.onDone=function(){window.__pjOver=1;document.documentElement.classList.remove('pjLive');if(failed)show();};
addEventListener('keydown',function(e){if(e.code==='Escape'&&failed&&!shown)show();});
if(window.__dfNoGL){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){fail('沒有 WebGL');});else fail('沒有 WebGL');}
})();
