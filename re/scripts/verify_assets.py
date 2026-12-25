import glob,os
from assets import *
for p in sorted(glob.glob(G+'*.ACT')):
    a=act(os.path.basename(p)); bad=sum(blit(s)[1][2]!=len(s['px']) or blit(s)[1][1]!=s['h']-1 for s in a['sprites'])
    print(os.path.basename(p),a['magic'].decode(),'sprites',a['n'],'actors',len(a['actors']),'leftover',a['flen']-a['end'],'size-ok',a['size'] is None or a['size']-(a['artend']-14),'bad',bad)
for p in sorted(glob.glob(G+'*.PIC')):
    print(os.path.basename(p),[(i['w'],i['h'],len(i['px'])-i['stride']*i['h'],i['src']-i['end']) for i in pic(os.path.basename(p))])
