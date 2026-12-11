"""Build ../lampa-n.js from dev/base.js + dev/seg_*.js + dev/app.css.
Run:  python dev/build.py   (from the repo root or from dev/)
Bump dev/VERSION before each release; the version shows in Lampa's settings."""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(HERE, *a)
ver = open(P('VERSION')).read().strip()
css = open(P('app.css')).read()
# proportion profiles: each file lists every token itself; nothing is inherited or mixed
prof = {k: json.load(open(P('profiles', k + '.json'))) for k in ('original', 'netflix')}
used = set(re.findall(r'var\(--([a-zA-Z0-9]+)\)', css))
for k, d in prof.items():
    if set(d) != used or not all(d.values()): raise SystemExit('profile %s: missing %s, unused %s' % (k, sorted(used - set(d)), sorted(set(d) - used)))
css = ''.join('.n-p-%s{%s}\n' % (k, ';'.join('--%s:%s' % x for x in d.items())) for k, d in prof.items()) + css
def conv(m):
    v = float(m.group(1))
    if abs(v) <= 3: return m.group(0)
    return ('%.3f' % (v / 12.8)).rstrip('0').rstrip('.') + 'vw'   # designed at 1280px wide -> vw
css = '\n'.join(l if l.startswith('body.ln-n .player') else re.sub(r'(-?\d+(?:\.\d+)?)px', conv, l) for l in css.split('\n'))
code = ''.join(open(P('seg_' + k + '.js')).read() for k in ['head', 'nav', 'trail', 'rows', 'cat', 'new', 'search', 'det', 'saver', 'src', 'native', 'play', 'shell', 'perf'])
s = open(P('base.js')).read()
a = s.index('    var APP_CSS = ')
b = s.index("    var onFull = safe('card', function (e) {")
s = s[:a] + "    var APP_CSS = " + json.dumps(css) + ";\n\n" + code + s[b:]
s = re.sub(r"Lampa N v[0-9.]+", "Lampa N v" + ver, s, count=1)
s = re.sub(r"var VERSION = '[0-9.]+';", "var VERSION = '" + ver + "';", s, count=1)
s = ''.join(c if ord(c) < 128 else '\\u%04x' % ord(c) for c in s)   # ASCII only: TV charset safety
open(os.path.join(HERE, '..', 'lampa-n.js'), 'w').write(s)
print('built lampa-n.js', ver, len(s), 'bytes')
