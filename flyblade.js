// 腳下那把層羽的材質（flysword.js 用）：深色劍身、兩側刃口亮邊、前段中脊、後段光槽、白色羽片，加一層跟著位置和方向變的反光。
// 自己算反光，不吃場景的燈、不多一張貼圖。最亮壓在 .6，低於光暈的門檻（.82），不會暈開。
export const MARKS=[[0,16,-40,.34,.24,.62],[18,5,-3,.10,.62,.50],[-60,6,-3,.62,.34,.16],[0,3,-3,.36,.26,.66]];   // 反光裡的四個光源：鋰烯殿（藍紫）、煉器坊（青）、劍境（琥珀）、陣眼（紫）：x,y,z,r,g,b
export const VERT='attribute float kind;varying vec3 vL,vW,vS;varying float vK;void main(){vL=position;vK=kind;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vS=normalize(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*w;}';
export const FRAG=`varying vec3 vL,vW,vS;varying float vK;uniform vec3 fogc;uniform vec3 mp[4];uniform vec3 mc[4];
float hw(float z){return z<-.38?(z+.5)*.1334:z<-.26?.016+(z+.38)*.0334:.02;}
vec3 env(vec3 r){vec3 c=mix(fogc+vec3(.02,.03,.06),vec3(.30,.36,.58),smoothstep(-.1,.7,r.y));for(int i=0;i<4;i++){vec3 d=mp[i]-vW;float l=length(d);c+=mc[i]*pow(max(dot(d/l,r),0.),5.)*(24./(12.+l));}return c;}
void main(){vec3 V=normalize(cameraPosition-vW),n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,V)<0.)n=-n;
 float e=max(hw(vL.z),.0004),x=abs(vL.x)/e,s=sign(vL.x),px=fwidth(vL.x)/e,tip=1.-smoothstep(-.335,-.31,vL.z);vec3 c;
 if(vK<.5){float bev=smoothstep(.66,.72,x),gr=(1.-tip)*(1.-smoothstep(.36,.42,x));
  vec3 N=normalize(n+vS*s*(.5*bev+.32*tip*(1.-bev)-.55*gr*x/.4));vec3 r=reflect(-V,N);float f=.42+.5*pow(1.-max(dot(N,V),0.),3.);
  c=vec3(.03,.032,.06)+env(r)*f*(.8+.2*sin(vL.z*70.+r.x*9.));c*=1.-.6*gr;
  c=mix(c,vec3(.34,.34,.46),(1.-tip)*(1.-smoothstep(0.,max(.05,px*1.1),abs(x-.42)))*.8);
  c=mix(c,vec3(.40,.40,.52),tip*(1.-smoothstep(0.,max(.05,px*1.2),x))*.85);
  c=mix(c,vec3(.58,.58,.60),smoothstep(1.-min(.45,max(.11,px*1.7)),1.-min(.2,px*.5),x));}
 else if(vK<1.5)c=vec3(.34,.14,.56);
 else{vec3 r=reflect(-V,n);c=vec3(.26,.26,.33)+env(r)*(.25+.45*pow(1.-max(dot(n,V),0.),2.));}
 gl_FragColor=vec4(min(c,vec3(.6)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export const kindOf=(r,g,b)=>r<.42?0:g/r<.78&&b/r>1.15?1:2;   // 0 劍身、1 光槽、2 羽片和護手（看烤好的顏色分）
export function bladeMaterial(THREE,fogColor){return new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,side:THREE.DoubleSide,uniforms:{fogc:{value:fogColor},mp:{value:MARKS.map(m=>new THREE.Vector3(m[0],m[1],m[2]))},mc:{value:MARKS.map(m=>new THREE.Vector3(m[3],m[4],m[5]))}}});}
