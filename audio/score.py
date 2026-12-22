import numpy as np
from samp import *
from scipy.signal import fftconvolve, butter, sosfilt
DUR=66.0;N=int(DUR*SR);rng=np.random.default_rng(4)
bus={}
def B(n):
    if n not in bus:bus[n]=np.zeros((N,2),'float32')
    return bus[n]
def put(b,t,x,g=1.0,pan=0.0):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),N-i)
    if n<=0:return
    l=np.cos((pan+1)*np.pi/4)*1.414;r=np.sin((pan+1)*np.pi/4)*1.414
    B(b)[i:i+n]+=x[:n]*np.array([l,r],'float32')*g
S='Strings/';Br='Brass/'
vln=Inst(S+'Violin Section/susVib/*');vlnS=Inst(S+'Violin Section/Spic/*',norm='pk');vlnT=Inst(S+'Violin Section/Trem/*')
vla=Inst(S+'Viola Section/susvib/*');vlaS=Inst(S+'Viola Section/spic/*',norm='pk');vlaT=Inst(S+'Viola Section/trem/*')
vc=Inst(S+'Cello Section/susvib/*');vcS=Inst(S+'Cello Section/spic/*',norm='pk');vcT=Inst(S+'Cello Section/trem/*')
cb=Inst(S+'Solo Contrabass/SusVib/*');cbS=Inst(S+'Solo Contrabass/Spic/*',norm='pk')
sv=Inst(S+'Solo Violin/Arco Vib/*',off=0,layer=r'_([fp])\.');hp=Inst(S+'Harp/*',off=0,layer=None,norm='pk')
hn=Inst(Br+'F Horn/sus/*');tb=Inst(Br+'Tenor Trombone/sus/*');tbS=Inst(Br+'Tenor Trombone/stac/*',norm='pk');tu=Inst(Br+'Tuba/sus/*');tp=Inst(Br+'Trumpet/sus/*');fl=Inst('Woodwinds/Flute/susvib/*');gl=Inst('Percussion/Glock/*',norm='pk')
P='VSCO 1 Percussion/'
giant=[f for d in('mallet','sticks','hand') for f in find(P+f'drums/other/ethnic/giant/{d}/*.wav')]
bd=find('Percussion/BDrumNewhit_v[5-7]*');
CY=R+P+'varMetal/Cymbals/';clash=[CY+'clash/crash_hit_'+k+'.wav' for k in('ff_loose','fff_loose','fff_loose_2')];susp=[CY+'susp/susp_hit_softmall_'+k+'.wav' for k in('ff','f','mp')];snr=0
timp={1:30,2:46,3:37,4:40,5:42.4}
def tim(t,k,g=1,ln=None):
    j=min(timp,key=lambda a:abs(timp[a]-k));f=find(f'Percussion/Timpani/Timpani{j}_Hit_v3*')[0];x=one(f,1,2**((k-timp[j])/12))
    if ln:n=int(ln*SR);x=x[:n]*np.linspace(1,0,n)[:,None]**.5
    put('perc',t,x,g*.55,-.15)
mal=[f for f in giant if 'mallet' in f] or giant;stk=[f for f in giant if 'sticks' in f] or giant
def taiko(t,g=1,ra=1.0,k=0):put('perc',t,one(mal[k%len(mal)],1,ra),g*.62,(-.25,.25)[k%2]*.6)
def boom(t,g=1):put('perc',t,one(bd[-1],1,.86),g*.75);put('perc',t,one(mal[0],1,.62),g*.6)
def n(i,b,t,k,d,v=.7,g=1.0,pan=0,att=.0,rel=.28,rr=None,early=0.03):put(b,t-early+rng.uniform(-.006,.006),i.note(k,d,v,rr if rr is not None else int(rng.integers(9)),att,rel,rng.uniform(-.03,.03)),g,pan)
def ch(i,b,t,ks,d,v,g,pan=0,att=.05,rel=.35):
    for q,k in enumerate(ks):n(i,b,t,k,d,v,g,pan+(q-len(ks)/2)*.08,att,rel)
def swell(b,t0,t1,g0,g1,fn):
    # render into a temp bus then apply gain ramp
    global bus;old=bus.get(b);bus[b]=np.zeros((N,2),'float32');fn();x=bus[b];a,c=int(t0*SR),int(t1*SR);e=np.ones(N,'float32')*g1;e[:a]=g0;u=np.linspace(0,1,c-a);e[a:c]=g0*(g1/g0)**u;x*=e[:,None];bus[b]=x if old is None else old+x
D2,E2,F2,G2,A2,Bb2,B2,C3,D3,E3,F3,Fs3,G3,A3,Bb3,B3,C4,Cs4,D4,E4,F4,Fs4,G4,A4,Bb4,B4,C5,Cs5,D5,E5,F5,Fs5,G5,A5,Bb5,B5,Cs6,D6=38,40,41,43,45,46,47,48,50,52,53,54,55,57,58,59,60,61,62,64,65,66,67,69,70,71,72,73,74,76,77,78,79,81,82,83,85,86
b_=.5
# ---- I. 0–8 s : the light in the rain
def drone():
    n(cb,'lo',.2,D2-12,3.9,.3,1.0,.1,1.2,.4);n(vcT,'lo',.8,D2,3.2,.2,.75,.2,1.2,.3);n(vlaT,'str',1.6,A3,2.4,.2,.34,-.1,1.2,.3);n(vlnT,'str',2.2,D5,1.8,.2,.26,-.3,1.0,.3)
swell('lo',0,3.9,.35,1.15,drone)
n(sv,'solo',1.0,A4,1.5,.2,.55,-.1,.5,.4);n(sv,'solo',2.4,Bb4,.9,.3,.62,-.1,.15,.3);n(sv,'solo',3.2,A4,.8,.3,.55,-.1,.1,.4)
taiko(2.9,.35,.8);taiko(3.4,.45,.8,1)
def ost(t,bars,pat,inst,b,g,v,oct=0,pan=0,step=.25,acc=(1,.62,.74,.62)):
    for i in range(int(bars*2/step)):
        k=pat[i%len(pat)]
        if k is None:continue
        n(inst,b,t+i*step,k+oct,.16,v,g*acc[i%4],pan,0,.14,i)
p1=[D3,D3,F3,D3,A3,D3,F3,E3]
ost(4,1,p1,vcS,'spic',.50,.3,0,.25);ost(6,1,p1,vcS,'spic',.62,.4,0,.25);ost(6,1,p1,vlaS,'spic',.34,.4,12,-.1)
for i in range(4):n(cbS,'lo',4+i,D2-12+(0 if i<3 else 3),.3,.5,.75,.2,0,.2)
taiko(4,.55,.8);taiko(6,.6,.8,1);taiko(7,.45,.9);taiko(7.5,.55,.9,1);taiko(7.75,.62,.95)
def sw(t1,ln,g,k=0):
    # reversed cymbal into t1
    x=one(susp[k%len(susp)],1)[:int(ln*SR)][::-1].copy();x*=(np.linspace(0,1,len(x))**2.2)[:,None];put('cym',t1-len(x)/SR,x,g*.42)
sw(8,1.8,.8)
# ---- II. 8–14 : hero theme
def hit(t,root,ks,g=1,ln=1.6):
    boom(t,g);tim(t,root if root>=36 else root+12,1.0*g)
    ch(tb,'brass',t,[k for k in ks if 40<=k<=60],ln,.95,.42*g,.25,0,.4);n(tu,'brass',t,root,ln,.9,.7*g,.1,0,.4)
hit(8,D2,[D3,A3,D4],1.1,2.4);put('cym',8,one(clash[-1],1),.34)
roots=[(8,D2),(10,Bb2-12+0),(12,G2)]
def motor(t,bars,seq,gv=1.0):
    for q in range(bars):
        r,pt=seq[q%len(seq)];tt=t+q*2
        ost(tt,1,pt,vcS,'spic',.62*gv,.75,0,.25);ost(tt,1,pt,vlaS,'spic',.50*gv,.7,12,-.05);ost(tt,1,[k+12 for k in pt],vlnS,'spic',.34*gv,.7,12,-.35)
        for i,(o,gg) in enumerate([(0,1),(.75,.7),(1.5,.8)]):n(cbS,'lo',tt+o,r-12 if r>=36 else r,.35,.8,.95*gg*gv,.2,0,.25);n(vcS,'lo',tt+o,r,.3,.8,.6*gg*gv,.2,0,.2)
pD=[D3,D3,F3,D3,A3,D3,F3,E3];pB=[D3,Bb2,F3,D3,Bb3,D3,F3,D3];pG=[D3,G2,Bb2,D3,G3,D3,Bb2,D3];pA=[E3,A2,Cs4-12,E3,A3,E3,Cs4-12,E3];pF=[C3,A2,F3,C3,A3,C3,F3,C3];pC=[E3,C3,G3,E3,C4,E3,G3,E3]
motor(8,3,[(D2,pD),(Bb2-12,pB),(G2-0,pG)])
def mel(notes,t0,beat,layers):
    t=t0
    for k,d in notes:
        if k:
            for(i,b,o,v,g,pan,att)in layers:n(i,b,t,k+o,d*beat*.97,v,g,pan,att,.22)
        t+=d*beat
th1=[(D4,2),(A4,2),(Bb4,1),(A4,1),(G4,1),(F4,1),(A4,3),(G4,.5),(F4,.5)]
mel(th1,8,.5,[(hn,'brass',0,.8,.78,.3,.02),(hn,'brass',-12,.7,.55,.4,.02),(vc,'str',-12,.9,.62,.25,.03),(vla,'str',0,.9,.42,-.05,.03)])
def drums(t,bars,g=1):
    for q in range(bars):
        for(o,gg,r,k)in[(0,1,.8,0),(.5,.42,1,1),(.75,.6,.95,0),(1.0,.72,.88,1),(1.5,.62,.95,0),(1.75,.5,1.05,1)]:taiko(t+q*2+o,g*gg,r,k)
drums(8,3,.9);tim(10,Bb2,.6);tim(12,G2,.6);tim(13.5,A2,.5);tim(13.75,A2,.6)
# ---- III. 14–18 : the face, strings alone tighten
ost(14,2,[D3,D3,D3,F3,E3,E3,E3,G3][0:8],vcS,'spic',.60,.6,0,.25);ost(14,2,[D4,A4,D4,A4,D4,Bb4,D4,A4],vlaS,'spic',.40,.6,0,-.1);ost(16,1,[D5,A5,D5,A5,D5,Bb5,D5,A5],vlnS,'spic',.34,.7,0,-.35)
swell('str',14,18,.35,1.05,lambda:[n(vln,'str',14,A5,2.0,.6,.42,-.35,.6,.1),n(vln,'str',16,Bb5,2.0,.7,.46,-.35,.1,.2),n(vlaT,'str',16,E4+0,2.0,.5,.4,-.1,.4,.2)])
taiko(14,.7,.8);taiko(15.5,.4,.95,1);taiko(16,.65,.8);taiko(17,.55,.88,1);taiko(17.25,.5,.95);taiko(17.5,.65,.95,1);taiko(17.75,.75,1);n(cbS,'lo',14,D2-12,.4,.8,.9,.2,0,.3);n(cbS,'lo',16,D2-12,.4,.8,.9,.2,0,.3);sw(18,1.9,.95,1)
# ---- IV. 18–24 : headland, full orchestra
hit(18,D2,[D3,F3,A3,D4],1.15,1.9);put('cym',18,one(clash[0],1),.40)
motor(18,3,[(D2,pD),(F2,pF),(G2,pG)],1.05);drums(18,3,1.05)
hit(20,F2,[C3,F3,A3,C4],.8,1.9);hit(22,G2,[D3,G3,Bb3,D4],.8,1.0);hit(23,A2,[E3,A3,Cs4],.85,.95)
th2=[(D5,2),(A5,2),(C5+12,1.5),(Bb5,.5),(A5,1),(F5,1),(G5,2),(A5,2)]
mel(th2,18,.5,[(vln,'str',0,.95,.80,-.35,.02),(hn,'brass',-12,.95,.80,.3,.02),(vla,'str',-12,.95,.5,0,.02),(tp,'brass',-12,.6,.30,.1,.02)])
# ---- V. 24–28 : the wave
hit(24,Bb2-12,[F3,Bb3,D4],1.0,1.0);motor(24,1,[(Bb2-12,pB)],.9);drums(24,1,.8)
hit(25.0,A2-12,[A2,Bb2,E3,G3],1.25,1.8);put('cym',25.0,one(clash[-1],1),.40)
swell('str',25.2,28,1.0,.10,lambda:[n(vlnT,'str',25.05,k,2.8,.9,.42,-.3,.02,.6) for k in(E5,F5,Bb5)]+[n(vlaT,'str',25.05,k,2.8,.9,.40,0,.02,.6) for k in(Bb4-12,E4)])
swell('lo',25.2,28,1.0,.2,lambda:[n(cb,'lo',25.05,A2-24,2.9,.8,1.0,.2,.02,.6),n(vcT,'lo',25.05,A2-12,2.9,.8,.7,.2,.02,.6)])
taiko(26,.6,.7);taiko(26.75,.4,.7,1);taiko(27.4,.25,.7)
# ---- VI. 28–32 : silence, light on the eye
for(t,ks)in[(28.0,[Bb2,F3,D4]),(30.0,[F2+0,C3,A3])]:
    n(vc,'str',t,ks[0],2.1,.2,.34,.25,.5,.5);n(vla,'str',t,ks[1]+0,2.1,.2,.30,0,.5,.5);n(vln,'str',t,ks[2],2.1,.2,.26,-.3,.6,.5)
mel([(None,.8),(D5,1.2),(A5,2),(C5+12,1.4),(Bb5,.6),(A5,2)],28,.5,[(sv,'solo',0,.3,.74,-.1,.06)])
for i,k in enumerate([Bb2,F3,Bb3,D4,F4,A4]):n(hp,'harp',28.05+i*.25,k,2.5,.6,.34,.35-.05*i,0,.8)
for i,k in enumerate([F2,C3,A3,C4,F4,A4,C5,F5]):n(hp,'harp',30.05+i*.2,k,2.5,.6,.38,.35-.07*i,0,.8)
n(gl,'harp',30.9,A5+12,1.5,.5,.16,.3,0,1);n(gl,'harp',31.4,C5+24,1.5,.5,.14,.2,0,1)
def tr():ch(vlnT,'str',31,[A5,C5+12],1.2,.4,.30,-.3,.5,.1);n(vlaT,'str',31,F4,1.2,.4,.3,0,.5,.1)
swell('str',31,32.1,.25,1.0,tr);sw(32,1.4,.9,2)
# ---- VII. 32–38.5 : the sprint
seq=[(Bb2-12,pB),(C3-12,pC),(D2,pD)];hit(32,Bb2-12,[F3,Bb3,D4],1.05,1.9);motor(32,3,seq,1.08);drums(32,3,1.05);hit(34,C3-12,[G3-12,C3,E3,G3],.95,1.9);hit(36,D2,[A2,D3,F3,A3],1.05,1.4)
ost(38,.25,pA,vcS,'spic',.7,.9,0,.25);ost(38,.25,pA,vlaS,'spic',.55,.9,12,0);ost(38,.25,pA,vlnS,'spic',.42,.9,24,-.3)
def rise():mel([(D5,2),(F5,2),(E5,2),(G5,2),(F5,1),(A5,1),(D6,1),(E5+12,1),(F5+12,1)],32,.5,[(vln,'str',0,.95,.78,-.35,.02),(vla,'str',-12,.95,.55,0,.02),(hn,'brass',-12,.95,.80,.3,.02),(tp,'brass',-12,.7,.36,.1,.02)])
swell('str',32,38.5,.80,1.25,rise)
for i in range(int(2.5/.125)):taiko(36+i*.125,.22+.62*(i/20)**1.6,.95+.1*(i%2),i)
rl=find('Percussion/Timpani/Rolls/Timpani4_Roll_v5*')[0]
def tr2():put('perc',35.6,one(rl,1,2**((45-40)/12))[:int(2.95*SR)],.9)
swell('perc',35.6,38.5,.25,1.1,tr2);sw(38.5,2.6,1.2,0)
rc=one(CY+'susp/susp_hit_softmall_roll4_fff_long.wav');rc=rc[:int(3.2*SR)]*(np.linspace(0,1,int(3.2*SR))**1.6)[:len(rc[:int(3.2*SR)]),None];put('cym',35.3,rc,.40)
# ---- VIII. 38.5–41 : airborne, held breath
n(sv,'solo',38.62,A5+12,2.5,.2,.34,-.1,.5,.25);n(vln,'str',39.3,A5,1.8,.2,.18,-.3,.9,.2);sw(41,2.0,1.0,1)
for i,k in enumerate([D3,A3,D4,Fs4,A4,D5,Fs5,A5,D6]):n(hp,'harp',40.30+i*.078,k,2.0,.7,.34,-.4+.1*i,0,.8)
# ---- IX. 41–58.5 : wings. D major, bar = 2.5 s
T=41.0;q=.625;bar=2.5
prog=[(D2,[D3,Fs3,A3,D4]),(B2-12,[D3,Fs3,B3,D4]),(G2,[D3,G3,B3,D4]),(A2,[E3,A3,Cs4,E4]),(B2-12,[D3,Fs3,B3,D4]),(G2,[D3,G3,B3,D4]),(A2,[D3,G3,A3,E4]),(D2,[D3,A3,D4,Fs4])]
gr=[1.12,.92,1.0,.95,1.0,1.05,1.0,.9]
for i,(r,ks) in enumerate(prog[:7]):
    t=T+i*bar;g=gr[i];boom(t,(1.1 if i in(0,) else .62)*g);tim(t,r+12 if r<36 else r,.75*g)
    if i in(0,2,4,5):put('cym',t,one(clash[(i+1)%len(clash)],1),(.44,.0,.26,0,.26,.30)[i])
    ch(tb,'brass',t,ks[:3],bar*.96,.8,.36*g,.25,.02,.35);n(tu,'brass',t,r,bar*.96,.8,.60*g,.1,.02,.35);n(cb,'lo',t,r if r>=36 else r,bar*.97,.8,.85*g,.2,.03,.35);n(cb,'lo',t,max(r-12,28),bar*.97,.8,.55*g,.2,.03,.35)
    ch(vla,'str',t,[k+0 for k in ks[1:]],bar*.97,.8,.30*g,0,.05,.35);ch(vc,'str',t,[ks[0],ks[2]],bar*.97,.8,.32*g,.25,.05,.35)
    arp=[ks[0]+12,ks[1]+12,ks[2]+12,ks[3]+12,ks[2]+12,ks[1]+12]
    for j in range(12):n(vlaS,'spic',t+j*bar/12,arp[j%6],.18,.55,.30*g*(1 if j%3==0 else .65),0,0,.15,j);n(vlnS,'spic',t+j*bar/12,arp[(j+2)%6]+12,.18,.5,.17*g*(1 if j%3==0 else .65),-.35,0,.15,j)
    for j,k in enumerate([ks[0]-0,ks[1],ks[2],ks[3],ks[1]+12,ks[2]+12,ks[3]+12,ks[1]+24]):n(hp,'harp',t+j*bar/16,k,1.6,.6,.20*g,.4-.1*j,0,.6)
    if i<6:tim(t+bar-q*.5,(prog[i+1][0]+12 if prog[i+1][0]<36 else prog[i+1][0]),.34);taiko(t+bar/2,.36*g,.85,1);taiko(t+bar*.75,.30*g,.95)
thM=[(D5,2),(A5,2),(B5,1.5),(A5,.5),(Fs5,1),(D5,1),(E5,1),(Fs5,1),(G5,1),(B5,1),(A5,3),(Fs5,.5),(G5,.5),(A5,1.5),(B5,.5),(D6,2),(D6,1.5),(Cs6,.5),(B5,1),(G5,1),(A5,2),(G5,1),(E5,1)]
mel(thM,T,q,[(vln,'str',0,.95,1.02,-.35,.02),(vln,'str',-12,.9,.55,-.2,.02),(hn,'brass',-12,.9,.92,.3,.02),(vc,'str',-12,.95,.50,.25,.03)])
mel(thM[11:],T+4*bar-q*0+0-0*q if False else T+sum(d for _,d in thM[:11])*q,q,[(tp,'brass',-12,.6,.34,.1,.02),(fl,'solo',0,.5,.16,.15,.04)])
# ---- X. 58.5–64 : title
t=58.5;boom(t,.55);tim(t,D2,.55);put('cym',t,one(clash[0],1),.20)
def end():
    n(cb,'lo',t,D2-12+12,4.0,.4,.62,.2,.05,1.4);n(vc,'str',t,D3,4.0,.5,.44,.25,.05,1.4);n(vc,'str',t,A3,4.0,.5,.34,.25,.05,1.4);n(vla,'str',t,Fs4,4.0,.5,.36,0,.05,1.4);n(vln,'str',t,D5,4.0,.5,.44,-.35,.05,1.4);n(vln,'str',t,A5,4.0,.4,.30,-.35,.05,1.4);ch(hn,'brass',t,[D3,A3,Fs4-0],3.4,.4,.34,.3,.05,1.4)
swell('str',58.6,62.5,1.0,.45,end)
mel([(None,1),(D5,1),(A5,2.4),(None,.1),(Fs5+12,2.6)],t,q,[(sv,'solo',0,.3,.62,-.1,.06)])
for i,k in enumerate([D3,A3,D4,Fs4,A4,D5,Fs5,A5,D6,Fs5+12,A5+12]):n(hp,'harp',58.6+i*.155+(i*i)*.006,k,3,.6,.30,.4-.08*i,0,1)
n(gl,'harp',60.9,D6+12,2,.5,.12,.3,0,1)
# ---- mix
def ir(rt,seed,pre=.018,lo=1.25,hi=.42):
    L=int(rt*1.25*SR);r=np.random.default_rng(seed);x=r.standard_normal((L,2)).astype('float32');t=np.arange(L)/SR;out=np.zeros((L,2))
    for(a,b,k)in[(60,400,lo),(400,2500,1.0),(2500,9000,hi)]:
        so=butter(2,[a,b],'band',fs=SR,output='sos');out+=sosfilt(so,x,0)*np.exp(-6.9*t/(rt*k))[:,None]*(1.0 if a<400 else .9 if a<2500 else .55)
    out*=np.minimum(1,t/.012)[:,None];p=int(pre*SR);h=np.zeros((L+p,2));h[p:]=out
    for d,g in[(.011,.5),(.017,.42),(.023,.36),(.031,.3),(.041,.22)]:h[int(d*SR)]+=np.array([g,g*.8]) if int(d*1000)%2 else np.array([g*.8,g])
    return h/np.sqrt((h**2).sum(0).mean())
H=ir(2.7,1)
hpf=lambda x,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),x,0)
cfg={'str':(1.0,.30,90),'lo':(.95,.16,28),'spic':(1.0,.22,70),'brass':(.92,.34,45),'perc':(1.0,.26,25),'cym':(.8,.22,180),'solo':(1.0,.46,150),'harp':(1.0,.38,60)}
mix=np.zeros((N,2))
for k,x in bus.items():
    g,w,f=cfg[k];x=hpf(x,f);wet=np.stack([fftconvolve(x[:,c],H[:,c])[:N] for c in(0,1)],1);y=(x*(1-w*.5)+wet*w)*g;print(k,'rms',round(float(np.sqrt((y**2).mean())),4),'pk',round(float(np.abs(y).max()),2));mix+=y
np.save('music.npy',mix.astype('float32'));e=[float(np.sqrt((mix[int(a*SR):int((a+2)*SR)]**2).mean())) for a in range(0,64,2)];print('rms/2s',[round(20*np.log10(v+1e-6),1) for v in e])
sf.write('music.wav',mix/np.abs(mix).max()*.9,SR,subtype='PCM_16')
