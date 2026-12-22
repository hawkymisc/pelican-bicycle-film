import numpy as np, soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;DUR=66.;N=int(DUR*SR);r=np.random.default_rng(11);T=np.arange(N)/SR;out=np.zeros((N,2))
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x,0)
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,0)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,0)
def ns(n,c=2):return r.standard_normal((n,c))
def K(k):a=np.array(k,float);return np.interp(T,a[:,0],a[:,1])[:,None]
def slow(f,seed,n=N):q=np.random.default_rng(seed);m=int(n/SR*f)+4;v=q.uniform(-1,1,m);t=np.arange(n)/SR*f;i=t.astype(int);u=t-i;u=u*u*(3-2*u);return v[i]*(1-u)+v[i+1]*u
nz=lambda x:x/np.sqrt((x**2).mean())
def put(t,x,g=1,pan=0):
    i=int(t*SR);n=min(len(x),N-i);l=np.cos((pan+1)*np.pi/4)*1.41;q=np.sin((pan+1)*np.pi/4)*1.41
    if x.ndim==1:x=np.stack([x,x],1)
    out[i:i+n]+=x[:n]*np.array([l,q])*g
# rain
W=ns(N);rain=nz(bp(W,900,9500))*.75+nz(bp(ns(N),250,900))*.30
dr=np.zeros((N,2));
for _ in range(9000):
    i=r.integers(0,int(39*SR));f=r.uniform(1400,5200);n=int(.012*SR);t=np.arange(n)/SR;c=r.integers(2);dr[i:i+n,c]+=np.sin(6.283*f*t)*np.exp(-t*420)*r.uniform(.1,1)**2;dr[i:i+n,1-c]+=.35*np.sin(6.283*f*t)*np.exp(-t*420)*r.uniform(.1,1)**2
rain=rain*.030+dr*.10
out+=rain*K([(0,0),(1.4,.75),(3.6,.9),(4,.85),(8,1.0),(14,.85),(18,1.0),(24,1.1),(27,1.0),(28,.55),(30,.25),(32,.32),(38.3,.30),(38.6,0),(66,0)])*(1+.18*slow(.7,3))[:,None]
# wind: moving band noise built from fixed bands
def wind(seed):
    o=np.zeros((N,2))
    for c in range(2):
        w=np.random.default_rng(seed+c).standard_normal(N);p=(slow(.35,seed+5+c//2)+.6*slow(1.1,seed+9))*.5+.5
        for j,(a,b) in enumerate([(120,260),(220,430),(380,720),(650,1200),(1100,2000)]):o[:,c]+=bp(w,a,b)*np.exp(-((p*4-j)/1.0)**2)*(1.0,.95,.8,.55,.35)[j]*2
    return nz(o)
wd=wind(40);g=(.55+.45*slow(.45,71))
out+=wd*.050*K([(0,.35),(3,.6),(8,.8),(14,.85),(18,1.1),(24,1.2),(27.5,1.0),(28.6,.45),(31,.25),(32,.55),(38.4,.95),(38.55,.75),(40.4,.55),(41,.35),(44,.30),(56,.24),(60,.26),(63.6,.12),(64,0),(66,0)])*g[:,None]
# sea
sea=nz(lp(ns(N),420))*(.5+.5*slow(.22,91))[:,None]**2;out+=sea*.034*K([(0,.4),(4,.3),(8,.9),(14,.8),(18,1.2),(24,1.3),(28,.6),(32,.4),(38.4,.2),(38.6,0),(66,0)])
# thunder
def thunder(ln,crack,rum,seed):
    q=np.random.default_rng(seed);n=int(ln*SR);t=np.arange(n)/SR;x=np.zeros((n,2))
    e=np.zeros(n)
    for _ in range(26):
        a=q.uniform(0,ln*.62)**1.0;d=q.uniform(.12,.7);e+=np.where(t>a,np.exp(-(t-a)/d),0)*q.uniform(.2,1)*np.exp(-a/ln*2.4)
    lo=lp(q.standard_normal((n,2)),95,3);mid=bp(q.standard_normal((n,2)),90,420);x+=(nz(lo)*1.0+nz(mid)*.34)*e[:,None]*rum*.35
    c=np.zeros(n)
    for a in[0,.03,.055,.10,.16]:c+=np.where(t>a,np.exp(-(t-a)/.035),0)*q.uniform(.5,1)
    x+=nz(bp(q.standard_normal((n,2)),500,7500))*c[:,None]*crack*.30;return x*np.minimum(1,(ln-t)/.8)[:,None]
for t,l,c,m,s,pn in[(2.72,5.0,.18,.55,1,-.3),(7.4,3,.04,.30,2,.4),(8.16,5.5,.95,.75,3,.2),(12.2,4.5,.35,.55,4,-.4),(15.9,4,.22,.42,5,.3),(18.7,3,.03,.30,6,-.3),(20.96,6,1.0,.85,7,.35),(24.4,4,.14,.45,8,-.4),(29.3,4.2,.0,.16,9,.3)]:put(t,thunder(l,c,m,s),.40,pn)
# bicycle: tyre hiss on wet road, chain and pedal rhythm
hiss=nz(bp(ns(N),1800,8000));vk=K([(0,0),(1.2,.15),(3.2,.6),(3.85,2.4),(3.98,2.6),(4.0,.9),(7.9,.8),(8,.42),(14,.30),(18,.12),(24,.4),(25.4,.3),(28,.18),(31.8,.1),(32,.65),(34.5,1.3),(36,.9),(38.5,1.0),(38.95,.9),(39.0,0),(66,0)]);out+=hiss*.016*vk
ch=np.zeros((N,2));t=4.0
def clicks(t0,t1,rate,g):
    t=t0
    while t<t1:
        n=int(.02*SR);u=np.arange(n)/SR;f=r.uniform(2600,4200);x=(np.sin(6.283*f*u)+.6*np.sin(6.283*f*1.53*u))*np.exp(-u*380)*r.uniform(.4,1);put(t,x,g,r.uniform(-.15,.15));t+=1/rate*r.uniform(.9,1.1)
clicks(4,8,26,.010);clicks(28,31.5,9,.004);clicks(34.5,36,40,.013)
def creak(t0,t1,cad,g):
    t=t0
    while t<t1:
        n=int(.11*SR);u=np.arange(n)/SR;x=nz(bp(r.standard_normal((n,1)),300,1100))[:,0]*np.sin(np.pi*u/.11)**2;put(t,x,g);t+=.5/cad
creak(4.1,8,1.17,.011);creak(28.2,31,.35,.007);creak(34.5,36,1.68,.014)
def whoosh(ln,pk,a,b,g,t,pan0=0,pan1=0):
    n=int(ln*SR);u=np.arange(n)/SR;e=np.where(u<pk,(u/pk)**2.2,np.exp(-(u-pk)/((ln-pk)*.28)));x=nz(bp(ns(n),a,b))*e[:,None];p=np.linspace(pan0,pan1,n);x[:,0]*=np.cos((p+1)*np.pi/4)*1.41;x[:,1]*=np.sin((p+1)*np.pi/4)*1.41;i=int(t*SR);m=min(n,N-i);out[i:i+m]+=x[:m]*g
whoosh(1.1,.72,250,3500,.16,3.22,-.6,.7);whoosh(1.0,.75,80,500,.14,3.22,-.6,.7)
# wave: rising roar, impact at 25.05, falling water
whoosh(2.2,1.25,60,700,.30,23.85,.6,.1);whoosh(3.2,.55,400,9000,.24,24.62,.6,-.3)
n=int(3*SR);u=np.arange(n)/SR;put(25.03,np.sin(6.283*(38*u+18*(1-np.exp(-u*9))/9))*np.exp(-u*3.2),.42)
for _ in range(1500):
    a=25.4+r.gamma(2.2,.38);m=int(.02*SR);q=np.arange(m)/SR;f=r.uniform(700,3600);put(a,np.sin(6.283*f*q*(1+q*9))*np.exp(-q*230),.016*r.uniform(.2,1)**2,r.uniform(-.8,.8))
# heartbeat while everything hangs
for a,g in[(28.35,.20),(29.45,.24),(30.55,.20)]:
    for d,h in[(0,1),(.24,.7)]:
        m=int(.35*SR);q=np.arange(m)/SR;put(a+d,np.sin(6.283*(46*q+14*(1-np.exp(-q*28))/28))*np.exp(-q*14),g*h)
# take-off and wing beats
whoosh(1.6,.35,180,2600,.10,38.85,-.3,.4);whoosh(1.5,.55,70,900,.26,40.35,0,0);whoosh(1.2,.4,300,5000,.09,40.6,-.4,.4)
for k in range(3):whoosh(.95,.36,90,1100,.12,44.5+1.013+k*2.027-.36,.2,-.2)
for k in range(3):whoosh(.95,.36,90,1100,.085,50.5+.69+k*2.027-.36,-.2,.2)
for k in range(4):
    for j in range(3):whoosh(.8,.3,140,1500,.018,52.2+k*1.05+j*.23,r.uniform(-.8,.8),r.uniform(-.8,.8))
# bicycle bell
def bell(t,g):
    m=int(2.6*SR);q=np.arange(m)/SR;x=np.zeros(m)
    for f,a,d in[(2093,1,2.6),(2101,.7,2.4),(4310,.55,4.2),(5660,.42,5.5),(7480,.28,7.5),(9890,.14,11)]:x+=a*np.sin(6.283*f*q+a)*np.exp(-q*d)
    put(t,x*np.minimum(1,q/.0008),g,.12)
for a,g in[(61.55,.030),(61.66,.034),(61.95,.038),(62.06,.042)]:bell(a,g)
sf.write('sfx.wav',(out/max(1,np.abs(out).max())).astype('float32'),SR,subtype='FLOAT');np.save('sfx.npy',out.astype('float32'))
print('pk',np.abs(out).max(),[round(20*np.log10(float(np.sqrt((out[int(a*SR):int((a+2)*SR)]**2).mean()))+1e-7),1) for a in range(0,64,2)])
