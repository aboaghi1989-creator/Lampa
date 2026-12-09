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
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(3500)
        await pg.evaluate("""window.clicked=0;Lampa.Component.add('full',function(o){this.create=()=>{setTimeout(()=>{var h=$('<div class="fake"><div class="full-start__button selector">Trailers</div><div class="full-start__button selector">MODS\\'s</div></div>');h.find('.selector').eq(1).on('hover:enter',()=>{window.clicked++; Lampa.Activity.push({component:'mods'})});$('body').append(h);},600)};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});
        Lampa.Component.add('mods',function(){this.create=()=>{};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});""")
        await pg.evaluate("ctrls.content.enter()"); await pg.wait_for_timeout(300)
        print('cover', await pg.evaluate("document.querySelector('.n-load').className"))
        await pg.wait_for_timeout(2500)
        print('clicked', await pg.evaluate("clicked"), await pg.evaluate("stack.map(s=>s.component)"), await pg.evaluate("document.querySelector('.n-load').className"))
        await pg.evaluate("Lampa.Activity.backward()"); await pg.wait_for_timeout(600)
        print('after back', await pg.evaluate("stack.map(s=>s.component)"), await pg.evaluate("document.querySelector('.n-app').className"), errs)
        await b.close()
asyncio.run(main())
