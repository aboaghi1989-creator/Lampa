# tv_next_pause.py SERIAL: on a TV, with a public test film twice in a row as two episodes: pause page, the next episode by itself, pause page again
# (the crash of players 1.11-1.13: "The specified child already has a parent"). Lampa must be in front; nothing of it is touched.
import subprocess,sys,time,json,os,shlex
S=sys.argv[1]; U='http://distribution.bbb3d.renderfarming.net/video/mp4/bbb_sunflower_1080p_30fps_normal.mp4'
def sh(c): return subprocess.run(['adb','-s',S,'shell',c],capture_output=True,text=True,errors='replace').stdout
def front(): return ' '.join(x.split()[-1] for x in sh('dumpsys window').split('\n') if 'mCurrentFocus' in x)
def log(): return sh('logcat -d -s LampaNPlayer AndroidRuntime')
def until(f,s):
    t=time.time()
    while time.time()-t<s:
        if f(): return time.time()-t
        time.sleep(.5)
if 'top.rootu.lampa/' not in front(): sys.exit('not free, in front: '+front())
part=lambda e,pos:{'url':U,'s':1,'e':e,'pos':pos,'heading':'%d. Test'%e,'line':'S1: E%d'%e,'tag':' S1:E%d'%e}
film=dict(part(1,596),t='tvtesttvtesttvtesttvtest',title='Player test',meta=['2008','10 min'],age='6+',episodes=True,next=True,short=True,queue=[part(2,30)])
sh('logcat -c'); sh('am start -n app.lampan.player/.PlayerActivity --es film '+shlex.quote(json.dumps(film)))
v=[l.strip() for l in sh('dumpsys package app.lampan.player').split('\n') if 'versionName' in l]; print(v[0] if v else 'no player')
if until(lambda:'first picture' in log(),60) is None: sys.exit('no picture')
time.sleep(1.5); sh('input keyevent 4'); time.sleep(2.5); print('pause page, episode 1: in front',front()); sh('input keyevent 23')
a=until(lambda:"next episode from the source's list" in log(),60); b=until(lambda:log().count('first picture')>1,60); print('next episode by itself:',a is not None and b is not None)
time.sleep(3); sh('input keyevent 4'); time.sleep(3); L=log(); c='already has a parent' in L; print('pause page, episode 2:','CRASHED' if c else 'open','| in front',front())
if not c:
    subprocess.run('adb -s %s exec-out screencap -p > %s'%(S,os.environ.get('LN_PIC','/dev/null')),shell=True); sh('input keyevent 4'); until(lambda:'end: user' in log(),8)
    print([l.split(': ',1)[1] for l in log().split('\n') if 'end: ' in l])
time.sleep(1); print('in front at the end',front()); print('FAILED' if c or b is None else 'PASS')
