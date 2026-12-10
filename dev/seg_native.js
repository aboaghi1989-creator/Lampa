    /* ── The native player (player/, app.lampan.player): the film is drawn straight on the panel, in its own resolution ──
       The page chooses the source and hands the film over in an intent link. The app's window is see-through until its first
       picture, so the film's starting picture stays up; how it ended is asked at http://127.0.0.1:47811/r/<token>.
       The page's timers stand still while the app is in front. LN_NV: the tests' stand-in. */
    var NV = {
        on: false, data: null,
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
        film: function (data, logo) {
            var d = NP.d || {}, ep = NP.ep, full = GO.full && GO.full.id === d.id ? GO.full : null, tv = !!ep, q = data.quality, list = [], url = data.url, best = 0, cap = qCap();
            var mine = !!(GO.direct && d.id), info = ep && GO.eps && GO.eps.id === d.id && GO.eps[ep.s] ? GO.eps[ep.s][ep.e] : null, age = full ? ageOf(full, tv) : '';
            if (info) { ep.name = info.name || ep.name; ep.text = info.overview || ''; }
            if (q && typeof q === 'object') Object.keys(q).forEach(function (n) {
                var u = typeof q[n] === 'object' && q[n] ? q[n].url : q[n], h = parseInt(n, 10) || 0;
                if (typeof u !== 'string' || !u) return;
                list.push({ n: n, u: u });
                if (h > best && h <= cap + 50) { best = h; url = u; }
            });
            function bits(html) { return html.replace(/<\/span>/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(function (x) { var e = document.createElement('i'); e.innerHTML = x; return e.textContent.trim(); }).filter(Boolean); }
            var meta = bits(metaHtml(full || d) + (full ? lengthBits(full, tv).filter(function (x) { return x.indexOf('n-age') < 0; }).join('') : ''));
            var o = {
                t: this.t, id: d.id ? (tv ? 't' : 'm') + d.id : '', title: titleOf(d) || String(data.title || '').replace(/<[^>]+>/g, ''), logo: logo || '',
                line: ep ? L('С', 'S') + ep.s + L(': Э', ': E') + ep.e + (ep.name ? L(' «' + ep.name + '»', ' “' + ep.name + '”') : '') : '',
                heading: ep ? ep.e + '. ' + (ep.name || L('Серия ', 'Episode ') + ep.e) : '', tag: ep ? L(' С', ' S') + ep.s + L(':Э', ':E') + ep.e : '',
                meta: meta, age: /^\d+$/.test(age) ? age + '+' : age, ageWhy: full && age ? ageWhy(full, tv) : '', text: (ep && ep.text) || d.overview || '',
                url: url, q: list, reserve: typeof data.url_reserve === 'string' && url === data.url ? data.url_reserve : '', headers: data.headers && typeof data.headers === 'object' ? data.headers : {},
                subs: (data.subtitles && data.subtitles.length ? data.subtitles : []).map(function (s) { return { label: String(s.label || s.name || '').replace(/<[^>]+>/g, ''), url: s.url }; }).filter(function (s) { return typeof s.url === 'string'; }),
                pos: GO.at != null && GO.direct ? GO.at : NP.resume || 0, segments: data.segments && typeof data.segments === 'object' ? data.segments : {},
                voices: GO.direct && !GO.ctx ? GO.voices : [], voice: GO.direct ? GO.voice || '' : data.voice_name || '',
                lang: /оригинал|original|\beng\b/i.test(GO.direct && GO.voice || data.voice_name || '') ? ['en', 'ru'] : ['ru', 'en'],
                next: GO.direct ? !!NP.after() : !!this.following(), episodes: !!(ep && mine), moreLike: mine,
                more: !!(GO.direct && SRC.more()), wait: GO.direct && SRC.E && SRC.E.cur && SRC.E.cur.ord === 0 ? 45 : 0, min: GO.direct ? SRC.floor() : 0, short: !GO.direct || !!(ep ? info && info.runtime && info.runtime < 5 : full && full.runtime && full.runtime < 5), ru: L('ru', 'en') === 'ru'
            };
            if (d.id) o.inList = inList(d);
            if (DEV.on()) o.dev = this.dev(data, o);
            return o;
        },
        dev: function (data, o) {
            var E = SRC.E, c = GO.direct && E && E.cur, v = data.voiceovers, pl = data.playlist || this.list, n = pl && pl.length;
            DEV.add('Link: ' + (o.q.length ? o.q.map(function (x) { return x.n; }).join(', ') : 'one quality') + ' · ' + (v && v.length ? v.length + ' dubs: ' + v.slice(0, 12).map(function (x) { return [x.language, x.name, x.label, x.title].filter(Boolean).join(' '); }).join(', ') : 'no list of dubs') + ' · ' + o.subs.length + ' subtitles' + (n ? ' · list of ' + n + ' (' + typeof pl[Math.min(1, n - 1)].url + ')' : ''));
            DEV.add('Fields: ' + Object.keys(data).join(', '));
            DEV.add('Named: ' + [data.title, data.voice_name, 's' + data.season + 'e' + data.episode, data.balanser, data.source].join(' ; ') + ' · tracks: ' + JSON.stringify(data.translate || '').slice(0, 260));
            if (n) DEV.add('List: ' + pl.slice(0, 5).map(function (x) { return [x.title, x.voice_name, 's' + x.season + 'e' + x.episode, typeof x.url, x.quality && typeof x.quality === 'object' ? Object.keys(x.quality).join('/') : ''].join(';'); }).join(' | '));
            return [(GO.direct && E ? E.prov + ' → ' : '') + (c ? c.name : o.title), c ? (c.said ? 'Promised ' + c.said + 'p' : 'No quality promised') + (c.ord === 0 ? ', first in your order' : '') : 'Not chosen by the engine', 'Dub: ' + (o.voice || 'not named by the source')].concat(DEV.log.slice(-30));
        },
        send: function (data, logo) {
            if (!this.on || this.data !== data) return;
            for (var a = 'abcdefghijklmnopqrstuvwxyz0123456789', i = 0; i < 24; i++) this.t += a.charAt(Math.floor(Math.random() * 36));
            var o = this.film(data, logo);
            LNT.play = LNT.play || {}; LNT.play.how = 'native';
            this.hadList = o.inList;
            this.heard = null; this.away = 0;
            // if the page itself dies behind the film, the place is picked up at the next start
            if (data.timeline && data.timeline.hash) Lampa.Storage.set('ln_nv_open', { t: this.t, h: data.timeline.hash });
            if (window.LN_NV) window.LN_NV.launch(o);
            else try { window.location.href = 'intent://film#Intent;component=app.lampan.player/.PlayerActivity;S.film=' + encodeURIComponent(JSON.stringify(o)) + ';end'; } catch (e) {}
            this.poll(300);
        },
        poll: function (ms) {
            var me = this, t = this.t;
            clearTimeout(this.pollT);
            this.pollT = setTimeout(function () {
                if (!me.on || me.t !== t) return;
                var heard = false;
                function got(r) {
                    if (heard || !me.on || me.t !== t) return;
                    heard = true;
                    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                    if (r && r.state === 'end') return me.end(r);
                    if (r && r.state === 'play') {
                        me.n = 0; me.heard = r;
                        if (Lampa.Storage.get('ln_nv_ok', '') != 1) Lampa.Storage.set('ln_nv_ok', 1);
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
        // no answer any more: closed by the TV in the middle of a film, or not on this TV at all
        lost: function () {
            var r = this.heard, ok = Lampa.Storage.get('ln_nv_ok', '') == 1;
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
            var o = store('ln_nv_open');
            if (!o.t || (!window.AndroidJS && !window.LN_NV)) return;
            Lampa.Storage.set('ln_nv_open', {});
            this.ask(o.t, function (r) {
                if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                if (r && r.dur > 0 && r.pos > 10) try { Lampa.Timeline.update({ hash: o.h, percent: Math.min(99, Math.round(r.pos / r.dur * 100)), time: r.pos, duration: r.dur }); } catch (e) {}
            });
        },
        // the next one of the source's own list (a film opened on the source's page, not by Lampa N)
        following: function () {
            var l = this.data && this.data.playlist, u = this.data && this.data.url, i;
            if (!l || !l.length) return null;
            for (i = 0; i < l.length - 1; i++) if (l[i].url === u || (l[i].title && l[i].title === this.data.title)) return typeof l[i + 1].url === 'string' ? l[i + 1] : null;
            return null;
        },
        end: function (r) {
            var data = this.data, tl = data.timeline, d = NP.d, ep = NP.ep, done = r.end === 'next' && r.dur && r.pos > r.dur * .85 || r.end === 'ended', next = r.end === 'next' && !GO.direct ? this.following() : null;
            this.on = false; clearTimeout(this.pollT); Lampa.Storage.set('ln_nv_open', {});
            LNT.play = LNT.play || {};
            LNT.play.fmt = r.fmt; if (r.shown) { LNT.play.ms = r.ms; LNT.play.fa = r.frames + r.lost; LNT.play.fd = r.lost; }
            if ((r.shown || r.again) && r.dur > 0 && tl) {
                var p = done ? 100 : Math.min(99, Math.round(r.pos / r.dur * 100)), at = done ? r.dur : r.pos;
                tl.percent = p; tl.time = at; tl.duration = r.dur;
                try { if (tl.handler) tl.handler(p, at, r.dur); else if (tl.hash) Lampa.Timeline.update({ hash: tl.hash, percent: p, time: at, duration: r.dur }); } catch (e) {}
            }
            if (d && d.id && this.hadList != null && r.inList !== this.hadList && inList(d) !== r.inList) toggleList(d);
            if (r.shown && r.end !== 'fail') SRC.good(r.height);
            var from = GO.at; GO.at = null;
            if (!GO.direct || !GO.obj) {
                GO.done();
                if (next) Lampa.Player.play(next.playlist ? next : Object.assign({}, next, { playlist: data.playlist }));
                else if (r.end === 'fail') try { Lampa.Noty.show(L('Видео не воспроизводится', 'This video can’t be played')); } catch (e) {}
                return;
            }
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
                    if (NAPP.eps.classList.contains('on')) return;
                    if (pg && r.end === 'more') return openMore(pg, pg.n_data);
                    if (pg && pg.n_full) return openEps(pg.n_full, ep ? { s: ep.s, e: ep.e } : null);
                    if (++n < 50) setTimeout(wait, 100);
                })();
            });
        }
    };

