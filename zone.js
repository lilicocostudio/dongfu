// 分區（里子 12/26）：魔杵在劍境盡頭的展台、科技區的地面光線。不加燈，全部自發光。
import * as THREE from 'three';
import {H,OX,GATES} from './world.js';
export const PESTLE={x:OX-56,z:-3};
/* 科技區光線走的路：谷地中間的仿星器和座艙 → 跨過水池 → 煉器坊正面（托卡馬克嵌在它的外牆上） */
export const TECH=[[-13.9,11.2],[-10.6,1.6],[-6,-3.2],[1,-5],[7,-3.4],[10.6,-1.6]].map(p=>[p[0]+OX,p[1]]);
function pestleStage(){const g=new THREE.Group(),R=3.1;let y=-9;for(let i=0;i<8;i++)y=Math.max(y,H(PESTLE.x+Math.cos(i*.785)*R,PESTLE.z+Math.sin(i*.785)*R));g.position.set(PESTLE.x,y,PESTLE.z);
 const dark=new THREE.MeshStandardMaterial({color:0x0d1016,roughness:.7,metalness:.5}),lit=new THREE.MeshBasicMaterial({color:0xb4c4ea,fog:false}),dim=new THREE.MeshBasicMaterial({color:0x4a587c,fog:false});
 for(const [r,h,yy] of [[R,.22,.06],[R*.78,.22,.26],[R*.56,.2,.46]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r+.1,h,8),dark);b.position.y=yy;b.rotation.y=Math.PI/8;g.add(b);const e=new THREE.Mesh(new THREE.TorusGeometry(r,.022,4,8),r===R?dim:lit);e.rotation.x=Math.PI/2;e.rotation.z=Math.PI/8;e.position.y=yy+h/2+.01;g.add(e);}
 /* 八支短柱圍一圈，正東（步道那一側）空出來 */const pg=new THREE.BoxGeometry(.2,1,.2),im=new THREE.InstancedMesh(pg,dark,7),tip=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.05,.22),lit,7),m=new THREE.Matrix4();
 for(let i=0;i<7;i++){const a=(i+1)*Math.PI/4,h=1.1+.7*(1-Math.abs(i-3)/3);m.makeScale(1,h,1).setPosition(Math.cos(a)*(R+.55),h/2-.1,Math.sin(a)*(R+.55));im.setMatrixAt(i,m);m.makeTranslation(Math.cos(a)*(R+.55),h-.08,Math.sin(a)*(R+.55));tip.setMatrixAt(i,m);}g.add(im,tip);g.userData.y=y;return g;}
function techLines(){const c=new THREE.CatmullRomCurve3(TECH.map(p=>new THREE.Vector3(p[0],0,p[1]))),N=90,pos=[],uv=[],idx=[],P=new THREE.Vector3(),T=new THREE.Vector3();
 [-.42,0,.42].forEach((o,k)=>{const w=k===1?.07:.035,b=pos.length/3;for(let i=0;i<=N;i++){const t=i/N;c.getPoint(t,P);c.getTangent(t,T);for(const s of [-w,w]){const x=P.x-T.z*(o+s),z=P.z+T.x*(o+s);pos.push(x,Math.max(H(x,z),.02)+.07,z);uv.push(t,k);}if(i<N){const a=b+i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const u={t:{value:0}},m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform float t;void main(){float f=fract(v.x*3.-t*.22+v.y*.17),p=smoothstep(.0,.9,f)*smoothstep(1.,.93,f),e=smoothstep(0.,.06,v.x)*smoothstep(1.,.94,v.x);gl_FragColor=vec4(vec3(.16,.9,.72)*(.28+1.1*p)*e,1.);}'}));m.userData.u=u;return m;}
/* 禁制門上方的光柱（Mac 12/28）：從草原哪裡回頭都找得到回洞府的門。不加燈；白天的天很亮，用加亮的畫法會看不見，所以是蓋上去的顏色：芯是淡金、外圈是洞府夜色的藍。
   一片永遠轉向鏡頭的長方形（只繞直軸轉），從石拱頂上開始，很慢地呼吸（6 秒一次），安靜模式不動 */
function gateBeam(){const G=GATES.out,h=54,y0=6.1,g=new THREE.PlaneGeometry(1,1,1,1);g.translate(0,.5,0);const u={t:{value:0},b:{value:1},w:{value:4.6},h:{value:h}},m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:'varying vec2 v;uniform float w,h;void main(){v=uv;vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vec2 d=normalize(cameraPosition.xz-o.xz+vec2(1e-4));float s=max(1.,length(cameraPosition.xz-o.xz)/34.);vec3 p=o+vec3(d.y,0.,-d.x)*position.x*w*s+vec3(0.,position.y*h,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',   /* 離得越遠稍微加寬，遠處看才不會細成一條線 */
  fragmentShader:'varying vec2 v;uniform float b;void main(){float x=abs(v.x-.5)*2.,core=exp(-x*x*26.),halo=exp(-x*x*5.)*(1.-smoothstep(.8,1.,x)),y=smoothstep(0.,.05,v.y)*(1.-smoothstep(.45,1.,v.y));vec3 c=mix(vec3(.10,.22,.62),vec3(1.12,.93,.58),core);gl_FragColor=vec4(c,(halo*.5+core*.42)*y*b);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 m.position.set(G.x,y0,G.z+.35);m.frustumCulled=false;m.renderOrder=3;m.name='gateBeam';m.userData.u=u;return m;}
export function buildZone({realm}={}){const group=new THREE.Group(),ps=pestleStage(),tl=techLines(),gb=gateBeam();group.add(ps,tl,gb);
 /* 魔杵的正面光：跟劍境其他兵器一樣，只登記位置，由 main.js 借煉器坊的燈來打 */if(realm){const y=ps.userData.y;realm.lights.push({key:1,p:[PESTLE.x+6,y+6.4,PESTLE.z+2.4],c:0xe6ecff,i:14,d:22});realm.lights.sort((a,b)=>b.key-a.key);}
 return {group,beam:gb,tick(t,calm){gb.userData.u.b.value=calm?.94:.88+.12*Math.sin(t*Math.PI/3);tl.userData.u.t.value=calm?0:t;}};}
