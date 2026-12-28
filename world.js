import * as THREE from 'three';
// ---------- helpers ----------
export const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hash=(i,j)=>{let h=Math.imul(i,374761393)^Math.imul(j,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;};
export function vnoise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return hash(i,j)*(1-u)*(1-v)+hash(i+1,j)*u*(1-v)+hash(i,j+1)*(1-u)*v+hash(i+1,j+1)*u*v;}
export function fbm(x,z,o=4){let a=.5,s=0,f=1;for(let k=0;k<o;k++){s+=a*vnoise(x*f,z*f);f*=2;a*=.5;}return s;}
export const LIXI={x:6.6,z:-17.5};
export const SPRING={x:-4.5,z:4}, POUCH=new THREE.Vector3(-4.5,3.3,4), PALACE_Z=-40, POND={x:10,z:-1};
// ---------- 劍境（12/25 里子：洞府不夠大可以把腹地再擴大） ----------
// 西側山壁外面另外挖出來的一塊谷地，用一條步道從滑索塔和裂脊之間穿過山壁接到原本的谷地。
// realmD 回傳「離劍境範圍邊緣幾公尺」：負的在裡面，正的在外面。範圍＝一個橢圓谷地加一條步道。
/* 外府（里子 12/27）：劍境、大型道具、煉器坊搬到洞府外的新世界。整區照原來的相對位置平移 OX 公尺，內外用 x 分辨 */
export const OX=800;export const worldAt=x=>x>OX/2?'out':'in';
/* 禁制門：x、z 是門的位置，to 是從另一邊穿過來時站的位置和面向 */
export const GATES={in:{x:-18.4,z:-2.6,ry:Math.PI/2,to:{x:-13.8,z:-2.9,yaw:-Math.PI/2}},out:{x:OX,z:-18.6,ry:0,to:{x:OX,z:-13.6,yaw:Math.PI}}};
/* 出生點（里子 12/28：破禁制後先到外府草原）：站在禁制門前，正面對著霜龍，冰龍王座在左、信標塔在右，三樣不重疊。
   back：破禁時鏡頭從後面幾公尺滑到定點。in 是以前的洞府出生點，網址加 ?at=in 才用（測試、錄影要從洞府開始時） */
export const SPAWN={out:{x:OX+4,z:-10,yaw:Math.PI+.136,pitch:.07,back:5.5},in:{x:0,z:17,yaw:0,pitch:.1,back:8}};
export const REALM={x:OX-48,z:-3,rx:21,rz:17,gate:[OX-16.5,-2.4],hw:3.2};
export function realmD(x,z){const R=REALM,e=(Math.hypot((x-R.x)/R.rx,(z-R.z)/R.rz)-1)*R.rz;const x0=R.x+R.rx-3,x1=R.gate[0],cx=Math.max(x0,Math.min(x1,x)),c=Math.hypot(x-cx,z-R.gate[1])-R.hw;return Math.min(e,c);}
// ---------- terrain ----------
/* 里子 12/26：「有些管子穿過山壁了 把山壁讓開」→ 鋰烯殿兩側（z -34…-43）的山壁往外退到 |x| 33.5 以外（殿體最外側的管子到 32.6），管子和山壁之間留 1 m 左右 */
export const corridor=(x,z)=>{const hw=7+Math.max(0,-z-16)*.7,c=(1-sm(hw-3,hw+3,Math.abs(x)))*sm(-7,-13,z),nt=(1-sm(33.5,37.5,Math.abs(x)))*sm(-31,-34.5,z)*(1-sm(-43,-46,z));return Math.max(c,nt);};
export function H(x,z){if(x>OX/2)return HO(x-OX,z);
 const d=Math.hypot(x/23,(z-2)/21),n=fbm(x*.08,z*.08);
 let hv=.35*(fbm(x*.15,z*.15)-.5)+24*sm(.8,1.12,d)*(.7+.6*n);
 hv-=.3*(1-sm(2.5,4,Math.hypot(x-SPRING.x,z-SPRING.z)));
 hv-=.55*(1-sm(3.5,5.6,Math.hypot(x-POND.x,z-POND.z)));
 const c=corridor(x,z),wl=-.5+.9*fbm(x*.12,z*.12,5)+.35*Math.abs(vnoise(x*.4,z*.4)-.5);
 const h0=hv*(1-c)+wl*c,pk=1-sm(6.5,10,Math.hypot(x-LIXI.x,z-LIXI.z));const hm=h0>wl?h0+(wl-h0)*pk:h0;
 return hm;}
// ---------- 外府的地形（座標是外府自己的：草地中心 0,0；劍境在西邊 -48,-3） ----------
export const trailDist=(TR,x,z)=>{let m=1e9;for(const T of TR)for(let i=0;i<T.length-1;i++){const ax=T[i][0],az=T[i][1],bx=T[i+1][0]-ax,bz=T[i+1][1]-az,t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz))),d=Math.hypot(x-ax-bx*t,z-az-bz*t);if(d<m)m=d;}return m;};
const ringPts=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI*2-Math.PI/2;ringPts.push([Math.cos(a)*10.5,6+Math.sin(a)*10.5]);}
export const TRAILS_OUT=[
 [[0,-16.5],[0,-4.5]],                                     // 禁制門 → 草地
 ringPts,                                                  // 繞信標塔一圈，展品圍在外面
 [[8.6,0],[10.6,-1.4],[12.47,-2.08]],                      // → 煉器坊門口
 [[-6,-2.6],[-17,-2.6],[-27,-2.6]],                        // → 劍境牌樓
 [[1.2,-15.8],[4,-10],[4.6,-3.4]],                         // 禁制門 → 出生點 → 環形步道
 [[7.4,13.4],[8,16.6]]];                                   // → 霜龍面前
/* 引路箭頭走的路，全部從出生點往外；最後一條在洞府，從禁制門通到鋰烯殿 */
export const WAYS=[
 ...[[[4,-10],[4.6,-3.4],[8.5,-.2],[10.5,6],[8.5,12.2],[8,16.6]],                    // 出生點 → 霜龍、王座
  [[4,-10],[1.2,-15.6]],                                                            // 出生點 → 禁制門（回洞府）
  [[4,-10],[0,-4.8],[-6,-2.6],[-17,-2.6],[-27,-2.6]],                               // 出生點 → 第九汲站、劍境
  [[8.6,0],[10.6,-1.4],[12.47,-2.08]]].map(L=>L.map(p=>[p[0]+OX,p[1]])),            // → 煉器坊
 [[-13.8,-2.9],[-9.5,-3],[-6.8,1],[-3.5,2.5],[.3,1],[.5,-4],[2.7,-9],[2.7,-13],[0,-17],[0,-24.5]]];
/* 離「平地範圍」邊緣幾公尺：負的在裡面。平地＝草地橢圓＋過渡岩坡＋劍境 */
const passD=(x,z)=>Math.hypot(x-Math.max(-34,Math.min(-14,x)),z+2.4)-8;
export const outD=(x,z)=>Math.min((Math.hypot(x/27,(z-4.5)/24)-1)*24,passD(x,z),realmD(x+OX,z));
/* 0＝草地，1＝岩石荒地；中間用雜訊咬出不規則的邊 */
export const rockK=(x,z)=>sm(-15,-29,x+7*(fbm(x*.11+3,z*.11,3)-.45));
/* 劍境裡要保持平的地方（舞台、展台、取劍點）：[x,z,半徑] */
const PADS=[[-37,5.6,5.2],[-45.5,-11.4,5.2],[-54,5.6,5.2],[-60,-12,3.6],[-64,-6,3.6],[-65,.5,3.6],[-61.5,6.5,3.6],[-56,-3,4.2],[-60,2,1.5]];
/* 洞府那座山的外側：禁制門後面一整面一層一層往後退的岩壁（Mac 12/27）。門前後各 4 公尺保持平整，門框才接得上 */
export const cliffK=(x,z)=>z>-18.5?0:1-sm(25,36,Math.abs(x+1));
function cliff(x,z){const ax=Math.abs(x+1);if(z>-18.5||ax>36)return 0;const t=-19.9-3.4*fbm(x*.13+7,3.3,3)*sm(3.5,9,Math.abs(x))-10*sm(14,36,ax)-z;if(t<-1.5)return 0;let h=0;for(let i=0;i<6;i++){const o=i*2.1+1.5*(vnoise(x*.3+i*9.1,i*3.7)-.5)*(i?1:sm(3,7,Math.abs(x)));let c=(i?5.6:6.4)*(.75+.5*vnoise(x*.09+i*5.3,i*7.1));if(!i)c+=Math.max(0,7.6-c)*(1-sm(4.5,8,Math.abs(x)));/* 門正後方這一層至少 7.6 公尺，蓋過石拱（頂約 6.3） */h+=c*sm(o,o+1,t);}return h*(1-sm(20,36,ax));}
const terr=(h,s)=>{const q=h/s,f=Math.floor(q);return (f+sm(.5,1,q-f))*s;};
export function HO(x,z){const n=fbm(x*.08,z*.08),D=outD(x,z),rk=rockK(x,z),rg=1-Math.abs(2*fbm(x*.16+11,z*.16,3)-.9);
 let h=.45*(fbm(x*.12,z*.12)-.5)+1.1*Math.exp(-(((x+24)/6)**2))*sm(3,-3,passD(x,z)-2);          // 過渡帶微微隆起
 /* 荒地：沙丘和岩脊的起伏，舞台、展台和步道附近是平的 */
 if(rk>0){let k=rk*sm(1.5,4.5,trailDist(TRAILS_OUT,x,z));for(const p of PADS)k*=sm(p[2],p[2]+3,Math.hypot(x-p[0],z-p[1]));if(k>0)h+=k*(2.1*(fbm(x*.14+4,z*.14,3)-.42)+.55*Math.pow(1-Math.abs(2*vnoise(x*.32+1,z*.32)-1),3));}
 /* 邊緣：草地是緩丘；荒地是高低不一、分層的斷崖，有缺口看得到遠處的石柱 */
 const a=Math.atan2(z+3,x+48),v=.3+1.45*fbm(Math.cos(a)*1.9+5,Math.sin(a)*1.9+5,3);
 let e=sm(-.5,8,D)*((2.6+3.2*n)*(1-rk)+(6+6*n+2.5*rg)*v*rk);e+=sm(9,46,D)*(9+20*fbm(x*.03+2,z*.03,3))*(1-.55*rk);
 if(rk>0&&D>0)e+=(terr(e,3.1)-e)*.8*rk;h+=e;
 const w=(1-sm(.62,1,Math.hypot((x-39)/24,(z+3)/27)))*sm(18.5,27,x);h+=17*w*(.85+.3*n);                             // 煉器坊背後的山
 return Math.max(h,cliff(x,z));}
/* 步道（里子 12/26：「可以直接清」→ 沿出生點往鋰烯殿、劍境、煉器坊、谷地滑索站的路線把草清掉，做成真的步道）。
   四條線都從龍椅前面的岔口出發，繞開會擋人的法寶（霜龍、仿星器、滑索台、龍椅）。步道上不長草、不長晶花、不放石頭；地面換成踩實的土色，再鋪一排不規則的石板。 */
export const TRAILS=[
 [[0,16.5],[-.6,13],[0,9],[.5,-4],[2.7,-9],[2.7,-13],[0,-17],[0,-24.5]],          // 出生點 → 鋰烯殿
 [[-.5,8.5],[-6.5,6.5],[-6.8,1],[-9.5,-3],[-13,-3.4],[-17.4,-2.6]],     // → 禁制門（經過滑索台的階梯口）
 [[0,10.5],[4,10.2],[8.5,13],[11.56,12.27]]];                                    // → 谷地滑索站
export const trailD=(x,z)=>{let m=1e9;for(const T of TRAILS)for(let i=0;i<T.length-1;i++){const ax=T[i][0],az=T[i][1],bx=T[i+1][0]-ax,bz=T[i+1][1]-az,t=Math.max(0,Math.min(1,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz))),d=Math.hypot(x-ax-bx*t,z-az-bz*t);if(d<m)m=d;}return m;};
export const trail=(x,z)=>1-sm(1.0,2.1,trailD(x,z));
/* 南側山壁（出生點背後）沒有燈照得到，升空轉身會看到一片純黑（Mac 12/27）。在材質裡補一點冷色的面光，從鋰烯殿那側斜上方來，照出山壁的起伏和岩層；只作用在 z 10 以南，不加燈 */
const southFill=mt=>{mt.customProgramCacheKey=()=>'southfill';mt.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vSf,vSn;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSf=(modelMatrix*vec4(position,1.)).xyz;vSn=normal;');
 sh.fragmentShader='varying vec3 vSf,vSn;float sfh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float sfn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(sfh(i),sfh(i+vec2(1,0)),f.x),mix(sfh(i+vec2(0,1)),sfh(i+vec2(1,1)),f.x),f.y);}float sfr(vec2 q){return .34*abs(2.*sfn(q*.55)-1.)+.30*abs(2.*sfn(q*1.6+3.)-1.)+.22*abs(2.*sfn(q*4.3+9.)-1.)+.14*sfn(q*11.);}\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float sw=smoothstep(10.,19.,vSf.z)*smoothstep(1.,5.,vSf.y);if(sw>0.){float k=max(dot(normalize(vSn),vec3(-.45,.42,-.79)),0.);vec2 q=vec2(vSf.x*.8+vSf.z*.45,vSf.y*1.15);float sd=clamp(.42+(sfr(q)-sfr(q+vec2(.10,.15)))*3.6,0.,1.),st=smoothstep(.25,.6,abs(fract(vSf.y*.32+sfn(q*.35)*1.6)-.5)*2.);totalEmissiveRadiance+=vec3(.36,.45,.72)*sw*(.016+.075*k*k)*(.38+1.05*sd)*(.6+.4*st)*(.8+.5*smoothstep(4.,20.,vSf.y));}}');};return mt;};
export function buildTerrain(){
 const S=150,N=170,g=new THREE.PlaneGeometry(S,S,N,N);g.rotateX(-Math.PI/2);g.translate(0,0,-25);
 const p=g.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);
  const d=Math.hypot(x/23,(z-2)/21),cc=corridor(x,z),n=fbm(x*.3,z*.3);
  const slope=Math.abs(H(x+.8,z)-H(x-.8,z))+Math.abs(H(x,z+.8)-H(x,z-.8));
  const grass=new THREE.Color().setRGB(.018+.02*n,.06+.045*n,.05+.03*n);
  const rock=new THREE.Color().setRGB(.035+.02*n,.04+.022*n,.058+.03*n);
  const rustN=sm(.52,.7,fbm(x*.21+9.,z*.21,3));const waste=new THREE.Color().setRGB(.028+.02*n+.13*rustN,.026+.018*n+.045*rustN,.028+.016*n+.012*rustN);
  c.copy(grass).lerp(rock,Math.max(sm(.75,.95,d),sm(.5,1.6,slope)));c.lerp(waste,cc);
  {const tk=trail(x,z);if(tk>0){const m=fbm(x*1.1+4,z*1.1,3);c.lerp(new THREE.Color().setRGB(.24+.08*m,.225+.075*m,.195+.065*m),tk*.85*(1-cc*.7));}}   /* 步道：踩實的土，比草地亮一點、灰一點，邊緣是漸層 */
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
 return new THREE.Mesh(g,southFill(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0})));}
// ---------- env map (for mirror metal) ----------
export function buildEnv(renderer){
 const s=new THREE.Scene();
 const dome=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y;vec3 low=vec3(.16,.11,.09),mid=vec3(.07,.09,.14),hi=vec3(.03,.05,.12);vec3 c=mix(low,mid,smoothstep(-.3,.2,h));c=mix(c,hi,smoothstep(.2,.9,h));gl_FragColor=vec4(c,1.);}'}));
 s.add(dome);
 const panel=(col,w,h,pos,int=1)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(int),side:2}));m.position.set(...pos);m.lookAt(0,0,0);s.add(m);};
 panel(0x6fb4ff,30,6,[-30,16,10],2.6);panel(0xa070ff,26,6,[30,12,-4],2.6);panel(0xffffff,40,3,[0,38,0],3);panel(0xff8a4a,40,5,[0,2,-44],1.6);panel(0x88ccff,12,20,[20,10,30],1.8);
 const pm=new THREE.PMREMGenerator(renderer);const t=pm.fromScene(s,.02).texture;pm.dispose();return t;}
// sky dome (clouds + lightning)
export function buildSky(){
 const u={t:{value:0},flash:{value:0},glow:{value:new THREE.Vector3()},bolt:{value:0}};   // glow、bolt：洞府燈陣當下的顏色和雷擊強度，雲底會被染色
 const m=new THREE.Mesh(new THREE.SphereGeometry(180,24,16),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float t,flash,bolt;uniform vec3 glow;
 float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q*=2.03;a*=.5;}return s;}
 void main(){vec3 d=normalize(p);float y=d.y;vec3 base=mix(vec3(.10,.07,.07),vec3(.02,.03,.07),smoothstep(-.05,.6,y));
  vec2 q=d.xz/(max(y,.05)+.35)*1.3+vec2(t*.01,0.);float c=fb(q*2.);
  /* 里子 12/26：「這些雲破掉了沒有連貫」。地平線附近和以下，雲的取樣座標不再隨高度變，會被拉成一條條直紋。
     雲只畫在地平線以上：仰角約 17° 往下淡出，到地平線剩 0；以下只有底色漸層，被燈染色的部分也改成均勻的霧 */
  float cw=smoothstep(.02,.30,y);c=mix(.42,c,cw);base=mix(base,vec3(.015,.02,.04),smoothstep(.35,.75,c)*.8*cw);
  base+=vec3(.25,.32,.55)*flash*(.4+c);float low=1.-smoothstep(.0,.75,y);base+=glow*(.1+.55*c)*(.35+.65*low);base+=vec3(.55,.6,1.)*bolt*(.12+.5*c)*(.4+.6*low);gl_FragColor=vec4(base,1.);}`}));
 return {mesh:m,u};}
// ---------- particles ----------
export function makePoints(n,spread,color,size,yRange){
 const g=new THREE.BufferGeometry(),a=new Float32Array(n*3),r=rng(n*7+1);
 for(let i=0;i<n;i++){a[i*3]=(r()-.5)*spread[0];a[i*3+1]=yRange[0]+r()*(yRange[1]-yRange[0]);a[i*3+2]=(r()-.5)*spread[1];}
 g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const m=new THREE.PointsMaterial({color,size,sizeAttenuation:true,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,map:dot()});
 const pts=new THREE.Points(g,m);pts.userData={base:a.slice(),yRange,spread};return pts;}
let _dot;function dot(){if(_dot)return _dot;const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return _dot=new THREE.CanvasTexture(c);}
export function animatePoints(p,t,speed=.3,sway=.6){const a=p.geometry.attributes.position,b=p.userData.base,[y0,y1]=p.userData.yRange;
 for(let i=0;i<a.count;i++){const k=i*3;let y=b[k+1]+((t*speed+i*.37)%1)*(y1-y0)*.6;y=y0+((y-y0)%(y1-y0));a.array[k]=b[k]+Math.sin(t*.5+i)*sway;a.array[k+1]=y;a.array[k+2]=b[k+2]+Math.cos(t*.43+i*1.3)*sway;}a.needsUpdate=true;}
// ---------- flora ----------
export function buildFlora(){
 const grp=new THREE.Group(),r=rng(42);
 // grass blades
 const bl=new THREE.BufferGeometry();bl.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.06,0,0,.06,0,0,0,.55,0, 0,0,-.06,0,0,.06,0,.55,0]),3));bl.computeVertexNormals();
 const GN=7000,gm=new THREE.InstancedMesh(bl,new THREE.MeshStandardMaterial({color:0xffffff,side:2,roughness:.9}),GN),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),cc=new THREE.Color();
 let k=0;while(k<GN){const x=(r()-.5)*44,z=(r()-.5)*40+2;const d=Math.hypot(x/23,(z-2)/21);if(d>.78||corridor(x,z)>.05||Math.hypot(x-SPRING.x,z-SPRING.z)<3.1||Math.hypot(x-POND.x,z-POND.z)<4.5||trailD(x,z)<1.35)continue;
  p.set(x,H(x,z),z);e.set((r()-.5)*.3,r()*6.28,(r()-.5)*.3);q.setFromEuler(e);const sc=.6+r()*1.1;s.set(sc,sc*(.8+r()*.8),sc);m.compose(p,q,s);gm.setMatrixAt(k,m);
  cc.setHSL(.43+r()*.09,.45,.05+r()*.075);gm.setColorAt(k,cc);k++;}
 // 生物走過的地方草會倒：每幀由 main 更新 tr（x、z、半徑），半徑內的草葉壓到兩成高
 const tr={value:[new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,0)]};grp.userData.trample=tr;
 gm.material.onBeforeCompile=sh=>{sh.uniforms.uTr=tr;sh.vertexShader='uniform vec3 uTr[2];\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec2 ip=instanceMatrix[3].xz;float fl=0.;for(int i=0;i<2;i++){if(uTr[i].z>0.)fl=max(fl,1.-smoothstep(uTr[i].z*.55,uTr[i].z,distance(ip,uTr[i].xy)));}transformed.y*=mix(1.,.2,fl);}');};
 grp.add(gm);
 // glow flowers: stalk + bloom
 const FN=420,bloom=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.075,0),new THREE.MeshBasicMaterial({color:0xffffff}),FN),stalk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.015,.025,1,5),new THREE.MeshStandardMaterial({color:0x1d5a4a}),FN);
 k=0;const pal=[0x5fb4ff,0xa070ff,0x7ee0ff,0xc08cff];const beds=[];
 while(k<FN){const x=(r()-.5)*40,z=(r()-.5)*36+3;const d=Math.hypot(x/23,(z-2)/21);if(d>.75||corridor(x,z)>.05||Math.hypot(x-SPRING.x,z-SPRING.z)<3.4||Math.hypot(x-POND.x,z-POND.z)<4.8||trailD(x,z)<1.5)continue;
  // cluster into beds (靈田)
  if(vnoise(x*.25,z*.25)<.5)continue;
  const h=.35+r()*.6;p.set(x,H(x,z)+h/2,z);q.identity();s.set(1,h,1);m.compose(p,q,s);stalk.setMatrixAt(k,m);
  p.set(x,H(x,z)+h+.05,z);e.set(0,r()*3,0);q.setFromEuler(e);const bs=.6+r()*.7;s.set(bs,bs*1.3,bs);m.compose(p,q,s);bloom.setMatrixAt(k,m);cc.set(pal[k%4]).multiplyScalar(1.1);bloom.setColorAt(k,cc);beds.push(x,H(x,z)+h+.1,z);k++;}
 grp.add(stalk,bloom);
 // flower halos as points
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(beds),3));
 const halo=new THREE.Points(hg,new THREE.PointsMaterial({color:0x7aa8ff,size:.55,sizeAttenuation:true,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,map:dot()}));grp.add(halo);
 // rocks
 const rg=new THREE.IcosahedronGeometry(.6,2);{const a=rg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),d=1+.38*(fbm(x*2.3+3,y*2.3+z*2.1,3)-.5)+.2*(vnoise(x*6,z*6+y*5)-.5);a.setXYZ(i,x*d,y*d*.8,z*d);}rg.computeVertexNormals();}
 const rk=new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({color:0x14171d,roughness:.92}),70);
 k=0;while(k<70){const x=(r()-.5)*44,z=(r()-.5)*40+2;const d=Math.hypot(x/23,(z-2)/21);if(d>.8||corridor(x,z)>.05||Math.hypot(x-SPRING.x,z-SPRING.z)<4||Math.hypot(x-POND.x,z-POND.z)<4||trailD(x,z)<2.2)continue;
  p.set(x,H(x,z)+.1,z);e.set(r(),r()*6,r());q.setFromEuler(e);const sc=.4+r()*1.3;s.set(sc*1.3,sc*.8,sc);m.compose(p,q,s);rk.setMatrixAt(k,m);k++;}
 grp.add(rk);
 // 步道的石板：沿每條線每 0.9 m 一塊，左右錯開，大小、方向不一；不發光，顏色比土深一點（不搶戲）
 {const sg=new THREE.CylinderGeometry(.44,.5,.07,7);{const a=sg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),d=1+.3*(vnoise(x*5+1,z*5)-.5);a.setX(i,x*d);a.setZ(i,z*d);}sg.computeVertexNormals();}
  const L=[],rs=rng(77);for(const T of TRAILS){let carry=0,side=1;for(let i=0;i<T.length-1;i++){const ax=T[i][0],az=T[i][1],bx=T[i+1][0]-ax,bz=T[i+1][1]-az,len=Math.hypot(bx,bz);for(let d=carry;d<len;d+=.9){const u=d/len,o=side*(.12+rs()*.3);side=-side;L.push([ax+bx*u-bz/len*o,az+bz*u+bx/len*o,rs()*6.28,.62+rs()*.5]);}carry=(carry-len)%.9;if(carry<0)carry+=.9;}}
  const st=new THREE.InstancedMesh(sg,new THREE.MeshStandardMaterial({color:0x7c8894,roughness:.95,metalness:0,emissive:0x6f8296,emissiveIntensity:.3}),L.length);L.forEach((v,i)=>{p.set(v[0],H(v[0],v[1])+.015,v[1]);e.set(0,v[2],0);q.setFromEuler(e);s.set(v[3],1,v[3]*(.75+((i*7)%5)*.08));m.compose(p,q,s);st.setMatrixAt(i,m);});st.name='trailStones';grp.add(st);}
 grp.userData.halo=halo;grp.userData.bloom=bloom;return grp;}
// ancient tree
export function buildTree(pos){
 const g=new THREE.Group(),r=rng(7);const bark=new THREE.MeshStandardMaterial({color:0x0e0c0b,roughness:1});
 function tube(pts,r0,r1){const c=new THREE.CatmullRomCurve3(pts);const segs=40,rad=8,geo=new THREE.BufferGeometry(),P=[],I=[];const fr=c.computeFrenetFrames(segs,false);
  for(let i=0;i<=segs;i++){const t=i/segs,pt=c.getPoint(t),rr=r0+(r1-r0)*t;for(let j=0;j<=rad;j++){const a=j/rad*6.2832,n=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));P.push(pt.x+n.x*rr,pt.y+n.y*rr,pt.z+n.z*rr);}}
  for(let i=0;i<segs;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1);}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setIndex(I);geo.computeVertexNormals();return new THREE.Mesh(geo,bark);}
 g.add(tube([new THREE.Vector3(0,-.3,0),new THREE.Vector3(.4,2,.2),new THREE.Vector3(-.3,4.5,0),new THREE.Vector3(.2,7,.3)],1.3,.55));
 const tips=[];
 for(let i=0;i<7;i++){const a=i/7*6.28+r(),L=5+r()*4,y0=4+r()*3;const pts=[new THREE.Vector3(0,y0-1,0),new THREE.Vector3(Math.cos(a)*L*.4,y0+1+r(),Math.sin(a)*L*.4),new THREE.Vector3(Math.cos(a)*L*.8,y0+2.5+r()*2,Math.sin(a)*L*.8),new THREE.Vector3(Math.cos(a)*L,y0+3+r()*2,Math.sin(a)*L)];
  g.add(tube(pts,.45,.08));tips.push(pts[3],pts[2]);}
 const leaves=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x0d3a36,emissive:0x04141c,roughness:.85,flatShading:true}),260),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),cc=new THREE.Color();
 for(let i=0;i<260;i++){const t=tips[Math.floor(r()*tips.length)];p.set(t.x+(r()-.5)*3.5,t.y+(r()-.3)*2.2,t.z+(r()-.5)*3.5);e.set(r()*3,r()*3,r()*3);q.setFromEuler(e);const sc=.7+r()*.9;s.set(sc*1.4,sc*.7,sc*1.4);m.compose(p,q,s);leaves.setMatrixAt(i,m);cc.setHSL(.47+r()*.14,.5,.07+r()*.07);leaves.setColorAt(i,cc);}
 g.add(leaves);
 // glowing hanging vines
 const vm=new THREE.LineBasicMaterial({color:0x7ab8ff,transparent:true,opacity:.55});
 for(let i=0;i<36;i++){const t=tips[Math.floor(r()*tips.length)];const x=t.x+(r()-.5)*3,z=t.z+(r()-.5)*3,y=t.y;const gg=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,y,z),new THREE.Vector3(x+.1,y-1.5-r()*2.5,z)]);g.add(new THREE.Line(gg,vm));}
 g.position.copy(pos);g.position.y=H(pos.x,pos.z);g.userData.tips=tips;return g;}
export function talismanTexture(){const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#e9dcb4');g.addColorStop(1,'#cdbb86');x.fillStyle=g;x.fillRect(0,0,256,512);
 x.strokeStyle='#8a2a1f';x.lineWidth=6;x.strokeRect(14,14,228,484);x.lineWidth=3;x.strokeRect(26,26,204,460);
 x.fillStyle='#7a1f16';x.font='600 64px GenWan,serif';x.textAlign='center';['傳','音','符'].forEach((t,i)=>x.fillText(t,128,130+i*84));
 x.lineWidth=4;x.beginPath();x.arc(128,410,44,0,6.3);x.stroke();x.beginPath();x.moveTo(84,410);x.lineTo(172,410);x.moveTo(128,366);x.lineTo(128,454);x.stroke();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
// ---------- water ----------
export function waterMaterial(c1,c2){const u={t:{value:0}};const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float t;void main(){vec2 c=v-.5;float d=length(c)*2.;float r=sin(d*28.-t*2.2)*.5+.5;float r2=sin(d*47.+t*1.7)*.5+.5;
 vec3 col=mix(vec3(${c1}),vec3(${c2}),r*.6+r2*.3);float a=smoothstep(1.,.85,d)*(.55+.35*r);col+=vec3(.5,.7,1.)*pow(r,6.)*.5;gl_FragColor=vec4(col,a);}`});return{m,u};}
// 滑索：出發塔（高）→ 鋼索 → 接收塔（低）。A、B 是兩座塔的地面位置，hA、hB 是平台高度。之後「坐滑索」沿 userData.curve 走
export function buildZipline(A,B,hA=8,hB=3){const g=new THREE.Group(),met=new THREE.MeshStandardMaterial({color:0x2b3139,metalness:.85,roughness:.4}),dk=new THREE.MeshStandardMaterial({color:0x11141a,metalness:.7,roughness:.55}),lit=new THREE.MeshBasicMaterial({color:0x5ff0dc,fog:false}),amber=new THREE.MeshBasicMaterial({color:0xffb050,fog:false});
 const box=(p,x,y,z,sx,sy,sz,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);p.add(b);return b;},dir=Math.atan2(B.x-A.x,B.z-A.z);
 const tower=(P,h,out)=>{const t=new THREE.Group(),y0=H(P.x,P.z);t.position.set(P.x,y0,P.z);t.rotation.y=dir+(out?0:Math.PI);g.add(t);const w=1.5;
  for(const sx of[-1,1])for(const sz of[-1,1]){const l=box(t,sx*w,h/2,sz*w,.22,h+.2,.22,met);l.rotation.z=-sx*.05;l.rotation.x=sz*.05;box(t,sx*w*1.05,.12,sz*w*1.05,.7,.24,.7,dk);}
  for(let y=1.4;y<h-.6;y+=1.9)for(const s of[-1,1]){box(t,0,y,s*w,w*2,.1,.1,dk);box(t,s*w,y,0,.1,.1,w*2,dk);const d1=box(t,0,y+.95,s*w,w*2.3,.07,.07,dk);d1.rotation.z=.58*s;const d2=box(t,s*w,y+.95,0,.07,.07,w*2.3,dk);d2.rotation.x=.58*s;}
  box(t,0,h,0,w*2+1,.2,w*2+1,met);box(t,0,h+.13,w+.5,w*2+1,.06,.06,lit);for(const sx of[-1,1]){box(t,sx*(w+.45),h+.6,0,.06,1,.06,met);box(t,sx*(w+.45),h+1.1,0,.07,.07,w*2+1,met);box(t,sx*(w+.45),h+.6,-w-.45,.06,1,.06,met);box(t,sx*(w+.45),h+.6,w+.45,.06,1,.06,met);}box(t,0,h+1.1,-w-.45,w*2+1,.07,.07,met);
  // 門架：鋼索掛在上面
  for(const sx of[-1,1])box(t,sx*.9,h+1.8,w+.2,.16,3.4,.16,met);box(t,0,h+3.5,w+.2,2.2,.2,.2,met);box(t,0,h+3.32,w+.2,.4,.16,.5,dk);box(t,0,h+3.7,w+.2,2.2,.1,.1,amber);for(const sx of[-1,1]){box(t,sx*.9,h+1.8,w+.31,.05,3.2,.05,lit);for(const sz of[-1,1])box(t,sx*(w+.13),h/2,sz*(w+.13),.05,h*.9,.05,lit);}const bl=new THREE.PointLight(0x66ffe6,30,16);bl.position.set(0,h+2,0);t.add(bl);
  // 爬梯
  for(let y=.3;y<h;y+=.34)box(t,0,y,-w-.2,.6,.05,.05,met);for(const sx of[-1,1])box(t,sx*.32,h/2,-w-.2,.05,h,.05,met);
  return new THREE.Vector3(0,h+3.22,w+.2).applyAxisAngle(new THREE.Vector3(0,1,0),t.rotation.y).add(t.position);};
 const pa=tower(A,hA,true),pb=tower(B,hB,false),len=pa.distanceTo(pb),pts=[];for(let i=0;i<=24;i++){const u=i/24,p=pa.clone().lerp(pb,u);p.y-=Math.sin(u*Math.PI)*len*.035;pts.push(p);}
 const curve=new THREE.CatmullRomCurve3(pts);g.add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.06,6),new THREE.MeshBasicMaterial({color:0x36c9b6,fog:false})));   // 鋼索本身發青光，夜裡遠遠看得到整條線
 for(let i=1;i<16;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),i%4?lit:amber);d.position.copy(curve.getPoint(i/16));g.add(d);}
 // 吊籃：停在出發塔，離平台有一段高度
 const car=new THREE.Group();const c0=curve.getPoint(.04);car.position.copy(c0);car.rotation.y=dir;g.add(car);box(car,0,-.12,0,.3,.14,.5,dk);box(car,0,-.75,0,.05,1.2,.05,met);box(car,0,-1.5,0,1,.08,1.3,met);for(const sx of[-1,1]){box(car,sx*.5,-1.2,0,.05,.6,1.3,dk);}box(car,0,-1.2,-.65,1,.6,.05,dk);box(car,0,-1.42,.66,.9,.05,.04,lit);
 g.userData={curve,car,pa,pb,len};return g;}
export function buildWaterfall(){
 const grp=new THREE.Group(),u={t:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:2,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}
 void main(){float x=v.x*14.;float s=0.;for(int i=0;i<3;i++){float f=float(i)+1.;s+=smoothstep(.55,1.,fract(sin(x*3.1*f)*8.+v.y*(2.+f)*3.-t*(1.6+f*.6)))*.4;}
 float edge=smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);vec3 c=mix(vec3(.35,.6,.9),vec3(.95,.98,1.),s);gl_FragColor=vec4(c,edge*(.45+s*.4)*smoothstep(0.,.08,v.y));}`});
 const w=new THREE.Mesh(new THREE.PlaneGeometry(3.4,23,1,1),m);w.position.set(-14,11.6,-14.4);w.rotation.x=-.31;grp.add(w);
 const pool=waterMaterial('.05,.12,.25','.3,.6,.9');const pl=new THREE.Mesh(new THREE.CircleGeometry(3.8,32),pool.m);pl.rotation.x=-Math.PI/2;pl.position.set(-14,.12,-9.6);grp.add(pl);
 const mist=makePoints(60,[6,4],0xaed0ff,1.1,[0,5]);mist.position.set(-14,0,-10.5);grp.add(mist);
 grp.userData={u,pool:pool.u,mist};return grp;}
