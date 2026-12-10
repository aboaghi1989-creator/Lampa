# what can go wrong around the native player (found by the independent check, 10 Dec 2026)
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
NVJ="""()=>{window.LAUNCH=[];window.PLAN=[];window.LN_NV={ans:{},launch(o){LAUNCH.push(o);const p=PLAN.shift();if(!p)return;const full=q=>Object.assign({state:'end',end:'user',why:'',extra:'',pos:0,dur:6000,shown:true,ms:2000,inList:!!o.inList,height:2160,fmt:'x',frames:100,lost:0},q);
 if(p.then){this.ans[o.t]=full(p);setTimeout(()=>{this.ans[o.t]=p.then},1500);return} setTimeout(()=>{this.ans[o.t]=full(p)},400)},ask(t,cb){cb(this.ans[t]||{state:'play'})}}}"""
S=lambda n,q='',m='ok',l='': dict(n=n,q=q,m=m,l=l)
home="!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'"
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        async def fresh(q=''):
            b,pg=await setup(p); J=pg.evaluate; await J(NVJ)
            await J("a=>{MX.src=a[0];if(a[1])Lampa.Storage.set('video_quality_default',a[1])}",[[S('VeoVeo','FHD'),S("MODS's",'4K'),S('ManGo','4K'),S('FXpro','4K')],q])
            async def wait(js,s=30):
                for i in range(int(s*20)):
                    if await J(js): return True
                    await pg.wait_for_timeout(50)
                return False
            return b,pg,J,wait
        tl="Lampa.Timeline.view('film'+LAUNCH[0].id.slice(1)).time"
        b,pg,J,wait=await fresh(); await J("PLAN.push({state:'play',pos:700,then:{state:'none'}})"); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==1")
        need(await wait(home),'the app is closed by the TV: back in Lampa N'); z=[await J(tl),await J("Lampa.Storage.get('ln_nv_no','0')")]; need(z[0]==700 and str(z[1])=='0','the place is kept, the app is not called missing %s'%z); need('2160p' in await J('LAUNCH[0].url'),'4K without touching Lampa\'s quality setting'); await b.close()
        b,pg,J,wait=await fresh(); await J("PLAN.push({state:'play',front:false,pos:800})"); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==1")
        need(await wait(home,20) and await J(tl)==800,'the page is in front and the player never said good-bye: the remote works, the place is kept')
        f=await J("(document.querySelector('.n-app .is-f')||{}).textContent"); await pg.wait_for_timeout(800); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(500); need(f!=await J("(document.querySelector('.n-app .is-f')||{}).textContent"),'arrows move'); await b.close()
        b,pg,J,wait=await fresh(); await J("PLAN.push({end:'fail',why:'stops',pos:5700},{end:'fail',why:'slow',shown:false,pos:5700,dur:0},{end:'user',pos:5800})"); await pg.keyboard.press('Enter'); await wait("LAUNCH.length==3")
        need(await J('LAUNCH.map(x=>x.pos).join()')=='0,5700,5700','from the same second through a source that never starts'); await b.close()
        b,pg,J,wait=await fresh(); await J("()=>{const r=Date.now.bind(Date);window.OFF=0;Date.now=()=>r()+OFF;PLAN.push({end:'voice',extra:'Оригинал',pos:1000},{end:'fail',why:'no sound',shown:false},{end:'user',pos:1200});const l=LN_NV.launch;LN_NV.launch=function(o){if(!LAUNCH.length)OFF=100000;return l.call(this,o)}}")
        await pg.keyboard.press('Enter'); need(await wait("LAUNCH.length==3",20),'another dub that fails: quietly the next source'); await b.close()
        b,pg,J,wait=await fresh(); await J("Lampa.Storage.set('ln_dev',true);PLAN.push({end:'user',pos:900})"); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(3500)
        if OUT: await pg.screenshot(path=OUT+'/r5_dev.png')
        await wait("LAUNCH.length==1"); d=await J('LAUNCH[0].dev'); print('     ','\n       '.join(d)); need(d and "MODS's" in d[0] and any('in the order' in x for x in d) and not any('v.test' in x for x in d),'dev mode tells the story, without links')
        await wait(home); await pg.wait_for_timeout(1500); first=await J('LAUNCH[0].title')
        await J("PLAN.push({end:'fail',why:'no film',shown:false,dur:140});var it={title:'Some other trailer',url:'http://v.test/e1.webm'};Lampa.Player.play(it);Lampa.Player.playlist([it])"); await wait("LAUNCH.length==2")
        x=await J('LAUNCH[1]'); need(x['title']=='Some other trailer' and x['short'] and not x['id'] and not x['more'],'a trailer after a film is a trailer'); await pg.wait_for_timeout(3000); need(await J('LAUNCH.length')==2,'and starts no search')
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs); await b.close()
        print('PASS' if not bad else 'FAILED: %s'%bad)
asyncio.run(main())
