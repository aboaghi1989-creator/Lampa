"""A YouTube trailer that is wanted while the trailer page holds YouTube's player back (Digital Digest on: plain
videos first, YouTube 4 s later) makes the page load YouTube at once ('yt'). Measured on the Chromecast (14 Dec):
the start-up big-picture trailer ~1 s sooner. The fake page here sends 'ready' only 300 ms after 'yt', or after 8 s."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

STUB = """<html><body style="margin:0;background:#222"><script>
var id=new URLSearchParams(location.search).get('id'),cur='',yt=false;
function send(t,d){parent.postMessage({lnb:id,type:t,data:d||{}},'*')}
function ytReady(){if(yt)return;yt=true;send('ready',{frameGate:true})}
send('hello'); send('dready',{frameGate:true}); setTimeout(ytReady,8000);
addEventListener('message',e=>{var m=e.data;if(!m||m.lnb!==id)return;
 (window.__log=window.__log||[]).push(m.type+(m.data&&m.data.key?':'+m.data.key:''));
 if(m.type==='yt')setTimeout(ytReady,300);
 if(m.type==='load'&&!m.data.url){cur=m.data.key;window.__loadAt=Date.now()-window.__t0;document.body.style.background='linear-gradient(120deg,#22c55e,#0ea5e9)';setTimeout(()=>send('state',{state:1,key:cur}),400)}
 if(m.type==='stop'){cur='';document.body.style.background='#222'}});
window.__t0=Date.now();
</script></body></html>"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(body=STUB, content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html')
        on = False
        for _ in range(70):
            await pg.wait_for_timeout(100)
            if await pg.evaluate("!!document.querySelector('.n-pv iframe')"): break
        for _ in range(60):
            await pg.wait_for_timeout(100)
            if await pg.evaluate("!!document.querySelector('.n-hero.is-play')"): on = True; break
        fr = [f for f in pg.frames if f != pg.main_frame and 'github.io' in f.url]
        log = await fr[0].evaluate("window.__log||[]") if fr else []
        at = await fr[0].evaluate("window.__loadAt||0") if fr else 0
        print('hero trailer playing:', on, '| page got:', log[:4], '| YouTube load sent', at, 'ms after the page opened | errors:', errs)
        await b.close()
        if 'yt' not in log: raise AssertionError("the page was not asked to load YouTube at once")
        if not at or at > 4000: raise AssertionError('the trailer waited for the YouTube pause of the page')
        if not on: raise AssertionError('the hero trailer did not play')
        if errs: raise AssertionError(errs)
        print('PASS')
asyncio.run(main())
