"""Pictures whose stored copy was freed load from the web (no broken icon)."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1920, 'height': 1080})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await page.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await page.goto('http://lampa.test/h.html')
        await page.wait_for_timeout(4500)
        async def key(direction, count=1):
            for _ in range(count):
                await page.evaluate(f"ctrls.content['{direction}']()")
                await page.wait_for_timeout(180)
        # second start: pictures now come from the TV's store as copies (blob:)
        await page.reload(); await page.wait_for_timeout(5000)
        info = await page.evaluate("""()=>{const d=[...document.querySelectorAll('img.n-tile__po[data-src]')].map(i=>i.getAttribute('data-src'));
            const blobs=[...document.querySelectorAll('img')].filter(i=>(i.getAttribute('src')||'').startsWith('blob:')).length;
            return {waiting:d.length, blobInDataSrc:d.filter(x=>x.startsWith('blob:')).length, blobsShown:blobs}}""")
        print('posters waiting:', info)
        # a freed copy: revoke the copy behind a shown picture, load it again -> must come back from the web, not break
        res = await page.evaluate("""async()=>{const img=[...document.querySelectorAll('.n-app img')].find(i=>(i.getAttribute('src')||'').startsWith('blob:'));
            if(!img) return 'no blob picture';
            const b=img.getAttribute('src'); URL.revokeObjectURL(b); img.src=''; img.src=b;
            await new Promise(r=>setTimeout(r,800)); return {before:b.slice(0,5), after:(img.getAttribute('src')||'').slice(0,20), ok:img.complete&&img.naturalWidth>0}}""")
        print('freed copy:', res, 'page errors:', errors)
        if info['blobInDataSrc']: raise AssertionError('posters waiting hold picture copies')
        if isinstance(res, dict) and not res['ok']: raise AssertionError('freed copy stayed broken')
        if errors: raise AssertionError('Browser errors: ' + '; '.join(errors))
        print('PASS')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
