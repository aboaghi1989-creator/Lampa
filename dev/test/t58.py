# Regression: keep the selected Top 10 media box anchored while moving across ranks 1–10.
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1920,'height':1080})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        profile=os.environ.get('PROP','netflix')
        await pg.route('http://lampa.test/h.html',lambda r:r.fulfill(body=open(HERE+'/h4.html',encoding='utf-8').read().replace("var store={language:'ru'}", "var store={language:'ru',ln_prop:'"+profile+"'}"),content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js',lambda r:r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js',lambda r:r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**',lambda r:r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**',lambda r:r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(4500)
        for _ in range(24):
            found=await pg.evaluate("!!document.querySelector('.n-row.is-act .n-rank.is-f')")
            if found: break
            await pg.evaluate("ctrls.content.down()")
            await pg.wait_for_timeout(350)
        found=await pg.evaluate("!!document.querySelector('.n-row.is-act .n-rank.is-f')")
        if not found: raise AssertionError('Could not focus a Top 10 rank row')
        async def sample():
            return await pg.evaluate("""(()=>{const row=document.querySelector('.n-row.is-act'),t=row.querySelector('.n-row__track'),items=[...t.children],el=row.querySelector('.is-f'),box=el.classList.contains('n-rank')?el.querySelector('.n-rank__box'):el,r=box.getBoundingClientRect();return {index:items.indexOf(el),left:+r.left.toFixed(2),right:+r.right.toFixed(2),transform:getComputedStyle(t).transform}})()""")
        out=[]
        for i in range(10):
            cur=await pg.evaluate("(()=>{const r=document.querySelector('.n-row.is-act'),t=r.querySelector('.n-row__track');return [...t.children].indexOf(r.querySelector('.is-f'))})()")
            if cur != i:
                # Navigate to the requested index with one key per settled transition.
                direction='right' if cur < i else 'left'
                for _ in range(abs(cur-i)):
                    await pg.evaluate(f"ctrls.content['{direction}']()")
                    await pg.wait_for_timeout(350)
            out.append(await sample())
        # A burst is coalesced into one paint on the next animation frame. Verify both directions
        # still land on the same media anchor after the one-frame jump from rank 1 to rank 10.
        await pg.evaluate("for(let i=0;i<9;i++)ctrls.content.left()")
        await pg.wait_for_timeout(350)
        burst_left=await sample()
        await pg.evaluate("for(let i=0;i<9;i++)ctrls.content.right()")
        await pg.wait_for_timeout(350)
        burst_right=await sample()
        out.extend([burst_left,burst_right])
        lefts=[x['left'] for x in out]
        drift=max(lefts)-min(lefts)
        await pg.screenshot(path='/tmp/t58-top10.png')
        print('profile',profile,'samples',out,'frame-left spread',round(drift,2),'px','page-errors',errs)
        await b.close()
        if errs: raise AssertionError('Page errors: '+repr(errs))
        if drift > 2.0: raise AssertionError('Focused Top 10 media box drifted '+str(round(drift,2))+' px')

if __name__=='__main__': asyncio.run(main())
