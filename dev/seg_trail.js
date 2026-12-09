    /* ── trailers inside hero and tiles ── */

    // Trailer lookup with memory: one quick TMDB call, the slower search only when it finds nothing
    NAPP.tr = {};
    // trailers found before, kept between starts (7 days, newest 400 titles)
    var TRS = null;
    function trStore() {
        if (!TRS) { try { TRS = JSON.parse(localStorage.getItem('ln_tr_store') || '{}') || {}; } catch (e) { TRS = {}; } }
        return TRS;
    }
    function trRemember(sid, v) {
        var st = trStore();
        st[sid] = { t: Date.now(), v: { key: v.key, alts: (v.alts || []).map(function (a) { return { key: a.key }; }) } };
        clearTimeout(trRemember.timer);
        trRemember.timer = setTimeout(function () {
            var out = {};
            Object.keys(st).sort(function (a, b) { return st[b].t - st[a].t; }).slice(0, 400).forEach(function (k) { out[k] = st[k]; });
            TRS = out;
            try { localStorage.setItem('ln_tr_store', JSON.stringify(out)); } catch (e) {}
        }, 2000);
    }

    function trailerFor(d, cb) {
        var id = (isTv(d) ? 'tv' : 'movie') + d.id;
        var c = NAPP.tr[id];
        if (c && c.done) return cb(c.v);
        if (c) { c.wait.push(cb); return; }
        var sid = id + ':' + wantedLang(), old = trStore()[sid];
        if (old && old.v && Date.now() - old.t < 7 * 86400000) { NAPP.tr[id] = { done: true, v: old.v, wait: [] }; return cb(old.v); }
        c = NAPP.tr[id] = { done: false, v: null, wait: [cb] };
        function finish(v) {
            if (v && v.key) trRemember(sid, v);
            c.done = true; c.v = v || null;
            var w = c.wait; c.wait = [];
            w.forEach(function (f) { try { f(c.v); } catch (e) {} });
        }
        var lang = wantedLang();
        tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/videos?include_video_language=' + lang + ',en,null', function (j) {
            var res = (j && j.results) || [];
            var v = pickTrailer({ results: res });
            var hasMine = res.some(function (r) { return r.iso_639_1 === lang; });
            if (v && (hasMine || lang === 'en' || !bool(field('ln_yt_search')))) return finish(v);
            var obj = { id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d };
            withLangTrailers({ results: res }, obj, function (all) {
                var got = pickTrailer(all) || v;
                if (got || !Lampa.Reguest) return finish(got);
                // nothing anywhere: search YouTube for the English trailer
                ytSearch(obj, 'en', function (found) { finish(pickTrailer({ results: found })); });
            });
        });
    }

    function trVolume() { var v = parseInt(field('ln_tr_sound'), 10); return isNaN(v) ? 60 : v; }

    // Clean picture (no text) and logo for a title, from TMDB images
    function artFor(d, cb) {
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
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        for (var k = i + 1; k <= i + 3 && k < items.length; k++) if (items[k].n_data) trailerFor(items[k].n_data, function () {});
        if (i > 0 && items[i - 1].n_data) trailerFor(items[i - 1].n_data, function () {});
    }

    /* ── one light player that stays loaded and only swaps videos ── */

    function OwnPlayer(id) {
        this.id = id; this.ready = false; this.ok = null; this.key = ''; this.cb = null; this.alts = [];
    }
    OwnPlayer.prototype.url = function () {
        var base = Lampa.Storage.get('ln_yt_page', '') || 'https://aboaghi1989-creator.github.io/Lampa/ln-yt.html';
        return base + '?id=' + encodeURIComponent(this.id);
    };
    OwnPlayer.prototype.mount = function (holder) {
        var f = document.createElement('iframe');
        f.setAttribute('allow', 'autoplay; encrypted-media');
        f.setAttribute('tabindex', '-1');
        f.setAttribute('aria-hidden', 'true');
        f.src = this.url();
        holder.appendChild(f);
        this.frame = f;
        var me = this;
        clearTimeout(this.check);
        this.check = setTimeout(function () { if (!me.ready) { me.ok = false; dbg('own trailer player unreachable'); } }, 10000);
        OwnPlayer.all[this.id] = this;
    };
    OwnPlayer.all = {};
    OwnPlayer.prototype.post = function (type, data) {
        try { this.frame.contentWindow.postMessage({ lnb: this.id, type: type, data: data || {} }, '*'); } catch (e) {}
    };
    // cb(true) when the picture moves, cb(false) when it stops or fails
    OwnPlayer.prototype.load = function (video, opt, cb) {
        opt = opt || {};
        this.stop(true);
        this.key = video.key;
        this.alts = (video.alts || []).slice();
        this.opt = opt;
        this.cb = cb;
        this.playing = false;
        this.prepared = false;
        if (!this.ready) { this.pending = true; return; }
        this.pending = false;
        this.send();
    };
    // play a video that was prepared (loaded and paused)
    OwnPlayer.prototype.resume = function (opt, cb) {
        var me = this, key = this.key;
        opt.start = this.opt.start;
        this.opt = opt; this.cb = cb; this.playing = false;
        this.post('play');
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, 7000);
    };
    OwnPlayer.prototype.send = function () {
        var me = this, key = this.key;
        this.post('load', { key: key, start: this.opt.start || 0, muted: this.opt.muted !== false, q: this.opt.q || 'hd720' });
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, 7000);
    };
    OwnPlayer.prototype.next = function (why) {
        dbg('trailer ' + this.key + ' ' + why);
        var alt = this.alts.shift();
        if (alt && alt.key) { this.key = alt.key; this.send(); return; }
        var cb = this.cb;
        this.stop();
        if (cb) cb(false);
    };
    OwnPlayer.prototype.stop = function (quiet) {
        clearTimeout(this.wait);
        clearTimeout(this.reveal);
        if (this.key) this.post('stop');
        var cb = this.cb, was = this.playing;
        this.key = ''; this.cb = null; this.playing = false; this.pending = false; this.prepared = false;
        if (!quiet && cb && was) cb(false);
        else if (quiet && cb && was) cb(false);
    };
    OwnPlayer.prototype.onMsg = function (m) {
        var d = m.data || {};
        if (m.type === 'ready') {
            this.ready = true; this.ok = true;
            if (this.id === 'lnpv') mark('pvready');
            try { Lampa.Storage.set('ln_own_ok', true); } catch (e) {}
            if (this.pending && this.key) { this.pending = false; this.send(); }
            return;
        }
        if (m.type === 'fail') { this.ok = false; return; }
        if (m.type === 'q') { (LNT.tr || []).forEach(function (x) { if (x.key === d.key) x.q = d.q; }); return; }
        if (!this.key || (d.key && d.key !== this.key)) return;
        if (m.type === 'state') {
            if (d.state === 1 && this.opt && this.opt.prepare) {
                // ready in the background: hold it at the first frame until it is wanted
                if (!this.prepared) { this.prepared = true; clearTimeout(this.wait); this.post('pause'); }
                return;
            }
            if (d.state === 1 && !this.playing) {
                this.playing = true; clearTimeout(this.wait);
                var t0 = this.opt && this.opt.t0, tPlay = t0 ? Date.now() - t0 : 0, what = (this.opt && this.opt.what) || '';
                var vol = this.opt && this.opt.volume, me = this, key = this.key;
                if (vol > 0) this.post('unmute', { volume: vol });
                // a short beat after the picture moves (the crop already hides YouTube's title bar)
                clearTimeout(this.reveal);
                this.reveal = setTimeout(function () {
                    if (me.key !== key || !me.cb) return;
                    me.cb(true);
                    if (t0) { LNT.tr = (LNT.tr || []).concat([{ w: what, look: (me.opt && me.opt.tl) || 0, play: tPlay, shown: Date.now() - t0, key: key, q: d.q || '' }]).slice(-6); }
                }, 500);
            }
            if (d.state === 0 && this.opt && this.opt.loop === false && this.cb) { var c = this.cb; this.stop(true); c(false); }
        }
        if (m.type === 'error') this.next('error ' + d.error);
    };

    window.addEventListener('message', function (e) {
        var m = e.data;
        if (!m || typeof m !== 'object' || !m.lnb) return;
        var p = OwnPlayer.all[m.lnb];
        if (p) p.onMsg(m);
    });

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
            this.p.mount(w.querySelector('.n-pv__in'));
        },
        usable: function () {
            if (!this.p) return true; // not started yet: play() starts it and the video waits until it is ready
            return this.p.ok !== false && (this.p.ready || Lampa.Storage.get('ln_own_ok', false));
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
            if (!this.el || !this.p) return;
            if (!this.q) {
                this.q = new OwnPlayer('lnpv2');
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
            var k = Math.max(r.width / L.w, r.height / (L.h * 0.79));
            var vw = L.w * k, vh = L.h * k;
            var tx = (r.width - vw) / 2, ty = (r.height - vh) / 2 + vh * 0.006;
            this.p.frame.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
        },
        play: function (target, owner, video, opt, onShown) {
            var me = this;
            NAPP.busyUntil = Date.now() + 4000;
            if (!this.el) this.init();
            this.stop();
            this.owner = owner;
            function cb(on) {
                if (me.owner !== owner) return;
                owner.classList.toggle('is-play', on);
                me.el.classList.toggle('on', on);
                if (!on) me.owner = null;
                if (on && onShown) { var f = onShown; onShown = null; setTimeout(f, 1500); }
            }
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
        stop: function () {
            clearInterval(this.fol);
            if (this.owner) this.owner.classList.remove('is-play');
            this.owner = null;
            if (this.el) this.el.classList.remove('on');
            if (this.p) this.p.stop(true);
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

