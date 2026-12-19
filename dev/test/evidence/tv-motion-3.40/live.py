# live.py SERIAL TAG: restart twice, read the version in Settings, then 3 tiles: how long until the picture in the tile moves by itself
import subprocess, sys, time, os, io
from PIL import Image, ImageChops, ImageStat
os.environ['ANDROID_ADB_SERVER_PORT']='5038'; S,G=sys.argv[1:3]
def key(*k):
    for x in k: subprocess.run(['adb','-s',S,'shell','input','keyevent',str(x)])
def pic():
    while True:
        try: return Image.open(io.BytesIO(subprocess.run(['adb','-s',S,'exec-out','screencap','-p'],capture_output=True).stdout)).convert('RGB').resize((640,360))
        except Exception: pass
def lum(im,x,y): return sum(im.getpixel((x,y)))
def until(f,t=20):
    e=time.time()+t
    while time.time()<e:
        im=pic()
        if f(im): return im
    im.save(G+'_stop.png'); sys.exit('stopped: screen not as expected (see %s_stop.png)'%G)
home=lambda im: sum(1 for x in range(603,616) for y in range(16,30) if im.getpixel((x,y))[0]>170 and im.getpixel((x,y))[1]<60)>40
key(19); time.sleep(1)
for n in (1,2): r=subprocess.run(['python3','start.py',S,G+'s'],capture_output=True,text=True); print('start',n,(r.stdout+r.stderr).strip().split('\n')[-1])
until(lambda im: home(im) and lum(im,75,278)>250,30); key(19,19,21,21,21)
until(lambda im: max(lum(im,31,y) for y in range(10,15))>640); key(23); until(lambda im: lum(im,130,47)>690); key(23); im=until(lambda im: lum(im,130,91)>690); im.crop((20,330,200,352)).resize((720,88)).save(G+'_ver.png')
key(4); until(lambda im: home(im) and lum(im,130,91)<690); key(20)
out=[]
for k in (20,22,22):
    key(k); t=time.time(); time.sleep(1.2); a=pic(); hits=0; ok=None
    while time.time()-t<16:
        b=pic(); d=ImageStat.Stat(ImageChops.difference(a.crop((60,85,300,160)),b.crop((60,85,300,160))).convert('L')).mean[0]; a=b
        hits=hits+1 if d>2.5 else 0
        if hits>=2: ok=time.time()-t; break
    out.append('%.1f s'%ok if ok else 'none in 16 s')
a.save(G+'_tile.png'); print('tiles moving after:',', '.join(out))
