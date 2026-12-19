# shots.py SERIAL TAG build ...: the TV takes its own pictures (several a second) after fast presses.
# per round: Down x8 (Trending), Right x6 -> the middle of the wide tile for 7 s (YouTube's mark?), Up x7 -> whole pictures (empty posters?)
import shutil, tarfile
src=open('live.py').read(); exec(src[:src.index("key(19); time.sleep(1)\nfor n in (1,2)")])
from PIL import ImageDraw
ip=S.split(':')[0]; B={'339':'../kp/v339.js','340':'/Users/tony/untitled folder 3/Lampa/lampa-n.js','340p':'../tvm/p340p/lampa-n.js'}; T='/data/local/tmp/lnshot'; W=1920; HEAD=16
def sh(c): return subprocess.run(['adb','-s',S,'shell',c],capture_output=True,text=True).stdout
def take(code,n,count,band=None):
    cut='' if not band else ' | tail -c +%d | head -c %d'%(HEAD+band[0]*W*4+1,(band[1]-band[0])*W*4)
    out=sh('mkdir -p %s; rm -f %s/*; input keyevent %s & i=100; t=$(date +%%s%%3N); while [ $i -lt %d ]; do echo $i $(( $(date +%%s%%3N) - t )); screencap%s > %s/$i.raw; i=$((i+1)); done'%(T,T,' '.join([str(code)]*n),100+count,cut,T))
    d='raw_'+G; shutil.rmtree(d,ignore_errors=True); os.mkdir(d); subprocess.run(['adb','-s',S,'pull',T+'/.',d],capture_output=True); sh('rm -rf '+T); L=[]
    for l in out.split('\n'):
        p=l.split()
        if len(p)!=2: continue
        b=open('%s/%s.raw'%(d,p[0]),'rb').read(); h=(band[1]-band[0]) if band else 1080; off=0 if band else len(b)-W*1080*4
        L.append((int(p[1])/1000,Image.frombuffer('RGBA',(W,h),b[off:off+W*h*4],'raw','RGBA',0,1).convert('RGB')))
    return L

# blank.py SERIAL TAG build ...: pictures taken by the TV while 7 fast presses run: how much of the page is empty?
def flat(im,box): # share of the cells of a box that are plain dark
    im=im.resize((640,360)).convert('L'); x0,y0,x1,y1=box; n=k=0
    for x in range(x0,x1-29,30):
        for y in range(y0,y1-19,20):
            c=ImageStat.Stat(im.crop((x,y,x+30,y+20))); n+=1; k+=c.stddev[0]<2.5 and c.mean[0]<24
    return k/n*100
R={}; worst={}
for b in sys.argv[3:]:
    shutil.copy(B[b],'../tvm/srv/%s.js'%ip); r=subprocess.run(['python3','start.py',S,G+'s'],capture_output=True,text=True); l=(r.stdout+r.stderr).strip().split('\n')[-1]
    if 'LAMPA N' not in l: sys.exit(b+' did not start: '+l)
    until(lambda im: home(im) and lum(im,75,278)>250,30); time.sleep(6); sh('input keyevent 20'); time.sleep(1.5)
    for rep in range(4):
        for what,code in (('Down',20),('Up',19)):
            for t,im in take(code,7,6):
                v=flat(im,(20,60,620,235)); R.setdefault((what,b),[]).append(v); w=worst.setdefault((what,b),[]); w.append((v,rep,t,im)); w.sort(key=lambda z:-z[0]); del w[4:]
            time.sleep(1.2)
    print(b,'done',flush=True)
bs=[b for b in ('339','340','340p') if b in sys.argv[3:]]
for what in ('Down','Up'):
    for b in bs:
        v=sorted(R[(what,b)],reverse=True); print('%-4s %-4s pictures %d | empty (over 85%% dark) %d | over 65%% dark %d | darkest %s'%(what,b,len(v),sum(x>85 for x in v),sum(x>65 for x in v),' '.join('%.0f'%x for x in v[:8])))
o=Image.new('RGB',(8*330,len(bs)*205))
for y,b in enumerate(bs):
    for x,(v,rep,t,im) in enumerate(worst[('Down',b)]+worst[('Up',b)]): o.paste(im.resize((320,180)),(x*330,y*205+20)); ImageDraw.Draw(o).text((x*330+4,y*205+4),'%s %s %.1f s dark %.0f%%'%(b,'Down' if x<4 else 'Up',t,v),fill='white')
o.save(G+'_blank.png')
