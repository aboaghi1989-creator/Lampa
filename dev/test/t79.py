"""3.35: when the remote moves on from a trailer. YouTube's stop runs on the page's own thread (traces 18 Dec: ~150 ms
per press on the TCL, 60-450 ms pieces on the Chromecast) and landed in the middle of the move.
 1-5: the trailer player's own rules, with a fake trailer page that records what it is sent:
   a trailer already playing stops at once (holding it made the next move redraw ~19 pictures on the Chromecast);
   a trailer still loading is not stopped at once: the next trailer replaces it, or it is stopped 0.45 s later;
   a load that has to wait for YouTube's player stops the old video at once (no hidden video left running).
 A-C: the same through the app (fake Lampa h4.html, fake trailer page ownstub.html).
Fails on 3.34 (it stops a loading trailer at once). Optional argument: the build to test (default lampa-n.js)."""
import os, sys, asyncio, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'

UNIT = r"""async (body) => {
  const window = { addEventListener() {} }, document = { activeElement: null, body: { classList: { contains() { return true; } } } };
  const Lampa = { Storage: { get() { return ''; }, set() {} } }, TRBAD = { add() {} }, LNT = {};
  const OwnPlayer = (new Function('window', 'document', 'Lampa', 'TRBAD', 'LNT', 'dbg', 'mark', 'setInterval',
    body + '; return OwnPlayer;'))(window, document, Lampa, TRBAD, LNT, function () {}, function () {}, function () {});
  function mk(ready, dready) {
    const p = new OwnPlayer('t'), log = [];
    p.frame = { classList: { toggle() {} }, contentWindow: { postMessage(m) { log.push(m.type); } } };
    p.ready = ready; p.dready = dready; p.log = log; return p;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = [];
  let p = mk(true, true); p.load({ key: 'A' }, {}, () => {}); p.playing = true; p.log.length = 0; p.stop(true, true);
  out.push(['1 leaving a playing trailer: stop at once', p.log.slice(), ['stop']]);
  p = mk(true, true); p.load({ key: 'A' }, {}, () => {}); p.log.length = 0; p.stop(true, true);
  out.push(['2a leaving a loading trailer: nothing at once', p.log.slice(), []]);
  p.load({ key: 'B' }, {}, () => {}); await wait(600);
  out.push(['2b the next trailer replaces it, no stop', p.log.slice(), ['load']]);
  p = mk(true, true); p.load({ key: 'A' }, {}, () => {}); p.log.length = 0; p.stop(true, true); await wait(600);
  out.push(['3 leaving a loading trailer, nothing new: stopped 0.45 s later', p.log.slice(), ['stop']]);
  p = mk(false, true); p.load({ key: 'A', url: 'http://x/a.mp4' }, {}, () => {}); p.log.length = 0; p.stop(true, true);
  p.load({ key: 'B' }, {}, () => {}); await wait(600);
  out.push(['4 plain video loading, then YouTube before its player is ready: stop at once', p.log.slice(), ['stop', 'yt']]);
  p = mk(true, true); p.load({ key: 'A' }, {}, () => {}); p.log.length = 0; p.stop(true);
  out.push(['5 a stop without later: at once', p.log.slice(), ['stop']]);
  return out;
}"""

async def main():
    src = open(JS, encoding='utf-8').read()
    a, b = src.find('function OwnPlayer(id)'), src.find('var keySynth')
    assert 0 < a < b, 'the trailer player was not found in the build'
    bad = []
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await br.new_page()
        for name, got, want in await pg.evaluate(UNIT, src[a:b]):
            ok = got == want
            print(('ok   ' if ok else 'FAIL ') + name + ': got ' + json.dumps(got) + ('' if ok else ' want ' + json.dumps(want)))
            if not ok: bad.append(name)
        await pg.close()

        pg = await br.new_page(viewport={'width': 1280, 'height': 720})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE + '/h4.html', content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=JS, content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(4500)
        async def frame():
            for f in pg.frames:
                try:
                    if await f.evaluate("Array.isArray(window.__log)"): return f
                except Exception: pass
        async def log():
            f = await frame(); return await f.evaluate("window.__log.slice()") if f else []
        async def clear():
            f = await frame()
            if f: await f.evaluate("window.__log.length = 0")
        async def key(k): await pg.evaluate("ctrls.content['%s']()" % k)
        def stops(l): return [x for x in l if x == 'stop']
        # a tile trailer that plays (the fake page plays a load 400 ms after it)
        await key('down')
        for _ in range(40):
            await pg.wait_for_timeout(100)
            if 'is-play' in await pg.evaluate("document.querySelector('.is-f').className"): break
        await pg.wait_for_timeout(500)
        await clear(); await key('right'); await pg.wait_for_timeout(80)
        l = await log(); print('A leaving a playing trailer, after 80 ms:', l)
        if not stops(l): bad.append('A: a playing trailer was not stopped at once')
        await pg.wait_for_timeout(320)            # the next tile's trailer was asked for at +250 ms: still loading
        await clear(); await key('right'); await pg.wait_for_timeout(80)
        l0 = await log(); await pg.wait_for_timeout(900); l = await log()
        print('B leaving a loading trailer: after 80 ms', l0, '| after 980 ms', l)
        if stops(l): bad.append('B: a loading trailer got a stop although the next trailer replaced it')
        if not any(x.startswith('load') for x in l): bad.append('B: the next tile trailer was not loaded')
        await pg.wait_for_timeout(1500)
        await key('right'); await pg.wait_for_timeout(300)
        await clear(); await key('up'); await pg.wait_for_timeout(700)    # leave the row: no tile trailer after it
        l = await log(); print('C leaving the row from a loading trailer, after 700 ms:', l)
        if not stops(l) or (any(x.startswith('load') for x in l) and l.index('stop') > min(i for i, x in enumerate(l) if x.startswith('load'))):
            bad.append('C: the loading trailer was not stopped before anything else')
        print('errors', errs)
        if errs: bad.append('page errors')
        await br.close()
    if bad: raise AssertionError('; '.join(bad))
    print('PASS')
asyncio.run(main())
