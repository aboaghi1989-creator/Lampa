"""Visible New & popular artwork is eager; offscreen entries stay lazy."""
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
        # Home nav → New & popular → Top 10 films.
        await key('up')
        await key('right', 3)
        await key('enter')
        await page.wait_for_timeout(700)
        await key('down')
        await key('right', 2)
        await key('enter')
        await page.wait_for_timeout(900)
        images = await page.evaluate("""()=>[...document.querySelectorAll('.n-news__img img')].map((img,i)=>({i,loading:img.loading,top:Math.round(img.getBoundingClientRect().top)}))""")
        print('New & popular image priorities:', images, 'page errors:', errors)
        if len(images) < 5:
            raise AssertionError('Expected at least five Top 10 news cards')
        if any(x['loading'] != 'eager' for x in images[:4]):
            raise AssertionError('The first four news cards are not eager-loaded')
        if any(x['loading'] != 'lazy' for x in images[4:]):
            raise AssertionError('Offscreen news cards lost deferred loading')
        if errors:
            raise AssertionError('Browser errors: ' + '; '.join(errors))
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
