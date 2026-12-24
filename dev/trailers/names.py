# -*- coding: utf-8 -*-
"""What a trailer's name on YouTube says: of which film, which year and season, dubbed or with subtitles. Used by ../trailers.py.
The same way of writing a name (norm, key) is in dev/seg_trail.js (triNorm, triKey): change both together."""
import re

AL = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz'  # in the order of their codes, so a sorted list stays sorted in JavaScript
NUM = {'первая': '1', 'вторая': '2', 'третья': '3', 'четвертая': '4', 'пятая': '5', 'шестая': '6', 'первый': '1', 'второй': '2', 'третий': '3', 'four': '4',
       'ii': '2', 'iii': '3', 'iv': '4', 'vi': '6', 'vii': '7', 'viii': '8', 'ix': '9', 'one': '1', 'two': '2', 'three': '3'}

WORD = {'одиннадцать': '11', 'двенадцать': '12', 'тринадцать': '13', 'eleven': '11', 'twelve': '12', 'thirteen': '13'}  # "11 друзей Оушена"


def norm(t):
    """'Дюна: Часть третья' and 'ДЮНА — ЧАСТЬ III' are the same name."""
    t = re.sub(r"['’`ʼ]", '', t.lower().replace('ё', 'е').replace('&', ' and '))
    w = [WORD.get(x, x) for x in re.findall(r'[a-z0-9а-яіїєґ]+', t)]
    out = []
    for i, x in enumerate(w):
        out.append(NUM[x] if x in NUM and i and (len(x) > 1) and (w[i - 1] in ('часть', 'part', 'глава', 'chapter', 'vol') or x in ('ii', 'iii', 'iv', 'vi', 'vii', 'viii', 'ix')) else x)
    # "часть 2" and "2" are one: "Дюна: Часть вторая" is "Дюна 2" on most channels
    out = [x for i, x in enumerate(out) if not (x in ('часть', 'part', 'глава', 'chapter', 'vol') and i and i + 1 < len(out) and out[i + 1].isdigit())]
    return ''.join(out)


def key(n):
    """Seven signs for a name: 42 bits of two FNV-1a sums."""
    a, b = 0x811c9dc5, 0x050c5d1f
    for c in n:
        for x in ((ord(c) & 255), (ord(c) >> 8)):
            a = ((a ^ x) * 0x01000193) & 0xffffffff
            b = ((b ^ x) * 0x010001a3) & 0xffffffff
    v = (a << 10) | (b >> 22)
    return ''.join(AL[(v >> (6 * i)) & 63] for i in range(6, -1, -1))


NOT = re.compile(r'фан[ -]?трейлер|fan[ -]?made|fan trailer|концепт|concept|пароди[яй]\b|parody|реакция на|реакции|обзор|разбор|переозвуч|смешной перевод|фрагмент|отрывок|отрывки|(тизер|трейлер)[ –—-]+(сцен[аы]|клип)|сцена из|удал[её]нн\w* сцен|'
                 r'интервью-шоу|эксклюзивное интервью с|как снима|за кадром|за кулисами съ[её]м|о съ[её]мках|тв[ -]?спот|tv[ -]?spot|\bспот|все (русские )?трейлеры|трейлеры|подборк|топ[ -]\d|лучшие (фильмы|трейлеры|сериалы)|новинки (недели|месяца|проката)|премьеры (недели|месяца)|'
                 r'иностранный трейлер|трейлер (en|eng)\b|(на|with) английск|трейлер трейлера|\bанонс\b|розыгрыш|конкурс|промо[ -]?ролик|геймплей|gameplay|(трейлер|тизер)\w*( к)?( запуска| выходу| релизу)? игры|(трейлер|тизер)\w* видеоигры|game trailer|\(игра|игра\)|ps[45]\b|playstation|xbox|nintendo|реалити|'
                 r'приглаша[ею]т|поздрав|с? ?вступлени|церемони|кинофестивал|\bклип\b|клипа\b|soundtrack|саундтрек|укра[їи]нськ|українськ|український|қазақ|казахск|на украинском', re.I)
CAR = re.compile(r'трейлер[ -]?(дом|для|прицеп)|дом-трейлер', re.I)
TR = re.compile(r'трейлер|тизер|trailer|teaser|трейелер|трэйлер', re.I)
# where a name ends: "— Русский тизер-трейлер", "| Финальный трейлер", " дублированный минутный трейлер"
END = re.compile(r'(?:^|[\s|│/\\:.,;!?—–•✩★·\-(«"“\[)\]]+)(?:(?:официальн\w*|оф\.?|русск\w*|русскоязычн\w*|дублир\w*|дубляж\w*|финальн\w*|перв\w{2}|втор\w{2}|трет\w{2}|нов\w{2}|заключительн\w*|большой|полный|основной|международн\w*|'
                 r'локализованн\w*|расширенн\w*|коротк\w*|минутн\w*|рождественск\w*|новогодн\w*|трогательн\w*|в?первые|final|official|new|red[- ]?band|green[- ]?band|main|first|second|full|international|domestic|global|extended|theatrical|restricted|exclusive|worldwide|uk|us|imax|hd|4k|4к|анонсирующ\w*|анонсн\w*)[\s|:.\-–—,]+){0,5}(?:teaser|trailer|трейлер|тизер|трэйлер|трейелер)', re.I)
LEAD = re.compile(r'^(?:\s*(?:анимационн\w*|документальн\w*|художественн\w*|турецк\w*|нов(?:ый|ая|ое)(?=\s+(?:фильм|сериал|трейлер|тизер|мульт|дублир|русск|официал))|фильм|сериал|мультфильм|мультсериал|аниме|дорама|мини-сериал|драма|комедия|триллер|трейлер|тизер|русский|официальный|дублированный|к|фильма|сериала|мультфильма|аниме)\s*[:—–-]?\s+)+', re.I)
SEAS = re.compile(r'\(?\s*(?:(\d{1,2})(?:-?[йяе]\w?)?\s*(?:сезон|season)|(?:сезон|season)\s*(\d{1,2}))\s*\)?', re.I)
QUOTED = re.compile(r'[«“"„]([^»”"“«]{2,80})[»”"“]')
YEAR = re.compile(r'(?<!\d)(19[2-9]\d|20[0-3]\d)(?!\d)')


# in English these words are parts of films' names too ("Squid Game", "Cast Away"): only what follows the name counts, but for the last ones
NOTEN = re.compile(r"\b((?:hindi|tamil|telugu|malayalam|spanish|french|german|italian|portuguese|polish|turkish)\s+(?:dub\w*|version|trailer|teaser|audio)|tv spot|spot|clip|scene|bloopers?|reaction|reacts|recap|explained|interview|announce(ment|r)?|sneak peek|promo|first look|game trailer|video ?game|gameplay|launch trailer|dlc|now playing|sing[- ]?along|lyric|music video|podcast|"
                   r"german|french|spanish|italian|deutsch|breakdown|easter eggs?|compilation|on set|own it|available now|blu-?ray|digital release|re-?release date|date reveal|title reveal|trailer (day|drop|launch|tease)|tomorrow)\b", re.I)
NEVER = re.compile(r"\b(tv spot|featurette|behind the scenes|asl|sign language|audio descri\w*|descriptive|hindi|tamil|telugu|malayalam|kannada|espa[nñ]ol|fran[cç]ais|italiano|portugu\w+|korean dub|legendado|doblado|subtitulado|vostfr|"
                   r"parody|fan[- ]?(?:made|edit)|date announcement|honest trailer|all trailers|trailer compilation|video ?game|gameplay|"
                   r"first (?:\d+|two|three|five|seven|ten|few) min(?:ute)?s?|opening scene|первые (?:\d+|две|три|пять|семь|десять) минут)\b", re.I)
OWN = re.compile(r"^\s*(?:(?:in|from|directed by|a)\s+)?(?:marvel (?:studios|television|animation)|marvel|disney(?:\s*(?:and|&|·|\+)?\s*(?:pixar|marvel|nature|channel)?)|pixar|dc(?: studios)?|dreamworks(?: animation)?|netflix|lucasfilm|national geographic|warner bros\.?(?: pictures)?|a24|tyler perry)['’]s?\s+", re.I)


# one episode's own ("The Son S02E04 Trailer", "Фишер 6 серия | Тизер"): not the series' trailer, and it gives the story away
EPI = re.compile(r'\bs\d{1,2}\s?[ex:.-]?\s?e(?:p(?:isode)?)?\.?\s?\d+|\bepisode\s*\d+|\b\d{1,2}x\d{2}\b|\d\s*[-–]?\s*(?:я\s+)?серия\b|\bсерия\s*\d', re.I)


def read(name, secs, lang='ru'):
    """None, or what the name says: titles (normed), year (0 = not said), season, series, teaser (0 none, 1 a word beside a trailer, 2 "teaser trailer", 3 a teaser), and how it speaks: 'd' dub, 's' subtitles, 'v' voice-over, '' not said."""
    n = re.sub(r'[\u200b-\u200f\u2060\ufeff]', '', name).replace('\u00a0', ' ').replace('\u0438\u0306', '\u0439').replace('\u0435\u0308', '\u0451')
    n = re.sub(r'[\U0001F000-\U0001FFFF\u2600-\u27bf\ufe0f]', ' ', n).replace('{', '(').replace('}', ')')
    # "Мизери - 1990 год - русский трейлер", "Один дома | 1990 | Комедия"
    n = re.sub(r'\s+[|–—-]\s+((?:19|20)\d\d)(?:\s+год\w?)?\s+(?=[|–—-]\s)', r' (\1) ', n)
    if not TR.search(n) or NOT.search(n) or CAR.search(n) or EPI.search(n) or not 25 <= secs <= 300: return None
    n = re.sub(r'(?<=\S)\s*_\s*', ' — ', n); n = re.sub(r'\s+I\s+(?=(?:официал|дубл|русск|финал|нов|тизер|трейлер|в кино))', ' | ', n, flags=re.I)
    if lang == 'en':
        # "Marvel Studios' Thunderbolts*", "In Theaters Friday"; other languages' versions are not for this list
        if NEVER.search(n): return None
        n = OWN.sub('', re.sub(r'\s+[-–—]\s+(?=(?:season|series|part)\b)', ' ', n, flags=re.I))
    low = n.lower()
    low = re.sub(r'озвучка\s+щит\w*(?:\s+студио)?', '', low) # that studio signs its dubbed ones so (Tony named it)
    said = 's' if 'субтит' in low else 'v' if re.search(r'озвуч|закадр|перевод|кубик в кубе|кураж|lostfilm|newstudio|alexfilm|coldfilm', low) else 'd' if re.search(r'дубл', low) else ''
    s = SEAS.search(n); season = int(s.group(1) or s.group(2)) if s else 0
    m = END.search(n); q = QUOTED.search(n)
    cut = m.start() if m else 0
    if m:
        # "Дюна: Часть третья — Русский трейлер": the words before a line belong to the name, whatever they are
        x = re.search(r'\s[—–-]\s|[|│—–]', m.group(0)); cut += x.start() if x else 0
        if not x:
            x = re.match(r'\W*(\w+)', m.group(0))
            if x and re.search(r'(?i)\b(часть|part|глава|книга|vol|chapter|сезон)\W*$', n[:cut]): cut += x.end()
    inside = [y for y in re.findall(r'[(\[]([^)\]]*)[)\]]', n)]
    years = [int(y) for x in inside for y in YEAR.findall(x)]
    rest = n[cut:] if cut else n
    if lang == 'en' and NOTEN.search(rest): return None
    if not years: years = [int(y) for y in YEAR.findall(rest)]
    # "2026" in "В кино с 2 января 2026", "2012" alone is a film's name
    head = n[:cut]
    x = re.search(r'[(,]\s*((?:19|20)\d\d)\b', head)
    if x and x.start() > 1:
        if not years: years = [int(x.group(1))]
        if x.group(0)[0] == '(': head = head[:x.start()] + head[x.end() + 1:] if '|' in head[x.end():x.end() + 4] or '/' in head[x.end():x.end() + 4] else head[:x.start()]
        else: head = head[:x.start()]
    names = []
    def put(t):
        t = SEAS.sub(' ', t); t = re.sub(r'[(\[][^)\]]*[)\]]?', ' ', t); t = LEAD.sub('', ' ' + t)
        for i, part in enumerate(x for x in re.split(r'\s*[|│]\s*|\s*/\s+|\s+/|\s*//\s*', t) if x.strip()):
            # after a line only the name it was made under can follow: "Белая ворона | Insecure", not "| Сериал с Юрием Стояновым"
            if i and re.search('[а-я]', part.lower()) and '|' in t: continue
            k = norm(re.sub(r'(?i)[.,]?\s*(фильм|сериал|мультфильм)\s*$', '', LEAD.sub('', ' ' + part)))
            if k in ('redband', 'comiccon', 'imax', 'hbo', 'netflix', 'more', 'moretv', 'wink', 'okko', 'kion', 'premier', 'start', 'spoiler', 'official', 'primevideo', 'appletv', 'peacock', 'hulu', 'max', 'a24', 'exclusive'): continue
            if k and k not in names and (len(k) > 1 and not re.fullmatch(r'(19|20)\d\d|\d{1,2}', k) or not names and t.strip() == head.strip()): names.append(k)
    if q and re.match(r'\s*:', n[q.end():]): q = None
    if q and (q.start() < 3 or not norm(re.sub(LEAD, '', ' ' + head)) or q.start() < (cut if m else 999) and len(norm(LEAD.sub('', ' ' + n[:q.start()]))) < 3): put(q.group(1))
    elif q and (not m or q.end() <= cut + 2) and re.match(r'(?i)\s*(анимационн\w*\s+|документальн\w*\s+)?(фильм|сериал|мультфильм|комеди|триллер|драм)', n): put(q.group(1))
    elif head: put(head)
    elif q: put(q.group(1))
    elif m:
        # "Трейлер фильма НАЗВАНИЕ", "Русский трейлер — НАЗВАНИЕ"
        t = END.sub(' ', n); put(re.split(r'[|(]', t)[0])
    # "Барби / Barbie (2023)", "Дюна (Dune, 2021)": the name it was made under too
    for x in inside:
        e = re.match(r"\s*([A-Za-z][A-Za-z0-9 :'’!?.,&-]{2,60}?)\s*(?:,\s*(?:19|20)\d\d)?\s*$", x)
        if e and not re.search(r'season|series|trailer|teaser|4k|hd|netflix|hbo|official|dub', e.group(1), re.I): put(e.group(1))
    # "Мстители 5: Доктор Дум" is TMDB's "Мстители: Доктор Дум"
    x = re.match(r'^(.*\D)\s?\d{1,2}\s*:\s*(.+)$', head)
    if x and names: put(x.group(1) + ' ' + x.group(2))
    if not names: return None
    series = bool(season or re.search(r'сериал|season|\d+\s*сери', low))
    return dict(names=names[:4], year=years[-1] if years else 0, season=min(season, 62), series=series, teaser=0 if not re.search(r'тизер|teaser', low) else 2 if re.search(r'(тизер|teaser)\w*[ -]*(трейлер|trailer)|(трейлер|trailer)[ -]*(тизер|teaser)', low) else 1 if re.search(r'трейлер|trailer', low) else 3, said=said,
                nth=int((re.search(r'(?:#|№|трейлер\s+)(\d)\b', low) or [0, 0])[1] or 0), k4=bool(re.search(r'4k|4к|2160', low)))
