// 手機版點光源最多 6 盞（指揮官mac 12/26 定）：派對陣法 3 盞、晶球大劍 1 盞、離人最近的展品 1 盞（roam）、煉器坊主燈 1 盞（人走進劍境時借去打最近的兵器）。
// 其餘的燈設成 visible=false：three.js 就不把它算進 shader，數量從開場到最後固定，不會中途重編。燈的物件還在，其他程式照樣改它的亮度和顏色，
// 這裡用一片光暈（sprite）照著那盞燈的位置、顏色、亮度頂替；整體再把環境光和半球光補亮。電腦不走這裡。
import * as THREE from 'three';
export function phoneLights({scene,keep,glowTex,hemi,room}){const K=new Set(keep),off=[];scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isPointLight&&!K.has(o))off.push(o);});
 const G=new THREE.Group(),L=[];G.name='phoneGlow';for(const l of off){l.visible=false;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));let inn=false;for(let q=l;q;q=q.parent)if(q===room)inn=true;/* 煉器坊裡的燈離人很近，光暈要小、要淡，不然糊成一片白霧 */s.scale.setScalar(inn?.7:Math.max(1.2,Math.min(7,(l.distance||20)*.2)));G.add(s);L.push([l,s,inn?.16:.42]);}scene.add(G);
 const e0=scene.environmentIntensity,h0=hemi?hemi.intensity:0,put=()=>{scene.environmentIntensity=e0*(on6?2.1*(1+1.1*rm):1);if(hemi)hemi.intensity=h0*(on6?1.9*(1+.9*rm):1);},set=(six,glow=true)=>{on6=six;for(const l of off)l.visible=!six;G.visible=six&&glow;put();};let on6=true,rm=0;set(true);   /* set 只給量測用：同一頁來回切 21／6 盞 */
 return {off:off.length,on:K.size,set,tick(dt,inside){const w=inside?1:0;if(Math.abs(w-rm)>.001){rm+=(w-rm)*Math.min(1,dt*3);put();}/* 走進煉器坊：架上的作品少了頂燈，環境光慢慢補上來 */
  for(const [l,s,mx] of L){const a=Math.min(mx,l.intensity/110);s.visible=a>.012;if(!s.visible)continue;l.getWorldPosition(s.position);s.material.color.copy(l.color);s.material.opacity=a;}}};}
