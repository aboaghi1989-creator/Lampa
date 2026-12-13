import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+' @ '+str(e.stack)[:400]))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.add_init_script("""window.started=null;window.addEventListener('DOMContentLoaded',()=>{});
        (function wait(){if(window.top!==window)return;if(!window.Lampa)return setTimeout(wait,20);Lampa.Parser={get:(p,ok,err)=>{window.lastParams=p;setTimeout(()=>ok({Results:[
         {Title:'Film.2026.2160p.WEB-DL.HDR.DV.Rus.Eng',Size:21e9,size:'19.6 GB',Seeders:154,Peers:20,Tracker:'Rutracker',PublishDate:'2026-11-20T10:00:00',PublisTime:3},
         {Title:'Film (2026) 1080p WEB-DL | Дубляж',Size:4e9,size:'3.7 GB',Seeders:820,Peers:91,Tracker:'Kinozal',PublishDate:'2026-11-22T10:00:00',PublisTime:5},
         {Title:'Film.2026.720p.WEBRip',Size:1.5e9,size:'1.4 GB',Seeders:44,Peers:3,Tracker:'NNM',PublishDate:'2026-11-25T10:00:00',PublisTime:9}]}),600)}};
         Lampa.Torrent={start:(el,m)=>{window.started=[el.Title,m.title]}}})();  // the page and not its frames (trailer frames have no Lampa)""")
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(3500)
        async def k(d,n=1,w=350):
            for _ in range(n): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await k('right'); await k('enter'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/y0.png')
        await k('down'); print('item', await pg.evaluate("document.querySelector('.is-f').textContent")); await k('enter'); await pg.wait_for_timeout(1300)
        await k('down'); await pg.screenshot(path='/tmp/y1.png')
        await k('enter'); print('started', await pg.evaluate("started"), await pg.evaluate("lastParams.search"))
        await k('back'); print('back', await pg.evaluate("document.querySelector('.is-f').textContent"), errs)
        await b.close()
asyncio.run(main())
