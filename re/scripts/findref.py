import sys
from img import *
# find raw little-endian disp16 occurrences in code
v=int(sys.argv[1],16); b=bytes([v&255,v>>8])
i=0
while True:
    i=IMG.find(b,i)
    if i<0: break
    if IMG[i-2:i].hex() in('ff06','8306','a100') or IMG[i-1] in(0x06,0xa1,0xa3) or IMG[i-2]==0x83:
        print(hex(i),IMG[i-4:i+5].hex())
    i+=1
