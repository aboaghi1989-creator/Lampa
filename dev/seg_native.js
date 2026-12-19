    /* ── The native player (player/, app.lampan.player): the film is drawn straight on the panel, in its own resolution ──
       The page chooses the source and hands the film over in an intent link. The app's window is see-through until its first
       picture, so the film's starting picture stays up; how it ended is asked at http://127.0.0.1:47811/r/<token>.
       The page's timers stand still while the app is in front. LN_NV: the tests' stand-in. */
    // the sound tracks the player looks for, in order: Settings → Sound language (Same as Language by default),
    // then the film's own language, then the other one. Only tracks that are really in the file can be chosen
    function soundLangs(voice, d) {
        var want = LANG.audio(), orig = (d && d.original_language) || '', out = [];
        if (want === 'orig') want = orig || 'en';
        // a voice-over named "Original" / "ENG" is the film's own sound: that language first
        var l = /оригинал|original|\beng\b/i.test(voice) ? [orig || 'en', want, 'en', 'ru'] : [want, orig, want === 'ru' ? 'en' : 'ru'];
        l.forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
        return out;
    }
    // subtitles as Lampa's own player settings say: off stays off; on looks for its language (auto = Language)
    function subsWanted() {
        var on = false, lang = '';
        try { on = bool(Lampa.Storage.field('subtitles_start')); lang = String(Lampa.Storage.field('subtitles_lang') || 'auto'); } catch (e) {}
        return { on: on, lang: !lang || lang === 'auto' ? LANG.code() : lang };
    }

    var NV = {
        on: false, data: null,
        // Settings → Watching → Lampa N player: the player updates itself from GitHub. Not on this TV: Downloader opens with the
        // player's link and downloads it by itself; no Downloader either: Google Play on Downloader's page.
        update: function () {
            var T = Date.now(), link = 'github.com/aboaghi1989-creator/Lampa/releases/latest/download/lampan-player.apk';
            var steps = [
                'intent://update#Intent;component=app.lampan.player/.UpdateActivity;S.lang=' + L('ru', 'en') + ';S.t=' + T + ';end',
                'intent://' + link + '#Intent;scheme=https;package=com.esaba.downloader;S.t=' + T + ';end',
                'intent://details?id=com.esaba.downloader#Intent;scheme=market;package=com.android.vending;S.t=' + T + ';end'
            ];
            function say(ru, en) { try { Lampa.Noty.show(L(ru, en)); } catch (e) {} }
            Lampa.Storage.set('ln_nv_no', '0');
            (function go(i) {
                if (i >= steps.length) return say('Установите приложение Downloader из Google Play, затем нажмите эту кнопку ещё раз', 'Install the Downloader app from Google Play, then press this button again');
                if (i === 2) say('Установите Downloader, затем снова нажмите эту кнопку', 'Install Downloader, then press this button again');
                var t0 = Date.now();
                /* the same link twice is not opened again: S.t */
                try { window.location.href = steps[i]; } catch (e) {}
                // nothing opened: the next way. The page's timers stand still while another app is in front.
                setTimeout(function () { if (Date.now() - t0 < 3500 && !document.hidden) go(i + 1); }, 2000);
            })(0);
        },
        can: function () {
            if (window.LN_NV) return true;
            // not installed on this TV: asked again after a day
            return !!window.AndroidJS && Date.now() - (parseInt(Lampa.Storage.get('ln_nv_no', '0'), 10) || 0) > 864e5;
        },
        play: function (data) {
            var me = this, sent = false, logo = '', left = 2, was = GO.on;
            // Back while it was getting ready: no film
            function go() { if (sent) return; sent = true; if (was && !GO.on) { me.on = false; return; } me.send(data, logo); }
            function part() { if (!--left) go(); }
            clearTimeout(GO.limit); clearTimeout(this.pollT);
            if (GO.on) GO.mark('link');
            NP.who(data, false);
            this.data = data; this.on = true; this.n = 0; this.t = ''; this.list = data.playlist || null;
            GO.cover(true);
            // the title's logo and the episode's name are nearly always here already
            try { logoFor(NP.d, function (u) { logo = u; part(); }); } catch (e) {}
            if (NP.ep && GO.direct) GO.names(NP.ep.s, part); else part();
            setTimeout(go, NP.ep ? 700 : 250);
        },
        clean: function (x) { var e = document.createElement('i'); e.innerHTML = String(x || '').replace(/<svg[\s\S]*?<\/svg>/g, ''); return e.textContent.replace(/\s+/g, ' ').trim(); },
        // what changes from one version or episode to another: links, subtitles, places to skip
        part: function (x) {
            var me = this, q = x.quality, list = [], url = x.url, best = 0, cap = qCap();
            if (q && typeof q === 'object') Object.keys(q).forEach(function (n) {
                var u = typeof q[n] === 'object' && q[n] ? q[n].url : q[n], h = parseInt(n, 10) || 0;
                if (typeof u !== 'string' || !u) return;
                list.push({ n: n, u: u });
                if (h > best && h <= cap + 50) { best = h; url = u; }
            });
            return {
                url: url, q: list, reserve: typeof x.url_reserve === 'string' && url === x.url ? x.url_reserve : '', headers: x.headers && typeof x.headers === 'object' ? x.headers : {},
                subs: (x.subtitles && x.subtitles.length ? x.subtitles : []).map(function (s) { return { label: me.clean(s.label || s.name), url: s.url }; }).filter(function (s) { return typeof s.url === 'string'; }),
                segments: x.segments && typeof x.segments === 'object' ? x.segments : {}
            };
        },
        // the biggest file in MB: for a film as in Settings, an episode by its share of two hours
        max: function (min) { var g = GO.direct && SRC.first() ? srcSize() : 0; return g ? Math.round(g * 1000 * (min ? Math.max(.2, min / 120) : 1)) : 0; },
        epInfo: function (ep) {
            var d = NP.d || {}, i = GO.eps && GO.eps.id === d.id && GO.eps[ep.s] ? GO.eps[ep.s][ep.e] : null;
            if (i) { ep.name = i.name || ep.name; ep.text = i.overview || ''; }
            return { s: ep.s, e: ep.e, line: L('С', 'S') + ep.s + L(': Э', ': E') + ep.e + (ep.name ? L(' «' + ep.name + '»', ' “' + ep.name + '”') : ''), heading: ep.e + '. ' + (ep.name || L('Серия ', 'Episode ') + ep.e),
                tag: L(' С', ' S') + ep.s + L(':Э', ':E') + ep.e, text: ep.text || d.overview || '', max: this.max(i && i.runtime || 50), short: !GO.direct || !!(i && i.runtime && i.runtime < 5) };
        },
        // the source's own list: the same film in other dubs, or the season's episodes, with links that work at once
        items: function () { return (this.list || []).filter(function (x) { return x && typeof x.url === 'string' && /^http/.test(x.url); }); },
        item: function (s, e) { return this.items().filter(function (x) { return +x.season === +s && +x.episode === +e; })[0] || null; },
        film: function (data, logo) {
            var me = this, d = NP.d || {}, ep = NP.ep, full = GO.full && GO.full.id === d.id ? GO.full : null, tv = !!ep, mine = !!(GO.direct && d.id), age = full ? ageOf(full, tv) : '', l = this.items(), seen = {}, voice = this.clean(data.voice_name), voices = [], dubs = [], queue = [], x, n;
            function bits(html) { return html.replace(/<\/span>/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(me.clean).filter(Boolean); }
            function name(x) { var n = me.clean(x.title) || me.clean(x.voice_name); seen[n] = (seen[n] || 0) + 1; return seen[n] > 1 ? n + ' (' + seen[n] + ')' : n; }
            if (!ep) {
                if (l.length > 1 && !l.some(function (x) { return +x.episode > 0; })) l.slice(0, 40).forEach(function (x) { var n = name(x); voices.push(n); dubs.push(Object.assign({ n: n }, me.part(x))); if (x.url === data.url) voice = n; });
                else if (GO.direct) { voices = GO.voices; voice = GO.voice || voice; }
            } else {
                if (GO.direct) { voices = GO.dubs.map(function (x) { return x.n; }); voice = GO.dub || voice; }
                // the rest of the season: the player goes on by itself
                for (n = 1; n <= 12 && (x = this.item(ep.s, ep.e + n)); n++) queue.push(Object.assign({ pos: x.timeline && x.timeline.time > 10 && x.timeline.percent < 90 ? x.timeline.time : 0 }, this.part(x), this.epInfo({ s: ep.s, e: ep.e + n, name: '' })));
            }
            var o = Object.assign({
                t: this.t, id: d.id ? (tv ? 't' : 'm') + d.id : '', title: titleOf(d) || this.clean(data.title), logo: logo || '', line: '', heading: '', tag: '',
                meta: bits(metaHtml(full || d) + (full ? lengthBits(full, tv).filter(function (x) { return x.indexOf('n-age') < 0; }).join('') : '')), age: /^\d+$/.test(age) ? age + '+' : age, ageWhy: full && age ? ageWhy(full, tv) : '', text: d.overview || '',
                pos: GO.at != null && GO.direct ? GO.at : NP.resume || 0, max: this.max(0), hdr: String(field('ln_hdr') || 'std'), voices: voices, voice: voice, dubs: dubs, queue: queue,
                lang: soundLangs(voice, full || d), cam: CAM.test((GO.direct ? GO.line || '' : '') + ' ' + (data.voice_name || '') + ' ' + String(data.title || '').split(titleOf(d) || '\u0000').join(' ')), subsOn: subsWanted().on, subLang: subsWanted().lang, episodes: !!(ep && mine), moreLike: mine,
                more: !!(GO.direct && SRC.more()), wait: GO.direct && SRC.first() ? 45 : 0, min: GO.direct ? SRC.floor() : 0, short: !GO.direct || !!(full && full.runtime && full.runtime < 5), ru: L('ru', 'en') === 'ru', ui: LANG.code()
            }, this.part(data), ep ? this.epInfo(ep) : {});
            this.cam = o.cam;
            // is there anything after the source's list: the next season
            if (ep && GO.direct) { n = NP.ep; NP.ep = { s: ep.s, e: ep.e + queue.length }; o.tail = !!NP.after(); NP.ep = n; }
            else o.tail = !queue.length && !GO.direct && !!this.following();
            o.next = queue.length > 0 || o.tail;
            if (d.id) o.inList = inList(d);
            if (DEV.on()) o.dev = this.dev(data, o);
            // what Android can hand over in one go
            while (encodeURIComponent(JSON.stringify(o)).length > 600000 && (o.queue.length || o.dubs.length)) { if (o.queue.length) { o.queue = o.queue.slice(0, Math.floor(o.queue.length / 2)); o.tail = true; } else o.dubs = []; }
            return o;
        },
        dev: function (data, o) {
            var me = this, E = SRC.E, c = GO.direct && E && E.cur, v = data.voiceovers, pl = this.list, n = pl && pl.length;
            DEV.add('Link: ' + (o.q.length ? o.q.map(function (x) { return x.n; }).join(', ') : 'one quality') + ' · ' + (v && v.length ? v.length + ' dubs: ' + v.slice(0, 12).map(function (x) { return [x.language, x.name, x.label, x.title].filter(Boolean).join(' '); }).join(', ') : 'no list of dubs') + ' · ' + o.subs.length + ' subtitles' + (n ? ' · list of ' + n + ' (' + typeof pl[Math.min(1, n - 1)].url + ')' : ''));
            DEV.add('Named: ' + [me.clean(data.title), me.clean(data.voice_name), me.clean(data.source || data.balanser)].join(' ; ') + (data.translate && data.translate.tracks ? ' · tracks: ' + data.translate.tracks.map(function (x) { return [x.language, x.label].filter(Boolean).join(' '); }).join(', ') : ''));
            if (o.voices.length) DEV.add('Dubs: ' + o.voices.join(', '));
            if (data.thumbnails_vtt) DEV.add('Small pictures: ' + typeof data.thumbnails_vtt + ' ' + String(data.thumbnails_vtt.length || ''));
            if (o.queue.length) DEV.add('Ready for later: ' + o.queue.length + ' episodes');
            return [(GO.direct && E ? E.prov + ' → ' : '') + (c ? c.name : o.title), c ? (c.said ? 'Promised ' + c.said + 'p' : 'No quality promised') + (SRC.first() ? ', first in your order' : '') : 'Not chosen by the engine', 'Dub: ' + (o.voice || 'not named by the source')].concat(DEV.log.slice(-30));
        },
        send: function (data, logo) {
            if (!this.on || this.data !== data) return;
            for (var a = 'abcdefghijklmnopqrstuvwxyz0123456789', i = 0; i < 24; i++) this.t += a.charAt(Math.floor(Math.random() * 36));
            var o = this.film(data, logo), n;
            LNT.play = LNT.play || {}; LNT.play.how = 'native';
            this.hadList = o.inList;
            this.heard = null; this.away = 0; this.slept = this.woke = false; this.at = Date.now();
            // if the page itself dies behind the film, the place is picked up at the next start
            this.voice = o.voice; n = {}; this.items().forEach(function (x) { if (+x.episode > 0 && x.timeline && x.timeline.hash) n[x.season + ':' + x.episode] = x.timeline.hash; });
            if (data.timeline && data.timeline.hash) Lampa.Storage.set('ln_nv_open', { t: this.t, h: data.timeline.hash, q: n });
            if (window.LN_NV) window.LN_NV.launch(o);
            else try { window.location.href = 'intent://film#Intent;component=app.lampan.player/.PlayerActivity;S.film=' + encodeURIComponent(JSON.stringify(o)) + ';end'; } catch (e) {}
            this.poll(300);
        },
        // the page's timers stood still: the player was in front
        beat: function () { var t = Date.now(); if (t - this.at > 6000) this.slept = true; this.at = t; },
        poll: function (ms) {
            var me = this, t = this.t;
            clearTimeout(this.pollT);
            this.pollT = setTimeout(function () {
                if (!me.on || me.t !== t) return;
                me.beat();
                var heard = false;
                function got(r) {
                    if (heard || !me.on || me.t !== t) return;
                    heard = true; me.beat();
                    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                    if (r && r.state === 'end') return me.end(r);
                    // read back after the player was gone (`kept` since player 1.14): the film stopped there
                    if (r && r.state === 'play' && (r.kept || me.woke && !(r.v > 13))) return me.end(Object.assign({}, r, { state: 'end', end: 'user' }));
                    if (r && r.state === 'play') {
                        me.n = 0; me.heard = r;
                        if (Lampa.Storage.get('ln_nv_ok', '') != 1) Lampa.Storage.set('ln_nv_ok', 1);
                        if (r.v && Lampa.Storage.get('ln_nv_ver', '') != r.v) Lampa.Storage.set('ln_nv_ver', r.v);
                        // the page is in front again, but the player never said good-bye (opened from the TV's home row)
                        if (r.front === false) { if (++me.away > 12) return me.end(Object.assign({}, r, { state: 'end', end: 'user' })); }
                        else me.away = 0;
                    }
                    else if (++me.n > 14) return me.lost();
                    me.poll(250);
                }
                me.ask(t, got);
                if (!window.LN_NV) setTimeout(function () { got(null); }, 2500);
            }, ms);
        },
        // it answered on this TV before
        known: function () { return !!Lampa.Storage.get('ln_nv_ver', ''); },
        // opened without a film, the player only reads its last report back from the disk and closes: nothing is seen of it
        wake: function () {
            if (window.LN_NV) { if (window.LN_NV.wake) window.LN_NV.wake(); return; }
            try { window.location.href = 'intent://film#Intent;component=app.lampan.player/.PlayerActivity;S.film=%7B%7D;S.t=' + Date.now() + ';end'; } catch (e) {}
        },
        // no answer any more: it crashed or the TV closed it in the middle of a film, or it isn't on this TV at all
        lost: function () {
            var r = this.heard, ok = Lampa.Storage.get('ln_nv_ok', '') == 1;
            if (this.known() && !this.woke) {
                // it was in front and is gone: where was the film? Never another player for this
                if (r || this.slept) { this.woke = true; this.n = 0; DEV.add('The player closed by itself: its last report'); this.wake(); return this.poll(500); }
                // a busy TV may still be starting it
                if (this.n < 40) return this.poll(250);
            }
            if (r) return this.end(Object.assign({}, r, { state: 'end', end: 'user' }));
            this.on = false;
            if (ok) Lampa.Storage.set('ln_nv_ok', 0); else Lampa.Storage.set('ln_nv_no', String(Date.now()));
            LNT.play.how = 'native player missing'; DEV.add('The native player doesn’t answer: the player app'); NP.toApp = true; Lampa.Player.play(this.data);
        },
        ask: function (t, cb) {
            if (window.LN_NV) return window.LN_NV.ask(t, cb);
            try { var n = new Lampa.Reguest(); n.timeout(1500); n.native('http://127.0.0.1:47811/r/' + t, cb, function () { cb(null); }, false, { dataType: 'text' }); } catch (e) { cb(null); }
        },
        // at start-up: a film that was running when the page went away
        recover: function () {
            var me = this, o = store('ln_nv_open'), n = 0, woke = false;
            if (!window.AndroidJS && !window.LN_NV) return;
            if (!o.t) return;
            function done() { if (store('ln_nv_open').t === o.t) Lampa.Storage.set('ln_nv_open', {}); }
            (function go() { me.ask(o.t, function (r) {
                if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                if (!r) {
                    // the TV closed the player too
                    if (++n > 12 || !me.known()) return done();
                    if (n > 1 && !woke && !me.on) { woke = true; me.wake(); }
                    return setTimeout(go, 600);
                }
                // the film is still on, in front of the new page
                if (r.state === 'play' && r.v > 13 && !r.kept) setTimeout(go, 5000); else done();
                (r.done || []).concat(r).forEach(function (x) {
                    var h = x.s && o.q && o.q[x.s + ':' + x.e] || (x === r && !r.moved ? o.h : '');
                    if (h && x.dur > 0 && x.pos > 10) try { Lampa.Timeline.update({ hash: h, percent: Math.min(x === r ? 99 : 100, Math.round(x.pos / x.dur * 100)), time: x.pos, duration: x.dur }); } catch (e) {}
                });
            }); })();
        },
        // the next one of the source's own list (a film opened on the source's page, not by Lampa N)
        following: function () {
            var l = this.list, u = this.data && this.data.url, i;
            // the same film in other dubs is no next one
            if (!l || !l.length || l.some(function (x) { return x.voice_name; }) && !l.some(function (x) { return +x.episode > 0; })) return null;
            for (i = 0; i < l.length - 1; i++) if (l[i].url === u || (l[i].title && l[i].title === this.data.title)) return typeof l[i + 1].url === 'string' ? l[i + 1] : null;
            return null;
        },
        save: function (tl, pos, dur, done) {
            if (!tl || !(dur > 0)) return;
            var p = done ? 100 : Math.min(99, Math.round(pos / dur * 100)), at = done ? dur : pos;
            tl.percent = p; tl.time = at; tl.duration = dur;
            try { if (tl.handler) tl.handler(p, at, dur); else if (tl.hash) Lampa.Timeline.update({ hash: tl.hash, percent: p, time: at, duration: dur }); } catch (e) {}
        },
        end: function (r) {
            var me = this, data = this.data, d = NP.d, ep = NP.ep, done = r.end === 'next' && r.dur && r.pos > r.dur * .85 || r.end === 'ended', next = r.end === 'next' && !GO.direct ? this.following() : null, x;
            this.on = false; clearTimeout(this.pollT); Lampa.Storage.set('ln_nv_open', {});
            // the player's version also from its last answer: on some TVs (Chromecast) Lampa's timers stand still while it plays, so its 'playing' answers are never read
            if (r.v && Lampa.Storage.get('ln_nv_ver', '') != r.v) Lampa.Storage.set('ln_nv_ver', r.v);
            if (r.v && Lampa.Storage.get('ln_nv_ok', '') != 1) Lampa.Storage.set('ln_nv_ok', 1);
            LNT.play = LNT.play || {};
            if (r.shown) qPlayed(d, r.fmt, this.cam);
            LNT.play.fmt = r.fmt; if (r.shown) { LNT.play.ms = r.ms; LNT.play.fa = r.frames + r.lost; LNT.play.fd = r.lost; }
            // the player went on to later episodes by itself
            if (r.moved && ep && r.e) {
                (r.done || []).forEach(function (q) { var i = me.item(q.s, q.e), t = i && i.timeline || (q.e === ep.e && q.s === ep.s ? data.timeline : null); me.save(t, q.pos, q.dur, q.pos > q.dur * .85); });
                x = this.item(r.s, r.e);
                if (x) { data = this.data = x; try { if (x.callback) x.callback(); } catch (e) {} }
                ep = NP.ep = { s: r.s, e: r.e, name: '', text: '' }; this.epInfo(ep);
                if (GO.direct) GO.ctx = { season: r.s, episode: r.e, name: ep.name };
            }
            if (r.shown || r.again) this.save(data.timeline, r.pos, r.dur, done);
            if (r.fit && d && d.id) { var ft = store('ln_fit'); ft[d.id] = { n: normName(r.fit), size: srcSize(), t: Date.now() }; storeSet('ln_fit', ft, 100); }
            if (r.voice && r.voice !== this.voice && r.voice !== r.fit && d && d.id) GO.keepVoice(r.voice);
            // a series keeps the dub it played in: the next episodes and any source taking over look for the same one
            else if (r.shown && ep && d && d.id && (r.voice || this.voice)) GO.keepVoice(r.voice || this.voice, true);
            if (d && d.id && this.hadList != null && r.inList !== this.hadList && inList(d) !== r.inList) toggleList(d);
            if (r.shown && r.end !== 'fail') SRC.good(r.height);
            var from = GO.at; GO.at = null;
            if (!GO.direct || !GO.obj) {
                GO.done();
                if (next) Lampa.Player.play(next.playlist ? next : Object.assign({}, next, { playlist: data.playlist }));
                else if (r.end === 'fail') try { Lampa.Noty.show(L('Видео не воспроизводится', 'This video can’t be played')); } catch (e) {}
                return;
            }
            // an episode from the source's list whose link is too old: a fresh one from the same source
            if (r.end === 'fail' && r.moved && !r.shown && r.why !== 'too big') return GO.goTo({ season: ep.s, episode: ep.e, name: ep.name });
            if (r.end === 'fail') {
                // quietly the next source, from the same second
                GO.on = true; GO.t0 = Date.now(); GO.at = from; if (r.shown) { GO.tf = GO.t0; GO.at = r.pos; }
                if (r.why === 'lower') SRC.lower(r.height);
                LNT.play.err = r.why; SRC.next(r.why);
                return;
            }
            if (r.end === 'voice' && r.extra) { GO.at = r.pos; return GO.switchVoice(r.extra); }
            if (r.end === 'next') { var a = NP.after(); if (a) return GO.goTo(a); }
            GO.home(function () {
                if (r.end !== 'episodes' && r.end !== 'more') return;
                // started from a banner: the title's own page first
                var n = 0, page = function () { var p = overOn() && NAPP.over.querySelector('.n-dp'); return p && p.n_data && p.n_data.id === d.id ? p : null; };
                if (!page()) openDetails(d);
                (function wait() {
                    var pg = page();
                    // the list is open already (the episode was picked there): it moves to where the player stopped
                    if (NAPP.eps.classList.contains('on')) { if (ep && NAPP.eps.n_goto && NAPP.eps.n_show && NAPP.eps.n_show.id === d.id) NAPP.eps.n_goto(ep.s, ep.e); return; }
                    if (pg && r.end === 'more') return openMore(pg, pg.n_data);
                    if (pg && pg.n_full) return openEps(pg.n_full, ep ? { s: ep.s, e: ep.e } : null);
                    if (++n < 50) setTimeout(wait, 100);
                })();
            });
        }
    };

