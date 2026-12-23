// tip.mjs <in.glb> <out.glb> <z> [grey]: paints everything in front of z (the model's own units, nose +z) as polished silver: its light and dark kept faintly. KIT=<node_modules>
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const req=createRequire(process.env.KIT+'/x.js'),load=async n=>import(pathToFileURL(req.resolve(n)));
const {NodeIO}=await load('@gltf-transform/core'),{ALL_EXTENSIONS}=await load('@gltf-transform/extensions'),{MeshoptDecoder,MeshoptEncoder}=await load('meshoptimizer'),sharp=(await load('sharp')).default;
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [src,out,Z,G='196']=process.argv.slice(2),d=await io.read(src),n=d.getRoot().listNodes().find(n=>n.getMesh()),P=n.getMesh().listPrimitives()[0],m=n.getWorldMatrix();
const pos=P.getAttribute('POSITION'),uv=P.getAttribute('TEXCOORD_0'),ix=P.getIndices().getArray(),mt=P.getMaterial(),tex=mt.getBaseColorTexture();
const {data:p,info:{width:w,height:h}}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true}),hit=new Uint8Array(w*h),v=[],t=[];let c=0,zs=[9,-9];
const wz=i=>{pos.getElement(i,v);return m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]},U=i=>{uv.getElement(i,t);return[t[0]*w,t[1]*h]};
for(let k=0;k<ix.length;k+=3){const a=[ix[k],ix[k+1],ix[k+2]],z=(wz(a[0])+wz(a[1])+wz(a[2]))/3;zs=[Math.min(zs[0],z),Math.max(zs[1],z)];if(z<+Z)continue;c++;const [A,B,C]=a.map(U),D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1])||1e-9;
 for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))-2);y<=Math.min(h-1,Math.max(A[1],B[1],C[1])+2);y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))-2);x<=Math.min(w-1,Math.max(A[0],B[0],C[0])+2);x++){const X=x+.5-A[0],Y=y+.5-A[1],s=(X*(C[1]-A[1])-(C[0]-A[0])*Y)/D,q=((B[0]-A[0])*Y-X*(B[1]-A[1]))/D,e=1.5/Math.sqrt(Math.abs(D));if(s>=-e&&q>=-e&&s+q<=1+e)hit[y*w+x]=1;}}
let k=0;for(let i=0;i<w*h;i++)if(hit[i]){k++;const l=(p[i*3]+p[i*3+1]+p[i*3+2])/765,g=+G*(.92+.16*l);p[i*3]=g*.98;p[i*3+1]=g;p[i*3+2]=g*1.04;}
console.log('z from',zs.map(v=>v.toFixed(2)),'faces',c,'texels',k);
tex.setImage(await sharp(p,{raw:{width:w,height:h,channels:3}}).webp({quality:88}).toBuffer()).setMimeType('image/webp');await io.write(out,d);
