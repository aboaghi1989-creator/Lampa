"""Changing Trailer language in the same session gives that language's trailer (not the one remembered from before),
and a dubbed Russian trailer beats one with Russian subtitles printed over it."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

VIDS = ("{key:'RU-SUB',iso_639_1:'ru',type:'Trailer',official:true,site:'YouTube',name:'Трейлер (русские субтитры)'},"
        "{key:'RU-DUB',iso_639_1:'ru',type:'Trailer',site:'YouTube',name:'Русский трейлер (Дубляж)'},"
        "{key:'EN-VID',iso_639_1:'en',type:'Trailer',official:true,site:'YouTube',name:'Official Trailer'}")

# the trailer that plays: the YouTube app (youtube mode) or the newest YouTube frame (clean mode)
KEY = 'window.lastYoutube'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read()
        html = html.replace("var store={language:'ru'},defs", "var store={language:'ru',ln_trailer_lang:'en',ln_trailer_mode:'youtube',ln_dd:false},defs")
        html = html.replace("if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});",
                            "if(u.includes('workers.dev'))return ok(u.includes('/trailers?')?{}:{ids:[]});if(u.includes('/videos'))return ok({results:[" + VIDS + "]});")
        html = html.replace('window.appready=true;', "Lampa.Android.openYoutube=k=>window.lastYoutube=k;window.appready=true;")
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(4500)
        for d in ['down', 'down', 'down', 'enter']:
            await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1200)
        print('details open:', await pg.evaluate("!!document.querySelector('.n-over.on .n-dp')"), await pg.evaluate("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(x=>x.textContent.trim()).join('|')"))
        press = """()=>{window.lastYoutube=null;const el=[...document.querySelectorAll('.n-dp__menu .n-mi')].find(x=>/Trailer|Трейлер/.test(x.textContent));if(!el)throw Error('no Trailer item');$(el).trigger('n:enter')}"""
        await pg.evaluate("store.ln_trailer_mode='youtube'")
        await pg.evaluate(press); await pg.wait_for_timeout(1200); en = await pg.evaluate(KEY)
        await pg.evaluate("store.ln_trailer_lang='ru'")
        await pg.evaluate(press); await pg.wait_for_timeout(1200); ru = await pg.evaluate(KEY)
        print('English chosen:', en, '| then Russian chosen:', ru, '| errors:', errs)
        await b.close()
        if en != 'EN-VID': raise AssertionError('English: %r' % en)
        if ru != 'RU-DUB': raise AssertionError('Russian after English (expected the dubbed one): %r' % ru)
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
