"""Selected RU/EN trailer metadata must not cross-fallback to the other language."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

async def one(p, lang, mismatch_only=False, invalid_pref=False):
    browser = await p.chromium.launch()
    page = await browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    html = open(HERE + '/h4.html', encoding='utf-8').read()
    initial_pref = 'garbage' if invalid_pref else lang
    html = html.replace("var store={language:'ru'},defs", "var store={language:'ru',ln_trailer_lang:'" + initial_pref + "',ln_trailer_mode:'youtube'},defs")
    video_results = "{key:'EN-VID',iso_639_1:'en',type:'Trailer',site:'YouTube'}" if mismatch_only else "{key:'RU-VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'},{key:'EN-VID',iso_639_1:'en',type:'Trailer',site:'YouTube'}"
    html = html.replace("if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});", "if(u.includes('/videos'))return ok({results:[" + video_results + "]});")
    html = html.replace('window.appready=true;', "Lampa.Android.openYoutube=k=>window.lastYoutube=k;window.appready=true;")
    await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
    await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
    await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
    await page.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
    await page.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
    await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    await page.goto('http://lampa.test/h.html')
    await page.wait_for_timeout(4500)
    async def k(direction, count=1, delay=250):
        for _ in range(count):
            await page.evaluate(f"ctrls.content['{direction}']()")
            await page.wait_for_timeout(delay)
    await k('down')
    await k('down', 2)
    await k('enter')
    await page.wait_for_timeout(1200)
    if not await page.evaluate("!!document.querySelector('.n-over.on .n-dp')"):
        raise AssertionError(lang + ': details did not open')
    if not invalid_pref:
        await page.evaluate("lang=>{store.ln_trailer_lang=lang;store.ln_trailer_mode='youtube'}", lang)
    else:
        await page.evaluate("store.ln_trailer_mode='youtube'")
    await page.evaluate("""()=>{const el=[...document.querySelectorAll('.n-dp__menu .n-mi')].find(x=>/Trailer|Трейлер/.test(x.textContent));if(!el)throw Error('Trailer menu item missing');$(el).trigger('n:enter')}""")
    await page.wait_for_timeout(1200)
    result = await page.evaluate('window.lastYoutube || null')
    diagnostic = await page.evaluate("({pref:store.ln_trailer_lang,mode:store.ln_trailer_mode,notys:window.notys,frames:document.querySelectorAll('iframe').length})")
    print(lang, 'selected trailer key:', result, 'diagnostic:', diagnostic, 'errors:', errors)
    await browser.close()
    expected = None if mismatch_only else (lang.upper() + '-VID')
    if invalid_pref: expected = 'RU-VID'  # Invalid saved preference behaves as Auto using Lampa's RU language.
    label = lang + (' mismatch-only' if mismatch_only else '') + (' invalid-pref' if invalid_pref else '')
    if result != expected or errors:
        raise AssertionError(f'{label}: expected {expected}, got {result}; errors={errors}')

async def main():
    async with async_playwright() as p:
        await one(p, 'ru')
        await one(p, 'en')
        await one(p, 'ru', mismatch_only=True)
        await one(p, 'ru', invalid_pref=True)

if __name__ == '__main__':
    asyncio.run(main())
