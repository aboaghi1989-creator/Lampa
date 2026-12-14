"""Start-up: while the splash lifts, rows further down wait that moment (3.29: on the Chromecast the splash went 0.2-0.5 s
after its picture was ready instead of 0.9-1.4 s). Checks that rows still arrive after it is gone (none stay held), that
the splash leaves the page, and that home's first rows are there when it lifts."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

WATCH = """(() => { window.__ev = []; const t0 = performance.now();
  new MutationObserver(ms => ms.forEach(m => {
    m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('n-row')) __ev.push(['row', Math.round(performance.now() - t0)]); });
    if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('n-splash') && m.target.classList.contains('off') && !__ev.some(e => e[0] === 'off')) __ev.push(['off', Math.round(performance.now() - t0)]);
  })).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); })()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(WATCH)
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(9000)
        ev = await pg.evaluate("window.__ev")
        sp = await pg.evaluate("(() => { const s = document.querySelector('.n-splash'); return s ? getComputedStyle(s).display : 'gone'; })()")
        off = next((e[1] for e in ev if e[0] == 'off'), None)
        before = [e[1] for e in ev if e[0] == 'row' and off is not None and e[1] <= off]
        after = [e[1] for e in ev if e[0] == 'row' and off is not None and e[1] > off]
        print("splash off at", off, 'ms | rows before', len(before), '| rows after', len(after), '| splash display', sp, '| errors', errs)
        await b.close()
        if off is None: raise AssertionError('the splash never lifted')
        if len(before) < 1: raise AssertionError('no row was there when the splash lifted')
        if len(after) < 1: raise AssertionError('rows stopped arriving after the splash')
        if sp != 'none' and sp != 'gone': raise AssertionError('the splash stayed in the page')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
