import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        async def k(d,n=1,w=420):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        foc="(document.querySelector('.is-f')||{}).textContent"
        # nav -> series tab
        # t52: the line under the big tile gets seasons / running time and the age box (Netflix 2.8)
        await k('down'); await pg.wait_for_timeout(1800)
        meta = await pg.evaluate("(document.querySelector('.n-row.is-act .n-row__info .n-meta')||{}).textContent")
        await pg.screenshot(path='/tmp/t52_meta.png')
        print('meta', meta)
        ok = ('season' in meta or 'min' in meta or 'сез' in meta or 'мин' in meta) and ('TV-14' in meta or 'PG-13' in meta)
        print('PASS' if ok else 'FAIL', 'errors', errs)
        await b.close()
asyncio.run(main())
