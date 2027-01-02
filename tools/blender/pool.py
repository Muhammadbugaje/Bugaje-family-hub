"""Lays the mirror picture into the water of every frame of the walk, and writes what the site needs.
python3 tools/blender/pool.py d|p FRAMES MIRROR MASK OUT [WIDTH]      the three folders are written by door.py
OUT gets NNN.webp for every second frame. With CAM=1 it also writes the small map of the water and prints the cameras as JSON."""
import sys,json,os,numpy as np
from PIL import Image
kind,A,R,K,OUT=sys.argv[1:6];W=int(sys.argv[6]) if len(sys.argv)>6 else dict(d=1200,p=600)[kind];WZ=-.2;cams=json.load(open(K+'/cams.json'));os.makedirs(OUT,exist_ok=True)
load=lambda p,size=None: np.asarray((lambda im: im.resize(size,Image.LANCZOS) if size and im.size!=size else im)(Image.open(p).convert('RGB')),np.float32)/255
rs=np.random.RandomState(3);waves=[(k*np.cos(a),k*np.sin(a),g,p) for k,a,g,p in zip([1.6,2.3,3.1,4.6,6.5,9,13,19],rs.rand(8)*6.28,[.020,.016,.012,.0085,.006,.0042,.003,.0018],rs.rand(8)*6.28)]
def pick(im,x,y):
    h,w=im.shape[:2];x=np.clip(x,0,w-1.001);y=np.clip(y,0,h-1.001);i=x.astype(int);j=y.astype(int);a=(x-i)[...,None];b=(y-j)[...,None];return (im[j,i]*(1-a)+im[j,i+1]*a)*(1-b)+(im[j+1,i]*(1-a)+im[j+1,i+1]*a)*b
wet=[];cells=[]
for n in range(100):
    f=n*2;m=np.clip((load(f'{K}/{f:03}.jpg')[...,0]-.03)/.94,0,1);cells.append(m);full=m.mean();wet.append(int(full>.0012));src=f'{A}/{f:03}.jpg'
    if not os.path.exists(src) or os.path.exists(f'{OUT}/{n:03}.webp'): continue
    im=Image.open(src).convert('RGB');H=round(W*im.size[1]/im.size[0]);B=load(src,(W,H));mir=f'{R}/{f:03}.jpg'
    if os.path.exists(mir) and wet[-1]:
        r=np.asarray(Image.open(mir).convert('RGB').transpose(Image.FLIP_TOP_BOTTOM),np.float32)/255;M=np.clip((load(f'{K}/{f:03}.jpg',(W,H))[...,0]-.04)/.92,0,1);q=np.array(cams[n],np.float32);P,X,Y=q[:3],q[3:6],q[6:9];F=np.cross(Y,X);w=36/q[9]
        gx,gy=np.meshgrid((np.arange(W)+.5)/W-.5,.5-(np.arange(H)+.5)/H);D=F+X*(gx[...,None]*w)+Y*(gy[...,None]*w*H/W);s=(WZ-P[2])/np.minimum(D[...,2],-.004);px=P[0]+D[...,0]*s;py=P[1]+D[...,1]*s;far=np.clip(s/26,0,1)
        sx=np.zeros_like(px);sy=np.zeros_like(px)
        for a,b,g,p in waves: c=np.cos(px*a+py*b+p+f*.045*np.hypot(a,b)**.5*2)*g*np.exp(-s*np.hypot(a,b)*.012);sx+=c*a/np.hypot(a,b)*2;sy+=c*b/np.hypot(a,b)*2
        calm=np.where(py>0,.42,.8);sx*=calm;sy*=calm  # the pond inside lies out of the wind
        h,wd=r.shape[:2];C=pick(r,(gx+.5+sx*.55)*wd,(.5-gy-sy*(.9-.5*far))*h);cos=np.clip(-D[...,2]/np.linalg.norm(D,axis=2),0,1);E=np.clip(.40+.62*(1-cos)**2.2+sy*2.2,0,1)[...,None];deep=np.array([.016,.036,.055],np.float32)+C.mean((0,1))*.05;hi=np.clip(C-.72,0,1)*.5
        B=B*(1-M[...,None])+(C*E+deep*(1-E)+hi)*M[...,None]
    Image.fromarray((np.clip(B,0,1)*255).astype('uint8')).save(f'{OUT}/{n:03}.webp',quality=int(os.environ.get('Q','76')),method=6)
if os.environ.get('CAM'):
    cw,ch=dict(d=(128,80),p=(80,142))[kind];sheet=Image.new('L',(cw*10,ch*10))
    for i,m in enumerate(cells): sheet.paste(Image.fromarray((m*255).astype('uint8')).resize((cw,ch),Image.LANCZOS),(i%10*cw,i//10*ch))
    sheet.save(f'{OUT}-water.webp',quality=82,method=6);json.dump(dict(at=cams,wet=wet),open(f'{OUT}-cams.json','w'),separators=(',',':'));print('wet',sum(wet))
