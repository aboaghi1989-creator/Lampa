# one screensaver only: Lampa's own one must not come on over Lampa N's (real Lampa).  usage: t86.py [another lampa-n.js]
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('LN_VID',os.path.join(os.path.dirname(os.path.abspath(__file__)),'vid'))
import real
from real import *
if len(sys.argv)>1: B=os.path.abspath(sys.argv[1]); real.open=lambda p,*a,**k: open(B if str(p).endswith('/lampa-n.js') else p,*a,**k)
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        b,pg=await setup(p); J=pg.evaluate; own="document.querySelector('.n-saver').classList.contains('on')"; his="!!Lampa.Screensaver.worked"
        # ours after 12 s, Lampa's after 40 s without a key
        await J("()=>{Lampa.Storage.set('ln_saver','0.2');Lampa.Storage.set('screensaver',true);Lampa.Storage.set('screensaver_time','0.67')}")
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(300); await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(48000)
        need(await J(own),'Lampa N\'s screensaver is on'); need(not await J(his),'Lampa\'s own one is not on over it')
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(1200); need(not await J(own) and not await J(his),'one key and it is gone')
        # Lampa N's switched off: Lampa's own one works as Lampa's settings say
        await J("Lampa.Storage.set('ln_saver','0')"); await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(43000); need(not await J(own) and await J(his),'Lampa N\'s set to Off: Lampa\'s own comes as set there')
        await b.close(); print('PASS' if not bad else 'FAILED: %s'%bad); sys.exit(1 if bad else 0)
asyncio.run(main())
