import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
HERO='localStorage.setItem(\'ln_hero_cache\',JSON.stringify({t:Date.now(),lang:\'en\',list:[{"id": 550, "title": "Fight Club", "original_title": "Fight Club", "overview": "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \\"fight clubs\\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.", "backdrop_path": "/c6OLXfKAk5BKeR6broC8pYiCquX.jpg", "poster_path": "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", "vote_average": 8.438, "release_date": "1999-10-15", "media_type": "movie", "genre_ids": [18, 53]},{"id": 550, "title": "Fight Club", "original_title": "Fight Club", "overview": "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \\"fight clubs\\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.", "backdrop_path": "/c6OLXfKAk5BKeR6broC8pYiCquX.jpg", "poster_path": "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", "vote_average": 8.438, "release_date": "1999-10-15", "media_type": "movie", "genre_ids": [18, 53]},{"id": 550, "title": "Fight Club", "original_title": "Fight Club", "overview": "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \\"fight clubs\\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.", "backdrop_path": "/c6OLXfKAk5BKeR6broC8pYiCquX.jpg", "poster_path": "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", "vote_average": 8.438, "release_date": "1999-10-15", "media_type": "movie", "genre_ids": [18, 53]},{"id": 550, "title": "Fight Club", "original_title": "Fight Club", "overview": "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \\"fight clubs\\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.", "backdrop_path": "/c6OLXfKAk5BKeR6broC8pYiCquX.jpg", "poster_path": "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", "vote_average": 8.438, "release_date": "1999-10-15", "media_type": "movie", "genre_ids": [18, 53]}]}));'  # the home hero is always the same film (the real list's first four may hold a series)
async def main():
    async with async_playwright() as p:
        b,pg=await setup(p,init=HERO); J=pg.evaluate; bad=[]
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
        # --- a film from the hero
        await shot('r_home'); t=pg.context
        await k('enter',1,200); await shot('r_cover')
        need(await J("document.querySelector('.n-load').classList.contains('on')&&document.querySelector('.n-load').classList.contains('is-film')"),'the film\'s picture is up at once')
        await k('down',2,60); await k('enter',2,60); await k('down',1,60)  # impatient presses must not reach the source's hidden page
        need(await wait("/ on/.test("+plc+")&&!document.querySelector('.n-load').classList.contains('on')"),'the film started and the cover went')
        v=await J(vid); need(v and not v['p'] and v['n']==1,'one video, playing '+str(v)); need(await J("MX.last")=='Дубляж','the cinema recording was not chosen: '+str(await J("MX.last")))
        await pg.wait_for_timeout(1800); await shot('r_age')
        await k('down'); await pg.wait_for_timeout(400); await shot('r_ctl'); need('m-ctl' in await J(plc),'Down shows the controls')
        await k('down'); await shot('r_chips'); print('     chips',await J("[...document.querySelectorAll('.n-pl__chip')].map(e=>e.textContent)"))
        await k('up',2); await shot('r_icons')
        await k('back'); need(await J(plc)=='n-pl on','Back hides the controls')
        await pg.wait_for_timeout(9000)
        await k('right',3); await pg.wait_for_timeout(1500); await shot('r_seek'); need(await J("!!document.querySelector('.n-pl__pic.is-f img')"),'the place ahead has its picture'); need('m-seek' in await J(plc) and (await J(vid))['p'],'Right: the film stops, the strip is there')
        await k('enter'); await pg.wait_for_timeout(1500); v=await J(vid); need(v['t']>=30 and not v['p'],'OK jumps and plays '+str(v))
        at=(await J(vid))['t']; await k('left',3); await pg.wait_for_timeout(1200); await shot('r_seek2'); print('     pictures kept',await J("document.querySelectorAll('.n-pl__pic img').length")); await k('back'); await pg.wait_for_timeout(400); await pg.wait_for_timeout(500); v=await J(vid); need(not v['p'] and abs(v['t']-at)<4,'Back in the strip plays on from where it was %.0f %s'%(at,v))
        await k('down',2); n=await J("document.querySelectorAll('.n-pl__chip').length"); await k('right',n); await k('enter'); await pg.wait_for_timeout(600); await shot('r_side')
        need('m-side' in await J(plc),'Other opens the list'); print('     list',await J("[...document.querySelectorAll('.n-pl__li')].map(e=>e.textContent+(e.classList.contains('is-on')?' *':''))"))
        t0=(await J(vid))['t']; li=await J("[...document.querySelectorAll('.n-pl__li')].findIndex(e=>e.textContent=='Оригинал')"); cur=await J("[...document.querySelectorAll('.n-pl__li')].findIndex(e=>e.classList.contains('is-f'))"); await k('down',li-cur); await k('enter',1,200); await shot('r_voice')
        need(await wait("MX.last=='Оригинал'&&/ on$/.test("+plc+")&&!document.querySelector('.n-load').classList.contains('on')"),'another voice-over starts'); v=await J(vid); need(v and abs(v['t']-t0)<12,'from the same place %.0f -> %s'%(t0,v))
        await k('back'); await pg.wait_for_timeout(1000); await shot('r_info'); need('m-info' in await J(plc) and (await J(vid))['p'],'Back: details over the stopped film')
        await k('back'); ok=await wait(act+"=='lampa_n_app'&&document.querySelector('.n-app').classList.contains('on')&&!document.querySelector('.n-load').classList.contains('on')",8); await pg.wait_for_timeout(1200); await shot('r_after')
        need(ok,'Back again: Lampa N, no source page '+str(await J(act))); need(await J("!document.querySelector('.player')&&!document.body.classList.contains('ln-pl')"),'the engine is closed')
        # --- resume
        await k('enter'); await wait("/ on$/.test("+plc+")&&!document.querySelector('.n-load').classList.contains('on')"); v=await J(vid); need(v and v['t']>t0-8,'plays on from the saved place '+str(v)); need(await J("MX.last")=='Оригинал','with the voice-over chosen before')
        await k('back'); await k('back'); await pg.wait_for_timeout(2500)
        # --- not found
        await J("MX.mode='none'"); await k('enter'); ok=await wait("document.body.classList.contains('selectbox--open')",15); await shot('r_none'); need(ok and await J(act)=='lampa_n_app','not found: a choice in Lampa N'); await k('back'); await pg.wait_for_timeout(600); await J("MX.mode='ok'")
        # --- a file that can't be played
        await J("MX.bad=1"); await k('enter'); ok=await wait("(LN_T=document.querySelector('.n-pl').className)=='n-pl'&&"+act+"=='lampa_n_app'&&MX.n>3",30); need(ok,'an unplayable file ends in Lampa N, not on a black screen'); await J("MX.bad=0")
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors '+str(errs[:3])); print('PASS' if not bad else 'FAILED %d'%len(bad)); await b.close()
asyncio.run(main())
