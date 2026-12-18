
    /* ── catalogue: many more rows, rows that never end to the right, pages that never end downwards ──
       Every title comes from TMDB as it is; a row TMDB leaves empty is not shown. See dev/PLAN-catalogue.md. */

    var CAT = {
        region: 'IE',
        near: 12,     // the next page is asked for this many titles before the end of a row
        ahead: 12,    // rows kept ready below the focus; more are added when fewer are left (fast presses down outrun the network)
        batch: 6,     // rows added at a time
        band: 6,      // rows further than this from the focus give their pictures back
        keepL: 20, keepR: 30,   // the focused row keeps this many tiles before / after the focus drawn
        restL: 3, restR: 12     // the other rows near the focus keep this many
    };

    var CAT_SVC = [[8, 'Netflix'], [119, 'Prime Video'], [350, 'Apple TV+'], [337, 'Disney+'], [531, 'Paramount+']];
    var CAT_ANY = '8|119|350|337|531';
    var CAT_DECADES = [2020, 2010, 2000, 1990, 1980];

    function catProv(ids) { return 'with_watch_providers=' + ids + '&watch_region=' + CAT.region + '&with_watch_monetization_types=flatrate'; }
    function catYears(y, tv) { var f = tv ? 'first_air_date' : 'primary_release_date'; return f + '.gte=' + y + '-01-01&' + f + '.lte=' + (y + 9) + '-12-31'; }
    function catDisc(tv, q) { return 'discover/' + (tv ? 'tv' : 'movie') + '?' + q; }

    // a row: { ru, en, k: 'm' films | 't' series | 'mix' both (q is the discover query for both) | 'rec', p: list }
    function R(ru, en, k, p) { return { ru: ru, en: en, k: k, p: p }; }
    function svc(i, k) {
        var s = CAT_SVC[i], q = catProv(s[0]) + '&sort_by=popularity.desc';
        if (k === 'mix') return R('Популярное на ' + s[1], 'Popular on ' + s[1], 'mix', q);
        return k === 't' ? R('Сериалы ' + s[1], s[1] + ' series', 't', catDisc(true, q)) : R('Фильмы ' + s[1], s[1] + ' films', 'm', catDisc(false, q));
    }
    function gen(g, tv, ru, en, extra) {
        var nm = GENRE_NAMES[g];
        if (!nm && !ru) return null;
        return R(ru || nm[0], en || nm[1], tv ? 't' : 'm', catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 50 : 100) + '&with_genres=' + g + (extra || '')));
    }
    function kw(id, ru, en) { return R(ru, en, 'm', catDisc(false, 'sort_by=popularity.desc&vote_count.gte=50&with_keywords=' + id)); }
    function studio(id, name) { return R(name, name, 'm', catDisc(false, 'sort_by=popularity.desc&with_companies=' + id)); }
    function net(id, ru, en) { return R(ru, en, 't', catDisc(true, 'sort_by=popularity.desc&with_networks=' + id)); }
    function lang(l, tv, ru, en, extra) { return R(ru, en, tv ? 't' : 'm', catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 20 : 50) + '&with_original_language=' + l + (extra || ''))); }
    function decade(y, tv) {
        var s = (y % 100 < 10 ? '0' : '') + (y % 100);
        return R((tv ? 'Сериалы ' : 'Фильмы ') + (y >= 2000 ? y : s) + '-х', (tv ? 'Series of the ' : 'Films of the ') + (y >= 2000 ? y : s) + 's', tv ? 't' : 'm',
            catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 100 : 300) + '&' + catYears(y, tv)));
    }
    function fresh(tv) {
        var f = tv ? 'first_air_date' : 'primary_release_date';
        return R('Новое на сервисах', 'New on streaming', tv ? 't' : 'm', catDisc(tv, catProv(CAT_ANY) + '&sort_by=' + f + '.desc&' + f + '.lte=' + isoDay(0) + '&vote_count.gte=' + (tv ? 10 : 20)));
    }
    function blockbusters() { return R('Блокбастеры', 'Blockbusters', 'm', catDisc(false, 'sort_by=revenue.desc&primary_release_date.gte=' + (new Date().getFullYear() - 6) + '-01-01')); }
    function best(tv) { return R(tv ? 'Лучшие сериалы всех времён' : 'Лучшие фильмы всех времён', tv ? 'Best series of all time' : 'Best films of all time', tv ? 't' : 'm', catDisc(tv, 'sort_by=vote_average.desc&vote_count.gte=' + (tv ? 1500 : 3000))); }

    // the lists for each page (today's rows stay first; these come after them)
    function catList(screen) {
        var out = [];
        function add() { for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]); }
        if (screen === 'home') {
            add(svc(0, 'mix'),
                R('Фильмы недели', 'Films of the week', 'm', 'trending/movie/week'),
                { k: 'rec', at: 0 },
                svc(1, 'mix'), R('Сериалы недели', 'Series of the week', 't', 'trending/tv/week'),
                svc(2, 'mix'), R('Популярное на всех сервисах', 'Popular across all services', 'mix', catProv(CAT_ANY) + '&sort_by=popularity.desc'),
                lang('ru', false, 'Российские фильмы', 'Russian films'), gen(28, false), svc(3, 'mix'), fresh(false), gen(35, false),
                { k: 'rec', at: 1 },
                net(49, 'Сериалы HBO', 'HBO series'), gen(53, false), blockbusters(), lang('ru', true, 'Российские сериалы', 'Russian series'),
                gen(27, false), gen(878, false), kw(9672, 'Основано на реальных событиях', 'Based on a true story'),
                lang('ko', true, 'Корейские дорамы', 'Korean dramas', '&with_genres=18'), gen(16, true, 'Аниме', 'Anime', '&with_original_language=ja'),
                gen(80, true, 'Криминальные сериалы', 'Crime series'), svc(4, 'mix'), gen(99, false, 'Документальные фильмы', 'Documentaries'),
                gen(10751, false, 'Семейное кино', 'Family films'), gen(16, false), R('Мини-сериалы', 'Limited series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=100&with_type=2')),
                gen(10749, false), kw(9715, 'Супергерои', 'Superheroes'), kw(10051, 'Ограбления', 'Heists'), kw(4379, 'Путешествия во времени', 'Time travel'),
                kw(207317, 'Новогоднее и рождественское', 'Christmas films'), R('Британские сериалы', 'British series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&with_origin_country=GB')),
                studio(420, 'Marvel Studios'), studio(3, 'Pixar'), best(false), best(true), decade(1990, false), decade(1980, false), decade(2000, false));
        } else if (screen === 'movies') {
            add(R('Фильмы недели', 'Films of the week', 'm', 'trending/movie/week'), svc(0, 'm'), svc(1, 'm'), fresh(false), blockbusters(),
                lang('ru', false, 'Российские фильмы', 'Russian films'), svc(2, 'm'), kw(9672, 'Основано на реальных событиях', 'Based on a true story'), svc(3, 'm'),
                gen(80, false), gen(9648, false), kw(9715, 'Супергерои', 'Superheroes'), svc(4, 'm'), gen(10751, false, 'Семейное кино', 'Family films'),
                kw(10051, 'Ограбления', 'Heists'), gen(99, false, 'Документальные фильмы', 'Documentaries'), gen(10752, false), gen(36, false),
                kw(4379, 'Путешествия во времени', 'Time travel'), kw(207317, 'Новогоднее и рождественское', 'Christmas films'),
                studio(420, 'Marvel Studios'), studio(3, 'Pixar'), studio(10342, 'Studio Ghibli'), studio(41077, 'A24'), best(false),
                lang('fr', false, 'Французское кино', 'French films'), lang('ko', false, 'Корейское кино', 'Korean films'), lang('es', false, 'Испанское кино', 'Spanish films'),
                lang('ja', false, 'Японское кино', 'Japanese films'), lang('hi', false, 'Индийское кино', 'Indian films'),
                R('Ирландское кино', 'Irish films', 'm', catDisc(false, 'sort_by=popularity.desc&vote_count.gte=20&with_origin_country=IE')),
                gen(37, false), gen(10402, false), decade(2010, false), decade(2000, false), decade(1990, false), decade(1980, false));
        } else {
            add(R('Сериалы недели', 'Series of the week', 't', 'trending/tv/week'), net(213, 'Только на Netflix', 'Only on Netflix'), svc(0, 't'), svc(1, 't'),
                net(2552, 'Сериалы Apple TV+', 'Apple TV+ originals'), net(49, 'Сериалы HBO', 'HBO series'), fresh(true), lang('ru', true, 'Российские сериалы', 'Russian series'),
                svc(3, 't'), R('Мини-сериалы', 'Limited series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=100&with_type=2')),
                lang('ko', true, 'Корейские дорамы', 'Korean dramas', '&with_genres=18'), gen(16, true, 'Аниме', 'Anime', '&with_original_language=ja'),
                R('Британские сериалы', 'British series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&with_origin_country=GB')),
                svc(4, 't'), gen(10764, true, 'Реалити-шоу', 'Reality TV'), gen(10751, true, 'Семейные сериалы', 'Family series'), gen(10762, true, 'Детские сериалы', 'Kids'),
                gen(10768, true), gen(37, true, 'Вестерны', 'Westerns'), best(true),
                lang('es', true, 'Испанские сериалы', 'Spanish series'), lang('tr', true, 'Турецкие сериалы', 'Turkish series'), lang('ja', true, 'Японские сериалы', 'Japanese series'),
                decade(2010, true), decade(2000, true), decade(1990, true));
        }
        // after the list: every genre of every decade, so the page goes on as long as anyone scrolls
        var tv = screen === 'series', films = [28, 35, 53, 878, 27, 18, 10749, 12, 14, 80, 9648, 16, 10751], series = [80, 18, 35, 10765, 10759, 9648, 99, 16];
        CAT_DECADES.forEach(function (y) {
            var gs = screen === 'movies' ? films : tv ? series : films.slice(0, 7).concat(series.slice(0, 4));
            gs.forEach(function (g, i) {
                var isTvG = tv || (screen === 'home' && i >= 7), nm = GENRE_NAMES[g];
                if (!nm) return;
                var d = decade(y, isTvG);
                var when = d.ru.replace(/^(Фильмы|Сериалы) /, ''), whenEn = d.en.replace(/^(Films|Series) /, '');
                out.push(R(isTvG ? 'Сериалы: ' + nm[0].toLowerCase() + ' ' + when : nm[0] + ' ' + when, nm[1] + (isTvG ? ' series ' : ' ') + whenEn, isTvG ? 't' : 'm',
                    catDisc(isTvG, 'sort_by=popularity.desc&vote_count.gte=' + (isTvG ? 30 : 80) + '&with_genres=' + g + '&' + catYears(y, isTvG))));
            });
        });
        return out;
    }

    // how to ask TMDB for page N of a row
    function catPager(r) {
        function one(path, kind) {
            return function (page, cb) {
                tmdb(page > 1 ? path + (path.indexOf('?') >= 0 ? '&' : '?') + 'page=' + page : path, function (j) {
                    if (j && j.results && kind) j.results.forEach(function (x) { if (x && !x.media_type) x.media_type = kind; });
                    cb(j);
                });
            };
        }
        if (r.k !== 'mix') return one(r.p, r.k === 't' ? 'tv' : r.k === 'm' ? 'movie' : '');
        // films and series together, the most watched first, one page of each at a time
        var fm = one(catDisc(false, r.pm || r.p), 'movie'), fs = one(catDisc(true, r.pt || r.p), 'tv');
        return function (page, cb) {
            var a = null, b = null, left = 2;
            function done() {
                if (--left) return;
                if (!a && !b) return cb(null);
                var list = ((a && a.results) || []).concat((b && b.results) || []);
                list.sort(function (x, y) { return (y.popularity || 0) - (x.popularity || 0); });
                cb({ results: list, total_pages: Math.max((a && a.total_pages) || 0, (b && b.total_pages) || 0) });
            }
            fm(page, function (j) { a = j; done(); });
            fs(page, function (j) { b = j; done(); });
        };
    }

    function catKey(d) { return (isTv(d) ? 'tv' : 'movie') + d.id; }

    // the rows of a page, added a few at a time as the focus goes down
    function catOn() { return bool(field('ln_cat')); }

    function catFeed(scroll, screen) {
        if (!catOn()) return;
        scroll.n_feed = { list: catList(screen), at: 0, screen: screen };
        // the first new rows start loading once the page has settled (start-up stays as fast as before)
        setTimeout(function () { if (NAPP.view && NAPP.view.contains(scroll) && scroll.n_feed.at === 0) catAddRows(scroll, CAT.batch); }, 5000);
    }

    function catAddRows(scroll, n) {
        var f = scroll.n_feed;
        if (!f) return;
        var hist = listCards('history');
        while (n > 0 && f.at < f.list.length) {
            var r = f.list[f.at++];
            if (r.k === 'rec') {
                var d = hist[r.at];
                if (!d || !d.id) continue;
                var tv = isTv(d);
                lazyRow(scroll, L('Потому что вы смотрели «' + titleOf(d) + '»', 'Because you watched ' + titleOf(d)), (tv ? 'tv/' : 'movie/') + d.id + '/recommendations',
                    { tv: tv, cat: true, pager: catPager({ k: tv ? 't' : 'm', p: (tv ? 'tv/' : 'movie/') + d.id + '/recommendations' }) });
            } else lazyRow(scroll, L(r.ru, r.en), r.p, { tv: r.k === 't', cat: true, pager: catPager(r) });
            n--;
        }
    }

    // a catalogue row shows nothing new when most of its first titles open another row of this page
    function catSame(scroll, res) {
        var mine = res.slice(0, 10).map(catKey), rows = scroll.n_firsts || [];
        for (var i = 0; i < rows.length; i++) {
            var n = 0;
            for (var k = 0; k < mine.length; k++) if (rows[i][mine[k]]) n++;
            if (n >= 7) return true;
        }
        return false;
    }
    function catNote(scroll, res) {
        var m = {};
        res.slice(0, 10).forEach(function (d) { m[catKey(d)] = 1; });
        (scroll.n_firsts = scroll.n_firsts || []).push(m);
    }

    /* ── a row's next page ── */

    function catPut(row, list) {
        var c = row.n_cat, track = row.querySelector('.n-row__track');
        var add = list.filter(function (d) { var k = catKey(d); if (c.seen[k]) return false; c.seen[k] = 1; return true; });
        add.forEach(function (d) { track.appendChild(makeTile(d)); });
        if (row.n_pl) loadPosters(row);
        catWindow(row);
        return add.length;
    }

    function catMore(row) {
        var c = row.n_cat;
        if (!c || c.busy || c.end || (c.wait || 0) > Date.now()) return;
        // the rest of the page already here first
        if (c.rest && c.rest.length) { var r = c.rest; c.rest = null; catPut(row, r); return catNear(row); }
        if (c.page >= c.pages || c.page >= 500) { c.end = true; return; }
        c.busy = true;
        var pg = c.page + 1;
        c.fetch(pg, function (j) {
            c.busy = false;
            if (!NAPP.view || !NAPP.view.contains(row)) return;   // that page was left
            if (!j || !j.results) {
                // try again after 2, 5, then 15 s; and again whenever the focus comes near after that
                c.fails = (c.fails || 0) + 1;
                var ms = [2000, 5000, 15000][Math.min(c.fails, 3) - 1];
                c.wait = Date.now() + ms;
                setTimeout(function () { if (c.fails <= 3) catNear(row); }, ms + 50);
                return;
            }
            c.fails = 0;
            c.page = pg;
            if (j.total_pages) c.pages = Math.min(j.total_pages, 500);
            var n = catPut(row, c.clean(j));
            if (!n && c.page < c.pages) return catMore(row);   // a page of titles already shown: the next one
            catNear(row);
        });
    }

    function catIndex(row) {
        var track = row.querySelector('.n-row__track'), last = row.n_last;
        if (!track || !last) return 0;
        var items = track.children;
        for (var i = 0; i < items.length; i++) if (items[i] === last || items[i].contains(last)) return i;
        return 0;
    }

    function catNear(row) {
        if (!row.n_cat || !NAPP.focusEl || !row.contains(NAPP.focusEl)) return;
        var n = row.querySelector('.n-row__track').children.length;
        if (catIndex(row) >= n - CAT.near) catMore(row);
    }

    /* ── memory: only the tiles near the focus are drawn; the others keep their place, empty ── */

    function catDry(el) {
        if (el.n_dry || !el.n_data || el.classList.contains('is-f')) return;
        el.n_dry = 1;
        el.innerHTML = '';
    }
    function catWet(el, row) {
        if (!el.n_dry) return;
        el.n_dry = 0;
        el.innerHTML = tileHtml(el.n_data, el.n_opt);
        holdPics(el);
        applyWhere(el, el.n_data);
        row.n_wet = 1;
    }
    // keep the tiles from `a` before to `b` after the row's place drawn, the rest empty
    function catWindow(row, a, b) {
        if (row.classList.contains('n-row--rank')) return;
        var track = row.querySelector('.n-row__track');
        if (!track) return;
        var act = row.classList.contains('is-act');
        if (a == null) { a = act ? CAT.keepL : CAT.restL; b = act ? CAT.keepR : CAT.restR; }
        var items = track.children, at = catIndex(row);
        row.n_wet = 0;
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (!it.classList.contains('n-tile')) continue;
            if (a < 0 || i < at - a || i > at + b) catDry(it); else catWet(it, row);
        }
        if (row.n_wet && row.n_pl) loadPosters(row);
    }

    // tiles from `a` before to `b` after the row's place drawn; nothing is emptied here
    function catWetOnly(row, a, b) {
        if (row.classList.contains('n-row--rank')) return;
        var track = row.querySelector('.n-row__track');
        if (!track) return;
        var items = track.children, at = catIndex(row);
        row.n_wet = 0;
        for (var i = Math.max(0, at - a); i < items.length && i <= at + b; i++) if (items[i].classList.contains('n-tile')) catWet(items[i], row);
        if (row.n_wet && row.n_pl) loadPosters(row);
    }

    // called on every focus change, before the row opens. What can be seen is drawn at once: the focused row's
    // titles from 2 before to 10 after the focus. Work out of sight (the row's wider window, rows coming near, rows
    // far away giving their pictures back) runs a moment later, at most once every 0.25 s, so it never holds up the
    // move. It never waits for the remote to rest (3.04: on a fast Down the rows must be there before the focus):
    // rows come near 6 away, the focus moves at most ~3 rows in 0.25 s.
    function catFocus(e) {
        if (!catOn() || !NAPP.view || !e || !NAPP.view.contains(e)) return;
        var scroll = e.closest('.n-scroll');
        if (!scroll || scroll.closest('.n-dp') || scroll.closest('.n-eps')) return;
        var row = e.closest('.n-row'), sec = e.closest('.n-sec');
        if (row) {
            row.n_last = e;
            catWetOnly(row, 2, 10);
            catNear(row);
        }
        if (!NAPP.catT) NAPP.catT = setTimeout(function () { NAPP.catT = 0; catLater(); }, 250);
        if (sec === NAPP.catSec) return;
        NAPP.catSec = sec;
        var kids = scroll.children, at = -1, i;
        for (i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        // safety net: rows that can be on screen (the page may still be scrolling after a fast run of presses) are
        // drawn at once if that pass hasn't reached them yet
        for (i = Math.max(0, at - 4); at >= 0 && i < kids.length && i <= at + 4; i++) {
            var k = kids[i];
            if (k !== row && k.classList.contains('n-row') && k.n_far !== 0) { k.n_far = 0; catWindow(k); }
        }
        // the page goes on: more rows when few are left below
        if (scroll.n_feed && at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }

    // the work out of sight, for wherever the focus is now
    function catLater() {
        var e = NAPP.focusEl;
        if (!catOn() || !NAPP.view || !e || !NAPP.view.contains(e)) return;
        var scroll = e.closest('.n-scroll');
        if (!scroll || scroll.closest('.n-dp') || scroll.closest('.n-eps')) return;
        var row = e.closest('.n-row'), sec = e.closest('.n-sec');
        if (row) catWindow(row, CAT.keepL, CAT.keepR);
        // rows near the focus are drawn, those far away give their pictures back
        var kids = scroll.children, at = -1, i;
        for (i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        for (i = 0; i < kids.length; i++) {
            var k = kids[i];
            if (!k.classList.contains('n-row') || k === row) continue;
            var far = at >= 0 && Math.abs(i - at) > CAT.band;
            if (far && !k.n_far) { k.n_far = 1; catWindow(k, -1, -1); }
            else if (!far && (k.n_far || k.n_far === undefined)) { k.n_far = 0; catWindow(k); }
        }
    }

    // a row arrived or was dropped: the page may need more below the focus
    function catAfter(scroll) {
        if (!scroll.n_feed || !NAPP.focusEl || !scroll.contains(NAPP.focusEl)) return;
        var sec = NAPP.focusEl.closest('.n-sec'), kids = scroll.children, at = -1;
        for (var i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        if (at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }

    /* ── categories: the button row under the hero on Home (Netflix: Holidays, Thrillers, Action…) ──
       Each opens its own page: that category's films and series, as on Films / Series. m / t: the TMDB discover
       query for films / series (null: TMDB has nothing of that kind). */
    var CATS = [
        { ru: 'Новое и популярное', en: 'New & popular', go: 'new' },
        { ru: 'Праздники', en: 'Holidays', m: 'with_keywords=207317', t: 'with_keywords=207317' },
        { ru: 'Триллеры', en: 'Thrillers', m: 'with_genres=53', t: 'with_genres=9648' },
        { ru: 'Экшен', en: 'Action', m: 'with_genres=28', t: 'with_genres=10759' },
        { ru: 'О преступлениях', en: 'Crime', m: 'with_genres=80', t: 'with_genres=80' },
        { ru: 'Драмы', en: 'Dramas', m: 'with_genres=18', t: 'with_genres=18' },
        { ru: 'Фэнтези', en: 'Fantasy', m: 'with_genres=14', t: 'with_genres=10765' },
        { ru: 'Научная фантастика', en: 'Sci-fi', m: 'with_genres=878', t: 'with_genres=10765' },
        { ru: 'Ужасы', en: 'Horror', m: 'with_genres=27', t: null },
        { ru: 'Документалистика', en: 'Documentaries', m: 'with_genres=99', t: 'with_genres=99' },
        { ru: 'Комедии', en: 'Comedies', m: 'with_genres=35', t: 'with_genres=35' },
        { ru: 'Стендап', en: 'Stand-up', m: 'with_keywords=9716', t: 'with_keywords=9716' },
        { ru: 'Романтика', en: 'Romance', m: 'with_genres=10749', t: 'with_keywords=9840' },
        { ru: 'Семейное кино', en: 'Family', m: 'with_genres=10751', t: 'with_genres=10751' },
        { ru: 'Анимация', en: 'Animation', m: 'with_genres=16', t: 'with_genres=16' },
        { ru: 'Аниме', en: 'Anime', m: 'with_genres=16&with_original_language=ja', t: 'with_genres=16&with_original_language=ja' },
        { ru: 'Реалити', en: 'Reality', m: null, t: 'with_genres=10764' },
        { ru: 'Детям', en: 'Kids', m: 'with_genres=10751,16', t: 'with_genres=10762' },
        { ru: 'По любимым книгам', en: 'Based on books', m: 'with_keywords=818', t: 'with_keywords=818' },
        { ru: 'Реальные истории', en: 'True stories', m: 'with_keywords=9672', t: 'with_keywords=9672' },
        { ru: 'Супергерои', en: 'Superheroes', m: 'with_keywords=9715', t: 'with_keywords=9715' },
        { ru: 'Детективы', en: 'Mysteries', m: 'with_genres=9648', t: 'with_genres=9648' },
        { ru: 'Приключения', en: 'Adventure', m: 'with_genres=12', t: 'with_genres=10759' },
        { ru: 'Военные', en: 'War', m: 'with_genres=10752', t: 'with_genres=10768' },
        { ru: 'Исторические', en: 'History', m: 'with_genres=36', t: null },
        { ru: 'Вестерны', en: 'Westerns', m: 'with_genres=37', t: 'with_genres=37' },
        { ru: 'Музыка и мюзиклы', en: 'Music & musicals', m: 'with_genres=10402', t: null },
        { ru: 'Российское', en: 'Russian', m: 'with_original_language=ru', t: 'with_original_language=ru' },
        { ru: 'Корейское', en: 'Korean', m: 'with_original_language=ko', t: 'with_original_language=ko' }
    ];

    // each button has its own lettering, as on Netflix (free fonts with Russian letters, not Netflix's artwork):
    // [font, weight, italic, size in px of the 1280-wide design, letter spacing px, keep the case (no capitals), two lines]
    var CAT_LOOK = [
        ['Manrope', 800, 0, 19, 0, 1, 1], ['Comfortaa', 400, 0, 22, 3], ['Oswald', 700, 1, 27, 1], ['Russo One', 400, 0, 26, 2],
        ['Oswald', 700, 0, 20, 1], ['PT Serif', 700, 0, 25, 1], ['Cormorant SC', 600, 0, 27, 5, 1], ['Exo 2', 900, 1, 19, 0],
        ['Rubik', 900, 0, 27, 1], ['Oswald', 400, 0, 20, 1], ['Fira Sans Extra Condensed', 800, 0, 27, 1], ['Ubuntu Condensed', 400, 0, 27, 2],
        ['Cormorant Garamond', 500, 0, 26, 3], ['Comfortaa', 700, 0, 20, 0, 0, 1], ['Nunito', 900, 0, 24, 1], ['Unbounded', 700, 0, 22, 2],
        ['Exo 2', 900, 1, 24, 3], ['Amatic SC', 700, 0, 36, 2, 1], ['PT Serif', 700, 1, 19, 0, 1, 1], ['Old Standard TT', 700, 0, 21, 1],
        ['Russo One', 400, 1, 22, 1], ['Playfair Display', 700, 1, 24, 0, 1], ['Montserrat Alternates', 800, 0, 20, 1], ['Oswald', 700, 0, 24, 4],
        ['Yeseva One', 400, 0, 24, 1], ['Kelly Slab', 400, 0, 25, 2], ['Lobster', 400, 0, 25, 0, 1], ['Ruslan Display', 400, 0, 26, 1], ['Jura', 700, 0, 25, 3]
    ];
    // one request for all those fonts, only the letters the buttons use (a few KB each)
    function catFonts() {
        if (document.getElementById('ln-catfont')) return;
        var fam = {}, chars = {};
        CAT_LOOK.forEach(function (l) { (fam[l[0]] = fam[l[0]] || {})[(l[2] ? 1 : 0) + ',' + l[1]] = 1; });
        CATS.forEach(function (c) { (c.ru + c.en + c.ru.toUpperCase() + c.en.toUpperCase() + c.ru.toLowerCase() + c.en.toLowerCase() + '&+-').split('').forEach(function (ch) { chars[ch] = 1; }); });
        var q = Object.keys(fam).filter(function (n) { return n !== 'Manrope'; }).map(function (n) {
            var v = Object.keys(fam[n]).sort();
            return 'family=' + n.replace(/ /g, '+') + ':ital,wght@' + v.join(';');
        }).join('&');
        var l = document.createElement('link');
        l.id = 'ln-catfont';
        l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?' + q + '&text=' + encodeURIComponent(Object.keys(chars).join('')) + '&display=swap';
        document.head.appendChild(l);
    }
    function catLook(i) {
        var l = CAT_LOOK[i] || CAT_LOOK[0], vw = function (px) { return (px / 12.8).toFixed(3) + 'vw'; };
        return 'font-family:\'' + l[0] + '\',Manrope,sans-serif;font-weight:' + l[1] + ';font-style:' + (l[2] ? 'italic' : 'normal') + ';font-size:' + vw(l[3]) +
            ';letter-spacing:' + vw(l[4]) + (l[5] ? ';text-transform:none' : '') + (l[6] ? ';white-space:normal;max-width:' + vw(150) + ';line-height:1.05' : '');
    }

    // the rows of one category's page
    function catPage(c, kind) {
        var out = [], m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        function both(ru, en, qm, qt) {
            if (m && t) out.push({ ru: ru, en: en, k: 'mix', pm: m + '&' + qm, pt: t + '&' + (qt || qm) });
            else if (m) out.push(R(ru, en, 'm', catDisc(false, m + '&' + qm)));
            else if (t) out.push(R(ru, en, 't', catDisc(true, t + '&' + (qt || qm))));
        }
        if (m) out.push(R('Фильмы', 'Films', 'm', catDisc(false, m + '&sort_by=popularity.desc&vote_count.gte=50')));
        if (t) out.push(R('Сериалы', 'Series', 't', catDisc(true, t + '&sort_by=popularity.desc&vote_count.gte=20')));
        if (m) out.push(R('Новые фильмы', 'New films', 'm', catDisc(false, m + '&sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-150) + '&primary_release_date.lte=' + isoDay(0))));
        if (t) out.push(R('Новые сериалы', 'New series', 't', catDisc(true, t + '&sort_by=popularity.desc&first_air_date.gte=' + isoDay(-240) + '&first_air_date.lte=' + isoDay(0))));
        if (m) out.push(R('Фильмы с высоким рейтингом', 'Highest rated films', 'm', catDisc(false, m + '&sort_by=vote_average.desc&vote_count.gte=300')));
        if (t) out.push(R('Сериалы с высоким рейтингом', 'Highest rated series', 't', catDisc(true, t + '&sort_by=vote_average.desc&vote_count.gte=150')));
        CAT_SVC.forEach(function (s) { both('На ' + s[1], 'On ' + s[1], catProv(s[0]) + '&sort_by=popularity.desc'); });
        if (m) out.push(R('Вы могли пропустить', 'You might have missed', 'm', catDisc(false, m + '&sort_by=vote_average.desc&vote_count.gte=80&vote_count.lte=700')));
        CAT_DECADES.forEach(function (y) {
            if (m) out.push(R('Фильмы ' + (y >= 2000 ? y : y % 100) + '-х', 'Films of the ' + (y >= 2000 ? y : y % 100) + 's', 'm', catDisc(false, m + '&sort_by=popularity.desc&vote_count.gte=30&' + catYears(y, false))));
            if (t && y >= 1990) out.push(R('Сериалы ' + (y >= 2000 ? y : y % 100) + '-х', 'Series of the ' + (y >= 2000 ? y : y % 100) + 's', 't', catDisc(true, t + '&sort_by=popularity.desc&vote_count.gte=10&' + catYears(y, true))));
        });
        return out;
    }

    // the category page (opened from a button; Back returns to that button)
    function catScreen() {
        var c = NAPP.catNow && NAPP.catNow.c, kind = NAPP.catNow && NAPP.catNow.kind;
        if (!c) return SCREENS.home();
        var m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        var scroll = pageScroll();
        var h = document.createElement('div');
        h.className = 'n-catpage__h';
        h.textContent = L(c.ru, c.en);
        scroll.appendChild(h);
        var hp = catHeroPath(c, kind);
        heroFrom(scroll, hp[0], hp[1]);
        scroll.n_feed = { list: catPage(c, kind), at: 0, screen: 'cat' };
        catAddRows(scroll, CAT.batch);
    }

    // the big picture of a category's page: [TMDB list, series?]
    function catHeroPath(c, kind) {
        var m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        return m ? [catDisc(false, 'sort_by=popularity.desc&vote_count.gte=100&' + m), false] : [catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&' + t), true];
    }
    // the focus rests on a category button: its page's big picture is made ready, so the page opens with its own
    // picture (before: the last screen's picture, another film, showed under the category's name until it came).
    // Only the last button's unpacked picture is kept.
    function catHeroSoon(c, kind) {
        clearTimeout(NAPP.catHeroT);
        NAPP.catHeroT = setTimeout(function () {
            var p = catHeroPath(c, kind), old = NAPP.catHeroAt, rec = NAPP.tabHero[p[0]];
            if (old && old !== p[0] && NAPP.tabHero[old]) { delete NAPP.tabHero[old].img; delete NAPP.tabHero[old].logo; }
            NAPP.catHeroAt = p[0];
            if (rec && rec.d && !rec.img) heroReady(p[0], rec.d);
            else heroPrepare(p[0], p[1]);
        }, 250);
    }

    // the button row: the focus stays in the first place and the buttons slide; the row goes round for ever.
    // kind 'all' (Home: films and series), 'm' (Films: film categories only), 't' (Series: series only)
    function catChips(scroll, kind) {
        var list = CATS.filter(function (c) { return kind === 'all' ? true : !c.go && (kind === 'm' ? c.m : c.t); });
        var from = NAPP.screen;
        var sec = document.createElement('section');
        sec.className = 'n-sec n-cats';
        sec.innerHTML = '<div class="n-cats__clip"><div class="n-row__track n-cats__track"></div></div>';
        var track = sec.querySelector('.n-cats__track');
        catFonts();
        track.n_n = list.length;
        // two copies, so the row can go round without an end in sight
        [0, 1].forEach(function (copy) {
            list.forEach(function (c, i) {
                var el = document.createElement('div');
                el.className = 'n-cat n-f';
                el.innerHTML = '<span style="' + catLook(CATS.indexOf(c)) + '">' + esc(L(c.ru, c.en)) + '</span>';
                el.n_cat = i;
                $(el).on('n:focus', function () { catSlide(track, el); if (!c.go) catHeroSoon(c, kind); });
                $(el).on('n:enter', function () {
                    NAPP.catBack = { screen: from, i: i };
                    if (c.go) return go(c.go);
                    NAPP.catNow = { c: c, kind: kind, from: from };
                    go('cat');
                });
                track.appendChild(el);
            });
        });
        scroll.appendChild(sec);
        // back from a category: the focus returns to its button (once the rows above it have their real height)
        var bk = NAPP.catBack;
        if (bk && bk.screen === from) {
            var want = track.children[bk.i], tries = 0;
            NAPP.catBack = null;
            (function put() {
                if (!NAPP.view || !NAPP.view.contains(want)) return;
                var waiting = false;
                for (var p = sec.previousElementSibling; p; p = p.previousElementSibling) if (p.classList.contains('n-hold')) waiting = true;
                if (!waiting || ++tries > 40) { NAPP.wantFocus = false; setFocus(want); return; }
                setTimeout(put, 100);
            })();
        }
        return sec;
    }

    function catSlide(track, el, quiet) {
        if (quiet) track.style.transition = 'none';
        track.style.transform = 'translateX(' + (-(el.offsetLeft - track.firstChild.offsetLeft)) + 'px)';
        if (quiet) { void track.offsetWidth; track.style.transition = ''; }
        // in the second copy: back to the same button in the first one once the slide has ended (nothing moves on screen)
        var n = track.n_n, items = track.children, at = Array.prototype.indexOf.call(items, el);
        clearTimeout(track.n_t);
        if (at >= n) track.n_t = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            var twin = items[at - n];
            catSlide(track, twin, true);
            setFocus(twin, true);
        }, 320);
    }

    // left from the first button: jump to its twin in the second copy (no movement), then step left as usual
    function catWrap(cur, dir) {
        if (!cur.classList.contains('n-cat')) return null;
        var track = cur.parentNode, items = track.children, n = track.n_n, at = Array.prototype.indexOf.call(items, cur);
        if (dir === 'left' && at === 0) { catSlide(track, items[n], true); return items[n - 1]; }
        if (dir === 'right' && at === items.length - 1) return items[n];
        return null;
    }
