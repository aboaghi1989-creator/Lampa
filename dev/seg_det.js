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
        // the title's trailer is already running in its tile or in the hero: it goes on in the details page
        var carry = PV.has(d);
        if (carry) { clearTimeout(NAPP.tileTimer); NAPP.tileEl = null; clearTimeout(NAPP.heroTimer); NAPP.heroTimer = null; }
        else { stopTile(); stopHero(); PV.stop(); }
        clearTimeout(NAPP.detTimer); clearTimeout(NAPP.detIdle);
        var o = NAPP.over, prevPage = overOn() && o.querySelector('.n-dp');
        // a title opened from another title's page (More like this): Back returns to that page
        if (!prevPage) { NAPP.detStack = []; o.n_back = NAPP.focusEl; }
        else if (!opt.back && prevPage.n_data && prevPage.n_data.id !== d.id) (NAPP.detStack = NAPP.detStack || []).push(prevPage.n_data);
        o.innerHTML = '';
        var tv = isTv(d);
        var page = document.createElement('div');
        page.className = 'n-dp is-in'; // the opening fades run once, not again when Lampa N comes back from a film
        setTimeout(function () { page.classList.remove('is-in'); }, 1000);
        page.innerHTML = '<div class="n-dp__media"><img src="' + esc(PIC.src(backdrop(d, 'w1280'))) + '" alt=""><div class="n-dp__vid"></div></div><div class="n-dp__shade"></div>' +
            '<div class="n-rows n-dp__rows"><div class="n-scroll">' +
            '<section class="n-sec n-dp__top"><div class="n-dp__info">' +
            '<div class="n-dp__n"><b>N</b>' + esc(tv ? L('СЕРИАЛ', 'SERIES') : L('ФИЛЬМ', 'FILM')) + '<span class="n-dp__rates"></span></div>' +
            '<div class="n-dp__title">' + esc(titleOf(d)) + '</div>' +
            '<div class="n-meta n-dp__meta">' + metaHtml(d) + '</div>' +
            '<div class="n-dp__bdgs">' + badgesHtml(d, 3) + '</div>' +
            '<p class="n-dp__text">' + esc(d.overview || '') + '</p><div class="n-dp__cast"></div></div>' +
            '<div class="n-dp__menu"></div></section>' +
            '</div></div>' +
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
        if (!tv) { page.n_film = d; page.n_play = play; playLabel(page); }
        if (Lampa.Parser && Lampa.Torrent) {
            menu.appendChild(menuItem(ICONS.magnet, L('Торренты', 'Torrents'), function () {
                if (page.n_full) openTorrents(page.n_full, d, null);
                else tmdb((tv ? 'tv/' : 'movie/') + d.id, function (j) { if (j && overOn() && NAPP.over.contains(page) && !NAPP.eps.classList.contains('on')) openTorrents(j, d); });
            })[0]);
        }
        var epsItem = null;
        if (tv) { epsItem = menuItem(ICONS.eps, L('Эпизоды и другое', 'Episodes & more'), function () { if (page.n_full) openEps(page.n_full); }); menu.appendChild(epsItem[0]); }
        menu.appendChild(menuItem(ICONS.like, L('Похожее', 'More like this'), function () { openMore(page, d); })[0]);
        menu.appendChild(menuItem(ICONS.film, L('Трейлер', 'Trailer'), function () {
            askTrailer(d);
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
        if (carry) PV.take(page, page, detArm);
        else NAPP.detTimer = setTimeout(function () {
            if (!overOn()) return;
            var t0 = Date.now();
            trailerFor(d, function (v) {
                if (!v || !canPlay() || !overOn() || !NAPP.over.contains(page) || (NAPP.eps && NAPP.eps.classList.contains('on'))) return;
                // the same player as the tiles: it is loaded already, so the trailer starts sooner, and there is never a second video
                if (PV.usable()) { PV.play(page, page, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'details' }, detArm); return; }
                NAPP.detPlayer = playIn(page.querySelector('.n-dp__vid'), v, page, function (on) {
                    page.classList.toggle('is-play', on);
                    if (on) detArm();
                });
            });
        }, 150);

        // asked together with TMDB's answer, so both are usually there at once
        var kp = null, ql = null;
        // on the small line above the title, where there is room: whenever they come, nothing else on the page moves
        function rates() { page.querySelector('.n-dp__rates').innerHTML = kpRates(kp) + qualHtml(ql); }
        if (bool(field('ln_kp'))) kpFor(d, function (v) { kp = v; if (overOn() && NAPP.over.contains(page)) rates(); });
        qualFor(d, function (l) { ql = l; if (overOn() && NAPP.over.contains(page)) rates(); });

        tmdb(fullUrl(d), function (full) {
            if (!full || !overOn() || !NAPP.over.contains(page)) return;
            page.n_full = full;
            kpWords(full, d, function () {
                if (!overOn() || !NAPP.over.contains(page)) return;
                page.querySelector('.n-dp__text').textContent = full.overview || '';
                if (!title.classList.contains('has-logo')) title.textContent = titleOf(full);
            });
            if (opt.torrents) openTorrents(full, d, opt.ctx);
            var extra = lengthBits(full, tv), mins = full.runtime || 0, why = ageWhy(full, tv);
            if (why) extra.push('<span class="n-why">' + esc(why) + '</span>');
            if (mins && !tv && bool(field('ln_ends_at'))) {
                var e2 = new Date(Date.now() + mins * 60000);
                extra.push('<span>' + esc(L('Закончится в ', 'Ends at ')) + ('0' + e2.getHours()).slice(-2) + ':' + ('0' + e2.getMinutes()).slice(-2) + '</span>');
            }
            if (tv && full.next_episode_to_air && full.next_episode_to_air.air_date) extra.push('<span class="n-hot">' + esc(L('Новая серия ', 'New episode ')) + esc(shortDate(full.next_episode_to_air.air_date)) + '</span>');
            page.querySelector('.n-dp__meta').innerHTML = metaHtml(full) + extra.join('');
            if (tv) page.n_play = play;
            playLabel(page);

            var orig = full.original_title || full.original_name || '';
            var cast = ((full.credits && full.credits.cast) || []).slice(0, 4).map(function (c) { return esc(c.name); }).join(', ');
            var crew = ((full.credits && full.credits.crew) || []).filter(function (c) { return c.job === 'Director' || c.job === 'Creator'; }).slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            if (tv && full.created_by && full.created_by.length) crew = full.created_by.slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            page.querySelector('.n-dp__cast').innerHTML = (cast ? '<div><i>' + esc(L('В ролях: ', 'Cast: ')) + '</i>' + cast + '</div>' : '') +
                (crew ? '<div><i>' + esc(tv ? L('Создатели: ', 'Creators: ') : L('Режиссёр: ', 'Director: ')) + '</i>' + crew + '</div>' : '') +
                // the title in its own language beside the translated one
                (orig && orig !== titleOf(full) ? '<div><i>' + esc(L('Оригинальное название: ', 'Original title: ')) + '</i>' + esc(orig) + '</div>' : '');
            // ready before More like this is opened: the list, and (once the trailer has had its start) the first
            // posters loaded (the web view keeps them), so the page opens with its pictures drawn (before: 14 of the first 34 came late)
            moreFor(d, function (res) {
                setTimeout(function () {
                    if (!overOn() || !NAPP.over.contains(page)) return;
                    res.slice(0, 12).forEach(function (r) {
                        var u = poster(r) || backdrop(r, 'w300');
                        if (u && !PIC.mem[u]) PIC.get(u, function (x) { var im = new Image(); im.src = x; });
                    });
                }, 3000);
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
        if (page && page.n_film && page.n_play) {
            var f = page.n_full || page.n_film, pc = 0;
            try { pc = parseFloat((Lampa.Timeline.view(Lampa.Utils.hash(f.original_title || page.n_film.original_title || '')) || {}).percent) || 0; } catch (e) {}
            page.n_play.html(ICONS.play + '<span>' + esc(pc > 0 && pc < 92 ? L('Продолжить', 'Resume') : L('Смотреть', 'Play')) + '</span>');
            return;
        }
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

    // a panel over the details page (episodes, more like this): the trailer stops, the page steps back
    function openPanel(cls) {
        var box = NAPP.eps, page = NAPP.over.querySelector('.n-dp');
        if (PV.owner === page) PV.stop();
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        clearTimeout(NAPP.detIdle);
        box.className = 'n-eps on is-in ' + cls;
        clearTimeout(box.n_inT);
        box.n_inT = setTimeout(function () { box.classList.remove('is-in'); }, 1000);
        box.n_back = NAPP.focusEl;
        if (page) { page.classList.add('is-eps'); page.classList.remove('is-cinema'); }
        return box;
    }
    function panelSide(d, meta) {
        return '<div class="n-es__bg"><img src="' + esc(PIC.src(backdrop(d, 'w1280'))) + '" alt=""></div><div class="n-es__side"><div class="n-es__title">' + esc(titleOf(d)) + '</div><div class="n-meta n-es__meta">' + meta + '</div>';
    }

    // Episodes & more, Netflix layout: seasons in a column on the left, episodes on the right
    function openEps(show, at) {
        var seasons = (show.seasons || []).filter(function (s) { return s.season_number > 0 && s.episode_count > 0; });
        if (!seasons.length) { Lampa.Noty.show(L('Нет данных о сериях', 'No episode details yet')); return; }
        var box = openPanel('n-es');
        box.n_show = show;
        var age = ageOf(show, true), total = 0;
        seasons.forEach(function (s) { total += s.episode_count; });
        function count(n, one, few, many, en) { var m = n % 10, h = n % 100; return n + ' ' + L(m === 1 && h !== 11 ? one : m > 1 && m < 5 && (h < 12 || h > 14) ? few : many, n === 1 ? en : en + 's'); }
        var meta = [yearOf(show), count(total, 'серия', 'серии', 'серий', 'episode')].filter(Boolean).map(function (x) { return '<span>' + esc(String(x)) + '</span>'; }).join('') + (age ? '<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>' : '');
        box.innerHTML = panelSide(show, meta) +
            '<div class="n-rows n-es__seasons"><div class="n-scroll"><section class="n-sec n-es__sl"></section></div></div></div>' +
            '<div class="n-rows n-es__list"><div class="n-scroll n-eps__list"></div></div>';
        cleanArt(box.querySelector('.n-es__bg img'), show);
        putLogo(box.querySelector('.n-es__title'), show, function () { return box.classList.contains('n-es'); });
        var side = box.querySelector('.n-es__sl'), list = box.querySelector('.n-eps__list');
        // open on the season Play would start, with the next episode ready under "right"
        var nx = at || nextEpisode(show), cur = seasons[seasons.length - 1].season_number;
        if (nx) cur = nx.s;
        else if (show.last_episode_to_air && show.last_episode_to_air.season_number > 0) cur = show.last_episode_to_air.season_number;
        if (!seasons.some(function (s) { return s.season_number === cur; })) cur = seasons[0].season_number;
        var first = null, loadId = 0;
        function item(name, sub, on, fill) {
            var c = $('<div class="n-es__s n-f' + (on ? ' is-on' : '') + '"><b>' + esc(name) + '</b><span>' + esc(sub) + '</span></div>');
            function pick() {
                if (c[0].classList.contains('is-on')) return;
                $(side).find('.n-es__s').removeClass('is-on'); c[0].classList.add('is-on'); fill();
            }
            c.on('n:enter', function () { pick(); move('right'); });
            // moving along the seasons shows each one, after a short pause so fast moves load nothing
            c.on('n:focus', function () { clearTimeout(box.n_seasonT); box.n_seasonT = setTimeout(function () { if (NAPP.focusEl === c[0]) pick(); }, 350); });
            c[0].n_pick = pick;
            side.appendChild(c[0]);
            return c[0];
        }
        seasons.forEach(function (s) {
            var plain = /^(season|сезон)\s*\d+$/i.test(s.name || '') || !s.name;
            var e = item(plain ? L('Сезон ', 'Season ') + s.season_number : s.name, count(s.episode_count, 'серия', 'серии', 'серий', 'episode'), s.season_number === cur, function () { load(s.season_number); });
            e.n_season = s.season_number;
            if (s.season_number === cur) first = e;
        });
        setFocus(first || side.firstChild);
        // trailers and clips, as the last entry
        tmdb('tv/' + show.id + '/videos?include_video_language=' + wantedLang() + ',en', function (j) {
            var vids = ((j && j.results) || []).filter(function (v) { return v.site === 'YouTube' && v.key; }).slice(0, 20);
            if (!vids.length || !box.classList.contains('n-es') || !box.contains(side)) return;
            item(L('Трейлеры и другое', 'Trailers & more'), L(vids.length + ' видео', vids.length + (vids.length === 1 ? ' video' : ' videos')), false, function () { videos(vids); });
        });
        // back from the player, which went on to a later episode by itself: stand on that one (its season first if needed)
        var goTo = null;
        function goNow() {
            var r = goTo && $(list).children('.n-ep').filter(function () { return this.n_ep && this.n_ep.s === goTo.s && this.n_ep.e === goTo.e; })[0];
            if (!r) return false;
            goTo = null; list.n_last = r; setFocus(r);
            return true;
        }
        box.n_goto = function (s, e) {
            if (!box.classList.contains('n-es') || box.n_show !== show) return;
            goTo = { s: +s, e: +e }; nx = goTo;
            if (goNow()) return;
            var it = $(side).children('.n-es__s').filter(function () { return this.n_season === goTo.s; })[0];
            if (it && !it.classList.contains('is-on') && it.n_pick) { clearTimeout(box.n_seasonT); it.n_pick(); }
        };
        function reset() { list.innerHTML = ''; list.style.transform = ''; list.n_last = null; list.n_start = null; }
        function row(pic, tag, title, text, len, over, go) {
            var sec = document.createElement('section');
            sec.className = 'n-sec n-ep n-f';
            sec.innerHTML = '<div class="n-ep__img">' + (pic ? '<img src="' + esc(pic) + '" alt="">' : '') + '<i></i><em>' + esc(tag) + '</em>' + over + '</div>' +
                '<div class="n-ep__txt"><b>' + esc(title) + '</b><p>' + esc(text) + '</p>' + (len ? '<span>' + esc(len) + '</span>' : '') + '</div>';
            $(sec).on('n:enter', go);
            $(sec).on('n:focus', function () { list.n_last = sec; });
            list.appendChild(sec);
            return sec;
        }
        function videos(vids) {
            loadId++;
            reset();
            vids.forEach(function (v) {
                row('https://img.youtube.com/vi/' + encodeURIComponent(v.key) + '/mqdefault.jpg', v.type === 'Teaser' ? L('Тизер', 'Teaser') : v.type === 'Trailer' ? L('Трейлер', 'Trailer') : L('Видео', 'Video'), v.name || '', v.published_at ? shortDate(v.published_at) + ' ' + String(v.published_at).slice(0, 4) : '', '', '', function () { playTrailer({ key: v.key, name: v.name }); });
            });
        }
        function load(n) {
            var my = ++loadId;
            reset();
            list.innerHTML = '<div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div>';
            tmdb('tv/' + show.id + '/season/' + n, function (j) {
                // a newer season was picked meanwhile, or the panel closed: drop this answer
                if (my !== loadId || !box.classList.contains('on') || !box.classList.contains('n-es')) return;
                reset();
                var eps = (j && j.episodes) || [];
                if (!eps.length) { list.innerHTML = '<div class="n-tor__wait">' + esc(L('Нет данных о сериях', 'No episode details yet')) + '</div>'; return; }
                eps.forEach(function (ep) {
                    var aired = ep.air_date && ep.air_date <= isoDay(0);
                    var seen = epWatched(show, n, ep.episode_number);
                    var over = epMark(seen.percent);
                    var sec = row(ep.still_path ? PIC.src(imgUrl('w300', ep.still_path)) : PIC.src(backdrop(show, 'w300')), L('Серия ', 'Episode ') + ep.episode_number, ep.name || '',
                        aired ? (ep.overview || '') : ep.air_date ? L('Выйдет ', 'Coming ') + shortDate(ep.air_date) : L('Скоро', 'Coming soon'), ep.runtime ? '(' + ep.runtime + L(' мин)', 'm)') : '', over,
                        function () { openFull(show, { season: n, episode: ep.episode_number, name: ep.name }); });
                    sec.n_ep = { show: show, s: n, e: ep.episode_number };
                    if (nx && nx.s === n && nx.e === ep.episode_number) list.n_start = sec;
                });
                // back from this episode's torrents: stand on it again
                if (at && list.n_start && NAPP.focusEl === first) setFocus(list.n_start);
                at = null;
                goNow();
            });
        }
        load(cur);
    }

    // ticks and progress bars of the episodes on screen, drawn again after watching
    function epMark(pct) {
        pct = Math.max(0, Math.min(100, parseFloat(pct) || 0));
        return (pct >= 90 ? '<div class="n-tick">' + ICONS.check + '</div>' : '') + (pct > 0 ? '<div class="n-prog"><i style="width:' + pct + '%"></i></div>' : '');
    }
    function epsMarks() {
        if (!NAPP.eps || !NAPP.eps.classList.contains('n-es')) return;
        $(NAPP.eps).find('.n-ep').each(function () {
            var x = this.n_ep, img = this.querySelector('.n-ep__img');
            if (!x || !img) return;
            $(img).find('.n-tick,.n-prog').remove();
            $(img).append(epMark(epWatched(x.show, x.s, x.e).percent));
        });
    }

    // left/right/up/down on the episodes page; true = handled
    function epsMove(cur, dir) {
        var es = cur.closest('.n-es');
        if (!es) return false;
        var list = es.querySelector('.n-eps__list');
        if (cur.classList.contains('n-es__s')) {
            if (dir === 'right') {
                if (cur.n_pick) { clearTimeout(es.n_seasonT); cur.n_pick(); }
                var to = list.n_last || list.n_start || list.querySelector('.n-f');
                if (to && list.contains(to)) setFocus(to);
            }
            else if (dir === 'up' || dir === 'down') { var s = dir === 'up' ? cur.previousElementSibling : cur.nextElementSibling; if (s) setFocus(s); }
            return true;
        }
        if (dir === 'left') { var on = es.querySelector('.n-es__s.is-on'); if (on) setFocus(on); }
        else if (dir !== 'right') { var e = dir === 'up' ? cur.previousElementSibling : cur.nextElementSibling; if (e && e.classList.contains('n-f')) setFocus(e); }
        return true;
    }

    /* ── More like this: a page of posters ── */
    function moreFor(d, cb) {
        var tv = isTv(d), kind = tv ? 'tv/' : 'movie/';
        function tidy(j) {
            var res = ((j && j.results) || []).filter(function (r) { return r.poster_path || r.backdrop_path; });
            if (tv) res.forEach(function (r) { if (!r.media_type) r.media_type = 'tv'; });
            return res.slice(0, 20);
        }
        tmdb(kind + d.id + '/recommendations', function (j) {
            var res = tidy(j);
            if (res.length) return cb(res);
            tmdb(kind + d.id + '/similar', function (k) { cb(tidy(k)); });
        });
    }
    function openMore(page, d) {
        moreFor(d, function (res) {
            if (!overOn() || !NAPP.over.contains(page) || NAPP.eps.classList.contains('on')) return;
            if (!res.length) { Lampa.Noty.show(L('Похожего не нашлось', 'Nothing similar found')); return; }
            var box = openPanel('n-ml');
            box.innerHTML = panelSide(d, '<span>' + esc(L('Похожее', 'More like this')) + '</span>') + '</div><div class="n-rows n-ml__list"><div class="n-scroll"><section class="n-sec n-pg n-pg--4"></section></div></div>';
            cleanArt(box.querySelector('.n-es__bg img'), d);
            putLogo(box.querySelector('.n-es__title'), d, function () { return box.classList.contains('n-ml'); });
            var g = box.querySelector('.n-pg');
            res.forEach(function (r) { g.appendChild(makePoster(r)); });
            setFocus(g.firstChild);
        });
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
        if (PV.owner && PV.owner.classList.contains('n-dp')) PV.stop();
        box.n_ret = box.classList.contains('on') && box.classList.contains('n-es') ? { show: box.n_show, at: ctx && ctx.episode != null ? { s: ctx.season, e: ctx.episode } : null } : null; // opened from an episode: Back returns to the episodes
        box.className = 'n-eps on n-tor';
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
        if (box.classList.contains('n-tor') && box.n_ret) { var ret = box.n_ret; box.n_ret = null; openEps(ret.show, ret.at); return; }
        box.className = 'n-eps';
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.remove('is-eps');
        if (box.n_back && NAPP.over.contains(box.n_back) && !box.contains(box.n_back)) setFocus(box.n_back);
        else { var m0 = NAPP.over.querySelector('.n-dp__menu .n-mi'); if (m0) setFocus(m0); }
    }

    function closeDetails(silent) {
        if (!silent && overOn() && NAPP.detStack && NAPP.detStack.length) { openDetails(NAPP.detStack.pop(), { back: true }); return; }
        NAPP.detStack = [];
        if (PV.owner && PV.owner.classList.contains('n-dp')) PV.stop();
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

