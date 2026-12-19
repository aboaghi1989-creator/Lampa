    /* ── trailers inside hero and tiles ── */

    // Trailer lookup with memory: one quick TMDB call, the slower search only when it finds nothing
    NAPP.tr = {};
    // trailers found before, kept between starts (7 days, newest 400 titles)
    var TRS = null;
    function trStore() {
        if (!TRS) { try { TRS = JSON.parse(localStorage.getItem('ln_tr_store') || '{}') || {}; } catch (e) { TRS = {}; } }
        return TRS;
    }
    function trRemember(sid, v, other) {
        var st = trStore();
        st[sid] = { t: Date.now(), o: other ? 1 : undefined, v: { key: v.key, url: v.url || undefined, q: v.q || undefined, iso_639_1: v.iso_639_1 || undefined, alts: (v.alts || []).map(function (a) { return { key: a.key, url: a.url || undefined }; }) } };
        clearTimeout(trRemember.timer);
        trRemember.timer = setTimeout(function () {
            var out = {};
            Object.keys(st).sort(function (a, b) { return st[b].t - st[a].t; }).slice(0, 400).forEach(function (k) { out[k] = st[k]; });
            TRS = out;
            try { localStorage.setItem('ln_tr_store', JSON.stringify(out)); } catch (e) {}
        }, 2000);
    }

    /* Lampa N's service (Tony's Cloudflare, service/ in this repo): trailers in the viewer's language that TMDB lacks,
       found once with YouTube's search (Tony's key) and kept for good for every TV; EMBER's finds are shared. */
    var LNS = 'https://lampa-n.embertv-updates-7k3q.workers.dev/v1';
    NAPP.svc = {};
    function svcKey(d) { return (isTv(d) ? 'tv:' : 'movie:') + d.id; }
    function svcTrailer(d, lang, cb) {
        var k = svcKey(d), got = NAPP.svc[k + lang], done = false;
        if (got) return cb(got.length ? got : null);
        function fin(ids) { if (done) return; done = true; NAPP.svc[k + lang] = ids || []; cb(ids && ids.length ? ids : null); }
        setTimeout(function () { done = true; cb(null); }, 6000);
        getJSON(LNS + '/trailer/' + k.replace(':', '/') + '?lang=' + lang, function (j) { fin(j && j.ids); }, function () { if (!done) { done = true; cb(null); } });
    }
    // a row asks once for what is already known about all its titles, so its trailers start without a search
    function svcRow(track, lang) {
        if (!track || track.n_svc === lang || lang === 'en') return;
        track.n_svc = lang;
        var ks = [];
        for (var i = 0; i < track.children.length && ks.length < 40; i++) { var dd = track.children[i].n_data; if (dd && dd.id && !NAPP.svc[svcKey(dd) + lang]) ks.push(svcKey(dd)); }
        if (!ks.length) return;
        getJSON(LNS + '/trailers?lang=' + lang + '&t=' + ks.join(','), function (j) {
            if (!j) return;
            Object.keys(j).forEach(function (k) { if (j[k] && j[k].length) NAPP.svc[k + lang] = j[k]; });
        }, function () {});
    }
    function svcVideo(ids, lang) {
        return { key: ids[0], iso_639_1: lang, type: 'Trailer', site: 'YouTube', alts: ids.slice(1).map(function (x) { return { key: x }; }) };
    }

    // soft: a look-ahead for a title not focused yet; in a language other than English it uses only what the
    // service already knows (a new YouTube search is spent only on a title the viewer stops on)
    function trailerFor(d, cb, soft) {
        var id = (isTv(d) ? 'tv' : 'movie') + d.id;
        // remembered per language: a trailer found while English was chosen must not come back once Russian is
        // (the Trailer language setting does not empty this memory; the Lampa language does)
        var mk = id + ':' + wantedLang() + (bool(field('ln_dd')) ? ':dd' : '');
        if (soft && wantedLang() !== 'en' && !NAPP.tr[mk] && !NAPP.svc[svcKey(d) + wantedLang()]) return cb(null);
        var c = NAPP.tr[mk];
        // "none" is asked again after 2 minutes: it may have been the line, not the title
        if (c && c.done && (c.v || Date.now() - c.at < 120000)) return cb(c.v);
        if (c && c.done) c = null;
        if (c) { c.wait.push(cb); return; }
        var sid = 'v5:' + mk, old = trStore()[sid];
        // an answer in another language than the one wanted (none was found then) is asked again after a day
        if (old && old.v && Date.now() - old.t < (old.o ? 86400000 : 7 * 86400000)) { NAPP.tr[mk] = { done: true, v: old.v, wait: [] }; return cb(old.v); }
        c = NAPP.tr[mk] = { done: false, v: null, wait: [cb] };
        // Digital Digest (clean English trailers, plain video) is looked up at the same time as YouTube's;
        // it wins unless the Lampa language is not English and a trailer in that language exists
        var dd = { done: false, v: null }, yt = { done: false, v: null };
        ddFind(d, function (x) { dd.done = true; dd.v = x; both(); });
        function finish(v) { yt.done = true; yt.v = v || null; both(); }
        function both() {
            if (c.done || !yt.done || !dd.done) return;
            var v = yt.v, lang = wantedLang();
            if (dd.v && !(v && lang !== 'en' && v.iso_639_1 === lang)) {
                var a = [];
                if (v && v.key) { a.push({ key: v.key }); (v.alts || []).forEach(function (x) { a.push(x); }); }
                v = { key: dd.v.key, url: dd.v.url, q: dd.v.q, name: dd.v.name, alts: a };
            }
            done(v);
        }
        // reels are taken out first (see unreel in base.js): a title whose best "trailer" was a reel gets its next one
        function done(v0) { unreel(v0, function (v) {
            if (v && v.key) trRemember(sid, v, wantedLang() !== 'en' && v.iso_639_1 !== wantedLang());
            c.done = true; c.v = v || null; c.at = Date.now();
            var w = c.wait; c.wait = [];
            w.forEach(function (f) { try { f(c.v); } catch (e) {} });
        }); }
        var lang = wantedLang();
        tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/videos?include_video_language=' + lang + ',en,null', function (j) {
            var res = (j && j.results) || [];
            var v = pickTrailer({ results: res });
            var hasMine = res.some(function (r) { return r.iso_639_1 === lang; });
            if (v && (hasMine || lang === 'en')) return finish(v);
            // not in TMDB in this language: Lampa N's service (kept answers, one search per title for all TVs)
            svcTrailer(d, lang, function (ids) {
                if (ids) return finish(svcVideo(ids, lang));
                if (v && !bool(field('ln_yt_search'))) return finish(v);
                rest();
            });
            function rest() {
            var obj = { id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d };
            withLangTrailers({ results: res }, obj, function (all) {
                var got = pickTrailer(all) || v;
                if (got || !Lampa.Reguest) return finish(got);
                // nothing anywhere: search YouTube for the English trailer
                ytSearch(obj, 'en', function (found) { finish(pickTrailer({ results: found })); });
            });
            }
        });
    }

    /* ── Digital Digest: clean trailers as plain video files (PeerTube, trailers.ddigest.com) ── */
    var DD = 'https://trailers.ddigest.com';
    function ddNorm(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); }
    function ddFind(d, cb) {
        if (!bool(field('ln_dd')) || !d || !d.id) return cb(null);
        var tv = isTv(d), y = parseInt(yearOf(d), 10) || 0, done = false;
        function fin(v) { if (!done) { done = true; cb(v); } }
        setTimeout(function () { fin(null); }, 9000);
        function look(title) {
            var want = ddNorm(title);
            if (!want) return fin(null);
            getJSON(DD + '/api/v1/search/videos?search=' + encodeURIComponent(title) + '&count=25', function (j) {
                var best = null, bs = -1;
                ((j && j.data) || []).forEach(function (v) {
                    // names look like "DUNE: PART THREE (2026) - Final Trailer [4K Ultra HD]"
                    var m = /^(.*?)\s*\((\d{4})\)\s*-\s*(.*)$/.exec(String(v.name || ''));
                    if (!m) return;
                    var n = ddNorm(m[1]);
                    if (n !== want && !(tv && n.indexOf(want) === 0 && /^(season)?\d+$/.test(n.slice(want.length)))) return;
                    if (!tv && y && Math.abs(parseInt(m[2], 10) - y) > 1) return;
                    var kind = m[3].toLowerCase();
                    if (!/trailer|teaser/.test(kind) || /music|clip|featurette|behind|interview|review|recap|spot|scene|sneak|promo|making|reaction|vs\b/.test(kind)) return;
                    var s = (/teaser/.test(kind) ? 1 : 3) + (/final|official|main/.test(kind) ? 1 : 0) - (/imax|dolby|red band|international|japan|chin|korea|uk |anime/.test(kind) ? 1 : 0);
                    var sc = s * 1e13 + (Date.parse(v.publishedAt) || 0); // the best kind, then the newest
                    if (sc > bs) { bs = sc; best = v; }
                });
                if (!best) return fin(null);
                getJSON(DD + '/api/v1/videos/' + best.uuid, function (full) {
                    var files = [];
                    ((full && full.streamingPlaylists) || []).forEach(function (p) { files = files.concat(p.files || []); });
                    files = files.concat((full && full.files) || []).filter(function (f) { return f && f.fileUrl && f.resolution && f.resolution.id > 0; });
                    if (!files.length) return fin(null);
                    // the TV draws 1080p; 4K files are 4x bigger for nothing
                    files.sort(function (a, b) { return b.resolution.id - a.resolution.id; });
                    var f = files.filter(function (x) { return x.resolution.id <= 1080; })[0] || files[files.length - 1];
                    fin({ key: 'dd:' + best.uuid, url: f.fileUrl, q: f.resolution.label, name: best.name });
                }, function () { fin(null); });
            }, function () { fin(null); });
        }
        var orig = tv ? d.original_name : d.original_title;
        if (d.original_language === 'en' && orig) return look(orig);
        tmdb((tv ? 'tv/' : 'movie/') + d.id + '?language=en-US', function (j) { look(j && (j.title || j.name)); });
    }

    // a trailer may start only while Lampa N is what the viewer looks at: two videos at once make the TCL close the app
    function playerOn() { try { return !!(TP.el || PVF.on || (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened())); } catch (e) { return !!TP.el; } }
    function canPlay() { return NAPP.visible && !NAPP.saverOn && !playerOn(); }

    // the Trailer button: the answer counts only if no other key was pressed meanwhile
    function askTrailer(d) {
        var tok = NAPP.keyTok;
        trailerFor(d, function (v) {
            if (tok !== NAPP.keyTok || !canPlay()) return;
            if (v) { if (!PVF.open(d, v)) playTrailer(v); } else Lampa.Noty.show(L('Трейлер не найден', 'No trailer found'));
        });
    }

    function trVolume() { var v = parseInt(field('ln_tr_sound'), 10); return isNaN(v) ? 60 : v; }

    // Clean picture (no text) and logo for a title, from TMDB images
    // remembered between starts for the home hero's titles, so its final picture and logo are known at once
    var ARTC = null;
    function artKey(d) { return (isTv(d) ? 't' : 'm') + d.id + wantedLang(); }
    function artMem() { if (!ARTC) { try { ARTC = JSON.parse(localStorage.getItem('ln_art') || '{}') || {}; } catch (e) { ARTC = {}; } } return ARTC; }
    function artKeep(d, l, c, b) {
        var m = artMem(), k = artKey(d), ks;
        if (m[k] && m[k].b === b && m[k].l === l && Date.now() - m[k].t < 7 * 86400000) return; // same age: asked again after 7 days
        m[k] = { t: Date.now(), l: l, c: c, b: b };
        ks = Object.keys(m);
        if (ks.length > 40) { ks.sort(function (x, y) { return m[x].t - m[y].t; }); ks.slice(0, ks.length - 40).forEach(function (x) { delete m[x]; }); }
        try { localStorage.setItem('ln_art', JSON.stringify(m)); } catch (e) {}
    }
    function artFor(d, cb) {
        var have = artMem()[artKey(d)];
        if (have && Date.now() - have.t < 7 * 86400000) return cb(have.l, have.c, have.b);
        tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/images?include_image_language=' + wantedLang() + ',en,null&language=', function (j) {
            if (!j) return;
            var lang = wantedLang(), logo = null, score = -1;
            (j.logos || []).forEach(function (l) {
                var s = l.iso_639_1 === lang ? 3 : l.iso_639_1 === 'en' ? 2 : l.iso_639_1 == null ? 1 : 0;
                if (s > score) { score = s; logo = l; }
            });
            var bds = (j.backdrops || []).filter(function (b) { return b.iso_639_1 == null; });
            var clean = bds[0];
            // the big picture: the TV draws 1920 pixels wide, so a full-size picture 1920–2560 wide is as sharp
            // as it can show; a 3840 one looks the same and takes 4x the memory (2 GB TVs)
            var big = bds.slice(0, 6).filter(function (b) { return b.width >= 1920 && b.width <= 2560; })[0] ||
                bds.slice(0, 6).filter(function (b) { return b.width >= 1920; })[0] || clean;
            cb(logo && score > 0 ? imgUrl('w500', logo.file_path) : '', clean ? imgUrl('w1280', clean.file_path) : '',
                big ? imgUrl('original', big.file_path) : bigArt(d));
        });
    }

    // Look the next titles up while the user is still looking at this one
    function prefetchAround(el) {
        var track = el && el.parentNode;
        if (!track || !track.children) return;
        svcRow(track, wantedLang());
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        for (var k = i + 1; k <= i + 3 && k < items.length; k++) if (items[k].n_data) trailerFor(items[k].n_data, function () {}, true);
        if (i > 0 && items[i - 1].n_data) trailerFor(items[i - 1].n_data, function () {}, true);
    }

    /* ── one light player that stays loaded and only swaps videos ── */

    // how long YouTube's pause mark stays after a trailer's picture starts (see OwnPlayer.onMsg), from pictures the TVs took
    // of themselves (19 Dec): Chromecast to 3.0 s, gone by 3.2-3.7 s; TCL (a slow TV) still there at 3.5 s, gone by 3.8 s.
    // 2.8 s, measured on the Mac, let its end be seen on both
    var MARK_MS = 3400, MARK_SLOW_MS = 4000;
    function markMs() { return slowTv() ? MARK_SLOW_MS : MARK_MS; }
    var MARK_AGAIN_MS = 4200; // and after it stopped to load or jumped: 3.9-4.0 s from the moment it plays on (Mac, 19 Dec)
    function OwnPlayer(id) {
        this.id = id; this.ready = false; this.ok = null; this.key = ''; this.cb = null; this.alts = []; this.frameGate = false;
    }
    OwnPlayer.prototype.url = function () {
        var base = Lampa.Storage.get('ln_yt_page', '') || 'https://aboaghi1989-creator.github.io/Lampa/ln-yt.html';
        return base + '?v=14&id=' + encodeURIComponent(this.id) + (this.ytDelay ? '&yd=' + this.ytDelay : '');
    };
    OwnPlayer.prototype.mount = function (holder) {
        var f = document.createElement('iframe');
        f.setAttribute('allow', 'autoplay; encrypted-media');
        f.setAttribute('tabindex', '-1');
        f.setAttribute('aria-hidden', 'true');
        f.onload = function () { try { if (document.activeElement === f) { f.blur(); window.focus(); } } catch (e) {} };
        f.src = this.url();
        holder.appendChild(f);
        this.frame = f;
        var me = this;
        clearTimeout(this.check);
        this.check = setTimeout(function () { if (!me.ready && !me.dready) { me.ok = false; dbg('own trailer player unreachable'); } }, 10000 + (this.ytDelay || 0));
        OwnPlayer.all[this.id] = this;
    };
    OwnPlayer.all = {};
    // YouTube's player keeps a little more memory with every video it loads: measured on the Chromecast (13 Dec), the
    // page's memory climbed 205 -> 500+ MB in an hour of browsing with trailers and stayed flat (~250 MB) without them.
    // After RENEW videos the trailer page is swapped for a fresh one, once nothing has played for 5 s.
    OwnPlayer.RENEW = 30;
    OwnPlayer.prototype.renew = function () {
        var old = this.frame, holder = old && old.parentNode;
        if (this.key || this.pending || !holder) return;
        var css = old.style.cssText, cls = old.className;
        this.ready = false; this.dready = false; this.ok = null; this.loads = 0; this.ytDelay = 0;
        this.mount(holder);
        this.frame.style.cssText = css; this.frame.className = cls;
        holder.insertBefore(this.frame, old);
        try { old.src = 'about:blank'; } catch (e) {}
        holder.removeChild(old);
        this.renewed = true;
        dbg('trailer page renewed');
    };
    // A fresh page's first YouTube video starts ~1 s slower than the ones after it (measured on the Chromecast,
    // 14 Dec: 2.9-3.4 s against 1.7-2.8 s). So a renewed page loads the last trailer once, silent and out of
    // sight, up to its first picture, and stops it at once: no video is left holding the TV's decoder.
    OwnPlayer.prototype.warm = function () {
        var k = this.lastKey;
        if (!k || this.key || this.pending || !document.body.classList.contains('n-app-on')) return;
        this.load({ key: k }, { muted: true, start: 3, prepare: true, warm: true, loop: false }, null);
    };
    // a trailer frame must never keep the remote: on the TV the keys would then go into the frame
    function keepRemote() {
        try {
            var a = document.activeElement;
            if (a && a.tagName === 'IFRAME' && /ln-yt|youtube/.test(a.src || '')) { a.blur(); window.focus(); document.body.focus && document.body.focus(); }
        } catch (e) {}
    }
    setInterval(keepRemote, 300);
    // the moment the focus leaves the app for a frame, not up to 0.3 s later
    window.addEventListener('blur', function () { keepRemote(); setTimeout(keepRemote, 0); setTimeout(keepRemote, 60); });
    OwnPlayer.prototype.post = function (type, data) {
        try { this.frame.contentWindow.postMessage({ lnb: this.id, type: type, data: data || {} }, '*'); } catch (e) {}
    };
    // cb(true) when the picture moves, cb(false) when it stops or fails
    OwnPlayer.prototype.load = function (video, opt, cb) {
        opt = opt || {};
        // a stop still waiting from the last move is not sent when this load goes to the page at once: the page's load
        // replaces the old video itself (YouTube to YouTube, YouTube to a plain video and back), so YouTube's slow stop
        // is skipped altogether. A load that must wait for YouTube's player stops the old video at once, as before.
        if (this.stopT && !this.key && (this.ready || (video.url && this.dready))) { clearTimeout(this.stopT); this.stopT = 0; }
        this.stop(true);
        clearTimeout(this.renewT);
        this.shown = false; this.free = 0;
        this.key = video.key;
        this.vurl = video.url || '';
        if (this.frame) this.frame.classList.toggle('is-direct', !!this.vurl);
        this.alts = (video.alts || []).slice();
        this.opt = opt;
        this.cb = cb;
        this.playing = false; this.stalled = false;
        this.prepared = false;
        if (!this.ready && !(this.vurl && this.dready)) {
            this.pending = true;
            // a YouTube trailer is wanted now: the page loads YouTube's player at once instead of after its start-up pause
            if (!this.vurl && this.dready) this.post('yt');
            return;
        }
        this.pending = false;
        this.send();
    };
    // play a video that was prepared (loaded and paused)
    OwnPlayer.prototype.resume = function (opt, cb) {
        var me = this, key = this.key;
        clearTimeout(this.stopT); this.stopT = 0;
        opt.start = this.opt.start;
        this.opt = opt; this.cb = cb; this.playing = false; this.stalled = false; this.shown = false;
        this.post('play', { loop: opt.loop !== false });
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, me.vurl ? 11000 : 7000);
    };
    OwnPlayer.prototype.send = function () {
        var me = this, key = this.key;
        this.shown = false;
        clearTimeout(this.stopT); this.stopT = 0;
        this.playing = false; this.stalled = false;
        this.sentAt = Date.now();
        // the warm-up is not one of the RENEW videos (it would start another renewal by itself)
        if (!(this.opt && this.opt.warm)) { this.loads = (this.loads || 0) + 1; if (!this.vurl) this.lastKey = key; }
        this.post('load', { key: key, url: this.vurl || '', start: this.opt.start || 0, muted: this.opt.muted !== false, q: this.opt.q || 'hd720', loop: this.opt.loop !== false });
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, me.vurl ? 11000 : 7000);
    };
    // where the trailer is now, in seconds (by the clock; the page does not tell)
    OwnPlayer.prototype.time = function () {
        return (this.pos || 0) + (this.playing && !this.stalled ? (Date.now() - this.since) / 1000 : 0);
    };
    // a trailer that is on the screen stops to load, or starts over: YouTube draws its ring and then its big pause mark in
    // the middle, so the picture comes back over it until the mark is gone (Tony: never show them)
    OwnPlayer.prototype.cover = function () {
        clearTimeout(this.reveal); this.reveal = 0;
        this.pos = this.time();
        this.stalled = true; this.shown = false;
        if (this.opt && this.opt.volume > 0) this.post('mute');
        if (this.onCover) this.onCover();
    };
    OwnPlayer.prototype.next = function (why) {
        if (this.opt && this.opt.warm) { this.stop(true); return; }
        dbg('trailer ' + this.key + ' ' + why);
        if (!this.playing && this.key) TRBAD.add(this.key, /^error (2|100|101|150)$/.test(String(why)));
        var alt = this.alts.shift();
        if (alt && alt.key) { this.key = alt.key; this.vurl = alt.url || ''; this.playing = false; if (!this.vurl && !this.ready) { this.pending = true; return; } this.send(); return; }
        var cb = this.cb;
        this.stop();
        if (cb) cb(false);
    };
    OwnPlayer.prototype.stop = function (quiet, later) {
        clearTimeout(this.wait);
        clearTimeout(this.reveal); this.reveal = 0; this.stalled = false; this.shown = false;
        if (this.key || this.stopT) {
            clearTimeout(this.stopT); this.stopT = 0;
            // later: the remote is moving on from a trailer that is still loading (not shown yet). YouTube's stop runs
            // on the page's own thread (traces 18 Dec: ~150 ms per press on the TCL, 60-450 ms pieces on the
            // Chromecast) and landed in the middle of the move, so it is sent 0.45 s later (a new trailer loaded by
            // then replaces the old one instead). A trailer already playing stops at once as before: holding it
            // made the next move redraw ~19 pictures on the Chromecast (first Down 0.18 -> 0.47 s).
            if (later && !this.playing) { var me = this; this.stopT = setTimeout(function () { me.stopT = 0; if (!me.key) me.post('stop'); }, 450); }
            else this.post('stop');
        }
        var cb = this.cb, was = this.playing;
        this.key = ''; this.cb = null; this.playing = false; this.pending = false; this.prepared = false;
        if (!quiet && cb && was) cb(false);
        else if (quiet && cb && was) cb(false);
        if (this.loads >= OwnPlayer.RENEW) { var me = this; clearTimeout(this.renewT); this.renewT = setTimeout(function () { me.renew(); }, 5000); }
    };
    OwnPlayer.prototype.onMsg = function (m) {
        var d = m.data || {};
        if (m.type === 'ready') {
            this.ready = true; this.ok = true; this.frameGate = !!d.frameGate;
            if (this.id === 'lnpv') mark('pvready');
            try { Lampa.Storage.set('ln_own_ok', true); } catch (e) {}
            if (this.pending && this.key) { this.pending = false; this.renewed = false; this.send(); }
            else if (this.renewed && !this.key) { this.renewed = false; this.warm(); }
            return;
        }
        if (m.type === 'dready') {
            // the page can play plain video files at once (YouTube's player may still be starting)
            this.dready = true; this.ok = true; this.frameGate = !!d.frameGate;
            if (this.pending && this.key && this.vurl) { this.pending = false; this.send(); }
            else if (this.pending && this.key) this.post('yt');
            return;
        }
        if (m.type === 'fail') { if (!this.dready) this.ok = false; return; }
        if (m.type === 'q') { (LNT.tr || []).forEach(function (x) { if (x.key === d.key) x.q = d.q; }); return; }
        if (!this.key || (d.key && d.key !== this.key)) return;
        if (m.type === 'alive') { clearTimeout(this.wait); return; } // it plays; only the first bright frame is awaited
        if (m.type === 'state') {
            if (d.state === 1 && this.opt && this.opt.prepare) {
                // ready in the background: hold it at the first frame until it is wanted
                if (!this.prepared) { this.prepared = true; clearTimeout(this.wait); this.post('pause'); }
                if (this.opt.warm) { this.stop(true); dbg('trailer page warmed'); }
                return;
            }
            if (d.state === 1 && !this.playing) {
                this.playing = true; this.pos = (this.opt && this.opt.start) || 0; this.since = Date.now(); this.hide = markMs(); clearTimeout(this.wait);
                var t0 = this.opt && this.opt.t0, tPlay = t0 ? Date.now() - t0 : 0, what = (this.opt && this.opt.what) || '';
                var me = this, key = this.key;
                // the trailer page reports a picture only once its clock moves (frameGate): a tile shows it almost at once;
                // the crop already hides YouTube's title bar; a plain video shows at once
                clearTimeout(this.reveal);
                this.show = function () {
                    me.reveal = 0; me.stalled = false;
                    if (me.key !== key || !me.cb) return;
                    me.shown = true;
                    var vol = me.opt && me.opt.volume;
                    // sound starts with the picture, not over the still before it
                    if (vol > 0) me.post('unmute', { volume: vol });
                    me.cb(true);
                    if (t0) { LNT.tr = (LNT.tr || []).concat([{ w: what + (me.vurl ? ' DD' : ''), look: (me.opt && me.opt.tl) || 0, sent: me.sentAt && t0 ? Math.max(0, me.sentAt - t0) : 0, play: tPlay, shown: Date.now() - t0, key: key, q: d.q || '' }]).slice(-10); t0 = 0; }
                };
                // YouTube draws its pause mark (a round "||" button) in the middle from the moment the picture moves, for
                // ~3 s (MARK_MS) and longer while it buffers. Tony: never show it. Every YouTube
                // trailer (tile, home picture, details, full screen) keeps its picture until the mark is gone; the wait
                // starts again if YouTube buffers meanwhile. The hidden seconds are also YouTube's soft start (480p/720p).
                // A plain video (Digital Digest) has no mark and shows at once.
                this.reveal = setTimeout(this.show, this.vurl ? 60 : this.hide);
            } else if (d.state === 3 && this.playing && this.reveal && !this.vurl) {
                clearTimeout(this.reveal); this.reveal = 0; this.pos = this.time(); this.stalled = true;
            } else if (d.state === 1 && this.playing && this.stalled) {
                this.stalled = false; clearTimeout(this.reveal); this.since = Date.now(); this.hide = MARK_AGAIN_MS;
                this.reveal = setTimeout(this.show, this.hide);
            } else if ((d.state === 3 || (d.state === 0 && this.opt && this.opt.loop !== false)) && this.shown && !this.vurl && Date.now() > (this.free || 0)) {
                this.cover(); // on the screen already: it stops to load, or goes round again
                if (d.state === 0) this.pos = this.opt.start || 0;
            }
            if (d.state === 0 && this.opt && this.opt.loop === false && this.cb) { var c = this.cb; this.stop(true); c(false); }
        }
        if (m.type === 'error') this.next('error ' + d.error);
    };

    var keySynth = false, keyUpSeen = { k: 0, t: 0 };
    window.addEventListener('keyup', function (e) { if (!keySynth) keyUpSeen = { k: e.keyCode, t: Date.now() }; }, true);
    window.addEventListener('message', function (e) {
        var m = e.data;
        if (!m || typeof m !== 'object' || !m.lnb) return;
        if (m.type === 'key') {
            // a remote key that went into a trailer frame: replay it here, where Lampa listens
            try {
                var k = (m.data && m.data.k) | 0;
                var a = document.activeElement;
                if (a && a.tagName === 'IFRAME') a.blur();
                window.focus();
                var t = m.data.t === 'keyup' ? 'keyup' : 'keydown';
                // the release already reached the app by itself: a late press would read as a long press
                // (OK acts on release in Lampa, so a late OK press is dropped; arrows act on press and still go through)
                if (t === 'keydown' && keyUpSeen.k === k && Date.now() - keyUpSeen.t < 250 && /^(13|29443|65385|117)$/.test(String(k))) k = 0;
                if (t === 'keyup' && keyUpSeen.k === k && Date.now() - keyUpSeen.t < 250) k = 0;
                if (k) {
                    keySynth = true;
                    var ev = document.createEvent('Event');
                    ev.initEvent(t, true, true);
                    try { Object.defineProperty(ev, 'keyCode', { get: function () { return k; } }); Object.defineProperty(ev, 'which', { get: function () { return k; } }); } catch (x) {}
                    window.dispatchEvent(ev);
                    keySynth = false;
                    if (t === 'keyup') keyUpSeen = { k: k, t: Date.now() };
                }
            } catch (x) {}
            return;
        }
        var p = OwnPlayer.all[m.lnb];
        if (p) p.onMsg(m);
    });

    // Videos that did not play. Only YouTube's own no (the video is gone, or may not be shown outside YouTube) counts
    // against a video, for 7 days. Slow to start, no picture, a player error: that is the TV or the line at that moment.
    // Such a one goes behind its alternatives for 10 minutes and is still tried when nothing else is left.
    // (Until 3.38 two slow starts hid a trailer for a week: on 19 Dec the Chromecast had 99 good ones on that list.)
    var TRBAD = {
        m: null, late: {},
        mem: function () {
            if (!this.m) {
                try { localStorage.removeItem('ln_tr_bad'); this.m = JSON.parse(localStorage.getItem('ln_tr_no') || '{}') || {}; } catch (e) { this.m = {}; }
            }
            return this.m;
        },
        has: function (k) { return Date.now() - (this.mem()[k] || 0) < 7 * 86400000; },
        add: function (k, sure) {
            if (!sure) { this.late[k] = Date.now(); return; }
            var m = this.mem(), ks;
            m[k] = Date.now();
            ks = Object.keys(m);
            if (ks.length > 100) { ks.sort(function (a, b) { return m[a] - m[b]; }); ks.slice(0, ks.length - 100).forEach(function (z) { delete m[z]; }); }
            try { localStorage.setItem('ln_tr_no', JSON.stringify(m)); } catch (e) {}
        },
        // the video to play: this one or its alternatives, those that just failed last; null when YouTube refuses them all
        pick: function (video) {
            if (!video) return video;
            var me = this, all = [video].concat(video.alts || []).filter(function (a) { return a && a.key && !me.has(a.key); });
            function slow(a) { return Date.now() - (me.late[a.key] || 0) < 600000; }
            all = all.filter(function (a) { return !slow(a); }).concat(all.filter(slow));
            if (!all.length) return null;
            if (all[0] === video && all.length === 1 + (video.alts || []).length) return video;
            var v = {}, k;
            for (k in video) v[k] = video[k];
            v.key = all[0].key; v.url = all[0].url || '';
            v.alts = all.slice(1).map(function (a) { return { key: a.key, url: a.url || '' }; });
            return v;
        }
    };

    // The shared preview player sits under the app and shows through the tile that plays
    var PV = {
        p: null, el: null, owner: null,
        init: function () {
            if (this.el) return;
            var w = document.createElement('div');
            w.className = 'n-pv';
            w.innerHTML = '<div class="n-pv__in"></div>';
            NAPP.el.insertBefore(w, NAPP.el.firstChild);
            this.el = w;
            this.p = new OwnPlayer('lnpv');
            this.p.onCover = function () { PV.cover(this); };
            // at start-up the TV is busy: plain videos can play at once, YouTube's heavy player (now only the fallback) loads a little later
            if (bool(field('ln_dd'))) this.p.ytDelay = 4000;
            this.p.mount(w.querySelector('.n-pv__in'));
        },
        usable: function () {
            if (!this.p) return true; // not started yet: play() starts it and the video waits until it is ready
            return this.p.ok !== false && (this.p.ready || this.p.dready || Lampa.Storage.get('ln_own_ok', false));
        },
        // The player always has the size of the whole screen (YouTube then sends a sharp picture and draws
        // its title bar and buttons small); it is shrunk onto the tile, so only the picture is redrawn.
        lay: function () {
            if (!this.L) {
                var w = Math.min(1920, Math.max(960, window.innerWidth || 960));
                this.L = { w: w, h: Math.round(w * 9 / 16) };
            }
            var p = this.p;
            if (p && !p.laid) {
                p.laid = true;
                var fs = p.frame.style;
                fs.left = '0px'; fs.top = '0px'; fs.width = this.L.w + 'px'; fs.height = this.L.h + 'px';
                fs.transformOrigin = '0 0';
            }
            return this.L;
        },
        // the second player: holds the next tile's trailer, loaded and paused, out of sight
        q: null,
        prepare: function (video) {
            video = TRBAD.pick(video);
            if (!this.el || !this.p || !video) return;
            if (!this.q) {
                this.q = new OwnPlayer('lnpv2');
                this.q.onCover = function () { PV.cover(this); };
                this.q.mount(this.el.querySelector('.n-pv__in'));
                this.q.frame.style.opacity = '0';
            }
            var q = this.q;
            if (q.key === video.key) return;
            if (!q.laid) {
                var L = this.lay(), fs = q.frame.style;
                q.laid = true;
                fs.left = '0px'; fs.top = '0px'; fs.width = L.w + 'px'; fs.height = L.h + 'px'; fs.transformOrigin = '0 0';
            }
            q.frame.style.opacity = '0';
            q.load(video, { muted: true, start: 3, prepare: true }, null);
        },
        dropNext: function () {
            if (!this.q) return;
            this.q.stop(true);
            var f = this.q.frame;
            if (f && f.parentNode) f.parentNode.removeChild(f);
            delete OwnPlayer.all[this.q.id];
            this.q = null;
        },
        place: function (target) {
            var r = target.getBoundingClientRect(), a = NAPP.el.getBoundingClientRect();
            var s = this.el.style;
            s.left = (r.left - a.left) + 'px'; s.top = (r.top - a.top) + 'px';
            s.width = r.width + 'px'; s.height = r.height + 'px';
            s.borderRadius = getComputedStyle(target).borderRadius;
            // YouTube's title bar (top ~10%) and buttons (bottom ~11%) stay outside the box: only the
            // middle 79% of the picture's height shows; wide boxes (hero) crop more and need no zoom
            var L = this.lay();
            var k = this.direct ? Math.max(r.width / L.w, r.height / L.h) : Math.max(r.width / L.w, r.height / (L.h * 0.79));
            // full screen (details → Trailer) is cropped the same way: YouTube's title bar and "More videos" show there too
            var vw = L.w * k, vh = L.h * k;
            var tx = (r.width - vw) / 2, ty = (r.height - vh) / 2 + vh * 0.006;
            this.p.frame.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
        },
        // the trailer is hidden for a moment and stays with its tile or page; the next cb(true) shows it again
        cover: function (p) {
            if (p !== this.p || !this.owner) return;
            this.el.style.transition = 'opacity .12s linear';
            this.el.classList.remove('on');
            this.owner.classList.remove('is-play');
            NAPP.el.classList.remove('n-over-play');
        },
        cbFor: function (owner, onShown) {
            var me = this;
            return function (on) {
                if (me.owner !== owner) return;
                me.el.style.transition = '';
                owner.classList.toggle('is-play', on);
                me.el.classList.toggle('on', on);
                // a details page shows the player through itself: home behind it steps aside
                NAPP.el.classList.toggle('n-over-play', on && owner.classList.contains('n-dp'));
                if (!on) me.owner = null;
                if (on && onShown) { var f = onShown; onShown = null; setTimeout(f, 1500); }
            };
        },
        // the trailer of this title is in the player already (playing or loading)
        has: function (d) {
            var o = this.owner, x = o && o.n_data;
            return !!(x && d && this.p && this.p.key && x.id === d.id && isTv(x) === isTv(d));
        },
        // move the trailer to a new place without stopping it (tile or hero → details page): cut to black, then
        // the same video, still running, fades in there (Netflix)
        take: function (target, owner, onShown) {
            var me = this, was = this.owner, on = this.p.playing && this.el.classList.contains('on');
            clearInterval(this.fol);
            if (was) was.classList.remove('is-play');
            this.owner = owner;
            this.p.cb = this.cbFor(owner, onShown);
            if (this.p.opt) this.p.opt.what = 'details';
            this.el.style.transition = 'none';
            this.el.classList.remove('on');
            void this.el.offsetWidth;
            this.place(target);
            this.el.style.transition = '';
            if (!this.p.playing || this.p.stalled) return; // still loading: it shows itself when it plays
            // a tile shows YouTube's trailer early, with the small pause mark: full screen waits until the mark is gone
            var left = this.p.vurl ? 60 : Math.max(60, (this.p.hide || markMs()) - (Date.now() - (this.p.since || 0)));
            clearTimeout(this.p.reveal);
            this.p.reveal = setTimeout(on ? function () { if (me.owner === owner && me.p.cb && me.p.playing) me.p.cb(true); } : this.p.show, left);
        },
        play: function (target, owner, video, opt, onShown) {
            if (!canPlay()) return; // a late answer: Lampa N is hidden, or a film, a trailer or the screensaver is on
            video = TRBAD.pick(video);
            if (!video) return;
            var me = this;
            NAPP.busyUntil = Date.now() + 4000;
            this.direct = !!video.url;
            if (!this.el) this.init();
            // a trailer still loading is not stopped first: the load below replaces it (see OwnPlayer.load)
            this.stop(true);
            this.owner = owner;
            var cb = this.cbFor(owner, onShown);
            var q = this.q;
            if (q && q.prepared && q.key === video.key) {
                // the next trailer is already loaded: swap the two players and just press play
                var old = this.p;
                this.p = q; this.q = old;
                old.frame.style.opacity = '0';
                this.place(target);
                q.frame.style.opacity = '1';
                q.resume(opt, cb);
                this.follow(target, owner);
                return;
            }
            this.place(target);
            this.p.frame.style.opacity = '1';
            this.p.load(video, opt, cb);
            this.follow(target, owner);
        },
        // the page may still be scrolling to the row when the trailer starts: keep the picture on its tile
        follow: function (target, owner) {
            var me = this, last = '';
            clearInterval(this.fol);
            this.fol = setInterval(function () {
                if (me.owner !== owner || !target.isConnected) { clearInterval(me.fol); return; }
                var r = target.getBoundingClientRect(), k = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height);
                if (k !== last) { last = k; me.place(target); }
            }, 120);
        },
        stop: function (later) {
            clearInterval(this.fol);
            if (this.owner) this.owner.classList.remove('is-play');
            if (NAPP.el) NAPP.el.classList.remove('n-over-play');
            this.owner = null;
            if (this.el) this.el.classList.remove('on');
            if (this.p) this.p.stop(true, later === true);
        }
    };

    // Details → Trailer, full screen with sound, in the preview player that is already loaded (often already playing
    // this very trailer on the details page). The old way built a new YouTube player from nothing for every press:
    // slow on the Chromecast (Tony, 13 Dec). If this one fails before it shows anything, the old way is tried.
    var PVF = {
        on: false, box: null, shown: false, paused: false, base: 0, at: 0, keep: null, prev: '',
        open: function (d, video) {
            if (field('ln_trailer_mode') !== 'clean' || /^dd:/.test(String(video.key)) || !NAPP.el) return false;
            if (!PV.p || !PV.usable()) return false;
            var me = this;
            try { if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; } } catch (e) {}
            try { this.prev = Lampa.Controller.enabled().name; } catch (e) { this.prev = ''; }
            var box = document.createElement('div'), still = '';
            box.className = 'n-pvf';
            try { var im = NAPP.over && NAPP.over.querySelector('.n-det__media img, .n-dp img'); still = im ? (im.currentSrc || im.src) : ''; } catch (e) {}
            box.innerHTML = (still ? '<img src="' + esc(still) + '" alt="">' : '') + '<div class="n-pvf__spin"></div>';
            NAPP.el.appendChild(box);
            this.box = box; this.shown = false; this.paused = false; this.base = 0; this.at = Date.now();
            PV.full = true;
            PV.el.classList.add('is-full');
            // this title's trailer is running already (perhaps one of its alternatives, when the first did not start)
            var same = PV.has(d) && PV.p.playing && !PV.p.vurl;
            if (same) {
                // already running: it goes on from where it is and only grows, at once and with its sound (Tony, 19 Dec:
                // "continue at once"). Starting it over would bring YouTube's pause mark for ~4 s.
                clearInterval(PV.fol);
                if (PV.owner) PV.owner.classList.remove('is-play');
                NAPP.el.classList.remove('n-over-play');
                PV.owner = box;
                PV.place(box);
                PV.p.opt.loop = false; PV.p.opt.what = 'full'; PV.p.opt.volume = 100;
                PV.p.cb = this.cb(PV.cbFor(box), video);
                // not on the screen yet (its first seconds, or it is loading again): it comes by itself, as everywhere
                if (PV.p.shown) { clearTimeout(PV.p.reveal); PV.p.show(); }
            } else {
                PV.play(box, box, video, { muted: false, volume: 100, loop: false, start: 0, what: 'full', t0: Date.now() });
                if (PV.owner !== box) { this.close(true); return false; }
                PV.p.cb = this.cb(PV.p.cb, video);
            }
            this.on = true;
            this.keys();
            return true;
        },
        cb: function (inner, video) {
            var me = this, box = this.box;
            return function (on) {
                if (me.box !== box) return;
                if (inner) inner(on);
                if (on) { me.started(); return; }
                // ended, or never played: back to the details page (the old player gets a try if nothing showed)
                var never = !me.shown;
                me.close();
                if (never) { try { TP.open(video); } catch (e) {} }
            };
        },
        started: function () {
            if (this.shown) return;
            this.shown = true; this.at = Date.now();
            this.base = PV.p ? PV.p.time() : 0; // it ran before it was full screen
            if (this.box) this.box.classList.add('is-play');
        },
        time: function () { return this.base + (this.paused || !this.shown ? 0 : (Date.now() - this.at) / 1000); },
        seek: function (t) {
            if (!PV.p) return;
            t = Math.max(0, t);
            PV.p.free = Date.now() + 8000; // the viewer's own jump stays on the screen
            PV.p.post('seek', { time: t });
            this.base = t; this.at = Date.now();
        },
        keys: function () {
            var me = this;
            Lampa.Controller.add('ln_pvtrailer', {
                invisible: true,
                toggle: function () {},
                enter: function () {
                    if (!PV.p) return;
                    PV.p.free = Date.now() + 8000;
                    if (me.paused) { PV.p.post('play', { loop: false }); me.at = Date.now(); }
                    else { me.base = me.time(); PV.p.post('pause'); }
                    me.paused = !me.paused;
                },
                right: function () { me.seek(me.time() + 10); },
                left: function () { me.seek(me.time() - 10); },
                up: function () {}, down: function () {},
                gone: function () { me.close(true); },
                back: function () { me.close(); }
            });
            Lampa.Controller.toggle('ln_pvtrailer');
            clearInterval(this.keep);
            this.keep = setInterval(function () { try { if (Lampa.Screensaver && Lampa.Screensaver.resetTimer) Lampa.Screensaver.resetTimer(); } catch (e) {} }, 5000);
        },
        close: function (silent) {
            var box = this.box;
            if (!box) return;
            this.box = null; this.on = false;
            clearInterval(this.keep);
            PV.full = false;
            PV.stop();
            PV.el.classList.remove('is-full');
            box.classList.add('off');
            setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 300);
            if (!silent && this.prev) { try { Lampa.Controller.toggle(this.prev); } catch (e) {} }
        }
    };

    function playIn(holder, video, owner, onPlay) {
        var id = 'lnn_' + Math.random().toString(36).slice(2);
        var f = YT.make(video.key, id, { muted: true });
        if (f.getAttribute('data-direct') !== '1') f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
        holder.appendChild(f);
        var rec = { id: id, frame: f, onPlay: onPlay, owner: owner, holder: holder, video: video };
        NAPP.players[id] = rec;
        if (f.getAttribute('data-direct') === '1') {
            setTimeout(function () {
                if (NAPP.players[id] === rec && !rec.frame.getAttribute('data-heard') && YT.giveUp('preview no answer')) toBridge(rec);
            }, 6000);
        }
        return rec;
    }

    function toBridge(rec) {
        if (!rec.holder || !rec.holder.parentNode) return;
        var old = rec.frame;
        var f = YT.make(rec.video.key, rec.id, { muted: true });
        f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
        rec.holder.appendChild(f);
        rec.frame = f;
        if (old && old.parentNode) old.parentNode.removeChild(old);
    }

    NAPP.players = {};

    function stopPlayer(p, wrap) {
        if (!p) return;
        if (wrap) wrap.classList.remove('is-play');
        var f = p.frame, id = p.id;
        delete NAPP.players[id];
        setTimeout(function () { YT.send(f, id, 'destroy'); if (f.parentNode) f.parentNode.removeChild(f); }, 300);
    }

    function onPlayerMsg(msg) {
        var p = NAPP.players[msg.bridgeId];
        if (!p) return false;
        if (msg.type === 'ready') { YT.send(p.frame, msg.bridgeId, 'setVolume', { volume: 0 }); YT.send(p.frame, msg.bridgeId, 'play'); }
        if (msg.type === 'stateChange' && msg.data) {
            if (msg.data.state === 1 && p.onPlay) p.onPlay(true);
            if (msg.data.state === 0 && p.onPlay) p.onPlay(false);
        }
        if (msg.type === 'error') {
            var code = msg.data ? msg.data.error : '';
            if (p.frame.getAttribute('data-direct') === '1' && (code == 152 || code == 153 || code == 2 || code == 5) && YT.giveUp('preview error ' + code)) { toBridge(p); return true; }
            if (p.onPlay) p.onPlay(false);
        }
        return true;
    }

