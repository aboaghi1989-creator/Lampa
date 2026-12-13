"""A trailer YouTube refuses (or one that stalls twice) is skipped for 7 days: the next tile with that video keeps its
picture at once instead of loading it again. (Tony, 13 Dec: some tile trailers never started.)"""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

STUB = open(HERE + '/ownstub.html', encoding='utf-8').read().replace(
    "if(m.type==='load'){", "parent.postMessage({lnb:id,type:'_cmd',data:{c:m.type,k:(m.data||{}).key}},'*');\n if(m.type==='load'&&/BAD/.test(m.data.key)){cur=m.data.key;setTimeout(()=>send('error',{error:150,key:cur}),300);return}\n if(m.type==='load'){")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read().replace(
            "if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});",
            "if(u.includes('/videos'))return ok({results:[{key:'BAD-VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});")
        assert 'BAD-VID' in html
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(body=STUB, content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.add_init_script("window.cmdLog=[];window.addEventListener('message',e=>{const m=e.data;if(m&&m.type==='_cmd'&&m.data.c==='load')window.cmdLog.push(m.data.k)})")
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(5000)
        first = await pg.evaluate("window.cmdLog.splice(0)")
        bad = await pg.evaluate("localStorage.getItem('ln_tr_bad')")
        await pg.evaluate("ctrls.content.right()"); await pg.wait_for_timeout(5000)
        second = await pg.evaluate("window.cmdLog.splice(0)")
        print('first tile loads', first, '| skip list', bad, '| next tile loads', second, '| errors', errors)
        if 'BAD-VID' not in first: raise AssertionError('the trailer was not tried at first')
        if not bad or 'BAD-VID' not in bad: raise AssertionError('the refused trailer was not remembered')
        if 'BAD-VID' in second: raise AssertionError('the refused trailer was loaded again')
        if errors: raise AssertionError(errors)
        print('PASS')
        await b.close()

if __name__ == '__main__':
    asyncio.run(main())
