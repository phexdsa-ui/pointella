# The logo film's sound as 80s synthwave (docs/lms/logo.md), made from nothing but sums of sines and noise: python3 tools/film/logo-sound.py <out.wav>
# The grid fits the picture: an eighth = (4.12 - 1.5) / 12 s (137 BPM): the clash on 0, the teams go dark on 7 8 9 10, the last man on 12.
import numpy as np, sys, wave
R=48000; D=7.0; N=int(R*D); HIT,LAST=1.5,4.12; E=(LAST-HIT)/12; rnd=np.random.default_rng(80)
dry=np.zeros((2,N)); wet=np.zeros((2,N)); duck=np.ones(N)
def T(d): return np.arange(int(d*R))/R
def note(n): return 440*2**((n-69)/12)
def put(x,at,g=1,pan=0,rev=.25,bus=None):
    i=int(round(at*R)); n=min(x.shape[-1],N-i)
    if x.ndim==1: x=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)])*1.4142
    (dry if bus is None else bus)[:,i:i+n]+=x[:,:n]*g; wet[:,i:i+n]+=x[:,:n]*g*rev
def saw(f,t,cut,res=.6,square=0):   # an analog voice: harmonics under a low-pass that moves (cut in Hz, may be an array)
    ph=2*np.pi*(np.cumsum(f)/R if np.ndim(f) else f*t); f0=np.max(f); y=np.zeros(len(t))
    for h in range(1,min(60,int(14000/f0))+1):
        if square and h%2==0: continue
        q=h*f/cut; y+=np.sin(h*ph)/h/np.sqrt((1-q*q)**2+(q/ (0.7+res))**2+1e-6).clip(.35)
    return y*.5
def fat(f,t,cut,cents=9,res=.4):   # two detuned saws left, two right: the wide poly synth
    k=lambda c: f*2**(c/1200); return np.stack([saw(k(-cents),t,cut,res)+saw(k(cents*.4),t,cut,res),saw(k(cents),t,cut,res)+saw(k(-cents*.45),t,cut,res)])*.5
def band(n,lo,hi):
    x=rnd.standard_normal(n); f=np.fft.rfftfreq(n,1/R); X=np.fft.rfft(x)/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); y=np.fft.irfft(X,n); return y/np.abs(y).max()
def bass(n,at,cut,g=.34,d=E*.92): t=T(d); put(saw(note(n),t,120+cut*np.exp(-t*11),1.0)*np.minimum(1,t*300)*np.minimum(1,(d-t)*60),at,g,0,.04,bus=B)
def arp(n,at,cut,g=.12,pan=0): t=T(.34); put(saw(note(n),t,200+cut*np.exp(-t*9),.9,1)*np.minimum(1,t*400)*np.exp(-t*8),at,g,pan,.6,bus=B)
def kick(at,g=.8):
    t=T(.32); put(np.sin(2*np.pi*np.cumsum(46+130*np.exp(-t*38))/R)*np.exp(-t*9),at,g,0,.05); i=int(at*R); u=np.arange(min(N-i,int(.22*R)))/R; duck[i:i+len(u)]=np.minimum(duck[i:i+len(u)],.3+.7*(u/.22))
def snare(at,g=.5,hold=.24):   # gated: a wall of noise, cut off short
    n=int((hold+.03)*R); t=np.arange(n)/R; gate=np.where(t<hold,1,np.maximum(0,1-(t-hold)/.03))
    s=np.stack([band(n,500,7500),band(n,500,7500)])*(.35+.65*np.exp(-t*9))*gate; put(s+.7*np.sin(2*np.pi*np.cumsum(175+90*np.exp(-t*40))/R)*np.exp(-t*16),at,g,0,.12)
def tom(f,at,g=.55,pan=0): t=T(.5); put((np.sin(2*np.pi*np.cumsum(f*(.42+.58*np.exp(-t*7)))/R)+.12*band(len(t),800,5000)*np.exp(-t*30))*np.exp(-t*6.5),at,g,pan,.35)
def crash(at,g=.2,d=2.2): n=int(d*R); t=np.arange(n)/R; put(np.stack([band(n,3500,12000),band(n,3500,12000)])*np.exp(-t*2.6),at,g,0,.3)
def chord(ns,at,d,cut,g,att=.01,rel=3): t=T(d); c=cut(t); put(sum(fat(note(n),t,c) for n in ns)*np.minimum(1,t/att)*np.exp(-t*rel)*np.minimum(1,(d-t)*8),at,g,0,.5,bus=B)
B=np.zeros((2,N))   # the synths, which breathe under the kick

# --- the fleets come in: the filter opens over a running sixteenth bass and arpeggio
first=HIT-6*E
for i in range(12):
    k=i/12; at=first+i*E/2; bass([33,33,45,33][i%4],at,250+2600*k**1.6,.2+.16*k,E*.46); arp([57,60,64,69,72,76][i%6]+(12 if i>7 else 0),at,300+5200*k**1.5,.05+.09*k,[-.5,.5][i%2])
t=T(HIT); n=np.stack([band(len(t),700,9000),band(len(t),700,9000)]); put(n*(t/HIT)**3.2,0,.2,0,.2)
put(fat(110*2**(2*(t/HIT)**2.5),t,300+5000*(t/HIT)**3,14)*(t/HIT)**2.6,0,.16,0,.3)
for i,f in enumerate([190,160,130,105]): tom(f,HIT-2*E+i*E/2,.32+.08*i,[-.6,-.2,.2,.6][i])
# --- the clash: kick, gated snare, crash, the minor chord
kick(HIT,1); snare(HIT,.6,.3); crash(HIT,.26); chord([45,52,57,60,64,69],HIT,1.6,lambda t:500+6500*np.exp(-t*3.2),.13,.004,1.6)
for i in range(7):   # the sparks run together: bass in eighths, a falling and rising arpeggio
    bass([33,33,33,45,29,29,41][i],HIT+i*E,1900,.36)
for i in range(1,14): arp([88,84,81,76,72,76,81,84,81,77,72,69,77,81][i],HIT+i*E/2,4200,.1,[-.6,.6][i%2])
kick(HIT+2*E,.75); kick(HIT+4*E,.75); snare(HIT+4*E,.42,.2); kick(HIT+6*E,.75)
# --- the teams go dark: four voices lose their power, one a team, an electronic tom under each
for k,(n,f) in enumerate(zip([69,65,60,57],[210,170,135,100])):
    t=T(.55); fall=note(n)*2**(-2.6*(t/.55)**1.4); p=[-.6,.6,-.4,.4][k]; y=saw(fall,t,300+4200*np.exp(-t*9),1.1)*np.exp(-t*5)*(1-.5*(np.sin(2*np.pi*27*t)>.2)); put(y,HIT+(7+k)*E,.3,p,.4); tom(f,HIT+(7+k)*E,.6,p)
t=T(1.35*E); put(np.stack([band(len(t),900,9000),band(len(t),900,9000)])*(t/t[-1])**3,LAST-t[-1],.2,0,.1)   # a breath in
# --- the last man: the major chord opens wide, the lead slides up to its note, the bass goes on under it
kick(LAST,1); snare(LAST,.6,.34); crash(LAST,.24,2.8)
chord([45,52,57,61,64,69,71],LAST,2.88,lambda t:700+5200*np.minimum(1,t/.5)*np.exp(-np.maximum(0,t-.5)*1.1),.115,.02,.62)
t=T(2.7); g=np.minimum(1,t/.16); f=note(76)*2**(5/12*(g*g*(3-2*g)))*2**(.16/12*np.sin(2*np.pi*5.4*t)*np.clip((t-.5)*2,0,1)); put(fat(f,t,1400+2600*np.exp(-t*1.3),6)*np.minimum(1,t*40)*np.exp(-t*1.05),LAST,.2,0,.7)
t=T(2.8); put(np.sin(2*np.pi*55*t)*np.minimum(1,t*50)*np.exp(-t*1.0),LAST,.3,0,0)
for i in range(1,9): bass(33 if i%4!=3 else 45,LAST+i*E,1500*.86**i,.3*.84**i)
for i in range(2,18): arp([81,85,88,93,97,93,88,85][i%8],LAST+i*E/2,4200*.9**i,.1*.9**i,[-.7,.7][i%2])
kick(LAST+4*E,.5); snare(LAST+4*E,.2,.18)

out=dry+B*duck
# chorus on the synths, an eighth-and-a-half echo, a bright hall
i=np.arange(N)
for ch,ph in ((0,0),(1,np.pi/2)): pos=np.clip(i-R*(.011+.0035*np.sin(2*np.pi*.7*i/R+ph)),0,N-1); out[ch]+=.35*np.interp(pos,i,B[ch]*duck)
echo=np.zeros((2,N)); src=B*duck*.22
for k in range(1,5): d=int(1.5*E*k*R); src2=src if k%2 else src[::-1]; echo[:,d:]+=src2[:,:-d]*.55**(k-1)
n=int(1.6*R); t=np.arange(n)/R; L=N+n
hall=[np.fft.irfft(np.fft.rfft(wet[c],L)*np.fft.rfft(band(n,350,6500)*np.exp(-t*3.6),L),L)[:N] for c in (0,1)]; hall=np.array(hall); hall*=.3*np.sqrt((out**2).mean()/(hall**2).mean())
out=out+echo+hall; tt=np.arange(N)/R
out=np.tanh(out*(1.15/np.percentile(np.abs(out),99.7))); out*=np.clip((D-tt)/.8,0,1)*.89/np.abs(out).max()
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((out.T*32767).astype('<i2').tobytes())
