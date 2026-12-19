"""3.36: YouTube's round pause mark is never shown (Tony, 18 Dec 2026).
YouTube draws a "||" button in the middle from the moment a trailer's picture moves, ~2.4 s on a good line and
longer while it buffers (measured on the Mac with the real trailer page). Every YouTube trailer, tile and full screen
included, keeps its picture until the mark is gone (2.8 s); after loading again it takes 4.2 s (3.38). A plain video
(Digital Digest) has no mark and shows at once. The trailer player is run with a fake trailer page.
Fails on 3.35 (a tile showed YouTube's picture after 0.1 s). Optional argument: the build to test."""
import os, sys, asyncio, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'

UNIT = r"""async (body) => {
  const window = { addEventListener() {} }, document = { activeElement: null, body: { classList: { contains() { return true; } } } };
  const Lampa = { Storage: { get() { return ''; }, set() {} } }, TRBAD = { add() {} }, LNT = {};
  const OwnPlayer = (new Function('window', 'document', 'Lampa', 'TRBAD', 'LNT', 'dbg', 'mark', 'setInterval',
    body + '; return OwnPlayer;'))(window, document, Lampa, TRBAD, LNT, function () {}, function () {}, function () {});
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function mk() {
    const p = new OwnPlayer('t');
    p.frame = { classList: { toggle() {} }, contentWindow: { postMessage() {} } };
    p.ready = true; p.dready = true; p.frameGate = true; return p;
  }
  async function shownAfter(what, video, steps) {
    const p = mk(); let at = 0; const t0 = Date.now();
    p.load(video, { what: what }, ok => { if (ok && !at) at = Date.now() - t0; });
    for (const [ms, st] of steps) { await wait(ms); p.onMsg({ type: 'state', data: { state: st, key: video.key } }); }
    await wait(4700);
    return at;
  }
  const out = [];
  for (const what of ['tile', 'full', 'hero', 'details']) {
    const at = await shownAfter(what, { key: 'A' }, [[50, 1]]);
    out.push([what + ': YouTube picture kept hidden until the mark is gone (2.8 s)', at >= 2750 && at <= 3100, true, at]);
  }
  let at = await shownAfter('tile', { key: 'B' }, [[50, 1], [1000, 3], [500, 1]]);
  out.push(['loading again 1 s in: hidden until that mark is gone too (4.2 s after it plays on)', at >= 1550 + 4150 && at <= 1550 + 4500, true, at]);
  const p = mk(); p.load({ key: 'C' }, { start: 3 }, () => {});
  for (const [ms, st] of [[20, 1], [1000, 3], [900, 1], [500, 9]]) { await wait(ms); p.onMsg({ type: 'state', data: { state: st, key: 'C' } }); }
  out.push(['it knows where the trailer is (3 s + 1 s, loading, + 0.5 s)', Math.abs(p.time() - 4.5) < 0.15, true, Math.round(p.time() * 1000)]);
  at = await shownAfter('tile', { key: 'dd:x', url: 'http://x/a.mp4' }, [[50, 1]]);
  out.push(['plain video: shown at once', at > 0 && at <= 400, true, at]);
  return out;
}"""


async def main():
    src = open(JS, encoding='utf-8').read()
    a = src.find('var MARK_MS')
    if a < 0: a = src.find('function OwnPlayer(id)')
    b = src.find('var keySynth', a)
    body = src[a:b]
    async with async_playwright() as p:
        br = await p.chromium.launch()
        page = await br.new_page()
        res = await page.evaluate(UNIT, body)
        await br.close()
    bad = 0
    for name, got, want, ms in res:
        ok = got == want
        bad += not ok
        print(('ok   ' if ok else 'FAIL ') + name + f'  [{ms} ms]')
    print('PASS' if not bad else f'FAIL {bad}')
    sys.exit(1 if bad else 0)

asyncio.run(main())
