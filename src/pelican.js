import * as THREE from 'three';
import {mkMat} from './mat.js';
import {V,rng,crom,lerp,clamp,ss,noise1,fbm1} from './util.js';
import {B} from './bike.js';
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const FEATH_VERT=/*glsl*/`
 {float t=uv.y;float ph=vF.x;float a=vF.y*uWind;float g=texture2D(uNoise,vec2(uTime*.55+ph*.13,ph*.37)).r-.5;float f=sin(uTime*(17.+ph*3.)+ph*6.28+t*2.6)*.5+g*2.2;float b=a*t*t*(f+.35);p.y+=b;p.z+=a*.4*t*t*g;n=normalize(vec3(-2.*a*t*(f+.35),1.,0.)+n*vec3(1.,.0,1.));}`;
const FEATH_FRAG=/*glsl*/`
 {float t=vUv.y,x=vUv.x*2.-1.;float barb=sin((t*46.+abs(x)*9.)*6.283);float px=fwidth(t*46.+abs(x)*9.);barb*=1.-sat(px*1.6);float sh=smoothstep(.11,.0,abs(x))*(1.-t*.6);
 s.alb*=1.-.10*sat(-barb)-.0*sh;s.alb=mix(s.alb,s.alb*vec3(.80,.74,.64),sh*.55);s.ao=mix(vF.w,1.,smoothstep(.0,.75,t));s.alb*=mix(.80,1.,smoothstep(0.,.6,t));
 s.N=normalize(s.N+vN*0.);s.rough=.68;}`;
export function featherGeo(L,W,o={}){ // length +x 0..1, width z, normal +y
 const p=[],uv=[],ix=[];const tip=o.tip??.75,base=o.base??.35,cam=o.camber??.06,droop=o.droop??.05,cup=o.cup??.10;
 for(let i=0;i<=L;i++){const t=i/L;let w=lerp(base,1,ss(0,.35,t));if(t>tip){const q=(t-tip)/(1-tip);w*=Math.sqrt(Math.max(0,1-q*q*.985))}if(o.taper)w*=1-o.taper*t;
  for(let j=0;j<=W;j++){const v=j/W*2-1;p.push(t,cam*Math.sin(t*3.14)-droop*t*t-cup*w*v*v*.5*(o.cupk??1),v*.5*w);uv.push(j/W,t)}}
 for(let i=0;i<L;i++)for(let j=0;j<W;j++){const a=i*(W+1)+j,b=a+W+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
class Feathers{ // instanced feather batch
 constructor(geo,n,mat,parent){this.n=n;this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.m.userData.shadow=true;this.aC=new Float32Array(n*4).fill(1);this.aF=new Float32Array(n*4);for(let i=0;i<n;i++)this.aF[i*4+3]=.6;geo.setAttribute('aC',new THREE.InstancedBufferAttribute(this.aC,4));geo.setAttribute('aF',new THREE.InstancedBufferAttribute(this.aF,4));parent.add(this.m);this.a=this.m.instanceMatrix.array}
 set(i,bx,by,bz,dx,dy,dz,nx,ny,nz,len,wid){ // d: dir, n: approx normal
  let l=1/Math.hypot(dx,dy,dz);dx*=l;dy*=l;dz*=l;let k=nx*dx+ny*dy+nz*dz;nx-=k*dx;ny-=k*dy;nz-=k*dz;l=1/(Math.hypot(nx,ny,nz)||1);nx*=l;ny*=l;nz*=l;const sx=dy*nz-dz*ny,sy=dz*nx-dx*nz,sz=dx*ny-dy*nx;const a=this.a,o=i*16;
  a[o]=dx*len;a[o+1]=dy*len;a[o+2]=dz*len;a[o+3]=0;a[o+4]=nx*len;a[o+5]=ny*len;a[o+6]=nz*len;a[o+7]=0;a[o+8]=sx*wid;a[o+9]=sy*wid;a[o+10]=sz*wid;a[o+11]=0;a[o+12]=bx;a[o+13]=by;a[o+14]=bz;a[o+15]=1}
 col(i,r,g,b){this.aC[i*4]=r;this.aC[i*4+1]=g;this.aC[i*4+2]=b}
 fx(i,ph,am,sp,ao){this.aF[i*4]=ph;this.aF[i*4+1]=am;this.aF[i*4+2]=sp;this.aF[i*4+3]=ao}
 done(){this.m.instanceMatrix.needsUpdate=true}
}
export class Loft{ // rings along spine; ring: {p,T,S,U,rx,rt,rb}
 constructor(nu,nv,mat,parent,sh=true){this.nu=nu;this.nv=nv;const n=(nu+1)*(nv+1);this.p=new Float32Array(n*3);this.n=new Float32Array(n*3);const uv=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)uv.push(j/nv,i/nu);for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}
  this.g=new THREE.BufferGeometry();this.g.setAttribute('position',new THREE.BufferAttribute(this.p,3));this.g.setAttribute('normal',new THREE.BufferAttribute(this.n,3));this.g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));this.g.setIndex(ix);this.mesh=new THREE.Mesh(this.g,mat);this.mesh.frustumCulled=false;this.mesh.userData.shadow=sh;if(parent)parent.add(this.mesh);this.T=[];}
 build(fn){const{nu,nv,p,n}=this;let k=0;this.T.length=0;
  for(let i=0;i<=nu;i++){const r=fn(i/nu);this.T.push(r);for(let j=0;j<=nv;j++){const a=j/nv*6.2831853,s=Math.sin(a),c=-Math.cos(a);const ry=c>0?r.rt:r.rb;const q=r.pw?Math.pow(Math.abs(s),r.pw)*Math.sign(s):s;const xs=q*r.rx,yu=c*ry;p[k++]=r.p.x+r.S.x*xs+r.U.x*yu;p[k++]=r.p.y+r.S.y*xs+r.U.y*yu;p[k++]=r.p.z+r.S.z*xs+r.U.z*yu}}
  const W=nv+1;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const o=(i*W+j)*3;const i0=Math.max(0,i-1)*W+j,i1=Math.min(nu,i+1)*W+j,j0=i*W+(j?j-1:nv-1),j1=i*W+(j<nv?j+1:1);const ax=p[i1*3]-p[i0*3],ay=p[i1*3+1]-p[i0*3+1],az=p[i1*3+2]-p[i0*3+2],bx=p[j1*3]-p[j0*3],by=p[j1*3+1]-p[j0*3+1],bz=p[j1*3+2]-p[j0*3+2];let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax;let l=Math.hypot(x,y,z);if(l<1e-9){const T=this.T[i].T,s=i<nu/2?-1:1;x=T.x*s;y=T.y*s;z=T.z*s;l=1}n[o]=-x/l;n[o+1]=-y/l;n[o+2]=-z/l}
  // orient outward check
  this.g.attributes.position.needsUpdate=true;this.g.attributes.normal.needsUpdate=true}
 at(u,v,P,N){const{nu,nv,p,n}=this,W=nv+1;const x=clamp(u)*nu,i=Math.min(nu-1,x|0),f=x-i;const y=((v%1)+1)%1*nv,j=Math.min(nv-1,y|0),g=y-j;const a=(i*W+j)*3,b=a+3,c=a+W*3,d=c+3;const w0=(1-f)*(1-g),w1=(1-f)*g,w2=f*(1-g),w3=f*g;for(let k=0;k<3;k++){P[k]=p[a+k]*w0+p[b+k]*w1+p[c+k]*w2+p[d+k]*w3;N[k]=n[a+k]*w0+n[b+k]*w1+n[c+k]*w2+n[d+k]*w3}}
}
const REST=[ // tail→head: x,y, rx,rt,rb
 [-.575,.915,.006,.004,.004],[-.53,.925,.05,.028,.03],[-.43,.96,.115,.075,.085],[-.30,1.005,.168,.125,.135],[-.15,1.06,.196,.165,.165],[.0,1.125,.198,.18,.185],[.115,1.215,.168,.165,.175],[.178,1.32,.112,.112,.125],[.188,1.42,.072,.074,.080],[.165,1.52,.055,.056,.060],[.146,1.62,.048,.050,.053],[.170,1.712,.048,.050,.052],[.238,1.778,.046,.047,.046]];
export const HEAD0=V(.272,1.792,0);
export class Pelican{
 constructor(o={}){
  const q=o.q??1;this.group=new THREE.Group();const g=this.group;const R=rng(o.seed??5);this.o=o;
  const white=[.90,.885,.86];
  const skinW=mkMat({alb:[.80,.775,.74],rough:.8,wrap:.35,trans:.15});
  this.featM=mkMat({inst:true,alb:[1,1,1],rough:.68,trans:.42,wrap:.28,side:THREE.DoubleSide,vert:FEATH_VERT,frag:FEATH_FRAG,wet:.25});
  this.flightM=mkMat({inst:true,alb:[1,1,1],rough:.5,trans:.5,wrap:.1,side:THREE.DoubleSide,vert:FEATH_VERT,wet:.3,frag:/*glsl*/`{float t=vUv.y,x=vUv.x*2.-1.;float barb=sin((t*70.-abs(x)*8.)*6.283);barb*=1.-sat(fwidth(t*70.)*1.6);float sh=smoothstep(.09,.02,abs(x));s.alb*=1.-.22*sat(barb);s.alb=mix(s.alb,vec3(.55,.45,.33)*mix(1.,.15,t),sh*.7);s.N=normalize(s.N+.15*vec3(0.,0.,1.)*x*0.);s.ao=mix(vF.w,1.,smoothstep(0.,.5,t));s.trans*=mix(.25,1.,sat(vC.r*2.));}`});
  this.body=new Loft(96,44,skinW,g);
  // body feathers
  const list=[];{let u=.012;while(u<.985){const r=crom(REST,u);const rad=(r[2]+(r[3]+r[4])/2)/2;const len=u<.62?lerp(.05,.092,ss(0,.3,u))*lerp(1,.62,ss(.48,.66,u)):lerp(.056,.021,ss(.6,.86,u));const wid=len*(u<.62?.62:.42);const circ=6.283*rad;const cnt=Math.max(5,Math.round(circ/(wid*.50)*q));const o=R();for(let j=0;j<cnt;j++)list.push([u+(R()-.5)*.012,(j+o+(R()-.5)*.5)/cnt,len*(.88+.26*R()),wid*(.9+.25*R()),(R()-.5)*.28,.10+R()*.12,R()]);
   // approximate arc speed
   const r2=crom(REST,Math.min(1,u+.01));const sp=Math.hypot(r2[0]-r[0],r2[1]-r[1])/.01;u+=len*(u<.62?.27:.30)/Math.max(sp,.3)/Math.sqrt(q)}}
  this.bl=list;this.bf=new Feathers(featherGeo(4,2,{tip:.35,base:.6,cup:.35,camber:.05,droop:.12}),list.length,this.featM,g);
  list.forEach((f,i)=>{const t=.96+.06*R();const warm=ss(.7,.95,f[0])*.05;this.bf.col(i,white[0]*t,white[1]*t*(1-warm*.6),white[2]*t*(1-warm*1.6));this.bf.fx(i,f[6]*10,f[0]>.6?.10:.07,0,.52)});
  // tail
  this.tf=new Feathers(featherGeo(8,3,{tip:.7,base:.35}),20,this.flightM,g);for(let i=0;i<20;i++){this.tf.col(i,.82,.81,.79);this.tf.fx(i,i*1.7,.06,0,.5)}
  // wings
  this.wings=[this.mkWing(1,g,R),this.mkWing(-1,g,R)];
  // legs
  const legM=mkMat({alb:[.86,.30,.055],rough:.42,trans:.25,wrap:.15,frag:/*glsl*/`{vec2 q=vec2(vUv.x*9.,vUv.y*44.);vec2 c=fract(q+vec2(.5*floor(q.y),0.))-.5;float e=smoothstep(.32,.5,max(abs(c.x),abs(c.y)));s.alb*=1.-.16*e;s.rough+=.10*e;s.alb=mix(s.alb,s.alb*vec3(1.05,.8,.7),texture2D(uNoise,vUv*2.).r);}`});
  this.legs=[1,-1].map((s,k)=>{const L={s,drum:new Loft(20,22,skinW,g),tar:new Loft(22,16,legM,g)};const n=230;const fl=[];for(let i=0;i<n;i++)fl.push([Math.pow((i+.5)/n,.9)*.98,R(),.055*(1-.5*i/n)*(.85+.3*R()),R()]);L.fl=fl;L.ft=new Feathers(featherGeo(4,2,{tip:.35,base:.6,cup:.35,droop:.14}),n,this.featM,g);for(let i=0;i<n;i++){const t=.95+.07*R();L.ft.col(i,white[0]*t,white[1]*t,white[2]*t);L.ft.fx(i,fl[i][3]*10,.08,0,.5)}
   L.foot=new THREE.Mesh(this.footGeo(),mkMat({alb:[.88,.31,.05],rough:.4,trans:.6,wrap:.2,side:THREE.DoubleSide,vcol:true,frag:`s.alb*=mix(.8,1.,vC.a);s.alb*=.85+.3*texture2D(uNoise,vL.xz*7.).a;`}));L.foot.userData.shadow=true;g.add(L.foot);return L});
  // head
  this.head=new THREE.Group();g.add(this.head);this.buildHead(R,skinW);
  // scarf
  if(o.scarf!==false)this.buildScarf(R);
 }
 footGeo(){const p=[],c=[],ix=[],uv=[];const A=36,Rn=12;const toe=[[-.46,.128],[-.02,.152],[.42,.128]];for(let side=0;side<2;side++){const b0=p.length/3;for(let i=0;i<=A;i++){const a=lerp(-.56,.52,i/A);let R=.0;let near=9;for(const[ta,tl]of toe){const d=(a-ta);near=Math.min(near,Math.abs(d));}
   // web edge scalloped between toes
   const span=(a+.46)/.44;const f=span<0?0:span<1?span:span<2?span-1:0;R=lerp(.128,.152,clamp(1-Math.abs(a+.02)/.44))-.024*Math.sin(Math.PI*f);if(a<-.46)R=.128*(1-(-.46-a)*4);if(a>.42)R=.128*(1-(a-.42)*4);
   for(let j=0;j<=Rn;j++){const r=j/Rn;const d=near*Math.max(.02,r*R);const w=.0062*(1-.25*r);const ridge=.0088*(1-.45*r)*Math.exp(-d*d/(w*w));const kn=1+.22*Math.pow(Math.sin(r*9.5),2);const rr=.012+r*R;const y=(side?-.0012-ridge*.55:.0012+ridge*kn)-.010*r*r*1.2;p.push(Math.cos(a)*rr,y,Math.sin(a)*rr*1.08);const e=Math.exp(-d*d/(w*w));c.push(lerp(1,1,e),lerp(1.15,.9,e),lerp(1.3,.8,e),e);uv.push(i/A,r)}}
   for(let i=0;i<A;i++)for(let j=0;j<Rn;j++){const a=b0+i*(Rn+1)+j,b=a+Rn+1;side?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aVC',new THREE.Float32BufferAttribute(c,4));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
 mkWing(s,g,R){
  const w={s,arm:new Loft(30,14,this.armM||(this.armM=mkMat({alb:[.80,.775,.74],rough:.8,wrap:.3})),g)};
  const rows=[];const add=(n,w0,w1,off,len,wid,lift,side,kind)=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;rows.push({w:lerp(w0,w1,t),off,len:typeof len==='function'?len(t):len,wid,lift,side,kind,j:R(),t,i})}};
  // flight feathers: primaries 10, secondaries 18, tertials 6
  add(9,.05,.98,.0,t=>lerp(.20,.27,t),.062,0,0,'t');add(18,1.02,1.98,.0,t=>lerp(.29,.28,t),.056,0,0,'s');add(10,2.04,3.0,.0,t=>lerp(.33,.54,Math.sin(Math.min(1,t*1.18)*1.57))*(t>.86?.93:1),.055,0,0,'p');
  w.nf=rows.length;
  add(3,2.05,2.35,-.012,t=>lerp(.13,.09,t),.032,.03,1,'a');
  for(const sd of[1,-1]){for(const[n,ph,l0,l1,wd,k]of[[34,2.55,.175,.135,.054,'c1'],[36,2.05,.140,.095,.050,'c2'],[40,1.62,.105,.070,.044,'c3'],[44,1.22,.080,.052,.038,'c4'],[48,.85,.062,.040,.032,'c5'],[50,.50,.050,.032,.028,'c6'],[50,.16,.042,.026,.026,'c7']])add(n,.03,2.95,ph,t=>lerp(l0,l1,t),wd,0,sd,k)}
  w.rows=rows;w.f=new Feathers(featherGeo(9,4,{tip:.80,base:.35,camber:.05,droop:.07,cup:.12}),rows.length,this.flightM,g);
  rows.forEach((r,i)=>{let c=[.88,.865,.84];const t=.95+.08*R();if(r.kind==='p')c=[.028,.026,.028];if(r.kind==='s'){const k=ss(.05,.55,r.t);c=[lerp(.62,.032,k),lerp(.60,.03,k),lerp(.57,.032,k)]}if(r.kind==='a')c=[.06,.055,.055];if((r.kind==='c1'||r.kind==='c2')&&r.w>2.15)c=[.09,.085,.085];w.f.col(i,c[0]*t,c[1]*t,c[2]*t);w.f.fx(i,R()*10,r.kind==='p'?.05:r.kind==='s'||r.kind==='t'?.055:.06,0,.5)});
  w.P=[V(),V(),V(),V()];w.D=[V(),V(),V(),V()];w.N=[V(),V(),V(),V()];return w}
 buildHead(R,skinW){
  const h=this.head;
  const face=mkMat({alb:[1,1,1],rough:.5,trans:.2,wrap:.25,vcol:true,frag:/*glsl*/`{float f=texture2D(uNoise,vL.xy*9.+vL.z*4.).a;s.alb*=.86+.28*f;s.N=normalize(s.N+.22*(vec3(texture2D(uNoise,vL.xy*14.).a,texture2D(uNoise,vL.xy*14.+.4).a,.5)-.5));}`});
  // skull loft with skin patch vertex colours
  const HR=[[-.092,.010,.004,.004,.004],[-.084,.012,.026,.024,.024],[-.060,.013,.0435,.040,.042],[-.022,.012,.0505,.049,.050],[.018,.008,.050,.050,.050],[.055,.002,.0435,.043,.044],[.090,-.004,.036,.032,.034],[.115,-.007,.032,.024,.026]];
  const sk=new Loft(40,40,face,h);sk.build(u=>{const r=crom(HR,u),r2=crom(HR,Math.min(1,u+.01)),r1=crom(HR,Math.max(0,u-.01));const T=V(r2[0]-r1[0],r2[1]-r1[1]).normalize();return{p:V(r[0],r[1]),T,S:Z,U:V(-T.y,T.x,0),rx:r[2],rt:r[3],rb:r[4]}});this.skull=sk;
  const n=sk.p.length/3,vc=new Float32Array(n*4);const E=this.eyeP=V(.030,.022,.0425);const isSkin=(x,y,z)=>{const dx=(x-.046)/.052,dy=(y-.010)/.029;let k=1-ss(.72,1.06,Math.hypot(dx,dy));k=Math.max(k,ss(.066,.09,x+.35*Math.abs(y)));return k};this.isSkin=isSkin;
  for(let i=0;i<n;i++){const x=sk.p[i*3],y=sk.p[i*3+1],z=Math.abs(sk.p[i*3+2]);const k=z>.018||x>.08?isSkin(x,y,z):0;const c=[lerp(.86,.93,k),lerp(.84,.35,k),lerp(.80,.045,k)];const rd=Math.exp(-Math.pow(Math.hypot(x-E.x,y-E.y)/.020,2))*k;vc[i*4]=lerp(c[0],.85,rd);vc[i*4+1]=lerp(c[1],.20,rd*.8);vc[i*4+2]=lerp(c[2],.05,rd*.8);vc[i*4+3]=1}
  sk.g.setAttribute('aVC',new THREE.BufferAttribute(vc,4));
  // head feathers
  const hl=[];for(let i=0;i<1500;i++){const u=.03+.86*Math.pow(R(),.9),v=R();const P=[0,0,0],N=[0,0,0];sk.at(u,v,P,N);const zz=Math.abs(P[2]);if((zz>.018||P[0]>.07)&&isSkin(P[0],P[1],zz)>.25)continue;if(P[0]>.040&&P[1]<.004)continue;hl.push([u,v,P,N])}
  const hf=new Feathers(featherGeo(3,2,{tip:.3,base:.7,cup:.3,droop:.16}),hl.length+26,this.featM,h);this.hf=hf;
  hl.forEach(([u,v,P,N],i)=>{const len=.020*(.8+.5*R())*lerp(1.2,.62,ss(.2,.8,u));const l=.28;const dwn=ss(.01,-.04,P[1])*ss(.05,-.03,P[0]);hf.set(i,P[0]-N[0]*.001,P[1]-N[1]*.001,P[2]-N[2]*.001,-1+N[0]*l+dwn*.7,(R()-.5)*.3+N[1]*l-.05-dwn*1.5,(R()-.5)*.3+N[2]*l,N[0],N[1],N[2],len,len*.45);const t=.96+.07*R();hf.col(i,.90*t,.875*t,.83*t);hf.fx(i,R()*10,.10,0,.55)});
  // crest on nape
  this.crest=[];for(let i=0;i<26;i++){const t=i/25;const a=lerp(.5,2.7,t);const P=V(-.080+.012*Math.sin(t*3),.012+.05*Math.cos(a*.9)*.9,(R()-.5)*.026);this.crest.push({P,a:lerp(.55,-.5,t)+(R()-.5)*.15,z:(R()-.5)*.35,l:.052+.03*Math.sin(t*3.1)+R()*.012,ph:R()*10});const k=hl.length+i;hf.col(k,.90,.86,.77);hf.fx(k,R()*10,.20,0,.7)}this.hn=hl.length;hf.done();
  // eyes
  const eyeM=mkMat({alb:[1,1,1],rough:.05,wet:0,uniforms:{uGaze:{value:new THREE.Vector2(0,0)},uGlint:{value:new THREE.Color(0,0,0)},uCatch:{value:new THREE.Color(1.2,1.3,1.4)},uCDir:{value:V(.35,.75,.55).normalize()}},decl:'uniform vec2 uGaze;uniform vec3 uGlint,uCatch,uCDir;',frag:/*glsl*/`{vec3 q=normalize(vL);q.xy-=uGaze;float r=length(q.xy)*step(0.,vL.z*sign(vL.z));float a=atan(q.y,q.x);float ir=smoothstep(.90,.84,r);vec3 iris=mix(vec3(.07,.022,.006),vec3(.42,.15,.022),smoothstep(.45,.8,r)*(.7+.5*texture2D(uNoise,vec2(a*1.2,r*.5)).a));iris*=1.-.75*smoothstep(.74,.88,r);float pu=smoothstep(.56,.52,r);s.alb=mix(vec3(.10,.06,.045),iris,ir);s.alb=mix(s.alb,vec3(.002),pu);s.emi=uGlint*pow(sat(dot(reflect(-s.V,s.N),normalize(uSunDir+vec3(0.,.12,0.)))),220.)*8.+envS(reflect(-s.V,s.N),1.)*.06;vec3 rr=reflect(-s.V,s.N);s.emi+=uCatch*(smoothstep(.955,.975,dot(rr,uCDir))+.35*smoothstep(.985,.992,dot(rr,normalize(uCDir*vec3(-.6,-.3,1.)))));}`});this.eyeM=eyeM;
  const lidM=mkMat({alb:[.88,.36,.09],rough:.55,trans:.1,wrap:.2,side:THREE.DoubleSide,frag:`s.alb*=.8+.4*texture2D(uNoise,vL.xy*20.).a;`});
  this.eyes=[1,-1].map(s=>{const e=new THREE.Group();e.position.set(E.x,E.y,E.z*s);e.scale.set(1,1,s);h.add(e);const ball=new THREE.Mesh(new THREE.SphereGeometry(.0162,36,24),eyeM);ball.scale.z=.72;ball.rotation.y=.22;e.add(ball);const mkLid=()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.0176,30,16,0,Math.PI*2,0,Math.PI/2),lidM);m.scale.z=.78;const pv=new THREE.Group();pv.add(m);e.add(pv);return{pv,m}};const up=mkLid(),lo=mkLid();lo.m.rotation.x=Math.PI;const rim=new THREE.Mesh(new THREE.TorusGeometry(.0163,.0021,10,40),lidM);rim.position.z=.0028;rim.rotation.y=.22;e.add(rim);[ball,up.m,lo.m,rim].forEach(m=>m.userData.shadow=true);return{e,up,lo,s}});
  // beak
  const beakM=mkMat({alb:[1,1,1],rough:.36,trans:.22,wrap:.15,vcol:true,side:THREE.DoubleSide,frag:/*glsl*/`{float f=texture2D(uNoise,vec2(vL.x*2.2,vL.z*16.+vL.y*9.)).r;float g=texture2D(uNoise,vec2(vL.x*9.,vL.z*40.)).a;s.alb*=.80+.42*f;s.alb*=.92+.16*g;s.rough+=.18*(g-.5);s.N=normalize(s.N+.10*(vec3(0.,g,texture2D(uNoise,vec2(vL.x*5.,vL.z*50.+.5)).a)-vec3(0.,.5,.5)));}`});this.beakM=beakM;
  this.BL=.455;const UB=[[0,.028,.017,.016],[.035,.0345,.0225,.016],[.09,.0325,.0212,.013],[.25,.026,.017,.010],[.5,.0215,.0125,.0085],[.75,.0225,.010,.0075],[.92,.0225,.0088,.007],[.985,.014,.0065,.006],[1,.003,.002,.002]];
  this.upper=new THREE.Group();this.upper.position.set(.092,.002,0);h.add(this.upper);
  const ub=new Loft(70,28,beakM,this.upper);const samp=(T,u)=>{for(let i=1;i<T.length;i++)if(u<=T[i][0]){const t=(u-T[i-1][0])/(T[i][0]-T[i-1][0]);const s=t*t*(3-2*t);return T[i].map((q,k)=>lerp(T[i-1][k],q,k?s:t))}return T[T.length-1]};this.samp=samp;
  const bend=u=>-.018*u*u-.004*ss(.9,1,u);ub.build(u=>{const r=samp(UB,u);const x=u*this.BL;const T=V(1,-.036*u*2/this.BL*.45,0).normalize();return{p:V(x,bend(u)-.026*ss(.945,1,u),0),T,S:Z,U:V(-T.y,T.x,0),rx:r[1],rt:r[2],rb:r[3]*.72}});
  const cv=(L,fn)=>{const n=L.p.length/3,c=new Float32Array(n*4);for(let i=0;i<n;i++){const k=fn(L.p[i*3],L.p[i*3+1],L.p[i*3+2]);c.set([...k,1],i*4)}L.g.setAttribute('aVC',new THREE.BufferAttribute(c,4))};
  const beakCol=(x,y,z,lo)=>{const u=x/this.BL;const a=[.94,.37,.040],b=[.95,.27,.055],t=[.85,.10,.022];let c=a.map((q,i)=>lerp(q,b[i],ss(.1,.7,u)));const ridge=lo?0:Math.exp(-z*z/.00007)*(1-ss(.8,.95,u));c=c.map((q,i)=>lerp(q,[.80,.48,.28][i],ridge*.55));c=c.map((q,i)=>lerp(q,t[i],ss(.90,.97,u)));return c};
  cv(ub,(x,y,z)=>beakCol(x,y,z,0));ub.mesh.userData.shadow=true;
  // lower mandible (jaw group rotates)
  this.jaw=new THREE.Group();this.jaw.position.set(.060,-.0075,0);h.add(this.jaw);
  const jawHalf=u=>samp([[0,.037],[.12,.0355],[.3,.029],[.55,.0225],[.8,.0215],[.93,.0165],[1,.002]],u)[1];this.jawHalf=jawHalf;const JL=this.JL=this.BL+.022;
  for(const s of[1,-1]){const r=new Loft(60,10,beakM,this.jaw);r.build(u=>{const x=u*JL;const T=V(1,-.03*u,0).normalize();return{p:V(x,bend(u)*.95-.002,s*jawHalf(u)*.96),T,S:Z,U:V(-T.y,T.x,0),rx:.0042*(1-.4*u)*ss(-.01,.05,u),rt:.0052*(1-.4*u)*ss(-.01,.05,u),rb:.0062*(1-.4*u)*ss(-.01,.05,u)}});cv(r,(x,y,z)=>beakCol(x,y,z,1))}
  // pouch
  const pm=this.pouchM=mkMat({alb:[.95,.34,.038],rough:.34,trans:1.05,wrap:.25,side:THREE.DoubleSide,frag:/*glsl*/`{float w=texture2D(uNoise,vec2(vUv.y*1.1,vUv.x*3.6)).r;float w2=texture2D(uNoise,vec2(vUv.y*.7+.3,vUv.x*9.)).g;float v=texture2D(uNoise,vUv.yx*vec2(3.,2.5)).b;s.alb*=vec3(1.)*(.72+.5*w);s.alb=mix(s.alb,vec3(.78,.16,.045),smoothstep(.06,.0,abs(v-.42))*.35);float e=.004;vec2 a=vec2(vUv.y*1.1,vUv.x*3.6);float dx=texture2D(uNoise,a+vec2(e,0.)).r-texture2D(uNoise,a-vec2(e,0.)).r,dy=texture2D(uNoise,a+vec2(0.,e)).r-texture2D(uNoise,a-vec2(0.,e)).r;vec3 tx=normalize(dFdx(vP)),ty=normalize(dFdy(vP));s.N=normalize(s.N-(vec3(0.,1.,0.)*dy+vec3(1.,0.,0.)*dx)*2.4*.35-vec3(0.,1.,0.)*(w2-.5)*.25);s.rough=.30+.2*w2;}`});
  const PU=46,PV=26;this.PU=PU;this.PV=PV;const uv=[],ix=[];for(let i=0;i<=PU;i++)for(let j=0;j<=PV;j++)uv.push(j/PV,i/PU);for(let i=0;i<PU;i++)for(let j=0;j<PV;j++){const a=i*(PV+1)+j,b=a+PV+1;ix.push(a,a+1,b,b,a+1,b+1)}const pg=this.pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array((PU+1)*(PV+1)*3),3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));pg.setIndex(ix);this.pouch=new THREE.Mesh(pg,pm);this.pouch.frustumCulled=false;this.pouch.userData.shadow=true;h.add(this.pouch);
 }
 buildScarf(R){
  const m=this.scM=mkMat({alb:[.62,.018,.022],rough:.85,trans:.35,wrap:.3,side:THREE.DoubleSide,wet:.15,frag:/*glsl*/`{vec2 q=vUv*vec2(uRib.x,uRib.y);float a=fract(q.x)-.5;float k=abs(a)*2.;float yy=fract(q.y+k*.5);float st=smoothstep(.0,.35,yy)*smoothstep(1.,.65,yy);float fd=1.-sat(max(fwidth(q.x),fwidth(q.y))*1.2);float h=(1.-k*k)*.6+st*.4;s.alb*=mix(.8,.45+.75*h,fd);s.N=normalize(s.N+fd*.35*vec3(a*2.,yy-.5,0.));float stripe=step(.86,vUv.y)*step(vUv.y,.90)+step(.93,vUv.y)*step(vUv.y,.96);s.alb=mix(s.alb,vec3(.80,.74,.62)*(.6+.5*h),stripe*uStr);}`,decl:'uniform vec2 uRib;uniform float uStr;',uniforms:{uRib:{value:new THREE.Vector2(14,60)},uStr:{value:0}}});
  this.wrapL=[0,1,2].map(()=>new Loft(48,16,m,this.group));
  const m2=this.scT=mkMat({alb:[.62,.018,.022],rough:.85,trans:.45,wrap:.3,side:THREE.DoubleSide,wet:.15});m2.fragmentShader=m.fragmentShader;m2.uniforms.uRib={value:new THREE.Vector2(9,70)};m2.uniforms.uStr={value:1};
  this.knot=new THREE.Mesh(new THREE.SphereGeometry(.036,20,14),m);this.knot.scale.set(1,.9,1.1);this.knot.userData.shadow=true;this.group.add(this.knot);
  const SN=26,SW=5;this.SN=SN;this.SW=SW;this.tails=[0,1].map(k=>{const len=k?.82:1.02;const N=SN*SW;const uv=[],ix=[];for(let i=0;i<SN;i++)for(let j=0;j<SW;j++)uv.push(j/(SW-1),i/(SN-1));for(let i=0;i<SN-1;i++)for(let j=0;j<SW-1;j++){const a=i*SW+j,b=a+SW;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const mesh=new THREE.Mesh(g,m2);mesh.frustumCulled=false;mesh.userData.shadow=true;this.group.add(mesh);
   return{mesh,g,p:new Float32Array(N*3),q:new Float32Array(N*3),len,k,init:false}});
 }
 // anchor points: rows of the first ring in local space
 simScarf(dt,wind,grav,t,anchor,dirS,turb=1){ // verlet; anchor V, dirS width dir; wind in local space m/s
  const{SN,SW}=this;for(const s of this.tails){const dl=s.len/(SN-1),dw=.105/(SW-1);const A=anchor,k=s.k;
   const ax=(j)=>[A.x-.012-.01*k,A.y-.008+(k?-.022:.012)+dirS.y*(j-(SW-1)/2)*dw*.75,A.z+(k?.018:-.018)+dirS.z*(j-(SW-1)/2)*dw*.75];
   if(!s.init){for(let i=0;i<SN;i++)for(let j=0;j<SW;j++){const a=ax(j),o=(i*SW+j)*3;s.p[o]=s.q[o]=a[0]-i*dl*.95;s.p[o+1]=s.q[o+1]=a[1]-i*dl*.2+.01*Math.sin(i);s.p[o+2]=s.q[o+2]=a[2]+.01*Math.sin(i*.7+k)}s.init=true}
   const sub=4,h=dt/sub;for(let u=0;u<sub;u++){const tt=t-dt+h*(u+1);const p=s.p,q=s.q;
    for(let i=1;i<SN;i++)for(let j=0;j<SW;j++){const o=(i*SW+j)*3;const i0=Math.max(0,i-1)*SW+j,i1=Math.min(SN-1,i+1)*SW+j,j0=i*SW+Math.max(0,j-1),j1=i*SW+Math.min(SW-1,j+1);
     const ex=p[i1*3]-p[i0*3],ey=p[i1*3+1]-p[i0*3+1],ez=p[i1*3+2]-p[i0*3+2],fx=p[j1*3]-p[j0*3],fy=p[j1*3+1]-p[j0*3+1],fz=p[j1*3+2]-p[j0*3+2];let nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;const l=1/(Math.hypot(nx,ny,nz)+1e-9);nx*=l;ny*=l;nz*=l;
     const vx=(p[o]-q[o])/h,vy=(p[o+1]-q[o+1])/h,vz=(p[o+2]-q[o+2])/h;const sx=p[o],T=turb;
     const wx=wind.x*(1+.35*T*fbm1(tt*2.2+sx*1.3,1+k)),wy=wind.y+wind.length()*T*(.30*Math.sin(tt*8.5+sx*7+k*2)+.38*fbm1(tt*3.1+sx*2.2,5+k)),wz=wind.z+wind.length()*T*(.26*Math.sin(tt*6.3+sx*6+k*1.3+j*.2)+.42*fbm1(tt*2.7+sx*2+j*.15,9+k));
     const rx=wx-vx,ry=wy-vy,rz=wz-vz;const dn=(rx*nx+ry*ny+rz*nz)*1.9;const ax_=grav.x+nx*dn+rx*.55,ay_=grav.y+ny*dn+ry*.55,az_=grav.z+nz*dn+rz*.55;
     const dmp=.992;const px=p[o],py=p[o+1],pz=p[o+2];p[o]+=(px-q[o])*dmp+ax_*h*h;p[o+1]+=(py-q[o+1])*dmp+ay_*h*h;p[o+2]+=(pz-q[o+2])*dmp+az_*h*h;q[o]=px;q[o+1]=py;q[o+2]=pz}
    for(let j=0;j<SW;j++){const a=ax(j),o=j*3;for(let c=0;c<3;c++){q[o+c]=p[o+c]=a[c]}}
    const con=(a,b,L,st)=>{a*=3;b*=3;const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2];const d=Math.hypot(dx,dy,dz)+1e-9;const f=(d-L)/d*st;const wa=a<SW*3?0:1,wb=b<SW*3?0:1,w=wa+wb;if(!w)return;const ka=f*wa/w,kb=f*wb/w;p[a]+=dx*ka;p[a+1]+=dy*ka;p[a+2]+=dz*ka;p[b]-=dx*kb;p[b+1]-=dy*kb;p[b+2]-=dz*kb};
    for(let it=0;it<7;it++){for(let i=0;i<SN;i++)for(let j=0;j<SW;j++){const a=i*SW+j;if(i<SN-1)con(a,a+SW,dl,1);if(j<SW-1)con(a,a+1,dw,1);if(i<SN-1&&j<SW-1){con(a,a+SW+1,Math.hypot(dl,dw),.6);con(a+1,a+SW,Math.hypot(dl,dw),.6)}if(i<SN-2)con(a,a+2*SW,dl*2,.12);if(j<SW-2)con(a,a+2,dw*2,.6)}}
   }}
 }
 // main pose
 pose(P){
  const{t=0,crankA=0,open=0,flap=0,flapV=0,bob=0,roll=0,crouch=0,wind=1,feetOff=0}=P;const g=this.group;
  const cp=Math.sin(crankA*1),dn=Math.cos(2*crankA);
  // body control points
  const pts=REST.map(r=>r.slice());const piv=[-.2,.93];const pit=(P.pitch||0)+crouch*-.16;const c=Math.cos(pit),s=Math.sin(pit);
  const by=bob+.006*dn+(P.stand||0)*.09,bx=(P.stand||0)*.07;
  const HX=P.head||{x:0,y:0,z:0};
  // body lift
  for(let i=0;i<pts.length;i++){const q=pts[i];const x=q[0]-piv[0],y=q[1]-piv[1];const k=i<=7?1:1-ss(7,12,i);const rx=x*c-y*s-x,ry=x*s+y*c-y;const nz=i<=7?0:ss(7,12,i);
   q[0]+=rx*(i<=7?1:k)+bx*(i<=7?1:k*.6+.4*0)+nz*HX.x;q[1]+=ry*(i<=7?1:k)+by*k+nz*HX.y;q.push(nz*HX.z+(P.sway||0)*(i<=7?ss(0,6,i):1-ss(7,11,i)))}
  const yaw=P.headYaw||0,pitch=P.headPitch||0,hr=P.headRoll||0;
  const sp=u=>crom(pts,u);
  const NU=this.body.nu;const bodyRoll=P.bodyRoll||0;
  this.body.build(u=>{const r=sp(u),a=sp(Math.max(0,u-.006)),b=sp(Math.min(1,u+.006));const T=V(b[0]-a[0],b[1]-a[1],b[5]-a[5]).normalize();const yk=ss(.62,1,u);const S=V(-Math.sin(yaw*yk*.8),Math.sin(bodyRoll)*(1-yk),Math.cos(yaw*yk*.8));S.addScaledVector(T,-S.dot(T)).normalize();const U=V().crossVectors(S,T);return{p:V(r[0],r[1],r[5]),T,S,U,rx:Math.max(.002,r[2]),rt:Math.max(.002,r[3]),rb:Math.max(.002,r[4])}});
  // U orientation: S×T for S=z,T=x => y up
  const Pp=[0,0,0],Nn=[0,0,0];const Bf=this.bf,TT=this.body.T;
  for(let i=0;i<this.bl.length;i++){const f=this.bl[i];this.body.at(f[0],f[1],Pp,Nn);const T=TT[Math.min(NU,Math.round(clamp(f[0])*NU))];const S=T.S;const ru=.05*Math.sin(t*9+f[6]*30+f[0]*20)*wind;const l=f[5]+ru*.5+(f[0]>.6?.10:0);const k=f[4]+ru*.6;
   let dx=-T.T.x+S.x*k,dy=-T.T.y-.06+S.y*k,dz=-T.T.z+S.z*k;const dn_=dx*Nn[0]+dy*Nn[1]+dz*Nn[2];dx+=Nn[0]*(l+.05-dn_);dy+=Nn[1]*(l+.05-dn_);dz+=Nn[2]*(l+.05-dn_);
   const bo=f[2]*.03;Bf.set(i,Pp[0]-Nn[0]*bo,Pp[1]-Nn[1]*bo,Pp[2]-Nn[2]*bo,dx,dy,dz,Nn[0],Nn[1],Nn[2],f[2],f[3])}Bf.done();
  // tail fan
  {const r=TT[3];const sprd=lerp(.10,.55,Math.max(open,P.tailFan||0));for(let i=0;i<20;i++){const a=(i-9.5)/9.5;const d=r.T.clone().multiplyScalar(-1).addScaledVector(r.S,a*sprd*1.2).addScaledVector(r.U,-.12-.10*Math.abs(a)+.05*Math.sin(t*7+i)*wind*.5);const b=r.p.clone().addScaledVector(r.S,a*.035).addScaledVector(r.U,-.004*Math.abs(i-9.5)*.3+.004);this.tf.set(i,b.x,b.y,b.z,d.x,d.y,d.z,r.U.x,r.U.y,r.U.z,.215-.05*a*a,.048)}this.tf.done()}
  // wings
  const chest=TT[Math.round(NU*.455)];this.chest=chest;
  for(const w of this.wings)this.poseWing(w,P,chest,t,wind);
  // legs
  const tmp=V();for(let i=0;i<2;i++){const L=this.legs[i],s=L.s;const bd=TT[Math.round(NU*.40)];const K=V(bd.p.x+.055,bd.p.y-.155,s*.108);const pc=(P.pedalW?P.pedalW[i]:V(B.bb.x+s*Math.cos(crankA)*B.crank,B.bb.y+s*Math.sin(crankA)*B.crank,s*.1275));
   const phase=s>0?crankA:crankA+Math.PI;const tilt=-.20-.20*Math.cos(phase+.6);L.tilt=tilt;
   const ank=V(pc.x-.052,pc.y+.026,pc.z).add(V(0,feetOff,0));// foot root (heel)
   const l1=.375,l2=.405;const d=ank.clone().sub(K);let D=d.length();const Dm=Math.min(D,(l1+l2)*.998);const a=Math.acos(clamp((l1*l1+Dm*Dm-l2*l2)/(2*l1*Dm),-1,1));const dir=d.clone().normalize();const bk=V(-1,.0,s*.10);bk.addScaledVector(dir,-bk.dot(dir)).normalize();const J=K.clone().addScaledVector(dir,Math.cos(a)*l1).addScaledVector(bk,Math.sin(a)*l1);
   const top=V(bd.p.x-.03,bd.p.y-.05,s*.085);
   L.drum.build(u=>{const q=u<.25?top.clone().lerp(K,u/.25*.6):null;const p=V();const e=u;const A=top,Bz=K.clone().lerp(J,.18),C=J.clone().lerp(K,-.02);p.copy(A).multiplyScalar((1-e)*(1-e)).addScaledVector(Bz,2*e*(1-e)).addScaledVector(C,e*e);const T=V().copy(Bz).sub(A).multiplyScalar(2*(1-e)).addScaledVector(V().copy(C).sub(Bz),2*e).normalize();const S=V(0,0,1).addScaledVector(T,-T.z).normalize();const U=V().crossVectors(S,T);const r=lerp(.088,.021,Math.pow(ss(.05,1,u),.85))*(u>.985?.6:1);return{p,T,S,U,rx:r*.92,rt:r,rb:r}});
   for(let k=0;k<L.fl.length;k++){const f=L.fl[k];L.drum.at(f[0]*.97,f[1],Pp,Nn);const T=L.drum.T[Math.round(f[0]*20)].T;let dx=T.x-.12*wind,dy=T.y,dz=T.z;const dn_=dx*Nn[0]+dy*Nn[1]+dz*Nn[2];dx+=Nn[0]*(.2-dn_);dy+=Nn[1]*(.2-dn_);dz+=Nn[2]*(.2-dn_);L.ft.set(k,Pp[0]-Nn[0]*.003,Pp[1]-Nn[1]*.003,Pp[2]-Nn[2]*.003,dx,dy,dz,Nn[0],Nn[1],Nn[2],f[2],f[2]*.62)}L.ft.done();
   L.tar.build(u=>{const e=u;const p=J.clone().lerp(ank,e);const T=ank.clone().sub(J).normalize();p.addScaledVector(V(-T.y,T.x,0),-.012*Math.sin(e*3.14));const S=V(0,0,1).addScaledVector(T,-T.z).normalize();const U=V().crossVectors(S,T);const r=.0108+.0075*Math.exp(-Math.pow(e/.07,2))+.006*Math.exp(-Math.pow((1-e)/.07,2));return{p,T,S,U,rx:r*(e<.001||e>.999?.3:1),rt:r*(e<.001||e>.999?.3:1),rb:r*(e<.001||e>.999?.3:1)}});
   L.foot.position.copy(ank).add(V(-.004,-.002,0));L.foot.rotation.set(0,s*-.10,tilt*.55);
  }
  // head
  const hd=this.head;const top=TT[NU];hd.position.set(HEAD0.x+HX.x,HEAD0.y+HX.y,HX.z);const e=new THREE.Euler(hr,-yaw,pitch,'YZX');hd.quaternion.setFromEuler(e);
  this.poseHead(P,t,wind);
  // scarf wrap
  if(this.wrapL){const cu=.565;const r=TT[Math.round(NU*cu)],r2=TT[Math.round(NU*.60)],r3=TT[Math.round(NU*.583)];this.wrapL.forEach((L,k)=>{const q=k==2?r3:k?r2:r;const tilt=k==2?-.03:k?.10:-.16;L.build(u=>{const a=u*6.2831853;const ca=-Math.cos(a),sa=Math.sin(a);const rx=q.rx*1.0+.022,ry=(q.rt+q.rb)/2+.020;const rad=1+.03*Math.sin(a*3+k*2);const p=q.p.clone().addScaledVector(q.S,sa*rx*rad).addScaledVector(q.U,ca*ry*rad).addScaledVector(q.T,tilt*ca*ry+.008*Math.sin(a*2+k));const T=q.S.clone().multiplyScalar(Math.cos(a)*rx).addScaledVector(q.U,Math.sin(a)*ry).normalize();const S=q.T.clone().addScaledVector(T,-q.T.dot(T)).normalize();const U=V().crossVectors(S,T);return{p,T,S,U,rx:k==2?.050:.042,rt:k==2?.017:.019,rb:k==2?.017:.019,pw:.8}})});
   const kn=r.p.clone().addScaledVector(r.U,(r.rt+.030)).addScaledVector(r.S,.045);this.knot.position.copy(kn);this.knotP=kn;}
 }
 scarfUpdate(){for(const s of this.tails){const a=s.g.attributes.position.array;const w=this.group;for(let i=0;i<a.length;i+=3){a[i]=s.p[i];a[i+1]=s.p[i+1];a[i+2]=s.p[i+2]}s.g.attributes.position.needsUpdate=true;s.g.computeVertexNormals();const n=s.g.attributes.normal}}
 poseWing(w,P,chest,t,wind){
  const s=w.s,op=ss(0,1,P.open||0);const sh=chest.p.clone().addScaledVector(chest.U,.075).addScaledVector(chest.S,s*.135);sh.x+=.02;
  const grip=(P.gripW?P.gripW[s>0?0:1]:V(.30,.945,s*.234)).clone().add(V(-.005,.026,0));
  // ride pose
  const wr=grip,fw=wr.clone().sub(sh);const l1=.285,l2=.30;const D=Math.min(fw.length(),(l1+l2)*.99);const dir=fw.clone().normalize();const a=Math.acos(clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1));const pole=V(-.35,-.42,s*.95);pole.addScaledVector(dir,-pole.dot(dir)).normalize();const el=sh.clone().addScaledVector(dir,Math.cos(a)*l1).addScaledVector(pole,Math.sin(a)*l1);
  const flut=.10*Math.sin(t*5.3+s)*wind*.4;
  const rP=[sh,el,wr,wr.clone().add(V(-.135,-.035+flut*.1,s*.05))];
  const rD=[V(-.80,-.62,s*.02),V(-.82,-.58,s*.06),V(-.88,-.48+flut*.25,s*.10),V(-.95,-.30+flut*.5,s*.02)];const no=V(.10,.30,s*1);const rN=[no.clone(),V(.05,.25,s*1),V(.05,.35,s*1),V(.1,.5,s*1)];
  // fly pose
  const F=P.wing||{};const fl=P.flap||0,fv=P.flapLag??fl;const a1=.16+fl*.75,a2=a1*.35+fv*.42-.02,a3=a2*.6+fv*.55-.10;const sw=F.sweep||0;const mv=(b,l,an,x)=>b.clone().add(V(x*l,Math.sin(an)*l,s*Math.cos(an)*l));
  const L1=.34,L2=.46,L3=.36;const f1=mv(sh,L1,a1,.16-sw*.3),f2=mv(f1,L2,a2,.10-sw*.35),f3=mv(f2,L3,a3,-.12-sw*.6);const up=an=>V(.06,Math.cos(an),-s*Math.sin(an));
  const fold=0;const fD=[V(-1,-.10,0),V(-1,-.07,s*.03),V(-.93,Math.sin(a3)*.35-.03,s*.40),V(-.30,Math.sin(a3)*1.0+.02,s*Math.cos(a3)*.98)];const fN=[up(a1),up(a1),up(a2),up(a3)];
  for(let i=0;i<4;i++){w.P[i].copy(rP[i]).lerp(i?[0,f1,f2,f3][i]:sh,op);w.D[i].copy(rD[i]).normalize().lerp(fD[i].normalize(),op).normalize();w.N[i].copy(rN[i]).normalize().lerp(fN[i].normalize(),op).normalize()}
  // mid-unfold arc: lift
  const arc=Math.sin(op*Math.PI);w.P[1].y+=arc*.05;w.P[2].y+=arc*.16;w.P[2].z+=s*arc*.05;w.P[3].y+=arc*.20;
  const PP=w.P,DD=w.D,NN=w.N;const cr=(A,x)=>{const i=Math.min(2,Math.floor(x)),f=x-i;return A[i].clone().lerp(A[i+1],f)};
  // smooth bone line
  const bone=x=>{const f=clamp(x/3);const q=crom(PP.map(p=>[p.x,p.y,p.z]),f);const lin=cr(PP,x);return V(lerp(lin.x,q[0],.55),lerp(lin.y,q[1],.55),lerp(lin.z,q[2],.55))};
  w.arm.build(u=>{const x=u*3;const p=bone(x),p2=bone(Math.min(3,x+.05)),p1=bone(Math.max(0,x-.05));const T=p2.sub(p1).normalize();const N=cr(NN,x);const S=V().crossVectors(T,N).normalize();const U=V().crossVectors(S,T).normalize();const r=lerp(.060,.016,Math.pow(u,.8))*lerp(1,.62,op);const e=u<.01||u>.99?.2:1;return{p,T,S,U:U,rx:r*1.05*e,rt:r*.72*e,rb:r*.72*e}});
  const f=w.f;for(let i=0;i<w.rows.length;i++){const r=w.rows[i];const x=clamp(r.w,0,3);const b=bone(x),d=cr(DD,x),n=cr(NN,x).normalize();d.addScaledVector(n,-d.dot(n)*.0).normalize();
   const thick=lerp(.052,.014,Math.pow(x/3,.8));let nd=n;const sd=r.side;let len=r.len,lift=0;
   const ro=(r.j-.5);
   if(sd===0){const lay=(r.i%2?.0016:-.0016)+(r.kind==='p'?r.i*.0010:-r.i*.0004);b.addScaledVector(n,lay).addScaledVector(d,.0);d.z+=ro*.02;const cl=lerp(r.kind==='p'?.72:.95,r.kind==='p'?1.08:1.32,op);len*=cl;f.set(i,b.x,b.y,b.z,d.x,d.y,d.z,n.x,n.y,n.z,len,r.wid*lerp(.95,1.22,op))}
   else if(r.kind==='a'){b.addScaledVector(n,thick*.6).addScaledVector(d,-.012);const dd=d.clone().addScaledVector(n,.1);f.set(i,b.x,b.y,b.z,dd.x,dd.y,dd.z,n.x,n.y,n.z,len,r.wid)}
   else{const rad=lerp(.062,.0165,Math.pow(x/3,.8))*.98*lerp(1,.62,op);const ph=r.off+ro*.22;const ca=Math.cos(ph),sa=Math.sin(ph)*sd;const Tn=V().subVectors(bone(Math.min(3,x+.05)),bone(Math.max(0,x-.05))).normalize();const dp=d.clone().addScaledVector(Tn,-d.dot(Tn)).normalize();const np=n.clone().addScaledVector(Tn,-n.dot(Tn)).addScaledVector(dp,-n.dot(dp)).normalize();
    const nr=dp.clone().multiplyScalar(-ca).addScaledVector(np,sa);const tg=dp.clone().multiplyScalar(Math.sin(ph)).addScaledVector(np,Math.cos(ph)*sd);b.addScaledVector(dp,-ca*rad*1.05).addScaledVector(np,sa*rad*.74);const al=d.dot(Tn);const dd=tg.lerp(dp,ss(1.2,2.6,ph)*.75+.12).addScaledVector(Tn,al*.75+ro*.15).addScaledVector(nr,.10+.05*r.j+.03*Math.sin(t*11+r.j*20)*wind);f.set(i,b.x,b.y,b.z,dd.x,dd.y,dd.z,nr.x,nr.y,nr.z,len*lerp(.9,r.off>1.4?1.35:1.1,op),r.wid*lerp(1,1.15,op))}
  }f.done();
 }
 poseHead(P,t,wind){
  const blink=P.blink||0,brow=P.brow??.35,op=P.beak||0;for(const{e,up,lo,s}of this.eyes){const u=lerp(1.02,-.02,Math.max(blink,0))-(P.squint||0)*.55;up.pv.rotation.set(0,.22,0);up.m.rotation.set(-u*.95+.0,0,0);up.pv.rotateZ(brow*-.42);lo.m.rotation.set(Math.PI+lerp(.98,.25,blink)-(P.squint||0)*.25,0,0)}
  this.eyeM.uniforms.uGaze.value.set(P.gx||0,P.gy||0);
  this.jaw.rotation.z=-op*.55;this.upper.rotation.z=op*.07;
  // pouch surface in head space
  const a=this.pg.attributes.position.array,{PU,PV,JL}=this;const ca=Math.cos(this.jaw.rotation.z),sa=Math.sin(this.jaw.rotation.z);const jig=P.pouchY||0,jz=P.pouchZ||0,infl=P.pouch??1;let k=0;
  for(let i=0;i<=PU;i++){const u=i/PU*1.12-.12;const uu=Math.max(0,u);const x=u*JL;const hw=u<0?.037+u*.10:this.jawHalf(uu)*.96;const by=(u<0?0:-.018*uu*uu*.95)-.004;const prof=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(clamp((u+.12)/1.10),.62))),1.15);let sag=(.098*prof*infl+.004)*(1+jig*.6);
   for(let j=0;j<=PV;j++){const v=j/PV*2-1;const c=Math.pow(Math.max(0,1-v*v),.62);const bul=1+.42*Math.sin(Math.PI*Math.pow(c,.9)*.55)*c*prof*infl*(1-.55*c);let px=x-.025*c*prof,py=by-sag*c,pz=v*hw*bul+jz*sag*c*1.2;
    const fl=.0055*wind*c*prof*Math.sin(t*23+u*16+v*2.2)+.004*wind*c*prof*Math.sin(t*14-u*9);py+=fl;pz+=fl*.8;
    a[k++]=.060+px*ca-py*sa;a[k++]=-.0075+px*sa+py*ca;a[k++]=pz}}
  this.pg.attributes.position.needsUpdate=true;this.pg.computeVertexNormals();
  this.crest.forEach((c,i)=>{const fl=.22*Math.sin(t*13+c.ph)*wind;const an=Math.PI-c.a*.9;this.hf.set(this.hn+i,c.P.x,c.P.y,c.P.z,Math.cos(an),Math.sin(an)*.8+fl*.4,c.z+fl*.3,Math.sin(an)*.6,1,0,c.l,.013)});this.hf.done();
 }
}
