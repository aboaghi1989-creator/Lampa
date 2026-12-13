"""Clean full-screen trailer keeps the current title art visible until video starts."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read()
        html = html.replace("var store={language:'ru'},defs", "var store={language:'ru',ln_trailer_lang:'ru',ln_trailer_mode:'clean'},defs")
        html = html.replace("if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});", "if(u.includes('/videos'))return ok({results:[{key:'RU-VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});")
        yt_waiting = YTE.replace("setTimeout(()=>parent.postMessage(JSON.stringify({event:'onStateChange',info:1,id}),'*'),200)", '')
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=yt_waiting, content_type='text/html'))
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
        await page.wait_for_timeout(1000)
        if not await page.evaluate("!!document.querySelector('.n-over.on .n-dp')"):
            raise AssertionError('details did not open')
        await page.evaluate("""()=>{const b=document.createElement('div');b.className='n-det__media';const i=new Image();i.src='https://img.test/title-backdrop.jpg';b.appendChild(i);document.body.appendChild(b)}""")
        await page.evaluate("""()=>{const el=[...document.querySelectorAll('.n-dp__menu .n-mi')].find(x=>/Trailer|Трейлер/.test(x.textContent));if(!el)throw Error('Trailer menu item missing');$(el).trigger('n:enter')}""")
        await page.wait_for_timeout(500)
        during = await page.evaluate("""()=>{const p=document.querySelector('.ln-tp'),i=p&&p.querySelector('.ln-tp__still'),f=p&&p.querySelector('iframe');return {poster:i&&i.currentSrc,posterOpacity:i&&getComputedStyle(i).opacity,spinner:!!(p&&p.querySelector('.ln-tp__spin')),frame:!!f,id:f&&f.getAttribute('data-lpid'),playing:p&&p.classList.contains('ln-tp--on')}}""")
        print('before first video frame:', during)
        if not during['poster'] or 'title-backdrop.jpg' not in during['poster'] or during['posterOpacity'] != '0.72' or not during['spinner'] or not during['frame'] or during['playing']:
            raise AssertionError('title artwork was not retained under the loading spinner')
        await page.evaluate("id=>window.postMessage({bridgeId:id,type:'stateChange',data:{state:1}},'*')", during['id'])
        await page.wait_for_timeout(500)
        after = await page.evaluate("""()=>{const p=document.querySelector('.ln-tp'),i=p&&p.querySelector('.ln-tp__still');return {playing:p&&p.classList.contains('ln-tp--on'),posterOpacity:i&&getComputedStyle(i).opacity,spinner:p&&getComputedStyle(p.querySelector('.ln-tp__spin')).display}}""")
        print('after video starts:', after, 'errors:', errors)
        if not after['playing'] or after['posterOpacity'] != '0' or after['spinner'] != 'none' or errors:
            raise AssertionError('title artwork did not fade after playback began cleanly')
        await page.evaluate("id=>window.postMessage({bridgeId:id,type:'error',data:{error:150}},'*')", during['id'])
        await page.wait_for_timeout(500)
        failed = await page.evaluate("()=>({overlay:!!document.querySelector('.ln-tp'),youtubeLaunches:window.youtubeLaunches||[],notys})")
        print('after embedded-player failure:', failed)
        if failed['overlay'] or failed['youtubeLaunches'] or 'ln_trailer_failed' not in failed['notys']:
            raise AssertionError('embedded trailer failure left Lampa or launched the YouTube app')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
