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
        # t53: Play on a series' details names the episode it starts (Netflix 3.3)
        await pg.evaluate("""Lampa.Timeline = Lampa.Timeline || {}; Lampa.Timeline.watchedEpisode = function (show, s, e) {
            if (s === 1 && e <= 3) return { percent: 100 }; if (s === 1 && e === 4) return { percent: 40 }; return {}; }""")
        await k('up'); await k('right'); await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); await k('down'); await k('right'); await pg.wait_for_timeout(500)
        await k('enter'); await pg.wait_for_timeout(2500)
        lab = await pg.evaluate("(document.querySelector('.n-dp__menu .n-mi')||{}).textContent")
        await pg.screenshot(path='/tmp/t53_play.png')
        print('play label', lab)
        # all finished up to S1:E4 -> next is S1:E5
        await pg.evaluate("""Lampa.Timeline.watchedEpisode = function (show, s, e) { if (s === 1 && e <= 6) return { percent: 100 }; return {}; }""")
        await k('back'); await pg.wait_for_timeout(1200); await k('enter'); await pg.wait_for_timeout(2500)
        lab2 = await pg.evaluate("(document.querySelector('.n-dp__menu .n-mi')||{}).textContent")
        print('play label 2', lab2)
        # play S2:E1, finish it in MODS's, come back: Play now says S2:E2
        await pg.evaluate("""Lampa.Component.add('full',function(o){this.create=()=>{setTimeout(()=>{var h=$('<div class="fake"><div class="full-start__button selector">MODS\\'s</div></div>');h.find('.selector').on('hover:enter',()=>{Lampa.Activity.push({component:'mods'})});$('body').append(h);},400)};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});
            Lampa.Component.add('mods',function(){this.create=()=>{};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});""")
        await k('enter'); await pg.wait_for_timeout(2500)
        await pg.evaluate("""Lampa.Timeline.watchedEpisode = function (show, s, e) { if (s === 1 || (s === 2 && e === 1)) return { percent: 100 }; return {}; }""")
        await pg.evaluate("Lampa.Activity.backward()"); await pg.wait_for_timeout(1200)
        lab3 = await pg.evaluate("(document.querySelector('.n-dp__menu .n-mi')||{}).textContent")
        print('play label 3', lab3)
        ok = lab.strip().endswith('S1:E4') and lab2.strip().endswith('S2:E1') and lab3.strip().endswith('S2:E2')
        print('PASS' if ok else 'FAIL', 'errors', errs)
        await b.close()
asyncio.run(main())
