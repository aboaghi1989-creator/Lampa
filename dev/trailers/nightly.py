#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Renews the lists of trailers for all TVs: python3 dev/trailers/nightly.py [--dry] [--offline] [--all] [--smaller]

Runs every night on GitHub (.github/workflows/trailers.yml), or here by hand. Reads the channels (../trailers.py), looks whether the new lists are sound and puts them
into the release `app` as trailers-ru.txt / trailers-en.txt. Every TV with Lampa N asks there once a day (Listed.kt); a new list counts from its next start on.
A list that lost trailers against the one that is online is not put there: better yesterday's than a broken one. What was read of the channels lies
in the release `trailers` (read.json.gz) and only grows. Its base was read in Ireland: a computer in America is shown others (HBO 8,600 videos instead of 3,000, of the
British channels a third less), and what plays only there is of no use to the TVs. GitHub's computers stand in America, but they stop at the first videos they know,
so they add only what is new. Now and then run it here with --all: that adds what only this side of the sea sees.
The names in it are written as the app
versions out there write them (names.py = triNorm in seg_trail.js): if that ever changes, the first line must say #ru2, or old apps find nothing."""
import gzip, json, os, re, shutil, subprocess, sys, tempfile, urllib.error, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = 'aboaghi1989-creator/Lampa'; LINE = 25
OWN = {'ru': 45894, 'en': 39873}  # never fewer than these (24 Dec 2026, without the promos of single episodes)


def sound(lang, b, least):
    """What is wrong with a list, '' = nothing. The same questions as Listed.whole in the app, and that it has not lost anything."""
    t = b.decode('ascii', 'replace'); m = re.match(r'#%s1 (\d{8}) (\d{9}) \n' % lang, t)
    if not m or len(b) % LINE: return 'not a list'
    l = t.split('\n')[:-1]
    if int(m.group(2)) != len(l) - 1 or any(len(x) != LINE - 1 for x in l): return 'not whole'
    if l[1:] != sorted(l[1:]): return 'not in order'
    if len(l) - 1 < least * .99: return 'only %d lines, there were %d' % (len(l) - 1, least)
    miss = [x.split(' ')[3] for x in open(os.path.join(HERE, 'hand.txt'), encoding='utf-8') if x.startswith(lang + ' ') and x.split(' ')[3] not in t]
    return 'chosen by hand but not in it: ' + ' '.join(miss) if miss else ''


def online(lang):
    try: return urllib.request.urlopen('https://github.com/%s/releases/download/app/trailers-%s.txt' % (REPO, lang), timeout=60).read()
    except urllib.error.HTTPError as e:
        if e.code == 404: return b''
        raise


READ = os.path.join(HERE, 'read'); STATE = 'https://github.com/%s/releases/download/trailers/read.json.gz' % REPO


def pull():
    """What was read before, here or there: put together, nothing goes out."""
    try: d = json.loads(gzip.decompress(urllib.request.urlopen(STATE, timeout=120).read()))
    except urllib.error.HTTPError as e:
        if e.code == 404: return print('no record of the channels yet')
        raise
    os.makedirs(READ, exist_ok=True); n = 0
    for c, l in d.items():
        if not re.fullmatch(r'UC[\w-]{22}', c): continue
        f = os.path.join(READ, c + '.json'); mine = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else []; have = {x[0] for x in mine}
        more = [x for x in l if x[0] not in have]; n += len(more)
        if more: json.dump(mine + more, open(f, 'w', encoding='utf-8'), ensure_ascii=False)
    print('the record: %d channels, %d videos that were not here' % (len(d), n))


def push(d):
    """The record goes back, unless it got smaller."""
    all_ = {f[:-5]: json.load(open(os.path.join(READ, f), encoding='utf-8')) for f in sorted(os.listdir(READ)) if f.endswith('.json')}; p = os.path.join(d, 'read.json.gz')
    with gzip.GzipFile(p, 'wb', mtime=0) as o: o.write(json.dumps(all_, ensure_ascii=False, separators=(',', ':')).encode())
    if subprocess.run(['gh', 'release', 'view', 'trailers', '-R', REPO], capture_output=True).returncode:
        subprocess.run(['gh', 'release', 'create', 'trailers', '-R', REPO, '--target', 'main', '--latest=false', '--title', 'Trailer lists: the record', '--notes', 'What the channels have put on YouTube so far (dev/trailers/nightly.py). Nothing to install.'], check=True)
    subprocess.run(['gh', 'release', 'upload', 'trailers', p, '-R', REPO, '--clobber'], check=True); print('the record is kept: %d channels, %d videos, %d KB' % (len(all_), sum(map(len, all_.values())), os.path.getsize(p) // 1024))


def main():
    pull(); subprocess.run([sys.executable, os.path.join(HERE, '..', 'trailers.py')] + [x for x in sys.argv[1:] if x in ('--offline', '--all')], check=True); bad = 0
    with tempfile.TemporaryDirectory() as d:
        put = []
        for lang in OWN:
            new = open(os.path.join(HERE, lang + '.txt'), 'rb').read(); was = online(lang); n = len(new) // LINE - 1; old = len(was) // LINE - 1 if was else 0
            why = sound(lang, new, OWN[lang] if '--smaller' in sys.argv else max(OWN[lang], old))  # --smaller: by hand, after a rule that leaves more out
            if why: bad = 1; print('%s: NOT published, %s' % (lang, why)); continue
            if was[LINE:] == new[LINE:]: print('%s: nothing new, %d lines' % (lang, n)); continue
            print('%s: %d lines, %d new, %d gone' % (lang, n, len(set(new.split(b'\n')[1:]) - set(was.split(b'\n')[1:])), len(set(was.split(b'\n')[1:]) - set(new.split(b'\n')[1:]))))
            put.append(shutil.copy(os.path.join(HERE, lang + '.txt'), os.path.join(d, 'trailers-%s.txt' % lang)))
        if '--dry' in sys.argv: print('only tried, nothing was published')
        elif put: subprocess.run(['gh', 'release', 'upload', 'app', *put, '-R', REPO, '--clobber'], check=True); print('published')
        if '--dry' not in sys.argv: push(d)
    sys.exit(bad)


if __name__ == '__main__': main()
