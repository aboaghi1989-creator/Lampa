# 2.46: search page, episodes page, more like this (Back returns to the first title), trailer carried from the tile into details
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright


OUT=os.environ.get('LN_SHOTS','')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.youtube.com/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        async def k(d,n=1,w=380):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        J=pg.evaluate
        foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
        need(await J("!document.querySelector('.n-hero.is-skel')"),'hero is drawn, no skeleton left')
        # search
        await k('up',3); await k('left',8,120); await k('right'); await k('enter'); await pg.wait_for_timeout(1500)
        need(await J("document.querySelectorAll('.n-sres .n-pt').length")>0,'search: posters before typing')
        await shot('search')
        await k('down'); await k('down'); await k('enter'); await k('enter'); await pg.wait_for_timeout(1200)
        need(len((await J("(document.querySelector('.n-kb__input span')||{}).textContent||''")))==2,'search: two letters typed')
        await k('right',7,150); need(await J("!!document.querySelector('.n-sres .is-f')"),'search: right reaches the posters')
        await k('left',6,150); need(await J("!!document.querySelector('.n-kbw .is-f')"),'search: left returns to the keyboard')
        await k('down',12,120); need(await J("!!document.querySelector('.n-kb__gen .is-f')"),'search: genres under the keyboard')
        await k('enter'); await pg.wait_for_timeout(900)
        await shot('search2')
        await k('up',18,100); need(await J("!!document.querySelector('.n-nav .is-f')"),'search: up reaches the top bar')
        # series page: trailer in a tile goes on in details
        await k('right',2); await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); await k('down'); await pg.wait_for_timeout(4500)
        tile=await J("!!document.querySelector('.n-tile.is-play,.n-rank.is-play')")
        need(tile,'tile trailer plays')
        key=await J("1")
        await k('enter',1,300)
        need(await J("!!document.querySelector('.n-dp.is-play') && document.querySelector('.n-pv').classList.contains('on')"),'details: the running trailer goes on at once')
        r=await J("(()=>{const r=document.querySelector('.n-pv').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()")
        need(r==[1280,720],'details: trailer fills the screen '+str(r))
        await pg.wait_for_timeout(900); await shot('details')
        need(await J("document.querySelectorAll('iframe').length")<=1,'one player only')
        menu=await J("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent)")
        first=await J("document.querySelector('.n-dp__title').textContent+'|'+((document.querySelector('.n-dp__title img')||{}).alt||'')")
        ie=next(i for i,t in enumerate(menu) if 'Эпизод' in t or 'Episodes' in t); im=next(i for i,t in enumerate(menu) if 'Похожее' in t or 'More like' in t)
        await k('down',ie); await k('enter'); await pg.wait_for_timeout(1400); await shot('episodes')
        need(not await J("document.querySelector('.n-pv').classList.contains('on')"),'episodes: trailer stopped')
        need(await J("!!document.querySelector('.n-es__s.is-f.is-on')"),'episodes: focus on the season')
        await k('right'); need(await J("!!document.querySelector('.n-ep.is-f')"),'episodes: right goes to an episode'); await shot('episodes2')
        await k('down',30,40); need(await J("!!document.querySelector('.n-ep.is-f')"),'episodes: down stays in the list')
        await k('left'); need(await J("!!document.querySelector('.n-es__s.is-f.is-on')"),'episodes: left returns to the season')
        await k('back'); need('Эпизод' in await J(foc) or 'Episodes' in await J(foc),'Back: details, on Episodes')
        await k('down',im-ie); await k('enter'); await pg.wait_for_timeout(1200); await shot('more')
        need(await J("!!document.querySelector('.n-ml .n-pt.is-f')"),'more like this: posters')
        await k('right'); await k('enter'); await pg.wait_for_timeout(1500)
        await k('back'); await pg.wait_for_timeout(900)
        again=await J("document.querySelector('.n-dp__title').textContent+'|'+((document.querySelector('.n-dp__title img')||{}).alt||'')")
        need(first.split('|')[0] in again or first.split('|')[1] in again,'Back from a similar title returns to the first one')
        await k('back'); await pg.wait_for_timeout(1000)
        need(await J("!document.querySelector('.n-over.on') && !!document.querySelector('.n-view .is-f')"),'Back again: the row, with focus')
        need(await J("!document.querySelector('.n-app').classList.contains('n-over-play')"),'home is visible again')
        print('PASS' if not bad and not errs else 'FAIL '+str(bad),'errors',errs)
        await b.close()
asyncio.run(main())
