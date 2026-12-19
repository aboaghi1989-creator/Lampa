
    /* ═════════════════════════ LAMPA N APP (own screens) ═════════════════════════ */

    var NAPP = {
        el: null, body: null, nav: null, pop: null, popOpen: false, view: null, over: null, eps: null, splash: null,
        screen: '', focusEl: null, visible: false, idleTimer: null,
        heroTimer: null, heroFrame: null, heroId: '', tileTimer: null, tileFrame: null, tileId: '', tileEl: null,
        cache: {}, saverOn: false, lastHeroUrl: ''
    };

    // Reveal replacement artwork only after the browser has decoded it. The off-screen
    // buffer keeps the current picture visible while a new image downloads and decodes.
    function afterImageDecode(img, done) {
        var src = img && (img.currentSrc || img.src);
        if (!img || !done) return;
        function ready() { if ((img.currentSrc || img.src) === src) done(); }
        if (typeof img.decode === 'function') {
            try { img.decode().then(ready, function () {}); } catch (e) {}
        } else ready();
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    function tmdb(path, cb) {
        var lang = LANG.code();
        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
        var full = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + key + (path.indexOf('language=') >= 0 ? '' : '&language=' + lang);
        var ck = full;
        if (NAPP.cache[ck] && Date.now() - NAPP.cache[ck].t < 20 * 60000) return cb(NAPP.cache[ck].d);
        var direct = 'https://api.themoviedb.org/3/' + full;
        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(full) : direct;
        function ok(j) {
            if (lang !== 'en' && path.indexOf('language=') < 0 && enGaps(j)) return tmdb(path + (path.indexOf('?') >= 0 ? '&' : '?') + 'language=en', function (en) { enFill(j, en); keep(j); });
            keep(j);
        }
        function keep(j) {
            NAPP.cache[ck] = { t: Date.now(), d: j };
            var ks = Object.keys(NAPP.cache);
            if (ks.length > 300) ks.sort(function (a, b) { return NAPP.cache[a].t - NAPP.cache[b].t; }).slice(0, 100).forEach(function (k) { delete NAPP.cache[k]; });
            cb(j);
        }
        getJSON(relay, function (j) {
            if (j && (j.results || j.id || j.episodes || j.cast)) ok(j);
            else if (relay !== direct) getJSON(direct, ok, function () { cb(null); });
            else cb(null);
        }, function () { if (relay !== direct) getJSON(direct, ok, function () { cb(null); }); else cb(null); });
    }

    // TMDB has no text in this language for some titles: the description is then empty and the title stays in
    // its own alphabet (Korean, Japanese…). Those are filled from English, one more request for the page
    function enList(j) { return !j ? [] : j.results || j.episodes || (j.id && ('overview' in j) ? [j] : []); }
    function enOdd(x) {
        var t = x.title || x.name, o = x.original_title || x.original_name, ol = x.original_language;
        return !!(t && o && t === o && ol && ol !== LANG.code() && ol !== 'en');
    }
    function enGaps(j) { return enList(j).some(function (x) { return x && x.media_type !== 'person' && (('overview' in x && !x.overview) || enOdd(x)); }); }
    function enFill(j, en) {
        var by = {};
        enList(en).forEach(function (x) { if (x && x.id != null) by[x.id] = x; });
        enList(j).forEach(function (x) {
            var e = x && by[x.id];
            if (!e) return;
            // n_en, n_ent: these words are English only because TMDB has no others (kpWords looks for Russian ones)
            if ('overview' in x && !x.overview) { x.overview = e.overview || ''; x.n_en = 1; }
            if (enOdd(x)) { if (x.title && e.title) x.title = e.title; if (x.name && e.name) x.name = e.name; x.n_ent = 1; }
        });
    }

    function backdrop(d, size) { return d && d.backdrop_path ? imgUrl(size || 'w780', d.backdrop_path) : (d && d.poster_path ? imgUrl('w500', d.poster_path) : ''); }
    function bigArt(d) { return d && d.backdrop_path ? imgUrl('original', d.backdrop_path) : backdrop(d, 'w1280'); }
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

    /* Kinopoisk, through Lampa N's service (the key stays there): its rating with IMDb's, and the Russian description and
       title of what TMDB has none for. A title is asked for once per start; the service keeps every answer. */
    NAPP.kp = {};
    function kpFor(d, cb) {
        if (!d || !d.id) return cb(null);
        var k = svcKey(d), c = NAPP.kp[k];
        if (c) { if (c.done) cb(c.v); else c.wait.push(cb); return; }
        c = NAPP.kp[k] = { done: false, v: null, wait: [cb] };
        function fin(v, keep) {
            if (c.done) return;
            c.done = true; c.v = v;
            if (!keep) delete NAPP.kp[k]; // no answer this time: asked again when the title is opened again
            c.wait.forEach(function (f) { f(v); });
        }
        setTimeout(function () { fin(null); }, 8000);
        getJSON(LNS + '/kp/' + k.replace(':', '/'), function (j) { if (j && !j.reason) fin(j, true); else fin(null); }, function () { fin(null); });
    }
    function kpWords(full, d, cb) {
        if (LANG.code() !== 'ru' || !full || !(full.n_en || full.n_ent)) return;
        kpFor(d, function (v) {
            if (!v || LANG.code() !== 'ru') return;
            var was = full.overview, name = titleOf(full), ch = false;
            function put(x, t) { if (x.title) x.title = t; else x.name = t; }
            if (full.n_en && v.text) {
                if (d !== full && (!d.overview || d.overview === was)) { d.overview = v.text; d.n_en = 0; }
                full.overview = v.text; full.n_en = 0; ch = true;
            }
            if (full.n_ent && /[\u0400-\u04ff]/.test(v.name || '')) {
                if (d !== full && titleOf(d) === name) { put(d, v.name); d.n_ent = 0; }
                put(full, v.name); full.n_ent = 0; ch = true;
            }
            if (ch) cb();
        });
    }
    function kpRates(v) {
        var out = [];
        if (v && v.kp) out.push(esc(L('Кинопоиск', 'Kinopoisk')) + ' ' + voteHtml({ vote_average: v.kp }));
        if (v && v.imdb) out.push('IMDb ' + voteHtml({ vote_average: v.imdb }));
        return out.map(function (x) { return '<em>' + x + '</em>'; }).join('');
    }

    /* Quality labels (4K, HDR, Dolby Vision, Atmos, TS…). What really played here last counts for two weeks; else what
       versions the title has, from Lampa N's service (it reads their names once for every TV). */
    NAPP.ql = {};
    function qPlayed(d, fmt, cam) {
        var m = /^(\d+)x(\d+) (\S+)( HDR)?(?: \u00b7 (\S+) (\d+))?/.exec(fmt || ''), l = [];
        if (!m || !d || !d.id) return;
        var big = Math.max(+m[1], +m[2]), small = Math.min(+m[1], +m[2]);
        if (cam) l.push('TS');
        if (big >= 3200 || small >= 2000) l.push('4K'); else if (big >= 1250 || small >= 700) l.push('HD');
        if (/dolby/i.test(m[3])) l.push('DV'); else if (m[4]) l.push('HDR');
        if (/joc/i.test(m[5] || '')) l.push('ATMOS'); else if (+m[6] === 8) l.push('7.1'); else if (+m[6] === 6) l.push('5.1');
        var o = store('ln_q'); o[svcKey(d)] = { t: Date.now(), l: l }; storeSet('ln_q', o, 200);
    }
    function qualFor(d, cb) {
        var k = svcKey(d), p = store('ln_q')[k];
        if (p && p.l && Date.now() - p.t < 14 * 864e5) return cb(p.l);
        if (NAPP.ql[k]) return cb(NAPP.ql[k]);
        getJSON(LNS + '/q/' + k.replace(':', '/'), function (j) { if (j && j.l) { NAPP.ql[k] = j.l; cb(j.l); } }, function () {});
    }
    function qualHtml(l) {
        return (l || []).map(function (x) { return '<span class="n-age">' + esc(x === 'DV' ? 'Dolby Vision' : x === 'ATMOS' ? 'Atmos' : x) + '</span>'; }).join('');
    }

    // seasons or running time and the age box, from a full TMDB answer (as Netflix's line under a title)
    function ageOf(full, tv) {
        // one country's marks everywhere: Russian (18+) with a Russian interface, else American (R, TV-14); the other only if it is missing
        var by = {};
        try {
            if (tv) ((full.content_ratings && full.content_ratings.results) || []).forEach(function (r) { if (r.rating && !by[r.iso_3166_1]) by[r.iso_3166_1] = r.rating; });
            else ((full.release_dates && full.release_dates.results) || []).forEach(function (r) { (r.release_dates || []).forEach(function (x) { if (x.certification && !by[r.iso_3166_1]) by[r.iso_3166_1] = x.certification; }); });
        } catch (e) {}
        var first = L('RU', 'US');
        return by[first] || by[first === 'RU' ? 'US' : 'RU'] || '';
    }
    // why that age ("Violence, Language"): TMDB has it in English for some titles
    function ageWhy(full, tv) {
        var out = '';
        try {
            if (L('ru', 'en') !== 'en') return '';
            if (tv) full.content_ratings.results.forEach(function (r) { if (!out && r.iso_3166_1 === 'US' && r.descriptors) out = r.descriptors.slice(0, 2).join(', '); });
            else full.release_dates.results.forEach(function (r) { if (r.iso_3166_1 === 'US') (r.release_dates || []).forEach(function (x) { if (!out && x.descriptors) out = x.descriptors.slice(0, 2).join(', '); }); });
        } catch (e) {}
        return out;
    }
    function lengthBits(full, tv) {
        var out = [], age = ageOf(full, tv);
        var mins = full.runtime || (full.episode_run_time && full.episode_run_time[0]) || 0;
        if (tv && full.number_of_seasons) out.push('<span>' + full.number_of_seasons + ' ' + esc(L(full.number_of_seasons === 1 ? 'сезон' : full.number_of_seasons < 5 ? 'сезона' : 'сезонов', full.number_of_seasons > 1 ? 'seasons' : 'season')) + '</span>');
        else if (mins) out.push('<span>' + (Math.floor(mins / 60) ? Math.floor(mins / 60) + L(' ч ', ' h ') : '') + (mins % 60) + L(' мин', ' min') + '</span>');
        if (age) out.push('<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>');
        return out;
    }
    function fullUrl(d) { var tv = isTv(d); return (tv ? 'tv/' : 'movie/') + d.id + '?append_to_response=credits,' + (tv ? 'content_ratings' : 'release_dates'); }

    /* ── open the real Lampa card (MODS's lives there) ── */
    // where Play goes: MODS's, Lampa N's torrents, an online source from Lampa's list (Filmix, BWA…) or Lampa's own menu
    function playSource() { return String(field('ln_play_src') || 'mods'); }

    // how: {src: another source this once, plain: show the source's own page}
    function openFull(d, ctx, how) {
        if (!d) return;
        var srcPick = (how && how.src) || playSource();
        if (srcPick === 'torrents') {
            // this title's page is open already: its torrents open over it, so Back goes one step
            var pg = overOn() && NAPP.over.querySelector('.n-dp');
            if (pg && pg.n_full && pg.n_data && pg.n_data.id === d.id && isTv(pg.n_data) === isTv(d)) openTorrents(pg.n_full, pg.n_data, ctx);
            else openDetails(d, { torrents: true, ctx: ctx });
            return;
        }
        // the details page stays open underneath, so Back returns to it (and to the episode picked);
        // its trailer stops when the app hides
        // open it exactly the way Lampa's own rows do, with Lampa's own catalogue source
        var src = d.source || (Lampa.Storage.field ? Lampa.Storage.field('source') : '') || Lampa.Storage.get('source', 'tmdb') || 'tmdb';
        if (src !== 'tmdb' && src !== 'cub') src = 'tmdb';
        if (isTv(d) && !d.name && d.title) d.name = d.title;
        if (isTv(d) && !d.original_name) d.original_name = d.original_title || d.name;
        var obj = { url: d.url || '', component: 'full', id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d, source: src, page: 1, ln_auto: srcPick !== 'ask', ln_src: srcPick, ln_ctx: ctx || null };
        if (srcPick !== 'ask' && !(how && how.plain)) GO.start(d, ctx, srcPick, how && how.keep); else { GO.on = false; GO.direct = false; }
        Lampa.Activity.push(obj);
        if (srcPick !== 'ask') autoWatch(obj);
    }

    // Press the card's watch button for the user (MODS's first), behind a black loading screen
    function loadCover(on, go) {
        if (GO.on && !go) return; // a film is starting: its picture stays until the film is there
        var c = document.querySelector('.n-load');
        if (!c) {
            c = document.createElement('div');
            c.className = 'n-load';
            c.innerHTML = '<div class="n-load__bg"></div><div class="n-splash__n">N</div><div class="n-splash__spin"></div>';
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
            // the search moved on to this provider by itself: only this one will do
            var hop = GO.on && SRC.E && SRC.E.hop;
            if (hop) { if (want === 'mods') found.play = null; else found.mods = null; if (tries > 40 && !found.play && !found.mods) { SRC.over('none'); return; } }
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
                    for (var k = 0; k < names.length; k++) if (txt.indexOf(names[k]) >= 0) { if (SRC.E) SRC.E.named = true; $(items[i]).trigger('hover:enter'); return; }
                }
                // the menu is up but the source isn't in it
                if (GO.on) { try { (Lampa.Select.closeAll || Lampa.Select.hide)(); } catch (e) {} SRC.over('none'); }
                return;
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


    /* ── picture store: pictures are kept on the TV (IndexedDB) so they show at once next time ──
       The TV's own web cache is small (~20 MB) and the big pictures push the others out.
       PIC.src(url): the stored copy if it is already read, else the web address.
       PIC.get(url, cb): the stored copy when there is one (read from storage), else the web address;
       a picture not stored yet is fetched and kept in the background. Oldest removed first over 300 MB. */
    var PIC = {
        ON: false,
        db: null, keys: {}, mem: {}, q: [], busy: 0, total: 0, LIMIT: 300 * 1024 * 1024, opened: false,
        waits: [],
        t0: Date.now(),
        open: function (cb0) {
            if (PIC.ready) return cb0 && cb0();
            if (cb0) PIC.waits.push(cb0);
            if (PIC.opened) return;
            PIC.opened = true;
            function cb() { PIC.ready = true; var w = PIC.waits; PIC.waits = []; w.forEach(function (f) { try { f(); } catch (e) {} }); }
            try {
                if (!window.indexedDB) return cb && cb();
                // Switched off (Tony, 13 Dec): measured on the Chromecast, 6 runs each, the store made Down no faster
                // (on ~240 ms, off ~232 ms per key) and posters no earlier (both ~1% seen loading), while it downloaded
                // every new picture a second time and once froze the page 0.35 s handing a picture over. The TV's own web
                // cache keeps TMDB pictures (they are sent with a one-year lifetime). The old copies are removed once.
                // Set PIC.ON = true to bring it back.
                if (!PIC.ON) {
                    if (localStorage.getItem('ln_pic_total') !== null) {
                        try { indexedDB.deleteDatabase('ln_pics'); } catch (e) {}
                        try { localStorage.removeItem('ln_pic_total'); } catch (e) {}
                    }
                    return cb && cb();
                }
                var rq = indexedDB.open('ln_pics', 1);
                rq.onupgradeneeded = function () {
                    var st = rq.result.createObjectStore('p', { keyPath: 'u' });
                    st.createIndex('t', 't');
                };
                rq.onsuccess = function () {
                    PIC.db = rq.result;
                    PIC.total = parseInt(localStorage.getItem('ln_pic_total'), 10) || 0;
                    try {
                        var k = PIC.db.transaction('p').objectStore('p').getAllKeys();
                        k.onsuccess = function () { (k.result || []).forEach(function (u) { PIC.keys[u] = 1; }); cb && cb(); PIC.pump(); };
                        k.onerror = function () { cb && cb(); };
                    } catch (e) { cb && cb(); }
                };
                rq.onerror = function () { cb && cb(); };
            } catch (e) { cb && cb(); }
        },
        ok: function (url) { return url && /^https?:\/\/.*\/t\/p\/(w\d+|original)\//.test(url); },
        src: function (url) { if (url && PIC.mem[url]) { PIC.memT[url] = Date.now(); return PIC.mem[url]; } return url; },
        // pictures read back from storage stay in memory only while they are in use: at most ~300, those not
        // used for a minute go first (endless rows would otherwise keep every picture ever shown)
        // back: picture copy -> its web address. A copy freed while a picture still points at it (a poster drawn
        // later from data-src, Back to a row after a long time) breaks; the picture then loads from the web.
        memT: {}, memN: 0, back: {},
        fix: function (img) {
            var s = img && img.getAttribute('src'), u = s && PIC.back[s];
            if (!u || img.n_picFix) return;
            img.n_picFix = true; img.n_picJust = true;
            img.src = u;
        },
        memTrim: function () {
            if (PIC.memN <= 350) return;
            var now = Date.now(), ks = Object.keys(PIC.mem).filter(function (u) { return now - (PIC.memT[u] || 0) > 60000; });
            ks.sort(function (a, b) { return (PIC.memT[a] || 0) - (PIC.memT[b] || 0); });
            ks.slice(0, PIC.memN - 250).forEach(function (u) {
                try { URL.revokeObjectURL(PIC.mem[u]); } catch (e) {}
                delete PIC.mem[u]; delete PIC.memT[u]; PIC.memN--;
            });
        },
        // read stored pictures into memory before a row is drawn; cb runs when done or after `wait` ms
        warm: function (urls, cb, wait) {
            var need = (urls || []).filter(function (u) { return u && PIC.keys[u] && !PIC.mem[u]; }), done = false;
            function fin() { if (!done) { done = true; cb && cb(); } }
            if (!PIC.db || !need.length) return fin();
            setTimeout(fin, wait || 150);
            try {
                var st = PIC.db.transaction('p').objectStore('p');
                need.forEach(function (u) {
                    var g = st.get(u);
                    g.onsuccess = function () { if (g.result && g.result.b && !PIC.mem[u]) { PIC.mem[u] = URL.createObjectURL(g.result.b); PIC.back[PIC.mem[u]] = u; PIC.memT[u] = Date.now(); PIC.memN++; } };
                });
                st.transaction.oncomplete = function () { fin(); PIC.memTrim(); };
                st.transaction.onerror = fin;
            } catch (e) { fin(); }
        },
        get: function (url, cb) {
            if (!url) return cb(url);
            if (PIC.mem[url]) { PIC.memT[url] = Date.now(); return cb(PIC.mem[url]); }
            if (PIC.keys[url] && PIC.db) return PIC.warm([url], function () { cb(PIC.mem[url] || url); }, 400);
            cb(url);
            PIC.keep(url);
        },
        // fetch and store a picture in the background (also how pictures are loaded ahead)
        keep: function (url) {
            if (!PIC.db || !PIC.ok(url) || PIC.keys[url] || PIC.q.indexOf(url) >= 0) return;
            PIC.q.push(url);
            if (PIC.q.length > 200) { PIC.q.pop(); return; }
            PIC.pump();
        },
        pump: function () {
            if (!PIC.db || PIC.busy >= 2 || !PIC.q.length) return;
            // start-up and the first trailer come first: background fetching waits ~20 s after Lampa starts
            var wait = PIC.t0 + 20000 - Date.now();
            if (wait > 0) { clearTimeout(PIC.later); PIC.later = setTimeout(PIC.pump, wait); return; }
            // never while a video is starting or the remote is moving fast
            if (typeof NAPP !== 'undefined' && (NAPP.busyUntil || 0) > Date.now()) { clearTimeout(PIC.later); PIC.later = setTimeout(PIC.pump, 800); return; }
            var url = PIC.q.shift();
            if (PIC.keys[url]) return PIC.pump();
            PIC.busy++;
            var x = new XMLHttpRequest(), fin = false;
            function next() { if (fin) return; fin = true; PIC.busy--; setTimeout(PIC.pump, 30); }
            try {
                x.open('GET', url, true);
                x.responseType = 'blob';
                x.timeout = 20000;
                x.onload = function () {
                    var b = x.response;
                    if (x.status !== 200 || !b || !b.size || !/image/.test(b.type || 'image')) return next();
                    try {
                        var tx = PIC.db.transaction('p', 'readwrite');
                        tx.objectStore('p').put({ u: url, b: b, t: Date.now(), s: b.size });
                        tx.oncomplete = function () {
                            PIC.keys[url] = 1;
                            PIC.total += b.size;
                            try { localStorage.setItem('ln_pic_total', String(PIC.total)); } catch (e) {}
                            if (PIC.total > PIC.LIMIT) PIC.trim();
                            next();
                        };
                        tx.onerror = tx.onabort = next;
                    } catch (e) { next(); }
                };
                x.onerror = x.ontimeout = x.onabort = next;
                x.send();
            } catch (e) { next(); }
        },
        trim: function () {
            if (PIC.trimming) return;
            PIC.trimming = true;
            try {
                var tx = PIC.db.transaction('p', 'readwrite'), goal = PIC.LIMIT * 0.85;
                var cur = tx.objectStore('p').index('t').openCursor();
                cur.onsuccess = function () {
                    var c = cur.result;
                    if (!c || PIC.total <= goal) return;
                    PIC.total -= (c.value.s || 0);
                    delete PIC.keys[c.value.u];
                    if (PIC.mem[c.value.u]) { try { URL.revokeObjectURL(PIC.mem[c.value.u]); } catch (e) {} delete PIC.mem[c.value.u]; PIC.memN--; }
                    c['delete']();
                    c['continue']();
                };
                tx.oncomplete = tx.onerror = function () {
                    PIC.trimming = false;
                    try { localStorage.setItem('ln_pic_total', String(Math.max(0, PIC.total))); } catch (e) {}
                };
            } catch (e) { PIC.trimming = false; }
        },
        // how much is stored (for Settings → About)
        info: function () { return PIC.ON ? Object.keys(PIC.keys).length + ' / ' + Math.round(PIC.total / 1048576) + ' MB' : L('выключено', 'off'); },
        clear: function () {
            try { if (PIC.db) PIC.db.transaction('p', 'readwrite').objectStore('p').clear(); } catch (e) {}
            PIC.keys = {}; PIC.total = 0;
            try { localStorage.setItem('ln_pic_total', '0'); } catch (e) {}
        }
    };
