// Animated dot dice: 13 looks for the dice table's dot dice (games/dice.html) that live
// while they wait, fly and land. Phex 2026-12-15 picked all of the mockups ("do them all").
//
// Two halves, both only for the eye (they never move a die's body or change a result):
//  - the die's own dots, moved in the dot shader (FX_GLSL, fx 16-28), steered per die by a few
//    uniforms the table sets each frame (in flight, time since it landed, which way is up, ...);
//  - loose dots in the air and on the table (gas, petals, popcorn, ink): createDiceFx, one Points
//    cloud for the whole table, fed by each look's hooks (FX_HOOKS).
// Kept apart from dice.html so the looks can be tested without a table (tests/test-dice-fx.html).

export const FX_FIRST = 16;

// The looks, in the order they join the theme list. rim = the die's edges, night = its body,
// lite = its prints (pips, numbers), cols = the sprinkle on the theme's flat picture.
export const FX_THEMES = [
  { id: 'poison', name: 'Poison cloud', rim: '#b388eb', night: '#2a1a40', lite: '#5ef0a0', cols: ['#5ef0a0', '#b388eb'] },
  { id: 'swarm', name: 'Swarm', rim: '#ffd166', night: '#3a2a08', lite: '#f4f8ff', cols: ['#ffd166', '#ff7b54'] },
  { id: 'sand', name: 'Sand', rim: '#ffd166', night: '#4a3410', lite: '#ff7b54', cols: ['#ffd166', '#e8b85a'] },
  { id: 'slime', name: 'Slime', rim: '#5ef0a0', night: '#0a3020', lite: '#f4f8ff', cols: ['#5ef0a0', '#2fae74'] },
  { id: 'blackhole', name: 'Black hole', rim: '#7b8cff', night: '#141a40', lite: '#ffd166', cols: ['#7b8cff', '#4fd1ff'] },
  { id: 'eyes', name: 'Watching eyes', rim: '#5878b8', night: '#1b2647', lite: '#f4f8ff', cols: ['#f4f8ff', '#408cff'] },
  { id: 'bloom', name: 'Bloom', rim: '#5ef0a0', night: '#0e2a1c', lite: '#ffd166', cols: ['#5ef0a0', '#ff4fa3', '#ffd166'] },
  { id: 'ferro', name: 'Magnet fluid', rim: '#9fb0d4', night: '#1b2230', lite: '#8fbaff', cols: ['#9fb0d4', '#408cff'] },
  { id: 'ghost', name: 'Ghost', rim: '#eaf0ff', night: '#2a3050', lite: '#dfe6ff', cols: ['#eaf0ff', '#7b8cff'] },
  { id: 'ink', name: 'Ink', rim: '#7b8cff', night: '#0d1440', lite: '#eaf0ff', cols: ['#7b8cff', '#4fd1ff'] },
  { id: 'clockwork', name: 'Clockwork', rim: '#ff7b54', night: '#2a1408', lite: '#ffd166', cols: ['#ff7b54', '#ffd166'] },
  { id: 'mimic', name: 'Mimic', rim: '#ff4fa3', night: '#3a0a24', lite: '#f4f8ff', cols: ['#ff4fa3', '#f4f8ff'] },
  { id: 'popcorn', name: 'Popcorn', rim: '#ffd166', night: '#3a2a08', lite: '#f4f8ff', cols: ['#ffd166', '#f4f8ff'] },
].map((t, i) => ({ ...t, fx: FX_FIRST + i }));

export const fxOf = (id) => FX_THEMES.find((t) => t.id === id)?.fx || 0;

// ---------- the dot shader's part ----------
// Uniforms (per die): uRoll 0..1 in flight; uLand seconds since it landed (-1 in flight, 99 long ago);
// uUp / uBack: the world's up and the table's far side, in the die's own space; uPtr: the finger on
// the table, in the die's space; uR: the die's size; uBot: its middle's height over the table;
// uSq slime squash; uH magnet spike height; uGear clockwork turn; uJaw mimic's mouth; uBlink 0..1.
// Attributes: aCen, the middle of the print (pip, number) nearest the dot on its face; aCR its size (-1: none).
export const FX_UNIFORMS = 'attribute vec3 aCen;attribute float aCR;uniform float uRoll,uLand,uR,uBot,uSq,uH,uGear,uJaw,uBlink;uniform vec3 uUp,uBack,uPtr;';
export const FX_GLSL_FN = 'vec3 rot3(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}';
export const fxUniformValues = (THREE) => ({ uRoll: { value: 0 }, uLand: { value: 99 }, uR: { value: 1 }, uBot: { value: 1 }, uSq: { value: 0 }, uH: { value: .2 }, uGear: { value: 0 }, uJaw: { value: .1 }, uBlink: { value: 0 },
  uUp: { value: new THREE.Vector3(0, 1, 0) }, uBack: { value: new THREE.Vector3(0, 0, -1) }, uPtr: { value: new THREE.Vector3(0, 0, 9) } });
// Phex 2026-12-17 (four living dice "too hard to read": magnet fluid, swarm, ghost, watching eyes): once a die
// rests (2 s after it landed) its prints (numbers, pips) are plain again: still, upright, in their own light,
// never seen through. The show goes on in the body and the edges, and plays in full while the die flies and lands.
// Runs after the branches; tw and k are the main shader's twinkle and landing pulse.
export const FX_REST = `
 if(fx>=16){float rs=prt*step(0.,uLand)*smoothstep(1.4,2.,uLand)*(1.-uRoll);
  if(fx==17||fx==20||fx==21||fx==23)off*=1.-rs;
  c=mix(c,aColor*(tw+k*1.1)*1.15,rs);sz=mix(sz,1.15,rs);am=mix(am,1.,rs);vk=mix(vk,1.,rs);see*=1.-prt;}
`;
// The branches go on the dot shader's chain of `else if(fx==N)`; they may set c (colour), sz (size),
// off (offset in the die's space), am (alpha) and see (how much the far side shows).
export const FX_GLSL = `
 else if(fx==16){float fl=.65+.35*step(.7,aPhase)*sin(t*7.+aPhase*40.),pu=.5+.5*sin(t*2.3+aPhase*9.);
  c=c*(body*fl+edge*(.8+.2*fl)+prt*(.85+.5*pu))+prt*vec3(.2,.6,.3)*uRoll;sz=1.+prt*.35*pu;}
 else if(fx==17){float a=.02*uR+.09*uR*exp(-max(uLand,0.)*3.)*step(0.,uLand);
  off=vec3(sin(t*13.+aPhase*40.),cos(t*11.+aPhase*30.),sin(t*15.+aPhase*20.))*a;
  vec3 dr=normalize(vec3(h1(aPhase*7.)-.5,h1(aPhase*13.)-.5,h1(aPhase*19.)-.5)+normal*.6);
  off+=dr*uRoll*uR*(.25+aPhase*.45);see=uRoll*.8;sz=1.-.3*uRoll;c=mix(c,vec3(1.,.78,.3)*(.45+.5*aPhase),body*.85);}
 else if(fx==18){float L=uLand,h=dot(p,uUp);vec3 hp=p-uUp*h;
  float k1=smoothstep(0.,.3,L-aPhase*.25),k2=smoothstep(0.,.35,L-.75-(h/uR+1.)*.45),kk=k1*(1.-k2)*step(0.,L);
  vec3 tg=hp*(1.15+.6*aPhase)-uUp*(uBot-uR*.55*aPhase*max(0.,1.-length(hp)/(uR*1.6)));
  off=(tg-p)*kk*kk+vec3(sin(t*30.+aPhase*70.),0.,cos(t*27.+aPhase*50.))*.015*uR*uRoll;see=kk;c=mix(c,mix(vec3(.95,.72,.35),vec3(1.,.85,.5),aPhase)*(.55+.3*aPhase),body*.85);}
 else if(fx==19){float h=dot(p,uUp);vec3 hp=p-uUp*h;
  off=p*.05*sin(t*3.+p.y*2.4/uR+p.x*1.3/uR)-uUp*(h+uBot)*uSq+hp*uSq*.6;sz=1.+prt*.2*sin(t*4.+aPhase*9.);c=mix(c,vec3(.3,.9,.6)*(.35+.25*sin(t*2.+aPhase*20.)),body*.8);}
 else if(fx==20&&aCR>0.){vec3 v=p-aCen;float dd=length(v),R0=max(aCR,uR*.12),bo=1.+uRoll*2.+5.*exp(-max(uLand,0.)*1.5)*step(0.,uLand);
  if(prt<.5&&dd<R0*2.4){float f=fract(t*.32*bo+aPhase);off=aCen+rot3(v,normal,f*2.6)*pow(1.-f,1.4)-p;am=1.-f*f*f;c=mix(c,mix(vec3(.45,.5,1.),vec3(.4,.9,1.)*1.4,f),body*.9);sz=1.+f*.5*body;}
  if(prt>.5){off=aCen+rot3(v,normal,t*2.4*bo)-p;c=mix(c,vec3(0.),(1.-smoothstep(R0*.35,R0*.6,dd))*.95);
   float fl=exp(-pow((uLand-1.1)*5.,2.));c+=vec3(1.,.95,.8)*fl*2.;sz=1.+fl;}}
 else if(fx==21&&aCR>0.&&prt>.5){vec3 v=p-aCen,tq=uPtr-aCen;tq-=normal*dot(tq,normal);float m=min(1.,length(tq)/(uR*3.));vec3 dir=length(tq)>1e-4?normalize(tq):vec3(0.);
  if(uRoll>.5){vec3 a=normalize(cross(normal,abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(normal,a);float an=t*16.+aCen.x*7.;dir=a*cos(an)+b*sin(an);m=1.;}
  float wide=step(0.,uLand)*(1.-smoothstep(.6,.9,uLand));m*=1.-wide;
  vec3 bt=uBack-normal*dot(uBack,normal);bt=length(bt)>1e-3?normalize(bt):vec3(0.);off=-bt*dot(v,bt)*uBlink;
  float pu=1.-smoothstep(.4+wide*.15,.52+wide*.15,length(v-dir*aCR*.45*m)/aCR);c=mix(vec3(.38,.4,.46),vec3(0.,.22,1.2),pu)*(1.-uBlink*.8);sz=1.+pu*.2;vk=mix(.5,.15,pu);}
 else if(fx==22){vec3 s=vec3(1.,0.,.5)*.03*uR*sin(t*1.8+p.y*3./uR+aPhase*2.);off=(s-normal*dot(s,normal))*(body+edge);
  float op=step(0.,uLand)*smoothstep(0.,.8,uLand)*(1.-smoothstep(5.,6.2,uLand));c=mix(c,vec3(1.,.35,.65)*1.4,prt*op*step(.5,fract(aPhase*3.)));sz=1.+prt*op*.3;}
 else if(fx==23){float sp=aCR>0.?pow(prt*max(0.,1.-length(p-aCen)/max(aCR,1e-3)),1.3):0.;vec3 ta=normalize(cross(normal,vec3(.3,1.,.2)));
  vec3 v=p-aCen,tb=cross(normal,ta);float an=atan(dot(v,tb),dot(v,ta)),arm=pow(.5+.5*cos(an*5.+t*.7+aCen.x*5.),6.)*prt*(1.-sp);
  off=normal*sp*uH+ta*sp*uH*.3*sin(t*3.+aCen.x*9.)+(length(v)>1e-4?normalize(v):vec3(0.))*arm*uH*.9;c=c*(body*.8+edge*.9)+prt*mix(vec3(.35,.38,.45),vec3(.2,.5,1.)*1.6,max(sp,arm));sz=1.+sp*.4+arm*.3;vk=.5;}
 else if(fx==24){am=.55+.35*sin(t*.8);see=.28;off=uUp*uR*(.12+.07*sin(t*1.6))*(1.-uRoll);}
 else if(fx==25){float sh=pow(.5+.5*sin(dot(p,vec3(3.,2.,1.))*3./uR-t*2.),14.);c+=vec3(.4,.8,1.)*sh*(body+edge)*.9;sz=1.+sh*.4*body;
  float dr=step(.85,aPhase)*fract(t*.4+aPhase*7.);off=-uUp*dr*dr*uR*.15*body*step(dot(normal,uUp),.3);}
 else if(fx==26&&aCR>0.&&prt>.5){vec3 v=p-aCen,ax=normalize(cross(normal,vec3(.3,1.,.2))),ay=cross(normal,ax);float dir=mod(floor(aCen.x*7.+aCen.y*5.+aCen.z*3.+50.),2.)*2.-1.;
  float rr=length(v)/aCR,rim=smoothstep(.5,.72,rr),tooth=step(.2,sin(atan(dot(v,ay),dot(v,ax))*6.-uGear*dir*1.));c=vec3(1.,.8,.4)*(rim*tooth*1.1+(1.-rim)*.32);sz=1.+rim*tooth*.35;vk=.4;}
 else if(fx==27){float h=dot(p,uUp);vec3 ax=normalize(cross(uUp,uBack)),hg=uBack*uR*.6;if(h>0.)off=hg+rot3(p-hg,ax,uJaw)-p;
  float lip=(1.-smoothstep(.05*uR,.14*uR,abs(h)))*step(.2*uR,dot(p,-uBack))*(body+edge);c=mix(c,vec3(1.3),lip);sz=1.+lip*.6;
  vec3 e=p-uUp*h;for(int i=0;i<2;i++){float ed=length(e-ax*(float(i)*2.-1.)*.32*uR+uBack*.05*uR),eye=step(.45*uR,h)*(1.-step(.13*uR,ed));c=mix(c,ed<.05*uR?vec3(0.):vec3(1.,.8,.3)*1.6,eye);}}
 else if(fx==28){float tw=max(0.,sin(t*40.+aPhase*90.))*step(.82,aPhase)*(1.-uRoll),fl=step(0.,uLand)*(1.-smoothstep(0.,.4,uLand));
  off=normal*tw*.05*uR;sz=1.+tw*.5+prt*.15*sin(t*5.+aPhase*9.)+prt*fl*.6;c+=prt*fl*vec3(.5);c=mix(c,vec3(1.,.8,.35)*(.4+.6*tw+.2*aPhase),body*.8);}
`;

// ---------- prints: where the pips and numbers sit ----------
// dots: [{x,y,z,nx,ny,nz,face,print}] in the die's space; step: the grid spacing of the prints.
// Groups the print dots of each face into blobs (a pip, a digit) and gives every dot the middle
// and size of the nearest blob on its face. Returns {cen: Float32Array(n*3), cr: Float32Array(n), pips: [{x,y,z,nx,ny,nz,face,r}]}.
export function printCentres(dots, step) {
  const n = dots.length, cen = new Float32Array(n * 3), cr = new Float32Array(n).fill(-1), pips = [];
  const byFace = new Map();
  dots.forEach((d, i) => { if (!byFace.has(d.face)) byFace.set(d.face, []); byFace.get(d.face).push(i); });
  const near = (step || .02) * 1.9;
  byFace.forEach((ids, face) => {
    const pr = ids.filter((i) => dots[i].print), par = pr.map((_, j) => j);
    const root = (j) => { while (par[j] !== j) j = par[j] = par[par[j]]; return j; };
    for (let a = 0; a < pr.length; a++) for (let b = a + 1; b < pr.length; b++) {
      const A = dots[pr[a]], B = dots[pr[b]];
      if (Math.abs(A.x - B.x) < near && Math.abs(A.y - B.y) < near && Math.abs(A.z - B.z) < near && Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) < near) par[root(a)] = root(b);
    }
    const blobs = new Map();
    pr.forEach((i, j) => { const r = root(j); if (!blobs.has(r)) blobs.set(r, []); blobs.get(r).push(i); });
    const list = [];
    blobs.forEach((m) => { if (m.length < 2) return; const c = [0, 0, 0], nn = [0, 0, 0];
      m.forEach((i) => { const d = dots[i]; c[0] += d.x; c[1] += d.y; c[2] += d.z; nn[0] += d.nx || 0; nn[1] += d.ny || 0; nn[2] += d.nz || 0; });
      c[0] /= m.length; c[1] /= m.length; c[2] /= m.length; const nl = Math.hypot(...nn) || 1;
      const r = Math.max(step || .02, ...m.map((i) => Math.hypot(dots[i].x - c[0], dots[i].y - c[1], dots[i].z - c[2])));
      list.push({ x: c[0], y: c[1], z: c[2], nx: nn[0] / nl, ny: nn[1] / nl, nz: nn[2] / nl, face, r }); });
    pips.push(...list);
    if (!list.length) return;
    ids.forEach((i) => { const d = dots[i]; let best = null, bd = 1e9;
      list.forEach((b) => { const q = Math.hypot(d.x - b.x, d.y - b.y, d.z - b.z) - b.r; if (q < bd) { bd = q; best = b; } });
      cen[i * 3] = best.x; cen[i * 3 + 1] = best.y; cen[i * 3 + 2] = best.z; cr[i] = best.r; });
  });
  return { cen, cr, pips };
}

// ---------- loose dots: one Points cloud for the table ----------
const hexes = {};
function rgb(THREE, h) { return hexes[h] || (hexes[h] = new THREE.Color(h)); }

export function createDiceFx(THREE, { max = 1400 } = {}) {
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(max * 3), C = new Float32Array(max * 3), S = new Float32Array(max), A = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(S, 1)); geo.setAttribute('aA', new THREE.BufferAttribute(A, 1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aCol;attribute float aSize,aA;uniform float uScale;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uScale/-mv.z,1.,64.);vC=aCol;vA=aA;}',
    fragmentShader: 'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.,core=smoothstep(.95,.45,d),halo=exp(-d*d*4.)*.35;float a=(core+halo)*vA;if(a<.01)discard;gl_FragColor=vec4(vC*a,a);}' });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.renderOrder = 2; points.name = 'diceFx'; points.raycast = () => {};
  const ps = [];
  let t = 0;
  function emit(o) {
    if (ps.length >= max) ps.shift();
    const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, life: 2, size: .05, grow: 0, maxSize: 9, color: '#eaf0ff', a: 1, floor: false, bounce: 0, gDelay: 0, delay: 0, wob: 0, seed: Math.random() * 9, ...o };
    p.max = p.life; p.age = 0; ps.push(p); return p;
  }
  // Steps every loose dot; returns how many are left (the table draws again while any are).
  function step(dt) {
    t += dt;
    let n = 0;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      if (p.once) { if (p.done) ps.splice(i, 1); else p.done = true; continue; }   // a dot of one frame
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt; p.age += dt;
      if (p.life <= 0) { ps.splice(i, 1); if (p.onEnd) p.onEnd(p); continue; }
      if (p.gDelay > 0) p.gDelay -= dt; else p.vy += p.g * dt;
      if (p.wob) { p.vx += Math.sin(t * 2 + p.seed) * p.wob * dt; p.vz += Math.cos(t * 1.7 + p.seed) * p.wob * dt; }
      const dr = Math.pow(p.drag, dt * 60); p.vx *= dr; p.vz *= dr; if (p.g === 0 || p.gDelay > 0) p.vy *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.size = Math.min(p.maxSize, p.size + p.grow * dt);
      if (p.floor && p.y < p.size * .3) {
        p.y = p.size * .3;
        if (p.onFloor) { const f = p.onFloor; p.onFloor = null; f(p); }
        if (p.bounce && Math.abs(p.vy) > .6) { p.vy *= -p.bounce; p.vx *= .7; p.vz *= .7; }
        else { p.vy = 0; p.g = 0; p.vx *= .85; p.vz *= .85; }
      }
    }
    for (const p of ps) {
      if (p.delay > 0) continue;
      const f = p.steady ? 1 : Math.min(1, p.life / p.max * 2.5) * Math.min(1, p.age * 8 + .15), c = rgb(THREE, p.color);
      P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z; C[n * 3] = c.r; C[n * 3 + 1] = c.g; C[n * 3 + 2] = c.b; S[n] = p.size; A[n] = p.a * f; n++;
    }
    geo.setDrawRange(0, n);
    ['position', 'aCol', 'aSize', 'aA'].forEach((k) => { geo.attributes[k].needsUpdate = true; });
    return ps.length;
  }
  const clear = () => { ps.length = 0; geo.setDrawRange(0, 0); };
  return { points, emit, step, clear, get list() { return ps; } };
}

// ---------- each look's moments ----------
// die: { x, y, z: its middle; R: its size; rolling; landAgo (s, or -1 in flight); throwAgo (s); val: the
// face it shows (a number where it is one); pips(): the prints facing up, in world space; st: the look's
// own state on this die (sq, H, gear, jaw, blink are read by the shader) }.
// hide(die): true while the die's solid body should not show (its dots fly apart, crumble, or it is a ghost).
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
export const faceNumber = (v) => { const m = String(v ?? '').match(/(\d+)/); return m ? +m[1] : null; };
function around(die, r = .8) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * die.R * r; return [die.x + Math.cos(a) * q, die.z + Math.sin(a) * q]; }
function floorRing(fx, x, z, R, color, n = 18, speed = 1.2, delay = 0) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU; fx.emit({ x, y: .01, z, vx: Math.cos(a) * R * speed, vz: Math.sin(a) * R * speed, drag: .93, life: 1.1, size: R * .07, color, a: .8, delay }); }
}

export const FX_HOOKS = {
  poison: {
    tick(fx, d, dt) {
      if (!d.rolling) { const pp = d.pips(); if (pp.length && Math.random() < dt * 6) { const p = pick(pp);
        fx.emit({ x: p.x, y: p.y + d.R * .05, z: p.z, vx: rnd(-.1, .1) * d.R, vy: rnd(.25, .5) * d.R, vz: rnd(-.1, .1) * d.R, life: rnd(2.5, 4), size: d.R * .12, grow: d.R * .22, maxSize: d.R * .6, color: Math.random() < .6 ? '#5ef0a0' : '#b388eb', a: .4, wob: d.R * .3 }); } }
      else if (Math.random() < dt * 40) { const [x, z] = around(d, 1);
        fx.emit({ x, y: d.y, z, vy: d.R * .15, life: rnd(1, 2), size: d.R * .15, grow: d.R * .3, maxSize: d.R * .6, color: '#5ef0a0', a: .35, wob: d.R * .3 }); }
    },
    land(fx, d) {
      const crit = faceNumber(d.val) === 1, n = crit ? 220 : 110;
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = rnd(.4, 1) * d.R * (crit ? 3.4 : 2.1);
        fx.emit({ x: d.x + Math.cos(a) * d.R * .5, y: d.R * rnd(.15, .5), z: d.z + Math.sin(a) * d.R * .5, vx: Math.cos(a) * sp, vy: rnd(0, .08) * d.R, vz: Math.sin(a) * sp, drag: .975, life: rnd(3, 6), size: d.R * .14, grow: d.R * .18, maxSize: d.R * .7, color: Math.random() < .65 ? '#5ef0a0' : '#b388eb', a: .38, wob: d.R * .25 }); }
    },
  },
  swarm: {
    hide: (d) => d.st.roll > .35,
    tick(fx, d, dt) { if (d.rolling && Math.random() < dt * 20) { const [x, z] = around(d, 1.6); fx.emit({ x, y: d.y + rnd(-.3, .5) * d.R, z, vx: rnd(-1, 1) * d.R, vz: rnd(-1, 1) * d.R, life: .6, size: d.R * .07, color: '#ffd166', a: .9, wob: d.R * 4 }); } },
  },
  sand: {
    hide: (d) => d.landAgo > .12 && d.landAgo < 1.45,
    tick(fx, d, dt) {
      if (d.rolling && Math.random() < dt * 25) { const [x, z] = around(d, .8); fx.emit({ x, y: d.y, z, g: -9 * d.R, floor: true, life: rnd(2, 3.5), size: d.R * .07, color: Math.random() < .7 ? '#ffd166' : '#e8b85a', a: .8 }); }
      else if (!d.rolling && d.landAgo > 2 && Math.random() < dt * 1.5) { const a = Math.random() * TAU; fx.emit({ x: d.x + Math.cos(a) * d.R * .95, y: d.R * .4, z: d.z + Math.sin(a) * d.R * .95, vx: Math.cos(a) * d.R * .2, vz: Math.sin(a) * d.R * .2, g: -8 * d.R, floor: true, life: rnd(3, 5), size: d.R * .06, color: '#ffd166', a: .8 }); }
    },
  },
  slime: {
    tick(fx, d) { const s = d.landAgo; d.st.sq = d.rolling ? -.1 * Math.sin(d.throwAgo * 25) : s >= 0 && s < 2 ? .35 * Math.exp(-4 * s) * Math.cos(13 * s) : .03 * Math.sin(d.t * 2.2); },
    land(fx, d) { for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, sp = rnd(.8, 1.8) * d.R; fx.emit({ x: d.x, y: d.R * .5, z: d.z, vx: Math.cos(a) * sp, vy: rnd(1.5, 3) * d.R, vz: Math.sin(a) * sp, g: -12 * d.R, floor: true, life: rnd(1.8, 2.6), size: d.R * rnd(.08, .14), color: '#5ef0a0', a: .85 }); } },
  },
  blackhole: {
    tick(fx, d) {
      if (d.rolling) { d.st.flashed = false; return; }
      if (d.landAgo >= 1.1 && d.landAgo < 2 && !d.st.flashed) { d.st.flashed = true;
        d.pips().forEach((p) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; fx.emit({ x: p.x, y: p.y + .02, z: p.z, vx: Math.cos(a) * d.R * 1.6, vz: Math.sin(a) * d.R * 1.6, drag: .9, life: .7, size: d.R * .06, color: i % 2 ? '#4fd1ff' : '#eaf0ff', a: 1 }); } }); }
    },
  },
  eyes: {
    tick(fx, d) { const st = d.st; if (st.nb == null) st.nb = d.t + rnd(1, 3); const b = (d.t - st.nb) / .18; st.blink = b > 0 && b < 1 ? Math.sin(b * Math.PI) : 0; if (b >= 1) st.nb = d.t + rnd(2, 5); },
  },
  bloom: {
    tick(fx, d, dt) { if (d.rolling && Math.random() < dt * 18) { const [x, z] = around(d, 1); fx.emit({ x, y: d.y, z, vx: rnd(-.5, .5) * d.R, vy: rnd(0, .4) * d.R, vz: rnd(-.5, .5) * d.R, g: -2 * d.R, wob: d.R * 2, floor: true, life: 1.6, size: d.R * .08, color: '#5ef0a0', a: .7 }); } },
    land(fx, d) {
      const cols = ['#ff4fa3', '#b388eb', '#ff7b54', '#4fd1ff', '#ffd166'].sort(() => Math.random() - .5);
      d.pips().forEach((p, j) => { const col = cols[j % cols.length], R = Math.min(d.R * .7, Math.max(d.R * .5, p.r * 4)), turn = Math.random() * TAU;
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + turn; for (let m = 1; m <= 3; m++) { const dist = R * m / 3, v = dist * 6;
          fx.emit({ x: p.x, y: p.y + .02 + m * .005, z: p.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, drag: .9, g: -3 * d.R, gDelay: 4.5 + Math.random() * .6, floor: true, life: 6.5, size: d.R * .15 * (1.35 - m * .15), color: col, a: .95, delay: m * .08 }); } }
        fx.emit({ x: p.x, y: p.y + .03, z: p.z, drag: .9, g: -3 * d.R, gDelay: 4.5, floor: true, life: 6.5, size: d.R * .13, color: '#ffd166', a: 1 }); });
    },
  },
  ferro: {
    tick(fx, d) { const s = d.landAgo; d.st.H = d.R * (d.rolling ? .12 + .5 * Math.abs(Math.sin(d.throwAgo * 7)) : s >= 0 && s < 1.6 ? .2 + .6 * Math.exp(-3 * s) * Math.abs(Math.cos(9 * s)) : .2 + .06 * Math.sin(d.t * 2)); },
  },
  ghost: {
    hide: () => true,
    tick(fx, d, dt) { if (d.rolling && Math.random() < dt * 30) { const [x, z] = around(d, .8); fx.emit({ x, y: d.y, z, vy: d.R * .3, life: .8, size: d.R * .14, color: '#eaf0ff', a: .22 }); } },
    land(fx, d) {
      // a small ghost rises out of the die (seen from above, as the table is): a dome, a wavy hem, two eyes
      const R = d.R * .7, pts = [], seed = Math.random() * 9;
      for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; pts.push([Math.cos(a) * R, Math.sin(a) * R * .9, '#eaf0ff']); }
      for (let i = 1; i < 3; i++) pts.push([-R, i * R * .3, '#eaf0ff'], [R, i * R * .3, '#eaf0ff']);
      for (let i = 0; i < 5; i++) pts.push([-R + i * R * .5, R * .75 + (i % 2) * R * .12, '#eaf0ff']);
      pts.push([-R * .35, -R * .2, '#7b8cff'], [R * .35, -R * .2, '#7b8cff']);
      pts.forEach(([ox, oz, c]) => fx.emit({ x: d.x + ox, y: d.y + d.R * .6, z: d.z + oz, vy: d.R * .9, life: 2.6, size: d.R * .13, color: c, a: .85, wob: d.R * .4, seed }));
    },
  },
  ink: {
    tick(fx, d, dt) {
      if (!d.rolling && Math.random() < dt * 1.2) { const a = Math.random() * TAU;
        fx.emit({ x: d.x + Math.cos(a) * d.R * .95, y: d.R * .5, z: d.z + Math.sin(a) * d.R * .95, g: -6 * d.R, floor: true, life: 4, size: d.R * .09, color: '#7b8cff', a: .9,
          onFloor: (p) => { p.life = 0; floorRing(fx, p.x, p.z, d.R * .4, '#7b8cff', 14, 1.2); } }); }
      if (d.rolling && Math.random() < dt * 30) { const [x, z] = around(d, .9), a = Math.atan2(z - d.z, x - d.x);
        fx.emit({ x, y: d.y, z, vx: Math.cos(a) * d.R * 1.5, vy: d.R, vz: Math.sin(a) * d.R * 1.5, g: -10 * d.R, floor: true, life: 1.5, size: d.R * .07, color: '#7b8cff', a: .8 }); }
    },
    land(fx, d) {
      for (let i = 0; i < 3; i++) floorRing(fx, d.x, d.z, d.R, i % 2 ? '#4fd1ff' : '#7b8cff', 22, 1.4, i * .25);
      for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, r = rnd(.7, 2.3) * d.R;
        fx.emit({ x: d.x + Math.cos(a) * r, y: .01, z: d.z + Math.sin(a) * r, delay: r / d.R * .08, life: rnd(2.5, 3.5), size: d.R * rnd(.1, .2), color: Math.random() < .8 ? '#7b8cff' : '#4fd1ff', a: .75 }); }
    },
  },
  clockwork: {
    tick(fx, d, dt) {
      const st = d.st; if (st.gt == null) { st.gt = 0; st.gear = 0; st.tk = 0; }
      if (d.rolling) { st.gt += dt * 14; if (Math.random() < dt * 14) { const [x, z] = around(d, .6); fx.emit({ x, y: d.y + d.R, z, vx: rnd(-.2, .2) * d.R, vy: d.R * .8, life: 1.2, size: d.R * .12, grow: d.R * .25, maxSize: d.R * .5, color: '#9fb0d4', a: .35, wob: d.R * .3 }); } }
      else { st.tk += dt; if (st.tk > .5) { st.tk -= .5; st.gt += TAU / 12; } }
      st.gear += (st.gt - st.gear) * Math.min(1, dt * 25);
    },
    land(fx, d) { floorRing(fx, d.x, d.z, d.R * 1.2, '#ffd166', 24, 1.6); },
  },
  mimic: {
    tick(fx, d) { const s = d.landAgo; let j = .1 + .07 * Math.sin(d.t * 1.4);
      if (d.rolling) j = .55 * Math.abs(Math.sin(d.throwAgo * 10));
      else if (s >= 0 && s < 1.2) j = s < .35 ? .95 * s / .35 : s < .75 ? .95 : s < .85 ? .95 * (1 - (s - .75) / .1) : .1 * (s - .85) / .35;
      d.st.jaw = j;
      // its eyes, teeth and tongue: dots of this frame only, riding the jaw (the body's own dots are too few for them)
      const a = j, top = d.R * .58, hz = -d.R * .6, ca = Math.cos(a), sa = Math.sin(a);
      const jaw = (x, y, z) => { const dz = z - hz; return [d.x + x, d.y + y * ca + dz * sa, d.z + hz - y * sa + dz * ca]; };
      const put = (q, size, color, al = 1) => fx.emit({ x: q[0], y: q[1], z: q[2], once: true, steady: true, size, color, a: al });
      for (const sx of [-.28, .28]) { put(jaw(sx * d.R / .87, top + .01, .05 * d.R), d.R * .24, '#ffd166'); put(jaw(sx * d.R / .87, top + .02, .08 * d.R), d.R * .1, '#3a0a24'); }
      if (a > .08) { const w = d.R * .5;
        for (let x = -w * .6; x <= w * .61; x += w * .3) for (let z = -w * .6; z <= w * .2; z += w * .3) put([d.x + x, d.y + .02, d.z + z], d.R * .12, '#ff7b54', .8);
        for (let x = -w * .8; x <= w * .81; x += w * .4) { put([d.x + x, d.y + .06, d.z + w * .9], d.R * .11, '#f4f8ff'); put(jaw(x + w * .2, -.06, w * .9 + .02), d.R * .11, '#f4f8ff'); } } },
  },
  popcorn: {
    tick(fx, d, dt) { if ((d.rolling && Math.random() < dt * 12) || (!d.rolling && Math.random() < dt * .3)) this.pop(fx, d); },
    pop(fx, d) { const [x, z] = around(d, .7), vx = rnd(-1.5, 1.5) * d.R, vy = rnd(3, 5) * d.R, vz = rnd(-1.5, 1.5) * d.R, life = rnd(3, 5);
      [[0, 0, '#f4f8ff'], [.08, .05, '#f4f8ff'], [-.07, .06, '#f4f8ff'], [0, -.02, '#ffd166']].forEach(([ox, oz, c]) =>
        fx.emit({ x: x + ox * d.R, y: d.y + d.R * .6, z: z + oz * d.R, vx, vy, vz, g: -14 * d.R, floor: true, bounce: .35, life, size: d.R * (c === '#ffd166' ? .07 : .12), color: c, a: 1 })); },
    land(fx, d) { for (let i = 0; i < 10; i++) this.pop(fx, d); },
  },
};
