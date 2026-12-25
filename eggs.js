// 藏寶點的場景部分：浮在半空的小玉簡，走近點一下就翻開照片。自發光材質，不加燈。
import {REACH} from './eggs_data.js';
function slipTexture(THREE){const c=document.createElement('canvas');c.width=128;c.height=160;const x=c.getContext('2d');x.shadowColor='#8fffd8';x.shadowBlur=16;x.strokeStyle='#c8ffec';x.lineWidth=3;x.strokeRect(24,24,80,112);x.shadowBlur=0;x.fillStyle='rgba(60,150,125,.5)';x.fillRect(26,26,76,108);
 x.fillStyle='rgba(215,255,240,.8)';x.fillRect(34,34,60,62);x.fillStyle='rgba(40,105,90,.9)';x.beginPath();x.moveTo(34,96);x.lineTo(56,62);x.lineTo(70,80);x.lineTo(80,68);x.lineTo(94,96);x.fill();x.fillStyle='rgba(215,255,240,.55)';x.fillRect(34,108,60,4);x.fillRect(34,118,40,4);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export function placeEggs({THREE,scene,camera,hot,ground,eggs,found,onOpen,calm}){
 if(!eggs.length)return null;const map=slipTexture(THREE),geo=new THREE.PlaneGeometry(.64,.8),hg=new THREE.SphereGeometry(.6,10,8),hm=new THREE.MeshBasicMaterial({visible:false}),p=new THREE.Vector3();
 const list=eggs.map((e,i)=>{const y=ground(e.pos[0],e.pos[1])+e.h,mt=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide}),m=new THREE.Mesh(geo,mt);m.name=e.id;m.position.set(e.pos[0],y,e.pos[1]);
  m.onBeforeRender=(r,sc,cam)=>{/* 大致面向訪客、左右輕擺：整圈自轉時側面只剩一條線，會看不到 */const f=Math.atan2(cam.position.x-e.pos[0],cam.position.z-e.pos[1]);if(calm()){m.rotation.y=f;return;}const t=performance.now()/1000+i*1.7;m.rotation.y=f+Math.sin(t*.7)*.55;m.position.y=y+Math.sin(t*1.1)*.08;};
  const hit=new THREE.Mesh(hg,hm);hit.position.copy(m.position);hit.userData={id:'egg',egg:e.id,go:()=>onOpen(e.id)};
  const cast=hit.raycast;hit.raycast=function(r,out){if(camera.getWorldPosition(p).distanceTo(hit.position)<REACH)cast.call(this,r,out);};
  scene.add(m,hit);hit.updateMatrixWorld();hot.push(hit);return {e,m,hit,mt};});
 const paint=()=>{for(const q of list){const f=found(q.e.id);q.mt.color.setHex(f?0xd8c58e:0xffffff);q.mt.opacity=f?.5:1;}};paint();
 return {list,paint};}
