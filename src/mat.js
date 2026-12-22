import * as THREE from 'three';
export const G={ // shared uniforms
 uTime:{value:0},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},
 uFlash:{value:0},uFlashDir:{value:new THREE.Vector3(0,1,0)},uFlashCol:{value:new THREE.Color(.7,.8,1)},
 uHeadPos:{value:new THREE.Vector3()},uHeadDir:{value:new THREE.Vector3(1,0,0)},uHeadI:{value:0},
 uFillDir:{value:new THREE.Vector3(0,0,1)},uFillCol:{value:new THREE.Color(0,0,0)},
 uFogCol:{value:new THREE.Color(.1,.1,.1)},uFogDen:{value:0},uFogSun:{value:new THREE.Color(0,0,0)},uFogH:{value:new THREE.Vector2(0,0)},
 uEnv:{value:null},uEnvI:{value:1},uTW:{value:new THREE.Matrix3()},uNoise:{value:null},
 uShadow:{value:null},uShM:{value:new THREE.Matrix4()},uShOn:{value:0},uWet:{value:0},uClip:{value:-1e9},uWind:{value:1},uRainOn:{value:0},uJit:{value:0}
};
export const LIB=/*glsl*/`
precision highp float;precision highp sampler2DShadow;
uniform float uJit;
uniform float uTime,uFlash,uHeadI,uFogDen,uEnvI,uShOn,uWet,uClip,uWind,uRainOn;
uniform vec3 uSunDir,uSunCol,uFlashDir,uFlashCol,uHeadPos,uHeadDir,uFogCol,uFogSun,uFillDir,uFillCol;uniform vec2 uFogH;
uniform sampler2D uEnv,uNoise;uniform mat3 uTW;uniform sampler2DShadow uShadow;uniform mat4 uShM;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 envS(vec3 d,float lod){d=uTW*d;vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/PI);return textureLod(uEnv,uv,lod).rgb*uEnvI;}
float ign(vec2 p){p+=uJit;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadowAt(vec3 P,vec3 N){
 if(uShOn<.5)return 1.;
 vec4 q=uShM*vec4(P+N*.012,1.);vec3 c=q.xyz/q.w*.5+.5;
 if(any(lessThan(c.xy,vec2(.002)))||any(greaterThan(c.xy,vec2(.998)))||c.z>1.)return 1.;
 float a=ign(gl_FragCoord.xy)*6.283,s=0.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*(1./1000.);c.z-=.0009;
 s+=texture(uShadow,vec3(c.xy+r*vec2(.6,.2),c.z));s+=texture(uShadow,vec3(c.xy+r*vec2(-.5,.7),c.z));s+=texture(uShadow,vec3(c.xy+r*vec2(-.3,-.8),c.z));s+=texture(uShadow,vec3(c.xy+r*vec2(.9,-.5),c.z));s+=texture(uShadow,vec3(c.xy+r*vec2(-1.2,-.1),c.z));
 return s*.2;}
vec3 ggx(vec3 N,vec3 V,vec3 L,vec3 F0,float a){vec3 H=normalize(V+L);float nh=sat(dot(N,H)),nl=sat(dot(N,L)),nv=max(dot(N,V),.03),vh=sat(dot(V,H));float a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(PI*d*d);float k=a*.5;float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);return min(D*g*nl,40.)*(F0+(1.-F0)*pow(1.-vh,5.));}
struct S{vec3 P,N,V,alb,emi;float rough,metal,trans,ao,sh,wrap,se;};
vec3 bump(vec3 P,vec3 N,float h,float k){vec3 x=dFdx(P),y=dFdy(P);float hx=dFdx(h),hy=dFdy(h);vec3 a=cross(y,N),b=cross(N,x);float d=dot(x,a);return normalize(abs(d)*N-sign(d)*(hx*a+hy*b)*k);}
vec3 lit(S s,vec3 L,vec3 C,float sh){float nl=dot(s.N,L);float d=sat((nl+s.wrap)/(1.+s.wrap));vec3 F0=mix(vec3(.04),s.alb,s.metal);vec3 df=s.alb*(1.-s.metal);
 vec3 c=df*d*sh;c+=df*s.trans*(sat(-nl)*.75+.35*pow(sat(dot(-s.V,L)),4.))*mix(sh,1.,.35);c+=ggx(s.N,s.V,L,F0,max(s.rough*s.rough,.01))*sh;return c*C;}
vec3 fogIt(vec3 c,vec3 P){vec3 d=P-cameraPosition;float l=length(d);d/=max(l,1e-4);float hy=dot(uTW[0]*0.+vec3(uTW[0][1],uTW[1][1],uTW[2][1]),P);
 float f=1.-exp(-l*uFogDen*(uFogH.y>0.?exp(-max(hy-uFogH.x,-20.)*uFogH.y):1.));float m=pow(sat(dot(d,uSunDir)),6.);return mix(c,uFogCol+uFogSun*m+uFlash*uFlashCol*.10*(.35+.65*pow(sat(dot(d,uFlashDir)),2.)),f);}
vec3 shade(S s){
 vec3 F0=mix(vec3(.04),s.alb,s.metal);float nv=sat(dot(s.N,s.V));vec3 R=reflect(-s.V,s.N);
 vec3 F=F0+(max(vec3(1.-s.rough),F0)-F0)*pow(1.-nv,5.);
 vec3 c=s.alb*(1.-s.metal)*envS(s.N,6.2)*s.ao;c+=envS(R,s.rough*6.5)*F*mix(s.ao,1.,.3)*s.se;
 c+=lit(s,uSunDir,uSunCol,s.sh);
 c+=lit(s,uFillDir,uFillCol,s.ao);
 if(uFlash>.001)c+=lit(s,uFlashDir,uFlashCol*uFlash,.35+.65*s.ao);
 if(uHeadI>.001){vec3 h=uHeadPos-s.P;float d2=dot(h,h);vec3 L=h/sqrt(d2);float a=dot(-L,uHeadDir);float sp=smoothstep(.80,.985,a)+.05*smoothstep(.2,.9,a);c+=lit(s,L,vec3(1.,.78,.48)*uHeadI*sp/(d2+.25),1.);}
 return c+s.emi;}
`;
const VERT=/*glsl*/`
precision highp float;
uniform float uTime,uWind;uniform sampler2D uNoise;
invariant gl_Position;
varying vec3 vP,vN,vL;varying vec2 vUv;varying vec4 vC;varying vec4 vF;
#ifdef INST
attribute vec4 aC;attribute vec4 aF;
#endif
#ifdef VCOL
attribute vec4 aVC;
#endif
VDECL
void main(){
 mat4 M=modelMatrix;vC=vec4(1.);vF=vec4(0.);
 #ifdef INST
 M=modelMatrix*instanceMatrix;vC=aC;vF=aF;
 #endif
 #ifdef VCOL
 vC=aVC;
 #endif
 vec3 p=position,n=normal;vUv=uv;vL=position;
 VCODE
 vec4 w=M*vec4(p,1.);
 WCODE
 vP=w.xyz;
 mat3 m=mat3(M);vN=m[0]*(n.x/dot(m[0],m[0]))+m[1]*(n.y/dot(m[1],m[1]))+m[2]*(n.z/dot(m[2],m[2]));
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
export function mkMat(o={}){
 const u={...G,uAlb:{value:new THREE.Color(...(o.alb||[.8,.8,.8]))},uRough:{value:o.rough??.6},uMetal:{value:o.metal??0},uTrans:{value:o.trans??0},uWrap:{value:o.wrap??0},uMask:{value:o.world?1:0},...(o.uniforms||{})};
 const defs={...(o.inst?{INST:1}:{}),...(o.vcol?{VCOL:1}:{}),...(o.defines||{})};
 const vs=VERT.replace('VDECL',o.vdecl||'').replace('VCODE',o.vert||'').replace('WCODE',o.wvert||'');
 const m=new THREE.ShaderMaterial({uniforms:u,defines:defs,side:o.side??THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??!o.transparent,vertexShader:vs,
 fragmentShader:LIB+/*glsl*/`
 varying vec3 vP,vN,vL;varying vec2 vUv;varying vec4 vC;varying vec4 vF;
 uniform vec3 uAlb;uniform float uRough,uMetal,uTrans,uWrap,uMask;
 ${o.decl||''}
 void main(){
  if(dot(vP,vec3(0.,1.,0.))<uClip)discard;
  S s;s.P=vP;s.V=normalize(cameraPosition-vP);s.N=normalize(vN);if(!gl_FrontFacing)s.N=-s.N;s.alb=uAlb*vC.rgb;s.rough=uRough;s.metal=uMetal;s.trans=uTrans;s.wrap=uWrap;s.ao=1.;s.emi=vec3(0.);s.sh=1.;s.se=1.;float alpha=1.;
  ${o.frag||''}
  s.rough=mix(s.rough,min(s.rough,.32),uWet*${(o.wet??.5).toFixed(2)});
  s.sh=shadowAt(s.P,s.N);
  vec3 c=shade(s);
  ${o.post||''}
  c=fogIt(c,s.P);
  gl_FragColor=vec4(min(c,vec3(60.)),${o.transparent?'alpha':'uMask'});
 }`});
 if(o.transparent){m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor}
 const d=new THREE.ShaderMaterial({uniforms:u,defines:defs,side:THREE.DoubleSide,vertexShader:vs,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});d.colorWrite=false;m.userData.depth=d;const pr=new THREE.ShaderMaterial({uniforms:u,defines:defs,side:m.side,vertexShader:vs,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});pr.colorWrite=false;m.userData.pre=pr;
 return m}

// depth pre-pass twin: shares geometry and instances, drawn first so hidden fragments are never shaded
export function addPre(root){const L=[];root.traverse(m=>{if(m.isInstancedMesh&&m.material.userData.pre&&!m.userData.isPre)L.push(m)});for(const m of L){const q=new THREE.InstancedMesh(m.geometry,m.material.userData.pre,m.count);q.instanceMatrix=m.instanceMatrix;q.frustumCulled=false;q.renderOrder=-1;q.userData.isPre=true;q.userData.noReflect=m.userData.noReflect;m.add(q)}}
