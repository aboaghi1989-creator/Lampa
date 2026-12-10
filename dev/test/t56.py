# 2.48: a YouTube trailer carried from a tile into details stays hidden until YouTube's pause mark is gone (2.8 s after it started)
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright


OUT=os.environ.get('LN_SHOTS','')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.youtube.com/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        async def k(d,n=1,w=380):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        J=pg.evaluate
        foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
        need(await J("!document.querySelector('.n-hero.is-skel')"),'hero is drawn, no skeleton left')
        await pg.evaluate("""()=>{window.t1=0;window.t2=0;addEventListener('message',e=>{if(e.data&&e.data.lnb&&e.data.type==='state'&&e.data.data.state===1){window.t1=Date.now();window.t2=0}});
          setInterval(()=>{const v=document.querySelector('.n-pv');if(!window.t2&&v&&v.classList.contains('on')&&document.querySelector('.n-over.on'))window.t2=Date.now()},20)}""")
        for early in (0,900):
            await k('down'); await J("window.t1=0")
            for i in range(200):
                if await J("t1"): break
                await pg.wait_for_timeout(40)
            need(await J("t1")>0,'tile trailer starts')
            await pg.wait_for_timeout(early); await k('enter',1,50); await pg.wait_for_timeout(4500)
            ms=await J("t2?t2-t1:-1"); need(2600<=ms<=3600,'OK %d ms after its start: shown full screen after %d ms'%(early,ms))
            await k('back'); await pg.wait_for_timeout(1200)
        print('PASS' if not bad and not errs else 'FAIL '+str(bad),'errors',errs)
        await b.close()
asyncio.run(main())
