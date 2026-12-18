// The Pointella Tower icon: an ember dragon with antlers and whiskers, a D6 leaving its mouth and a
// blue dotted D20 dropped below the jaw (Phex picked "D · Antlers" from the mocks, 2026-12-17).
// Drawn on a canvas; render.js turns it into the app's mipmaps and the pages' icon.
// drawTower(canvas, mode): mode 'disc' = round icon on night (legacy launcher icon, the pages),
// 'fg' = adaptive foreground (transparent, the art in the middle 72 of 108 dp), 'square' = art on night.
const NIGHT='#0a0e1f';
let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const dot=(c,x,y,r,col,a=1)=>{c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.globalAlpha=1};
const P=(c,S,pts)=>{const p=new Path2D();pts.forEach(([x,y],i)=>i?p.lineTo(x*S,y*S):p.moveTo(x*S,y*S));p.closePath();return p};
// fill a shape with dots, brighter to the top left; outline as a dotted rim
// How the dragon's skin is dotted: 'grid' = round dots on a jittered grid with night between them, so the
// head still reads as dots at home-screen size (Phex 2026-12-18: "the dragon head is too less dots", picked D · Fine grid, glowing rim).
let DOTS={mode:'grid',step:.012,r:.005,halo:true};
function dotted(c,S,path,cols,n,rim,dr=.0075){seed=9;const m=c.getTransform(),inside=(x,y)=>c.isPointInPath(path,m.a*x+m.e,m.d*y+m.f);
 const paint=(x,y,r)=>{const L=Math.min(1,Math.max(.25,1.05-x/S*.5-y/S*.6)),k=rnd();dot(c,x,y,r,k<.008?'#ffd166':k<.014?'#ff4fa3':cols(L))};
 if(DOTS.mode=='grid'){const st=S*DOTS.step*(dr<.007?.8:1);for(let y=st/2;y<S;y+=st*.866)for(let x=st/2+((y/st/.866|0)%2)*st/2;x<S;x+=st){
   const jx=x+(rnd()-.5)*st*.25,jy=y+(rnd()-.5)*st*.25;if(inside(jx,jy))paint(jx,jy,S*DOTS.r*(dr<.007?.8:1)*(.85+.3*rnd()))}}
 else{const k=DOTS.mul||1;for(let i=0;i<n*k;i++){const x=rnd()*S,y=rnd()*S;if(inside(x,y))paint(x,y,S*dr*(DOTS.rmul||1)*(.7+.6*rnd()))}}
 if(DOTS.halo){seed=13;for(let i=0;i<n*.6;i++){const x=rnd()*S,y=rnd()*S;if(!inside(x,y))continue;let edge=false;const e=S*.02;
   for(const[a,b]of[[e,0],[-e,0],[0,e],[0,-e]])if(!inside(x+a,y+b))edge=true;if(edge)dot(c,x,y,S*.004,rim,.9)}}
 c.save();c.setLineDash([0,S*.02]);c.lineCap='round';c.lineWidth=S*.012;c.strokeStyle=rim;c.shadowColor=rim;c.shadowBlur=S*.02;c.stroke(path);c.restore()}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
// a D20 as seen face on: hexagon, inner triangle, spokes; edges as glowing dots, a number in the middle
function d20(c,x,y,s,ang,edge,fill,num){c.save();c.translate(x,y);c.rotate(ang);
 const H=[...Array(6)].map((_,i)=>[Math.cos(Math.PI/6+i*Math.PI/3)*s/2,Math.sin(Math.PI/6+i*Math.PI/3)*s/2]);
 const T=[[0,-s*.3],[s*.27,s*.17],[-s*.27,s*.17]];
 c.fillStyle=fill;c.beginPath();H.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();
 const seg=[];for(let i=0;i<6;i++)seg.push([H[i],H[(i+1)%6]]);seg.push([T[0],T[1]],[T[1],T[2]],[T[2],T[0]]);
 seg.push([T[0],H[4]],[T[0],H[5]],[T[0],H[3]],[T[1],H[0]],[T[1],H[5]],[T[1],H[1]],[T[2],H[2]],[T[2],H[1]],[T[2],H[3]]);
 c.shadowColor=edge;c.shadowBlur=s*.08;
 for(const[a,b]of seg){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(d/(s*.045)));for(let k=0;k<=n;k++)dot(c,a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,s*.016,edge)}
 c.shadowBlur=0;c.fillStyle=edge;c.font=`${s*.22}px Bungee`;c.textAlign='center';c.textBaseline='middle';c.fillText(num,0,s*.03);c.restore()}
// a D6 in three quarter view: three faces, pips
function d6(c,x,y,s,ang,top,left,right,pip,glowc){c.save();c.translate(x,y);c.rotate(ang);if(glowc){c.shadowColor=glowc;c.shadowBlur=s*.35}
 const h=s*.5,q=s*.29;const T=[[0,-h],[h*.87,-h/2],[0,0],[-h*.87,-h/2]],L=[[-h*.87,-h/2],[0,0],[0,h],[-h*.87,h/2]],R=[[0,0],[h*.87,-h/2],[h*.87,h/2],[0,h]];
 for(const[f,col]of[[T,top],[L,left],[R,right]]){c.fillStyle=col;c.beginPath();f.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill()}
 c.shadowBlur=0;const face=(o,u,v,pts)=>pts.forEach(([a,b])=>{const px=o[0]+u[0]*a+v[0]*b,py=o[1]+u[1]*a+v[1]*b;c.save();c.translate(px,py);c.transform(u[0],u[1],v[0],v[1],0,0);dot(c,0,0,.09,pip);c.restore()});
 const fT=[T[3],[T[0][0]-T[3][0],T[0][1]-T[3][1]],[T[2][0]-T[3][0],T[2][1]-T[3][1]]];
 const fL=[L[0],[L[1][0]-L[0][0],L[1][1]-L[0][1]],[L[3][0]-L[0][0],L[3][1]-L[0][1]]];
 const fR=[R[0],[R[1][0]-R[0][0],R[1][1]-R[0][1]],[R[3][0]-R[0][0],R[3][1]-R[0][1]]];
 const pp={1:[[.5,.5]],3:[[.25,.25],[.5,.5],[.75,.75]],5:[[.25,.25],[.75,.25],[.5,.5],[.25,.75],[.75,.75]],6:[[.27,.25],[.27,.5],[.27,.75],[.73,.25],[.73,.5],[.73,.75]]};
 face(...fT,pp[5]);face(...fL,pp[3]);face(...fR,pp[6]);c.restore()}
// the dragon in profile, facing left, jaws open
const ember=L=>`rgb(${Math.min(255,255*L+40)|0},${110*L|0},${60*L|0})`;
const O={body:ember,horn:L=>`rgb(255,${200*L|0},120)`,rim:'#ffd3a8',inside:'#1a0500',breath:'rgba(255,120,40,.7)',eye:'#7ff0ff'};
// the dragon in profile, facing left, jaws open; S = the art's size, 0..1 coordinates
function dragon(c,S){const o=O;
 const horns=[P(c,S,[[.62,.22],[.70,.06],[.73,.07],[.67,.22]]),P(c,S,[[.68,.12],[.80,.04],[.81,.07],[.70,.15]]),
  P(c,S,[[.74,.24],[.86,.10],[.89,.11],[.79,.26]]),P(c,S,[[.83,.16],[.96,.12],[.96,.15],[.85,.19]])];   // antlers
 const upper=P(c,S,[[.90,.30],[.72,.19],[.56,.21],[.38,.26],[.22,.30],[.13,.35],[.15,.40],[.30,.42],[.54,.46],[.70,.52],[.86,.66],[.95,.62],[.95,.42]]);
 const lower=P(c,S,[[.54,.47],[.36,.56],[.20,.64],[.18,.69],[.30,.69],[.50,.66],[.68,.62],[.82,.70],[.70,.54]]);
 const mouth=P(c,S,[[.15,.40],[.54,.46],[.20,.64],[.16,.55]]);
 c.fillStyle=o.inside;c.fill(mouth);glow(c,S*.3,S*.5,S*.22,o.breath);
 for(const p of horns)dotted(c,S,p,o.horn,40000,o.rim,.006);
 dotted(c,S,lower,o.body,26000,o.rim);dotted(c,S,upper,o.body,30000,o.rim);
 c.fillStyle='#fff';   // teeth
 for(let i=0;i<6;i++){const t=i/5,x=.19+t*.3,y=.405+t*.05;c.beginPath();c.moveTo(x*S,y*S);c.lineTo((x+.03)*S,(y+.003)*S);c.lineTo((x+.012)*S,(y+.05)*S);c.fill()}
 for(let i=0;i<5;i++){const t=i/4,x=.23+t*.26,y=.615-t*.12;c.beginPath();c.moveTo(x*S,y*S);c.lineTo((x+.03)*S,(y-.012)*S);c.lineTo((x+.02)*S,(y-.055)*S);c.fill()}
 // whiskers as dotted curves
 c.save();c.setLineDash([0,S*.018]);c.lineCap='round';c.lineWidth=S*.011;c.strokeStyle=o.rim;c.shadowColor=o.rim;c.shadowBlur=S*.02;
 c.beginPath();c.moveTo(S*.17,S*.36);c.bezierCurveTo(S*.05,S*.22,S*.30,S*.10,S*.42,S*.13);c.stroke();
 c.beginPath();c.moveTo(S*.2,S*.38);c.bezierCurveTo(S*.02,S*.30,S*.06,S*.05,S*.22,S*.06);c.stroke();c.restore();
 // eye, brow, nostril
 c.save();c.shadowColor=o.eye;c.shadowBlur=S*.04;c.fillStyle=o.eye;c.beginPath();c.ellipse(S*.56,S*.29,S*.04,S*.022,-.2,0,7);c.fill();c.restore();
 c.fillStyle='#000';c.beginPath();c.ellipse(S*.565,S*.29,S*.008,S*.019,0,0,7);c.fill();
 c.save();c.setLineDash([0,S*.02]);c.lineCap='round';c.lineWidth=S*.014;c.strokeStyle='#fff';c.beginPath();c.moveTo(S*.47,S*.25);c.quadraticCurveTo(S*.56,S*.22,S*.66,S*.27);c.stroke();c.restore();
 dot(c,S*.18,S*.345,S*.012,'#fff');dot(c,S*.2,S*.34,S*.008,'#fff');
 // the two dice, apart (Phex: "dont overlap the dices"), with a few sparks
 seed=4;for(let i=0;i<40;i++){const t=rnd(),x=.20+t*.2+(rnd()-.5)*.12,y=.62+t*.25+(rnd()-.5)*.1;dot(c,x*S,y*S,S*.006*(1+rnd()),rnd()<.5?'#ffd166':'#ff7a3d',.9)}
 d6(c,S*.13,S*.53,S*.19,-.3,'#ffffff','#d9dbe3','#b9bcc8','#1b1b1e','#ff8a40');
 d20(c,S*.44,S*.83,S*.27,.2,'#7fc4ff','rgba(5,20,50,.8)','20')}
function drawTower(cv,mode){const c=cv.getContext('2d'),N=cv.width;c.clearRect(0,0,N,N);
 if(mode=='fg'){const A=N*72/108;c.save();c.translate((N-A)/2,(N-A)/2);dragon(c,A);c.restore();return cv}
 c.save();if(mode=='disc'){c.beginPath();c.arc(N/2,N/2,N/2,0,7);c.clip()}
 c.fillStyle=NIGHT;c.fillRect(0,0,N,N);const A=mode=='disc'?N*.9:N;c.translate((N-A)/2,(N-A)/2);dragon(c,A);c.restore();return cv}
