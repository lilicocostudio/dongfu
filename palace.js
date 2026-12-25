import * as THREE from 'three';
import {H,rng,sm,fbm,vnoise,PALACE_Z,makePoints} from './world.js';
function taperTube(curve,segs,rad,rFn){
 const fr=curve.computeFrenetFrames(segs,false),P=[],I=[];
 for(let i=0;i<=segs;i++){const t=i/segs,pt=curve.getPoint(t),u=Math.max(0,(t-.8)/.2),rr=rFn(t)*(1-u*u);   /* 里子 12/26：「尖端要收成真的尖的 不要留圓洞」→ 每根管子最後 20% 半徑平滑縮到 0（末端是一個點，沒有開口也不用加蓋） */for(let j=0;j<=rad;j++){const a=j/rad*6.2832,n=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));P.push(pt.x+n.x*rr,pt.y+n.y*rr,pt.z+n.z*rr);}}
 for(let i=0;i<segs;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;}
// 體積光：加法混合的光錐
export function shaft(color,r0,r1,len,alpha=.12){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,fog:false,uniforms:{c:{value:new THREE.Color(color)},a:{value:alpha},t:{value:0}},
 vertexShader:'varying vec2 v;varying vec3 n;varying vec3 e;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);e=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'varying vec2 v;varying vec3 n;varying vec3 e;uniform vec3 c;uniform float a,t;void main(){float f=pow(abs(dot(n,e)),1.6);float s=.75+.25*sin(v.x*40.+t*.6);gl_FragColor=vec4(c,a*f*s*pow(v.y,1.3));}'});
 const g=new THREE.CylinderGeometry(r0,r1,len,24,1,true);g.translate(0,-len/2,0);return new THREE.Mesh(g,m);}
// ---------- 鋰烯殿：從 LOGO 液態字輪廓擠出 ----------
function glyphGeometry(glyph,W,depth){
 const Hh=W/glyph.aspect,shapes=[];
 for(const rings of glyph.polys){const s=new THREE.Shape(rings[0].map(p=>new THREE.Vector2(p[0]*W,p[1]*Hh)));for(let i=1;i<rings.length;i++)s.holes.push(new THREE.Path(rings[i].map(p=>new THREE.Vector2(p[0]*W,p[1]*Hh))));shapes.push(s);}
 const g=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:true,bevelThickness:depth*.32,bevelSize:W*.0045,bevelSegments:3,curveSegments:1});g.translate(0,0,-depth/2);g.computeVertexNormals();g.userData={W,H:Hh};return g;}
export function buildPalace(envTex,glyph,logoTex){
 const root=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const mirror=new THREE.MeshStandardMaterial({color:0xe6ecff,metalness:1,roughness:.05,envMap:envTex,envMapIntensity:2.4,side:2});
 const darkM=new THREE.MeshStandardMaterial({color:0x7c86a0,metalness:1,roughness:.16,envMap:envTex,envMapIntensity:1.5,side:2});
 const deepM=new THREE.MeshStandardMaterial({color:0x3a4260,metalness:1,roughness:.3,envMap:envTex,envMapIntensity:1.1,side:2});
 const glowB=new THREE.MeshBasicMaterial({color:0x5fb4ff}),glowV=new THREE.MeshBasicMaterial({color:0xa070ff});
 const half=new THREE.Group(),r=rng(2025);
 // 纏繞的柱：每根 = 一條軸線上雙股螺旋，向中軸收攏（像 LOGO 的液態根系）
 const cols=[[5.6,11],[7.4,14.5],[9.6,17],[12,13],[14.4,9],[3.6,8]];
 cols.forEach(([x0,hgt],ci)=>{
  for(let s=0;s<2;s++){
   const pts=[],turns=1.6+r()*1.4,ph=s*Math.PI+r()*2,n=34,z0=(r()-.5)*5;
   for(let i=0;i<=n;i++){const t=i/n,ax=x0*(1-.5*t*t)+Math.sin(t*5+ci)*.5,ay=t*hgt;
    const rr=(1.35-.95*t)*(1+.25*Math.sin(t*9+ci*2)),a=ph+t*turns*6.283;
    pts.push(V(ax+Math.cos(a)*rr,ay,z0+Math.sin(a)*rr*1.1+Math.sin(t*3.1+ci)*1.2));}
   const c=new THREE.CatmullRomCurve3(pts),th=.72+r()*.3;
   half.add(new THREE.Mesh(taperTube(c,90,10,t=>th*(1-.8*t)*(1+.35*Math.sin(t*14+s*3))+.05),s?darkM:mirror));
   if(s===0){const gl=new THREE.Mesh(taperTube(c,60,5,t=>.07),ci%2?glowV:glowB);half.add(gl);}
  }});
 // 拱：從柱頂向中軸彎成拱頂，在門上方匯合
 for(let i=0;i<4;i++){const x0=5+i*2.4,y0=9+i*2.2,top=20+i*1.2;
  const pts=[V(x0,y0,0),V(x0*.8,y0+4,r()*2-1),V(x0*.4,top-1.5,r()*2-1),V(.5,top+2*i,0)];
  half.add(new THREE.Mesh(taperTube(new THREE.CatmullRomCurve3(pts),60,8,t=>.5*(1-.7*t)+.06),i%2?darkM:mirror));}
 // 外側尖塔：像 LOGO 末端伸出的觸絲
 for(let i=0;i<4;i++){const x0=10+i*2.6,pts=[V(x0,2,(r()-.5)*4),V(x0+2,9+i*2,r()*2),V(x0+4+i,17+i*2.5,(r()-.5)*3),V(x0+2+i*2,24+i*3,0)];
  half.add(new THREE.Mesh(taperTube(new THREE.CatmullRomCurve3(pts),70,7,t=>.5*(1-.88*t)+.03),mirror));}
 // 門邊的捲鬚：向號角口收攏
 for(let i=0;i<5;i++){const a=.4+i*.55,pts=[V(7+i,0.5,2),V(4.2+Math.cos(a)*1,2+i*1.4,3.4),V(3.4,4+i*.8,3.8),V(3.7*Math.cos(a-.2)+.3,4.2+3.7*Math.sin(a-.2),3.9)];
  half.add(new THREE.Mesh(taperTube(new THREE.CatmullRomCurve3(pts),40,6,t=>.34*(1-.6*t)+.04),darkM));}
 const L=half.clone();L.scale.x=-1;root.add(half,L);
 // 中央雙股尖塔（鏡像軸）
 for(let s=0;s<2;s++){const pts=[],n=40;for(let i=0;i<=n;i++){const t=i/n;pts.push(V(Math.cos(t*14+s*3.14)*.9*(1-t*.6),16+t*12,Math.sin(t*14+s*3.14)*.9*(1-t*.6)));}
  root.add(new THREE.Mesh(taperTube(new THREE.CatmullRomCurve3(pts),90,8,t=>.4*(1-.85*t)+.04),mirror));}
 // 號角形殿門：萬花筒鏡面深洞
 const prof=[[3.9,0],[3.4,.9],[2.4,2.2],[1.6,3.8],[1.5,5],[2.2,6.2],[3,7.2],[3.1,8]].map(([rad,d])=>new THREE.Vector2(rad,d));
 const horn=new THREE.LatheGeometry(prof,48);horn.rotateX(-Math.PI/2);
 const hu={t:{value:0}};
 const hornM=new THREE.ShaderMaterial({uniforms:hu,side:THREE.DoubleSide,fog:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float t;
  void main(){float a=fract(v.x*10.);a=abs(a-.5)*2.;float d=v.y;
   float f=sin((a*3.+d*18.)-t*.8)*.5+.5;float g=sin((a*7.-d*30.)+t*1.2)*.5+.5;
   float edge=smoothstep(.06,0.,abs(a-.5))+smoothstep(.05,0.,abs(fract(d*9.-t*.15)-.5));
   vec3 col=mix(vec3(.01,.02,.09),vec3(.16,.07,.36),f);col=mix(col,vec3(.1,.35,.8),g*.45);col+=vec3(.6,.8,1.)*edge*.3;
   col*=mix(1.,.12,smoothstep(0.,.6,d));col=mix(col,vec3(.75,.9,1.),smoothstep(.72,1.,d)*.8);gl_FragColor=vec4(col,1.);}`});
 const hornMesh=new THREE.Mesh(horn,hornM);hornMesh.position.set(0,4.3,3.2);hornMesh.userData.id='palace';root.add(hornMesh);
 for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(4+i*.35,.28-.06*i,12,64),i%2?darkM:mirror);t.position.set(0,4.3,3.3+i*.25);root.add(t);}
 // 匾額：不用方框。鏡面液態金屬的根鬚把發冷白光的字托住、纏住，兩端長出角和刺，像從殿體長出來的
 {const pq=new THREE.Group();pq.position.set(0,10.5,3.6);root.add(pq);
  const can=document.createElement('canvas');can.width=2048;can.height=220;const x=can.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.font='600 118px GenWan,serif';if(x.letterSpacing!==undefined)x.letterSpacing='24px';
  x.shadowColor='rgba(150,200,255,.9)';x.shadowBlur=26;x.fillStyle='#f4f8ff';x.fillText('LITHIUM SOUNDSYSTEM',1036,112);x.shadowBlur=8;x.fillText('LITHIUM SOUNDSYSTEM',1036,112);
  const tx=new THREE.CanvasTexture(can);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
  const txt=new THREE.Mesh(new THREE.PlaneGeometry(9.6,9.6*220/2048),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,fog:false}));txt.position.z=.5;txt.renderOrder=4;pq.add(txt);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(10.4,1.5),new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const k=c.getContext('2d'),gd=k.createRadialGradient(128,32,0,128,32,128);gd.addColorStop(0,'rgba(2,3,10,.85)');gd.addColorStop(1,'rgba(2,3,10,0)');k.fillStyle=gd;k.fillRect(0,0,256,64);return new THREE.CanvasTexture(c);})(),transparent:true,depthWrite:false,fog:false}));back.position.z=.42;back.renderOrder=3;pq.add(back);
  const hf=new THREE.Group(),thornM=mirror,T=(pts,r0,r1,m=mirror,seg=70)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));hf.add(new THREE.Mesh(taperTube(c,seg,8,t=>r0+(r1-r0)*t+.035*Math.sin(t*17)),m));return c;};
  const thorn=(c,t,len,out)=>{const p=c.getPoint(t),tg=c.getTangent(t),n=V(-tg.y,tg.x,0).multiplyScalar(out).normalize();const k=new THREE.Mesh(new THREE.ConeGeometry(.075,len,5),thornM);k.position.copy(p).addScaledVector(n,len*.45);k.quaternion.setFromUnitVectors(V(0,1,0),n.clone().add(V(.25*Math.sign(p.x||1),0,0)).normalize());hf.add(k);};
  // 上緣：從中軸往外起伏，尾端翹成角
  const up=T([[0,.78,.1],[1.4,1.02,.3],[3.1,.72,.15],[4.7,1.0,.3],[5.9,.8,.1],[6.9,1.5,0],[7.5,2.7,-.2],[7.2,3.9,-.35]],.2,.03);
  const lo=T([[0,-.8,.1],[1.6,-1.05,.3],[3.3,-.74,.15],[4.9,-1.02,.3],[6.1,-.7,.1],[7.3,-1.0,0],[8.3,-.2,-.15],[8.9,1.2,-.3],[8.6,2.5,-.4]],.22,.03);
  for(const t of[.1,.24,.4,.55,.68])thorn(up,t,.5+.5*t,1);for(const t of[.08,.2,.34,.48,.6,.72])thorn(lo,t,.45+.6*t,-1);for(const t of[.8,.88])thorn(lo,t,.8,-1);
  // 纏住字的細絲：繞著字的中線打轉
  {const pts=[],n=64;for(let i=0;i<=n;i++){const t=i/n,xx=.4+t*5.6,a=t*15;pts.push([xx,Math.sin(a)*.78*(1-.2*t),.12+Math.cos(a)*.2]);}T(pts,.05,.03,darkM,150);}
  // 外側第二支角＋往下垂的根，接回殿體
  T([[5.6,.9,0],[6.6,2.0,-.2],[6.1,3.3,-.4],[5.2,4.3,-.6]],.13,.02);T([[6.3,-.9,0],[7.4,-2.2,-.5],[6.6,-3.8,-1.2],[5.2,-4.6,-2]],.16,.05,darkM);T([[2.2,-1,0.1],[2.9,-1.9,-.3],[3.6,-2.2,-1]],.1,.03,darkM);T([[1.2,.95,.1],[1.6,2.2,-.4],[.6,3.6,-1],[.2,5.2,-1.6]],.11,.04);
  const hf2=hf.clone();hf2.scale.x=-1;pq.add(hf,hf2);
  const pl=new THREE.PointLight(0xcfe2ff,10,9);pl.position.set(0,0,2.2);pq.add(pl);}
 const hit=new THREE.Mesh(new THREE.BoxGeometry(34,30,8),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(0,14,0);hit.userData.id='palace';root.add(hit);
 // 殿門射出的體積光
 const sh=shaft(0x6f9cff,3.6,9,34,.2);sh.rotation.x=-Math.PI/2;sh.position.set(0,4.3,3.4);sh.scale.z=1;root.add(sh);
 // 殿深處：封印的小鋰烯背光剪影 + 封印陣
 const seal=new THREE.Group(),glowC=document.createElement('canvas');glowC.width=glowC.height=256;const gx=glowC.getContext('2d'),gr=gx.createRadialGradient(128,128,0,128,128,128);
 gr.addColorStop(0,'rgba(210,235,255,1)');gr.addColorStop(.35,'rgba(120,170,255,.65)');gr.addColorStop(1,'rgba(120,80,255,0)');gx.fillStyle=gr;gx.fillRect(0,0,256,256);
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(6.5,6.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowC),transparent:true,depthWrite:false,fog:false}));gl.position.z=-7.6;seal.add(gl);
 const rings=[];for(let i=0;i<3;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(1.3+i*.45,.03,6,64),new THREE.MeshBasicMaterial({color:i%2?0xa070ff:0x7ad0ff,fog:false}));t.position.z=-7.3+i*.02;seal.add(t);rings.push(t);}
 seal.position.set(0,4.3,3.2);root.add(seal);root.userData={hu,rings,seal,hornMesh,shaft:sh};
 root.position.set(0,H(0,PALACE_Z),PALACE_Z);root.scale.setScalar(1.6);return root;}
// 封印剪影：只是一張輪廓圖貼在門洞裡（公開版沒有小鋰烯的模型檔）
export function attachSilhouette(root,tex){tex.colorSpace=THREE.SRGBColorSpace;const h=3.3,w=h*tex.image.width/tex.image.height;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.5,fog:false,side:2}));o.position.set(0,-1.7+h/2,-7.45);root.userData.seal.add(o);root.userData.sil=o;}
// ---------- 鋰渣荒原：電池墳場 ----------
function corridor2(x,z){const hw=7+Math.max(0,-z-16)*.7;return 1-sm(hw-5,hw-1,Math.abs(x));}
export function buildWasteland(envTex){
 const g=new THREE.Group(),r=rng(99),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),cc=new THREE.Color();
 const inWaste=(x,z)=>corridor2(x,z)>.5&&z<-14,path=(x,z)=>Math.abs(x)<4.5&&z>-36;
 // 電池堆：幾十個堆心，圓柱電池＋方殼電池疊成小丘
 const heaps=[];while(heaps.length<34){const x=(r()-.5)*64,z=-15-r()*58;if(!inWaste(x,z)||path(x,z))continue;heaps.push([x,z,1.5+r()*3.2]);}
 const cylM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:.55});
 const NC=1500,cyl=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.16,.62,7),cylM,NC);
 const pal=[0x23302f,0x3a1e16,0x2b2b2e,0x1a2a33,0x4a2c14,0x101214];
 for(let k=0;k<NC;k++){const h=heaps[k%heaps.length],a=r()*6.28,d=Math.pow(r(),.7)*h[2],x=h[0]+Math.cos(a)*d,z=h[1]+Math.sin(a)*d,up=Math.max(0,(1-d/h[2]))*h[2]*.42*r();
  p.set(x,H(x,z)+.12+up,z);e.set(r()*3.1,r()*6.28,r()*3.1);q.setFromEuler(e);const sc=.8+r()*1.3;s.set(sc,sc,sc);m.compose(p,q,s);cyl.setMatrixAt(k,m);cc.set(pal[Math.floor(r()*pal.length)]).multiplyScalar(.7+r()*.6);cyl.setColorAt(k,cc);}
 g.add(cyl);
 const NB=420,box=new THREE.InstancedMesh(new THREE.BoxGeometry(.75,.22,.5),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:.7}),NB);
 for(let k=0;k<NB;k++){const h=heaps[(k*7)%heaps.length],a=r()*6.28,d=Math.pow(r(),.6)*h[2]*1.1,x=h[0]+Math.cos(a)*d,z=h[1]+Math.sin(a)*d,up=Math.max(0,(1-d/h[2]))*h[2]*.38*r();
  p.set(x,H(x,z)+.1+up,z);e.set((r()-.5)*1.4,r()*6.28,(r()-.5)*1.4);q.setFromEuler(e);const sc=.7+r()*1.6;s.set(sc,sc*(.6+r()*1.4),sc);m.compose(p,q,s);box.setMatrixAt(k,m);cc.setHSL(.06+r()*.05,.25+r()*.3,.05+r()*.08);box.setColorAt(k,cc);}
 g.add(box);
 // 大型殘骸：電池模組架（歪斜的黑框）
 const frameM=new THREE.MeshStandardMaterial({color:0x0c0d10,roughness:.75,metalness:.6});
 for(let k=0;k<12;k++){const h=heaps[k*2+1];if(!h)break;const f=new THREE.Mesh(new THREE.BoxGeometry(1.8+r()*1.6,2.4+r()*2.6,1+r()),frameM);f.position.set(h[0]+h[2]*.4,H(h[0],h[1])+.9,h[1]);f.rotation.set((r()-.5)*.7,r()*3,(r()-.5)*.8);g.add(f);}
 // 鏽水窪：低窪處的鏡面
 const pud=new THREE.MeshStandardMaterial({color:0x3a1a0c,metalness:1,roughness:.06,envMap:envTex,envMapIntensity:2.2});
 for(let k=0;k<26;k++){const x=(r()-.5)*40,z=-15-r()*40;if(!inWaste(x,z))continue;const c=new THREE.Mesh(new THREE.CircleGeometry(1,20),pud);c.rotation.x=-Math.PI/2;c.rotation.z=r()*3;c.scale.set(1.2+r()*2.6,.8+r()*1.8,1);c.position.set(x,H(x,z)+.045,z);g.add(c);}
 // 殿門底下那排暖橘色發光地塊（里子指定保留）：自己發光，不靠場景的燈，調暗別的光也不會跟著暗
 const warm=new THREE.MeshStandardMaterial({color:0x5a2408,metalness:1,roughness:.1,envMap:envTex,envMapIntensity:1.6,emissive:0xff7a2a,emissiveIntensity:.95});
 for(const [wx,wz,sx,sz] of [[-5.2,5.9,2.1,1.1],[-1.9,6.6,2.6,1.3],[1.6,6.2,2.2,1.15],[4.9,6.8,2.4,1.2],[0,8.6,1.6,.8]]){const c=new THREE.Mesh(new THREE.CircleGeometry(1,24),warm);c.rotation.x=-Math.PI/2;c.rotation.z=r()*3;c.scale.set(sx,sz,1);const z=PALACE_Z+wz;c.position.set(wx,H(wx,z)+.06,z);g.add(c);}
 // 殿腳：晶簇 + 枝晶荊棘（越往外越稀、越小）
 const cry=new THREE.MeshStandardMaterial({color:0x8fa6e8,metalness:.95,roughness:.12,envMap:envTex,envMapIntensity:1.6,emissive:0x101c50,flatShading:true});
 const crystals=new THREE.InstancedMesh(new THREE.ConeGeometry(.35,1,5),cry,310);let k=0,guard=0;
 while(k<240&&guard++<9000){const a=r()*6.28,d=8+Math.pow(r(),1.6)*30;const x=Math.cos(a)*d*1.2,z=PALACE_Z+4+Math.sin(a)*d*.8;if(z>-20||!inWaste(x,z)||(Math.abs(x)<8&&z>PALACE_Z+5))continue;
  const sc=(1.6-d/26)*(.6+r()*1.6);if(sc<.2)continue;p.set(x,H(x,z)+sc*.4,z);e.set((r()-.5)*.8,r()*6,(r()-.5)*.8);q.setFromEuler(e);s.set(sc*1.2,sc*3.2,sc*1.2);m.compose(p,q,s);crystals.setMatrixAt(k,m);cc.setHSL(.6+r()*.18,.6,.55);crystals.setColorAt(k,cc);k++;}
 // 殿門兩側：晶刺從殿腳長出來圍著門（中軸走道留空，矮的靠門、高的靠外，不擋門和匾額）
 for(let i=0;i<64&&k<310;i++){const sx=i%2?1:-1,ox=Math.pow(r(),.8)*5.4,x=sx*(5.5+ox),z=PALACE_Z+5.4+r()*8.2,sc=(.45+r()*.9)*(.55+ox/5.4*1.1)*(1.15-(z-PALACE_Z-5.4)/8.2*.5);p.set(x,H(x,z)+sc*.4,z);e.set((r()-.5)*.7,r()*6,(r()-.5)*.7-sx*.18);q.setFromEuler(e);s.set(sc*1.2,sc*3.2,sc*1.2);m.compose(p,q,s);crystals.setMatrixAt(k,m);cc.setHSL(.6+r()*.18,.6,.55);crystals.setColorAt(k,cc);k++;}
 crystals.count=k;g.add(crystals);g.userData.cry=cry;
 const thorn=new THREE.InstancedMesh(new THREE.ConeGeometry(.12,1,4),new THREE.MeshStandardMaterial({color:0x6f7a99,metalness:1,roughness:.25,envMap:envTex}),220);k=0;guard=0;
 while(k<220&&guard++<9000){const a=r()*6.28,d=7+Math.pow(r(),1.3)*26;const x=Math.cos(a)*d*1.3,z=PALACE_Z+3+Math.sin(a)*d*.9;if(z>-20||!inWaste(x,z)||(Math.abs(x)<8&&z>PALACE_Z+5))continue;
  const sc=(1.2-d/32)*(.8+r());if(sc<.15)continue;p.set(x,H(x,z)+sc*1.1,z);e.set((r()-.5)*1.1,r()*6,(r()-.5)*1.1);q.setFromEuler(e);s.set(sc,sc*4.5,sc);m.compose(p,q,s);thorn.setMatrixAt(k,m);k++;}
 thorn.count=k;g.add(thorn);
 // 再格式化的圈
 const ru={t:{value:0}},rings=[];
 for(let i=0;i<6;i++){const rm=new THREE.ShaderMaterial({uniforms:ru,transparent:true,depthWrite:false,fog:false,side:2,blending:THREE.AdditiveBlending,
  vertexShader:'varying vec2 v;varying float wx;void main(){v=uv;wx=(modelMatrix*vec4(position,1.)).x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',   /* wx：世界座標的 x。荒原的擴散光環以前往西會埋進山裡，西邊挖了劍境之後會橫切過舞台，所以 x 小於 -21 的部分淡掉 */
  fragmentShader:`varying vec2 v;varying float wx;uniform float t;void main(){float ph=fract(t*.12+${(i/6).toFixed(3)});float a=(1.-ph)*smoothstep(0.,.1,ph);float seg=step(.35,fract(v.x*${(16+i*5)}.));gl_FragColor=vec4(mix(vec3(.3,.6,1.),vec3(.7,.4,1.),ph),a*.5*(.4+.6*seg)*smoothstep(-27.,-21.,wx));}`});
  const rg=new THREE.Mesh(new THREE.RingGeometry(1,1.03,96,1),rm);rg.rotation.x=-Math.PI/2;rg.position.set(0,.3,PALACE_Z+6);g.add(rg);rings.push({rg,off:i/6});}
 const embers=makePoints(420,[70,70],0xff7a3a,.42,[0,10]);embers.position.set(0,0,-52);g.add(embers);
 g.userData={ru,rings,embers,warm};return g;}
// ---------- 煉器坊：蓋在洞府裡的外來科技工坊（賽博龐克、髒、熱、會動；可走進去）----------
// 3D LOGO：左右殿柱（直立）＋殿頂慢轉的殿徽
export function attachEmblem(root,gltfScene,envTex){
 const mat=new THREE.MeshStandardMaterial({color:0xe9eeff,metalness:1,roughness:.12,envMap:envTex,envMapIntensity:1.25});
 const mk=()=>{const o=gltfScene.clone(true);o.traverse(m=>{if(m.isMesh){m.material=mat;m.geometry.deleteAttribute("normal");m.geometry.computeVertexNormals();}});const bb=new THREE.Box3().setFromObject(o),c=bb.getCenter(new THREE.Vector3()),s=bb.getSize(new THREE.Vector3());o.position.sub(c);const g=new THREE.Group();g.add(o);g.userData.size=s;return g;};
 // 主殿後方左右各一座，直立、慢慢自轉（約 25 秒一圈，左右轉向相反成鏡像）
 const pillars=[];for(const sx of[-1,1]){const g=mk(),s=g.userData.size,long=Math.max(s.x,s.y),hgt=24;const w=new THREE.Group();w.add(g);
  if(s.x>s.y)g.rotation.z=Math.PI/2;g.scale.setScalar(hgt/long);w.scale.x=sx;w.position.set(sx*15.5,hgt/2+5,-7);root.add(w);pillars.push(w);w.userData.dir=sx;
  const gl=new THREE.PointLight(sx<0?0x4f9cff:0x9a6bff,40,30);gl.position.set(sx*11,14,2);root.add(gl);}
 root.userData.pillars=pillars;}
// 大鋰烯二代（還沒公開）：網頁裡沒有二代的模型檔。這裡只照渲染圖用程式畫出「露出來的部分」——
// 章魚 sub 往前伸的低音管（左右各四根，管口一排）和殿後暗處一座塔的輪廓（兩座鼓身、帶獠牙的 kick 環、兩顆中音號角、高音枝幹）。
export function attachGen2(root,envTex){
 const g=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const chrome=new THREE.MeshStandardMaterial({color:0xdfe6f5,metalness:1,roughness:.08,envMap:envTex,envMapIntensity:1.5,side:2});
 const sil=new THREE.MeshStandardMaterial({color:0x0a0c12,metalness:1,roughness:.32,envMap:envTex,envMapIntensity:.45,side:2});
 const gu={t:{value:0}};
 const glow=new THREE.ShaderMaterial({uniforms:gu,side:2,fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float t;void main(){float b=.5+.5*sin(t*.9);float d=v.x;float th=smoothstep(.55,.9,d)*(1.-smoothstep(.93,1.,d));float rib=.75+.25*sin(d*140.);vec3 c=mix(vec3(.1,.16,.8),vec3(.42,.16,.85),.5+.5*sin(v.y*18.85+t*.4))*th*rib*(.12+.4*b);gl_FragColor=vec4(c+vec3(.003,.004,.01),1.);}'});
 const lights=[];
 for(const sx of[-1,1]){
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(2.7,2.7,4.2,20),sil);drum.position.set(sx*3,2.1,-15);g.add(drum);const lid=new THREE.Mesh(new THREE.CylinderGeometry(2.95,2.95,.18,20),sil);lid.position.set(sx*3,4.3,-15);g.add(lid);
  for(let i=0;i<4;i++){const mx=sx*(4.75+i*1.15),c=new THREE.CatmullRomCurve3([V(sx*4.6,2.6,-14.5),V(sx*(11+i*1.2),3.6-i*.25,-9.5),V(sx*(10.2+i*.9),2.4-i*.15,-1.5),V(mx*1.2,1.3,5),V(mx,.78,10.4)]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(c,48,.54,16),chrome));g.add(new THREE.Mesh(new THREE.TubeGeometry(c,48,.49,16),glow));
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.54,.05,6,28),chrome);rim.position.set(mx,.78,10.4);g.add(rim);}
  const l=new THREE.PointLight(0x5a55ff,0,16);l.position.set(sx*6.5,1.1,11.4);g.add(l);lights.push(l);}
 // 塔的輪廓（暗處）
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,.55,8,24),sil);ring.position.set(0,7.3,-13.6);g.add(ring);
 for(let k=0;k<16;k++){const a=k/16*6.2832,sp=new THREE.Mesh(new THREE.ConeGeometry(.2,1.5,5),sil);sp.position.set(Math.cos(a)*3.1,7.3+Math.sin(a)*3.1,-13.5);sp.rotation.z=a-Math.PI/2;g.add(sp);}
 for(const sx of[-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(1.5,2.2,16,1,true),sil);horn.rotation.x=-Math.PI/2;horn.position.set(sx*1.7,11.6,-13.2);g.add(horn);
  const stem=new THREE.CatmullRomCurve3([V(sx*1.2,5,-15),V(sx*2.6,8.5,-15.2),V(sx*1.7,11.4,-14.6),V(sx*2.3,14.5,-14.8),V(sx*1.6,18.2,-14.6)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(stem,30,.2,6),sil));
  for(const y of[15.2,18.2]){const tw=new THREE.Mesh(new THREE.ConeGeometry(.75,1.1,10,1,true),sil);tw.rotation.x=-Math.PI/2;tw.position.set(sx*1.6,y,-13.6);g.add(tw);}}
 const back=new THREE.PointLight(0x4a5cff,26,34);back.position.set(0,11,-19.5);g.add(back);
 const cv=document.createElement('canvas');cv.width=512;cv.height=96;const x=cv.getContext('2d');x.fillStyle='#bcd6ff';x.font='600 46px GenWan,serif';x.textAlign='center';x.textBaseline='middle';if(x.letterSpacing!==undefined)x.letterSpacing='12px';x.fillText('二代 · 煉製中',262,50);
 const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const lbs=[];for(const sx of[-1,1]){const lb=new THREE.Mesh(new THREE.PlaneGeometry(3,.56),new THREE.MeshBasicMaterial({map:tx,transparent:true,fog:false,depthWrite:false}));lb.position.set(sx*6.5,2.05,10.5);g.add(lb);lbs.push(lb);}
 root.add(g);root.userData.gen2={gu,pipes:lights,lb:{material:{set opacity(v){lbs.forEach(l=>l.material.opacity=v);}}}};}

// 大鋰烯二代（章魚C 四音路・一座塔）做成殿後的一座山：只放低面數輪廓，大部分藏在雲霧裡。
// 沒有使用二代的模型檔；形狀是照渲染圖用基本幾何排出來的：山腳兩組各四個並排圓管口，上面兩座塔（鏤空球形 kick → 朝前張開的喇叭中音 → 折臂 → 兩顆方形高音號角）。
export function buildGen2Mountain(envTex){
 const g=new THREE.Group(),S=50,V=(x,y,z)=>new THREE.Vector3(x*S,y*S,z*S),u={t:{value:0},b:{value:0}};g.userData.boost=u.b;
 // 霧裡反光的鉻：暗的鏡面金屬＋冷白邊緣光，邊緣光有一道亮帶慢慢由下往上掃
 const rim=(mt,amt)=>{mt.customProgramCacheKey=()=>'g2rim'+amt;mt.onBeforeCompile=sh=>{sh.uniforms.uT=u.t;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);float sw=smoothstep(.55,1.,sin(vViewPosition.y*.045-uT*.22));totalEmissiveRadiance+=vec3(.62,.72,1.)*fr*(.28+.75*sw)*'+amt.toFixed(2)+';}');};return mt;};
 const sil=rim(new THREE.MeshStandardMaterial({color:0x2a3248,metalness:1,roughness:.22,envMap:envTex,envMapIntensity:.9,fog:false,side:2}),1);
 const chrome=rim(new THREE.MeshStandardMaterial({color:0xc9d4ea,metalness:1,roughness:.08,envMap:envTex,envMapIntensity:1.2,fog:false,side:2}),.8);
 const add=(geo,m,x,y,z)=>{const ms=new THREE.Mesh(geo,m);ms.position.set(x*S,y*S,z*S);g.add(ms);return ms;};
 const line=(pts,rad,m)=>{for(let i=0;i<pts.length-1;i++){const a=V(...pts[i]),b=V(...pts[i+1]),c=new THREE.Mesh(new THREE.CylinderGeometry(rad*S,rad*S,a.distanceTo(b),6),m);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());g.add(c);const j=new THREE.Mesh(new THREE.SphereGeometry(rad*S*1.5,6,4),m);j.position.copy(b);g.add(j);}};
 for(const sx of[-1,1]){
  // 章魚 sub：四根並排的管，管口朝前，往後彎進中央的鼓身
  for(let i=0;i<4;i++){const mx=sx*(1.05+i*.46),c=new THREE.CatmullRomCurve3([V(sx*.55,.5,-.2),V(sx*(1.5+i*.3),.75-i*.05,.1),V(mx+sx*.15,.42,.7),V(mx,.3,1.35)]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(c,14,.215*S,12),chrome));add(new THREE.TorusGeometry(.225*S,.024*S,5,20),chrome,mx,.3,1.35);}
  // kick：鏤空的球籠（經線、緯線圈）加一圈長刺
  const tx=sx*.56,ky=1.5,kr=.5;
  for(let k=0;k<5;k++){const r1=add(new THREE.TorusGeometry(kr*S,.03*S,5,22),sil,tx,ky,0);r1.rotation.y=k/5*Math.PI;}
  for(const [yy,rr] of[[0,1],[.3,.8],[-.3,.8]]){const r2=add(new THREE.TorusGeometry(kr*rr*S,.03*S,5,22),sil,tx,ky+yy,0);r2.rotation.x=Math.PI/2;}
  add(new THREE.SphereGeometry(.2*S,8,6),chrome,tx,ky,0);
  for(let k=0;k<14;k++){const a=k/14*6.2832,sp=add(new THREE.ConeGeometry(.04*S,.42*S,4),sil,tx+Math.cos(a)*.7,ky+Math.sin(a)*.7,.02);sp.rotation.z=a-Math.PI/2;}
  // 中音：朝前張開的喇叭口（口緣一圈亮邊）
  const hy=2.32;const horn=add(new THREE.CylinderGeometry(.5*S,.09*S,.55*S,16,1,true),sil,tx,hy,.2);horn.rotation.x=Math.PI/2;add(new THREE.TorusGeometry(.5*S,.028*S,5,24),chrome,tx,hy,.475);add(new THREE.CylinderGeometry(.11*S,.11*S,.4*S,8),sil,tx,hy,-.2).rotation.x=Math.PI/2;
  line([[tx,ky+kr,0],[tx,hy-.35,-.05],[tx,hy,-.3]],.03,sil);
  // 折臂：細、有角度
  const ax=tx+sx*.5;line([[tx,hy,-.35],[ax,hy+.18,-.3],[ax,3.0,-.25],[ax-sx*.34,3.22,-.2],[ax-sx*.34,3.62,-.15],[ax-sx*.02,3.86,-.1]],.022,sil);
  // 高音：兩顆方形號角，口朝前
  for(const [x2,y2] of[[ax-sx*.42,3.2],[ax-sx*.1,3.86]]){add(new THREE.BoxGeometry(.2*S,.2*S,.2*S),sil,x2,y2,-.05);const h=add(new THREE.CylinderGeometry(.27*S,.08*S,.26*S,4,1,true),sil,x2,y2,.17);h.rotation.set(Math.PI/2,Math.PI/4,0);
   const fr=add(new THREE.TorusGeometry(.27*S,.02*S,4,4),chrome,x2,y2,.3);fr.rotation.z=Math.PI/4;}}
 add(new THREE.CylinderGeometry(.62*S,.7*S,.5*S,14),sil,0,.62,-.1);add(new THREE.CylinderGeometry(.8*S,.8*S,.05*S,14),sil,0,.9,-.1);
 // 山裡很弱的光脈：隔很久呼吸一次
 const NZ='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}';
 const pulse=new THREE.Mesh(new THREE.PlaneGeometry(3.4*S,3.6*S),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float t,b;void main(){vec2 c=v-vec2(.5,.42);float d=length(c*vec2(1.,.8));float br=pow(.5+.5*sin(t*.52),6.);float a=smoothstep(.5,0.,d)*(.05+.2*br+b*.3);gl_FragColor=vec4(vec3(.38,.42,1.)*a,a);}'}));pulse.position.set(0,1.7*S,-.5*S);pulse.renderOrder=2;g.add(pulse);g.userData.pulse=pulse;
 // 雲霧：便宜的片面＋流動雜訊，分前後層。前景厚而亮、塔後面一層當襯底；塔身中段的霧是一塊一塊的，會露一段、吞一段
 const fog=(w,hh,x,y,z,dens,speed,seed,breath,lit=1,cut=.38)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w*S,hh*S),new THREE.ShaderMaterial({uniforms:{t:u.t,d:{value:dens},sp:{value:speed},sd:{value:seed},br:{value:breath},asp:{value:w/hh},k:{value:lit},cut:{value:cut}},transparent:true,depthWrite:false,fog:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float t,d,sp,sd,br,asp,k,cut;'+NZ+'void main(){vec2 q=vec2(v.x*asp*2.2+t*sp+sd,v.y*2.2+sd*.37-t*sp*.15);float f=fbm(q)+.25*fbm(q*2.7+t*sp*.6);float edge=smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x)*smoothstep(0.,.2,v.y)*smoothstep(1.,.5,v.y);float wax=1.-br*(.5+.5*sin(t*.11+sd));float a=smoothstep(cut,cut+.42,f*d)*edge*wax;vec3 c=mix(vec3(.05,.065,.13),vec3(.2,.25,.42),smoothstep(.3,1.,f)*(.4+.6*v.y));gl_FragColor=vec4(c*k,min(.97,a*1.25));}'}));
  m.position.set(x*S,y*S,z*S);m.renderOrder=3;g.add(m);return m;};
 fog(10,3.6,0,2.2,-1.0,1.7,.006,30,0,2.0);                                   // 最後面：亮的襯底，剪影靠它顯出來
 fog(6,1.5,.2,1.9,-.45,1.35,-.008,41,.2,1.5,.5);                               // 兩座塔後面、之間
 const f0=fog(10,1.4,0,.25,1.95,1.6,.012,1,.25,1.25);fog(9,1.5,.6,.95,1.0,1.5,-.009,4,0,1.1);  // 山腳：厚，管口只露局部
 fog(6.5,1.1,-.6,1.55,.7,1.15,.013,9,.55,1,.52);fog(5,.9,.9,2.05,.65,1.1,-.016,14,.7,.95,.56); // 塔身中段：一塊一塊
 fog(4.2,.8,-.3,2.85,.6,1.05,.02,21,.9,.9,.6);                                 // 塔頂：很薄、時有時無
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(10*S,5*S),f0.material.clone());sea.material.uniforms.t=u.t;sea.material.uniforms.d.value=1.6;sea.material.uniforms.asp.value=2;sea.rotation.x=-Math.PI/2;sea.position.set(0,.55*S,.4*S);sea.renderOrder=3;g.add(sea);   // 高空俯瞰時看到的雲海
 g.userData.tick=t=>{u.t.value=t;};return g;}
