// match.mjs <full.glb> <light.glb> <out.glb> [metal 0..1] [amber]: brings a full model's colour to the one its light version has.
// Mean of the dark and coloured parts (the bright neutral and the hot orange parts are left alone), channel by channel; and less metal. KIT=<node_modules>
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const req=createRequire(process.env.KIT+'/x.js'),load=async n=>import(pathToFileURL(req.resolve(n)));
const {NodeIO}=await load('@gltf-transform/core'),{ALL_EXTENSIONS}=await load('@gltf-transform/extensions'),{MeshoptDecoder,MeshoptEncoder}=await load('meshoptimizer'),sharp=(await load('sharp')).default;
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [full,light,out,metal='0.35',amber]=process.argv.slice(2),mat=d=>d.getRoot().listMaterials()[0];
const body=(r,g,b)=>{const m=Math.max(r,g,b),n=Math.min(r,g,b);return m>14&&!(m>150&&m-n<40)&&!(r>150&&r>b*1.5)};
const raw=async(t,s)=>{const i=sharp(t.getImage()).removeAlpha();return (s?i.resize(s):i).raw().toBuffer({resolveWithObject:true})};
const mean=d=>{const s=[0,0,0];let n=0;for(let i=0;i<d.length;i+=3)if(body(d[i],d[i+1],d[i+2])){for(let k=0;k<3;k++)s[k]+=d[i+k];n++}return s.map(v=>v/n)};
const F=await io.read(full),L=await io.read(light),tex=mat(F).getBaseColorTexture();
const a=mean((await raw(tex,1024)).data),b=mean((await raw(mat(L).getBaseColorTexture(),1024)).data),gain=b.map((v,k)=>Math.min(2.2,Math.max(.6,v/a[k])));
console.log('full',a.map(Math.round),'light',b.map(Math.round),'gain',gain.map(v=>+v.toFixed(2)),'metal',mat(F).getMetallicFactor(),!!mat(F).getMetallicRoughnessTexture(),'light metal',mat(L).getMetallicFactor(),!!mat(L).getMetallicRoughnessTexture());
const {data:p,info}=await raw(tex);const S=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<p.length;i+=3){const r=p[i],g=p[i+1],b=p[i+2],m=Math.max(r,g,b),s=(m-Math.min(r,g,b))/(m||1); // soft edges: pale parts and hot light fade out of it
 const w=(1-S(80,140,m)*(1-S(.12,.32,s)))*(1-S(120,170,r)*S(1.3,1.7,r/(b||1)));for(let k=0;k<3;k++)p[i+k]=Math.min(255,p[i+k]*(1+(gain[k]-1)*w));}
if(amber)for(let i=0;i<p.length;i+=3){const r=p[i],g=p[i+1],b=p[i+2];if(r>70&&r>1.6*b&&r>1.45*g){const w=Math.min(1,(r/(g+1)-1.45)/.4);p[i+1]=g+(r*.56-g)*w;p[i+2]=b+(r*.12-b)*w;}} // a core that came red: amber as in the picture
tex.setImage(await sharp(p,{raw:{width:info.width,height:info.height,channels:3}}).webp({quality:88}).toBuffer()).setMimeType('image/webp');
mat(F).setMetallicFactor(+metal);await io.write(out,F);
