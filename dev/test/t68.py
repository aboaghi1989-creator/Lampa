"""Trailers in the viewer's language come from Lampa N's service when TMDB has none (and one row question)."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

PATCH = """(()=>{const R=Lampa.Reguest; window.svcAsk=[];
 Lampa.Reguest=function(){const r=new R(); const s=r.silent.bind(r);
  r.silent=(u,ok,f)=>{ if(u.includes('workers.dev')){svcAsk.push(u); return ok(u.includes('/trailers?')?{}:{ids:['RUVID1','RUVID2']});}
   if(u.includes('/videos')) return ok({results:[{key:'ENVID',iso_639_1:'en',type:'Trailer',site:'YouTube'}]});
   return s(u,ok,f)}; return r;};})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(200)
        await pg.evaluate(PATCH)
        await pg.wait_for_timeout(4500)
        await pg.evaluate("ctrls.content['down']()"); await pg.wait_for_timeout(3500)
        asks = await pg.evaluate("svcAsk")
        cur = None
        for f in pg.frames:
            if 'github.io' in f.url:
                try: cur = await f.evaluate("typeof cur!=='undefined'?cur:null")
                except Exception: pass
        print('asked:', [a.split('/v1/')[1][:60] for a in asks]); print('playing:', cur, 'errors:', errs)
        if not any('/trailer/' in a for a in asks): raise AssertionError('service not asked')
        if not any('/trailers?' in a for a in asks): raise AssertionError('row question not asked')
        if cur != 'RUVID1': raise AssertionError('the Russian trailer from the service did not play: %r' % cur)
        if errs: raise AssertionError(errs)
        print('PASS'); await b.close()
asyncio.run(main())
