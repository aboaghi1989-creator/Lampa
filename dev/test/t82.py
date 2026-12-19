"""3.37: Kinopoisk and quality labels in Lampa N (Tony's list, 18-19 Dec 2026), through Lampa N's service, played here by the test.
- The details page says "Кинопоиск 8.1  IMDb 7.9" on the small line above the title ("N ФИЛЬМ"); nothing on the page
  moves when that answer comes late.
- A title TMDB has no Russian words for gets Kinopoisk's description and title: on the details page and under a tile.
- Quality labels (4K, Dolby Vision, Atmos, TS…) stand on the same line; what really played here in the last two weeks wins.
- With English chosen nothing is replaced; with the setting off nothing is asked; no answer leaves the page as it was.
Fails on 3.36 (no such line, English words stay). Optional arguments: the build to test, a folder for pictures."""
import os, sys, asyncio, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from t20 import png, YTE
from playwright.async_api import async_playwright
JS = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ROOT + '/lampa-n.js'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else ''

PATCH = r"""<script>
var T = %s, ASKED = [];
if (T.played) store.ln_q = T.played; store.language = T.lang; store.ln_prop = T.prop; if (T.off) store.ln_kp = false;
(function () {
  var Real = Lampa.Reguest;
  // saved titles have their own Russian words already: only TMDB's rows here
  if (T.gap) Lampa.Favorite.get = function () { return []; };
  function gap(x, en) {
    if (!T.gap || !x || !(x.title || x.name)) return x;
    var k = x.title ? 'title' : 'name';
    x[k] = en ? 'Family Plan' : '가족계획'; x['original_' + k] = '가족계획'; x.original_language = 'ko';
    x.overview = en ? 'English words.' : ''; return x;
  }
  Lampa.Reguest = function () {
    var r = new Real(), was = r.silent;
    r.silent = function (u, ok, fail) {
      if (u.indexOf('/v1/kp/') >= 0) { ASKED.push(u.split('/v1')[1]); return setTimeout(function () { T.none ? fail && fail() : ok(T.kp); }, T.late || 0); }
      if (u.indexOf('/v1/q/') >= 0 && T.q) return setTimeout(function () { ok({ l: T.q }); }, T.late || 0);
      if (u.indexOf('/v1/') >= 0) return fail && fail();
      was(u, function (j) {
        var en = u.indexOf('language=en') >= 0;
        if (j && j.results) j.results.forEach(function (x) { gap(x, en); }); else gap(j, en);
        ok(j);
      }, fail);
    };
    return r;
  };
})();
</script>"""
KP = {'kp': 8.1, 'imdb': 7.9, 'name': 'Семейный план', 'text': 'Русское описание с Кинопоиска.'}


async def case(b, name, t, steps):
    t = dict({'lang': 'ru', 'prop': 'netflix', 'kp': KP}, **t)
    pg = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    html = open(HERE + '/h4.html', encoding='utf-8').read()
    tag = '<script src="http://lampa.test/ln.js"></script>'; assert tag in html
    html = html.replace(tag, PATCH % json.dumps(t) + tag)
    await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
    await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
    await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=JS, content_type='application/javascript'))
    await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE + '/ownstub.html', content_type='text/html'))
    await pg.route('https://www.youtube.com/**', lambda r: r.fulfill(body=YTE, content_type='text/html'))
    await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
    await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    await pg.goto('http://lampa.test/h.html')
    key = lambda d: pg.evaluate("d=>ctrls.content[d]()", d)
    await pg.wait_for_selector('.n-tile', state='attached', timeout=15000)
    await pg.wait_for_selector('.n-app .n-hero .is-f, .n-app .n-nav .is-f', state='attached', timeout=15000)
    await pg.wait_for_function("!document.querySelector('.n-splash')||getComputedStyle(document.querySelector('.n-splash')).opacity==='0'", timeout=15000)
    out = await steps(pg, key)
    if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, name.split(':')[0].replace(' ', '_') + '.png'))
    await pg.close()
    return [(name + ' - ' + what, got, want) for what, got, want in out] + [(name + ' - errors', errs, [])]


async def to_tile(pg, key):
    for _ in range(6):
        await key('down'); await pg.wait_for_timeout(350)
        if await pg.evaluate("!!document.querySelector('.n-tile.is-f')"): return True
    return False


async def text(pg, sel): return await pg.evaluate("s=>{const e=document.querySelector(s);return e?e.textContent.replace(/\\u00a0/g,' ').trim():null}", sel)


async def until(pg, sel, want, ms=3000):
    try: await pg.wait_for_function("([s,w])=>{const e=document.querySelector(s);return !!e&&e.textContent.indexOf(w)>=0}", arg=[sel, want], timeout=ms)
    except Exception: pass
    return await text(pg, sel)


async def opened(pg, key):
    ok = await to_tile(pg, key); await key('enter')
    await pg.wait_for_selector('.n-dp .n-dp__cast div', state='attached', timeout=6000)
    return ok

RATES = 'Кинопоиск 8.1IMDb 7.9'
top = "['.n-dp__title','.n-dp__meta','.n-dp__menu'].map(q=>document.querySelector(q).getBoundingClientRect().top.toFixed(1)).join(' ')"


async def rated(pg, key):
    ok = await opened(pg, key); a = await pg.evaluate(top); early = await text(pg, '.n-dp__rates')
    got = await until(pg, '.n-dp__rates', 'IMDb'); b = await pg.evaluate(top)
    return [('a tile has the focus', ok, True), ('the line is empty until the answer comes', early, ''), ('ratings', got, RATES),
            ('nothing moved', b, a), ('asked once', await pg.evaluate('ASKED.length'), 1)]


async def gap(pg, key):
    await to_tile(pg, key)
    info = await until(pg, '.n-row.is-on .n-row__info p, .n-row__info p', 'Русское')
    under = await pg.evaluate("[...document.querySelectorAll('.n-row__info p')].some(p=>p.textContent==='Русское описание с Кинопоиска.')")
    await key('enter'); await pg.wait_for_selector('.n-dp .n-dp__cast div', state='attached', timeout=6000)
    return [('under the tile', under, True), ('description', await until(pg, '.n-dp__text', 'Русское'), KP['text']), ('title', await until(pg, '.n-dp__title', 'Семейный'), KP['name'])]


async def english(pg, key):
    await opened(pg, key)
    return [('ratings', await until(pg, '.n-dp__rates', 'IMDb'), 'Kinopoisk 8.1IMDb 7.9'), ('description stays English', await text(pg, '.n-dp__text'), 'English words.')]


async def off(pg, key):
    await opened(pg, key); await pg.wait_for_timeout(600)
    return [('no ratings', await text(pg, '.n-dp__rates'), ''), ('nothing asked', await pg.evaluate('ASKED.length'), 0)]


async def none(pg, key):
    await opened(pg, key); await pg.wait_for_timeout(600)
    return [('line stays empty', await text(pg, '.n-dp__rates'), ''), ('description untouched', 'Описание' in (await text(pg, '.n-dp__text')), True)]


async def labels(pg, key):
    ok = await opened(pg, key); a = await pg.evaluate(top)
    await until(pg, '.n-dp__rates', 'IMDb'); await pg.wait_for_timeout(300)
    got = await pg.evaluate("[...document.querySelectorAll('.n-dp__rates .n-age')].map(e=>e.textContent).join('|')")
    one = await pg.evaluate("(()=>{const r=document.querySelector('.n-dp__rates'),s=[...r.querySelectorAll('.n-age')].map(e=>Math.round(e.getBoundingClientRect().top));return new Set(s).size<2&&r.scrollWidth<=r.clientWidth+1})()")
    return [('labels', got, await pg.evaluate('T.want')), ('all on one line, nothing cut', one, True), ('nothing moved', await pg.evaluate(top), a)]


UNIT = r"""(body) => {
  const kept = {}, f = (new Function('store', 'storeSet', 'svcKey', body + '; return qPlayed;'))(() => kept, () => {}, d => 'movie:' + d.id);
  const t = (fmt, cam) => { delete kept['movie:1']; f({ id: 1 }, fmt, cam); return kept['movie:1'] ? kept['movie:1'].l.join(' ') : null; };
  return [t('3840x1600 DOLBY-VISION HDR \u00b7 EAC3-JOC 6'), t('3840x2160 HEVC HDR \u00b7 AC3 6'), t('1920x800 AVC \u00b7 TRUE-HD 8'), t('1920x1080 AVC \u00b7 MP4A-LATM 2', true), t('720x400 AVC'), t('')];
}"""


async def played(b):
    s = open(JS, encoding='utf-8').read(); i = s.find('function qPlayed('); pg = await b.new_page()
    got = await pg.evaluate(UNIT, s[i:s.index('function qualFor(')]) if i > 0 else None
    await pg.close()
    return [('labels from what really played', got, ['4K DV ATMOS', '4K HDR 5.1', 'HD 7.1', 'TS HD', '', None])]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        res = await asyncio.gather(
            case(b, 'ratings: late answer', {'late': 900}, rated), case(b, 'ratings original: late answer', {'late': 900, 'prop': 'original'}, rated),
            case(b, 'no Russian words at TMDB', {'gap': True}, gap), case(b, 'English chosen', {'gap': True, 'lang': 'en'}, english),
            case(b, 'labels: index', {'q': ['4K', 'DV', 'ATMOS'], 'want': '4K|Dolby Vision|Atmos', 'late': 500}, labels),
            case(b, 'labels original: index', {'q': ['4K', 'DV', 'ATMOS'], 'want': '4K|Dolby Vision|Atmos', 'late': 500, 'prop': 'original'}, labels),
            case(b, 'labels cinema: TS', {'q': ['TS'], 'want': 'TS'}, labels),
            case(b, 'labels played: wins', {'q': ['4K'], 'want': 'HD|5.1', 'played': {'movie:4': {'t': 4e12, 'l': ['HD', '5.1']}}}, labels), played(b),
            case(b, 'setting off', {'off': True}, off), case(b, 'no answer', {'none': True}, none), return_exceptions=True)
        await b.close()
    bad = 0
    for r in res:
        if isinstance(r, Exception): bad += 1; print('FAIL', repr(r)[:300]); continue
        for name, got, want in r:
            ok = got == want; bad += not ok
            print(('ok   ' if ok else 'FAIL ') + name + ('' if ok else f'  got {got!r}, wanted {want!r}'))
    print('PASS' if not bad else f'FAIL {bad}')
    sys.exit(1 if bad else 0)

asyncio.run(main())
