# the source engine: best quality first, then the next source, all behind the film's picture
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        vid="(()=>{const v=document.querySelector('.player-video__video');return v&&v.videoWidth?{t:v.currentTime,p:v.paused,u:decodeURIComponent(v.currentSrc||v.src)}:null})()"
        run="(()=>{const v=document.querySelector('.player-video__video');return !!v&&!v.paused&&v.currentTime>.3&&!document.querySelector('.n-load').classList.contains('on')})()"
        async def case(name,src,start=0,limit=60,pre=''):
            b,pg=await setup(p); J=pg.evaluate
            async def wait(js,s):
                for i in range(int(s*10)):
                    if await J(js): return i/10
                    await pg.wait_for_timeout(100)
                return None
            await J("a=>{MX.src=a[0];MX.start=a[1];window.SEEN=0;Lampa.Storage.set('video_quality_default','2160');setInterval(()=>{const c=document.querySelector('.n-load').classList.contains('on');if(document.body.classList.contains('selectbox--open')&&!c)SEEN++},20)}",[src,start])
            if pre: await J(pre)
            print('--',name); await pg.keyboard.press('Enter')
            t=await wait(run,limit); v=await J(vid); log=await J("MX.log||[]")
            print('     started',t,'s; tried',log,v)
            return b,pg,J,wait,v,log,t
        S=lambda n,q='',m='ok',l='': dict(n=n,q=q,m=m,l=l)
        b,pg,J,wait,v,log,t=await case('best quality, owner\'s order',[S('VeoVeo','FHD'),S('Alloha','4K'),S('ManGo','4K'),S('FXpro'),S('UaFlix','4K',l='Українська')])
        need(log==['FXpro'] and 's=FXpro' in v['u'],'FXpro right after MODS\'s and kept, even with 1080p while ManGo promises 4K (the owner\'s order, no comparing)'); need(await J('SEEN')==0,'the list was never seen')
        await b.close()
        b,pg,J,wait,v,log,t=await case('no FXpro: ManGo, third in Settings, before Alloha',[S('VeoVeo','FHD'),S('Alloha','4K'),S('ManGo','4K'),S('UaFlix','4K',l='Українська')])
        need(log==['ManGo'],'ManGo before Alloha %s'%log); need(v and 'q=2160p' in v['u'],'in 4K')
        # again: what worked is taken without opening the list
        await pg.keyboard.press('Backspace'); await pg.wait_for_timeout(700); await pg.keyboard.press('Backspace'); await wait("(Lampa.Activity.active()||{}).component=='lampa_n_app'",10); await pg.wait_for_timeout(1500)
        await J("MX.start=2;MX.menus=0;MX.log=[]"); await pg.keyboard.press('Enter'); t=await wait(run,30)
        need(t is not None and await J('MX.menus')==0 and await J('MX.log')==['ManGo'],'the second time straight from ManGo (%s s)'%t)
        # stops for loading
        async def stops():
            await pg.wait_for_timeout(8500)
            for _ in range(3): await J("document.querySelector('.player-video__video').dispatchEvent(new Event('waiting'))"); await pg.wait_for_timeout(700)
        await J("document.querySelector('.player-video__video').currentTime=60"); await stops(); await pg.wait_for_timeout(2500); v=await J(vid)
        need(v and 'q=1080p' in v['u'] and 'ManGo' in v['u'] and v['t']>55,'three stops: 1080p of the same source, same place %s'%v)
        await stops(); await pg.wait_for_timeout(1500); await wait(run,40); v=await J(vid); lg=await J('MX.log')
        need(v and 'ManGo' not in v['u'] and v['t']>55,'three more: another source, same place %s %s'%(v,lg)); need(await J('SEEN')==0,'still no list seen'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs)
        await b.close()
        b,pg,J,wait,v,log,t=await case('empty, dead and dishonest sources',[S('VeoVeo','FHD'),S("MODS's",'4K','none'),S('ManGo','4K','bad'),S('Alloha','4K','low')],limit=90)
        need(log==['ManGo','Alloha','VeoVeo'],'MODS\'s empty, ManGo dead, Alloha only 480p, VeoVeo plays'); need(v and 'VeoVeo' in v['u'],'VeoVeo on the screen'); need(await J('SEEN')==0,'the list was never seen'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs)
        await b.close()
        b,pg,J,wait,v,log,t=await case('a 1080p page and a "not available" clip',[S('VeoVeo','FHD'),S("MODS's",'4K','stub'),S('ManGo','4K')],pre='window.LN_CAP=1;window.TS=0;setInterval(()=>{const v=document.querySelector(".player-video__video");if(v&&v.videoWidth&&v.duration<150&&!document.querySelector(".n-load").classList.contains("on"))TS++},20)')
        need(log==["MODS's",'ManGo'] and v and 'ManGo' in v['u'] and 'q=1080p' in v['u'],'the clip is skipped; the 4K source in 1080p'); need(await J('TS')==0,'the clip was never seen')
        await b.close()
        b,pg,J,wait,v,log,t=await case('nothing works',[S('VeoVeo','FHD','none'),S('ManGo','4K','bad')],limit=1)
        t=await wait("!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'",120)
        print('     ',await J("Lampa.Storage.get('ln_src_stat')")); need(t is not None,'ends in Lampa N with a message (%s s)'%t); await pg.wait_for_timeout(800)
        if OUT: await pg.screenshot(path=OUT+'/r3_none.png')
        need(await J("!document.querySelector('.player')||!document.querySelector('.player-video__video')"),'no player left'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs)
        await b.close()
        b,pg,J,wait,v,log,t=await case('Back while it looks',[S('VeoVeo','FHD','none'),S('ManGo','4K','none')],limit=4)
        await pg.keyboard.press('Backspace'); t=await wait("!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'",8); await pg.wait_for_timeout(9000)
        need(t is not None and await J("!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'&&!document.body.classList.contains('selectbox--open')"),'Back stops the search for good'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs)
        await b.close()
        print('PASS' if not bad else 'FAILED: %s'%bad)
asyncio.run(main())
