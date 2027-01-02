"""Packs the distances drawn by door.py (DEPTH=1) into the one small picture the site reads.
python3 tools/blender/near.py d|p DEPTHS OUT.webp"""
import sys,numpy as np
from PIL import Image
k,A,O=sys.argv[1:4];w,h=dict(d=(192,120),p=(112,199))[k];o=Image.new('L',(w*10,h*10))
for n in range(100):
    a=np.sqrt(np.clip(np.asarray(Image.open(f'{A}/{n*2:03}.png'),np.float32)/65535,0,1))
    o.paste(Image.fromarray((np.asarray(Image.fromarray(a).resize((w,h),Image.BILINEAR))*255+.5).astype('uint8')),(n%10*w,n//10*h))
o.save(O,quality=90,method=6)
