import numpy as np,json,base64
from PIL import Image
from scipy.ndimage import zoom
V=np.fromfile('faces.bin','<f4').reshape(-1,9)
faces=[];boxes=[];end=0
def add(i,n,id):
 a=V[i:i+n];lo=a[:,:3].min(0);hi=a[:,:3].max(0)
 norm=a[:,3:6].mean(0);axis=abs(norm).argmax();u,v=[[2,1],[0,2],[0,1]][axis]
 c=''.join('%02x'%x for x in np.rint(a[0,6:]*255).astype(int))
 faces.append((i,n,id,lo,hi,norm,axis,u,v,c))
for k,(i,n) in enumerate(json.load(open('boxes.json'))):
 for start in range(end,i,288):add(start,288,-1)
 a=V[i:i+6*n,:3];boxes.append([a.min(0),a.max(0)])
 for j in range(6):add(i+n*j,n,k)
 end=i+n*6
if end<len(V):add(end,len(V)-end,-1)
boxes=np.array(boxes);L,H=boxes[:,0],boxes[:,1]
def pack(scale):
 sizes=[]
 for i,n,k,l,h,N,a,u,v,c in faces:
  r=scale*(1.8 if c=='568538' and a==1 and N[a]>0 else 1)
  if k<0 or N[a]<0 and a==1 and l[1]<.01 or (h-l)[[u,v]].prod()<.002:r=0
  sizes.append((max(3,int((h[u]-l[u])*r)),max(3,int((h[v]-l[v])*r))))
 x=y=row=0;maps=[None]*len(faces)
 for j in sorted(range(len(sizes)),key=lambda j:-sizes[j][1]):
  w,h=sizes[j]
  if x+w+8>4096:y+=row;x=row=0
  if y+h+8>4096:return
  maps[j]=x+4,y+4,w,h;x+=w+8;row=max(row,h+8)
 return maps
for s in range(215,70,-5):
 maps=pack(s)
 if maps:break
print('scale',s,flush=True)
rng=np.random.default_rng(154)
atlas=np.zeros((4096,4096,3),'uint8');UV=[]
wood='c28a4c ad7747 52372b 845540 744733 80513b 946141 70412c 85573f 724832 956549 b88252 a67e55'.split()
fabric='a61933 514440 756461 4b4041 806d64 554748 f3a088 efebe6 fdfdf9 dacfbf b5a99a'.split()
for (i,n,k,l,h,N,a,u,v,c),(x,y,w,d) in zip(faces,maps):
 mid=(l+h)/2;X,Y,Z=mid
 bath=(-2.3<X<.07 and .68<Z<3.01 and k>=0 and (c=='fffaf0' and (a==2 and ((Z<1 and N[a]>0) or (Z>2 and N[a]<0)) or a==0 and (X< -1.9 and N[a]>0 or X>-.1 and N[a]<0 or abs(X+.98)<.02)) or c in ['c79f81','d9b699']))
 tile=bath or c in ['d9bfa1','dcc5a8','bcae99','ede5d9']
 m=4 if tile else 1 if c in wood else 2 if c in fabric or c=='568538' else 5 if c in ['a6b0b5','23323c','27303a','bdd0d3','bbcdd2','a9adae'] else 3 if c in ['f6f4ed','e8ebea','d4d6d5'] else 0
 UV.append([n,x,y,w,d,u,v,m])
 rgb=np.array(list(bytes.fromhex(c)),float)
 if bath:rgb=np.array([222,187,159]) if a!=1 else rgb
 U=np.linspace(l[u],h[u],w)[None,:];B=np.linspace(l[v],h[v],d)[:,None]
 def noise(rx,ry=None):
  if ry is None:ry=rx
  sh=(max(2,int(d/ry)),max(2,int(w/rx)))
  return zoom(rng.normal(size=sh),(d/sh[0],w/sh[1]),order=1)
 light=np.ones((d,w))*(.938+.05*N[1]+.038*N[2]-.022*N[0])
 if k>=0 and w*d>12:
  grain=rng.normal(size=(d,w))
  if c=='bbced4':
   light+=.09*(B-1.5)+.055*np.cos(6*U+2*B)+.015*grain
   light+=.065*np.exp(-((U+.36*B-2.88)/.09)**2)
  elif c=='568538':
   light+=.165*grain+.107*noise(1.3,4)+.052*noise(15)+.03*np.sin(U*7)
  elif tile:
   step=.3 if bath else .6
   light+=grain*.014+.028*noise(11)+.033*noise(46)
   if c!='ede5d9':
    du=np.abs((U+.014+step/2)%step-step/2);dv=np.abs((B+step/2)%step-step/2)
    light-=.22*np.maximum(0,1-np.minimum(du,dv)*s*.94)
    light+=.018*np.sin(np.floor((U+.014)/step)*34+np.floor(B/step)*17)
  elif m==1:
   long=B if d>=w else U;short=U if d>=w else B
   light+=.07*(noise(1.5,33) if d>=w else noise(33,1.5))+.044*np.sin(short*335+3*np.sin(long*5+short*19))+.023*grain+.04*noise(13)
  elif m==2:
   rug=c in ['514440','4b4041','806d64','554748','756461']
   light+=grain*(.104 if rug else .04)+.022*(np.sin(U*407)+np.cos(B*399))+.036*noise(9,22)
   if not rug:light+=.024*np.sin(B*35+noise(21)*2+U*6)
  else:light+=grain*.012+.009*noise(9)
  # Local ambient occlusion and broad shadows from nearby furniture.
  if w*d>300:
   p=h[a] if N[a]>0 else l[a]
   near=(L[:,a]-p if N[a]>0 else p-H[:,a])
   far=(H[:,a]-p if N[a]>0 else p-L[:,a])
   sel=(near<.62)&(far>.012)&(L[:,u]<h[u]+.45)&(H[:,u]>l[u]-.45)&(L[:,v]<h[v]+.45)&(H[:,v]>l[v]-.45)
   shade=np.zeros_like(light)
   for j in np.where(sel)[0]:
    if j==k:continue
    gap=max(0,near[j]);radius=.07+.24*gap
    du=np.maximum(0,np.maximum(L[j,u]-U,U-H[j,u]));dv=np.maximum(0,np.maximum(L[j,v]-B,B-H[j,v]))
    amp=(.28 if a==1 else .22)*np.exp(-gap*2.7)*min(1,(far[j]-near[j])/.07)
    shade=np.maximum(shade,amp*np.exp(-(du**2+dv**2)/radius**2))
   light-=shade
   if a!=1:light-=.12*np.exp(-B*4)+.07*np.exp(-abs(2.65-B)*4)
   if a==1 and N[1]>0 and Y<.03:
    for xx,zz,wx,wz in [(1.192,-4.104,.73,.42),(.659,-.48,.55,.82),(2.76,1.64,.55,1.1),(-.665,-.36,.59,1.1),(-2.6,-.36,.75,1.1)]:
     light-=.22*np.exp(-((U-xx)/wx)**4-((B-zz)/wz)**4)
   if a==2 and c=='fffaf0' and Z< -2.8:light-=.09*np.exp(-abs(B-1.48)*2)
 tex=np.clip(light[:,:,None]*rgb,0,255).astype('uint8')
 atlas[y-4:y+d+4,x-4:x+w+4]=np.pad(tex,((4,4),(4,4),(0,0)),mode='edge')
Image.fromarray(atlas).save('atlas.webp',quality=88,method=5)
open('uv.js','w').write("export default '"+base64.b64encode(np.array(UV,'<u2').tobytes()).decode()+"'\n")
