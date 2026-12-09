# 2.10 checks: avatar menu moves up/down, start-up cover, episode progress marks
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright

async def loader_check(b):
    out = {}
    for name, stub in [('ok', "window.lampa_n_ready=true;/*Lampa N*/"), ('plus', "/*Lampa N refuses*/")]:
        pg = await b.new_page(viewport={'width':1280,'height':720})
        await pg.route('http://lampa.test/blank.html', lambda r: r.fulfill(body='<html><body style="background:#333"><div class="welcome">Lampa loading</div></body></html>', content_type='text/html'))
        await pg.route('https://raw.githubusercontent.com/**', lambda r, *a, s=stub: r.fulfill(body=s, content_type='text/plain'))
        await pg.goto('http://lampa.test/blank.html')
        await pg.add_script_tag(path=ROOT+'/loader-n.js')
        await pg.wait_for_timeout(400)
        out[name] = await pg.evaluate("!!document.getElementById('ln-boot')")
        if name == 'ok': await pg.screenshot(path='/tmp/w1_boot.png')
        await pg.close()
    return out

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        print('loader cover (stays while Lampa N starts / gone if it refuses):', await loader_check(b))
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        # a start-up cover left by the loader must be removed once the app shows
        await pg.add_init_script("document.addEventListener('DOMContentLoaded',function(){var c=document.createElement('div');c.id='ln-boot';document.body.appendChild(c);});")
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        print('cover gone after app shows:', await pg.evaluate("!document.getElementById('ln-boot')"))
        async def k(d,n=1,w=380):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        foc="(document.querySelector('.is-f')||{}).textContent"
        # avatar menu
        await k('up',3); await k('left',8,150); await k('enter')
        seq=[await pg.evaluate(foc)]
        await k('down'); seq.append(await pg.evaluate(foc))
        await k('down'); seq.append(await pg.evaluate(foc))
        await k('down'); seq.append(await pg.evaluate(foc))
        await pg.screenshot(path='/tmp/w2_pop.png')
        await k('up'); seq.append(await pg.evaluate(foc))
        print('menu walk:', seq, 'still open:', await pg.evaluate("document.querySelector('.n-app').classList.contains('n-pop-open')"))
        await k('enter'); await pg.wait_for_timeout(600)
        print('screensaver on:', await pg.evaluate("NAPPS()".replace('NAPPS()',"document.querySelector('.n-saver').classList.contains('on')")))
        before = await pg.evaluate(foc)
        await k('right');
        print('first key only wakes:', await pg.evaluate("!document.querySelector('.n-saver').classList.contains('on')"), (await pg.evaluate(foc)) == before)
        # back into the app: series -> details -> episodes with watched marks
        await pg.evaluate("Lampa.Timeline={watchedEpisode:function(c,s,e){return {percent:e==1?100:e==2?40:0}}}")
        await k('up',3); await k('left',8,150); await k('right',3); print('tab:', await pg.evaluate(foc)); await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); await k('down'); print('tile:', await pg.evaluate("document.querySelector('.is-f').className")); await k('enter'); await pg.wait_for_timeout(1800)
        menu = await pg.evaluate("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent)")
        idx = next((i for i,t in enumerate(menu) if 'Эпизод' in t), None)
        print('details menu:', menu)
        if idx is not None:
            await k('down', idx); await k('enter'); await pg.wait_for_timeout(1500)
            # switch seasons fast: only the last pick's episodes may show
            await k('left',2,120); await k('enter',1,60); await k('right',1,60); await k('enter',1,60); await pg.wait_for_timeout(1500)
            info = await pg.evaluate("({eps:document.querySelectorAll('.n-eps__list .n-ep').length,ticks:document.querySelectorAll('.n-eps__list .n-tick').length,bars:document.querySelectorAll('.n-eps__list .n-prog').length,on:(document.querySelector('.n-chip.is-on')||{}).textContent})")
            print('episodes:', info)
            await k('down',2); await pg.screenshot(path='/tmp/w3_eps.png')
            # episode -> Play (fake MODS's) -> Back: the same episode is focused again
            await pg.evaluate("""Lampa.Component.add('full',function(o){this.create=()=>{setTimeout(()=>{var h=$('<div class="fake"><div class="full-start__button selector">MODS\\'s</div></div>');h.find('.selector').on('hover:enter',()=>{h.remove();Lampa.Activity.push({component:'mods'})});$('body').append(h);},300)};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});
            Lampa.Component.add('mods',function(){this.create=()=>{};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});""")
            ep = await pg.evaluate(foc)
            await k('enter'); await pg.wait_for_timeout(1500)
            st = await pg.evaluate("stack.map(s=>s.component)")
            await pg.evaluate("Lampa.Activity.backward()"); await pg.wait_for_timeout(800)
            print('play->back:', st, '->', await pg.evaluate("stack.map(s=>s.component)"), 'same episode:', (await pg.evaluate(foc)) == ep, 'eps open:', await pg.evaluate("!!document.querySelector('.n-eps.on')"))
        await k('back',3); await k('up',3)
        # menu -> Classic Lampa
        await k('up',3); await k('left',8,150); await k('enter'); await k('down',2);
        print('on classic item:', await pg.evaluate(foc))
        await k('enter'); await pg.wait_for_timeout(500)
        print('after Classic Lampa:', await pg.evaluate("stack.map(s=>s.component)"), 'app on:', await pg.evaluate("document.querySelector('.n-app').classList.contains('on')"))
        print('errors', errs[:10])
        await b.close()
asyncio.run(main())
