
    /* ═════════════════════════ LAMPA N APP (own screens) ═════════════════════════ */

    var NAPP = {
        el: null, body: null, nav: null, pop: null, popOpen: false, view: null, over: null, eps: null, splash: null,
        screen: '', focusEl: null, visible: false, idleTimer: null,
        heroTimer: null, heroFrame: null, heroId: '', tileTimer: null, tileFrame: null, tileId: '', tileEl: null,
        cache: {}, saverOn: false
    };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    function tmdb(path, cb) {
        var lang = Lampa.Storage.get('tmdb_lang', '') || Lampa.Storage.get('language', 'ru') || 'ru';
        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
        var full = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + key + (path.indexOf('language=') >= 0 ? '' : '&language=' + lang);
        var ck = full;
        if (NAPP.cache[ck] && Date.now() - NAPP.cache[ck].t < 20 * 60000) return cb(NAPP.cache[ck].d);
        var direct = 'https://api.themoviedb.org/3/' + full;
        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(full) : direct;
        function ok(j) { NAPP.cache[ck] = { t: Date.now(), d: j }; cb(j); }
        getJSON(relay, function (j) {
            if (j && (j.results || j.id || j.episodes || j.cast)) ok(j);
            else if (relay !== direct) getJSON(direct, ok, function () { cb(null); });
            else cb(null);
        }, function () { if (relay !== direct) getJSON(direct, ok, function () { cb(null); }); else cb(null); });
    }

    function backdrop(d, size) { return d && d.backdrop_path ? imgUrl(size || 'w780', d.backdrop_path) : (d && d.poster_path ? imgUrl('w500', d.poster_path) : ''); }
    function poster(d) { return d && d.poster_path ? imgUrl('w500', d.poster_path) : ''; }
    function titleOf(d) { return (d && (d.title || d.name)) || ''; }
    function yearOf(d) { return ((d && (d.release_date || d.first_air_date)) || '').slice(0, 4); }
    function voteHtml(d) {
        var v = parseFloat(d && d.vote_average);
        if (!(v > 0)) return '';
        return '<b style="color:' + (v >= 7 ? '#4ade80' : v >= 5.5 ? '#facc15' : '#f87171') + '">' + v.toFixed(1) + '</b>';
    }
    function metaHtml(d) {
        var p = [voteHtml(d), esc(yearOf(d)), esc(isTv(d) ? L('Сериал', 'Series') : L('Фильм', 'Film')), esc(genreText(d))];
        return p.filter(function (x) { return x; }).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    }

    /* ── open the real Lampa card (MODS's lives there) ── */
    // where Play goes: MODS's, Lampa N's torrents, an online source from Lampa's list (Filmix, BWA…) or Lampa's own menu
    function playSource() { return String(field('ln_play_src') || 'mods'); }

    function openFull(d, ctx) {
        if (!d) return;
        var srcPick = playSource();
        if (srcPick === 'torrents') { openDetails(d, { torrents: true, ctx: ctx }); return; }
        // the details page stays open underneath, so Back returns to it (and to the episode picked);
        // its trailer stops when the app hides
        // open it exactly the way Lampa's own rows do, with Lampa's own catalogue source
        var src = d.source || (Lampa.Storage.field ? Lampa.Storage.field('source') : '') || Lampa.Storage.get('source', 'tmdb') || 'tmdb';
        if (src !== 'tmdb' && src !== 'cub') src = 'tmdb';
        if (isTv(d) && !d.name && d.title) d.name = d.title;
        if (isTv(d) && !d.original_name) d.original_name = d.original_title || d.name;
        var obj = { url: d.url || '', component: 'full', id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d, source: src, page: 1, ln_auto: srcPick !== 'ask', ln_src: srcPick, ln_ctx: ctx || null };
        Lampa.Activity.push(obj);
        if (srcPick !== 'ask') autoWatch(obj);
    }

    // Press the card's watch button for the user (MODS's first), behind a black loading screen
    function loadCover(on) {
        var c = document.querySelector('.n-load');
        if (!c) {
            c = document.createElement('div');
            c.className = 'n-load';
            c.innerHTML = '<div class="n-splash__n">N</div><div class="n-splash__spin"></div>';
            document.body.appendChild(c);
        }
        c.classList.toggle('on', !!on);
    }

    function watchButton(root) {
        var btns = root.querySelectorAll('.full-start__button, .full-start-new__buttons .selector');
        var mods = null, play = null, tor = null;
        for (var i = 0; i < btns.length; i++) {
            var b = btns[i], txt = (b.textContent || '').toLowerCase();
            if (!mods && txt.indexOf('mods') >= 0) mods = b;
            if (!play && (b.classList.contains('button--play') || b.classList.contains('view--online'))) play = b;
            if (!tor && b.classList.contains('view--torrent')) tor = b;
        }
        return { mods: mods, play: play, tor: tor };
    }

    // MODS's failed to load this time (Lampa lists it among its plugin errors): don't wait for its button
    function modsMissing() {
        try {
            var P = Lampa.Plugins, bad = P && P.errors ? P.errors() || [] : [];
            for (var i = 0; i < bad.length; i++) if (/modss/i.test(String(bad[i]))) return true;
        } catch (e) {}
        return false;
    }

    // Lampa's source menu was closed without a choice: go straight back to Lampa N
    function backIfMenuClosed(obj) {
        var seen = false, n = 0;
        (function tick() {
            var a = Lampa.Activity.active && Lampa.Activity.active();
            if (a !== obj) return;
            if (document.body.classList.contains('selectbox--open')) seen = true;
            else if (seen) {
                setTimeout(function () {
                    var a2 = Lampa.Activity.active && Lampa.Activity.active(), playing = false;
                    try { playing = !!(Lampa.Player.opened && Lampa.Player.opened()); } catch (e) {}
                    if (a2 === obj && !playing && !document.body.classList.contains('selectbox--open')) { try { Lampa.Activity.backward(); } catch (e) {} }
                }, 700);
                return;
            }
            if (++n < 600) setTimeout(tick, 200);
        })();
    }

    function autoWatch(obj) {
        loadCover(true);
        var tries = 0;
        var noMods = modsMissing();
        if (noMods && (obj.ln_src || 'mods') === 'mods') { try { Lampa.Noty.show(L('MODS\'s не загрузился — выберите источник', 'MODS\'s did not load — pick a source')); } catch (e) {} }
        (function look() {
            var act = Lampa.Activity.active && Lampa.Activity.active();
            if (!act || act !== obj) { loadCover(false); return; }
            var root = obj.activity && obj.activity.render ? obj.activity.render(true) : document;
            if (root && root.jquery) root = root[0];
            var found = watchButton(root || document);
            var want = obj.ln_src || 'mods';
            // MODS's adds its button a moment after the card loads: wait for it, the plain play button is the last resort
            var btn = want === 'mods' ? (found.mods || (tries > 40 || noMods ? found.play : null)) : (found.play || (tries > 40 ? found.mods : null));
            if (btn) {
                obj.ln_done = true;
                setTimeout(function () {
                    var ctx = obj.ln_ctx && obj.ln_ctx.season != null ? { season: obj.ln_ctx.season } : {};
                    // MODS's then gets taken to this exact episode (seg_shell modsEpisode)
                    NAPP.wantEp = btn === found.mods && obj.ln_ctx && obj.ln_ctx.episode != null ? { season: obj.ln_ctx.season, episode: obj.ln_ctx.episode, t: Date.now() } : null;
                    try { $(btn).trigger('hover:enter', ctx); } catch (e) {}
                    // an online source by name (Filmix, BWA…): pick it in Lampa's source menu
                    if (want !== 'mods' && btn === found.play) pickFromMenu(want);
                    if (btn === found.play) backIfMenuClosed(obj);
                    // keep the old card hidden until MODS's own page or menu is up
                    var w = 0;
                    (function gone() {
                        var a = Lampa.Activity.active && Lampa.Activity.active();
                        var b = document.body.classList;
                        if (a !== obj || b.contains('selectbox--open') || ++w > 40) { setTimeout(function () { loadCover(false); }, 250); return; }
                        setTimeout(gone, 150);
                    })();
                }, 200);
                return;
            }
            if (++tries < 80) setTimeout(look, 150);
            else loadCover(false);
        })();
    }

    function pickFromMenu(want) {
        var names = { filmix: ['filmix'], bwa: ['bwa'], online: ['online', 'онлайн'], lampac: ['lampac'] }[want] || [want];
        var n = 0;
        (function look() {
            if (document.body.classList.contains('selectbox--open')) {
                var items = document.querySelectorAll('.selectbox-item');
                for (var i = 0; i < items.length; i++) {
                    var txt = (items[i].textContent || '').toLowerCase();
                    for (var k = 0; k < names.length; k++) if (txt.indexOf(names[k]) >= 0) { $(items[i]).trigger('hover:enter'); return; }
                }
                return; // the menu is up but the source isn't in it: leave the menu for the user
            }
            if (++n < 30) setTimeout(look, 120);
        })();
    }

    function inList(d) {
        try { var s = Lampa.Favorite.check(d); return !!(s && s.book); } catch (e) { return false; }
    }
    function toggleList(d) {
        try { Lampa.Favorite.toggle('book', d); } catch (e) { try { if (inList(d)) Lampa.Favorite.remove('book', d); else Lampa.Favorite.add('book', d); } catch (e2) {} }
    }
    function listCards(type) {
        try { return (Lampa.Favorite.get({ type: type }) || []).slice(0, 60); } catch (e) { return []; }
    }

    /* ── focus: generic spatial navigation over .n-f elements ── */

