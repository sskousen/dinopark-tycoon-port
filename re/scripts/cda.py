"""compact disassembly: cda.py SEG:OFF LEN  (Ghidra segments)"""
import sys,re
from img import *
from capstone import *
md=Cs(CS_ARCH_X86,CS_MODE_16); md.skipdata=True
s,o=sys.argv[1].split(':'); s=int(s,16)-0x1000; o=int(o,16); n=int(sys.argv[2])
B=DS*16
def st(v):
    b=IMG[B+v:B+v+60]; e=b.find(b'\0')
    if e>1 and all(32<=c<127 for c in b[:e]): return repr(b[:e].decode())
names={'2051:1ab2':'fmt_money','1986:b':'getstr','0:5be8':'sprintf','108c:28b2':'msgbox','108c:536':'TEXT','108c:4f5':'textw','108c:466':'lineh','108c:433':'setfont','ee8:97a':'fill','ee8:1180':'spr2pg','b27:1120':'SPR','b27:857':'hitfind','b27:702':'hitadd','b27:7de':'hitset','0:1b4d':'rand','0:172f':'LDIV','108c:22db':'btnbox','b27:10cc':'dirty','0:5c4e':'x'}
out=[]; bs=IMG[s*16+o:s*16+o+n]
for i in md.disasm(bs,o):
    t=(i.mnemonic+' '+i.op_str).replace('word ptr ','w').replace('byte ptr ','b').replace('0x','')
    m=re.match(r'lcall ([0-9a-f]+), ([0-9a-f]+)',t)
    if m: k=m[1]+':'+m[2]; t='CALL '+names.get(k,k)
    m=re.match(r'mov (?:ax|dx|w\[.*\]), ([0-9a-f]{3,4})$',t)
    if m:
        q=st(int(m[1],16))
        if q: t+=' '+q
    if i.mnemonic[0]=='j' or 'loop' in i.mnemonic: t='%x> '%i.address+t
    out.append(t)
print('; '.join(out))
