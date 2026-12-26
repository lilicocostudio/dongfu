// 引路（里子 12/26 封測回饋第十四件）：地上一排會流動的小箭頭，從出生點通往鋰烯殿、劍境、煉器坊、谷地滑索站；
// 煉器坊兩道門（外門、通往大廠房的門洞）加發光門框。全部是自發光材質，不加燈；箭頭合成一個 InstancedMesh（一次繪製）。
// 錄影乾淨版（&clean=1）不顯示箭頭；門框算場景的一部分，照常顯示。
export function buildWayfind({THREE,scene,ws,H,navOK,routes,gate,clean}){
 const g=new THREE.Group();g.name='wayfind';scene.add(g);
 // 箭頭：扁平的 V 形，貼地
 const s=new THREE.Shape();s.moveTo(0,.42);s.lineTo(.34,-.1);s.lineTo(.2,-.2);s.lineTo(0,.14);s.lineTo(-.2,-.2);s.lineTo(-.34,-.1);s.closePath();
 const geo=new THREE.ShapeGeometry(s);geo.rotateX(-Math.PI/2);   // 尖端朝 -z
 const pts=[];for(const r of routes){let acc=0;for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));
   for(let d=(i?0:1.2);d<L;d+=1.7){const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L;if(navOK(x,z))pts.push([x,H(x,z)+.07,z,yaw,(acc+d)*.42]);}acc+=L;}}
 const u={t:{value:0}},mat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:'attribute float ph;varying float vp;void main(){vp=ph;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t;varying float vp;void main(){float k=.5+.5*sin(t*2.2-vp);k=k*k*k;gl_FragColor=vec4(vec3(.62,.86,.74)*(.24+.62*k),1.);}'});   /* 亮度壓低，疊在暖橘地塊上也不會過曝 */
 const im=new THREE.InstancedMesh(geo,mat,Math.max(1,pts.length)),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),ph=new Float32Array(Math.max(1,pts.length));
 pts.forEach((p,i)=>{m.compose(new THREE.Vector3(p[0],p[1],p[2]),q.setFromEuler(e.set(0,p[3],0)),new THREE.Vector3(1.7,1,1.7));im.setMatrixAt(i,m);ph[i]=p[4];});im.count=pts.length;im.instanceMatrix.needsUpdate=true;
 geo.setAttribute('ph',new THREE.InstancedBufferAttribute(ph,1));im.frustumCulled=false;im.renderOrder=2;im.onBeforeRender=()=>{u.t.value=performance.now()/1000;};im.visible=!clean;g.add(im);
 // 門框：兩根柱、一根楣
 const fm=new THREE.MeshBasicMaterial({color:0x5fd9c2,fog:false}),frame=(w,h,t=.07)=>{const f=new THREE.Group(),bx=(sx,sy,x,y)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,t),fm);b.position.set(x,y,0);f.add(b);};bx(t,h,-w/2,h/2);bx(t,h,w/2,h/2);bx(w+t,t,0,h);return f;};
 const frames=[];
 {const d=ws.userData.door;if(d&&d.parent){const p=d.geometry&&d.geometry.parameters,w=(p&&p.width||2.3)+.22,h=(p&&p.height||3.3)+.12,f=frame(w,h);f.position.copy(d.position);f.position.y-=(p&&p.height||3.3)/2;f.quaternion.copy(d.quaternion);f.translateZ(.06);d.parent.add(f);frames.push(f);}}
 if(gate){const w=gate.x1-gate.x0,cx=(gate.x0+gate.x1)/2;for(const z of gate.z){const f=frame(w,gate.h);f.position.set(cx,.02,z);ws.add(f);frames.push(f);}}
 return {group:g,arrows:im,frames,count:pts.length,show(v){im.visible=!!v;}};}
