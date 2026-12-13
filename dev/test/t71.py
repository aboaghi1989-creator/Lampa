"""A1: Films' big picture is ready before the tab opens (title and its own picture at once), and the tab keeps its title."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

STATE = """(()=>{const h=document.querySelector('.n-hero'),a=h&&[...h.querySelectorAll('.n-hero__bg img')].find(i=>parseFloat(getComputedStyle(i).opacity)>.5);
 return {screen:document.querySelector('.n-nav__tab.is-cur')?.dataset.go,skel:h&&h.classList.contains('is-skel'),title:h&&h.querySelector('.n-hero__title').textContent,
 src:a&&a.getAttribute('src'),drawn:!!(a&&a.complete&&a.naturalWidth)}})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(12000)
        home = await pg.evaluate(STATE)
        for d in ['up', 'right', 'right']:
            await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(150)
        await pg.evaluate("ctrls.content.enter()"); await pg.wait_for_timeout(120)
        films = await pg.evaluate(STATE)
        print('home:', home); print('films 0.12 s after opening:', films)
        for d in ['left', 'left', 'enter']:
            await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1500)
        for d in ['right', 'right', 'enter']:
            await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(120)
        again = await pg.evaluate(STATE)
        print('films again:', again, 'errors:', errs)
        await b.close()
        if films['screen'] != 'movies': raise AssertionError('not on Films')
        if films['skel'] or not films['title'] or not films['drawn'] or films['src'] == home['src']:
            raise AssertionError('Films big picture was not ready at once')
        if again['title'] != films['title']: raise AssertionError('Films changed its title on return')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
