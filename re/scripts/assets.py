"""Decoders for DinoPark Tycoon ACT (sprites) and PIC (pictures)."""
import struct
from img import G
u16=lambda d,o:struct.unpack_from('<H',d,o)[0]; u32=lambda d,o:struct.unpack_from('<I',d,o)[0]
def pic(name):
    d=open(G+name,'rb').read(); assert d[:4]==b'UNCP'
    n=u32(d,4)//4-1; out=[]
    for i in range(n):
        o=u32(d,4+4*i); ln=u32(d,o); p=o+4; w,h=u16(d,p),u16(d,p+2); pal=d[p+4:p+4+768]; p+=4+768; c=u16(d,p); p+=2
        stride=w+(w&1); need=stride*h; b=bytearray(); src=d[p:o+4+ln]
        if w<0x41: b+=src[:c]
        else:
            k=0
            while k<len(src) and len(b)<need:
                x=src[k]
                if x<0x80: b+=src[k+1:k+2+x]; k+=2+x
                else: b+=bytes([src[k+1]])*(257-x); k+=2
        out.append(dict(w=w,h=h,stride=stride,pal=pal,px=bytes(b),off=o,len=ln,c=c,end=k if w>=0x41 else c,src=len(src)))
    return out
def act(name):
    d=open(G+name,'rb').read(); m=d[:4]; n=u16(d,4); p=6
    if m==b'UNC2': size=u32(d,p); p+=4
    else: size=None
    na,ab=u16(d,p),u16(d,p+2); p+=4; S=[]
    for i in range(n):
        w,h,x0,x1,y0,y1,cl,pl=struct.unpack_from('<8H',d,p); p+=16
        ctl=d[p:p+cl]; px=d[p+cl:p+cl+pl]; p+=cl+pl
        S.append(dict(w=w,h=h,x0=x0,x1=x1,y0=y0,y1=y1,ctl=ctl,px=px))
    actors=[]; q=p
    for i in range(na):
        l=u16(d,q); actors.append(d[q+2:q+2+l]); q+=2+l
    return dict(magic=m,n=n,size=size,sprites=S,actors=actors,ab=ab,end=q,artend=p,flen=len(d))
def blit(s):
    """-> bytes w*h, 256 (None) for transparent"""
    w,h=s['w'],s['h']; g=[[None]*w for _ in range(h)]; x=y=k=0
    for b in s['ctl']:
        if b==0: break
        if b&0x80: y+=1; x=0
        c=b&0x3f
        if b&0x40:
            for j in range(c):
                if y<h and x+j<w: g[y][x+j]=s['px'][k+j]
            k+=c
        x+=c
    return g,(x,y,k)
