# 2.22: Netflix row move (from Tony's video): fixed frame, picture fades in, posters slide one step
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright
JS = """(()=>{const r=document.querySelector('.n-row.is-act'); const f=r.querySelector('.is-f'); const nx=f.nextElementSibling;
 const m=f.querySelector('.n-tile__media'); const fr=f.getBoundingClientRect(), nr=nx?nx.getBoundingClientRect():{left:0};
 return [Math.round(fr.left),Math.round(fr.width),Math.round(nr.left),+getComputedStyle(m).opacity.slice(0,4),+getComputedStyle(r.querySelector('.n-row__info')).opacity.slice(0,4)]})()"""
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
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(500); await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(900)
        print('row', await pg.evaluate("(()=>{const r=document.querySelector('.n-row.is-act');const t=r.querySelector('.n-row__track');return [r.querySelector('.n-row__title').textContent,t.children.length,[...t.children].indexOf(r.querySelector('.is-f')),t.children[1]&&t.children[1].className]})()"))
        for d in ['right','right','left']:
            await pg.evaluate(f"ctrls.content['{d}']()")
            out=[]
            for t in [0,40,80,120,200,300]:
                out.append((t, await pg.evaluate(JS)))
                await pg.wait_for_timeout(40 if t<120 else 80)
            print(d, out)
        await pg.screenshot(path='/tmp/t49.png')
        print('errors', errs); await b.close()
asyncio.run(main())
