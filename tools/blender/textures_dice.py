# The Dice fleet's own textures: python3 textures_dice.py <folder> [size]. textures.py must have filled a folder first (its works, lamps and embers stay);
# this one writes hull (clean ivory plates with fine engraved lines), gold (old brass, the rolled edges) and paint (the Shifter's violet) over it.
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'textures.py')).read();exec(src[:src.index('# ---- hull')])
big=noise(2,14,1.1);mid=noise(10,90,1.0);fine=noise(80,700,.7);run=noise(3,500,.9,sx=1,sy=14)
def plates(n,lo,gap):                                        # big plates, thin lines, a few marks
    tone=np.zeros((S,S));H=np.zeros((S,S));seam=np.zeros((S,S))
    for x,y,w,h in cut(int(n*q*q),int(lo*q)):
        t=R.normal(0,.016);tone[y:y+h,x:x+w]=t*1.6;H[y:y+h,x:x+w]=R.uniform(0,.8);g=max(1,int(gap*q))
        for s in (np.s_[y:y+g,x:x+w],np.s_[y:y+h,x:x+g]): seam[s]=1;H[s]-=3
        if R.random()<.35:                                   # a hatch, engraved
            a,b=int(w*R.uniform(.2,.35)),int(h*R.uniform(.25,.38));g2=max(1,int(2*q))
            for s in (np.s_[y+b:y+b+g2,x+a:x+w-a],np.s_[y+h-b-g2:y+h-b,x+a:x+w-a],np.s_[y+b:y+h-b,x+a:x+a+g2],np.s_[y+b:y+h-b,x+w-a-g2:x+w-a]): seam[s]=.75;H[s]-=2
        if R.random()<.5:                                    # short dashes and small dark slots
            for _ in range(int(R.integers(1,4))): a,b=int(R.uniform(.1,.8)*w),int(R.uniform(.1,.85)*h);l=int(R.integers(16,46)*q);s=np.s_[y+b:y+b+max(2,int(5*q)),x+a:min(x+a+l,x+w-6)];seam[s]=.85;H[s]-=3
    return tone,H,seam
tone,H,seam=plates(300000,120,4)
near=np.clip(sum(np.roll(seam,(i,j),(0,1)) for i in range(-4,12,2) for j in (-3,0,3))/9,0,1)
dirt=np.clip(step(big*.5+mid*.45+run*.55,.9,2.8)*.5+near*step(mid+run*.6,-.4,1.6)*.4,0,1);scr=step(noise(60,900,.4,sx=9,sy=1),2.7,3.5)*.4
b=np.ones((S,S,3))*np.array([.83,.815,.785])*(1+tone+fine*.006+mid*.010)[...,None];b=lerp(b,np.array([.56,.52,.46]),dirt*.55);b=lerp(b,np.array([.93,.92,.90]),scr*.5);b=lerp(b,np.array([.20,.185,.17]),seam*.9)
save('hull',b);save('hull-n',normal(H+fine*.12+mid*.2,.6/q));orm('hull-r',np.clip(.44+dirt*.3+fine*.015,.2,1),np.full((S,S),.04))
v=np.ones((S,S,3))*np.array([.35,.095,.40])*(1+tone*3+mid*.05+big*.05)[...,None];v=lerp(v,np.array([.15,.045,.17]),dirt*.7);v=lerp(v,np.array([.08,.03,.12]),seam*.85);v=lerp(v,np.array([.55,.40,.66]),scr*.4)
save('paint',v);save('paint-n',normal(H+fine*.15+mid*.4,.7/q));orm('paint-r',np.clip(.38+dirt*.3,.2,1),np.full((S,S),.25))
k=np.clip(step(mid*.6+run*.5+big*.3,.5,2.1)*.75,0,1);g=np.ones((S,S,3))*np.array([.56,.455,.30])*(1+mid*.05+fine*.02)[...,None];g=lerp(g,np.array([.27,.20,.125]),k);g=lerp(g,np.array([.82,.70,.48]),scr*.7)
save('gold',g);save('gold-n',normal(fine*.3+mid*.5-k,.6/q));orm('gold-r',np.clip(.40+k*.35+fine*.02,.2,1),np.clip(.80-k*.35,0,1))
m=np.ones((S,S,3))*np.array([.80,.82,.85])*(1+mid*.012+tone*.6)[...,None];m=lerp(m,np.array([.35,.36,.40]),seam*.5);save('silver',m);save('silver-n',normal(H*.4+fine*.05,.4/q));orm('silver-r',np.clip(.16+dirt*.25+fine*.01,.08,1),np.full((S,S),.95))   # the Piercer's spike
