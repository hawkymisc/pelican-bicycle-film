"""Plays test notes on every instrument and prints (midi note, cents off, sub-octave ratio)."""
import re,numpy as np
src=open('score.py').read();src=src[:src.index("D2,E2,F2")];exec(src)
def f0(y,tgt):
    y=y[int(.25*SR):int(1.2*SR),0] if len(y)>SR else y[int(.02*SR):,0]
    N_=1<<18;S=np.abs(np.fft.rfft(y*np.hanning(len(y)),N_));f=np.arange(len(S))*SR/N_
    # strongest partial cents error against harmonic series of target
    t=440*2**((tgt-69)/12);best=[]
    for h in(1,2,3,4):
        m=(f>t*h*.94)&(f<t*h*1.06);i=np.argmax(S*m);best.append((S[i],1200*np.log2(f[i]/(t*h))))
    sub=S[(f>t*.47)&(f<t*.53)].max()/max(b[0] for b in best);w=max(best);return round(w[1]),round(float(sub),2)
for nme,i,ks in[('vln',vln,(62,74,81,86)),('vlnS',vlnS,(74,81,86,93)),('vlnT',vlnT,(76,81,84)),('vla',vla,(57,62,69,74)),('vlaS',vlaS,(62,69,74)),('vlaT',vlaT,(57,64,69)),('vc',vc,(38,50,57,62)),('vcS',vcS,(45,50,57)),('vcT',vcT,(38,45)),('cb',cb,(26,33,38,43)),('cbS',cbS,(26,34)),('sv',sv,(69,74,81,84,93)),('hp',hp,(41,50,62,74,86)),('hn',hn,(50,57,62,69,74)),('tb',tb,(43,50,57,62)),('tu',tu,(33,38,43)),('tp',tp,(62,69,74)),('fl',fl,(74,81,86)),('gl',gl,(93,96,98))]:
    o=[]
    for k in ks:
        try:o.append((k,)+f0(i.note(k,1.4,.8),k))
        except FileNotFoundError:o.append((k,'not bundled'))
    print(nme,o)
