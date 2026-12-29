# The sound of our films, media/films/<film>.mp3 (docs/opening-film.md, "The sound"): voices, blows, alarms, whales and music for exactly the
# film's cut. Again after every change of a shot list; then listen, or ask Phex to.
#   PW_MODULES=<folder>/node_modules node tools/film/film.mjs info <opening|battle|pirates> cut.json      where its shots, blows and voices are
#   python3 tools/film/score.py <opening|battle|pirates> cut.json <out.mp3>                               needs numpy and ffmpeg
# It prints how loud each four seconds are: calm scenes stand about 10 dB below the battle. raid.json: the sparks after the raid.
import json,os,subprocess,sys,numpy as np
if len(sys.argv)!=4:sys.exit('See the top of this file.')
film,INFO,OUT=sys.argv[1:];HERE=os.path.dirname(os.path.abspath(__file__))+'/';P=HERE+'../../'
SR=48000;d=json.load(open(INFO));N=int((d['secs']+.05)*SR);B=2/3;rng=np.random.default_rng(4)
mix=np.zeros((N,2));rev=np.zeros((N,2))
def add(x,t,g=1,pan=0,wet=.25):
    i=int(t*SR); 
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];l,r=np.cos((pan+1)*np.pi/4)*1.41,np.sin((pan+1)*np.pi/4)*1.41
    for k,p in((0,l),(1,r)):mix[i:i+len(x),k]+=x*g*p;rev[i:i+len(x),k]+=x*g*p*wet
T=lambda s:np.arange(int(s*SR))/SR
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/(1+(f/hi)**4)**.5*(f**2/(f**2+lo**2+1e-9));return np.fft.irfft(F,len(x))
def saw(f,s,n=5,det=.006):
    t=T(s);return sum(2*((t*f*(1+det*(k-(n-1)/2))+rng.random())%1)-1 for k in range(n))/n
def env(x,a,r):
    n=len(x);e=np.minimum(1,np.arange(n)/max(1,a*SR))*np.minimum(1,np.arange(n)[::-1]/max(1,r*SR));return x*e
def boom(p=1,s=2.6):
    t=T(s);f=38+70*np.exp(-t*16);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.0);c=band(rng.standard_normal(len(t)),60,900)*np.exp(-t*14);return np.tanh((x*1.4+c*.9)*p)
def braam(f,s=2.6):
    x=saw(f,s)+.7*saw(f*2,s)+.4*saw(f*3,s);return np.tanh(env(band(x,35,1100),.05,s*.75)*1.8)*.5
def drum(p=1,f0=62):
    t=T(.5);return np.tanh(np.sin(2*np.pi*np.cumsum(f0+60*np.exp(-t*38))/SR)*np.exp(-t*8)*1.6*p+band(rng.standard_normal(len(t)),200,2400)*np.exp(-t*30)*.4*p)
def tick():
    t=T(.12);return band(rng.standard_normal(len(t)),4000,12000)*np.exp(-t*55)
def riser(s):
    t=T(s);k=t/s;x=band(rng.standard_normal(len(t)),700,9000)*k**2.4*.5;y=np.sin(2*np.pi*np.cumsum(110*2**(k*2))/SR)*k**2*.22+np.sin(2*np.pi*np.cumsum(111.5*2**(k*2))/SR)*k**2*.22;return x+y
def note(f,s=4.5):
    t=T(s);return sum(np.sin(2*np.pi*f*h*t*(1+.0004*h*h))*np.exp(-t*(.9+.8*h))/h**1.3 for h in range(1,7))*.5
def drone(a,b,g,f=36.71,hi=260):
    s=b-a;x=band(saw(f,s,7)+.6*saw(f*1.5,s,5)+.5*saw(f*2,s,5),28,hi)+band(rng.standard_normal(len(T(s))),80,420)*.25;k=1+.25*np.sin(T(s)*.9);add(env(x*k,1.6,1.2),a,g,-.2);add(env(np.roll(x*k,700),1.6,1.2),a,g*.8,.3)
S=[(s['from'],{**s,'id':'fight' if s.get('id')=='bout' else s.get('id')}) for s in d['shots']]   # bout: the fight with its own moves
def load(f):
    v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',P+f,'-f','f32le','-ar','48000','-ac','1','-'],capture_output=True).stdout,np.float32); return v/np.abs(v).max()
C={}
def fx(n,t,g=.4,pan=0,wet=.25):
    if n not in C:C[n]=load(f'media/sounds/{n}.mp3')
    add(C[n],t,g,pan,wet)
D2=73.42
def bass(f,s=B/4*.95,hi=900):
    t=T(s);x=saw(f,s,3,.004);F=band(x,40,hi);return np.tanh(env(F,.004,.05)*1.6)*.5
def arp(a,b,roots,g0,g1,hi0=300,hi1=1800):   # sixteenths, ours: a synthwave bass that opens up
    n=int(round((b-a)/(B/4)))
    for i in range(n):
        k=i/n;bar=int(i/16)%len(roots);f=roots[bar]*(1,1,2,1,1,2,1,1.5)[i%8];add(bass(f,hi=hi0+(hi1-hi0)*k*k),a+i*B/4,g0+(g1-g0)*k,(-.25,.25)[i%2],.12)
def pad(fs,a,b,g,hi=1500):
    s=b-a
    for j,f in enumerate(fs):add(env(band(saw(f,s,5,.005),90,hi),min(1.5,s*.3),min(1.6,s*.35)),a,g,(-.5,.5,0,.3)[j%4],.6)
def kick4(a,b,g):
    n=int(round((b-a)/B))
    for i in range(n):add(drum(1,50),a+i*B,g)
def clap(a,b,g):
    n=int(round((b-a)/B))
    for i in range(1,n,2):
        t=T(.25);add(band(rng.standard_normal(len(t)),900,6000)*np.exp(-t*22),a+i*B,g,0,.5)
def lead(notes,a,g,step=B,s=1.6):
    for i,f in enumerate(notes):
        if f:add(env(band(saw(f,s,3,.004),200,2600),.02,s*.8),a+i*step,g,.15*(-1)**i,.7)
def siren(a,b,g,low=440,high=587.3):  # the station's alarm: two tones, one on every beat, a little rough
    n=int((b-a)/B)
    for i in range(n):
        t=T(B*.92);f=(high,low)[i%2];x=np.tanh(2.2*(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*2.01*t)));add(env(band(x,250,3000),.012,.09),a+i*B,g,(-.3,.3)[i%2],.7)
at=lambda k:next(f for f,s in S if s.get('id')==k)
def whale(t,g=.2,f0=150,up=1.5,dur=3.4,pan=0):   # a whale's call: slow glide, soft harmonics, far away in a big room
    n=T(dur);k=n/dur;f=f0*(1+(up-1)*np.sin(np.pi*k**.7)**2)*(1+.012*np.sin(2*np.pi*5.2*n)*k);ph=2*np.pi*np.cumsum(f)/SR
    x=np.sin(ph)+.42*np.sin(2*ph+.3)+.16*np.sin(3*ph)+.06*np.sin(4.02*ph);e=np.sin(np.pi*np.minimum(1,k*1.02))**1.2;add(x*e,t,g*.45,pan,1.6)
def radio(v):   # a voice from far away: narrow, a little torn, noise under it, a click before and after
    x=np.tanh(3.2*band(v,420,3000));n=band(rng.standard_normal(len(v)),900,3800)*.035;x=x/np.abs(x).max()*.6+n;c=int(.05*SR);x[:c]+=band(rng.standard_normal(c),1200,5000)*.25;x[-c:]+=band(rng.standard_normal(c),1200,5000)*.25;return x.astype(np.float32)
if film=='pirates':
    i={k:v for k,v in enumerate(f for f,_ in S)}; END_=d['secs']
    pad((146.83,220,293.66),.2,6.9,.10);pad((174.61,220,261.63),6.5,12.2,.10);drone(.4,12,.16)
    for k,f in enumerate((587.33,440,523.25,349.23)):add(note(f),1.33+k*B*2,.10,-.3+.2*k,.8)
    for k in range(13):add(band(rng.standard_normal(int(.07*SR)),180,1200)*np.exp(-T(.07)*60),6.9+k*.42,.10,.1,.4)
    a=i[2];s=2.67;n=rng.standard_normal(len(T(s)));add(env(band(n,900,8000)*(.5+.5*np.abs(np.interp(T(s),np.arange(0,s+.05,.03),rng.random(len(np.arange(0,s+.05,.03)))))),.05,.2),a,.17,.2,.35);drone(a,i[3]+.2,.3)
    add(riser(1.2),i[3]-.6,.35);add(boom(1.5,3.4),i[3]+.65,.95,0,.5);fx('boom-2',i[3]+.65,.35)
    b0=i[3]+B*1.5
    siren(b0,i[6],.17);siren(i[6],i[11],.045);siren(i[12],i[13],.06);siren(i[17],i[18],.12)
    arp(i[4],i[6],(D2/2,D2/2),.22,.32);kick4(i[4],i[6],.42);clap(i[4],i[6],.16)
    kick4(i[6],i[11],.30);arp(i[6],i[11],(D2/2,D2/2,58.27,65.41),.13,.2,220,420)
    pad((146.83,174.61,220),i[6],i[11],.05,900);drone(i[11],i[12],.26);kick4(i[11],i[12],.18)
    arp(i[12],i[24],(D2/2,D2/2,58.27,65.41),.26,.40,500,2600);kick4(i[12],i[24]+B,.5);clap(i[12],i[24],.22)
    for k in range(int((i[24]-i[12])/(B/4))):add(tick(),i[12]+k*B/4,.05+.0008*k,.4*(-1)**k)
    lead((293.66,0,349.23,329.63,293.66,0,440,392,349.23,0,466.16,440,392,349.23,329.63,0),i[12]+B*2,.13)
    add(riser(4),i[24]-3.9,.35)
    for f,s in S:
        if s.get('id')=='fight' and s['beats']!=4:
            for h in d['hits']:
                u=(h['t']-s['at'])/s['rate']
                if 0<=u<s['secs'] and (h['kind']!='land' or s['beats']>=4):
                    big=s['beats']==5;add(boom(1.5,2.2) if big else boom(1.2,.5),f+u,.8 if big else .5,0,.6 if big else .3);fx('hit',f+u,.25)
        if s.get('id')=='chase':fx('laser-2',f+.05,.25,-.4);fx('boom-1',f+(.7 if s['beats']==2 else .1),.35,.3,.4)
    # the power goes: the hum slides down, the alarm runs out of breath
    a=i[25];t=T(5.5);add(env(np.sin(2*np.pi*np.cumsum(90*np.exp(-t*.35)+22)/SR)+.4*np.sin(2*np.pi*np.cumsum(180*np.exp(-t*.35)+44)/SR),.3,2),a,.3)
    fx('charge',a,.2,0,.5);pad((146.83,233.08,293.66),a,i[27]+.5,.11,1100)
    for k in range(9):f=(587.3,440)[k%2]*(1-.035*k);x=np.tanh(2*np.sin(2*np.pi*f*T(.55)*(1-.02*T(.55))));add(env(band(x,250,2400),.02,.2),a+k*B*1.04,.10*(1-k/11),.2,.9)
    kick4(a,i[27],.22)
    # after the raid: warm, tired, and then on its feet again
    a=i[27];pad((116.54,174.61,293.66),a,a+4.6,.13);pad((130.81,196,329.63),a+4,a+9,.13);pad((146.83,220,349.23,440),i[28]-.3,END_,.17,2000);drone(a,END_,.14)
    for k,f in enumerate((293.66,349.23,440,392,349.23,293.66)):add(note(f,4),a+.7+k*B*2,.14,-.2+.1*k,.8)
    w=json.load(open(HERE+'raid.json'))
    for x in w:
        for q in range(3):add(band(rng.standard_normal(int(.06*SR)),2500,10000)*np.exp(-T(.06)*60),a+x['t']+q*.05*rng.random()*2,.16*x['power'],(.6,-.2,-.6,.3)[x['n']],.4)
        if x['power']>1.1:fx('zap',a+x['t'],.10,(.6,-.2,-.6,.3)[x['n']],.4)
    for k in range(int(18/.8)):  # a lamp that tries again: its hum
        s=.12+.3*rng.random();add(env(np.sign(np.sin(2*np.pi*100*T(s)))*.5,.004,.02),a+k*.8+rng.random()*.4,.022,-.7,.3)
    arp(i[28]+B*2,END_-1.3,(D2/2,58.27),.08,.26,250,1500);kick4(i[28]+B*2,END_-1.3,.3);add(boom(1.3,3.5),i[28]+B*4,.6,0,.6);lead((293.66,349.23,440,587.33),i[28]+B*4,.13,B*1.5,2.4)
    tail=END_
elif film=='opening':
    i=[f for f,_ in S]; ids=[s.get('id') or ('screen' if s.get('screen') else 'logo' if s.get('logo') else 'black') for _,s in S]; END_=d['secs']
    def st(id,n=0): return [f for f,x in zip(i,ids) if x==id][n]
    def after(t): return min(x for x in i+[END_] if x>t+1e-6)
    # ---- the calm: whales over a slow warm chord
    a,b=st('whales'),st('quiet');add(boom(.7,4),a+.1,.25,0,.8)
    pad((73.42,146.83,220),0.2,b+1,.10,700);pad((293.66,349.23),a+3,b+1.5,.05,1400)
    whale(a+1.4,.26,130,1.6,3.8,-.4);whale(a+5.6,.2,195,1.35,2.8,.3);whale(a+7.4,.16,330,1.5,1.7,.5)
    c=st('orbs');pad((58.27,116.54,174.61,293.66),b,c+1,.11,1100);d0=st('fleet');pad((65.41,130.81,196,329.63),c,d0+1,.11,1300);w0=st('watch');pad((73.42,146.83,220,349.23),d0,w0+1,.12,1500);pad((87.31,174.61,220,261.63),w0,st('arrive')+.2,.09,1000)
    whale(b+1.5,.12,150,1.4,3.2,.5)
    mel=(587.33,440,523.25,349.23,440,392,466.16,293.66)
    for k,f in enumerate(mel):add(note(f,5),b+.6+k*B*2.5,.11,-.35+.1*k,1)
    for k,f in enumerate((440,587.33,659.25,523.25)):add(note(f,5),d0+.6+k*B*2.5,.11,-.2+.14*k,1)
    fx('engine',d0+.4,.05,-.2);arp(d0+B*4,w0,(D2/2,),.03,.10,200,480)
    for k in range(13):add(band(rng.standard_normal(int(.07*SR)),180,1200)*np.exp(-T(.07)*60),w0+.2+k*.42,.10,.1,.4)
    # ---- the enemy
    a=st('arrive');b=st('bridge');drone(a-.6,b,.42,hi=420);add(riser(1.2),a-1.1,.2)
    for k in range(14):fx('jump',a+.25+k*.19,.10+.008*k,rng.random()*1.6-.8,.5)
    for t in(2.0,2.35,2.7):add(boom(1.3,2.4),a+t,.6,0,.5)
    siren(a+B*4,b,.16);siren(b,st('line'),.03);drone(b,st('line'),.18);pad((146.83,174.61,233.08),b,st('line')+.4,.08,900)
    for k in range(8):add(drum(.8,46),b+k*B,.16+.02*k)
    a=st('line');b=st('clash');drone(a,b,.10,hi=140);n7=7
    for k in range(n7):add(drum(.8,46),a+k*B,.28+.04*k);add(drum(.6,44),a+k*B+.2,.18)
    add(riser(2.4),b-2.4,.4)
    R4=(D2/2,D2/2,58.27,65.41);dk=st('deck');k0=st('kraken');b2=st('bridge',1);k1=k0+2.6;ld=st('land');kn=st('knock')
    arp(b,b2,R4,.28,.36,600,2000);kick4(b,b2,.5);clap(b,b2,.22)
    lead((293.66,0,349.23,440,392,0,349.23,329.63,293.66,0,466.16,440,392,0,349.23),b,.14)
    # the call: the drums stop, the kraken roars, the hull groans; the wing comes to help; the cruiser breaks
    def roar(t0,g=.42,f=41,l=2.6):
        t=T(l);x=band(saw(f,l,7,.02)*(1+.6*np.sin(2*np.pi*17*t)),40,700);add(env(x,.3,1.6),t0,g,0,.8)
    add(boom(1.3,2.6),b2,.4,0,.5);add(boom(1.3,2.6),k0,.6,0,.5);roar(k0+.1);roar(k0+3.3,.34,36);drone(k0,ld,.24,hi=300);pad((146.83,174.61,207.65),k0,k1,.08,900)
    def groan(t0,l,g,f0,f1):   # metal that bends
        t=T(l);f=f0+(f1-f0)*(t/l)**2;x=np.sign(np.sin(2*np.pi*np.cumsum(f*(1+.05*np.sin(2*np.pi*3.1*t)))/SR))*np.abs(np.sin(2*np.pi*np.cumsum(f*.503)/SR));add(env(band(x,90,1600),.2,.3),t0,g,.1,.9)
    groan(k0+.8,2.4,.10,70,96);groan(k1+.6,2.4,.20,74,150);groan(k0+6.2,2.4,.09,120,60)
    for k in range(5):add(drum(.8,46),b2+k*B,.26+.03*k);add(drum(.6,44),b2+k*B+B/2,.16)
    arp(b2,ld,R4,.16,.26,350,900);kick4(b2,k0+5.6,.32);add(riser(2.0),k0+3.6,.4);fx('jump',k0+3.7,.14,-.7,.5);fx('engine',k0+3.6,.2,-.5)
    rp=k0+5.6;add(boom(1.7,3.8),rp,1.0,0,.6);fx('big',rp,.6,0,.5);fx('boom-2',rp+.18,.45,-.4,.5);fx('boom-3',rp+.3,.45,.4,.5);add(env(band(rng.standard_normal(int(1.6*SR)),700,6000),.005,1.5),rp,.22,0,.6);roar(rp+.7,.5,38,3)
    for u,p in((.75,-.6),(1.2,.6),(1.9,-.7)):fx('boom-1',rp+u,.3,p,.5)
    for q in range(14):fx(('laser-1','laser-2','laser-3','cannon')[q%4],k0+4.1+q*.24,.11,-.6+.08*q,.3)
    # ---- the raiders land
    fx('engine',ld,.4,.3,.3);add(riser(1.6),ld,.3);add(boom(1.5,2.6),ld+1.6,.8,.2,.4);fx('boom-2',ld+1.6,.4,.3,.4);add(boom(1.1,1.8),ld+3.1,.4,-.5,.5)
    arp(ld,kn,(D2/2,58.27),.2,.26,350,900);kick4(ld+1.6,kn,.42);clap(ld+B*4,kn,.16);siren(ld,kn,.035)
    for k in range(18):add(drum(.25,90),ld+2.7+k*.15,.10+.004*k,.5-.05*k)
    # the monsters: more of them
    sw=st('swarm');roar(sw+.1,.38,47,2.2);roar(sw+2.6,.3,58,1.8)
    for k in range(3):add(env(band(rng.standard_normal(int(.5*SR)),1500,7000),.05,.4),sw+1.1+k*.35,.13,.5-.5*k,.5)
    # ---- in the corridor, as in the short
    s_=S[ids.index('knock')][1]['secs'];n=rng.standard_normal(int(s_*SR));xs=np.arange(0,s_+.05,.03);add(env(band(n,900,8000)*(.5+.5*np.abs(np.interp(T(s_)[:len(n)],xs,rng.random(len(xs))))),.05,.2),kn,.16,.2,.35);drone(kn,kn+s_+.2,.3)
    wl=st('knock',1);add(riser(1.2),wl-.6,.35);add(boom(1.5,3.4),wl+.65,.95,0,.5);fx('boom-2',wl+.65,.35)
    sc=st('screen');com=st('knock',2);fi=st('fight');gl=[f for f,s in S if s.get('id')=='grimm' and s.get('lines')][0]
    siren(wl+B*1.5,com,.17);siren(com,gl,.045);siren(fi,fi+4*B,.06);siren(st('screen',1),after(st('screen',1)),.12)
    arp(sc,com,(D2/2,D2/2),.22,.32);kick4(sc,com,.42);clap(sc,com,.16);kick4(com,gl,.30);arp(com,gl,(D2/2,D2/2,58.27,65.41),.13,.2,220,420);pad((146.83,174.61,220),com,gl,.05,900);drone(gl,fi,.26);kick4(gl,fi,.18)
    co=st('core');lb=[f for f,s in S if s.get('id')=='fight' and s['beats']==5][0]
    arp(fi,lb,R4,.26,.42,500,3000);kick4(fi,lb+B,.5);clap(fi,lb,.23)
    for k in range(int((lb-fi)/(B/4))):add(tick(),fi+k*B/4,.05+.0006*k,.4*(-1)**k)
    lead((293.66,0,349.23,329.63,293.66,0,440,392,349.23,0,466.16,440,392,349.23,329.63,0,293.66,0,349.23,440,587.33,0,523.25,440,466.16,440,392,349.23),fi+B*2,.13)
    add(riser(5),lb-4.9,.4)
    # ---- what lands, inside and outside
    rs=np.random.default_rng(2);BG=[f for f,s in S if s.get('id')=='clash' and s['beats']==8][0]
    for f,s in S:
        if s.get('id')=='fight' and s['beats']!=4:
            for h in d['hits']:
                u=(h['t']-s['at'])/s['rate']
                if 0<=u<s['secs'] and (h['kind']!='land' or s['beats']>=4):big=s['beats']==5;add(boom(1.5,2.2) if big else boom(1.2,.5),f+u,.8 if big else .5,0,.6 if big else .3);fx('hit',f+u,.25)
        if s.get('id') in('clash','swarm') and f<BG:
            fx(('boom-1','boom-2','boom-3','big')[int(rs.integers(4))],f+.05,.42,rs.random()-.5,.35)
            for q in range(int(s['beats']*3)):fx(('laser-1','laser-2','laser-3','cannon','beam')[int(rs.integers(5))],f+rs.random()*s['secs'],.12,rs.random()*1.6-.8,.25)
    for h in d.get('deck',[]):
        u=h['t']-S[ids.index('deck')][1]['at']
        if 0<=u<S[ids.index('deck')][1]['secs']:add(boom(1.3 if (h['power'] or 1)>1.5 else 1.1,.8),dk+u,.6 if (h['power'] or 1)>1.5 else .28,.1,.4);fx('hit',dk+u,.25)
    # ---- the core goes, the power goes, the mothership goes
    t=T(6.5);add(env(np.sin(2*np.pi*np.cumsum(90*np.exp(-t*.35)+22)/SR)+.4*np.sin(2*np.pi*np.cumsum(180*np.exp(-t*.35)+44)/SR),.3,2),co,.3);fx('charge',co,.2,0,.5);pad((146.83,233.08,293.66),co,BG+.3,.11,1100);kick4(co,BG,.22)
    for k in range(9):f=(587.3,440)[k%2]*(1-.035*k);x=np.tanh(2*np.sin(2*np.pi*f*T(.55)*(1-.02*T(.55))));add(env(band(x,250,2400),.02,.2),co+k*B*1.04,.10*(1-k/11),.2,.9)
    add(riser(2.6),BG-1.6,.35);H_=BG+.7/.55;ra=st('raid');pad((116.54,174.61,293.66),BG,ra+.5,.13)
    for k in range(8):fx('boom-3',H_-1.2+k*.15,.2,rs.random()-.5,.4)
    add(boom(1.6,4),H_,1.0,0,.6);fx('big',H_,.6,0,.6);fx('boom-2',H_+.6,.4,-.4,.6);fx('boom-3',H_+1.05,.4,.4,.6)
    # ---- after the raid, they leave, alone
    lv=st('leave');sg=st('song');lo=st('logo')
    pad((116.54,174.61,293.66),ra,ra+4.8,.13);pad((130.81,196,329.63),ra+4.2,lv+.5,.13)
    for k,f in enumerate((293.66,349.23,440,392,349.23,293.66)):add(note(f,4),ra+.7+k*B*2,.14,-.2+.1*k,.8)
    for x in json.load(open(HERE+'raid.json')):
        if x['t']>S[ids.index('raid')][1]['secs']:continue
        for q in range(3):add(band(rng.standard_normal(int(.06*SR)),2500,10000)*np.exp(-T(.06)*60),ra+x['t']+q*.1*rng.random(),.16*x['power'],(.6,-.2,-.6,.3)[x['n']],.4)
        if x['power']>1.1:fx('zap',ra+x['t'],.10,(.6,-.2,-.6,.3)[x['n']],.4)
    drone(lv,lv+7,.14,hi=160)
    for k in range(22):fx('jump',lv+1.5+k*.145,.15-.003*k,rng.random()*1.2-.2,.7)
    for k in range(3):add(boom(1.2,2.4),lv+4.66+k*.05,.34-.06*k,.3,.8)
    for k,f in enumerate((587.33,440,349.23)):add(note(f,5),lv+2+k*B*3,.13,-.2+.2*k,1)
    # ---- the whales come back: it opens up slowly
    pad((73.42,146.83,220),sg,sg+5.4,.10,800);pad((58.27,116.54,174.61,293.66),sg+4.6,sg+9,.13,1300);pad((87.31,174.61,261.63,349.23),sg+8.2,sg+12.8,.16,2000);pad((65.41,130.81,196,329.63,392),sg+12.2,lo+.6,.17,2400)
    whale(sg+1.6,.26,120,1.6,3.8,-.6);whale(sg+4.6,.22,98,1.5,4.2,-.3);whale(sg+6.3,.17,340,1.5,1.6,.2);whale(sg+10.4,.22,130,1.7,3.8,-.4);whale(sg+12.6,.15,360,1.45,1.6,.4);whale(sg+14,.17,196,1.4,2.6,0)
    add(boom(1,3),sg+8.2,.4,0,.6);fx('engine',sg+8.2,.28,0,.5)
    for k,f in enumerate((293.66,440,349.23,587.33,523.25,440,659.25,587.33,783.99,880)):add(note(f,5),sg+3+k*B*2,.12,-.35+.08*k,1)
    arp(sg+8.2+B,lo,(87.31/2*1.0,65.41/2),.04,.20,220,1300);kick4(sg+8.2+B*3,lo,.22)
    add(riser(2.2),lo-1.6,.25);add(boom(1.5,4),lo+.45,.9,0,.6);pad((73.42,146.83,220,293.66,369.99),lo+.3,END_,.17,2400);lead((440,587.33,739.99),lo+.45,.14,B*.5,3);whale(lo+2.4,.13,130,1.5,3.2,.3)
    for k,f in enumerate((587.33,739.99,880,1174.66)):add(note(f,4),lo+1.6+k*B/2,.08,-.4+.25*k,.9)
elif film=='battle':
    i=[f for f,_ in S];END_=d['secs'];BIG=i[19]+.5/.55
    pad((146.83,220,293.66),.1,7,.12);pad((174.61,261.63,349.23),6.4,12.3,.12);drone(.2,12,.16)
    for k,f in enumerate((587.33,440,523.25,349.23,440,293.66)):add(note(f),1+k*B*2,.10,-.3+.12*k,.8)
    arp(i[1],i[3],(D2/2,D2/2),.10,.2,220,600);n=rng.standard_normal(int(4*SR));add(env(band(n,60,500),1,2),0,.2)
    drone(i[3],i[4],.42,hi=420)
    for k in range(14):fx('jump',i[3]+.25+k*.19,.10+.008*k,rng.random()*1.6-.8,.5)
    for t in(2.0,2.35,2.7):add(boom(1.3,2.4),i[3]+t,.6,0,.5)
    siren(i[3]+B*4,i[4],.17)
    drone(i[4],i[5],.10,hi=140)
    for k in range(5):add(drum(.8,46),i[4]+k*B,.3+.05*k);add(drum(.6,44),i[4]+k*B+.2,.2)
    add(riser(2.4),i[5]-2.4,.4)
    arp(i[5],i[19],(D2/2,D2/2,58.27,65.41),.30,.42,600,3000);kick4(i[5],i[19],.52);clap(i[5],i[19],.24)
    for k in range(int((i[19]-i[5])/(B/4))):add(tick(),i[5]+k*B/4,.05+.001*k,.4*(-1)**k)
    lead((293.66,0,349.23,440,392,0,349.23,329.63,293.66,0,466.16,440,587.33,0,523.25,440),i[5],.15)
    rs=np.random.default_rng(2)
    for f,s in S:
        if s.get('id')=='clash' and f<i[19]:
            fx(('boom-1','boom-2','boom-3','big')[int(rs.integers(4))],f+.05,.42,rs.random()-.5,.35)
            for q in range(int(s['beats']*4)):fx(('laser-1','laser-2','laser-3','cannon','beam')[int(rs.integers(5))],f+rs.random()*s['secs'],.13,rs.random()*1.6-.8,.25)
    add(riser(3.2),i[19]-2.6,.4);pad((116.54,174.61,293.66),i[19],i[20]+.3,.12)
    for k in range(8):fx('boom-3',BIG-1.3+k*.16,.2,rs.random()-.5,.4) if BIG-1.3+k*.16>i[19]-.6 else None
    add(boom(1.6,4),BIG,1.0,0,.6);fx('big',BIG,.6,0,.6);fx('boom-2',BIG+.6,.4,-.4,.6);fx('boom-3',BIG+1.05,.4,.4,.6)
    a=i[20];pad((146.83,220),a,a+4.6,.06,700);drone(a,a+4.5,.10,hi=140)
    for k,f in enumerate((587.33,440,349.23)):add(note(f,5),a+.5+k*B*2,.15,-.2+.2*k,1)
    for t in(2.7,3.2,3.45,3.9):fx('engine',a+t,.06);add(band(rng.standard_normal(int(.06*SR)),1500,7000)*np.exp(-T(.06)*50),a+t,.1)
    w=a+4.4;add(boom(1.2,3),w,.7,0,.5);fx('engine',w,.4,0,.3);fx('charge',w-.5,.2);pad((146.83,220,293.66,440),w,i[21]+.6,.17,2200);arp(w,i[21],(D2/2,D2/2),.12,.4,300,2600);kick4(w+B,i[21],.4);add(riser(2.4),i[21]-1.8,.35)
    lead((293.66,349.23,440,587.33,0,698.46),w+B,.14,B,1.8);fx('jump',i[21]-.2,.35)
    a=i[22];add(boom(1.5,4),a+.45,.9,0,.6);pad((146.83,220,293.66,369.99),a+.3,END_,.17,2400);lead((440,587.33,739.99),a+.45,.15,B*.5,3);drone(a,END_,.15)
    for k,f in enumerate((587.33,739.99,880,1174.66)):add(note(f,4),a+1.6+k*B/2,.08,-.4+.25*k,.9)
else:sys.exit('no such film')
# room: exponential noise
L=int(2.4*SR);out=mix.copy();n=1<<int(np.ceil(np.log2(N+L)))
for c in(0,1):
    ir=band(rng.standard_normal(L),150,5000)*np.exp(-np.arange(L)/SR*2.6);ir/=np.sqrt((ir**2).sum());out[:,c]+=.55*np.fft.irfft(np.fft.rfft(rev[:,c],n)*np.fft.rfft(ir,n),n)[:N]
out=out/np.abs(out).max()*1.9;out=np.tanh(out)*.8
for f,s in S:
    for a,who,text,*far in s.get('lines') or []:
        dur,url=d['voices'][text][:2];v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',P+url,'-f','f32le','-ar','48000','-ac','1','-'],capture_output=True).stdout,np.float32);v=v/np.abs(v).max()*.75;v=radio(v) if far else v;i=int((f+a)*SR)
        duck=np.ones(N);duck[i:i+len(v)]=.4;k=int(.12*SR);duck=np.convolve(duck,np.ones(k)/k,'same') if False else np.interp(np.arange(N),[0,i-k,i,i+len(v),i+len(v)+2*k,N],[1,1,.42,.42,1,1]);out*=duck[:,None];out[i:i+len(v)]+=v[:,None]
fade=np.interp(np.arange(N)/SR,[0,END_-1.2,END_],[1,1,0]);out*=fade[:,None]
o=(np.clip(out,-1,1)*32767).astype('<i2')
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','160k',OUT],input=o.tobytes(),check=True)
print(film);[print(a,round(20*np.log10(np.sqrt((out[a*SR:(a+4)*SR]**2).mean())+1e-9),1),end=' | ') for a in range(0,int(END_),4)];print()
