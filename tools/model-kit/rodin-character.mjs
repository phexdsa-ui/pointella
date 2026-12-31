// A character from Rodin (docs/characters.md, "Models made with Rodin"): the four files our pages want, out of its rigged GLB.
//
//   node rodin-character.mjs <rigged.glb> <id> <out folder> <nose x,y> [<keep> [<rigged faces>]]
//
// Copy it beside a node_modules that has three, @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp.
// <nose x,y>: the nose tip on a front view, ten to one unit of the finished model (the `nose` of views/face.json); the
// triangles round the lips and the eyes are measured from it and kept whole. Run it once with 0,0 to find the nose.
// <keep>: where those lie on this face, six numbers from the nose: lips half width,from,to,eyes half width,from,to (heights). A muzzle
// needs it (Doge: .56,-.5,-.1,.62,.28,.56); without it, a person's face.
// --extra <faces> <px>: only the skeleton's file and <id>-<faces in thousands>k.glb, a light one with just its colours (the concert's musicians): --extra 45000 1024 --extra 12000 512, first on the line
// <rigged faces>: triangles of the rigged file, 40000 without it. 120000 when gear hangs beside a hand (Echo's canister took the thumb's bones at 40000).
import {Matrix4} from 'three';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {weld,simplify,meshopt,reorder,quantize,prune,textureCompress,cloneDocument,normals,unweld} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const EXTRA=[];while(process.argv[2]==='--extra'){const[,f,px]=process.argv.splice(2,3);EXTRA.push([+f,+px])}
const [,,A,ID,O,NOSE,KEEP='.27,-.33,-.08,.36,.1,.32',RIG=40000]=process.argv;if(!NOSE){console.error('usage: node rodin-character.mjs <rigged.glb> <id> <out folder> <nose x,y> [<keep> [<rigged faces>]]');process.exit(1)}
const [NX,NY]=NOSE.split(',').map(Number),[LX,L0,L1,EX,E0,E1]=KEEP.split(',').map(Number);fs.mkdirSync(O,{recursive:true});const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const base=await io.read(A);const H=Math.SQRT1_2;
const N={Hips:'Hip',Spine:'Waist',Spine1:'Spine01',Spine2:'Spine02',Neck:'NeckTwist01',Shoulder:'Clavicle',Arm:'Upperarm',ForeArm:'Forearm',Hand:'Hand',UpLeg:'Thigh',Leg:'Calf',Foot:'Foot',ToeBase:'ToeBase'};
const tris=d=>d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0);
function smooth(d,p){const P=p.getAttribute('POSITION').getArray(),I=p.getIndices().getArray(),n=P.length/3,M=new Map(),at=new Uint32Array(n);
 for(let i=0;i<n;i++){const k=P[i*3]+','+P[i*3+1]+','+P[i*3+2];if(!M.has(k))M.set(k,i);at[i]=M.get(k)} // points split by the texture share a direction
 const S=new Float32Array(P.length),N=new Float32Array(P.length);
 for(let t=0;t<I.length;t+=3){const[a,b,c]=[I[t]*3,I[t+1]*3,I[t+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of[I[t],I[t+1],I[t+2]])for(let k=0;k<3;k++)S[at[i]*3+k]+=q[k]}
 for(let i=0;i<n;i++){const j=at[i]*3,l=Math.hypot(S[j],S[j+1],S[j+2])||1;for(let k=0;k<3;k++)N[i*3+k]=S[j+k]/l}
 p.setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(N).setBuffer(d.getRoot().listBuffers()[0]))}
const mul=(a,b)=>{const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const inv=m=>new Matrix4().fromArray(m).invert().elements;
// fewer triangles, but all of them kept round the lips and the eyes: the mouth is cut open there, and big ones tear
function keepFace(p,faces,error){const P=p.getAttribute('POSITION').getArray(),U=p.getAttribute('TEXCOORD_0').getArray(),n=P.length/3,lock=new Uint8Array(n);let c=0;
 for(let i=0;i<n;i++){const x=P[i*3]*10-NX,y=P[i*3+1]*10-NY,z=P[i*3+2]*10;if(z>.4&&((Math.abs(x)<LX&&y>L0&&y<L1)||(Math.abs(x)<EX&&y>E0&&y<E1))){lock[i]=1;c++}}
 const [I]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(p.getIndices().getArray()),new Float32Array(P),3,new Float32Array(U),2,[.5,.5],lock,faces*3,error,[]);p.getIndices().setArray(I);console.log('kept whole',c)}
async function make(name,{faces,skin,tex,error=.002,texpx,plain}){
 const d=cloneDocument(base),R=d.getRoot();
 if(plain)for(const m of R.listMaterials())m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(.7);
 for(const p of R.listMeshes().flatMap(m=>m.listPrimitives())){
  if(skin){const J=[0,1,2].map(i=>p.getAttribute("JOINTS_"+i)).filter(Boolean),W=[0,1,2].map(i=>p.getAttribute("WEIGHTS_"+i)).filter(Boolean),n=J[0].getCount(),j4=new Uint16Array(n*4),w4=new Float32Array(n*4),e=[],w=[];
   for(let i=0;i<n;i++){const a=[];for(let s=0;s<J.length;s++){J[s].getElement(i,e);W[s].getElement(i,w);for(let k=0;k<4;k++)if(w[k]>0)a.push([e[k],w[k]])}a.sort((x,y)=>y[1]-x[1]);const t4=a.slice(0,4),t=t4.reduce((s,x)=>s+x[1],0)||1;t4.forEach(([x,y],k)=>{j4[i*4+k]=x;w4[i*4+k]=y/t})}
   p.setAttribute('JOINTS_0',d.createAccessor().setType('VEC4').setArray(j4).setBuffer(R.listBuffers()[0]));p.setAttribute('WEIGHTS_0',d.createAccessor().setType('VEC4').setArray(w4).setBuffer(R.listBuffers()[0]))}
  for(const s of p.listSemantics())if((/^(JOINTS|WEIGHTS)/.test(s)&&(!skin||!s.endsWith('_0')))||(s.startsWith('TEXCOORD')&&!tex)||s=='TANGENT'||s=='NORMAL')p.setAttribute(s,null);
  if(!tex)p.setMaterial(d.createMaterial('clay').setBaseColorFactor([.6,.6,.62,1]).setRoughnessFactor(.8).setMetallicFactor(0));
 }
 if(skin){for(const b of R.listSkins()[0].listJoints()){let n=b.getName(),m;if(m=/^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)(\d)$/.exec(n))n=`${m[1][0]}_${m[2].replace('Middle','Mid')}${m[3]}`;else if((m=/^(Left|Right)(\w+)$/.exec(n))&&N[m[2]])n=`${m[1][0]}_${N[m[2]]}`;else n=N[n]??n;b.setName(n)}}
 else{for(const s of R.listSkins())s.dispose();const sc=R.listScenes()[0],me=R.listMeshes()[0];for(const n of R.listNodes())n.dispose();sc.addChild(d.createNode(name).setMesh(me))}
 if(skin){ // Tripo's skeletons have a bone over the hip that carries nothing; tidySkin takes what hangs on the topmost bone for stray
  const sk=R.listSkins()[0],hip=sk.listJoints().find(b=>b.getName()=='Hip'),up=hip.getParentNode(),root=d.createNode('Root'),J=sk.listJoints(),ib=sk.getInverseBindMatrices(),a=new Float32Array((J.length+1)*16);
  a.set(ib.getArray());const w=(up?up.getWorldMatrix():[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);if(w.some((x,i)=>Math.abs(x-(i%5?0:1))>1e-6))console.log('the skeleton sits turned or scaled',w.map(x=>+x.toFixed(3)).join());
  a.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],J.length*16);if(up){up.removeChild(hip);up.addChild(root)}else{R.listScenes()[0].removeChild(hip);R.listScenes()[0].addChild(root)}root.addChild(hip);sk.addJoint(root);ib.setArray(a)}
 // as high as the generator's models (1, its box round the origin): every page counts on that size
 {const me=R.listMeshes()[0].listPrimitives()[0],P=me.getAttribute('POSITION'),a=Float32Array.from(P.getArray());let lo=1e9,hi=-1e9;for(let i=1;i<a.length;i+=3){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}const K=1/(hi-lo),Y=-.5-lo*K;for(let i=0;i<a.length;i+=3){a[i]*=K;a[i+1]=a[i+1]*K+Y;a[i+2]*=K}P.setArray(a);
  if(skin){const sk=R.listSkins()[0],J=sk.listJoints(),ib=sk.getInverseBindMatrices(),w=[],o=[];let off=0;
   for(let j=0;j<J.length;j++){const m=J[j].getWorldMatrix();ib.getElement(j,w);const T=mul(m,w);off=Math.max(off,...T.map((x,i)=>Math.abs(x-(i%5?0:1))))}console.log('rest against bind, largest difference',off.toFixed(5));
   for(const b of J){const t=b.getTranslation();b.setTranslation(b.getName()=='Hip'?[t[0]*K,t[1]*K+Y,t[2]*K]:t.map(x=>x*K))}
   for(let j=0;j<J.length;j++)ib.setElement(j,inv(J[j].getWorldMatrix()))}}
 const sc=R.listScenes()[0],top=d.createNode('turn').setRotation([0,H,0,H]);for(const c of sc.listChildren()){sc.removeChild(c);top.addChild(c)}sc.addChild(top);
 const f=[weld()];await d.transform(...f);if(faces<tris(d)&&tex)keepFace(R.listMeshes()[0].listPrimitives()[0],faces,error);else if(faces<tris(d))await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:faces/tris(d),error}));
 for(const p of R.listMeshes().flatMap(m=>m.listPrimitives()))smooth(d,p);
 await d.transform(prune({keepLeaves:true}));if(tex)await d.transform(textureCompress({encoder:sharp,targetFormat:plain?'webp':'jpeg',resize:[texpx,texpx],quality:86}));
 // a skinned mesh keeps its places as they are: made small they would sit in the bones' matrices, and the page reads them straight
 if(skin){await d.transform(reorder({encoder:MeshoptEncoder}),quantize({pattern:/^(NORMAL|WEIGHTS|JOINTS)/}));d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})}
 else await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(`${O}/${name}`,d);console.log(name,tris(d),fs.statSync(`${O}/${name}`).size)}
if(EXTRA.length){await make(`${ID}.glb`,{faces:+RIG,skin:1,error:1});for(const[f,px]of EXTRA)await make(`${ID}-${Math.round(f/1000)}k.glb`,{faces:f,tex:1,texpx:px,plain:1,error:.02});process.exit()}
await make(`${ID}-tex.glb`,{faces:340000,tex:1,texpx:4096});
await make(`${ID}.glb`,{faces:+RIG,skin:1,error:1});
await make(`${ID}-low.glb`,{faces:20000,error:1});
await make(`${ID}-high.glb`,{faces:1e9});
