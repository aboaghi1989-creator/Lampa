"""A category page opens with its own big picture: the focus resting on a category button gets that page's picture ready
(before, the last screen's picture, another film, showed under the category's name for a moment)."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

STATE = """(()=>{const h=document.querySelector('.n-hero'),a=h&&[...h.querySelectorAll('.n-hero__bg img')].find(i=>parseFloat(getComputedStyle(i).opacity)>.5);
 return {cat:(document.querySelector('.n-catpage__h')||{}).textContent,skel:h&&h.classList.contains('is-skel'),title:h&&h.querySelector('.n-hero__title').textContent,
 src:a&&a.getAttribute('src'),drawn:!!(a&&a.complete&&a.naturalWidth),focus:(document.querySelector('.n-app .is-f')||{}).className}})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('ln_cat','true')")
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(12000)
        if not await pg.evaluate("!!document.querySelector('.n-cat')"): raise AssertionError('no category buttons on Home')
        # down to the button row
        for i in range(12):
            if await pg.evaluate("!!(document.activeElement && 0) || !!document.querySelector('.n-cat.is-f')"): break
            await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(250)
        on = await pg.evaluate("(document.querySelector('.n-cat.is-f')||{}).textContent")
        if not on: raise AssertionError('never reached the category buttons')
        await pg.evaluate("ctrls.content.right()"); await pg.wait_for_timeout(250)
        await pg.evaluate("ctrls.content.right()"); await pg.wait_for_timeout(900)   # resting on Thrillers under a second
        home = await pg.evaluate(STATE)
        btn = await pg.evaluate("(document.querySelector('.n-cat.is-f')||{}).textContent")
        await pg.evaluate("ctrls.content.enter()"); await pg.wait_for_timeout(120)
        cat = await pg.evaluate(STATE)
        print('button:', btn, '| home hero:', home['title'], '| category 0.12 s after opening:', cat, '| errors:', errs)
        await b.close()
        if not cat['cat']: raise AssertionError('category page did not open')
        # the picture must be the category's own film's (the fake data may pick the same film as Home, so the
        # address alone can't tell an old picture from a new one; the film's number is in both title and address)
        import re
        num = (re.findall(r'\d+', cat['title'] or '') or ['?'])[-1]
        own = ('/b%s.jpg' % num) in (cat['src'] or '')
        if cat['skel'] or not cat['title'] or not cat['drawn'] or not own or (cat['src'] == home['src'] and cat['title'] != home['title']):
            raise AssertionError('category page showed no picture of its own at once')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
