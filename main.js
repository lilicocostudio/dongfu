import {liteLoader} from './lite.js';
import * as THREE from 'three';
import {createEar} from './ear.js';
import {createDirector,loadShow} from './director.js';
import {createMusic} from './music.js';
import {createGates} from './gate.js';
import {createCast} from './cast.js';
import {GLTFLoader} from 'three/addons/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/DRACOLoader.js';
import {EffectComposer} from './vendor/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/postprocessing/UnrealBloomPass.js';
import {BokehPass} from './vendor/postprocessing/BokehPass.js';
import {OutputPass} from './vendor/postprocessing/OutputPass.js';
import * as W from './world.js';
import {createKiln} from './kiln.js';
import {buildRealm,SPOTS as RSPOT} from './swordrealm.js';
import {buildZipNet} from './zipnet.js';
import {buildWayfind} from './wayfind.js';
import {buildZone} from './zone.js';import {PET} from './pets.js';import {phoneLights} from './phonelight.js';
import {buildPalace,attachSilhouette,attachEmblem,attachGen2,buildGen2Mountain,buildWasteland,shaft} from './palace.js';
import {buildWorkshop,HALL} from './forge.js';
import {createRelics} from './relics.js';import {DAY,buildOutTerrain,buildDaySky,buildDayEnv,buildOutFlora} from './outworld.js';import {attachPlay} from './play.js';
const LINKS={L:'https://lithiumsoundsystem.github.io/',R:'https://lilicocostudio.github.io/'};
const $=id=>document.getElementById(id),tick=()=>new Promise(r=>setTimeout(r,0));
const QS=new URLSearchParams(location.search);
/* 錄影模式（?rec=1）：錄 Reels 素材用。游標藏起來、BGM 一定開（里子 12/25：「配樂用洞府的BGM和各自的音效就好」）；12/27 起開陣有自己的曲子，曲子播起來 BGM 才讓路、收陣後回來；有人聲的派對歌單不出現 */
const REC=QS.get('rec')==='1';if(REC)document.documentElement.classList.add('rec');if(REC&&QS.get('clean')==='1')document.documentElement.classList.add('recClean');if(REC&&QS.get('pl')==='0')document.documentElement.classList.add('recNoPl');   /* &clean=1：整條都不帶介面（剪接要疊字），只留破禁頁、場景和法寶名牌 */
/* 手機輕量版資源（lite.js）：手機、平板才開；?texlite=0 關掉、?texlite=1 在電腦上強制開（測試用） */
const PHONE=QS.get('texlite')==='1'||(QS.get('texlite')!=='0'&&(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)));globalThis.__dfPhone=PHONE;
const gltfL=liteLoader(new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./vendor/draco/')),PHONE);
const cv=$('c');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});}catch(e){throw new Error('WebGL 起不來：'+(e&&e.message||e));}   /* index.html 的 import().catch 會接住，改顯示 2D 備援頁（fallback.js） */
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
/* 效能檔位：解析度上限桌機 1.25、手機 1；LITE（手機，或記憶體 ≤4 GB、核心 ≤4 的電腦）草、晶花、粒子、燈陣都用少的那一檔，遠處的法寶不預載。之後照實際幀率再動態調解析度（PERF） */
const LITE=QS.get('lite')==='1'||(QS.get('lite')!=='0'&&(mobile||(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4));
const PR0=Math.min(devicePixelRatio,mobile?1:1.25);renderer.setPixelRatio(PR0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;let EXPO=1;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.1,420);
const FOG=0x04070c;scene.fog=new THREE.FogExp2(FOG,.02);scene.background=new THREE.Color(FOG);
// ---- 結界載入畫面 ----
const svg=$('sealSvg'),rings_=[];
for(let i=0;i<7;i++){const r=40+i*24,c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('r',r);c.setAttribute('stroke-dasharray',2*Math.PI*r);c.setAttribute('stroke-dashoffset',2*Math.PI*r);if(i%2)c.setAttribute('class','rune');svg.append(c);rings_.push(c);}
for(let i=0;i<12;i++){const a=i/12*6.283,p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',`M${Math.cos(a)*40} ${Math.sin(a)*40}L${Math.cos(a)*184} ${Math.sin(a)*184}`);p.setAttribute('stroke-dasharray',150);p.setAttribute('stroke-dashoffset',150);p.style.opacity=.7;svg.append(p);rings_.push(p);}
const setProg=f=>{const n=rings_.length;rings_.forEach((c,i)=>{const k=Math.min(1,Math.max(0,f*(n+4)-i));const len=+c.getAttribute('stroke-dasharray');c.setAttribute('stroke-dashoffset',len*(1-k));});};
const PJ=window.PoJin&&document.getElementById('pj')?window.PoJin:null;   // 破禁載入頁（pojin/）；沒有它就用原本的結界
THREE.DefaultLoadingManager.onError=u=>{console.warn('載入失敗',u);if(PJ&&PJ.setProgress)PJ.setProgress(0);};/* 單一檔失敗也算有進度回報，破禁的 20 秒計時不會因此誤判；必要檔失敗會讓初始化 reject，由備援頁接手 */
const setProg0=setProg,setProgAll=f=>{setProg0(f);if(PJ)PJ.setProgress(f);};
setProgAll(0);
// ---- UI ----
const TOUCH=matchMedia('(pointer:coarse)').matches,KY=k=>TOUCH?'':'（'+k+'）';   /* 按鈕後面的快捷鍵：觸控裝置沒有鍵盤，只留文字（里子 12/28） */
if(TOUCH)for(const b of document.querySelectorAll('#partyBtn,#deskClose,#hudBack,#slipBtns button'))for(const n of b.childNodes)if(n.nodeType===3)n.data=n.data.replace(/（[A-Z]）/g,'');
const HINT0=TOUCH?'左下按住拖曳移動・右邊滑動轉頭・輕點法寶'+(REC?'':'（作品）')+'細看・雙指撥開前進':'WASD 移動・右鍵拖曳轉頭・滾輪前進後退';
const ui={
 hint(t){const h=$('hint');if(t&&TOUCH)t=t.startsWith('拖曳旋轉')?'單指拖曳旋轉・雙指縮放、旋轉、平移':t==='F 收陣・1–8 打點'?'點打點鍵控燈・右下收陣':t.replace('・G 結束','').replace('先按 Esc 收起法寶，再按 F 開陣','先送回法寶，再開陣').replace('回到洞府裡再按 F','回到洞府裡再開陣');   /* 手機用手機的說法 */
  h.firstElementChild.textContent=t;h.style.display=t?'block':'none';h.classList.remove('fade');},
 showSlip(it){const s=$('slip');s.querySelector('h2').textContent=it.name;s.querySelector('.en').textContent=it.en;
  s.querySelector('dl').innerHTML=(it.year?`<dt>年份</dt><dd>${it.year}</dd>`:'')+(it.material?`<dt>材質工法</dt><dd>${it.material}</dd>`:'')+`<dt>說明</dt><dd>${it.note}</dd>`+(it.specs?`<dt>規格</dt><dd>${it.specs}</dd>`:'')+(it.link?`<dt>去處</dt><dd><a href="${it.link}" style="color:#c9b26f">${it.linkText||'前往'}</a></dd>`:'');s.querySelector('.pend').style.display=it.pending?'inline-block':'none';this._kit=!!it.kit;$('slipEx').style.display=it.explode?'inline-block':'none';$('slipPlay').style.display=it.play?'inline-block':'none';$('slipCol').style.display=it.orbs?'inline-block':'none';cast.show(it.id==='lixi1');$('slipGame').style.display=it.game?'inline-block':'none';$('slipGame').textContent='挑戰'+KY('G');ui.gameOn=false;$('slipPow').style.display=it.power?'inline-block':'none';ui.powName=it.power==='sword'?'充能':'啟動';{const q=relics.list.find(q=>q.it===it),on=!!(q&&q.pw&&q.pw.dir>0);$('slipPow').textContent=(on?'停止':ui.powName)+KY('R');$('slipPow').classList.toggle('run',on);}this.setEx(false);s.classList.add('on');document.body.classList.add('slipOn');{const sb=document.getElementById('slipBody');if(sb)sb.scrollTop=0;}},
 setEx(on){/* kit：照實體拆件分的零件（公仔那種分件），按鈕叫「拆件」，快捷鍵 X（E 也可以） */$('slipEx').textContent=this._kit?(on?'組回':'拆件')+KY('X'):(on?'組回':'拆解')+KY('E');},
 hideSlip(){$('slip').classList.remove('on');document.body.classList.remove('slipOn');},
 _mini:null,showMini(it,loading){const m=$('mini');if(it===this._mini&&!loading)return;this._mini=it;if(!it){m.classList.remove('on');return;}m.querySelector('b').textContent=it.name;m.querySelector('span').textContent=it.en;m.querySelector('i').textContent=loading?'法寶顯形中…':'點選招來細看';m.classList.add('on');}};
ui.hint('');
// ---- 資源 ----
const [items,glyph]=await Promise.all([fetch('models/relics.json').then(r=>r.json()),fetch('logo_glyph.json').then(r=>r.json())]);
/* 外府的法寶（relics.json 標 world:out）：座標寫的是外府自己的，載進來時平移。放在煉器坊裡的小件（local）跟著煉器坊走 */
const OX=W.OX;for(const it of items)if(it.world==='out'){if(it.pos)it.pos=[it.pos[0]+OX,it.pos[1]];if(it.first)it.first=[it.first[0]+OX,it.first[1],it.first[2]];}
const texL=new THREE.TextureLoader();const ltex=async u=>{const t=await texL.loadAsync(u);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
const [logoTex,signTex]=await Promise.all([ltex('img/logo_lithium.webp'),ltex('img/logo_lilicoco.webp')]);
// 結界陣紋：從 LOGO 液態字的線條長出來
{const S=250,hh=S/glyph.aspect;for(const rings of glyph.polys)for(const ring of rings){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d','M'+ring.map(q=>((q[0]-.5)*S).toFixed(1)+' '+((.5-q[1])*hh).toFixed(1)).join('L')+'Z');p.setAttribute('pathLength',1000);p.setAttribute('stroke-dasharray',1000);p.setAttribute('stroke-dashoffset',1000);p.setAttribute('class','glyph');svg.append(p);rings_.unshift(p);}}
if(document.fonts){try{await Promise.all([document.fonts.load('600 40px GenWan'),document.fonts.load('400 16px NotoSerifTC')]);}catch(e){}}
setProgAll(.08);await tick();
const env=W.buildEnv(renderer);scene.environment=env;scene.environmentIntensity=.22;setProgAll(.15);await tick();
const sky=W.buildSky();scene.add(sky.mesh);
const terrain=W.buildTerrain();scene.add(terrain);const outTerrain=buildOutTerrain({lite:LITE});scene.add(outTerrain);const daySky=buildDaySky();scene.add(daySky);const dayEnv=buildDayEnv(renderer);setProgAll(.35);await tick();
const flora=W.buildFlora();if(LITE)flora.traverse(o=>{if(o.isInstancedMesh&&o.count>300)o.count=Math.floor(o.count*.38);else if(o.isPoints&&o.geometry.attributes.position)o.geometry.setDrawRange(0,Math.floor(o.geometry.attributes.position.count*.5));});scene.add(flora);setProgAll(.45);await tick();
const tree=W.buildTree(new THREE.Vector3(-14.5,0,7));scene.add(tree);
const wf=W.buildWaterfall();scene.add(wf);const ZIP={A:{x:8,z:25.5},B:{x:-7.7,z:10}},zip=W.buildZipline(ZIP.A,ZIP.B,3,5);/* 出發塔在南邊高台（出生點旁），滑到滑索台旁邊的接收塔 */scene.add(zip);setProgAll(.55);await tick();
const hemi=new THREE.HemisphereLight(0x5f7fb8,0x16121c,.55);scene.add(hemi);
const moon=new THREE.DirectionalLight(0x8fb0ff,.7);moon.position.set(-12,25,18);scene.add(moon);
const wasteLight=new THREE.PointLight(0xff6a30,32,60);wasteLight.position.set(0,6,-26);scene.add(wasteLight);
const flash=new THREE.PointLight(0x8fb8ff,0,160);flash.position.set(0,30,-50);scene.add(flash);
const spring=W.waterMaterial('.01,.04,.12','.16,.34,.75');const sp=new THREE.Mesh(new THREE.CircleGeometry(3.4,48),spring.m);sp.rotation.x=-Math.PI/2;sp.position.set(W.SPRING.x,.02,W.SPRING.z);scene.add(sp);
const pond=W.waterMaterial('.01,.05,.08','.1,.3,.45');const pd=new THREE.Mesh(new THREE.CircleGeometry(4.8,40),pond.m);pd.rotation.x=-Math.PI/2;pd.position.set(W.POND.x,.0,W.POND.z);scene.add(pd);
const aura=W.makePoints(240,[42,38],0x8ac4ff,.3,[.3,9]);aura.position.set(0,0,2);scene.add(aura);
const aura2=W.makePoints(110,[42,38],0xb890ff,.34,[.3,7]);aura2.position.set(0,0,2);scene.add(aura2);
// 體積光：月光束
const shafts=[];for(const [x,z,rz,rx] of [[-6,5,.35,.1],[4,-2,.28,-.12],[-13,-6,.4,.2],[11,9,.3,.05]]){const s=shaft(0x7fa8ff,.6,4.2,34,.11);s.position.set(x+10*Math.sin(rz),31,z);s.rotation.set(rx,0,rz);scene.add(s);shafts.push(s);}
const palace=buildPalace(env,glyph,logoTex);scene.add(palace);const gen2=buildGen2Mountain(env);gen2.position.set(0,10,W.PALACE_Z-112);scene.add(gen2);attachEmblem(palace,(await gltfL.loadAsync('models/emblem.glb')).scene,env);shafts.push(palace.userData.shaft);setProgAll(.72);await tick();
const waste=buildWasteland(env);scene.add(waste);
const WS={x:OX+18,z:-3,ry:-Math.PI/2+.12};
const ws=buildWorkshop(signTex,{lite:LITE});ws.position.set(WS.x,W.H(WS.x,WS.z)-.05,WS.z);ws.rotation.y=WS.ry;scene.add(ws);ws.updateMatrixWorld(true);ws.userData.holo=ws.getObjectByName('holo');ws.userData.door=ws.getObjectByName('door');
// 煉器坊的小房間後半、整個大廠房都挖進山裡：把這兩塊範圍內的地形壓到地板底下，不然山坡會穿進室內
{const terrain=outTerrain;terrain.updateMatrixWorld(true);const P=terrain.geometry.attributes.position,inv=ws.matrixWorld.clone().invert(),tin=terrain.matrixWorld.clone().invert(),p=new THREE.Vector3(),l=new THREE.Vector3(),fy=ws.position.y-.35,ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(terrain.matrixWorld);if(p.y<=fy)continue;l.copy(p).applyMatrix4(inv);const dx=Math.abs(l.x)-6.2,dz=Math.max(-4.9-l.z,l.z-4.6),d=Math.min(Math.max(dx,dz),Math.max(Math.abs(l.x)-(HALL.x+1.2),HALL.z1-1.2-l.z,l.z+3));if(d>2.2)continue;const k=1-ss(0,2.2,d);p.y=p.y+(fy-p.y)*k;p.applyMatrix4(tin);P.setXYZ(i,p.x,p.y,p.z);}
 P.needsUpdate=true;terrain.geometry.computeVertexNormals();terrain.geometry.computeBoundingSphere();}
const wsInv=ws.matrixWorld.clone().invert(),lv=new THREE.Vector3();
const wsLocal=(x,z)=>lv.set(x,ws.position.y,z).applyMatrix4(wsInv);
const inWs=(x,z)=>{const l=wsLocal(x,z);if(Math.abs(l.x)<4.3&&l.z>-2.7&&l.z<9.5&&(l.z<4||Math.abs(l.x)<1.9||l.z>5.2))return true;   // 小房間和門口
 if(l.x>HALL.gate[0]+.5&&l.x<HALL.gate[1]-.5&&l.z<=-2.7&&l.z>HALL.z0-.7)return true;   // 後牆的門洞
 if(l.x>-HALL.x+2.6&&l.x<-HALL.x+4.7&&l.z<HALL.z0-.9&&l.z>HALL.z0-9.4)return false;   // 上天橋的階梯
 return Math.abs(l.x)<HALL.x-.9&&l.z<=HALL.z0-.6&&l.z>HALL.z1+.9&&Math.hypot(l.x-HALL.ring[0],l.z-HALL.ring[1])>HALL.dais+.9;};   // 大廠房（繞開中央煉器環的台座）
const onFloor=(x,z)=>{const l=wsLocal(x,z);return (Math.abs(l.x)<5.4&&l.z>-3.9&&l.z<4.2)||(Math.abs(l.x)<HALL.x+.4&&l.z<=-3.9&&l.z>HALL.z1-.4);};
setProgAll(.85);await tick();
// 傳音符
const tp=tree.userData.tips[4],tal=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.8),new THREE.MeshBasicMaterial({map:W.talismanTexture(),side:2,color:0xb8b8b8}));
const talG=new THREE.Group();talG.add(tal);tal.position.y=-1.1;talG.position.set(tree.position.x+tp.x,tree.position.y+tp.y-.4,tree.position.z+tp.z);scene.add(talG);
const talHit=new THREE.Mesh(new THREE.SphereGeometry(1.4,8,6),new THREE.MeshBasicMaterial({visible:false}));talHit.position.y=-1.2;talHit.userData.id='talisman';talG.add(talHit);
const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gr=gx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.4,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(255,255,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
const glowTex=new THREE.CanvasTexture(gc);
// ---- 導航 ----
const SP=W.SPAWN[QS.get('at')==='in'?'in':'out'],SPB=r=>[SP.x+Math.sin(SP.yaw)*SP.back*r,SP.z+Math.cos(SP.yaw)*SP.back*r];/* 出生點；r=1 是破禁前鏡頭停的地方，r=0 是定點 */
const nav={x:SPB(1)[0],z:SPB(1)[1],yaw:SP.yaw,pitch:SP.pitch,y:0,alt:0};let inMode='explore',glide=null,flyV=0;/* 里子 12/26：預設不能自由升空，只能走路和搭滑索；拿到飛天法寶（玩法分頁的御劍）才打開。
   canFly 關著時擋掉：空白鍵、滾輪和中鍵拖曳的升降、雙指上下、手機「導覽」升空、名牌飛過去、返回時還原的高度。
   程式控制的鏡頭照舊可以離地：招來細看、重置視角的滑回地面、錄影路線、收尾全景、滑索和山壁站。
   接口（window.__df）：setFly(開關)、setFlyMax(公尺)、onFlyDenied（想飛但不能飛時呼叫，玩法用來顯示線索） */
let canFly=false,FLYMAX=58,flyDenyT=0,savedAlt=0;
function flyDeny(){const n=performance.now();if(n-flyDenyT<1500)return;flyDenyT=n;try{const f=window.__df&&window.__df.onFlyDenied;if(f)f();}catch(e){}}
function altSet(v){if(!canFly){if(v>nav.alt+1e-3)flyDeny();return;}nav.alt=Math.max(0,Math.min(FLYMAX,v));}
function setFly(on){canFly=!!on;document.body.classList.toggle('canFly',canFly);if(canFly&&savedAlt>0&&performance.now()<savedAltT){nav.alt=Math.min(FLYMAX,savedAlt);}savedAlt=0;}
let savedAltT=0;
const ALT_MAX=58,insCam={dir:new THREE.Vector3(),dist:6};
const baseY=(x,z)=>onFloor(x,z)?ws.position.y+.9:W.H(x,z);
/* solid：形狀不是圓的大件（霜龍有一條細長的尾巴），用幾個小圓拼：[左右,前後,半徑]，在它自己的座標裡 */
const solidOf=i=>(i.solid||[]).map(([a,b,r])=>{const c=Math.cos(i.rot||0),s=Math.sin(i.rot||0);return [i.pos[0]+a*c+b*s,i.pos[1]-a*s+b*c,r];});
const blocks=[[tree.position.x,tree.position.z,1.7],...items.flatMap(solidOf),...items.filter(i=>!i.small&&i.pos&&!i.float&&!i.creature&&!i.roof&&!i.solid).map(i=>[i.pos[0],i.pos[1],i.block||Math.min(3.2,i.size*.3)])];
/* 煉器坊小房間的牆角（世界座標 21.2, 0.8 附近）是直角，人貼著牆走會卡進去。切一個看不見的圓角，沿牆走會被帶出來（Mac 12/26：只改這個角落，不動全域的脫困門檻） */
const outOK=(x,z)=>{const l=x-OX;return (z>-17.4&&Math.hypot(l,z+18.6)<9)/* 禁制門前 9 公尺的半圓全部能走 */||(l<18.5&&Math.hypot(l/26,(z-4.5)/22.5)<1&&z>-17.4)||(l<-13&&l>-33&&Math.abs(z+2.4)<6.8)||W.realmD(x,z)<-1.3;};   /* 外府：草地、過渡岩坡、劍境 */
const baseOK=(x,z)=>{if((x-OX-21.25)**2+(z-1.2)**2<1.45)return false;if(inWs(x,z))return true;if(onFloor(x,z))return false;for(const b of blocks)if((x-b[0])**2+(z-b[1])**2<b[2]*b[2])return false;if(x>OX/2)return outOK(x,z);if(x<-17.2&&Math.abs(z+2.6)<4)return false;/* 禁制門 */const d=Math.hypot(x/20,(z-2)/18);if(d<1&&z>-12)return true;const hw=7+Math.max(0,-z-16)*.7;return z>-24&&z<=-8&&Math.abs(x)<Math.min(hw-3,12);};
// 飛行時的範圍：整個谷地加荒原上空，不能穿過殿體和山壁
const allowedAir=(x,z)=>{
 {const l=wsLocal(x,z),ey=nav.y-ws.position.y;   // 飛著的時候也不能穿過大廠房的牆：屋頂以下只能待在廠房裡面，或從門洞（門楣以下）進出
  if(Math.abs(l.x)<HALL.x+.7&&l.z<HALL.z0+.5&&l.z>HALL.z1-.7&&ey<HALL.h+2.4)return (Math.abs(l.x)<HALL.x-.9&&l.z<=HALL.z0-.6&&l.z>HALL.z1+.9)||(ey<4.7&&l.x>HALL.gate[0]+.5&&l.x<HALL.gate[1]-.5&&l.z>HALL.z0-.7);}
 if(x>OX/2)return W.outD(x-OX,z)<4;
 if(Math.abs(x)<17&&z<-27&&z>-52&&nav.alt<50)return false;if(Math.hypot(x/27,(z-2)/25)<1)return true;return z<=2&&z>-36&&Math.abs(x)<24;};
/* 樓梯和架高的平台（里子 12/26：「架高的滑索台互動遊戲模型的樓梯沒辦法走上去 會穿模」「爐房的樓梯走不上去」）。
   每一塊是一個長方形的面（在它自己的座標裡）：樓梯是一條沿著台階的斜坡，平台和天橋是平的。walk=false 的只擋人（平台上放著模型的那一塊）。
   人腳下的高度記在 footY：面的高度和腳差不到 0.8 m 才踩得上去（從樓梯底走上去、在同一層走）；面比腳高 0.8–2.6 m 就是擋在身體前面的東西，過不去；更高的（頭上的天橋）不管它。
   人在架高的地方時不能從邊緣走出去（要從樓梯下來）。 */
const SURF=[];let footY=0,footX=0,footZ=0;
{const hy=ws.position.y,HX=HALL.x,Z0=HALL.z0,Z1=HALL.z1,DY=8.07,wl=(x,z)=>{const l=wsLocal(x,z);return [l.x,l.z];},zb=Z0-1,zt=Z0-8.72,add=(loc,x0,x1,z0,z1,y,walk=true)=>SURF.push({loc,x0,x1,z0,z1,y,walk});
 add(wl,-HX+2.95,-HX+4.25,zt,zb+.2,(x,z)=>hy+.9+Math.max(0,zb-z)/(zb-zt)*(DY-.9));   /* 爐房上天橋的階梯 */
 add(wl,-HX+.6,-HX+4.25,zt-1.2,zt,()=>hy+DY);                           /* 階梯頂的平台，接左牆的天橋 */
 add(wl,-HX+.6,-HX+2.15,Z1+.8,Z0-.8,()=>hy+DY);add(wl,HX-2.15,HX-.6,Z1+.8,Z0-.8,()=>hy+DY);   /* 沿左右牆的天橋 */
 add(wl,-HX+2,HX-2,-8.65,-7.35,()=>hy+DY);add(wl,-HX+2,HX-2,-22.65,-21.35,()=>hy+DY);          /* 橫跨的兩道天橋 */
 const zi=items.find(i=>i.id==='zipline');if(zi&&zi.stand){const cx=zi.pos[0],cz=zi.pos[1],ry=(zi.rot||0)+(zi.turn||0),c=Math.cos(ry),sn=Math.sin(ry),y0=W.H(cx,cz),h=zi.stand+.6,w=zi.size*1.16,d=zi.size*.74,loc=(x,z)=>{const dx=x-cx,dz=z-cz;return [dx*c-dz*sn,dx*sn+dz*c];},z1=d/2+.17,z2=z1+h/.3*.36;
  add(loc,-.95,.95,z1,z2+.2,(x,z)=>y0+h*Math.max(0,z2-z)/(z2-z1));                    /* 滑索台的階梯 */
  add(loc,-w/2+.3,w/2-.3,d/2-.28,z1,()=>y0+h);                           /* 階梯頂和平台前緣：模型佔了平台其他地方，站在這一條看沙盤 */
  add(loc,-w/2,w/2,-d/2,d/2-.28,()=>y0+h,false);add(loc,-1.2,-.95,z1,z2,()=>y0+h,false);add(loc,.95,1.2,z1,z2,()=>y0+h,false);}}   /* 平台本體和階梯兩側的扶手：只擋人 */
const surfAt=(x,z)=>{let b=null;for(const s of SURF){const l=s.loc(x,z);if(l[0]<s.x0||l[0]>s.x1||l[1]<s.z0||l[1]>s.z1)continue;const y=s.y(l[0],l[1]),d=y-footY,on=s.walk&&Math.abs(d)<.8;if(on)return {y,on:true};if(d>=.8&&d<2.6)b={y,on:false};}return b;};
const groundY=(x,z)=>{const s=surfAt(x,z);return s&&s.on?s.y:baseY(x,z);};
const allowed=(x,z)=>{const s=surfAt(x,z);if(s)return s.on;if(footY>baseY(nav.x,nav.z)+.6)return false;return baseOK(x,z);};
footY=baseY(nav.x,nav.z);footX=nav.x;footZ=nav.z;nav.y=groundY(nav.x,nav.z)+1.7;
const allowedG=allowed;
/* 走路碰撞（百謙 12/26 封測：「很容易走一走卡在某個點」「其他人就會卡在外面」）：
   1. 撞到東西沿著它滑過去：直走不行就試往左右偏 30°、60°、85° 的方向（速度照夾角打折），不會頂著圓柱或牆角整個停住；
   2. 人已經站在不能走的地方（從空中降到山壁、建築外側）：只要是往能走的地方靠近就放行，另外 rescueTick 會把人慢慢推回來；
   3. 一直按著方向卻走不動：stuckTick 把人送到最近的空曠處。 */
const SLIDE=[.52,-.52,1.05,-1.05,1.48,-1.48];
function walk(dx,dz){if(rescue)return;/* 正在被送回空曠處：先不吃方向鍵，不然邊推邊走永遠到不了 */const allowed=nav.alt>4?allowedAir:allowedG;if(allowed(nav.x+dx,nav.z+dz)){nav.x+=dx;nav.z+=dz;return;}
 /* 低空飛行（離地 4 m 以下）套用的是地面的可走範圍，飛到牆邊、屋簷下會被擋住卡死（隨機亂走抓到 24.3, 7.3）。
    能飛的時候：前面地面不能走、但空中過得去，就自動拉高到 4 m 以上越過去 */
 if(canFly&&nav.alt>.3&&nav.alt<=4&&allowedAir(nav.x+dx,nav.z+dz)){nav.alt=Math.min(4.1,nav.alt+.3);return;}
 if(!allowed(nav.x,nav.z)){const s=safeSpot(nav.x,nav.z);if(s){const d0=Math.hypot(s[0]-nav.x,s[1]-nav.z),d1=Math.hypot(s[0]-nav.x-dx,s[1]-nav.z-dz);if(d1<d0){nav.x+=dx;nav.z+=dz;}}return;}
 for(const a of SLIDE){const c=Math.cos(a),s=Math.sin(a),k=Math.cos(a),x=(dx*c-dz*s)*k,z=(dx*s+dz*c)*k;if(allowed(nav.x+x,nav.z+z)){nav.x+=x;nav.z+=z;return;}}}
// 最近的可走位置：一圈一圈往外找（0.5 m 一圈、每圈 16 個方向）。open=true 時要周圍 1 m 也都能走（空曠處，不是貼著牆或夾在兩件中間）
function safeSpot(x,z,open){const ok=(px,pz)=>{if(!allowedG(px,pz))return false;if(!open)return true;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!allowedG(px+Math.cos(a)*1.1,pz+Math.sin(a)*1.1))return false;}return true;};
 if(ok(x,z))return [x,z];for(let r=.5;r<=60;r+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8+r,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(ok(px,pz))return [px,pz];}return null;}
/* 出界拉回：人在地面附近、站在不能走的地方、按了方向卻動不了，就往最近的可走位置平順推回去（每秒 9 m，快到時減速）。飛在高處不管，降下來才算 */
let resP=[0,0],stuckLT=0,stuckH=[],stuckW='',hushWas=false,rescue=null,stuckT=0,stuckP=[0,0,0],stuckN=0,outN=0;
/* 鏡頭待在碰撞體裡（建築、作品、山壁裡面）滿 1 秒：不管有沒有按方向，都送回最近的空曠處。
   地面附近看的是地面可走範圍，飛在 4 m 以上看的是空中的範圍（殿體、廠房外殼）。滑索、山壁站、導覽、細看、錄影、被送回途中都不算 */
let insideT=0;
function insideTick(dt){if(inMode!=='explore'||glide||zr||perch||sealOn||REC||outro||rescue||climbT!==null||breakT<1.8){insideT=0;return;}
 const air=nav.alt>4,bad=air?!allowedAir(nav.x,nav.z):!allowedG(nav.x,nav.z);if(!bad||(canFly&&!air&&nav.alt>.05)){insideT=0;return;}   /* 能飛時低空出界會自動被抬到 5 m，交給那邊處理 */
 insideT+=dt;if(insideT<1)return;insideT=0;let s=null;
 if(air){for(let r=.5;r<=60&&!s;r+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8+r,px=nav.x+Math.cos(a)*r,pz=nav.z+Math.sin(a)*r;if(allowedAir(px,pz)){s=[px,pz];break;}}}else s=safeSpot(nav.x,nav.z,true)||safeSpot(nav.x,nav.z);
 if(s){rescue={x:s[0],z:s[1]};outN++;}}
function rescueTick(dt,pushing){if(inMode!=='explore'||glide||zr||sealOn){rescue=null;return;}
 /* 只有「人想走、卻一步也動不了」才出手：站著不動（導覽、飛到定點看東西）不會被拉走 */
 const blocked=pushing&&Math.abs(nav.x-resP[0])+Math.abs(nav.z-resP[1])<1e-4;resP=[nav.x,nav.z];
 if(!rescue&&blocked&&nav.alt<=4&&!allowedG(nav.x,nav.z)){const s=safeSpot(nav.x,nav.z,true)||safeSpot(nav.x,nav.z);if(s){rescue={x:s[0],z:s[1]};outN++;}}
 if(rescue&&rescue.px!==undefined&&Math.hypot(nav.x-rescue.px,nav.z-rescue.pz)>3)rescue=null;/* 推到一半人被瞬移走了：舊的目標作廢，不然會從新的位置被一路拉回去 */
 if(!rescue)return;rescue.t=(rescue.t||0)+dt;const dx=rescue.x-nav.x,dz=rescue.z-nav.z,d=Math.hypot(dx,dz);if(d<.05||rescue.t>8||d>120/* 人已經到另一個世界，舊的目標作廢 */){rescue=null;return;}const st=Math.min(d,Math.max(1.2,Math.min(9,d*4))*dt);nav.x+=dx/d*st;nav.z+=dz/d*st;rescue.px=nav.x;rescue.pz=nav.z;vel.x=vel.z=0;}
/* 自動脫困：一直按著方向（鍵盤或搖桿）1.2 秒，位置卻動不到 60 公分（貼著牆慢慢蹭也算）（正常走路這段時間會走 5 m） → 送到最近的空曠處（至少離現在 1.5 m），並提示一次 */
function stuckTick(dt,pushing){if(inMode!=='explore'||glide||zr||rescue||sealOn||!pushing){stuckW=[inMode,!!glide,!!zr,!!rescue,sealOn,pushing].join();stuckLT=0;stuckH.length=0;stuckT=0;stuckP=[nav.x,nav.z,nav.alt];return;}
 /* 在牆角來回蹭（一下滑左、一下滑右）：按著方向 2 秒，離 2 秒前的位置不到 1 m 也算卡住 */
 stuckLT+=dt;if(stuckLT>=.5){stuckLT=0;stuckH.push([nav.x,nav.z,nav.alt]);if(stuckH.length>4){const o=stuckH.shift();if(Math.hypot(nav.x-o[0],nav.z-o[1])+Math.abs(nav.alt-o[2])<1){stuckT=9;stuckH.length=0;}}}   /* 每半秒記一次位置，和 2 秒前比 */
 if(stuckT<9&&Math.hypot(nav.x-stuckP[0],nav.z-stuckP[1])+Math.abs(nav.alt-stuckP[2])>.6){stuckW='moved '+Math.hypot(nav.x-stuckP[0],nav.z-stuckP[1]).toFixed(2)+' alt '+(nav.alt-stuckP[2]).toFixed(2);stuckT=0;stuckP=[nav.x,nav.z,nav.alt];return;}
 stuckT+=dt;if(stuckT<1.2)return;stuckW='fired';stuckT=0;let best=null;
 /* 人在樓梯、平台、天橋上（頂著欄杆走）：上面沒有「空曠處」，改成沿著同一層送到 1.5 m 外能站的地方，不把人丟下樓 */
 if(footY>baseY(nav.x,nav.z)+.6){for(let r=1.5;r<=8&&!best;r+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8+r,px=nav.x+Math.cos(a)*r,pz=nav.z+Math.sin(a)*r;if(!allowedG(px,pz))continue;let ok=true;for(let d=.3;d<r&&ok;d+=.3)ok=allowedG(nav.x+Math.cos(a)*d,nav.z+Math.sin(a)*d);/* 送過去的直線要整段都在這一層上，不然半路會掉下去 */if(ok){best=[px,pz];break;}}}
 else for(let r=1.5;r<=40&&!best;r+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8+r,px=nav.x+Math.cos(a)*r,pz=nav.z+Math.sin(a)*r;const s=safeSpot(px,pz,true);if(s&&Math.hypot(s[0]-nav.x,s[1]-nav.z)>=1.4){best=s;break;}}
 if(best){rescue={x:best[0],z:best[1]};stuckN++;if(nav.alt>4)nav.alt=Math.min(nav.alt,3.5);ui.hint('這裡走不過去，帶你回到空曠的地方');setTimeout(()=>{if(inMode==='explore')ui.hint('');},2600);}}
/* 第一次來、在地面逛了 25 秒還沒升空過：提示一次怎麼看全景（百謙 12/26：別人不熟地圖會卡在外面）。只出現一次，錄影模式不出現 */
let guideT=0,guideDone=REC;try{if(localStorage.getItem('df_guide'))guideDone=true;}catch(e){}
function guideTick(dt){if(guideDone)return;if(zr||nav.alt>12){guideDone=true;try{localStorage.setItem('df_guide','1');}catch(e){}return;}if(inMode!=='explore'||sealOn||glide||zr||rescue)return;guideT+=dt;if(guideT<25)return;guideDone=true;try{localStorage.setItem('df_guide','1');}catch(e){}
 const ph=matchMedia('(pointer:coarse)').matches;ui.hint(canFly?(ph?'不知道去哪？按右下的「導覽」從高處看整個洞府':'不知道去哪？按住空白鍵升空看全景，按 0 回到地面'):curWorld()==='out'?'不知道去哪？沿著步道走：北邊的禁制門通回洞府':'不知道去哪？找發光的索塔，點掛鉤搭滑索上山壁看全景');const b=$('mNav');if(b)b.classList.add('pulse');setTimeout(()=>{if(inMode==='explore'&&$('hint').textContent.startsWith('不知道去哪')/* 只清自己的字，不清掉後來的提示 */)ui.hint('');if(b)b.classList.remove('pulse');},7000);}
/* 重置視角（按 0，或畫面上的「重置視角」）：視線放平、降回地面；站的地方不能走就拉回最近的走道 */
function resetView(){if(inMode!=='explore'||sealOn||zr)return;glide=null;flyV=0;vel.x=vel.z=0;footY=baseY(nav.x,nav.z);/* 在樓梯、天橋上按重置：回到下面的地面 */const s=safeSpot(nav.x,nav.z,true)||safeSpot(nav.x,nav.z)||(W.worldAt(nav.x)===W.worldAt(SP.x)?[SP.x,SP.z]:[0,17]);glide={x0:nav.x,z0:nav.z,yaw0:nav.yaw,p0:nav.pitch,a0:nav.alt,x:s[0],z:s[1],yaw:nav.yaw,pitch:.06,t:0,d:.8,reset:1};}
function applyNav(dt){if(Math.hypot(nav.x-footX,nav.z-footZ)>1.5||nav.alt>4)footY=baseY(nav.x,nav.z);/* 被送走、滑索、飛起來：腳下的高度重新從地面算 */let gy=groundY(nav.x,nav.z);footY=gy;footX=nav.x;footZ=nav.z;if(nav.alt>4)gy=Math.min(gy,2.5);const ty=gy+1.7+nav.alt;nav.y+=(ty-nav.y)*Math.min(1,dt*6);camera.position.set(nav.x,nav.y,nav.z);camera.rotation.set(nav.pitch,nav.yaw,0,'YXZ');}
const isInside=()=>{const l=wsLocal(nav.x,nav.z);return (Math.abs(l.x)<5&&l.z<4.4&&l.z>-3.6)||(Math.abs(l.x)<HALL.x+.2&&l.z<=-3.6&&l.z>HALL.z1-.2);};
// ---- 鎮府法寶 ----
/* 場景的點光源數量一變，所有材質的 shader 都要重編（畫面會卡好幾秒）。所以延後才用到的燈（燈陣殿前三盞、晶球的燈）開場就先放好、亮度 0，之後只是拿來用，燈數從頭到尾不變 */
const LPOOL=[];for(let i=0;i<3+(items.some(it=>it.orbs)?1:0);i++){const l=new THREE.PointLight(0xffffff,0,1,1.6);l.position.set(0,-50,0);scene.add(l);LPOOL.push(l);}
const LKEEP=[...LPOOL],PL6=PHONE&&QS.get('plights')!=='21';   /* 手機 6 盞燈：量過，每格繪圖時間省 18–35%。?plights=21 看原本的 */
const takeLight=(color,dist,decay)=>{const l=LPOOL.pop()||new THREE.PointLight();l.color.set(color);l.intensity=0;l.distance=dist;l.decay=decay===undefined?2:decay;l.position.set(0,0,0);return l;};
/* 背景編譯 shader：要用「實際畫的時候」同一個輸出（有後製時是後製的緩衝，不是畫面），不然編出來的是另一份，第一次畫到時還是會卡 */
/* 先編 shader。兩件事不處理的話，編出來的用不上，第一次看到時會當場重編、卡 0.3–0.5 秒（12/28 量到）：
   一、three 會把 scene 和 obj 裡的燈都算進去；obj 已經在場景裡時燈會算兩次（煉器坊變成 30 盞）→ 給它一個不報燈的替身
   二、雙面的透光材質（管線牆的壓克力槽）畫的時候會先多畫一次背面，那是另一支 shader → 背面的也編 */
const compileFor=obj=>{if(!renderer.compileAsync)return Promise.resolve();const rt=renderer.getRenderTarget();let pr;try{renderer.setRenderTarget(composer?composer.renderTarget1:null);
  let top=obj;while(top.parent)top=top.parent;const src=obj!==scene&&top===scene?{traverse:f=>obj.traverse(f),traverseVisible:()=>{}}:obj,go=()=>obj===scene?renderer.compileAsync(scene,camera):renderer.compileAsync(src,camera,scene);
  const back=new Set();obj.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&m.transmission>0&&m.side===THREE.DoubleSide)back.add(m);});let pb=null;
  if(back.size){const L=[...back],only={traverse:f=>obj.traverse(o=>{if(o.material&&(Array.isArray(o.material)?o.material:[o.material]).some(m=>back.has(m)))f(o);}),traverseVisible:src===obj&&obj!==scene?f=>obj.traverseVisible(f):()=>{}};
   for(const m of L){m.side=THREE.BackSide;m.needsUpdate=true;}try{pb=renderer.compileAsync(only,camera,scene);}finally{for(const m of L){m.side=THREE.DoubleSide;m.needsUpdate=true;}}}
  pr=pb?pb.then(()=>{const r0=renderer.getRenderTarget();renderer.setRenderTarget(composer?composer.renderTarget1:null);try{return go();}finally{renderer.setRenderTarget(r0);}}):go();}catch(e){pr=Promise.resolve();}renderer.setRenderTarget(rt);return Promise.race([pr,new Promise(k=>setTimeout(k,obj===scene?20000:6000))]).catch(()=>{});};
/* 貼圖先傳上顯示卡，一格一張。分頁在背景時 requestAnimationFrame 不會跑，所以加 100 ms 的保底 */
const uploadTex=async obj=>{const S=new Set();obj.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const k in m){const t=m[k];if(t&&t.isTexture&&!t.isRenderTargetTexture&&!t.isCubeTexture&&t.image&&t.version>0)S.add(t);}});for(const t of S){try{if(!renderer.properties.has(t)||renderer.properties.get(t).__version!==t.version){renderer.initTexture(t);await new Promise(k=>{let d=0;const f=()=>{if(!d){d=1;k();}};requestAnimationFrame(f);setTimeout(f,100);});}}catch(e){}}};
const relics=createRelics({lite:LITE,compileFor,uploadTex,takeLight,calm:()=>RMOTION||$('deskCalm').checked,scene,camera,items,ui,glowTex,env,wsMatrix:ws.matrixWorld,inside:isInside,high:()=>!PHONE&&nav.alt>9,/* 手機在空中也只載身邊的：另外載遠處的會超過額度又馬上放掉，來回重載（實測停住 129 MB） */walkable:(x,z)=>Math.hypot(x,z-17)>4&&[[0,0],[2.4,0],[-2.4,0],[0,2.4],[0,-2.4]].every(o=>allowed(x+o[0],z+o[1])&&!inWs(x+o[0],z+o[1])),ground:(x,z)=>groundY(x,z),orbit:(dx,dy)=>{if(!insCam.n)return;insCam.oy=Math.max(-1.15,Math.min(1.15,insCam.oy-dx*.006));insCam.op=Math.max(-.35,Math.min(.6,insCam.op+dy*.004));const c=Math.cos(insCam.oy),s=Math.sin(insCam.oy),n=insCam.n;insCam.dir.set(n.x*c+n.z*s,0,-n.x*s+n.z*c).normalize();insCam.dir.y=Math.tan(insCam.op);insCam.dir.normalize();},occluders:()=>[['roof',ws.userData.ext],['zip',zip],['zip',zipnet.group],['tree',{children:[tree]}],['palace',palace],['ws',ws],['waste',waste]],onMode:m=>{inMode=m;if(m==='inspect'){flyV=0;vel.x=vel.z=0;glide=null;endJoy();look.inert=false;const r=relics.ins.r;r.g.getWorldPosition(insCam.dir);const cy=insCam.dir.y+(r.it.small?0:r.it.size*.5);insCam.dir.set(nav.x-insCam.dir.x,0,nav.z-insCam.dir.z).normalize();insCam.dir.y=r.it.lookDown||(r.it.small?.25:.2);insCam.dir.normalize();
 /* 鏡頭要站的位置如果在山壁裡（法寶靠谷地邊緣、人從邊緣那側點開），繞著法寶換一個方向，找地面夠低的地方站：不然鏡頭會被頂到山頂上，變成從正上方往下看 */
 if(!r.it.small&&!r.it.still&&!r.it.hall){const D=Math.max(relics.ins.dist||0,6),c0=r.g.position,bx=insCam.dir.x,bz=insCam.dir.z,by=insCam.dir.y;for(const a of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,3.14]){const c=Math.cos(a),s=Math.sin(a),dx=bx*c+bz*s,dz=-bx*s+bz*c,px=c0.x+dx*D,pz=c0.z+dz*D,mx=c0.x+dx*D*.5,mz=c0.z+dz*D*.5;if(groundY(px,pz)<cy+by*D-1&&groundY(mx,mz)<cy+by*D*.5){insCam.dir.set(dx,by,dz);break;}}}
 if(r.it.still){insCam.n=(insCam.n||new THREE.Vector3()).set(0,0,1).transformDirection(ws.matrixWorld);insCam.oy=0;insCam.op=.06;insCam.dir.copy(insCam.n);insCam.dir.y=insCam.op;insCam.dir.normalize();}   /* 嵌在牆上的：鏡頭從牆的正前方看 */insCam.dist=Math.hypot(nav.x-r.g.position.x,nav.z-r.g.position.z);if(document.pointerLockElement)document.exitPointerLock();$('hint').classList.remove('fade');}else{ui.hint('');stopEdge();syncLook();}}});
const kiln=createKiln({get music(){return music;},ws,relics,camera,glowTex,lite:LITE,nav,mode:()=>inMode});   // 煉器環・開爐
setProgAll(.92);
// ---- 後製：光暈、景深 ----
const FX=QS.get('fx')!=='0';let composer=null,bokeh=null,bloom=null;
if(FX){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
 if(!mobile&&QS.get('dof')!=='0'){bokeh=new BokehPass(scene,camera,{focus:14,aperture:.00009,maxblur:.0065});composer.addPass(bokeh);}
 bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),mobile?.45:.5,.6,.82);if(mobile)bloom.nMips=1;/* 手機只留半解析度那一層光暈（原本五層） */composer.addPass(bloom);composer.addPass(new OutputPass());}
// ---- input：WASD 移動、游標移動直接轉向（不鎖定滑鼠）、滾輪沿視線拉伸 ----
const ptrs=new Map();let drag=null,pinch=0,joy=null,fovZoom=1;const locked=false;const ray=new THREE.Raycaster(),mv=new THREE.Vector2(),vel={x:0,z:0};
const hot=[];palace.traverse(o=>{if(o.userData.id==='palace')hot.push(o)});ws.traverse(o=>{if(o.userData.id)hot.push(o)});hot.push(talHit,...relics.hits);
/* 劍境兵器的面光：不加新的燈（燈數一變，全場 shader 都要重編）。人走進劍境、沒有飛高的時候，把煉器坊室內的燈（從劍境裡完全看不到）借過來，
   四支兵器各一盞正面光、一盞輪廓光；走出劍境或飛高就還回去。同一時間亮著的燈數不變。 */
const rig={p:0,away:false,L:[],n:0};
function rigInit(){const c=[];ws.traverse(o=>{if(o.isPointLight&&o.intensity>0)c.push(o);});c.sort((a,b)=>a.intensity-b.intensity);   /* 先借暗的，亮的主燈留到最後 */if(PL6){const m=c.find(l=>l.userData.shelf)||c[c.length-1];c.length=0;c.push(m);}   /* 手機 6 盞：只留照架子的那盞主燈（最亮的那盞在後面爐廳，照不到架子） */
 const T=realm.lights;c.slice(0,T.length).forEach((l,i)=>{rig.L.push({l,t:T[i],nx:null,f:1,par:l.parent,pos:l.position.clone(),col:l.color.clone(),int:l.intensity,dist:l.distance,dec:l.decay});});rig.n=rig.L.length;rig.T=T;}
const rigPut=q=>{q.l.position.set(q.t.p[0],q.t.p[1],q.t.p[2]);q.l.color.set(q.t.c);q.l.distance=q.t.d;q.l.decay=1.6;};
/* 目標（四支兵器的正面光和輪廓光、三座舞台的正面光，共 11 個）比借得到的燈（8 盞）多：每半秒看人站在哪，把燈分給最近的 8 個目標，正面光優先。
   要換位置的燈先暗下去、搬過去、再亮起來，不會看到燈在空中滑。 */
function rigPick(){const T=rig.T,sc=t=>Math.hypot(t.p[0]-nav.x,t.p[2]-nav.z)-(t.key?9:0),want=T.slice().sort((a,b)=>sc(a)-sc(b)).slice(0,rig.n),held=new Set(rig.L.map(q=>q.nx||q.t)),free=want.filter(t=>!held.has(t));
 for(const q of rig.L){if(!free.length)break;const cur=q.nx||q.t;if(!want.includes(cur))q.nx=free.shift();}}
function rigTick(dt){if(!rig.n)return;const want=nav.x>OX/2&&nav.x<OX-24&&W.realmD(nav.x,nav.z)<1.5&&nav.alt<9?1:0;if(rig.p===want&&!want)return;rig.p+=Math.sign(want-rig.p)*Math.min(Math.abs(want-rig.p),dt*1.8);
 const far=rig.p>=.5;if(far!==rig.away){rig.away=far;if(far)rigPick();for(const q of rig.L){if(far){if(q.nx){q.t=q.nx;q.nx=null;}q.f=1;scene.add(q.l);rigPut(q);}else{q.par.add(q.l);q.l.position.copy(q.pos);q.l.color.copy(q.col);q.l.distance=q.dist;q.l.decay=q.dec;}}}
 if(far){rig.pt=(rig.pt||0)+dt;if(rig.pt>.5){rig.pt=0;rigPick();}for(const q of rig.L){if(q.nx){q.f-=dt*3;if(q.f<=0){q.f=0;q.t=q.nx;q.nx=null;rigPut(q);}}else if(q.f<1)q.f=Math.min(1,q.f+dt*3);}}
 const k=far?(rig.p-.5)*2:1-rig.p*2;for(const q of rig.L)q.l.intensity=(far?q.t.i*RIGK*DAY.rig*q.f:q.int)*k;}
const RIGK=+(QS.get('rigk')||1);
/* 劍境：西側另外挖出來的一區（swordrealm.js）。入口牌樓點了會走進去 */const realm=buildRealm({lite:LITE,env,loader:PHONE&&QS.get('stageglb')!=='1'?null:gltfL,qs:QS});   /* 手機：第一座舞台用程式拼的版本，不載 2 MB、20 萬面的模型檔（?stageglb=1 強制載） */scene.add(realm.group);hot.push(realm.hit);const zone=buildZone({realm});scene.add(zone.group);rigInit();const plight=PL6?phoneLights({scene,keep:[...LKEEP,relics.roam,...rig.L.map(q=>q.l)],glowTex,hemi,room:ws}):null;window.__plight=plight;/* 測試用 */
/* 滑索網（zipnet.js）：六座索塔、六條鋼索，點鋼索端的掛鉤就滑過去。原本那條滑索兩端我自己拼的鐵塔拿掉，換成模型的索塔（塔上那兩盞燈留著，燈數不變） */
const zipnet=buildZipNet({loader:gltfL,lite:LITE});scene.add(zipnet.group);hot.push(...zipnet.hits);
/* 引路箭頭和煉器坊門框。路線從出生後站的位置出發；走不到的格子不放箭頭 */
const wayfind=(()=>{try{const V=zipnet.by.V,d0=wsWorld(.25,9.2),d1=wsWorld(.25,5.6);return buildWayfind({THREE,scene,ws,H:groundY,navOK:allowedG,clean:QS.get('way')!=='1'||document.documentElement.classList.contains('recClean'),/* 箭頭先關著：谷地的草比箭頭高，從人的視線看不到（12/26 實測），等里子決定做法；?way=1 可以打開看 */
  routes:W.WAYS,gate:{x0:HALL.gate[0]+.5,x1:HALL.gate[1]-.5,h:4.35,z:[-3.52,-4.48]}});}catch(e){console.warn('wayfind',e);return null;}})();
/* 里子 12/26：「中央地面一座能往上就好 現在有兩座」→ 中央地面只留谷地站（接得上山壁頂的網）；原本那條只是擺著看的地面滑索（兩座塔、鋼索、吊籃）整組收掉。
   它塔上的兩盞燈不能少（燈數固定），搬到谷地站和新的東北山壁站的塔頂 */
{const L=[];zip.traverse(o=>{if(o.isPointLight)L.push(o);});['V','R'].forEach((k,i)=>{const l=L[i],s=zipnet.by[k];if(l&&s){l.removeFromParent();l.position.set(s.x,s.top.y-1.2,s.z);scene.add(l);}});zip.visible=false;}
/* 滑行：先花不到一秒從現在的位置被拉到掛鉤上，再沿鋼索滑過去（中段最快），最後落在對面那座塔旁邊。鏡頭朝前進方向、左右微微晃、轉彎時傾斜。
   zr.eye 是鏡頭高度：山壁頂的站不在可以走路的範圍裡，落地後用 perch 把鏡頭固定在塔旁邊，等人搭下一段或用導覽飛走 */
let zr=null,perch=null,chain=null;const zv=new THREE.Vector3(),zv2=new THREE.Vector3();
function zipGo(u){if(zr||sealOn||inMode!=='explore')return;const c=zipnet.cables[u.c],from=u.end?c.b:c.a,to=u.end?c.a:c.b;glide=null;flyV=0;vel.x=vel.z=0;perch=null;
 zr={c,rev:!!u.end,from,to,t:0,ph:0,p0:camera.position.clone(),yaw0:nav.yaw,pitch0:nav.pitch,dur:Math.max(3,Math.min(8,c.len/11)),eye:camera.position.y,roll:0,roll0:0,d0:.85,vin:0,nx:null};{const nx=to.via&&to.links.find(l=>l.c!==c);if(nx)zr.nx=nx;}if(music&&music.clank)music.clank();}
function zipTick(dt,t){if(!zr&&chain){if(!perch||keys.escape||keys.s||glide)chain=null;else if((chain.t-=dt)<=0){const u=chain.u;chain=null;zipGo(u);}}if(!zr){if(perch){if(glide||Math.hypot(nav.x-perch.x,nav.z-perch.z)>.6||keys[' ']||keys.c)perch=null;else{nav.alt=Math.max(0,perch.y-4.2);nav.y=perch.y;}}return;}
 const c=zr.c,U=k=>zr.rev?1-k:k,hang=1.45;flyV=0;vel.x=vel.z=0;glide=null;
 if(zr.ph===0){zr.t=Math.min(1,zr.t+dt/zr.d0);const T0=zr.t,ks=T0*T0*(3-2*T0),k=zr.bz?ks+zr.s0*T0*(1-T0)*(1-T0)+zr.s1*T0*T0*(T0-1):ks;zr.roll=zr.roll0*(1-ks);c.curve.getPoint(U(.07),zv);zv.y-=hang;
  if(zr.bz){/* 從上一條索接過來：帶著速度沿一條弧線滑過塔邊，不停、不走折線 */const a=(1-k)*(1-k),b2=2*k*(1-k),c2=k*k,B=zr.bz;nav.x=a*zr.p0.x+b2*B.x+c2*zv.x;nav.z=a*zr.p0.z+b2*B.z+c2*zv.z;zr.eye=a*zr.p0.y+b2*B.y+c2*zv.y;}else{nav.x=zr.p0.x+(zv.x-zr.p0.x)*k;nav.z=zr.p0.z+(zv.z-zr.p0.z)*k;zr.eye=zr.p0.y+(zv.y-zr.p0.y)*k;}
  c.curve.getPoint(U(.2),zv2);const ty=Math.atan2(-(zv2.x-zv.x),-(zv2.z-zv.z)),dy=((ty-zr.yaw0+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;nav.yaw=zr.yaw0+dy*ks;nav.pitch=zr.pitch0+(-.12-zr.pitch0)*ks;if(zr.t>=1){zr.ph=1;zr.t=0;}}
 else{const p=zr.t;zr.t=Math.min(1,zr.t+dt/zr.dur);if(zr.nx&&zr.t<.8&&(keys.escape||keys.s))zr.nx=null;/* 滑到八成之前按 Esc 或 S：到路過的站就停下來，不接下一段 */const T=zr.t,vo=zr.nx?.9:0,vi=zr.vin,k=T*T*(3-2*T)+vo*T*T*(T-1)+vi*T*(1-T)*(1-T),sp=(6*T*(1-T)+vo*(3*T*T-2*T)+vi*(1-T)*(1-3*T))/1.5,u=.07+.86*k;c.curve.getPoint(U(u),zv);c.curve.getPoint(U(Math.min(.99,u+.03)),zv2);
  const land=zr.nx?0:W.sm(.86,1,zr.t);nav.x=zv.x+(zr.to.sx-zv.x)*land;nav.z=zv.z+(zr.to.sz-zv.z)*land;zr.eye=(zv.y-hang)+(zr.to.eye-(zv.y-hang))*land;
  let ty=land>.05?zr.to.face:Math.atan2(-(zv2.x-zv.x),-(zv2.z-zv.z)),turn=land>.05?3:4;if(zr.nx&&zr.t>.72){const q=zr.nx,a=q.c.curve.getPoint(q.end?.93:.07),b2=q.c.curve.getPoint(q.end?.75:.25),w=W.sm(.72,1,zr.t)*.6,ny=Math.atan2(-(b2.x-a.x),-(b2.z-a.z));ty+=(((ny-ty+Math.PI)%6.2832+6.2832)%6.2832-Math.PI)*w;turn=2.4;}/* 快到路過的站：先往下一段的方向轉一部分，轉接時就不用甩頭 */const dy=((ty-nav.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;nav.yaw+=dy*Math.min(1,dt*turn);   /* 快到的時候轉向谷地，落地後不會面對山壁 */nav.pitch+=((Math.atan2(zv2.y-zv.y,Math.hypot(zv2.x-zv.x,zv2.z-zv.z))*.6-.05)-nav.pitch)*Math.min(1,dt*3);
  const calm=RMOTION||$('deskCalm').checked;zr.roll=calm?0:(Math.sin(t*1.9)*.035+dy*.5)*sp*(1-land)*Math.min(1,zr.t*8);if(music&&music.zip)music.zip(zr.t<1?Math.max(.05,sp*(1-land)):0);
  if(zr.t>=1&&zr.nx){/* 路過的站（東北山壁）：不落地、不停，鏡頭 0.7 秒從這條索尾滑到下一條索頭 */const q=zr.nx,ey=zr.eye,rl=zr.roll,to0=zr.to,v1=.9*.86*c.len/zr.dur;zr=null;zipGo({c:q.c.i,end:q.end});if(zr){zr.p0.set(nav.x,ey,nav.z);zr.eye=ey;zr.roll0=rl;zr.roll=rl;zr.vin=.9;
   {const P2=q.c.curve.getPoint(q.end?.93:.07);P2.y-=hang;const M=zr.p0.clone().add(P2).multiplyScalar(.5),T=to0.top.clone();T.y-=hang;const C=M.clone().sub(T);C.y=0;C.setLength(2.2).add(M);C.y-=.5;/* 弧線往塔的外側推開、略低：鏡頭離塔頂的滑輪環和燈 3 公尺以上，不會貼著擦過去 */const L=(zr.p0.distanceTo(C)+C.distanceTo(P2)+zr.p0.distanceTo(P2))/2,v2=.9*.86*q.c.len/zr.dur;zr.d0=Math.max(.5,Math.min(.8,L/((v1+v2)/2)));zr.bz=C;zr.s0=v1*zr.d0/L;zr.s1=v2*zr.d0/L;}nav.alt=Math.max(0,ey-4.2);nav.y=ey;return;}zr={c,to:to0,t:1,eye:ey,nx:null};/* 接不上（極少見）：照舊落在這一站 */}
  if(zr.t>=1){const s=zr.to;nav.x=s.sx;nav.z=s.sz;if(s.g){nav.alt=0;perch=null;}else perch={x:s.sx,z:s.sz,y:s.eye};chain=null;zr=null;mNavLbl();if(music){music.zip&&music.zip(0);music.clank&&music.clank();}syncLook();return;}}
 nav.alt=Math.max(0,zr.eye-4.2);nav.y=zr.eye;}
function zipCam(){const y=zr?zr.eye:perch?perch.y:null;if(y===null)return;nav.y=y;camera.position.set(nav.x,y,nav.z);camera.rotation.set(nav.pitch,nav.yaw,zr?zr.roll:0,'YXZ');}
// ---- 洞府燈陣：殿前地面的陣圖是開關。走近才下載燈效程式（party.js）和布線程式（ledfield.js）；燈位照地形現場算，不讀燈位檔 ----
const PARTY={x:0,z:-3,b:0};let party=null,partyP=null,partyHint=false;
{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.translate(256,256);x.strokeStyle='#fff';x.lineCap='round';const ring=(r,w)=>{x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,6.2832);x.stroke();};ring(240,5);ring(224,1.5);ring(120,3);ring(40,2);
 x.lineWidth=3;for(let k=0;k<2;k++){x.beginPath();for(let i=0;i<=4;i++){const a=i/4*6.2832+k*.7854;x[i?'lineTo':'moveTo'](Math.cos(a)*224,Math.sin(a)*224);}x.stroke();}for(let i=0;i<16;i++){const a=i/16*6.2832;x.beginPath();x.moveTo(Math.cos(a)*120,Math.sin(a)*120);x.lineTo(Math.cos(a+.2)*170,Math.sin(a+.2)*170);x.lineTo(Math.cos(a)*224,Math.sin(a)*224);x.stroke();}
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const gy=W.H(PARTY.x,PARTY.z);
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(7.6,7.6),new THREE.MeshBasicMaterial({map:tx,color:0x8a6cff,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));gl.rotation.x=-Math.PI/2;gl.position.set(PARTY.x,gy+.09,PARTY.z);scene.add(gl);PARTY.glyph=gl;
 // 光柱＋往上飄的光點：從出生點就看得到這一圈可以互動
 const bu={t:{value:0},k:{value:1}},beam=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.7,16,40,1,true),new THREE.ShaderMaterial({uniforms:bu,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t,k;void main(){float s=.55+.45*sin(v.x*75.4+t*.6)*sin(v.x*31.4-t*.9);float a=pow(1.-v.y,1.6)*(.4+.3*s)*k*(.8+.2*sin(t*1.6));gl_FragColor=vec4(vec3(.55,.42,1.)*a,a);}'}));beam.position.set(PARTY.x,gy+8,PARTY.z);scene.add(beam);PARTY.beam=bu;
 const MN=70,mp=new Float32Array(MN*3),ms=[];for(let i=0;i<MN;i++){const a=Math.random()*6.2832,r=1+Math.random()*2.6;ms.push([Math.cos(a)*r,Math.sin(a)*r,Math.random()*14,.6+Math.random()*1.2]);}
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));const motes=new THREE.Points(mg,new THREE.PointsMaterial({color:0xc4b4ff,size:.6,map:glowTex,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));motes.position.set(PARTY.x,gy,PARTY.z);motes.frustumCulled=false;scene.add(motes);
 PARTY.motes=(dt)=>{for(let i=0;i<MN;i++){const m=ms[i];m[2]=(m[2]+dt*m[3])%14;mp[i*3]=m[0];mp[i*3+1]=m[2];mp[i*3+2]=m[1];}mg.attributes.position.needsUpdate=true;};
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(4,4,1.4,24),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit.position.set(PARTY.x,gy+.5,PARTY.z);hit.userData.id='party';scene.add(hit);hot.push(hit);PARTY.y=gy;
 const hit2=new THREE.Mesh(new THREE.CylinderGeometry(3.3,3.8,16,20,1,true),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit2.position.set(PARTY.x,gy+8,PARTY.z);hit2.userData={id:'party',soft:true};scene.add(hit2);hot.push(hit2);}   /* 光柱：點得到，但後面有法寶時讓給法寶 */
const partySound={kick(){if(!ac||!soundOn||ear.on)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.setValueAtTime(150,n);o.frequency.exponentialRampToValueAtTime(44,n+.12);g.gain.setValueAtTime(.5,n);g.gain.exponentialRampToValueAtTime(.001,n+.32);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+.34);},
 noise(d,v,f){if(!ac||!soundOn||ear.on)return;const n=ac.currentTime,b=ac.createBuffer(1,Math.floor(ac.sampleRate*d),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,2);const s=ac.createBufferSource(),g=ac.createGain(),h=ac.createBiquadFilter();h.type='highpass';h.frequency.value=f;s.buffer=b;g.gain.value=v;s.connect(h).connect(g).connect(ac.destination);s.start(n);},
 snare(){this.noise(.14,.16,1800);},hat(){this.noise(.04,.07,7000);}};
const FIELD={c:{x:0,z:2},towers:[],beams:[],lights:[],gl:new THREE.Color(0,0,0),lum:0,bolt:0,cam:null};
function loadParty(){return partyP||(partyP=Promise.all([import('./party.js'),import('./ledfield.js')]).then(([m,lf])=>{
  const leds=lf.buildLedField({H:W.H,center:FIELD.c,groundY:0,mobile:LITE,skip:[[236,304],[328,18]]});party=m.createParty({scene,glowTex,center:FIELD.c,groundY:0,mobile,leds,sound:null});FIELD.towers=leds.towers;{const a=[],S=leds.scale;for(let i=0;i<leds.n;i+=5)a.push(leds.p[i*3]*S+FIELD.c.x,leds.p[i*3+1]*S,-leds.p[i*3+2]*S+FIELD.c.z);FIELD.strips=[a];}
  /* 里子 12/26：「讓它們消失反正虛擬世界是不用懸掛點的」→ 燈塔的桿子和塔頂之間的黑鋼索都不畫了（碰撞、滑過去的小字一起拿掉）；燈條浮在原位，光束照舊從原本塔頂的位置打出來 */
  {const G=new THREE.Group(),pm=new THREE.MeshStandardMaterial({color:0x1b2028,metalness:.85,roughness:.45}),im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.3,1,6),pm,leds.towers.length),o=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3();
   FIELD.im=null;if(0)leds.towers.forEach((tw,i)=>{d.set(tw.top[0]-tw.x,tw.top[1]-tw.g,tw.top[2]-tw.z);const L=d.length();o.position.set((tw.x+tw.top[0])/2,(tw.g+tw.top[1])/2,(tw.z+tw.top[2])/2);o.quaternion.setFromUnitVectors(up,d.normalize());o.scale.set(1,L,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);});
   const cp=[];for(const ln of leds.cables)for(let i=0;i<ln.length-1;i++)cp.push(...ln[i],...ln[i+1]);const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));
   // 塔頂的探照光束（四道，跟著燈陣的顏色、慢慢掃）
   const bg=new THREE.CylinderGeometry(7,.4,110,14,1,true);bg.translate(0,55,0);for(const ti of [0,3,6,8]){const tw=leds.towers[ti%leds.towers.length],u={c:{value:new THREE.Color(0,0,0)},k:{value:0},m:{value:SHOWX?1:0}},bm=new THREE.Mesh(bg,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,
      vertexShader:'varying vec2 v;varying vec3 vN,vV;void main(){v=uv;vN=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',fragmentShader:'varying vec2 v;varying vec3 vN,vV;uniform vec3 c;uniform float k,m;void main(){float f=abs(dot(normalize(vN),normalize(vV)));float a=mix(pow(v.y,1.5)*.5,pow(1.-v.y,1.2)*(.15+.85*f*f)*.95,m)*k;gl_FragColor=vec4(c*a,a);}'}));bm.frustumCulled=false;bm.visible=false;
      /* 新版：光束從山脊塔頂往下斜打進谷地，靠塔那頭最亮、越遠越淡，從側面看是一道實心的光柱；舊版是朝天、越高越亮，在谷地裡幾乎看不到 */
      const pv=new THREE.Group();pv.position.set(tw.top[0],tw.top[1],tw.top[2]);if(SHOWX){pv.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(FIELD.c.x-tw.top[0],9-tw.top[1],FIELD.c.z-tw.top[2]).normalize());   /* 塔頂在 40–60 公尺高的山脊上：往下打向場中央上空，人在谷地裡抬頭就看得到 */}pv.add(bm);G.add(pv);FIELD.beams.push({bm,u,ph:ti*1.7});}
   // 鋰烯殿前的染色燈（三盞，顏色跟著燈陣走）
   for(const [x,y,z] of [[0,16,W.PALACE_Z+17],[-17,11,W.PALACE_Z+9],[17,11,W.PALACE_Z+9]]){const pl=takeLight(0xffffff,70,1.6);pl.position.set(x,y,z);G.add(pl);FIELD.lights.push(pl);}scene.add(G);}
  buildDesk();return party;}).catch(e=>{partyP=null;console.error('party',e);return null;}));}
const SHOWX=QS.get('show')!=='0';   /* 派對燈光新版（跟著音樂明暗、多色輪替）預設開（里子 12/25 同意）；?show=0 切回舊版備用 */globalThis.__SHOWX=SHOWX;
const HEMI0=new THREE.Color(0x5f7fb8),tc0=new THREE.Color(),SHOW={idle:[.55,.42,1],s:{tint:[1,1,1],gain:1,mix:.8},fog0:new THREE.Color(FOG),pal:[[.85,.93,1],[.1,.9,1],[1,.16,.72],[1,.62,.16]],ci:0,last:-1};
// 天空、殿、地面跟著燈陣染色；開陣時鏡頭先拉到高處看整圈長出來
function fieldStep(dt,t){if(!!FIELD.cam!==FIELD.fc){FIELD.fc=!!FIELD.cam;document.body.classList.toggle('fcam',FIELD.fc);}   /* 開陣俯瞰那幾秒把高空名牌藏起來，看整圈燈長出來 */
 const on=party&&party.k>.002,calm=RMOTION||$('deskCalm').checked,g=on?party.glow:[0,0,0],k=on?party.k:0,rate=Math.min(1,dt*(calm?.6:7));
 if(!SHOWX){
 const mx=Math.max(g[0],g[1],g[2],1e-4),sat=Math.min(1,mx*3);tc0.setRGB(g[0]/mx*sat,g[1]/mx*sat,g[2]/mx*sat);FIELD.gl.lerp(tc0,rate);FIELD.lum+=(Math.min(1,mx*2.2)*k-FIELD.lum)*rate;
 const bt=on?(calm?Math.min(.25,party.bolt*.25):party.bolt):0;FIELD.bolt+=(bt-FIELD.bolt)*Math.min(1,dt*(calm?1:30));const dp=on&&party.dropAge<1.2&&!calm?Math.exp(-party.dropAge*3):0;
 sky.u.glow.value.set(FIELD.gl.r,FIELD.gl.g,FIELD.gl.b).multiplyScalar(FIELD.lum*(.55+.9*dp));sky.u.bolt.value=FIELD.bolt;
 hemi.color.copy(HEMI0).lerp(FIELD.gl,Math.min(.6,FIELD.lum*.7));hemi.intensity=.55+FIELD.lum*.45+FIELD.bolt*.5;
 for(const pl of FIELD.lights){pl.color.copy(FIELD.gl);pl.intensity=FIELD.lum*520+FIELD.bolt*900;}
 for(const b of FIELD.beams){b.bm.visible=k>.02;if(!b.bm.visible)continue;b.u.c.value.copy(FIELD.gl);b.u.k.value=k*(.25+.5*FIELD.lum+.6*FIELD.bolt);const sp=calm?.12:.3;b.bm.rotation.set(.35*Math.sin(t*sp+b.ph),0,.35*Math.cos(t*sp*.8+b.ph*1.3));}
 }else{
 /* 場景的燈跟著音樂走（里子 12/25：要有明有暗，不能一直紫底）。
    亮度：樂段定上限（休息段幾乎全黑，drop 最亮），每一下大鼓打亮、拍子之間掉暗；drop 進來的前兩秒加頻閃（每秒 3 次，減少動態時不閃）。
    顏色：冷白、青、洋紅、琥珀輪替，每 8 拍換一組（休息段 16 拍），drop 後四小節每拍換；都落在拍點上。
    休息段只留兩道光束慢慢掃；手機省電檔只做明暗，不開光束。燈還是原本那幾盞，沒有加。 */
 const dv=on&&DO.on,kind=on?party.kind:'idle',bf=dv?DO.beatf:on?party.beatf:0,kick=on?party.kickE:0,S=({idle:.3,rest:.05,verse:.5,build:.6,peak:.85,drop:.75})[kind]??.5,da=dv?DO.dropAge:on?party.dropAge:99,fast=on&&!dv&&!calm&&da>=0&&da<7.5;
 {const step=fast?1:kind==='rest'?16:8,idx=dv?3e4+DO.col:kind==='idle'?2e4+Math.floor(t/8):Math.floor(bf/step)+(fast?1e4:0);if(idx!==SHOW.last){SHOW.last=idx;SHOW.ci=(SHOW.ci+1)%SHOW.pal.length;}}
 const idle=kind==='idle',pc=SHOW.pal[SHOW.ci];tc0.setRGB(pc[0],pc[1],pc[2]);   /* 待機（還沒進樂段）沒有鼓點：很暗、慢慢呼吸，8 秒一個循環，最暗的時候換下一個顏色（里子：不能一直紫底） */if(dv&&!calm){const w=DO.blind;FIELD.gl.setRGB(tc0.r+(1-tc0.r)*w,tc0.g+(1-tc0.g)*w,tc0.b+(1-tc0.b)*w);}else FIELD.gl.lerp(tc0,Math.min(1,dt*(calm||idle?.8:fast?30:9)));
 let L=idle?.22*(.12+.88*(.5-.5*Math.cos(t*.7854))):calm?S*.55:S*(.1+.9*Math.pow(kick,1.2));if(fast&&da<2)L=Math.max(L*.3,(da*3)%1<.5?.8:.12);
 /* 有音樂在帶：底光很低，大鼓直接打亮（0 毫秒）、約 120 毫秒暗掉，不再過一層平滑；蓄力一路往上推；drop 先一拍全白 */
 if(dv&&!calm){L=Math.max(.05+.09*DO.I+(.3+.65*DO.I)*DO.flash,DO.build*(.18+.4*DO.build)*(.75+.25*DO.snare),DO.blind);if(DO.part==='rest')L=Math.min(L,.3+.3*DO.flash);FIELD.lum=Math.min(1,L)*k;}else FIELD.lum+=(L*k-FIELD.lum)*Math.min(1,dt*(idle?3:calm?.6:L*k>FIELD.lum?40:9));
 const bt=on?(calm?Math.min(.25,party.bolt*.25):party.bolt):0;FIELD.bolt+=(bt-FIELD.bolt)*Math.min(1,dt*(calm?1:30));const dp=on&&da<1.2&&!calm?Math.exp(-da*3):0;
 sky.u.glow.value.set(FIELD.gl.r,FIELD.gl.g,FIELD.gl.b).multiplyScalar(FIELD.lum*(.5+.9*dp));sky.u.bolt.value=FIELD.bolt;
 hemi.color.copy(HEMI0).lerp(FIELD.gl,Math.min(.75,FIELD.lum));hemi.intensity=.55*(1-.85*k)+FIELD.lum*.8+FIELD.bolt*.5;moon.intensity=.7*(1-.6*k);
 for(const pl of FIELD.lights){pl.color.copy(FIELD.gl);pl.intensity=FIELD.lum*420+FIELD.bolt*500;}
 if(party){SHOW.s.tint[0]=FIELD.gl.r;SHOW.s.tint[1]=FIELD.gl.g;SHOW.s.tint[2]=FIELD.gl.b;SHOW.s.gain=on?Math.max(fast&&da<2?.6:0,idle?FIELD.lum/Math.max(k,.01)*2.2:.05+.95*Math.min(1,FIELD.lum/Math.max(k,.01))):1;   /* drop 開頭兩秒燈條不跟著頻閃暗到底，雷擊那一下才夠亮 */party.setShow(on?SHOW.s:null);}
 if(!SHOW.cl){SHOW.cl=[];scene.traverse(o=>{const u=o.material&&o.material.uniforms;if(u&&u.br&&u.cut&&u.sp)SHOW.cl.push({u,b:u.k.value});});}for(const c of SHOW.cl)c.u.k.value=c.b*(1-k+k*(.07+.9*FIELD.lum));   /* 殿後面那幾層雲：原本一直亮著灰藍色，開陣後跟著明暗走 */
 scene.fog.color.copy(SHOW.fog0).multiplyScalar(1-.93*k).add(tc0.copy(FIELD.gl).multiplyScalar(FIELD.lum*.16));scene.background.copy(scene.fog.color);
 {const mult=calm?.12:({rest:.2,verse:.75,build:1,peak:1.5,drop:2})[kind]??.5,ph0=on?bf*.7854*mult:t*.3,nb=FIELD.beams.length;
  FIELD.beams.forEach((b,i)=>{const solo=kind==='rest'&&!(i===0||i===(nb>>1));b.bm.visible=k>.02&&!LITE&&!solo;if(!b.bm.visible)return;b.u.c.value.copy(FIELD.gl);b.u.k.value=k*(kind==='rest'?.45:kind==='idle'?.3*FIELD.lum/.22:.15+.5*FIELD.lum+.15*FIELD.bolt);
   b.bm.rotation.set(.28*Math.sin(ph0+b.ph),0,.28*Math.cos(ph0*.75+b.ph*1.3));});}
 }
 if(FIELD.cam){const c=FIELD.cam;c.t+=dt;const e=x=>x*x*(3-2*x),u=c.t<1.6?e(c.t/1.6):c.t<4.4?1:Math.max(0,1-e((c.t-4.4)/1.8)),m=(a,b)=>a+(b-a)*u;nav.x=m(c.x,0);nav.z=m(c.z,30);nav.alt=m(c.alt,40);look.yaw=nav.yaw=m(c.yaw,c.yawT);look.pitch=nav.pitch=m(c.pitch,-.5);if(c.t>6.2)FIELD.cam=null;}}
function buildDesk(){const H=$('deskHits');party.HITS.forEach((nm,i)=>{const b=document.createElement('button');b.innerHTML=nm+'<small>'+(i+1)+'</small>';const dn=e=>{e.preventDefault();b.classList.add('dn');party.hit(i,true);try{b.setPointerCapture(e.pointerId);}catch(_){}},up=()=>{if(b.classList.contains('dn')){b.classList.remove('dn');party.hit(i,false);}};b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);H.appendChild(b);});PARTY.btn=[...H.children];
 for(const [id,k] of [['dkBright','bright'],['dkDens','dens'],['dkSpeed','speed']]){const el=$(id);el.addEventListener('input',()=>party.set(k,el.value));el.addEventListener('change',()=>el.blur());}
 ['linear-gradient(90deg,#db0a1f,#6b52ff)','linear-gradient(90deg,#0d8cff,#4dfff2)','linear-gradient(90deg,#ff8c0d,#ffd94d)','linear-gradient(90deg,#59ff0d,#0dff80)'].forEach((bg,i)=>{const b=document.createElement('button');b.style.background=bg;b.title='配色 '+(i+1);b.onclick=()=>party.set('pal',i);$('deskPal').appendChild(b);});
 $('deskAuto').onclick=()=>{party.set('auto',!party.st.auto);};$('deskCalm').onchange=e=>{party.set('calm',e.target.checked);e.target.blur();};$('deskClose').onclick=()=>toggleParty();$('deskSong').onclick=()=>cast.playRandom();const fold=$('deskFold');fold.onclick=()=>{const f=$('desk').classList.toggle('fold');fold.textContent=f?'展開':'收合';};if(matchMedia('(max-width:760px)').matches){$('desk').classList.add('fold');fold.textContent='展開';}}
async function toggleParty(){if(!(party&&party.on)){const why=curWorld()==='out'?'回洞府才能開陣':sealOn?'先破開結界，才能開陣':inMode==='inspect'?'先按 Esc 收起法寶，再按 F 開陣':inMode!=='explore'?'現在不能開陣，回到洞府裡再按 F':'';if(why){ui.hint(why);return false;}}
 if(!party)ui.hint('陣法載入中…');const p=await loadParty();if(!p){ui.hint('陣法載入失敗，請重新整理再試');return false;}const on=p.toggle();$('partyBtn').textContent=(on?'收陣':'開陣')+KY('F');$('desk').classList.toggle('on',on);if(on){partyHint=false;ui.hint('F 收陣・1–8 打點');glide=null;if(inMode==='explore'&&!RMOTION&&!$('deskCalm').checked)FIELD.cam={t:0,x:nav.x,z:nav.z,alt:nav.alt,yaw:nav.yaw,pitch:nav.pitch,yawT:Math.round(nav.yaw/6.2832)*6.2832};}else{FIELD.cam=null;ui.hint('');}return on;}   /* 開陣：鏡頭拉到高處俯瞰整圈長出來，再回原地；拖曳、按鍵、滾輪就中斷 */
$('partyBtn').onclick=e=>{e.currentTarget.blur();toggleParty();};
// ---- 用麥克風聽：大鋰烯玉簡和控燈台各一顆鈕，共用同一個來源（ear.js）。只在裝置上分析，不錄音不上傳 ----
const ear=createEar(),RMOTION=matchMedia('(prefers-reduced-motion: reduce)').matches;let earB=0,earO=ear.out;
const earMsg=t=>document.querySelectorAll('.earMsg').forEach(el=>el.textContent=t);
ear.onChange=()=>{const mic=ear.out.kind==='mic';document.querySelectorAll('.earBtn').forEach(b=>b.textContent=mic?'停止收音':'用麥克風聽');document.querySelectorAll('.earBox').forEach(b=>b.classList.toggle('on',mic));if(!mic)earMsg('');};
async function toggleEar(){if(ear.out.kind==='mic'){ear.stop();return;}earMsg('等你允許麥克風…');const r=await ear.mic();earMsg(r.msg);}
document.querySelectorAll('.earBtn').forEach(b=>b.onclick=()=>{b.blur();toggleEar();});
document.querySelectorAll('.earSens input').forEach(el=>{el.addEventListener('input',()=>{ear.sens=el.value;document.querySelectorAll('.earSens input').forEach(o=>{if(o!==el)o.value=el.value;});});el.addEventListener('change',()=>el.blur());});
// ---- 燈跟著哪個聲音（director.js）：麥克風 → 放送清單的歌（有燈光譜就照譜，沒有就即時聽）→ 開陣自己的曲子。SoundCloud 在外部播放器裡，網頁拿不到它的聲音，燈照內建節奏 ----
const DIR=createDirector(),DO=DIR.o,PT={want:false,on:false,shows:{},src:null};
const showSrc=(id,show,pos,playing,lat)=>PT.shows[id]||(PT.shows[id]={kind:'show',id,show,pos,playing,lat});
// 錄影時聲音是在網頁裡面直接錄的，沒有喇叭的延遲，燈就不用等
const outLat=()=>REC?0:Math.min(.6,music.lat());
function dirStep(dt,now){const m=party&&party.on,mic=ear.out.kind==='mic',cur=cast.current(),loc=cast.playing()&&cast.local;let s=null;
 if(mic)s=ear.live;else if(loc){const id='ny'+String(cur.file||'').slice(0,2),k='song:'+id,au=cast._au;if(!(k in PT.shows)){PT.shows[k]=null;loadShow(id).then(j=>{if(j)showSrc('song:'+id,j,()=>cast._au?cast._au.currentTime:null,()=>!!cast._au&&!cast._au.paused,outLat);else delete PT.shows[k];}).catch(()=>{});}
   const q=PT.shows[k];s=q&&au&&(!isFinite(au.duration)||Math.abs(au.duration-q.show.dur)<.6)?q:ear.on?ear.live:null;/* 歌換過版本、長度對不上：譜不能用，改即時聽 */}
 else if(m&&PT.on&&music.trk&&music.ac&&music.ac.state==='running')s=PT.shows.party||null;   /* 瀏覽器還沒准出聲的時候曲子不會前進，燈先照內建節奏 */
 // 開陣的曲子：沒有別的歌在放、也沒開麥克風的時候才播
 const want=!!m&&!mic&&!cast.active()&&QS.get('psong')!=='0';if(want!==PT.want){PT.want=want;if(want){PT.on=false;Promise.all([loadShow('party'),music.track('audio/party.ogg')]).then(([j,k])=>{if(!k)return;if(!PT.want){music.stopTrack();return;}PT.on=true;if(j)showSrc('party',j,()=>music.trk?music.trk.time():null,()=>true,outLat);}).catch(e=>console.warn('party song',e));}else{PT.on=false;music.stopTrack();}}
 if(PT.mute!==!bgmWant){PT.mute=!bgmWant;music.trackMute(PT.mute);}
 DIR.use(s);return DIR.update(dt,now);}
const NAMES={party:['派對陣法','開陣・內含閃光效果'],palace:['鋰烯殿','LITHIUM SOUNDSYSTEM · 進入'],workshop:['煉器坊','走進煉器坊・看小型作品'],site:['終端機','進入 LILICOCO 鋰鋰釦釦'],sign:['LILICOCO','進入 鋰鋰釦釦官網'],talisman:['傳音符',(REC?'':'聯絡里子・')+'預約・租借・詢價'],realm:['劍境','走進劍境・看大劍和兵器']};
// 看不到的東西不能點：滑鼠射線到目標之前，先碰到山、煉器坊的牆和屋頂、鋰烯殿、樹，就不算
let TOKR=null;const tvW=new THREE.Vector3();const OCC=[tree,palace],WSBOX=[[-5.9,0,-4.4,5.9,5.75,4.3],[-HALL.x-.3,0,HALL.z1-.4,HALL.x+.3,HALL.h+1.5,HALL.z0+.4]],bo=new THREE.Vector3(),be=new THREE.Vector3(),wsInvP=new THREE.Matrix4();
function segBox(o,e,b){let t0=0,t1=1;for(const [k,lo,hi] of [['x',b[0],b[3]],['y',b[1],b[4]],['z',b[2],b[5]]]){const d=e[k]-o[k];if(Math.abs(d)<1e-6){if(o[k]<lo||o[k]>hi)return false;continue;}let a=(lo-o[k])/d,c=(hi-o[k])/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return false;}return t0<.97;}
function blocked(h,slack,roof,wall){const o=ray.ray.origin,d=ray.ray.direction,D=Math.max(0,h.distance-slack);if(D<1)return false;
 for(let i=1;i<=30;i++){const s=D*i/30,x=o.x+d.x*s,z=o.z+d.z*s;if(roof)break;/* 屋頂上的法寶不比公式算的山高（煉器坊一帶的地形是另外挖平的，公式不準）；有沒有被擋交給下面的煉器坊外牆和樹、殿去判斷 *//* 屋頂上的法寶：大廠房範圍的地形是挖掉的，公式算出來的山高不準，這段不算 */if(!onFloor(x,z)&&W.H(x,z)>o.y+d.y*s+.6)return 1;}
 if(!isInside()&&!wall){wsInvP.copy(ws.matrixWorld).invert();bo.copy(o).applyMatrix4(wsInvP);be.copy(o).addScaledVector(d,D).applyMatrix4(wsInvP);for(const b of WSBOX)if(segBox(bo,be,b))return 2;}
 const far=ray.far;ray.far=D;const x=ray.intersectObjects(OCC,true).some(q=>q.object.visible&&q.object.material&&q.object.material.visible!==false&&!q.object.isPoints&&!(q.object.material.transparent&&q.object.material.depthWrite===false));ray.far=far;return x?3:0;}   /* 回傳 1 山、2 煉器坊、3 樹或殿、0 沒被擋 */
const pkV=new THREE.Vector3(),pkB=new THREE.Box3();
function pickAt(nx,ny){mv.set(nx,ny);ray.setFromCamera(mv,camera);const inside=isInside();
 const r=ray.intersectObjects(hot,false).filter(h=>{const u=h.object.userData;if(u.id==='workshop')return !inside;if(u.id==='site')return inside;if(u.id==='sign')return !inside;if(u.id==='relic'){const it=relics.list[u.idx].it;if(it.small||it.hall)return inside;if(it.wall){const n=tvW.set(0,0,1).transformDirection(ws.matrixWorld),g=relics.list[u.idx].g.position;if((camera.position.x-g.x)*n.x+(camera.position.z-g.z)*n.z<1.5)return false;}/* 嵌在立面上的：要在立面正面那一側才點得到 */return !inside&&h.distance<it.size*1.2+26+nav.alt*2+(it.roof?30:0)&&!blocked(h,Math.max(1.5,it.size*.5),it.roof,it.wall);}if(inside)return false;   /* 在煉器坊裡只能點室內的東西 */
  if(u.id==='party'||u.id==='egg')return !blocked(h,1.5);return true;});
 /* 點擊誤判（里子 12/25：「滑鼠點擊物件都會點到旁邊不相干的物件」）：法寶的點擊範圍是一根隱形的圓柱，比模型胖，會蓋到旁邊的東西，以前誰的圓柱近就算誰。
    現在：滑鼠真的壓在某件法寶的模型上時，就以模型為準（距離用模型上那一點），其他只是「圓柱蓋到」的法寶都不算；
    滑鼠沒有壓在任何一件的模型上（點在細長法寶的空隙、或還沒顯形的）才照舊用圓柱。煉器坊室內的小件、嵌牆的照舊。 */
 {let solid=false;for(const h of r){const u=h.object.userData;if(u.id!=='relic')continue;const q=relics.list[u.idx],it=q.it;if(!q.model||it.small||it.hall||it.wall){h.keep=true;continue;}
   const x=ray.intersectObject(q.model,true).find(o=>o.object.visible);if(x){h.distance=x.distance;h.solid=true;solid=true;}}
  if(solid)for(let i=r.length-1;i>=0;i--){const h=r[i];if(h.object.userData.id==='relic'&&!h.solid&&!h.keep)r.splice(i,1);}
  else{/* 滑鼠沒壓在任何一件的模型上（例如點在環的洞裡、兩座塔中間），而且落在兩件以上的圓柱裡：看滑鼠在畫面上離哪一件的中心最近（照各自的大小比），不是看誰的圓柱近 */
   const ps=r.filter(h=>h.object.userData.id==='relic'&&!h.keep);if(ps.length>1){let best=null,bs=1e9;for(const h of ps){const q=relics.list[h.object.userData.idx];pkB.setFromObject(q.model).getCenter(pkV);const d3=pkV.distanceTo(camera.position);pkV.project(camera);const sc=Math.hypot((pkV.x-nx)*camera.aspect,pkV.y-ny)*d3/q.it.size;if(sc<bs){bs=sc;best=h;}}
    for(let i=r.length-1;i>=0;i--){const h=r[i];if(ps.includes(h)&&h!==best)r.splice(i,1);}best.one=true;}}}
 /* 懸停標錯（里子 12/25：鏡頭對著龍椅，卻標成旁邊的信標塔）：大件法寶的隱形圓柱比模型胖很多，滑鼠在模型旁邊的空地上也算它。現在沒壓在模型上的，滑鼠還要落在模型的外框（放大一點點）裡才算 */
 for(let i=r.length-1;i>=0;i--){const h=r[i],u=h.object.userData;if(u.id!=='relic'||h.solid||h.keep)continue;const q=relics.list[u.idx];if(!q.model)continue;pkB.setFromObject(q.model).expandByScalar(Math.max(.25,q.it.size*.05));if(!ray.ray.intersectsBox(pkB))r.splice(i,1);}
 r.sort((a,b)=>a.distance-b.distance);
 {const wq=r.findIndex(h=>h.object.userData.id==='relic'&&relics.list[h.object.userData.idx].it.wall);if(wq>0&&r.slice(0,wq).every(h=>h.object.userData.id==='sign'||h.object.userData.id==='workshop')){const md=relics.list[r[wq].object.userData.idx].model,mh=md&&ray.intersectObject(md,true).find(o=>{for(let c=o.object;c;c=c.parent)if(!c.visible)return false;return true;});if((md?mh&&mh.distance:r[wq].distance)<r[0].distance+5/* 還沒顯形時用它的點擊範圍比。 模型要真的貼在招牌、門面後面才算它的；外府的托卡馬克在煉器坊正後方 8 公尺，從正門看會整個蓋住招牌，招牌就點不到了（12/27） */)return r[wq].object;}}   /* 嵌在煉器坊立面上的法寶（托卡馬克）跟招牌、煉器坊的點擊範圍前後重疊時，滑鼠壓在它上面就算它的 */
 if(r.length>1&&r[0].object.userData.soft){const q=r.find(h=>{if(h.object.userData.id!=='relic')return false;const md=relics.list[h.object.userData.idx].model;return !md||ray.intersectObject(md,true).length>0;});if(q)return q.object;}   /* 要真的壓在法寶的模型上才讓：只是落在它隱形的點擊範圍裡（例如殼行者剛好走到光柱後面）不算 */   /* 光柱後面有法寶（滑鼠壓在它的點擊範圍裡）就讓給法寶 */
 // 兩件法寶的點擊範圍前後重疊時（例如仿星器浮在座艙正上方），看滑鼠實際壓在哪一件的模型上，不是看誰的隱形範圍比較近
 if(r.length>1&&r[0].object.userData.id==='relic'&&!r[0].one){const cs=r.filter(h=>h.object.userData.id==='relic'&&!relics.list[h.object.userData.idx].it.small);if(cs.length>1&&cs.every(h=>relics.list[h.object.userData.idx].model)){/* 有哪一件還沒顯形就不比模型，照點擊範圍誰近算誰（不然會跳過近的那件、選到後面已經載好的） */let best=null,bd=1e9;for(const h of cs){const m=relics.list[h.object.userData.idx].model;if(!m)continue;const x=ray.intersectObject(m,true)[0];if(x&&x.distance<bd){bd=x.distance;best=h;}}if(best)return best.object;const bx=new THREE.Box3(),tv=new THREE.Vector3();for(const h of cs){const m=relics.list[h.object.userData.idx].model;if(m&&ray.ray.intersectBox(bx.setFromObject(m),tv))return h.object;}}}
 if(r.length&&r[0].object.userData.id==='workshop'){const s=r.find(h=>h.object.userData.id==='sign');if(s)return s.object;}
 return r.length?r[0].object:null;}
/* 燈陣的燈塔、鋼索、燈條是舞台器材，不能點：滑鼠滑過去顯示一行小字，免得以為是壞掉的法寶 */
function gearTip(e,free){const el=$('gear');let on=false;if(free&&FIELD.im&&party&&party.k>.05&&inMode==='explore'){mv.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(mv,camera);const h=ray.intersectObject(FIELD.im,false)[0];if(h&&h.distance<70)on=true;
  else{/* 燈條：看滑鼠在螢幕上離哪一條燈最近（每條取頭尾和中點） */const S=FIELD.strips||[];for(let i=0;i<S.length&&!on;i++){const s=S[i];for(let j=0;j<s.length;j+=3){pvG.set(s[j],s[j+1],s[j+2]);const d3=pvG.distanceTo(camera.position);if(d3>45)continue;pvG.project(camera);if(pvG.z<1&&Math.hypot((pvG.x*.5+.5)*innerWidth-e.clientX,(-pvG.y*.5+.5)*innerHeight-e.clientY)<Math.max(14,260/d3)){on=true;break;}}}}}
 if(on){el.style.transform='translate('+Math.min(innerWidth-170,e.clientX+16)+'px,'+(e.clientY+18)+'px)';}el.classList.toggle('on',on);}
const pvG=new THREE.Vector3();
const pickHot=e=>{const b=cv.getBoundingClientRect();return pickAt((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1);};   /* 照畫布實際的位置和大小換算，視窗縮放或畫布不是滿版時也對得準 */
const label=$('label'),joyEl=$('joy'),PMAX=1.396;let hover=null,hvx=0,hvy=0;
{const B=document.body,desk=$('desk'),slip=$('slip'),cb=$('castBar'),bs=$('bSnd'),sync=()=>{const d=desk.classList.contains('on'),i=slip.classList.contains('on');B.classList.toggle('deskOn',d);B.classList.toggle('insOn',i);B.classList.toggle('castOn',cb.classList.contains('on'));
   const hgt=i?slip.offsetHeight:d?desk.offsetHeight:44;B.style.setProperty('--dock',hgt+'px');{const ma=$('mAct');B.style.setProperty('--mact',((ma&&ma.offsetWidth)||0)+'px');}   /* 手機直放：底部提示字讓開右下那排按鈕 */bs.dataset.on=/關閉/.test(bs.textContent)?'1':'0';};
 const mo=new MutationObserver(sync);for(const el of [desk,slip,cb])mo.observe(el,{attributes:true,attributeFilter:['class']});mo.observe(bs,{childList:true,characterData:true,subtree:true});if(window.ResizeObserver){const ro=new ResizeObserver(sync);ro.observe(desk);ro.observe(slip);if($('mAct'))ro.observe($('mAct'));}sync();
 $('volIco').onclick=e=>{e.stopPropagation();$('volBox').classList.toggle('open');};$('slipMore').onclick=e=>{e.stopPropagation();const o=slip.classList.toggle('open');$('slipMore').textContent=o?'收起':'說明';};
 new MutationObserver(()=>{if(!slip.classList.contains('on')&&slip.classList.contains('open')){slip.classList.remove('open');$('slipMore').textContent='說明';}})   /* 要先確認真的有 open 才改：改同一個屬性會再觸發自己，變成無限迴圈 */.observe(slip,{attributes:true,attributeFilter:['class']});}
// 轉向：目標角度＋一點平滑
const look={vy:0,vp:0,inert:false,tt:0,yaw:nav.yaw,pitch:nav.pitch,ex:0,ey:0,over:false,last:null,mx:-1,my:-1};
const turn=(dx,dy,k)=>{look.yaw-=dx*k;look.pitch=Math.max(-PMAX,Math.min(PMAX,look.pitch-dy*k));};
const syncLook=()=>{look.yaw=nav.yaw;look.pitch=nav.pitch;};
const zoomBy=()=>{};
// ---- 滑鼠：平常只用來指和點，游標移動不轉頭。按住右鍵拖曳轉頭、按住中鍵拖曳平移、滾輪前進後退、左鍵單擊選取 ----
cv.addEventListener('contextmenu',e=>e.preventDefault());
let mdrag=null;const endM=()=>{if(!mdrag)return;mdrag=null;cv.style.cursor='default';if(document.pointerLockElement===cv)document.exitPointerLock();};
const stopEdge=()=>{endM();hover=null;};window.addEventListener('blur',endM);document.addEventListener('visibilitychange',endM);
cv.addEventListener('mousemove',e=>{if(mdrag)return;if(inMode!=='explore'||sealOn){hover=null;return;}const nh=pickHot(e);if(!nh&&hover&&label.style.opacity==='1'){const q=label.getBoundingClientRect();if(e.clientX>Math.min(q.left,hvx)-70&&e.clientX<Math.max(q.right,hvx)+70&&e.clientY>Math.min(q.top,hvy)-70&&e.clientY<Math.max(q.bottom,hvy)+70)return;}if(nh){hvx=e.clientX;hvy=e.clientY;}   /* 滑鼠正要移到名牌上：先不要收起來 */
 hover=nh;cv.style.cursor=hover?'pointer':'default';gearTip(e,!nh);});
cv.addEventListener('mouseleave',e=>{if(e.relatedTarget&&label.contains(e.relatedTarget))return;hover=null;});
label.addEventListener('mouseleave',e=>{if(e.relatedTarget!==cv)hover=null;});label.addEventListener('click',e=>{e.stopPropagation();if(hover&&inMode==='explore'&&!sealOn)act(hover.userData);});label.addEventListener('pointerdown',e=>e.stopPropagation());cv.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault();});
// ---- 觸控：左下按住的地方就是搖桿中心（移動）；其他地方單指拖曳轉頭、輕點選取；雙指撥開捏合是前進後退、雙指一起上下是升降 ----
const tch=new Map(),knob=joyEl.firstElementChild;let jid=null,jc=null;
const setJoy=(x,y)=>{const R=46,d=Math.hypot(x,y),k=d>R?R/d:1;x*=k;y*=k;knob.style.transform='translate('+x+'px,'+y+'px)';joy={x:x/R,y:y/R};};
const endJoy=()=>{jid=null;joy=null;knob.style.transform='';joyEl.classList.remove('on');};
cv.addEventListener('pointerdown',e=>{FIELD.cam=null;try{cv.setPointerCapture(e.pointerId);}catch(_){}
 if(e.pointerType==='mouse'){
  if(inMode==='inspect'){if(e.button!==1)relics.input.down(e);return;}if(sealOn)return;
  if(e.button===2||e.button===1){mdrag={b:e.button,x:e.clientX,y:e.clientY};hover=null;cv.style.cursor='none';if(e.button===2&&cv.requestPointerLock){try{const r=cv.requestPointerLock();r&&r.catch&&r.catch(()=>{});}catch(_){}}}
  else if(e.button===0)drag={x:e.clientX,y:e.clientY,moved:0,id:e.pointerId};return;}
 tch.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),moved:0});
 if(inMode==='inspect'){ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===2){const [p,q]=[...ptrs.values()];pinch=Math.hypot(p.x-q.x,p.y-q.y);g2={an:Math.atan2(q.y-p.y,q.x-p.x),mx:(p.x+q.x)/2,my:(p.y+q.y)/2};}relics.input.down(e);return;}
 if(sealOn)return;
 if(jid===null&&e.clientX<innerWidth*.45&&e.clientY>innerHeight*.4){jid=e.pointerId;jc=[e.clientX,e.clientY];joyEl.style.left=(e.clientX-58)+'px';joyEl.style.top=(e.clientY-58)+'px';joyEl.style.bottom='auto';joyEl.classList.add('on');setJoy(0,0);glide=null;}
 else{const L=[...tch].filter(([id])=>id!==jid).map(x=>x[1]);if(L.length===2){pinch=Math.hypot(L[0].x-L[1].x,L[0].y-L[1].y);g2={an:Math.atan2(L[1].y-L[0].y,L[1].x-L[0].x),mx:(L[0].x+L[1].x)/2,my:(L[0].y+L[1].y)/2};}else{pinch=0;g2=null;}}});   /* 第二指一放下就記住起始距離、角度、中點，第一下移動才不會留下殘餘速度 */
cv.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'){if(inMode==='inspect'){relics.input.move(e);return;}
  if(mdrag){const lk=document.pointerLockElement===cv,dx=lk?e.movementX:e.clientX-mdrag.x,dy=lk?e.movementY:e.clientY-mdrag.y;mdrag.x=e.clientX;mdrag.y=e.clientY;if(Math.abs(dx)>300||Math.abs(dy)>300)return;
   if(mdrag.b===2){turn(dx,dy,.0032);glide=null;}else{const k=.018*(1+nav.alt*.06),cy=Math.cos(nav.yaw),sy=Math.sin(nav.yaw);nav.x-=cy*dx*k;nav.z+=sy*dx*k;altSet(nav.alt+dy*k);glide=null;}}
  else if(drag){drag.moved+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}return;}
 const p=tch.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.moved+=Math.abs(dx)+Math.abs(dy);
 if(inMode==='inspect'){const q=ptrs.get(e.pointerId);if(q){q.x=e.clientX;q.y=e.clientY;}if(ptrs.size===2){const [m,n]=[...ptrs.values()],d=Math.hypot(m.x-n.x,m.y-n.y),an=Math.atan2(n.y-m.y,n.x-m.x),mx=(m.x+n.x)/2,my=(m.y+n.y)/2;relics.input.pinch(d/(pinch||d));if(pinch&&g2){let da=an-g2.an;if(da>Math.PI)da-=6.2832;if(da<-Math.PI)da+=6.2832;if(Math.abs(da)<.5)relics.input.twist(da);if(Math.abs(mx-g2.mx)<80&&Math.abs(my-g2.my)<80)relics.input.pan(mx-g2.mx,my-g2.my);}pinch=d;g2={an,mx,my};}else if(ptrs.size===1)relics.input.move(e);return;}
 if(e.pointerId===jid){setJoy(e.clientX-jc[0],e.clientY-jc[1]);return;}
 const L=[...tch].filter(([id])=>id!==jid).map(x=>x[1]);
 if(L.length===1){turn(dx,dy,.0046);if(p.moved>10)glide=null;/* 記下轉頭的速度，放開後帶一點慣性滑出去 */const now=performance.now(),ddt=Math.max(8,now-(look.tt||now-16))/1000;look.tt=now;look.vy=look.vy*.5-dx*.0046/ddt*.5;look.vp=0;look.inert=false;}
 else if(L.length===2){const d=Math.hypot(L[0].x-L[1].x,L[0].y-L[1].y),an=Math.atan2(L[1].y-L[0].y,L[1].x-L[0].x),mx=(L[0].x+L[1].x)/2,my=(L[0].y+L[1].y)/2;
  if(pinch&&g2){flyV=Math.max(-46,Math.min(46,flyV+(d-pinch)*.5));let da=an-g2.an;if(da>Math.PI)da-=6.2832;if(da<-Math.PI)da+=6.2832;if(Math.abs(da)<.5)look.yaw+=da;
   const k=.02*(1+nav.alt*.06),ddx=mx-g2.mx,ddy=my-g2.my,cy=Math.cos(nav.yaw),sy=Math.sin(nav.yaw);if(Math.abs(ddx)<80&&Math.abs(ddy)<80){walk(-cy*ddx*k,sy*ddx*k);altSet(nav.alt-ddy*k*1.6);}}
  pinch=d;g2={an,mx,my};glide=null;}});
let g2=null;for(const ev of ['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});   /* iOS Safari：不要讓瀏覽器自己縮放頁面 */
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.target===cv)e.preventDefault();},{passive:false});
cv.addEventListener('pointerup',e=>{
 if(e.pointerType==='mouse'){if(inMode==='inspect'){relics.input.up(e);return;}
  if(mdrag&&e.button===mdrag.b){endM();return;}
  if(drag&&e.button===0){if(drag.moved<7&&!sealOn){const o=pickHot(e);if(o)act(o.userData);}drag=null;}return;}
 const p=tch.get(e.pointerId);tch.delete(e.pointerId);const wasJoy=e.pointerId===jid;if(wasJoy)endJoy();   /* 搖桿那根手指放開：不管現在是什麼模式都先歸零。以前按著搖桿時進了細看，放開的事件被細看攔走，搖桿就一直卡在推著的方向（里子 12/25 用 12 mini 遇到） */
 if(inMode==='inspect'){ptrs.delete(e.pointerId);pinch=0;g2=null;if(!wasJoy)relics.input.up(e);return;}ptrs.delete(e.pointerId);
 if(wasJoy){}else if(tch.size===0&&p&&p.moved>10&&!RMOTION&&look.fast){look.inert=true;look.go=false;look.vy=Math.max(-2.5,Math.min(2.5,look.vy));look.vp=0;}pinch=0;g2=null;
 if(p&&p.moved<10&&performance.now()-p.t<250&&!sealOn){const o=pickHot(e);if(o)act(o.userData);}});
/* 保險：切出頁面、視窗失焦、系統手勢把觸控吃掉（收不到 pointerup）時，所有輸入強制歸零，不會卡在一個方向 */
function resetInput(){endJoy();tch.clear();ptrs.clear();pinch=0;g2=null;drag=null;look.inert=false;look.vy=look.vp=0;vel.x=vel.z=0;flyV=0;for(const k in keys)keys[k]=false;climbT=null;}
addEventListener('blur',resetInput);addEventListener('pagehide',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput();});
cv.addEventListener('lostpointercapture',e=>{if(e.pointerType==='mouse')return;setTimeout(()=>{if(e.pointerId===jid)endJoy();tch.delete(e.pointerId);ptrs.delete(e.pointerId);},60);});
let liveT=0;document.addEventListener('touchstart',e=>{liveT=e.touches.length;},{passive:true,capture:true});
for(const ev of ['touchend','touchcancel'])document.addEventListener(ev,e=>{liveT=e.touches.length;if(liveT===0)setTimeout(()=>{if(liveT===0&&(jid!==null||tch.size||ptrs.size)){/* 等的這 80 毫秒裡又有新的手指按下來就不清，免得把剛開始的搖桿清掉 */endJoy();tch.clear();ptrs.clear();pinch=0;g2=null;}},80);},{passive:true});   /* 螢幕上已經沒有手指了，卻還有沒結束的觸控紀錄：清掉 */
cv.addEventListener('pointercancel',e=>{tch.delete(e.pointerId);ptrs.delete(e.pointerId);if(e.pointerId===jid)endJoy();drag=null;pinch=0;endM();});
/* 滾輪（里子 12/25：「MAC滑行縮放太快好難操作」）。以前每個 wheel 事件不管大小都算一格，Mac 觸控板一次滑動會送幾十個事件，等於滾了幾十格。
   現在：先換算成像素、每個事件最多算 ±40 px；滑鼠滾輪（一格一格、每格 100 px 左右）照舊一個事件一格；觸控板照滑動的距離算（100 px 一格），捏合（ctrlKey）另外算；
   算出來的格數先放進 WH.q，每一格畫面吃掉一部分（平滑），不直接跳。靈敏度滑桿存在 localStorage（df_wheel）。 */
const WH={q:0,pad:0,sens:1};try{const v=parseFloat(localStorage.getItem('df_wheel'));if(isFinite(v))WH.sens=Math.min(2,Math.max(.3,v));}catch(e){}
function wheelNotch(e){let px=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);const now=performance.now(),pad=e.ctrlKey||(e.deltaMode===0&&(Math.abs(px)<50||px%1!==0||Math.abs(e.deltaX)>0));if(pad)WH.pad=now;
 if(!pad&&now-WH.pad>400)return Math.sign(px)*WH.sens;   /* 滑鼠滾輪：一個事件一格 */
 px=Math.max(-40,Math.min(40,px));return px/100*(e.ctrlKey?2.5:1)*WH.sens;}
/* 手機的「導覽」鈕：一按升到高空（去處名牌會浮出來，點名牌就飛過去），再按一次降回地面。鍵盤是空白鍵／C、滑鼠是滾輪，手機原本只能雙指一起往上推，不好發現 */
let climbT=null;function climbTick(dt){if(climbT===null)return;if(inMode!=='explore'||zr||joy||Math.abs(flyV)>2){climbT=null;mNavLbl();return;}nav.alt+=(climbT-nav.alt)*Math.min(1,dt*2.2);if(climbT>10){look.pitch+=(-.62-look.pitch)*Math.min(1,dt*2);}else look.pitch+=(.05-look.pitch)*Math.min(1,dt*2);if(Math.abs(climbT-nav.alt)<.4){climbT=null;mNavLbl();}}
function mNavLbl(){const b=$('mNav');if(b)b.textContent=(perch&&!zr&&!canFly)?'下來':nav.alt>12||(climbT!==null&&climbT>10)?'降落':'導覽';   /* 手機沒有 0 鍵：站在山壁站上時，這顆變成「下來」，按了滑回地面 */}
{for(const id of ['mReset','bReset']){const r=$(id);if(r)r.onclick=e=>{e.stopPropagation();r.blur();climbT=null;perch=null;resetView();mNavLbl();};}const a=$('mNav'),b=$('mHud');if(a)a.onclick=e=>{e.stopPropagation();a.blur();if(sealOn||inMode!=='explore')return;if(perch&&!zr&&!canFly){chain=null;climbT=null;perch=null;resetView();mNavLbl();return;}if(!canFly&&nav.alt<=12){flyDeny();ui.hint('想從高處看整個洞府？到索塔搭滑索上山壁');setTimeout(()=>{if(inMode==='explore')ui.hint('');},3500);return;}perch=null;glide=null;climbT=(nav.alt>12)?0:Math.min(36,FLYMAX);mNavLbl();};if(b)b.onclick=e=>{e.stopPropagation();b.blur();setHud(false);};
 if(matchMedia('(pointer:coarse)').matches){document.addEventListener('contextmenu',e=>e.preventDefault());}setInterval(mNavLbl,1000);}
/* 錄影模式的收尾鏡頭（按 0）：先把所有介面藏起來，鏡頭用 4 秒平滑拉遠、升高，停在洞府全景不動，給剪接疊片尾字卡。再按一次 0 回到原來的位置、介面回來 */
let outro=null;const ease3=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function outroGo(){if(!REC||sealOn)return;const H=document.documentElement;if(outro){const f=outro.from;nav.x=f.x;nav.z=f.z;nav.alt=f.alt;nav.yaw=look.yaw=f.yaw;nav.pitch=look.pitch=f.pitch;outro=null;H.classList.remove('recOut');return;}
 if(inMode==='inspect')relics.release();resetInput();perch=null;glide=null;FIELD.cam=null;let y=nav.yaw%6.2832;if(y>3.1416)y-=6.2832;if(y<-3.1416)y+=6.2832;nav.yaw=look.yaw=y;
 outro={t:0,from:{x:nav.x,z:nav.z,alt:nav.alt,yaw:y,pitch:nav.pitch},to:{x:0,z:29,alt:33,yaw:0,pitch:-.4}};H.classList.add('recOut');}
function outroTick(dt){if(!outro)return;if(inMode!=='explore'){return;}outro.t=Math.min(1,outro.t+dt/4);const k=ease3(outro.t),a=outro.from,b=outro.to;for(const q of ['x','z','alt','yaw','pitch'])nav[q]=a[q]+(b[q]-a[q])*k;look.yaw=nav.yaw;look.pitch=nav.pitch;vel.x=vel.z=0;flyV=0;look.inert=false;}
function wheelTick(dt){if(Math.abs(WH.q)<1e-3){WH.q=0;return;}const a=WH.q*(1-Math.exp(-dt*14));WH.q-=a;if(inMode==='inspect')relics.input.wheelN(a);else{flyV=Math.max(-46,Math.min(46,flyV-a*(7+nav.alt*.35)));glide=null;}}
cv.addEventListener('wheel',e=>{e.preventDefault();FIELD.cam=null;if(sealOn){breakSeal();return;}WH.q=Math.max(-6,Math.min(6,WH.q+wheelNotch(e)));},{passive:false});
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault();},{passive:false});   /* 觸控板捏合（wheel 加 ctrlKey）壓在按鈕或面板上時，不要讓瀏覽器把整個網頁放大 */
{const el=$('wh');if(el){el.value=Math.round(WH.sens*100);el.addEventListener('input',()=>{WH.sens=el.value/100;try{localStorage.setItem('df_wheel',String(WH.sens));}catch(e){}});el.addEventListener('change',()=>el.blur());}}
$('insBack').onclick=()=>relics.release();
// 第一次進場的操作提示：3 秒後自己關，點一下也關，之後不再出現
function showTip(){let seen=false;try{seen=localStorage.getItem('df_tip')==='1';}catch(e){}if(seen||(navigator.webdriver&&QS.get('tip')!=='1'))return;const el=$('tip');el.classList.add('on',matchMedia('(pointer:coarse)').matches?'touch':'mouse');const off=()=>{el.classList.remove('on');try{localStorage.setItem('df_tip','1');}catch(e){}};el.style.pointerEvents='none';addEventListener('pointerdown',off,{once:true,capture:true});/* 卡片不擋點擊：第一下就能點到法寶，同時把卡片收掉 */setTimeout(off,QS.get('tip')==='1'?60000:3000);}
const keys={};
// 鍵盤：綁在 window，用實體鍵位 e.code 判斷（中文輸入法開著時 e.key 會變成 Process）
const KN=e=>{const c=e.code||'';if(c.startsWith('Key'))return c.slice(3).toLowerCase();if(c.startsWith('Digit'))return c.slice(5);if(c==='Space')return ' ';if(c.startsWith('Shift'))return 'shift';if(c.startsWith('Arrow'))return c.toLowerCase();if(c==='Enter'||c==='NumpadEnter')return 'enter';if(c==='Escape')return 'escape';const k=e.key||'';return k==='Process'||k==='Unidentified'?'':k.toLowerCase();};
const KEYNAME={escape:'Escape',enter:'Enter',arrowleft:'ArrowLeft',arrowright:'ArrowRight'};
window.addEventListener('keydown',e=>{const k=KN(e);if(!k)return;const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;
 if(sealOn){if(k==='enter'||k===' ')breakSeal();return;}
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 if(REC&&k==='0'&&!e.repeat){outroGo();return;}if(!REC&&k==='0'&&!e.repeat){resetView();return;}if(outro)return;   /* 收尾鏡頭停住的時候其他按鍵都不理，免得畫面被動到 */
 if(k==='h'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){setHud(document.body.classList.contains('hudOff'));return;}
 if(k==='f'&&!e.repeat){toggleParty();return;}if('wasdc '.includes(k)||k.startsWith('arrow'))FIELD.cam=null;
 if(k==='escape'&&kiln&&kiln.on){kiln.cancel();return;}
 if(inMode==='inspect'){if(relics.input.key({key:KEYNAME[k]||k}))e.preventDefault();return;}
 if(k==='r'&&!e.repeat&&kiln&&kiln.near&&!kiln.on){kiln.start();return;}
 if(party&&party.on&&k>='1'&&k<='8'){if(!e.repeat){party.hit(+k-1,true);PARTY.btn&&PARTY.btn[+k-1].classList.add('dn');}return;}
 if(k==='escape'&&$('card').classList.contains('on')){$('card').classList.remove('on');return;}
 if((k==='e'||k==='enter')&&!e.repeat){if(hover){act(hover.userData);return;}if(relics.near>=0){relics.inspect(relics.near);return;}}
 keys[k]=true;});
window.addEventListener('keyup',e=>{const k=KN(e);if(k)keys[k]=false;if(party&&k>='1'&&k<='8'){party.hit(+k-1,false);PARTY.btn&&PARTY.btn[+k-1].classList.remove('dn');}});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
function wsWorld(lx,lz){const c=Math.cos(WS.ry),s=Math.sin(WS.ry);return [WS.x+lx*c+lz*s,WS.z-lx*s+lz*c];}
function standAt(u){let x,z,lx,lz;
 if(u.id==='palace'){x=0;z=-19;lx=0;lz=W.PALACE_Z;}else if(u.id==='party'){x=PARTY.x;z=PARTY.z+9;lx=PARTY.x;lz=PARTY.z;}else if(u.id==='workshop'||u.id==='site'){[x,z]=wsWorld(0,8);[lx,lz]=wsWorld(0,0);}else if(u.id==='talisman'){lx=talG.position.x;lz=talG.position.z;x=lx+4;z=lz+2.5;}else if(u.id==='realm'){x=RSPOT.gate.x-9;z=RSPOT.gate.z;lx=x-10;lz=z;}else if(u.id==='gate'){const g=W.GATES.in;x=g.to.x;z=g.to.z;lx=g.x;lz=g.z;}/* 禁制門：停在門前，不直接換世界 */
 else{const it=relics.list[u.idx].it;if(it.small){[x,z]=wsWorld(0,2.5);[lx,lz]=wsWorld(2.5,-1);}else{lx=it.pos[0];lz=it.pos[1];let dx=(it.world==='out'?OX:0)-lx,dz=4-lz;if(it.world==='out'&&lx<OX-57){/* 劍境西緣的四個兵器情境：站在谷地中間那一側看它 */dx=W.REALM.x-2-lx;dz=W.REALM.z-lz;}else if(it.world==='out'&&lx<OX-25){/* 劍境裡的法寶：站在步道那一側看它 */dz=W.REALM.gate[1]-lz;dx=Math.abs(dz)<1.5?1:0;if(dx)dz=0;}const l=Math.hypot(dx,dz)||1;let d=it.size*.6+5.5;x=lx+dx/l*d;z=lz+dz/l*d;for(let i=0;i<12&&!allowedG(x,z);i++){d+=.8;x=lx+dx/l*d;z=lz+dz/l*d;}}}
 return {x,z,yaw:Math.atan2(-(lx-x),-(lz-z))};}
function flyTo(u){const s=standAt(u),yaw=s.yaw+Math.round((nav.yaw-s.yaw)/6.2832)*6.2832;flyV=0;const cross=(nav.x>OX-22)!==(s.x>OX-22)&&curWorld()==='out';/* 谷地和劍境之間隔著山壁：飛過去時先維持高度越過山頭，最後才降下來 */glide={x0:nav.x,z0:nav.z,yaw0:nav.yaw,p0:nav.pitch,a0:cross?Math.max(nav.alt,38):nav.alt,over:cross,x:s.x,z:s.z,yaw,pitch:.08,t:0,d:(cross?2.4:1.2)+Math.min(2.2,nav.alt/18)};}
/* 圖鑑的「前往」（里子 12/27：「圖鑑附上照片 並且可以直接飛過去」「未發現的也可以 要快速讓沒耐心的人進入狀況」）
   近的（同一區、路程 35 公尺內）：鏡頭用 2–3 秒的低弧線滑到那件法寶的觀賞點。弧線最高離地 8 公尺（9 公尺以上電腦版會開始載遠處法寶）。
   遠的、要穿過劍境山壁的、進出煉器坊的：畫面黑 0.3 秒直接換到站位（低弧線會撞山壁和建築）；到了以後等那件模型載好才亮回來（最多等 6 秒）。
   這是程式帶的過場（跟導覽、細看的鏡頭一樣），不是讓人能飛：canFly 不動，終點落在可以走的地面。
   出發前先把原本的狀態正常結束：細看先送回、滑索先放手、派對陣法先收。拍照模式、結界還沒破時不動。done(到了沒) 是到站或取消時呼叫的。 */
let goWait=null,goSeq=0;
function gotoRelic(id,done){const idx=relics.list.findIndex(r=>r.it.id===id),fin=v=>{if(done)try{done(v);}catch(e){console.warn('goto',e);}};if(idx<0||relics.list[idx].it.pending||sealOn||outro||document.body.classList.contains('photoOn')){fin(false);return false;}
 if(relics.ins.on||relics.ins.want>=0)relics.release();if(party&&party.on)toggleParty();
 if(zr){zr=null;if(music&&music.zip)music.zip(0);}perch=null;chain=null;climbT=null;rescue=null;flyV=0;vel.x=vel.z=0;glide=null;
 clearInterval(goWait);const seq=++goSeq,R=relics.list[idx],it=R.it,fd=$('fade');let n=0;
 const start=()=>{if(seq!==goSeq){clearInterval(goWait);return;}if(inMode!=='explore'){if(++n>80){clearInterval(goWait);goWait=null;fin(false);}return;}clearInterval(goWait);goWait=null;
  const s=standAt({idx});if(!allowedG(s.x,s.z)){const q=safeSpot(s.x,s.z,true)||safeSpot(s.x,s.z);if(q){s.x=q[0];s.z=q[1];if(it.pos)s.yaw=Math.atan2(-(it.pos[0]-s.x),-(it.pos[1]-s.z));}}
  const L=Math.hypot(s.x-nav.x,s.z-nav.z),inNow=isInside(),inTo=!!(it.small||it.hall),yaw=s.yaw+Math.round((nav.yaw-s.yaw)/6.2832)*6.2832;
  if(L>35||inNow!==inTo||W.worldAt(nav.x)!==W.worldAt(s.x)||(nav.x>OX-19)!==(s.x>OX-19)){fd.style.transition='opacity .3s';fd.classList.add('on');
   setTimeout(()=>{if(seq!==goSeq)return;glide=null;nav.x=s.x;nav.z=s.z;nav.alt=0;nav.yaw=s.yaw;nav.pitch=.06;footY=baseY(nav.x,nav.z);footX=nav.x;footZ=nav.z;syncLook();mNavLbl();let w=0;
    const wait=setInterval(()=>{if(seq!==goSeq){clearInterval(wait);return;}if(R.state==='ready'||R.failed||++w>60){clearInterval(wait);fd.classList.remove('on');setTimeout(()=>{if(seq===goSeq)fd.style.transition='';},400);fin(true);}},100);},330);return;}
  glide={go:true,seq,fin,pts:[[nav.x,nav.z],[s.x,s.z]],x:s.x,z:s.z,yaw,a0:nav.alt,arc:inTo||L<4?0:Math.min(8,Math.max(2.5,L*.22)),t:0,d:L<1?.8:Math.min(3,2+L/35)};};
 goWait=setInterval(start,50);start();return true;}
/* 取消前往（快速導覽按「停」、訪客自己動了）：黑場馬上亮回來 */
function gotoStop(){goSeq++;clearInterval(goWait);goWait=null;if(glide&&glide.go){glide=null;syncLook();}const fd=$('fade');if(!sealOn){fd.classList.remove('on');}}
function act(u){if(document.body.classList.contains('photoOn'))return;/* 拍照模式：點到東西不觸發 */if(u.id==='egg'){u.go();return;}if(u.id==='zip'){zipGo(u);return;}if(nav.alt>5&&u.id!=='party'){if(!canFly&&!REC){flyDeny();ui.hint('在這裡飛不過去：搭滑索下山，或按「重置視角」回到地面再走過去');setTimeout(()=>{if(inMode==='explore')ui.hint('');},3500);return;}flyTo(u);return;}   /* 派對陣法在高空也直接開，不用先飛下去 */

 if(u.id==='palace')leave(LINKS.L);else if(u.id==='site'||u.id==='sign')leave(LINKS.R);
 else if(u.id==='workshop'){const [x,z]=wsWorld(-.6,2.2);glide={x0:nav.x,z0:nav.z,yaw0:nav.yaw,p0:nav.pitch,x,z,yaw:WS.ry+Math.round((nav.yaw-WS.ry)/6.2832)*6.2832-.25,pitch:.04,t:0,d:2.2};}
 else if(u.id==='party')toggleParty();
 else if(u.id==='realm'){const s=standAt(u);glide={x0:nav.x,z0:nav.z,yaw0:nav.yaw,p0:nav.pitch,x:s.x,z:s.z,yaw:s.yaw+Math.round((nav.yaw-s.yaw)/6.2832)*6.2832,pitch:.04,t:0,d:3.2};}
 else if(u.id==='talisman')$('card').classList.add('on');else if(u.id==='relic')relics.inspect(u.idx);}
// 離開前記下站的位置（往後退一步），按上一頁回來時直接回到原地，不用再破禁
function saveSpot(){try{let x=nav.x+Math.sin(nav.yaw)*1.5,z=nav.z+Math.cos(nav.yaw)*1.5;if(!allowed(x,z)){x=nav.x;z=nav.z;}sessionStorage.setItem('df_nav',JSON.stringify({x,z,yaw:nav.yaw,pitch:nav.pitch,alt:nav.alt}));}catch(e){}}
let leaving=null;function leave(url){saveSpot();$('fade').classList.add('on');leaving=setTimeout(()=>{location.href=url;},1100);}
function comeBack(){clearTimeout(leaving);stopEdge();for(const k in keys)keys[k]=false;vel.x=vel.z=0;flyV=0;glide=null;requestAnimationFrame(()=>requestAnimationFrame(()=>$('fade').classList.remove('on')));}
addEventListener('pageshow',e=>{if(e.persisted||$('fade').classList.contains('on'))comeBack();});
$('slipClose').onclick=()=>relics.release();$('slipEx').onclick=()=>ui.setEx(relics.explode());$('slipPlay').onclick=()=>{if(ui.gameOn){relics.game();ui.setGame(false);}relics.play();ui.setEx(false);};ui.setGame=on=>{ui.gameOn=!!on;$('slipGame').textContent=(on?'結束挑戰':'挑戰')+KY('G');ui.hint(on?'看好亮燈的順序，再照順序點按鈕・G 結束':'');};$('slipGame').onclick=()=>ui.setGame(relics.game());ui.setPow=on=>{$('slipPow').textContent=(on?'停止':ui.powName||'啟動')+KY('R');$('slipPow').classList.toggle('run',!!on);};$('slipPow').onclick=()=>{const on=relics.power();if(on!==null)ui.setPow(on);};$('slipCol').onclick=()=>relics.orbNext();$('mini').onclick=()=>{if(relics.near>=0)relics.inspect(relics.near);};
$('cardClose').onclick=()=>$('card').classList.remove('on');
/* 常駐的「聯絡」：電腦在右上、手機在右下那一欄，都是打開傳音符 */for(const id of ['bContact','mContact'])$(id).onclick=e=>{e.stopPropagation();e.currentTarget.blur();$('card').classList.add('on');};
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('card').classList.contains('on')){$('card').classList.remove('on');e.stopImmediatePropagation();}},true);
/* 右上「設定」：滾動靈敏度和音量收在裡面；點外面或按 Esc 收起來 */
{const sb=$('setBox'),set=on=>{sb.classList.toggle('open',on);$('bSet').setAttribute('aria-expanded',String(on));};$('bSet').onclick=e=>{e.stopPropagation();e.currentTarget.blur();set(!sb.classList.contains('open'));};
 addEventListener('pointerdown',e=>{if(!sb.contains(e.target))set(false);},true);addEventListener('keydown',e=>{if(e.key==='Escape'&&sb.classList.contains('open')){set(false);e.stopImmediatePropagation();}},true);}
// ---- 聲音（預設靜音）----
let ac=null,soundOn=false;const SYNTH=false;   // 程式合成的底音（47Hz 低頻、合成鼓）全部關掉，等正式配樂做好接 music.js
const VOFF={x:0,px:0};const music=createMusic();{const el=$('vol'),show=()=>{$('volN').textContent=Math.round(music.volume*100)+'%';};el.value=Math.round(music.volume*100);show();el.addEventListener('input',()=>{music.volume=el.value/100;show();});el.addEventListener('change',()=>el.blur());}
// 放送播放時靈音自動停，兩個聲音不疊；停止放送後恢復
let sndWas=false;const cast=createCast({onLocal(el,on){if(on)ear.media(el);else if(ear.out.kind==='file')ear.stop();},onStart(){sndWas=soundOn;if(soundOn){soundOn=false;$('bSnd').textContent='開啟靈音';}},onEnd(){if(sndWas&&!soundOn){soundOn=true;$('bSnd').textContent='關閉靈音';}sndWas=false;}});let castMats=null;
// 洞府環境 BGM（audio/bgm.ogg，無縫循環）：破禁之後、使用者點過畫面才下載，淡入。「靈音」按鈕是它的開關，選擇記在 localStorage。
// 自動化測試預設不播（網址加 ?bgm=1 才播）
let bgmWant=!(navigator.webdriver&&QS.get('bgm')!=='1'),bgmSt=0,duckWas=false;try{if(localStorage.getItem('df_bgm')==='0')bgmWant=false;}catch(e){}if(REC)bgmWant=true;
const bgmBtn=()=>{$('bSnd').textContent=bgmWant?'關閉靈音':'開啟靈音';};bgmBtn();
function bgmStart(){if(!bgmWant||bgmSt||sealOn)return;bgmSt=1;music.loop('audio/bgm.ogg').then(()=>{bgmSt=2;if(!bgmWant){music.stopLoop();bgmSt=0;}}).catch(e=>{bgmSt=0;console.error('bgm',e);});}
window.addEventListener('pointerdown',()=>{music.resume();bgmStart();},true);window.addEventListener('keydown',()=>{music.resume();bgmStart();},true);
$('bSnd').onclick=e=>{e.currentTarget.blur();bgmWant=!bgmWant;try{localStorage.setItem('df_bgm',bgmWant?'1':'0');}catch(_){}bgmBtn();if(bgmWant)bgmStart();else{music.stopLoop();bgmSt=0;}};
const oldSnd=()=>{if(!SYNTH)return;if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();}soundOn=!soundOn;$('bSnd').textContent=soundOn?'關閉靈音':'開啟靈音';if(soundOn)ac.resume();};
function boom47(){if(!SYNTH||!ac||!soundOn||(party&&party.on))return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=47;o.type='sine';g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(.5,ac.currentTime+.05);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+3);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+3.2);}
/* 介面保險：按 H 可以把介面藏起來或叫回來；藏起來時右上角留一顆「顯示介面」。任何情況下介面不見了，按 H 或點右上角都叫得回來（順便把開陣俯瞰、殘留的狀態一起清掉） */
function setHud(on){const B=document.body;B.classList.toggle('hudOff',!on);if(on){B.classList.remove('fcam');FIELD.cam=null;FIELD.fc=false;for(const id of ['partyBtn','bSnd','hint'])$(id).style.removeProperty('visibility');}}
$('hudBack').onclick=e=>{e.stopPropagation();setHud(true);};
// ---- 破禁 ----
let sealOn=true,breakT=-1,pjDone=false;$('sealTxt').classList.add('on');
if(PJ){if(window.__pjOver){pjDone=true;document.documentElement.classList.remove('pjLive');}/* 網路慢：破禁已經先演完，改由原本的結界接手 */PJ.onDone=()=>{pjDone=true;window.__pjOver=1;window.__pjHush&&window.__pjHush();document.documentElement.classList.remove('pjLive');if(window.__dfFailed&&window.__dfFallback)window.__dfFallback();else breakSeal('pj');};window.addEventListener('keydown',e=>{if(e.code==='Escape'&&!pjDone){pjDone=true;document.documentElement.classList.remove('pjLive');const el=document.getElementById('pj');if(el)el.style.display='none';window.__pjHush&&window.__pjHush();breakSeal('pj');}});}
/* 手機：破禁演完 2 秒後把它那個 WebGL context 放掉（破禁有自己的畫布，和洞府同時佔兩份顯示記憶體）。不改 pojin.js，從外面放 */
function pjFree(){if(!PHONE)return;setTimeout(()=>{try{const el=document.getElementById('pj');if(!el)return;el.style.display='none';for(const c of el.querySelectorAll('canvas')){const g=c.getContext('webgl2')||c.getContext('webgl'),x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext();c.width=c.height=1;}}catch(e){}},2000);}
function breakSeal(quick){if(!sealOn)return;if(PJ&&!pjDone&&quick!=='pj'&&quick!==true)return;if(quick==='pj'){quick=undefined;pjFree();}sealOn=false;try{sessionStorage.setItem('df_open','1');}catch(e){}if(quick===true){$('seal').style.transition='none';$('seal').classList.add('gone');breakT=1.8;}else{$('seal').classList.add('gone');boom47();breakT=0;}ui.hint(HINT0);if(quick!==true)setTimeout(showTip,quick===undefined&&!PJ?1900:300);setTimeout(()=>{if(inMode==='explore')$('hint').classList.add('fade');},6500);
 texL.loadAsync('img/xiaolixi_sil.webp').then(t=>{attachSilhouette(palace,t);}).catch(()=>{});}
$('seal').addEventListener('pointerdown',()=>breakSeal());
// 同一個分頁已經破過禁：跳過結界，回到離開時站的地方。想重看結界：網址加 ?intro=1，或按角落的「重入結界」
{let seen=false,spot=null;try{seen=sessionStorage.getItem('df_open')==='1';spot=JSON.parse(sessionStorage.getItem('df_nav')||'null');}catch(e){}
 if(QS.get('intro')==='1'){try{sessionStorage.removeItem('df_open');sessionStorage.removeItem('df_nav');}catch(e){}}
 else if(seen){$('fade').style.transition='none';$('fade').classList.add('on');breakSeal(true);if(spot&&isFinite(spot.x+spot.z+spot.yaw+spot.pitch)){nav.x=spot.x;nav.z=spot.z;nav.yaw=spot.yaw;nav.pitch=spot.pitch;savedAlt=spot.alt||0;savedAltT=performance.now()+4000;nav.alt=0;/* 高度先不還原：之後 4 秒內玩法確認拿過御劍（setFly(true)）才補回去；落點不能走就回到出生後的位置 */if(!allowedG(nav.x,nav.z)){nav.x=SP.x;nav.z=SP.z;nav.yaw=SP.yaw;nav.pitch=SP.pitch;}}else{nav.x=SP.x;nav.z=SP.z;}nav.y=groundY(nav.x,nav.z)+1.7+nav.alt;syncLook();
  setTimeout(()=>{$('fade').style.transition='';$('fade').classList.remove('on');},350);}
 const rb=document.createElement('button');rb.id='reintro';rb.textContent='重入結界';rb.style.cssText='position:fixed;left:14px;bottom:12px;z-index:12;background:none;border:0;color:#8fa3b8;opacity:.55;font:400 11px \'Noto Sans TC\',sans-serif;letter-spacing:.15em;cursor:pointer;padding:4px';rb.onclick=()=>{try{sessionStorage.removeItem('df_open');sessionStorage.removeItem('df_nav');}catch(e){}location.href=location.pathname+'?intro=1';};document.body.appendChild(rb);}
function size(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);VOFF.px=-1,camera.aspect=w/h;camera.fov=(w<h?72:60)*(typeof fovZoom==='number'?fovZoom:1);camera.updateProjectionMatrix();if(composer)composer.setSize(w,h);}
addEventListener('resize',size);size();
// ---- 內外兩個世界（外府，12/27）----
/* 人在哪個世界由 nav.x 決定（外府平移了 OX 公尺），沒有另外的旗標，所以圖鑑前往、返回原位、導覽不管怎麼改位置都不會對不上。
   接口（window.__df）：switchWorld('in'|'out',{x,z,yaw,pitch,done})、curWorld、worldOf(法寶 id)、onWorld（換了世界時呼叫，參數是新的世界） */
const curWorld=()=>W.worldAt(nav.x),worldOf=id=>{const it=items.find(i=>i.id===id);return it&&it.world==='out'?'out':'in';};
let wNow='in',wBusy=0;const N0={hs:hemi.color.clone(),hg:hemi.groundColor.clone(),mc:moon.color.clone(),mp:moon.position.clone(),mi:moon.intensity,hi:hemi.intensity,bs:scene.background.clone()},DC={hs:new THREE.Color(DAY.hemiSky),hg:new THREE.Color(DAY.hemiGround),sun:new THREE.Color(DAY.sun),fog:new THREE.Color(DAY.fog),dust:new THREE.Color(DAY.dust),dsun:new THREE.Color(DAY.dustSun)};
/* 手機換世界時，把另一個世界的幾何和貼圖從顯示卡放掉；回去時 three 會自己再傳一次。JS 那份已經放掉的（lite.js 處理過的模型）補不回來，不能動 */
const topWorld=c=>c===outTerrain||c===realm.group||c===zone.group||c===outFlora||c===daySky?'out':W.worldAt(c.position.x);
function freeWorld(w){for(const c of scene.children){if(topWorld(c)!==w)continue;c.traverse(o=>{if(!o.geometry||o.userData.id)return;const g=o.geometry;if(g.userData.lite)return;for(const k in g.attributes)if(!g.attributes[k].array)return;g.dispose();if(o.isInstancedMesh)o.dispose();});}}
function worldEnv(t){const w=curWorld();if(w!==wNow){const old=wNow;wNow=w;const out=w==='out';hemi.groundColor.copy(out?DC.hg:N0.hg);moon.color.copy(out?DC.sun:N0.mc);moon.position.copy(N0.mp);if(out)moon.position.set(...DAY.sunDir);scene.environment=out?dayEnv:env;scene.environmentIntensity=out?DAY.env:.22;if(!out){hemi.color.copy(N0.hs);hemi.intensity=N0.hi;moon.intensity=N0.mi;scene.background.copy(N0.bs);}
  if(party&&party.on)toggleParty();if(PHONE)freeWorld(old);document.body.classList.toggle('wOut',out);const f=window.__df&&__df.onWorld;if(f)try{f(w);}catch(e){console.warn('onWorld',e);}}
 if(w!=='out')return;   /* 白天：每幀蓋掉燈陣、霧、雷光寫的值 */
 hemi.color.copy(DC.hs);hemi.intensity=DAY.hemi;moon.intensity=DAY.sunI;const dust=W.sm(-14,-34,nav.x-OX);/* 越往荒地走，天色越灰黃 */scene.fog.color.copy(DC.fog).lerp(DC.dust,dust);scene.fog.density=DAY.fogD;daySky.material.uniforms.dust.value=dust;moon.color.copy(DC.sun).lerp(DC.dsun,dust);scene.background.copy(scene.fog.color);daySky.position.set(camera.position.x,0,camera.position.z);daySky.material.uniforms.t.value=t;if(bloom)bloom.strength=DAY.bloom;if(relics.roam&&relics.roam.intensity>5)relics.roam.intensity=5;/* 走近作品時的補光：白天有太陽，不用那麼亮 */}
/* 黑場 0.5 秒換世界。到了以後站位附近的作品開始載；手機先把舊的放掉（worldEnv） */
function switchWorld(w,o={}){if(wBusy||sealOn)return false;const g=W.GATES[w];if(!g)return false;const to={...g.to,...o},fd=$('fade'),me=++goSeq;clearInterval(goWait);goWait=null;wBusy=1;fd.style.transition='opacity .25s';fd.classList.add('on');glide=null;zr=null;perch=null;chain=null;rescue=null;vel.x=vel.z=0;flyV=0;
 setTimeout(()=>{if(me!==goSeq){wBusy=0;return;}nav.x=to.x;nav.z=to.z;nav.yaw=to.yaw;nav.pitch=to.pitch||.04;nav.alt=0;footY=baseY(nav.x,nav.z);footX=nav.x;footZ=nav.z;nav.y=groundY(nav.x,nav.z)+1.7;syncLook();setTimeout(()=>{fd.classList.remove('on');setTimeout(()=>{fd.style.transition='';wBusy=0;if(o.done)o.done(true);},260);},240);},260);return true;}
/* 走進門就換。門的樣子、音效、開門的過程在 gate.js */
const gateHold={};function gateTick(dt,t){if(inMode!=='explore'||sealOn||zr||perch||wBusy||glide||nav.alt>4)return;const w=curWorld(),g=W.GATES[w],dx=nav.x-g.x,dz=nav.z-g.z,nx=Math.sin(g.ry),nz=Math.cos(g.ry),f=dx*nx+dz*nz,s=Math.abs(dx*nz-dz*nx);if(f<2.1/* 人最近只能走到 f=1.2，留 0.9 公尺深，不會剛好踩不到 */&&f>-3&&s<2.2){const h=window.__df&&__df.onGate;if(!(h&&h(w)===true))switchWorld(w==='in'?'out':'in');}}
const gates=createGates({THREE,scene,GATES:W.GATES,H:W.H,phone:PHONE,calm:()=>RMOTION||$('deskCalm').checked,music});   /* 禁制門（gate.js） */
const outFlora=buildOutFlora({lite:LITE,bases:items.filter(i=>i.world==='out'&&i.pos&&!i.small&&!i.creature&&(!i.float||i.ped)&&!i.stand&&!i.roof&&!i.hall).map(i=>[i.pos[0]-OX,i.pos[1],i.baseR||Math.max(2.2,i.size*.36)]),noTree:[...items.filter(i=>i.posts).map(i=>[i.pos[0]-OX,i.pos[1],1.9]),...items.flatMap(solidOf).map(b=>[b[0]-OX,b[1],b[2]]),...items.filter(i=>i.stand&&i.world==='out').map(i=>[i.pos[0]-OX,i.pos[1],3.5])],avoid:[...items.flatMap(solidOf).map(b=>[b[0]-OX,b[1],b[2]+.3,false]),...items.filter(i=>i.world==='out'&&i.pos&&!i.wall).map(i=>[...(i.floraAt/* 作品小移時草木照原來的位置算，不然整片重新排過 */||[i.pos[0]-OX,i.pos[1]]),i.clear||Math.max(1.6,Math.min(4.2,i.size*.38))]),[18,-3,5.5,false],[27,-5,12,false],...Object.entries(RSPOT).filter(e=>e[0]!=='gate'&&e[0]!=='armory').map(([k,s])=>[s.x-OX,s.z,k.length===1?5:3.8,false]),[-56,-3,4,false],[-60,2,1.6,false]]});scene.add(outFlora);
// ---- loop ----
const clock=new THREE.Clock();let nextFlash=4,flashT=0,focus=14;const pv=new THREE.Vector3();
/* 動態解析度：連續 2 秒平均低於 40 fps 就把解析度調低一級（最低 0.55 倍）；調到最低還不夠就關掉光暈。連續 6 秒都在 56 fps 以上再慢慢調回，調回後又掉下來就不再往上試 */
const PERF={low:0,rs:1,cap:1,bloom:true,n:0,t:0,good:0,lastUp:-99,lite:LITE,pr0:PR0,half:false,
 apply(){renderer.setPixelRatio(PR0*this.rs);if(composer)composer.setPixelRatio(PR0*this.rs);size();if(bloom)bloom.enabled=this.bloom;},
 sample(fps,now){/* 手機：解析度已經降到底、光暈也關了，還連續 8 秒不到 18 fps，就改看備案頁（index.html 的 ?mfb=low），不讓人卡在跑不動的 3D 裡。?force3d=1 不導 */if(PHONE&&QS.get('force3d')!=='1'&&now>20&&(!navigator.webdriver||QS.get('m3d')==='1')){if(fps<18&&this.rs<=.56&&!this.bloom){if(++this.low>=4){try{localStorage.removeItem('df_boot3d');}catch(e){}location.replace(location.pathname+'?mfb=low');return;}}else this.low=0;}/* 剛降過解析度卻沒有變快（提升不到一成）：卡的是 CPU 不是顯示卡，降解析度沒用，調回去，30 秒內不再試 */if(this.down){const d=this.down;this.down=null;if(fps<d.fps*1.1){this.rs=d.rs;this.hold=now+30;this.apply();return;}}if(now<(this.hold||0))return;if(fps<40){this.good=0;if(now-this.lastUp<12)this.cap=this.rs;if(this.rs>.56){if(now-this.lastUp<12)this.cap=Math.max(.55,this.rs*.85);this.down={fps,rs:this.rs};this.rs=Math.max(.55,this.rs*.85);this.apply();}else if(this.bloom&&fps<30){this.bloom=false;this.apply();}}
  else if(fps>56){if(++this.good>=3&&this.rs<this.cap-.01){this.good=0;this.rs=Math.min(this.cap,this.rs/.92);this.lastUp=now;this.apply();}else if(this.good>=6&&!this.bloom&&this.rs>=this.cap-.01&&this.cap>=1){this.good=0;this.bloom=true;this.apply();}}else this.good=0;},
 tick(dt,now){if(dt>.25||document.hidden){this.n=0;this.t=0;this.mx=0;return;}this.n++;this.t+=dt;if(dt>(this.mx||0))this.mx=dt;if(this.t>=2){/* 這 2 秒裡有單格卡頓（載入、編譯）就不算，只看穩定偏慢的情況 */if(this.mx<.12||this.n/this.t>50)this.sample(this.n/this.t,now);this.n=0;this.t=0;this.mx=0;}}};
let castOpen=false,castChk=0,fcnt=0,plast=performance.now();
/* 量顯示延遲：畫完一格後放一個 fence，之後每格開頭看顯示卡做完了沒。一次只量一格，開陣時才量，不會等、不會卡 */
const GF={s:null,t:0,poll(ts){if(!this.s)return;const gl=renderer.getContext();if(gl.getSyncParameter(this.s,gl.SYNC_STATUS)===gl.SIGNALED){DIR.shown((ts-this.t)/1000);gl.deleteSync(this.s);this.s=null;}else if(ts-this.t>1000){gl.deleteSync(this.s);this.s=null;}},put(ts){const gl=renderer.getContext();if(this.s||!DO.on||!gl.fenceSync)return;this.s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);this.t=ts;gl.flush();}};
let manual=false,mt=0;function loop(ts){requestAnimationFrame(loop);if(!manual){const pn=performance.now();try{GF.poll(ts||pn);}catch(e){}PERF.tick((pn-plast)/1000,pn/1000);plast=pn;
 /* 開著放送清單（看的是清單不是場景）時畫面更新減半，省電也讓音樂不斷 */
 if(pn-castChk>700){castChk=pn;const c=$('cast');castOpen=!!c&&c.style.display!=='none'&&$('slip').classList.contains('on');PERF.half=castOpen;}if(castOpen&&(fcnt++&1))return;
try{frame(Math.min(.05,clock.getDelta()),clock.elapsedTime);GF.put(ts||pn);}catch(e){if(!loop.err){loop.err=1;console.error('[frame]',e);}}}}
const tv1=new THREE.Vector3(),tv2=new THREE.Vector3(),tv3=new THREE.Vector3(),tv4=new THREE.Vector3(),tq1=new THREE.Quaternion(),tq2=new THREE.Quaternion(),te=new THREE.Euler(),tm=new THREE.Matrix4();
// 高空名牌：飛高之後各去處上方浮出小名牌，點了就飛下去
const plates=(()=>{const box=$('plates'),arr=[],add=(u,name,pos)=>{const b=document.createElement('button');b.className='pl';b.innerHTML='<i></i><span></span>';b.lastChild.textContent=name;b.setAttribute('aria-label',name);b.onclick=e=>{e.stopPropagation();flyTo(u);};box.append(b);arr.push({b,pos});};let pmx=-1,pmy=-1,nearP=null;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){pmx=e.clientX;pmy=e.clientY;}},{passive:true});   /* 極簡標記：平常只是一個小菱形，滑鼠靠近（手機是最靠近畫面中央）的那一個才顯示名字 */
 add({id:'palace'},'鋰烯殿',new THREE.Vector3(0,30,W.PALACE_Z));add({id:'workshop'},'煉器坊',new THREE.Vector3(WS.x,10,WS.z));add({id:'talisman'},REC?'傳音符':'傳音符・聯絡里子',talG.position.clone().setY(talG.position.y+1));add({id:'realm'},'劍境',new THREE.Vector3(W.REALM.x,27,W.REALM.z));add({id:'gate'},'禁制門・往外府',new THREE.Vector3(W.GATES.in.x,9,W.GATES.in.z));{const g=arr[arr.length-1];g.big=true;g.b.classList.add('big');}/* 指路用：不等滑鼠靠近，一直顯示名字，字級固定 */
 {const idx=relics.list.findIndex(r=>r.it.id==='stellarator');if(idx>=0)add({id:'relic',idx},'科技區',new THREE.Vector3(OX-16.5,13,13));}
 relics.list.forEach((r,idx)=>{if(!r.it.small)add({id:'relic',idx},r.it.name,new THREE.Vector3(r.it.pos[0],r.it.size+3+(r.it.float||0),r.it.pos[1]));});let on=false,edgeP=null;
 return {update(){const want=nav.alt>9&&inMode==='explore';if(want!==on){on=want;box.classList.toggle('on',on);}if(!on)return;const put=[];for(const p of arr){tv1.copy(p.pos).project(camera);const vis=tv1.z<1&&Math.abs(tv1.x)<1.05&&Math.abs(tv1.y)<1.05&&W.worldAt(p.pos.x)===curWorld();/* 另一個世界的不顯示，也不參加下面的排版 */if(p!==edgeP||vis)p.b.style.display=vis?'block':'none';if(vis){p.sx=(tv1.x*.5+.5)*innerWidth;p.sy=(-tv1.y*.5+.5)*innerHeight;p.w=18;p.h=18;if(p.big){p.lw=p.b.lastChild.offsetWidth||p.lw||0;p.w=2*p.lw+60;p.h=30;p.b.classList.toggle('l',p.sx+p.lw+34>innerWidth);/* 右邊放不下就把字放左邊 */}put.push(p);}}
  /* 畫面裡一個名牌都沒有（直式手機左右只看得到 37 度）：把最近的一個貼在畫面邊緣，菱形換成指向它的箭頭，點了照樣飛過去。鏡頭不自動轉 */
  {let e=null;if(!put.length){let bd=1e9;for(const p of arr){if(W.worldAt(p.pos.x)!==curWorld())continue;const d=Math.hypot(p.pos.x-nav.x,p.pos.z-nav.z);if(d<bd){bd=d;e=p;}}}
   if(e!==edgeP){if(edgeP){edgeP.b.classList.remove('edge');if(!put.includes(edgeP))edgeP.b.style.display='none';}edgeP=e;if(e){e.b.classList.add('edge');e.b.style.display='flex';}}
   if(e){tv1.copy(e.pos).applyMatrix4(camera.matrixWorldInverse);let dx,dy;if(tv1.z<-.1){tv1.applyMatrix4(camera.projectionMatrix);const a=Math.abs(tv1.x)>1,b=Math.abs(tv1.y)>1;dx=a?Math.sign(tv1.x):b?0:Math.sign(tv1.x);dy=a?0:-Math.sign(tv1.y);}else{dx=tv1.x<0?-1:1;dy=0;}/* 在背後：往比較近的那一邊轉 */
    const hw=e.b.offsetWidth/2+8,x=dx?(dx<0?hw:innerWidth-hw):innerWidth*Math.max(.36,Math.min(.6,tv1.x*.5+.5)),y=innerHeight*(dx?(innerHeight<500?.29:.45):dy<0?.26:.6)/* 不壓到左下搖桿和右下按鈕：上下兩種靠中間放，橫向手機的左右兩種放高一點 */;e.b.classList.toggle('r',dx>0);e.b.firstChild.style.setProperty('--a',(dx?(dx<0?180:0):dy<0?-90:90)+'deg');e.b.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px)`;}}
  {const cx=pmx<0?innerWidth/2:pmx,cy=pmx<0?innerHeight*.45:pmy;let best=null,bd=pmx<0?150:110;for(const p of put){const d=Math.hypot(p.sx-cx,p.sy-cy);if(d<bd){bd=d;best=p;}}if(best!==nearP){if(nearP)nearP.b.classList.remove('near');if(best)best.b.classList.add('near');nearP=best;}}
  // 名牌互相避讓：由下往上排，跟已經放好的重疊就往上錯開一格
  put.sort((x,y)=>y.sy-x.sy);const done=[];for(const p of put){let y=p.sy;for(let k=0;k<10;k++){const hit=done.find(q=>Math.abs(q.sx-p.sx)<(q.w+p.w)/2+6&&Math.abs(q.y-y)<(q.h+p.h)/2+3);if(!hit)break;y=hit.y-(hit.h+p.h)/2-4;}p.y=y;done.push(p);p.b.style.transform=`translate(-50%,-50%) translate(${p.sx}px,${y}px)`;}},get list(){return arr;}};})();
const bad={};function safe(n,f){if(bad[n]>5)return;try{f();}catch(e){bad[n]=(bad[n]||0)+1;console.error('['+n+']',e);}}
function frame(dt,t){if(!(dt>0)||!isFinite(dt))dt=.016;for(const k of ['x','z','yaw','pitch','alt'])if(!isFinite(nav[k]))nav[k]=k==='z'?SP.z:k==='x'?SP.x:0;if(!isFinite(vel.x)||!isFinite(vel.z))vel.x=vel.z=0;if(!isFinite(flyV))flyV=0;
 if(inMode==='explore'){
  let fw=(keys.w?1:0)-(keys.s?1:0),sd=(keys.d?1:0)-(keys.a?1:0);if(joy){fw=-joy.y;sd=joy.x;}const ln=Math.hypot(fw,sd);if(ln>1){fw/=ln;sd/=ln;}
  const top=(keys.shift?8.2:4.4),f=[-Math.sin(nav.yaw),-Math.cos(nav.yaw)],r=[Math.cos(nav.yaw),-Math.sin(nav.yaw)],tx=(f[0]*fw+r[0]*sd)*top,tz=(f[1]*fw+r[1]*sd)*top,ak=Math.min(1,dt*(ln>0?9:12));
  if(ln>0)glide=null;vel.x+=(tx-vel.x)*ak;vel.z+=(tz-vel.z)*ak;if(!glide&&Math.abs(vel.x)+Math.abs(vel.z)>.02){const px=nav.x,pz=nav.z;walk(vel.x*dt,vel.z*dt);if(nav.x===px)vel.x=0;if(nav.z===pz)vel.z=0;}guideTick(dt);insideTick(dt);rescueTick(dt,ln>.3);stuckTick(dt,ln>.3);
  // 轉向：方向鍵、游標在畫面邊緣 8% 時持續轉；目標角度平滑跟上
  if(nav.yaw!==look.ny||nav.pitch!==look.np)syncLook();
  if(glide)syncLook();else{look.yaw+=(((keys.arrowleft?1:0)-(keys.arrowright?1:0))*1.6-look.ex*1.5)*dt;look.pitch=Math.max(-PMAX,Math.min(PMAX,look.pitch+(((keys.arrowup?1:0)-(keys.arrowdown?1:0))*1.1-look.ey*1.0)*dt));look.fast=dt<.03;if(look.inert&&!look.fast){look.inert=false;look.go=false;}if(look.inert){if(performance.now()-look.tt>120&&!look.go){look.inert=false;}else{look.go=true;look.yaw+=look.vy*dt;look.pitch=Math.max(-PMAX,Math.min(PMAX,look.pitch+look.vp*dt));const dk=Math.exp(-5*dt);look.vy*=dk;look.vp*=dk;if(Math.abs(look.vy)+Math.abs(look.vp)<.02){look.inert=false;look.go=false;}}}const sk=Math.min(1,dt*(mobile?14:22));nav.yaw+=(look.yaw-nav.yaw)*sk;nav.pitch+=(look.pitch-nav.pitch)*sk;}look.ny=nav.yaw;look.np=nav.pitch;
  if(look.over&&(look.ex||look.ey||vel.x||vel.z||flyV)&&look.mx>=0)hover=pickAt(look.mx/innerWidth*2-1,-(look.my/innerHeight)*2+1);
  {const bf=innerWidth<innerHeight?72:60,tf=bf*fovZoom;if(Math.abs(camera.fov-tf)>.05){camera.fov+=(tf-camera.fov)*Math.min(1,dt*10);camera.updateProjectionMatrix();}}
  if(breakT>=0&&breakT<1.8){breakT+=dt;const k=Math.min(1,breakT/1.8);[nav.x,nav.z]=SPB(Math.pow(1-k,3));}
  if(glide&&glide.go){const g=glide;g.t=Math.min(1,g.t+dt/g.d);const k=g.t<.5?4*g.t**3:1-Math.pow(-2*g.t+2,3)/2,P=g.pts,n=P.length-1,q=i=>P[Math.max(0,Math.min(n,i))],u=k*n,i=Math.min(n-1,Math.floor(u)),w=u-i,cr=(a,b,c,d)=>.5*(2*b+(-a+c)*w+(2*a-5*b+4*c-d)*w*w+(-a+3*b-3*c+d)*w*w*w),px=nav.x,pz=nav.z;
   nav.x=cr(q(i-1)[0],q(i)[0],q(i+1)[0],q(i+2)[0]);nav.z=cr(q(i-1)[1],q(i)[1],q(i+1)[1],q(i+2)[1]);nav.alt=Math.max(0,g.a0*(1-k)+g.arc*Math.sin(Math.PI*k));
   const mv=Math.hypot(nav.x-px,nav.z-pz),e=W.sm(.62,1,g.t),hy=mv>.004?Math.atan2(-(nav.x-px),-(nav.z-pz)):nav.yaw,wr=d=>((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI,ty=hy+wr(g.yaw-hy)*e;nav.yaw+=wr(ty-nav.yaw)*Math.min(1,dt*(3+7*e));nav.pitch+=((.06-.22*Math.sin(Math.PI*k)*(g.arc>1?1:0))-nav.pitch)*Math.min(1,dt*4);
   if(g.t>=1){nav.x=g.x;nav.z=g.z;nav.alt=0;nav.yaw=g.yaw;nav.pitch=.06;footY=baseY(nav.x,nav.z);glide=null;syncLook();mNavLbl();g.fin(true);}}
  else if(glide){glide.t=Math.min(1,glide.t+dt/glide.d);const k=glide.t<.5?4*glide.t**3:1-Math.pow(-2*glide.t+2,3)/2;nav.x=glide.x0+(glide.x-glide.x0)*k;nav.z=glide.z0+(glide.z-glide.z0)*k;nav.yaw=glide.yaw0+(glide.yaw-glide.yaw0)*k;nav.pitch=glide.p0+(glide.pitch-glide.p0)*k;if(glide.reset)nav.alt=glide.a0*(1-k);else if(glide.a0!==undefined)nav.alt=glide.over?(glide.t<.25?nav.alt+(glide.a0-nav.alt)*Math.min(1,glide.t*4):glide.a0*(1-W.sm(.72,1,glide.t))):glide.a0*(1-k);if(glide.t>=1){glide=null;syncLook();}}
  // 飛行：滾輪沿視線前後；Space 升、C 降
  {if(!canFly&&keys[' ']&&!zr&&!perch)flyDeny();const lift=canFly?((keys[' ']?1:0)-(keys.c?1:0))*(9+nav.alt*.25):0;if(lift)glide=null;if(Math.abs(flyV)>.05||lift){const cp=canFly?Math.cos(nav.pitch):1,mvd=flyV*dt;walk(-Math.sin(nav.yaw)*cp*mvd,-Math.cos(nav.yaw)*cp*mvd);if(canFly)nav.alt+=Math.sin(nav.pitch)*mvd+lift*dt;flyV*=Math.exp(-3.2*dt);}
   const amin=(!canFly||sealOn||breakT<1.8||allowedG(nav.x,nav.z))?0:5;if(!glide&&nav.alt<amin)nav.alt+=(amin-nav.alt)*Math.min(1,dt*5);nav.alt=Math.max(0,Math.min(Math.max(FLYMAX,glide||outro||REC||climbT!==null?ALT_MAX:0),nav.alt));
   /* 不能飛、人卻在半空（剛離開山壁站、飛到一半被收回資格）：降回地面；落點不能走就送到最近的空曠處 */
   if(!canFly&&!REC&&!glide&&!zr&&!perch&&!outro&&climbT===null&&inMode==='explore'&&nav.alt>0){nav.alt=Math.max(0,nav.alt-dt*Math.max(6,nav.alt*2.2));if(nav.alt<=0&&!rescue&&!allowedG(nav.x,nav.z)){const s=safeSpot(nav.x,nav.z,true)||safeSpot(nav.x,nav.z);if(s)rescue={x:s[0],z:s[1]};}}if(nav.alt<=0&&flyV<0&&nav.pitch<0)flyV*=.5;}
  zipTick(dt,t);applyNav(dt);zipCam();}
 else{const I=relics.ins;if(I.on){const k=I.k,c=I.center;insCam.dist+=(I.dist-insCam.dist)*Math.min(1,dt*6);
   const np=tv1.set(nav.x,nav.y,nav.z),op=tv2.copy(c).addScaledVector(insCam.dir,insCam.dist);op.y=Math.max(op.y,groundY(op.x,op.z)+.5);camera.position.lerpVectors(np,op,k);
   tq1.setFromEuler(te.set(nav.pitch,nav.yaw,0,'YXZ'));const right=tv3.set(insCam.dir.z,0,-insCam.dir.x).normalize(),wide=innerWidth>innerHeight;
   const look=tv4.copy(c).addScaledVector(right,wide&&innerWidth<=760?insCam.dist*.2:0);/* 寬螢幕改用下面的取景位移（照卡片實際寬度算），這裡不再另外偏 */look.y-=wide?0:insCam.dist*.14;tm.lookAt(camera.position,look,camera.up);tq2.setFromRotationMatrix(tm);camera.quaternion.slerpQuaternions(tq1,tq2,k);}}
 {const ib=$('insBack'),w=inMode==='inspect'&&matchMedia('(pointer:coarse)').matches;if(ib.classList.contains('on')!==w)ib.classList.toggle('on',w);}
 {const hi=Math.min(1,nav.alt/ALT_MAX);scene.fog.density=.02-.0135*Math.min(1,nav.alt/22);safe('plates',()=>plates.update(hi));}
  {/* 桌機細看時玉簡佔掉右邊一塊：把取景往左移半張卡片的寬度，法寶才會在剩下的畫面正中間 */const sl=$('slip'),w=innerWidth>760&&sl.classList.contains('on')&&relics.ins.on?sl.getBoundingClientRect().width+Math.max(14,innerWidth*.03):0;VOFF.x+=(w/2-VOFF.x)*Math.min(1,dt*4);const px=Math.round(VOFF.x);if(px!==VOFF.px){VOFF.px=px;if(px)camera.setViewOffset(innerWidth,innerHeight,px,0,innerWidth,innerHeight);else camera.clearViewOffset();}}
  wheelTick(dt);climbTick(dt);outroTick(dt);{const dk=cast.active()||!!(party&&party.on)&&(!REC||PT.on);if(dk!==duckWas){duckWas=dk;music.duck(dk);}const hs=!!(kiln&&kiln.on);if(hs!==hushWas){hushWas=hs;music.hush(hs);}}
  // 機器音效：啟動播點火、接穩態循環，停機播停機聲。玉簡開著是正常音量，走遠了變小（5 m 內全音量，50 m 外聽不到）
  safe('fx',()=>{for(const r of relics.list){const w=r.pw,k=r.it.snd;if(!w||!k)continue;const on=w.dir>0;if(on!==!!w.sOn){w.sOn=on;if(on)music.fxOn(k);else music.fxOff(k);}
    if(on||w.p>0){const mine=relics.ins.on&&relics.ins.r===r,d=Math.hypot(nav.x-r.it.pos[0],nav.z-r.it.pos[1]),a=Math.max(0,Math.min(1,1-(d-5)/45));music.fxVol(k,.85*(mine?1:a*a));}}});
  safe('ear',()=>{earO=ear.read();});safe('director',()=>{dirStep(dt,t);const calm=RMOTION||$('deskCalm').checked;earB=!DO.on?0:calm?earB+(DO.lowslow*.45-earB)*Math.min(1,dt*2):DO.kick*.9;});
  safe('field',()=>fieldStep(dt,t));
  safe('party',()=>{const d=Math.hypot(nav.x-PARTY.x,nav.z-PARTY.z);if(d<12&&!partyP)loadParty();PARTY.glyph.material.opacity=.6+.2*Math.sin(t*1.3)+(party?party.k*.3:0);PARTY.beam.t.value=t;PARTY.beam.k.value=1-(SHOWX?.92:.6)*(party?party.k:0);   /* 開陣後陣眼那道紫色光柱幾乎收掉，不然整場一直有一塊紫底 */PARTY.motes(dt);if(!party||!party.on){const x='開陣'+KY('F');if($('partyBtn').textContent!==x)$('partyBtn').textContent=x;}PARTY.glyph.rotation.z=t*.05;
   if(party){party.update(dt,t,DO);if(party.on&&(d>95||inMode!=='explore'&&inMode!=='inspect')){party.close();$('desk').classList.remove('on');ui.hint('');}if(!party.on&&$('desk').classList.contains('on'))$('desk').classList.remove('on');
    if(party.on&&PARTY.syncT!==Math.floor(t*4)){PARTY.syncT=Math.floor(t*4);const s=party.st;if(document.activeElement!==$('dkBright'))$('dkBright').value=s.bright;if(document.activeElement!==$('dkDens'))$('dkDens').value=s.dens;if(document.activeElement!==$('dkSpeed'))$('dkSpeed').value=s.speed;$('deskAuto').textContent=s.auto?'自動':'手動';$('deskSong').style.display=cast.hasLocal&&!cast.playing()&&!REC?'inline-block':'none';[...$('deskPal').children].forEach((b,i)=>b.classList.toggle('on',i===s.pal));}}
   const near=d<8&&inMode==='explore'&&!(party&&party.on)&&nav.alt<4;if(near&&!partyHint){partyHint=true;ui.hint('按 F 或點陣圖開陣・內含閃光效果，光敏感者請留意');}else if(!near&&partyHint){partyHint=false;if(!(party&&party.on))ui.hint('');}
   const pk=party?party.k:0;scene.fog.density=.02*(1+.8*pk);if(gen2.userData.boost)gen2.userData.boost.value=party?party.low:0;});
  safe('pulse',()=>{const b=PARTY.b||0;if(b<.002&&!PARTY.pz)return;PARTY.pz=b>=.002;const lx=relics.list.find(r=>r.it.id==='lixi1'),in1=lx&&lx.model&&lx.model.children[0];if(in1){if(!PARTY.lxS)PARTY.lxS=in1.scale.clone();in1.scale.copy(PARTY.lxS).multiplyScalar(1+b*.018);}
   const h=flora.userData.halo;if(h){h.material.size=.55*(1+b*.9);h.material.opacity=.28+.3*b;}const bl=flora.userData.bloom;if(bl)bl.material.color.setScalar(1+b*.9);const cr=waste.userData.cry;if(cr&&cr.emissive){if(PARTY.crE===undefined)PARTY.crE=cr.emissiveIntensity;cr.emissiveIntensity=PARTY.crE*(1+b*1.3);}});
  safe('cast',()=>{const lx=relics.list.find(r=>r.it.id==='lixi1');if(!lx)return;const c=cast.update(Math.hypot(nav.x-lx.it.pos[0],nav.z-lx.it.pos[1]),{vol:music.volume*(relics.ins.on&&relics.ins.r&&relics.ins.r.pw&&relics.ins.r.it.snd&&relics.ins.r.pw.dir>0?.55:1),open:relics.ins.on&&relics.ins.dir>0&&relics.ins.r===lx}),b=Math.min(1,Math.max(DO.on?0:Math.max(c.beat*.6,c.low),party?party.low:0,earB));PARTY.b=b;const wm=waste.userData.warm;if(wm)wm.emissiveIntensity=.95*(1+b*.3);
  if(!castMats&&lx.model&&(cast.playing()||(party&&party.on)||ear.on)){castMats=[];lx.model.traverse(n=>{if(n.isMesh&&n.material.emissive&&n.material.emissive.r+n.material.emissive.g+n.material.emissive.b>.01)castMats.push([n.material,n.material.emissiveIntensity]);});}
  if(castMats)for(const [m,e] of castMats)m.emissiveIntensity=e*(1+b*1.2);});
 PET.beat=PARTY.b||0;PET.calm=RMOTION||$('deskCalm').checked;safe('relics',()=>relics.update(dt,t,hover&&hover.userData.id==='relic'?hover.userData.idx:-1));
  safe('trample',()=>{const tr=flora.userData.trample;if(!tr)return;let k=0;for(const r of relics.list){if(k>1)break;if(r.it.creature&&r.wk&&r.l3){const mine=relics.ins.on&&relics.ins.r===r;tr.value[k].set(r.g.position.x,r.g.position.z,mine?0:r.it.size*.5);k++;}}});
 sky.u.t.value=t;flashT-=dt;if(t>nextFlash){flashT=.35;nextFlash=t+5+Math.random()*8;}const fl=Math.max(0,flashT)/.35,fi=fl*(Math.random()>.4?1:.3);sky.u.flash.value=fi;flash.intensity=fi*700;
 safe('realm',()=>realm.tick(t,RMOTION||$('deskCalm').checked));zipnet.tick(t);zone.tick(t,RMOTION||$('deskCalm').checked);if(plight)plight.tick(dt,isInside());
 spring.u.t.value=t;pond.u.t.value=t;wf.userData.u.t.value=t;wf.userData.pool.t.value=t;W.animatePoints(wf.userData.mist,t,.25,.5);
 W.animatePoints(aura,t,.08,.8);W.animatePoints(aura2,t,.06,.9);
 const near=Math.max(0,Math.min(1,(46-Math.hypot(camera.position.x,camera.position.z+38))/22));
 W.animatePoints(waste.userData.embers,t,.07+near*.12,.6);
 waste.userData.ru.t.value=t;palace.userData.hu.t.value=t;palace.userData.rings.forEach((r,i)=>{r.rotation.z=t*(.3+i*.12)*(i%2?-1:1);});
 gen2.userData.tick(t);shafts.forEach(s=>s.material.uniforms.t.value=t);if(ws.userData.door){const dg=hover&&hover.userData.id==='workshop'?.32:(Math.hypot(nav.x-WS.x,nav.z-WS.z)<11?.1:0);ws.userData.door.material.opacity+=(dg-ws.userData.door.material.opacity)*.15;}if(ws.userData.holo){const hs=hover&&hover.userData.id==='sign'?1.12:1;ws.userData.holo.scale.setScalar(ws.userData.holo.scale.x+(hs-ws.userData.holo.scale.x)*.2);}if(palace.userData.gen2){const G=palace.userData.gen2,b=.55+.45*Math.sin(t*.9);G.gu.t.value=t;G.pipes.forEach(l=>l.intensity=6+18*b);G.lb.material.opacity=.55+.3*Math.sin(t*1.7);}if(palace.userData.pillars)palace.userData.pillars.forEach(w=>{w.rotation.y=w.userData.dir*t*.25;});
 wasteLight.intensity=24+near*22+Math.sin(t*2)*4;
 waste.userData.rings.forEach(({rg,off})=>{const ph=((t*.12+off)%1);rg.scale.setScalar(6+ph*60);});
 safe('kiln',()=>kiln&&kiln.tick(t,dt));
 safe('workshop',()=>{ws.userData.partyK=party&&party.on?1:0;{const tk=TOKR||(TOKR=relics.list.find(q=>q.it.id==='tokamak'));ws.userData.powK=tk&&tk.pw?tk.pw.p:0;}ws.userData.tick(t,dt);});
 talG.rotation.z=Math.sin(t*1.4)*.1;talG.rotation.x=Math.cos(t*1.1)*.05;
 // 去處／法寶名牌
 let shown=false;if(inMode==='explore'&&hover&&!sealOn){const u=hover.userData;let nm;hover.getWorldPosition(pv);
  if(u.id==='relic'){const r=relics.list[u.idx];nm=[r.it.name,nav.alt>5?'點選飛過去':'點選或按 E 飛昇細看'];pv.y+=r.it.small?.9:r.it.size*.6;}else if(u.id==='zip'){const c=zipnet.cables[u.c];nm=['滑索 → '+(u.end?c.a:c.b).n,'點一下掛上去滑過去'];pv.y+=.9;}else{nm=NAMES[u.id];if(u.id==='palace')pv.set(0,34,W.PALACE_Z+6);if(u.id==='workshop')pv.y+=4.6;if(u.id==='talisman')pv.y+=1.6;if(u.id==='realm')pv.y+=1.2;if(u.id==='site')pv.y+=1.8;if(u.id==='party')pv.set(PARTY.x,PARTY.y+2.6,PARTY.z);}
  pv.project(camera);if(pv.z<1&&nm){label.style.left=(pv.x*.5+.5)*innerWidth+'px';label.style.top=Math.max(120,(-pv.y*.5+.5)*innerHeight)+'px';label.firstElementChild.textContent=nm[0];label.lastElementChild.textContent=nm[1];shown=true;}}
 label.style.opacity=shown?1:0;label.style.pointerEvents=shown?'auto':'none';
 if(bokeh){const tf=inMode==='inspect'?insCam.dist:(isInside()?5:15+nav.alt);focus+=(tf-focus)*Math.min(1,dt*3);bokeh.uniforms.focus.value=focus;bokeh.uniforms.aperture.value=inMode==='inspect'?.00014:.00009*Math.max(0,1-nav.alt/12);}
 {const te=(inMode==='inspect'?.82:1-.4*near+.25*Math.min(1,nav.alt/30))*(1-(party?party.k:0)*(SHOWX?.62-.22*FIELD.lum:.5))*(REC?1+.38*recRealmK():1);/* 錄影模式在劍境裡曝光多給一點（直式畫面那段偏暗）；訪客看到的亮度不變 */EXPO+=(te-EXPO)*Math.min(1,dt*2);renderer.toneMappingExposure=EXPO*(1-.94*(party&&party.on&&DO.on&&!RMOTION&&!$('deskCalm').checked?DO.dark:0));/* drop 前靜音全場壓黑 */if(bloom)bloom.strength=(mobile?.95:.5)*(1-.45*near);}
 safe('rig',()=>rigTick(dt));worldEnv(t);safe('gate',()=>gateTick(dt,t));
 if(window.__df&&__df.camFix)__df.camFix(camera);   /* 測試截圖用：覆寫鏡頭 */
 if(composer)composer.render(dt);else renderer.render(scene,camera);}
/* 破禁還在演的時候做完這兩件事，而且拆成很多小步，每一步之間讓出一格，破禁動畫才不會一頓一頓：
   一、shader 分批編（場景最上層一組一批）；二、模型和貼圖分批送進顯示卡（每格只畫幾樣東西，照上一格花的時間調整份量） */
function recRealmK(){const R=W.REALM,e=((nav.x-R.x)/R.rx)**2+((nav.z-R.z)/R.rz)**2;return 1-W.sm(.9,1.5,e);}
const nextFrame=()=>new Promise(r=>{const t=setTimeout(r,80);requestAnimationFrame(()=>{clearTimeout(t);r();});});
/* 錄影模式（?rec=1）：先把全部法寶載進來，跟場景一起編好、送進顯示卡，錄的時候走到哪裡、開陣升空都不會因為臨時載模型而停格。訪客不走這裡，照舊走近才載 */
if(REC){try{for(const r of relics.list)if(r.state==='idle'&&!r.failed){await relics.load(r);await nextFrame();}}catch(e){console.warn('rec preload',e);}window.__dfRecPre=relics.list.filter(r=>r.state==='ready').length;}
try{const ps=[];for(const c of scene.children.slice()){let has=false;c.traverse(o=>{if(o.material)has=true;});if(!has)continue;ps.push(compileFor(c));setProgAll(.92+.03*ps.length/scene.children.length);await nextFrame();}await Promise.all(ps);}catch(e){console.warn('compile',e);}
try{const objs=[];scene.traverseVisible(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.material&&o.material.visible!==false){if(PHONE){let c=o;while(c.parent&&c.parent!==scene)c=c.parent;if(topWorld(c)!==curWorld())return;}/* 手機只把現在這個世界送進顯示卡 */objs.push(o);}});const fc=objs.map(o=>o.frustumCulled),t0=performance.now();for(const o of objs)o.visible=false;
 const tgt=composer?composer.renderTarget1:null;let i=0,k=1;while(i<objs.length&&performance.now()-t0<(REC?30000:12000)/* 錄影模式等它全部畫完 */){const a=i,t=performance.now();for(;i<a+k&&i<objs.length;i++){objs[i].visible=true;objs[i].frustumCulled=false;}
  try{renderer.setRenderTarget(tgt);renderer.render(scene,camera);}catch(e){}renderer.setRenderTarget(null);const d=performance.now()-t;for(let j=a;j<i;j++){objs[j].visible=false;objs[j].frustumCulled=fc[j];}k=Math.max(1,Math.min(40,Math.round(k*Math.min(2,14/Math.max(d,1)))));/* 每格目標 14 毫秒：上一格太久就少放幾樣，很快就多放幾樣 */setProgAll(.95+.05*i/objs.length);await nextFrame();}
 objs.forEach((o,j)=>{o.visible=true;o.frustumCulled=fc[j];});window.__dfWarm={n:objs.length,ms:Math.round(performance.now()-t0)};}catch(e){console.warn('warm',e);}
setProgAll(1);
loop();
window.__df={DIR,PT,FIELD,SPAWN:SP,zone,switchWorld,worldOf,get curWorld(){return curWorld();},onWorld:null,onGate:null,GATES:W.GATES,OX,outTerrain,outFlora,goto:gotoRelic,gotoStop,wayfind,setFly,setFlyMax:v=>{v=+v;if(isFinite(v)&&v>0)FLYMAX=Math.min(ALT_MAX,v);if(nav.alt>FLYMAX&&!glide&&!zr&&!perch)nav.alt=FLYMAX;},get canFly(){return canFly;},get flyMax(){return FLYMAX;},onFlyDenied:null,H:W.H,get guide(){return {t:guideT,done:guideDone};},navOK:(x,z)=>allowedG(x,z),safeSpot,resetView,get stuck(){return {stuck:stuckN,out:outN,rescue:!!rescue,t:+stuckT.toFixed(2),why:stuckW,glide:!!glide,mode:inMode,zr:!!zr,keys:Object.keys(keys).filter(k=>keys[k]).join('')};},REC,outroGo,get outro(){return outro;},get joy(){return joy;},get wheel(){return WH;},get flyV(){return flyV;},rig,realm,zipnet,zipGo,get zr(){return zr;},get perch(){return perch;},kiln,music,perf:PERF,renderer,setHud,palaceObj:palace,treeObj:tree,get towers(){return FIELD.towers;},why:(nx,ny)=>{mv.set(nx,ny);ray.setFromCamera(mv,camera);return ray.intersectObjects(hot,false).map(h=>{const u=h.object.userData,it=u.id==='relic'?relics.list[u.idx].it:null;return [it?it.id:u.id,+h.distance.toFixed(1),it?blocked(h,Math.max(1.5,it.size*.5),it.roof,it.wall):blocked(h,1.5),it?+(it.size*1.2+26+nav.alt*2+(it.roof?30:0)).toFixed(1):0];});},zip,music,plates,ear,toggleEar,get earB(){return earB;},get party(){return party;},toggleParty,loadParty,PARTY,cast,scene,ws,pick:(x,y)=>{const o=pickAt(x,y);return o&&o.userData.id;},sealed:()=>sealOn,manual:v=>{manual=v;},step:(dt)=>{mt+=dt;frame(dt,mt);},info:()=>({...renderer.info.render,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures}),snap:()=>{nav.y=groundY(nav.x,nav.z)+1.7;syncLook();},look,nav,relics,camera,scene,renderer,endBreak:()=>{breakT=99;},act,setHover:o=>{hover=o;},breakSeal,wsWorld,WS,THREE};
gates.bind(window.__df);
if(!REC)try{attachPlay({df:window.__df,ui,relics,items,composer,phone:PHONE,hot,ground:groundY});}catch(e){console.warn('play',e);}   /* 圖鑑、拍照、記憶挑戰紀錄（play.js） */
