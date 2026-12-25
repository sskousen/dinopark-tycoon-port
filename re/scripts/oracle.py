"""Runs the original simulation routines (real machine code from DINOPARK.EXE) in an x86
emulator on random game states and records state before/after, for the TypeScript tests.
usage: oracle.py layout.json out.json [cases]"""
import sys,json,random,struct,os
sys.path.insert(0,os.path.dirname(__file__))
from img import IMG,DS,rel,G
from unicorn import *
from unicorn.x86_const import *
LAY=json.load(open(sys.argv[1])); N=int(sys.argv[3]) if len(sys.argv)>3 else 60
LOAD=0x100; SZ={'i32':4,'i16':2,'u8':1,'pens':20}; FM={'i32':'i','i16':'h','u8':'B'}
mu=Uc(UC_ARCH_X86,UC_MODE_16); mu.mem_map(0,0x110000)
im=bytearray(IMG)
for o,s in rel:
    a=s*16+o; struct.pack_into('<H',im,a,(struct.unpack_from('<H',im,a)[0]+LOAD)&0xffff)
im=bytes(im); DB=(LOAD+DS)*16; SS=0x8000; VSEG=0x7000; RET=0x9000
V=open(G+'VARS.DAT','rb').read()[:360]
def rel_(seg,off): return (LOAD+seg-0x1000)*16+off   # ghidra segment -> linear
msgs=[]; last=[0]; events=[]
def w(o,f,*v): mu.mem_write(DB+o,struct.pack('<'+f,*v))
def r(o,f): return struct.unpack('<'+f,mu.mem_read(DB+o,struct.calcsize('<'+f)))
def far_ret(ax=0,dx=0):
    ss=mu.reg_read(UC_X86_REG_SS); sp=mu.reg_read(UC_X86_REG_SP)
    ip,cs=struct.unpack('<HH',mu.mem_read(ss*16+sp,4))
    mu.reg_write(UC_X86_REG_AX,ax); mu.reg_write(UC_X86_REG_DX,dx); mu.reg_write(UC_X86_REG_SP,(sp+4)&0xffff)
    mu.reg_write(UC_X86_REG_CS,cs); mu.reg_write(UC_X86_REG_IP,ip)
def arg(n):
    ss=mu.reg_read(UC_X86_REG_SS); sp=mu.reg_read(UC_X86_REG_SP); return struct.unpack('<H',mu.mem_read(ss*16+sp+4+2*n,2))[0]
S={rel_(0x2986,0xb):'getstr',rel_(0x208c,0x28b2):'msgbox',rel_(0x1000,0x5be8):'sprintf',rel_(0x23e4,0x3670):'park',rel_(0x2d29,0x592):'park',rel_(0x280b,0x51d):'over'}
REAL={0x391f,0x37d5,0x1000,0x1b27}
def ranges():
    out=[]
    import glob,re
    segs=sorted(int(os.path.basename(f)[:4],16) for f in glob.glob(os.path.join(os.path.dirname(__file__),'../build/d/*.c')))
    for i,s in enumerate(segs):
        out.append((rel_(s,0),rel_(segs[i+1],0) if i+1<len(segs) else (LOAD+DS)*16,s))
    return out
RNG=ranges(); SPEC={rel_(0x3373,0x2369):(0x3373,0x2369),rel_(0x23e4,0x422f):1,rel_(0x3373,0x1b87):1}
allow=[0]
def code(mu,a,size,ud):
    n=S.get(a)
    if n:
        if n=='getstr': last[0]=arg(0); far_ret(0x7f00,VSEG); return
        if n=='msgbox': msgs.append(last[0])
        elif n!='sprintf': events.append(n)
        far_ret(0 if n!='sprintf' else 1); return
    if a in SPEC: return
    for lo,hi,s in RNG:
        if lo<=a<hi:
            if s in REAL: return
            if s==0x3373 and 0x2369<=a-lo<0x23d2 or s==0x3373 and 0x1b87<=a-lo<0x1bfa or s==0x23e4 and a-lo>=0x422f or s==0x280b and a-lo<0xa or s==0x3e06 and a-lo<0x12 or s==0x2d29 and 0x6f<=a-lo<0xee: return
            events.append('%x:%x'%(s,a-lo)); far_ret(0); return
mu.hook_add(UC_HOOK_CODE,code)
rnd=random.Random(int(sys.argv[4]) if len(sys.argv)>4 else 1993)
def dump():
    o={}
    for k,t,n,a in LAY:
        if t=='pens': o[k]=[list(r(a+20*i,'10h')) for i in range(n)]
        else: v=r(a,'%d%s'%(n,FM[t])); o[k]=v[0] if n==1 else list(v)
    return o
def ri(a,b): return rnd.randint(a,b)
def randomize():
    def sf(k,v):
        for q,t,n,a in LAY:
            if q==k: w(a,('%d%s'%(n,FM[t])),*(v if n>1 else [v])); return
        raise KeyError(k)
    mode=ri(0,5); rich=ri(0,2)
    for k,t,n,a in LAY:
        if t=='i32' and n==60: sf(k,[ri(0,90000) if i<36 else 0 for i in range(60)])
        if t=='i16' and n==60: sf(k,[ri(0,3) for i in range(60)])
    cash=ri(-200,3000) if rich==0 else ri(3000,90000) if rich==1 else ri(90000,3000000); sf('cash',cash); sf('cash2',cash)
    sf('loan',rnd.choice([0,0,5000,4950,ri(1,5000)])); sf('monthStart',ri(0,90000)); sf('yearStart',ri(0,90000))
    m=ri(0,11); sf('month',m); sf('season',m//3); sf('year',ri(0,4)); sf('weekInQ',ri(0,12)); sf('day',ri(0,27)); sf('dow',ri(0,6))
    sf('land',ri(0,2)); sf('land2',0)
    pens=[]
    for i in range(10):
        g=struct.unpack_from('<5h',IMG,DS*16+0x439c+20*i); own=rnd.random()<.7; occ=own and rnd.random()<.75
        pens.append(list(g)+[ri(-1,2) if own else -2,ri(0,1) if own else 0,ri(0,18) if occ else -1,ri(1,3) if occ else 0,int(occ and rnd.random()<.15)])
    for i,p in enumerate(pens): w(0x439c+20*i,'10h',*p); w(0xba8a+20*i,'10h',*p)
    st=[0]*6 if mode==0 else [ri(0,3),ri(0,2),ri(0,3),ri(0,4),ri(0,8),ri(0,3)]
    sf('staff',st); sf('staff2',st)
    fd=[rnd.choice([0,ri(0,40),ri(0,999)]) for _ in range(9)]; sf('food',fd); sf('food2',fd)
    sd=[ri(0,3) for _ in range(4)]; sf('stands',sd); sf('stands2',sd); sf('ads',[ri(0,1) for _ in range(4)])
    sf('admissions',[rnd.choice([50,100,250,350,500,750,1000]) for _ in range(4)])
    sf('hungry',7*ri(0,6)); sf('escaped',ri(0,1)*ri(0,2)); q=ri(0,5)*(ri(0,1)); sf('closureDays',q); sf('closureKind',ri(0,1))
    q=ri(0,2)*ri(0,1); sf('sickDays',q); sf('sickType',ri(0,5)); sf('warnings',0); sf('disasters',0); sf('intro',6); sf('overfed',ri(0,1)); sf('gifts',0)
    sf('plantAge',ri(0,24)); sf('neglect',ri(0,5)); sf('stopCount',0); sf('stopped',0); sf('visitors',ri(0,3000)); sf('monthVisitors',ri(0,60000))
    sf('auctionDays',ri(0,1)*ri(1,3)); sf('auctionOwn',[int(rnd.random()<.1) for _ in range(20)]); sf('quarters',ri(0,20)); sf('screen',ri(0,1)*4); sf('prevScreen',0)
    sf('quarterPending',0); sf('yearEnd',0); sf('speciesCount',[0]*20); sf('auctionItem',-1); sf('auctionsLeft',0); sf('stock',[ri(0,1) for _ in range(20)])
F={'day':0x48c2,'endQuarter':0x445e,'calcVisitors':0x1e94,'calcConcessions':0x2868,'foodSpoilGrow':0x2ed0,'feedDinos':0x3047,'payStaff':0x2576,'checkEscapes':0x3fe2,'randomDisaster':0x39da,'warnRandom':0x376c,'starvingEat':0x4775,'births':0x3333}
cases=[]; other=set()
for name,off in F.items():
    for c in range(N*(6 if name in('day','endQuarter') else 1)):
        mu.mem_write(LOAD*16,im); mu.mem_write(VSEG*16,b'\0'*0x8000); mu.mem_write(VSEG*16,V)
        w(0xc333,'HH',0,VSEG); w(0x3dda,'H',0xffff)
        randomize(); seed=rnd.getrandbits(32); w(0x79d2,'I',seed)
        if name=='endQuarter':
            m=rnd.choice([3,6,9,12]); w(0xd06a,'h',m); w(0xd066,'h',m//3-1); w(0x62b8,'h',0); w(0xc349,'h',1); w(0x3d1d,'h',1); w(0x3c6a,'h',1)
        if name=='day' and c%3==0: w(0x62b8,'h',IMG[DS*16+0x7113+r(0xd06a,'h')[0]]-1)
        if name=='day' and c%3==1: w(0x7101,'h',6)
        if name=='day' and c%7==2: w(0x62b8,'h',IMG[DS*16+0x7113+r(0xd06a,'h')[0]]//2-1)
        before=dump(); msgs.clear(); events.clear()
        sp=0xf000; mu.reg_write(UC_X86_REG_SS,SS); mu.reg_write(UC_X86_REG_DS,LOAD+DS); mu.reg_write(UC_X86_REG_ES,LOAD+DS)
        mu.mem_write(SS*16,b'\0'*0x10000); mu.mem_write(SS*16+sp,struct.pack('<HH',0,RET)); mu.reg_write(UC_X86_REG_SP,sp)
        cs=LOAD+0x391f-0x1000; mu.reg_write(UC_X86_REG_CS,cs); mu.reg_write(UC_X86_REG_IP,off)
        try: mu.emu_start(cs*16+off,RET*16,count=5000000)
        except UcError as e:
            print(name,c,e,hex(mu.reg_read(UC_X86_REG_CS)),hex(mu.reg_read(UC_X86_REG_IP))); continue
        other.update(e for e in events if ':' in e)
        cases.append(dict(fn=name,seed=seed,before=before,after=dump(),rng=r(0x79d2,'I')[0],msgs=list(msgs),over='over' in events))
json.dump(cases,open(sys.argv[2],'w')); print(len(cases),'cases; stubbed calls:',sorted(other))
