import numpy as np, soundfile as sf, fnmatch, re, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R=os.path.join(ROOT,'samples','VSCO-2-CE','')
SR=48000
# The score picks samples from the upstream file list, not from what is on disk, so a partial
# sample set gives the same music as the full library. manifest.tsv: <git blob id>\t<path>
MANIFEST=[l.rstrip('\n').split('\t',1)[1] for l in open(os.path.join(ROOT,'samples','manifest.tsv'),encoding='utf-8') if l.strip()]
def find(pattern):
    """Like glob, but over the manifest. `pattern` is relative to the library root."""
    d,b=os.path.split(pattern)
    return [R+p for p in sorted(MANIFEST) if os.path.dirname(p)==d and fnmatch.fnmatchcase(os.path.basename(p),b)]
def read(f):
    if not os.path.exists(f):raise FileNotFoundError(f"sample not bundled: {f[len(R):]}\nrun: bash scripts/fetch-samples.sh")
    return sf.read(f,dtype='float32',always_2d=True)
NOTE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nm(s):
    m=re.search(r'_([A-G])(#?)(-?\d)_',s) or re.search(r'_([A-G])(#?)(-?\d)\.',s)
    return NOTE[m[1]]+(1 if m[2] else 0)+12*(int(m[3])+1) if m else None
class Inst:
    def __init__(s,glb,off=12,layer=r'_v(\d)',att=.0,norm='sus',lay=None):
        s.z={};s.off=off;s.norm=norm;s.c={}
        for f in find(glb):
            b=os.path.basename(f);k=nm(b)
            if k is None: continue
            m=re.search(layer,b) if layer else None;v=m[1] if m else '1'
            s.z.setdefault(v,{}).setdefault(k+off,[]).append(f)
        s.lv=sorted(s.z)
    def load(s,f):
        if f in s.c:return s.c[f]
        x,sr=read(f)
        if x.shape[1]==1:x=np.repeat(x,2,1)
        a=np.abs(x).max(1);pk=a.max();w=max(1,sr//200);e=np.convolve(a,np.ones(w)/w,'same')
        i=int(np.argmax(e>.06*e.max()));i=max(0,i-int(.004*sr));x=x[i:]
        if s.norm=='sus':n=min(len(x),int(2.5*sr));r=np.sqrt((x[int(.25*sr):n]**2).mean()) if n>.5*sr else np.sqrt((x**2).mean())
        else:r=pk*.3
        s.c[f]=(x/r*.08,sr);return s.c[f]
    def note(s,k,dur,vel=.7,rr=0,att=.0,rel=.25,det=0,start=0.0):
        L=s.lv[min(len(s.lv)-1,int(vel*len(s.lv)*.999))];z=s.z[L];q=min(z,key=lambda a:abs(a-k)+(.1 if a<k else 0));fs=z[q];x,sr=s.load(fs[rr%len(fs)])
        ra=2**((k-q+det)/12)*sr/SR;n=int((dur+rel)*SR);p=np.arange(n)*ra+start*sr;m=len(x)-2
        # loop long notes with a crossfaded sustain loop
        if p[-1]>m:
            la=int(m*.35);lb=int(m*.80);LL=lb-la;xf=int(LL*.35);y=x.copy();t=np.linspace(0,1,xf)[:,None];y[lb-xf:lb]=y[lb-xf:lb]*np.cos(t*np.pi/2)+y[la-xf:la]*np.sin(t*np.pi/2) if la>xf else y[lb-xf:lb]
            p=np.where(p<lb,p,la+np.mod(p-la,LL));x=y
        i=p.astype(np.int64);f=(p-i)[:,None].astype('float32');o=x[i]*(1-f)+x[np.minimum(i+1,len(x)-1)]*f
        env=np.ones(n,'float32')
        if att>0:a=int(att*SR);env[:a]=np.sin(np.linspace(0,np.pi/2,a))**1.5
        r=int(rel*SR);env[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**1.3
        return o*env[:,None]
def one(f,gain=1,ra=1.0):
    x,sr=read(f if os.path.isabs(f) else R+f)
    if x.shape[1]==1:x=np.repeat(x,2,1)
    a=np.abs(x).max(1);i=int(np.argmax(a>.05*a.max()));x=x[max(0,i-80):]/a.max()
    p=np.arange(int(len(x)/(ra*sr/SR))-2)*ra*sr/SR;i=p.astype(int);f=(p-i)[:,None];return (x[i]*(1-f)+x[i+1]*f).astype('float32')*gain
