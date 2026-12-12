"""A tab keeps already-decoded hero artwork visible while its new request is pending."""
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
        html = html.replace('this.silent=(u,ok)=>{', 'this.silent=(u,ok)=>{const respond=j=>window.delayRequests?setTimeout(()=>ok(j),2200):ok(j);')
        html = html.replace('return ok(', 'return respond(')
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await page.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await page.goto('http://lampa.test/h.html')
        await page.wait_for_timeout(5000)
        old = await page.evaluate("""(()=>{const h=document.querySelector('.n-hero');return h&&[...h.querySelectorAll('.n-hero__bg img')].find(i=>parseFloat(getComputedStyle(i).opacity)>.5)?.src||''})()""")
        if not old or 'img.test' not in old:
            raise AssertionError('Home hero was not decoded before the tab-change test: ' + str(old))
        await page.evaluate('window.delayRequests=true')
        await page.evaluate("ctrls.content.up()")
        await page.wait_for_timeout(150)
        await page.evaluate("ctrls.content.right()")
        await page.wait_for_timeout(150)
        await page.evaluate("ctrls.content.right()")
        await page.wait_for_timeout(150)
        await page.evaluate("ctrls.content.enter()")
        await page.wait_for_timeout(500)
        during = await page.evaluate("""(()=>{const h=document.querySelector('.n-hero'),a=h&&[...h.querySelectorAll('.n-hero__bg img')].find(i=>parseFloat(getComputedStyle(i).opacity)>.5);return {screen:document.querySelector('.n-nav__tab.is-cur')?.dataset.go,src:a&&a.src,opacity:a&&getComputedStyle(a).opacity,title:h&&h.querySelector('.n-hero__title').textContent}})()""")
        print('during delayed tab load:', during)
        if during['screen'] != 'movies' or not during['src'] or 'img.test' not in during['src'] or during['opacity'] != '1' or during['title']:
            raise AssertionError('Previous decoded artwork was not retained while the tab request was pending')
        await page.wait_for_timeout(2700)
        after = await page.evaluate("""(()=>{const h=document.querySelector('.n-hero');return {title:h&&h.querySelector('.n-hero__title').textContent,imgs:[...h.querySelectorAll('img')].map(i=>i.src)}})()""")
        print('after data arrives:', after, 'errors:', errors)
        if not after['title'] or errors:
            raise AssertionError('New tab did not finish loading cleanly: ' + repr(after) + ' ' + repr(errors))
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
