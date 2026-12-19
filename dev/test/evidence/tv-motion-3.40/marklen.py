# shots.py SERIAL TAG build ...: the TV takes its own pictures (several a second) after fast presses.
# per round: Down x8 (Trending), Right x6 -> the middle of the wide tile for 7 s (YouTube's mark?), Up x7 -> whole pictures (empty posters?)
import shutil, tarfile
src=open('live.py').read(); exec(src[:src.index("key(19); time.sleep(1)\nfor n in (1,2)")])
from PIL import ImageDraw
ip=S.split(':')[0]; B={'339':'../kp/v339.js','k':'../tvm/pmark/lampa-n.js'}; T='/data/local/tmp/lnshot'; W=1920; HEAD=16
def sh(c): return subprocess.run(['adb','-s',S,'shell',c],capture_output=True,text=True).stdout
def take(code,n,count,band=None):
    cut='' if not band else ' | tail -c +%d | head -c %d'%(HEAD+band[0]*W*4+1,(band[1]-band[0])*W*4)
    out=sh('mkdir -p %s; rm -f %s/*; input keyevent %s; i=100; t=$(date +%%s%%3N); while [ $i -lt %d ]; do echo $i $(date +%%s%%3N); screencap%s > %s/$i.raw; i=$((i+1)); done'%(T,T,' '.join([str(code)]*n),100+count,cut,T))
    d='raw_'+G; shutil.rmtree(d,ignore_errors=True); os.mkdir(d); subprocess.run(['adb','-s',S,'pull',T+'/.',d],capture_output=True); sh('rm -rf '+T); L=[]
    for l in out.split('\n'):
        p=l.split()
        if len(p)!=2: continue
        b=open('%s/%s.raw'%(d,p[0]),'rb').read(); h=(band[1]-band[0]) if band else 1080; off=0 if band else len(b)-W*1080*4
        L.append((int(p[1]),Image.frombuffer('RGBA',(W,h),b[off:off+W*h*4],'raw','RGBA',0,1).convert('RGB')))
    return L
def bars(im): # the mark in a band of rows 400..500: two light upright bars at the tile's middle (x 518)
    c=im.crop((470,0,566,100)).convert('L'); px=c.load(); col=[]
    for x in range(96):
        run=best=0
        for y in range(100): run=run+1 if px[x,y]>185 else 0; best=max(best,run)
        col.append(20<=best<=60)
    import re; r=[(m.start(),m.end()) for m in re.finditer('1+',''.join('1' if v else '0' for v in col))]
    r=[q for q in r if 4<=q[1]-q[0]<=16]; return len(r)==2 and 4<=r[1][0]-r[0][1]<=20 and abs((r[0][0]+r[1][1])/2-48)<10

import re
def faint(im): # also a mark that is fading: both bars lighter than the gap between them and what is beside them
    v=lambda a,b: ImageStat.Stat(im.crop((a,42,b,68)).convert('L')).mean[0]
    x,y,g,l,r=v(498,506),v(514,522),v(508,512),v(484,492),v(528,536); return min(x,y)>max(g,l,r)+8
# marklen.py SERIAL TAG: how long YouTube's mark stays after the page says the trailer plays (scratch copy that shows it 0.4 s after that)
F='../tvm/prof-%s.log'%ip; n0=os.path.getsize(F) if os.path.exists(F) else 0
shutil.copy(B['k'],'../tvm/srv/%s.js'%ip); r=subprocess.run(['python3','start.py',S,G+'s'],capture_output=True,text=True); l=(r.stdout+r.stderr).strip().split('\n')[-1]
if 'LAMPA N' not in l: sys.exit('did not start: '+l)
until(lambda im: home(im) and lum(im,75,278)>250,30); time.sleep(6); sh('input keyevent'+' 20'*8); time.sleep(2); allp=[]
for k in range(9):
    L=take(22,1,18,(400,500)); allp.append(L)
time.sleep(2); f=open(F,errors='replace'); f.seek(n0); ST=[]
for l in f.read().replace('|','\n').split('\n'):
    q=l.split()
    if 'ST' in q: j=q.index('ST'); ST.append((int(q[j+2]),int(q[j+1]),q[j+3],'DD' in q))
SH=[int(x) for x in re.findall(r'SHOWN (\d+)',open(F,errors='replace').read()[n0:])]
out=[]
for k,L in enumerate(allp):
    a,b=L[0][0],L[-1][0]; ev=[x for x in ST if a-1500<x[0]<b]; one=[x for x in ev if x[1]==1]
    if not one: print('tile',k+1,'no trailer in',len(L),'pictures'); continue
    t1=one[0][0]; seen=[t-t1 for t,im in L if t>t1 and (bars(im) or faint(im))]; aft=[t-t1 for t,im in L if t>t1+300]
    last=max(seen) if seen else None; nxt=min([x for x in aft if last is not None and x>last] or [0])
    print('tile',k+1,'DD' if one[0][3] else 'YouTube','| states',' '.join('%d@%.1f'%(x[1],(x[0]-t1)/1000) for x in ev),'| mark seen',' '.join('%.1f'%(x/1000) for x in seen) or '-','| last seen %.1f, gone by %.1f s'%(last/1000,nxt/1000) if seen else '| not seen','| shown at',' '.join('%.1f'%((x-t1)/1000) for x in SH if a<x<b+3000) or '-',flush=True)
    out+=[(k,t-t1,im) for t,im in L if t>t1+3000][:8]
o=Image.new('RGB',(8*300,9*75))
for n,(k,t,im) in enumerate(out):
    x=sum(1 for z in out[:n] if z[0]==k); o.paste(im.crop((288,0,748,100)).resize((290,55)),(x*300,k*75+18)); ImageDraw.Draw(o).text((x*300+4,k*75+3),'tile %d  %.1f s'%(k+1,t/1000),fill='white')
o.save(G+'_len.png')
