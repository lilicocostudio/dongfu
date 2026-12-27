// 劍境：西側山壁外另外挖出來的一區，所有劍類法寶都放在這裡（12/25 里子決定）。
// 入口牌樓 → 步道兩側的劍陣 → 三座舞台（A 霜、B 雷火、C 星辰，照大劍主視覺用程式重建）→ 最裡面的兵器區。
// 規矩：這個檔不加任何燈（全場固定 21 盞），亮的東西全部用自發光材質和加色貼片。
// 舞台的尺寸、時間表抄自 raw/大劍三舞台/ 的兩份 json（原始單位是公尺、Z 朝上；這裡用 P() 換成 three 的 Y 朝上）。
import * as THREE from 'three';
import {H,REALM,OX,rng,sm} from './world.js';
import {JIAN,JING,strokeRibbon} from './brush.js';

export const STAGE_S=2.4;   // 舞台整組放大倍率：原始的劍高 1.8 公尺，洞府裡的大劍約 4.5 公尺；一座舞台直徑約 9.6 公尺
// 三座舞台和兵器區的位置（世界座標 x、z）和朝向（ry：舞台正面朝步道）
export const SPOTS={A:{x:-37,z:5.6,ry:Math.PI},B:{x:-45.5,z:-11.4,ry:0},C:{x:-54,z:5.6,ry:Math.PI},armory:{x:-63,z:-3},ichor:{x:-60,z:-12},ember:{x:-64,z:-6},rite:{x:-65,z:.5},night:{x:-61.5,z:6.5},gate:{x:-18.5,z:REALM.gate[1]}};
for(const k in SPOTS)SPOTS[k].x+=OX;   // 劍境在外府（12/27）：上面寫的是外府自己的座標
const P=(x,y,z)=>new THREE.Vector3(x,z,-y);
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

function jitter(geo,r,amt){const p=geo.attributes.position,seen=new Map();for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(3)+','+p.getY(i).toFixed(3)+','+p.getZ(i).toFixed(3);let d=seen.get(k);if(!d){d=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt];seen.set(k,d);}p.setXYZ(i,p.getX(i)+d[0],p.getY(i)+d[1],p.getZ(i)+d[2]);}geo.computeVertexNormals();return geo;}
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
/* 劍境搬到白天的外府（12/27）：夜裡用來撐場面的霧幕、低霧、雪地自發光，在陽光下會變成一片灰白，照這幾個倍率壓下來 */
const DAYK={back:.28,fog:.4,snowglow:.03,groundglow:.02};
// 背景霧幕：舞台後面一片半圓的漸層（下濃上淡），代替短片裡的背景牆和體積霧
function backdrop(col,a,R=2.7,h=3.4){const m=new THREE.Mesh(new THREE.CylinderGeometry(R,R,h,28,1,true,Math.PI*.5+.35,Math.PI-.7),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(col)},a:{value:a*DAYK.back}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform vec3 c;uniform float a;void main(){float e=smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);float y=pow(1.-v.y,1.6);gl_FragColor=vec4(c,a*e*y);}'}));m.position.y=h/2;m.renderOrder=-1;return m;}
// 低霧：幾片貼地的柔邊霧片
function fogCards(col,n,r,a){const g=new THREE.Group(),rr=rng(77);const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(col)},a:{value:a*DAYK.fog},t:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform vec3 c;uniform float a,t;void main(){vec2 q=v-.5;float d=length(q)*2.;float n=.6+.4*sin(q.x*9.+t*.3)*sin(q.y*7.-t*.2);gl_FragColor=vec4(c,a*n*smoothstep(1.,.2,d));}'});
 for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*(1.2+rr()),r*(1.2+rr())),mat);m.rotation.x=-Math.PI/2;m.position.set((rr()-.5)*r,.06+i*.07,(rr()-.5)*r);m.rotation.z=rr()*6;g.add(m);}g.userData.mat=mat;return g;}

// ---------- A 霜 ----------
function stageA(lite,gt){const g=new THREE.Group(),r=rng(11);
 const snow=new THREE.MeshStandardMaterial({color:0xdfe9f2,roughness:.9,metalness:0,flatShading:true,emissive:0x8fb6d8,emissiveIntensity:.1});
 // 雪白碎岩：中間一堆，劍尖懸在上面
 const rocks=[[0,-.1,.5,.26],[-.55,-.25,.42,.22],[.5,-.3,.44,.24],[.05,-.75,.4,.2],[-.9,.25,.36,.2],[.95,.2,.34,.18],[-.3,.5,.4,.24],[.4,.55,.38,.22],[-1.25,-.35,.28,.14],[1.3,-.4,.3,.15],[0,.95,.3,.18],[-.75,-.8,.26,.13],[.85,-.85,.27,.13]];
 for(const [x,y,s,h] of rocks.slice(0,lite?9:99)){const m=new THREE.Mesh(jitter(new THREE.IcosahedronGeometry(s,0),r,s*.35),snow);m.scale.y=h/s*1.5;m.position.copy(P(x,y,h*.45));m.rotation.y=r()*6;g.add(m);}
 // 13 根六角冰柱：半透明，由左到右一根一根亮（柱底不放燈，用自發光加一顆光斑）
 const COL=[[-.78,.55,1.55,.099,2.395],[-1.05,.22,.92,.077,2.221],[-.55,.92,1.1,.084,2.544],[.88,.6,1.25,.089,3.469],[1.12,.25,.68,.069,3.625],[.62,.98,1.78,.107,3.301],[-1.32,.72,.58,.065,2.046],[1.4,.78,.5,.063,3.806],[.15,1.15,.85,.075,2.997],[-.42,-.78,.26,.054,2.628],[.72,-.62,.2,.052,3.366],[-1.55,.05,.34,.057,1.897],[1.62,.1,.3,.056,3.948]];
 const pillars=[];for(const [x,y,h,rad,t0] of COL){const mat=new THREE.MeshStandardMaterial({color:0xbfe4ff,roughness:.12,metalness:.1,transparent:true,opacity:.42,emissive:0x59c8ff,emissiveIntensity:0,flatShading:true,depthWrite:false});
  const c=new THREE.Mesh(new THREE.CylinderGeometry(rad*.82,rad,h,6),mat);c.position.copy(P(x,y,h/2));g.add(c);const tip=new THREE.Mesh(new THREE.ConeGeometry(rad*.82,h*.2,6),mat);tip.position.copy(P(x,y,h+h*.1));g.add(tip);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:0x8fdcff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.setScalar(rad*7);sp.position.copy(P(x,y,.08));g.add(sp);pillars.push({mat,sp,t0});}
 // 4 把懸浮小劍，各浮在一根平頂冰座上
 const SW=[[-.74,-.22,.66,.929,7,2.4,2.6],[.72,-.15,.9,1.169,-9,2.78,3.05],[-.36,-.66,.36,.629,-6,3.16,3.5],[.42,-.62,.5,.769,8,3.54,3.95]];
 const ice=new THREE.MeshStandardMaterial({color:0xcfeaff,roughness:.15,transparent:true,opacity:.5,flatShading:true,emissive:0x59c8ff,emissiveIntensity:.15,depthWrite:false}),minis=[];
 for(const [x,y,bh,z,tilt,ts,t0] of SW){const b=new THREE.Mesh(new THREE.CylinderGeometry(.055,.06,bh,6),ice);b.position.copy(P(x,y,bh/2));g.add(b);
  const mat=new THREE.MeshStandardMaterial({color:0xd8f2ff,roughness:.2,metalness:.3,emissive:0x6fd6ff,emissiveIntensity:0,transparent:true,opacity:.85});const s=new THREE.Group();
  const bl=new THREE.Mesh(new THREE.ConeGeometry(.022,.2,4),mat);bl.scale.z=.3;bl.rotation.x=Math.PI;bl.position.y=-.06;s.add(bl);const gd=new THREE.Mesh(new THREE.BoxGeometry(.075,.012,.012),mat);gd.position.y=.045;s.add(gd);const gp=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.07,5),mat);gp.position.y=.085;s.add(gp);
  s.position.copy(P(x,y,z+.05));s.rotation.z=tilt*Math.PI/180;g.add(s);minis.push({s,mat,ts,t0,y0:s.position.y});}
 // 地上的六角雪花符文
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.translate(256,256);x.strokeStyle='#fff';x.lineCap='round';
 const hex=(R,w)=>{x.lineWidth=w;x.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3+Math.PI/6;x[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R);}x.stroke();};hex(236,5);hex(214,2);hex(120,3);hex(56,2);
 for(let i=0;i<6;i++){x.save();x.rotate(i*Math.PI/3);x.lineWidth=4;x.beginPath();x.moveTo(0,20);x.lineTo(0,206);x.stroke();x.lineWidth=2.5;for(const d of [80,130,172]){x.beginPath();x.moveTo(0,d);x.lineTo(26,d+26);x.moveTo(0,d);x.lineTo(-26,d+26);x.stroke();}x.restore();}
 const rune=new THREE.Mesh(new THREE.PlaneGeometry(3.7,3.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0x8fd8ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));rune.rotation.x=-Math.PI/2;rune.position.y=.03;g.add(rune);
 const fog=lite?null:fogCards(0xcfe6f5,4,3.2,.1);if(fog)g.add(fog);g.add(backdrop(0x9fbdd6,.34));
 return {g,len:9,tick(t,T){const k=ease(t/2.4);rune.material.opacity=.1+.5*k;for(const p of pillars){const e=ease((t-p.t0)/.9);p.mat.emissiveIntensity=.08+1.5*e;p.mat.opacity=.36+.2*e;p.sp.material.opacity=.75*e;}
   for(const m of minis){const km=ease((t-m.t0)/.4);m.mat.emissiveIntensity=.1+2.2*km;m.s.position.y=m.y0+.012*Math.sin(2*T+m.ts)+.05*km;m.s.rotation.y=.5*T+m.ts;}if(fog)fog.userData.mat.uniforms.t.value=T;}};}

// ---------- A 霜（正式用這一版，里子 12/25 定）：用大劍分頁匯出的 stage_A.glb；上面的程式幾何版只在網址加 ?stageglb=0 時拿來對照 ----------
// glb 裡的 25 盞點光、整把大劍、40×40 的雪地和背景牆都拿掉（燈數固定 21，大劍用洞府自己的那一把）；亮度靠雪岩、地面、霧自己發白光
function stageAglb(lite,gt,env,loader,q){const g=new THREE.Group(),sg=+(q.get('snowglow')??DAYK.snowglow),gg=+(q.get('groundglow')??DAYK.groundglow),RK=+(q.get('rock')??1.5);   /* 1.8 倍會溢出六角台面、把冰柱埋掉，1.5 倍剛好填滿 */
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(1.93,1.93,.02,6),new THREE.MeshStandardMaterial({color:0x8296a8,roughness:.8,emissive:0xc4d8ea,emissiveIntensity:gg}));cap.position.y=.005;g.add(cap);
 const fog=fogCards(0xe8f4ff,lite?2:4,3.2,.16);g.add(fog);g.add(backdrop(0xc4dcee,.42));
 const pillars=[],minis=[],glow=[];let snow=null;
 loader.load('./models/stage_A.glb',gl=>{const sc=gl.scene,kill=[];sc.updateMatrixWorld(true);
  sc.traverse(o=>{if(o.isLight)kill.push(o);});for(const o of sc.children)if(/^(大劍|背景牆|雪地)/.test(o.name))kill.push(o);for(const o of kill)o.parent&&o.parent.remove(o);
  const bx=new THREE.Box3(),c=new THREE.Vector3();
  for(const o of [...sc.children]){const ms=[];o.traverse(m=>{if(m.isMesh)ms.push(m);});if(!ms.length)continue;const nm=ms[0].material.name;
   if(nm==='雪岩'){/* 岩堆放大，填滿台面（里子 12/25 定的，約 1.8 倍） */o.position.multiplyScalar(RK);o.scale.multiplyScalar(RK);for(const m of ms){if(!snow){snow=m.material;snow.color.multiplyScalar(.62);snow.emissive.set(0xffffff);snow.emissiveMap=snow.map;snow.emissiveIntensity=sg;}m.material=snow;}}
   else if(nm==='樹脂冰柱'){bx.setFromObject(o).getCenter(c);const mat=ms[0].material.clone();mat.depthWrite=false;mat.envMap=env;mat.opacity=.4;for(const m of ms)m.material=mat;pillars.push({mat,t0:2.9+.647*c.x});   }   /* 柱底不放光斑：地面已經是發白的雪地，加色光斑會被地面切出一條平邊 */
   else if(nm==='樹脂小劍'||/^懸浮小劍/.test(o.name)){const mat=ms.find(m=>m.material.name==='樹脂小劍')?.material.clone();if(mat){mat.depthWrite=false;for(const m of ms)if(m.material.name==='樹脂小劍')m.material=mat;}
    const pv=new THREE.Group();pv.position.copy(o.position);o.position.set(0,0,0);sc.add(pv);pv.add(o);const i=minis.length;minis.push({pv,mat,y0:pv.position.y,ts:[2.4,2.78,3.16,3.54][i%4],t0:[2.6,3.05,3.5,3.95][i%4]});}
   else if(nm==='冰內亮點'||nm==='冰紋光'){const mat=ms[0].material;mat.emissiveIntensity=0;glow.push({mat,t0:nm==='冰紋光'?0:1.9,d:nm==='冰紋光'?2.4:2.2,k:nm==='冰紋光'?1.5:1.3});}
   else for(const m of ms){if(m.material.transparent)m.material.depthWrite=false;if(m.material.metalness>.5)m.material.envMap=env;}}
  g.add(sc);},undefined,e=>console.warn('stage_A.glb 載不進來',e));
 return {g,len:9,glb:true,tick(t,T){for(const p of pillars){const e=ease((t-p.t0)/.9);p.mat.emissiveIntensity=.15+1.2*e;p.mat.opacity=.36+.2*e;}
   for(const x of glow)x.mat.emissiveIntensity=.12+x.k*ease((t-x.t0)/x.d);
   for(const m of minis){const km=ease((t-m.t0)/.4);if(m.mat)m.mat.emissiveIntensity=.2+1.5*km;m.pv.position.y=m.y0+.012*Math.sin(2*T+m.ts)+.05*km;m.pv.rotation.y=.5*T+m.ts;}fog.userData.mat.uniforms.t.value=T;}};}

// ---------- B 雷火 ----------
function stageB(lite,gt){const g=new THREE.Group(),r=rng(23);
 const rock=new THREE.MeshStandardMaterial({color:0x3a2c24,roughness:.92,metalness:.05,flatShading:true,emissive:0x5a2408,emissiveIntensity:.35});   /* 沒有燈照它，給一點暖色自發光才看得出岩石的面 */
 const lava=new THREE.MeshBasicMaterial({color:0xffb070,fog:false});
 // 焦黑三層岩台，層和層之間露出熔岩
 const L=[[1.3,.24,0,0],[1.0,.2,.08,-.05],[.62,.17,-.04,.03]];let z=0;for(let i=0;i<3;i++){const [R,h,ox,oy]=L[i];const m=new THREE.Mesh(jitter(new THREE.CylinderGeometry(R*.93,R,h,9,1),r,.09),rock);m.position.copy(P(ox,oy,z+h/2));m.rotation.y=r()*6;g.add(m);z+=h;
  if(i<2){const s=new THREE.Mesh(new THREE.CylinderGeometry(L[i+1][0]*1.02,L[i+1][0]*1.06,.035,18),lava);s.position.copy(P(L[i+1][2],L[i+1][3],z+.012));g.add(s);}}
 for(const [x,y,s] of [[-1.25,-.5,.2],[1.2,-.75,.24],[-.2,-1.35,.15],[-1.45,.35,.3],[1.5,.3,.22],[.5,-1.25,.13]].slice(0,lite?3:9)){const m=new THREE.Mesh(jitter(new THREE.IcosahedronGeometry(s,0),r,s*.4),rock);m.position.copy(P(x,y,s*.6));m.rotation.set(r()*3,r()*3,r()*3);g.add(m);}
 // 地面的熔岩裂紋
 const crack=new THREE.Mesh(new THREE.PlaneGeometry(5.6,5.6),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float k;vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}void main(){vec2 q=(v-.5)*9.;vec2 i=floor(q),f=fract(q);float d1=9.,d2=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 o=vec2(float(a),float(b));float d=length(o+h2(i+o)-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}float e=1.-smoothstep(0.,.07,d2-d1);float fd=smoothstep(1.,.25,length(v-.5)*2.);gl_FragColor=vec4(vec3(1.,.62,.3)*e*fd*k,1.);}'}));crack.rotation.x=-Math.PI/2;crack.position.y=.025;g.add(crack);
 // 五道閃電：從劍的核心往外，照時間表一道一道閃。每道一條主幹加幾條分岔（細管）
 const CORE=P(.019,0,1.356),DIR=[[-.407,.136,.904,1.6],[.574,.096,.813,1.5],[-.946,-.303,-.114,1.7],[.963,-.27,-.019,1.7],[.122,-.569,-.813,1.1]],bolts=[];
 const path=(a,dir,len,n,jag)=>{const pts=[a.clone()],up=Math.abs(dir.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s1=new THREE.Vector3().crossVectors(dir,up).normalize(),s2=new THREE.Vector3().crossVectors(dir,s1);for(let i=1;i<=n;i++){const f=i/n;pts.push(a.clone().addScaledVector(dir,len*f).addScaledVector(s1,(r()-.5)*jag*len*(.4+f)).addScaledVector(s2,(r()-.5)*jag*len*(.4+f)));}return pts;};
 const tube=(pts,rad)=>{const cv=new THREE.CatmullRomCurve3(pts,false,'catmullrom',.05);return new THREE.TubeGeometry(cv,pts.length*2,rad,4,false);};
 for(const [dx,dy,dz,len] of DIR){const d=P(dx,dy,dz).normalize(),mat=new THREE.MeshBasicMaterial({color:0xd8ccff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),bg=new THREE.Group();
  const main=path(CORE,d,len*1.75,11,.2);bg.add(new THREE.Mesh(tube(main,.011),mat));
  const nb=lite?2:5;for(let b=0;b<nb;b++){const at=main[2+Math.floor(r()*8)],bd=d.clone().add(new THREE.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(1.5)).normalize(),bp=path(at,bd,len*(.45+.5*r()),6,.26);bg.add(new THREE.Mesh(tube(bp,.006),mat));
   if(!lite&&r()<.7){const a2=bp[3],d2=bd.clone().add(new THREE.Vector3(r()-.5,r()-.5,r()-.5)).normalize();bg.add(new THREE.Mesh(tube(path(a2,d2,len*.3,4,.3),.004),mat));}}
  g.add(bg);bolts.push(mat);}
 const coreS=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:0xffd9a8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));coreS.scale.setScalar(1.1);coreS.position.copy(CORE);g.add(coreS);
 const EV=[[1.4,[0,1,2,3,4]],[1.62,[3]],[1.78,[1]],[1.9,[4]],[2,[2,3,4]],[2.18,[0]],[2.31,[4]],[2.45,[2]],[2.6,[1,2,3,4]],[2.78,[3]],[2.93,[1]],[3.05,[0]],[3.2,[0,1,2,3,4]],[3.36,[4]],[3.5,[0]],[3.62,[2]],[3.8,[0,2,3,4]],[3.95,[3]],[4.08,[1]],[4.25,[4]],[4.45,[3]],[4.6,[2,4]],[4.85,[4]],[5,[3,4]],[5.25,[4]],[5.4,[2]],[5.6,[0,1,2,3,4]],[5.78,[2]],[5.9,[1,3]],[6.05,[4]],[6.2,[0,1,2,3,4]],[6.38,[0]],[6.5,[2,4]],[6.65,[3]],[6.8,[0,1,2,3,4]]];
 const flash=(i,t)=>{let m=0;for(const [tm,who] of EV){if(tm>t)break;if(who.includes(i))m=Math.max(m,Math.exp(-(t-tm)/(.085*(who.length>=3?2.2:1))));}return m;};
 const fog=lite?null:fogCards(0xff9a55,3,3,.07);if(fog)g.add(fog);g.add(backdrop(0x8a3d14,.3));
 return {g,len:7,loop:[1.4,7],tick(t,T,calm){const b=ease((t-1.4)/.1),fl=.75+.25*Math.sin(23*T)*Math.sin(7.7*T+1);let tot=0;for(let i=0;i<5;i++){const f=Math.pow(flash(i,t),1.6);tot=Math.max(tot,f);bolts[i].opacity=Math.min(1,.05*b+(calm?.45:1)*f);}
   lava.color.setRGB(1,.62,.36).multiplyScalar((.35+.75*b)*fl);crack.material.uniforms.k.value=(.18+.5*b)*fl+.3*tot;coreS.material.opacity=.25*b+.5*tot;if(fog)fog.userData.mat.uniforms.t.value=T;}};}

// ---------- C 星辰 ----------
function stageC(lite,gt,env){const g=new THREE.Group(),r=rng(37);
 // 黑鏡面池（靠環境反射，不做即時鏡面）和池緣金屬環
 const pool=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,.03,48),new THREE.MeshStandardMaterial({color:0x06060c,roughness:.06,metalness:1,envMap:env||null,envMapIntensity:1.4}));pool.position.y=.015;g.add(pool);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(1.58,.018,6,64),new THREE.MeshStandardMaterial({color:0x8d84b0,roughness:.3,metalness:.9,emissive:0x6a55c0,emissiveIntensity:.5}));rim.rotation.x=Math.PI/2;rim.position.y=.03;g.add(rim);
 // 地面星圖
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.translate(512,512);x.strokeStyle='#fff';x.fillStyle='#fff';
 const ring=(R,w,dash)=>{x.lineWidth=w;x.setLineDash(dash||[]);x.beginPath();x.arc(0,0,R,0,6.2832);x.stroke();x.setLineDash([]);};
 ring(486,5);ring(462,2);ring(396,2,[38,22]);ring(330,3);ring(262,2,[14,18]);ring(196,3);ring(130,2,[50,30]);ring(70,2);
 for(let i=0;i<72;i++){const a=i/72*6.2832,l=i%6?10:24;x.lineWidth=2;x.beginPath();x.moveTo(Math.cos(a)*462,Math.sin(a)*462);x.lineTo(Math.cos(a)*(462-l),Math.sin(a)*(462-l));x.stroke();}
 for(let i=0;i<22;i++){const a=r()*6.2832,R=[396,330,262,196,130][i%5];const px=Math.cos(a)*R,py=Math.sin(a)*R;x.lineWidth=2.5;x.beginPath();x.arc(px,py,i%3?7:12,0,6.2832);i%4?x.stroke():x.fill();if(i%3===0){x.beginPath();x.arc(px+(i%2?26:-26)*Math.cos(a+1.57),py+(i%2?26:-26)*Math.sin(a+1.57),7,0,6.2832);x.stroke();}}
 for(let i=0;i<8;i++){const a=i/8*6.2832+.2;x.save();x.rotate(a);x.lineWidth=3;x.beginPath();x.moveTo(424,-9);x.lineTo(440,9);x.lineTo(424,9);x.moveTo(432,-9);x.lineTo(432,9);x.stroke();x.restore();}
 const chart=new THREE.Mesh(new THREE.PlaneGeometry(3.06,3.06),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0xb9a6ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));chart.rotation.x=-Math.PI/2;chart.position.y=.036;g.add(chart);
 // 蝕日：直立的黑圓盤加一圈白光
 const ecl=new THREE.Group();ecl.position.copy(P(0,.8,1.46));const disc=new THREE.Mesh(new THREE.CircleGeometry(.46,48),new THREE.MeshBasicMaterial({color:0x050409,fog:false}));ecl.add(disc);
 const halo=new THREE.Mesh(new THREE.RingGeometry(.455,.49,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,fog:false}));halo.position.z=.002;ecl.add(halo);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:0x9a86ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(1.9);glow.position.z=-.02;ecl.add(glow);g.add(ecl);
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1.5,6),new THREE.MeshStandardMaterial({color:0x15131f,roughness:.3,metalness:.9}));post.position.copy(P(0,.86,.75));g.add(post);
 // 三道星軌環：繞同一根垂直軸轉，每分鐘 6、-4、3 圈
 const RG=[[.5,.628,0,1.159],[.6,-.419,.9,1.047],[.72,.314,1.8,.948]],rings=[],rm=new THREE.MeshBasicMaterial({color:0xcbbcff,fog:false,transparent:true,opacity:.2}),bm=new THREE.MeshBasicMaterial({color:0xffffff,fog:false});
 for(const [R,w,ph,tilt] of RG){const pv=new THREE.Group();pv.position.copy(P(0,.08,1.4));const t=new THREE.Mesh(new THREE.TorusGeometry(R,.006,5,lite?64:110),rm);t.rotation.x=Math.PI/2-tilt;const bd=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),bm);bd.position.x=R;t.add(bd);const b2=bd.clone();b2.position.set(-R*.5,R*.866,0);b2.scale.setScalar(.7);t.add(b2);pv.add(t);g.add(pv);rings.push({pv,w,ph});}
 const axis=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1.97,6),new THREE.MeshStandardMaterial({color:0xbfb4e6,roughness:.1,metalness:.3,transparent:true,opacity:.3,depthWrite:false}));axis.position.copy(P(0,.08,1.015));g.add(axis);
 // 背景星點
 const n=lite?120:300,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.PI*(.08+.84*r()),R=2.4+r()*1.6,y=.3+r()*3.4;pos[i*3]=Math.cos(a)*R*(r()<.5?1:-1)*(.3+.7*r());pos[i*3+1]=y;pos[i*3+2]=-Math.abs(Math.sin(a)*R)-.4;}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xe6deff,size:.06,sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.add(stars);
 g.add(backdrop(0x3a2a70,.36));
 return {g,len:9,tick(t,T){const ks=ease(t/2),ke=ease((t-4.6)/.5),km=ease((t-4)/1.6);chart.material.opacity=.12+.6*ks;stars.material.opacity=.25+.6*ks;halo.material.opacity=.15+.85*ke;glow.material.opacity=.1+.4*ke;rm.opacity=.25+.6*km;for(const q of rings)q.pv.rotation.y=q.ph+q.w*T;}};}

// ---------- 入口牌樓、步道劍陣、兵器區 ----------
function signTexture(txt,sub){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const draw=()=>{x.setLineDash([]);x.fillStyle='#0a0d14';x.fillRect(0,0,512,256);x.strokeStyle='#8fd8ff';x.lineWidth=4;x.strokeRect(10,10,492,236);x.lineWidth=1.5;x.strokeRect(20,20,472,216);
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#eaf6ff';x.font='600 118px "GenWan",serif';x.fillText(txt,256,112);x.fillStyle='#8fd8ff';x.font='600 24px "GenWan",serif';const s=sub.split('').join(' ');x.fillText(s,256,206);t.needsUpdate=true;};draw();/* 標題字（源雲明體）可能還沒載完：載好之後重畫一次，不讓瀏覽器拿系統字頂替 */if(document.fonts&&document.fonts.load)document.fonts.load('600 118px "GenWan"',txt+sub).then(draw,()=>{});return t;}

// ---------- 入口招牌：毛筆筆畫的「劍境」（brush.js 自己畫的筆畫，不用字型）----------
// 每一筆是一條有粗細變化的帶子；shader 做飛白（收筆處乾筆的細絲）、冷藍光邊、掃描線，和一道從起筆流到收筆、一筆接一筆的光流。後面疊三層暗的當厚度
function brushSign(gt){const G=new THREE.Group(),pos=[],uv=[],ord=[],idx=[],K=.024;let si=0;const all=[[JIAN,0],[JING,128]],NS=JIAN.length+JING.length;
 for(const [C,ox] of all)for(const s of C){const r=strokeRibbon(s,26),b=pos.length/3;for(const q of r){for(const k of [2,4]){const x=ox+q[k]-.1*(q[k+1]-50);pos.push((x-116)*K,-(q[k+1]-50)*K,0);uv.push(q[6],k===2?0:1);ord.push(si);}}
  for(let i=0;i<r.length-1;i++){const a=b+i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}si++;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('ord',new THREE.Float32BufferAttribute(ord,1));geo.setIndex(idx);
 const U={t:{value:0}},mk=(dim)=>new THREE.ShaderMaterial({fog:false,uniforms:{t:U.t,dim:{value:dim},ns:{value:NS}},
  vertexShader:'attribute float ord;varying vec2 vu;varying float vo;void main(){vu=uv;vo=ord;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vu;varying float vo;uniform float t,dim,ns;float h(float x){return fract(sin(x*127.1)*43758.5);}
   void main(){float u=vu.x,v=vu.y;float lane=floor(v*13.),dry=smoothstep(.5,1.,u)*.85+.06;float cut=h(lane+vo*17.3),gap=h(lane*3.1+vo*5.7+floor(u*9.));if(cut<dry&&gap>.35)discard;
    float e=smoothstep(0.,.16,v)*smoothstep(1.,.84,v);float g=fract(t*.11),s=(vo+u)/ns,d=s-g;d-=floor(d+.5);float flow=exp(-abs(d)*60.)+.5*exp(-max(0.,-d)*9.)*step(d,0.);
    vec3 core=mix(vec3(.62,.8,.95),vec3(.9,.98,1.),clamp(flow,0.,1.)),edge=vec3(.2,.62,1.);vec3 c=mix(edge,core,e);c*=.86+.14*sin(gl_FragCoord.y*1.6);
    gl_FragColor=vec4(mix(vec3(.02,.09,.2),c,dim),1.);}`});
 for(let L=3;L>=0;L--){const m=new THREE.Mesh(geo,mk(L?.42-.1*L:1));m.position.z=-.045*L;m.position.x=.012*L;m.position.y=-.012*L;m.renderOrder=4-L;G.add(m);}
 const n=30,pp=new Float32Array(n*3),rr=rng(91);for(let i=0;i<n;i++){pp[i*3]=(rr()-.5)*7.4;pp[i*3+1]=(rr()-.5)*4.2;pp[i*3+2]=(rr()-.5)*1.4;}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({map:gt,color:0x9fdcff,size:.16,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));G.add(pts);
 return {g:G,tick(T){U.t.value=T;const a=pg.attributes.position;for(let i=0;i<n;i++){a.array[i*3+1]+=.004*Math.sin(T*.7+i*1.7);}a.needsUpdate=true;pts.material.opacity=.55+.25*Math.sin(T*1.3);}};}
function engTexture(txt){const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const draw=()=>{x.clearRect(0,0,1024,96);x.font='600 46px "GenWan"';x.fillStyle='#bfe6ff';x.textBaseline='middle';try{x.letterSpacing='.2em';}catch(e){}const w=x.measureText(txt).width;x.fillText(txt,512-w/2,50);t.needsUpdate=true;};
 draw();if(document.fonts&&document.fonts.load)document.fonts.load('600 46px "GenWan"',txt).then(draw).catch(()=>{});return t;}

// ---------- 兵器區的四個情境：每支兵器一個直徑約 5.4 公尺的小場景，全部是程式幾何加發光材質，不加燈 ----------
const SR=2.7;
function dais(col,env){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(SR,SR+.15,.3,40),new THREE.MeshStandardMaterial({color:0x0c0f15,roughness:.75,metalness:.4,envMap:env}));b.position.y=-.1;g.add(b);
 const e=new THREE.Mesh(new THREE.TorusGeometry(SR+.02,.022,5,72),new THREE.MeshBasicMaterial({color:col,fog:false}));e.rotation.x=Math.PI/2;e.position.y=.06;g.add(e);return g;}
// 從上面打下來的一道光（加色的空心錐，不是燈）
function shaft(col,a,rt,rb,h){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(col)},a:{value:a}},
 vertexShader:'varying vec2 vu;varying vec3 vn,vv;void main(){vu=uv;vn=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vv=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec2 vu;varying vec3 vn,vv;uniform vec3 c;uniform float a;void main(){float f=pow(abs(dot(normalize(vn),normalize(vv))),1.6);gl_FragColor=vec4(c,a*f*(.25+.75*vu.y)*smoothstep(0.,.12,vu.y)*smoothstep(1.,.6,vu.y));}'}));m.position.y=h/2;return m;}
const NOISE='float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return .5*n2(p)+.3*n2(p*2.1)+.2*n2(p*4.3);}';
const disc=(r,frag,uni,add)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,48),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:uni,vertexShader:'varying vec2 vp;void main(){vp=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vp;uniform float t;'+NOISE+frag}));m.rotation.x=-Math.PI/2;return m;};

// 一、黑液鐮刀：立在一灘黑液裡，液面有慢慢擴散的漣漪，刀上的黑液往下滴；後面一圈枯枝；冷白頂光
function sceneIchor(lite,gt,env,U){const g=dais(0xc8d4e6,env),r=rng(41);
 const pool=new THREE.Mesh(new THREE.CircleGeometry(SR-.25,48),new THREE.MeshStandardMaterial({color:0x020305,roughness:.06,metalness:.95,envMap:env,envMapIntensity:1.6}));pool.rotation.x=-Math.PI/2;pool.position.y=.07;g.add(pool);
 const rip=disc(SR-.25,'void main(){float r=length(vp),w=sin(r*7.-t*1.1);float ring=smoothstep(.93,1.,w)*smoothstep(2.45,.3,r)*smoothstep(.05,.4,r);gl_FragColor=vec4(vec3(.75,.84,.95),ring*.5);}',{t:U.t},true);rip.position.y=.08;g.add(rip);
 // 枯枝：細長的錐一節一節接上去再分岔，純黑剪影，靠後面的冷霧襯出來
 const bark=new THREE.MeshStandardMaterial({color:0x07080b,roughness:.9});
 const twig=(par,len,rad,dep)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rad*.45,rad,len,5),bark);m.position.y=len/2;par.add(m);if(dep<=0)return;const nb=dep>1?2:1+Math.floor(r()*2);for(let i=0;i<nb;i++){const j=new THREE.Group();j.position.y=len*(.55+.4*r());j.rotation.set((r()-.5)*1.5,r()*6,(r()-.5)*1.5);par.add(j);twig(j,len*(.5+.25*r()),rad*.55,dep-1);}};
 const nt=lite?5:9;for(let i=0;i<nt;i++){const a=Math.PI*(1.08+.84*i/(nt-1)),R=SR-.35-r()*.4,j=new THREE.Group();j.position.set(Math.cos(a)*R,.05,Math.sin(a)*R);j.rotation.set((r()-.5)*.5,r()*6,(r()-.5)*.5);g.add(j);twig(j,1.5+r()*1.6,.07,lite?2:3);}
 const dm=new THREE.MeshStandardMaterial({color:0x030406,roughness:.1,metalness:.9,envMap:env,envMapIntensity:2,emissive:0x8ea2c0,emissiveIntensity:.25}),drops=[];
 for(let i=0;i<(lite?5:10);i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),dm);d.scale.y=2.2;g.add(d);drops.push({d,x:-1.4+r()*2.4,z:(r()-.5)*.25,y0:2.4+r()*3,sp:.5+r()*.4,ph:r()});}
 g.add(shaft(0xdbe6f5,.2,.5,2.1,8.5));const bk=backdrop(0x7f93ad,.26,SR+.35,6.5);g.add(bk);
 return {g,tick(T){for(const p of drops){const k=(T*p.sp*.35+p.ph)%1;p.d.position.set(p.x,p.y0*(1-k*k)+.1,p.z);p.d.scale.set(1,1.2+2.4*k,1);}}};}

// 二、火焰刀：插在焦黑的石座上，下面是燒紅的炭床，火星往上飄；身後一圈火紋
function sceneEmber(lite,gt,env,U){const g=dais(0xff9a4a,env),r=rng(53);
 const bed=disc(SR-.2,'void main(){float r=length(vp);float c=fb(vp*3.2+vec2(0.,t*.03)),cell=smoothstep(.42,.62,c);float fl=.6+.4*sin(t*2.3+c*20.)*n2(vp*5.+t*.4);vec3 col=mix(vec3(.05,.01,0.),vec3(1.,.36,.06),cell*fl);col+=vec3(1.,.8,.4)*smoothstep(.7,.85,c)*fl*.5;gl_FragColor=vec4(col,smoothstep(2.5,1.7,r));}',{t:U.t},false);bed.position.y=.07;g.add(bed);
 const rock=new THREE.MeshStandardMaterial({color:0x1a1411,roughness:.95,flatShading:true,emissive:0x6a2204,emissiveIntensity:.35});
 for(const [x,z,s,h] of [[0,0,.95,.75],[-.75,.35,.5,.4],[.7,.3,.55,.45],[.2,-.7,.5,.35],[-.5,-.6,.4,.3]]){const m=new THREE.Mesh(jitter(new THREE.DodecahedronGeometry(s,0),r,s*.3),rock);m.scale.y=h/s;m.position.set(x,h*.55,z);m.rotation.y=r()*6;g.add(m);}
 for(let i=0;i<(lite?6:14);i++){const a=r()*6.283,R=1.2+r()*1.2,s=.1+r()*.16,m=new THREE.Mesh(jitter(new THREE.DodecahedronGeometry(s,0),r,s*.4),rock);m.position.set(Math.cos(a)*R,.1+s*.4,Math.sin(a)*R);g.add(m);}
 // 火星：位置在 shader 裡算，一直往上飄、左右晃，到頂淡掉
 const n=lite?40:110,pp=new Float32Array(n*3),ph=new Float32Array(n);for(let i=0;i<n;i++){const a=r()*6.283,R=Math.sqrt(r())*2.1;pp[i*3]=Math.cos(a)*R;pp[i*3+1]=0;pp[i*3+2]=Math.sin(a)*R;ph[i]=r();}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pp,3));sg.setAttribute('ph',new THREE.BufferAttribute(ph,1));
 const sp=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'attribute float ph;uniform float t;varying float va;void main(){float k=fract(t*(.08+.1*ph)+ph*7.);vec3 p=position;p.y=.15+k*6.;p.x+=.25*sin(t*1.3+ph*40.)*k;p.z+=.25*cos(t*1.1+ph*31.)*k;va=(1.-k)*smoothstep(0.,.08,k);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(2.+3.*ph)*(18./-mv.z);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying float va;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.55,.18,va*smoothstep(.5,.1,d));}'}));sp.frustumCulled=false;g.add(sp);
 // 熱浪：便宜的版本。不是真的折射（那要多畫一次場景），是兩片交叉的直立透明片，上面一道道扭動往上竄的熱氣紋，很淡，疊在刀身和背景前面看起來像空氣在晃。省電檔不放
 if(!lite){const hm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float t;'+NOISE+'void main(){float w=fb(vec2(v.x*3.+.6*sin(v.y*7.-t*1.7),v.y*2.2-t*.5));float x=v.x+.09*(w-.5)+.03*sin(v.y*23.-t*3.1);float s=smoothstep(.5,.85,fb(vec2(x*9.,v.y*1.6-t*.9)));float e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x)*smoothstep(0.,.12,v.y)*smoothstep(1.,.35,v.y);gl_FragColor=vec4(vec3(1.,.62,.3)*s*e*.16,1.);}'});
  for(const ry of [.5,-1.07]){const h=new THREE.Mesh(new THREE.PlaneGeometry(3.4,5.2),hm);h.position.y=2.9;h.rotation.y=ry;h.renderOrder=3;g.add(h);}}
 // 身後的火紋：一圈直立的環，環上的火舌往外竄
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.5,3.1,64,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'varying vec2 vp;void main(){vp=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vp;uniform float t;'+NOISE+'void main(){float r=length(vp),a=atan(vp.y,vp.x);float f=fb(vec2(a*3.2,r*2.4-t*.55));float band=smoothstep(1.5,1.85,r)*smoothstep(1.95+f*1.1,1.8,r);float line=smoothstep(.05,0.,abs(r-1.82));vec3 c=mix(vec3(1.,.28,.04),vec3(1.,.72,.3),f);gl_FragColor=vec4(c,(band*f*.55+line*.5)*smoothstep(-.6,.4,vp.y+1.6));}'}));ring.position.set(0,3.2,-1.5);g.add(ring);
 g.add(backdrop(0x7a2c0c,.3,SR+.35,6.5));return {g,tick(){}};}

// 三、克勞德大劍：劍尖朝下浮在符文陣上，階梯式的儀式底座，兩道光環一上一下反向慢轉，一道青綠的光柱
function sceneRite(lite,gt,env,U){const C=0x7fffd0,g=dais(C,env),steel=new THREE.MeshStandardMaterial({color:0x1b212a,roughness:.4,metalness:.85,envMap:env,envMapIntensity:1.2}),lit=new THREE.MeshBasicMaterial({color:C,fog:false});
 for(const [R,h,y] of [[1.9,.22,.16],[1.3,.22,.38],[.75,.26,.62]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(R,R+.08,h,8),steel);m.position.y=y;g.add(m);const e=new THREE.Mesh(new THREE.TorusGeometry(R,.014,5,8),lit);e.rotation.x=Math.PI/2;e.rotation.z=Math.PI/8;e.position.y=y+h/2+.004;g.add(e);}
 const rune=disc(SR-.15,'void main(){float r=length(vp),a=atan(vp.y,vp.x)+t*.12;float k=0.;k+=smoothstep(.03,0.,abs(r-2.45))+smoothstep(.02,0.,abs(r-2.2))+smoothstep(.02,0.,abs(r-2.02));k+=step(2.2,r)*step(r,2.45)*step(.8,fract(a*9.5493))*.8;float b=atan(vp.y,vp.x)-t*.2;k+=step(2.05,r)*step(r,2.17)*step(.5,fract(b*3.8197))*.7;gl_FragColor=vec4(vec3(.5,1.,.82),clamp(k,0.,1.)*.75);}',{t:U.t},true);rune.position.y=.075;g.add(rune);
 const rings=[];for(const [R,y,w,tilt] of [[1.55,2.3,.22,.12],[1.15,5.2,-.3,-.1],[2.05,3.7,.1,.3]].slice(0,lite?2:3)){const pv=new THREE.Group();pv.position.y=y;pv.rotation.x=tilt;const t=new THREE.Mesh(new THREE.TorusGeometry(R,.012,5,96),lit);t.rotation.x=Math.PI/2;pv.add(t);for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.05,.14,.02),lit);const a=i/6*6.283;b.position.set(Math.cos(a)*R,0,Math.sin(a)*R);b.rotation.y=-a;pv.add(b);}g.add(pv);rings.push({pv,w});}
 g.add(shaft(C,.16,.9,1.5,9));
 const n=lite?20:50,pp=new Float32Array(n*3),ph=new Float32Array(n),r=rng(67);for(let i=0;i<n;i++){const a=r()*6.283,R=.6+r()*1.7;pp[i*3]=Math.cos(a)*R;pp[i*3+2]=Math.sin(a)*R;ph[i]=r();}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pp,3));sg.setAttribute('ph',new THREE.BufferAttribute(ph,1));
 const sp=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'attribute float ph;uniform float t;varying float va;void main(){float k=fract(t*(.03+.04*ph)+ph*5.);vec3 p=position;p.y=.2+k*7.;va=sin(k*3.1416);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(2.+2.*ph)*(16./-mv.z);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying float va;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.5,1.,.82,va*.8*smoothstep(.5,.1,d));}'}));sp.frustumCulled=false;g.add(sp);
 g.add(backdrop(0x2f8f78,.24,SR+.35,7.5));return {g,tick(T,calm){for(const q of rings)q.pv.rotation.y=T*q.w*(calm?.3:1);}};}

// 四、《陳七殺》匕首：夜裡，深藍的霧從地面爬起來，一道蛇形的光痕繞著匕首盤旋，地上幾片碎瓦，一束細細的月光
function sceneNight(lite,gt,env,U){const C=0x8fb4ff,g=dais(C,env),r=rng(79);
 const fl=disc(SR-.2,'void main(){float r=length(vp);float f=fb(vp*1.6+vec2(t*.05,-t*.03));gl_FragColor=vec4(vec3(.12,.2,.5)*(.6+f),f*.75*smoothstep(2.5,1.2,r));}',{t:U.t},false);fl.position.y=.08;g.add(fl);
 const fog=fogCards(0x3a58b8,lite?2:4,SR*.9,.13);fog.position.y=.2;g.add(fog);
 const tile=new THREE.MeshStandardMaterial({color:0x151a26,roughness:.8,metalness:.2,side:THREE.DoubleSide,flatShading:true});
 for(let i=0;i<(lite?5:10);i++){const a=r()*6.283,R=.9+r()*1.5,m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.3+r()*.25,6,1,true,0,1.6+r()*.8),tile);m.position.set(Math.cos(a)*R,.1+r()*.06,Math.sin(a)*R);m.rotation.set(Math.PI/2+(r()-.5)*.5,r()*6,(r()-.5)*.6);g.add(m);}
 // 蛇形光痕：繞著匕首往上盤的一條螺旋管，亮的一段沿著管子游過去
 const pts=[];for(let i=0;i<=120;i++){const k=i/120,a=k*6.283*3.2,R=.95-.5*k+.12*Math.sin(k*40.);pts.push(new THREE.Vector3(Math.cos(a)*R,.5+k*4.6,Math.sin(a)*R));}
 const sn=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),lite?120:240,.022,5),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:U.t},vertexShader:'varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vu;uniform float t;void main(){float d=fract(vu.x-t*.09);float head=smoothstep(.0,.02,d)*0.+exp(-d*7.);float sc=.75+.25*step(.5,fract(vu.x*90.));gl_FragColor=vec4(mix(vec3(.3,.9,.7),vec3(.85,1.,.95),exp(-d*40.)),(.07+.93*head)*sc);}'}));g.add(sn);
 const beam=shaft(0xcdd9ff,.22,.12,.75,10);beam.rotation.z=-.22;beam.position.x=-1.1;g.add(beam);
 g.add(backdrop(0x1f3a8c,.3,SR+.35,6.5));return {g,tick(T){fog.userData.mat.uniforms.t.value=T;sn.rotation.y=T*.15;}};}

export function buildRealm({lite=false,env=null,loader=null,qs=null}={}){const useA=loader&&!(qs&&qs.get('stageglb')==='0');
 const G=new THREE.Group(),gt=glowTexture(),r=rng(5),R=REALM;
 const steel=new THREE.MeshStandardMaterial({color:0x1a1f28,roughness:.42,metalness:.85,envMap:env,envMapIntensity:1.2}),edge=new THREE.MeshBasicMaterial({color:0x7fd6ff,fog:false}),dark=new THREE.MeshStandardMaterial({color:0x0d1016,roughness:.8,metalness:.3});
 // 入口牌樓：兩把插在地上的巨劍當門柱，中間掛「劍境」名牌
 const gate=new THREE.Group(),gx=SPOTS.gate.x,gz=SPOTS.gate.z;gate.position.set(gx,H(gx,gz),gz);
 for(const s of [-1,1]){const z=s*3.3,y0=H(gx,gz+z)-gate.position.y;const bl=new THREE.Mesh(new THREE.BoxGeometry(.22,10,1.05),steel);bl.position.set(0,y0+4.6,z);gate.add(bl);const tip=new THREE.Mesh(new THREE.ConeGeometry(.74,1.6,4),steel);tip.scale.set(.21,1,1);tip.rotation.y=Math.PI/4;tip.position.set(0,y0+10.4,z);gate.add(tip);
  const gd=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,2.1),steel);gd.position.set(0,y0+7.9,z);gate.add(gd);for(const q of [-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.03,9.4,.05),edge);e.position.set(q*.125,y0+4.8,z);gate.add(e);}}
 // 招牌：毛筆筆畫的「劍境」浮在兩根門柱之間（不要方框、不要橫匾，里子 12/25）。正反各一份，從劍境裡面往外看也是正的
 const bs=brushSign(gt);bs.g.rotation.y=Math.PI/2;bs.g.rotation.x=0;bs.g.position.set(.2,6.9,0);gate.add(bs.g);const bs2=bs.g.clone();bs2.rotation.y=-Math.PI/2;bs2.position.x=-.2;gate.add(bs2);
 for(const q of [1,-1]){const en=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.34),new THREE.MeshBasicMaterial({map:engTexture('SWORD REALM'),transparent:true,depthWrite:false,fog:false}));en.rotation.y=q*Math.PI/2;en.position.set(q*.2,5.05,0);gate.add(en);}
 const hit=new THREE.Mesh(new THREE.BoxGeometry(1.2,8.4,7),new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}));hit.position.y=4.4;hit.userData.id='realm';gate.add(hit);G.add(gate);
 // 步道兩側的劍陣：一把把插在地上的小劍，劍脊發光，從牌樓一路排到谷地裡，再沿谷地邊緣圍一圈
 const marks=[];for(let x=gx-2.5;x>R.x+R.rx-5;x-=2.7)for(const s of [-1,1])marks.push([x,gz+s*2.4,0]);
 const n2=lite?26:44;for(let i=0;i<n2;i++){const a=i/n2*6.2832;if(Math.abs(a-0)<.28||Math.abs(a-6.2832)<.28)continue;marks.push([R.x+Math.cos(a)*(R.rx-2.2),R.z+Math.sin(a)*(R.rz-2.2),1]);}
 for(let i=marks.length-1;i>=0;i--)for(const k of ['ichor','ember','rite','night'])if(Math.hypot(marks[i][0]-SPOTS[k].x,marks[i][1]-SPOTS[k].z)<SR+1){marks.splice(i,1);break;}   /* 情境裡面不插小劍 */
 const bg=new THREE.BoxGeometry(.16,1,.03),eg=new THREE.BoxGeometry(.035,1,.045),im=new THREE.InstancedMesh(bg,steel,marks.length),ie=new THREE.InstancedMesh(eg,edge,marks.length),o=new THREE.Object3D();
 marks.forEach(([x,z,k],i)=>{const h=k?1.5+r()*1.3:1.25+.3*r();o.position.set(x,H(x,z)+h*.42,z);o.rotation.set(0,k?Math.atan2(x-R.x,z-R.z):Math.PI/2,(r()-.5)*.16);o.scale.set(k?1.5:1,h,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);ie.setMatrixAt(i,o.matrix);});G.add(im,ie);
 // 三座舞台
 const stages=[];for(const [k,f] of [['A',stageA],['B',stageB],['C',stageC]]){const s=k==='A'&&useA?stageAglb(lite,gt,env,loader,qs||new URLSearchParams('')):f(lite,gt,env),p=SPOTS[k],y=Math.max(H(p.x,p.z),H(p.x+2,p.z),H(p.x-2,p.z),H(p.x,p.z+2),H(p.x,p.z-2))+.05;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(1.95,2.05,.5,k==='A'?6:32),dark);base.position.y=-.25;s.g.add(base);const br=new THREE.Mesh(new THREE.TorusGeometry(1.97,.012,5,k==='A'?6:64),new THREE.MeshBasicMaterial({color:k==='A'?0x8fdcff:k==='B'?0xffa860:0xb9a6ff,fog:false}));br.rotation.x=Math.PI/2;br.rotation.z=Math.PI/6;br.position.y=.005;s.g.add(br);
  s.g.scale.setScalar(STAGE_S);s.g.position.set(p.x,y,p.z);s.g.rotation.y=p.ry;G.add(s.g);s.y=y;s.key=k;stages.push(s);}
 // 兵器區：四支兵器各一個情境，沿著谷地西緣排成一道弧，走過去像經過四個小故事。每個情境朝谷地中間
 const U={t:{value:0}},scenes=[],lights=[];
 for(const [k,f,kc,rc] of [['night',sceneNight,0xdfe6ff,0x6f8cff],['rite',sceneRite,0xf2fff8,0x5fffc8],['ember',sceneEmber,0xffe2c4,0xff7a2a],['ichor',sceneIchor,0xeaf1ff,0x9fb4d8]]){const p=SPOTS[k],ry=Math.atan2(R.x-2-p.x,R.z-p.z),sc=f(lite,gt,env,U);
  let y=-9;for(const [dx,dz] of [[0,0],[SR,0],[-SR,0],[0,SR],[0,-SR]])y=Math.max(y,H(p.x+dx,p.z+dz));y+=.12;sc.g.position.set(p.x,y,p.z);sc.g.rotation.y=ry;G.add(sc.g);sc.y=y;sc.key=k;scenes.push(sc);p.y=y;p.ry=ry;
  // 面光和輪廓光的位置（main.js 借現成的燈來用，這裡不加燈）
  const fx=Math.sin(ry),fz=Math.cos(ry);lights.push({key:1,p:[p.x+fx*4.4-fz*1.6,y+4.4,p.z+fz*4.4+fx*1.6],c:kc,i:{rite:22,ember:14,ichor:14,night:30}[k],d:17});lights.push({key:0,p:[p.x-fx*2.4+fz*1.5,y+5.6,p.z-fz*2.4-fx*1.5],c:rc,i:34,d:12});}
 // 三座舞台的大劍也各一盞正面光（從步道那側斜上方打過來）。目標比借得到的燈多，main.js 會照人站的位置把燈分給最近的幾個
 for(const st of stages){const p=SPOTS[st.key],fx=Math.sin(p.ry),fz=Math.cos(p.ry);lights.push({key:1,stage:st.key,p:[p.x+fx*5.6-fz*2.2,st.y+5.8,p.z+fz*5.6+fx*2.2],c:{A:0xdff2ff,B:0xffe9d2,C:0xece4ff}[st.key],i:26,d:20});}
 lights.sort((a,b)=>b.key-a.key);
 let T0=-1;
 return {group:G,hit,stages,scenes,lights,
  // 每座舞台各自的秒數：播完停在最後的樣子，隔一陣子重播；B 的閃電播完後循環 1.4–7 秒那一段
  tick(T,calm){U.t.value=T;bs.tick(T);for(const q of scenes)q.tick(T,calm);if(T0<0)T0=T;const e=T-T0;for(const s of stages){let t;if(s.loop){t=e<s.len?e:s.loop[0]+((e-s.len)%(s.loop[1]-s.loop[0]));}else{const c=e%(s.len+11);t=Math.min(s.len,c);}s.tick(t,T,calm);}}};}
