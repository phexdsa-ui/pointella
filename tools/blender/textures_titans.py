# The bosses' works, lit in rose instead of amber: python3 textures_titans.py <folder>, after textures.py
import sys, shutil, numpy as np
from PIL import Image
O=sys.argv[1];t=np.asarray(Image.open(O+'/tech-e.png').convert('RGB')).astype(np.float32)/255;l=t.max(-1)
Image.fromarray((np.clip(np.stack([l*.90,l*.10+(l>.9)*.15,l*.80],-1),0,1)*255).astype(np.uint8)).save(O+'/techr-e.png')
for k in ('','-n','-r'): shutil.copy(O+f'/tech{k}.png',O+f'/techr{k}.png')
Image.fromarray((np.stack([np.full((256,256),k) for k in (1.,.80,.97)],-1)*255).astype(np.uint8)).save(O+'/hot-e.png')   # a white-hot middle
