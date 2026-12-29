import {liteLoader} from './lite.js';import {createStream,PHONE_GLB} from './stream.js';import {petPrep,petStep,petAfter} from './pets.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/DRACOLoader.js';
import {H} from './world.js';import {OX} from './world.js';const groundH=(x,z)=>H(x,z);
const ORB=[0x35e06a,0xf2d23a,0xf03a2e,0x3a7bff,0xa24dff];   // 綠→黃→紅→藍→紫→關
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
// 鎮府法寶：巨型道具立在洞府四周；走近才載入、亮起並浮出玉簡；點選後原地飛昇細看
export function createRelics(ctx){
 const {scene,camera,items,ui,glowTex,wsMatrix,env}=ctx;
 const loader=liteLoader(new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./vendor/draco/')),!!globalThis.__dfPhone),texL=new THREE.TextureLoader();
 const list=[],hits=[];let active=0,idleReq=false;
 const stone=new THREE.MeshStandardMaterial({color:0x23262e,roughness:.95,flatShading:true});
 const roam=new THREE.PointLight(0xffffff,0,26,1.6);scene.add(roam);
 items.forEach((it,i)=>{
  const g=new THREE.Group(),tone=new THREE.Color(it.tone||'#9ab');let hit;
  if(it.small){const p=new THREE.Vector3(it.local[0],it.local[1],it.local[2]).applyMatrix4(wsMatrix);g.position.copy(p);
   const q=new THREE.Quaternion().setFromRotationMatrix(wsMatrix);g.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),it.local[3]||0));
   hit=new THREE.Mesh(new THREE.BoxGeometry(it.hitW||it.size*1.15,it.size*1.15,.5)/* hitW：細長的小件（燭台、盔甲）點擊範圍照實際寬度，不然會蓋到隔壁 */,new THREE.MeshBasicMaterial({visible:false}));
  }else{let [x,z]=it.pos,y=it.gy!==undefined?it.gy:H(x,z);   /* gy：指定地面高度（兵器架兩段要同高） */if(it.roof){const p=new THREE.Vector3(it.roof[0],it.roof[1],it.roof[2]).applyMatrix4(wsMatrix);x=p.x;y=p.y;z=p.z;it.pos=[x,z];}   /* 放在煉器坊屋頂的大件：roof 是煉器坊自己座標裡的位置 */if(it.hall){const p=new THREE.Vector3(it.hall[0],it.hall[1],it.hall[2]).applyMatrix4(wsMatrix);x=p.x;y=p.y;z=p.z;it.pos=[x,z];}   /* 放在煉器坊大廠房裡的大件：hall 是煉器坊自己座標裡的位置和朝向，點擊照室內規則（人在裡面才點得到） */
   g.position.set(x,y,z);if(it.wall)g.quaternion.setFromRotationMatrix(wsMatrix);/* 嵌在煉器坊牆上的：跟房子同一個朝向 */else if(it.hall)g.quaternion.setFromRotationMatrix(wsMatrix).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),it.hall[3]||0));else g.rotation.y=(it.rot!==undefined?it.rot:Math.atan2((it.world==='out'?OX:0)-x,10-z))+(it.turn||0);
   const r=it.baseR||Math.max(2.2,it.size*.36);/* baseR：台座半徑另外指定（旁邊有東西、放不下預設大小時） */
   if(it.stand){   // 金屬台座：把桌上型的展品架高，前面有階梯，檯面邊緣一圈青光
    const h=it.stand,w=it.size*1.16,d=it.size*.74,met=new THREE.MeshStandardMaterial({color:0x2a3038,metalness:.85,roughness:.38,envMap:env,envMapIntensity:1.6}),dk=new THREE.MeshStandardMaterial({color:0x101318,metalness:.7,roughness:.55}),lit=new THREE.MeshBasicMaterial({color:tone.clone().multiplyScalar(1.5),fog:false});
    const B=(x,y,z,sx,sy,sz,m,ry=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);b.rotation.y=ry;g.add(b);return b;};
    B(0,h+.47,0,w,.26,d,met);B(0,h+.3,0,w*.94,.1,d*.9,dk);B(0,h+.38,d/2+.02,w*.96,.05,.04,lit);B(0,h+.38,-d/2-.02,w*.96,.05,.04,lit);B(w/2+.02,h+.38,0,.04,.05,d*.94,lit);B(-w/2-.02,h+.38,0,.04,.05,d*.94,lit);
    for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*(w/2-.45),z=sz*(d/2-.4),cr=Math.cos(g.rotation.y),sr=Math.sin(g.rotation.y),gy=Math.max(0,Math.min(.6,H(g.position.x+x*cr+z*sr,g.position.z-x*sr+z*cr)-g.position.y));/* gy：這隻腳底下的地比台座中心高多少，桌腳和腳墊從那裡長起來，不埋進坡裡；檯面高度不變 */B(x,(h+.3+gy)/2,z,.34,h+.3-gy,.34,met);B(x,gy+.09,z,.9,.18,.9,dk);const br=B(x-sx*.75,h*.55,z,1.9,.12,.12,dk);br.rotation.z=sx*.75;}
    B(0,h*.5,-d/2+.4,w-1.2,.14,.14,dk);B(0,h*.5,d/2-.4,w-1.2,.14,.14,dk);B(0,.5,0,1.5,1,1.1,dk);B(0,1.02,0,1.1,.05,.8,lit);for(let i=0;i<3;i++)B(-.45+i*.45,(h+.3)/2+.5,0,.09,h-.75,.09,met);
    const n=Math.ceil((h+.6)/.3);for(let i=0;i<n;i++)B(0,(i+.5)*(h+.6)/n-.02,d/2+.35+(n-1-i)*.36,2.2,(h+.6)/n,.38,i%2?met:dk);for(const sx of[-1,1]){const rl=B(sx*1.16,(h+.6)/2+.95,d/2+.35+(n-1)*.18,.07,.07,n*.36+.3,met);rl.rotation.x=Math.atan2(h+.6,n*.36);for(const k of[0,n-1])B(sx*1.16,(k+1)*(h+.6)/n+.45,d/2+.35+(n-1-k)*.36,.07,.95,.07,met);}
   }else if(!it.creature&&(!it.float||it.ped)/* ped：浮著的也要台座 */&&!it.roof&&!it.hall){const pl=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.15,.7,10),stone);pl.userData.ped=true;pl.position.y=(it.base??.6)-.35;/* base：台座檯面離地多高，預設 .6 */g.add(pl);}
   const ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.02,.05,6,48),new THREE.MeshBasicMaterial({color:tone.clone().multiplyScalar(.5)}));ring.rotation.x=Math.PI/2;ring.position.y=(it.base??.6)+.02;if(!it.creature&&(!it.float||it.ped)&&!it.stand&&!it.roof&&!it.hall){g.add(ring);g.userData.ring=ring;}
   // 未載入前：一道微光柱佔位
   const beam=new THREE.Mesh(new THREE.CylinderGeometry(r*.25,r*.5,it.size,12,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{c:{value:tone}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;void main(){gl_FragColor=vec4(c,.16*(1.-v.y)*(1.-v.y));}'}));
   beam.position.y=.6+it.size/2;g.add(beam);g.userData.beam=beam;
   hit=new THREE.Mesh(it.hitBox?new THREE.CylinderGeometry(it.hitBox[0],it.hitBox[0],it.hitBox[1],10):new THREE.CylinderGeometry(it.size*.42,it.size*.42,it.size*1.05,8),new THREE.MeshBasicMaterial({visible:false,side:2}));/* 雙面：人站進點擊範圍裡面（貼近大件法寶看細節）時也點得到；單面的話從裡面往外的射線會穿過去 */hit.position.y=it.hitBox?it.hitBox[2]:(it.float||0)+(it.stand||0)+it.size*.5+.4;
  }
  hit.userData={id:'relic',idx:i};g.add(hit);hits.push(hit);scene.add(g);
  list.push({it,g,hit,tone,state:'idle',model:null,glow:0,ph:i*1.7});
 });
 /* 兩根深色金屬立柱，從台座撐住牆面背後（管線牆，Mac 12/27）。放在模型的群組裡，細看轉動時跟著一起轉；柱子正面一條細光，顏色同台座光圈 */
 function buildPosts(it,m,o){const k=m.scale.x;let w=null;o.traverse(x=>{if(!w&&x.name===it.posts)w=x;});if(!w)return;m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(w).applyMatrix4(m.matrixWorld.clone().invert()),G=new THREE.Group();G.scale.setScalar(1/k);G.name='立柱';
  const met=new THREE.MeshStandardMaterial({color:0x2a3038,metalness:.85,roughness:.38,envMap:env,envMapIntensity:1.6}),dk=new THREE.MeshStandardMaterial({color:0x101318,metalness:.7,roughness:.55}),lit=new THREE.MeshBasicMaterial({color:new THREE.Color(it.tone).multiplyScalar(1.1),fog:false});
  const B=(x,y,z,sx,sy,sz,mt)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mt);q.position.set(x,y,z);G.add(q);},y0=-m.userData.h/2-(it.rise||0),y1=b.max.y*k+.1,yb=b.min.y*k,zb=b.min.z*k-.1;
  for(const s of [-1,1]){const x=(b.min.x+b.max.x)/2*k+s*((b.max.x-b.min.x)/2*k-.11);B(x,(y0+y1)/2,zb,.16,y1-y0,.2,met);B(x,y0+.05,zb,.5,.1,.56,dk);B(x,y1+.02,zb,.2,.05,.24,dk);B(x,(y0+yb)/2+.03,zb+.105,.035,yb-y0-.16,.02,lit);}
  B((b.min.x+b.max.x)/2*k,yb+.12,zb,(b.max.x-b.min.x)*k-.3,.09,.09,dk);
  /* 旁邊的小架子（it.arm）：兩根同色短支架，從牆框裡伸到架子背板後面，貼著背板 */
  if(it.arm){let a=null;o.traverse(x=>{if(!a&&x.name===it.arm)a=x;});if(a){const c=new THREE.Box3().setFromObject(a).applyMatrix4(m.matrixWorld.clone().invert()),x0=b.max.x*k-.06,x1=(c.min.x+c.max.x)/2*k,h=(c.max.y-c.min.y)*k;for(const f of [.24,.76])B((x0+x1)/2,c.min.y*k+h*f,c.min.z*k-.027,x1-x0,.06,.055,met);}}
  m.add(G);}
 function fit(o,size){const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());o.position.sub(c);const w=new THREE.Group();w.add(o);w.scale.setScalar(size/Math.max(sz.x,sz.y,sz.z));w.userData.h=sz.y*size/Math.max(sz.x,sz.y,sz.z);return w;}
 /* 每件法寶只載一次：r.p 是那次載入的 promise，載入中再被點到就等同一個 promise（以前載入中點下去會直接被丟掉） */
 function load(r){if(r.p)return r.p;if(r.failed||r.state!=='idle')return Promise.resolve();r.prog=0;active++;return r.p=load0(r).finally(()=>{active--;});}
 async function load0(r){r.state='loading';const it=r.it;
  try{let m;
   if(it.proc==='memory'){const b=buildMemory();r.mem=b.M;m=fit(b.g,it.size);}
   else if(it.glb){const gl=await loader.loadAsync((globalThis.__dfPhone&&PHONE_GLB[it.glb])||it.glb,e=>{if(e&&e.total)r.prog=Math.max(r.prog,Math.min(.85,e.loaded/e.total*.85));});r.prog=Math.max(r.prog,.88);const o=gl.scene;
    o.traverse(x=>{if(x.isMesh){const mt=x.material;if(!it.single)mt.side=2;/* single：官方遊戲模型有內層面（眼窩、毛領），維持單面 */if(mt.transparent)mt.depthWrite=false;if(!x.geometry.attributes.normal)x.geometry.computeVertexNormals();mt.envMapIntensity=it.env??(it.boost?4:2.2);if(mt.emissive&&mt.emissive.getHex()){if(it.emisCap&&mt.emissiveIntensity>1.01){mt.emissiveIntensity=Math.min(mt.emissiveIntensity,it.emisCap);mt.fog=false;}else mt.emissiveIntensity=it.emis??.3;}   /* emisCap：模型檔裡有寫發光強度的材質照檔案走、封頂在 emisCap；沒寫強度的維持 0.3 */
     if(it.creature&&!(mt.emissive&&mt.emissive.getHex())){const rc=new THREE.Color(it.rim||'#6c7ea6');mt.onBeforeCompile=sh=>{sh.uniforms.uRim={value:rc};sh.fragmentShader='uniform vec3 uRim;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rm=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);totalEmissiveRadiance+=uRim*rm*.85;}');};mt.customProgramCacheKey=()=>'rim';}   /* 生物身上一圈淡淡的邊緣光：夜裡看得出輪廓 */
     if(it.gain&&!mt.userData.gained){mt.userData.gained=true;const gn=it.gain[mt.name]??it.gain['*'];if(gn)mt.color.multiplyScalar(gn);}   /* 同一個材質多個零件共用，只乘一次 */   /* 夜景裡太暗的貼圖材質：照材質名字把底色提亮 */
     if(!it.boost)mt.roughness=Math.max(mt.roughness,.16);if(it.rough)mt.roughness=Math.max(mt.roughness,it.rough);
     if(it.boost){mt.emissive=r.tone.clone().multiplyScalar(.07);mt.roughness=Math.min(mt.roughness,.35);}
     if(it.worn&&/^blade/.test(x.name)){const main=/^bladeCB/.test(x.name);mt.customProgramCacheKey=()=>'worn'+main;mt.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
       sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;float wh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float wn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}float wS;float wE=0.;float wG=0.;')
        .replace('#include <color_fragment>','#include <color_fragment>\n{float sc=wn(vec2(vOP.x*900.,vOP.y*9.))*.6+wn(vec2(vOP.x*260.+vOP.y*40.,vOP.y*3.))*.4;float bl=wn(vOP.xy*14.);wS=sc;diffuseColor.rgb*=.72+.5*sc*bl;'+(main?'float ed=smoothstep(.108,.14,abs(vOP.x))+smoothstep(.02,.0,abs((vOP.y-.72)+(vOP.x-.02)*1.0))*.0;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.8,.84),ed*.8);float g1=(1.-smoothstep(.0025,.0045,abs(vOP.x+.0645)-.004))*step(-.385,vOP.y)*step(vOP.y,.444),g2=(1.-smoothstep(.0025,.0045,abs(vOP.x-.0613)-.004))*step(-.129,vOP.y)*step(vOP.y,.111);float gv=max(g1,g2);diffuseColor.rgb*=1.-.85*gv;wS=mix(wS,1.,gv)-ed*.5;wE=ed;float h1=(1.-smoothstep(.001,.003,abs(vOP.x+.0645-.0085)))*step(-.385,vOP.y)*step(vOP.y,.444),h2=(1.-smoothstep(.001,.003,abs(vOP.x-.0613-.0085)))*step(-.129,vOP.y)*step(vOP.y,.111);wG=max(h1,h2);':'')+'}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.085,.092,.11)*wE*(.6+.6*wS)+vec3(.1,.11,.13)*wG;')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(wS-.45)*.45,.12,.9);');};}
     /* 做舊金屬（魔杵，it.aged）：頂點色的紅色是「凸 1、平 .5、凹 0」（stl2glb 的 cavity 遮罩）。凹處近黑、平面是暗槍鐵色帶斑駁、稜線和刃緣擦出銀色；沿長軸的細刮痕同時改顏色和粗糙度；有幾塊帶冷紫 */
     /* 分區上色（火焰刀護手）：it.zone={y:[從,到],color,axis,only}，模型某個軸（預設 y）上這一段（0 是底、1 是頂）換成另一個顏色，其餘不變。寫進頂點色，原本的凹處壓暗保留 */
     if(it.zone&&(!it.zone.only||it.zone.only===x.name)){const g=x.geometry,AX=it.zone.axis||'y',GA=AX==='z'?'getZ':AX==='x'?'getX':'getY';g.computeBoundingBox();const bb=g.boundingBox,P=g.attributes.position,O=g.attributes.color,C=new THREE.BufferAttribute(new Float32Array(P.count*3),3),zc=new THREE.Color(it.zone.color),b=mt.color,H=bb.max[AX]-bb.min[AX];for(let i=0;i<P.count;i++){const f=(P[GA](i)-bb.min[AX])/H,z=f>=it.zone.y[0]&&f<=it.zone.y[1],r=O?O.getX(i):1,gg=O?O.getY(i):1,bl=O?O.getZ(i):1;C.setXYZ(i,z?r*zc.r/Math.max(b.r,.01):r,z?gg*zc.g/Math.max(b.g,.01):gg,z?bl*zc.b/Math.max(b.b,.01):bl);}g.setAttribute('color',C);mt.vertexColors=true;mt.needsUpdate=true;}
     /* 廢土做舊（盔甲，it.rusty）：整件壓成炭黑，表面有深淺斑駁和鏽紅色的塊，各材質鏽的多寡不同；同一組雜訊當高度做出凹凸。人台改深色，免得比盔甲搶眼 */
     if(it.rusty){const RU={plate:.75,platedark:.6,steel:.85,disc:.5,leather:.38,cloth:.3,web:.12,webdark:.1}[mt.name];if(mt.name==='form')mt.color.set(0x17171a);else if(RU!==undefined){if(mt.name==='steel'){mt.color.set(0x3b3632);mt.metalness=.7;}if(mt.name==='cloth')mt.color.set(0x2a0c0a);const ur={value:RU};mt.customProgramCacheKey=()=>'rusty';mt.onBeforeCompile=sh=>{sh.uniforms.uRu=ur;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
       sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform float uRu;float ah(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float an(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),f.x),f.y);}float an3(vec3 p){return (an(p.xy)+an(p.yz+7.3)+an(p.zx+3.1))/3.;}float aR=.7;float aH=0.;')
        .replace('#include <color_fragment>','#include <color_fragment>\n{float bl=an3(vOP*22.)*.55+an3(vOP*70.)*.45;float ru=smoothstep(.47,.7,an3(vOP*11.+5.)*.7+an3(vOP*48.+2.)*.3)*uRu;float sc=an3(vOP*260.);diffuseColor.rgb*=.26+.5*bl;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.10,.045)*(.5+.9*bl),ru);diffuseColor.rgb*=.8+.4*sc;aH=bl*.5+sc*.3+ru*.2;aR=clamp(.62+.3*bl+ru*.15,.4,.98);}')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=aR;')
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sp=-vViewPosition;vec3 dpx=dFdx(sp),dpy=dFdy(sp);float hx=dFdx(aH),hy=dFdy(aH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-.006*gr);}');};}}
     /* 遮罩上色（黑令牌，it.mask）：一張從浮雕高度算出來的遮罩圖（tools 外的 raw/e/tokmask.mjs 產生），從模型頂面正投影下去。紅色通道的地方（令字）塗暗紅亮漆，綠色通道的地方（框線、火焰紋）塗金，其餘維持黑石頭 */
     if(it.mask){x.geometry.computeBoundingBox();const bb=x.geometry.boundingBox,mk=texL.load(it.mask);mk.colorSpace=THREE.NoColorSpace;const um={value:mk},ub={value:new THREE.Vector4(bb.min.x,bb.min.z,bb.max.x-bb.min.x,bb.max.z-bb.min.z)},uy={value:bb.min.y+(bb.max.y-bb.min.y)*.42};mt.customProgramCacheKey=()=>'mask';mt.onBeforeCompile=sh=>{sh.uniforms.uMk=um;sh.uniforms.uBB=ub;sh.uniforms.uY=uy;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
       sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform sampler2D uMk;uniform vec4 uBB;uniform float uY;float mR=0.;float mG=0.;')
        .replace('#include <color_fragment>','#include <color_fragment>\n{vec2 q=vec2((vOP.x-uBB.x)/uBB.z,1.-(vOP.z-uBB.y)/uBB.w);vec4 k=texture2D(uMk,q)*step(uY,vOP.y);mR=k.r;mG=k.g*(1.-k.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.02,.03),mR);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.6,.24),mG);}')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,max(mR,mG));')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,mG);metalnessFactor=mix(metalnessFactor,.2,mR);');};}
     if(it.aged){mt.color.set(0xffffff);mt.metalness=1;mt.customProgramCacheKey=()=>'aged';mt.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
       sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;float ah(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float an(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),f.x),f.y);}float an3(vec3 p){return (an(p.xy)+an(p.yz+7.3)+an(p.zx+3.1))/3.;}float aR=.5;float aH=0.;float aF=0.;')
        .replace('#include <color_fragment>','{float m=vColor.r;float bl=an3(vOP*38.)*.6+an3(vOP*130.)*.4;float sc=an(vec2((vOP.x+vOP.z*1.7)*620.,vOP.y*9.))*.6+an(vec2((vOP.x*1.3-vOP.z)*260.+vOP.y*40.,vOP.y*5.))*.4;float flat_=smoothstep(.12,.46,m);float edge=smoothstep(.7,.97,m)*(.25+.75*smoothstep(.38,.66,bl));vec3 gun=vec3(.36,.37,.40)*(.5+1.*bl);gun=mix(gun,vec3(.34,.29,.55),smoothstep(.62,.9,an3(vOP*17.+4.))*.55);gun*=.62+.76*sc;float scr=smoothstep(.72,.9,sc)*flat_;vec3 col=mix(vec3(.012,.012,.016),gun,flat_);col=mix(col,vec3(.86,.87,.9),max(edge,scr*.5));col*=.6+.75*sc;col=mix(col,col*1.2,flat_);diffuseColor.rgb=col*.5;/* 白天的外府：天空和太陽比夜裡亮很多，壓一半才像暗槍鐵 */aH=sc*.7+bl*.3;aF=flat_*smoothstep(.35,.7,an3(vOP*11.+9.));aR=mix(.85,mix(.78,.5,bl),flat_);aR=mix(aR,.36,max(edge,scr*.6));aR+=(sc-.5)*.42;}')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(aR,.24,.95);')
        /* 高光壓縮：站在劍境幾盞兵器燈中間，亮金屬會整片爆白。暗部幾乎不變，越亮壓越多，最亮約 1.1 */
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{float hl=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));reflectedLight.directSpecular/=1.+hl*.9;}')
        /* 刮痕的凹凸：把高度（刮痕加斑駁）在螢幕上的變化換成法線偏移；再照視角加藍紫反光（越斜越明顯，只在幾塊區域） */
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sp=-vViewPosition;vec3 dpx=dFdx(sp),dpy=dFdy(sp);float hx=dFdx(aH),hy=dFdy(aH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-.03*gr);float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.6);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.7,.75,1.7)+vec3(.05,.03,.14),fr*aF*.85);}');};}
     if(it.gold){mt.color.set(0xe8c860);mt.metalness=1;mt.roughness=.3;mt.emissive=new THREE.Color(0x3a2a08);}}});
    if(it.flip)o.rotation.x=Math.PI;if(it.pose)o.rotation.set(it.pose[0],it.pose[1],it.pose[2]);
    if(it.cut){const rm=[];o.traverse(x=>{if(x.name&&x.name.includes(it.cut))rm.push(x);});rm.forEach(x=>x.removeFromParent());}if(it.nudge)for(const n of o.children)for(const k in it.nudge)if(n.name.startsWith(k))n.position.y+=it.nudge[k];/* nudge：最上層零件往上挪（牆面降低後，掛在下面的說明牌貼到牆緣，才不會插進台座） */   /* cut：模型裡不要的零件（管線牆垂到地上的電源線） */
    m=fit(o,it.size);if(it.posts)buildPosts(it,m,o);
   }else{const tex=await texL.loadAsync(it.photo);tex.colorSpace=THREE.SRGBColorSpace;const a=tex.image.width/tex.image.height,hh=a>1?it.size/a:it.size,ww=hh*a;
    m=new THREE.Group();const ph=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),new THREE.MeshBasicMaterial({map:tex,side:2,color:it.small?0xaaaaaa:0x6a6a6a}));m.add(ph);
    const fr=new THREE.Mesh(new THREE.BoxGeometry(ww+.12*it.size*.3,hh+.12*it.size*.3,.06*Math.max(1,it.size*.3)),new THREE.MeshStandardMaterial({color:it.small?0x4a321c:0x1c1f27,roughness:.8}));fr.position.z=-.04*Math.max(1,it.size*.3);m.add(fr);m.userData.h=hh;m.userData.photo=true;}
   if(it.rack)buildRack(r,m);else if(it.wrack)buildWRack(r,m,it.wrack);else if(it.wall){r.g.userData.beam.visible=false;}else if(!it.small){m.position.y=(it.creature||it.hall?-.04:(it.base??.6)+(it.rise||0))+(it.float||0)+(it.stand||0)+m.userData.h/2-(it.sink||0);r.g.userData.beam.visible=false;}
   // 晶球：內藏螢幕的發光球，球裡有流動的光紋；五色切換
   if(it.orbs&&m.children[0]){const inner=m.children[0];m.updateMatrixWorld(true);const inv=inner.matrixWorld.clone().invert(),u={t:{value:0},c:{value:new THREE.Color(ORB[0])},k:{value:1}},orbs=[];
    inner.traverse(n=>{if(n.name&&/^materiaTume/.test(n.name)){const b=new THREE.Box3().setFromObject(n).applyMatrix4(inv),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),rad=Math.min(s.x,s.y)*.4;
      const sp=new THREE.Mesh(new THREE.SphereGeometry(rad,24,16),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 p;varying vec3 n;varying vec3 e;void main(){p=position;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);e=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
       fragmentShader:'varying vec3 p;varying vec3 n;varying vec3 e;uniform float t,k;uniform vec3 c;float h(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}float ns(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 q=normalize(p)*2.6;float a=ns(q+vec3(0.,t*.35,t*.2)),b=ns(q*2.1-vec3(t*.3,0.,t*.25)+a*1.5);float fl=smoothstep(.35,.85,a*.55+b*.6);float fr=pow(1.-max(dot(n,e),0.),2.2);vec3 col=c*(.45+1.25*fl)+vec3(1.)*fl*fl*.3+c*fr*.7;gl_FragColor=vec4(col*k+vec3(.012)*(1.-k),1.);}'}));
      sp.position.copy(c);sp.name='晶球';n.add(sp);n.worldToLocal(sp.position.applyMatrix4(inner.matrixWorld));sp.scale.setScalar(1/n.getWorldScale(new THREE.Vector3()).x*inner.getWorldScale(new THREE.Vector3()).x);orbs.push(sp);const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:u.c.value,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));halo.scale.setScalar(rad*5.5);sp.add(halo);(r.halos||(r.halos=[])).push(halo);}});
    const ol=ctx.takeLight?ctx.takeLight(ORB[0],it.size*.9):new THREE.PointLight(ORB[0],0,it.size*.9);r.olHost=orbs[0];/* 燈等模型進場景那一刻才掛上去：先掛的話，模型還沒進場景的這段時間場景會少一盞燈，shader 又要重編 */r.orb={u,ol,idx:0,k:1,col:new THREE.Color(ORB[0])};}
   if(it.power)setupPower(r,m);if(it.creature)petPrep(r,m);r.prog=.95;
   if(it.bare){const gone=[];m.traverse(n=>{if(n.isMesh&&it.bare.includes(n.name))gone.push(n);});gone.forEach(n=>n.parent.remove(n));}
   /* 展場模型裡反應爐以外的廠房（發電區、變電、資料中心、熱管）搬到煉器坊屋頂的墊高機房上：另開一組掛在法寶底下，不跟牆上的反應爐一起縮放；材質上的啟動動畫照舊，所以會跟著依序亮 */
   if(it.roofPlant){const [cx,cy,cz,S]=it.roofPlant,P=new THREE.Group(),mv=[];m.traverse(n=>{if(n.isMesh&&['power','sub','dc','glow'].includes(n.name))mv.push(n);});mv.forEach(n=>P.add(n));if(r.pw){r.pw.steam.forEach(s=>P.add(s));r.pw.steamKeep=true;}P.scale.setScalar(S);P.position.set(cx-S*.36-it.roof[0],cy+S*.344-it.roof[1],cz+S*.03-it.roof[2]);P.visible=false;/* 編好 shader 才顯示（下面 compileFor 之後） */r.g.add(P);r.plant=P;
    /* 變電區的電弧：托卡馬克啟動後，變壓器頂上兩兩之間跳細電弧。只是抖動的折線加閃爍，不是燈。每條電弧隔一小段時間換一對端點、重新抖一次 */
    if(r.pw){const NA=4,SEG=9,CP=3,ap=new Float32Array(NA*SEG*2*3*CP),ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(ap,3));const am=new THREE.LineBasicMaterial({color:0xcfeaff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),al=new THREE.LineSegments(ag,am);al.frustumCulled=false;al.visible=false;P.add(al);
     /* 端點：變電區模型上比較高的地方（絕緣礙子、鐵塔頂），從頂點裡挑 */const AN=[];{const sm=mv.find(n=>n.name==='sub');if(sm){const g=sm.geometry;g.computeBoundingBox();const bb=g.boundingBox,q=g.attributes.position,C=new Map(),y0=bb.min.y+(bb.max.y-bb.min.y)*.45;for(let i=0;i<q.count;i++){const y=q.getY(i);if(y<y0)continue;const x=q.getX(i),z=q.getZ(i),k=Math.round(x/.035)+','+Math.round(z/.035),c=C.get(k);if(!c||c[1]<y)C.set(k,[x,y,z]);}const L=[...C.values()].sort((a,b)=>b[1]-a[1]);for(const c of L){if(AN.length>=14)break;if(AN.every(a=>Math.hypot(a[0]-c[0],a[2]-c[2])>.05))AN.push(c);}}}if(AN.length<2)AN.push([.05,-.05,0],[.3,-.05,.3]);const st=Array.from({length:NA},()=>({n:0}));let last=0;const old=r.pw.tick;r.arc=al;
     r.pw.tick=(tt,dd)=>{if(old)old(tt,dd);const on=r.pw.p>.35;al.visible=on;if(!on)return;const now=performance.now()/1000;if(now-last<.045)return;last=now;am.opacity=.55+.45*Math.random();
      for(let k=0;k<NA;k++){const s=st[k];if(now>s.n){s.n=now+.12+Math.random()*.5;s.off=Math.random()<.25;const a=AN[Math.floor(Math.random()*AN.length)],O=AN.filter(b=>b!==a).sort((b,c)=>Math.hypot(b[0]-a[0],b[2]-a[2])-Math.hypot(c[0]-a[0],c[2]-a[2]));s.a=a;s.b=O[Math.floor(Math.random()*Math.min(3,O.length))];}
       const D=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1],s.b[2]-s.a[2]),J=Math.min(.05,D*.22);let px=s.a[0],py=s.a[1],pz=s.a[2];for(let q=0;q<SEG;q++){const u=(q+1)/SEG,e=q===SEG-1,nx=s.a[0]+(s.b[0]-s.a[0])*u+(e?0:(Math.random()-.5)*J),nz=s.a[2]+(s.b[2]-s.a[2])*u+(e?0:(Math.random()-.5)*J),ny=s.a[1]+(s.b[1]-s.a[1])*u+Math.sin(u*Math.PI)*D*.25+(e?0:(Math.random()-.5)*J);for(let c=0;c<CP;c++){const o=((k*SEG+q)*CP+c)*6,d=(c-1)*.0035;if(s.off){ap.fill(0,o,o+6);}else{ap[o]=px+d;ap[o+1]=py+d;ap[o+2]=pz;ap[o+3]=nx+d;ap[o+4]=ny+d;ap[o+5]=nz;}}px=nx;py=ny;pz=nz;}}ag.attributes.position.needsUpdate=true;};}}
   /* 嵌牆：外殼拿掉之後，照剩下的零件重新置中、縮放（it.size 是正面看的直徑），不要蒸氣 */
   if(it.wall){if(r.pw&&!r.pw.steamKeep){r.pw.steam.forEach(s=>s.parent&&s.parent.remove(s));r.pw.steam=[];}if(it.cutY!==undefined)m.traverse(n=>{if(n.isMesh&&n.name==='tok'&&n.geometry.index){m.updateMatrixWorld(true);const P=n.geometry.attributes.position,I=n.geometry.index,keep=[],rel=m.children[0].matrixWorld.clone().invert().multiply(n.matrixWorld),e=rel.elements,Y=i=>e[1]*P.getX(i)+e[5]*P.getY(i)+e[9]*P.getZ(i)+e[13];/* 換算回模型原本的座標再比高度 */n.geometry=n.geometry.clone();const Q=n.geometry.attributes.position,ri=rel.clone().invert(),v=new THREE.Vector3();for(let i=0;i<Q.count;i++){if(Y(i)<it.cutY){v.fromBufferAttribute(Q,i).applyMatrix4(rel);v.y=it.cutY;v.applyMatrix4(ri);Q.setXYZ(i,v.x,v.y,v.z);}}Q.needsUpdate=true;n.geometry.boundingBox=null;n.geometry.boundingSphere=null;}});   /* 底座壓平（低於 cutY 的頂點拉到 cutY）：嵌進牆裡看不到，留著只會讓艙更深、撞到廠房裡的天橋 */
    m.traverse(n=>{if(n.isMesh&&n.name==='tok'){const mt=n.material;mt.envMapIntensity=0;mt.color.setHex(0x1c2228);mt.roughness=.6;mt.opacity=.2;if(r.pw&&r.pw.fade)for(const f of r.pw.fade)if(f[0]===mt){f[1]=.2;f[2]=.07;}}});   /* 真空室的殼：頂面現在朝外，照原本的亮銀色加環境反射會整片白掉、蓋住裡面的線圈；改成很淡的深色殼 */
    if(r.pw&&r.pw.halo)r.pw.halo.scale.setScalar(.8);m.position.set(0,0,0);m.scale.setScalar(1);m.updateMatrixWorld(true);const bb=new THREE.Box3();m.traverse(n=>{if(n.isMesh&&n.name&&n.geometry.boundingBox!==undefined){if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();bb.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld));}});const sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),s=it.size/Math.max(sz.x,sz.y);if(r.pw&&r.pw.pl){const pc=r.pw.pl.getWorldPosition(new THREE.Vector3());c.x=pc.x;c.y=pc.y;}/* 正面看要對準洞口：用電漿環的中心，不用外框中心（外框含偏一邊的管路） */m.scale.setScalar(s);m.position.set(-c.x*s,-c.y*s,-c.z*s+(it.wallZ||0)-sz.z*s/2);m.userData.h=sz.y*s;}   /* 裸裝：模型裡的外殼、牆壁不要（里子 12/24：托卡馬克上屋頂「裸裝即可」） */
   /* 先在背景把這件法寶的 shader 編好再放進場景，第一次看到或點到它時才不會卡住畫面 */
   if(ctx.compileFor)await ctx.compileFor(m);
   if(r.plant){if(ctx.compileFor)await ctx.compileFor(r.plant);r.plant.visible=true;}/* 屋頂那組廠房不在 m 裡，要另外編 */
   if(ctx.uploadTex)await ctx.uploadTex(m);   /* 貼圖一格傳一張，不要等第一次畫到時十幾張一起傳（霜龍 13 張卡 0.1 秒） */
   r.prog=1;r.model=m;r.baseY=m.position.y;m.scale.multiplyScalar(.001);r.grow=0;r.g.add(m);if(r.olHost&&r.orb)r.olHost.add(r.orb.ol);
   /* 遠看用的省略清單：比整件小很多的零件（螺絲、線、小燈），離遠了看不出來，先藏起來少畫幾次 */
   if(!it.small&&!it.photo){const lim=(m.userData.h||it.size)*.045,bx=new THREE.Box3(),sv=new THREE.Vector3();r.detail=[];m.updateMatrixWorld(true);m.traverse(x=>{if(x.isMesh&&x.visible&&!x.isInstancedMesh){bx.setFromObject(x);if(!bx.isEmpty()&&bx.getSize(sv).length()*1000<lim)r.detail.push(x);}});}
   r.state='ready';
  }catch(e){console.warn('relic',it.id,e);r.state='idle';r.failed=true;}}
 // ---- 原地飛昇細看：法寶從原位升起、慢慢自轉，腳下一圈光陣；鏡頭以它為中心 ----
 const ins={want:-1,on:false,r:null,t:0,k:0,dir:0,dist:6,dMin:2,dMax:20,spin:0,tilt:0,center:new THREE.Vector3(),ex:null,play:null,circle:null,lift:0,shot:null,fo:new THREE.Vector3(),pv:new THREE.Vector3()};
 // 啟動時的近拍：鏡頭照順序推近幾個重點，再退回全景。每一格 [秒, 模型上的點或 'rim'（環的近側）, 距離（乘法寶大小）]。拖曳、滾輪、捏合就中斷
 const SHOTS={tok:[[0,[-.655,.06,.02],.34],[3.4,[-.655,.06,.02],.26],[4.4,[-.2,.02,-.45],.26],[5.9,[.22,-.12,.2],.3],[7.6,[.84,-.08,.18],.3],[10.4,[.84,-.08,.18],.36],[11.6,null,0]],
  stel:[[0,'rim',.34],[3,'rim',.26],[7.2,'rim',.3],[8.4,null,0]],cock:[[0,'core',.3],[2.6,'core',.3],[4.2,'cyan',.62],[6,'hud',.3],[8.2,'hud',.3],[9.2,null,0]]};
 function shotStart(r){const S=SHOTS[r.it.power];if(!S||!r.pw.anchor||(ctx.calm&&ctx.calm()))return;ins.shot={S,t:0,d0:ins.dist,r};ins.spinTo=null;}
 function shotEnd(){if(!ins.shot)return;ins.dist=ins.shot.d0;ins.shot=null;}
 function shotStep(dt){const sh=ins.shot,want=tv.set(0,0,0);if(sh&&(ins.r!==sh.r||ins.dir<0||sh.r.pw.dir<=0)){shotEnd();}
  if(ins.shot){sh.t+=dt;const S=sh.S;let i=0;while(i<S.length-2&&sh.t>S[i+1][0])i++;const a=S[i],b=S[i+1],u=Math.max(0,Math.min(1,(sh.t-a[0])/(b[0]-a[0]))),e=u*u*(3-2*u),r=sh.r,sz=r.it.size,cam=ctx.camera.position;
   const P=(k,out)=>{if(!k[1])return out.set(0,0,0);if(k[1]==='rim'){out.set(cam.x-ins.center.x,0,cam.z-ins.center.z).normalize().multiplyScalar(r.pw.rim||sz*.4);return out;}const p=typeof k[1]==='string'?r.pw.pts[k[1]]:tv3.set(k[1][0],k[1][1],k[1][2]);return r.pw.anchor.localToWorld(out.copy(p)).sub(ins.center);};
   P(a,tv2);P(b,want);want.lerpVectors(tv2,want,e);const da=a[1]?a[2]*sz+.9:sh.d0,db=b[1]?b[2]*sz+.9:sh.d0;ins.dist=da+(db-da)*e;
   // 把正在拍的那個點轉到面向鏡頭；環形的就慢慢轉，讓電漿帶從鏡頭前流過
   const tg=u<.5?a:b;if(tg[1]==='rim')ins.spin+=dt*.42;else if(tg[1]){P(tg,tv2);if(Math.hypot(tv2.x,tv2.z)>sz*.08){let d=Math.atan2(cam.x-ins.center.x,cam.z-ins.center.z)-Math.atan2(tv2.x,tv2.z);d=((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;ins.spin+=d*Math.min(1,dt*2.2);}}
   if(sh.t>=S[S.length-1][0])shotEnd();}
  ins.fo.lerp(want,Math.min(1,dt*(ins.shot?3.2:2.4)));}
 const tv=new THREE.Vector3(),tv2=new THREE.Vector3(),tv3=new THREE.Vector3();
 const cl=x=>Math.max(0,Math.min(1,x));
 function buildEx(it,m,inner){m.updateMatrixWorld(true);const us=units(inner);if(us.length<2)return null;{{const B=new THREE.Box3().setFromObject(inner),C=B.getCenter(new THREE.Vector3()),D=B.getSize(new THREE.Vector3()).length(),parts=[];
    /* 拆件（kit）：爆炸圖限制在一顆球裡（里子 12/25：「拆得太分散了 爆炸圖以圓球範圍為主」）。球半徑是組好時的 1.5 倍；
       每件沿「中心 → 零件中心」往外推，越外面的推越多，推到球面附近就停，整組像一顆稍微膨脹的球 */
    const KD=new Map();if(it.kit){const Rb=D/2,Rs=Rb*1.5;for(const u of us){const b=new THREE.Box3().setFromObject(u),c=b.getCenter(new THREE.Vector3()),v=c.clone().sub(C),l=v.length(),hr=b.getSize(new THREE.Vector3()).length()*.5;
      if(l<Rb*.04)v.set(0,0,0);else{const push=Math.max(0,Math.min((Rs-Rb)*(.6+.8*l/Rb),Rs-l-hr*.3));v.multiplyScalar(push/l);}KD.set(u,v);}}
    for(const u of us){const ci=new THREE.Box3().setFromObject(u).getCenter(new THREE.Vector3()),d=ci.clone().sub(C),len=d.length();if(len<D*.02)d.set(0,1,0);d.normalize().multiplyScalar(D*.22+len*.8);if(it.layer){const L=layerOf(u.name,it.id),q=inner.getWorldQuaternion(new THREE.Quaternion());d.set(0,0,-1).applyQuaternion(q).multiplyScalar(L[0]*D*.95).add(new THREE.Vector3(0,L[1]*D*.95,0));}
     let ord=len;if(it.kit)d.copy(KD.get(u));
     const inv=u.parent.matrixWorld.clone().invert(),a=ci.clone().applyMatrix4(inv),b=ci.clone().add(d).applyMatrix4(inv);const ub=new THREE.Box3().setFromObject(u),us2=ub.getSize(new THREE.Vector3());parts.push({m:u,p0:u.position.clone(),d:b.sub(a),len:ord,w0:ci.clone().sub(C),wd:d.clone(),hr:us2.length()*.5,hy:us2.y*.5});}
    if(it.layer){for(let i=parts.length-1;i>=0;i--)if(parts[i].wd.lengthSq()<1e-8)parts.splice(i,1);parts.sort((a,b)=>b.wd.length()-a.wd.length());}else parts.sort((a,b)=>b.len-a.len);const st=Math.min(.07,1.6/parts.length);let Rx=0;for(const p of parts)Rx=Math.max(Rx,p.w0.clone().add(p.wd).length()+p.hr*.6);const Rmax=it.small?.85:it.kit?it.size*3:Math.min(9,it.size*.72)   /* 拆件是往上一層層拉開，要的高度比往四周飛開多 */,f=Math.min(1,Rmax/Rx);let drop=0,lxg=0;const gnd=ctx.ground||(()=>-1e9),gmax=rho=>{let g=-1e9;for(let q=0;q<12;q++){const an=q/12*6.2832;g=Math.max(g,gnd(C.x+Math.cos(an)*rho,C.z+Math.sin(an)*rho),gnd(C.x+Math.cos(an)*rho*.5,C.z+Math.sin(an)*rho*.5));}return g;};
    for(const p of parts){p.d.multiplyScalar(f);p.wd.multiplyScalar(f);
     // 零件飛出去的位置不能插進地面或山壁：太低就先縮短這件的飛行距離，還不夠再整體加高
     if(!it.small)for(let q=0;q<9;q++){const tx=p.w0.x+p.wd.x,tz=p.w0.z+p.wd.z,need=gmax(Math.hypot(tx,tz)+p.hr*.5)+.25-(C.y+ins.lift+p.w0.y+p.wd.y-p.hy);if(need<=3.5||q===8){lxg=Math.max(lxg,Math.min(need,6));break;}p.d.multiplyScalar(.75);p.wd.multiplyScalar(.75);}
     drop=Math.max(drop,-(p.w0.y+p.wd.y-p.hy));}
    let yLo=1e9,yHi=-1e9,rh=0;for(const p of parts){const y=p.w0.y+p.wd.y;yLo=Math.min(yLo,y-p.hy);yHi=Math.max(yHi,y+p.hy);rh=Math.max(rh,Math.hypot(p.w0.x+p.wd.x,p.w0.z+p.wd.z)+p.hr*.6);}const mp=m.getWorldPosition(new THREE.Vector3());
    /* 整疊拉開後很高，會飛到燈照不到的地方：拆開時整組等比例縮小到大約原本 1.7 倍高，鏡頭才靠得近、看得清楚 */const fit=1;
    return {fit,cy:(C.y-mp.y+(yLo+yHi)/2)*fit,hh:(yHi-yLo)/2*fit,rh:rh*fit,parts,t:0,dir:0,st,T:parts.length*st+.7,R:Math.min(Rx,Rmax),lx:Math.max(0,drop-(C.y-B.min.y)+.25,lxg)};}}}
 function units(o){let u=o;while(u.children.length===1&&!u.isMesh)u=u.children[0];return u.isMesh?[u]:u.children.slice();}
 /* 第一次細看會卡半秒：細看要算每個會擋視線的東西的外框，第一次得把全場景每個網格的外框都算一遍。改成平常閒著的時候分小批先算好（每批最多 3 毫秒），新載進來的模型也會被掃到 */
 {const idle=window.requestIdleCallback||(f=>setTimeout(f,60));let todo=[];const scan=()=>{todo=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.boundingBox===null)todo.push(o);else if(o.geometry&&o.geometry.boundingBox===null)todo.push(o.geometry);});};const work=()=>{const t0=performance.now();while(todo.length&&performance.now()-t0<3){try{todo.pop().computeBoundingBox();}catch(e){}}if(todo.length)idle(work);else setTimeout(()=>{scan();idle(work);},todo.length?0:2500);};setTimeout(()=>{scan();idle(work);},1500);}
 /* 細看用的暗幕、光陣材質也先編譯好（原本第一次細看才編，GPU 會卡一格約 0.25 秒） */
 setTimeout(()=>{try{if(!ins.shade){ins.shade=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0x010206,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false}));ins.shade.renderOrder=-1;ins.shade.visible=false;scene.add(ins.shade);}const W=new THREE.Group();W.add(new THREE.Mesh(new THREE.RingGeometry(.5,.6,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),new THREE.Mesh(new THREE.CircleGeometry(.5,8),new THREE.MeshBasicMaterial({map:glowTex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));const sh=new THREE.Mesh(ins.shade.geometry,ins.shade.material);W.add(sh);W.position.set(0,-200,0);scene.add(W);const done=()=>scene.remove(W);if(ctx.compileFor)ctx.compileFor(W).then(()=>setTimeout(done,400),done);else setTimeout(done,3000);}catch(e){}},2500);
 /* 資訊卡的字也先畫一次：第一次打開卡片時瀏覽器要把卡上所有中文字形畫進字形快取，會卡一格約 0.2 秒。破禁畫面還蓋著的時候，先在畫布後面把每件法寶的名稱、說明用同樣的字體字級畫過，幾秒後拿掉 */
 setTimeout(()=>{try{const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;left:0;top:0;width:380px;height:300px;overflow:hidden;z-index:-1;pointer-events:none;color:#eafff6;line-height:1.7';const mk=(css,txt)=>{const s=document.createElement('div');s.style.cssText=css;s.textContent=txt;d.appendChild(s);};const all=k=>items.map(x=>x[k]||'').join('');mk('font-family:"GenWan",serif;font-weight:600;letter-spacing:.14em;font-size:20px',all('name'));mk('font-family:"GenWan",serif;font-weight:600;letter-spacing:.2em;font-size:11px;text-transform:uppercase',all('en'));mk('font-size:14px',all('note')+all('year')+all('material'));mk('font-family:"NotoSansTC",sans-serif;font-size:12px','年份材質工法說明啟動停止送回拆解玩法'+all('note'));document.body.appendChild(d);setTimeout(()=>d.remove(),6000);}catch(e){}},1200);
 async function inspect(i){const r=list[i];if(ins.on||!r)return;
  /* 還在顯形就被點到：記住這一下（ins.want），馬上顯示「顯形中，請稍候」和進度，載完自動打開；中途改點別件就以最後點的為準 */
  if(r.state!=='ready'){if(r.failed){ui.hint('這件法寶顯形失敗，請重新整理再試');return;}ins.want=i;ui.showMini(r.it,true);wantHint();await load(r);if(ins.want!==i)return;ins.want=-1;ui.hint('');if(r.state!=='ready'){ui.hint('這件法寶顯形失敗，請重新整理再試');return;}}else if(ins.want>=0){ins.want=-1;ui.hint('');}
  if(ins.on)return;
  if(r.lod&&r.detail){r.lod=false;for(const x of r.detail)x.visible=true;}
  const it=r.it,m=r.model,inner=m.children[0];if(r.grow<1){const s0=m.userData.s0||(m.userData.s0=m.scale.x*1000);m.scale.setScalar(s0);r.grow=1;}ins.on=true;ins.r=r;ins.t=0;ins.faced=false;ins.k=0;ins.dir=1;ins.spin=0;ins.tilt=0;ins.pv.set(0,0,0);
  ins.lift=it.still?0:it.lift!==undefined?it.lift:it.small?.3:(it.float?0.6:1.7)+(it.sink||0);if(it.creature){const inner=m.children[0];inner.rotation.set(0,0,0);inner.scale.set(1,1,1);if(r.iy0!==undefined)inner.position.y=r.iy0;if(r.legs)r.legs.forEach(l=>{l.p.rotation.z=0;l.p.position.y=l.y0;});if(r.legs2)r.legs2.forEach(l=>{l.hg.rotation.z=0;l.kg.rotation.z=0;});restLegs3(r);}const s=it.size;ins.dist=it.small?1.5:it.still?s+1.6:it.dist&&camera.aspect>1?it.dist:s*1.25+3.2;ins.dMin=it.small?.6:s*.55+1;ins.dMax=it.small?3.2:s*2.6+6;
  // 光陣
  const cr=it.small?it.size*.7:Math.max(2.4,s*.5),cg=new THREE.Group();
  for(let j=0;j<3;j++){const ring=new THREE.Mesh(new THREE.RingGeometry(cr*(.55+j*.22),cr*(.57+j*.22)+.02*(j+1),64),new THREE.MeshBasicMaterial({color:r.tone,transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));ring.rotation.x=-Math.PI/2;cg.add(ring);}
  const disc=new THREE.Mesh(new THREE.CircleGeometry(cr*1.1,48),new THREE.MeshBasicMaterial({map:glowTex,color:r.tone,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));disc.rotation.x=-Math.PI/2;cg.add(disc);
  cg.position.y=it.small?(r.baseY-it.size*.5-.02):(it.base??.6)+.06;cg.visible=!it.still;r.g.add(cg);ins.circle=cg;
  // 拆解：以模型的頂層零件為單位，由外而內一件件飛開
  /* 有實體拆件版（kit.glb）的法寶：平常看上色版，按「拆件」才換成照實體分件做的那一版再飛開，所以這裡先不算 */
  if(r.kitH){r.kitH.visible=false;inner.visible=true;}ins.ex=it.explode&&inner&&!(it.kit&&it.kit.glb)?buildEx(it,m,inner):null;
  // 會擋到視線的東西：其他法寶、樹、殿、煉器坊、荒原上的東西。細看時擋在鏡頭和法寶之間的先藏起來，收起再放回
  ins.occ=[];ins.hid=[];const addO=(o,tag)=>{if(!o.visible)return;const bx=new THREE.Box3().setFromObject(o);if(!bx.isEmpty())ins.occ.push({o,bx,tag});};
  list.forEach(q=>{if(q!==r&&q.model&&(!!q.it.small===!!it.small))addO(q.g,'relic');});if(ctx.occluders)for(const [tag,grp] of ctx.occluders()){grp.children.forEach(c=>{if(c.isMesh||c.isGroup||c.isInstancedMesh)addO(c,tag);});}
  if(!ins.shade){ins.shade=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0x010206,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false}));ins.shade.renderOrder=-1;scene.add(ins.shade);}ins.shade.visible=true;ins.exl=0;
  // 玩法：一小段操作動畫
  ins.play=null;if(it.play&&inner){const c=inner,P={kind:it.play,t:-1,T:6,c};c.updateMatrixWorld(true);const inv=c.matrixWorld.clone().invert(),named=p=>{const o=[];c.traverse(n=>{if(n.name&&n.name.startsWith(p)&&!(n.parent&&n.parent.name&&n.parent.name.startsWith(p)))o.push(n);});return o.sort((a,b)=>a.name<b.name?-1:1);};
   if(P.kind==='wall'){P.tiles=named('拼塊_').map(n=>({n,z:n.position.z}));P.liq=named('儲槽_').filter(n=>n.name.endsWith('_液')).map(n=>{const b=new THREE.Box3().setFromObject(n).applyMatrix4(inv);return {n,y:n.position.y,min:b.min.y};});P.T=P.tiles.length*.2+2.6;}
   if(P.kind==='zip'){P.pts=named('索塔').map(n=>{const b=new THREE.Box3().setFromObject(n).applyMatrix4(inv);return new THREE.Vector3((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2);});const sp=P.pts.length>1?P.pts[0].distanceTo(P.pts[1]):1;
    P.g=new THREE.Mesh(new THREE.BoxGeometry(sp*.1,sp*.09,sp*.07),new THREE.MeshStandardMaterial({color:0xffb040,emissive:0xff8a20,emissiveIntensity:1.2,metalness:.4,roughness:.4}));P.g.visible=false;c.add(P.g);P.sag=sp*.05;P.T=5.5;}
   if(P.kind==='mem'){P.T=12.4;P.M=r.mem;}
   if(P.kind==='walk'){P.y=c.position.y;P.T=4.8;P.amp=new THREE.Box3().setFromObject(c).applyMatrix4(inv).getSize(new THREE.Vector3()).y*.03;}ins.play=P;}
  ctx.onMode('inspect');ui.showSlip(it);ui.hint(it.play?'拖曳旋轉・滾輪遠近・E 拆解・P 玩法・Esc 送回':it.kit?'拖曳旋轉・滾輪遠近・X 拆件・Esc 送回':it.explode?'拖曳旋轉・滾輪遠近・E 拆解・Esc 送回':'拖曳旋轉・滾輪遠近・Esc 或點空白處送回');}
 function wantHint(){const r=list[ins.want];if(r)ui.hint('「'+r.it.name+'」顯形中，請稍候 '+Math.round((r.prog||0)*100)+'%');}
 function release(){if(kitOn){kitLight(kitOn,false);kitOn=null;}if(ins.want>=0&&!ins.on){ins.want=-1;ui.hint('');}if(!ins.on||ins.dir<0)return;ins.dir=-1;if(ins.ex)ins.ex.dir=-3;if(ins.play&&ins.play.t>=0)ins.play.t=ins.play.T;ui.hideSlip();}
// 分層拆解（原創大劍）：照設計稿的爆炸圖，蓋板和燈條往正面拉、骨架和電池往背面拉，劍身不動
 function layerOf(n,id){n=n.replace(/^p_/,'');const A=id==='sword_a';if(/^(檢修蓋|狀態窗|螺絲$|螺絲_)/.test(n))return[.30,0];if(n.startsWith('螺絲背'))return[-.36,0];if(n.startsWith('控制板'))return[.18,0];if(n==='光條'||n==='光線')return[.23,0];if(n.startsWith('燈條槽框')||n.startsWith('槽框螺絲'))return[.075,0];if(n.startsWith('燈條'))return[.15,0];if(n.startsWith('骨架'))return[-.16,0];if(n.startsWith('電池'))return[-.28,0];if(n.startsWith('充電孔蓋'))return A?[0,.11]:[.10,0];if(n.startsWith('柄頭'))return A?[0,.05]:[0,0];return[0,0];}
 function faceCam(off,nz=-1){const m=ins.r.model,inner=m.children[0],n=new THREE.Vector3(0,0,nz).applyQuaternion(inner.getWorldQuaternion(new THREE.Quaternion())),p=m.getWorldPosition(new THREE.Vector3()),c=ctx.camera.position;let d=Math.atan2(c.x-p.x,c.z-p.z)+off-Math.atan2(n.x,n.z);d=((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;ins.spinTo=ins.spin+d;}
 /* 霜龍拆件的分區上色（照成品照）：零件是一整件，沒辦法換材質，所以在著色器裡照模型自己的座標分區。
    胸腹（朝前、靠中線）：亮藍色大鱗片，一片一片人字形；角（頭頂以上）和背脊（朝後、靠中線）：深藍冰晶，裂紋發青光。零件座標：Y 朝上、+Z 是正面，全高約 1.8。 */
 function frostFx(mt,name,P){const body=name==='龍身',head=name==='龍頭';if(!body&&!head)return;const hy=P.horn??1.62,by=P.belly??[.3,1.5],bw=P.bw??.17;
  mt.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vKP;varying vec3 vKN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvKP=position;vKN=normal;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vKP;varying vec3 vKN;
float kh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float kn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
vec3 kN=normalize(vKN);float kIce=0.;
${body?`float kB=smoothstep(.15,.55,kN.z)*smoothstep(${bw.toFixed(3)},${(bw*.6).toFixed(3)},abs(vKP.x))*smoothstep(${by[0].toFixed(2)},${(by[0]+.12).toFixed(2)},vKP.y)*smoothstep(${by[1].toFixed(2)},${(by[1]-.15).toFixed(2)},vKP.y);
float kS=fract(vKP.y*9.+abs(vKP.x)*7.);vec3 kC=mix(vec3(.08,.25,.7),vec3(.3,.78,1.),clamp((1.-abs(vKP.x)/${bw.toFixed(3)})*.55+.3*pow(1.-kS,2.),0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,kC,kB);
kIce=smoothstep(-.25,-.6,kN.z)*smoothstep(.07,.03,abs(vKP.x))*smoothstep(.5,.65,vKP.y);`:`kIce=smoothstep(${hy.toFixed(3)},${(hy+.03).toFixed(3)},vKP.y);`}
float kCr=smoothstep(.035,.0,abs(kn3(vKP*26.)-.5))+.6*smoothstep(.03,.0,abs(kn3(vKP*57.+3.)-.5));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.1,.5),kIce);`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.25,.75,1.)*kCr*kIce*1.4;');};
  mt.customProgramCacheKey=()=>'frost_'+name;mt.needsUpdate=true;}
 /* 拆件版第一次用到才載：載好後放進同一個位置、縮成一樣大，把上色版藏起來 */
 function kitLoad(r){if(r.kitP)return;ui.hint('拆件版顯形中，請稍候');r.kitP=loader.loadAsync(r.it.kit.glb).then(gl=>{const m=r.model,inner=m.children[0],kw=fit(gl.scene,r.it.size*(r.it.kit.scale||1)),H=new THREE.Group();H.scale.setScalar(kw.scale.x/m.scale.x);H.rotation.y=r.it.kit.rot||0;H.add(kw.children[0]);
   /* 拆件版原本是單色：照成品照一件一件上色（kit.colors：零件名 → 顏色，或 [顏色, 粗糙度, 金屬度]） */const KC=r.it.kit.colors||{};
   H.traverse(n=>{if(n.isMesh&&n.material){let o=n,c;while(o&&o!==H&&!(c=KC[o.name]))o=o.parent;if(c){const a=Array.isArray(c)?c:[c];n.material=n.material.clone();n.material.map=null;n.material.color.set(a[0]);n.material.roughness=a[1]??.72;n.material.metalness=a[2]??0;if(r.it.kit.fx==='frost')frostFx(n.material,o.name,r.it.kit.fxp||{});}n.material.envMap=env;n.material.envMapIntensity=.6;}});H.visible=false;m.add(H);r.kitH=H;return (ctx.compileFor?ctx.compileFor(H):Promise.resolve()).then(()=>{if(ins.on&&ins.r===r&&!ins.ex&&ins.dir>=0){inner.visible=false;H.visible=true;ins.ex=buildEx(r.it,m,H);ui.hint(KITHINT);ui.setEx(explode());}});}).catch(e=>{r.kitP=null;ui.hint('拆件版載入失敗');console.warn('[kit]',e);});}
 function explode(){if(ins.on&&!ins.ex&&ins.dir>=0&&ins.r.it.kit&&ins.r.it.kit.glb){const r=ins.r;if(r.kitH){r.model.children[0].visible=false;r.kitH.visible=true;ins.ex=buildEx(r.it,r.model,r.kitH);}else{kitLoad(r);return false;}}
  if(!ins.on||!ins.ex||ins.dir<0)return false;ins.ex.dir=ins.ex.dir>0?-1:1;const on=ins.ex.dir>0;if(on&&ins.r.it.layer)faceCam(.95);if(on&&ins.r.it.kit){/* 拆件：鏡頭自動拉到整組爆炸圖佔畫面高度八成左右，對準整疊的中間，轉到正面略俯（里子 12/25） */const X=ins.ex,cam=ctx.camera;if(!X.s0)X.s0=ins.r.model.scale.x;const th=Math.tan(cam.fov*Math.PI/360),need0=Math.max(X.hh/(.8*th),X.rh/(.8*th*cam.aspect))+X.rh*.35,lim=Math.max(ins.dist*1.15,8),need=Math.min(need0,lim);/* 直式手機畫面窄，整組要退很遠才裝得下，鏡頭會退進山壁裡（畫面全黑）。改成鏡頭最多退到原本距離的 1.15 倍，裝不下的部分把整組縮小 */X.fit=need0>lim?lim/need0:1;ins.d0=ins.dist;ins.pv0=ins.pv.y;ins.dMax=Math.max(ins.dMax,need*1.3);ins.dist=need;ins.pv.set(0,X.cy*X.fit,0);faceCam(0,ins.r.it.kit.nz||1);ins.tilt=.16;}else if(on){ins.d0=ins.dist;const need=ins.ex.R*(ins.r.it.small?2:ins.r.it.layer?1.5:2.3)+(ins.r.it.small?1:1.5);ins.dMax=Math.max(ins.dMax,need);ins.dist=Math.max(ins.dist,need);}else if(ins.d0){ins.dist=ins.d0;ins.d0=0;if(ins.r.it.kit){ins.pv.set(0,0,0);ins.tilt=0;}}return on;}
// 生物巡走：在自己的範圍裡慢慢走，走一段停一下；不走進法寶、樹、殿和谷地外。腳是分開的零件就一步一步抬
 const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
 // 四足獸：模型是整塊合併的，載入後依三角形位置把四條腿切下來（大腿、小腿各一段），掛到髖、膝兩個樞軸上；切口用關節球蓋住。原始模型檔不動。
 // it.legs={hip,knee,gap,split}：髖高度、膝高度、離身體中線多遠才算腿、前後腿的分界（模型自己的座標）
 function splitLegs(r){const L=r.it.legs,inner=r.model.children[0];inner.updateMatrixWorld(true);const inv=inner.matrixWorld.clone().invert(),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),nm=new THREE.Matrix3();
  const legs=[0,1,2,3].map(()=>({seg:[[],[]],sx:[0,0],n:[0,0],kx:0,kn:0,hx:0,hn:0,z:0,foot:[0,9,0]}));const meshes=[];inner.traverse(n=>{if(n.isMesh)meshes.push(n);});
  for(const n of meshes){const g=n.geometry,pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,M=inv.clone().multiply(n.matrixWorld);nm.getNormalMatrix(M);const idx=g.index?Array.from(g.index.array):Array.from({length:pos.count},(_,i)=>i),keep=[];
   for(let i=0;i<idx.length;i+=3){A.fromBufferAttribute(pos,idx[i]).applyMatrix4(M);B.fromBufferAttribute(pos,idx[i+1]).applyMatrix4(M);C.fromBufferAttribute(pos,idx[i+2]).applyMatrix4(M);const cx=(A.x+B.x+C.x)/3,cy=(A.y+B.y+C.y)/3,cz=(A.z+B.z+C.z)/3;
    if(cy>=L.hip||Math.abs(cz)<L.gap||cx<L.back||Math.abs(cz)>L.out){keep.push(idx[i],idx[i+1],idx[i+2]);continue;}
    const k=(cx>L.split?0:2)+(cz>0?0:1),s=cy<L.knee?1:0,lg=legs[k];let bag=lg.seg[s].find(q=>q.mat===n.material);if(!bag){bag={mat:n.material,p:[],nr:[],uv:[]};lg.seg[s].push(bag);}
    for(const [P,ii] of [[A,idx[i]],[B,idx[i+1]],[C,idx[i+2]]]){bag.p.push(P.x,P.y,P.z);if(nor){v.fromBufferAttribute(nor,ii).applyMatrix3(nm).normalize();bag.nr.push(v.x,v.y,v.z);}if(uv)bag.uv.push(uv.getX(ii),uv.getY(ii));
     if(P.y<lg.foot[1])lg.foot=[P.x,P.y,P.z];if(s===1&&P.y>L.knee-.05){lg.kx+=P.x;lg.kn++;}if(s===0&&P.y>L.hip-.06){lg.hx+=P.x;lg.hn++;}}lg.z+=cz;lg.n[s]++;}
   g.setIndex(keep);}
  const cap=new THREE.MeshStandardMaterial({color:0x23262c,metalness:.9,roughness:.35}),out=[];
  legs.forEach((lg,k)=>{if(lg.n[0]+lg.n[1]<30||!lg.hn||!lg.kn)return;const z=lg.z/(lg.n[0]+lg.n[1]),hip=new THREE.Vector3(lg.hx/lg.hn,L.hip,z),knee=new THREE.Vector3(lg.kx/lg.kn,L.knee,z);
   const hg=new THREE.Group(),kg=new THREE.Group();hg.position.copy(hip);kg.position.copy(knee).sub(hip);inner.add(hg);hg.add(kg);
   const mk=(bags,o,par)=>{for(const b of bags){const g=new THREE.BufferGeometry(),p=new Float32Array(b.p);for(let i=0;i<p.length;i+=3){p[i]-=o.x;p[i+1]-=o.y;p[i+2]-=o.z;}g.setAttribute('position',new THREE.BufferAttribute(p,3));if(b.nr.length)g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(b.nr),3));else g.computeVertexNormals();if(b.uv.length)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b.uv),2));const m=new THREE.Mesh(g,b.mat);m.castShadow=true;m.name='legpart';par.add(m);}};
   mk(lg.seg[0],hip,hg);mk(lg.seg[1],knee,kg);const j1=new THREE.Mesh(new THREE.SphereGeometry(L.cap||.06,12,8),cap);hg.add(j1);const j2=new THREE.Mesh(new THREE.SphereGeometry((L.cap||.06)*.8,12,8),cap);kg.add(j2);
   const len=hip.y-lg.foot[1];out.push({hg,kg,len,shin:knee.y-lg.foot[1],side:z>0?1:-1,front:k<2,off:(k===0||k===3)?0:Math.PI,foot:new THREE.Vector3(lg.foot[0]-knee.x,lg.foot[1]-knee.y,0)});});
  r.legs2=out;r.wscale=inner.getWorldScale(new THREE.Vector3()).x;}
 // 分腿版的腳（模型檔裡每條腿是 leg_XX_upper > leg_XX_lower > leg_XX_foot，各以關節為原點）：兩節反向運動，腳掌著地後鎖在世界座標上，身體往前走腳不會滑。
 // 對角腳一組輪流跨步；跨步落點＝腳的基準位置再往前半步，所以步幅自己跟著速度走。mode 0＝在洞府裡真的走，1＝招來細看時原地踏步（地面往後捲）
 function setupLegs3(r){const inner=r.model.children[0],legs=[];
  for(const id of ['FR','FL','HR','HL']){const U=inner.getObjectByName('leg_'+id+'_upper'),L=U&&U.getObjectByName('leg_'+id+'_lower'),F=L&&L.getObjectByName('leg_'+id+'_foot');if(!F||!F.userData.tip)return null;
   const H0=U.position.clone(),K0=H0.clone().add(L.position),A0=K0.clone().add(F.position),T0=A0.clone().add(new THREE.Vector3().fromArray(F.userData.tip)),d0=A0.clone().sub(H0).normalize(),pole=K0.clone().sub(H0);pole.addScaledVector(d0,-pole.dot(d0));if(pole.length()<1e-3)pole.set(1,0,0);pole.normalize();
   legs.push({id,U,L,F,H0,K0,A0,T0,l1:K0.distanceTo(H0),l2:A0.distanceTo(K0),f:T0.clone().sub(A0),u0:K0.clone().sub(H0).normalize(),v0:A0.clone().sub(K0).normalize(),pole,home:T0.clone(),off:(id==='FR'||id==='HL')?0:Math.PI,P:new THREE.Vector3(),sw:null,pu:0,lift:0});}
  for(const pr of [[0,1],[2,3]]){const o0=legs[pr[0]].T0.x-legs[pr[0]].H0.x,o1=legs[pr[1]].T0.x-legs[pr[1]].H0.x,o=Math.abs(o0)<Math.abs(o1)?o0:o1,y=Math.min(legs[pr[0]].T0.y,legs[pr[1]].T0.y);for(const i of pr){legs[i].home.x=legs[i].H0.x+o;legs[i].home.y=y;}}   // 原始姿勢左右腳一前一後：站姿基準用比較收在身體下面的那隻腳的前後位置
  return {legs,S:legs[0].U.parent,fresh:true,prev:new THREE.Vector3(),ph:0,trav:0};}
 const l3a=new THREE.Vector3(),l3b=new THREE.Vector3(),l3c=new THREE.Vector3(),l3d=new THREE.Vector3(),l3k=new THREE.Vector3(),l3q=new THREE.Quaternion(),l3q2=new THREE.Quaternion(),l3m=new THREE.Matrix4(),l3z=new THREE.Vector3(0,0,1);
 function restLegs3(r){const k=r.l3;if(!k)return;for(const l of k.legs){l.U.quaternion.identity();l.L.quaternion.identity();l.F.quaternion.identity();l.sw=null;l.lift=0;}k.fresh=true;}
 function ik3(l,tS,pitch){const A=l3a.copy(tS).sub(l.f),dir=l3b.copy(A).sub(l.H0);let d=dir.length();dir.normalize();l.over=d/(l.l1+l.l2);d=Math.max(Math.abs(l.l1-l.l2)*1.05+1e-3,Math.min((l.l1+l.l2)*.995,d));A.copy(l.H0).addScaledVector(dir,d);
  const ca=Math.max(-1,Math.min(1,(l.l1*l.l1+d*d-l.l2*l.l2)/(2*l.l1*d))),sa=Math.sqrt(1-ca*ca),perp=l3c.copy(l.pole).addScaledVector(dir,-l.pole.dot(dir)).normalize(),K=l3k.copy(l.H0).addScaledVector(dir,l.l1*ca).addScaledVector(perp,l.l1*sa);
  l.U.quaternion.setFromUnitVectors(l.u0,l3d.copy(K).sub(l.H0).normalize());l3q.setFromUnitVectors(l.v0,l3d.copy(A).sub(K).normalize());l.L.quaternion.copy(l.U.quaternion).invert().multiply(l3q);
  l.F.quaternion.copy(l3q).invert();if(pitch)l.F.quaternion.multiply(l3q2.setFromAxisAngle(l3z,pitch));}
 function gait3(r,w,dt,mode,amp=1){const k=r.l3,it=r.it,S=k.S,g=r.g,G=ctx.ground||(()=>0);S.updateWorldMatrix(true,false);const sc=S.getWorldScale(l3d).x,M=S.matrixWorld,Mi=l3m.copy(M).invert(),len=Math.min(...k.legs.map(l=>l.l1+l.l2));
  // 步頻：照設定走，但腿短走得快時自動加快，讓著地那半圈腳掌前後移動的範圍不超過腿長的 0.42 倍（不然腿會被拉直、腳掌被拖著走）
  const rate=Math.max(it.gait||3.2,(it.speed||.55)*Math.PI/(.42*len*sc)),mv=mode?amp:w.mv,dur=Math.PI/(rate*Math.max(mv,.6)),stepH=(it.stepH||.2)*len;let vx=0,vz=0;
  if(mode){k.ph+=dt*rate*mv;vx=(it.speed||.55)*mv/sc;k.trav+=vx*dt;}   // 原地踏步：全部用模型自己的座標，地面以 vx 往後捲
  else{if(k.fresh)k.prev.copy(g.position);vx=(g.position.x-k.prev.x)/Math.max(dt,1e-3);vz=(g.position.z-k.prev.z)/Math.max(dt,1e-3);k.prev.copy(g.position);k.ph+=dt*rate*mv;if(k.dy===undefined)k.dy=l3a.copy(k.legs[0].home).applyMatrix4(M).y-g.position.y;}
  let swing=0;for(const l of k.legs)if(l.sw)swing++;
  for(const l of k.legs){const hw=l3a.copy(l.home);if(!mode)hw.applyMatrix4(M);   // 這隻腳的基準位置（mode 0 是世界座標）
   if(k.fresh){l.P.copy(hw);l.sw=null;l.pu=(((k.ph+l.off)/6.2832)%1+1)%1;}
   const u=(((k.ph+l.off)/6.2832)%1+1)%1,far=Math.hypot(l.P.x-hw.x,l.P.z-hw.z),reach=len*(mode?1:sc);
   if(!mode&&far>reach*1.6){l.P.copy(hw);l.sw=null;}   // 離太遠（剛從畫面外回來）：直接放回基準
   if(!l.sw&&((l.pu<.5&&u>=.5&&mv>.05)||(far>reach*.5&&swing<2&&mv<.3))){l.sw={t:0,from:l.P.clone()};swing++;}
   l.pu=u;let lift=0,pitch=0;
   if(l.sw){l.sw.t+=dt;const q=Math.min(1,l.sw.t/dur),e=q*q*(3-2*q),lead=dur*(1-q)+dur*.5;
    const tx=hw.x+vx*lead,tz=hw.z+(mode?0:vz*lead);l.P.set(l.sw.from.x+(tx-l.sw.from.x)*e,0,l.sw.from.z+(tz-l.sw.from.z)*e);lift=Math.sin(q*Math.PI);pitch=-lift*.4*(l.id[0]==='F'?1:-.6);if(q>=1)l.sw=null;}
   else if(mode)l.P.x-=vx*dt;   // 著地：原地踏步時跟著地面往後；真的走時世界座標不動
   l.lift=lift;const t=l3d.copy(l.P);
   if(mode)t.y=l.home.y+lift*stepH;else{const gy=G(l.P.x,l.P.z),by=g.position.y;t.y=by+Math.max(-reach*.14,Math.min(reach*.14,gy-by))+k.dy+lift*stepH*sc;t.applyMatrix4(Mi);}
   ik3(l,t,pitch);}
  k.fresh=false;}
 // 步態：對角腳一組。著地的半圈腳掌相對身體等速往後（等於釘在地上），離地的半圈抬膝往前跨。步幅＝身體在半圈裡走的距離，所以腳不會在地上滑。
 function gait(r,w,dt){const it=r.it,st=(it.speed||.55)*Math.PI/(it.gait||3.2)/r.wscale,tr=Math.max(-1,Math.min(1,(w.turn||0)*2.2));
  for(const l of r.legs2){const u=(((w.ph+l.off)/6.2832)%1+1)%1,s=st*w.mv*(1-l.side*tr*.45);let fx,lift=0;
   if(u<.5)fx=s*(.5-u*2);else{const q=(u-.5)*2,e=q*q*(3-2*q);fx=s*(e-.5);lift=Math.sin(q*Math.PI);}
   const th=Math.asin(Math.max(-.7,Math.min(.7,fx/l.len))),b=lift*(it.kneeLift||.75)*w.mv;l.hg.rotation.z=th+b*.55;l.kg.rotation.z=-b*1.25;l.lift=lift*w.mv;l.fx=fx;}}
 function roamStep(r,dt,t){const it=r.it,g=r.g,ok=ctx.walkable||(()=>true);
  if(!r.wk){const inner=r.model.children[0];r.wk={hx:g.position.x,hz:g.position.z,tx:g.position.x,tz:g.position.z,pause:1+rnd()*2,yaw:g.rotation.y,ph:0,mv:0,R:it.roam||7};r.legs=[];
   inner.updateMatrixWorld(true);const inv=inner.matrixWorld.clone().invert(),found=[];inner.traverse(n=>{if(n.name&&n.name.startsWith('leg_'))found.push(n);});
   r.l3=setupLegs3(r);if(r.l3)found.length=0;
   if(it.legs&&!r.legs2&&!r.l3)splitLegs(r);
   found.forEach((n,i)=>{const b=new THREE.Box3().setFromObject(n).applyMatrix4(inv),c=b.getCenter(new THREE.Vector3()),pv=new THREE.Group();pv.position.set(c.x*.45,b.max.y,c.z*.6);n.parent.add(pv);n.position.sub(pv.position);pv.add(n);r.legs.push({p:pv,y0:pv.position.y,h:b.max.y-b.min.y,off:(c.x>0)===(c.z>0)?0:Math.PI});});}
  const w=r.wk;if(w.pause>0){w.pause-=dt;w.mv+=(0-w.mv)*Math.min(1,dt*4);w.av=(w.av||0)*Math.max(0,1-dt*5);w.yaw+=w.av*dt;
   if(w.pause<=0){for(let q=0;q<12;q++){const a=rnd()*6.2832,d=(.35+.65*rnd())*w.R,x=w.hx+Math.cos(a)*d,z=w.hz+Math.sin(a)*d;let good=true;for(let s2=0;s2<=8&&good;s2++){const px=g.position.x+(x-g.position.x)*s2/8,pz=g.position.z+(z-g.position.z)*s2/8;if(!ok(px,pz,r))good=false;}if(good){w.tx=x;w.tz=z;break;}if(q===11)w.pause=2;}}}
  else{const dx=w.tx-g.position.x,dz=w.tz-g.position.z,d=Math.hypot(dx,dz),want=Math.atan2(-dz,dx)+(it.face||0);let dy=want-w.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));w.av=(w.av||0)+(Math.max(-1.1,Math.min(1.1,dy*1.6))-(w.av||0))*Math.min(1,dt*5);w.yaw+=w.av*dt;/* 轉彎有加減速，不會一下子扭過去 */w.turn=dy;const fac=Math.max(0,1-Math.abs(dy)*1.3);w.mv+=(fac-w.mv)*Math.min(1,dt*3);
   const sp=(it.speed||.55)*w.mv*(w.hurry||1),st=Math.min(d,sp*dt);if(d>.05){g.position.x+=dx/d*st;g.position.z+=dz/d*st;}if(d<.25){w.pause=2.5+rnd()*4;}w.ph+=dt*(it.gait||3.2)*w.mv;}
  g.rotation.y=w.yaw;if(ctx.ground)g.position.y=ctx.ground(g.position.x,g.position.z);
  // 腳的動畫只在鏡頭附近而且在畫面裡才跑
  g.getWorldPosition(v);const cd=v.distanceTo(camera.position);camera.getWorldDirection(fw);const vis=cd<45&&(v.sub(camera.position).dot(fw)>0||cd<8);
  if(r.l3&&!vis)r.l3.fresh=true;
  if(vis&&r.l3){const inner=r.model.children[0],ph=r.l3.ph,s=Math.sin(ph),h=(r.model.userData.h||1)/r.model.scale.x;inner.position.y=(r.iy0??(r.iy0=inner.position.y))+(Math.cos(ph*2)*.008-.006)*w.mv*h;inner.rotation.x=s*.02*w.mv;inner.rotation.z=Math.sin(ph*2+.6)*.012*w.mv+Math.sin(t*.4+r.ph)*.006*(1-w.mv);gait3(r,w,dt,0);}
  else if(vis&&r.legs2){gait(r,w,dt);const inner=r.model.children[0],s=Math.sin(w.ph),h=(r.model.userData.h||1)/r.model.scale.x;inner.position.y=(r.iy0??(r.iy0=inner.position.y))+(Math.cos(w.ph*2)*.008-.006)*w.mv*h;inner.rotation.x=s*.035*w.mv;inner.rotation.z=Math.sin(w.ph*2+.6)*.014*w.mv+Math.sin(t*.4+r.ph)*.008*(1-w.mv);inner.rotation.y=s*.025*w.mv;}
  else if(vis){const inner=r.model.children[0];for(const l of r.legs){const s=Math.sin(w.ph+l.off),c=Math.cos(w.ph+l.off);l.p.rotation.z=s*.2*w.mv;l.p.position.y=l.y0+Math.max(0,c)*l.h*.07*w.mv;}
   const bob=r.legs.length?Math.abs(Math.sin(w.ph))*.012*w.mv:Math.sin(w.ph*2)*.012*w.mv;inner.position.y=(r.iy0??(r.iy0=inner.position.y))+bob*(r.model.userData.h||1)/r.model.scale.x*.6;inner.rotation.z=(r.legs.length?Math.sin(w.ph)*.018:Math.sin(w.ph)*.03)*w.mv+Math.sin(t*.4+r.ph)*.012*(1-w.mv);if(!r.legs.length)inner.rotation.x=Math.sin(w.ph*.5)*.02*w.mv;}}
// 啟動：托卡馬克（線圈通電→電漿點火→發電→輸電→資料中心亮燈）、仿星器（線圈依序亮→電漿沿環流動）。平時留很弱的待機光
 const NZ='float ph(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}float pn(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z);}';
 /* 兵器架（黑液鐮刀、火焰刀）：跟大劍劍架同一系列的消光黑鐵件，加青色燈帶（自發光，不是燈）。每把兵器蓋自己那一段：底梁、後面兩根立柱、上下兩道橫桿、握把底下的承座、橫桿上夾住握把的叉。
    兩把的位置剛好差一段的寬度、朝向一樣，兩段就接成一座。it.wrack={hx:握把偏離模型中心多少, hw:這一段的半寬, hr:握把半徑, top:立柱高} */
 function buildWRack(r,m,o){const hw=o.hw||1,hr=o.hr||.12,hx=o.hx||0,top=o.top||2.1,G=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0x121316,metalness:.35,roughness:.78}),lit=new THREE.MeshBasicMaterial({color:0x7fe0c8}),
   box=(w,h,d,x,y,z,mm=mat)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mm);b.position.set(x,y,z);G.add(b);return b;};
  box(hw*2,1.8,.8,0,-.8,-.05);box(hw*2,.04,.74,0,.12,-.05);box(hw*2-.1,.025,.02,0,.09,.31,lit);                       /* 底梁、面板、前緣燈帶 */
  for(const s of [-1,1]){box(.12,top,.12,s*(hw-.06),top/2+.1,-.3);box(.02,top-.3,.015,s*(hw-.06),top/2+.1,-.235,lit);const br=box(.06,.62,.06,s*(hw-.045),.36,-.12);br.rotation.x=-.62;}   /* 立柱和斜撐 */
  box(hw*2,.07,.07,0,top+.06,-.3);box(hw*2-.2,.02,.015,0,top+.06,-.262,lit);box(hw*2,.06,.06,0,.95,-.3);                /* 頂桿（帶燈帶）、腰桿 */
  for(const s of [-1,1]){box(.05,.05,.36,hx+s*(hr+.06),.95,-.12);box(.05,.12,.05,hx+s*(hr+.06),1.0,.05);}                /* 夾住握把的叉 */
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(hr+.11,hr+.15,.14,20,1,true),mat);cup.material.side=2;cup.position.set(hx,.2,0);G.add(cup);const ring=new THREE.Mesh(new THREE.TorusGeometry(hr+.115,.012,6,28),lit);ring.rotation.x=Math.PI/2;ring.position.set(hx,.275,0);G.add(ring);   /* 承座和一圈燈 */
  r.g.add(G);r.rack=G;m.position.set(0,.145+m.userData.h/2,0);if(r.g.userData.beam)r.g.userData.beam.visible=false;}
 function hook(mt,key,body,u,ex,decl=''){mt.customProgramCacheKey=()=>'pw'+key;mt.onBeforeCompile=sh=>{sh.uniforms.uP=u.p;sh.uniforms.uT=u.t;if(ex)Object.assign(sh.uniforms,ex);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;uniform float uP,uT;'+decl+NZ).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{'+body+'}');};mt.needsUpdate=true;}
 /* 大劍的劍架（里子選的「L 形劍架 1c 流線」）：兩片消光黑的側板加橫桿。劍尖朝下、握把朝上，往後斜靠 55 度，護手托在架頂，劍身背面靠在中間的靠點上，劍尖懸空。
    尺寸照製作規劃 6.5：底框長 1.19 m、寬 0.44 m，握把頂端離地 1.58 m，劍尖離地 0.06 m；k 是洞府裡放大的倍數，從劍擺好之後的高度反推 */
 function buildRack(r,m){const h=m.userData.h,k=h/1.62,bx=new THREE.Box3().setFromObject(m),d=bx.max.z-bx.min.z,mat=new THREE.MeshStandardMaterial({color:0x121316,metalness:.35,roughness:.78}),G=new THREE.Group();
  const sh=new THREE.Shape(),P=(z,y)=>[z*k,y*k];sh.moveTo(...P(.0,.02));sh.bezierCurveTo(...P(.05,.5),...P(.04,1.0),...P(.07,1.22));sh.bezierCurveTo(...P(.09,1.32),...P(.2,1.36),...P(.27,1.3));sh.bezierCurveTo(...P(.31,1.22),...P(.3,1.0),...P(.3,.8));
  sh.bezierCurveTo(...P(.3,.5),...P(.4,.36),...P(.52,.36));sh.bezierCurveTo(...P(.62,.36),...P(.64,.5),...P(.66,.6));sh.bezierCurveTo(...P(.68,.68),...P(.76,.68),...P(.78,.58));sh.bezierCurveTo(...P(.82,.34),...P(.98,.12),...P(1.16,.07));sh.lineTo(...P(1.19,.02));sh.lineTo(...P(.0,.02));
  const ho=new THREE.Path();ho.moveTo(...P(.1,.3));ho.bezierCurveTo(...P(.1,.7),...P(.11,1.0),...P(.14,1.14));ho.bezierCurveTo(...P(.17,1.2),...P(.22,1.18),...P(.22,1.08));ho.bezierCurveTo(...P(.21,.7),...P(.22,.42),...P(.3,.26));ho.bezierCurveTo(...P(.2,.18),...P(.12,.2),...P(.1,.3));sh.holes.push(ho);
  const h2=new THREE.Path();h2.moveTo(...P(.36,.2));h2.bezierCurveTo(...P(.45,.27),...P(.6,.27),...P(.7,.3));h2.bezierCurveTo(...P(.72,.2),...P(.8,.14),...P(.9,.1));h2.lineTo(...P(.4,.1));h2.bezierCurveTo(...P(.37,.12),...P(.35,.16),...P(.36,.2));sh.holes.push(h2);
  const pg=new THREE.ExtrudeGeometry(sh,{depth:.014*k,bevelEnabled:false,curveSegments:14});pg.rotateY(-Math.PI/2);   /* 側板畫在 (前後, 高) 平面，轉成立起來的板 */
  const W=.178*k;for(const sx of [-1,1]){const p=new THREE.Mesh(pg,mat);p.position.set(sx*W+.007*k,0,-.595*k);G.add(p);}
  const bar=(z,y,w,t,l)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(l*k,t*k,w*k),mat);b.position.set(0,y*k,(z-.595)*k);G.add(b);return b;};
  bar(.03,.03,.06,.05,.44);bar(1.16,.03,.06,.05,.44);bar(.19,1.3,.05,.03,.37);bar(.2,.9,.03,.03,.37);bar(.72,.63,.04,.04,.37);bar(.55,.1,.03,.03,.37);
  r.g.add(G);r.rack=G;m.position.set(0,.06*k+h/2,(1.1-.595)*k-d/2);if(r.g.userData.beam)r.g.userData.beam.visible=false;}
 function setupPower(r,m){const u={p:{value:0},t:{value:0}},it=r.it;r.pw={u,p:0,dir:0,T:it.power==='tok'?11:7,steam:[]};const by={};m.traverse(n=>{if(n.isMesh){by[n.name]=n;n.material=n.material.clone();}});if(it.power==='sword'){setupSword(r,m,u);return;}
  /* 鉸鏈（牙套盒）：it.hinge={parts:[名字],pivot:[x,y,z],rest,open}，盒蓋繞插銷的軸（模型的 x 軸）轉。平常半開；按啟動先蓋上再整個掀開，按停止回到半開 */
  if(it.twoSide)m.traverse(n=>{if(n.isMesh)n.material.side=THREE.DoubleSide;});   /* 殼狀的模型（牙套盒的蓋子）內側也要畫 */
  if(it.shift)for(const k in it.shift)if(by[k])by[k].position.add(new THREE.Vector3(...it.shift[k]));   /* 個別零件挪位置（牙套盒：牙套放進底盒裡） */
  if(it.power==='hinge'){const h=it.hinge,G=new THREE.Group();r.pw.T=2.6;r.pw.keep=true;let par=null;for(const k of h.parts)if(by[k]){par=par||by[k].parent;by[k].position.sub(new THREE.Vector3(...h.pivot));G.add(by[k]);}if(par){G.position.set(...h.pivot);par.add(G);}const ang=p=>p<.4?h.rest*(1-p/.4):h.open*Math.min(1,(p-.4)/.5);G.rotation.x=ang(0);r.pw.tick=()=>{const p=r.pw.p,s=p*p*(3-2*p);G.rotation.x=ang(s);};return;}if(it.power==='cock'){r.pw.keep=true;setupCockpit(r,m,u);return;}
  r.pw.keep=true;   // 機器啟動之後，把它送回原位也繼續運轉；要再招來按 R 才停
  // 照示意影片調：托卡馬克是銅色線圈一個一個亮起來 → 電漿從暗紫色的環變成白粉色、亮到滿出來 → 熱管發橘光 → 變電、資料中心的機櫃亮藍光 → 冷卻塔冒蒸氣
  if(it.power==='tok'){for(const k of ['hall','glass','tok'])if(by[k]){by[k].material.transparent=true;by[k].material.depthWrite=false;(r.pw.fade||(r.pw.fade=[])).push([by[k].material,k==='hall'?.3:k==='tok'?.45:by[k].material.opacity,k==='hall'?.08:k==='tok'?.13:.2]);by[k].material.opacity=k==='hall'?.3:k==='tok'?.45:by[k].material.opacity;}   // 待機時廠房外殼就是半透明，看得到裡面的線圈和暗紫色的電漿環
   if(by.coil){const mt=by.coil.material;mt.color.setRGB(.95,.42,.16);mt.metalness=.55;mt.roughness=.38;hook(mt,'tc','float a=atan(vOP.z-.02,vOP.x+.655);float idx=floor((a+3.14159)/6.28318*10.);float on=smoothstep(0.,.018,uP*1.12-idx*.0155-.004);float pop=on*exp(-max(uP*1.12-idx*.0155-.004,0.)*40.);float ring=.5+.5*sin(a*18.-uT*3.);float hot=smoothstep(.16,.42,uP);totalEmissiveRadiance=vec3(1.,.36,.07)*(.05+on*(.26+.2*ring)+pop*1.1+hot*.22);',u);}
   if(by.glow){by.glow.material.fog=false;hook(by.glow.material,'tg','float x=vOP.x;float st=x<-.16?smoothstep(.0,.18,uP):x<.0?smoothstep(.36,.5,uP):x<.48?smoothstep(.52,.68,uP):smoothstep(.7,.86,uP);float run=.5+.5*sin(x*46.-uT*7.);float fl=x>.5?step(.35,ph(floor(vOP*42.)+floor(uT*5.)))*smoothstep(.7+ph(floor(vOP.zzz*9.))*.2,.95,uP+.08):1.;vec3 c=x<-.16?vec3(1.,.5,.14):x<.48?vec3(.3,.85,1.):vec3(.22,.52,1.);totalEmissiveRadiance=c*(.07+st*fl*(.75+1.25*run));',u);}
   if(by.dc)hook(by.dc.material,'td','float k=smoothstep(.7,.88,uP);float cell=ph(floor(vOP*vec3(30.,22.,30.)));float fl=step(.25,ph(floor(vOP*vec3(30.,22.,30.))+floor(uT*2.5+cell*4.)));totalEmissiveRadiance=vec3(.1,.34,1.)*k*(.35+.65*fl)*(.75+.25*sin(uT*1.7+cell*9.));',u);
   if(by.power)hook(by.power.material,'tp','float k=smoothstep(.36,.52,uP);float hot=smoothstep(-.05,-.42,vOP.x);float run=.6+.4*sin(vOP.x*40.+uT*5.);totalEmissiveRadiance=vec3(1.,.42,.08)*k*hot*.75*run;',u);
   if(by.tok){const pl=new THREE.Mesh(new THREE.TorusGeometry(.2,.072,18,72),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,vertexShader:'varying vec3 vOP,vN,vV;void main(){vOP=position;vN=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
     fragmentShader:'varying vec3 vOP,vN,vV;uniform float uP,uT;'+NZ+'void main(){float k=smoothstep(.16,.42,uP);float a=atan(vOP.y,vOP.x);float n=pn(vec3(a*3.-uT*2.2,vOP.z*30.,uT*.7));float rim=1.-abs(dot(normalize(vN),normalize(vV)));float fl=uP>.16&&uP<.24?.55+.45*step(.4,ph(vec3(floor(uT*24.)))):1.;vec3 idle=vec3(.4,.14,.72)*(.42+.3*n);vec3 hot=mix(vec3(1.,.92,.98),vec3(1.,.42,.86),smoothstep(.3,1.,rim))*(1.9+.6*n)*(.93+.07*sin(uT*9.));gl_FragColor=vec4(mix(idle,hot*fl,k),mix(.8,1.,k));}'}));
    pl.rotation.x=Math.PI/2;pl.position.set(-.655,.06,.02);by.tok.parent.add(pl);r.pw.pl=pl;r.pw.anchor=by.tok.parent;
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff9ae0,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false}));halo.position.copy(pl.position);halo.scale.setScalar(1.25);by.tok.parent.add(halo);r.pw.halo=halo;r.pw.tick=()=>{const k=Math.max(0,Math.min(1,(r.pw.p-.16)/.26));halo.material.opacity=k*k*.42;pl.scale.setScalar(1+.12*k);};
    for(let i=0;i<7;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xe8eef6,transparent:true,opacity:0,depthWrite:false,fog:false}));sp.userData={x:.18+(i%3)*.22,z:-.5+(i%2)*.1,o:i/7};by.tok.parent.add(sp);r.pw.steam.push(sp);}}}
  // 仿星器：線圈維持銀色，通電時一道冷白光沿環掃一圈；電漿是擰轉的帶子，從暗紫變成白粉色、很亮，光帶沿環流動
  else{
   if(by.coils)hook(by.coils.material,'sc','float a=(atan(vOP.z,vOP.x)+3.14159)/6.28318;float f=uP*1.6;float on=smoothstep(a-.03,a,f);float head=exp(-pow((a-f)*16.,2.))*step(f,1.05);float k=smoothstep(.45,.9,uP);totalEmissiveRadiance+=vec3(.7,.85,1.)*(on*.22+head*1.6)+vec3(1.,.5,.85)*k*(.42+.2*sin(uT*4.+a*40.));',u);
   if(by.plasma){r.pw.anchor=by.plasma.parent;r.pw.rim=it.size*.4;const mt=by.plasma.material;mt.transparent=true;mt.depthWrite=false;mt.fog=false;mt.color.setRGB(.2,.1,.26);hook(mt,'sp','float a=atan(vOP.z,vOP.x);float k=smoothstep(.45,.9,uP);float band=pow(.5+.5*sin(a*5.+vOP.y*26.-uT*4.),6.);float n=pn(vec3(a*4.-uT*1.5,vOP.y*20.,uT));float fl=uP>.45&&uP<.56?.5+.5*step(.4,ph(vec3(floor(uT*24.)))):1.;vec3 idle=vec3(.3,.1,.52)*(.3+.25*n);vec3 hot=mix(vec3(1.,.42,.88),vec3(1.,.8,.96),.25+.75*band)*(1.7+2.*band)*(.75+.25*n);totalEmissiveRadiance=mix(idle,hot*fl,k);diffuseColor.a*=.32+.66*k;',u);}}}
 // 原創座艙：模型檔裡的發光材質只有顏色、沒有強度，載入後照材質名補上。待機是微光；啟動照順序：能量核心先亮、脈動 → 紅色能量線從核心沿肋往外流 → 青色光帶一段一段亮 → 螢幕和 HUD 閃幾下開機
 const COCK={coreglow:[4.2,'core'],coreglow2:[3,'core'],redglow:[4.6,'red'],redpad:[.32,'pad'],grooveR:[.6,'red'],cyan:[4.6,'cyan'],hudC:[2.6,'scr'],hudC2:[2.6,'scr'],hudR:[2.6,'scr'],screen:[1.7,'scr'],scrBG:[1.5,'scr']};
 const COCKB={core:'float k=smoothstep(0.,.1,uP),st=smoothstep(.1,.3,uP);float fl=uP<.07?step(.35,ph(vec3(floor(uT*22.)))):1.;float pul=mix(.7+.3*sin(uT*7.),.9+.1*sin(uT*2.3),st);totalEmissiveRadiance*=.1+.9*k*fl*pul;',
  red:'float d=length(vOP-uC)*uS,f=(uP-.1)/.38-d;float on=smoothstep(0.,.07,f);float head=exp(-f*f*220.)*step(0.,f)*1.2;float run=pow(.5+.5*sin(d*34.-uT*5.5),5.);totalEmissiveRadiance*=.1+on*(.55+.45*run)+head;',
  cyan:'float d=length(vOP-uC)*uS,dq=floor(d*9.)/9.,f=(uP-.46)/.3-dq;float on=step(0.,f);float pop=on*exp(-f*26.)*.9;totalEmissiveRadiance*=.1+on*(.86+.04*sin(uT*3.+dq*20.))+pop;',
  pad:'float d=length(vOP-uC)*uS;float on=smoothstep(0.,.2,(uP-.2)/.5-d*.6);totalEmissiveRadiance*=.35+.65*on*(.9+.1*sin(uT*2.3));',
  scr:'float b=(uP-.78)/.2;float fl=b<0.?0.:b<.4?step(.45,ph(vec3(floor(uT*26.),floor(vOP.y*.02),1.))):1.;float roll=.93+.07*sin(vOP.y*.04-uT*2.6);totalEmissiveRadiance*=.08+.92*fl*roll*smoothstep(0.,.1,b+.05);'};
 function setupCockpit(r,m,u){const w=r.pw;w.T=8;m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert(),ms=[],cc=new THREE.Vector3(),bx=new THREE.Box3(),tmp=new THREE.Box3();let nCore=0;
  m.traverse(n=>{if(!n.isMesh||!COCK[n.material.name])return;const [gain,kind]=COCK[n.material.name],M=new THREE.Matrix4().multiplyMatrices(inv,n.matrixWorld);n.geometry.computeBoundingBox();tmp.copy(n.geometry.boundingBox).applyMatrix4(M);if(n.material.name==='coreglow'){bx.union(tmp);nCore++;}ms.push({n,gain,kind,M,box:tmp.clone()});});
  if(nCore)bx.getCenter(cc);let Rm=1e-3;for(const o of ms){const b=o.box;for(let i=0;i<8;i++)Rm=Math.max(Rm,cc.distanceTo(new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z)));}
  for(const o of ms){const mt=o.n.material,Mi=new THREE.Matrix4().copy(o.M).invert(),sc=new THREE.Vector3().setFromMatrixScale(o.M);mt.emissiveIntensity=o.gain;mt.fog=false;mt.toneMapped=true;
   hook(mt,'ck'+o.kind,COCKB[o.kind],u,{uC:{value:cc.clone().applyMatrix4(Mi)},uS:{value:sc.x/Rm}},'uniform vec3 uC;uniform float uS;');}
  {const ctr=k=>{const b=new THREE.Box3();for(const o of ms)if(k(o))b.union(o.box);return b.getCenter(new THREE.Vector3());};w.anchor=m;w.pts={core:cc.clone(),cyan:ctr(o=>o.n.material.name==='cyan'),hud:ctr(o=>/^hud|scrBG/.test(o.n.material.name))};}
  /* 仿星器給座艙供電（里子 12/25：「仿星氣有辦法供電給鋼蛋座艙嗎」）：四條導管從仿星器底下垂到座艙四周，光點往下流，仿星器啟動時變快變亮。
     連動：仿星器啟動 → 座艙跟著充能；仿星器停 → 座艙降回待命；仿星器沒開就啟動座艙 → 先把仿星器帶起來，等它轉起來座艙才開始充 */
  {const fu={t:{value:0},k:{value:0}},flow=new THREE.ShaderMaterial({uniforms:fu,fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t,k;void main(){float p=fract(v.x*9.-t);float b=smoothstep(.0,.25,p)*smoothstep(.7,.35,p);gl_FragColor=vec4(mix(vec3(.55,.6,.75),vec3(1.,.62,.3),k)*(.16+.2*b+k*(.12+.75*b)),1.);}'}),G=new THREE.Group(),H=(r.it.size||6)*1.28;
   /* 導管最後一段接進座艙本體：從外面朝中心打一條線，找到座艙外殼上的點，導管就插在那裡，接口加一個套環 */
   const rcF=new THREE.Raycaster(),sock=new THREE.MeshStandardMaterial({color:0x14161b,metalness:.6,roughness:.5}),yh=1.15;r.g.updateWorldMatrix(true,true);
   /* 仿星器和座艙分開擺（外府，Mac 12/27）：導管不從頭上垂下來，改成從仿星器的台座沿地面鋪過來，繞著座艙台座散開，再各自接進四周的插座 */
   const sg=list.find(q=>q.it.id==='stellarator'),V=new THREE.Vector3(),T=sg?r.g.worldToLocal(sg.g.getWorldPosition(new THREE.Vector3())):null,far=!!T&&Math.hypot(T.x,T.z)>4;
   const ground=(a,c,s,re,i)=>{const th=Math.atan2(T.z,T.x),L=Math.hypot(T.x,T.z),o=(i-1.5)*.32,P=[],on=(x,z,y=.08)=>{V.set(x,0,z);r.g.localToWorld(V);P.push(new THREE.Vector3(x,groundH(V.x,V.z)-r.g.position.y+y,z));},cx=Math.cos(th),sx=Math.sin(th);
    P.push(new THREE.Vector3(T.x-cx*1.9-sx*o,sg.g.position.y-r.g.position.y+.5,T.z-sx*1.9+cx*o));for(const k of [2.95,L*.35,L*.55,L*.72])on(T.x-cx*k-sx*o*(k>4?1.6:1),T.z-sx*k+cx*o*(k>4?1.6:1));
    let d=a-th;d=((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;const n=Math.max(1,Math.ceil(Math.abs(d)/.45)),R=3.5+.12*i;for(let k=0;k<=n;k++){const b=th+d*k/n;on(Math.cos(b)*R,Math.sin(b)*R);}
    P.push(new THREE.Vector3(c*3,.95,s*3),new THREE.Vector3(c*(re+.4),yh+.04,s*(re+.4)),new THREE.Vector3(c*(re-.12),yh,s*(re-.12)));return P;};
   for(let i=0;i<4;i++){const a=i/4*6.2832+.6,c=Math.cos(a),s=Math.sin(a);let re=2.2;rcF.set(r.g.localToWorld(new THREE.Vector3(c*6,yh,s*6)),new THREE.Vector3(-c,0,-s).transformDirection(r.g.matrixWorld));const hit=rcF.intersectObject(m,true)[0];if(hit)re=Math.max(.4,Math.hypot(...r.g.worldToLocal(hit.point.clone()).toArray().filter((_,k)=>k!==1)));
    if(far)G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ground(a,c,s,re,i)),110,.05,6),flow));else G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(c*1.5,H+.4,s*1.5),new THREE.Vector3(c*2.3,H*.72,s*2.3),new THREE.Vector3(c*Math.min(3.3,re+.9),H*.36,s*Math.min(3.3,re+.9)),new THREE.Vector3(c*Math.min(3.35,re+.75),yh+.55,s*Math.min(3.35,re+.75)),new THREE.Vector3(c*Math.min(3.3,re+.4),yh+.04,s*Math.min(3.3,re+.4))   /* 導管不能鼓到半徑 3.4 以外：再外面會擋到從出生點看派對光柱的視線 */,new THREE.Vector3(c*(re-.12),yh,s*(re-.12))]),36,.05,6),flow));
    const col=new THREE.Mesh(new THREE.CylinderGeometry(.11,.15,.3,12),sock);col.position.set(c*(re+.08),yh,s*(re+.08));col.rotation.set(0,-a,Math.PI/2);G.add(col);const rg=new THREE.Mesh(new THREE.TorusGeometry(.13,.02,6,20),flow);rg.position.set(c*(re+.24),yh,s*(re+.24));rg.rotation.y=-a+Math.PI/2;G.add(rg);w.feedR=(w.feedR||[]).concat(+re.toFixed(2));}
   G.userData.join='stellarator';/* 給 cliptest：這組導管本來就接在仿星器台座上 */r.g.add(G);w.feed={fu,G,ph:0,pt:0,on:false};}
  w.tick=t=>{const st=list.find(q=>q.it.id==='stellarator'),f=w.feed;if(!st||!st.pw){f.fu.k.value=0;return;}const sp=st.pw,k=sp.p;f.ph+=(t-f.pt)*(.3+2.4*k);f.pt=t;f.fu.t.value=f.ph;f.fu.k.value=k;
   const on=sp.dir>0||(sp.dir===0&&sp.p>.5);
   if(on&&!f.on&&w.dir<=0){w.dir=1;w.fed=true;}            // 仿星器啟動：座艙跟著充能
   if(!on&&f.on&&w.dir>=0&&w.p>0){w.dir=-1;w.fed=false;}   // 仿星器停：座艙降回待命
   f.on=on;
   if(w.dir>0&&!on){sp.dir=1;sp.byLink=true;f.on=true;}     // 先啟動座艙：把仿星器帶起來
   if(w.dir>0&&sp.p<.45)w.p=Math.min(w.p,.02);              // 電還沒到，座艙先等
   if(w.dir<0&&sp.byLink&&sp.dir>=0&&!w.fed){sp.dir=-1;sp.byLink=false;}   // 座艙帶起來的，座艙關了仿星器也收
  };}
 // 原創大劍充能：照短片的順序。微光 → 燈條由柄往劍尖依序亮 → 亮滿 → 地面法陣和背後符文光輪亮起、慢轉；三把各有配件
 function circleTex(n,k,seed){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineCap='round';x.translate(256,256);let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const ring=(rr,lw)=>{x.lineWidth=lw;x.beginPath();x.arc(0,0,rr,0,6.2832);x.stroke();};ring(236,4);ring(222,1.5);ring(150,2.5);ring(60,2);
  x.lineWidth=2;for(let i=0;i<48;i++){const a=i/48*6.2832,r0=i%4?240:236,r1=i%4?247:252;x.beginPath();x.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);x.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);x.stroke();}
  x.lineWidth=3;x.beginPath();for(let i=0;i<=n;i++){const a=(i*k%n)/n*6.2832-1.5708;x[i?'lineTo':'moveTo'](Math.cos(a)*220,Math.sin(a)*220);}x.stroke();
  if(n%k===0)for(let j=1;j<k;j++){x.beginPath();for(let i=0;i<=n/k;i++){const a=((i*k+j)%n)/n*6.2832-1.5708;x[i?'lineTo':'moveTo'](Math.cos(a)*220,Math.sin(a)*220);}x.stroke();}
  x.lineWidth=3;for(let i=0;i<n*2;i++){const a=(i+.5)/(n*2)*6.2832;x.save();x.rotate(a);x.translate(0,-186);x.beginPath();for(let q=0;q<3;q++){x.moveTo((rnd()-.5)*22,(rnd()-.5)*22);x.lineTo((rnd()-.5)*22,(rnd()-.5)*22);}x.stroke();x.restore();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
 function setupSword(r,m,u){const w=r.pw,it=r.it,col=new THREE.Color(it.tone);w.T=4.6;u.y={value:new THREE.Vector2(1,0)};
  m.traverse(n=>{if(!n.isMesh)return;const mt=n.material;if(!mt.emissive||mt.emissive.r+mt.emissive.g+mt.emissive.b<.01)return;mt.customProgramCacheKey=()=>'pwsw';mt.onBeforeCompile=sh=>{sh.uniforms.uP=u.p;sh.uniforms.uY=u.y;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWY=(modelMatrix*vec4(transformed,1.)).y;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWY;uniform float uP;uniform vec2 uY;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float t=uP*4.6,ch=clamp((t-1.)/1.6,0.,1.),K=smoothstep(2.6,2.78,t),ov=1.+.5*exp(-max(t-2.6,0.)/.35);float f=(uY.x-vWY)/max(uY.x-uY.y,.001);float on=smoothstep(ch+.015,ch-.015,f)*step(.001,ch);totalEmissiveRadiance*=mix(.55,.12,smoothstep(0.,.15,uP))+on*1.+K*.55*ov;}');};mt.needsUpdate=true;});
  w.prep=()=>{const inner=m.children[0],B=new THREE.Box3().setFromObject(m),H=B.max.y-B.min.y,C=B.getCenter(new THREE.Vector3()),nq=inner.getWorldQuaternion(new THREE.Quaternion()),nv=new THREE.Vector3(0,0,-1).applyQuaternion(nq);nv.y=0;nv.normalize();
   const G=new THREE.Group();scene.add(G);const add=(geo,o)=>{const ms=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,...o}));G.add(ms);return ms;};
   const vr={sword_a:[6,2,7],sword_b:[7,3,11],sword_c:[8,3,5]}[it.id]||[6,2,3],tex=circleTex(...vr);
   const disc=add(new THREE.PlaneGeometry(H*.84,H*.84),{map:tex});disc.rotation.x=-Math.PI/2;disc.position.set(C.x,B.min.y-H*.03,C.z);
   const halo=add(new THREE.PlaneGeometry(H*.6,H*.6),{map:tex});halo.position.copy(C).addScaledVector(nv,-H*.1);halo.position.y+=H*.16;halo.lookAt(halo.position.clone().add(nv));
   const mini=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x8a93a0,metalness:1,roughness:.3,envMap:env,emissive:col,emissiveIntensity:0}),12),dm=new THREE.Object3D();
   for(let i=0;i<12;i++){const a=i/12*6.2832;dm.position.set(C.x+Math.cos(a)*H*.36,B.min.y+H*.06,C.z+Math.sin(a)*H*.36);dm.rotation.set(0,-a,0);dm.scale.set(H*.012,H*.085,H*.004);dm.updateMatrix();mini.setMatrixAt(i,dm.matrix);}G.add(mini);
   const ex=[];
   if(it.id==='sword_a'){const ice=new THREE.MeshStandardMaterial({color:0xbfefff,metalness:.1,roughness:.15,envMap:env,transparent:true,opacity:.75,emissive:col,emissiveIntensity:0});for(let i=0;i<16;i++){const a=i/16*6.2832+.2,rr=H*(.44+(i%3)*.03),h=H*(.07+(i*7%5)*.022),c=new THREE.Mesh(new THREE.ConeGeometry(h*.2,h,5),ice);c.position.set(C.x+Math.cos(a)*rr,B.min.y-H*.03+h*.45,C.z+Math.sin(a)*rr);c.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35);G.add(c);}ex.push((t,K)=>{ice.emissiveIntensity=.05+K*.35;});}
   if(it.id==='sword_b'){const rt=new THREE.Vector3().crossVectors(nv,new THREE.Vector3(0,1,0)),bolts=[];for(let i=0;i<6;i++){const sd=i<3?-1:1,pts=[];let px=H*(.2+(i%3)*.06);for(let q=0;q<=7;q++){pts.push(C.clone().addScaledVector(rt,sd*(px+((q*37+i*17)%11-5)*H*.006)).setY(B.min.y+H*(.02+q*.075)));px+=((q*13+i*7)%5-2)*H*.012;}
      const ln=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',0),20,H*.004,4),new THREE.MeshBasicMaterial({color:0xfff0d0,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));ln.visible=false;G.add(ln);bolts.push(ln);}
    ex.push((t,K)=>{const fi=Math.floor(t*8);bolts.forEach((b,i)=>{b.visible=K>.5&&((i%2)===fi%2||fi%5===0);});});}
   if(it.id==='sword_c'){const bk=new THREE.Mesh(new THREE.CircleGeometry(H*.165,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,fog:false}));bk.position.copy(halo.position).addScaledVector(nv,H*.01);bk.quaternion.copy(halo.quaternion);G.add(bk);
    const rg=add(new THREE.RingGeometry(H*.165,H*.18,64),{});rg.position.copy(bk.position);rg.quaternion.copy(halo.quaternion);const orb=[.21,.245].map((q,i)=>{const o=add(new THREE.TorusGeometry(H*q,H*.0025,6,96),{});o.position.copy(bk.position);G.add(o);return o;});
    ex.push((t,K)=>{bk.material.opacity=K*.9;rg.material.opacity=K*.8;orb.forEach((o,i)=>{o.material.opacity=K*.6;o.quaternion.copy(halo.quaternion);o.rotateY(.5+i*.5);o.rotateX((.5+.3*i)*t);});});}
   m.attach(G);w.G=G;w.y0=[B.max.y,B.min.y,m.getWorldPosition(new THREE.Vector3()).y];let rot=0,lt=0;
   w.tick=t=>{const tt=w.p*4.6,K=Math.min(1,Math.max(0,(tt-2.6)/.18)),s=Math.min(1,w.p/.1),dy=m.getWorldPosition(new THREE.Vector3()).y-w.y0[2];u.y.value.set(w.y0[0]+dy,w.y0[1]+dy);G.visible=w.p>0;
    const dt=Math.min(.1,Math.max(0,t-lt));lt=t;rot+=dt*.45*K;disc.rotation.z=rot;halo.rotation.z=-rot*.4;disc.material.opacity=s*.07+K*.5;halo.material.opacity=s*.06+K*.45;mini.material.emissiveIntensity=K*.25;for(const f of ex)f(t,K);};};}
 function power(){if(!ins.on||!ins.r.pw||ins.dir<0)return null;const w=ins.r.pw;w.dir=w.dir>0?-1:1;w.byLink=false;if(w.dir>0)shotStart(ins.r);else shotEnd();if(w.dir>0&&w.prep){if(!w.G)w.prep();faceCam(.3);}return w.dir>0;}
// 亮燈記憶挑戰：照概念圖用程式做的牆面按鈕板。4×4 圓頂按鈕、上方狀態列、下方開始鈕
 function buildMemory(){const g=new THREE.Group(),std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,metalness:.5,roughness:.5,envMap:ctx.env,envMapIntensity:1,...o});
  const box=(w,h,d,x,y,z,mt)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);b.position.set(x,y,z);g.add(b);return b;};
  box(2.2,2.3,.12,0,0,0,std(0x7c8086));box(1.72,1.72,.06,0,-.02,.07,std(0x2a2d31,{roughness:.7}));box(.16,1.6,.16,0,-1.9,-.02,std(0x3a3d42));box(1.2,.1,.8,0,-2.7,0,std(0x3a3d42));
  for(const sx of[-1,1])box(.42,.07,.02,sx*.62,-1.0,.07,std(0xd8a820,{metalness:.2}));const sb=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.06,20),std(0xe0b020,{metalness:.3,emissive:0x3a2a00}));sb.rotation.x=Math.PI/2;sb.position.set(0,-1.0,.09);g.add(sb);
  const cv=document.createElement('canvas');cv.width=512;cv.height=64;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.19),new THREE.MeshBasicMaterial({map:tx}));bar.position.set(0,1.0,.065);g.add(bar);
  const btn=[],dome=new THREE.SphereGeometry(.17,20,10,0,6.2832,0,1.5708);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const mt=new THREE.MeshStandardMaterial({color:0x3a3d42,roughness:.45,metalness:.2,emissive:0x000000});const d=new THREE.Mesh(dome,mt);d.rotation.x=Math.PI/2;d.scale.set(1,.55,1);d.position.set(-.6+i*.4,.58-j*.4,.1);g.add(d);btn.push({d,mt,z:.1,i,j});
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.18,.012,6,24),std(0x1b1d20));rim.position.set(d.position.x,d.position.y,.1);g.add(rim);}
  const M={btn,bar:(a,b)=>{const x=cv.getContext('2d');x.fillStyle='#0c1410';x.fillRect(0,0,512,64);x.fillStyle='#9fe8b0';x.font='400 30px \'Noto Sans TC\',sans-serif';x.textBaseline='middle';x.textAlign='left';x.fillText(a,18,34);x.textAlign='right';x.fillText(b,494,34);tx.needsUpdate=true;},last:''};memStep(M,-1);return {g,M};}
 const MSEQ=[{n:2,t0:0,seq:[0,5,4]},{n:3,t0:6.2,seq:[1,8,6,10]}];
 function memStep(M,t){let L=MSEQ[0],lit=-1,press=-1,pass=false,txt=['第 1 關 / 3','按開始'];
  if(t>=0){L=t<MSEQ[1].t0?MSEQ[0]:MSEQ[1];const u=t-L.t0,n=L.seq.length,d=.55,a0=.5,b0=a0+n*d+.4,c0=b0+n*d+.3;const lv=L.n===2?'第 1 關 / 3':'第 2 關 / 3';
   if(u<b0-.2){txt=[lv,'看好順序'];const k=Math.floor((u-a0)/d);if(u>=a0&&k<n&&(u-a0)%d<d*.75)lit=L.seq[k];}else if(u<c0){txt=[lv,'換你按'];const k=Math.floor((u-b0)/d);if(u>=b0&&k<n&&(u-b0)%d<d*.7)press=L.seq[k];}else{txt=[lv,'過關'];pass=true;}}
  for(const b of M.btn){const act=b.i<L.n&&b.j<L.n,id=b.j*4+b.i;let col=act?0xd9dcdf:0x3a3d42,em=act?0x1a1c1e:0x000000,z=b.z;if(act&&pass){col=0x9df0b0;em=0x1f9a48;}if(id===lit){col=0xb8f5c6;em=0x2bbf5c;}if(id===press){col=0xffffff;em=0x5a6a60;z=b.z-.035;}b.mt.color.setHex(col);b.mt.emissive.setHex(em);b.d.position.z=z;}
  const key=txt.join('|');if(key!==M.last){M.last=key;M.bar(txt[0],txt[1]);}}
 // 亮燈記憶挑戰・真的可以玩：看燈亮的順序，照著點按鈕。三關（2×2 記 3 個、3×3 記 4 個、4×4 記 5 個），按錯重看一次，過關亮綠燈
 function memSeq(lv){const n=lv+2,len=lv+3,s=[];while(s.length<len){const id=Math.floor(Math.random()*n)*4+Math.floor(Math.random()*n);if(id!==s[s.length-1])s.push(id);}return s;}
 function game(){if(!ins.on||!ins.r.mem||ins.dir<0)return false;const M=ins.r.mem;if(M.g){M.g=null;memStep(M,-1);return false;}if(ins.play)ins.play.t=-1;if(ins.ex&&ins.ex.t>0)ins.ex.dir=-1;M.g={lv:0,phase:'show',t:0,seq:memSeq(0),idx:0,press:-1,pt:0,bad:-1,time:0,tries:0};faceCam(0,1);return true;}
 function memPress(M,id){const g=M.g;if(!g||g.phase!=='input')return;const n=g.lv+2;if(id%4>=n||Math.floor(id/4)>=n)return;g.press=id;g.pt=.22;
  if(id===g.seq[g.idx]){g.idx++;if(g.idx===g.seq.length){g.phase=g.lv===2?'done':'pass';g.t=0;if(g.phase==='done'&&ins.onMem)ins.onMem(g);}}else{g.phase='fail';g.bad=id;g.t=0;g.tries++;}}
 function memGame(M,dt){const g=M.g,n=g.lv+2,d=.62;g.t+=dt;g.pt-=dt;if(g.phase!=='done')g.time+=dt;let lit=-1,txt='';
  if(g.phase==='show'){const k=Math.floor((g.t-.7)/d);if(g.t>=.7&&k<g.seq.length&&(g.t-.7)%d<d*.72)lit=g.seq[k];txt='看好順序';if(g.t>.7+g.seq.length*d+.15){g.phase='input';g.idx=0;g.t=0;}}
  else if(g.phase==='input')txt='換你按 '+g.idx+' / '+g.seq.length;
  else if(g.phase==='pass'){txt='過關';if(g.t>1.3){g.lv++;g.seq=memSeq(g.lv);g.phase='show';g.t=0;}}
  else if(g.phase==='fail'){txt='按錯了，再看一次';if(g.t>1.3){g.phase='show';g.t=0;g.bad=-1;}}
  else txt='全部過關 '+g.time.toFixed(1)+' 秒';
  const ok=g.phase==='pass'||g.phase==='done';
  for(const b of M.btn){const act=b.i<n&&b.j<n,id=b.j*4+b.i;let col=act?0xd9dcdf:0x3a3d42,em=act?0x1a1c1e:0x000000,z=b.z;if(act&&ok){col=0x9df0b0;em=0x1f9a48;}if(act&&g.phase==='fail'){col=id===g.bad?0xff8a80:0xd9dcdf;em=id===g.bad?0xc0281c:0x1a1c1e;}if(id===lit){col=0xb8f5c6;em=0x2bbf5c;}if(id===g.press&&g.pt>0){z=b.z-.035;if(g.phase!=='fail'){col=0xffffff;em=0x5a6a60;}}b.mt.color.setHex(col);b.mt.emissive.setHex(em);b.d.position.z=z;}
  const a=g.phase==='done'?'全部過關':'第 '+(g.lv+1)+' 關 / 3',key=a+'|'+txt;if(key!==M.last){M.last=key;M.bar(a,txt);}}
 function orbNext(){const o=ins.on&&ins.r&&ins.r.orb;if(!o)return;o.idx=(o.idx+1)%6;}
 function play(){if(!ins.on||!ins.play||ins.dir<0)return;if(ins.ex&&ins.ex.t>0)ins.ex.dir=-1;ins.play.t=0;}
 let last=null,moved=0,drag=false;const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
 /* 拆件模式（it.kit）：滑鼠移到零件上，那一件亮起來、提示列顯示零件名（kit.names 對照表，沒有就用模型裡的名字）。材質可能幾件共用，第一次亮的時候才各自複製一份 */
 let kitOn=null;const KITHINT='拖曳旋轉・滾輪遠近・X 拆件・Esc 送回';
 function kitLight(p,on){if(!p)return;if(!p.hl){p.hl=[];p.m.traverse(n=>{if(n.isMesh&&n.material&&n.material.emissive){n.material=n.material.clone();p.hl.push({mt:n.material,e:n.material.emissive.clone(),i:n.material.emissiveIntensity});}});}
  for(const h of p.hl){if(on){h.mt.emissive.copy(h.e).lerp(new THREE.Color(0x9fe6ff),.5);h.mt.emissiveIntensity=Math.max(h.i,.55);}else{h.mt.emissive.copy(h.e);h.mt.emissiveIntensity=h.i;}}}
 function kitHover(e){if(!ins.ex||ins.t<1)return false;pt.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(pt,camera);const hit=ray.intersectObjects(ins.ex.parts.map(p=>p.m),true)[0];let p=null;
  if(hit){let o=hit.object;while(o&&!(p=ins.ex.parts.find(q=>q.m===o)))o=o.parent;}
  if(p!==kitOn){kitLight(kitOn,false);kitOn=p;kitLight(p,true);const nm=p&&((ins.r.it.kit.names||{})[p.m.name]||p.m.name);ui.hint(nm?'零件：'+nm+'　｜　X '+(ins.ex.dir>0?'組回':'拆件')+'・Esc 送回':KITHINT);}return !!p;}
 const input={
  down(e){shotEnd();drag=true;last=[e.clientX,e.clientY];moved=0;},
  move(e){if(!drag&&ins.on&&ins.r.it.kit)kitHover(e);if(!drag||!ins.on)return;ins.spinTo=null;const dx=e.clientX-last[0],dy=e.clientY-last[1];if(ins.r.it.still){ctx.orbit&&ctx.orbit(dx,dy);last=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);return;}   /* 不轉的法寶：拖曳改成轉鏡頭 */ins.spin+=dx*.009;ins.tilt=Math.max(-.9,Math.min(.9,ins.tilt+dy*.006));last=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);},
  up(e){if(e.button===2||e.button===1){drag=false;return;}const was=drag;drag=false;if(was&&moved<6&&ins.t>=1&&!document.body.classList.contains('photoOn')){pt.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(pt,camera);const MG=ins.r.mem;if(MG&&MG.g){const h=ray.intersectObjects(MG.btn.map(b=>b.d),false)[0];if(h){const b=MG.btn.find(q=>q.d===h.object);memPress(MG,b.j*4+b.i);return;}}if(ins.r.it.kit&&kitHover(e))return;   /* 手機：點一下零件顯示名字 */const bb=new THREE.Box3().setFromObject(ins.r.model);if(!ray.ray.intersectsBox(bb))release();}},
  key(e){if(e.key==='Escape'||e.key==='Enter'){release();return true;}if(e.key==='e'||e.key==='E'||((e.key==='x'||e.key==='X')&&ins.r.it.kit)){ui.setEx(explode());return true;}if(e.key==='p'||e.key==='P'){if(ins.r.mem&&ins.r.mem.g)game();play();return true;}if((e.key==='g'||e.key==='G')&&ins.r.mem){const on=game();ui.setGame&&ui.setGame(on);return true;}if(e.key==='q'||e.key==='Q'){orbNext();return true;}if(e.key==='r'||e.key==='R'){const on=power();if(on!==null&&ui.setPow)ui.setPow(on);return true;}if(e.key==='ArrowLeft'){ins.spin-=.25;return true;}if(e.key==='ArrowRight'){ins.spin+=.25;return true;}return false;},
  wheelN(n){shotEnd();ins.dist=Math.min(ins.dMax,Math.max(ins.dMin,ins.dist*Math.pow(1.1,n)));},   /* n：幾格滾輪（可以是小數，正的拉遠） */
  wheel(e){shotEnd();ins.dist=Math.min(ins.dMax,Math.max(ins.dMin,ins.dist*(e.deltaY>0?1.1:.91)));},pinch(k){shotEnd();ins.dist=Math.min(ins.dMax,Math.max(ins.dMin,ins.dist/k));},
  twist(a){if(!ins.on)return;if(ins.r.it.still){ctx.orbit&&ctx.orbit(a*110,0);return;}shotEnd();ins.spinTo=null;ins.spin+=a;},   /* 雙指旋轉：轉法寶 */
  pan(dx,dy){if(!ins.on||!ins.r)return;shotEnd();const e=camera.matrixWorld.elements,k=ins.dist*.0016,m=ins.r.it.size*(ins.r.it.small?.5:.45);ins.pv.x+=(-e[0]*dx+e[4]*dy)*k;ins.pv.y+=(-e[1]*dx+e[5]*dy)*k;ins.pv.z+=(-e[2]*dx+e[6]*dy)*k;if(ins.pv.length()>m)ins.pv.setLength(m);}};   /* 雙指平移：挪動取景 */
 const fr=new THREE.Frustum(),frM=new THREE.Matrix4(),sph=new THREE.Sphere(),stat={seen:0,lod:0};
 const strm=createStream({list,ins,camera,on:!!globalThis.__dfPhone});
 let nearIdx=-1;const v=new THREE.Vector3(),fw=new THREE.Vector3(),tc=new THREE.Color();
 function update(dt,t,hoverIdx){
  let best=-1,bd=1e9,qi=-1,qd=1e9,pi=-1,pd=1e9;const high=ctx.high&&ctx.high();frM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(frM);stat.seen=0;stat.lod=0;
  list.forEach((r,i)=>{const it=r.it;r.g.getWorldPosition(v);const d=Math.hypot(v.x-camera.position.x,v.z-camera.position.z);
   if(r.state==='idle'&&!r.failed&&!r.p){if(d<(globalThis.__dfPhone?strm.reach(r):it.small?16:32)||(high&&!it.small&&strm.allow(r,d))){if(d<qd){qd=d;qi=i;}}else if(!it.small&&d<pd){pd=d;pi=i;}}else if(r.state==='loading'&&r.prog<.85)r.prog+=(.85-r.prog)*Math.min(1,dt*.1);   /* 伺服器沒給檔案大小時，進度照時間慢慢走 */
   const reach=it.small?4.2:it.size*.7+7;camera.getWorldDirection(fw);const front=((v.x-camera.position.x)*fw.x+(v.z-camera.position.z)*fw.z)/(d||1);if(!high&&d<reach&&d<bd&&(front>.55||d<2.5)&&!((it.small||it.hall)&&!ctx.inside())&&!(!(it.small||it.hall)&&ctx.inside())){bd=d;best=i;}
   const tgt=(i===nearIdx||i===hoverIdx||(ins.on&&ins.r===r))?1:0;r.glow+=(tgt-r.glow)*Math.min(1,dt*3);
   if(r.g.userData.ring)r.g.userData.ring.material.color.copy(r.tone).multiplyScalar(.45+1.6*r.glow+.12*Math.sin(t*2+r.ph));
   if(r.model){if(r.grow<1){r.grow=Math.min(1,r.grow+dt/1.2);const k=1-Math.pow(1-r.grow,3);const s=r.model.userData.s0||(r.model.userData.s0=r.model.scale.x*1000);r.model.scale.setScalar(s*k);}
    const mine=ins.on&&ins.r===r,up=mine?ins.k*ins.lift+(ins.exl||0):0;
    /* 畫面外或很遠的法寶：走路、擺動、自轉先停，回到畫面裡再接著動。遠處再把小零件藏起來（細看時一定全部顯示） */
    r.model.getWorldPosition(sph.center);sph.center.y+=(it.float||0)*0+it.size*.3;sph.radius=it.size*1.3;const seen=mine||(d<75&&fr.intersectsSphere(sph));r.seen=seen;if(seen)stat.seen++;
    if(r.detail&&r.detail.length){const lod=!mine&&!(ins.on&&ins.dir!==0)&&r.grow>=1&&d>(ctx.lite?20:34)+(r.lod?0:4);if(lod!==!!r.lod){r.lod=lod;for(const x of r.detail)x.visible=!lod;}if(r.lod)stat.lod++;}
    if(r.orb){const o=r.orb;if(!mine&&o.idx!==0)o.idx=0;const on=o.idx<5?1:0;if(on)o.col.lerp(tc.set(ORB[o.idx]),Math.min(1,dt*6));o.k+=(on-o.k)*Math.min(1,dt*5);o.u.c.value.copy(o.col);o.u.t.value=t;const br=mine?1:.55+.3*Math.sin(t*1.1);o.u.k.value=o.k*br;o.ol.color.copy(o.col);o.ol.intensity=o.k*br*(mine?7:5);if(r.halos)r.halos.forEach(h=>h.material.opacity=.5*o.k*br);}
    if(r.pw){const w=r.pw;if(!mine&&w.dir>0&&!w.linked&&!w.keep)w.dir=-1;if(w.dir){w.p=Math.max(0,Math.min(1,w.p+w.dir*dt/w.T*(w.dir<0?2.2:1)));if(w.p<=0)w.dir=0;}w.u.p.value=w.p;w.u.t.value=t;if(w.tick)w.tick(t);if(w.fade){const f=Math.min(1,w.p/.1);for(const [mt,o0,o1] of w.fade)mt.opacity=o0+(o1-o0)*f;}
     w.steam.forEach(sp=>{const f=(t*.2+sp.userData.o)%1,k=Math.max(0,Math.min(1,(w.p-.5)/.25));sp.position.set(sp.userData.x+f*.06,.16+f*.5,sp.userData.z);sp.scale.setScalar(.1+f*.32);sp.material.opacity=k*.42*Math.sin(f*Math.PI);});}
     if(it.creature&&r.grow>=1&&(seen||mine)){petStep(r,dt,t,{mine,cam:camera.position,ok:ctx.walkable||(()=>true)});if(!mine){roamStep(r,dt,t);petAfter(r);}}
    if(it.creature&&!mine&&r.grow>=1&&seen){const inner=r.model.children[0];if((r.legs&&r.legs.length)||r.legs2||r.l3){}else if(it.creature==='breath'){const b=Math.sin(t*.9+r.ph);inner.scale.set(1+.006*b,1+.014*b,1+.01*b);}
     else{const cyc=(t*.5+r.ph)%9,st=cyc<1.6?Math.sin(cyc/1.6*Math.PI):0,sw=Math.sin(t*.35+r.ph)*.012;inner.rotation.z=sw+Math.sin(cyc*7.85)*.03*st;inner.rotation.x=Math.sin(cyc*3.9)*.012*st;r.model.position.y=r.baseY+Math.abs(Math.sin(cyc*7.85))*.05*st;}}
    if(it.float&&!it.plant){   /* plant：插在地上或座上的兵器，用 float 定高度但不浮動、不自轉 */r.model.position.y=r.baseY+up+Math.sin(t*.7+r.ph)*.35;if(!mine&&seen){r.model.rotation.y=t*.12;r.model.rotation.x=.25*Math.sin(t*.2);}}else if(mine&&!it.still&&it.lift!==0/* 立在地上的不離地、不浮動 */)r.model.position.y=r.baseY+up+Math.sin(t*1.1)*.06*ins.k;}
  });
  /* 載入排隊：近的先載、同時最多三件（一進場全部一起解碼會卡）；被點到的那件不排隊。附近都載完後，閒置時再把遠處的大件一件一件預載 */
  if(qi>=0){if(active<3)load(list[qi]);}else if(pi>=0&&active===0&&!ins.on&&!idleReq&&!ctx.lite){   /* 手機和記憶體小的電腦不預載遠處的，走近才載 */idleReq=true;const far=list[pi];(window.requestIdleCallback||(f=>setTimeout(f,300)))(()=>{idleReq=false;if(active===0)load(far);},{timeout:3000});}
  strm.tick(dt);if(ins.want>=0&&!ins.on)wantHint();
  nearIdx=best;
  if(!ins.on){if(best>=0){const r=list[best];r.g.getWorldPosition(v);{/* 補光往鏡頭方向至少離法寶 0.5 個尺寸：人站得很近時，光不能貼在模型上（茉莉的毛領會被照成一團白） */const dd=Math.hypot(camera.position.x-v.x,camera.position.z-v.z)||1,tt=r.it.small?.25:Math.min(.8,Math.max(.25,r.it.size*.5/dd));roam.position.set(v.x*(1-tt)+camera.position.x*tt,v.y+(r.it.small?.4:r.it.size*.75),v.z*(1-tt)+camera.position.z*tt);}roam.color.copy(r.tone).lerp(new THREE.Color(0xffffff),.55);roam.distance=r.it.small?7:r.it.size*2.6;roam.intensity+=((r.it.small?5:Math.min(7,r.it.size*1.2))-roam.intensity)*Math.min(1,dt*2.5);ui.showMini(r.it,r.state!=='ready');}
   else{roam.intensity+=(0-roam.intensity)*Math.min(1,dt*2.5);ui.showMini(null);}}
  if(ins.on){const r=ins.r,it=r.it,m=r.model;ins.t=cl(ins.t+ins.dir*dt/1.3);const k=ins.k=ease(ins.t);
   // 自轉速度依大小：大件慢
   if(ins.dir>0&&!drag&&!m.userData.photo&&!(ins.ex&&ins.ex.t>0)&&!(ins.play&&ins.play.t>=0)&&!(ins.r.mem&&ins.r.mem.g)&&!it.still)if(!ins.shot)ins.spin+=dt*k*(it.small?.5:Math.max(.12,.9/Math.sqrt(it.size)));
   if(ins.spinTo!=null&&ins.dir>0){ins.spin+=(ins.spinTo-ins.spin)*Math.min(1,dt*5);if(!(ins.ex&&ins.ex.dir>0)&&Math.abs(ins.spinTo-ins.spin)<.01)ins.spinTo=null;}
   if(ins.r.mem&&ins.r.mem.g){if(ins.dir>0)memGame(ins.r.mem,dt);else{ins.r.mem.g=null;memStep(ins.r.mem,-1);ui.setGame&&ui.setGame(false);}}
   if(ins.dir<0){ins.spinTo=null;ins.spin*=Math.pow(.03,dt);ins.tilt*=Math.pow(.03,dt);}
   if(it.kit&&!ins.faced&&ins.dir>0&&ins.k>.97){ins.faced=true;faceCam(0,it.kit.nz||1);}   /* 公仔類（龍椅、霜龍、茉莉）：不管人從哪一側點開，細看時都轉成正面朝鏡頭（里子 12/25：龍椅背對觀眾） */
   if(it.face&&!ins.faced&&ins.k>.97){ins.faced=true;/* 扁的小件（令牌、匕首、胸章）：招到面前後把正面轉向鏡頭。face 是模型自己座標裡正面的法線 */const inner=m.children[0],n=new THREE.Vector3(...it.face).applyQuaternion(inner.getWorldQuaternion(new THREE.Quaternion())),p=m.getWorldPosition(new THREE.Vector3()),c=ctx.camera.position;let d=Math.atan2(c.x-p.x,c.z-p.z)-Math.atan2(n.x,n.z);d=((d+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;ins.spinTo=ins.spin+d;}
   if(it.still){ins.spin=0;ins.tilt=0;m.rotation.set(0,0,0);}else if(!it.float||true){m.rotation.y=(it.float?m.rotation.y*(1-k):0)+ins.spin;m.rotation.x=ins.tilt;}
   r.g.updateMatrixWorld(true);if(it.still)r.g.localToWorld(ins.center.set(0,0,-(m.userData.h||0)*.3));/* 嵌牆的：模型重新置中過，原點不在正中間，鏡頭改對準洞口中心往裡一點 */else m.getWorldPosition(ins.center);shotStep(dt);ins.raw=(ins.raw||new THREE.Vector3()).copy(ins.center);ins.center.add(ins.fo).add(ins.pv);
   {const exOn=ins.ex&&ins.ex.dir>0;ins.exl+=((exOn?ins.ex.lx:0)-ins.exl)*Math.min(1,dt*3);const cd=camera.position.distanceTo(ins.center);ins.shade.position.copy(ins.center);ins.shade.scale.setScalar(Math.max(cd,ins.dist)*1.25+(exOn?ins.ex.R:0)+2);ins.shade.material.opacity=.5*k;
    if(k>.25&&ins.dir>0){const rad=(exOn?ins.ex.R:(it.small?it.size*.55:it.size*.5))+.35;for(const o of ins.occ){if(o.h)continue;if(it.still&&(o.tag==='roof'||o.tag==='ws'))continue;/* 嵌在煉器坊立面上的：鏡頭在立面正前方，房子不用藏，藏了反而看不出它嵌在牆上 */const near=it.small&&o.tag==='ws';for(let s2=1;s2<=(near?5:8);s2++){v.lerpVectors(camera.position,ins.center,s2/8);if(o.bx.distanceToPoint(v)<(near?rad*(s2/8)*.7+.12:rad*(s2/8)+.3)+(o.tag==='zip'?rad*.8+1.5:0)){   /* 滑索的鋼索很長，斜斜橫過畫面邊緣也很搶眼，範圍抓寬一點 */o.h=true;o.o.traverse(x=>{if((x.isMesh||x.isLine||x.isPoints||x.isSprite)&&x.visible){x.visible=false;ins.hid.push(x);}});/* 只藏看得到的模型，不藏整組：整組藏起來會連裡面的燈一起消失，場景燈數一變，所有材質的 shader 都要重編，畫面會卡住好幾秒 */break;}}}}}
   ins.circle.children.forEach((c,j)=>{c.material.opacity=k*(j===3?.35:.75);if(j<3)c.rotation.z=t*(.3+j*.2)*(j%2?-1:1);});ins.circle.scale.setScalar(.4+.6*k);
   roam.position.copy(ins.center).lerp(camera.position,.45);roam.position.y+=it.small?.3:it.size*.3;roam.color.copy(r.tone).lerp(new THREE.Color(0xffffff),.7);roam.distance=it.small?6:it.size*3;roam.intensity+=((it.small?4:Math.min(18,it.size*2.4))-roam.intensity)*Math.min(1,dt*2.5);ui.showMini(null);
   if(ins.ex&&ins.ex.dir){const x=ins.ex;x.t=Math.max(0,Math.min(x.T,x.t+x.dir*dt));x.parts.forEach((p,i)=>{const q=ease(cl((x.t-i*x.st)/.7));p.m.position.copy(p.p0).addScaledVector(p.d,q);});if(x.fit<1&&x.s0)ins.r.model.scale.setScalar(x.s0*(1-(1-x.fit)*ease(cl(x.t/Math.min(x.T,1.2)))));if(x.t<=0)x.dir=0;}
   if(ins.play&&ins.play.t>=0){const P=ins.play;P.t+=dt;const done=P.t>=P.T;
    if(P.kind==='wall'){P.tiles.forEach((o,i)=>{const q=done?1:ease(cl((P.t-.3-i*.2)/.45));o.n.visible=done||P.t>.3+i*.2-.02;o.n.position.z=o.z+(1-q)*.32;});const t0=.3+P.tiles.length*.2+.3;P.liq.forEach(o=>{const s=done?1:Math.max(.02,ease(cl((P.t-t0)/1.6)));o.n.scale.y=s;o.n.position.y=o.y+o.min*(1-s);});}
    if(P.kind==='zip'&&P.pts.length>1){const n=P.pts.length-1,u=cl(P.t/(P.T-.6))*n,i=Math.min(n-1,Math.floor(u)),f=u-i;P.g.visible=!done;P.g.position.lerpVectors(P.pts[i],P.pts[i+1],f);P.g.position.y-=P.sag*(.6+Math.sin(f*Math.PI));}
    if(P.kind==='walk'){const w=done?0:Math.sin(Math.min(1,P.t/.5)*Math.PI/2)*Math.min(1,(P.T-P.t)/.5),ph=P.t*7;P.c.position.y=P.y+Math.abs(Math.sin(ph))*P.amp*w;P.c.rotation.z=Math.sin(ph)*.04*w;P.c.rotation.x=Math.sin(ph*2)*.018*w;if(ins.r.l3){if(done)restLegs3(ins.r);else gait3(ins.r,null,dt,1,Math.max(.05,w));}}
    if(P.kind==='mem'&&P.M&&!P.M.g)memStep(P.M,done?-1:P.t);
    if(done)P.t=-1;}
   if(ins.dir<0&&ins.t<=0){m.rotation.set(0,0,0);if(!it.float&&!it.still)m.position.y=r.baseY;r.g.remove(ins.circle);if(ins.play&&ins.play.g)ins.play.c.remove(ins.play.g);ins.hid.forEach(o=>o.visible=true);ins.hid=[];ins.occ=[];if(ins.shade)ins.shade.visible=false;if(ins.r&&ins.r.kitH){ins.r.kitH.visible=false;ins.r.model.children[0].visible=true;}ins.on=false;ins.r=null;ins.circle=null;ins.ex=null;ins.play=null;ctx.onMode('explore');}}
 }
 return {stat,strm,roam,list,hits,load,update,inspect,release,explode,play,game,orbNext,power,input,get inspecting(){return ins.on;},get near(){return nearIdx;},ins};
}
