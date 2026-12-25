"""da.py SEG:OFF LEN  -- linear 16-bit disassembly (segments as Ghidra shows them, +0x1000)"""
import sys
from img import *
from capstone import *
s,o=sys.argv[1].split(':'); s=int(s,16)-0x1000;o=int(o,16);n=int(sys.argv[2],0)
md=Cs(CS_ARCH_X86,CS_MODE_16); p=s*16+o
while n>0:
    k=0
    for i in md.disasm(IMG[p:p+n],o): print('%04x %-6s %s'%(i.address,i.mnemonic,i.op_str)); k+=i.size
    if k==0: k=1; print('%04x db %02x'%(o,IMG[p]))
    p+=k;o+=k;n-=k
