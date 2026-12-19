"""3.38: YouTube's ring and pause mark stay hidden after the start too (seen on the Chromecast, 19 Dec 2026).
When a trailer on the screen stops to load or goes round again, YouTube draws a ring and then
its big pause mark for ~4 s (measured with the real trailer page). The trailer goes behind its picture until 4.2 s after
it plays on, with no sound meanwhile. Details -> Trailer: a running
trailer goes on full screen at once, with no jump (Tony: "continue at once"). The viewer's own pause and 10 s jumps in full screen stay on the screen.
Fails on 3.37. Optional argument: the build to test."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'
bad = []
def need(c, m, x=''):
    print(('ok   ' if c else 'FAIL ') + m + (f'  [{x}]' if x != '' else ''))
    if not c: bad.append(m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        R = [('http://lampa.test/h.html', dict(path=HERE + '/h4.html', content_type='text/html; charset=utf-8')), ('http://lampa.test/jq.js', dict(path=HERE + '/jquery.min.js', content_type='application/javascript')),
             ('http://lampa.test/ln.js', dict(path=JS, content_type='application/javascript')), ('https://aboaghi1989-creator.github.io/**', dict(path=HERE + '/ownstub.html', content_type='text/html')),
             ('https://www.youtube.com/embed/**', dict(body=YTE, content_type='text/html')), ('https://fonts.googleapis.com/**', dict(body='', content_type='text/css'))]
        def give(a): return lambda r: r.fulfill(**a)
        for u, a in R: await pg.route(u, give(a))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_function("document.querySelector('.n-hero')", timeout=15000); await pg.wait_for_timeout(1500)
        frame = lambda: next(f for f in pg.frames if 'ln-yt.html' in f.url)
        async def say(st): await frame().evaluate("s=>send('state',{state:s,key:cur})", st)
        async def log(): return await frame().evaluate("window.__log||[]")
        ON = "document.querySelector('.n-pv').classList.contains('on')"
        async def shown(ms=12000):
            t = await pg.evaluate('performance.now()')
            await pg.wait_for_function(ON, timeout=ms, polling=50); return round(await pg.evaluate('performance.now()') - t)
        async def k(d, w=300): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        async def hidden(what, st, own):
            await say(st); await pg.wait_for_timeout(250)
            need(not await pg.evaluate(ON), what + ': the trailer goes behind its picture at once')
            need(not await pg.evaluate(f"document.querySelector('{own}').classList.contains('is-play')"), what + ': the picture is back')
            await pg.wait_for_timeout(1200); need(not await pg.evaluate(ON), what + ': hidden for as long as it loads')
            await say(1); ms = await shown()
            need(4100 <= ms <= 4700, what + ': shown again when the pause mark is gone', f'{ms} ms')
            need(await pg.evaluate(f"document.querySelector('{own}').classList.contains('is-play')"), what + ': it is still the same trailer in the same place')

        await shown(); await hidden('home picture', 3, '.n-hero')
        n = len([x for x in await log() if x.startswith('load')])
        await hidden('goes round again', 0, '.n-hero')
        need(len([x for x in await log() if x.startswith('load')]) == n, 'nothing is loaded twice')
        await k('right'); await k('enter'); await pg.wait_for_function("document.querySelector('.n-dp.is-play')", timeout=15000)
        await hidden('details page', 3, '.n-dp')

        # the Trailer line, pressed while this trailer already plays on the page
        await k('up', 60)
        for _ in range(9):
            if 'Трейлер' in (await pg.evaluate("(document.querySelector('.n-dp .is-f')||{}).textContent||''")): break
            await k('down', 150)
        n = len(await log())
        await pg.evaluate("ctrls.content.enter()"); await pg.wait_for_timeout(250)
        need(await pg.evaluate("!!document.querySelector('.n-pvf.is-play')") and await pg.evaluate(ON), 'Trailer: full screen at once')
        l = (await log())[n:]; need('unmute' in l and not [x for x in l if x.split(':')[0] in ('seek', 'load', 'play', 'stop')], 'Trailer: it just goes on, with its sound', ' '.join(l))
        n = len(await log()); await hidden('full screen', 3, '.n-pvf')
        l = (await log())[n:]; need(l[:1] == ['mute'] and 'unmute' in l, 'full screen: no sound without the picture', ' '.join(l))
        await pg.evaluate("ctrls.ln_pvtrailer.right()"); await say(3); await pg.wait_for_timeout(300)
        need(await pg.evaluate(ON), "full screen: the viewer's own 10 s jump stays on the screen"); await say(1)
        await pg.evaluate("ctrls.ln_pvtrailer.back()"); await pg.wait_for_timeout(500)
        need(not await pg.evaluate("!!document.querySelector('.n-pvf')"), 'Back closes it')
        need(not errs, 'no errors', '; '.join(errs)[:200]); await b.close()
    print('PASS' if not bad else f'FAIL {len(bad)}'); sys.exit(1 if bad else 0)
asyncio.run(main())
