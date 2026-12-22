import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {G,LIB,mkMat} from './mat.js';
const LIBV=LIB.slice(0,LIB.indexOf('float shadowAt'))+LIB.slice(LIB.indexOf('vec3 fogIt'),LIB.indexOf('vec3 shade('));
import {V,rng,lerp,ss,clamp,fbm2,ridge2,noise2} from './util.js';
export const STORM_SKY=/*glsl*/`
uniform vec4 uBrk;uniform vec3 uBrkCol;uniform float uSkyI;
vec3 sky(vec3 d){float y=max(d.y,0.);vec2 hd=normalize(d.xz+1e-5);
 vec3 c=mix(vec3(.115,.150,.178),vec3(.020,.028,.040),pow(smoothstep(0.,.6,y),.55));
 vec2 p=d.xz/(max(d.y,0.)+.16);float t=uTime*.0045;
 vec2 w=vec2(texture2D(uNoise,p*.031+t).r,texture2D(uNoise,p*.031+vec2(.37,.11)-t).g)-.5;
 vec2 q=p*.052+w*.16+t*vec2(-1.4,.4);
 #ifdef ENV
 #define TX(a) textureLod(uNoise,a,2.)
 #else
 #define TX(a) texture2D(uNoise,a)
 #endif
 float a=TX(q).r,b=TX(q*2.7+w*.25).g,e=TX(q*7.3+w*.5+t*2.).r;float den=a*.60+b*.28+e*.12;
 vec2 ld=vec2(.35,-.8)*.016;float a2=TX(q+ld).r,b2=TX(q*2.7+w*.25+ld*2.7).g;float lit=clamp((den-(a2*.60+b2*.28+.06))*7.+.42,0.,1.);
 float cov=smoothstep(.30,.62,den);
 vec3 dark=mix(vec3(.030,.040,.052),vec3(.012,.017,.025),y),lt=mix(vec3(.21,.26,.295),vec3(.085,.11,.135),smoothstep(0.,.5,y));
 vec3 cl=mix(dark,lt,lit*lit*.85+.06);c=mix(c*1.05,cl,cov*smoothstep(-.01,.10,d.y+.03));
 // brighter storm-light slot on the horizon
 c+=vec3(.20,.245,.255)*exp(-abs(d.y-.02)*16.)*(.45+.55*TX(hd*.33+vec2(d.y*1.3,.2-d.y*.8)).r)*1.0;
 // rain shafts
 float sh=TX(hd*1.0+d.y*vec2(.12,.06)+.3).g;c*=mix(1.,.62+.75*sh,exp(-y*5.));
 c*=uSkyI;
 if(uFlash>.001){float an=max(dot(d,uTW*uFlashDir),0.);c+=uFlash*uFlashCol*(pow(an,7.)*(.25+1.6*cov*lit+.5*e)+.05*(lit+.3))*.36;}
 if(uBrk.w>0.){vec3 L=normalize(uBrk.xyz);float daz=acos(clamp(dot(hd,normalize(L.xz)),-1.,1.)),del=asin(clamp(d.y,-1.,1.))-asin(L.y);float r=length(vec2(daz*.62,del*1.35));float ns=(den-.47)+.35*(b-.5);float ed=r+ns*.95;float o=smoothstep(.36,.10,ed)*uBrk.w;
  float core=exp(-r*r*70.);vec3 g=uBrkCol*(vec3(.62,.44,.30)+vec3(.55,.50,.42)*exp(-r*5.)+vec3(2.6,2.2,1.6)*core);c=mix(c,g,sat(o));float rm=exp(-pow((ed-.30)/.075,2.));c+=uBrkCol*vec3(1.,.72,.45)*rm*(.25+lit*.9)*uBrk.w*.9;c+=uBrkCol*vec3(1.,.62,.32)*exp(-r*4.2)*.16*uBrk.w*(.5+lit);}
 if(d.y<0.)c=mix(c,vec3(.035,.05,.058)*uSkyI,smoothstep(0.,-.12,d.y));
 return c;}`;
export const DAWN_SKY=/*glsl*/`
uniform float uSunR,uSunI;
vec3 sky(vec3 d){float y=d.y;vec3 L=uTW*uSunDir;float mu=max(dot(d,L),0.);float ya=max(y,0.);
 vec3 zen=vec3(.055,.135,.30),mid=vec3(.36,.33,.42),hor=vec3(1.25,.60,.245);
 float az=.5+.5*dot(normalize(d.xz+1e-4),normalize(L.xz));
 hor=mix(vec3(.62,.40,.40),hor,pow(az,1.6));
 vec3 c=mix(hor,mid,smoothstep(0.,.24,ya));c=mix(c,zen,smoothstep(.12,.75,ya));
 c+=vec3(1.5,.62,.20)*pow(mu,9.)*.42+vec3(2.0,1.0,.38)*pow(mu,50.)*.55+vec3(2.2,1.2,.5)*pow(mu,400.)*.6;
 vec2 p=d.xz/(ya+.10);float t=uTime*.003;
 #ifdef ENV
 #define TY(a) textureLod(uNoise,a,2.)
 #else
 #define TY(a) texture2D(uNoise,a)
 #endif
 vec2 w=vec2(TY(p*.02+t).r,TY(p*.02+.4).g)-.5;vec2 q=vec2(p.x*.030+p.y*.012,p.y*.075-p.x*.03)+w*.22+t;
 float a=TY(q).r*.6+TY(q*2.9+w*.3).g*.28+TY(q*8.).r*.12;float a2=TY(q+vec2(.012,-.01)).r*.6+TY((q+vec2(.012,-.01))*2.9+w*.3).g*.28+.06;
 float cv=smoothstep(.50,.74,a)*smoothstep(.015,.14,ya)*(1.-smoothstep(.55,.95,ya)*.6);float lt=clamp((a-a2)*7.+.55,0.,1.);
 vec3 cc=mix(vec3(.42,.27,.34),mix(vec3(1.05,.56,.42),vec3(2.6,1.35,.62),pow(mu,3.)),lt);c=mix(c,cc,cv*.8);
 #ifndef ENV
 float sd=acos(clamp(dot(d,L),-1.,1.));float sk=smoothstep(uSunR*1.02,uSunR*.985,sd)*smoothstep(-.03,.015,y);c=mix(c,mix(vec3(1.,.70,.36),vec3(1.,.88,.62),smoothstep(-.5,.7,(d.y-L.y)/uSunR))*uSunI,sk);
 #else
 c+=vec3(1.,.78,.5)*7.*smoothstep(.10,.02,acos(clamp(dot(d,L),-1.,1.)));
 #endif
 if(y<0.)c=mix(c,mix(vec3(.30,.22,.26),vec3(.75,.42,.26),pow(mu,3.)),smoothstep(0.,-.10,y));
 return c;}`;
// ------- ocean
export function ocean(o={}){const rings=o.rings||230,seg=o.seg||190,a0=o.a0??0,a1=o.a1??Math.PI*2;const p=[],ix=[];let r=1.2;const k=Math.pow(7000/1.2,1/rings);for(let i=0;i<=rings;i++){for(let j=0;j<=seg;j++){const a=lerp(a0,a1,j/seg);p.push(Math.cos(a)*r,0,Math.sin(a)*r)}r*=k}
 for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(0).map((_,i)=>i%3==1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);
 const u={uOff:{value:new THREE.Vector2()},uAmp:{value:o.amp??1},uSeaT:{value:0},uDeep:{value:new THREE.Color(.006,.020,.025)},uSss:{value:new THREE.Color(.02,.10,.095)},uFoam:{value:1}};
 const m=mkMat({world:true,rough:.12,side:THREE.DoubleSide,uniforms:u,vdecl:'uniform vec2 uOff;uniform float uAmp,uSeaT;varying vec4 vS;',vert:/*glsl*/`{
  vec2 X=p.xz+uOff;float dist=length(p.xz);vec3 D=vec3(0.),nn=vec3(0.,1.,0.);float J=0.,H=0.;
  const int N=8;for(int i=0;i<N;i++){float f=float(i);float lam=64.*pow(.60,f);float th=1.25+.55*sin(f*2.4+.6)+f*.07*(mod(f,2.)*2.-1.);vec2 d=vec2(cos(th),sin(th));float A=lam*.030*uAmp*exp(-dist/(lam*34.));float k=6.2832/lam;float w=sqrt(9.8*k);float ph=k*dot(d,X)-w*uSeaT+f*1.7;float grp=.55+.45*sin(dot(X,vec2(.017,.011))*(1.+f*.3)-uSeaT*.22+f);A*=grp;float Q=.82;float s=sin(ph),c=cos(ph);D+=vec3(-d.x*Q*A*s*1.6,A*c,-d.y*Q*A*s*1.6);nn.xz+=d*k*A*s;J+=k*A*c*Q*1.6;H+=A*c;}
  p+=D;n=normalize(nn);vS=vec4(J,H,dist,0.);vUv=X+D.xz*.0;}`,decl:'varying vec4 vS;uniform vec3 uDeep,uSss;uniform float uFoam,uSeaT;',frag:/*glsl*/`{
  vec2 X=vUv;float ds=vS.z;float fd=1./(1.+ds*.012);vec2 e=vec2(.004,0.);float T=uSeaT;
  vec2 q1=X*.045+vec2(T*.018,-T*.024),q2=X*.013+vec2(-T*.008,-T*.010),q3=X*.21+vec2(-T*.06,-T*.05);
  vec2 g=vec2(texture2D(uNoise,q1+e.xy).r-texture2D(uNoise,q1-e.xy).r,texture2D(uNoise,q1+e.yx).r-texture2D(uNoise,q1-e.yx).r)*1.7;
  g+=vec2(texture2D(uNoise,q2+e.xy).g-texture2D(uNoise,q2-e.xy).g,texture2D(uNoise,q2+e.yx).g-texture2D(uNoise,q2-e.yx).g)*2.0;
  g+=vec2(texture2D(uNoise,q3+e.xy).a-texture2D(uNoise,q3-e.xy).a,texture2D(uNoise,q3+e.yx).a-texture2D(uNoise,q3-e.yx).a)*.55*fd;
  mat3 iT=transpose(uTW);s.N=normalize(s.N+iT*vec3(-g.x,0.,-g.y)*2.1);if(dot(s.N,s.V)<.02)s.N=normalize(s.N+s.V*(.04-dot(s.N,s.V)));
  float cr=sat(vS.x*1.25);float up=sat(vS.y*.28+.35);s.alb=uDeep+uSss*(pow(cr,1.4)*.8+up*up*.35);
  float f1=texture2D(uNoise,X*.055+T*.006).b,f2=texture2D(uNoise,X*.17-T*.01).b,f3=texture2D(uNoise,X*.02+.3).r;float lace=smoothstep(.42,.12,f1*.6+f2*.4);
  float fo=smoothstep(.42,.80,cr+.36*(f3-.5)+.16*(f2-.4));fo=max(fo*(.35+.65*lace)*1.3,smoothstep(.44,.62,f3)*lace*.45);fo=sat(fo*uFoam);
  s.alb=mix(s.alb,vec3(.62,.68,.70),fo);s.rough=mix(mix(.10,.34,1.-fd),.8,fo);s.trans=.0;s.wrap=.2;s.se=mix(1.,.3,fo);}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=.6;mesh.userData.noReflect=true;mesh.u=u;return mesh}
// ------- terrain material
export const terrainMat=(o={})=>mkMat({world:true,rough:.85,vcol:true,wet:.0,uniforms:{uGr:{value:new THREE.Color(...(o.grass||[.050,.058,.028]))},uRk:{value:new THREE.Color(...(o.rock||[.115,.108,.100]))},uSc:{value:o.sc||1}},decl:'uniform vec3 uGr,uRk;uniform float uSc;',frag:/*glsl*/`{
  vec3 w=pow(abs(s.N),vec3(3.));w/=w.x+w.y+w.z;vec3 P=s.P*uSc;
  #define TRI(f,ch) (texture2D(uNoise,P.zy*f).ch*w.x+texture2D(uNoise,P.xz*f).ch*w.y+texture2D(uNoise,P.xy*f*vec2(.7,1.6)).ch*w.z)
  float a=TRI(.045,r),b=TRI(.17,g),c=TRI(.7,r),d=TRI(2.1,a);float dl=length(cameraPosition-s.P);float nf=1./(1.+dl*.05);
  float h=a*1.3+b*.55+c*.20*nf*2.+d*.05*nf*2.;vec3 n0=s.N;s.N=bump(s.P,s.N,h/uSc,1.25*mix(.35,1.,nf));
  float gr=smoothstep(.62,.86,n0.y+.35*(b-.5))*vC.g;s.alb=uRk*(.35+1.3*b)*(.6+.8*c);s.alb=mix(s.alb,vec3(.16,.135,.10)*(.4+c),smoothstep(.55,.75,a)*.5);s.alb=mix(s.alb,uGr*(.45+1.1*c)*(.6+.8*a),gr);
  s.ao=vC.r*(.55+.45*smoothstep(.25,.6,h*.5));s.rough=mix(mix(.55,.85,sat(dl*.03)),.95,gr);s.se=mix(.5,.2,sat(dl*.03));}`});
export function gridMesh(nx,nz,fn,mat){const p=new Float32Array((nx+1)*(nz+1)*3),ix=[];let k=0;for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const q=fn(i/nx,j/nz);p[k++]=q[0];p[k++]=q[1];p[k++]=q[2]}for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j,b=a+nz+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const n=(nx+1)*(nz+1);const c=new Float32Array(n*4);for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const o=i*(nz+1)+j;const y=p[o*3+1];let s=0,m=0;for(const[a,b]of[[3,0],[-3,0],[0,3],[0,-3],[6,0],[-6,0],[0,6],[0,-6]]){const q=clamp(i+a,0,nx)*(nz+1)+clamp(j+b,0,nz);const d=Math.hypot(p[q*3]-p[o*3],p[q*3+2]-p[o*3+2])+.1;s+=clamp((p[q*3+1]-y)/d,-1,1.5);m++}c[o*4]=clamp(1-s/m*1.1,.25,1);c[o*4+1]=1;c[o*4+2]=1;c[o*4+3]=1}g.setAttribute('aVC',new THREE.BufferAttribute(c,4));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));const me=new THREE.Mesh(g,mat);me.frustumCulled=false;me.renderOrder=.4;return me}
// ------- road
export function roadMat(E,o={}){if(!E.uReflM)E.uReflM={value:new THREE.Matrix4()};return mkMat({world:true,rough:.92,wet:0,uniforms:{uRefl:{value:E.refl.texture},uReflM:E.uReflM,uRR:{value:1},uLX:{value:new THREE.Vector4(-1.72,1.35,1,0)},uEnd:{value:1e9},uDry:{value:0}},side:THREE.DoubleSide,decl:'uniform sampler2D uRefl;uniform mat4 uReflM;uniform float uRR,uEnd,uDry;uniform vec4 uLX;',
 frag:/*glsl*/`vec2 X=vUv;float dl=length(cameraPosition-s.P);float nf=1./(1.+dl*.12);
  float a=texture2D(uNoise,X*.31).r,b=texture2D(uNoise,X*1.9).a,c0=texture2D(uNoise,X*7.).b,big=texture2D(uNoise,X*vec2(.05,.09)+.2).r;
  float pud=smoothstep(.50,.60,big*.72+a*.28+uDry*-.3);pud=max(pud,.75*smoothstep(.16,.0,abs(abs(X.y-.05)-.62))*smoothstep(.40,.56,a)*(1.-uDry));
  s.alb=vec3(.050,.052,.056)*(.55+.55*b+.5*c0*nf);s.alb*=mix(1.,1.7,uDry);
  float wl=smoothstep(.065,.055,abs(X.y-uLX.x));float cl=smoothstep(.065,.055,abs(X.y-uLX.y));float wear=smoothstep(.22,.5,b*.5+a*.55);s.alb=mix(s.alb,vec3(.62,.62,.60),wl*wear*.9);s.alb=mix(s.alb,vec3(.66,.42,.07),cl*wear*.9);
  float cr=texture2D(uNoise,X*.42+.4).b;s.alb*=1.-.6*smoothstep(.025,.0,abs(cr-.52+.06*b))*(1.-pud);
  float hh=b*.012+c0*.010;s.N=bump(s.P,s.N,hh*nf,1.1*(1.-pud));
  vec2 rip=vec2(0.);if(uRainOn>.0&&dl<16.){for(int k=0;k<2;k++){float sc=k==0?6.5:10.;vec2 q=X*sc+float(k)*13.7;vec2 id=floor(q),f=fract(q)-.5;float r0=h12(id+float(k)*7.);float tt=fract(uTime*(1.6+r0)+r0*17.);vec2 of=(vec2(h12(id+3.1+floor(uTime*(1.6+r0)+r0*17.)),h12(id+9.7+floor(uTime*(1.6+r0)+r0*17.)))-.5)*.5;vec2 v=f-of;float r=length(v);float ring=sin((r-tt*.42)*46.)*smoothstep(.09,.0,abs(r-tt*.42))*(1.-tt);rip+=v/max(r,.01)*ring;}rip*=uRainOn*smoothstep(16.,5.,dl);}
  s.ao=1.;s.se=0.;`,
 post:/*glsl*/`{vec4 q=uReflM*vec4(s.P,1.);vec2 u=q.xy/q.w*.5+.5;float nv=sat(dot(s.V,vec3(0.,1.,0.)));float wetf=(1.-uDry);
  vec2 dn=(s.N.xz*.5+rip*.045+(vec2(b,a)-.5)*.012)/(1.+dl*.10);u+=vec2(dn.x+dn.y*.6,-dn.y*.6+dn.x*.2)*.55;float lod=mix(mix(2.6,3.4,b),.4,pud);
  vec3 r=textureLod(uRefl,clamp(u,.002,.998),lod).rgb*.65+textureLod(uRefl,clamp(u+vec2(0.,-.012*lod*.5),.002,.998),lod+.7).rgb*.35;
  float F=.024+.976*pow(1.-nv,5.);F=mix(F*.62+.035,F*1.15+.03,pud);c=mix(c*mix(1.,.55,pud*wetf),r,sat(F)*wetf*uRR);}`})}
export function roadMesh(mat,x0,x1,z0,z1){const nx=Math.ceil((x1-x0)/4),nz=12;const p=[],uv=[],n=[],ix=[];for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);p.push(x,0,z);n.push(0,1,0);uv.push(x,z)}for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j,b=a+nz+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=.3;m.userData.noReflect=true;return m}
// ------- roadside blocks
export function blocks(x0,x1,z,sp=2.0,o={}){const g=new THREE.BoxGeometry(1.15,.36,.24,8,4,3);{const a=g.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),zz=a.getZ(i);if(y>.1){zz*=.78;x*=.975}a.setXYZ(i,x+(noise2(x*4,y*5+zz*7))*.008,y+.17+noise2(x*3+7,zz*9)*.007,zz+noise2(x*5,y*6)*.007)}g.computeVertexNormals()}
 const n=Math.floor((x1-x0)/sp);const m=new THREE.InstancedMesh(g,mkMat({inst:true,world:true,alb:[.42,.41,.385],rough:.85,wet:.5,frag:/*glsl*/`{float a=texture2D(uNoise,s.P.xy*.7+s.P.z).r,b=texture2D(uNoise,s.P.xy*vec2(3.,.8)).g,c=texture2D(uNoise,(s.P.xy+s.P.z)*4.).a;s.alb*=.45+.75*a+.25*(c-.5);s.alb*=mix(1.,.45,smoothstep(.45,.7,b)*smoothstep(.0,.35,s.P.y+.1));s.N=bump(s.P,s.N,c*.012,1.);float st=step(.0,sin((s.P.x+s.P.y*.7)*0.));s.ao=smoothstep(-.02,.18,s.P.y)*.6+.4;}`}),n);const o3=new THREE.Object3D(),R=rng(3);const aC=new Float32Array(n*4).fill(1);for(let i=0;i<n;i++){o3.position.set(x0+i*sp,0,z+(R()-.5)*.03);o3.rotation.set(0,(R()-.5)*.05,(R()-.5)*.015);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);const t=.8+.3*R();aC[i*4]=aC[i*4+1]=aC[i*4+2]=t}g.setAttribute('aC',new THREE.InstancedBufferAttribute(aC,4));g.setAttribute('aF',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));m.frustumCulled=false;m.userData.shadow=true;return m}
// ------- grass
export function grass(n,place,o={}){const g=new THREE.BufferGeometry();const p=[],uv=[],nn=[],ix=[];const S=5;for(let i=0;i<=S;i++){const t=i/S,w=(1-t*t)*.5+.02;p.push(-w,t,0,w,t,0);uv.push(0,t,1,t);nn.push(0,.3,1,0,.3,1)}for(let i=0;i<S;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(ix);
 const m=new THREE.InstancedMesh(g,mkMat({inst:true,world:true,alb:[1,1,1],rough:.6,trans:.7,wrap:.4,side:THREE.DoubleSide,wvert:/*glsl*/`{float t=uv.y;float h=vF.y;float g=texture2D(uNoise,w.xz*.035+vec2(uTime*.32,uTime*.05)).r;float b=(.30+1.35*smoothstep(.3,.75,g)+.16*sin(uTime*11.+vF.x*30.))*uWind;b=min(b,1.7);float a=b*t;w.x-=h*sin(a)*t*.95;w.z+=h*sin(a)*t*.25*(vF.x-.3);w.y-=h*t*(1.-cos(a*.95))*.9;}`,frag:`s.alb*=mix(.35,1.15,vUv.y);s.ao=mix(.35,1.,vUv.y);`}),n);const aC=new Float32Array(n*4),aF=new Float32Array(n*4),R=rng(o.seed||9),o3=new THREE.Object3D();const col=o.col||[[.075,.095,.030],[.15,.135,.055]];for(let i=0;i<n;i++){const q=place(R,i);o3.position.set(q[0],q[1],q[2]);o3.rotation.set((R()-.5)*.4,R()*6.28,(R()-.5)*.4);const h=(q[3]||.35)*(.6+.8*R());o3.scale.set(.011+.007*R(),h,1);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);const k=R();for(let c=0;c<3;c++)aC[i*4+c]=lerp(col[0][c],col[1][c],k*k);aC[i*4+3]=1;aF[i*4]=R();aF[i*4+1]=h}
 g.setAttribute('aC',new THREE.InstancedBufferAttribute(aC,4));g.setAttribute('aF',new THREE.InstancedBufferAttribute(aF,4));m.frustumCulled=false;return m}
// ------- rain
export function rain(n=7000,box=[16,10,16]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);const R=rng(77),s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=R();const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;ig.attributes.position=g.attributes.position;ig.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));ig.instanceCount=n;
 const u={...G,uVel:{value:new THREE.Vector3(-6,-13,3)},uCV:{value:new THREE.Vector3()},uBox:{value:new THREE.Vector3(...box)},uShut:{value:1/75},uAl:{value:1},uH:{value:804},uNear:{value:.6}};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:/*glsl*/`precision highp float;attribute vec4 sd;uniform float uTime,uShut,uH,uNear;uniform vec3 uVel,uCV,uBox;varying vec3 vP;varying vec2 vQ;varying float vA;
 void main(){vec3 v=uVel*(.85+.3*sd.w);vec3 p=sd.xyz*uBox+v*uTime;p=mod(p-cameraPosition,uBox)-uBox*.5+cameraPosition;vec3 rel=v-uCV;vec3 a=p,b=p+rel*uShut;vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.);float z=-A.z;vA=smoothstep(uNear,uNear*2.2,z)*smoothstep(uBox.x*.5,uBox.x*.32,length(p-cameraPosition));if(z<.15||-B.z<.15){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 c=mix(A,B,position.y);vec2 d=normalize((B.xy/-B.z-A.xy/-A.z)+1e-6);vec2 nn=vec2(-d.y,d.x);float w=max(.0011*(.6+sd.w),.55*z/(uH*projectionMatrix[1][1]*.5));c.xy+=nn*position.x*w;vA*=.0011/w*1.0;vP=p;vQ=position.xy;gl_Position=projectionMatrix*c;}`,
 fragmentShader:LIB+/*glsl*/`varying vec3 vP;varying vec2 vQ;varying float vA;uniform float uAl;void main(){vec3 V=normalize(cameraPosition-vP);vec3 c=envS(vec3(0.,1.,0.),6.)*1.6+envS(-V,3.)*.9;c+=uSunCol*(.05+.9*pow(sat(dot(-V,uSunDir)),8.))*.5;c+=uFlash*uFlashCol*.38;vec3 h=uHeadPos-vP;float d2=dot(h,h);float a=dot(-h/sqrt(d2),uHeadDir);c+=vec3(1.,.78,.48)*uHeadI*smoothstep(.84,.98,a)/(d2+.4)*.22;float e=(1.-vQ.x*vQ.x)*smoothstep(0.,.2,vQ.y)*smoothstep(1.,.8,vQ.y);gl_FragColor=vec4(c*e*vA*uAl*.62,0.);}`});
 const me=new THREE.Mesh(ig,m);me.frustumCulled=false;me.renderOrder=20;me.u=u;me.userData.noReflect=true;return me}
// ------- soft puffs / spray: analytic ballistic particles
export function spray(n,o={}){const ig=new THREE.InstancedBufferGeometry();ig.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));ig.setIndex([0,1,2,2,1,3]);const R=rng(o.seed||31),a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*4);for(let i=0;i<n;i++){const q=o.gen(R,i,n);a.set(q.p,i*4);a[i*4+3]=q.t;b.set(q.v,i*4);b[i*4+3]=q.life;c.set([q.s0,q.s1,q.a,R()],i*4)}ig.setAttribute('pa',new THREE.InstancedBufferAttribute(a,4));ig.setAttribute('pb',new THREE.InstancedBufferAttribute(b,4));ig.setAttribute('pc',new THREE.InstancedBufferAttribute(c,4));ig.instanceCount=n;
 const u={...G,uT:{value:0},uLoop:{value:o.loop||0},uGv:{value:new THREE.Vector3(0,-9.8,0)},uWd:{value:new THREE.Vector3(...(o.wind||[-3,0,1]))},uDr:{value:o.drag??.6},uOr:{value:new THREE.Vector3()},uOv:{value:new THREE.Vector3()},uCol:{value:new THREE.Color(...(o.col||[.8,.86,.9]))},uGa:{value:1},uWr:{value:0},uSt:{value:o.streak||0},uCV:{value:new THREE.Vector3()}};
 const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:LIBV+/*glsl*/`attribute vec4 pa,pb,pc;uniform float uT,uLoop,uDr,uSt,uWr;uniform vec3 uGv,uWd,uOr,uOv,uCV,uCol;varying vec2 vQ;varying vec3 vK;varying vec4 vI;
 void main(){float age=uT-pa.w;if(uLoop>0.)age=mod(age,uLoop);float l=age/pb.w;if(l<0.||l>1.){gl_Position=vec4(2.,2.,2.,1.);return;}float k=uDr;float e=(1.-exp(-k*age))/k;vec3 vt=uWd+uGv/k;vec3 pb0=pa.xyz;if(uWr>0.)pb0.x=mod(pa.x-uOr.x,uWr)-.5*uWr+2.;vec3 p=pb0+uOr-uOv*(uLoop>0.?age:0.)+(pb.xyz-vt)*e+vt*age;vec3 vel=(pb.xyz-vt)*exp(-k*age)+vt;float s=mix(pc.x,pc.y,sqrt(l));vec4 c=viewMatrix*vec4(p,1.);vec2 q=position.xy;float ro=pc.w*6.28+age*(pc.w-.5)*1.5;if(uSt>0.){vec3 rv=mat3(viewMatrix)*(vel-uCV)*uSt;vec2 d=normalize(rv.xy+1e-5);vec2 nn=vec2(-d.y,d.x);c.xy+=nn*q.x*s+d*(q.y*(s+length(rv.xy)*.5));}else c.xy+=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*q*s;vQ=q;vI=vec4(l,pc.z,pc.w,s);vec3 vP=p;vec3 V=normalize(cameraPosition-vP);vec3 k3=envS(vec3(0.,1.,0.),6.)*2.0+uSunCol*(.10+.9*pow(sat(dot(-V,uSunDir)),4.))*.35+uFlash*uFlashCol*.7;vec3 h=uHeadPos-vP;float d2=dot(h,h);k3+=vec3(1.,.78,.48)*uHeadI*smoothstep(.84,.98,dot(-h/sqrt(d2),uHeadDir))/(d2+.5)*.5;vK=fogIt(k3*uCol,vP);gl_Position=projectionMatrix*c;if(-c.z<.3)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:/*glsl*/`precision highp float;uniform sampler2D uNoise;varying vec2 vQ;varying vec3 vK;varying vec4 vI;uniform float uGa,uSt;void main(){float r=length(vQ);if(r>1.)discard;float a;if(uSt>0.)a=(1.-r*r)*smoothstep(1.,.7,vI.x);else{float n=texture2D(uNoise,vQ*.17+vI.z*7.+vI.x*.10).r*.65+texture2D(uNoise,vQ*.45+vI.z*3.).g*.35;a=smoothstep(.0,.55,(1.-r)*1.15+(n-.62)*1.3)*smoothstep(0.,.06,vI.x)*pow(1.-vI.x,1.3);}a*=vI.y*uGa;gl_FragColor=vec4(vK*(1.+.25*vQ.y)*a,a);}`});
 const me=new THREE.Mesh(ig,m);me.frustumCulled=false;me.renderOrder=o.order||15;me.u=u;me.userData.noReflect=true;return me}
// ------- lightning
export function bolt(a,b,seed,o={}){const R=rng(seed);const segs=[];const rec=(p,q,d,w,lev)=>{if(d<1){segs.push([p,q,w]);return}const L=p.distanceTo(q);const m=p.clone().lerp(q,.42+.16*R()).add(V(R()-.5,(R()-.5)*.35,R()-.5).multiplyScalar(L*.30));rec(p,m,d-1,w,lev);rec(m,q,d-1,w,lev);if(lev<3&&R()<(lev?.16:.30)&&d>1){const dir=q.clone().sub(p).normalize().add(V(R()-.5,-.15-.3*R(),R()-.5).multiplyScalar(1.3)).normalize();rec(m,m.clone().addScaledVector(dir,L*(.7+1.0*R())),d-1,w*.42,lev+1)}};rec(a,b,o.depth||7,o.w||.9,0);
 const p=[],q=[],s=[],ix=[];segs.forEach(([A,B,w],i)=>{for(const[P,Q,sg]of[[A,B,-1],[A,B,1],[B,A,1],[B,A,-1]]){p.push(P.x,P.y,P.z);q.push(Q.x,Q.y,Q.z);s.push(sg,w)}const k=i*4;ix.push(k,k+1,k+2,k+2,k+1,k+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('oth',new THREE.Float32BufferAttribute(q,3));g.setAttribute('sw',new THREE.Float32BufferAttribute(s,2));g.setIndex(ix);
 const u={uI:{value:0},uH:{value:804}};const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:`attribute vec3 oth;attribute vec2 sw;varying float vW;uniform float uH;void main(){vec4 a=viewMatrix*modelMatrix*vec4(position,1.),b=viewMatrix*modelMatrix*vec4(oth,1.);vec2 d=normalize(b.xy/-b.z-a.xy/-a.z);float mw=1.0*-a.z/(uH*projectionMatrix[1][1]*.5);float w=max(sw.y,mw);vW=min(1.,sw.y/w+.25);a.xy+=vec2(-d.y,d.x)*sw.x*w*sign(1.);gl_Position=projectionMatrix*a;}`,fragmentShader:`precision highp float;uniform float uI;varying float vW;void main(){gl_FragColor=vec4(vec3(.80,.88,1.)*uI*vW,0.);}`});const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=3;me.u=u;me.visible=true;return me}
// ------- lighthouse with rotating beam
export function lighthouse(){const g=new THREE.Group();const W=mkMat({world:true,alb:[.72,.72,.70],rough:.7,frag:`{float a=texture2D(uNoise,vec2(atan(vL.z,vL.x)*.5,vL.y*.05)).r;s.alb*=.6+.6*a;}`}),D=mkMat({world:true,alb:[.05,.05,.055],rough:.5}),Rd=mkMat({world:true,alb:[.45,.03,.03],rough:.5});
 const t=new THREE.Mesh(new THREE.LatheGeometry([[3.6,0],[3.3,1.5],[2.7,8],[2.2,16],[2.05,20],[2.9,20.3],[2.9,20.9],[1.5,20.9]].map(p=>new THREE.Vector2(...p)),36),W);const gal=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.45,2.6,20,1,true),mkMat({world:true,alb:[.2,.2,.2],rough:.2,side:THREE.DoubleSide,frag:`s.emi=vec3(1.,.82,.5)*1.6;`}));gal.position.y=22.2;const dome=new THREE.Mesh(new THREE.SphereGeometry(1.75,24,12,0,6.3,0,1.57),Rd);dome.position.y=23.5;const tip=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,2,8),D);tip.position.y=25.8;const house=new THREE.Mesh(new THREE.BoxGeometry(9,4,6),W);house.position.set(-7,1.6,1);const roof=new THREE.Mesh(new THREE.ConeGeometry(6.6,2.6,4),Rd);roof.rotation.y=Math.PI/4;roof.scale.set(1,1,.72);roof.position.set(-7,4.8,1);g.add(t,gal,dome,tip,house,roof);
 const u={...G,uB:{value:1}};const cm=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:`varying vec3 vL;varying vec3 vW;varying vec3 vN2;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN2=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:LIB+`uniform float uB;varying vec3 vL,vW,vN2;void main(){float x=vL.x;vec3 V=normalize(cameraPosition-vW);float e=pow(abs(dot(normalize(vN2),V)),1.6);float n=.6+.7*texture2D(uNoise,vW.xz*.01+vec2(uTime*.05,vW.y*.02)).r;gl_FragColor=vec4(vec3(1.,.86,.58)*uB*e*n*exp(-x*.010)*.11/(1.+x*.02),0.);}`});
 const cone=new THREE.CylinderGeometry(15,.7,260,40,1,true);cone.rotateZ(-Math.PI/2);cone.translate(130,0,0);const b1=new THREE.Mesh(cone,cm),b2=new THREE.Mesh(cone,cm);b2.rotation.y=Math.PI;const beam=new THREE.Group();beam.add(b1,b2);beam.position.y=22.2;beam.traverse(m=>{m.frustumCulled=false;m.renderOrder=4;m.userData.noReflect=true});g.add(beam);g.beam=beam;g.bu=u;return g}
