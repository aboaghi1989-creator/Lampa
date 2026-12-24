#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The lists of trailers inside the app, Russian and English: every trailer the studios' own channels and the good trailer channels ever put on YouTube,
found by the film's name and year without asking YouTube (Tony, 24 Dec 2026: "this channel has many Russian trailers and there are many like this").

    python3 dev/trailers.py            the channels' newest videos (~1 minute; the first time all of them, ~10 minutes), then both lists
    python3 dev/trailers.py ru         only the Russian one
    python3 dev/trailers.py --offline  only the lists, from what is here
    python3 dev/trailers.py --all      every channel to its last page again (~5 minutes): what was missed before comes in, nothing goes out

Reads the public list of each channel's normal videos (UULF…: without the vertical ones, so no reels). No key, no sign-in. What was read stays in
dev/trailers/read/ (not in git); the result is dev/trailers/ru.txt and en.txt, which go into the app (player/tv/build.gradle.kts).

One line per name of a trailer, 25 signs, sorted, so the app finds one among ~60,000 in a moment without unpacking anything:
  7 the name (names.key)  2 the year  1 what the year is and whether a series: 0 film, 1 film, year of the upload, 2 series, 3 series, year of the upload
  1 season  1 how good (40-103)  1 which channel  11 YouTube's number of the video  1 end of line
The other half is triFind in dev/seg_trail.js; dev/test/a10.py checks that both write names the same way."""
import concurrent.futures as cf, datetime, json, os, re, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, 'trailers'))
from names import AL, key, norm, read

# how much a channel's trailer is worth: 100 the studio, the distributor, the streaming service itself; about 90 channels that show the studio's trailer as it is.
# Tony named Kinoman, HypeFilms, Film Kyrgyzstan, Sony, Okko, Амедиатека, Focus Features and Amazon MGM. At most 90 a list (one sign)
CH = '''100 UCKgFtx79Z1R61PQSB_XDUfA Sony Pictures Russia
100 UCrHeW5EfgJX-CDp3x6uOlKQ Universal Pictures Russia
100 UCuNBmYELgppqc9l94wseEeA WB Russia
100 UCyns3pEdmdVKYC5VsoIHgtQ Paramount Pictures Russia
100 UCtepcMKF1ykDS2A_2iXOTUw Вольга
100 UCGN_rY2M4fqmK2GWo3320oA Амедиатека
100 UCnrx5k1vuxbALlR3xWnuCkg Атмосфера Кино
100 UCoSZkP0mVJd1S5GUGALzdnA Централ Партнершип
100 UCzML2cPyKSodwiQD2PLmsLA Каро Премьер
100 UC7a8hHrl1lrK92Ab91sOXdA Okko
100 UC3xFnRb30O9DVFbjwihizKQ Иви
100 UCtJYgTuv37szD9vCxaQ9lAw KION
100 UCRgbyMytcwJwT86rlbBHFzQ START
100 UCVq_U7ZYmaTNK5VPu0_VyBw PREMIER
100 UCAHWAi9EOjP_5W2JxYfmkwQ Exponenta
100 UCwRvbLXj_kcAireIrqsBHCw Парадиз
100 UC4sQc58s4WTXWISFBkAxfKg Capella
100 UCQjejLy42aoY8cmyItEaolA Иноекино
100 UCHoVIRz40qXlT949XfYMHSQ Про:взгляд
100 UCkMH5IXRQJYxe2SGcN6WMKQ Пионер
100 UCpCM_ZJ47EbTwjYvYVb27PA Реанимедиа
100 UCqkV9XN8eN32zED6oQ4rOSQ СТВ
100 UCV1KBZSLgoiIvihKiU19VsA НМГ Кинопрокат
100 UCDalvE0aK5bHg7W4HVoXPRg Wink
93 UC6A-Z0jDKemh9-CwGbj5yog Kinoman
92 UCnRHJsRYt_v5ZwwEK--2z9g Film Kyrgyzstan
91 UCuFKgy1b8H0MG-uz47-4GUg HypeFilms
91 UCEScTo5Hk1YXsCqGW1zgQEw топКино
90 UCs9tHGGpNjOMiCnbqTGA1PQ iVideos
90 UCbd7vzvz5wFe7r_KaW5tQUw FRESH Trailers
88 UCleRM2GOR3OWb407Crdguug что в кино
87 UCNuQyDGBj28VwMRhCy_hTOw Киноафиша Трейлеры
86 UCuahEjhZcUVKnxWrnYvQzlw Кино Трейлеры
86 UCh9gYjgnUB1BRY0-LYJXKRg Трейлеры к фильмам
86 UCWefc2_DhNsJPYKqrI4y20A Русский Видеомонтаж
85 UCIJS492vYxG-9hAVfJUulVw MaxTrail
84 UCO-U2xLnQE6KDef6ZfJxPUw LandFM
84 UCMGdzDGdX8Tkmt7iFtCns3A КиноДоза
71 UCQ-yLLQ5kfGmCsy0mhhKSOA HDRELIZ *
71 UCnfZnJCMEhGtZsaMKxgpZnA Good Moments *
71 UC-9rsD7Uh8gQln12y7BPFCA Трейлер фильма *
71 UCdPoQ9zW96trtTNgqykpCUQ Трейлер ТВ *
71 UCtZqznNIdt3EvoX-_Ezto9w в трейлерах *
71 UCXhlljB0FvYw7XyhlIlUxjA Трейлеры Фильмов *
71 UCOyu4amOTvvOr-48j4-nhew Kinovolna *
71 UCDWRseZca--q6y_v88-YnuQ Трейлеры *
71 UCjeOs1uN4iReEwL1uMXAu8Q iTrailers *
80 UCq6H6Gw_fTIkB7kcFlNS8ZQ ЩитКэнХэппен
71 UCrhAMYQTnQRm8wyx6pw00pg Filmed **
71 UCMX7HPVkeE5A6oyN5atwVZA СМОТРИ **
71 UCZP2e8o_ITqFJO70QNQTtRw MATRIX **'''
EN = '''100 UCU4SM3j_9TNWaSu8KdGV50g Focus Features
100 UCuPivVjnfNo4mb3Oog_frZg A24
100 UCq0OueAsdxH6b8nyAspwViw Universal Pictures
100 UCjmJDM5pRKbUlVIzDYYWb6g Warner Bros.
100 UCz97F7dMxBNOfGYu3rx8aCw Sony Pictures Entertainment
100 UCF9imwPMSGz4Vq1NiTWCC7g Paramount Pictures
100 UC2-BeLxzUBSs0uSrmzWhJuQ 20th Century Studios
100 UCvC4D8onUfXzvjTOM-dBfEA Marvel Entertainment
100 UC_IRYSp4auq7hKLvziWVH6w Pixar
100 UCWOA1ZGywLbqmigxE4Qlvuw Netflix
100 UCQJWtTnAHhEG5w4uN0udnUQ Prime Video
100 UC_5niPa-d35gg88HaS7RrIw Disney
100 UC_976xMxPgzIa290Hqtk-9g Walt Disney Animation Studios
99 UCh7Xjisj6m8Hxcvg1HK9Dqg HBO Max UK
99 UCQphRgAhj5UxktrQNP3WF5g Disney UK
99 UCxw5iQs7tt4qbcLa31shZ7Q Sky TV
99 UCiZ47iCEOmqsyZU_6XP9ekg Channel 4
99 UCoEqHpK5VNVEBRvwL0EW8Gw ITV
100 UC1Myj674wRVXB9I4c6Hm5zA Apple TV
100 UCx-KWLTKlB83hDI6UKECtJQ HBO Max
100 UCVTQuK2CaWaTgSsoNkn5AiQ HBO
100 UCE5mQnNl8Q4H2qcv4ikaXeA Hulu
100 UCIrgJInjLS2BhlHOMDW7v0g Disney Plus
100 UCJ6nMHaJPZvsJ-HmUmj1SeA Lionsgate Movies
100 UCpy5dRhZd-JbZP4NsrnLt1w NEON
100 UCor9rW6PgxSQ9vUPWQdnaYQ Searchlight Pictures
100 UCf5CjDJvsFvtVIhkfmKAwAA Amazon MGM Studios
100 UCPgMAS8woHJ_o_OZdTR7kcQ Peacock
100 UCrRttZIypNTA1Mrfwo745Sg Paramount Plus
100 UCneoi6WTgRjMh4otvpwzv8w Magnolia Pictures
100 UCOn923UnbV8H9zo_lO6ZCRw Independent Film Company
100 UCafnP6JPjVq8AahYaThUelg Bleecker Street
100 UCtlp8d4cZg2eMrVbq7vxg9w STXfilms
100 UCpR3kmSyTYszJHWEcmpcnFQ Vertical
100 UCkaUErzjD9UUM8D-loIm5vA Saban Films
100 UCcCCIrXmIJOYamxWqeJzI2Q Shudder
100 UCb6-VM5UQ4Czj_d3m9EPGfg MUBI
100 UCAP57cF-FSjJKzzXg7ntPlQ Criterion
100 UCH45phx_o8pNt9PwbjxWhcA Roadside Attractions
100 UCruD_lL-5fmllpKMSL-yCyQ Sony Pictures Classics
100 UCCEfOHkckMXnoZQAjUZsMig Blumhouse
100 UCq7OHvWO6Z3u-LztFdrcU-g Illumination
100 UCb9ME2w6Y_4jChUVlWdltVg GKIDS
98 UC6pGDc4bFGD1_36IKv3FnYg Crunchyroll
100 UCmxURUIJXKnoC7_i1fPhs7Q amc+
100 UC2dIDJBf9W88PxGm-uHZPaQ FX Networks
100 UCtwMWJr2BFPkuJTnSvCESSQ SHOWTIME
100 UCXVxMuWK6l_pCyxEk07EIRw STARZ
100 UCX8CWR8XKh3IBexw8zvId8Q BBC Trailers
99 UCbxjDfYwfF8RjYBp5htJ38Q Warner Bros. UK
99 UCQLBOKpgXrSj3nPU-YC3K9Q Universal Pictures UK
99 UCFSILgKCKo35QYGz8Kob51g StudiocanalUK
99 UCQ2QDEN5wRiSJQXMAXRmwHg Lionsgate UK
99 UCefhESyKGOoCELWYdR_S4Wg Vertigo Releasing
99 UCKLYbSo2BNSekUF9jpmxP-Q Altitude Films
99 UCSTNp_bnKMUJ1XEyaTTUDHg Curzon
99 UC7QRIwDb8shSnZE8XB0lx4A RLJE Films
99 UCvE8nyjdQG0_rgx9u3oqadw Well Go USA
99 UCQIjTyWmLEdsfqMQay0yGMA Angel
100 UCiifkYAs_bq1pt_zbNAzYGg DC
100 UCZGYJFUizSax-yElQaFDp5Q Star Wars
98 UCBSs9x2KzSLhyyA9IKyt4YA Netflix Anime
99 UC0yD7rYO26CAbkOx4rJkCzg BritBox
99 UCSZ05t6CcC8sbvPzsoxXcPA Acorn TV
89 UCi8e0iOVk1fEOogdfu4YgfA Rotten Tomatoes Trailers
88 UCTCjFFoX1un-j7ni4B6HJ3Q Rotten Tomatoes Classic Trailers
89 UCz1GPotHecuLngiLuY739QQ Rotten Tomatoes TV'''
LISTS = {k: [(int(a), b, c) for a, b, c in (x.split(' ', 2) for x in t.split('\n'))] for k, t in (('ru', CH), ('en', EN))}
READ = os.path.join(HERE, 'trailers', 'read'); TODAY = datetime.date.today()
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36', 'Accept-Language': 'ru', 'Cookie': 'SOCS=CAI'}


def get(url, body=None):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers=dict(UA, **({'Content-Type': 'application/json'} if body else {}))), timeout=15).read().decode('utf-8', 'ignore')
        except Exception as e: err = e; time.sleep(1.5 * (i + 1))
    raise err


def ago(t):
    """'4 года назад': the day it was put up, about."""
    m = re.search(r'(\d+)\s+(\w+)\s+назад', t); n, w = (int(m.group(1)), m.group(2)) if m else (0, '')
    d = n * 365 if w[:2] in ('го', 'ле') else n * 30 if w[:3] == 'мес' else n * 7 if w[:3] == 'нед' else n if w[:2] in ('дн', 'де') else 0
    return (TODAY - datetime.timedelta(days=d)).isoformat() if m else ''


def walk(o, vids, more):
    if isinstance(o, dict):
        r = o.get('lockupViewModel')
        if r and r.get('contentId'):
            s = json.dumps(r, ensure_ascii=False); t = ((r.get('metadata') or {}).get('lockupMetadataViewModel') or {}).get('title', {}).get('content'); m = re.search(r'"text": "(\d+(?::\d\d)+)"', s); n = 0; g = re.search(r'"content": "([^"]*назад)"', s)
            for p in m.group(1).split(':') if m else []: n = n * 60 + int(p)
            if t: vids.append([r['contentId'], t, n, ago(g.group(1)) if g else ''])
            return
        r = o.get('continuationCommand')
        if r and r.get('token') and r.get('request', '').endswith('BROWSE'): more.append(r['token'])
        for v in o.values(): walk(v, vids, more)
    elif isinstance(o, list):
        for v in o: walk(v, vids, more)


def channel(c):
    """All its videos: [number, name, seconds, day], the newest first. What is here already is not read again."""
    f = os.path.join(READ, c[1] + '.json'); old = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else []; have = {x[0] for x in old}; new, said = [], ''; every = '--all' in sys.argv
    try:
        # now and then the page comes without its list (24 Dec: Marvel's, and its 9,500 videos were missing): asked again
        for i in range(4):
            new, more = [], []; h = get('https://www.youtube.com/playlist?list=UULF' + c[1][2:] + '&hl=ru&persist_hl=1'); m = re.search(r'ytInitialData\s*=\s*(?=\{")', h)
            if m: walk(json.JSONDecoder().raw_decode(h, m.end())[0], new, more)
            if new: break
            time.sleep(2 + 3 * i)
        else: raise Exception('no videos on its page')
        k = re.search(r'"INNERTUBE_API_KEY":"([^"]+)"', h).group(1); v = re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"', h).group(1)
        while more and (every or not any(x[0] in have for x in new[-100:])):
            l, m2 = [], []; walk(json.loads(get('https://www.youtube.com/youtubei/v1/browse?key=' + k, dict(context=dict(client=dict(clientName='WEB', clientVersion=v, hl='ru', gl='IE')), continuation=more[-1]))), l, m2)
            seen = {x[0] for x in new}; l = [x for x in l if x[0] not in seen]; new += l; more = m2 if l else []
    except Exception as e:
        said = str(e)[:60]
        if not old and len(new) < 100: new = []
        elif not old: said += ' (not all)'; json.dump(new, open(f + '.part', 'w', encoding='utf-8'), ensure_ascii=False)
    fresh = [x for x in new if x[0] not in have]
    if fresh and not (said and not old): json.dump(fresh + old, open(f, 'w', encoding='utf-8'), ensure_ascii=False)
    return fresh + old, len(fresh), said or ('' if fresh + old else 'NOTHING')


def worth(base, r, secs, day):
    w = base + (2 if r['said'] == 'd' else -14 if r['said'] == 's' else -48 if r['said'] == 'v' else 0) + (1 if r['k4'] else 0) - (0, 0, 7, 15)[r['teaser']] - min(r['nth'], 5) // 2
    if secs < 45: w -= 14
    elif secs > 240: w -= 6
    age = TODAY.year - int(day[:4]) if day else 0
    # before 2013 most were put up small. A re-uploader (71, with a *) stays above the studio's English one (70): Russian comes first
    return max(40, min(103, w - (0 if base == 71 else 12 if age > 13 else 4 if age > 10 else 0)))


RUS = re.compile(r'русск|дубл|на русском|\bru\b|\brus\b', re.I)  # a channel with a * shows foreign ones too: only those that say they are in Russian


def hand(lang, name='hand.txt'):
    """Tony's own choices (trailers/hand.txt: language, year, f film / s series, video, the names it goes by): before everything found."""
    for l in open(os.path.join(HERE, 'trailers', name), encoding='utf-8'):
        if l.startswith(lang + ' '): _, y, kind, v, names = l.strip().split(' ', 4); yield int(y), 2 if kind == 's' else 0, v, [x.strip() for x in names.split('|')]


YEARS = json.load(open(os.path.join(HERE, 'trailers', 'years.json'), encoding='utf-8')) if os.path.exists(os.path.join(HERE, 'trailers', 'years.json')) else {}
# TMDB has no Russian name for these: the app looks for them under the English one
ALSO = {norm(a): norm(b) for a, b in (('Локи', 'Loki'), ('Андор', 'Andor'), ('Хало', 'Halo'), ('Женщина-Халк: Адвокат', 'She-Hulk: Attorney at Law'), ('Женщина-Халк', 'She-Hulk: Attorney at Law'),
    ('Киберпанк: Бегущие по краю', 'Cyberpunk: Edgerunners'), ('Восьмое чувство', 'Sense8'), ('Провожающая в последний путь Фрирен', "Frieren: Beyond Journey's End"), ('Плохая обезьяна', 'Bad Monkey'))}

# ... and a title may have more than one Russian name ("Оно приходит за тобой" is "Оно. Следует за тобой" on its trailer). russian.py writes them down:
# {the other name: [the names the app shows]}, both as norm writes them
_OTHER = os.path.join(HERE, 'trailers', 'also.json'); OTHER = json.load(open(_OTHER, encoding='utf-8')) if os.path.exists(_OTHER) else {}


NOT = {'R-7cBhVcePs'}  # calls itself Russian and is not ("The Wire", HBO's own English one)


def build(lang, lists):
    best = {}; n = 0
    for y, kind, v, names in hand(lang):
        for nm in names: best.setdefault((key(norm(nm)), y, kind, 0), []).append((-103, -1, v))
    for y, kind, v, names in hand(lang, 'found.txt'):
        for nm in names: best.setdefault((key(norm(nm)), y, kind, 0), []).append((-71, -2, v))
    own = {x[2] for x in hand(lang)} | {x[2] for x in hand(lang, 'found.txt')} | NOT
    for i, (base, cid, name) in enumerate(LISTS[lang]):
        for v, t, secs, day in lists[cid]:
            if v in own: continue
            if name[-1] == '*' and not RUS.search(t): continue
            r = read(t, secs, lang)
            if not r: continue
            # ** : since the studios left Russia (2022) such a channel's trailers of new films are mostly somebody's own voice-over, and it does not say so
            if name[-2:] == '**' and day[:4] > '2022' and r['said'] != 'd': continue
            up = int(day[:4]) if day else TODAY.year; y = r['year'] if 1920 <= r['year'] <= TODAY.year + 3 else 0
            kind = (2 if r['series'] else 0) + (0 if y else 1); n += 1; w = worth(base, r, secs, day)
            # put up again years later, and no year said: when that was says nothing about the series (years.json: years.py asked TMDB)
            if name[-1] == '*' and not y and r['series']: y = next((YEARS[nm] + max(0, r['season'] - 1) for nm in r['names'] if YEARS.get(nm)), 0); kind = 2 if y else kind
            for nm in dict.fromkeys(r['names'] + ([y for x in r['names'] for y in ([ALSO[x]] if x in ALSO else []) + OTHER.get(x, [])] if lang == 'ru' else [])): best.setdefault((key(nm), y or up, kind, r['season']), []).append((-w, i, v))
    out = []
    for (k, y, kind, s), l in best.items():
        seen, c = set(), 0
        for w, i, v in sorted(l):
            # three are enough: the best and two to go on with, each from another channel
            if i in seen: continue
            seen.add(i); c += 1; out.append(k + AL[(y - 1900) >> 6] + AL[(y - 1900) & 63] + str(kind) + AL[s] + AL[-w - 40] + chr(35 + max(i, 0)) + v)
            if c == 3: break
    out.sort(); return ['#' + lang + '1 ' + TODAY.strftime('%Y%m%d') + ' %09d ' % len(out)] + out, n


if __name__ == '__main__':
    os.makedirs(READ, exist_ok=True); which = [k for k in LISTS if k in sys.argv] or list(LISTS); chans = [c for k in which for c in LISTS[k]]
    def here(c): f = os.path.join(READ, c[1] + '.json'); return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else []
    if '--offline' in sys.argv: got = [(here(c), 0, '') for c in chans]
    else:
        got = []
        with cf.ThreadPoolExecutor(8) as ex:
            for c, g in zip(chans, ex.map(channel, chans)): got.append(g); print('%-30s %5d videos, %5d new %s' % (c[2], len(g[0]), g[1], g[2]), flush=True)
    vids = {c[1]: g[0] for c, g in zip(chans, got)}
    for k in which:
        lines, n = build(k, vids); f = os.path.join(HERE, 'trailers', k + '.txt')
        assert all(len(x) == 24 for x in lines), [x for x in lines if len(x) != 24][:3]
        open(f, 'w', encoding='ascii', newline='\n').write('\n'.join(lines) + '\n'); print(k + ':', n, 'trailers,', len(lines) - 1, 'lines,', os.path.getsize(f) // 1024, 'KB')
