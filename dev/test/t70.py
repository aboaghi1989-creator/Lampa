"""A tile whose wide picture fails to load shows its poster in the same place (Codex 3.16, never forced before)."""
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
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        # every small wide picture (w300) fails; posters and the rest load
        await pg.route('https://img.test/**', lambda r: r.fulfill(status=404, body='') if '/w300/' in r.request.url else r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        res = await pg.evaluate("""()=>[...document.querySelectorAll('.n-row .n-tile')].slice(0,12).map(t=>{const bd=t.querySelector('.n-tile__bd');
            return {src:(bd.getAttribute('src')||'').replace('https://img.test',''), ok:bd.complete&&bd.naturalWidth>0}})""")
        print('tiles:', res[:4], '...', len(res), 'errors:', errs)
        await b.close()
        withPoster = [r for r in res if r['ok']]
        if not res: raise AssertionError('no tiles')
        if len(withPoster) < len(res): raise AssertionError('%d of %d tiles left without a picture' % (len(res) - len(withPoster), len(res)))
        if any('/w300/' in r['src'] for r in res): raise AssertionError('a failed wide picture is still in place')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
