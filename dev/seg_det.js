    /* ── Details page (full screen, Netflix style) ── */

    function menuItem(icon, text, fn) {
        var it = $('<div class="n-mi n-f">' + icon + '<span>' + esc(text) + '</span></div>');
        it.on('n:enter', function () { fn(it); });
        return it;
    }

    function openDetails(d, opt) {
        if (!d) return;
        clearTimeout(NAPP.backInT);
        if (NAPP.el) NAPP.el.classList.remove('n-back-in');
        opt = opt || {};
        stopTile(); stopHero(); PV.stop();
        var o = NAPP.over;
        o.innerHTML = '';
        o.n_back = NAPP.focusEl;
        var tv = isTv(d);
        var page = document.createElement('div');
        page.className = 'n-dp';
        page.innerHTML = '<div class="n-dp__media"><img src="' + esc(PIC.src(backdrop(d, 'w1280'))) + '" alt=""><div class="n-dp__vid"></div></div><div class="n-dp__shade"></div>' +
            '<div class="n-rows n-dp__rows"><div class="n-scroll">' +
            '<section class="n-sec n-dp__top"><div class="n-dp__info">' +
            '<div class="n-dp__n"><b>N</b>' + esc(tv ? L('СЕРИАЛ', 'SERIES') : L('ФИЛЬМ', 'FILM')) + '</div>' +
            '<div class="n-dp__title">' + esc(titleOf(d)) + '</div>' +
            '<div class="n-meta n-dp__meta">' + metaHtml(d) + '</div>' +
            '<div class="n-dp__bdgs">' + badgesHtml(d, 3) + '</div>' +
            '<p class="n-dp__text">' + esc(d.overview || '') + '</p><div class="n-dp__cast"></div></div>' +
            '<div class="n-dp__menu"></div></section>' +
            '<div class="n-dp__more"></div></div></div>' +
            '<div class="n-eps"></div>';
        o.appendChild(page);
        NAPP.eps = page.querySelector('.n-eps');
        o.classList.add('on');
        NAPP.el.classList.add('n-over-open');
        var title = page.querySelector('.n-dp__title');
        cleanArt(page.querySelector('.n-dp__media img'), d);
        putLogo(title, d, function () { return overOn() && NAPP.over.contains(title); });
        page.n_data = d;
        applyWhere(page, d);

        var menu = page.querySelector('.n-dp__menu');
        // Play names the episode it starts (Netflix: "Resume Episode 3"); set once the series' details arrive
        var play = menuItem(ICONS.play, L('Смотреть', 'Play'), function () {
            var nx = page.n_next;
            if (nx) openFull(page.n_full || d, { season: nx.s, episode: nx.e });
            else openFull(d);
        });
        menu.appendChild(play[0]);
        if (Lampa.Parser && Lampa.Torrent) {
            menu.appendChild(menuItem(ICONS.magnet, L('Торренты', 'Torrents'), function () {
                if (page.n_full) openTorrents(page.n_full, d, null);
                else tmdb((tv ? 'tv/' : 'movie/') + d.id, function (j) { if (j) openTorrents(j, d); });
            })[0]);
        }
        var epsItem = null;
        if (tv) { epsItem = menuItem(ICONS.eps, L('Эпизоды и другое', 'Episodes & more'), function () { if (page.n_full) openEps(page.n_full); }); menu.appendChild(epsItem[0]); }
        menu.appendChild(menuItem(ICONS.film, L('Трейлер', 'Trailer'), function () {
            trailerFor(d, function (v) { if (v) playTrailer(v); else Lampa.Noty.show(L('Трейлер не найден', 'No trailer found')); });
        })[0]);
        var list = menuItem(ICONS.plus, '', function () { toggleList(d); listLabel(); });
        function listLabel() {
            var on = inList(d);
            list.html((on ? ICONS.check : ICONS.plus) + '<span>' + esc(on ? L('В моём списке', 'In My list') : L('Добавить в Мой список', 'Add to My list')) + '</span>');
        }
        listLabel();
        menu.appendChild(list[0]);
        var rel = cardRelease(d);
        if (rel && rel > Date.now()) {
            var rem = menuItem(ICONS.bell, '', function () {
                var r = reminders();
                if (r[d.id]) delete r[d.id]; else r[d.id] = { t: titleOf(d), date: d.release_date || d.first_air_date || '', tv: tv };
                Lampa.Storage.set('ln_remind', r);
                remLabel();
            });
            var remLabel = function () {
                var on = !!reminders()[d.id];
                rem.html((on ? ICONS.check : ICONS.bell) + '<span>' + esc(on ? L('Напомню о выходе', 'Reminder set') : L('Напомнить', 'Remind me')) + '</span>');
            };
            remLabel();
            menu.appendChild(rem[0]);
        }
        setFocus(play[0], true);

        // trailer behind the page, then the page steps aside (cinema)
        NAPP.detTimer = setTimeout(function () {
            if (!overOn()) return;
            trailerFor(d, function (v) {
                if (!v || !overOn() || !NAPP.over.contains(page)) return;
                if (PV.usable()) {
                    PV.stop(); // one video at a time
                    var own = new OwnPlayer('lndet' + Date.now());
                    own.mount(page.querySelector('.n-dp__vid'));
                    own.load(v, { muted: true, start: 3, q: 'hd720', volume: trVolume() }, function (on) {
                        page.classList.toggle('is-play', on);
                        if (on) detArm();
                    });
                    NAPP.detOwn = own;
                    return;
                }
                NAPP.detPlayer = playIn(page.querySelector('.n-dp__vid'), v, page, function (on) {
                    page.classList.toggle('is-play', on);
                    if (on) detArm();
                });
            });
        }, 400);

        tmdb(fullUrl(d), function (full) {
            if (!full || !overOn() || !NAPP.over.contains(page)) return;
            page.n_full = full;
            if (opt.torrents) openTorrents(full, d, opt.ctx);
            var extra = [];
            var age = '';
            try {
                if (tv) (full.content_ratings.results || []).forEach(function (r) { if (!age && (r.iso_3166_1 === 'RU' || r.iso_3166_1 === 'US') && r.rating) age = r.rating; });
                else (full.release_dates.results || []).forEach(function (r) { if (!age && (r.iso_3166_1 === 'RU' || r.iso_3166_1 === 'US')) (r.release_dates || []).forEach(function (x) { if (!age && x.certification) age = x.certification; }); });
            } catch (e) {}
            var mins = full.runtime || (full.episode_run_time && full.episode_run_time[0]) || 0;
            if (tv && full.number_of_seasons) extra.push('<span>' + full.number_of_seasons + ' ' + esc(L(full.number_of_seasons === 1 ? 'сезон' : full.number_of_seasons < 5 ? 'сезона' : 'сезонов', full.number_of_seasons > 1 ? 'seasons' : 'season')) + '</span>');
            else if (mins) extra.push('<span>' + Math.floor(mins / 60) + L(' ч ', ' h ') + (mins % 60) + L(' мин', ' min') + '</span>');
            if (age) extra.push('<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>');
            if (mins && !tv && bool(field('ln_ends_at'))) {
                var e2 = new Date(Date.now() + mins * 60000);
                extra.push('<span>' + esc(L('Закончится в ', 'Ends at ')) + ('0' + e2.getHours()).slice(-2) + ':' + ('0' + e2.getMinutes()).slice(-2) + '</span>');
            }
            if (tv && full.next_episode_to_air && full.next_episode_to_air.air_date) extra.push('<span class="n-hot">' + esc(L('Новая серия ', 'New episode ')) + esc(shortDate(full.next_episode_to_air.air_date)) + '</span>');
            page.querySelector('.n-dp__meta').innerHTML = metaHtml(full) + extra.join('');
            if (tv) { page.n_play = play; playLabel(page); }

            var cast = ((full.credits && full.credits.cast) || []).slice(0, 4).map(function (c) { return esc(c.name); }).join(', ');
            var crew = ((full.credits && full.credits.crew) || []).filter(function (c) { return c.job === 'Director' || c.job === 'Creator'; }).slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            if (tv && full.created_by && full.created_by.length) crew = full.created_by.slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            page.querySelector('.n-dp__cast').innerHTML = (cast ? '<div><i>' + esc(L('В ролях: ', 'Cast: ')) + '</i>' + cast + '</div>' : '') +
                (crew ? '<div><i>' + esc(tv ? L('Создатели: ', 'Creators: ') : L('Режиссёр: ', 'Director: ')) + '</i>' + crew + '</div>' : '');

            var more = page.querySelector('.n-dp__more');
            tmdb((tv ? 'tv/' : 'movie/') + d.id + '/recommendations', function (j) {
                var res = ((j && j.results) || []).filter(function (r) { return r.backdrop_path; }).slice(0, 16);
                if (tv) res.forEach(function (r) { if (!r.media_type) r.media_type = 'tv'; });
                if (res.length && overOn() && NAPP.over.contains(page)) more.appendChild(makeRow(L('Похожее', 'More like this'), res));
            });
        });
    }

    /* cinema: after a while the page steps aside and the trailer plays clean */
    function detArm() {
        clearTimeout(NAPP.detIdle);
        NAPP.detIdle = setTimeout(function () {
            var p = NAPP.over && NAPP.over.querySelector('.n-dp');
            if (p && overOn() && p.classList.contains('is-play') && !(NAPP.eps && NAPP.eps.classList.contains('on'))) p.classList.add('is-cinema');
        }, 7000);
    }

    // returns true when the key only woke the page
    function detWake() {
        var p = overOn() && NAPP.over.querySelector('.n-dp');
        if (!p) return false;
        var was = p.classList.contains('is-cinema');
        p.classList.remove('is-cinema');
        if (p.classList.contains('is-play')) detArm();
        return was;
    }

    // how much of an episode was watched, from Lampa's own history (the same marks Lampa's card shows)
    function epWatched(show, s, e) {
        try {
            var T = Lampa.Timeline;
            if (T.watchedEpisode) return T.watchedEpisode(show, s, e, true) || {};
            var name = show.original_name || show.original_title || '';
            return T.view(Lampa.Utils.hash([s, s > 10 ? ':' : '', e, name].join(''))) || {};
        } catch (x) { return {}; }
    }

    // Play's label on a series' details page; run again whenever Lampa N shows again (after watching)
    function playLabel(page) {
        if (!page || !page.n_play || !page.n_full) return;
        var nx = nextEpisode(page.n_full);
        page.n_next = nx;
        var lab = !nx ? L('Смотреть', 'Play') : (nx.resume ? L('Продолжить', 'Resume') : L('Смотреть', 'Play')) + ' S' + nx.s + ':E' + nx.e;
        page.n_play.html(ICONS.play + '<span>' + esc(lab) + '</span>');
    }

    // the episode Play should start: the one left part-way, else the one after the last finished
    // (only episodes already out), else the first episode
    function nextEpisode(show) {
        var seasons = (show.seasons || []).filter(function (x) { return x.season_number > 0 && x.episode_count > 0; })
            .sort(function (a, b) { return a.season_number - b.season_number; });
        if (!seasons.length) return null;
        var lastOut = show.last_episode_to_air && show.last_episode_to_air.season_number > 0 ? show.last_episode_to_air : null;
        function out(s, e) { return !lastOut || s < lastOut.season_number || (s === lastOut.season_number && e <= lastOut.episode_number); }
        var last = null;
        for (var i = 0; i < seasons.length; i++) {
            for (var e = 1; e <= seasons[i].episode_count; e++) {
                var pct = parseFloat(epWatched(show, seasons[i].season_number, e).percent) || 0;
                if (pct > 0) last = { i: i, s: seasons[i].season_number, e: e, pct: pct };
            }
        }
        if (!last) return { s: seasons[0].season_number, e: 1, resume: false };
        if (last.pct < 90) return { s: last.s, e: last.e, resume: true };
        var ns = last.s, ne = last.e + 1;
        if (ne > seasons[last.i].episode_count) { if (!seasons[last.i + 1]) return null; ns = seasons[last.i + 1].season_number; ne = 1; }
        return out(ns, ne) ? { s: ns, e: ne, resume: false } : null;
    }

    function openEps(show) {
        var box = NAPP.eps;
        box.innerHTML = '<div class="n-eps__head"><div class="n-eps__title">' + esc(titleOf(show)) + '</div></div>' +
            '<div class="n-rows n-eps__rows"><div class="n-scroll"><section class="n-sec n-eps__seasons"><div class="n-chips"></div></section><div class="n-eps__list"></div></div></div>';
        box.classList.add('on');
        box.classList.remove('n-tor');
        box.n_back = NAPP.focusEl;
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.add('is-eps');
        var seasons = (show.seasons || []).filter(function (s) { return s.season_number > 0 && s.episode_count > 0; });
        if (!seasons.length) return;
        var cur = seasons[seasons.length - 1].season_number;
        try { if (show.last_episode_to_air) cur = show.last_episode_to_air.season_number; } catch (e) {}
        var chips = box.querySelector('.n-chips');
        var list = box.querySelector('.n-eps__list');
        var first = null;
        seasons.forEach(function (s) {
            var c = $('<div class="n-chip n-f' + (s.season_number === cur ? ' is-on' : '') + '">' + esc(L('Сезон ', 'Season ')) + s.season_number + '</div>');
            function pick() {
                if (c[0].classList.contains('is-on')) return;
                $(chips).find('.n-chip').removeClass('is-on'); c[0].classList.add('is-on'); load(s.season_number);
            }
            c.on('n:enter', pick);
            // moving along the seasons shows each one, after a short pause so fast moves load nothing
            c.on('n:focus', function () { clearTimeout(box.n_seasonT); box.n_seasonT = setTimeout(function () { if (NAPP.focusEl === c[0]) pick(); }, 450); });
            chips.appendChild(c[0]);
            if (s.season_number === cur) first = c[0];
        });
        setFocus(first || chips.firstChild);
        var loadId = 0;
        function load(n) {
            var my = ++loadId;
            list.innerHTML = '<div class="n-tor__wait"><div class="n-splash__spin"></div></div>';
            tmdb('tv/' + show.id + '/season/' + n, function (j) {
                // a newer season was picked meanwhile, or the panel closed: drop this answer
                if (my !== loadId || !box.classList.contains('on') || box.classList.contains('n-tor')) return;
                list.innerHTML = '';
                var eps = (j && j.episodes) || [];
                if (!eps.length) { list.innerHTML = '<div class="n-tor__wait">' + esc(L('Нет данных о сериях', 'No episode details yet')) + '</div>'; return; }
                eps.forEach(function (ep) {
                    var sec = document.createElement('section');
                    sec.className = 'n-sec n-ep n-f';
                    var aired = ep.air_date && ep.air_date <= isoDay(0);
                    var seen = epWatched(show, n, ep.episode_number);
                    var pct = Math.max(0, Math.min(100, parseFloat(seen.percent) || 0));
                    var bar = pct > 0 ? '<div class="n-prog"><i style="width:' + pct + '%"></i></div>' : '';
                    var tick = pct >= 90 ? '<div class="n-tick">' + ICONS.check + '</div>' : '';
                    sec.innerHTML = '<span class="n-ep__n">' + ep.episode_number + '</span><div class="n-ep__img">' + (ep.still_path ? '<img src="' + esc(PIC.src(imgUrl('w300', ep.still_path))) + '" alt="">' : '') + tick + bar + '</div>' +
                        '<div class="n-ep__txt"><div class="n-ep__row"><b>' + esc(ep.name || '') + '</b><span>' + (ep.runtime ? ep.runtime + L(' мин', ' min') : esc(ep.air_date || '')) + '</span></div><p>' + esc(aired ? (ep.overview || '') : L('Выйдет ', 'Coming ') + shortDate(ep.air_date)) + '</p></div>';
                    $(sec).on('n:enter', function () { openFull(show, { season: n, episode: ep.episode_number, name: ep.name }); });
                    list.appendChild(sec);
                });
            });
        }
        load(cur);
    }

    /* ── Torrents, in the same Netflix look ── */

    function torQuality(t) {
        t = t.toLowerCase();
        if (/2160|\b4k\b|uhd/.test(t)) return '4K';
        if (/1080/.test(t)) return '1080p';
        if (/720/.test(t)) return '720p';
        if (/480|dvdrip|sd\b/.test(t)) return 'SD';
        return '';
    }

    function epRe(ctx) {
        var s = ctx.season, e = ctx.episode;
        return {
            ep: new RegExp('s0?' + s + '[ ._-]?e0?' + e + '(?!\\d)|' + s + 'x0?' + e + '(?!\\d)|сери[яи]\\s*' + e + '(?!\\d)', 'i'),
            season: new RegExp('s0?' + s + '(?!\\d)|сезон\\s*' + s + '(?!\\d)|' + s + '\\s*сезон', 'i')
        };
    }

    /* ── torrent search server: if the one set in Lampa does not answer, move to one that does ── */
    // checked 9 Dec 2026 from Tony's network: only this one answered (jac.red 403, jac-red.ru times out, spawn.pp.ua refuses)
    var PARSERS = ['https://jr.maxvol.pro'];
    function parserUrl(u) { u = String(u || '').trim(); if (!u) return ''; u = u.replace('jacred.xyz', 'jac.red'); return /^https?:\/\//.test(u) ? u.replace(/\/+$/, '') : 'http://' + u.replace(/\/+$/, ''); }
    function parserCheck(u, cb) {
        var done = false;
        function fin(ok) { if (!done) { done = true; cb(ok); } }
        setTimeout(function () { fin(false); }, 7000);
        getJSON(parserUrl(u) + '/api/v2.0/indexers/all/results?apikey=&Query=matrix', function (j) { fin(!!(j && j.Results)); }, function () { fin(false); });
    }
    function parserFix(cb) {
        try {
            var type = Lampa.Storage.field('parser_torrent_type') || 'jackett';
            if (type !== 'jackett') return cb();
            var cur = Lampa.Storage.get('jackett_url', '') || '', memo = {};
            try { memo = JSON.parse(localStorage.getItem('ln_parser_ok') || '{}') || {}; } catch (e) {}
            if (cur && memo.url === cur && Date.now() - memo.t < 6 * 3600000) return cb();
            parserCheck(cur, function (ok) {
                if (ok) { localStorage.setItem('ln_parser_ok', JSON.stringify({ url: cur, t: Date.now() })); return cb(); }
                var list = PARSERS.filter(function (p) { return parserUrl(p) !== parserUrl(cur); }), i = 0;
                (function next() {
                    if (i >= list.length) return cb();
                    var p = list[i++];
                    parserCheck(p, function (ok2) {
                        if (!ok2) return next();
                        if (cur && !Lampa.Storage.get('jackett_url_two', '')) Lampa.Storage.set('jackett_url_two', cur);
                        Lampa.Storage.set('jackett_url', p);
                        Lampa.Storage.set('parser_use_link', 'one');
                        Lampa.Storage.set('parser_use', true);
                        localStorage.setItem('ln_parser_ok', JSON.stringify({ url: p, t: Date.now() }));
                        try { Lampa.Noty.show(L('Поиск торрентов переключён на ', 'Torrent search moved to ') + p.replace(/^https?:\/\//, '') + L(': прежний сервер не отвечал', ': the one set before did not answer')); } catch (e) {}
                        cb();
                    });
                })();
            });
        } catch (e) { cb(); }
    }
    // checked once a while after start, so Lampa's own torrent screens work too
    setTimeout(function () { try { if (Lampa.Parser) parserFix(function () {}); } catch (e) {} }, 40000);

    function openTorrents(full, card, ctx) {
        var tv = isTv(card);
        var movie = $.extend({}, full);
        movie.title = full.title || full.name || titleOf(card);
        movie.original_title = full.original_title || full.original_name || movie.title;
        if (tv && !movie.original_name) movie.original_name = full.original_name || movie.original_title;
        movie.genres = full.genres || [];
        movie.img = poster(card) || backdrop(card, 'w500');
        var year = ((movie.first_air_date || movie.release_date || '0000') + '').slice(0, 4);
        var combos = {
            df: movie.original_title, df_year: movie.original_title + ' ' + year,
            df_lg: movie.original_title + ' ' + movie.title, df_lg_year: movie.original_title + ' ' + movie.title + ' ' + year,
            lg: movie.title, lg_year: movie.title + ' ' + year,
            lg_df: movie.title + ' ' + movie.original_title, lg_df_year: movie.title + ' ' + movie.original_title + ' ' + year
        };
        var search = combos[field('parse_lang')] || movie.original_title || movie.title;
        if (ctx && ctx.season != null) search += ' S' + (ctx.season < 10 ? '0' : '') + ctx.season;
        var re = ctx && ctx.episode != null ? epRe(ctx) : null;
        var params = { url: '', component: 'torrents', search: search, search_one: movie.title, search_two: movie.original_title, movie: movie, page: 1 };

        var box = NAPP.eps;
        box.innerHTML = '<div class="n-eps__head"><div class="n-eps__title">' + esc(L('Торренты', 'Torrents')) + ' <span class="n-tor__for">' + esc(movie.title) + (re ? ' · ' + esc(L('Сезон ', 'Season ') + ctx.season + L(' · Серия ', ' · Episode ') + ctx.episode) : '') + '</span></div></div>' +
            '<div class="n-rows n-eps__rows"><div class="n-scroll"><section class="n-sec n-eps__seasons"><div class="n-chips"></div></section><div class="n-tor__list"><div class="n-tor__wait"><div class="n-splash__spin"></div>' + esc(L('Ищу раздачи…', 'Searching…')) + '</div></div></div></div>';
        box.classList.add('on', 'n-tor');
        box.n_back = NAPP.focusEl;
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.add('is-eps');
        var chips = box.querySelector('.n-chips');
        var list = box.querySelector('.n-tor__list');
        var all = [], q = re ? 'ep' : 'all', sort = 'seeds';

        function draw() {
            list.innerHTML = '';
            var items = all.filter(function (r) {
                if (q === 'ep') return re.ep.test(r.Title || '') || (re.season.test(r.Title || '') && !/e\d{1,3}/i.test(r.Title || ''));
                if (q === 'season') return re.season.test(r.Title || '');
                return q === 'all' || r.n_q === q;
            });
            items.sort(function (a, b) {
                if (sort === 'size') return (b.Size || 0) - (a.Size || 0);
                if (sort === 'new') return (b.PublisTime || 0) - (a.PublisTime || 0);
                return (b.Seeders || 0) - (a.Seeders || 0);
            });
            if (!items.length) { list.innerHTML = '<div class="n-tor__wait">' + esc(L('Ничего не найдено', 'Nothing found')) + '</div>'; return; }
            items.slice(0, 80).forEach(function (r) {
                var sec = document.createElement('section');
                sec.className = 'n-sec n-tr n-f';
                var flags = [];
                if (/hdr/i.test(r.Title)) flags.push('HDR');
                if (/\bdv\b|dolby vision/i.test(r.Title)) flags.push('DV');
                var date = '';
                try { if (r.PublishDate) date = new Date(r.PublishDate).toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) {}
                sec.innerHTML = '<div class="n-tr__q' + (r.n_q === '4K' ? ' is-4k' : '') + '">' + esc(r.n_q || '—') + '</div>' +
                    '<div class="n-tr__txt"><b>' + esc(r.Title) + '</b><div class="n-meta">' +
                    flags.map(function (f) { return '<span class="n-age">' + f + '</span>'; }).join('') +
                    (r.Tracker ? '<span>' + esc(r.Tracker) + '</span>' : '') + (date ? '<span>' + esc(date) + '</span>' : '') + '</div></div>' +
                    '<div class="n-tr__side"><div class="n-tr__size">' + esc(r.size || '') + '</div><div class="n-tr__seed"><i>▲</i>' + (r.Seeders || 0) + ' <em>▼' + (r.Peers || 0) + '</em></div></div>';
                $(sec).on('n:enter', function () {
                    r.poster = movie.img;
                    if (re) { r.ln_season = ctx.season; r.ln_episode = ctx.episode; }
                    try { Lampa.Torrent.start(r, movie); } catch (e) { Lampa.Noty.show(L('Не удалось открыть торрент', 'Could not open the torrent')); }
                });
                list.appendChild(sec);
            });
        }

        var chipList = [['all', L('Все', 'All')], ['4K', '4K'], ['1080p', '1080p'], ['720p', '720p']];
        if (re) chipList = [['ep', L('Серия ', 'Episode ') + ctx.episode], ['season', L('Весь сезон ', 'Whole season ') + ctx.season]].concat(chipList);
        chipList.forEach(function (x, i) {
            var c = $('<div class="n-chip n-f' + (i === 0 ? ' is-on' : '') + '" data-q="' + x[0] + '">' + esc(x[1]) + '</div>');
            c.on('n:enter', function () { $(chips).find('[data-q]').removeClass('is-on'); c[0].classList.add('is-on'); q = x[0]; draw(); });
            chips.appendChild(c[0]);
        });
        var sorts = [['seeds', L('По сидам', 'Most seeds')], ['size', L('По размеру', 'Biggest')], ['new', L('Новые', 'Newest')]];
        var si = 0;
        var sc = $('<div class="n-chip n-chip--sort n-f">⇅ ' + esc(sorts[0][1]) + '</div>');
        sc.on('n:enter', function () { si = (si + 1) % sorts.length; sort = sorts[si][0]; sc.html('⇅ ' + esc(sorts[si][1])); draw(); });
        chips.appendChild(sc[0]);
        setFocus(chips.firstChild);

        try {
            parserFix(function () { Lampa.Parser.get(params, function (data) {
                if (!box.classList.contains('n-tor') || !box.classList.contains('on')) return;
                all = ((data && data.Results) || []).map(function (r) { r.n_q = torQuality(r.Title || ''); return r; });
                draw();
            }, function (text) {
                list.innerHTML = '<div class="n-tor__wait">' + esc(L('Торренты недоступны: ', 'Torrents unavailable: ') + (text || '')) + '</div>';
            }); });
        } catch (e) {
            list.innerHTML = '<div class="n-tor__wait">' + esc(L('Поиск торрентов не настроен в Lampa', 'Torrent search is not set up in Lampa')) + '</div>';
        }
    }

    function closeEps() {
        var box = NAPP.eps;
        if (!box) return;
        box.classList.remove('on');
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.remove('is-eps');
        if (box.n_back && NAPP.over.contains(box.n_back)) setFocus(box.n_back);
    }

    function closeDetails(silent) {
        clearTimeout(NAPP.detTimer);
        clearTimeout(NAPP.detIdle);
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        if (NAPP.detOwn) { NAPP.detOwn.stop(true); delete OwnPlayer.all[NAPP.detOwn.id]; NAPP.detOwn = null; }
        if (!overOn()) return;
        // Netflix: details fade out and home fades back in (~0.6 s); the row comes back dim and brightens,
        // the nav bar appears last
        if (!silent) {
            NAPP.el.classList.add('n-back-in');
            clearTimeout(NAPP.backInT);
            NAPP.backInT = setTimeout(function () { NAPP.el.classList.remove('n-back-in'); }, 800);
        }
        NAPP.over.classList.remove('on');
        NAPP.el.classList.remove('n-over-open');
        var back = NAPP.over.n_back;
        setTimeout(function () { if (!overOn()) { NAPP.over.innerHTML = ''; NAPP.eps = null; } }, 600);
        if (!silent && back && NAPP.el.contains(back)) {
            // the tile is wide already when home comes back (Netflix): no growing again
            var brow = back.closest && back.closest('.n-row');
            if (brow) { brow.classList.add('n-snap'); setTimeout(function () { brow.classList.remove('n-snap'); }, 80); }
            setFocus(back);
        }
    }

