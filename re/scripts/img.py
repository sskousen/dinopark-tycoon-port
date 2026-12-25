"""Loads DINOPARK.EXE: load image, relocations, data segment."""
import struct,collections,os
G=os.path.abspath(os.environ.get('DINOPARK_DIR') or os.path.join(os.path.dirname(__file__),'../../..'))+'/'
d=open(G+'DINOPARK.EXE','rb').read()
h=struct.unpack('<14H',d[:28])
IMG=d[h[4]*16:]; NR=h[3]
DS=0x2fd3; D=IMG[DS*16:]
rel=[struct.unpack_from('<HH',d,h[12]+4*i) for i in range(NR)]
segs=collections.Counter(struct.unpack_from('<H',IMG,s*16+o)[0] for o,s in rel)
