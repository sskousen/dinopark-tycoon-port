"""sheet.py out.png PIC:NAME[:i,j] | ACT:NAME:PICNAME[:palidx] ..."""
import sys
from assets import *
from PIL import Image,ImageDraw
def img(i):
    im=Image.new('P',(i['w'],i['h'])); im.putdata([ (i['px']+bytes(99999))[y*i['stride']+x] for y in range(i['h']) for x in range(i['w'])]); im.putpalette([min(255,v*255//63) for v in i['pal']]); return im.convert('RGB')
def spr(s,pal):
    g,_=blit(s); im=Image.new('RGB',(s['w'],s['h']),(255,0,255)); 
    for y,r in enumerate(g):
        for x,v in enumerate(r):
            if v is not None: im.putpixel((x,y),tuple(min(255,c*255//63) for c in pal[v*3:v*3+3]))
    return im
ims=[]
for a in sys.argv[2:]:
    p=a.split(':')
    if p[0]=='PIC':
        L=pic(p[1]); idx=[int(x) for x in p[2].split(',')] if len(p)>2 else range(len(L)); ims+=[('%s %d'%(p[1],i),img(L[i])) for i in idx]
    else:
        pal=pic(p[2])[int(p[3]) if len(p)>3 else 0]['pal']; ims+=[(str(i),spr(s,pal)) for i,s in enumerate(act(p[1])['sprites'])]
W=1300; x=y=rh=0; pos=[]
for n,im in ims:
    w=max(im.width,24)+4
    if x+w>W: x=0;y+=rh+14;rh=0
    pos.append((x,y)); x+=w; rh=max(rh,im.height)
S=Image.new('RGB',(W,y+rh+14),(60,60,60)); d=ImageDraw.Draw(S)
for (n,im),(x,y) in zip(ims,pos): d.text((x,y),n,fill=(255,255,0)); S.paste(im,(x,y+12))
S.save(sys.argv[1]); print(S.size)
