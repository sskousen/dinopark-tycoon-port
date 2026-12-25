"""Locate Borland jump tables. Output: jmpaddr target target ..."""
import re,struct,os
from img import *
code=sorted(s for s in segs if s<DS)+[DS]
out=[];odd=[]
def sg(p): return max(x for x in code if x*16<=p)
for m in re.finditer(rb'\x2e\xff(\xa7(..)|\x67(.))',IMG[:DS*16],re.S):
    p=m.start(); s=sg(p); base=s*16; w=lambda o:struct.unpack_from('<H',IMG,base+o)[0]
    if m.group(2):
        t=struct.unpack('<H',m.group(2))[0]; pre=IMG[p-14:p]
        n=None
        k=pre.rfind(b'\x83\xfb')
        if k>=0: n=pre[k+2]+1
        else:
            k=pre.rfind(b'\x3d')
            if k>=0: n=struct.unpack_from('<H',pre,k+1)[0]+1
        if n is None or n>300: odd.append('%04x:%04x %s'%(s+0x1000,p-base,pre.hex(' '))); continue
        T=[w(t+2*i) for i in range(n)]
    else:
        dd=m.group(3)[0]; pre=IMG[p-24:p]; k=re.search(rb'\xb9(..)\xbb(..)\x2e\x8b\x07',pre,re.S)
        if not k: odd.append('%04x:%04x %s'%(s+0x1000,p-base,pre.hex(' '))); continue
        n,t=struct.unpack('<H',k.group(1))[0],struct.unpack('<H',k.group(2))[0]
        assert dd==2*n; T=[w(t+2*n+2*i) for i in range(n)]; V=[w(t+2*i) for i in range(n)]
        print('sparse %04x:%04x'%(s+0x1000,p-base),['%x:%x'%x for x in zip(V,T)])
    out.append('%04x:%04x '%(s+0x1000,p-base)+' '.join('%04x:%04x'%(s+0x1000,x) for x in T))
open(os.path.dirname(__file__)+'/../build/switches.txt','w').write('\n'.join(out))
print(len(out),'tables; unresolved',odd)
