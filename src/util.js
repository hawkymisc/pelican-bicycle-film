import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const sss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)};
export const easeOut=t=>1-Math.pow(1-clamp(t),3);
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const hash=(n)=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
export function noise1(x,seed=0){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(hash(i+seed*57.3),hash(i+1+seed*57.3),u)*2-1}
export const fbm1=(x,s=0)=>noise1(x,s)*.6+noise1(x*2.1,s+3)*.28+noise1(x*4.3,s+7)*.12;
// 2D gradient noise for terrain building
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
export function noise2(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;const u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);
 const gr=(a,b,p,q)=>{const t=h2(a,b)*6.2831853;return Math.cos(t)*p+Math.sin(t)*q};
 return lerp(lerp(gr(i,j,f,g),gr(i+1,j,f-1,g),u),lerp(gr(i,j+1,f,g-1),gr(i+1,j+1,f-1,g-1),u),v)*1.5}
export function fbm2(x,y,o=5){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);x=x*2.03+17.1;y=y*2.03+9.2;a*=.5}return s}
export function ridge2(x,y,o=5){let a=.5,s=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise2(x,y));n*=n;s+=a*n*p;p=n;x=x*2.07+11.3;y=y*2.07+5.7;a*=.5}return s}
// catmull-rom on arrays of numbers
export function crom(pts,t){const n=pts.length-1,x=clamp(t)*n,i=Math.min(n-1,Math.floor(x)),f=x-i;const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(n,i+2)];const f2=f*f,f3=f2*f;
 return b.map((_,k)=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f2+(-a[k]+3*b[k]-3*c[k]+d[k])*f3))}
// tables of keyframes [[t,v],...] smooth
export function keys(k,t){if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0]){const u=(t-k[i-1][0])/(k[i][0]-k[i-1][0]);const s=u*u*(3-2*u);const a=k[i-1][1],b=k[i][1];return Array.isArray(a)?a.map((q,j)=>lerp(q,b[j],s)):lerp(a,b,s)}return k[k.length-1][1]}
// tileable 2D noise texture: R fbm, G fbm2, B worley, A fine
export function noiseTex(N=512){
 const d=new Uint8Array(N*N*4);const R=rng(7);
 const mk=(P)=>{const g=new Float32Array(P*P);for(let i=0;i<g.length;i++)g[i]=R()*6.2831853;return g};
 const per=(g,P,x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j;const u=f*f*f*(f*(f*6-15)+10),v=h*h*h*(h*(h*6-15)+10);const G=(a,b,p,q)=>{const t=g[((b%P+P)%P)*P+((a%P+P)%P)];return Math.cos(t)*p+Math.sin(t)*q};return lerp(lerp(G(i,j,f,h),G(i+1,j,f-1,h),u),lerp(G(i,j+1,f,h-1),G(i+1,j+1,f-1,h-1),u),v)*1.45};
 const oct=(P0,n)=>{const gs=[];for(let i=0;i<n;i++)gs.push([mk(P0<<i),P0<<i]);return(x,y)=>{let a=.5,s=0;for(const[g,P]of gs){s+=a*per(g,P,x*P,y*P);a*=.5}return s}};
 const A=oct(4,6),B=oct(6,6),C=oct(48,3);const WP=14,wp=[];for(let i=0;i<WP*WP;i++)wp.push([R(),R()]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,k=(y*N+x)*4;d[k]=clamp(A(u,v)*.62+.5)*255;d[k+1]=clamp(B(u,v)*.62+.5)*255;
  let m=9;const X=u*WP,Y=v*WP,i=Math.floor(X),j=Math.floor(Y);for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=wp[((j+b+WP)%WP)*WP+((i+a+WP)%WP)];const dx=i+a+q[0]-X,dy=j+b+q[1]-Y;m=Math.min(m,dx*dx+dy*dy)}
  d[k+2]=clamp(Math.sqrt(m))*255;d[k+3]=clamp(C(u,v)*.7+.5)*255}
 const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// tileable 3D perlin-worley (R) and detail worley (G)
export function noise3D(N=80){
 const d=new Uint8Array(N*N*N*2);const R=rng(21);
 const wor=P=>{const p=new Float32Array(P*P*P*3);for(let i=0;i<p.length;i++)p[i]=R();return(x,y,z)=>{x*=P;y*=P;z*=P;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let m=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const q=((((k+c+P)%P)*P+((j+b+P)%P))*P+((i+a+P)%P))*3;const dx=i+a+p[q]-x,dy=j+b+p[q+1]-y,dz=k+c+p[q+2]-z;const e=dx*dx+dy*dy+dz*dz;if(e<m)m=e}return 1-Math.min(1,Math.sqrt(m))}};
 const val=P=>{const p=new Float32Array(P*P*P);for(let i=0;i<p.length;i++)p[i]=R();return(x,y,z)=>{x*=P;y*=P;z*=P;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const g=(a,b,c)=>p[(((k+c)%P)*P+((j+b)%P))*P+((i+a)%P)];return lerp(lerp(lerp(g(0,0,0),g(1,0,0),u),lerp(g(0,1,0),g(1,1,0),u),v),lerp(lerp(g(0,0,1),g(1,0,1),u),lerp(g(0,1,1),g(1,1,1),u),v),w)}};
 const w1=wor(4),w2=wor(8),w3=wor(16),v1=val(4),v2=val(8),v3=val(16);
 for(let z=0,k=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,w=z/N;const W=w1(u,v,w)*.6+w2(u,v,w)*.27+w3(u,v,w)*.13;const P=v1(u,v,w)*.55+v2(u,v,w)*.3+v3(u,v,w)*.15;d[k++]=clamp(W*.72+P*.38-.08)*255;d[k++]=clamp(w2(u,v,w)*.62+w3(u,v,w)*.38)*255}
 const t=new THREE.Data3DTexture(d,N,N,N);t.format=THREE.RGFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
