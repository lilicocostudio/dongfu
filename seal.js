// 鋰烯殿門洞的封印裂痕：2027/1/2 到 1/29 每天（台灣時間 0 點）多一道，共 28 道，舊的位置不變。1/29 之後停在 28 道。
// 只在現有的單色剪影前面疊一張裂紋貼圖。正式版的模型、程式、時間都不在這裡，也不要加進來。
export const CRACKS=28;const DAY=864e5,START=Date.UTC(2027,0,2)-8*36e5;   // 台灣 1/2 00:00
export const crackCount=(now=Date.now())=>Math.max(0,Math.min(CRACKS,Math.floor((now-START)/DAY)+1));
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// 第 i 道（0 起算）：從封印中間往外裂的折線加一兩條分岔。座標 -1..1，每道自己的亂數種子，所以天數增加時舊的不會變
export function crack(i){const r=rng(9173+i*7919),a0=i*2.39996+(r()-.5)*.35,k=i/(CRACKS-1),out=[],end=.42+.5*k*(.75+.25*r());let a=a0,d=.05+.16*r();const main=[[Math.cos(a)*d,Math.sin(a)*d]];
 let x=main[0][0],y=main[0][1];while(Math.hypot(x,y)<end&&main.length<24){a+=(r()-.5)*.95;a+=(a0-a)*.35;const s=.035+.05*r();x+=Math.cos(a)*s;y+=Math.sin(a)*s;main.push([x,y]);}out.push(main);
 for(let b=0,n=1+(r()>.45?1:0);b<n;b++){const j=1+Math.floor(r()*(main.length-2));let [u,v]=main[j],c=a0+(r()>.5?1:-1)*(.5+r()*.6);const br=[[u,v]];for(let q=0,m=2+Math.floor(r()*4);q<m;q++){c+=(r()-.5)*.8;const s=.025+.035*r();u+=Math.cos(c)*s;v+=Math.sin(c)*s;br.push([u,v]);}out.push(br);}return out;}
export function draw(x,S,n){x.clearRect(0,0,S,S);x.lineCap=x.lineJoin='round';const P=v=>[(v[0]*.5+.5)*S,(.5-v[1]*.5)*S];
 for(let i=0;i<n;i++){const fresh=i===n-1;crack(i).forEach((L,b)=>{const line=(w,c)=>{x.strokeStyle=c;for(let j=1;j<L.length;j++){const p=P(L[j-1]),q=P(L[j]);x.lineWidth=w*S/512*(1-.7*j/L.length)*(b?.6:1);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke();}};
  line(11,'rgba(110,150,255,.16)');line(5,'rgba(150,190,255,.4)');line(2.2,fresh?'rgba(255,240,205,1)':'rgba(232,244,255,.95)');});}}   /* 今天新裂的那道偏暖白 */
export function attachCracks(THREE,palace,{phone=false,force=null,calm=()=>false}={}){const seal=palace&&palace.userData.seal;if(!seal)return null;
 const S=phone?512:1024;let mesh=null,cv=null,n=-1;
 const refresh=()=>{const k=force===null?crackCount():Math.max(0,Math.min(CRACKS,force|0));if(k===n)return n;n=k;if(!n){if(mesh)mesh.visible=false;return n;}
  if(!mesh){cv=document.createElement('canvas');cv.width=cv.height=S;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
   mesh=new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.6),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));mesh.name='封印裂痕';mesh.position.z=-7.2;mesh.renderOrder=2;
   mesh.onBeforeRender=()=>{mesh.material.opacity=calm()?.85:.8+.2*Math.sin(performance.now()*.0013);};seal.add(mesh);}
  mesh.visible=true;draw(cv.getContext('2d'),S,n);mesh.material.map.needsUpdate=true;return n;};
 refresh();if(force===null)setInterval(refresh,6e5);   /* 網頁開著過午夜也會多一道 */
 return {refresh,get n(){return n;},get mesh(){return mesh;}};}
