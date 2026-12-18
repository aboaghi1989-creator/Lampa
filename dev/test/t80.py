"""3.36: reels (YouTube Shorts, vertical videos) are never trailers (Tony, 18 Dec 2026).
TMDB lists dozens of a film's official reels as "Teaser" and some as "Trailer" ("Official Vertical Trailer").
The picker drops names that say so; every picked trailer and back-up is checked once by YouTube's tall cover
picture (i.ytimg.com/vi/<id>/oar2.jpg is 1080x1920 for a vertical video, missing or wide for a normal one).
Here YouTube's pictures are faked: REEL* ids get a tall picture, WIDE* a wide one, the rest "not found".
Fails on 3.35 (no reel check). Optional argument: the build to test (default lampa-n.js)."""
import os, sys, asyncio, json, struct, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'


def png(w, h):
    raw = b''.join(b'\x00' + b'\x80' * w for _ in range(h))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b'')


UNIT = r"""async (body) => {
  const f = new Function('localStorage', 'wantedLang', 'trailerPref', body + '; return { pickTrailer, unreel, reelMem };');
  const mem = {}, ls = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  const T = f(ls, () => 'en', () => 'auto');
  const un = v => new Promise(r => T.unreel(v, r));
  const keys = v => v ? [v.key].concat((v.alts || []).map(a => a.key)) : null;
  const out = [];
  const tmdb = [
    { key: 'REEL1', type: 'Trailer', iso_639_1: 'en', official: true, name: 'Final Trailer', published_at: '2025-05-02' },
    { key: 'NAMED', type: 'Trailer', iso_639_1: 'en', official: true, name: 'Official Vertical Trailer', published_at: '2025-05-03' },
    { key: 'GOOD1', type: 'Trailer', iso_639_1: 'en', official: true, name: 'Official Trailer', published_at: '2025-04-01' },
    { key: 'REEL2', type: 'Teaser', iso_639_1: 'en', official: true, name: 'Trailer Tomorrow', published_at: '2025-05-01' },
    { key: 'WIDE1', type: 'Teaser', iso_639_1: 'en', official: true, name: 'Teaser', published_at: '2025-01-01' },
    { key: 'SHORT', type: 'Teaser', iso_639_1: 'en', name: 'Krypto #shorts', published_at: '2025-06-01' }
  ];
  let v = T.pickTrailer({ results: tmdb });
  out.push(['1 picker drops names saying vertical / shorts', keys(v).filter(k => k === 'NAMED' || k === 'SHORT'), []]);
  v = await un(v);
  out.push(['2 a reel picked first gives way to the next real trailer; reel back-ups go', keys(v), ['GOOD1', 'WIDE1']]);
  v = await un(T.pickTrailer({ results: [{ key: 'REEL3', type: 'Trailer', iso_639_1: 'en' }, { key: 'REEL4', type: 'Teaser', iso_639_1: 'en' }] }));
  out.push(['3 nothing but reels: no trailer', v, null]);
  await new Promise(r => setTimeout(r, 300));
  const before = window.__asked.length;
  v = await un(T.pickTrailer({ results: tmdb }));
  out.push(['4 checked once: no picture asked again', [window.__asked.length - before, keys(v)], [0, ['GOOD1', 'WIDE1']]]);
  v = T.pickTrailer({ results: tmdb });
  out.push(['5 known reels are left out by the picker itself', keys(v).filter(k => /^REEL/.test(k)), []]);
  v = await un({ key: 'dd:abc', url: 'https://x/a.mp4', alts: [{ key: 'REEL5' }, { key: 'GOOD2' }] });
  out.push(['6 a plain video (Digital Digest) is kept, its reel back-up goes', keys(v), ['dd:abc', 'GOOD2']]);
  out.push(['7 plain video never asked about', window.__asked.filter(u => u.indexOf('dd:') >= 0).length, 0]);
  return out;
}"""


async def main():
    src = open(JS, encoding='utf-8').read()
    a = src.find('function reelName(')
    if a < 0:
        print('FAIL: no reel check in this build'); sys.exit(1)
    b = src.find('return best;', a); b = src.find('}', b) + 1
    body = src[a:b]
    async with async_playwright() as p:
        br = await p.chromium.launch()
        page = await br.new_page()

        async def yt(route):
            u = route.request.url
            vid = u.split('/vi/')[1].split('/')[0]
            if vid.startswith('REEL'): await route.fulfill(body=png(108, 192), content_type='image/png')
            elif vid.startswith('WIDE'): await route.fulfill(body=png(128, 72), content_type='image/png')
            else: await route.fulfill(status=404, body=b'', content_type='text/html')
        await page.route('https://i.ytimg.com/**', yt)
        await page.route('http://t.test/', lambda r: r.fulfill(body='<html><body></body></html>', content_type='text/html'))
        await page.goto('http://t.test/')
        await page.evaluate("""() => { window.__asked = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.name.indexOf('i.ytimg.com') >= 0) window.__asked.push(e.name); })).observe({ type: 'resource', buffered: true }); }""")
        res = await page.evaluate(UNIT, body)
        await br.close()
    bad = 0
    for name, got, want in res:
        ok = json.dumps(got) == json.dumps(want)
        bad += not ok
        print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  got {got} want {want}'))
    print('PASS' if not bad else f'FAIL {bad}')
    sys.exit(1 if bad else 0)

asyncio.run(main())
