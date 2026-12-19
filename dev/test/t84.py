"""3.39: trailers everywhere, and never YouTube's boxes (Tony, 19 Dec 2026).
A. The trailer page ends a YouTube trailer 20 s early: YouTube lays its end screen (boxes with other videos) over the last
   5-20 s. Long trailers go round again, short ones stop; a video under 25 s cannot have boxes and plays to its end.
B. A trailer that was slow is no longer hidden for a week (the Chromecast had 99 good ones on its list): only what YouTube
   refuses is, and a title's slow trailers are still tried when there is nothing else.
C. A slow first trailer gives way to the next one, and Trailer then goes on with the one that is running.
D. "No trailer" because the line was down is asked again after 2 minutes.
Fails on 3.38. Optional arguments: the build to test, the trailer page to test."""
import os, sys, asyncio
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'
PAGE = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else ROOT + '/ln-yt.html'
bad = []
def need(c, m, x=''):
    print(('ok   ' if c else 'FAIL ') + m + (f'  [{x}]' if x != '' else ''), flush=True)
    if not c: bad.append(m)

API = """window.YT={Player:function(id,o){var me=this,on=o.events.onStateChange;window.P=me;me.t=0;me.run=0;me.log=[];
function st(s){me.run=s===1;on({data:s})}
setInterval(function(){if(me.run)me.t+=.1},100);
me.loadVideoById=function(v){me.t=v.startSeconds||0;st(3);setTimeout(function(){st(1)},30)};me.seekTo=function(t){me.log.push('seek '+t);me.t=t;st(3)};
me.playVideo=function(){me.log.push('play');setTimeout(function(){st(1)},30)};me.stopVideo=function(){me.log.push('stop');me.run=0};me.pauseVideo=function(){};
me.end=function(){st(0)};me.getCurrentTime=function(){return me.t};me.getDuration=function(){return window.DUR};me.getPlayerState=function(){return me.run?1:5};
me.getPlaybackQuality=function(){return 'hd1080'};me.getIframe=function(){return document.createElement('iframe')};me.mute=me.unMute=me.setVolume=me.unloadModule=function(){};
setTimeout(function(){o.events.onReady()},20)}};setTimeout(function(){onYouTubeIframeAPIReady()},20);"""

async def part_a(b):
    async def case(dur, loop):
        pg = await b.new_page()
        await pg.route('http://host.test/', lambda r: r.fulfill(content_type='text/html', body="<iframe id=f src='http://yt.test/ln-yt.html?id=x'></iframe><script>log=[];addEventListener('message',e=>{if(e.data&&e.data.type)log.push(e.data.type+':'+(e.data.data&&e.data.data.state))})</script>"))
        await pg.route('http://yt.test/**', lambda r: r.fulfill(path=PAGE, content_type='text/html'))
        await pg.route('https://www.youtube.com/iframe_api', lambda r: r.fulfill(body=API, content_type='application/javascript'))
        await pg.goto('http://host.test/'); await pg.wait_for_function("log.some(x=>x.startsWith('ready'))", timeout=8000)
        f = next(x for x in pg.frames if 'yt.test' in x.url); await f.evaluate("d=>{window.DUR=d}", dur)
        await pg.evaluate("l=>document.getElementById('f').contentWindow.postMessage({lnb:'x',type:'load',data:{key:'K',muted:true,start:3,loop:l}},'*')", loop)
        await pg.wait_for_function("log.includes('state:1')", timeout=5000); return pg, f
    ended = lambda pg: pg.evaluate("log.filter(x=>x==='state:0').length")
    async def to(f, t): await f.evaluate("t=>{P.t=t}", t)

    pg, f = await case(120, True); await to(f, 97.5); await pg.wait_for_timeout(1100)
    need(await ended(pg) == 0, 'A: a 2 minute trailer plays on until 20 s before its end')
    await to(f, 98.5); t = 0
    while not await ended(pg) and t < 40: await pg.wait_for_timeout(50); t += 1
    at = await f.evaluate("P.log.length?100:P.t"); need(await ended(pg) == 1 and at <= 100, 'A: it ends before the boxes', f'{at:.1f} of 120 s')
    need(await f.evaluate("P.log.join()") == 'seek 3,play', 'A: and goes round again from its start', await f.evaluate("P.log.join()")); await pg.close()
    pg, f = await case(120, False); await to(f, 99.9); await pg.wait_for_timeout(1300)
    need(await ended(pg) == 1 and await f.evaluate("P.log.join()") == 'stop', 'A: one that does not go round stops there'); await pg.close()
    pg, f = await case(38, True); await to(f, 17.9); await pg.wait_for_timeout(1300)
    need(await ended(pg) == 1 and await f.evaluate("P.log.join()") == 'stop', 'A: a short teaser stops before its boxes'); await pg.close()
    pg, f = await case(20, True); await to(f, 18); await pg.wait_for_timeout(1300)
    need(await ended(pg) == 0, 'A: a 20 s video cannot have boxes: to its end'); await f.evaluate("P.end()"); await pg.wait_for_timeout(200)
    need(await ended(pg) == 1, 'A: its end is told once'); await pg.close()

UNIT = r"""(src) => {
  let now = 1e12; const store = { ln_tr_bad: JSON.stringify({ A: { n: 2, t: now - 1000 } }) };
  const localStorage = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
  const make = () => new Function('localStorage', 'Date', src + '; return TRBAD;')(localStorage, { now: () => now });
  let T = make(); const V = () => ({ key: 'A', alts: [{ key: 'B' }, { key: 'C' }] }), k = v => v && [v.key].concat((v.alts || []).map(a => a.key)).join('');
  const out = [['B: what the old list hid is tried again', k(T.pick(V())), 'ABC'], ['B: the old list is gone', 'ln_tr_bad' in store, false]];
  T.add('A', false); T.add('A', false); out.push(['B: a slow trailer goes behind the others', k(T.pick(V())), 'BCA']);
  T.add('B', false); T.add('C', false); out.push(['B: all were slow: still tried', !!T.pick(V()), true]);
  now += 11 * 60000; out.push(['B: after 10 minutes as if nothing had happened', k(T.pick(V())), 'ABC']);
  T.add('A', true); out.push(['B: refused by YouTube: skipped', k(T.pick(V())), 'BC']);
  T = make(); out.push(['B: also after a restart', k(T.pick(V())), 'BC']);
  T.add('B', true); T.add('C', true); out.push(['B: all refused: the picture stays', T.pick(V()), null]);
  now += 8 * 86400000; out.push(['B: asked again after 7 days', k(T.pick(V())), 'ABC']);
  return out; }"""

async def lampa(b, init=''):
    ctx = await b.new_context(viewport={'width': 1280, 'height': 720}); pg = await ctx.new_page()
    html = open(HERE + '/h4.html', encoding='utf-8').read(); a = "if(u.includes('/videos'))return ok({results:[{key:'VID',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});"; assert a in html
    html = html.replace(a, "if(u.includes('/videos'))return ok(window.__down?null:{results:[{key:'SLOW',iso_639_1:'ru',type:'Trailer',official:true,site:'YouTube'},{key:'GOOD',iso_639_1:'ru',type:'Trailer',site:'YouTube'}]});")
    html = html.replace("var store={language:'ru'}", "var store={language:'ru',ln_trailer_lang:'ru',ln_trailer_mode:'clean'}")
    stub = open(HERE + '/ownstub.html', encoding='utf-8').read().replace("setTimeout(()=>send('state',{state:1,key:cur}),400)", "if(cur!=='SLOW')setTimeout(()=>send('state',{state:1,key:cur}),400)")
    def give(a): return lambda r: r.fulfill(**a)
    for u, a in (('http://lampa.test/h.html', dict(body=html, content_type='text/html; charset=utf-8')), ('http://lampa.test/jq.js', dict(path=HERE + '/jquery.min.js', content_type='application/javascript')),
                 ('http://lampa.test/ln.js', dict(path=JS, content_type='application/javascript')), ('https://aboaghi1989-creator.github.io/**', dict(body=stub, content_type='text/html')),
                 ('https://www.youtube.com/embed/**', dict(body=YTE, content_type='text/html')), ('https://fonts.googleapis.com/**', dict(body='', content_type='text/css'))): await pg.route(u, give(a))
    await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
    if init: await pg.add_init_script(init)
    await pg.goto('http://lampa.test/h.html'); await pg.wait_for_function("document.querySelector('.n-hero')", timeout=15000); await pg.wait_for_timeout(1500)
    return pg
async def log(pg): return await next(f for f in pg.frames if 'ln-yt.html' in f.url).evaluate("window.__log||[]")
async def k(pg, d, w=300): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)

async def part_c(b):
    pg = await lampa(b); ON = "document.querySelector('.n-pv').classList.contains('on')"
    await pg.wait_for_function(ON, timeout=20000); l = [x for x in await log(pg) if x.startswith('load')]
    need(l == ['load:SLOW', 'load:GOOD'], 'C: the slow trailer gives way to the next', ' '.join(l))
    await k(pg, 'right'); await k(pg, 'enter'); await pg.wait_for_function("document.querySelector('.n-dp.is-play')", timeout=15000)
    for _ in range(9):
        if 'Трейлер' in (await pg.evaluate("(document.querySelector('.n-dp .is-f')||{}).textContent||''")): break
        await k(pg, 'down', 150)
    n = len(await log(pg)); await pg.evaluate("ctrls.content.enter()"); await pg.wait_for_timeout(300); l = (await log(pg))[n:]
    need(await pg.evaluate(ON) and await pg.evaluate("!!document.querySelector('.n-pvf.is-play')") and l == ['unmute'], 'C: Trailer goes on with the one that is running', ' '.join(l))

async def part_d(b):
    pg = await lampa(b, "window.__down=true"); await k(pg, 'down'); await pg.wait_for_timeout(1500)
    need(not [x for x in await log(pg) if x.startswith('load')], 'D: line down: no trailer')
    await pg.evaluate("window.__down=false;const o=Date.now.bind(Date);Date.now=()=>o()+130000"); await k(pg, 'right', 600); await k(pg, 'left', 600)
    try: await pg.wait_for_function("document.querySelector('.n-tile.is-f.is-play,.n-rank.is-f.is-play')", timeout=14000); ok = True
    except Exception: ok = False
    need(ok, 'D: two minutes later it is asked again and plays')

async def main():
    src = open(JS, encoding='utf-8').read(); a = src.index('var TRBAD = {'); src = src[a:src.index('var PV = {', a)]
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        for name, got, want in await pg.evaluate(UNIT, src): need(got == want, name, got)
        await asyncio.gather(part_a(b), part_c(b), part_d(b)); await b.close()
    print('PASS' if not bad else f'FAIL {len(bad)}'); sys.exit(1 if bad else 0)
asyncio.run(main())
