import * as THREE from 'three';
import {G,LIB} from './mat.js';import {noise3D} from './util.js';
export class Clouds{
 constructor(E,w=800){this.E=E;const h=Math.round(w*E.H/E.W);this.t=E.rt(w,h);this.n3=noise3D(80);const FS='void main(){gl_Position=vec4(position.xy,1.,1.);}';
  const u=this.u={...G,tN:{value:this.n3},tD:{value:null},iVP:{value:E.invVP},px:{value:new THREE.Vector2(1/w,1/h)},uOff:{value:new THREE.Vector3()},uY:{value:new THREE.Vector2(-170,55)},uCovB:{value:0},uSunC:{value:new THREE.Color(6.4,3.1,1.15)},uAmbT:{value:new THREE.Color(.34,.33,.52)},uAmbB:{value:new THREE.Color(.10,.09,.18)},uFr:{value:0},uDens:{value:.035},uStp:{value:1}};
  this.m=new THREE.ShaderMaterial({uniforms:u,vertexShader:FS,depthTest:false,depthWrite:false,fragmentShader:LIB+/*glsl*/`precision highp sampler3D;uniform sampler3D tN;uniform sampler2D tD;uniform mat4 iVP;uniform vec2 px,uY;uniform vec3 uOff,uSunC,uAmbT,uAmbB;uniform float uCovB,uFr,uDens,uStp;
  float cov(vec2 q){vec4 w=textureLod(uNoise,q*.00042,0.);vec4 w2=textureLod(uNoise,q*.0017+.3,0.);return w.r*.62+w2.g*.38+uCovB;}
  float dens(vec3 p,float hi){float h=(p.y-uY.x)/(uY.y-uY.x);if(h<0.||h>1.)return 0.;vec3 q=p+uOff;float c=cov(q.xz);float top=mix(.30,.62,smoothstep(.34,.56,c))+.38*smoothstep(.60,.76,c);float s=smoothstep(top,top*.45,h);if(s<=0.)return 0.;float n=textureLod(tN,q*vec3(.0052,.0066,.0052),0.).r;float d=s-(1.-n)*1.05*mix(.35,1.,sat(h/top));if(d<=0.)return 0.;if(hi>.5){float n2=textureLod(tN,q*.021+vec3(0.,uTime*.004,0.),0.).g;d-=(1.-n2)*.26*(1.-d);n2=textureLod(tN,q*.075,0.).g;d-=(1.-n2)*.11*(1.-d);}return sat(d*3.2);}
  void main(){vec2 uv=gl_FragCoord.xy*px;vec2 q=uv*2.-1.;vec4 a=iVP*vec4(q,-1.,1.),b=iVP*vec4(q,.5,1.);vec3 ro=cameraPosition,rd=normalize(b.xyz/b.w-a.xyz/a.w);float dz=textureLod(tD,uv,0.).r;vec4 w=iVP*vec4(q,dz*2.-1.,1.);float tm=dz<.9999999?length(w.xyz/w.w-ro):1e9;if(tm<70.)tm=1e9;
   float t0=0.,t1=5200.;if(ro.y>uY.y){if(rd.y>=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}t0=(uY.y-ro.y)/rd.y;}else if(rd.y>0.)t1=min(t1,(uY.y-ro.y)/rd.y);if(rd.y<0.)t1=min(t1,(uY.x-ro.y)/rd.y);t1=min(t1,tm);
   float mu=dot(rd,uSunDir);float g=.62;float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.22+.16+.9*pow(sat(mu),40.);
   float t=max(t0,6.);float j=fract(ign(gl_FragCoord.xy)+uFr*.61803);t+=j*max(5.,t*.05)*uStp;vec3 C=vec3(0.);float T=1.;float tw=0.,tn=0.;
   for(int i=0;i<140;i++){if(t>t1||T<.015)break;vec3 p=ro+rd*t;float d=dens(p,1.);float st=max(4.5,t*.036)*uStp;if(d>.003){
     float sd=0.;sd+=dens(p+uSunDir*9.,0.)*13.;sd+=dens(p+uSunDir*26.,0.)*24.;sd+=dens(p+uSunDir*62.,0.)*46.;sd+=dens(p+uSunDir*140.,0.)*90.;
     float h=sat((p.y-uY.x)/(uY.y-uY.x));float tl=exp(-sd*uDens*.95)+.24*exp(-sd*uDens*.22);float pw=1.-.65*exp(-d*7.);
     vec3 L=uSunC*tl*ph*pw+mix(uAmbB,uAmbT,smoothstep(.12,.62,h))*(.55+.45*d);
     float al=1.-exp(-d*uDens*st*1.9);float fo=1.-exp(-t*.00052);vec3 hz=envS(normalize(vec3(rd.x,.035,rd.z)),2.)*.95;L=mix(L,hz,fo);C+=T*al*L;tw+=T*al*t;tn+=T*al;T*=1.-al;t+=st;}else t+=st*1.55;}
   gl_FragColor=vec4(min(C,vec3(40.)),T);}`});
  this.c=E.M(`uniform sampler2D tC,tK,tD;uniform vec2 px,kp;uniform vec2 nf;void main(){vec2 uv=gl_FragCoord.xy*px;vec4 c=texture2D(tC,uv);float d=texture2D(tD,uv).r;float z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));vec4 k=vec4(0.);k+=texture2D(tK,uv+kp*vec2(.5,.5))+texture2D(tK,uv+kp*vec2(-.5,.5))+texture2D(tK,uv+kp*vec2(.5,-.5))+texture2D(tK,uv+kp*vec2(-.5,-.5));k*=.25;float m=c.a*(z<60.&&c.a>.98?0.:1.);gl_FragColor=vec4(c.rgb*mix(1.,k.a,m)+k.rgb*m,c.a);}`,{tC:{value:null},tK:{value:this.t.texture},tD:{value:null},px:{value:new THREE.Vector2(1/E.W,1/E.H)},kp:{value:new THREE.Vector2(1/w,1/h)},nf:{value:new THREE.Vector2()}});
  E.compCloud=(s,d)=>{const c=this.c.uniforms;c.tC.value=s.texture;c.tD.value=E.main.depthTexture;E.pass(this.c,d)};
  this.run=(E,s,cam)=>{u.tD.value=E.main.depthTexture;this.c.uniforms.nf.value.set(cam.near,cam.far);E.pass(this.m,this.t)}
 }
}
