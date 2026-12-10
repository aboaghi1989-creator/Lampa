import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png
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
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(3000)
        await pg.evaluate("""store.ln_play_src='torrents'; Lampa.Parser={get:(p,ok)=>{window.q=p.search;setTimeout(()=>ok({Results:[
         {Title:'Show.S03E02.1080p.WEB-DL',size:'3 GB',Seeders:820,Peers:9},{Title:'Show.S03.2160p.HDR complete',size:'48 GB',Seeders:150,Peers:2},
         {Title:'Show.S03E06.1080p',size:'3 GB',Seeders:500,Peers:9},{Title:'Show.S01E05.720p',size:'1 GB',Seeders:40,Peers:1}]}),300)}};Lampa.Torrent={start:(r)=>{window.st=[r.Title,r.ln_season,r.ln_episode]}};""")
        # open a series via the details: series screen first row
        async def k(d,n=1,w=350):
            for _ in range(n): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await pg.evaluate("openDetailsTest=1")
        # find a tv tile in the first rows
        await k('up'); await k('right'); await k('enter'); await pg.wait_for_timeout(1500); await k('down'); await k('down'); await k('enter'); await pg.wait_for_timeout(1500)
        print('menu', await pg.evaluate("[...document.querySelectorAll('.n-mi')].map(x=>x.textContent)"))
        # Episodes & more is third
        await k('down',2); print(await pg.evaluate("document.querySelector('.is-f').textContent")); await k('enter'); await pg.wait_for_timeout(900)
        await k('down',2); await pg.wait_for_timeout(900); await k('right'); await k('down'); print('ep', await pg.evaluate("document.querySelector('.is-f').textContent.slice(0,30)")); await k('enter'); await pg.wait_for_timeout(1500)
        print('query', await pg.evaluate("window.q"), await pg.evaluate("[...document.querySelectorAll('.n-tr b')].map(x=>x.textContent)"), await pg.evaluate("[...document.querySelectorAll('.n-eps .n-chip')].map(x=>x.textContent)"))
        await pg.screenshot(path='/tmp/w5.png')
        await k('down'); await k('enter'); st=await pg.evaluate("window.st")
        await k('back'); await pg.wait_for_timeout(700); print('back on:', await pg.evaluate("(document.querySelector('.n-over .is-f')||{}).textContent")); print('started', st, errs)
        await b.close()
asyncio.run(main())
