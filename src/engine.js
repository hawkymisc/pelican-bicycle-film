import * as THREE from 'three';
import {G,LIB} from './mat.js';
import {noiseTex} from './util.js';
const FS='void main(){gl_Position=vec4(position.xy,1.,1.);}';
export class Engine{
 constructor(canvas,W,H){this.W=W;this.H=H;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,alpha:false});r.setPixelRatio(1);r.setSize(W,H,false);r.autoClear=false;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.sortObjects=true;r.info.autoReset=false;
  G.uNoise.value=noiseTex(512);
  const hf={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};this.hf=hf;const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{...hf,...o});this.rt=rt;
  this.main=rt(W,H,{samples:4,depthBuffer:true});this.main.depthTexture=new THREE.DepthTexture(W,H,THREE.FloatType);
  this.a=rt(W,H);this.b=rt(W,H);this.h1=rt(W/2,H/2);this.h2=rt(W/2,H/2);
  this.bl=[];let w=W/2,h=H/2;for(let i=0;i<7;i++){this.bl.push([rt(w,h),rt(w,h)]);w=Math.ceil(w/2);h=Math.ceil(h/2)}
  this.q=rt(W/4,H/4);this.st1=rt(W/8,H/4);this.st2=rt(W/8,H/4);
  this.refl=rt(W/2,H/2,{depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const N=2048;this.sh=new THREE.WebGLRenderTarget(N,N,{depthBuffer:true});this.sh.depthTexture=new THREE.DepthTexture(N,N,THREE.UnsignedIntType);this.sh.depthTexture.compareFunction=THREE.LessEqualCompare;this.sh.depthTexture.minFilter=this.sh.depthTexture.magFilter=THREE.LinearFilter;
  this.shCam=new THREE.OrthographicCamera(-1.4,1.4,1.4,-1.4,.1,30);
  this.env=new THREE.WebGLRenderTarget(512,256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,depthBuffer:false});G.uEnv.value=this.env.texture;
  this.qs=new THREE.Scene();this.qm=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)));this.qm.frustumCulled=false;this.qs.add(this.qm);this.qc=new THREE.Camera();
  this.prevVP=new THREE.Matrix4();this.invVP=new THREE.Matrix4();this.VP=new THREE.Matrix4();this.hasPrev=false;
  const M=(fs,u,o={})=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:'precision highp float;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,...o});this.M=M;const T=()=>({value:null}),F=(v=0)=>({value:v});
  this.mb=M(`uniform sampler2D tC,tD;uniform mat4 iVP,pVP;uniform vec3 uRD;uniform vec2 px;uniform float uS;uniform float uJ;float ign(vec2 p){p+=uJ;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   void main(){vec2 uv=gl_FragCoord.xy*px;vec4 c=texture2D(tC,uv);float d=texture2D(tD,uv).r;vec4 w=iVP*vec4(uv*2.-1.,d*2.-1.,1.);w/=w.w;float m=step(.95,c.a);vec4 q=pVP*vec4(w.xyz-uRD*(1.-m),1.);vec2 v=(uv-(q.xy/q.w*.5+.5))*uS;float L=length(v/px);if(L<.7){gl_FragColor=c;return;}v*=min(1.,90./L);
   float j=ign(gl_FragCoord.xy)-.5;vec3 s=c.rgb;float n=1.;const int K=14;for(int i=0;i<K;i++){float t=(float(i)+.5+j)/float(K)-.5;vec4 e=texture2D(tC,uv+v*t);float wt=m>.5?step(.95,e.a):1.;s+=e.rgb*wt;n+=wt;}gl_FragColor=vec4(s/n,c.a);}`,{tC:T(),tD:T(),iVP:{value:this.invVP},pVP:{value:this.prevVP},uRD:{value:new THREE.Vector3()},px:{value:new THREE.Vector2(1/W,1/H)},uS:F(.5),uJ:F(0)});
  const LIN='uniform vec2 nf;float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
  this.dof1=M(LIN+`uniform sampler2D tC,tD;uniform vec2 px;uniform float uF,uA,uMx;float coc(float z){return clamp((z-uF)/z*uA,-uMx,uMx);}void main(){vec2 uv=gl_FragCoord.xy*px;vec3 c=vec3(0.);float k=0.,w=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)-.5)*px*.5*1.;vec3 e=texture2D(tC,uv+o).rgb;float q=1./(1.+max(e.r,max(e.g,e.b)));c+=e*q;w+=q;float z=coc(lin(texture2D(tD,uv+o).r));k=abs(z)>abs(k)?z:k;}gl_FragColor=vec4(c/w,k);}`,{tC:T(),tD:T(),px:{value:new THREE.Vector2(2/W,2/H)},uF:F(5),uA:F(0),uMx:F(14),nf:{value:new THREE.Vector2()}});
  this.dof2=M(`uniform sampler2D tC;uniform vec2 px;uniform float uMx;uniform float uJ;float ign(vec2 p){p+=uJ;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 uv=gl_FragCoord.xy*px;vec4 c=texture2D(tC,uv);vec3 s=c.rgb;float n=1.;float cc=abs(c.a);float a0=ign(gl_FragCoord.xy)*6.283;const int K=36;float fg=0.;for(int i=0;i<K;i++){float r=sqrt((float(i)+.5)/float(K))*uMx*.5;float a=float(i)*2.39996+a0;vec4 e=texture2D(tC,uv+vec2(cos(a),sin(a))*r*px);float ec=abs(e.a)*.5;float w=smoothstep(r-1.,r+1.,e.a<c.a-.5?ec:min(ec,cc*.5+.5));s+=e.rgb*w;n+=w;if(e.a<0.)fg+=w;}gl_FragColor=vec4(s/n,max(cc,min(uMx,fg/float(K)*uMx*3.)));}`,{tC:T(),px:{value:new THREE.Vector2(2/W,2/H)},uMx:F(14),uJ:F(0)});
  this.dof3=M(`uniform sampler2D tC,tB;uniform vec2 px;void main(){vec2 uv=gl_FragCoord.xy*px;vec4 c=texture2D(tC,uv);vec4 b=texture2D(tB,uv);vec4 b2=(texture2D(tB,uv+px*vec2(1.,1.))+texture2D(tB,uv+px*vec2(-1.,1.))+texture2D(tB,uv+px*vec2(1.,-1.))+texture2D(tB,uv+px*vec2(-1.,-1.)))*.25;gl_FragColor=vec4(mix(c.rgb,mix(b,b2,.6).rgb,smoothstep(.8,2.6,max(b.a,0.))),c.a);}`,{tC:T(),tB:T(),px:{value:new THREE.Vector2(1/W,1/H)}});
  this.dn=M(`uniform sampler2D tC;uniform vec2 px;uniform float uK;void main(){vec2 uv=gl_FragCoord.xy*px;vec2 o=px*.5;vec3 s=vec3(0.);float n=0.;for(int i=0;i<5;i++){vec2 q=i==4?vec2(0.):vec2(i&1,i>>1)*2.-1.;vec3 e=min(texture2D(tC,uv+q*o*1.0).rgb,vec3(40.));float w=mix(1.,1./(1.+max(e.r,max(e.g,e.b))),uK);if(i==4)w*=2.;s+=e*w;n+=w;}gl_FragColor=vec4(s/n,1.);}`,{tC:T(),px:{value:new THREE.Vector2()},uK:F(0)});
  this.up=M(`uniform sampler2D tC,tB;uniform vec2 px;uniform float uR;void main(){vec2 uv=gl_FragCoord.xy*px;vec3 s=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;s+=texture2D(tC,uv+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(texture2D(tB,uv).rgb+s*uR,1.);}`,{tC:T(),tB:T(),px:{value:new THREE.Vector2()},uR:F(.8)});
  this.ray=M(`uniform sampler2D tC;uniform vec2 px,uSun;uniform float uAsp;uniform float uJ;float ign(vec2 p){p+=uJ;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 uv=gl_FragCoord.xy*px;vec2 d=(uSun-uv);d*=min(1.,1.1/length(d*vec2(uAsp,1.)));vec3 s=vec3(0.);float w=1.,n=0.;float j=ign(gl_FragCoord.xy);const int K=56;for(int i=0;i<K;i++){vec2 q=uv+d*(float(i)+j)/float(K)*.95;vec3 e=min(texture2D(tC,q).rgb,vec3(30.));float l=min(e.r,e.g*1.7);e*=smoothstep(1.2,5.,l);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)e*=0.;s+=e*w;n+=1.;w*=.982;}gl_FragColor=vec4(s/n,1.);}`,{tC:T(),px:{value:new THREE.Vector2(4/W,4/H)},uSun:{value:new THREE.Vector2()},uAsp:F(W/H),uJ:F(0)});
  this.stk=M(`uniform sampler2D tC;uniform vec2 px;uniform float uS,uTh;void main(){vec2 uv=gl_FragCoord.xy*px;vec3 s=vec3(0.);float n=0.;for(int i=-16;i<=16;i++){float x=float(i);float w=exp(-abs(x)*.16);vec3 e=texture2D(tC,uv+vec2(x*uS*px.x,0.)).rgb;if(uTh>0.){float l=max(e.r,max(e.g,e.b));e*=smoothstep(uTh,uTh*3.,l);}s+=e*w;n+=w;}gl_FragColor=vec4(s/n,1.);}`,{tC:T(),px:{value:new THREE.Vector2(8/W,4/H)},uS:F(1),uTh:F(0)});
  this.comp=M(`uniform sampler2D tK;uniform float uStk;uniform sampler2D tC,tB,tR,tT;uniform vec2 px;uniform float uExp,uBloom,uRay,uVig,uGrain,uT,uSat,uCon,uFade,uCA,uTA,uWhite,uTop;uniform vec3 uLift,uGain,uTint,uRayC;
   float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   vec3 aces(vec3 v){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
   void main(){vec2 uv=gl_FragCoord.xy*px;vec2 c=uv-.5;vec2 o=c*dot(c,c)*uCA;vec3 s=vec3(texture2D(tC,uv+o).r,texture2D(tC,uv).g,texture2D(tC,uv-o).b);
   vec3 b=texture2D(tB,uv).rgb/6.;vec3 ry=vec3(0.);if(uRay>0.){for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)ry+=texture2D(tR,uv+vec2(x,y)*px*6.5).rgb;ry/=9.;}s=mix(s,b,uBloom)+ry*uRay*uRayC+(uStk>0.?texture2D(tK,uv).rgb*uStk*vec3(.55,.75,1.1):vec3(0.));
   s*=uExp*uTint;float v=1.-uVig*smoothstep(.15,1.05,length(c*vec2(1.25,1.05))*1.25);s*=v;s=aces(s);
   float l=dot(s,vec3(.2126,.7152,.0722));s=mix(vec3(l),s,uSat);s=pow(max(s,0.),vec3(1./2.2));s=mix(vec3(.42),s,uCon);s=max(s,0.);l=dot(s,vec3(.3,.6,.1));s=s*uGain+uLift*(1.-l)*(1.-l);
   vec4 tt=texture2D(tT,uv);s=mix(s,vec3(uWhite>0.?1.:0.),abs(uWhite));s=s*(1.-tt.a*uTA*uTop)+tt.rgb*uTA;s*=uFade;
   float g=(h(gl_FragCoord.xy+fract(uT*7.13)*vec2(911.,357.))+h(gl_FragCoord.xy+fract(uT*3.77)*vec2(511.,157.)+7.)-1.);s+=g*uGrain*(1.-.6*l)*mix(.35,1.,uFade);gl_FragColor=vec4(clamp(s,0.,1.),1.);}`,{tC:T(),tB:T(),tR:T(),tT:T(),tK:T(),uStk:F(0),px:{value:new THREE.Vector2(1/W,1/H)},uExp:F(1),uBloom:F(.07),uRay:F(0),uRayC:{value:new THREE.Vector3(1,1,1)},uVig:F(.35),uGrain:F(.045),uT:F(0),uSat:F(1),uCon:F(1),uFade:F(1),uCA:F(.006),uTA:F(0),uWhite:F(0),uTop:F(0),uLift:{value:new THREE.Vector3()},uGain:{value:new THREE.Vector3(1,1,1)},uTint:{value:new THREE.Vector3(1,1,1)}});
  const blk=new THREE.DataTexture(new Uint8Array(4),1,1);blk.needsUpdate=true;this.blk=blk;this.comp.uniforms.tT.value=blk;
  this.skies={};
 }
 // sky shader: glsl body defining vec3 sky(vec3 d)
 addSky(name,glsl,u={}){const U={...G,...u,iVP:{value:this.invVP},uPx:{value:new THREE.Vector2(1/this.W,1/this.H)}};
  const bg=new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:LIB+'uniform mat4 iVP;uniform vec2 uPx;\n'+glsl+`void main(){vec2 q=gl_FragCoord.xy*uPx*2.-1.;vec4 a=iVP*vec4(q,-1.,1.),b=iVP*vec4(q,.5,1.);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w);gl_FragColor=vec4(min(sky(uTW*d),vec3(60.)),1.);}`,uniforms:U,depthTest:true,depthFunc:THREE.LessEqualDepth,depthWrite:false});
  const ev=new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:LIB+'#define ENV\n'+glsl+`void main(){vec2 u=gl_FragCoord.xy/vec2(512.,256.);float p=(u.x-.5)*6.2831853,t=u.y*PI;vec3 d=vec3(cos(p)*sin(t),cos(t),sin(p)*sin(t));gl_FragColor=vec4(min(sky(d),vec3(18.)),1.);}`,uniforms:U,depthTest:false,depthWrite:false});this.skies[name]={bg,ev,u:U};return U}
 pass(m,t,clear){this.qm.material=m;this.r.setRenderTarget(t);this.r.render(this.qs,this.qc)}
 resetHist(){this.hasPrev=false}
 // sc: scene; o: {sky,cam,shadowTarget,shadowR,reflect,riderDelta,shutter,dof:{f,a,max},grade,pre,clouds}
 tick(n){if(!window.PROF)return;const px=new Uint8Array(4);const gl=this.r.getContext();gl.readPixels(0,0,1,1,gl.RGBA,this.r.getRenderTarget()?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,this.r.getRenderTarget()?new Uint16Array(4):px);const t=performance.now();(window.PROF[n]=(window.PROF[n]||0)+t-this._t);this._t=t}
 render(sc,cam,o){this._t=performance.now();/*PROF*/
  const r=this.r;cam.updateMatrixWorld();sc.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();this.VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.invVP.copy(this.VP).invert();if(!this.hasPrev){this.prevVP.copy(o.prevVP||this.VP);this.hasPrev=true}
  const sk=this.skies[o.sky];if(!sc.userData.sky){const m=new THREE.Mesh(this.qm.geometry,sk.bg);m.frustumCulled=false;m.renderOrder=1;sc.add(m);sc.userData.sky=m}sc.userData.sky.material=sk.bg;
  if(o.envUpdate!==false){this.pass(sk.ev,this.env)}
  this.tick('env');
  if(o.shadow){const c=this.shCam,R=o.shadow.r;c.left=-R;c.right=R;c.top=R;c.bottom=-R;c.near=.1;c.far=R*8;c.updateProjectionMatrix();const L=G.uSunDir.value;c.position.copy(o.shadow.at).addScaledVector(L,R*4);c.up.set(Math.abs(L.y)>.9?1:0,Math.abs(L.y)>.9?0:1,0);c.lookAt(o.shadow.at);c.updateMatrixWorld();G.uShM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse.copy(c.matrixWorld).invert());
   const sw=[];sc.traverse(m=>{if(m.isMesh||m.isPoints||m.isLine){sw.push([m,m.material,m.visible]);if(m.userData.shadow&&m.material.userData.depth)m.material=m.material.userData.depth;else m.layers.disable(0)}});
   G.uShadow.value=null;r.setRenderTarget(this.sh);r.setClearColor(0,1);r.clear();r.render(sc,c);for(const[m,mt]of sw){m.material=mt;m.layers.enable(0)}G.uShadow.value=this.sh.depthTexture;G.uShOn.value=1}else{G.uShadow.value=this.sh.depthTexture;G.uShOn.value=0}
  this.tick('shadow');
  if(o.reflect){const v=this.rc||(this.rc=new THREE.PerspectiveCamera());v.copy(cam,false);const p=cam.getWorldPosition(new THREE.Vector3()),dir=cam.getWorldDirection(new THREE.Vector3()),up=new THREE.Vector3(0,1,0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));p.y*=-1;dir.y*=-1;up.y*=-1;v.position.copy(p);v.up.copy(up);v.lookAt(p.clone().add(dir));v.updateMatrixWorld();v.projectionMatrix.copy(cam.projectionMatrix);v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);v.matrixWorldInverse.copy(v.matrixWorld).invert();
   if(!this.uReflM)this.uReflM={value:new THREE.Matrix4()};this.uReflM.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse);const hid=[];sc.traverse(m=>{if(m.userData.noReflect&&m.visible){hid.push(m);m.visible=false}});G.uClip.value=.002;const inv=this.invVP.clone();this.invVP.copy(this.uReflM.value).invert();const px=sk.u.uPx.value.clone();sk.u.uPx.value.multiplyScalar(2);
   r.setRenderTarget(this.refl);r.setClearColor(0,1);r.clear();r.render(sc,v);r.setRenderTarget(null);this.invVP.copy(inv);sk.u.uPx.value.copy(px);G.uClip.value=-1e9;for(const m of hid)m.visible=true}
  this.tick('refl');
  r.setRenderTarget(this.main);r.setClearColor(0,1);r.clear();
  r.render(sc,cam);
  this.tick('main');let cur=this.main;r.setRenderTarget(null);
  const nf=new THREE.Vector2(cam.near,cam.far);
  if(o.clouds){o.clouds(this,cur,cam);this.compCloud(cur,this.a);cur=this.a}
  this.tick('cloud');if(o.shutter!==0){const u=this.mb.uniforms;u.tC.value=cur.texture;u.tD.value=this.main.depthTexture;u.uRD.value.copy(o.riderDelta||new THREE.Vector3());u.uS.value=o.shutter??.5;const t=cur===this.a?this.b:this.a;this.pass(this.mb,t);cur=t}
  this.tick('mb');if(o.dof&&o.dof.a>0){const u=this.dof1.uniforms;u.tC.value=cur.texture;u.tD.value=this.main.depthTexture;u.nf.value=nf;u.uF.value=o.dof.f;u.uA.value=o.dof.a;u.uMx.value=this.dof2.uniforms.uMx.value=o.dof.max||16;this.pass(this.dof1,this.h1);this.dof2.uniforms.tC.value=this.h1.texture;this.pass(this.dof2,this.h2);const q=this.dof3.uniforms;q.tC.value=cur.texture;q.tB.value=this.h2.texture;const t=cur===this.a?this.b:this.a;this.pass(this.dof3,t);cur=t}
  this.tick('dof');
  let src=cur;const B=this.bl;for(let i=0;i<B.length;i++){const u=this.dn.uniforms;u.tC.value=src.texture;u.px.value.set(1/B[i][0].width,1/B[i][0].height);u.uK.value=i?0:1;this.pass(this.dn,B[i][0]);src=B[i][0]}
  let up=B[B.length-1][0];for(let i=B.length-2;i>=0;i--){const u=this.up.uniforms;u.tC.value=up.texture;u.tB.value=B[i][0].texture;u.px.value.set(1/B[i][0].width,1/B[i][0].height);u.uR.value=1.0;this.pass(this.up,B[i][1]);up=B[i][1]}
  this.tick('bloom');const g=o.grade||{},c=this.comp.uniforms;
  if(g.ray){const s=G.uSunDir.value.clone().multiplyScalar(1000).add(cam.position).project(cam);const u=this.ray.uniforms;u.tC.value=B[1][0].texture;u.uSun.value.set(s.x*.5+.5,s.y*.5+.5);this.pass(this.ray,this.q);c.tR.value=this.q.texture}else c.tR.value=this.blk;
  if(g.streak){const u=this.stk.uniforms;u.tC.value=B[1][0].texture;u.uS.value=1.2;u.uTh.value=2.2;this.pass(this.stk,this.st1);u.tC.value=this.st1.texture;u.uS.value=5;u.uTh.value=0;this.pass(this.stk,this.st2);c.tK.value=this.st2.texture;c.uStk.value=g.streak}else c.uStk.value=0;
  c.tC.value=cur.texture;c.tB.value=up.texture;c.uBloom.value=g.bloom??.12;
  c.uExp.value=g.exp??1;{const s=G.uSunDir.value.clone().multiplyScalar(1000).add(cam.position);const inF=s.clone().applyMatrix4(cam.matrixWorldInverse).z<0;s.project(cam);const m=Math.max(Math.abs(s.x),Math.abs(s.y));c.uRay.value=inF?(g.ray||0)*Math.max(0,Math.min(1,(1.12-m)/.25)):0}c.uRayC.value.set(...(g.rayC||[1,1,1]));c.uVig.value=g.vig??.4;c.uGrain.value=g.grain??.05;c.uT.value=G.uTime.value+1;c.uSat.value=g.sat??1;c.uCon.value=g.con??1.06;c.uFade.value=g.fade??1;c.uWhite.value=g.white??0;c.uLift.value.set(...(g.lift||[0,0,0]));c.uGain.value.set(...(g.gain||[1,1,1]));c.uTint.value.set(...(g.tint||[1,1,1]));c.uTA.value=g.title??0;c.uTop.value=g.titleTop??0;if(g.titleTex)c.tT.value=g.titleTex;
  this.pass(this.comp,null);this.tick('comp');
  this.prevVP.copy(this.VP);
 }
 compCloud(src,dst){}
}
