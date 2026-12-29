# The pictures cut to what is on them, and their shapes (docs/cards.md): python3 tools/cards/crop.py <pictures folder>
import sys,glob,json,os
from multiprocessing import Pool
from PIL import Image
D=sys.argv[1];os.makedirs(D+'/cut',exist_ok=True)
def f(p):
    a=Image.open(p).convert('RGBA');a=a.crop(a.getchannel('A').point(lambda v:255*(v>12)).getbbox());n=os.path.basename(p)[:-4];a.save(f'{D}/cut/{n}.png',compress_level=1);return n,round(a.width/a.height,4)
if __name__=='__main__':
    with Pool() as P: json.dump(dict(P.map(f,sorted(glob.glob(D+'/*.png')))),open(D+'/cut/shapes.json','w'))
