# Lampa's own notices (e.g. "No network connection") inside Lampa N: a dark pop-up at the bottom centre, above the app,
# never over the N avatar in the top left (Tony, 9 Dec). Real Lampa (lampa.mx) + Lampa N.
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from real import *

async def main():
    async with async_playwright() as p:
        b, pg = await setup(p)
        await pg.evaluate("Lampa.Noty.show(Lampa.Lang.translate('network_noconnect') + ' - test')")
        await pg.wait_for_timeout(700)
        r = await pg.evaluate("""(()=>{const n=document.querySelector('.noty'),a=document.querySelector('.n-nav__ava')||document.querySelector('.n-app');
          const nr=n.getBoundingClientRect(),ar=a.getBoundingClientRect(),cx=nr.left+nr.width/2,cy=nr.top+nr.height/2,top=document.elementFromPoint(cx,cy);
          return {text:n.textContent,box:[nr.left|0,nr.top|0,nr.width|0,nr.height|0],ava:[ar.left|0,ar.top|0,ar.width|0,ar.height|0],
            onTop:!!(top&&n.contains(top)),bg:getComputedStyle(n).backgroundColor,vw:innerWidth,vh:innerHeight}})()""")
        if OUT: await pg.screenshot(path=os.path.join(OUT, 'r10-noty.png'))
        print(r, 'errors:', pg.errs)
        await b.close()
        bx = r['box']; cx = bx[0] + bx[2] / 2
        if abs(cx - r['vw'] / 2) > 20 or bx[1] < r['vh'] * 0.6: raise AssertionError('notice not at the bottom centre')
        a = r['ava']
        if not (bx[0] > a[0] + a[2] or bx[1] > a[1] + a[3]): raise AssertionError('notice over the avatar')
        if not r['onTop']: raise AssertionError('notice hidden under the app')
        print('PASS')
asyncio.run(main())
