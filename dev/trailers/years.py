#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The first year of the series whose trailers a re-uploader (a channel with a * in ../trailers.py) put up without saying one: python3 dev/trailers/years.py
Asks TMDB once for each name and keeps the answer in years.json (0 = not sure which series it is). Run it now and then; the night only reads the file."""
import concurrent.futures as cf, json, os, re, sys, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]; ARGS = sys.argv; sys.argv = ['years.py']
import trailers as t
from names import norm, read
KEY = re.search(r"['\"]([0-9a-f]{32})['\"]", open(os.path.join(HERE, '..', 'base.js'), encoding='utf-8').read()).group(1); F = os.path.join(HERE, 'years.json')


def ask(shown):
    try: l = json.loads(urllib.request.urlopen('https://api.themoviedb.org/3/search/tv?language=ru&api_key=%s&query=%s' % (KEY, urllib.parse.quote(shown)), timeout=30).read())['results']
    except Exception: return None
    l = [x for x in l if x.get('first_air_date') and norm(shown) in (norm(x.get('name') or ''), norm(x.get('original_name') or ''))]; l.sort(key=lambda x: -x['vote_count'])
    # the well-known one, if no other of that name is nearly as well known
    return int(l[0]['first_air_date'][:4]) if l and l[0]['vote_count'] >= 20 and (len(l) < 2 or l[1]['vote_count'] * 8 < l[0]['vote_count']) else 0


def main():
    have = json.load(open(F, encoding='utf-8')) if os.path.exists(F) else {}; want = {}
    for base, cid, name in t.LISTS['ru']:
        f = os.path.join(t.READ, cid + '.json')
        if name[-1] != '*' or not os.path.exists(f): continue
        for v, title, secs, day in json.load(open(f, encoding='utf-8')):
            r = t.RUS.search(title) and read(title, secs, 'ru')
            if r and r['series'] and not r['year']:
                # as it is written: the part of the name the reader took
                for nm in r['names']:
                    if nm in have or nm in want: continue
                    w = re.split(r'\s[-–—|]\s|[(|]| / |\s(?:русск|официал|трейлер|тизер|\d+\s*(?:-?й\s*)?сезон|сезон)', title, flags=re.I)[0].strip(' "«»')
                    if norm(w) != nm: w = re.split(r'\s[-–—|]\s(?=\d+\s*(?:-?й\s*)?сезон|русск|официал|трейлер|тизер)|\s\d{4}\b', title, flags=re.I)[0].strip(' "«»')
                    want[nm] = w if norm(w) == nm else nm
    with cf.ThreadPoolExecutor(8) as ex: got = dict(zip(want, ex.map(ask, want.values())))
    have.update({k: v for k, v in got.items() if v is not None}); json.dump(have, open(F, 'w', encoding='utf-8'), ensure_ascii=False, sort_keys=True, indent=0)
    print('%d names asked, %d with a year; in the file %d, sure %d' % (len(want), sum(1 for v in got.values() if v), len(have), sum(1 for v in have.values() if v)))


if __name__ == '__main__': main()
