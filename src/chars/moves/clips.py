# Moves from Rodin's rigged GLBs as plain numbers, bones renamed to ours: the <clips.json> of bake-more.mjs (docs/characters.md, "More moves").
#   python3 -I src/chars/moves/clips.py <out.json> <a.glb> [<b.glb> ...]
import sys,json,struct,re
from array import array
N=dict(Hips='Hip',Spine='Waist',Spine1='Spine01',Spine2='Spine02',Neck='NeckTwist01',Shoulder='Clavicle',Arm='Upperarm',ForeArm='Forearm',Hand='Hand',UpLeg='Thigh',Leg='Calf',Foot='Foot',ToeBase='ToeBase')
def nm(n):
    m=re.match(r'^(Left|Right)Hand(Thumb|Index|Middle|Ring|Pinky)(\d)$',n)
    if m:return m[1][0]+'_'+m[2].replace('Middle','Mid')+m[3]
    m=re.match(r'^(Left|Right)(\w+)$',n)
    if m and m[2] in N:return m[1][0]+'_'+N[m[2]]
    return N.get(n,n)
out=[]
for f in sys.argv[2:]:
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=28+n
    def rd(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and not v.get('byteStride')
        o=B+v.get('byteOffset',0)+a.get('byteOffset',0);k={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]*a['count']
        return [round(x,5) for x in array('f',b[o:o+4*k])]
    for a in j['animations']:
        out.append(dict(name=a['name'],tracks=[dict(bone=nm(j['nodes'][c['target']['node']]['name']),path=c['target']['path'],t=rd(a['samplers'][c['sampler']]['input']),v=rd(a['samplers'][c['sampler']]['output'])) for c in a['channels']]))
out.sort(key=lambda a:a['name']);json.dump(out,open(sys.argv[1],'w'));print(len(out),{t['path'] for a in out for t in a['tracks']})
