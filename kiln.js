// 煉器環・開爐（里子 12/25 選的體驗）：站到環下按 R 或點「開爐」，照工作室的八道工序走一遍，最後「啟」出爐，隨機招來一件公開的法寶細看。
// 不新增場景燈，全部用自發光材質和疊加的面片；手機省電檔不放火花。
import * as THREE from 'three';
const STEPS=[['象','象成於心'],['骨','點線為筋，曲面為骨'],['絲','千層吐絲，寸寸成形'],['魄','幽光入液，魄凝於池'],['礪','去其糙疵，乃見鋒芒'],['彩','五色敷之，形神始具'],['光','一燈入竅，萬象生輝'],['音','低吟若雷，萬籟同震'],['啟','爐火既成，法寶自出']];
const DUR=2.6,LAST=2.4,LINK='https://lilicocostudio.github.io/';
const NOTE=[196,220,247,262,294,330,370,392,523];
export function createKiln(O){const {ws,relics,camera,glowTex,lite,nav,mode,center=[0,7.3,-14.5]}=O;
 const S={on:false,t:0,step:-1,near:false,last:null,fired:false,shown:false};ws.userData.kiln={k:0,hide:false};
 // ---- 環心的晶體 ----
 const K=new THREE.Group();K.position.set(...center);K.visible=false;ws.add(K);
 const geo=new THREE.OctahedronGeometry(1,1);geo.scale(.85,1.55,.85);
 const wire=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x9dffe2,transparent:true,opacity:0,fog:false}));
 const solidM=new THREE.MeshStandardMaterial({color:0x8f9aa6,metalness:.15,roughness:.5,flatShading:true,transparent:true,opacity:0,emissive:0x6fd8c0,emissiveIntensity:.22}),solid=new THREE.Mesh(geo,solidM);
 const liquid=new THREE.Mesh(new THREE.CircleGeometry(2.3,40),new THREE.MeshBasicMaterial({color:0x9a6cff,transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));liquid.rotation.x=-1.5708;
 const N=lite?0:90,sp=new Float32Array(N*3);for(let i=0;i<N;i++){const a=Math.random()*6.2832,b=Math.acos(2*Math.random()-1),r=1.3+Math.random()*.9;sp[i*3]=Math.sin(b)*Math.cos(a)*r;sp[i*3+1]=Math.cos(b)*r*1.4;sp[i*3+2]=Math.sin(b)*Math.sin(a)*r;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const sparks=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffd9a0,size:.13,map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
 K.add(wire,solid,liquid,sparks,flash);
 // ---- 介面：名牌、開爐按鈕、每一道的字和銘文、出爐後卡片上的兩行 ----
 const css=document.createElement('style');css.textContent=`#kilnTag{position:fixed;z-index:9;transform:translate(-50%,-50%);padding:4px 12px;border:1px solid rgba(160,230,200,.45);background:rgba(10,26,28,.78);color:#eafff6;font-family:"GenWan",serif;font-weight:600;font-size:13px;letter-spacing:.14em;pointer-events:none;display:none;white-space:nowrap}
#kilnBtn{position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;padding:10px 26px;border:1px solid rgba(160,230,200,.55);border-left:4px solid #c9b26f;background:linear-gradient(rgba(14,40,36,.9),rgba(10,26,28,.94));color:#eafff6;font-family:"GenWan",serif;font-weight:600;font-size:15px;letter-spacing:.14em;display:none;cursor:pointer;min-height:44px}
#kilnWord{position:fixed;left:0;right:0;top:20%;z-index:9;text-align:center;pointer-events:none;opacity:0;transition:opacity .35s}#kilnWord b{display:block;font-family:"GenWan",serif;font-weight:600;font-size:min(22vw,120px);line-height:1.1;color:#eafff6;text-shadow:0 0 22px rgba(120,255,220,.55)}#kilnWord span{display:block;margin-top:8px;font-family:"NotoSerifTC",serif;font-weight:400;font-size:16px;letter-spacing:.2em;color:#c8e8dc}#kilnWord i{display:block;margin-top:10px;font-style:normal;font-family:"NotoSansTC",sans-serif;font-size:11px;color:#8fa8a0}
#slipKiln{font-family:"NotoSansTC",sans-serif;font-size:12px;color:#c9b26f;margin-bottom:6px;display:none}#slipOrder{display:none;margin-left:8px;text-decoration:none}body.hudOff #kilnBtn,body.hudOff #kilnTag{display:none!important}`;document.head.appendChild(css);
 const mk=(tag,id,html)=>{const e=document.createElement(tag);e.id=id;if(html)e.innerHTML=html;document.body.appendChild(e);return e;};
 const tag=mk('div','kilnTag','煉器環・開爐'),btn=mk('button','kilnBtn','開爐（R）'),word=mk('div','kilnWord','<b></b><span></span><i>Esc 取消</i>');btn.type='button';
 const slip=document.getElementById('slip'),h2=slip&&slip.querySelector('h2');let sk=null,so=null;
 if(h2){sk=document.createElement('div');sk.id='slipKiln';slip.insertBefore(sk,h2);so=document.createElement('a');so.id='slipOrder';so.href=LINK;so.target='_blank';so.rel='noopener';so.innerHTML='<button type="button">想訂做一件？</button>';slip.appendChild(so);}
 btn.addEventListener('click',e=>{e.stopPropagation();start();});
 const wp=new THREE.Vector3(),v=new THREE.Vector3(),C1=new THREE.Color(.66,.6,.8),C2=new THREE.Color(1,.76,.48);
 function reset(){K.visible=false;ws.userData.kiln.k=0;ws.userData.kiln.hide=false;word.style.opacity=0;S.on=false;S.step=-1;wire.material.opacity=0;solidM.opacity=0;liquid.material.opacity=0;sparks.material.opacity=0;flash.material.opacity=0;}
 function start(){if(S.on||!S.near||mode()!=='explore')return false;S.on=true;S.t=0;S.step=-1;S.fired=false;K.visible=true;K.scale.setScalar(1);solid.scale.set(1,1,1);solidM.color.setHex(0x8f9aa6);solidM.emissive.setHex(0x6fd8c0);solidM.emissiveIntensity=.22;solidM.roughness=.5;ws.userData.kiln.hide=true;btn.style.display='none';return true;}
 function cancel(){if(!S.on)return false;reset();return true;}
 function pick(){const L=relics.list.map((r,i)=>[r,i]).filter(([r])=>!r.it.pending&&!r.failed&&r.it.id!==S.last&&(r.it.glb||r.it.proc));if(!L.length)return -1;const [r,i]=L[Math.floor(Math.random()*L.length)];S.last=r.it.id;S.name=r.it.name;return i;}
 function tick(t,dt){
  ws.localToWorld(wp.set(center[0],1.3,center[2]));const d=Math.hypot(nav.x-wp.x,nav.z-wp.z),explore=mode()==='explore';S.near=explore&&d<6.5&&nav.alt<6;
  btn.style.display=S.near&&!S.on?'block':'none';
  // 名牌：走進廠房、看得到環的時候浮在環的下緣
  if(explore&&d<22&&!S.on){ws.localToWorld(v.set(center[0],center[1]-2.1,center[2])).project(camera);if(v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1){tag.style.display='block';tag.style.left=((v.x+1)/2*innerWidth)+'px';tag.style.top=((1-v.y)/2*innerHeight)+'px';}else tag.style.display='none';}else tag.style.display='none';
  // 出爐後卡片上的「此爐煉出」和訂做按鈕：送回法寶就收掉
  if(S.shown&&mode()!=='inspect'&&!S.wait){S.shown=false;if(sk)sk.style.display='none';if(so)so.style.display='none';}
  if(S.wait&&mode()==='inspect')S.wait=false;
  if(!S.on)return;if(!explore||d>11){cancel();return;}
  S.t+=dt;const total=DUR*8+LAST,i=Math.min(8,Math.floor(S.t/DUR)),u=i<8?(S.t-i*DUR)/DUR:Math.min(1,(S.t-DUR*8)/LAST),e=u*u*(3-2*u);
  if(i!==S.step){S.step=i;word.querySelector('b').textContent=STEPS[i][0];word.querySelector('span').textContent=STEPS[i][1];word.style.opacity=1;if(O.music&&O.music.blip)O.music.blip(NOTE[i],i===8?1.6:.6,i===8?.07:.045);}
  ws.userData.kiln.k=Math.min(1,S.t/(DUR*3));K.rotation.y+=dt*(.6+ws.userData.kiln.k*1.6);
  if(i===0){wire.material.opacity=e*.9;}                                   // 象：線框浮出來
  else if(i===1){solidM.opacity=e*.9;wire.material.opacity=.9-.55*e;solid.scale.set(1,.16,1);}   // 骨：實體成形
  else if(i===2){solid.scale.y=.16+.84*e;}                                 // 絲：一層層長高
  else if(i===3){liquid.position.y=-1.7+3.3*e;liquid.material.opacity=.55*Math.sin(u*Math.PI);solidM.color.setHex(0x8f9aa6).lerp(C1,e*.5);}   // 魄：液面掃過
  else if(i===4){liquid.material.opacity=0;sparks.material.opacity=Math.sin(u*Math.PI);sparks.rotation.y+=dt*5;sparks.scale.setScalar(1+.5*u);solidM.roughness=.5-.28*e;}   // 礪：火花
  else if(i===5){sparks.material.opacity=0;solidM.color.setHSL((.48+u*.9)%1,.62,.5+.06*Math.sin(u*9));if(u>.92)solidM.color.setHex(0x9fd8c8);}   // 彩：上色
  else if(i===6){solidM.emissive.setHex(0x6fd8c0).lerp(C2,e);solidM.emissiveIntensity=.22+e*.55;}                          // 光：亮燈
  else if(i===7){const s=1+.05*Math.sin(t*46)*e;K.scale.set(s,1/s,s);solidM.emissiveIntensity=.77+.18*Math.sin(t*23);}   // 音：震動
  else{K.scale.setScalar(1);flash.scale.setScalar(.5+e*16);flash.material.opacity=u<.35?u/.35:Math.max(0,1-(u-.35)/.65);solidM.opacity=.9*(1-e);wire.material.opacity=.35*(1-e);
   if(u>.5&&!S.fired){S.fired=true;const j=pick();word.style.opacity=0;if(j>=0){if(sk){sk.textContent='此爐煉出：'+S.name;sk.style.display='block';}if(so)so.style.display='inline-block';S.shown=true;S.wait=true;relics.inspect(j);}}
   if(u>=1){reset();}}
  if(S.t>=total+.1&&S.on)reset();}
 return {tick,start,cancel,get on(){return S.on;},get near(){return S.near;},get step(){return S.step;},S};}
