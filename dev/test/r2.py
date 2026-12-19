import asyncio, sys, os, re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
async def main():
    async with async_playwright() as p:
        b,pg=await setup(p); J=pg.evaluate; bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        K={'up':'ArrowUp','down':'ArrowDown','left':'ArrowLeft','right':'ArrowRight','enter':'Enter','back':'Backspace'}
        async def k(d,n=1,w=350):
            for _ in range(n): await pg.keyboard.press(K[d]); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        plc="(document.querySelector('.n-pl')||{}).className||''"
        vid="(()=>{const v=document.querySelector('.player-video__video');return v?{t:v.currentTime,p:v.paused,n:document.querySelectorAll('video').length}:null})()"
        async def wait(js,s=25):
            for _ in range(int(s*10)):
                if await J(js): return True
                await pg.wait_for_timeout(100)
            return False
        act="(Lampa.Activity.active()||{}).component"
        on="/ on$/.test("+plc+")&&!document.querySelector('.n-load').classList.contains('on')"
        app=act+"=='lampa_n_app'&&document.querySelector('.n-app').classList.contains('on')&&!document.querySelector('.n-load').classList.contains('on')"
        foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
        name="document.querySelector('.n-pl__name span').textContent"
        # any series from the Series tab that has a second season with a second episode: the banner changes from run to run
        for again in range(6):
            await k('up'); await k('right',1); await k('enter'); await pg.wait_for_timeout(3500); await k('down'); await pg.wait_for_timeout(300)
            for _ in range(4):
                if 'info' in (await J(foc)).lower(): break
                await k('right')
            await k('enter'); await pg.wait_for_timeout(3000)
            for _ in range(9):
                if 'Episodes' in await J(foc): break
                await k('down')
            need('Episodes' in await J(foc),'on Episodes: '+await J(foc)); await k('enter'); await pg.wait_for_timeout(2000)
            two=await J("document.querySelectorAll('.n-es__s').length"); await k('down',1,900); await pg.wait_for_timeout(1800); await k('right'); await k('down',1); await pg.wait_for_timeout(300); print('     episode in focus:',(await J(foc))[:50],'| seasons',two)
            if two>1 and re.match('Episode 2(?![0-9])',await J(foc)): break
            print('     another series, please'); await b.close(); b,pg=await setup(p); J=pg.evaluate
        await k('enter',1,250); await shot('s_cover'); need(await wait(on),'the episode starts from the list'); last=await J("MX.last"); print('     pressed',last,'|',await J(name))
        need(last in ('S2E2','S1E2'),'the right episode'); need(last[1]+': E2' in await J(name),'its name is in the player')
        await k('up'); await k('up'); await k('right',2); await shot('s_icons')
        await k('enter'); await pg.wait_for_timeout(500); need(await wait(on+"&&/E3/.test("+name+")"),'Next episode: '+await J(name))
        need((await J(vid))['n']==1,'still one video'); await k('down'); need(await J("/Next/.test(document.querySelector('.n-pl__ics').textContent)"),'it has a Next episode button too'); await k('back')
        await k('back'); await pg.wait_for_timeout(900); await shot('s_info'); m=await J("[...document.querySelectorAll('.n-pl__im .n-mi')].map(e=>e.textContent)"); print('     ',m)
        i=[x for x,y in enumerate(m) if 'Episodes' in y]; 
        await k('back'); need(await wait(app,8),'back in Lampa N'); await pg.wait_for_timeout(900); await shot('s_after'); need(await J("!!document.querySelector('.n-es.on, .n-eps.on')"),'on the episode list it was started from')
        # the end of an episode
        await k('enter'); need(await wait(on),'starts again'); await J("document.querySelector('.player-video__video').currentTime=398"); ok=await wait("/m-nx/.test("+plc+")",15); await pg.wait_for_timeout(1500); await shot('s_next'); need(ok,'the next episode is offered near the end')
        n0=await J(name); await pg.wait_for_timeout(9500); need(await wait(on+"&&"+name+"!="+repr(n0),20),'and starts by itself: '+n0+' -> '+await J(name))
        seen=await J("Object.entries(JSON.parse(localStorage.file_view||'{}')).map(x=>x[1].percent)"); print('     saved progress',seen)
        await k('back'); await k('back'); await wait(app,8)
        # the last episode of season 1 leads into season 2
        await k('left',1,700); await k('up',1,900); await pg.wait_for_timeout(1500); await k('right'); await k('down',40,60); await pg.wait_for_timeout(400); print('     last:',(await J(foc))[:30])
        await k('enter'); ok=await wait(on+"&&/S1/.test("+name+")"); n1=await J(name); await k('down'); await k('up'); await k('right',2); await k('enter'); need(ok and await wait(on+"&&/S2: E1( |$)/.test("+name+")",20),'the season goes on into the next: '+n1+' -> '+await J(name)+' '+str(await J('MX.last')))
        await k('back'); await k('back'); need(await wait(app,8),'back in Lampa N again')
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors '+str(errs[:3])); print('PASS' if not bad else 'FAILED %d'%len(bad)); await b.close()
asyncio.run(main())
