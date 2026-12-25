// 兩隻靈寵的神態（里子 12/26：「洞府內就留下兩隻會動的靈寵吧」）。走路、腳掌釘地在 relics.js 的 roamStep／gait3；這裡補：
// 待機呼吸（脊背一起一伏）、跟著大鼓沉一下、人走近時讓路。每幀在 roamStep 之前呼叫：身體先動，腳的反向運動接著算，所以呼吸和下沉時腳掌不會離地。
export const PET={beat:0,calm:false};   // main.js 每幀寫入：大鼓的力道 0–1（派對陣法、放送、麥克風都算）
/* 裂脊的背：上背沿著身體前後起伏，刃甲和肌肉用同一條式子，不會分開。要在模型進場、編 shader 之前呼叫 */
export function petPrep(r,m){if(r.it.id!=='lieji')return;const u={uPT:{value:0},uPA:{value:0},uPD:{value:0}};r.petU=u;m.traverse(n=>{if(!n.isMesh||!n.parent||n.parent.name!=='body')return;const mt=n.material=n.material.clone();mt.customProgramCacheKey=()=>'petspine';
  mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uPT,uPA,uPD;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float w=smoothstep(.5,.95,position.y);transformed.y+=w*(uPA*sin(uPT+position.x*3.2)+uPD);}');};});}
const BREATH={lieji:{hz:.27,y:.03,z:.024},kexing:{hz:.2,y:.012,z:.01}};
export function petStep(r,dt,t,o){const m=r.model,inner=m&&m.children[0];if(!inner)return;const it=r.it,p=r.pet||(r.pet={b:0,k:0,side:1,cool:0,d:1e9,lit:null});
 if(o.mine){if(!p.rest&&p.y0!==undefined){inner.position.y=r.iy0=p.y0;inner.scale.set(1,1,1);for(const q of p.lit||[])q.m.emissiveIntensity=q.e;p.rest=true;}return;}p.rest=false;
 if(p.y0===undefined)p.y0=r.iy0??inner.position.y;const h=(m.userData.h||1)/m.scale.x,w=r.wk,B=BREATH[it.id]||BREATH.kexing,idle=1-(w?w.mv:0);
 if(!p.lit){p.lit=[];inner.traverse(n=>{if(n.isMesh&&/燈/.test(n.name)&&n.material.emissive&&n.material.emissive.getHex()&&!p.lit.some(q=>q.m===n.material))p.lit.push({m:n.material,e:n.material.emissiveIntensity});});}
 /* 呼吸：吸得快、吐得慢；走路時變淺，不完全停 */
 const u=(t*B.hz+r.ph*.13)%1,br=u<.4?Math.sin(u/.4*Math.PI/2):Math.cos((u-.4)/.6*Math.PI/2),amp=.35+.65*idle;inner.scale.set(1,1+B.y*br*amp,1+B.z*br*amp);
 /* 大鼓：力道往上跳的那一下算一拍，身體往下沉再彈回來，左右輪流 */
 const b=PET.calm?0:PET.beat;if(b>.35&&b>p.b+.12)p.side=-p.side,p.k=Math.min(1,b);p.b=b;p.k*=Math.exp(-dt*6.5);const dip=p.k*(PET.calm?0:1);
 r.iy0=p.y0-h*.05*dip;p.roll=p.side*.022*dip*(.4+.6*idle);for(const q of p.lit)q.m.emissiveIntensity=q.e*(1+1.3*dip);
 if(r.petU){const U=r.petU;U.uPT.value=(t*B.hz*6.2832)%6.2832;U.uPA.value=.028*amp;U.uPD.value=.05*dip;}
 /* 讓路：人在地面、正在靠近、進到身長加三公尺以內，就往旁邊挪。人本來就穿得過牠（不當障礙物），讓路是不擋視線、不卡在身上 */
 if(!w)return;const g=r.g.position,c=o.cam,dx=g.x-c.x,dz=g.z-c.z,d=Math.hypot(dx,dz)||1,near=d<it.size*.5+3,closing=(p.d-d)/Math.max(dt,.001)>.6;p.d=d;p.cool-=dt;
 if(p.cool<=0&&near&&closing&&c.y-g.y<4.5){const a0=Math.atan2(dz,dx);for(const da of [1.15*p.side,-1.15*p.side,.6*p.side,-.6*p.side,0,1.7*p.side,-1.7*p.side]){let good=false;for(const L of [3,2]){const x=g.x+Math.cos(a0+da)*L,z=g.z+Math.sin(a0+da)*L;if(Math.hypot(x-w.hx,z-w.hz)>w.R+3)continue;good=true;for(let s=1;s<=5&&good;s++)good=o.ok(g.x+(x-g.x)*s/5,g.z+(z-g.z)*s/5,r);if(good){w.tx=x;w.tz=z;w.pause=0;w.hurry=1.35;p.cool=5;break;}}if(good&&p.cool>0)break;}if(p.cool<=0)p.cool=1;}
 if(w.pause>0)w.hurry=1;}
/* roamStep 之後：把大鼓的左右晃加上去（roamStep 每幀會重設 rotation.x） */
export function petAfter(r){if(r.pet&&!r.pet.rest&&r.pet.roll)r.model.children[0].rotation.x+=r.pet.roll;}
