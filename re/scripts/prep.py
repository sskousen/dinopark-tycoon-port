"""Patch out Borland stack checks in a copy and list candidate function entry points."""
import re,struct,os
from img import *
B=os.path.dirname(__file__)+'/../build/'
e=bytearray(d); n=0
for m in re.finditer(rb'\x39\x26\xda\x3d(.)\x05\x9a',d,re.S): e[m.start()+4]=0xeb; n+=1
open(B+'DINO.EXE','wb').write(e); open(B+'image.bin','wb').write(IMG)
t=set(); code=[s for s in segs if s<DS]
for o,s in rel:
    p=s*16+o
    if IMG[p-3]==0x9a: t.add((struct.unpack_from('<H',IMG,p)[0],struct.unpack_from('<H',IMG,p-2)[0]))
i=0
while True:
    i=IMG.find(b'\x55\x8b\xec',i)
    if i<0 or i>=DS*16: break
    s=max(x for x in code if x*16<=i); t.add((s,i-s*16)); i+=1
open(B+'funcs.txt','w').write('\n'.join('%04x:%04x'%(s+0x1000,o) for s,o in sorted(t)))
print('stack checks patched',n,'functions',len(t))
