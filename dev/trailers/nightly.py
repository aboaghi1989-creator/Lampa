#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Renews the lists of trailers for all TVs: python3 dev/trailers/nightly.py [--dry] [--offline]

Runs every night on GitHub (.github/workflows/trailers.yml), or here by hand. Reads the channels (../trailers.py), looks whether the new lists are sound and puts them
into the release `app` as trailers-ru.txt / trailers-en.txt. Every TV with Lampa N asks there once a day (Listed.kt); a new list counts from its next start on.
A list that lost trailers against the one that is online is not put there: better yesterday's than a broken one. The names in it are written as the app
versions out there write them (names.py = triNorm in seg_trail.js): if that ever changes, the first line must say #ru2, or old apps find nothing."""
import os, re, shutil, subprocess, sys, tempfile, urllib.error, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = 'aboaghi1989-creator/Lampa'; LINE = 25
OWN = {'ru': 45987, 'en': 41553}  # what app 2.8 brought along: never fewer than these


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


def main():
    subprocess.run([sys.executable, os.path.join(HERE, '..', 'trailers.py')] + [x for x in sys.argv[1:] if x == '--offline'], check=True); bad = 0
    with tempfile.TemporaryDirectory() as d:
        put = []
        for lang in OWN:
            new = open(os.path.join(HERE, lang + '.txt'), 'rb').read(); was = online(lang); n = len(new) // LINE - 1; old = len(was) // LINE - 1 if was else 0
            why = sound(lang, new, max(OWN[lang], old))
            if why: bad = 1; print('%s: NOT published, %s' % (lang, why)); continue
            if was[LINE:] == new[LINE:]: print('%s: nothing new, %d lines' % (lang, n)); continue
            print('%s: %d lines, %d new, %d gone' % (lang, n, len(set(new.split(b'\n')[1:]) - set(was.split(b'\n')[1:])), len(set(was.split(b'\n')[1:]) - set(new.split(b'\n')[1:]))))
            put.append(shutil.copy(os.path.join(HERE, lang + '.txt'), os.path.join(d, 'trailers-%s.txt' % lang)))
        if '--dry' in sys.argv: print('only tried, nothing was published')
        elif put: subprocess.run(['gh', 'release', 'upload', 'app', *put, '-R', REPO, '--clobber'], check=True); print('published')
    sys.exit(bad)


if __name__ == '__main__': main()
