import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(3500)
        async def k(d,n=1,w=500):
            for _ in range(n): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await k('down',4); await k('right',3)
        for name,d in [('L','left'),('R','right')]:
            await pg.evaluate(f"ctrls.content['{d}']()")
            xs=[]
            for i in range(6):
                xs.append(await pg.evaluate("(()=>{var r=document.querySelector('.is-f').getBoundingClientRect();return [Math.round(r.left),Math.round(r.right)]})()")); await pg.wait_for_timeout(60)
            print(name, xs); await pg.wait_for_timeout(500)
        await b.close()
asyncio.run(main())
