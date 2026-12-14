"""The trailer page is swapped for a fresh one after 30 videos, at a quiet moment (YouTube's player keeps more memory
with every video: on the Chromecast the page grew 205 -> 500+ MB in an hour with trailers, flat without), and the next
trailer still plays in the same place. The fresh page is warmed once (the last trailer loaded silently up to its
first picture, then stopped), so the next trailer doesn't pay YouTube's slower first start."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        loads = []
        def page(r):
            loads.append(r.request.url)
            return r.fulfill(path=HERE + '/ownstub.html', content_type='text/html')
        await pg.route('https://aboaghi1989-creator.github.io/**', page)
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        await pg.evaluate("window.__f0 = document.querySelector('.n-pv iframe')")
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(400)
        played = 0
        async def plays():
            for _ in range(40):
                await pg.wait_for_timeout(100)
                if 'is-play' in (await pg.evaluate("(document.querySelector('.is-f')||{}).className||''")): return True
            return False
        # 32 trailers: right along the row, down a row when it ends
        for i in range(60):
            if await plays(): played += 1
            if played >= 32: break
            before = await pg.evaluate("document.querySelector('.is-f')")
            await pg.evaluate("ctrls.content.right()"); await pg.wait_for_timeout(250)
            if await pg.evaluate("(()=>{const r=document.querySelector('.is-f').closest('.n-row');return !r || !document.querySelector('.is-f').nextElementSibling})()"):
                await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(250)
        same_mid = await pg.evaluate("document.querySelector('.n-pv iframe') === window.__f0")
        # a quiet moment: up to the top bar (nothing plays), wait
        for _ in range(12): await pg.evaluate("ctrls.content.up()"); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(6500)
        st = await pg.evaluate("(()=>{const f=[...document.querySelectorAll('.n-pv iframe')];return {n:f.length,fresh:f[0]!==window.__f0,css:f[0]&&f[0].style.cssText}})()")
        fr = [f for f in pg.frames if 'ownstub' in f.url or 'ln-yt' in f.url]
        warm = await fr[-1].evaluate("window.__log||[]") if fr else []
        # the next trailer plays in the fresh page
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(300); await pg.evaluate("ctrls.content.down()")
        again = await plays()
        print('warm-up on the fresh page:', warm)
        print('played', played, '| same page while playing:', same_mid, '| after quiet:', st, '| pages loaded:', len(loads), '| next plays:', again, '| errors:', errs)
        await b.close()
        if played < 31: raise AssertionError('could not play 31 trailers')
        if not same_mid: raise AssertionError('page swapped while trailers were playing')
        if st['n'] != 1 or not st['fresh'] or len(loads) < 2: raise AssertionError('trailer page was not renewed')
        if 'width' not in (st['css'] or ''): raise AssertionError('fresh page lost its place')
        if warm[:3] != ['load:VID', 'pause', 'stop']: raise AssertionError('fresh page was not warmed (load up to the first picture, then stop)')
        if not again: raise AssertionError('no trailer after the renewal')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
