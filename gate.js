// 禁制門：洞府和外府之間的兩道門（里子 12/27）。山壁上的石拱，中間一面封住的光幕。
// 走進門口：裂紋從中間往外裂 → 光幕碎開 → 換世界；到了另一邊，身後那道門的碎片會合回去。
// 全部用自發光材質，不加燈（全場固定 21 盞）。裂紋用 seal.js 的畫法，音效用 kilnsfx.js 那份破禁音效。
// 座標：每道門自己的座標，x 左右、y 上下、+z 朝向走過來的人。人最近只能走到 z=1.2（main.js 的 baseOK）。
import {draw} from './seal.js';import {createKilnSfx} from './kilnsfx.js';
export const ARCH={w:2.1,y:3.1};                          // 門洞：半寬 2.1，3.1 m 以上是半圓，總高 5.2
export const TIME={crack:.55,go:.85,burst:.6,heal:1.7};   // 秒：裂開多久、第幾秒換世界、碎片飛多久、合回去多久
export const VOL=.79;                                     // 開門三段音效的音量：比開爐那份低 2 dB，疊到其他音效時留點空間（Mac 12/27）
export const BACK=-5;                                     // 石拱往山裡伸多深：外府的岩壁是一層一層的，3 公尺處只有 4.8 公尺高，尾端會露出來
const REST=9,ALL=28;                                      // 平常就有的裂紋、裂到最滿的裂紋
/* shift：洞府那側右邊的山坡會蓋到光幕，門往左挪一點。顏色：veil 光幕、line 符紋、leak 從裂縫透出來的光、top／mid／low 光幕後面那一邊的天和地 */
const LOOK={in:{shift:-.5,stone:[.24,.26,.35],veil:[.030,.058,.150],line:[.20,.42,.92],leak:[1,.80,.46],top:[.26,.50,.86],mid:[.86,.90,.88],low:[.30,.46,.16]},
 out:{shift:0,stone:[.25,.235,.215],veil:[.040,.026,.125],line:[.46,.34,1],leak:[.72,.84,1],top:[.012,.016,.060],mid:[.26,.20,.56],low:[.030,.024,.080]}};
const clamp=v=>Math.max(0,Math.min(1,v)),rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
/* 某一刻的樣子。c：裂紋裂到多遠（0 平常、1 全裂），b：碎開多少（0 完整、1 碎光）。ph：'rest'、'go'（開門）、'heal'（合回去） */
export function poseAt(ph,s){if(ph==='go')return {c:clamp(s/TIME.crack),b:clamp((s-TIME.crack)/TIME.burst)};if(ph==='heal'){const k=clamp(s/TIME.heal);return {c:1-clamp((k-.6)/.4),b:1-clamp(k/.7)};}return {c:0,b:0};}

/* 石拱：一塊一塊的石頭沿著門洞疊上去，後段埋進山壁；外圈再堆幾塊不規則的岩石，接到山坡 */
export function archGeometry(THREE,stone,seed){const r=rng(seed),P=[],C=[],col=k=>{const g=k*(.8+.4*r());return stone.map(v=>v*g);};
 const tri=(a,b,c,k)=>{P.push(...a,...b,...c);for(let i=0;i<3;i++)C.push(...k);},quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
 const block=(q,z0,z1,k)=>{/* q：正面四個角（逆時針），正面往內縮一圈做倒角 */const cx=q.reduce((s,p)=>s+p[0],0)/4,cy=q.reduce((s,p)=>s+p[1],0)/4,f=q.map(p=>[cx+(p[0]-cx)*.86,cy+(p[1]-cy)*.86,z1-r()*.03]),m=q.map(p=>[p[0],p[1],z1-.1-r()*.05]),b=q.map(p=>[p[0],p[1],z0]);
  quad(f[0],f[1],f[2],f[3],k);for(let i=0;i<4;i++){const j=(i+1)%4;quad(m[i],m[j],f[j],f[i],k.map(v=>v*.82));quad(b[i],b[j],m[j],m[i],k.map(v=>v*.7));}};
 const at=(t,R)=>/* t：0 左腳 → 1 右腳 */{const L=ARCH.y+.4,A=Math.PI*(ARCH.w+.4),s=t*(2*L+A);if(s<L)return [-R,s-.4];if(s<L+A){const a=Math.PI-(s-L)/A*Math.PI;return [Math.cos(a)*R,ARCH.y+Math.sin(a)*R];}return [R,ARCH.y-(s-L-A)];};
 const N=21,cut=[0];for(let i=1;i<N;i++)cut.push((i+(r()-.5)*.24)/N);cut.push(1);
 for(let i=0;i<N;i++){const g=.004,a=cut[i]+g*.5,b=cut[i+1]-g*.5,key=i===10,R0=ARCH.w-.07,R1=ARCH.w+.82+r()*.16+(key?.28:0);block([at(a,R0),at(a,R1),at(b,R1),at(b,R0)].reverse(),BACK,.92+(key?.1:-r()*.05),col(key?1.15:1));}
 const rock=(x,y,z,s)=>{const g=new THREE.IcosahedronGeometry(1,1),a=g.attributes.position,h=new Map(),k=col(.85);const v=i=>{const p=[a.getX(i),a.getY(i),a.getZ(i)],id=p.map(n=>n.toFixed(3)).join();if(!h.has(id))h.set(id,.72+r()*.5);const d=h.get(id)*s;return [x+p[0]*d,y+p[1]*d*1.15,z+p[2]*d*.8];};for(let i=0;i<a.count;i+=3)tri(v(i),v(i+1),v(i+2),k.map(n=>n*(.85+.3*r())));};
 for(let i=0;i<17;i++){const a=Math.PI*(1.12-i/16*1.24),R=3.35+r()*.35;rock(Math.cos(a)*R*.98,ARCH.y-.2+Math.sin(a)*R,-.75-r()*.5,.62+r()*.42);}
 for(const s of [-1,1])for(let i=0;i<3;i++)rock(s*(3.25+r()*.25),i*.95+.1,-.55-r()*.4,.62+r()*.25);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g;}
/* 光幕：不規則的三角碎片拼成的一整片。cen 是每片的中心，rnd 是每片自己的亂數 */
export function filmGeometry(THREE,seed){const r=rng(seed),X=9,Y=11,w=ARCH.w+.05,h=ARCH.y+ARCH.w+.05,g=[],P=[],C=[],R=[];
 for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const e=i%X&&j%Y;g.push([(i/X*2-1)*w+(e?(r()-.5)*.36:0),-.12+j/Y*(h+.12)+(e?(r()-.5)*.36:0)]);}
 for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const a=j*(X+1)+i,q=[a,a+1,a+X+2,a+X+1];for(const t of r()<.5?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]]){const p=t.map(k=>g[q[k]]),c=[0,1].map(k=>(p[0][k]+p[1][k]+p[2][k])/3),n=[r(),r(),r()];for(const v of p){P.push(v[0],v[1],0);C.push(c[0],c[1],0);R.push(...n);}}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('cen',new THREE.Float32BufferAttribute(C,3));G.setAttribute('rnd',new THREE.Float32BufferAttribute(R,3));G.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2.6,.5),5);return G;}
/* 門框正面的一圈符紋帶。uv.x 沿著門框走（公尺），uv.y 橫向 0–1 */
function bandGeometry(THREE){const P=[],U=[],I=[],L=ARCH.y,A=Math.PI*(ARCH.w+.42),T=2*L+A,N=72;for(let i=0;i<=N;i++){const s=i/N*T;for(const e of [0,1]){const R=ARCH.w+.22+e*.36;let x,y;if(s<L){x=-R;y=s;}else if(s<L+A){const a=Math.PI-(s-L)/A*Math.PI;x=Math.cos(a)*R;y=ARCH.y+Math.sin(a)*R;}else{x=R;y=ARCH.y-(s-L-A);}P.push(x,y,0);U.push(s,e);}if(i<N){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g;}

const NOISE='float h1(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n';
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',ARCHD=`float arch(vec2 p){return p.y<${ARCH.y}?abs(p.x)-${ARCH.w}:length(p-vec2(0.,${ARCH.y}))-${ARCH.w};}\n`;
const FILM_V=`attribute vec3 cen,rnd;uniform float b,calm;varying vec2 vP;varying float vA,vR;
void main(){vP=position.xy;vR=rnd.x;vec2 o=cen.xy-vec2(0.,2.6);float d=length(o)/3.4,k=clamp(b*1.5-d*.5,0.,1.),m=k*(1.-calm);
 vec3 q=position-cen;float a=m*(3.+6.*rnd.x)*(rnd.y>.5?1.:-1.),c=cos(a),s=sin(a);vec3 ax=normalize(rnd-.5+vec3(.001));q=(q*c+cross(ax,q)*s+ax*dot(ax,q)*(1.-c))*(1.-.75*m);
 vec3 w=cen+q+vec3(o*(.35+.8*rnd.z)*m,(.3+2.*rnd.y)*m)-vec3(0.,1.5*m*m,0.);vA=1.-smoothstep(.45,1.,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`;
const FILM_F=NOISE+ARCHD+`uniform sampler2D tx;uniform float t,c,b;uniform vec3 veil,line,leak;varying vec2 vP;varying float vA,vR;
float ln(float d,float w){float p=fwidth(d);return 1.-smoothstep(w,w+max(p*1.5,.004),abs(d));}
void main(){float e=arch(vP);if(e>-.045||vA<.01)discard;vec2 q=vP-vec2(0.,2.6);float r=length(q),an=atan(q.y,q.x);
 float fl=n1(vP*1.3+vec2(t*.10,-t*.16))*.6+n1(vP*3.1-vec2(t*.13,t*.07))*.4;vec3 col=veil*(.55+1.1*fl);
 float seg=0.;for(int i=0;i<5;i++){float R=.42+float(i)*.36,sp=(mod(float(i),2.)<.5?1.:-1.)*(.05+.02*float(i));float dash=smoothstep(.12,.2,fract((an+t*sp)/6.2832*(6.+float(i)*4.)));seg=max(seg,ln(r-R,.011)*(i==4?1.:dash));}
 float sa=abs(fract(an/6.2832*12.+.5)-.5)*r*.5236,sk=(1.-smoothstep(.008,.02+fwidth(r),sa))*smoothstep(.40,.44,r)*(1.-smoothstep(1.84,1.88,r));
 seg=max(seg,sk*.55);col+=line*seg*(.34+.16*sin(t*.9+r*2.));col+=line*smoothstep(-.34,0.,e)*.34;
 vec4 k=texture2D(tx,vec2(q.x/4.2+.5,q.y/5.2+.5));float rad=length(q/vec2(2.1,2.6)),on=1.-smoothstep(c*1.25-.12,c*1.25,rad),ck=max(k.r*.85,k.g*on);
 col=mix(col,leak*(.95+.42*c),clamp(ck,0.,1.));col+=leak*exp(-rad*3.2)*c*.35;col+=leak*b*(.25+.5*vR);
 gl_FragColor=vec4(col,vA*.97);`+OUT;
const BACK_F=NOISE+ARCHD+`uniform float t,b;uniform vec3 topc,midc,lowc;varying vec2 vP;
void main(){if(arch(vP)>-.045)discard;float y=vP.y-1.9+.12*sin(vP.x*1.7+t*.4);vec3 col=mix(midc,topc,smoothstep(.1,2.9,y));col=mix(lowc,col,smoothstep(-.35,.15,y));
 float g=n1(vP*1.1+vec2(t*.2,0.));col*=.72+.4*g;col+=midc*exp(-length(vP-vec2(0.,2.3))*1.1)*.7*b;gl_FragColor=vec4(col*(.25+.75*b),1.);`+OUT;
const BAND_F=NOISE+`uniform float t,c;uniform vec3 line,leak;varying vec2 vU;
float bx(vec2 p,vec2 s){vec2 d=abs(p)-s;return max(d.x,d.y);}
void main(){float id=floor(vU.x/.34);vec2 q=vec2(fract(vU.x/.34)-.5,vU.y-.5);float w=max(fwidth(vU.y),.012),a=0.;
 for(int i=0;i<4;i++){float f=float(i),h=h1(vec2(id,f)),g=h1(vec2(id+7.,f*3.1));if(h<.28)continue;vec2 p=q-vec2((g-.5)*.42,(f-1.5)*.17);float d=h<.64?bx(p,vec2(.20,.022)):bx(p,vec2(.028,.13));a=max(a,1.-smoothstep(0.,w,d));}
 a=max(a,1.-smoothstep(.018,.018+w,.5-abs(vU.y-.5)));float wave=.5+.5*sin(vU.x*.9-t*.8+h1(vec2(id,9.))*2.);
 gl_FragColor=vec4(mix(line,leak,c*.8)*(.34+.22*wave+.7*c),a*.92);`+OUT;

export function createGates({THREE,scene,GATES,H,phone=false,calm=()=>false,music=null}){
 const S=phone?256:512,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true}),read=n=>{draw(x,S,n);return x.getImageData(0,0,S,S).data;};
 /* 一張貼圖裝兩份裂紋：紅＝平常的 9 道，綠＝全部 28 道 */const A=read(REST),B=read(ALL),px=new Uint8Array(S*S*4);for(let i=0;i<px.length;i+=4){const j=((S-1-((i/4/S)|0))*S+(i/4)%S)*4;px[i]=A[j+3];px[i+1]=B[j+3];px[i+3]=255;}
 const tx=new THREE.DataTexture(px,S,S);tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.anisotropy=4;tx.needsUpdate=true;
 const stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,flatShading:true}),bandG=bandGeometry(THREE),backG=new THREE.PlaneGeometry(4.3,5.35).translate(0,2.6,0),T={},V3=a=>({value:new THREE.Vector3(...a)}),VP='varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 for(const k of ['in','out']){const g=GATES[k],L=LOOK[k],G=new THREE.Group(),nx=Math.sin(g.ry),nz=Math.cos(g.ry);G.name='gate_'+k;G.position.set(g.x+nz*L.shift,H(g.x+nx*2,g.z+nz*2)-.03,g.z-nx*L.shift);G.rotation.y=g.ry;
  const u={t:{value:0},c:{value:0},b:{value:0},calm:{value:0},tx:{value:tx},veil:V3(L.veil),line:V3(L.line),leak:V3(L.leak),topc:V3(L.top),midc:V3(L.mid),lowc:V3(L.low)};
  const film=new THREE.Mesh(filmGeometry(THREE,k==='in'?31:57),new THREE.ShaderMaterial({uniforms:u,vertexShader:FILM_V,fragmentShader:FILM_F,transparent:true,depthWrite:false,side:THREE.DoubleSide})),back=new THREE.Mesh(backG,new THREE.ShaderMaterial({uniforms:u,vertexShader:VP,fragmentShader:BACK_F})),
   band=new THREE.Mesh(bandG,new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:BAND_F,transparent:true,depthWrite:false,side:THREE.DoubleSide})),frame=new THREE.Mesh(archGeometry(THREE,L.stone,k==='in'?5:12),stone);
  film.position.z=.8;film.renderOrder=3;back.position.z=.5;band.position.z=.945;band.renderOrder=2;frame.name='gateStone';film.name='gateFilm';back.name='gateBack';band.name='gateBand';G.add(frame,back,band,film);scene.add(G);
  const s=T[k]={G,u,ph:'rest',t0:0,fix:null};back.onBeforeRender=()=>{/* 不透明的先畫，所以由它更新這道門的狀態 */const now=performance.now();let p=s.fix;if(!p){const d=(now-s.t0)/1000;if(s.ph==='heal'&&d>TIME.heal)s.ph='rest';p=poseAt(s.ph,d);}u.t.value=now/1000%3600;u.c.value=p.c;u.b.value=p.b;u.calm.value=calm()?1:0;for(const m of [back,band,film])m.material.uniformsNeedUpdate=true;};}
 const set=(k,ph)=>{T[k].ph=ph;T[k].t0=performance.now();};let sfx=null,out=null,run=null,df=null,count=0;
 const sound=f=>{if(!music)return;try{if(!sfx)sfx=createKilnSfx(()=>music.ac,()=>{if(!out){out=music.ac.createGain();out.gain.value=VOL;out.connect(music.fxBus);}return out;});music.fxBus;f(sfx);}catch(e){}};
 /* 人站在門口時 main.js 每一格都會叫一次。第一次開始演，之後擋掉重複；中途被別的操作帶走（圖鑑前往、細看、重置）就不會再叫，超過 .25 秒沒叫就當作取消 */
 function onGate(w){const n=df.nav,now=performance.now();
  if(run&&now-run.last>250){cancel();}
  if(!run){run={w,t0:now,last:now,x:n.x,z:n.z,s:0};count++;set(w,'go');sound(f=>f.start());}
  run.last=now;if(!run.sent){n.x=run.x;n.z=run.z;}/* 演的時候站著不動 */const d=(now-run.t0)/1000;
  if(!run.s&&d>=TIME.crack){run.s=1;sound(f=>f.step(1));}
  if(!run.sent&&d>=TIME.go){run.sent=true;const to=w==='in'?'out':'in',me=run;if(!df.switchWorld(to,{done(){if(run===me)run=null;}})){cancel();return true;}setTimeout(()=>{if(run===me)run=null;},2000);/* 黑場途中被圖鑑前往接手時 done 不會來 */}
  return true;}
 function cancel(){if(!run)return;const r=run;run=null;set(r.w,'heal');if(sfx)sfx.stop();}
 function onWorld(w){const old=w==='in'?'out':'in';if(run&&run.sent){set(w,'heal');sound(f=>f.fin());}T[old].ph='rest';}
 return {bind(d){df=d;const a=d.onWorld;d.onGate=onGate;d.onWorld=w=>{onWorld(w);if(a)a(w);};d.gates=this;setInterval(()=>{if(run&&!run.sent&&performance.now()-run.last>250)cancel();},200);},
  pose(k,p){T[k].fix=p;},get state(){for(const k in T)if(T[k].ph==='heal'&&performance.now()-T[k].t0>TIME.heal*1000)T[k].ph='rest';/* 門在背後、沒畫到時也要更新 */return {in:T.in.ph,out:T.out.ph,run:run?run.w:null,count};},groups:{in:T.in.G,out:T.out.G}};}
