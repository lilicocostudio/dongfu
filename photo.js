// 拍照模式：藏起介面、調角度（移動、轉頭照平常操作，另有遠近和傾斜）、存圖。角落的小字用標準字 Noto Sans TC 400，字體沒載到就不出圖，不換系統字。
const MARK='lilicocostudio.github.io/dongfu',FONT='"NotoSansTC"';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
const pad=n=>String(n).padStart(2,'0');
export const fileName=(d=new Date())=>'dongfu_'+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())+'.jpg';
export function createPhoto({df,renderer,composer,camera,scene,canvas,perf,phone,onEnter}){
 const touch=matchMedia('(pointer:coarse)').matches;
 const btn=el('button','','拍照');btn.id='bPhoto';btn.type='button';
 const bar=el('div');bar.id='photoBar';const sl=(name,min,max,step,val)=>{const l=el('label','',name),i=el('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=val;i.setAttribute('aria-label',name);i.addEventListener('change',()=>i.blur());l.append(i);bar.append(l);return i;};
 const zoom=sl('遠近',.7,3,.01,1),roll=sl('傾斜',-30,30,.5,0);
 const mk=(t,c)=>{const b=el('button',c,t);b.type='button';bar.append(b);return b;};const reset=mk('歸零'),snap=mk('拍照','main'),quit=mk('離開');
 const msg=el('p','phMsg');bar.append(msg);
 const shot=el('div');shot.id='photoShot';const img=el('img');img.alt='洞府照片';const row=el('div','phRow'),save=el('button','main','存圖'),again=el('button','','再拍一張');save.type=again.type='button';row.append(save,again);const tip=el('p','phMsg');shot.append(img,row,tip);document.body.append(bar,shot);
 let on=false,busy=false,blob=null,url='',name='',prevFix=null;
 const lens=c=>{if(prevFix)prevFix(c);const z=+zoom.value;if(c.zoom!==z){c.zoom=z;c.updateProjectionMatrix();}const r=+roll.value;if(r){c.rotateZ(r*Math.PI/180);c.updateMatrixWorld();}};
 function enter(){if(on||df.sealed())return;on=true;onEnter&&onEnter();zoom.value=1;roll.value=0;msg.textContent='';prevFix=df.camFix||null;df.camFix=lens;document.body.classList.add('photoOn');}
 function drop(){shot.classList.remove('on');if(url)URL.revokeObjectURL(url);url='';blob=null;img.removeAttribute('src');}
 function exit(){if(!on)return;drop();on=false;df.camFix=prevFix;prevFix=null;camera.zoom=1;camera.updateProjectionMatrix();document.body.classList.remove('photoOn');}
 // 平常為了順暢解析度壓得低，拍的這一格才拉高：電腦長邊約 2560、手機約 1800；記憶體不夠就用現在的解析度再拍一次
 function grab(){const long=Math.max(innerWidth,innerHeight),want=Math.min(phone?2:3,Math.max(renderer.getPixelRatio(),(phone?1800:2560)/long));const out=document.createElement('canvas');
  const draw=pr=>{renderer.setPixelRatio(pr);if(composer){composer.setPixelRatio(pr);composer.render(0);}else renderer.render(scene,camera);const gl=renderer.getContext();if(gl.isContextLost())throw new Error('context lost');out.width=canvas.width;out.height=canvas.height;out.getContext('2d').drawImage(canvas,0,0);};
  try{try{draw(want);}catch(e){console.warn('photo',e);perf.apply();draw(renderer.getPixelRatio());}}finally{perf.apply();}return out;}
 function stamp(c){const x=c.getContext('2d'),s=Math.max(12,Math.round(Math.min(c.width,c.height)*.022)),m=Math.round(s*1.1);x.font='400 '+s+'px '+FONT;x.textAlign='right';x.textBaseline='alphabetic';x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=s*.4;x.fillStyle='rgba(236,230,218,.86)';x.fillText(MARK,c.width-m,c.height-m);}
 async function shoot(){if(!on||busy||shot.classList.contains('on'))return;busy=true;snap.disabled=true;msg.textContent='';
  try{const f=await document.fonts.load('400 24px '+FONT,MARK);if(!f.length)throw new Error('font');const c=grab();stamp(c);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.93));c.width=c.height=1;if(!b)throw new Error('blob');if(!on)return;
   blob=b;name=fileName();url=URL.createObjectURL(b);img.src=url;tip.textContent=touch?'也可以長按照片存圖。':'';shot.classList.add('on');}
  catch(e){console.warn('photo',e);msg.textContent='這張沒拍成，請再按一次。';}finally{busy=false;snap.disabled=false;}}
 async function store(){if(!blob)return;const file=new File([blob],name,{type:'image/jpeg'});
  /* 手機走系統分享面板，才存得進相簿；電腦直接下載 */
  if(touch&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();if(!touch)tip.textContent='已送出下載。';}
 btn.onclick=e=>{e.stopPropagation();btn.blur();enter();};snap.onclick=()=>{snap.blur();shoot();};quit.onclick=exit;reset.onclick=()=>{reset.blur();zoom.value=1;roll.value=0;};save.onclick=store;again.onclick=drop;
 if(touch)img.addEventListener('contextmenu',e=>e.stopPropagation());   /* main.js 關掉了長按選單，照片要留著才能長按存圖 */
 return {btn,enter,exit,shoot,drop,get on(){return on;},get previewing(){return shot.classList.contains('on');},get blob(){return blob;}};}
