# start.py SERIAL TAG : restart Lampa (only if Lampa or the launcher is in front) and say when the N cover / Lampa N / classic Lampa shows
import subprocess, sys, time, io, os
from PIL import Image
os.environ['ANDROID_ADB_SERVER_PORT']='5038'
S,TAG=sys.argv[1:3]; D='/private/tmp/claude-501/s/924738712688/scratchpad/pub/'
def sh(*a): return subprocess.run(['adb','-s',S,'shell',*a],capture_output=True,text=True).stdout
f=[l for l in sh('dumpsys window').split('\n') if 'mCurrentFocus' in l][0]
if not ('top.rootu.lampa/' in f or 'tvlauncher' in f or 'apps.tv.launcherx' in f): sys.exit('NOT restarted, in front: '+f)
sh('am force-stop top.rootu.lampa'); sh('logcat -c'); sh('monkey -p top.rootu.lampa -c android.intent.category.LAUNCHER 1')
t0=time.time(); last=''
while time.time()-t0<70:
    b=subprocess.run(['adb','-s',S,'exec-out','screencap','-p'],capture_output=True).stdout
    try: im=Image.open(io.BytesIO(b)).convert('RGB')
    except Exception: continue
    t=time.time()-t0; W,H=im.size; sm=im.resize((64,36))
    px=list(sm.getdata()); red=sum(1 for r,g,bl in px if r>120 and g<40 and bl<50); lum=sum(sum(p) for p in px)/len(px)/3
    r,g,bl=im.getpixel((int(W*75/1920),int(H*66/1080)))
    what='LAMPA N' if bl>150 and r<140 else 'N cover' if lum<12 and red>3 else 'black' if lum<4 else 'other'
    if what!=last: print('%5.1f s %s'%(t,what)); im.resize((640,360)).save(D+'%s_%02d.png'%(TAG,int(t))); last=what
    if what=='LAMPA N': break
im.resize((640,360)).save(D+TAG+'_end.png')
