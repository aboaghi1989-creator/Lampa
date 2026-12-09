import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png
from playwright.async_api import async_playwright
PLAYER='''<div class="player player--panel-visible"><div class="player-info info--visible"><div class="player-info__body"><div class="player-info__title">Тихий берег</div><div class="player-info__line"><div class="player-info__name">Сезон 1 · Серия 4</div></div></div></div>
<div class="player-panel panel--visible"><div class="player-panel__body"><div class="player-panel__line player-panel__line-one"><div class="player-panel__timenow">32:18</div><div class="player-panel__timeend">51:02</div></div>
<div class="player-panel__timeline selector"><div class="player-panel__peding" style="width:70%"></div><div class="player-panel__position" style="width:63%"><div></div></div></div>
<div class="player-panel__line player-panel__line-two"><div class="player-panel__left"><div class="player-panel__box-buttons"><div class="player-panel__next button selector">N</div></div></div><div class="player-panel__center"><div class="player-panel__playpause button selector focus">▶</div></div><div class="player-panel__right"><div class="player-panel__box-buttons"><div class="player-panel__quality button selector">1080p</div></div><div class="player-panel__box-buttons"><div class="button selector">S</div><div class="button selector">A</div></div></div></div></div></div></div>'''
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
        async def k(d,n=1,w=350):
            for _ in range(n): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await k('up'); await k('left',8,120); await k('enter'); await k('enter'); await pg.wait_for_timeout(600)
        await k('down'); await pg.screenshot(path='/tmp/z1.png')
        await k('right'); await k('down'); await k('enter'); await pg.screenshot(path='/tmp/z2.png')
        print('stored', await pg.evaluate("store.ln_expand_trailer"), errs)
        await pg.evaluate("document.querySelector('.n-app').classList.remove('on'); document.body.classList.remove('n-app-on'); document.body.classList.add('ln-n'); document.body.insertAdjacentHTML('beforeend', `"+PLAYER.replace('\n','')+"`); document.body.style.background='linear-gradient(120deg,#0e7490,#06222c)'")
        await pg.add_style_tag(content=".player-panel{position:fixed;left:0;right:0;bottom:0}.player-panel__body{padding:1.5em 3em}.player-info{position:fixed;top:0;left:0;right:0}.player-info__body{padding:1.5em 3em}.player-panel__line{display:flex;align-items:center}.player-panel__timeend{margin-left:auto}.player-panel__timeline{position:relative;margin:.6em 0}.player-panel__peding,.player-panel__position{position:absolute;top:0;left:0;height:100%;border-radius:5em}.player-panel__position{display:flex;justify-content:flex-end}.player-panel__position>div{position:relative}.player-panel__position>div:after{content:'';position:absolute;border-radius:100%;top:50%;right:0;transform:translateY(-50%) translateX(50%)}.player-panel__left,.player-panel__right{width:35%;display:flex}.player-panel__right{justify-content:flex-end}.player-panel__center{width:30%;display:flex;justify-content:center}.player-panel .button{width:3em;height:3em;border-radius:100%;display:flex;align-items:center;justify-content:center}.player-panel__box-buttons{display:flex}body{font-size:16px;color:#fff;font-family:sans-serif}")
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/z3.png')
        await b.close()
asyncio.run(main())
