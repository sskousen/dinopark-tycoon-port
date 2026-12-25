import struct,sys,glob,os,wave
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')
s8=lambda v:(v+128)%256-128
def dec(b):
    size,rate,frame,_,_2=struct.unpack_from('<HHBBH',b,0); o=[b[8]]; p=9; prev=b[8]; clip=0
    while len(o)<size:
        c=b[p];p+=1
        if c&0x80: prev=(c<<1)&255;o.append(prev)
        elif c&0x40: o+= [prev]*(c&63)
        else:
            m=c>>4;s=(c&15)+1;bits=1 if m==1 else 2 if m==2 else 4
            half=1<<(bits-1); T=[s8(-s*(half-i)) for i in range(half)]+[s8(s*(i+1)) for i in range(half)]
            for _ in range(frame*bits//8):
                v=b[p];p+=1
                for k in range(8//bits):
                    d=(v>>(8-bits*(k+1)))&((1<<bits)-1); q=prev+T[d]
                    if q<0 or q>255: clip+=1
                    prev=max(0,min(255,q)); o.append(prev)
    return bytes(o),rate,p,size,frame,clip
if __name__=='__main__':
    for f in sorted(glob.glob(G+'/*.ABT')):
        b=open(f,'rb').read()
        try: o,r,p,s,fr,c=dec(b); print(os.path.basename(f),'rate',r,'n',len(o)-s,'left',len(b)-p,'clip',c,'frame',fr)
        except Exception as e: print(os.path.basename(f),repr(e))
