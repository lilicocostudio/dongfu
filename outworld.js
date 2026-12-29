// 外府（里子 12/27：「在洞府外開闢新世界獨立放劍境（有岩石的荒地）和大型道具專區（較翠綠草地還有煉器房（白天）」）。
// 跟洞府同一個 three.js 場景，整區平移 OX 公尺：兩邊隔得比鏡頭看得到的距離（420）遠，另一邊自然不會畫，不用開關群組，
// 所以全場的燈數不變（燈數一變，全場 shader 都要重編）。白天＝把現有的天光（hemi）、月光（moon）換顏色和強度，不加燈。
// 這個檔的座標都是「外府自己的座標」（草地中心是 0,0），畫的時候才加 OX。
import * as THREE from 'three';
import {OX,H,HO,rockK,sm,fbm,vnoise,rng,TRAILS_OUT,trailDist,outD,cliffK} from './world.js';

export const DAY={hemiSky:0xbcd8f2,hemiGround:0x6f6a4e,hemi:1.0,sun:0xfff0d6,sunI:2.9,sunDir:[-22,38,20],fog:0xb7ccd9,dust:0xb9a582,dustSun:0xffe2b4,fogD:.0045,env:.5,bloom:.05,rig:.16};

const NZ='float ogh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float ogn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(ogh(i),ogh(i+vec2(1,0)),f.x),mix(ogh(i+vec2(0,1)),ogh(i+vec2(1,1)),f.x),f.y);}\n';
export function buildOutTerrain({lite=false}={}){const W=210,D=160,g=new THREE.PlaneGeometry(W,D,lite?150:262,lite?114:200);g.rotateX(-Math.PI/2);g.translate(-26,0,-4);
 const p=g.attributes.position,col=new Float32Array(p.count*3),dry=new Float32Array(p.count),c=new THREE.Color(),k=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=HO(x,z),n=fbm(x*.3,z*.3),n2=fbm(x*.06+5,z*.06,3),slope=Math.abs(HO(x+.8,z)-HO(x-.8,z))+Math.abs(HO(x,z+.8)-HO(x,z-.8)),rk=rockK(x,z),cl=cliffK(x,z);p.setXYZ(i,x+OX,h,z);dry[i]=rk*(1-cl);
  c.setRGB(.085+.05*n+.05*n2,.19+.09*n,.04+.025*n);                                         // 草地
  /* 荒地：三種砂色大塊交錯（鐵鏽紅、赭黃、淺灰），低處偏深 */
  const a=sm(.4,.62,fbm(x*.085+31,z*.085,3)),b=sm(.46,.66,fbm(x*.12+3,z*.12+17,3)),lo=sm(.35,-.45,h);k.setRGB(.25+.1*a-.05*b,.175+.02*a+.01*b,.105-.02*a+.045*b);k.multiplyScalar((.8+.45*n)*(1-.35*lo));c.lerp(k,rk);
  k.setRGB(.235+.1*n,.175+.075*n,.125+.05*n).lerp(new THREE.Color().setRGB(.15+.08*n,.15+.08*n,.16+.085*n),Math.max(cl,1-rk));c.lerp(k,sm(1.1,2.4,slope));   // 陡的地方露出岩石：荒地紅褐、洞府那座山是青灰
  const tk=1-sm(1,2.1,trailDist(TRAILS_OUT,x,z));if(tk>0){k.setRGB(.36+.08*n,.3+.07*n,.21+.06*n);c.lerp(k,tk*(.8-.45*rk));}
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('dry',new THREE.BufferAttribute(dry,1));g.computeVertexNormals();
 /* 細節畫在材質裡（不用貼圖）：平地是土粒和斑塊，荒地多一層乾裂的紋路；陡坡是一層一層的岩層，層與層之間有陰影和直的裂縫。凹凸同時改法線，近看不會是平的 */
 const mt=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});mt.customProgramCacheKey=()=>'outground2';mt.onBeforeCompile=sh=>{sh.vertexShader='attribute float dry;varying vec3 vOg,vOn;varying float vDry;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOg=vec3(position.x-'+OX+'.,position.yz);vOn=normal;vDry=dry;');
  sh.fragmentShader='varying vec3 vOg,vOn;varying float vDry;float oH=0.;\n'+NZ+'float crk(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(ogh(i+g),ogh(i+g+31.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float st=smoothstep(.84,.62,normalize(vOn).y),fd=1.-smoothstep(25.,70.,length(vViewPosition));vec2 q=vOg.xz;float a=ogn(q*.9),b=ogn(q*3.7+5.),c=ogn(q*13.),d=ogn(q*31.),g=.62+.3*a+.24*b+.16*c+.1*d;'
   +'float wr=ogn(q*1.3)*.5,ck=crk(q*.62+wr),fine=crk(q*1.9+wr*2.),mk=vDry*smoothstep(.34,.6,ogn(q*.16+9.))*(1.-st);float L=(1.-smoothstep(.0,.07,ck))*.62+(1.-smoothstep(.0,.09,fine))*.22*fd;g*=1.-mk*L;'
   +'float wx=vOg.x*.6+vOg.z*.55,by=vOg.y*1.05+1.5*ogn(vec2(wx*.22,vOg.y*.12))+.35*ogn(vec2(wx*1.6,vOg.y)),id=floor(by),f=fract(by),eg=smoothstep(.0,.16,f)*(1.-.35*smoothstep(.8,1.,f)),tn=.72+.5*ogh(vec2(id,3.)),vc=smoothstep(.0,.045,abs(ogn(vec2(wx*.9+id*3.7,vOg.y*.22))-.5));'
   +'float s=(.42+.58*eg)*tn*(.62+.38*vc)*(.75+.3*b+.2*c);diffuseColor.rgb*=mix(g,s,st);oH=(mix((.012*b+.01*c)-mk*L*.045,(eg*.13+vc*.09+.03*b),st))*fd;}')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 sp=-vViewPosition;vec3 dpx=dFdx(sp),dpy=dFdy(sp);float hx=dFdx(oH),hy=dFdy(oH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-gr);}');};
 const m=new THREE.Mesh(g,mt);m.name='outTerrain';return m;}

/* 遠處的石柱：荒地邊緣外面一圈，一節粗一節細的層狀岩柱，頂是平的 */
function buildPillars(lite){const N=lite?9:16,r=rng(53),SG=22,RG=10,g=new THREE.CylinderGeometry(1,1,1,RG,SG,false).toNonIndexed(),a=g.attributes.position,col=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),lv=Math.round((y+.5)*SG),an=Math.atan2(z,x),rd=Math.hypot(x,z)>.01?(.72+.3*vnoise(lv*.9,3)+.22*vnoise(Math.cos(an)*2+7,Math.sin(an)*2+lv*.16+7)+.35*Math.pow(1-lv/SG,3)):0;a.setXYZ(i,x*rd,y+.5,z*rd);const b=.62+.6*vnoise(lv*1.7+9,1);col[i*3]=b;col[i*3+1]=b*(.94+.06*vnoise(lv*2.1,5));col[i*3+2]=b*.92;}g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
 const im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,flatShading:true}),N),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color();let k=0,t=0;const P=[];
 while(k<N&&t++<4000){const b=Math.PI*(.42+1.16*(k+r()*.9)/N),R=1.18+r()*.75,x=-48+Math.cos(b)*21*R*1.05,z=-3+Math.sin(b)*17*R*1.25;if(rockK(x,z)<.8||outD(x,z)<4||P.some(o=>Math.hypot(o[0]-x,o[1]-z)<6))continue;P.push([x,z]);const w=1.7+r()*2.4,h=15+r()*17;m.compose(new THREE.Vector3(x+OX,HO(x,z)-3,z),q.setFromEuler(e.set((r()-.5)*.06,r()*6.28,(r()-.5)*.06)),new THREE.Vector3(w,h,w*(.75+r()*.5)));im.setMatrixAt(k,m);im.setColorAt(k,c.setRGB(.27+r()*.06,.185+r()*.04,.12+r()*.03));k++;}
 im.count=k;im.name='pillars';return im;}

export function buildDaySky(){const m=new THREE.Mesh(new THREE.SphereGeometry(320,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0},dust:{value:0},sun:{value:new THREE.Vector3(...DAY.sunDir).normalize()}},
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;uniform float t,dust;uniform vec3 sun;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 q){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(q);q*=2.03;a*=.5;}return s;}
  void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(vec3(.474,.604,.694),vec3(.10,.27,.56),pow(smoothstep(0.,.75,y),.7));c=mix(c,mix(vec3(.485,.375,.223),vec3(.27,.285,.29),pow(smoothstep(0.,.7,y),.6)),dust*.85);
   float s=max(dot(d,sun),0.);c+=vec3(1.,.82,.55)*(pow(s,700.)*1.6+pow(s,24.)*.16);
   float cl=smoothstep(.5,.78,fb(d.xz/(y+.22)*1.5+vec2(t*.006,0.)))*smoothstep(.05,.32,y);c=mix(c,mix(vec3(.86,.88,.9),vec3(.66,.58,.46),dust),cl*mix(.72,.5,dust));gl_FragColor=vec4(c,1.);}`}));
 m.name='daySky';m.frustumCulled=false;m.renderOrder=-10;return m;}

export function buildDayEnv(renderer){const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 p;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(vec3(.17,.17,.10),vec3(.62,.72,.80),smoothstep(-.12,.06,h));c=mix(c,vec3(.20,.42,.80),smoothstep(.1,.8,h));float s=max(dot(d,normalize(vec3(-22.,38.,20.))),0.);c+=vec3(1.,.88,.7)*pow(s,60.)*7.;gl_FragColor=vec4(c,1.);}'})));
 const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(s,.02).texture;pm.dispose();return t;}

/* 草、樹、岩石、腳下的影子：全部 InstancedMesh。avoid 是作品的位置 [[x,z,半徑]]（外府座標），草和石頭讓開 */
export function buildOutFlora({lite=false,avoid=[],noTree=[],bases=[]}={}){const G=new THREE.Group();G.name='outFlora';const r=rng(91),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
 const free=(x,z,pad)=>avoid.every(a=>Math.hypot(x-a[0],z-a[1])>a[2]*pad);
 const fill=(im,n,f)=>{let k=0,g=0;while(k<n&&g++<n*40)if(f(k)){im.setMatrixAt(k,m);im.setColorAt(k,c);k++;}im.count=k;G.add(im);return im;};
 // 草
 const bl=new THREE.BufferGeometry();bl.setAttribute('position',new THREE.Float32BufferAttribute([-.05,0,0,.05,0,0,.02,.42,.05, 0,0,-.05,0,0,.05,.05,.38,0, -.09,0,.04,-.02,0,.04,-.1,.3,.02],3));bl.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(9).fill([0,1,0]).flat(),3));
 /* 雙面材質畫背面時會把法線翻過來，草葉一半是黑的；固定用朝上的法線 */const gm=new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:1});gm.customProgramCacheKey=()=>'outgrass';gm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};
 const steep=(x,z)=>Math.abs(HO(x+.6,z)-HO(x-.6,z))+Math.abs(HO(x,z+.6)-HO(x,z-.6));
 fill(new THREE.InstancedMesh(bl,gm,lite?3800:13500),lite?3800:13500,()=>{const x=(r()-.5)*62-1,z=(r()-.5)*60+5;if(rockK(x,z)>r()*.8||outD(x,z)>5||steep(x,z)>1.1||trailDist(TRAILS_OUT,x,z)<1.3||!free(x,z,.75))return false;
  p.set(x+OX,HO(x,z)-.02,z);e.set((r()-.5)*.35,r()*6.28,(r()-.5)*.35);const k=.7+r()*.9;m.compose(p,q.setFromEuler(e),s.set(k,k*(.7+r()*.7),k));c.setHSL(.235+r()*.06,.5+r()*.15,.13+r()*.1);return true;});
 // 岩石：荒地多、草地少
 const rg=new THREE.IcosahedronGeometry(1,2);/* 用幾個斜平面削過，變成有稜有角的岩塊，不是圓石頭 */{const a=rg.attributes.position,pl=[];const rr=rng(17);for(let i=0;i<11;i++){const u=new THREE.Vector3(rr()-.5,(rr()-.35)*.9,rr()-.5).normalize();pl.push([u,.52+rr()*.3]);}const v=new THREE.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);v.multiplyScalar(1+.25*(fbm(v.x*1.4+3,v.y*1.4+v.z*1.7,3)-.4));for(const [u,d] of pl){const o=v.dot(u)-d;if(o>0)v.addScaledVector(u,-o*.92);}a.setXYZ(i,v.x,v.y,v.z);}rg.computeVertexNormals();}
 const RN=lite?90:190;fill(new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,flatShading:true}),RN),RN,()=>{const x=-78+r()*106,z=-28+r()*56,rk=rockK(x,z),D=outD(x,z);if(r()>.12+.88*rk||D>2.4||steep(x,z)>2||Math.hypot(x,z+18.6)<9||trailDist(TRAILS_OUT,x,z)<2.4||!free(x,z,1.15))return false;
  /* 走得到的地方只放小石頭（沒有碰撞）；大石頭都放在邊緣外面 */const big=D>-.5,k=big?1+r()*r()*3.4:.15+r()*.32;p.set(x+OX,Math.min(HO(x,z),HO(x,z+k*.7),HO(x,z-k*.7),HO(x+k*.7,z),HO(x-k*.7,z))+k*(big?.18:.1),z);e.set((r()-.5)*.5,r()*6.28,(r()-.5)*.5);m.compose(p,q.setFromEuler(e),s.set(k*(1.1+r()*.6),k*(.9+r()*.9),k*(1+r()*.3)));c.setHSL(.065+r()*.025,(.12+.2*rk)+r()*.1,.19+r()*.08);return true;});
 // 樹：過渡帶稀疏幾棵，草地外圈一整排
 const pos=[];let g=0;const TN=lite?26:54;while(pos.length<TN&&g++<9000){const mid=pos.length<7&&g<1500,x=mid?-30+r()*15:-14+r()*50,z=mid?-14+r()*24:-17+r()*60,D=outD(x,z);if(mid?(D<.4||D>6||rockK(x,z)>.85):(D<1||D>13||rockK(x,z)>.3||steep(x,z)>1.6))continue;if(Math.hypot(x,z+18.6)<14)continue;/* 禁制門前面留空 */if(x>13&&Math.abs(z+3)<16)continue;/* 煉器坊前面留空 */if(pos.some(o=>Math.hypot(o[0]-x,o[1]-z)<3)||!free(x,z,1.5))continue;pos.push([x,z,.8+r()*.75,r()*6.28]);}
 /* noTree：[x,z,半徑]，樹冠離它不到 3.3 公尺的樹拿掉（樹冠最寬約 2.6 倍大小） */for(let i=pos.length-1;i>=0;i--){const [x,z,k]=pos[i];if(noTree.some(a=>Math.hypot(x-a[0],z-a[1])<a[2]+3.3+2.6*k))pos.splice(i,1);}
 const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.26,3.2,6).translate(0,1.6,0),new THREE.MeshStandardMaterial({color:0x5d4630,roughness:1}),pos.length),lg=new THREE.IcosahedronGeometry(1,1);{const a=lg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),d=.85+.45*vnoise(x*2.3+7,z*2.3+y*3.1);a.setXYZ(i,x*d,y*d*.8,z*d);}lg.computeVertexNormals();}
 const leaf=new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true}),pos.length*5);let L=0;pos.forEach(([x,z,k,a],i)=>{const y=HO(x,z)-.15;p.set(x+OX,y,z);m.compose(p,q.setFromEuler(e.set(0,a,0)),s.set(k,k,k));trunk.setMatrixAt(i,m);
  for(let j=0;j<5;j++){const b=a+j*2.4,o=j?.95:0,w=(j?1.05:1.5)*(.85+r()*.4);p.set(x+OX+Math.cos(b)*o*k,y+(j?2.9+r()*.9:4.1)*k,z+Math.sin(b)*o*k);m.compose(p,q.setFromEuler(e.set(r(),r()*6,0)),s.setScalar(w*k));leaf.setMatrixAt(L,m);leaf.setColorAt(L++,c.setHSL(.24+r()*.05,.42+r()*.12,.15+r()*.07));}});G.add(trunk,leaf);
 // 沒有真的影子（開陰影會讓全場 shader 重編）：每件作品和每棵樹腳下放一片柔邊暗影
 const cv=document.createElement('canvas');cv.width=cv.height=64;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.5,'rgba(0,0,0,.34)');gr.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=gr;cx.fillRect(0,0,64,64);
 const sh=[...avoid.filter(a=>a[3]!==false).map(a=>[a[0]+.4,a[1]-.4,a[2]*1.25]),...pos.map(a=>[a[0]+.5,a[1]-.5,a[2]*2.3])],sm2=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),sh.length);
 const nn=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);sh.forEach(([x,z,R],i)=>{nn.set(HO(x-1,z)-HO(x+1,z),2,HO(x,z-1)-HO(x,z+1)).normalize();p.set(x+OX,HO(x,z)+.09,z);m.compose(p,q.setFromUnitVectors(up,nn),s.set(R,1,R));sm2.setMatrixAt(i,m);});sm2.renderOrder=1;G.add(sm2);
 /* 裂光的冰雪舞台放在荒地裡很突兀（像沒處理好的石台）：周圍地面加一圈往外散開的霜，邊緣參差，讓它像是劍的寒氣凍出來的 */
 {const F=9.5,sg=new THREE.PlaneGeometry(F*2,F*2,26,26).rotateX(-Math.PI/2),a=sg.attributes.position,x0=-37,z0=5.6;for(let i=0;i<a.count;i++){const x=x0+a.getX(i),z=z0+a.getZ(i);a.setXYZ(i,x+OX,HO(x,z)+.05,z);}sg.computeVertexNormals();
  const mt=new THREE.MeshStandardMaterial({color:0xc9dae6,roughness:.65,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});mt.customProgramCacheKey=()=>'outfrost';mt.onBeforeCompile=sh=>{sh.vertexShader='varying vec2 vF;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=(uv-.5)*2.;');
   sh.fragmentShader='varying vec2 vF;float fh(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float fn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y);}\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float r=length(vF),an=atan(vF.y,vF.x),n=.55*fn(vF*5.+3.)+.3*fn(vF*14.)+.15*fn(vF*40.),ray=.5+.5*sin(an*17.+fn(vF*4.)*5.);diffuseColor.a=.85*smoothstep(1.,.45,r+(.75*n-.3)*.9+.12*ray);}');};
  const fr=new THREE.Mesh(sg,mt);fr.name='frost';fr.renderOrder=1;G.add(fr);}
 /* 台座裡長出來的草、卡在台座邊的石頭：縮成 0 藏起來。放完才處理，不動亂數的順序，其他草木的位置都不變 */
 {const [gr0,rk0]=G.children.filter(o=>o.isInstancedMesh),v=new THREE.Vector3();for(const [im,rock] of [[gr0,0],[rk0,1]])for(let i=0;i<im.count;i++){im.getMatrixAt(i,m);v.setFromMatrixPosition(m);const pad=rock?s.setFromMatrixScale(m).x:.02;if(pad<.8/* 邊緣的大石頭不動 */&&bases.some(a=>Math.hypot(v.x-OX-a[0],v.z-a[1])<a[2]*(rock?1.1:1.05)+pad)){m.makeScale(0,0,0).setPosition(v);im.setMatrixAt(i,m);}}}
 G.add(buildPillars(lite));
 G.traverse(o=>{if(o.isInstancedMesh)o.computeBoundingSphere();});return G;}
