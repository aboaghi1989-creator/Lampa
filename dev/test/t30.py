import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio,sys
from t20 import png, YTE
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if 'error' in m.text.lower() else None)
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html')
        await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/u0_splash.png')
        await pg.wait_for_timeout(4500); await pg.screenshot(path='/tmp/u1_home.png')
        async def k(d,n=1,w=450):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        foc="(document.querySelector('.is-f')||{}).className"
        await k('down'); await pg.wait_for_timeout(2400); await pg.screenshot(path='/tmp/u2_row.png'); print('row1',await pg.evaluate(foc))
        await k('right',2); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/u3_right.png')
        await k('down'); await pg.wait_for_timeout(600); await k('down'); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/u4_top10.png'); print('rank',await pg.evaluate(foc))
        await k('up',6,300); print('after ups', await pg.evaluate(foc))
        await pg.screenshot(path='/tmp/u5_nav.png')
        await k('right',2); await k('enter'); await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/u6_series.png'); print('series', await pg.evaluate(foc))
        await k('down'); await k('down'); await k('enter'); await pg.wait_for_timeout(2500); await pg.screenshot(path='/tmp/u7_det.png'); print('det',await pg.evaluate(foc))
        await k('down'); await k('enter'); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/u8_eps.png'); print('eps',await pg.evaluate(foc))
        await k('back'); await k('down',4); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/u9_detmore.png'); print('detmore',await pg.evaluate(foc))
        await k('back'); await pg.wait_for_timeout(500); print('closed', await pg.evaluate(foc))
        print('errors', errs[:10])
        await b.close()
asyncio.run(main())
