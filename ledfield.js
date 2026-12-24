// 洞府燈陣的布線：照洞府的地形現場算出來的原創布局，不讀任何燈位檔。
// 燈條只有兩種，每一條都是閃電形的折線（不規則折角、長短不一、偶爾分岔）：
//   1. 垂直：貼著環形山壁從山腳往上竄、竄過稜線再往天上伸；山脊上的高燈塔；鋰烯殿兩側斜向上的光羽
//   2. 懸掛：燈塔頂端之間拉鋼索，從鋼索往下垂
// 回傳的格式跟燈效引擎（party.js）吃的一樣：n、p（除以 scale 之後的座標）、s（第幾條）、a（在這條上的位置 0–1）、len、k（1＝燈塔，雷會從這裡劈）
// 另外多給：scale、order（開陣時長出來的先後 0–1）、towers（燈塔位置，給碰撞和塔身用）、cables（鋼索的折線）
export function buildLedField({H,center,groundY,mobile,skip}){
 let seed=20261224;const R=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
 const SCALE=10,SP=mobile?1.4:.7,CX=center.x,CZ=center.z,strips=[],towers=[],cables=[];
 const sub=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len3=v=>Math.hypot(v[0],v[1],v[2]);
 // 閃電形折線：不在正中間切、每次往旁邊推的量不一樣；越切越細
 const zig=(A,B,disp,depth=5)=>{const pts=[A,B];const go=(i,d,lv)=>{if(lv<=0)return 0;const a=pts[i],b=pts[i+1],L=len3(sub(a,b));if(L<1.4)return 0;const t=.28+R()*.44,dir=sub(a,b),up=Math.abs(dir[1])/L>.9?[1,0,0]:[0,1,0];
    let px=dir[1]*up[2]-dir[2]*up[1],py=dir[2]*up[0]-dir[0]*up[2],pz=dir[0]*up[1]-dir[1]*up[0];const pl=Math.hypot(px,py,pz)||1;px/=pl;py/=pl;pz/=pl;const qx=(dir[1]*pz-dir[2]*py)/L,qy=(dir[2]*px-dir[0]*pz)/L,qz=(dir[0]*py-dir[1]*px)/L;
    const s1=(R()-.5)*2*d*(R()<.25?1.7:1),s2=(R()-.5)*d*.9;pts.splice(i+1,0,[a[0]+dir[0]*t+px*s1+qx*s2,a[1]+dir[1]*t+py*s1+qy*s2,a[2]+dir[2]*t+pz*s1+qz*s2]);
    const n1=go(i,d*.52,lv-1);const n2=go(i+1+n1,d*.52,lv-1);return 1+n1+n2;};go(0,disp,depth);return pts;};
 // 不穿進地形：每個點至少離地 lift
 const clear=(pts,lift)=>pts.map(q=>[q[0],Math.max(q[1],H(q[0],q[2])+lift),q[2]]);
 // 折線照固定間距取燈點（折角保留）
 const sample=poly=>{const out=[poly[0]];let need=SP;for(let i=0;i<poly.length-1;i++){const a=poly[i],b=poly[i+1],d=sub(a,b),L=len3(d);let s=need;while(s<=L){out.push([a[0]+d[0]*s/L,a[1]+d[1]*s/L,a[2]+d[2]*s/L]);s+=SP;}need=s-L;}return out;};
 const add=(poly,kind,ord0,ord1)=>{const pts=sample(poly).map(q=>[q[0],Math.max(q[1],H(q[0],q[2])+.6),q[2]]);if(pts.length<4)return null;const s={pts,kind,ord0,ord1,len:(pts.length-1)*SP};strips.push(s);return s;};
 const branch=(poly,kind,ord,n,lenK,out)=>{for(let k=0;k<n;k++){const i=1+Math.floor(R()*(poly.length-2)),a=poly[i],L=lenK*(.5+R()),an=R()*6.283,up=.2+R()*.8;const e=[a[0]+Math.cos(an)*L*.8+(out?out[0]*L*.4:0),a[1]+L*up,a[2]+Math.sin(an)*L*.8+(out?out[1]*L*.4:0)];add(clear(zig(a,e,L*.22,3),.7),kind,ord,Math.min(1,ord+.08));}};
 const ang=d=>d*Math.PI/180,inGap=d=>skip.some(([a,b])=>a<=b?(d>=a&&d<=b):(d>=a||d<=b));
 // ---- 1a. 山壁上的垂直燈條 ----
 for(let d=4;d<360;d+=(mobile?9:6.7)+R()*4){if(inGap(d))continue;const c=Math.cos(ang(d)),s=Math.sin(ang(d));let r0=13;while(r0<40&&H(CX+c*r0,CZ+s*r0)<1.2)r0+=.4;if(r0>=40)continue;
  let r1=r0,top=H(CX+c*r0,CZ+s*r0);for(let r=r0;r<r0+14;r+=.5){const h=H(CX+c*r,CZ+s*r);if(h>top+.05){top=h;r1=r;}}
  const tx=-s,tz=c,ctrl=[];const steps=6;for(let i=0;i<=steps;i++){const r=r0-.6+(r1-r0+.6)*i/steps,w=(R()-.5)*(i&&i<steps?5:1.5);const x=CX+c*r+tx*w,z=CZ+s*r+tz*w;ctrl.push([x,H(x,z)+.9,z]);}
  const mast=5+R()*11,mx=CX+c*(r1+1.5)+tx*(R()-.5)*4,mz=CZ+s*(r1+1.5)+tz*(R()-.5)*4;ctrl.push([mx,H(mx,mz)+mast,mz]);
  let poly=[];for(let i=0;i<ctrl.length-1;i++){const seg=zig(ctrl[i],ctrl[i+1],len3(sub(ctrl[i],ctrl[i+1]))*.2,3);if(i)seg.shift();poly=poly.concat(seg);}poly=clear(poly,.75);
  const o0=.12+.2*R();add(poly,0,o0,o0+.45);if(R()<.6)branch(poly.slice(Math.floor(poly.length*.5)),0,o0+.4,1+(R()<.4?1:0),5,[c,s]);}
 // ---- 1b. 山脊上的高燈塔 ----
 const TA=[26,56,86,116,146,176,206,231,307,323];
 TA.forEach((d,ti)=>{const c=Math.cos(ang(d)),s=Math.sin(ang(d)),r=27+R()*3,x=CX+c*r,z=CZ+s*r,g=H(x,z),h=25+R()*15,topP=[x+(R()-.5)*3,g+h,z+(R()-.5)*3];
  const poly=clear(zig([x,g+.6,z],topP,h*.11,5),.6);const o0=.3+.25*R();add(poly,1,o0,o0+.5);
  const nf=4+Math.floor(R()*3);for(let k=0;k<nf;k++){const an=R()*6.283,L=5+R()*5,e=[topP[0]+Math.cos(an)*L*.9,topP[1]+L*(.15+R()*.75),topP[2]+Math.sin(an)*L*.9];add(zig(topP,e,L*.2,3),1,o0+.5,o0+.62);}
  towers.push({x,z,g,h,top:topP,d});});
 // ---- 2. 懸掛：塔頂之間拉鋼索，往下垂的閃電 ----
 for(let i=0;i<towers.length;i++){const A=towers[i],B=towers[(i+1)%towers.length],a=[A.top[0],A.top[1]-1.5,A.top[2]],b=[B.top[0],B.top[1]-1.5,B.top[2]],span=len3(sub(a,b)),sag=span*.1,line=[];
  for(let k=0;k<=20;k++){const u=k/20;line.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*4*u*(1-u),a[2]+(b[2]-a[2])*u]);}cables.push(line);
  const open=inGap((A.d+((B.d-A.d+360)%360)/2)%360),nh=Math.max(2,Math.round(span/(open?5:2.6)));
  for(let k=1;k<nh;k++){const u=(k+(R()-.5)*.5)/nh,q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*4*u*(1-u),a[2]+(b[2]-a[2])*u],drop=open?4+R()*4:6+R()*12;
   const e=[q[0]+(R()-.5)*drop*.35,q[1]-drop,q[2]+(R()-.5)*drop*.35],poly=clear(zig(q,e,drop*.2,4),2.5),o0=.72+.2*R();add(poly,0,o0,Math.min(1,o0+.2));if(R()<.3)branch(poly,0,o0+.15,1,drop*.3,null);}}
 // ---- 1c. 鋰烯殿兩側斜向上的光羽 ----
 for(const sx of [-1,1])for(let k=0;k<3;k++){const a=[sx*(18.5+k*2.2),0,-38-k*2.5],b=[sx*(27+k*7),27+k*8+R()*4,-45-k*3];a[1]=H(a[0],a[2])+.8;add(clear(zig(a,b,len3(sub(a,b))*.1,5),.75),0,.4+k*.08,.85+k*.05);}
 // ---- 打包 ----
 let n=0;for(const s of strips)n+=s.pts.length;const p=new Float32Array(n*3),sI=new Int16Array(n),aA=new Float32Array(n),lA=new Float32Array(n),kA=new Int8Array(n),order=new Float32Array(n);let o=0;
 strips.forEach((s,si)=>{const m=s.pts.length;for(let i=0;i<m;i++,o++){const q=s.pts[i];p[o*3]=(q[0]-CX)/SCALE;p[o*3+1]=(q[1]-groundY)/SCALE;p[o*3+2]=-(q[2]-CZ)/SCALE;sI[o]=si;aA[o]=i/(m-1);lA[o]=s.len/SCALE;kA[o]=s.kind;order[o]=s.ord0+(s.ord1-s.ord0)*i/(m-1);}});
 return {n,p,s:sI,a:aA,len:lA,k:kA,order,scale:SCALE,towers,cables,strips:strips.length};}
