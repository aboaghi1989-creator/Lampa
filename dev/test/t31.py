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
        await k('up'); await k('right'); await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); await k('down'); await k('right'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/v1_series_row.png')
        await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); print('eps item:', await pg.evaluate(foc)); await k('enter'); await pg.wait_for_timeout(1500)
        await k('down',2); await pg.screenshot(path='/tmp/v2_eps.png'); print('in eps', await pg.evaluate(foc))
        await k('back'); print('back to', await pg.evaluate(foc))
        await k('down',4); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/v3_more.png'); print('more', await pg.evaluate("document.querySelector('.is-f').className"))
        await pg.wait_for_timeout(9500); await pg.screenshot(path='/tmp/v4_cinema.png'); print('cinema', await pg.evaluate("document.querySelector('.n-dp').className"))
        await k('back',2); await k('back'); 
        print('after backs', await pg.evaluate("document.querySelector('.is-f').className"))
        # popup
        await k('up',6,200); await k('left',8,150); await k('enter'); await pg.screenshot(path='/tmp/v5_pop.png'); print('pop', await pg.evaluate(foc)); await k('back')
        # search
        await k('right'); await k('enter'); await pg.wait_for_timeout(800); await k('down'); await k('enter'); await k('right'); await k('enter'); await pg.wait_for_timeout(1200); await k('right',7); await pg.screenshot(path='/tmp/v6_search.png'); print('search', await pg.evaluate("document.querySelector('.is-f').className"))
        # new & popular
        await k('up',8,200); 
        for i in range(5): await k('right',1,150)
        await k('enter'); await pg.wait_for_timeout(1500); await k('down',3); await pg.screenshot(path='/tmp/v7_new.png'); print('new', await pg.evaluate("document.querySelector('.is-f').className"))
        await k('up',8,200); await k('right'); await k('enter'); await pg.wait_for_timeout(1200); await k('down'); await pg.screenshot(path='/tmp/v8_mylist.png'); print('mylist', await pg.evaluate("document.querySelector('.is-f').className"))
        print('errors', errs[:10])
        await b.close()
asyncio.run(main())
