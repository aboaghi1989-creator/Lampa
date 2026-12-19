    function stopTile() {
        clearTimeout(NAPP.tileTimer);
        if (NAPP.tilePlayer) { stopPlayer(NAPP.tilePlayer, NAPP.tileEl); NAPP.tilePlayer = null; }
        if (PV.owner && PV.owner === NAPP.tileEl) PV.stop(true);
        NAPP.tileEl = null;
    }

    // TMDB's pictures are progressive JPEGs: while one is still arriving the TV draws a coarse, blurry copy first
    // (Tony, 13 Dec: "posters blurry for less than a second"). A card picture stays hidden until it has fully arrived;
    // the dark card shows meanwhile. One already in memory shows at once.
    // A picture that has fully arrived once (this session) is not held: measured on the Chromecast (14 Dec), when
    // Series opened 5 of 7 'late' posters had arrived already but stayed hidden until the busy page got round to
    // their load event.
    var PIC_OK = {};
    function holdPic(img) {
        var src = img && img.getAttribute('src');
        if (!src) return;
        if (PIC_OK[src] || (img.complete && img.naturalWidth)) { PIC_OK[src] = 1; return; }
        img.classList.add('n-ld');
        img.addEventListener('load', function () { PIC_OK[src] = 1; img.classList.remove('n-ld'); });
    }
    function holdPics(el) {
        var a = el.querySelectorAll('.n-tile__bd,.n-tile__po');
        for (var i = 0; i < a.length; i++) holdPic(a[i]);
    }

    // The sharp wide picture and the title logo of the titles next to the focus are fetched and unpacked ahead, so a
    // tile that gets the focus shows them at once: no small copy first, and no written title that the logo replaces a
    // moment later (Tony, 13 Dec: "we don't need two titles"). The text-free picture when one exists.
    var SHARP = { ok: {}, busy: {}, keys: [], art: {} };
    function artNow(d) {
        var k = d && artKey(d), a = k && (SHARP.art[k] || artMem()[k]);
        return a && (!a.t || Date.now() - a.t < 7 * 86400000) ? a : null;
    }
    function sharpOf(d) {
        var a = artNow(d);
        return a && a.c ? a.c.replace('/w1280/', '/w780/') : backdrop(d, 'w780');
    }
    function warmPic(u) {
        if (!u || SHARP.ok[u] || SHARP.busy[u]) return;
        SHARP.busy[u] = 1;
        PIC.get(u, function (x) {
            var im = new Image();
            im.onload = function () {
                var t0 = window.performance.now();
                afterImageDecode(im, function () {
                    speedAdd(window.performance.now() - t0);
                    delete SHARP.busy[u];
                    SHARP.ok[u] = im; SHARP.keys.push(u);
                    // a few unpacked pictures only (2 GB TVs)
                    if (SHARP.keys.length > 16) delete SHARP.ok[SHARP.keys.shift()];
                });
            };
            im.onerror = function () { delete SHARP.busy[u]; };
            im.src = x;
        });
    }
    function sharpWarm(d) {
        if (!d) return;
        artFor(d, function (logo, clean) {
            SHARP.art[artKey(d)] = { l: logo || '', c: clean || '' };
            warmPic(clean ? clean.replace('/w1280/', '/w780/') : backdrop(d, 'w780'));
            if (logo && bool(field('ln_logo'))) warmPic(logo);
        });
    }
    // the logo in place of the written title, from the unpacked copy: shown in the same frame
    function logoNow(box, d, url) {
        var img = new Image();
        img.alt = titleOf(d);
        img.src = SHARP.ok[url].src;
        box.innerHTML = '';
        box.appendChild(img);
        box.classList.add('has-logo');
        box.classList.remove('n-wait');
    }
    function sharpAround(el) {
        var track = el && el.parentNode, row = el && el.closest('.n-row');
        if (!track || !track.children) return;
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        [i + 1, i + 2, i - 1].forEach(function (k) { if (items[k] && items[k].n_data) sharpWarm(items[k].n_data); });
        // where Up and Down land: the other row's remembered title, else its first
        [row && row.previousElementSibling, row && row.nextElementSibling].forEach(function (r) {
            if (!r || !r.classList || !r.classList.contains('n-row')) return;
            var t = r.querySelector('.n-row__track'), it = r.n_last && t && t.contains(r.n_last) ? r.n_last : t && t.firstElementChild;
            while (it && it.parentNode !== t) it = it.parentNode;
            if (it && it.n_data) sharpWarm(it.n_data);
        });
    }

    // How fast this TV unpacks a picture. The fetch-ahead above made moving along a row slower on the TCL (measured
    // 15-18 Dec: 15x Right, 1 frame in 20 slower than 77 ms with it, 53 ms without; the Chromecast is fine). Unpacking
    // one wide picture took the TCL 122 ms (middle of 40), the Chromecast 36 ms. The TV times its own first 12, keeps the
    // middle one for 7 days, then times again. Over 80 ms counts as slow: a slow TV fetches ahead only the tile on the
    // right, and only once the remote has rested; a fast one (the Chromecast) keeps everything as before.
    var SPEED = { dec: [], ms: 0, n: 0 };
    try { (function (s) { if (s && s.ms > 0 && Date.now() - s.t < 7 * 86400000) { SPEED.ms = s.ms; SPEED.n = s.n || 0; } })(JSON.parse(localStorage.getItem('ln_unpack') || 'null')); } catch (e) {}
    var SLOW_MS = 80;
    function slowTv() { return SPEED.ms > SLOW_MS; }
    function speedAdd(ms) {
        if (SPEED.ms) return;
        SPEED.dec.push(Math.round(ms));
        if (SPEED.dec.length < 12) return;
        var a = SPEED.dec.slice().sort(function (x, y) { return x - y; });
        SPEED.ms = a[Math.floor(a.length / 2)]; SPEED.n = a.length;
        try { localStorage.setItem('ln_unpack', JSON.stringify({ ms: SPEED.ms, n: SPEED.n, t: Date.now() })); } catch (e) {}
    }
    function sharpNext(el) {
        var track = el && el.parentNode;
        if (!track || !track.children) return;
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        if (items[i + 1] && items[i + 1].n_data) sharpWarm(items[i + 1].n_data);
    }

    function startTile(el, d) {
        stopTile();
        NAPP.tileEl = el;
        var t0 = Date.now();
        // rows load small pictures; the focused tile gets a sharp one almost at once
        var bd = el.querySelector('.n-tile__bd');
        // the title: its logo at once when it was fetched ahead; while it is still coming the written title waits
        // (it shows only when the title has no logo, or the logo is slow)
        var name = el.querySelector('.n-tile__name');
        if (name && !name.n_logo && bool(field('ln_logo'))) {
            var an = artNow(d);
            clearTimeout(name.n_waitT);
            if (an && an.l && SHARP.ok[an.l]) { name.n_logo = true; logoNow(name, d, an.l); }
            else if (!(an && !an.l)) {
                name.classList.add('n-wait');
                name.n_waitT = setTimeout(function () { name.classList.remove('n-wait'); }, 1500);
            }
        }
        var su = bd && !bd.n_sharp && sharpOf(d);
        if (su && SHARP.ok[su] && bd.getAttribute('src') !== su) {
            // fetched ahead: sharp from the first frame
            bd.n_sharp = true; bd.classList.remove('n-ld');
            if (su !== backdrop(d, 'w780')) { bd.n_clean = true; bd.n_want = su; }
            bd.src = su;
        }
        clearTimeout(NAPP.sharpTimer);
        if (bd && !bd.n_sharp) NAPP.sharpTimer = setTimeout(function () {
            if (NAPP.focusEl !== el || bd.n_sharp) return;
            bd.n_sharp = true;
            var want = backdrop(d, 'w780');
            if (!want || bd.getAttribute('src') === want) return;
            PIC.get(want, function (u) {
                var pre = new Image();
                pre.onload = function () {
                    afterImageDecode(pre, function () { if (!bd.n_clean && NAPP.focusEl === el) bd.src = u; });
                };
                pre.src = u;
            });
        }, 120);
        // a short pause: while the remote is moving fast nothing heavy runs
        NAPP.tileTimer = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            // then the text-free picture and the logo
            if (name && !name.n_logo) { name.n_logo = true; putLogo(name, d); }
            if (bd && !bd.n_clean) cleanArt(bd, d, 'w780');
            prefetchAround(el);
            if (!slowTv()) sharpAround(el);
            else { clearTimeout(NAPP.warmT); NAPP.warmT = setTimeout(function () { if (NAPP.focusEl === el) sharpNext(el); }, 450); }
            artFor(d, function (logo, clean, big) { PIC.keep(big); });
            if (!bool(field('ln_expand_trailer'))) return;
            // inside a details page its own trailer plays; a second video at once crashes some TVs (TCL)
            if (NAPP.over && NAPP.over.contains(el)) return;
            trailerFor(d, function (v) {
                if (!v || NAPP.focusEl !== el) return;
                var media = el.querySelector('.n-rank__box') || el.querySelector('.n-tile__media') || el;
                if (PV.usable()) {
                    PV.play(media, el, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'tile', loop: false }, function () { prepareNext(el); });
                    return;
                }
                var holder = tilePart(el, 'n-tile__vid');
                if (!holder) return;
                NAPP.tilePlayer = playIn(holder, v, el, function (on) { el.classList.toggle('is-play', on); });
                NAPP.tilePlayer.waitFrame = true;
                NAPP.tilePlayer.loop = false;
            });
        }, 250);
    }

    // A second video needs a second hardware decoder. The TCL has one to give: its firmware then ends the whole app
    // ("Decoder is absent, kill current process") or Lampa freezes, ~40 s after a tile was left alone. So this is
    // only for TVs with more than 2 GB, even if the setting was once switched on.
    function bigTv() { return (navigator.deviceMemory || 2) > 2; }
    function nextOk() { return bigTv() && bool(field('ln_tr_next')); }

    // the tile on the right: its trailer waits, loaded and paused, in the second player
    function prepareNext(el) {
        if (!nextOk()) return;
        var nx = el.nextElementSibling;
        while (nx && !nx.n_data) nx = nx.nextElementSibling;
        if (!nx) return;
        trailerFor(nx.n_data, function (v) { if (v && NAPP.focusEl === el) PV.prepare(v); });
    }

    /* ── logos (title artwork) ── */

    function logoFor(d, cb) {
        if (!bool(field('ln_logo'))) return;
        artFor(d, function (logo) { if (logo) cb(logo); });
    }

    // swap a picture for the clean one (no title written on it); size: a smaller picture for tiles
    function cleanArt(img, d, size) {
        if (!img) return;
        artFor(d, function (logo, clean, big) {
            var want = size ? (clean ? clean.replace('/w1280/', '/' + size + '/') : backdrop(d, size)) : (big || clean);
            if (!want || img.getAttribute('src') === want || img.n_want === want) return;
            img.n_want = want;
            PIC.get(want, function (u) {
                var pre = new Image();
                pre.onload = function () {
                    afterImageDecode(pre, function () {
                        if (img.n_want === want) { img.n_clean = true; img.src = u; }
                    });
                };
                pre.src = u;
            });
        });
    }

    function putLogo(box, d, check) {
        // the written title waits only while a logo may still come
        function text() { clearTimeout(box.n_waitT); box.classList.remove('n-wait'); }
        if (!bool(field('ln_logo'))) return text();
        artFor(d, function (url) {
            if (!url) return text();
            var img = new Image();
            img.onload = function () {
                if (check && !check()) return text();
                box.innerHTML = '';
                box.appendChild(img);
                box.classList.add('has-logo');
                text();
            };
            img.onerror = text;
            img.alt = titleOf(d);
            PIC.get(url, function (u) { img.src = u; });
        });
    }

    /* ── badges, Netflix style ── */

    function shortDate(t) {
        try { return new Date(t).toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    // a series with a new season or episode in the last 14 days (known once its details were fetched)
    function airBadge(full) {
        try {
            var l = full.last_episode_to_air, day = 86400000;
            if (!l || !l.air_date || !(l.season_number > 0)) return null;
            var ago = Date.now() - Date.parse(l.air_date);
            if (!(ago >= -day) || ago > 14 * day) return null;
            var sea = (full.seasons || []).filter(function (s) { return s.season_number === l.season_number; })[0];
            var sAgo = sea && sea.air_date ? Date.now() - Date.parse(sea.air_date) : Infinity;
            if (l.season_number > 1 && sAgo <= 14 * day) return ['new', L('Новый сезон', 'New season')];
            return ['new', L('Новая серия', 'New episode')];
        } catch (e) { return null; }
    }

    function badges(d) {
        var out = [];
        if (d.n_air) out.push(d.n_air);
        var rel = cardRelease(d);
        if (rel && rel > Date.now()) out.push(['soon', L('Выходит ', 'Coming ') + shortDate(rel)]);
        else if (!d.n_air && rel && Date.now() - rel < 14 * 86400000) out.push(['new', L('Недавно добавлено', 'Recently added')]);
        var r = TOP.info(d);
        if (r) out.push(['top', L('№', '#') + r.rank + ' ' + (isTv(d) ? L('в сериалах', 'in TV Shows') : L('в фильмах', 'in Movies'))]);
        var wk = TOP.weeks(d);
        if (wk >= 2) out.push(['wk', wk + ' ' + L('нед. в Топ-10', 'weeks in Top 10')]);
        return out;
    }

    function badgesHtml(d, max) {
        return badges(d).slice(0, max || 2).map(function (b) {
            return '<span class="n-bdg n-bdg--' + b[0] + '">' + (b[0] === 'new' || b[0] === 'top' || b[0] === 'wk' ? '<i>N</i>' : '') + esc(b[1]) + '</span>';
        }).join('');
    }

    /* ── where a coming title comes out: in cinemas, or on which streaming service ── */

    var WHERE = { mem: null, prov: null, wait: {}, pwait: null };
    function whereStore() {
        if (!WHERE.mem) { try { WHERE.mem = JSON.parse(localStorage.getItem('ln_where2') || '{}') || {}; } catch (e) { WHERE.mem = {}; } }
        return WHERE.mem;
    }
    function whereSave() {
        clearTimeout(WHERE.st);
        WHERE.st = setTimeout(function () {
            var m = whereStore(), out = {};
            Object.keys(m).sort(function (a, b) { return m[b].t - m[a].t; }).slice(0, 300).forEach(function (k) { out[k] = m[k]; });
            WHERE.mem = out;
            try { localStorage.setItem('ln_where2', JSON.stringify(out)); } catch (e) {}
        }, 1500);
    }
    // one name for every spelling of a service ("Amazon Prime Video", "Prime Video"...)
    function provKey(name) {
        var n = String(name || '').toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9\u0430-\u044f]/g, '');
        var map = [['netflix', 'netflix'], ['amazonprime', 'prime'], ['primevideo', 'prime'], ['amazon', 'prime'], ['appletv', 'appletv'], ['apple', 'appletv'], ['disney', 'disney'],
            ['hbomax', 'max'], ['hbo', 'max'], ['max', 'max'], ['paramount', 'paramount'], ['peacock', 'peacock'], ['hulu', 'hulu'], ['skyshowtime', 'skyshowtime'],
            ['kinopoisk', 'kinopoisk'], ['\u043a\u0438\u043d\u043e\u043f\u043e\u0438\u0441\u043a', 'kinopoisk'], ['okko', 'okko'], ['wink', 'wink'], ['start', 'start'], ['premier', 'premier'],
            ['kion', 'kion'], ['ivi', 'ivi'], ['more', 'more'], ['crunchyroll', 'crunchyroll'], ['mubi', 'mubi'], ['nowtv', 'now'], ['now', 'now'], ['sky', 'sky']];
        for (var i = 0; i < map.length; i++) if (n.indexOf(map[i][0]) === 0) return map[i][1];
        return '';
    }
    // the services TMDB knows, with their square app icons (kept for two weeks)
    function provList(cb) {
        if (WHERE.prov) return cb(WHERE.prov);
        if (WHERE.pwait) { WHERE.pwait.push(cb); return; }
        try {
            var c = JSON.parse(localStorage.getItem('ln_prov') || 'null');
            if (c && c.l && Date.now() - c.t < 14 * 86400000) { WHERE.prov = c.l; return cb(c.l); }
        } catch (e) {}
        WHERE.pwait = [cb];
        var out = {}, left = 3;
        function add(j) {
            ((j && j.results) || []).forEach(function (p) {
                var k = provKey(p.provider_name), raw = String(p.provider_name || '').toLowerCase();
                // the service's own app, not a channel inside Amazon / Apple / Roku, nor the "with ads" plan
                if (!k || !p.logo_path || /channel|with ads|kids/.test(raw)) return;
                var pr = function (x) { return (k === 'prime' && x.indexOf('prime') < 0 ? 100 : 0) + x.length; };
                if (!out[k] || pr(raw) < pr(out[k].n.toLowerCase())) out[k] = { n: p.provider_name, l: p.logo_path };
            });
            if (--left) return;
            WHERE.prov = out;
            if (Object.keys(out).length) { try { localStorage.setItem('ln_prov', JSON.stringify({ t: Date.now(), l: out })); } catch (e) {} }
            var w = WHERE.pwait; WHERE.pwait = null;
            w.forEach(function (f) { try { f(out); } catch (e) {} });
        }
        tmdb('watch/providers/movie?watch_region=US', add);
        tmdb('watch/providers/tv?watch_region=US', add);
        tmdb('watch/providers/tv?watch_region=RU', add);
    }
    function provFrom(j, prov) {
        var r = (j && j['watch/providers'] && j['watch/providers'].results) || {}, w = null;
        ['RU', 'IE', 'GB', 'US'].some(function (c) {
            var f = r[c] && r[c].flatrate;
            if (f && f[0]) { var k = provKey(f[0].provider_name); w = { k: 'stream', n: f[0].provider_name, l: k && prov[k] ? prov[k].l : f[0].logo_path }; }
            return !!w;
        });
        return w;
    }
    // cb({k:'cinema'}) or cb({k:'stream', n:name, l:logo path, wm:true for a wordmark}) or cb(null); kept 3 days
    function whereFor(d, cb) {
        var id = (isTv(d) ? 'tv' : 'movie') + d.id, st = whereStore(), c = st[id];
        if (c && Date.now() - c.t < 3 * 86400000) return cb(c.w);
        if (WHERE.wait[id]) { WHERE.wait[id].push(cb); return; }
        WHERE.wait[id] = [cb];
        function done(w, keep) {
            if (keep !== false) { st[id] = { t: Date.now(), w: w }; whereSave(); }
            var l = WHERE.wait[id]; delete WHERE.wait[id];
            l.forEach(function (f) { try { f(w); } catch (e) {} });
        }
        provList(function (prov) {
            function byName(name) { var k = provKey(name); return k && prov[k] ? { k: 'stream', n: prov[k].n, l: prov[k].l } : null; }
            if (isTv(d)) {
                tmdb('tv/' + d.id + '?append_to_response=watch/providers', function (j) {
                    if (!j) return done(null, false);
                    var w = null;
                    (j.networks || []).some(function (nw) {
                        w = byName(nw.name);
                        if (!w && nw.logo_path) w = { k: 'stream', n: nw.name, l: nw.logo_path, wm: true };
                        return !!w;
                    });
                    done(w || provFrom(j, prov));
                });
                return;
            }
            tmdb('movie/' + d.id + '?append_to_response=release_dates,watch/providers', function (j) {
                if (!j) return done(null, false);
                var since = Date.now() - 45 * 86400000, tc = 0, tl = 0, ts = 0, stream = null;
                ((j.release_dates && j.release_dates.results) || []).forEach(function (r) {
                    (r.release_dates || []).forEach(function (x) {
                        var t = new Date(x.release_date).getTime();
                        if (!(t > since)) return;
                        if (x.type === 3 && (!tc || t < tc)) tc = t;
                        if (x.type === 2 && (!tl || t < tl)) tl = t;
                        if ((x.type === 4 || x.type === 6) && x.note) {
                            var b = byName(x.note);
                            if (b && (!ts || t < ts)) { ts = t; stream = b; stream.t = t; }
                        }
                    });
                });
                // a streaming premiere (or one within ~6 weeks of a short cinema run) shows the service
                var w = stream && (!tc || ts - tc < 45 * 86400000) ? stream : tc ? { k: 'cinema' } : (provFrom(j, prov) || (tl ? { k: 'cinema' } : null));
                done(w);
            });
        });
    }
    function whereIcon(w, size) {
        if (!w) return '';
        if (w.k === 'cinema') return ICONS.cinema;
        return '<img class="' + (w.wm ? 'n-wm' : 'n-wl') + '" src="' + esc(imgUrl(size || 'w92', w.l)) + '" alt="">';
    }
    function whereText(w, rel) {
        var day = shortDate(rel);
        if (w.k === 'cinema') return L('\u0412 \u043a\u0438\u043d\u043e ', 'In cinemas ') + day;
        var name = String(w.n || '').replace(/ (Premium|Standard)$/i, '').replace(/ Plus$/i, '+').replace(/^Amazon Prime Video$/i, 'Prime Video');
        return (w.wm ? '' : name + ' \u00b7 ') + L('\u0432\u044b\u0445\u043e\u0434\u0438\u0442 ', 'coming ') + day;
    }
    // put the cinema icon / service logo on everything in el that says "coming"
    function applyWhere(el, d) {
        var rel = cardRelease(d);
        if (!el || !d || !rel || rel <= Date.now()) return;
        whereFor(d, function (w) {
            if (!w || (el.n_data && el.n_data !== d)) return;
            $(el).find('.n-bdg--soon').each(function () { this.innerHTML = whereIcon(w) + '<span>' + esc(whereText(w, rel)) + '</span>'; this.classList.add('n-bdg--where'); });
            $(el).find('.n-strip--soon').each(function () { this.innerHTML = whereIcon(w) + esc(L('\u0421\u043a\u043e\u0440\u043e', 'Coming')); });
            $(el).find('.n-news__chip').each(function () { this.innerHTML = whereIcon(w, 'w154'); this.className = 'n-news__chip is-' + (w.k === 'cinema' ? 'cinema' : w.wm ? 'wm' : 'app'); });
            $(el).find('.n-news__where').each(function () { this.innerHTML = '<span class="n-bdg n-bdg--where">' + whereIcon(w) + '<span>' + esc(whereText(w, rel)) + '</span></span>'; });
        });
    }

    /* ── tiles and rows ── */

    // Lighter cards (13 Dec): a card is drawn with fewer elements. The badge box is there only when the card has badges,
    // the old fallback player's holder only when that player is used, and the shade is drawn by the frame (app.css).
    function bdgsBox(d) {
        var h = badgesHtml(d, 1);
        return h ? '<div class="n-tile__bdgs">' + h + '</div>' : '';
    }
    function tilePart(el, cls) {
        var media = el.querySelector('.n-tile__media'), part = media && media.querySelector('.' + cls);
        if (part || !media) return part;
        part = document.createElement('div');
        part.className = cls;
        var name = media.querySelector('.n-tile__name');
        if (cls === 'n-tile__vid') media.insertBefore(part, name);
        else media.insertBefore(part, name ? name.nextSibling : null);
        return part;
    }

    function tileHtml(d, opt) {
        opt = opt || {};
        var top = TOP.info(d);
        var b = badges(d)[0];
        return '<div class="n-tile__media' + (b && (b[0] === 'new' || b[0] === 'soon') ? ' has-strip' : '') + '">' +
            '<img class="n-tile__bd" src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" data-src="' + esc(poster(d)) + '" alt="">' : '') +
            '<div class="n-tile__name" data-kind="' + esc(isTv(d) ? L('СЕРИАЛ', 'SERIES') : L('ФИЛЬМ', 'FILM')) + '">' + esc(titleOf(d)) + '</div>' +
            bdgsBox(d) +
            (b ? '<div class="n-strip n-strip--' + b[0] + '">' + esc(b[0] === 'top' ? L('Топ-10', 'Top 10') : b[0] === 'wk' ? L('Топ-10', 'Top 10') : b[0] === 'soon' ? L('Скоро', 'Coming') : L('Новинка', 'New')) + '</div>' : '') +
            (top && (!b || b[0] !== 'top') ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') +
            (inList(d) ? '<div class="n-tick">' + ICONS.check + '</div>' : '') +
            (opt.progress ? '<div class="n-prog"><i style="width:' + opt.progress + '%"></i></div>' : '') +
            '</div>';
    }

    // Keep a failed backdrop from leaving a focused wide card as a black rectangle.
    // The poster is already part of the card markup; use it as the single fallback.
    function wireCardImageFallback(el, d) {
        var bd = el.querySelector('.n-tile__bd');
        var po = el.querySelector('.n-tile__po');
        if (!bd || !po) return;
        var fallback = poster(d); // the web address: a stored copy may be freed by the time it is needed
        if (!fallback || bd.getAttribute('src') === fallback) return;
        bd.onerror = function () {
            if (bd.n_picJust) { bd.n_picJust = false; return; } // a freed copy: PIC.fix reloads the same picture
            if (bd.n_fallback) return;
            bd.n_fallback = true;
            bd.onerror = null;
            bd.src = fallback;
        };
    }

    function makeTile(d, opt) {
        var el = document.createElement('div');
        el.className = 'n-tile n-f';
        el.innerHTML = tileHtml(d, opt);
        wireCardImageFallback(el, d);
        holdPics(el);
        el.n_data = d;
        el.n_opt = opt;
        applyWhere(el, d);
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    // a tall poster (search, More like this): Top 10 corner, red label, tick when it is in My list
    function makePoster(d) {
        var el = document.createElement('div'), top = TOP.info(d), lab = '';
        el.className = 'n-pt n-f';
        badges(d).forEach(function (b) { if (!lab && (b[0] === 'new' || b[0] === 'soon')) lab = '<div class="n-pt__lab n-pt__lab--' + b[0] + '">' + esc(b[1]) + '</div>'; });
        var src = poster(d);
        el.innerHTML = '<div class="n-pt__in">' + (src ? '<img src="' + esc(PIC.src(src)) + '" alt="">' : '<img src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt=""><span class="n-pt__name">' + esc(titleOf(d)) + '</span>') +
            (top ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') + (inList(d) ? '<div class="n-tick">' + ICONS.check + '</div>' : '') + lab + '</div>';
        el.n_data = d;
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function makeRank(d, rank) {
        var el = document.createElement('div');
        el.className = 'n-rank n-f' + (String(rank).length > 1 ? ' n-rank--2' : '');
        el.innerHTML = '<span class="n-rank__num">' + rank + '</span>' +
            '<div class="n-rank__box"><div class="n-tile__media">' +
            '<img class="n-tile__bd" src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" src="' + esc(PIC.src(poster(d))) + '" alt="">' : '') +
            '<div class="n-tile__name" data-kind="' + esc(isTv(d) ? L('СЕРИАЛ', 'SERIES') : L('ФИЛЬМ', 'FILM')) + '">' + esc(titleOf(d)) + '</div>' + bdgsBox(d) +
            badges(d).filter(function (b) { return b[0] === 'new' || b[0] === 'soon'; }).slice(0, 1).map(function (b) { return '<div class="n-strip n-strip--' + b[0] + '">' + esc(b[0] === 'soon' ? L('Скоро', 'Coming') : L('Новинка', 'New')) + '</div>'; }).join('') + '</div></div>';
        wireCardImageFallback(el, d);
        holdPics(el);
        el.n_data = d;
        applyWhere(el, d);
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
                var draw = function () { info.innerHTML = '<div class="n-meta">' + metaHtml(d) + (d.n_len || []).join('') + '</div><p>' + esc(d.overview || '') + '</p>'; };
                draw();
                // Netflix's line also has seasons or running time and the age box: fetched once the title is
                // held a moment (not while the remote runs along the row); the details page reuses this answer
                clearTimeout(NAPP.lenTimer);
                if (!d.n_len && d.id) NAPP.lenTimer = setTimeout(function () {
                    if (info.n_data !== d) return;
                    tmdb(fullUrl(d), function (j) {
                        if (!j) return;
                        if (j.overview && !d.overview) d.overview = j.overview;
                        if (!d.genre_ids && j.genres) d.genre_ids = j.genres.map(function (g) { return g.id; });
                        d.n_len = lengthBits(j, isTv(d));
                        if (isTv(d) && (d.n_air = airBadge(j))) { var bb = tilePart(el, 'n-tile__bdgs'); if (bb) bb.innerHTML = badgesHtml(d, 1); }
                        if (info.n_data === d) draw();
                        kpWords(j, d, function () { if (info.n_data === d) draw(); });
                    });
                }, d.overview ? 600 : 50);
            }
        }
        startTile(el, d);
    }

    // saved lists (Continue watching, My list) keep a title in the language it was saved in: such a tile
    // asks TMDB in the language now chosen and takes its title and description from there
    function relang(track) {
        var c = LANG.code(), cy = /[\u0400-\u04ff]/;
        if (c !== 'ru' && c !== 'en') return;
        Array.prototype.forEach.call(track.children, function (el) {
            var d = el.n_data, t = d && titleOf(d);
            if (!t || !d.id || cy.test(t) === (c === 'ru')) return;
            tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id, function (j) {
                var nt = titleOf(j);
                if (!nt || nt === t || el.n_data !== d) return;
                // a copy: Lampa's own saved card stays as it is
                var n2 = Object.assign({}, d);
                if (d.name && !d.title) n2.name = nt; else n2.title = nt;
                if (j.overview) n2.overview = j.overview;
                el.n_data = n2;
                var n = el.querySelector('.n-tile__name, .n-pt__name');
                if (n) n.textContent = nt;
            });
        });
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
        setTimeout(nearPosters, 60);
        relang(track);
        // keep this row's pictures on the TV (and so load the posters ahead)
        setTimeout(function () { items.forEach(function (d) { if (d) { PIC.keep(backdrop(d, 'w300')); PIC.keep(poster(d)); } }); }, 1500);
        return sec;
    }

    // a row whose items load later
    // Coming soon: films coming to cinemas, films premiering on streaming services, and new series
    function comingList(cb) {
        var parts = [
            ['movie/upcoming', 'movie', 20],
            ['discover/movie?sort_by=popularity.desc&with_release_type=4|6&release_date.gte=' + isoDay(1) + '&release_date.lte=' + isoDay(90), 'movie', 8],
            ['discover/tv?sort_by=popularity.desc&first_air_date.gte=' + isoDay(1) + '&first_air_date.lte=' + isoDay(90), 'tv', 8]
        ];
        var got = [], left = parts.length;
        function part() {
            if (--left) return;
            var seen = {}, now = Date.now();
            var out = got.filter(function (r) {
                var k = r.media_type + r.id, t = cardRelease(r);
                if (seen[k]) return false;
                seen[k] = 1;
                return t && t > now - 86400000;
            });
            out.sort(function (a, b) { return cardRelease(a) - cardRelease(b); });
            cb({ results: out.slice(0, 20) });
        }
        parts.forEach(function (p, pi) {
            tmdb(p[0], function (j) {
                var list = ((j && j.results) || []).filter(function (r) { return r && r.backdrop_path; }).slice(0, p[2]);
                list.forEach(function (r) { r.media_type = p[1]; });
                if (pi !== 1) { got = got.concat(list); return part(); }
                // films coming to a streaming service: keep those whose premiere there is still ahead, on that date
                var n = list.length;
                if (!n) return part();
                list.forEach(function (r) {
                    whereFor(r, function (w) {
                        if (w && w.k === 'stream' && w.t > Date.now()) { r.ln_rel = w.t; got.push(r); }
                        if (!--n) part();
                    });
                });
            });
        });
    }

    // Category tabs create many rows at once. Letting every request complete and build its DOM
    // in the same frame can stall the WebView while hundreds of image elements are inserted.
    // Keep a small number of row data requests in flight and paint ready rows in document order,
    // one row per animation frame. Detached rows are dropped when the viewer changes screens.
    var ROW_LOAD = { q: [], busy: 0, limit: 4 };
    var ROW_PAINT = { q: [], raf: 0 };

    function pumpRowLoad() {
        while (ROW_LOAD.busy < ROW_LOAD.limit && ROW_LOAD.q.length) {
            var task = ROW_LOAD.q.shift();
            if (!task.holder.parentNode || !NAPP.view.contains(task.holder)) continue;
            ROW_LOAD.busy++;
            (function (t) {
                var settled = false, timer = setTimeout(finish, 15000);
                function finish() {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    ROW_LOAD.busy = Math.max(0, ROW_LOAD.busy - 1);
                    pumpRowLoad();
                }
                try {
                    t.load(function (data) {
                        if (settled) return;
                        finish();
                        if (t.holder.parentNode && NAPP.view.contains(t.holder)) t.done(data);
                    });
                } catch (e) { finish(); }
            })(task);
        }
    }

    function rowPaintOrder(a, b) {
        if (a.holder === b.holder) return 0;
        var pos = a.holder.compareDocumentPosition(b.holder);
        return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    }

    function pumpRowPaint() {
        ROW_PAINT.raf = 0;
        // the start-up splash is lifting: rows further down wait that moment, so it isn't held up behind them
        // (each new row is ~0.2 s of drawing on the Chromecast; splash told to go -> gone 0.2-0.5 s vs 0.9-1.4 s, 14 Dec)
        if (NAPP.rowHold) { ROW_PAINT.raf = setTimeout(pumpRowPaint, 60); return; }
        while (ROW_PAINT.q.length) {
            ROW_PAINT.q.sort(rowPaintOrder);
            var task = ROW_PAINT.q.shift();
            if (!task.holder.parentNode || !NAPP.view.contains(task.holder)) continue;
            task.draw();
            break;
        }
        if (ROW_PAINT.q.length && window.requestAnimationFrame) ROW_PAINT.raf = requestAnimationFrame(pumpRowPaint);
        else if (ROW_PAINT.q.length) setTimeout(pumpRowPaint, 16);
    }

    function queueRowPaint(holder, draw) {
        ROW_PAINT.q.push({ holder: holder, draw: draw });
        if (!ROW_PAINT.raf) {
            if (window.requestAnimationFrame) ROW_PAINT.raf = requestAnimationFrame(pumpRowPaint);
            else ROW_PAINT.raf = setTimeout(pumpRowPaint, 16);
        }
    }

    function lazyRow(parent, title, path, opt) {
        opt = opt || {};
        var holder = document.createElement('div');
        holder.className = 'n-hold';
        parent.appendChild(holder);
        // a row of a list with more pages goes on to the right (catalogue, seg_cat); Top 10 and own lists do not
        var paged = catOn() && !opt.rank && !opt.load;
        var fetch = opt.pager || function (page, f) { tmdb(page > 1 ? path + (path.indexOf('?') >= 0 ? '&' : '?') + 'page=' + page : path, f); };
        function clean(j) {
            var res = ((j && j.results) || []).filter(function (r) { return r && r.id && r.backdrop_path && r.media_type !== 'person'; });
            if (opt.tv) res.forEach(function (r) { if (!r.name && r.title) r.name = r.title; if (!r.media_type) r.media_type = 'tv'; });
            if (opt.filter) res = res.filter(opt.filter);
            return res;
        }
        var scroll = parent;
        function gone() { if (holder.parentNode) holder.parentNode.removeChild(holder); catAfter(scroll); }
        ROW_LOAD.q.push({ holder: holder, load: function (f) { (opt.load || function (done) { fetch(1, done); })(f); }, done: function (j) {
            if (!holder.parentNode || (NAPP.view && !NAPP.view.contains(holder))) return;   // that page was left
            var res = clean(j), seen = {};
            if (opt.sort) res.sort(opt.sort);
            res = res.filter(function (d) { var k = catKey(d); if (seen[k]) return false; seen[k] = 1; return true; });
            var first = res.slice(0, opt.rank ? 10 : 20);
            if (!first.length) return gone();
            if (opt.cat && catSame(scroll, first)) return gone();
            catNote(scroll, first);
            var urls = [];
            first.forEach(function (d) { urls.push(backdrop(d, 'w300'), poster(d)); });
            PIC.warm(urls, function () {
                if (!holder.parentNode) return;
                queueRowPaint(holder, function () {
                    if (!holder.parentNode || !NAPP.view.contains(holder)) return;
                    var row = makeRow(title, first, opt);
                    if (paged) {
                        // the rest of page 1 stays for the next step; it is shown before page 2 is asked for
                        var s2 = {};
                        first.forEach(function (d) { s2[catKey(d)] = 1; });
                        row.n_cat = { fetch: fetch, clean: clean, page: 1, pages: Math.min((j && j.total_pages) || 1, 500), seen: s2, rest: res.slice(first.length) };
                    }
                    holder.parentNode.replaceChild(row, holder);
                    if (opt.after) opt.after(first);
                    catAfter(scroll);
                });
            });
        }});
        pumpRowLoad();
    }

    /* ── hero card ── */

    function buildHero() {
        var t = document.createElement('section');
        t.className = 'n-sec n-hero is-skel';
        t.innerHTML = '<div class="n-hero__bg"><img class="a" alt=""><img class="b" alt=""></div><div class="n-hero__vid"></div><div class="n-hero__shade"></div>' +
            '<div class="n-hero__info"><div class="n-dp__n n-hero__k"></div><div class="n-hero__title"></div><div class="n-meta n-hero__meta"></div>' +
            '<div class="n-hero__text"></div><div class="n-hero__btns"></div></div>' +
            '<div class="n-hero__bdgs"></div>';
        // Keep the last successfully decoded hero in view during a tab's first data request.
        // The new tab replaces it through the other, hidden image buffer when its own art is ready.
        if (NAPP.lastHeroUrl) t.querySelector('img.a').src = PIC.src(NAPP.lastHeroUrl);
        return t;
    }

    function setBg(box, url, done) {
        if (!url) return done && done();
        var a = box.querySelector('img.a'), b = box.querySelector('img.b');
        var show = box.classList.contains('to-b') ? a : b;
        if (show.getAttribute('src') === url || box.n_url === url) return done && done();
        box.n_url = url;
        PIC.get(url, function (u) {
            if (box.n_url !== url) return;
            show.onload = function () {
                afterImageDecode(show, function () {
                    if (box.n_url !== url) return;
                    box.classList.toggle('to-b');
                    NAPP.lastHeroUrl = url;
                    if (done) done();
                });
            };
            show.src = u;
        });
    }

    // Netflix tints the page around the hero card with the hero picture's colour
    function heroTint(d) {
        var tint = NAPP.el && NAPP.el.querySelector('.n-tint');
        if (!tint) return;
        var url = backdrop(d, 'w300');
        if (!url) return;
        PIC.get(url, function (u) {
            var im = new Image();
            if (!/^blob:/.test(u)) im.crossOrigin = 'anonymous';
            im.onload = function () {
                try {
                    var c = document.createElement('canvas');
                    c.width = 6; c.height = 4;
                    var g = c.getContext('2d');
                    g.drawImage(im, 0, 0, 6, 4);
                    var px = g.getImageData(0, 0, 6, 4).data, r = 0, gg = 0, b = 0, n = 0;
                    for (var i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; n++; }
                    r /= n; gg /= n; b /= n;
                    // keep the hue, make it deep and calm
                    var mx = Math.max(r, gg, b, 1), k = 110 / mx;
                    var col = 'rgba(' + Math.round(r * k) + ',' + Math.round(gg * k) + ',' + Math.round(b * k) + ',';
                    tint.style.background = 'radial-gradient(120% 75% at 50% 28%,' + col + '.55) 0%,' + col + '.22) 45%,rgba(0,0,0,0) 80%)';
                    tint.classList.add('on');
                } catch (e) {}
            };
            im.src = u;
        });
    }

    function fillHero(hero, d, ready) {
        hero.n_data = d;
        var shown = false;
        function show() { if (shown) return; shown = true; hero.classList.remove('is-skel'); if (ready) ready(); }
        setTimeout(show, 2600); // a slow network: do not wait for the picture longer than this
        heroTint(d);
        var bgBox = hero.querySelector('.n-hero__bg'), title = hero.querySelector('.n-hero__title');
        // the final (text-free) picture and the logo are usually known within a moment: wait for them, so the
        // picture and the title do not change in front of the viewer; after 1.2 s show what there is
        var plain = setTimeout(function () { if (hero.n_data === d) setBg(bgBox, backdrop(d, 'w1280'), show); }, 1200);
        hero.querySelector('.n-hero__k').innerHTML = '<b>N</b>' + esc(isTv(d) ? L('СЕРИАЛ', 'SERIES') : L('ФИЛЬМ', 'FILM'));
        title.textContent = titleOf(d);
        title.classList.remove('has-logo');
        title.classList.add('is-wait');
        artFor(d, function (logo, clean, big) {
            if (hero.n_data !== d) return;
            clearTimeout(plain);
            artKeep(d, logo, clean, big);
            var best = big || clean || backdrop(d, 'w1280'), small = best.replace('/original/', '/w1280/');
            setBg(bgBox, best, show);
            // the full-size picture is slow to come: the same picture smaller, then the sharp one
            if (small !== best) setTimeout(function () { if (!shown && hero.n_data === d) setBg(bgBox, small, function () { show(); setBg(bgBox, best); }); }, 1500);
            if (!logo) title.classList.remove('is-wait');
        });
        setTimeout(function () { if (hero.n_data === d) title.classList.remove('is-wait'); }, 4000);
        putLogo(title, d, function () { if (hero.n_data !== d) return false; title.classList.remove('is-wait'); return true; });
        hero.querySelector('.n-hero__meta').innerHTML = metaHtml(d);
        hero.querySelector('.n-hero__text').textContent = d.overview || '';
        kpWords(d, d, function () {
            if (hero.n_data !== d) return;
            hero.querySelector('.n-hero__text').textContent = d.overview || '';
            if (!title.classList.contains('has-logo')) title.textContent = titleOf(d);
        });
        hero.querySelector('.n-hero__bdgs').innerHTML = badgesHtml(d, 2);
        applyWhere(hero, d);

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
        var tint = NAPP.el.querySelector('.n-tint');
        if (tint) tint.classList.remove('on');
        NAPP.view.innerHTML = '';
        NAPP.view.className = 'n-view';
        // the old focus may sit in the top bar (avatar, a tab): take its ring off too
        if (NAPP.focusEl) { NAPP.focusEl.classList.remove('is-f'); $(NAPP.focusEl).trigger('n:blur'); }
        $(NAPP.nav).find('.is-f').removeClass('is-f');
        NAPP.focusEl = null;
        NAPP.lastContent = null;
    }

    function go(screen) {
        var fromNav = inNav(NAPP.focusEl);
        NAPP.screen = screen;
        markNav();
        clearView();
        // pages fade in (Netflix: ~0.2 s)
        NAPP.view.style.animation = 'none'; void NAPP.view.offsetWidth; NAPP.view.style.animation = 'nFade .2s ease-out';
        setTimeout(function () { NAPP.view.style.animation = 'none'; }, 400);
        var f = SCREENS[screen] || SCREENS.home;
        safe('screen ' + screen, f)();
        // a tab picked in the top bar keeps the focus there (Netflix); pages without a tab (Settings) take it
        var tab = fromNav && NAPP.nav.querySelector('.n-nav__tab[data-go="' + screen + '"]');
        if (tab) setFocus(tab, true);
        NAPP.wantFocus = !tab;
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

    // Each tab's big picture ready before the tab opens (Tony: never a black or old picture on a tab change).
    // A tab keeps its title for the session, as Netflix does; Films and Series are chosen, and their big picture
    // downloaded and unpacked, a few seconds after Home is up.
    NAPP.tabHero = {};
    function heroPrepare(path, pickTv) {
        if (NAPP.tabHero[path]) return;
        tmdb(path, function (j) {
            if (NAPP.tabHero[path]) return;
            var list = heroList(j, pickTv), d = list[Math.floor(Math.random() * Math.min(4, list.length))];
            if (d) heroReady(path, d);
        });
    }
    function heroReady(path, d) {
        var rec = NAPP.tabHero[path] = { d: d };
        artFor(d, function (logo, clean, big) {
            if (NAPP.tabHero[path] !== rec) return;
            artKeep(d, logo, clean, big);
            var best = big || clean || backdrop(d, 'w1280');
            if (logo) { rec.logo = new Image(); rec.logo.src = logo; }
            PIC.get(best, function (u) {
                var im = new Image(), set = false;
                im.alt = '';
                // ready once unpacked; the TV's web view does not always report that for a picture not on the page,
                // so a loaded picture counts as ready half a second later anyway
                function fin() { if (set || NAPP.tabHero[path] !== rec) return; set = true; rec.url = best; rec.src = u; rec.img = im; }
                im.onload = function () { afterImageDecode(im, fin); setTimeout(fin, 500); };
                im.src = u;
            });
        });
        return rec;
    }

    // a hero that takes a title as soon as one is known
    function heroFrom(scroll, path, pickTv) {
        var hero = buildHero();
        scroll.appendChild(hero);
        var home = path === 'trending/all/day';
        // this tab's title is known already (prepared, or shown before): it is there at once, with its unpacked picture
        var pre = NAPP.tabHero[path];
        if (pre && pre.d && (!home || NAPP.heroUsed)) {
            if (pre.img) {
                // the unpacked picture itself goes in (a new src would be loaded again and show a frame later)
                var box = hero.querySelector('.n-hero__bg'), old = box.querySelector('img.a');
                box.classList.remove('to-b');
                pre.img.className = 'a';
                if (pre.img.parentNode) pre.img.parentNode.removeChild(pre.img);
                box.replaceChild(pre.img, old);
                box.n_url = pre.url;
            }
            fillHero(hero, pre.d, hideSplash);
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(hero.querySelector('.n-btn')); }
            return hero;
        }
        // home at start: show a title from the list remembered last time at once, no network wait
        if (home && !NAPP.heroUsed && !NAPP.heroPick) {
            var saved = heroCacheGet();
            if (saved.length) NAPP.heroPick = saved[Math.floor(Math.random() * Math.min(4, saved.length))];
        }
        if (home && NAPP.heroPick && !NAPP.heroUsed) {
            var d0 = NAPP.heroPick;
            NAPP.heroUsed = true;
            heroReady(path, d0);
            fillHero(hero, d0, hideSplash);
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
            if (!NAPP.tabHero[path]) heroReady(path, d);
            fillHero(hero, NAPP.tabHero[path].d, hideSplash);
            var b = hero.querySelector('.n-btn');
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(b); }
        });
        return hero;
    }

    var SCREENS = {};

    SCREENS.home = function () {
        var scroll = pageScroll();
        heroFrom(scroll, 'trending/all/day');
        var on = function (k) { return bool(field(k)) !== false; }, big = catOn();
        var hist = listCards('history'), my = listCards('book');
        function cont() { if (hist.length) scroll.appendChild(makeRow(L('Продолжить просмотр', 'Continue watching'), hist.slice(0, 20))); }
        function coming() {
            lazyRow(scroll, L('Скоро', 'Coming soon'), 'movie/upcoming', {
                load: comingList,
                filter: function (r) { var t = cardRelease(r); return t && t > Date.now(); },
                sort: function (a, b) { return cardRelease(a) - cardRelease(b); }
            });
        }
        function top(tv) {
            if (!on('ln_top10')) return;
            if (tv) lazyRow(scroll, L('Топ-10 сериалов сегодня', 'Top 10 series today'), 'trending/tv/day', { rank: true, tv: true });
            else lazyRow(scroll, L('Топ-10 фильмов сегодня', 'Top 10 films today'), 'trending/movie/day', { rank: true });
        }
        function mine() { if (my.length) scroll.appendChild(makeRow(L('Мой список', 'My list'), my.slice(0, 20))); }
        if (big) {
            // Netflix's own order (Tony's video, 0-40 s): Top 10 series, Continue watching, Coming soon, (UltraHD 4K: no such
            // data), Top 10 films, the category buttons, Only on Netflix, (Games: none in Lampa), My list
            top(true); cont(); coming(); top(false);
            catChips(scroll, 'all');
            lazyRow(scroll, L('Только на Netflix', 'Only on Netflix'), 'discover/tv?sort_by=popularity.desc&with_networks=213', { tv: true, cat: true, pager: catPager({ k: 't', p: 'discover/tv?sort_by=popularity.desc&with_networks=213' }) });
            mine();
        } else {
            cont(); coming(); top(false);
        }
        lazyRow(scroll, L('Новинки', 'New on Lampa'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-45) + '&primary_release_date.lte=' + isoDay(0) + '&vote_count.gte=20');
        if (!big) top(true);
        lazyRow(scroll, L('В тренде', 'Trending now'), 'trending/all/week');
        if (on('ln_best_month')) lazyRow(scroll, L('Лучшее за месяц', 'Best of the month'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=40&primary_release_date.gte=' + isoDay(-30) + '&primary_release_date.lte=' + isoDay(0));
        lazyRow(scroll, L('Популярные сериалы', 'Popular series'), 'tv/popular', { tv: true });
        if (on('ln_moods')) MOODS.forEach(function (m) { lazyRow(scroll, L(m.ru, m.en), 'discover/movie?sort_by=popularity.desc&' + m.q); });
        if (!big) mine();
        lazyRow(scroll, L('Сериалы, получившие признание критиков', 'Critically acclaimed series'), 'discover/tv?sort_by=vote_average.desc&vote_count.gte=1500', { tv: true });
        catFeed(scroll, 'home');
        // the other tabs' big pictures, once Home is up and its own trailer has started
        clearTimeout(NAPP.tabPrep);
        NAPP.tabPrep = setTimeout(function () { heroPrepare('movie/popular'); heroPrepare('tv/popular', true); tabRowsPrepare('movies'); tabRowsPrepare('series'); }, 9000);
    };

    // The first rows a tab shows under its big picture, ready too: measured on the Chromecast (14 Dec), on the first
    // opening of Series / Films after a start 7 of 14 and 4 of 14 pictures on screen came late (later visits 2 of 26).
    // Their lists are asked now (kept in tmdb's memory) and their first pictures loaded (the web view keeps them).
    function tabRowsPrepare(kind) {
        var tv = kind === 'series', want = [['discover/' + (tv ? 'tv' : 'movie') + '?sort_by=popularity.desc', 8], ['trending/' + (tv ? 'tv' : 'movie') + '/day', 5]];
        want.forEach(function (w) {
            tmdb(w[0], function (j) {
                ((j && j.results) || []).filter(function (r) { return r && r.id && r.backdrop_path; }).slice(0, w[1]).forEach(function (r) {
                    [backdrop(r, 'w300'), poster(r)].forEach(function (u) { if (u && !PIC.mem[u]) PIC.get(u, function (x) { var im = new Image(); im.onload = function () { PIC_OK[x] = 1; }; im.src = x; }); });
                });
            });
        });
    }

    function genreScreen(kind) {
        var tv = kind === 'series';
        var scroll = pageScroll();
        var base = tv ? 'discover/tv?' : 'discover/movie?';
        heroFrom(scroll, (tv ? 'tv' : 'movie') + '/popular', tv);
        lazyRow(scroll, tv ? L('Любимые и популярные сериалы', 'Popular series') : L('Популярные фильмы', 'Popular films'), base + 'sort_by=popularity.desc', { tv: tv });
        lazyRow(scroll, tv ? L('Топ-10 сериалов сегодня', 'Top 10 series today') : L('Топ-10 фильмов сегодня', 'Top 10 films today'), 'trending/' + (tv ? 'tv' : 'movie') + '/day', { rank: true, tv: tv });
        // category buttons of this kind only (films / series), under Top 10 as on Home
        if (catOn()) catChips(scroll, tv ? 't' : 'm');
        lazyRow(scroll, L('Новинки', 'New releases'), base + (tv ? 'sort_by=popularity.desc&first_air_date.gte=' + isoDay(-90) + '&first_air_date.lte=' : 'sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-60) + '&primary_release_date.lte=') + isoDay(0) + '&vote_count.gte=10', { tv: tv });
        lazyRow(scroll, L('С высоким рейтингом', 'Highest rated'), base + 'sort_by=vote_average.desc&vote_count.gte=800', { tv: tv });
        var picks = tv ? [80, 18, 10765, 35, 9648, 99, 10759, 16] : [28, 53, 35, 878, 27, 18, 10749, 16, 12, 14];
        picks.forEach(function (g) {
            var nm = GENRE_NAMES[g];
            if (!nm) return;
            lazyRow(scroll, L(nm[0], nm[1]), base + 'sort_by=popularity.desc&vote_count.gte=100&with_genres=' + g, { tv: tv });
        });
        catFeed(scroll, kind);
    }

    SCREENS.movies = function () { genreScreen('movies'); };
    SCREENS.cat = function () { catScreen(); };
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
        ['look', 'Язык и вид', 'Language & look', 'Язык и как выглядит Lampa N и обычная Lampa.', 'The language, and how Lampa N and classic Lampa look.',
            ['ln_lang', 'ln_ntheme', 'ln_accent', 'ln_logo', 'ln_rating_colors', 'ln_top_badge', 'ln_list_badge', 'ln_new_badge']],
        ['size', 'Пропорции интерфейса', 'Interface proportions', 'Размеры меню, плиток и текста. Меняются сразу; источники и просмотр остаются прежними.', 'Sizes of the menu, tiles and text. Changes at once; sources and playback stay the same.', ['ln_prop']],
        ['trailers', 'Трейлеры', 'Trailers', 'Как играют трейлеры на главной, в плитках и в карточке.', 'How trailers play on the home screen, on tiles and on the details screen.',
            ['ln_bg_trailer', 'ln_expand_trailer', 'ln_tr_next', 'ln_tr_sound', 'ln_trailer_lang', 'ln_dd', 'ln_yt_search']],
        ['home', 'Главная', 'Home rows', 'Что показывать на главной.', 'What the home screen shows.',
            ['ln_app', 'ln_cat', 'ln_top10', 'ln_best_month', 'ln_moods', 'ln_saver']],
        ['details', 'Карточка', 'Details screen', 'Что показывать в карточке фильма или сериала.', 'What the details screen shows.',
            ['ln_kp', 'ln_ends_at', 'ln_new_episode']],
        ['watch', 'Просмотр', 'Watching', 'Куда ведёт кнопка «Смотреть» и серия в списке эпизодов.', 'Where Play and an episode in the episode list take you.',
            ['ln_play_src', 'ln_audio', 'ln_first', 'ln_second', 'ln_third', 'ln_size', 'ln_hdr', 'ln_player', 'ln_nv_app', 'ln_dev']],
        ['remote', 'Кнопки пульта', 'Remote buttons', 'Цветные кнопки пульта.', 'The coloured remote buttons.',
            ['ln_color_keys']],
        ['about', 'О Lampa N', 'About', '', '', []]
    ];

    function setValue(p) {
        if (p.type === 'button') { var ver = Lampa.Storage.get('ln_nv_ver', ''); return { text: ver ? '1.' + ver + ' · ' + L('Обновить', 'Update') : L('Установить', 'Install'), cls: '' }; }
        var v = p.get ? p.get() : Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') { var on = v === true || v === 'true'; return { text: on ? L('Вкл', 'On') : L('Выкл', 'Off'), cls: on ? 'is-on' : 'is-off' }; }
        var vals = p.values || {};
        if (v == null || !Object.prototype.hasOwnProperty.call(vals, v)) v = p.def;
        return { text: vals[v] != null ? vals[v] : String(v), cls: '' };
    }

    function setNext(p) {
        if (p.type === 'button') { try { p.onChange(); } catch (e) {} return; }
        var v = p.get ? p.get() : Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') v = !(v === true || v === 'true');
        else {
            var keys = Object.keys(p.values || {});
            var i = keys.indexOf(String(v));
            if (i < 0) i = keys.indexOf(String(p.def));
            v = keys[(i + 1) % keys.length];
        }
        if (p.set) return p.set(v);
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
                    (LNT.tr && LNT.tr.length ? '<p class="n-set__tm">' + esc(L('Трейлеры (поиск / запрос / видео / показ)', 'Trailers (found / asked / video / shown)')) + ': ' + LNT.tr.map(function (x) {
                        return esc(x.w) + ' ' + (x.look / 1000).toFixed(1) + '/' + ((x.sent || 0) / 1000).toFixed(1) + '/' + (x.play / 1000).toFixed(1) + '/' + (x.shown / 1000).toFixed(1) + ' s' + (x.q ? ' ' + esc(String(x.q).replace('hd', '').replace('large', '480').replace('medium', '360')) : '');
                    }).join(' · ') + '</p>' : '') +
                    (LNT.play ? '<p class="n-set__tm">' + esc(L('Последний фильм', 'Last film')) + ': ' + esc([LNT.play.src, LNT.play.how, LNT.play.fmt, LNT.play.ms ? (LNT.play.ms / 1000).toFixed(1) + ' s' : '', (LNT.play.t || []).join(' / '), (LNT.play.srcs || []).join(' → '), LNT.play.fa ? L('потеряно кадров ', 'pictures lost ') + (100 * LNT.play.fd / LNT.play.fa).toFixed(1) + '% / ' + LNT.play.fa : '', LNT.play.err].filter(Boolean).join(' · ')) + '</p>' : '') +
                    '<p class="n-set__tm">' + esc(L('Картинки на ТВ', 'Pictures kept on the TV')) + ': ' + esc(PIC.info()) + '</p>' +
                    (bool(field('ln_dev')) ? '<p class="n-set__tm">' + esc(L('Распаковка картинки', 'Picture unpacking')) + ': ' + (SPEED.ms ? SPEED.ms + ' ms (' + SPEED.n + ') · ' + (slowTv() ? L('медленный ТВ: подготовка только плитки справа', 'slow TV: only the tile on the right is prepared') : L('быстрый ТВ', 'fast TV')) : L('меряется', 'measuring') + ' ' + SPEED.dec.length + '/12') + '</p>' : '');
                var all = $('<div class="n-btn n-f">' + esc(L('Все настройки Lampa', 'All Lampa settings')) + '</div>');
                all.on('n:enter', function () { try { Lampa.Controller.toggle('settings'); } catch (e) {} });
                var cl = $('<div class="n-btn n-f">' + esc(L('Классическая Lampa', 'Classic Lampa')) + '</div>');
                cl.on('n:enter', leaveApp);
                var btns = document.createElement('div');
                btns.className = 'n-set__btns';
                btns.appendChild(all[0]); btns.appendChild(cl[0]);
                // Dev mode: the loader tries a test copy from the developer's Mac first, for 24 hours at most
                if (bool(field('ln_dev'))) {
                    var testOn = function () { try { var t = JSON.parse(localStorage.getItem('ln_test_src') || 'null'); return !!(t && t.until > Date.now()); } catch (e) { return false; } };
                    var tb = $('<div class="n-btn n-f"></div>');
                    var tbPaint = function () { tb.text(L('Тестовая копия с Mac: ', 'Test copy from the Mac: ') + (testOn() ? L('вкл.', 'on') : L('выкл.', 'off')) + (window.lampa_n_test ? L(' (идёт)', ' (running)') : '')); };
                    tb.on('n:enter', function () {
                        try { if (testOn()) localStorage.removeItem('ln_test_src'); else localStorage.setItem('ln_test_src', JSON.stringify({ url: 'http://192.168.1.12:18765/lampa-n.js', until: Date.now() + 24 * 3600000 })); } catch (e) {}
                        tbPaint();
                    });
                    tbPaint();
                    btns.appendChild(tb[0]);
                }
                about.appendChild(btns);
                list.appendChild(about);
                return;
            }
            if (g[0] === 'size') {
                var box = document.createElement('section');
                box.className = 'n-sec n-prop';
                [['original', 'LampaN Original', L('Наша собственная раскладка и размеры Lampa.', 'Our current custom Lampa layout and sizing.')],
                    ['netflix', 'Netflix Reference', L('Пропорции настоящего приложения Netflix для телевизора.', 'Interface proportions based on the actual Netflix TV application.')]].forEach(function (o) {
                    var c = document.createElement('div');
                    c.className = 'n-prop__c n-f' + (propName() === o[0] ? ' is-on' : '');
                    c.innerHTML = '<div class="n-prop__s n-p-' + o[0] + '"><i class="p-nav"></i><i class="p-t"></i><div class="n-prop__r"><i></i><i></i><i></i><i></i><i></i><i></i></div><i class="p-d"></i><i class="p-d"></i></div><b>' + o[1] + ICONS.check + '</b><span>' + esc(o[2]) + '</span>';
                    $(c).on('n:enter', function () {
                        Lampa.Storage.set('ln_prop', o[0]);
                        applyProp();
                        $(box).find('.n-prop__c').removeClass('is-on');
                        c.classList.add('is-on');
                    });
                    box.appendChild(c);
                });
                list.appendChild(box);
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
        // made again after a new language: the focus goes back to the Language row
        if (NAPP.langBack) { NAPP.langBack = false; var lr = list.querySelector('.n-f'); if (lr) { NAPP.wantFocus = false; setFocus(lr); } }
    };
