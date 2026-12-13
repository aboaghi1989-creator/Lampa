"""Tony, 13 Dec: (1) a tile showed its written title, then the logo replaced it a second later: now a title fetched
ahead shows its logo in the first frame of focus and the written title never shows first; a title with no logo keeps
its written title. (2) Posters looked blurry for a moment (progressive JPEGs drawn while arriving): a card picture
stays hidden until it has fully arrived. (3) The focused wide picture was the small copy first: it is sharp at once."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright

SLOW = set()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        # every title has a logo and a text-free picture, except ids ending in 7
        html = open(HERE + '/h4.html', encoding='utf-8').read().replace(
            "if(u.includes('/images'))return ok({logos:[]});",
            "if(u.includes('/images')){const id=+/\\/(\\d+)\\/images/.exec(u)[1];return ok(id%10===7?{logos:[],backdrops:[]}:{logos:[{file_path:'/logo'+id+'.png',iso_639_1:'ru',vote_average:5}],backdrops:[{file_path:'/clean'+id+'.jpg',iso_639_1:null,vote_average:5,width:1920}]})}")
        assert '/logo' in html
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        async def img(r):
            u = r.request.url
            if SLOW and '/w500/' in u: await asyncio.sleep(1.5)
            await r.fulfill(body=png(u), content_type='image/png')
        await pg.route('https://img.test/**', img)
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        # every frame: is the focused tile's written title visible, is its logo there, which picture shows
        await pg.add_init_script("""window.F=[];(function f(){requestAnimationFrame(()=>setTimeout(g,0))})();function g(){const t=document.querySelector('.n-row.is-act .is-f');if(t){const n=t.querySelector('.n-tile__name'),bd=t.querySelector('.n-tile__bd');
          window.F.push({id:t.n_data&&t.n_data.id,text:!!n&&!n.classList.contains('has-logo')&&getComputedStyle(n).visibility!=='hidden'&&n.textContent.trim().length>0,logo:!!(n&&n.classList.contains('has-logo')),bd:bd&&bd.getAttribute('src')})}requestAnimationFrame(()=>setTimeout(g,0))}""")
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(3000)   # rest: the neighbours are fetched ahead
        await pg.evaluate("F.length=0"); await pg.evaluate("ctrls.content.right()"); await pg.wait_for_timeout(1500)
        fr = await pg.evaluate("F.slice()")
        tid = fr[-1]['id']
        mine = [f for f in fr if f['id'] == tid]
        print('next tile', tid, 'frames', len(mine), 'first', mine[0], 'last', mine[-1])
        if any(f['text'] for f in mine): raise AssertionError('the written title showed before the logo')
        if not mine[0]['logo']: raise AssertionError('the logo was not there in the first frame')
        if '/w780/' not in (mine[0]['bd'] or '') or 'clean' not in mine[0]['bd']: raise AssertionError('the first picture was not the sharp text-free one: %s' % mine[0]['bd'])
        # rows further down whose posters are still arriving (slowed to 1.5 s): none may show half-loaded
        SLOW.add(1)
        for _ in range(4): await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(150)
        chk = await pg.evaluate("""()=>{const a=[...document.querySelectorAll('.n-row .n-tile__po,.n-row .n-tile__bd,.n-row .n-pt__in img')].filter(i=>i.getAttribute('src'));
          return {all:a.length,arriving:a.filter(i=>!i.complete).length,shownArriving:a.filter(i=>!i.complete&&getComputedStyle(i).opacity!=='0').length}}""")
        await pg.wait_for_timeout(3000)
        after = await pg.evaluate("""()=>{const a=[...document.querySelectorAll('.n-row .n-tile__po,.n-row .n-tile__bd,.n-row .n-pt__in img')].filter(i=>i.getAttribute('src'));
          return {all:a.length,held:a.filter(i=>i.classList.contains('n-ld')).length}}""")
        print('while arriving', chk, 'after', after)
        if chk['arriving'] == 0: raise AssertionError('test did not catch posters arriving')
        if chk['shownArriving']: raise AssertionError('a picture showed while still arriving')
        if after['held']: raise AssertionError('a picture stayed hidden after it arrived')
        await b.close()
        if errors: raise AssertionError(errors)
        print('PASS')

if __name__ == '__main__':
    asyncio.run(main())
