"""Condense build/c/*.c to build/d/*.c: inline strings, apply names.txt."""
import re,glob,os,struct
from img import *
R=os.path.abspath(os.path.dirname(__file__)+'/..')+'/'
s=open(G+'STRINGS.DAT','rb').read()+b'\n'; n=struct.unpack_from('<I',s)[0]//4
STR=[s[o:s.index(b'\n',o)].decode('latin1') for o in struct.unpack_from('<%dI'%n,s)]
open(R+'build/strings.txt','w').write('\n'.join('%d\t%s'%x for x in enumerate(STR)))
N={}
for l in open(R+'scripts/names.txt'):
    p=l.split()
    if len(p)>=2: N[p[0]]=p[1]
def ds(o):
    if not 0x3d00<=o<0x7600: return None
    e=D.find(b'\0',o); t=D[o:e]
    if len(t)>=2 and all(32<=c<127 or c in(10,13) for c in t) and D[o-1]<32: return t.decode()
def lit(m):
    x=ds(int(m.group(1),16)); return m.group(0)+('/*%s*/'%x.replace('\n','\\n') if x else '')
CASE={}
for l in open(R+'build/switches.txt'):
    for i,x in enumerate(l.split()[1:]):
        a,b=x.split(':'); CASE.setdefault(int(a,16)*16+int(b,16),[]).append(i)
os.makedirs(R+'build/d',exist_ok=True)
T=r'(undefined\w*|int|uint|char|byte|bool|long|ulong|code|uchar|ushort|short|sbyte|dword|word|u8|u16|u32)'
for p in glob.glob(R+'build/c/*.c'):
    t=open(p).read()
    for a,b in (('_DAT_3fd3_','g_'),('DAT_3fd3_','g_'),('__cdecl16far',''),('undefined2','u16'),('undefined1','u8'),('undefined4','u32'),('(u16 *)&','&'),('(char *)s_','s_')): t=t.replace(a,b)
    t=re.sub(r'\b0x([4-7][0-9a-f]{3}|3[d-f][0-9a-f]{2})\b(?!:)',lit,t)
    o=[]
    for l in t.split('\n'):
        l=l.rstrip()
        if not l.strip() or l.strip() in '{}' or 'WARNING' in l: continue
        if re.match(r'^  '+T+r'\b [*\w\[\] ,()]+;$',l): continue
        o.append(re.sub(r'^( +)',lambda m:' '*(len(m.group(1))//2),l))
    t='\n'.join(o)
    t=re.sub(r'FUN_([0-9a-f]{4})_([0-9a-f]{4})',lambda m:N.get('f'+m.group(1)+m.group(2),'f'+m.group(1)+m.group(2)),t)
    t=re.sub(r'\bg_([0-9a-f]{4})\b',lambda m:N.get(m.group(0),m.group(0)),t)
    t=re.sub(r'\bgetstr\((0x[0-9a-f]+|\d+)\)',lambda m:'S%d"%s"'%(int(m.group(1),0),STR[int(m.group(1),0)][:60] if int(m.group(1),0)<len(STR) else '?'),t)
    t=re.sub(r',?0x3fd3\b','',t)
    t=re.sub(r'case 0x([0-9a-f]+):',lambda m:'case IDX %s:'%CASE.get(int(m.group(1),16),m.group(1)),t)
    t=t.replace('(u32)*(u16 *)','')
    P=r'\(?\(int\)VARS(?:\._0_2_)?'
    t=re.sub(r'CONCAT22\(\*\(u16 \*\)\(\(int\)VARS \+ (0x[0-9a-f]+|\d+)\),\s*\*\(u16 \*\)\(\(int\)VARS \+ (0x[0-9a-f]+|\d+)\)\)',lambda m:'V[%d]'%(int(m.group(2),0)//4),t)
    t=re.sub(r'\*\((?:int|uint|u16) \*\)\(\(int\)VARS \+ (0x[0-9a-f]+|\d+)\)',lambda m:'V[%d]%s'%(int(m.group(1),0)//4,'.hi' if int(m.group(1),0)%4 else ''),t)
    t=re.sub(r'CONCAT22\((\w+)_hi,\1\)',r'\1',t)
    t=re.sub(r'\n +\w+ = \(u16\)\(\(ulong\)VARS >> 0x10\);','',t)
    open(R+'build/d/'+os.path.basename(p),'w').write(t)
