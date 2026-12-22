import numpy as np, soundfile as sf, subprocess, re
from scipy.ndimage import maximum_filter1d,uniform_filter1d
SR=48000;n=int(64*SR);m=np.load('music.npy').astype(float)[:n];s=np.load('sfx.npy').astype(float)[:n];t=np.arange(n)/SR
ride=np.interp(t,[0,3.5,4,7.8,8,14,14.2,17.5,18,25,27.8,28.3,31.3,32,35,38.4,38.6,40.7,41,55.5,58.4,59.2,64],[.62,.80,.70,.86,1.0,.98,.86,.96,1.0,1.04,.8,.66,.72,.90,.96,1.06,.72,.80,1.10,1.08,1.04,.82,.70])[:,None]
x=(m*1.0+s*.80)*ride
e=np.sqrt(uniform_filter1d((x**2).mean(1),int(.12*SR)));th=.17;g=np.where(e>th,(np.maximum(e,1e-9)/th)**-.25,1.);g=uniform_filter1d(g,int(.08*SR));x*=g[:,None]
def lim(x,c):
    p=np.abs(x).max(1);k=int(.005*SR);p=maximum_filter1d(p,2*k+1);h=np.minimum(1,c/np.maximum(p,1e-9));h=uniform_filter1d(h,k);return x*h[:,None]
fade=(np.minimum(1,(64-t)/1.1)*np.minimum(1,t/.05))[:,None]
def loud(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;o=o[o.rindex('Summary'):];return [float(re.search(k+r':\s+(-?[\d.]+)',o)[1]) for k in('I','LRA','Peak')]
G=.6
for _ in range(4):
    y=lim(x*G,.82)*fade;sf.write('mix.wav',y,SR,subtype='PCM_24');q=loud('mix.wav');print(round(G,3),q);G*=10**((-15.0-q[0])/20)
