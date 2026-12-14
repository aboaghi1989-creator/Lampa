"""Type on Lampa's own on-screen keyboard with adb arrow keys (it ignores `adb shell input text`).
Usage: ANDROID_SERIAL=... python3 dev/tvkeyboard.py https://...   or tokens:  python3 dev/tvkeyboard.py 'BS*3' a b c
'U' presses shift: it stays on (capitals) until 'U' is pressed again. 'ENT' presses Enter (adds the text): send it alone, as the last call. State (current key) is kept in KBSTATE (default /tmp/kbstate.json): delete it when the keyboard
opens fresh (focus starts on '#+'). Route: left edge, up/down along it, then right. Check each batch with a screenshot."""
import sys, subprocess, time, json, os
# Lampa's on-screen keyboard (960-wide screenshot coordinates), main layer
R = [
 [('#+',212),('1',258),('2',294),('3',331),('4',369),('5',407),('6',445),('7',482),('8',519),('9',557),('0',597),('-',633),('+',669),('=',709),('BS',753)],
 [('G',212),('q',271),('w',328),('e',384),('r',436),('t',487),('y',539),('u',593),('i',643),('o',695),('p',749)],
 [('a',210),('s',265),('d',320),('f',373),('g',426),('h',482),('j',535),('k',586),('l',637),('/',686),('ENT',745)],
 [('SH',210),('z',260),('x',305),('c',350),('v',395),('b',440),('n',486),('m',536),(',',580),('.',620),(':',659),('HTTP',728)],
]
pos = {}
for r,row in enumerate(R):
    for c,(k,x) in enumerate(row): pos[k]=(r,c)
st = os.environ.get('KBSTATE', '/tmp/kbstate.json')
cur = tuple(json.load(open(st))) if os.path.exists(st) else (0,0)
def moves(a, b):
    r,c = a; out=[]
    if r != b[0]:
        out += [21]*c; c = 0
        out += [20 if b[0] > r else 19]*abs(b[0]-r); r = b[0]
    out += [22 if b[1] > c else 21]*abs(b[1]-c); c = b[1]
    return out, (r,c)
def go(keys):
    for k in keys:
        subprocess.run(['adb','shell','input','keyevent',str(k)]); time.sleep(0.35)
seq=[]
toks = sys.argv[1:] if len(sys.argv) > 2 else list(sys.argv[1])
for ch in toks:
    k = {'U':'SH'}.get(ch, ch)
    n = 1
    if k.startswith('BS*'): n = int(k[3:]); k = 'BS'
    ms, cur2 = moves(cur, pos[k])
    go(ms + [23]*n); cur = cur2
    seq.append((ch, ms))
json.dump(list(cur), open(st,'w'))
print(seq)
