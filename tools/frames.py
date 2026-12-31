"""Turns finished door renders into the site's pictures. python3 tools/frames.py <render folder>"""
import sys,os,shutil,glob
from PIL import Image
S=sys.argv[1]; P=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public/gate')
for k in 'dp':
    for f in sorted(glob.glob(f'{S}/{k}/*.jpg')):
        try: Image.open(f).convert('RGB').save(f"{P}/{k}/{os.path.basename(f)[:3]}.webp",quality=74)
        except OSError: pass
for a,b in(('000','night'),('063','court')):
    if os.path.exists(f'{S}/s/{a}.jpg'): shutil.copy(f'{S}/s/{a}.jpg',f'{P}/{b}.jpg')
print({k:len(os.listdir(f'{P}/{k}')) for k in 'dp'})
