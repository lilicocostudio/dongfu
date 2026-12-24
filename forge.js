// 煉器坊（科幻修仙版）：前面是原本大小的小房間（門、層板、終端機位置不變），後牆開一道門通往挖進山裡的大廠房。
// 第一批：挑高外殼、光固化青綠主光、琥珀管線、天橋、垂吊鐵鍊、地面低霧、陣紋、中央煉器環。全部用程式建模，重複的零件用 InstancedMesh。
import * as THREE from 'three';
import {rng} from './world.js';
export const HALL={x:12,z0:-4.4,z1:-25.6,h:14,ring:[0,-14.5],dais:5.3,gate:[-4.9,-.7]};   // 大廠房在煉器坊自己座標裡的範圍（main.js 的行走、地形也用這份）
/* 托卡馬克嵌在立面招牌層的洞：x0…y1 是方洞，cy、r 是洞口圓框，zb 是艙底（往廠房裡凹到哪） */
export const TOKW={x0:-2.5,x1:2.5,y0:9.2,y1:14.2,cy:11.7,r:2.2,zb:-6.95};   /* 艙底只能到 -6.95：再往裡就撞到廠房裡的天橋（欄杆在 z=-7.15） */
/* 屋頂前緣的墊高機房：托卡馬克展場模型的發電區、變電、資料中心放在上面（里子 12/25：「其他廠房可以放在屋頂上連動吧」）。要墊高是因為屋頂前緣的立面比屋頂高，放在屋頂面上從谷地看不到 */
export const PLANT={x:-.2,z:-9.2,y:20.2,w:11,d:8.6,s:6.5};
export const ROOF={px:-.6,pz:-10.7,py:HALL.h+.9+.5+5.6};   // 屋頂架高平台（放托卡馬克）在煉器坊自己座標裡的位置：平台面中心
export function buildWorkshop(signTex,opt={}){
 const g=new THREE.Group(),ticks=[],r=rng(77),TEAL=0x3dffc8,AMBER=0xffa63a,COCO=0x35c8ff;
 const S=(c,m=.75,ro=.5,e,ei=1)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:ro,...(e?{emissive:e,emissiveIntensity:ei}:{})});
 const hull=S(0x14181d,.85,.42),hull2=S(0x1d232a,.8,.5),plate=S(0x0c0f13,.7,.6),trim=S(0x39424c,.9,.32),brass=S(0x8a6a2a,.95,.3),grate=S(0x0a0c0f,.6,.75);
 const N=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,fog:false,...(o<1?{transparent:true,opacity:o}:{})}),teal=N(TEAL),tealD=N(0x1c8f74),amber=N(AMBER),amberD=N(0x9a5a16),coco=N(COCO),screen=N(0x7fe6ff);
 const add=(m,p=g)=>{p.add(m);return m;};
 const box=(w,h,d,x,y,z,m,p=g)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);return add(b,p);};
 const cyl=(r1,r2,h,x,y,z,m,p=g,seg=16)=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m);b.position.set(x,y,z);return add(b,p);};
 const tube=(pts,rad,m,p=g,seg=6)=>add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(...q))),pts.length*8,rad,seg),m),p);
 // 重複零件：一次畫完。list＝[[x,y,z,sx,sy,sz,rotY]]
 const tm=new THREE.Matrix4(),tq=new THREE.Quaternion(),te=new THREE.Euler(),tp=new THREE.Vector3(),ts=new THREE.Vector3();
 const inst=(geo,mat,list,p=g)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((a,i)=>{tp.set(a[0],a[1],a[2]);ts.set(a[3]??1,a[4]??1,a[5]??1);te.set(a[7]??0,a[6]??0,a[8]??0);tq.setFromEuler(te);im.setMatrixAt(i,tm.compose(tp,tq,ts));});im.instanceMatrix.needsUpdate=true;return add(im,p);};
 const UB=new THREE.BoxGeometry(1,1,1);
 // 符文：用隨機筆畫組出來的抽象刻紋（不是文字，不用字型）
 const glyph=(x,cx,cy,s,rr)=>{const P=[];for(let i=0;i<9;i++)P.push([cx+(i%3-1)*s*.38,cy+(Math.floor(i/3)-1)*s*.42]);const n=3+Math.floor(rr()*3);x.beginPath();let a=Math.floor(rr()*9);for(let i=0;i<n;i++){let b=Math.floor(rr()*9);if(b===a)b=(b+4)%9;x.moveTo(P[a][0],P[a][1]);x.lineTo(P[b][0],P[b][1]);a=rr()<.6?b:Math.floor(rr()*9);}x.stroke();if(rr()<.35){x.beginPath();x.arc(cx,cy,s*.2,0,6.283);x.stroke();}};
 const runeTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineWidth=5;x.lineCap='round';const rr=rng(5);for(let i=0;i<8;i++)glyph(x,32+i*64,64,64,rr);x.lineWidth=2;x.beginPath();x.moveTo(0,10);x.lineTo(512,10);x.moveTo(0,118);x.lineTo(512,118);x.stroke();const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;return t;})();
 const runeM=(c,o=.8,rep=1)=>{const t=runeTex.clone();t.needsUpdate=true;t.repeat.set(rep,1);return new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending,side:2,fog:false});};
 const rune=(w,h,x,y,z,ry,c=TEAL,o=.8,rep=1,p=g)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),runeM(c,o,rep));m.position.set(x,y,z);m.rotation.y=ry;return add(m,p);};
 const arrayTex=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),C=512,rr=rng(9);x.strokeStyle='#fff';x.lineCap='round';
  for(const [R,w] of [[500,6],[470,2],[392,5],[300,2],[286,2],[190,4],[96,3]]){x.lineWidth=w;x.beginPath();x.arc(C,C,R,0,6.2832);x.stroke();}
  x.lineWidth=2;for(let i=0;i<72;i++){const a=i/72*6.2832,r0=i%6?478:470,r1=500;x.beginPath();x.moveTo(C+Math.cos(a)*r0,C+Math.sin(a)*r0);x.lineTo(C+Math.cos(a)*r1,C+Math.sin(a)*r1);x.stroke();}
  x.lineWidth=4;for(let i=0;i<24;i++){const a=(i+.5)/24*6.2832;x.save();x.translate(C+Math.cos(a)*431,C+Math.sin(a)*431);x.rotate(a+1.5708);glyph(x,0,0,62,rr);x.restore();}
  x.lineWidth=3;for(let i=0;i<12;i++){const a=(i+.5)/12*6.2832;x.save();x.translate(C+Math.cos(a)*238,C+Math.sin(a)*238);x.rotate(a+1.5708);glyph(x,0,0,70,rr);x.restore();}
  x.lineWidth=3;for(const k of [0,1]){x.beginPath();for(let i=0;i<=3;i++){const a=i/3*6.2832+k*1.0472-1.5708;x[i?'lineTo':'moveTo'](C+Math.cos(a)*286,C+Math.sin(a)*286);}x.stroke();}
  for(let i=0;i<6;i++){const a=i/6*6.2832;x.beginPath();x.moveTo(C+Math.cos(a)*96,C+Math.sin(a)*96);x.lineTo(C+Math.cos(a)*190,C+Math.sin(a)*190);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;})();

 // ================= 小房間（位置、大小跟原本一樣）=================
 box(11.4,.9,8.4,0,.45,0,hull);box(11.5,.1,.16,0,.9,4.22,teal);box(4,.45,1.4,0,.22,4.9,hull2);box(4,.05,.1,0,.46,5.58,tealD);
 // 後牆：右半是展示牆，左半開門通往大廠房
 const GX0=HALL.gate[0],GX1=HALL.gate[1],GH=4.9;
 box(5.3-GX1,4.5,.8,(5.3+GX1)/2,3.15,-4,hull2);box(GX0+5.3,4.5,.8,(GX0-5.3)/2,3.15,-4,hull2);box(GX1-GX0,5.4-GH,.8,(GX0+GX1)/2,(5.4+GH)/2,-4,hull2);
 box(.16,GH-.9,.9,GX0,(GH+.9)/2,-4,trim);box(.16,GH-.9,.9,GX1,(GH+.9)/2,-4,trim);box(GX1-GX0+.3,.16,.9,(GX0+GX1)/2,GH,-4,trim);
 box(.06,GH-1,.06,GX0+.1,(GH+.9)/2,-3.58,teal);box(.06,GH-1,.06,GX1-.1,(GH+.9)/2,-3.58,teal);box(GX1-GX0-.2,.06,.06,(GX0+GX1)/2,GH-.1,-3.58,teal);rune(GX1-GX0-.6,.34,(GX0+GX1)/2,GH+.28,-3.58,0,TEAL,.9,1);
 box(.4,4.5,7.6,5.5,3.15,-.2,hull);box(.4,4.5,7.6,-5.5,3.15,-.2,hull);   // 左右牆
 box(5.3-GX1-.1,4.3,.08,(5.3+GX1)/2,3.05,-3.6,plate);box(.08,4.3,7,5.12,3.05,0,plate);box(.08,4.3,7,-5.12,3.05,0,plate);   // 內牆面（小件掛這裡）
 box(11.8,.3,8.8,0,5.55,0,hull);box(11.9,.08,.14,0,5.44,4.42,teal);box(.14,.08,8.8,5.92,5.44,0,tealD);box(.14,.08,8.8,-5.92,5.44,0,tealD);   // 屋頂
 for(const [x,z] of [[-5.1,3.9],[5.1,3.9],[-1.9,3.9],[2.4,3.9]]){box(.34,4.5,.34,x,3.15,z,hull2);box(.05,4.3,.05,x,3.15,z+.19,tealD);}box(10.6,.4,.4,0,5.2,3.9,hull2);
 box(.07,3.9,.07,-1.9,3.15,4.1,coco);box(.07,3.9,.07,2.4,3.15,4.1,coco);box(4.3,.07,.07,.25,5.03,4.1,coco);rune(2.4,.3,-3.5,4.75,4.12,0,TEAL,.7,.5);rune(2.4,.3,3.8,4.75,4.12,0,TEAL,.7,.5);
 for(const sx of [-1,1]){rune(6,.36,sx*5.72,4.6,-.2,sx*1.5708,TEAL,.6,1.5);tube([[sx*5.75,1.3,-3.6],[sx*5.78,1.4,0],[sx*5.75,1.3,3.9]],.07,brass);tube([[sx*5.75,1.62,-3.6],[sx*5.78,1.7,0],[sx*5.75,1.62,3.9]],.045,amberD);}
 // 室內：展示層板（位置不變，改成發光邊的金屬架）、工作台、終端機搬到左牆
 for(const y of [2.05,3.8]){box(5,.08,.5,2.3,y,-3.3,trim);box(5,.03,.03,2.3,y-.04,-3.06,teal);}box(.5,.08,4.4,4.8,2.05,-.5,trim);box(.03,.03,4.4,4.56,2.01,-.5,teal);
 box(2.6,.12,1.3,2.6,1.86,.4,plate);box(2.62,.03,.03,2.6,1.9,1.05,teal);for(const [x,z] of[[1.5,-.1],[3.7,-.1],[1.5,.9],[3.7,.9]])box(.1,.95,.1,x,1.37,z,trim);
 box(.1,1,1.5,-5.03,2.75,1.6,plate);const term=box(.04,.86,1.36,-4.96,2.75,1.6,screen);box(.4,.9,.5,-4.8,1.4,1.6,hull2);rune(1.3,.2,-4.93,3.42,1.6,1.5708,TEAL,.8,.5);
 const fhit=new THREE.Mesh(new THREE.BoxGeometry(.7,1.5,1.9),new THREE.MeshBasicMaterial({visible:false}));fhit.position.set(-4.75,2.7,1.6);fhit.userData.id='site';add(fhit);
 const rl=new THREE.PointLight(0xc8fff0,48,15);rl.position.set(.4,4.4,.4);add(rl);const cold=new THREE.PointLight(0x55d0ff,16,8);cold.position.set(-3.9,2.8,1.6);add(cold);
 box(3.4,.06,.5,-1,5.36,.6,N(0xbffff0));box(.5,.06,3.4,3,5.36,-.6,N(0xbffff0));   // 天花板燈條

 // ================= 山門立面：小房間後上方立起來的高牆（從谷地看到的主要外觀）=================
 const fa=new THREE.Group();fa.name='facade';add(fa);const FZ=-4.1,FT=16.2;
 /* 托卡馬克嵌在立面招牌這一層（里子 12/24：「把托卡瑪克放在招牌這層 並跟屋子齊平不要旋轉」「就當作是給煉器房衝能」）：立面和廠房前牆在這裡開一個方洞，洞後面是一個往廠房裡凹進去的艙 */
 const holeWall=(x0,x1,y0,y1,z,th,mat,par)=>{const h=TOKW,bx=(a,b,c,d)=>{if(b-a>.02&&d-c>.02)box(b-a,d-c,th,(a+b)/2,(c+d)/2,z,mat,par);};bx(x0,Math.min(x1,h.x0),y0,y1);bx(Math.max(x0,h.x1),x1,y0,y1);const m0=Math.max(x0,h.x0),m1=Math.min(x1,h.x1);bx(m0,m1,y0,Math.min(y1,h.y0));bx(m0,m1,Math.max(y0,h.y1),y1);};
 holeWall(-7.5,7.5,5.6,FT,FZ,.9,hull,fa);box(15.6,.5,1.3,0,FT+.1,FZ,hull2,fa);box(15.7,.08,.1,0,FT-.2,FZ+.68,teal,fa);
 for(const sx of [-1,1]){box(1.5,FT+1.4,1.5,sx*7.6,(FT+1.4)/2,FZ+.2,hull2,fa);box(.08,FT-1,.08,sx*7.6,(FT+1)/2,FZ+.98,teal,fa);box(.9,.5,.9,sx*7.6,FT+1.6,FZ+.2,trim,fa);const bc=box(.4,.4,.4,sx*7.6,FT+2.1,FZ+.2,teal,fa);ticks.push(t=>{bc.scale.setScalar(.8+.3*Math.sin(t*2.2+sx));});
  tube([[sx*6.5,5.8,FZ+.6],[sx*6.5,9,FZ+.62],[sx*6.3,12,FZ+.62],[sx*5.4,14.6,FZ+.6]],.13,brass,fa);tube([[sx*6.15,5.8,FZ+.6],[sx*6.15,9,FZ+.6],[sx*5.95,11.6,FZ+.6],[sx*5.1,14.2,FZ+.6]],.06,amber,fa);}
 inst(UB,teal,[-4.6,-3.2,3.2,4.6].map(x=>[x,10.6,FZ+.47,.1,7.2,.06]),fa);inst(UB,plate,[-3.9,3.9].map(x=>[x,10.6,FZ+.46,.5,7.6,.1]),fa);
 const fl=new THREE.PointLight(TEAL,26,22);fl.position.set(0,8.6,FZ+4.2);   /* 這盞燈原本照立面中央的雙環徽；現在中央是托卡馬克（半透明的殼被近距離的燈一照會整片過曝），燈往下、往外移，照招牌這一帶 */fa.add(fl);

 // ================= 大廠房（挖進山裡）=================
 const hall=new THREE.Group();hall.name='hall';add(hall);const HX=HALL.x,Z0=HALL.z0,Z1=HALL.z1,HH=HALL.h,FY=.9,ZC=(Z0+Z1)/2,ZL=Z0-Z1,TOP=FY+HH;
 box(HX*2+.8,.4,ZL+.8,0,FY-.2,ZC,plate,hall);                                                      // 地板
 box(HX*2+.8,.5,ZL+.8,0,TOP+.25,ZC,hull,hall);                                                     // 天花板
 box(.5,HH,ZL+.8,-HX-.25,FY+HH/2,ZC,hull,hall);box(.5,HH,ZL+.8,HX+.25,FY+HH/2,ZC,hull,hall);box(HX*2+.8,HH,.5,0,FY+HH/2,Z1-.25,hull,hall);   // 左、右、後牆
 holeWall(GX1,HX,FY,TOP,Z0+.2,.4,hull,hall);holeWall(-HX,GX0,FY,TOP,Z0+.2,.4,hull,hall);holeWall(GX0,GX1,GH,TOP,Z0+.2,.4,hull,hall);   // 前牆（留門）
 // 牆面肋板、青綠燈條、符文帶
 {const ribs=[],strips=[];for(let z=Z1+1.5;z<Z0-.5;z+=3){for(const sx of [-1,1]){ribs.push([sx*(HX-.12),FY+HH/2,z,.24,HH,.5]);strips.push([sx*(HX-.26),FY+HH/2-1,z,.05,HH-4,.09]);}}
  for(let x=-HX+1.5;x<HX;x+=3){ribs.push([x,FY+HH/2,Z1+.12,.5,HH,.24]);strips.push([x,FY+HH/2-1,Z1+.26,.09,HH-4,.05]);}
  inst(UB,hull2,ribs,hall);inst(UB,teal,strips,hall);
  for(const sx of [-1,1])for(const y of [5.2,11.2])rune(ZL-2,.5,sx*(HX-.3),y,ZC,-sx*1.5708,TEAL,.55,5,hall);rune(HX*2-2,.5,0,11.2,Z1+.3,0,TEAL,.55,6,hall);}
 // 天花板桁架、燈
 {const tr=[],lamps=[];for(let z=Z1+2.5;z<Z0;z+=4){tr.push([0,TOP-.45,z,HX*2,.5,.3]);tr.push([0,TOP-1.3,z,HX*2,.16,.16]);for(let x=-HX+1.5;x<HX;x+=3)tr.push([x,TOP-.9,z,.1,.9,.1,0,0,(Math.round((x+HX)/3)%2?.7:-.7)]);for(const x of [-7,0,7])lamps.push([x,TOP-1.42,z,2.6,.07,.22]);}
  for(const x of [-8,-4,0,4,8])tr.push([x,TOP-.6,ZC,.3,.36,ZL]);inst(UB,hull2,tr,hall);inst(UB,N(0x9dffe2),lamps,hall);}
 // 琥珀管線：沿左右牆走三層，轉角有閥門，管裡有光點在流
 {const flow=[];for(const sx of [-1,1]){const x=sx*(HX-.55);for(const [y,rad,m] of [[2.6,.16,brass],[3.15,.09,amber],[9.3,.2,brass],[9.95,.08,amber]]){const m2=box(rad*2,rad*2,ZL-1,x,y,ZC,m,hall);if(m===amber)flow.push([x,y]);}
   for(let z=Z1+3;z<Z0-1;z+=6){cyl(.3,.3,.3,x,2.6,z,trim,hall,10).rotation.x=1.5708;cyl(.34,.34,.34,x,9.3,z,trim,hall,10).rotation.x=1.5708;box(.1,6.5,.1,x,6,z+.5,brass,hall);}
   tube([[x,9.3,Z1+1.2],[x-sx*.6,11.5,Z1+1],[x-sx*2.5,TOP-1.6,Z1+1],[x-sx*6,TOP-1.7,Z1+.9]],.2,brass,hall);tube([[x,9.95,Z1+1.6],[x-sx*.8,12,Z1+1.5],[x-sx*3,TOP-1.2,Z1+1.4],[x-sx*6,TOP-1.3,Z1+1.3]],.08,amber,hall);}
  const dots=inst(new THREE.SphereGeometry(.13,8,6),N(0xffd9a0),Array.from({length:24},()=>[0,0,0]),hall),dm=new THREE.Matrix4();
  ticks.push(t=>{for(let i=0;i<24;i++){const f=flow[i%flow.length],u=((t*.06*(1+(i%3)*.35)+i*.137)%1);dm.makeTranslation(f[0],f[1],Z1+.6+u*(ZL-1.2));dots.setMatrixAt(i,dm);}dots.instanceMatrix.needsUpdate=true;});
  for(const sx of [-1,1]){const al=new THREE.PointLight(AMBER,26,15);al.position.set(sx*(HX-2),4,ZC+sx*4);hall.add(al);}}
 // 天橋：橫跨大廳一道、沿左右牆各一道、後段再一道；欄杆、吊桿、發光踏邊
 {const Y=8,deck=[],edge=[],post=[],rail=[],hang=[];
  const walk=(x0,z0,x1,z1,w)=>{const along=Math.abs(x1-x0)>Math.abs(z1-z0),L=along?Math.abs(x1-x0):Math.abs(z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;deck.push(along?[cx,Y,cz,L,.14,w]:[cx,Y,cz,w,.14,L]);
   for(const s of [-1,1]){const o=s*(w/2);edge.push(along?[cx,Y+.08,cz+o,L,.04,.05]:[cx+o,Y+.08,cz,.05,.04,L]);rail.push(along?[cx,Y+1.05,cz+o,L,.06,.06]:[cx+o,Y+1.05,cz,.06,.06,L]);rail.push(along?[cx,Y+.55,cz+o,L,.04,.04]:[cx+o,Y+.55,cz,.04,.04,L]);
    for(let d=-L/2;d<=L/2+.01;d+=1.5)post.push(along?[cx+d,Y+.55,cz+o,.06,1.05,.06]:[cx+o,Y+.55,cz+d,.06,1.05,.06]);}
   for(let d=-L/2+1.5;d<L/2;d+=4.5)for(const s of [-1,1]){const o=s*(w/2);hang.push(along?[cx+d,(Y+TOP)/2,cz+o,.05,TOP-Y,.05]:[cx+o,(Y+TOP)/2,cz+d,.05,TOP-Y,.05]);}};
  walk(-HX+2.2,-8,HX-2.2,-8,1.7);walk(-HX+2.2,-22,HX-2.2,-22,1.7);walk(-HX+1.4,Z0-.6,-HX+1.4,Z1+.6,1.9);walk(HX-1.4,Z0-.6,HX-1.4,Z1+.6,1.9);
  inst(UB,grate,deck,hall);inst(UB,teal,edge,hall);inst(UB,trim,post,hall);inst(UB,trim,rail,hall);inst(UB,hull2,hang,hall);
  // 上天橋的階梯（左牆邊，靠門這一側）
  const st=[];for(let i=0;i<18;i++)st.push([-HX+3.6+i*.0,FY+.2+i*(Y-FY)/18,Z0-1.4-i*.42,1.4,.08,.36]);inst(UB,grate,st,hall);box(.06,.06,8.2,-HX+2.95,FY+(Y-FY)/2+1,Z0-5,trim,hall).rotation.x=Math.atan2(Y-FY,7.56);box(.06,.06,8.2,-HX+4.25,FY+(Y-FY)/2+1,Z0-5,trim,hall).rotation.x=Math.atan2(Y-FY,7.56);}
 // 垂吊鐵鍊：一條鍊一組鍊環，慢慢晃；有幾條掛著鉤子和自家零件
 {const link=new THREE.TorusGeometry(.11,.028,5,10),cm=S(0x2a2f36,.95,.35),rr=rng(31),spots=[[-8,-6],[-5.5,-11.5],[6,-6.5],[8.5,-12],[-9,-17],[9,-18.5],[-3.5,-20.5],[4,-20],[-6.5,-24],[7,-24],[5.2,-6.2],[-2.6,-10],[2.8,-10.2],[0,-24.2]];
  spots.forEach(([x,z],i)=>{const n=10+Math.floor(rr()*26),ch=new THREE.Group();ch.position.set(x,TOP-1.4,z);hall.add(ch);const L=[];for(let k=0;k<n;k++)L.push([0,-k*.19,0,1,1,1,k%2?1.5708:0]);inst(link,cm,L,ch);
   const y=-n*.19;if(i%3===0){cyl(.05,.05,.3,0,y-.1,0,trim,ch,8);add(new THREE.Mesh(new THREE.TorusGeometry(.16,.04,6,12,4.4),trim),ch).position.set(0,y-.4,0);}
   else if(i%3===1){const pl=box(.9,1.2,.08,0,y-.7,0,S(0x30363e,.9,.3),ch);pl.rotation.y=rr()*3;box(.92,.04,.1,0,y-.25,0,teal,ch).rotation.y=pl.rotation.y;}
   const ph=rr()*6.28,amp=.012+rr()*.02;ticks.push(t=>{ch.rotation.x=Math.sin(t*.5+ph)*amp;ch.rotation.z=Math.cos(t*.37+ph)*amp;});});}
 // 地面低霧：三層慢慢流動的薄霧
 {const fu={t:{value:0}},fg=new THREE.PlaneGeometry(HX*2,ZL);for(let i=0;i<3;i++){const m=new THREE.Mesh(fg,new THREE.ShaderMaterial({uniforms:{t:fu.t,o:{value:i*3.7},a:{value:.2-i*.045}},transparent:true,depthWrite:false,side:2,fog:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float t,o,a;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=v*vec2(7.,6.)+o;float d=n(p+vec2(t*.05,t*.03))*.6+n(p*2.3-vec2(t*.07,0.))*.4;float e=smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x)*smoothstep(0.,.08,v.y)*smoothstep(1.,.92,v.y);gl_FragColor=vec4(mix(vec3(.16,.5,.44),vec3(.5,.85,.78),d),a*smoothstep(.3,.8,d)*e);}'}));
   m.rotation.x=-1.5708;m.position.set(0,FY+.25+i*.38,ZC);m.renderOrder=3;hall.add(m);}ticks.push(t=>{fu.t.value=t;});}
 // ---- 中央煉器環 ----
 const RC=new THREE.Group();RC.position.set(HALL.ring[0],FY,HALL.ring[1]);RC.name='ring';hall.add(RC);
 cyl(HALL.dais,HALL.dais+.35,.36,0,.18,0,hull2,RC,48);add(new THREE.Mesh(new THREE.TorusGeometry(HALL.dais-.1,.06,6,64),teal),RC).rotation.x=1.5708;RC.children[RC.children.length-1].position.y=.38;
 const arr=add(new THREE.Mesh(new THREE.CircleGeometry(HALL.dais-.3,64),new THREE.MeshBasicMaterial({map:arrayTex,color:TEAL,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),RC);arr.rotation.x=-1.5708;arr.position.y=.375;
 const arr2=add(new THREE.Mesh(new THREE.RingGeometry(HALL.dais+.9,HALL.dais+3.2,64),new THREE.MeshBasicMaterial({map:arrayTex,color:0x1c8f74,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),RC);arr2.rotation.x=-1.5708;arr2.position.y=.03;
 {const uv=arr2.geometry.attributes.uv,R=HALL.dais+3.2;for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(uv.getX(i)-.5),.5+(uv.getY(i)-.5));}
 // 巨環：立著的外環（門口看進來是一道圓門）＋繞直軸慢轉的內環，環上嵌一圈發光符節
 const RY=6.4,R1=4.1,ring1=add(new THREE.Mesh(new THREE.TorusGeometry(R1,.36,10,72),hull2),RC);ring1.position.y=RY;
 inst(UB,teal,Array.from({length:36},(_,i)=>{const a=i/36*6.2832;return [Math.cos(a)*R1,RY+Math.sin(a)*R1,.37,.34,.1,.04,0,0,a+1.5708];}),RC);inst(UB,teal,Array.from({length:36},(_,i)=>{const a=i/36*6.2832;return [Math.cos(a)*R1,RY+Math.sin(a)*R1,-.37,.34,.1,.04,0,0,a+1.5708];}),RC);
 for(const sx of [-1,1]){box(.9,RY-.2,.9,sx*(R1+.3),(RY+.5)/2,0,hull,RC);box(1.3,.5,1.3,sx*(R1+.3),.6,0,trim,RC);box(.06,RY-1.4,.06,sx*(R1+.3),(RY+.4)/2,.47,teal,RC);tube([[sx*(R1+.3),RY+.2,0],[sx*(R1+1.2),RY+3,0],[sx*(R1+1.6),TOP-FY-1.6,0]],.12,brass,RC);}
 const ring2=new THREE.Group();ring2.position.y=RY;RC.add(ring2);add(new THREE.Mesh(new THREE.TorusGeometry(3.15,.16,8,64),trim),ring2);{const t2=new THREE.Mesh(new THREE.TorusGeometry(3.15,.2,4,64),runeM(TEAL,.9,10));ring2.add(t2);}
 const ring3=new THREE.Group();ring3.position.y=RY;RC.add(ring3);add(new THREE.Mesh(new THREE.TorusGeometry(2.45,.07,6,56),teal),ring3);
 ticks.push(t=>{ring2.rotation.set(0,t*.22,.35);ring3.rotation.set(t*.31,0,t*.17);arr.rotation.z=t*.05;arr.material.opacity=.7+.2*Math.sin(t*1.3);arr2.rotation.z=-t*.02;});
 // 環心：正在煉的法寶（自家原創的劍胚：下半已成形，上半還是光的骨架，成形線慢慢往上掃）
 const art=new THREE.Group();art.position.y=RY;RC.add(art);
 {const sh=new THREE.Shape();sh.moveTo(0,-1.7);sh.lineTo(.2,-1.5);sh.lineTo(.26,.55);sh.lineTo(.5,.8);sh.lineTo(.16,.9);sh.lineTo(.12,1.25);sh.lineTo(.3,1.5);sh.lineTo(0,1.95);sh.lineTo(-.3,1.5);sh.lineTo(-.12,1.25);sh.lineTo(-.16,.9);sh.lineTo(-.5,.8);sh.lineTo(-.26,.55);sh.lineTo(-.2,-1.5);sh.closePath();
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:1});geo.translate(0,0,-.06);geo.rotateZ(Math.PI);
  const uH={value:0},solid=new THREE.Mesh(geo,S(0x8f9aa6,.95,.22,0x0c3a30,1)),wire=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x9dffe2,wireframe:true,transparent:true,opacity:.55,fog:false}));
  const clip=(mt,above)=>{mt.onBeforeCompile=s=>{s.uniforms.uH=uH;s.vertexShader='varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;');s.fragmentShader='uniform float uH;varying float vH;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif('+(above?'vH<uH':'vH>uH')+')discard;');};mt.customProgramCacheKey=()=>'forge'+above;};clip(solid.material,false);clip(wire.material,true);
  art.add(solid,wire);const line=add(new THREE.Mesh(new THREE.RingGeometry(.5,.62,32),new THREE.MeshBasicMaterial({color:0xd8fff4,transparent:true,opacity:.9,side:2,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),art);line.rotation.x=1.5708;
  ticks.push(t=>{const u=(t*.035)%1,h=-2+u*4;uH.value=h;line.position.y=h;line.scale.setScalar(.7+.5*Math.sin(u*3.14));art.rotation.y=t*.25;art.position.y=RY+Math.sin(t*.7)*.12;});
  art.userData.uH=uH;}
 // 機械臂 ×5：底座、兩節臂、工具頭；對著劍胚伸縮，工具頭射出細光束
 const arms=[];for(let i=0;i<5;i++){const a=(i/5)*6.2832+.63,A=new THREE.Group();A.position.set(Math.cos(a)*(HALL.dais-1),.36,Math.sin(a)*(HALL.dais-1));A.rotation.y=-a+Math.PI;RC.add(A);   // 朝向環心（局部 +x）
  cyl(.55,.7,.5,0,.25,0,trim,A,14);cyl(.4,.4,.5,0,.7,0,hull2,A,14);rune(1.3,.16,0,.3,.71,0,TEAL,.9,.4,A);
  const s1=new THREE.Group();s1.position.y=.95;A.add(s1);cyl(.3,.3,.7,0,0,0,brass,s1,12).rotation.x=1.5708;box(.36,3,.44,0,1.5,0,hull,s1);box(.05,2.6,.46,.19,1.5,0,teal,s1);
  const s2=new THREE.Group();s2.position.y=3;s1.add(s2);cyl(.24,.24,.6,0,0,0,brass,s2,12).rotation.x=1.5708;box(.26,2.1,.32,0,1.05,0,hull2,s2);box(.04,1.7,.34,.14,1.05,0,tealD,s2);
  const s3=new THREE.Group();s3.position.y=2.1;s2.add(s3);cyl(.16,.16,.4,0,0,0,trim,s3,10).rotation.x=1.5708;cyl(.05,.16,.7,0,.35,0,trim,s3,10);const tip=add(new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),N(0xd8fff4)),s3);tip.position.y=.74;
  const beam=add(new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1,6,1,true),new THREE.MeshBasicMaterial({color:0x9dffe2,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),RC);arms.push({s1,s2,s3,tip,beam,ph:i*1.26,hi:i%2===0});}
 {const p0=new THREE.Vector3(),p1=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),d=new THREE.Vector3();
  ticks.push(t=>{for(const A of arms){const w=Math.sin(t*.6+A.ph),w2=Math.sin(t*.9+A.ph*1.7);if(A.hi){A.s1.rotation.z=-.22-.08*w;A.s2.rotation.z=-.62+.14*w+.05*w2;A.s3.rotation.z=-.5+.2*w2;}else{A.s1.rotation.z=-.42-.08*w;A.s2.rotation.z=-.8+.12*w+.05*w2;A.s3.rotation.z=-.3+.2*w2;}   // 高低交錯：三支從上方、兩支從下方對著劍胚
    A.tip.getWorldPosition(p0);RC.worldToLocal(p0);p1.set(0,art.position.y+art.userData.uH.value+(A.hi?.25:-.25)*(1+w2),0);const on=Math.sin(t*2.3+A.ph*3)>-.35;A.beam.visible=on;if(on){d.subVectors(p1,p0);const L=d.length();A.beam.position.copy(p0).addScaledVector(d,.5);A.beam.scale.set(1+.6*Math.random(),L,1+.6*Math.random());A.beam.quaternion.setFromUnitVectors(up,d.normalize());}}});}
 // 火花、環心光
 {const NSP=40,sp=new Float32Array(NSP*3),sv=[];for(let i=0;i<NSP;i++)sv.push([0,0,0,9]);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const pts=add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xbffff0,size:.09,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})),RC);pts.frustumCulled=false;
  const cl=new THREE.PointLight(TEAL,90,30);cl.position.set(0,RY,0);RC.add(cl);const cl2=new THREE.PointLight(0x9dffe2,40,24);cl2.position.set(0,TOP-FY-3,6);RC.add(cl2);
  ticks.push((t,dt)=>{cl.intensity=80+18*Math.sin(t*3.1)+10*Math.sin(t*7.7);const hy=art.position.y+art.userData.uH.value;for(let i=0;i<NSP;i++){const s=sv[i];s[3]+=dt;if(s[3]>.7){s[0]=(Math.random()-.5)*3;s[1]=.5+Math.random()*2.5;s[2]=(Math.random()-.5)*3;s[3]=Math.random()*.3;sp[i*3]=0;sp[i*3+1]=hy;sp[i*3+2]=0;}s[1]-=6*dt;sp[i*3]+=s[0]*dt;sp[i*3+1]+=s[1]*dt;sp[i*3+2]+=s[2]*dt;}sg.attributes.position.needsUpdate=true;});}

 // ================= 外觀加料：管線束、波紋管、機械層次、屋頂（照里子的參考圖抽造型語言；品牌字、型號都不抄）=================
 const ext=new THREE.Group();ext.name='ext';add(ext);
 {const er=rng(123),RT=TOP+.5,V=q=>new THREE.Vector3(q[0],q[1],q[2]);
  // 把很多條管子合成一個網格（一種材質一個 draw call）
  const merge=gs=>{let nv=0,ni=0;for(const q of gs){nv+=q.attributes.position.count;ni+=q.index.count;}const P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let vo=0,io=0;
   for(const q of gs){P.set(q.attributes.position.array,vo*3);Nn.set(q.attributes.normal.array,vo*3);U.set(q.attributes.uv.array,vo*2);const ix=q.index.array;for(let i=0;i<ix.length;i++)I[io+i]=ix[i]+vo;vo+=q.attributes.position.count;io+=ix.length;q.dispose();}
   const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(Nn,3));o.setAttribute('uv',new THREE.BufferAttribute(U,2));o.setIndex(new THREE.BufferAttribute(I,1));return o;};
  // 一條管：ribs＝波紋管（每隔一圈縮一點）；uv.x 換成實際長度，流光才會等速
  const TG=(pts,rad,seg=6,ribs=false)=>{const c=new THREE.CatmullRomCurve3(pts.map(V)),len=c.getLength(),n=Math.max(8,Math.round(len*(ribs?7:2.2))),q=new THREE.TubeGeometry(c,n,rad,seg),P=q.attributes.position,Nm=q.attributes.normal,U=q.attributes.uv;
   for(let i=0;i<P.count;i++){U.setX(i,U.getX(i)*len);if(ribs&&Math.floor(i/(seg+1))%2)P.setXYZ(i,P.getX(i)-Nm.getX(i)*rad*.3,P.getY(i)-Nm.getY(i)*rad*.3,P.getZ(i)-Nm.getZ(i)*rad*.3);}return q;};
  const dark=[],bra=[],rib=[],gT=[],gA=[],collar=[],valve=[];
  // 一束管：同一條路徑，每條偏一點、粗細不一
  const bundle=(path,n,r0,r1,spread,arr=dark)=>{for(let k=0;k<n;k++){const o=[(er()-.5)*spread,(er()-.5)*spread,(er()-.5)*spread*.6];arr.push(TG(path.map((q,i)=>[q[0]+o[0]+(er()-.5)*spread*.25,q[1]+o[1]+(er()-.5)*spread*.25,q[2]+o[2]+(i&&i<path.length-1?(er()-.5)*spread*.3:0)]),r0+er()*(r1-r0),5));}};
  for(const sx of [-1,1]){
   // 鋼纜束：從屋頂翻過簷口，沿立面外緣垂下來，貼著小房間屋頂鑽進去
   const A=[[sx*5.9,RT+.9,-6.2],[sx*5.9,RT+1,-4.2],[sx*6,FT-.4,-3.1],[sx*6.15,12.5,-3.05],[sx*6.2,9,-3],[sx*5.9,6.7,-2.85],[sx*4.7,6.05,-2.4],[sx*4.6,5.9,-.6]];
   bundle(A,8,.05,.1,.42);gT.push(TG(A.map(q=>[q[0]-sx*.3,q[1],q[2]+.16]),.035,5));gA.push(TG(A.map(q=>[q[0]+sx*.12,q[1]+.05,q[2]+.2]),.03,5));
   collar.push([sx*6.15,12.5,-3.05,1,1,1,0,1.5708],[sx*6.2,9,-3,1,1,1,0,1.5708],[sx*6.05,FT-2,-3.08,.9,.9,.9,0,1.5708]);
   // 第二束：塔柱和徽環之間垂成一個 U，再翻回屋頂
   const B=[[sx*6.7,FT+.2,-3.9],[sx*6.5,FT-.9,-3.2],[sx*5.2,FT-2.2,-2.95],[sx*3.7,FT-1.9,-3.05],[sx*2.9,FT-.6,-3.3],[sx*2.7,FT+.5,-4.3]];bundle(B,5,.045,.08,.3);gA.push(TG(B.map(q=>[q[0],q[1]-.2,q[2]+.14]),.03,5));
   // 塔柱外側：粗銅管沿著大廠房前牆走，再上屋頂
   bra.push(TG([[sx*8.5,FT+1,-3.75],[sx*8.5,11.4,-3.75],[sx*9.3,9.9,-3.8],[sx*11.2,9.8,-3.8],[sx*11.5,12,-3.8],[sx*11.5,RT+.3,-3.9],[sx*10.6,RT+.3,-6]],.2,7));
   dark.push(TG([[sx*8.5,FT+.4,-3.45],[sx*8.5,12,-3.45],[sx*9.4,10.5,-3.6],[sx*11,10.4,-3.65],[sx*11.2,RT+.2,-3.7]],.11,6));gT.push(TG([[sx*8.42,FT+.2,-3.3],[sx*8.42,12.3,-3.3],[sx*9.5,10.9,-3.5],[sx*10.8,10.9,-3.55]],.04,5));
   valve.push([sx*9.3,9.9,-3.55],[sx*11.5,12,-3.55]);
   // 小房間屋頂、側牆：波紋管繞下去
   rib.push(TG([[sx*4.6,5.95,-.6],[sx*5,6.1,.6],[sx*4.7,6.1,1.5]],.14,7,true));
   rib.push(TG([[sx*5.4,6,1.9],[sx*5.9,5.9,3],[sx*5.98,5,4],[sx*5.9,3,4.32],[sx*5.9,1.1,4.34]],.1,7,true));gT.push(TG([[sx*5.3,6.1,2.2],[sx*5.75,5.95,3.4],[sx*5.76,5.75,4.45],[sx*5.7,3,4.5],[sx*5.7,1.05,4.5]],.035,5));
   rib.push(TG([[sx*5.95,5.6,-2.6],[sx*6.3,4.4,-1.8],[sx*6.2,2.8,-.8],[sx*6.1,1.6,.4],[sx*6,1.1,1.6]],.13,7,true));}
  // 波紋管糾結：從徽環往兩邊塔柱爬出去，中段鼓出來互相交疊
  for(let i=0;i<10;i++){const sx=i%2?1:-1,a=(-.95+Math.floor(i/2)*.47)+(er()-.5)*.12,cy=12.3,ca=Math.cos(a),sa=Math.sin(a),b=(er()-.5)*1.6;
   rib.push(TG([[sx*ca*2,cy+sa*2,-3.4],[sx*ca*2.9,cy+sa*2.7-.2,-2.75-er()*.25],[sx*4.3,cy+sa*3.4+b*.5,-2.8-er()*.2],[sx*5.6,cy+sa*3.9+b,-2.95],[sx*6.85,cy+sa*4.2+b,-3.2]],.13+er()*.09,7,true));}
  ext.add(new THREE.Mesh(merge(dark),S(0x20252b,.9,.42)),new THREE.Mesh(merge(bra),brass),new THREE.Mesh(merge(rib),S(0x343a42,.88,.36)));
  // 管裡的流光：一段亮帶順著管子跑
  const flowU={t:{value:0}},flowM=c=>new THREE.ShaderMaterial({uniforms:{t:flowU.t,c:{value:new THREE.Color(c)}},fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float t;uniform vec3 c;void main(){float d=fract(v.x*.22-t*.3);float p=smoothstep(0.,.12,d)*smoothstep(.55,.12,d);gl_FragColor=vec4(c*(.3+1.25*p),1.);}'});
  ext.add(new THREE.Mesh(merge(gT),flowM(TEAL)),new THREE.Mesh(merge(gA),flowM(AMBER)));ticks.push(t=>{flowU.t.value=t;});
  inst(new THREE.TorusGeometry(.5,.09,6,16),trim,collar,ext);
  inst(new THREE.TorusGeometry(.3,.045,6,14),S(0x7a2b1c,.7,.5),valve.map(q=>[q[0],q[1],q[2]]),ext);inst(new THREE.CylinderGeometry(.05,.05,.3,6),trim,valve.map(q=>[q[0],q[1],q[2]-.12,1,1,1,0,1.5708]),ext);
  // 檢修平台（徽環下方）＋爬梯
  {const Y=9.35,post=[],bar=[];box(4.6,.1,.95,0,Y,-3.2,grate,ext);box(4.6,.05,.05,0,Y+.06,-2.74,teal,ext);for(let x=-2.3;x<=2.31;x+=.575)post.push([x,Y+.52,-2.76,.05,1,.05]);post.push([-2.3,Y+.52,-3.2,.05,1,.05],[2.3,Y+.52,-3.2,.05,1,.05]);
   bar.push([0,Y+1.02,-2.76,4.65,.05,.05],[0,Y+.55,-2.76,4.65,.035,.035],[-2.3,Y+1.02,-3.2,.05,.05,.9],[2.3,Y+1.02,-3.2,.05,.05,.9]);for(const x of [-1.7,1.7])bar.push([x,Y-.3,-3.3,.08,.5,.7,0,.6]);
   for(const x of [-2.02,-1.58])bar.push([x,7.5,-2.72,.05,3.7,.05]);for(let y=5.9;y<Y;y+=.34)post.push([-1.8,y,-2.72,.44,.035,.035]);inst(UB,trim,post,ext);inst(UB,trim,bar,ext);}
  // 外露齒輪＋橘光管（立面右下）
  {const gear=(R,n,th)=>{const s=new THREE.Shape();for(let i=0;i<n*4;i++){const a=i/(n*4)*6.2832,rr=(i%4<2)?R*1.13:R*.96;s[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr);}s.closePath();const h=new THREE.Path();h.absarc(0,0,R*.3,0,6.2832,true);s.holes.push(h);
     for(let k=0;k<5;k++){const a=k/5*6.2832,p=new THREE.Path();p.absarc(Math.cos(a)*R*.62,Math.sin(a)*R*.62,R*.16,0,6.2832,true);s.holes.push(p);}return new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:10});};
   const gm=S(0x9aa3ad,.95,.25),G=new THREE.Group();G.position.set(4.1,7.5,-3.6);ext.add(G);box(4.2,3.2,.12,0,0,-.02,plate,G);
   const g1=add(new THREE.Mesh(gear(1.05,22,.2),gm),G),g2=add(new THREE.Mesh(gear(.6,13,.2),gm),G),g3=add(new THREE.Mesh(gear(.42,9,.26),S(0x6b5a2a,.95,.3)),G);g1.position.set(-.35,-.1,.1);g2.position.set(1.33,.42,.1);g3.position.set(1.02,-.98,.06);
   cyl(.2,.2,.5,-.35,-.1,.3,trim,G,12).rotation.x=1.5708;cyl(.12,.12,.5,1.33,.42,.3,trim,G,10).rotation.x=1.5708;
   const arcs=[];for(const [R,a0,a1,cx,cy] of [[1.42,1.9,4.6,-.35,-.1],[1.62,2.2,4.1,-.35,-.1],[.95,-.7,1.5,1.33,.42]]){const pts=[];for(let i=0;i<=10;i++){const a=a0+(a1-a0)*i/10;pts.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R,.22]);}arcs.push(TG(pts,.07,6));}
   G.add(new THREE.Mesh(merge(arcs),flowM(0xff7a1a)));const gl=new THREE.PointLight(0xff8a2a,9,7);gl.position.set(0,0,1.2);G.add(gl);
   ticks.push(t=>{g1.rotation.z=t*.25;g2.rotation.z=-t*.25*22/13+.14;g3.rotation.z=-t*.25*22/9;});}
  // 星型排列的汽缸組（立面左下）：中心軸、七支汽缸、每支接一條波紋排氣管到集氣環
  {const E=new THREE.Group();E.position.set(-4.1,7.5,-3.55);ext.add(E);box(4.2,3.2,.12,0,0,-.07,plate,E);cyl(.5,.56,.5,0,0,.25,trim,E,16).rotation.x=1.5708;cyl(.22,.22,.3,0,0,.6,brass,E,12).rotation.x=1.5708;
   const cy=[],hd=[],ex=[];for(let i=0;i<7;i++){const a=i/7*6.2832+.2,c=Math.cos(a),s=Math.sin(a);cy.push([c*.92,s*.92,.25,1,1,1,0,0,a-1.5708]);hd.push([c*1.36,s*1.36,.25,1,1,1,0,0,a-1.5708]);
     const a2=a+.5;ex.push(TG([[c*1.4,s*1.4,.42],[c*1.55,s*1.55,.7],[Math.cos(a2)*1.2,Math.sin(a2)*1.2,.82],[Math.cos(a2+.4)*.62,Math.sin(a2+.4)*.62,.8]],.075,6,true));}
   inst(new THREE.CylinderGeometry(.2,.24,.78,10),hull2,cy,E);inst(new THREE.CylinderGeometry(.25,.25,.16,10),trim,hd,E);E.add(new THREE.Mesh(merge(ex),S(0x343a42,.88,.36)));add(new THREE.Mesh(new THREE.TorusGeometry(.62,.07,6,24),brass),E).position.z=.8;
   const pc=add(new THREE.Mesh(new THREE.CircleGeometry(.16,12),N(TEAL)),E);pc.position.z=.76;ticks.push(t=>{pc.scale.setScalar(.8+.4*Math.abs(Math.sin(t*2.6)));});}
  // 綠液培養槽 ×2（小房間屋頂、招牌兩側）：玻璃筒、發光的靈液、裡面浮著一塊法寶胚
  const GT=[7.3,.62,3.4];for(const sx of [-1,1]){const T=new THREE.Group();T.position.set(sx*GT[0],GT[1],GT[2]);ext.add(T);cyl(1.35,1.6,.62,0,-.3,0,hull2,T,20);cyl(1.45,1.45,.06,0,-.02,0,teal,T,24);/* 底座：接地，不懸空 */cyl(.95,1.05,.35,0,.17,0,trim,T,20);cyl(.95,.85,.4,0,3.3,0,trim,T,20);cyl(.3,.3,.5,0,3.7,0,hull2,T,10);
   const liq=cyl(.72,.72,2.5,0,1.75,0,new THREE.MeshBasicMaterial({color:0x27d99a,transparent:true,opacity:.42,depthWrite:false,fog:false}),T,20);cyl(.8,.8,2.8,0,1.75,0,new THREE.MeshStandardMaterial({color:0xbff5e6,metalness:.1,roughness:.08,transparent:true,opacity:.16,depthWrite:false}),T,20);
   const emb=add(new THREE.Mesh(new THREE.OctahedronGeometry(.34,0),S(0x10161a,.9,.3,0x0c5a46,1)),T);emb.scale.y=1.7;for(const a of [0,2.09,4.19])box(.07,2.9,.07,Math.cos(a)*.86,1.75,Math.sin(a)*.86,trim,T);box(.05,2.4,.05,0,1.75,.84,teal,T);
   ticks.push(t=>{emb.position.y=1.75+Math.sin(t*.8+sx)*.3;emb.rotation.y=t*.4*sx;liq.material.opacity=.36+.1*Math.sin(t*1.4+sx*2);});}
  // 大廠房前牆上緣：散熱鰭片、儀表燈
  {const fins=[],dots=[],dots2=[];for(const sx of [-1,1]){for(let i=0;i<13;i++)for(const y of [11.9,14.1])fins.push([sx*(8.9+i*.21),y,-3.78,.06,1.7,.46]);box(3,.12,.5,sx*10.2,13,-3.8,hull2,ext);box(3,.12,.5,sx*10.2,10.95,-3.8,hull2,ext);box(3,.12,.5,sx*10.2,15,-3.8,hull2,ext);
     for(let i=0;i<7;i++)(i%3?dots:dots2).push([sx*(9+i*.4),13,-3.52,.09,.06,.04]);for(let i=0;i<5;i++)(i%2?dots:dots2).push([sx*7.6,7+i*1.9,FZ+.98,.12,.12,.05]);}
   for(let i=0;i<9;i++)(i%4?dots:dots2).push([-2+i*.5,9.2,-2.72,.1,.05,.04]);inst(UB,S(0x2b3138,.9,.35),fins,ext);inst(UB,N(0x7dffd6),dots,ext);const d2=inst(UB,new THREE.MeshBasicMaterial({color:AMBER,fog:false}),dots2,ext);ticks.push(t=>{d2.material.color.setHex(Math.sin(t*3.1)>-.2?AMBER:0x3a2208);});}
  // 屋頂：高低錯落的機房、冷卻塔、天線、從山裡露出一角的巨環
  {const blocks=[],lines=[];for(const [x,z,w,h,d] of [[7.6,-7.6,6.4,3.2,5.2],[9.3,-8.4,2.6,5.4,2.6],[-9.4,-15,4.6,1.4,7],[4.2,-21,6,2.2,4],[-3.5,-5.6,3,1.3,1.6],[2.6,-5.4,1.6,2.1,1.4],[-10.6,-5.6,1.8,2.6,1.6],[11,-13.5,1.6,1.8,5]]){blocks.push([x,RT+h/2,z,w,h,d]);lines.push([x,RT+h-.12,z+d/2+.02,w,.05,.04]);}
   inst(UB,hull2,blocks,ext);inst(UB,teal,lines,ext);inst(UB,S(0x2b3138,.9,.35),Array.from({length:16},(_,i)=>[-11.3+i*.25,RT+1.9,-15,.06,1,6.4]),ext);
   box(HX*2+1,.3,.5,0,RT+.15,Z0+.1,trim,ext);box(HX*2+1,.06,.06,0,RT+.34,Z0+.38,tealD,ext);
   // 冷卻塔（雙曲線外形）
   const prof=[];for(let i=0;i<=10;i++){const u=i/10;prof.push(new THREE.Vector2(1.05+.75*(u-.62)*(u-.62)*2.6,u*4));}const ctG=new THREE.LatheGeometry(prof,24),ctM=S(0x262c33,.7,.55);ctM.side=2;
   for(const [x,z,s] of [[-7.4,-8.6,1],[-10,-10,.72],[8.2,-14.2,.85]]){const m=add(new THREE.Mesh(ctG,ctM),ext);m.position.set(x,RT,z);m.scale.setScalar(s);const ri=add(new THREE.Mesh(new THREE.TorusGeometry(1.43*s,.05,6,32),teal),ext);ri.rotation.x=1.5708;ri.position.set(x,RT+4*s,z);const r2=add(new THREE.Mesh(new THREE.TorusGeometry(1.08*s,.07,6,32),trim),ext);r2.rotation.x=1.5708;r2.position.set(x,RT+2.4*s,z);}
   bra.length=0;const rp=[TG([[-7.4,RT+.3,-7],[-7.4,RT+.3,-5.4],[-7,RT+.5,-4.4]],.22,7),TG([[-9.2,RT+.3,-10.4],[-6.4,RT+.3,-11.6],[-2,RT+.3,-12.6],[2.5,RT+.3,-12.4],[4.4,RT+.4,-8.2]],.16,7),TG([[-9.3,RT+.25,-9.6],[-8.5,RT+.25,-9.1]],.2,7),TG([[4.4,RT+.3,-11],[2,RT+.3,-13],[1,RT+.6,-15.5]],.24,7),TG([[10.9,RT+.3,-10.3],[10.9,RT+.3,-16],[8.5,RT+.3,-19],[7.2,RT+.5,-20]],.18,7)];ext.add(new THREE.Mesh(merge(rp),brass));
   // 天線
   const mast=[];for(const [x,z,h] of [[9.3,-8.4,6.5],[10.1,-7.6,3.6],[8.5,-9.1,4.4],[-10.6,-5.6,3.2]]){const y0=RT+(x>0?5.4:2.6);mast.push([x,y0+h/2,z,.07,h,.07]);for(let k=1;k<4;k++)mast.push([x,y0+h*k/4,z,.9-k*.2,.04,.04]);}inst(UB,trim,mast,ext);
   const tipM=new THREE.MeshBasicMaterial({color:0xff5a3a,fog:false}),tips=inst(new THREE.SphereGeometry(.1,8,6),tipM,[[9.3,RT+11.95,-8.4],[10.1,RT+9.05,-7.6],[8.5,RT+9.85,-9.1],[-10.6,RT+5.85,-5.6]],ext);ticks.push(t=>{tipM.color.setHex((t%1.6)<.25?0xff5a3a:0x3a0e08);});
   const dish=add(new THREE.Mesh(new THREE.SphereGeometry(1,16,8,0,6.2832,0,.9),hull2),ext);dish.material=S(0x39424c,.9,.32);dish.material.side=2;dish.position.set(6,RT+4.3,-6.4);dish.rotation.set(2.3,0,.3);cyl(.08,.08,1.2,6,RT+3.7,-6.6,trim,ext,8);
   // 巨環的一角：大半埋在廠房裡，上面一段弧從屋頂冒出來，外圈是一塊塊護板，縫裡透青綠光
   const BR=new THREE.Group();BR.position.set(-1.5,RT-3.4,-16.5);BR.rotation.y=.42;ext.add(BR);const R0=8.2;add(new THREE.Mesh(new THREE.TorusGeometry(R0,1.05,10,48,2.2),S(0x101418,.85,.5)),BR).rotation.z=.47;
   const pan=[],seam=[],bolt=[];for(let i=0;i<13;i++){const a=.55+i*.157,c=Math.cos(a),s=Math.sin(a);pan.push([c*(R0+.75),s*(R0+.75),0,1.12,.5,2.5,0,0,a+1.5708]);pan.push([c*(R0-.2),s*(R0-.2),1.02,1.05,1.3,.3,0,0,a+1.5708]);pan.push([c*(R0-.2),s*(R0-.2),-1.02,1.05,1.3,.3,0,0,a+1.5708]);
     const a2=a+.078,c2=Math.cos(a2),s2=Math.sin(a2);seam.push([c2*(R0+.78),s2*(R0+.78),0,.05,.3,2.2,0,0,a2+1.5708]);seam.push([c2*(R0-.2),s2*(R0-.2),1.1,.05,1.1,.06,0,0,a2+1.5708]);bolt.push([c*(R0+1.05),s*(R0+1.05),.9,.5,.16,.3,0,0,a+1.5708]);}
   inst(UB,S(0x8a929b,.55,.48),pan,BR);inst(UB,teal,seam,BR);inst(UB,S(0x8a6a2a,.95,.3),bolt,BR);const bl=new THREE.PointLight(TEAL,22,16);bl.position.set(1,R0+1,3);BR.add(bl);}
  // 排氣口的白汽
  {const em=[[-7.4,RT+4,-8.6,1.2],[-10,RT+2.9,-10,.8],[8.2,RT+3.4,-14.2,.9],[7.6,FT+2,FZ+.2,.4],[-7.6,FT+2,FZ+.2,.4],[5.9,6.2,3.2,.3]],NP=60,pp=new Float32Array(NP*3),st=[];for(let i=0;i<NP;i++){st.push({e:i%em.length,a:er()*3,l:2.4+er()*2});pp[i*3+1]=-99;}
   const sc=document.createElement('canvas');sc.width=sc.height=64;const sx2=sc.getContext('2d'),gr=sx2.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');sx2.fillStyle=gr;sx2.fillRect(0,0,64,64);
   const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pp,3));const sp=add(new THREE.Points(sg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(sc),color:0xcfe8e2,size:2.6,transparent:true,opacity:.2,depthWrite:false,sizeAttenuation:true})),ext);sp.frustumCulled=false;
   ticks.push((t,dt)=>{for(let i=0;i<NP;i++){const s=st[i],e=em[s.e];s.a+=dt;if(s.a>s.l){s.a=0;pp[i*3]=e[0]+(Math.random()-.5)*e[3];pp[i*3+1]=e[1];pp[i*3+2]=e[2]+(Math.random()-.5)*e[3];}else if(pp[i*3+1]>-50){pp[i*3]+=(.35+.2*Math.sin(i))*dt;pp[i*3+1]+=(1.1+.4*Math.cos(i*1.7))*dt;}}sg.attributes.position.needsUpdate=true;});}


 // ================= 屋頂主角：托卡馬克的架高平台，冷卻塔、天線、管線圍著它（里子 12/24：「煉器房屋頂啥東西都沒有太單調了」「把托卡瑪克核融合放在煉器房屋頂」）=================
 // 平台要架高：屋頂前緣有一道比屋頂高的立面，東西放太低從谷地看不到。全部不加燈（場景燈數不能變），亮的地方都用自發光材質。
 {const lite=!!opt.lite,PX=ROOF.px,PZ=ROOF.pz,PY=ROOF.py,PW=10.6,PD=9.4,roofLit=N(TEAL),warm=N(0xff8a3a),red=N(0xff5a3a),st=S(0x232a32,.85,.4),B=[],L=[],G=[];
  // 屋頂四邊勾邊
  L.push([0,RT+.36,Z1+.3,HX*2-.6,.06,.06],[-HX+.3,RT+.36,(Z0+Z1)/2,.06,.06,Z0-Z1-.6],[HX-.3,RT+.36,(Z0+Z1)/2,.06,.06,Z0-Z1-.6]);
  if(!lite){
   // 高塔正面的爬梯
   for(let y=.4;y<5.3;y+=.36)G.push([9.3,RT+y,-7.05,.55,.05,.05]);for(const sx of [-1,1])G.push([9.3+sx*.3,RT+2.7,-7.05,.05,5.4,.05]);}
  // 第二組散熱鰭片（右後方）
  if(!lite)for(let i=0;i<14;i++)B.push([8.6+i*.22,RT+1.1,-22.6,.06,1.6,3.2]);B.push([10,RT+.2,-22.6,3.4,.4,3.6]);
  inst(UB,st,B,ext);inst(UB,roofLit,L,ext);if(G.length)inst(UB,trim,G,ext);
  // 天窗：一排玻璃頂，透出室內熔爐的橘光
  {const fr=[],pn=[];for(let i=0;i<4;i++){const x=-9.4+i*2.1,z=-23.4;fr.push([x,RT+.18,z,2,.36,1.9]);pn.push([x,RT+.38,z,1.7,.04,1.6]);}inst(UB,hull2,fr,ext);inst(UB,warm,pn,ext);ticks.push(t=>{const f=(.62+.2*Math.sin(t*1.7)+.1*Math.sin(t*7.3+1.2))*(1+.6*(g.userData.powK||0));warm.color.setRGB(1*f,.42*f,.12*f);});}
  // 冷卻塔的扇葉（慢轉）
  if(!lite){const fans=[];for(const [x,z,s] of [[-7.4,-8.6,1],[-10,-10,.72],[8.2,-14.2,.85]]){const f=new THREE.Group();f.position.set(x,RT+3.55*s,z);ext.add(f);for(let k=0;k<3;k++){const b=box(2.2*s,.05,.3*s,0,0,0,trim,f);b.rotation.y=k*Math.PI/3;b.rotation.x=.25;}cyl(.18*s,.18*s,.2,0,0,0,st,f,10);fans.push(f);}ticks.push(t=>{fans.forEach((f,i)=>f.rotation.y=t*(.9+i*.25));});}
  // 雷達：後方機房頂上，橫桿天線加小碟，慢慢轉
  {const rd=new THREE.Group();rd.position.set(4.2,RT+2.2,-21);ext.add(rd);cyl(.14,.2,1.8,4.2,RT+3.1,-21,st,ext,8);const hd=new THREE.Group();hd.position.y=1.9;rd.add(hd);box(3,.14,.5,0,0,0,trim,hd);box(3,.5,.06,0,.3,-.2,S(0x2b3138,.9,.35),hd);const d2=add(new THREE.Mesh(new THREE.SphereGeometry(.6,12,6,0,6.2832,0,.9),S(0x39424c,.9,.32)),hd);d2.material.side=2;d2.rotation.x=1.9;d2.position.set(0,.75,0);ticks.push(t=>{hd.rotation.y=t*.5;});}
  // 避雷針：後方兩角，針尖紅燈閃
  {const rods=[],tips=[];for(const sx of [-1,1]){rods.push([sx*(HX-.9),RT+4.5,Z1+.9,.09,9,.09],[sx*(HX-.9),RT+.25,Z1+.9,.6,.5,.6]);for(let k=1;k<4;k++)rods.push([sx*(HX-.9),RT+k*2.2,Z1+.9,.5,.04,.04]);tips.push([sx*(HX-.9),RT+9.1,Z1+.9]);}inst(UB,trim,rods,ext);inst(new THREE.SphereGeometry(.13,8,6),red,tips,ext);ticks.push(t=>{red.color.setHex(((t+.8)%2.2)<.3?0xff5a3a:0x4a1410);});}
  // 嵌入艙：立面的方洞後面往廠房裡凹進去，托卡馬克坐在裡面；洞口一片圓框把方洞收成圓的
  {const W=TOKW,zb=W.zb,dk=S(0x0c0f13,.5,.8),zf=FZ+.45;
   box(W.x1-W.x0+.5,W.y1-W.y0+.5,.12,0,(W.y0+W.y1)/2,zb-.06,hull,ext);for(const sx of [-1,1])box(.25,W.y1-W.y0+.5,Z0-zb,sx*(W.x1+.125),(W.y0+W.y1)/2,(Z0+zb)/2,hull,ext);box(W.x1-W.x0+.5,.25,Z0-zb,0,W.y0-.125,(Z0+zb)/2,hull,ext);box(W.x1-W.x0+.5,.25,Z0-zb,0,W.y1+.125,(Z0+zb)/2,hull,ext);
   box(W.x1-W.x0,W.y1-W.y0,.06,0,(W.y0+W.y1)/2,zb+.04,dk,ext);for(const sx of [-1,1])box(.06,W.y1-W.y0,zf-zb,sx*(W.x1-.03),(W.y0+W.y1)/2,(zf+zb)/2,dk,ext);for(const y of [W.y0+.03,W.y1-.03])box(W.x1-W.x0,.06,zf-zb,0,y,(zf+zb)/2,dk,ext);
   const sh=new THREE.Shape();sh.moveTo(W.x0-.25,W.y0-.25);sh.lineTo(W.x1+.25,W.y0-.25);sh.lineTo(W.x1+.25,W.y1+.25);sh.lineTo(W.x0-.25,W.y1+.25);sh.closePath();const ho=new THREE.Path();ho.absarc(0,W.cy,W.r,0,Math.PI*2,true);sh.holes.push(ho);const bz=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false,curveSegments:40}),hull2);bz.position.z=zf-.1;ext.add(bz);
   const r1=new THREE.Mesh(new THREE.TorusGeometry(W.r+.06,.12,8,64),trim);r1.position.set(0,W.cy,zf+.06);ext.add(r1);const r2=new THREE.Mesh(new THREE.TorusGeometry(W.r+.34,.035,6,64),roofLit);r2.position.set(0,W.cy,zf+.08);ext.add(r2);
   const tk=[];for(let i=0;i<12;i++){const a=i/12*6.2832;tk.push([Math.cos(a)*(W.r+.2),W.cy+Math.sin(a)*(W.r+.2),zf+.1,.34,.1,.1,0,0,a]);}inst(UB,trim,tk,ext);
   // 艙壁上的一圈圈燈環（往裡面縮小），啟動時跟著亮
   for(let i=0;i<3;i++){const rr=new THREE.Mesh(new THREE.TorusGeometry(W.r-.12,.03,6,64),roofLit);rr.position.set(0,W.cy,zf-.5-i*.95);ext.add(rr);}}
  // 管線：從嵌入艙頂上穿出屋頂，接到三座冷卻塔；立面上兩條冷卻液管從圓框兩側接到左右立柱。冷卻液會流動，托卡馬克啟動時流得快、變亮
  {const Q=PLANT,qx0=Q.x-Q.w/2,qx1=Q.x+Q.w/2,qz0=Q.z+Q.d/2,qz1=Q.z-Q.d/2;
   // 墊高機房：一個實心的機房量體，四邊燈條、側面散熱格柵
   box(Q.w,Q.y-RT,Q.d,Q.x,(Q.y+RT)/2,Q.z,hull,ext);box(Q.w+.3,.25,Q.d+.3,Q.x,Q.y-.12,Q.z,hull2,ext);{const ls=[[Q.x,Q.y-.3,qz0+.16,Q.w+.3,.06,.05],[Q.x,Q.y-.3,qz1-.16,Q.w+.3,.06,.05],[qx0-.16,Q.y-.3,Q.z,.05,.06,Q.d+.3],[qx1+.16,Q.y-.3,Q.z,.05,.06,Q.d+.3]],gr=[];for(let i=0;i<7;i++){gr.push([qx0+1+i*1.15,RT+1.6,qz0+.03,.7,1.6,.06]);}for(const sx of [-1,1])for(let i=0;i<4;i++)gr.push([sx>0?qx1+.03:qx0-.03,RT+1.6,qz0-1-i*1.5,.06,1.6,.9]);inst(UB,roofLit,ls,ext);inst(UB,plate,gr,ext);}
   const tp=[TG([[qx0,RT+1.2,-8],[qx0-.8,RT+1.3,-8.1],[-5.6,RT+.6,-8.4],[-7.4,RT+.5,-8.6]],.24,8),TG([[qx0,RT+2,-9.6],[qx0-1.2,RT+2,-9.7],[-8.2,RT+.6,-9.9],[-10,RT+.5,-10]],.2,8),TG([[qx1,RT+1.2,-10],[qx1+.8,RT+1.3,-10.6],[6.4,RT+.6,-13],[8.2,RT+.5,-14.2]],.24,8),TG([[0,RT+1,qz1],[0,RT+1,qz1-.8],[0,RT+.5,-13.5],[0,RT+.4,-16]],.3,8)];ext.add(new THREE.Mesh(merge(tp),brass));
   const fu={t:{value:0},k:{value:0}},flow=new THREE.ShaderMaterial({uniforms:fu,fog:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t,k;void main(){float p=fract(v.x*7.-t);float b=smoothstep(.0,.25,p)*smoothstep(.7,.35,p);gl_FragColor=vec4(vec3(.37,.94,.86)*(.32+.25*b+k*(.15+.6*b)),1.);}'});let ph=0,pt=0;
   const cl=[TG([[qx0,RT+1.55,-8],[qx0-.8,RT+1.65,-8.1],[-5.7,RT+.9,-8.2],[-7.4,RT+.85,-8.4]],.06,5),TG([[qx1,RT+1.55,-10],[qx1+.8,RT+1.65,-10.6],[6.5,RT+.9,-12.8],[8.2,RT+.85,-13.9]],.06,5)];
   /* 電纜：從立面圓框頂上翻過女兒牆，爬上機房正面，分到發電區、變電、資料中心（光點從托卡馬克流向它們） */
   for(const [ex,ez] of [[Q.x-2.6,Q.z-1.6],[Q.x+.2,Q.z+1.2],[Q.x+3,Q.z+1]])cl.push(TG([[ex*.25,TOKW.cy+TOKW.r+.3,FZ+.62],[ex*.4,FT+.5,FZ+.3],[ex*.7,Q.y+.15,qz0+.2],[ex,Q.y+.12,ez]],.07,5));
   for(const sx of [-1,1])cl.push(TG([[sx*(TOKW.r+.3),TOKW.cy,FZ+.62],[sx*4.4,TOKW.cy,FZ+.64],[sx*5.5,TOKW.cy+1.6,FZ+.64],[sx*6.6,TOKW.cy+3.2,FZ+.62]],.07,5),TG([[sx*(TOKW.r+.3),TOKW.cy-.5,FZ+.62],[sx*4.4,TOKW.cy-.6,FZ+.64],[sx*5.5,TOKW.cy-2.4,FZ+.64],[sx*6.6,TOKW.cy-4.4,FZ+.62]],.07,5));
   ext.add(new THREE.Mesh(merge(cl),flow));
   ticks.push(t=>{const k=g.userData.powK||0;ph+=(t-pt)*(.35+2.2*k);pt=t;fu.t.value=ph;fu.k.value=k;});}
  // 燈條亮度：平常微亮，開陣時變亮、跟著脈動
  ticks.push(t=>{const k=g.userData.partyK||0,pk=g.userData.powK||0,f=.5+k*(.75+.35*Math.sin(t*5.2))+pk*(.26+.1*Math.sin(t*3.1)),tf=1+pk*(.1+.05*Math.sin(t*3.1));roofLit.color.setRGB(.37*f,.94*f,.86*f);teal.color.setHex(TEAL).multiplyScalar(tf);});   /* teal 是整棟煉器坊的青綠燈條：托卡馬克啟動時全部亮三成，看起來是它在供電 */}
 }
 // ================= 全息 LILICOCO 招牌（維持 COCO 藍）、門口光門 =================
 const im=signTex.image,sw=4.6,sh=sw*im.height/im.width,kc=document.createElement('canvas');kc.width=im.width;kc.height=im.height;const kx=kc.getContext('2d');kx.drawImage(im,0,0);const kd=kx.getImageData(0,0,kc.width,kc.height),q=kd.data;
 for(let i=0;i<q.length;i+=4){const l=Math.max(q[i],q[i+1],q[i+2]);q[i+3]=l<70?0:Math.min(255,(l-70)*6);}kx.putImageData(kd,0,0);const kt=new THREE.CanvasTexture(kc);kt.colorSpace=THREE.SRGBColorSpace;kt.anisotropy=4;
 const hu={t:{value:0},map:{value:kt},a:{value:1}},holo=new THREE.Group();holo.position.set(.25,6.95,4.5);add(holo);{const sh2=new THREE.Mesh(new THREE.BoxGeometry(sw*1.3,sh*2+1.2,1.6),new THREE.MeshBasicMaterial({visible:false}));sh2.position.copy(holo.position);sh2.userData.id='sign';add(sh2);holo.name='holo';const dr=new THREE.Mesh(new THREE.PlaneGeometry(2.3,3.3),new THREE.MeshBasicMaterial({color:0x58e0ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:2,fog:false}));dr.position.set(-.6,1.75,4.22);add(dr);dr.name='door';}
 for(let i=0;i<9;i++){const u={t:hu.t,map:hu.map,a:{value:i===8?1:.13}};const m=new THREE.Mesh(new THREE.PlaneGeometry(sw,sh),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:2,fog:false,blending:i===8?THREE.NormalBlending:THREE.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D map;uniform float t,a;void main(){vec2 u=v;float gl=step(.985,fract(sin(floor(t*7.)*12.9898)*43758.5));u.x+=gl*.02*sin(v.y*60.);vec4 c=texture2D(map,u);float sc=.72+.28*sin(v.y*220.-t*6.);float fk=.86+.14*sin(t*23.)*sin(t*7.3);gl_FragColor=vec4(c.rgb*sc*fk*1.15,c.a*a*fk);}'}));m.position.z=-(8-i)*.05;holo.add(m);}
 const cone=add(new THREE.Mesh(new THREE.CylinderGeometry(2.3,.12,1.5,20,1,true),new THREE.MeshBasicMaterial({color:COCO,transparent:true,opacity:.07,side:2,depthWrite:false,blending:THREE.AdditiveBlending})));cone.position.set(.25,5.95,4.5);cone.scale.z=.12;cyl(.2,.26,.2,.25,5.75,4.5,trim);
 ticks.push(t=>{hu.t.value=t;holo.position.y=6.95+Math.sin(t*.8)*.06;});
 const hit=new THREE.Mesh(new THREE.BoxGeometry(12,8,9),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=3.5;hit.userData.id='workshop';add(hit);
 g.userData={ext,partyK:0,powK:0,tick:(t,dt)=>{for(const f of ticks)f(t,dt);}};return g;}
