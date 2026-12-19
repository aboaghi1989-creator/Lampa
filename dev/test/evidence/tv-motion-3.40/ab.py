# ab.py SERIAL build build ...: per build: put it on the Mac's server for this TV, restart Lampa, wait for the home trailer, press 1, wait for END
import subprocess, sys, time, os, shutil
os.environ['ANDROID_ADB_SERVER_PORT']='5038'; M='/private/tmp/claude-501/s/924738712688/scratchpad/tvm/'; S=sys.argv[1]; ip=S.split(':')[0]; F=M+'prof-%s.log'%ip
def txt(n):
    if not os.path.exists(F): return ''
    f=open(F,errors='replace'); f.seek(n); return f.read()
def wait(n,ws,t):
    e=time.time()+t
    while time.time()<e:
        if any(w in txt(n) for w in ws): return True
        time.sleep(.3)
    return False
for b in sys.argv[2:]:
    shutil.copy(M+b+'/lampa-n.js',M+'srv/%s.js'%ip); n=os.path.getsize(F) if os.path.exists(F) else 0
    r=subprocess.run(['python3',M+'../pub/start.py',S,'ab'+ip[-1]],capture_output=True,text=True,cwd=M+'../pub'); l=(r.stdout+r.stderr).strip().split('\n')[-1]
    if 'LAMPA N' not in l: sys.exit('%s %s did not start: %s'%(ip,b,l))
    if not wait(n,['SHOW hero'],60): print(ip,b,'no home trailer in 60 s, going on')
    subprocess.run(['adb','-s',S,'shell','input','keyevent','8'])
    if not wait(n,['RUN '],8): sys.exit('%s %s: the measuring copy did not answer: %s'%(ip,b,txt(n)[-200:]))
    if not wait(n,['END','ERR'],200): sys.exit('%s %s: no end: %s'%(ip,b,txt(n)[-300:]))
    print(ip,[x for x in txt(n).split('\n') if ' RUN ' in x][0].split('RUN ')[1],'done',flush=True)
