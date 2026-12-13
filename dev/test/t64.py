"""Focused poster cards keep their image geometry in the box."""
import os, asyncio
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1920, 'height': 1080})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read()
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://img.test/**', lambda r: r.fulfill(body='', content_type='image/png'))
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await page.goto('http://lampa.test/h.html')
        await page.wait_for_timeout(1200)
        result = await page.evaluate("""()=>{
            const wrap=document.createElement('div');
            wrap.className='n-app';
            wrap.style.cssText='display:block;position:fixed;left:0;top:0;width:1200px;height:900px;overflow:visible';
            wrap.innerHTML='<div class="n-news__img" style="width:564px;height:318px"></div><div class="n-grid" style="width:900px"><div class="n-tile"></div></div>';
            document.body.appendChild(wrap);
            const news=wrap.querySelector('.n-news__img'), tile=wrap.querySelector('.n-tile');
            function measure(el){const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}
            const before={news:measure(news),grid:measure(tile)};
            news.classList.add('is-f'); tile.classList.add('is-f');
            const after={news:measure(news),grid:measure(tile),newsTransform:getComputedStyle(news).transform,gridTransform:getComputedStyle(tile).transform};
            return {before,after};
        }""")
        print('poster geometry before/after focus:', result, 'errors:', errors)
        if result['after']['newsTransform'] != 'none' or result['after']['gridTransform'] != 'none':
            raise AssertionError('poster focus still applies a scale/transform')
        for key in ('news', 'grid'):
            for axis in ('x', 'y', 'w', 'h'):
                if abs(result['before'][key][axis] - result['after'][key][axis]) > 0.1:
                    raise AssertionError(f'{key} poster geometry changed on focus at {axis}')
        if errors:
            raise AssertionError('browser errors: ' + '; '.join(errors))
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
