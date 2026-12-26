// 滑索網：把滑索台法寶（沙盤模型）上的小索塔放大，立在山壁和幾個區裡，用鋼索串起來；點鋼索端的掛鉤就滑過去。
// 索塔不自己做造型：直接從 models/zipline.glb 取「索塔1_A」那一座的三個零件（底座、斜撐、滑輪環）複製、等比例放大（里子 12/25）。
// 不加燈：鋼索和掛鉤是自發光，鋼索上有一段一段的光點慢慢流動，亮度壓低，不搶法寶的戲。
import * as THREE from 'three';
import {H} from './world.js';

export const TOWER_H=7;   // 索塔放大後的高度（公尺），鋼索掛在塔頂
// 站：k 代號、n 路牌上的名字、x/z 位置、g=true 是落在可以走路的地面上（其他的在山壁頂，落地後站在塔旁邊不能走動，只能再搭下一段或用導覽飛走）
export const STN=[
 {k:'V',n:'谷地',x:13.5,z:14,g:true},
 {k:'S',n:'西南山壁',x:-22,z:15},
 {k:'G',n:'劍境山口',x:-19,z:-12.5},
 {k:'R',n:'東北山壁',x:19,z:-12.5,via:true},   /* 里子 12/26 紅線圖：右上山壁新增一座（和左上的劍境山口對稱、一樣高）；左上靠殿那座（鋰烯殿隘口）拿掉。via：路過的站，到站自動接下一段 */
 {k:'E',n:'煉器坊上方',x:27,z:12},
 {k:'X',n:'劍境',x:-38,z:-16.5,g:true},   /* 里子 12/26：「劍境的滑索移靠山壁一點很礙眼擋住魔杵了」→ 從劍境中間 (-45.5,-1) 移到北側山壁腳下，塔和鋼索都不在步道看魔杵的視線上 */
];
// 鋼索：兩端的站。最後一條從西南山壁橫跨整個谷地到煉器坊上方
/* 里子 12/26：舊的兩條交叉線（劍境山口↔隘口、煉器坊上方↔隘口）拿掉，換成跨殿長索（劍境山口→東北山壁）和右側弧線（東北山壁→煉器坊上方，第三個數字是往外彎的公尺數，沿右側山壁繞過煉器坊外側） */
export const LINKS=[['V','E'],['S','G'],['G','X'],['G','R'],['R','E',7],['S','E']];   // 谷地↔西南山壁那條拿掉了：它會橫過出生點看鋰烯殿的視線

function signTexture(lines){const c=document.createElement('canvas');c.width=256;c.height=64+48*(lines.length-1);const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const draw=()=>{x.fillStyle='#0b1014';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#5ff0dc';x.lineWidth=3;x.strokeRect(4,4,c.width-8,c.height-8);x.textBaseline='middle';
  lines.forEach((s,i)=>{x.font=(i?'600 26px':'600 30px')+' "GenWan"';x.fillStyle=i?'#bfeee6':'#ffcf8a';x.fillText(s,18,i?64+48*(i-1)+18:34);});t.needsUpdate=true;};
 draw();if(document.fonts&&document.fonts.load)document.fonts.load('600 30px "GenWan"',lines.join('')).then(draw).catch(()=>{});return t;}

export function buildZipNet({loader,lite=false,extra=[]}={}){
 const G=new THREE.Group(),by={},U={t:{value:0}},hits=[],cables=[];
 for(const s of STN){s.y=H(s.x,s.z);s.top=new THREE.Vector3(s.x,s.y+TOWER_H,s.z);s.links=[];by[s.k]=s;
  // 站的位置：塔旁邊、朝谷地中間那一側 2.6 公尺
  const cx=s.k==='X'?-48:0,cz=s.k==='X'?-3:2,dx=cx-s.x,dz=cz-s.z,l=Math.hypot(dx,dz)||1;s.sx=s.x+dx/l*2.6;s.sz=s.z+dz/l*2.6;s.eye=H(s.sx,s.sz)+1.7;s.face=Math.atan2(-(cx-s.sx),-(cz-s.sz));}   /* face：落地後面向谷地（劍境站站在塔朝劍境中間那一側，面向劍境裡面） */
 // 鋼索
 const amber=new THREE.MeshBasicMaterial({color:0xffb050,fog:false}),hm=new THREE.MeshBasicMaterial({visible:false});
 LINKS.forEach(([a,b,bow=0],i)=>{const A=by[a],B=by[b],len=A.top.distanceTo(B.top),pts=[],bl=Math.hypot(B.x-A.x,B.z-A.z)||1,bx=(B.z-A.z)/bl,bz=-(B.x-A.x)/bl;for(let j=0;j<=24;j++){const u=j/24,p=A.top.clone().lerp(B.top,u),s=Math.sin(u*Math.PI);p.y-=s*len*.035;p.x+=bx*s*bow;p.z+=bz*s*bow;pts.push(p);}
  const curve=new THREE.CatmullRomCurve3(pts),mat=new THREE.ShaderMaterial({fog:false,uniforms:{t:U.t,n:{value:len/3.2}},vertexShader:'varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 vu;uniform float t,n;void main(){float d=fract(vu.x*n-t*.35);float dot=smoothstep(.0,.04,d)*smoothstep(.22,.04,d);float rim=pow(abs(sin(vu.y*3.1416)),.6);gl_FragColor=vec4(vec3(.05,.2,.19)*(.55+.9*rim)+vec3(.3,.6,.48)*dot,1.);}'});   /* 鋼索稍粗、沿圓周有一道亮邊（像金屬反光），光點沿線流動 */
  G.add(new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,Math.round(len*(lite?.8:1.6))),.055,6),mat));
  const c={i,a:A,b:B,len,curve};cables.push(c);A.links.push({c,end:0,to:B});B.links.push({c,end:1,to:A});
  // 兩端的掛鉤：看得到的小琥珀球，外面包一顆看不見的大球當點擊範圍
  for(const end of [0,1]){const p=curve.getPoint(end?.93:.07),m=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),amber);m.position.copy(p);G.add(m);const h=new THREE.Mesh(new THREE.SphereGeometry(.9,8,6),hm);h.position.copy(p);h.userData={id:'zip',c:i,end};G.add(h);hits.push(h);
   // 塔頂的掛鉤站在塔邊要抬頭才看得到，所以再垂一條細索下來，尾端一個伸手就到的握把（琥珀色的環），點握把也一樣
   const S=end?B:A,T=end?A:B,dx=T.x-S.x,dz=T.z-S.z,l=Math.hypot(dx,dz)||1,hx=S.x+dx/l*1.9,hz=S.z+dz/l*1.9,hy=Math.max(H(hx,hz),S.y)+2.1,q=curve.getPoint(end?.985:.015);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,6,16),amber);ring.position.set(hx,hy,hz);ring.rotation.y=Math.atan2(dx,dz);G.add(ring);
   const ln=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,4),new THREE.MeshBasicMaterial({color:0x2aa594,fog:false})),top=new THREE.Vector3(hx,hy+.2,hz),mid=top.clone().add(q).multiplyScalar(.5);ln.position.copy(mid);ln.scale.y=top.distanceTo(q);ln.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),q.clone().sub(top).normalize());G.add(ln);
   const h2=new THREE.Mesh(new THREE.SphereGeometry(.5,8,6),hm);h2.position.set(hx,hy,hz);h2.userData={id:'zip',c:i,end,low:true};G.add(h2);hits.push(h2);}});
 // 路牌：站名和可以去的地方，立在塔旁邊（不改模型本體）
 for(const s of STN){const lines=[s.n,...s.links.map(l=>'往 '+l.to.n)],hh=.36+.27*(lines.length-1),m=new THREE.Mesh(new THREE.PlaneGeometry(1.45,hh),new THREE.MeshBasicMaterial({map:signTexture(lines),fog:false,side:THREE.DoubleSide}));
  const dx=s.sx-s.x,dz=s.sz-s.z,l=Math.hypot(dx,dz)||1,px=s.x+dx/l*1.5-dz/l*1.5,pz=s.z+dz/l*1.5+dx/l*1.5;m.position.set(px,H(px,pz)+1.55,pz);m.rotation.y=Math.atan2(dx,dz);G.add(m);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.5,6),new THREE.MeshStandardMaterial({color:0x2b3139,metalness:.8,roughness:.4}));post.position.set(px,H(px,pz)+.75,pz);G.add(post);}
 // 索塔：等模型載進來再放。extra 是另外要立塔的地方（原本那條滑索的兩端）：[{x,z,top}]，塔頂要對到 top 的高度
 const ready=loader?loader.loadAsync('./models/zipline.glb').then(gl=>{gl.scene.updateMatrixWorld(true);const P=new THREE.Group(),bx=new THREE.Box3();let base=null;
   gl.scene.traverse(n=>{if(n.isMesh){let o=n,nm='';while(o&&!nm){if(o.name&&o.name.startsWith('索塔1_A'))nm=o.name;o=o.parent;}if(!nm)return;const c=new THREE.Mesh(n.geometry,n.material);c.applyMatrix4(n.matrixWorld);P.add(c);bx.expandByObject(c);if(nm.includes('底座'))base=(base||new THREE.Box3()).expandByObject(c);}});
   if(!P.children.length)throw new Error('zipline.glb 裡找不到索塔1_A');const cb=(base||bx).getCenter(new THREE.Vector3()),hgt=bx.max.y-bx.min.y;for(const c of P.children){c.position.x-=cb.x;c.position.y-=bx.min.y;c.position.z-=cb.z;}
   const put=(x,z,y0,h,ry)=>{const t=P.clone();t.scale.setScalar(h/hgt);t.position.set(x,y0,z);t.rotation.y=ry;G.add(t);};
   for(const s of STN){const l=s.links[0];put(s.x,s.z,s.y-.15,TOWER_H+.15,l?Math.atan2(l.to.x-s.x,l.to.z-s.z):0);}
   for(const e of extra){const y0=H(e.x,e.z)-.15;put(e.x,e.z,y0,e.top-y0,e.ry||0);}}).catch(e=>console.warn('[zipnet]',e)):Promise.resolve();
 return {group:G,hits,cables,stations:STN,by,ready,tick(T){U.t.value=T;}};}
