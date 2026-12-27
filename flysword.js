// 層羽御劍：劍境盡頭取劍，之後腳下出現層羽、可以飛。能不能飛、飛多高都由 main.js 管，這裡只在「真的拿到」之後呼叫 df.setFly(true)。
// 沒有任何網址參數可以跳過取劍。自發光材質，不加燈，不載模型檔。
import {V,C} from './flysword_geo.js';
import {REACH} from './eggs_data.js';
import {bladeMaterial,kindOf} from './flyblade.js';
import {OX} from './world.js';
export const SPOT=[OX-60,2];   // 魔杵側後方、大劍和匕首兩座展台前面的空地（離魔杵 6.4 公尺；從步道看過去偏在魔杵左邊，光柱不疊在它上面，里子 12/26）
export const CAP={desk:58,phone:24};   // 手機空中模型用量實測最高 70 MB（12/26，模擬 iPhone）
// 站在劍上（里子 12/27：「劍太擋畫面了 露一點點有透視的劍尖就好 像真的站在上面一樣」）：劍平躺在眼睛正下方 1.6 m、劍尖朝前，劍尖停在畫面下緣往上 13.5% 的地方。
// 看的角度變了就跟著鏡頭俯仰，往下看也不會佔到畫面中間；抬頭超過 0.2 弧度後留在原處，自然離開畫面
export const FOOT={eye:1.6,len:2.4,wide:2.2,top:.135,up:.2};
export function footPose(pitch,fov){const d=Math.min(9,FOOT.eye/((1-2*FOOT.top)*Math.tan(fov*Math.PI/360)));return {pitch:Math.min(pitch,FOOT.up),y:-FOOT.eye,z:FOOT.len/2-d};}   // z：劍的中心在鏡頭前後多遠（負的在前面）
export function createFlySword({df,THREE,scene,camera,hot,ground,phone,calm,ui,eggs,found,owned,onTake}){
 /* 晚一步顯示（主線呼叫完會接著放自己的提示），幾秒後收掉；期間換成別的提示就不動它 */const now=()=>{const h=document.querySelector('#hint span');return h?h.textContent:'';},say=(t,ms)=>setTimeout(()=>{ui.hint(t);const mine=now();setTimeout(()=>{if(now()===mine)ui.hint('');},ms);},0);
 /* 手機版御劍先關著（里子：手機「空中記憶體測過才開」）；網址帶 ?fly=1 才開。這個參數只決定手機能不能御劍，還是要先取劍 */
 const can=!phone||new URLSearchParams(location.search).get('fly')==='1',SOON='層羽已收進圖鑑，手機版御劍即將開放';
 const offer=typeof df.setFly==='function',deny0=()=>{if(!df.perch)say('洞府裡用走的，也可以搭滑索。',3500);};
 if(!offer){df.onFlyDenied=deny0;return null;}
 df.setFlyMax&&df.setFlyMax(phone?CAP.phone:CAP.desk);
 const geo=new THREE.BufferGeometry(),col=new THREE.Color(),ca=new Float32Array(C.length);for(let i=0;i<C.length;i+=3){col.setRGB(C[i]/99,C[i+1]/99,C[i+2]/99,THREE.SRGBColorSpace);col.toArray(ca,i);}
 geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V.map(v=>v/1000)),3));geo.setAttribute('color',new THREE.BufferAttribute(ca,3));
 const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}),add=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false});
 // 取劍點：劍尖朝下立著、面向訪客輕擺的劍影、地上一圈光、一道從步道就看得到的光柱
 const gy=ground(SPOT[0],SPOT[1]),spot=new THREE.Group(),blade=new THREE.Mesh(geo,mat),ring=new THREE.Mesh(new THREE.RingGeometry(1.15,1.24,64),add(0xb98cff,.8)),beam=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,16,8,1,true),add(0xb98cff,.3));
 spot.position.set(SPOT[0],gy,SPOT[1]);const BY=1.75;blade.scale.setScalar(2.9);blade.position.y=BY;blade.rotation.order='YXZ';blade.rotation.x=-Math.PI/2;ring.rotation.x=-Math.PI/2;ring.position.y=.08;beam.position.y=11.6;/* 從劍柄上方開始，不蓋住劍身 */spot.add(blade,ring,beam);scene.add(spot);
 blade.onBeforeRender=()=>{const c=camera.position,t=performance.now()/1000,q=calm();blade.rotation.y=Math.atan2(c.x-SPOT[0],c.z-SPOT[1])+(q?0:Math.sin(t*.6)*.45);blade.position.y=BY+(q?0:Math.sin(t*1.2)*.08);};
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,3.1,10),new THREE.MeshBasicMaterial({visible:false})),tv=new THREE.Vector3(),cast=hit.raycast;hit.position.set(SPOT[0],gy+BY,SPOT[1]);hit.userData={id:'egg',egg:'fly',go:take};
 hit.raycast=function(r,out){if(!owned()&&camera.getWorldPosition(tv).distanceTo(hit.position)<REACH)cast.call(this,r,out);};scene.add(hit);hit.updateMatrixWorld();hot.push(hit);
 // 腳下的劍：跟著鏡頭轉，轉彎時慢一點點、微微側傾；減少動態時完全跟著鏡頭
 /* 腳下這把用自己的材質（flyblade.js）：刃口亮邊、中脊、光槽、反光 */const fgeo=geo.clone(),kd=new Float32Array(C.length/3);for(let i=0;i<kd.length;i++)kd[i]=kindOf(C[i*3]/99,C[i*3+1]/99,C[i*3+2]/99);fgeo.setAttribute('kind',new THREE.BufferAttribute(kd,1));fgeo.deleteAttribute('color');
 const foot=new THREE.Mesh(fgeo,bladeMaterial(THREE,scene.fog?scene.fog.color:new THREE.Color(0x04070c))),e=new THREE.Euler(0,0,0,'YXZ'),qq=new THREE.Quaternion(),pp=new THREE.Vector3(),ss=new THREE.Vector3();foot.frustumCulled=false;foot.matrixAutoUpdate=foot.matrixWorldAutoUpdate=false;foot.matrixWorld.makeScale(0,0,0);scene.add(foot);let k=0,last=0,yaw0=null,roll=0,lag=0;
 const flying=()=>owned()&&df.nav.alt>.6&&!df.zr&&!df.perch&&!df.relics.ins.on;
 /* 在空中，提示字往上移到畫面中段偏下，不蓋住劍尖 */const st0=document.createElement('style');st0.textContent='html.flyTip #hint{bottom:30%!important;padding-right:12px!important}';document.head.appendChild(st0);let tip=false;const tipTick=()=>{const w=flying()||now().startsWith('可以飛了');if(w!==tip){tip=w;document.documentElement.classList.toggle('flyTip',w);}};
 foot.onBeforeRender=()=>{const t=performance.now()/1000;if(t-last>.004){tipTick();const dt=Math.min(.1,t-last);last=t;k+=((flying()?1:0)-k)*Math.min(1,dt*6);const y=df.nav.yaw,dy=yaw0===null?0:y-yaw0;yaw0=y;if(calm())roll=lag=0;else{const v=dy/dt,q=Math.min(1,dt*5);roll+=(Math.max(-.12,Math.min(.12,v*.09))-roll)*q;lag+=(Math.max(-.025,Math.min(.025,-v*.018))-lag)*q;}}
  if(k<.02){foot.matrixWorld.makeScale(0,0,0);return;}const o=footPose(df.nav.pitch,camera.fov);qq.setFromEuler(e.set(o.pitch,df.nav.yaw+lag,0));pp.set(0,o.y-(1-k)*1.2+(calm()?0:Math.sin(t*1.5)*.012),o.z).applyQuaternion(qq).add(camera.position);foot.matrixWorld.compose(pp,qq.setFromEuler(e.set(o.pitch,df.nav.yaw+lag,roll)),ss.set(FOOT.len*FOOT.wide,FOOT.len,FOOT.len));};
 // 空中標記：還沒找到的藏寶點（綠）和滑索站（金），大小不隨遠近變，升空才亮
 const pts=[],cols=[],st=(df.zipnet&&df.zipnet.stations)||[];for(const g of eggs)pts.push([g.pos[0],ground(g.pos[0],g.pos[1])+g.h,g.pos[1]]);for(const s of st)pts.push([s.top.x,s.top.y+.6,s.top.z]);
 const mk=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:phone?9:8,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,map:dot(THREE),blending:THREE.AdditiveBlending}));mk.frustumCulled=false;
 mk.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pts.flat()),3));mk.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(pts.length*3),3));mk.onBeforeRender=()=>{mk.material.opacity=owned()?Math.max(0,Math.min(1,(df.nav.alt-4)/4)):0;};if(pts.length)scene.add(mk);
 function paint(){const a=mk.geometry.attributes.color;for(let i=0;i<pts.length;i++){const g=i<eggs.length;if(g&&found(eggs[i].id))a.setXYZ(i,0,0,0);else g?a.setXYZ(i,.45,1,.8):a.setXYZ(i,1,.75,.35);}a.needsUpdate=true;const on=owned();blade.visible=beam.visible=!on;ring.material.opacity=on?.2:.8;}
 const tell=()=>say(phone?'可以飛了：按「導覽」升空':'可以飛了：按住空白鍵升空，C 下降，0 回到地面',8000);
 function take(){if(owned())return;onTake();paint();if(can){df.setFly(true);tell();}else say(SOON,8000);}
 let tl=-1e9;df.onFlyDenied=()=>{const n=performance.now();/* 站在滑索站上時，主線的「搭滑索下山」比較要緊 */if(df.perch||n-tl<6000||(owned()&&can))return;tl=n;say(owned()?SOON:'還不能飛。劍境盡頭有一把發光的劍',5000);};
 df.setFly(!!owned()&&can);paint();
 return {spot,blade,foot,hit,mk,paint,flying,can,get k(){return k;}};}
function dot(THREE){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);}
