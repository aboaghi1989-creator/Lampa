# the native player crashes or is closed by the TV in the middle of a film (seen on both TVs, 15-19 Dec 2026):
# never another player for it, and the place and the watched episodes are kept.  usage: r12.py [another lampa-n.js]
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import real
from real import *
if len(sys.argv)>1: B=os.path.abspath(sys.argv[1]); real.open=lambda p,*a,**k: open(B if str(p).endswith('/lampa-n.js') else p,*a,**k)
# the stand-in: LN_NV.up = the app answers; DISK = its last report; opened without a film (wake) it answers from the disk again
NVJ="""()=>{window.LAUNCH=[];window.OTHER=[];window.WAKES=0;window.OFF=0;const now=Date.now.bind(Date);Date.now=()=>now()+OFF;
 window.LN_NV={up:true,disk:null,live:{},none:false,launch(o){LAUNCH.push(o);if(this.none)return;this.up=true;this.t=o.t},ask(t,cb){setTimeout(()=>{if(!this.up||this.none)return cb(null);cb(t===this.t||this.disk&&this.disk.t===t?(this.disk?this.disk.r:Object.assign({state:'play',front:true},this.live)):{state:'none'})},20)},
  wake(){WAKES++;if(!this.none)this.up=true}};
 const ra=Lampa.Player.runas;Lampa.Player.runas=function(x){if(x==='android')OTHER.push(x);return ra&&ra.apply(this,arguments)}}"""
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        home="!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'"
        async def fresh(ver):
            b,pg=await setup(p); J=pg.evaluate
            async def wait(js,s=30):
                for i in range(int(s*10)):
                    if await J(js): return True
                    await pg.wait_for_timeout(100)
                return False
            await J(NVJ); await J("v=>{MX.src=[{n:'ManGo',q:'4K',m:'ok'}];Lampa.Storage.set('video_quality_default','2160');Lampa.Storage.set('ln_nv_ver',v);Lampa.Storage.set('ln_nv_ok',v?1:'');Lampa.Storage.set('ln_nv_no','0')}",ver)
            return b,pg,J,wait
        rep="(v,pos,more)=>Object.assign({state:'play',end:'',why:'',extra:'',pos:pos,dur:6000,shown:true,ms:2000,inList:false,height:2160,fmt:'x',frames:100,lost:0,front:true,v:v},more||{})"
        tl="JSON.stringify(Lampa.Timeline.view('film'+LAUNCH[0].id.slice(1)))"
        import json
        # the page's clock stood still while the film ran; then the player is gone (both players: before 1.14, and since)
        for ver,kept in ((12,'{}'),(14,'{kept:true}')):
            b,pg,J,wait=await fresh(ver); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==1"); await pg.wait_for_timeout(300)
            await J("()=>{const R=%s;LN_NV.up=false;LN_NV.disk={t:LN_NV.t,r:R(%d,1234,%s)};OFF+=1300000}"%(rep,ver,kept))
            ok=await wait(home,25); need(ok and not await J('OTHER.length'),'1.%d crashed in a film: back in Lampa N, no other player %s'%(ver,await J('OTHER')))
            t=json.loads(await J(tl)); need(t['time']==1234 and t['percent']==21,'  its place is kept: %s s, %s %%'%(t['time'],t['percent']))
            if ok and not await J('OTHER.length'): await pg.wait_for_timeout(1000); await J("LN_NV.disk=null;LAUNCH=[]"); await pg.keyboard.press('Enter'); need(await wait("LAUNCH.length==1") and await J('LAUNCH[0].pos')==1234,'  Play goes on there, in our player')
            errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'  no errors %s'%errs); await b.close()
        # the page did hear it play; the last heard place is old, the report on the disk is newer
        b,pg,J,wait=await fresh(12); await J("LN_NV.live={pos:5,dur:6000,shown:true,v:12}"); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==1"); await pg.wait_for_timeout(1200)
        await J("()=>{const R=%s;LN_NV.up=false;LN_NV.disk={t:LN_NV.t,r:R(12,2400)}}"%rep); ok=await wait(home,25); t=json.loads(await J(tl)); need(ok and t['time']==2400,'heard before: the newer place counts: %s s'%t['time']); await b.close()
        # a busy TV: the player answers only after seven seconds
        b,pg,J,wait=await fresh(12); await J("()=>{LN_NV.launch=function(o){LAUNCH.push(o);this.up=false;this.t=o.t;setTimeout(()=>{this.up=true},7000)}}"); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==1"); await pg.wait_for_timeout(9000)
        need(not await J('OTHER.length') and not await J('WAKES'),'slow to start: waited for, not disturbed %s'%(await J('[OTHER,WAKES]'))); await b.close()
        # really not on this TV: the player app, as before
        b,pg,J,wait=await fresh(''); await J("LN_NV.none=true"); await pg.keyboard.press('Enter'); need(await wait("OTHER.length>0",20) and await J("parseInt(Lampa.Storage.get('ln_nv_no','0'))")>0,'not installed: the player app, as before %s'%await J('OTHER')); await b.close()
        # blocked since yesterday's crash: the next start of Lampa ends that; and the page itself died behind the film
        b,pg,J,wait=await fresh(12); await J("()=>{Lampa.Storage.set('ln_nv_no',String(Date.now()));Lampa.Storage.set('ln_nv_open',{t:'tokentokentoken1',h:'hashofafilm',q:{'1:1':'h11','1:2':'h12'}})}"); await pg.wait_for_timeout(600)
        await pg.goto('http://lampa.mx/'); await pg.wait_for_function('window.Lampa&&Lampa.Player&&Lampa.Component&&window.appready',timeout=60000); await J(MODS); await J(NVJ)
        await J("()=>{const R=%s;LN_NV.up=false;LN_NV.disk={t:'tokentokentoken1',r:R(12,700,{moved:true,s:1,e:2,done:[{s:1,e:1,pos:5900,dur:6000}]})}}"%rep)
        src=open(sys.argv[1] if len(sys.argv)>1 else ROOT+'/lampa-n.js').read(); await J(src+';0'); await pg.wait_for_function("document.querySelector('.n-app.on')&&document.querySelector('.n-hero .is-f')",timeout=60000)
        need(str(await J("Lampa.Storage.get('ln_nv_no','0')"))=='0','after a crash yesterday our player is used again from the next start on')
        await wait("Lampa.Timeline.view('h12').time>0",12); a=json.loads(await J("JSON.stringify([Lampa.Timeline.view('h11').percent,Lampa.Timeline.view('h12').time])")); need(a[0]>=90 and a[1]==700,'both gone: the watched episode (%s %%) and the place in the next (%s s) are kept'%tuple(a))
        need(await J('WAKES')<=1,'  asked once'); await b.close()
        print('PASS' if not bad else 'FAILED: %s'%bad)
        sys.exit(1 if bad else 0)
asyncio.run(main())
