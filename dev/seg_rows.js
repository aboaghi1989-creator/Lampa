    function stopTile() {
        clearTimeout(NAPP.tileTimer);
        if (NAPP.tilePlayer) { stopPlayer(NAPP.tilePlayer, NAPP.tileEl); NAPP.tilePlayer = null; }
        if (PV.owner && PV.owner === NAPP.tileEl) PV.stop();
        NAPP.tileEl = null;
    }

    function startTile(el, d) {
        stopTile();
        NAPP.tileEl = el;
        var t0 = Date.now();
        // rows load small pictures; the focused tile gets a sharp one almost at once
        var bd = el.querySelector('.n-tile__bd');
        clearTimeout(NAPP.sharpTimer);
        if (bd && !bd.n_sharp) NAPP.sharpTimer = setTimeout(function () {
            if (NAPP.focusEl !== el || bd.n_sharp) return;
            bd.n_sharp = true;
            var want = backdrop(d, 'w780');
            if (!want || bd.getAttribute('src') === want) return;
            var pre = new Image();
            pre.onload = function () { if (!bd.n_clean) bd.src = want; };
            pre.src = want;
        }, 120);
        // a short pause: while the remote is moving fast nothing heavy runs
        NAPP.tileTimer = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            var name = el.querySelector('.n-tile__name');
            // then the text-free picture and the logo
            if (name && !name.n_logo) { name.n_logo = true; putLogo(name, d); cleanArt(bd, d, 'w780'); }
            prefetchAround(el);
            if (!bool(field('ln_expand_trailer'))) return;
            trailerFor(d, function (v) {
                if (!v || NAPP.focusEl !== el) return;
                var media = el.querySelector('.n-rank__box') || el.querySelector('.n-tile__media') || el;
                if (PV.usable()) { PV.play(media, el, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'tile' }); return; }
                var holder = el.querySelector('.n-tile__vid');
                if (!holder) return;
                NAPP.tilePlayer = playIn(holder, v, el, function (on) { el.classList.toggle('is-play', on); });
            });
        }, 350);
    }

    /* ── logos (title artwork) ── */

    function logoFor(d, cb) {
        if (!bool(field('ln_logo'))) return;
        artFor(d, function (logo) { if (logo) cb(logo); });
    }

    // swap a picture for the clean one (no title written on it); size: a smaller picture for tiles
    function cleanArt(img, d, size) {
        if (!img) return;
        artFor(d, function (logo, clean) {
            var want = clean ? (size ? clean.replace('/w1280/', '/' + size + '/') : clean) : (size ? backdrop(d, size) : '');
            if (!want || img.getAttribute('src') === want) return;
            var pre = new Image();
            pre.onload = function () { img.n_clean = true; img.src = want; };
            pre.src = want;
        });
    }

    function putLogo(box, d, check) {
        logoFor(d, function (url) {
            var img = new Image();
            img.onload = function () {
                if (check && !check()) return;
                box.innerHTML = '';
                box.appendChild(img);
                box.classList.add('has-logo');
            };
            img.alt = titleOf(d);
            img.src = url;
        });
    }

    /* ── badges, Netflix style ── */

    function shortDate(t) {
        try { return new Date(t).toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    function badges(d) {
        var out = [];
        var rel = cardRelease(d);
        if (rel && rel > Date.now()) out.push(['soon', L('Выходит ', 'Coming ') + shortDate(rel)]);
        else if (rel && Date.now() - rel < 14 * 86400000) out.push(['new', L('Недавно добавлено', 'Recently added')]);
        var r = TOP.info(d);
        if (r) out.push(['top', '№' + r.rank + ' ' + (isTv(d) ? L('в сериалах', 'in Series') : L('в фильмах', 'in Films'))]);
        var wk = TOP.weeks(d);
        if (wk >= 2) out.push(['wk', wk + ' ' + L('нед. в Топ-10', 'weeks in Top 10')]);
        return out;
    }

    function badgesHtml(d, max) {
        return badges(d).slice(0, max || 2).map(function (b) {
            return '<span class="n-bdg n-bdg--' + b[0] + '">' + (b[0] === 'new' || b[0] === 'top' || b[0] === 'wk' ? '<i>N</i>' : '') + esc(b[1]) + '</span>';
        }).join('');
    }

    /* ── tiles and rows ── */

    function tileHtml(d, opt) {
        opt = opt || {};
        var top = TOP.info(d);
        var b = badges(d)[0];
        return '<div class="n-tile__media' + (b && (b[0] === 'new' || b[0] === 'soon') ? ' has-strip' : '') + '">' +
            '<img class="n-tile__bd" src="' + esc(backdrop(d, 'w300')) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" data-src="' + esc(poster(d)) + '" alt="">' : '') +
            '<div class="n-tile__vid"></div><div class="n-tile__shade"></div>' +
            '<div class="n-tile__name">' + esc(titleOf(d)) + '</div>' +
            '<div class="n-tile__bdgs">' + badgesHtml(d, 2) + '</div>' +
            (b ? '<div class="n-strip n-strip--' + b[0] + '">' + esc(b[0] === 'top' ? L('Топ-10', 'Top 10') : b[0] === 'wk' ? L('Топ-10', 'Top 10') : b[0] === 'soon' ? L('Скоро', 'Coming') : L('Новинка', 'New')) + '</div>' : '') +
            (top && (!b || b[0] !== 'top') ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') +
            (inList(d) ? '<div class="n-tick">' + ICONS.check + '</div>' : '') +
            (opt.progress ? '<div class="n-prog"><i style="width:' + opt.progress + '%"></i></div>' : '') +
            '</div>';
    }

    function makeTile(d, opt) {
        var el = document.createElement('div');
        el.className = 'n-tile n-f';
        el.innerHTML = tileHtml(d, opt);
        el.n_data = d;
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function makeRank(d, rank) {
        var el = document.createElement('div');
        el.className = 'n-rank n-f';
        el.innerHTML = '<span class="n-rank__num">' + rank + '</span>' +
            '<div class="n-rank__box"><div class="n-tile__media">' +
            '<img class="n-tile__bd" src="' + esc(backdrop(d, 'w300')) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" src="' + esc(poster(d)) + '" alt="">' : '') +
            '<div class="n-tile__vid"></div><div class="n-tile__shade"></div>' +
            '<div class="n-tile__name">' + esc(titleOf(d)) + '</div><div class="n-tile__bdgs">' + badgesHtml(d, 2) + '</div></div></div>';
        el.n_data = d;
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function onTileFocus(el, d) {
        var row = el.closest('.n-row');
        if (row) {
            var info = row.querySelector('.n-row__info');
            if (info && info.n_data !== d) {
                info.n_data = d;
                info.innerHTML = '<div class="n-meta">' + metaHtml(d) + '</div><p>' + esc(d.overview || '') + '</p>';
                // saved cards sometimes come without a description: fetch it
                if (!d.overview && d.id) tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id, function (j) {
                    if (!j || info.n_data !== d) return;
                    if (j.overview) d.overview = j.overview;
                    if (!d.genre_ids && j.genres) d.genre_ids = j.genres.map(function (g) { return g.id; });
                    info.innerHTML = '<div class="n-meta">' + metaHtml(d) + '</div><p>' + esc(d.overview || '') + '</p>';
                });
            }
        }
        startTile(el, d);
    }

    function makeRow(title, items, opt) {
        opt = opt || {};
        var sec = document.createElement('section');
        sec.className = 'n-sec n-row' + (opt.rank ? ' n-row--rank' : '') + (opt.cls ? ' ' + opt.cls : '');
        sec.innerHTML = '<h2 class="n-row__title">' + esc(title) + '</h2><div class="n-row__clip"><div class="n-row__track"></div></div><div class="n-row__info"></div>';
        var track = sec.querySelector('.n-row__track');
        items.forEach(function (d, i) {
            if (!d) return;
            track.appendChild(opt.rank ? makeRank(d, i + 1) : makeTile(d, opt.progress ? { progress: opt.progress(d) } : null));
        });
        return sec;
    }

    // a row whose items load later
    function lazyRow(parent, title, path, opt) {
        opt = opt || {};
        var holder = document.createElement('div');
        holder.className = 'n-hold';
        parent.appendChild(holder);
        tmdb(path, function (j) {
            var res = ((j && j.results) || []).filter(function (r) { return r && r.backdrop_path && r.media_type !== 'person'; });
            if (opt.tv) res.forEach(function (r) { if (!r.name && r.title) r.name = r.title; if (!r.media_type) r.media_type = 'tv'; });
            if (opt.filter) res = res.filter(opt.filter);
            if (opt.sort) res.sort(opt.sort);
            res = res.slice(0, opt.rank ? 10 : 20);
            if (!holder.parentNode) return;
            if (!res.length) { holder.parentNode.removeChild(holder); return; }
            var row = makeRow(title, res, opt);
            holder.parentNode.replaceChild(row, holder);
            if (opt.after) opt.after(res);
        });
    }

    /* ── hero card ── */

    function buildHero() {
        var t = document.createElement('section');
        t.className = 'n-sec n-hero';
        t.innerHTML = '<div class="n-hero__bg"><img class="a" alt=""><img class="b" alt=""></div><div class="n-hero__vid"></div><div class="n-hero__shade"></div>' +
            '<div class="n-hero__n">N</div>' +
            '<div class="n-hero__info"><div class="n-hero__title"></div><div class="n-meta n-hero__meta"></div>' +
            '<div class="n-hero__text"></div><div class="n-hero__btns"></div></div>' +
            '<div class="n-hero__bdgs"></div>';
        return t;
    }

    function setBg(box, url) {
        if (!url) return;
        var a = box.querySelector('img.a'), b = box.querySelector('img.b');
        var show = box.classList.contains('to-b') ? a : b;
        if (show.getAttribute('src') === url) return;
        show.onload = function () { box.classList.toggle('to-b'); };
        show.src = url;
    }

    function fillHero(hero, d) {
        hero.n_data = d;
        setBg(hero.querySelector('.n-hero__bg'), backdrop(d, 'w1280'));
        artFor(d, function (logo, clean) { if (clean && hero.n_data === d) setBg(hero.querySelector('.n-hero__bg'), clean); });
        var title = hero.querySelector('.n-hero__title');
        title.textContent = titleOf(d);
        title.classList.remove('has-logo');
        putLogo(title, d, function () { return hero.n_data === d; });
        hero.querySelector('.n-hero__meta').innerHTML = metaHtml(d);
        hero.querySelector('.n-hero__text').textContent = d.overview || '';
        hero.querySelector('.n-hero__bdgs').innerHTML = badgesHtml(d, 2);

        var box = hero.querySelector('.n-hero__btns');
        box.innerHTML = '';
        var play = $('<div class="n-btn n-btn--main n-f">' + ICONS.play + esc(L('Смотреть', 'Play')) + '</div>');
        var more = $('<div class="n-btn n-f">' + ICONS.info + esc(L('Подробнее', 'More info')) + '</div>');
        play.on('n:enter', function () { openFull(d); });
        more.on('n:enter', function () { openDetails(d); });
        var onFocus = function () { if (!NAPP.heroPlayer && !NAPP.heroTimer) startHero(hero, d); };
        play.on('n:focus', onFocus);
        more.on('n:focus', onFocus);
        play.on('n:blur', function () { setTimeout(function () { if (!hero.contains(NAPP.focusEl)) stopHero(); }, 0); });
        more.on('n:blur', function () { setTimeout(function () { if (!hero.contains(NAPP.focusEl)) stopHero(); }, 0); });
        box.appendChild(play[0]);
        box.appendChild(more[0]);
    }

    function stopHero() {
        clearTimeout(NAPP.heroTimer);
        NAPP.heroTimer = null;
        if (NAPP.heroPlayer) { stopPlayer(NAPP.heroPlayer, NAPP.heroPlayer.owner); NAPP.heroPlayer = null; }
        if (PV.owner && PV.owner.classList.contains('n-hero')) PV.stop();
    }

    function startHero(hero, d) {
        stopHero();
        var t0 = Date.now();
        trailerFor(d, function () {});
        if (!bool(field('ln_bg_trailer'))) return;
        NAPP.heroTimer = setTimeout(function () {
            trailerFor(d, function (v) {
                NAPP.heroTimer = null;
                if (!v || !hero.contains(NAPP.focusEl) || hero.n_data !== d) return;
                if (PV.usable()) { PV.play(hero, hero, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'hero' }); return; }
                NAPP.heroPlayer = playIn(hero.querySelector('.n-hero__vid'), v, hero, function (on) { hero.classList.toggle('is-play', on); });
            });
        }, 900);
    }

    /* ── screens ── */

    function clearView() {
        stopTile(); stopHero();
        NAPP.view.innerHTML = '';
        NAPP.view.className = 'n-view';
        NAPP.focusEl = null;
        NAPP.lastContent = null;
    }

    function go(screen) {
        var fromNav = inNav(NAPP.focusEl);
        NAPP.screen = screen;
        markNav();
        clearView();
        var f = SCREENS[screen] || SCREENS.home;
        safe('screen ' + screen, f)();
        if (fromNav) {
            var tab = NAPP.nav.querySelector('.n-nav__tab[data-go="' + screen + '"]');
            if (tab) setFocus(tab, true);
        }
        NAPP.wantFocus = !fromNav;
        var tries = 0, token = NAPP.goToken = (NAPP.goToken || 0) + 1;
        (function wait() {
            if (token !== NAPP.goToken || !NAPP.wantFocus) return;
            if (NAPP.focusEl && NAPP.view.contains(NAPP.focusEl)) { NAPP.wantFocus = false; return; }
            var hero = NAPP.view.querySelector('.n-hero');
            var ss = sections(NAPP.view);
            if ((!hero || hero.querySelector('.n-f')) && ss.length) { NAPP.wantFocus = false; enterSection(ss[0]); return; }
            if (++tries < 60) setTimeout(wait, 100);
        })();
    }

    function pageScroll(cls) {
        var clip = document.createElement('div');
        clip.className = 'n-rows' + (cls ? ' ' + cls : '');
        var scroll = document.createElement('div');
        scroll.className = 'n-scroll';
        clip.appendChild(scroll);
        NAPP.view.appendChild(clip);
        return scroll;
    }

    // a hero that takes a title as soon as one is known
    function heroFrom(scroll, path, pickTv) {
        var hero = buildHero();
        scroll.appendChild(hero);
        var home = path === 'trending/all/day';
        // home at start: show a title from the list remembered last time at once, no network wait
        if (home && !NAPP.heroUsed && !NAPP.heroPick) {
            var saved = heroCacheGet();
            if (saved.length) NAPP.heroPick = saved[Math.floor(Math.random() * Math.min(4, saved.length))];
        }
        if (home && NAPP.heroPick && !NAPP.heroUsed) {
            var d0 = NAPP.heroPick;
            NAPP.heroUsed = true;
            fillHero(hero, d0);
            hideSplash();
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(hero.querySelector('.n-btn')); }
            tmdb(path, function (j) { heroCacheSet(heroList(j)); });
            return hero;
        }
        tmdb(path, function (j) {
            var list = heroList(j, pickTv);
            if (home) heroCacheSet(list);
            var d = list[Math.floor(Math.random() * Math.min(4, list.length))];
            // the title fetched (with its pictures) while Lampa was starting
            if (path === 'trending/all/day' && NAPP.heroPick && !NAPP.heroUsed) d = NAPP.heroPick;
            NAPP.heroUsed = true;
            if (!d) { hero.parentNode && hero.parentNode.removeChild(hero); return; }
            fillHero(hero, d);
            hideSplash();
            var b = hero.querySelector('.n-btn');
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(b); }
        });
        return hero;
    }

    var SCREENS = {};

    SCREENS.home = function () {
        var scroll = pageScroll();
        heroFrom(scroll, 'trending/all/day');
        var hist = listCards('history');
        if (hist.length) scroll.appendChild(makeRow(L('Продолжить просмотр', 'Continue watching'), hist.slice(0, 20)));
        lazyRow(scroll, L('Скоро', 'Coming soon'), 'movie/upcoming', {
            filter: function (r) { var t = cardRelease(r); return t && t > Date.now(); },
            sort: function (a, b) { return cardRelease(a) - cardRelease(b); }
        });
        var on = function (k) { return bool(field(k)) !== false; };
        if (on('ln_top10')) lazyRow(scroll, L('Топ-10 фильмов сегодня', 'Top 10 films today'), 'trending/movie/day', { rank: true });
        lazyRow(scroll, L('Новинки', 'New on Lampa'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-45) + '&primary_release_date.lte=' + isoDay(0) + '&vote_count.gte=20');
        if (on('ln_top10')) lazyRow(scroll, L('Топ-10 сериалов сегодня', 'Top 10 series today'), 'trending/tv/day', { rank: true, tv: true });
        lazyRow(scroll, L('В тренде', 'Trending now'), 'trending/all/week');
        if (on('ln_best_month')) lazyRow(scroll, L('Лучшее за месяц', 'Best of the month'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=40&primary_release_date.gte=' + isoDay(-30) + '&primary_release_date.lte=' + isoDay(0));
        lazyRow(scroll, L('Популярные сериалы', 'Popular series'), 'tv/popular', { tv: true });
        if (on('ln_moods')) MOODS.forEach(function (m) { lazyRow(scroll, L(m.ru, m.en), 'discover/movie?sort_by=popularity.desc&' + m.q); });
        var my = listCards('book');
        if (my.length) scroll.appendChild(makeRow(L('Мой список', 'My list'), my.slice(0, 20)));
        lazyRow(scroll, L('Сериалы, получившие признание критиков', 'Critically acclaimed series'), 'discover/tv?sort_by=vote_average.desc&vote_count.gte=1500', { tv: true });
    };

    function genreScreen(kind) {
        var tv = kind === 'series';
        var scroll = pageScroll();
        var base = tv ? 'discover/tv?' : 'discover/movie?';
        heroFrom(scroll, (tv ? 'tv' : 'movie') + '/popular', tv);
        lazyRow(scroll, tv ? L('Любимые и популярные сериалы', 'Popular series') : L('Популярные фильмы', 'Popular films'), base + 'sort_by=popularity.desc', { tv: tv });
        lazyRow(scroll, tv ? L('Топ-10 сериалов сегодня', 'Top 10 series today') : L('Топ-10 фильмов сегодня', 'Top 10 films today'), 'trending/' + (tv ? 'tv' : 'movie') + '/day', { rank: true, tv: tv });
        lazyRow(scroll, L('Новинки', 'New releases'), base + (tv ? 'sort_by=popularity.desc&first_air_date.gte=' + isoDay(-90) + '&first_air_date.lte=' : 'sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-60) + '&primary_release_date.lte=') + isoDay(0) + '&vote_count.gte=10', { tv: tv });
        lazyRow(scroll, L('С высоким рейтингом', 'Highest rated'), base + 'sort_by=vote_average.desc&vote_count.gte=800', { tv: tv });
        var picks = tv ? [80, 18, 10765, 35, 9648, 99, 10759, 16] : [28, 53, 35, 878, 27, 18, 10749, 16, 12, 14];
        picks.forEach(function (g) {
            var nm = GENRE_NAMES[g];
            if (!nm) return;
            lazyRow(scroll, L(nm[0], nm[1]), base + 'sort_by=popularity.desc&vote_count.gte=100&with_genres=' + g, { tv: tv });
        });
    }

    SCREENS.movies = function () { genreScreen('movies'); };
    SCREENS.series = function () { genreScreen('series'); };

    SCREENS.mylist = function () {
        var scroll = pageScroll('n-rows--page');
        var book = listCards('book');
        var hist = listCards('history');
        if (!book.length && !hist.length) {
            var e = document.createElement('div');
            e.className = 'n-empty';
            e.textContent = L('Здесь пока пусто. Добавляйте фильмы кнопкой «Мой список».', 'Nothing here yet. Add titles with the My list button.');
            scroll.appendChild(e);
            return;
        }
        if (book.length) scroll.appendChild(makeRow(L('Мой список', 'My list'), book));
        var films = book.filter(function (d) { return !isTv(d); }), shows = book.filter(isTv);
        if (films.length && shows.length) {
            scroll.appendChild(makeRow(L('Фильмы', 'Films'), films));
            scroll.appendChild(makeRow(L('Сериалы', 'Series'), shows));
        }
        if (hist.length) scroll.appendChild(makeRow(L('Продолжить просмотр', 'Continue watching'), hist.slice(0, 30)));
    };


    /* ── Lampa N's own settings screen ── */

    var SET_GROUPS = [
        ['look', 'Вид и цвет', 'Look & colour', 'Как выглядит Lampa N и обычная Lampa.', 'How Lampa N and classic Lampa look.',
            ['ln_ntheme', 'ln_accent', 'ln_logo', 'ln_rating_colors', 'ln_top_badge', 'ln_list_badge', 'ln_new_badge']],
        ['trailers', 'Трейлеры', 'Trailers', 'Как играют трейлеры на главной, в плитках и в карточке.', 'How trailers play on the home screen, on tiles and on the details screen.',
            ['ln_bg_trailer', 'ln_expand_trailer', 'ln_tr_sound', 'ln_trailer_lang', 'ln_yt_search']],
        ['home', 'Главная', 'Home rows', 'Что показывать на главной.', 'What the home screen shows.',
            ['ln_app', 'ln_top10', 'ln_best_month', 'ln_moods', 'ln_saver']],
        ['details', 'Карточка', 'Details screen', 'Что показывать в карточке фильма или сериала.', 'What the details screen shows.',
            ['ln_ends_at', 'ln_new_episode']],
        ['watch', 'Просмотр', 'Watching', 'Куда ведёт кнопка «Смотреть» и серия в списке эпизодов.', 'Where Play and an episode in the episode list take you.',
            ['ln_play_src']],
        ['remote', 'Кнопки пульта', 'Remote buttons', 'Цветные кнопки пульта.', 'The coloured remote buttons.',
            ['ln_color_keys']],
        ['about', 'О Lampa N', 'About', '', '', []]
    ];

    function setValue(p) {
        var v = Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') { var on = v === true || v === 'true'; return { text: on ? L('Вкл', 'On') : L('Выкл', 'Off'), cls: on ? 'is-on' : 'is-off' }; }
        var vals = p.values || {};
        return { text: vals[v] != null ? vals[v] : String(v), cls: '' };
    }

    function setNext(p) {
        var v = Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') v = !(v === true || v === 'true');
        else {
            var keys = Object.keys(p.values || {});
            var i = keys.indexOf(String(v));
            v = keys[(i + 1) % keys.length];
        }
        Lampa.Storage.set(p.name, v);
        try { if (p.onChange) p.onChange(v); } catch (e) {}
    }

    SCREENS.settings = function () {
        NAPP.view.className = 'n-view n-setv';
        var wrap = document.createElement('div');
        wrap.className = 'n-set';
        wrap.innerHTML = '<aside class="n-sec n-set__side"><h1>' + esc(L('Настройки', 'Settings')) + '</h1><div class="n-set__groups"></div>' +
            '<div class="n-set__ver">Lampa N ' + esc(VERSION) + '</div></aside>' +
            '<section class="n-set__main"><h2></h2><p></p><div class="n-rows n-set__rows"><div class="n-scroll" data-mode="fit"></div></div></section>';
        NAPP.view.appendChild(wrap);
        var groupsBox = wrap.querySelector('.n-set__groups');
        var head = wrap.querySelector('.n-set__main h2'), sub = wrap.querySelector('.n-set__main p');
        var list = wrap.querySelector('.n-set__rows .n-scroll');

        function show(g) {
            head.textContent = L(g[1], g[2]);
            sub.textContent = L(g[3], g[4]);
            list.innerHTML = '';
            list.style.transform = '';
            if (g[0] === 'about') {
                var about = document.createElement('section');
                about.className = 'n-sec n-set__about';
                about.innerHTML = '<div class="n-set__big">Lampa N ' + esc(VERSION) + '</div><p>' + esc(L('Netflix-оформление для Lampa. Фильмы смотрятся через MODS\'s и источники Lampa.', 'A Netflix-style look for Lampa. Films play through MODS\'s and Lampa\'s own sources.')) + '</p>' +
                    '<p class="n-set__tm">' + esc(L('Запуск', 'Start-up')) + ': ' + [['loader', 'loader'], ['code', 'Lampa N'], ['ready', L('Lampa готова', 'Lampa ready')], ['prefetch', L('герой', 'hero data')], ['app', 'app'], ['home', L('главная', 'home')], ['pv', L('плеер', 'player')], ['pvready', L('плеер готов', 'player ready')]].map(function (x) {
                        return esc(x[1]) + ' ' + (LNT[x[0]] ? (LNT[x[0]] / 1000).toFixed(1) + ' s' : '–');
                    }).join(' · ') + '</p>' +
                    (LNT.tr && LNT.tr.length ? '<p class="n-set__tm">' + esc(L('Трейлеры (поиск / видео / показ)', 'Trailers (found / video / shown)')) + ': ' + LNT.tr.map(function (x) {
                        return esc(x.w) + ' ' + (x.look / 1000).toFixed(1) + '/' + (x.play / 1000).toFixed(1) + '/' + (x.shown / 1000).toFixed(1) + ' s' + (x.q ? ' ' + esc(String(x.q).replace('hd', '').replace('large', '480').replace('medium', '360')) : '');
                    }).join(' · ') + '</p>' : '');
                var all = $('<div class="n-btn n-f">' + esc(L('Все настройки Lampa', 'All Lampa settings')) + '</div>');
                all.on('n:enter', function () { try { Lampa.Controller.toggle('settings'); } catch (e) {} });
                var cl = $('<div class="n-btn n-f">' + esc(L('Классическая Lampa', 'Classic Lampa')) + '</div>');
                cl.on('n:enter', leaveApp);
                var btns = document.createElement('div');
                btns.className = 'n-set__btns';
                btns.appendChild(all[0]); btns.appendChild(cl[0]);
                about.appendChild(btns);
                list.appendChild(about);
                return;
            }
            g[5].forEach(function (name) {
                var p = LN_PARAMS[name];
                if (!p) return;
                var row = document.createElement('section');
                row.className = 'n-sec n-set__row n-f';
                function paint() {
                    var v = setValue(p);
                    row.innerHTML = '<div class="n-set__txt"><b>' + esc(t(p.label)) + '</b>' + (p.descr ? '<span>' + esc(t(p.descr)) + '</span>' : '') + '</div><em class="' + v.cls + '">' + esc(v.text) + '</em>';
                }
                paint();
                $(row).on('n:enter', function () { setNext(p); paint(); });
                list.appendChild(row);
            });
        }

        SET_GROUPS.forEach(function (g, i) {
            var it = $('<div class="n-set__group n-f">' + esc(L(g[1], g[2])) + '</div>');
            it.on('n:focus', function () {
                $(groupsBox).find('.n-set__group').removeClass('is-on');
                it[0].classList.add('is-on');
                show(g);
            });
            it.on('n:enter', function () { var first = list.querySelector('.n-f'); if (first) setFocus(first); });
            groupsBox.appendChild(it[0]);
            if (i === 0) { it[0].classList.add('is-on'); show(g); }
        });
    };
