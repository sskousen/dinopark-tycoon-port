import sys,struct
from img import *
B=DS*16 if not isinstance(D,int) else D*16
STR={}
def cstr(o):
    e=IMG.index(b'\0',B+o); return IMG[B+o:e].decode('cp437')
def w(o,n=1,f='h'): return struct.unpack_from('<%d%s'%(n,f),IMG,B+o)
if __name__=='__main__':
    for a in sys.argv[1:]:
        o,f,n,k=(a.split(',')+['','','',''])[:4]; o=int(o,16); n=int(n or 1); k=int(k or 0); f=f or 'h'
        if f=='s': print(a,repr(cstr(o))); continue
        sz=struct.calcsize('<'+f)
        v=[struct.unpack_from('<'+f,IMG,B+o+i*sz) for i in range(n)]
        v=[x[0] if len(x)==1 else x for x in v]
        if k:
            for i in range(0,n,k): print('%s+%d'%(a.split(',')[0],i),v[i:i+k])
        else: print(a,v)
