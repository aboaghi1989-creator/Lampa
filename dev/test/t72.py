"""Details → Trailer plays full screen in the preview player that is already loaded (no new YouTube player), with
sound, from the start; Back returns to the details page; if that player fails before showing anything, the old
full-screen player gets its try. (Tony, 13 Dec: the Trailer button was very slow on the Chromecast.)"""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

STUB = open(HERE + '/ownstub.html', encoding='utf-8').read().replace(
    "if(m.type==='stop'){", "(window.cmds=window.cmds||[]).push(m.type+':'+JSON.stringify(m.data||{}));parent.postMessage({lnb:id,type:'_cmd',data:{c:m.type,d:m.data}},'*');if(m.type==='load'&&/FAIL/.test(m.data.key))return;\n if(m.type==='stop'){")
# the stub above answers a load with state 1 after 400 ms; a key with FAIL never plays

async def run(fail):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read()
        html = html.replace("var store={language:'ru'},defs", "var store={language:'ru',ln_trailer_lang:'ru',ln_trailer_mode:'clean'},defs")
        if fail:
            html = html.replace("if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});", "if(u.includes('/videos'))return ok({results:[{key:'FAIL-VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});")
        stub = STUB.replace("if(m.type==='load'&&/FAIL/.test(m.data.key))return;", "if(m.type==='load'&&/FAIL/.test(m.data.key)){document.body.style.background='#222';return}").replace(
            "setTimeout(()=>send('state',{state:1,key:cur}),400)", "if(!/FAIL/.test(cur))setTimeout(()=>send('state',{state:1,key:cur}),400)")
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(body=stub, content_type='text/html'))
        await page.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await page.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await page.add_init_script("window.addEventListener('message',e=>{const m=e.data;if(m&&m.type==='_cmd')(window.cmdLog=window.cmdLog||[]).push(m.lnb+' '+m.data.c+' '+JSON.stringify(m.data.d||{}))})")
        await page.goto('http://lampa.test/h.html')
        await page.wait_for_timeout(4500)
        async def k(d, n=1, delay=250):
            for _ in range(n):
                await page.evaluate(f"ctrls.content['{d}']()"); await page.wait_for_timeout(delay)
        await k('down'); await k('down', 2); await k('enter')
        await page.wait_for_timeout(5000)  # the details page's own trailer starts
        if not await page.evaluate("!!document.querySelector('.n-over.on .n-dp')"): raise AssertionError('details did not open')
        await page.evaluate("window.cmdLog=[]")
        frames0 = await page.evaluate("document.querySelectorAll('iframe').length")
        await page.evaluate("""()=>{const el=[...document.querySelectorAll('.n-dp__menu .n-mi')].find(x=>/Trailer|Трейлер/.test(x.textContent));if(!el)throw Error('Trailer menu item missing');$(el).trigger('n:enter')}""")
        if fail: await page.wait_for_timeout(9000)
        else:
            # it starts over behind the picture until YouTube's pause mark is gone (3.38); this fake page never says that it
            # jumped, so this also checks that the trailer comes out by itself
            await page.wait_for_timeout(1200)
            if await page.evaluate("document.querySelector('.n-pv').classList.contains('on')"): raise AssertionError('shown while the pause mark is there')
            await page.wait_for_function("document.querySelector('.n-pv').classList.contains('on')", timeout=6000)
            await page.wait_for_timeout(200)
        st = await page.evaluate("""()=>{const pv=document.querySelector('.n-pv'),b=document.querySelector('.n-pvf'),r=pv.getBoundingClientRect(),f=pv.querySelector('iframe');
          return {box:!!b,boxPlay:!!(b&&b.classList.contains('is-play')),full:pv.classList.contains('is-full'),on:pv.classList.contains('on'),
          rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],z:getComputedStyle(pv).zIndex,tp:!!document.querySelector('.ln-tp'),
          frames:document.querySelectorAll('iframe').length,ctrl:Lampa.Controller.enabled().name,cmds:window.cmdLog||[]}}""")
        print('fail' if fail else 'ok', st, 'iframes before', frames0)
        if fail:
            if not st['tp'] or st['box'] or st['full']: raise AssertionError('a failed warm player did not hand over to the old full-screen player')
        else:
            if not (st['box'] and st['boxPlay'] and st['full'] and st['on'] and st['rect'] == [0, 0, 1280, 720] and not st['tp']):
                raise AssertionError('trailer did not go full screen in the warm player')
            if st['frames'] != frames0: raise AssertionError('a new player frame was made')
            c = ' | '.join(st['cmds'])
            if 'lnpv unmute' not in c or 'lnpv seek {"time":0}' not in c and 'lnpv load' not in c: raise AssertionError('no sound / not from the start: ' + c)
            if st['ctrl'] != 'ln_pvtrailer': raise AssertionError('remote not on the trailer')
            await page.evaluate("ctrls.ln_pvtrailer.back()")
            await page.wait_for_timeout(600)
            back = await page.evaluate("""()=>({box:!!document.querySelector('.n-pvf'),full:document.querySelector('.n-pv').classList.contains('is-full'),ctrl:Lampa.Controller.enabled().name,det:!!document.querySelector('.n-over.on .n-dp')})""")
            print('after Back', back)
            if back['box'] or back['full'] or back['ctrl'] == 'ln_pvtrailer' or not back['det']: raise AssertionError('Back did not return to the details page')
        if errors: raise AssertionError(errors)
        await browser.close()

async def main():
    await run(False)
    await run(True)
    print('PASS')

if __name__ == '__main__':
    asyncio.run(main())
