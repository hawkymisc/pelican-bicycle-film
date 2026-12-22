import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {mkMat} from './mat.js';
import {V,rng} from './util.js';
export const B={R:.34,rear:V(-.46,.34,0),front:V(.56,.34,0),bb:V(-.02,.285,0),crank:.165,ringR:.094,cogR:.037,ringZ:.046};
const clean=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g};
const merge=a=>mergeGeometries(a.map(clean));
export function tube(a,b,r,r2=r,seg=14){const d=b.clone().sub(a),l=d.length();const g=new THREE.CylinderGeometry(r2,r,l,seg,1,false);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return g}
const curve=(pts,r,n=40,seg=10)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,r,seg,false);
const sph=(p,r)=>{const g=new THREE.SphereGeometry(r,16,12);g.translate(p.x,p.y,p.z);return g};
const torus=(R,r,a=10,b=96)=>new THREE.TorusGeometry(R,r,a,b);
const cylZ=(p,r,h,seg=24)=>{const g=new THREE.CylinderGeometry(r,r,h,seg);g.rotateX(Math.PI/2);g.translate(p.x,p.y,p.z);return g};
export class Bike{
 constructor(){
  this.group=new THREE.Group();const add=(g,m,parent=this.group,sh=true)=>{const x=new THREE.Mesh(g,m);x.userData.shadow=sh;parent.add(x);return x};
  const paint=this.paint=mkMat({alb:[.012,.17,.19],rough:.24,wet:.3,frag:`{float f=texture2D(uNoise,vL.xy*6.).a;s.rough+=f*.05;s.alb*=.9+.3*f;}`});
  const chrome=mkMat({alb:[.78,.76,.72],rough:.2,metal:1,frag:`s.rough+=texture2D(uNoise,vL.xy*5.+vL.z).r*.12;`});
  const dark=mkMat({alb:[.03,.03,.032],rough:.5,metal:.3});
  const leather=mkMat({alb:[.20,.075,.028],rough:.5,frag:`{float f=texture2D(uNoise,vL.xz*9.).a;s.alb*=.75+.5*f;s.N=normalize(s.N+.12*(vec3(f,texture2D(uNoise,vL.xz*9.+.3).a,.5)-.5));}`});
  const rubber=mkMat({alb:[.018,.018,.02],rough:.62});
  const gum=mkMat({alb:[.34,.19,.085],rough:.6});
  const brass=mkMat({alb:[.83,.55,.22],rough:.22,metal:1});
  // frame
  const {rear,front,bb}=B;const seatC=V(-.152,.716),htB=V(.394,.70),htT=V(.352,.826);
  const cs=z=>curve([V(bb.x-.035,bb.y+.003,z*.022),V(-.2,.312,z*.042),V(rear.x,rear.y,z*.062)],.0095,16);
  const sst=z=>curve([V(seatC.x-.004,seatC.y-.01,z*.014),V(-.2,.66,z*.034),V(rear.x+.002,rear.y,z*.062)],.0075,16);
  const frame=[tube(bb,seatC.clone().add(V(-.012,.038)),.0155),tube(seatC,V(.357,.80),.0145),tube(bb,V(.386,.715),.0175),tube(htB.clone().add(V(.004,-.012)),htT.clone().add(V(-.004,.012)),.0205),cs(1),cs(-1),sst(1),sst(-1),cylZ(bb,.024,.076),tube(V(rear.x+.075,.335,-.045),V(rear.x+.075,.335,.045),.006)];
  add(merge(frame),paint);
  const lug=[tube(htB.clone().add(V(-.001,.004)),htB.clone().add(V(.006,-.018)),.0235),tube(htT.clone().add(V(-.004,.012)),htT.clone().add(V(.002,-.006)),.0235),tube(seatC.clone().add(V(-.004,.014)),seatC.clone().add(V(-.013,.043)),.0185),cylZ(V(rear.x,rear.y,.064),.017,.008),cylZ(V(rear.x,rear.y,-.064),.017,.008)];
  add(merge(lug),chrome);
  // seatpost, saddle
  const spT=V(-.196,.862);add(tube(seatC,spT,.0125),chrome);
  this.saddle=add(this.saddleGeo(),leather);
  const rails=[];for(const z of[-.02,.02])rails.push(curve([V(-.31,.878,z*1.6),V(-.26,.862,z),V(-.15,.862,z),V(-.08,.886,z*.6)],.0035,16,6));for(const z of[-.045,.045])rails.push(curve([V(-.325,.84,z),V(-.318,.862,z),V(-.31,.886,z)],.004,8,6));add(merge(rails),chrome);
  // steering group (fork, bars, front wheel)
  this.steer=new THREE.Group();const st=this.steer;const ax=htT.clone().sub(htB).normalize();this.steerAxis=ax;this.steerO=htB.clone();st.position.copy(htB);this.group.add(st);const L=p=>p.clone().sub(htB);
  const crown=V(.401,.682);const fk=[];for(const z of[-1,1])fk.push(curve([L(V(crown.x,crown.y,z*.036)),L(V(.432,.585,z*.046)),L(V(.487,.42,z*.05)),L(V(.53,.36,z*.051)),L(V(front.x,front.y,z*.052))],.0098,26));
  fk.push(tube(L(V(crown.x-.001,crown.y,-.044)),L(V(crown.x-.001,crown.y,.044)),.0155));add(merge(fk),paint,st);
  const stemT=htT.clone().addScaledVector(ax,.072),clampP=V(.402,.905);
  add(merge([tube(L(htT),L(stemT),.0125),tube(L(stemT.clone().addScaledVector(ax,-.008)),L(clampP),.0125),cylZ(L(clampP),.0185,.05),cylZ(L(V(front.x,front.y,.055)),.013,.012),cylZ(L(V(front.x,front.y,-.055)),.013,.012)]),chrome,st);
  // swept-back bar
  const bar=[];for(const z of[1])bar.push(V(.402,.905,0),V(.41,.913,.05),V(.425,.94,.12),V(.42,.952,.18),V(.37,.95,.222),V(.29,.94,.236),V(.24,.932,.238));
  const full=[...bar.slice(1).reverse().map(p=>V(p.x,p.y,-p.z)),...bar].map(L);add(curve(full,.0112,90,10),chrome,st);
  this.grip=[];for(const z of[1,-1]){add(tube(L(V(.345,.947,.2275*z)),L(V(.232,.931,.2385*z)),.0165,.0165,16),leather,st);this.grip.push(L(V(.30,.945,.234*z)))}
  // brake levers & cables
  const lev=[];for(const z of[1,-1]){lev.push(curve([L(V(.375,.94,.215*z)),L(V(.36,.912,.222*z)),L(V(.29,.898,.234*z)),L(V(.245,.90,.238*z))],.0048,16,6))}add(merge(lev),chrome,st);
  const cab=[curve([L(V(.38,.94,.212)),L(V(.50,.985,.14)),L(V(.50,.90,.03)),L(V(.43,.72,.012))],.0028,30,6),curve([L(V(.38,.94,-.212)),L(V(.52,.96,-.13)),L(V(.45,.80,-.035)),L(V(.33,.765,-.02))],.0028,30,6)];add(merge(cab),dark,st);
  // brake caliper front/rear
  const cal=(c,dx)=>merge([curve([c.clone().add(V(0,.0,-.034)),c.clone().add(V(dx,.028,-.03)),c.clone().add(V(dx,.036,0)),c.clone().add(V(dx,.028,.03)),c.clone().add(V(0,.0,.034))],.0055,20,6)]);add(cal(L(V(.418,.66,0)),.012),chrome,st);add(cal(V(-.243,.63,0),-.012),chrome);
  // headlamp + bell
  const lp=V(.452,.80,0);this.lampLocal=L(lp).add(V(.05,0,0));const lamp=new THREE.LatheGeometry([[.0,-.052],[.02,-.05],[.035,-.03],[.043,0],[.046,.022],[.047,.026],[.043,.028]].map(p=>new THREE.Vector2(p[0],p[1])),32);lamp.rotateZ(-Math.PI/2);lamp.translate(L(lp).x,L(lp).y,0);add(lamp,brass,st);
  this.lens=mkMat({alb:[.9,.85,.7],rough:.15,uniforms:{uOn:{value:0}},decl:'uniform float uOn;',frag:`s.emi=vec3(1.,.76,.46)*uOn*(9.+46.*pow(sat(dot(s.V,uHeadDir)),30.));`});const lg=new THREE.SphereGeometry(.043,24,12,0,Math.PI*2,0,.9);lg.scale(1,.5,1);lg.rotateZ(-Math.PI/2);lg.translate(L(lp).x+.012,L(lp).y,0);add(lg,this.lens,st,false);
  add(tube(L(V(.415,.77,0)),L(V(.44,.79,0)),.006),chrome,st);const bell=sph(L(V(.405,.94,.062)),.021);add(bell,brass,st);
  // fenders
  const fender=(c,a0,a1)=>{const p=[],n=[],ix=[],uv=[];const N=48,M=8,R=.362;for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N;for(let j=0;j<=M;j++){const w=(j/M*2-1),zz=w*.026,r=R-.011*w*w;p.push(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,zz);const nx=Math.cos(a),ny=Math.sin(a);const nn=V(nx*.9,ny*.9,w*.75).normalize();n.push(nn.x,nn.y,nn.z);uv.push(i/N,j/M)}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g};
  const fm=mkMat({alb:[.012,.17,.19],rough:.22,side:THREE.DoubleSide,frag:`if(abs(vUv.y-.5)<.05){s.alb=vec3(.8,.72,.55);}`});this.fm=fm;
  add(fender(rear,.55,3.35),fm);add(fender(L(front),1.05,3.05),fm,st);
  const stay=[];for(const z of[-1,1]){for(const a of[3.1,2.2])stay.push(tube(V(rear.x,rear.y,z*.066),V(rear.x+Math.cos(a)*.357,rear.y+Math.sin(a)*.357,z*.026),.0024,.0024,6))}add(merge(stay),chrome);const stf=[];for(const z of[-1,1])stf.push(tube(L(V(front.x,front.y,z*.055)),L(V(front.x+Math.cos(2.9)*.357,front.y+Math.sin(2.9)*.357,z*.026)),.0024,.0024,6));add(merge(stf),chrome,st);
  // tail light
  this.tail=mkMat({alb:[.4,.01,.01],rough:.2,uniforms:{uOn:{value:0}},decl:'uniform float uOn;',frag:`s.emi=vec3(1.,.03,.015)*uOn*9.;`});const tl=new THREE.SphereGeometry(.02,16,12);tl.scale(.7,1,1);const ta=2.55;tl.translate(rear.x+Math.cos(ta)*.375,rear.y+Math.sin(ta)*.375,0);add(tl,this.tail,this.group,false);this.tailLocal=V(rear.x+Math.cos(ta)*.38,rear.y+Math.sin(ta)*.38,0);
  // wheels
  this.wheels=[];for(const[c,par]of[[rear,this.group],[L(front),st]]){const w=new THREE.Group();w.position.copy(c);par.add(w);
   const tread=mkMat({alb:[.018,.018,.02],rough:.62,uniforms:{uBl:{value:0}},decl:'uniform float uBl;',frag:`{float a=atan(vL.y,vL.x);float r=length(vL.xy);float tr=smoothstep(.335,.339,r);float k=sin(a*150.)*sin(vL.z*330.+a*150.);s.alb*=1.-tr*.6*smoothstep(-.2,.4,k)*(1.-uBl);s.N=normalize(s.N+tr*.35*(1.-uBl)*cos(a*150.)*vec3(-sin(a),cos(a),0.));}`});
   add(torus(.3245,.0155,14,120),tread,w);
   const wall=[];for(const z of[-1,1]){const t=torus(.3165,.0085,8,96);t.scale(1,1,.7);t.translate(0,0,z*.0095);wall.push(t)}add(merge(wall),gum,w);
   const rim=new THREE.LatheGeometry([[.292,-.007],[.2955,-.0115],[.309,-.0125],[.309,.0125],[.2955,.0115],[.292,.007],[.292,-.007]].map(p=>new THREE.Vector2(p[0],p[1])),120);rim.rotateX(Math.PI/2);add(clean(rim),chrome,w);
   add(merge([cylZ(V(),.012,.09),cylZ(V(0,0,.028),.024,.004),cylZ(V(0,0,-.028),.024,.004)]),chrome,w);
   const sp=[];for(let i=0;i<32;i++){const s=i%2?1:-1,a=i/32*6.28318,f=a+((i>>1)%2?1:-1)*1.15;sp.push(tube(V(Math.cos(f)*.021,Math.sin(f)*.021,s*.028),V(Math.cos(a)*.293,Math.sin(a)*.293,s*.002),.00115,.00115,5))}
   for(let i=0;i<32;i++){const a=i/32*6.28318;sp.push(tube(V(Math.cos(a)*.294,Math.sin(a)*.294,0),V(Math.cos(a)*.281,Math.sin(a)*.281,0),.0021,.0021,5))}
   const spk=add(merge(sp),mkMat({alb:[.82,.82,.8],rough:.22,metal:1}),w);
   // valve + reflector
   const refl=add((()=>{const g=new THREE.BoxGeometry(.030,.013,.006);g.translate(.2,0,.018);return g})(),mkMat({alb:[.9,.45,.05],rough:.25,frag:`s.emi=vec3(1.,.45,.05)*.05;`}),w);
   // blurred spoke disc
   const disc=new THREE.Mesh(new THREE.RingGeometry(.024,.292,96,6),mkMat({alb:[.8,.8,.8],rough:.3,metal:.9,transparent:true,side:THREE.DoubleSide,uniforms:{uA:{value:0},uPh:{value:0}},decl:'uniform float uA,uPh;',frag:`{float r=length(vL.xy),a=atan(vL.y,vL.x);float str=.72+.28*sin(a*16.+uPh*3.)*sin(a*7.-uPh);alpha=uA*clamp(.052/r*str+.05,0.,.9);float q=abs(r-.2)/.012;alpha+=uA*.16*exp(-q*q);s.alb=mix(s.alb,vec3(.9,.5,.1),.7*exp(-q*q));s.N=normalize(vec3(cos(a)*.3,sin(a)*.3,sign(s.V.z)));}`}));disc.renderOrder=5;w.add(disc);
   this.wheels.push({g:w,spk,refl,disc,tread})}
  // cog
  add(this.gear(.037,18,.004),chrome,this.wheels[0].g).position.z=B.ringZ;
  // crankset
  this.crank=new THREE.Group();this.crank.position.copy(bb);this.group.add(this.crank);
  const ring=this.gear(B.ringR,46,.0035,true);ring.translate(0,0,B.ringZ);add(ring,chrome,this.crank);
  const arms=[];const arm=(ang,z)=>{const e=V(Math.cos(ang)*B.crank,Math.sin(ang)*B.crank,z);return[tube(V(0,0,z),e,.0125,.009),sph(V(0,0,z),.0165),sph(e,.012)]};
  arms.push(...arm(0,.066),...arm(Math.PI,-.066),cylZ(V(),.011,.13));for(let i=0;i<5;i++){const a=i/5*6.283+.3;arms.push(tube(V(0,0,B.ringZ),V(Math.cos(a)*.07,Math.sin(a)*.07,B.ringZ),.007,.005,8))}
  add(merge(arms),chrome,this.crank);
  this.pedals=[];for(const s of[1,-1]){const p=new THREE.Group();p.position.set(s*B.crank,0,0);const g=[new THREE.BoxGeometry(.092,.007,.012),new THREE.BoxGeometry(.092,.007,.012)];g[0].translate(0,0,s*.09);g[1].translate(0,0,s*.165);const g2=[new THREE.BoxGeometry(.012,.016,.085),new THREE.BoxGeometry(.012,.016,.085)];g2[0].translate(.04,0,s*.1275);g2[1].translate(-.04,0,s*.1275);add(merge([...g,cylZ(V(0,0,s*.115),.007,.1)]),chrome,p);add(merge(g2),dark,p);this.crank.add(p);this.pedals.push(p)}
  // chain
  this.chainPath=this.buildChain();const N=112;const lk=[new THREE.BoxGeometry(.0125,.0072,.0016),new THREE.BoxGeometry(.0125,.0072,.0016)];lk[0].translate(0,0,.0028);lk[1].translate(0,0,-.0028);const rl=cylZ(V(.0062,0,0),.0036,.0066,8);
  this.chain=new THREE.InstancedMesh(merge([...lk,rl]),mkMat({alb:[.46,.40,.33],rough:.32,metal:1,inst:true}),N);this.chain.frustumCulled=false;this.chain.userData.shadow=true;const aC=new Float32Array(N*4).fill(1),aF=new Float32Array(N*4);this.chain.geometry.setAttribute('aC',new THREE.InstancedBufferAttribute(aC,4));this.chain.geometry.setAttribute('aF',new THREE.InstancedBufferAttribute(aF,4));this.group.add(this.chain);this.chainN=N;
 }
 saddleGeo(){const p=[],ix=[],uv=[];const N=30,M=18;for(let i=0;i<=N;i++){const t=i/N;const x=-.335+t*.275;const w=.076*Math.pow(1-t,.55)*Math.pow(Math.min(1,(t+.02)*7),.5)*.95+.017*Math.min(1,(1-t)*10+.15);const top=.905+.014*Math.pow(1-t,3)-.004*Math.sin(t*3.14)+.004*t;for(let j=0;j<=M;j++){const v=j/M*2-1;const z=Math.sin(v*1.57)*w;const y=top-.05*Math.pow(Math.abs(v),4.5)*(.9-.35*t)-.012*v*v;p.push(x,y,z);uv.push(t,j/M)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
 gear(R,n,th,hole){const s=new THREE.Shape();const pr=2*Math.PI/n;for(let i=0;i<n;i++){const a=i*pr;const pt=(r,o)=>[Math.cos(a+o*pr)*r,Math.sin(a+o*pr)*r];if(!i)s.moveTo(...pt(R-.0035,0));else s.lineTo(...pt(R-.0035,0));s.lineTo(...pt(R-.003,.2));s.lineTo(...pt(R+.004,.42));s.lineTo(...pt(R+.004,.58));s.lineTo(...pt(R-.003,.8))}s.closePath();const h=new THREE.Path();h.absarc(0,0,hole?R*.78:R*.4,0,6.2832,true);s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:40});g.translate(0,0,-th/2);return clean(g)}
 buildChain(){const c1=B.bb,c2=B.rear,r1=B.ringR+.001,r2=B.cogR+.001;const d=c1.clone().sub(c2),D=d.length(),th=Math.atan2(d.y,d.x),al=Math.asin((r1-r2)/D);
  // external tangents
  const aT=th+Math.PI/2+al,aB=th-Math.PI/2-al;const P=(c,r,a)=>[c.x+Math.cos(a)*r,c.y+Math.sin(a)*r];const pts=[];
  const t2=P(c2,r2,aT),t1=P(c1,r1,aT);for(let i=0;i<60;i++)pts.push([t2[0]+(t1[0]-t2[0])*i/60,t2[1]+(t1[1]-t2[1])*i/60]);
  let a0=aT,a1=aB;for(let i=0;i<40;i++){pts.push(P(c1,r1,a0+(a1-a0)*i/40))}
  const b1=P(c1,r1,aB),b2=P(c2,r2,aB);for(let i=0;i<60;i++){const t=i/60;pts.push([b1[0]+(b2[0]-b1[0])*t,b1[1]+(b2[1]-b1[1])*t-.012*Math.sin(t*Math.PI)])}
  a0=aB;a1=aT-2*Math.PI;for(let i=0;i<30;i++)pts.push(P(c2,r2,a0+(a1-a0)*i/30));
  const L=[0];for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];L.push(L[i]+Math.hypot(q[0]-p[0],q[1]-p[1]))}return{pts,L,len:L[pts.length]}}
 // crankA: crank angle (0=right pedal forward; decreasing = forward pedalling), wheelA wheel rotation, blur 0..1
 pose({crankA=0,wheelA=0,steer=0,blur=0,pedalTilt=[0,0],lamp=0,tail=0}){
  this.crank.rotation.z=crankA;this.pedals[0].rotation.z=-crankA+pedalTilt[0];this.pedals[1].rotation.z=-crankA+pedalTilt[1];
  this.steer.quaternion.setFromAxisAngle(this.steerAxis,steer);
  for(const w of this.wheels){w.g.rotation.z=wheelA;w.spk.visible=blur<.6;w.refl.visible=blur<.6;w.disc.visible=blur>.05;w.disc.material.uniforms.uA.value=blur;w.disc.material.uniforms.uPh.value=wheelA*1.7;w.disc.rotation.z=-wheelA;w.tread.uniforms.uBl.value=blur}
  this.lens.uniforms.uOn.value=lamp;this.tail.uniforms.uOn.value=tail;
  const {pts,L,len}=this.chainPath,N=this.chainN,m=new THREE.Matrix4();const off=((-crankA*B.ringR)%len+len)%len;let k=0;
  const at=s=>{s=((s%len)+len)%len;let lo=0,hi=pts.length;while(hi-lo>1){const q=(lo+hi)>>1;if(L[q]<=s)lo=q;else hi=q}const p=pts[lo],q=pts[(lo+1)%pts.length],f=(s-L[lo])/(L[lo+1]-L[lo]);return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]};
  for(let i=0;i<N;i++){const s=off+i*len/N;const a=at(s-.006),b=at(s+.006);const an=Math.atan2(b[1]-a[1],b[0]-a[0]);const c=Math.cos(an),n=Math.sin(an);const z=B.ringZ+(i%2?.0012:-.0012);m.set(c,-n,0,(a[0]+b[0])/2,n,c,0,(a[1]+b[1])/2,0,0,1,z,0,0,0,1);this.chain.setMatrixAt(i,m)}this.chain.instanceMatrix.needsUpdate=true}
 pedalPos(i,crankA,out){const s=i?-1:1;return out.set(B.bb.x+s*Math.cos(crankA)*B.crank,B.bb.y+s*Math.sin(crankA)*B.crank,s*.1275)}
}
