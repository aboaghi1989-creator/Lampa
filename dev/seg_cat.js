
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
            add(svc(0, 'mix'), net(213, 'Только на Netflix', 'Only on Netflix'),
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
        var fm = one(catDisc(false, r.p), 'movie'), fs = one(catDisc(true, r.p), 'tv');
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

    // called on every focus change, before the row opens
    function catFocus(e) {
        if (!catOn() || !NAPP.view || !e || !NAPP.view.contains(e)) return;
        var scroll = e.closest('.n-scroll');
        if (!scroll || scroll.closest('.n-dp') || scroll.closest('.n-eps')) return;
        var row = e.closest('.n-row'), sec = e.closest('.n-sec');
        if (row) {
            row.n_last = e;
            catWindow(row, CAT.keepL, CAT.keepR);
            catNear(row);
        }
        if (sec === NAPP.catSec) return;
        NAPP.catSec = sec;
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
        // the page goes on: more rows when few are left below
        if (scroll.n_feed && at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }

    // a row arrived or was dropped: the page may need more below the focus
    function catAfter(scroll) {
        if (!scroll.n_feed || !NAPP.focusEl || !scroll.contains(NAPP.focusEl)) return;
        var sec = NAPP.focusEl.closest('.n-sec'), kids = scroll.children, at = -1;
        for (var i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        if (at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }
