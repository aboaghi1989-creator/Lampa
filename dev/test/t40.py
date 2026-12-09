import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio,time
from t20 import png, YTE
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(4500)
        async def k(d,n=1,w=300):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        print('hero', await pg.evaluate("document.querySelector('.n-hero').className"), await pg.evaluate("document.querySelector('.n-pv').className"), await pg.evaluate("document.querySelectorAll('iframe').length"))
        await k('down'); 
        t0=time.time()
        for i in range(40):
            await pg.wait_for_timeout(100)
            if 'is-play' in await pg.evaluate("document.querySelector('.is-f').className"): break
        print('tile plays after %.1fs'%(time.time()-t0), await pg.evaluate("document.querySelectorAll('iframe').length"))
        await pg.screenshot(path='/tmp/x1.png')
        await k('right',3,120); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/x2.png')
        print('after fast moves', await pg.evaluate("document.querySelector('.is-f').className"), await pg.evaluate("document.querySelectorAll('iframe').length"))
        await k('down'); await k('down'); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/x3.png'); print('rank', await pg.evaluate("document.querySelector('.is-f').className"))
        await k('enter'); await pg.wait_for_timeout(1500); print('det', await pg.evaluate("document.querySelector('.n-dp').className"), await pg.evaluate("document.querySelector('.n-pv').className"))
        await pg.screenshot(path='/tmp/x4.png')
        print(errs)
        await b.close()
asyncio.run(main())
