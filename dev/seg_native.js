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
            var me = this, sent = false, logo = '', left = 2;
            function go() { if (!sent) { sent = true; me.send(data, logo); } }
            function part() { if (!--left) go(); }
            clearTimeout(GO.limit); clearTimeout(this.pollT);
            if (GO.on) GO.mark('link');
            NP.who(data, false);
            this.data = data; this.on = true; this.n = 0; this.t = '';
            GO.cover(true);
            // the title's logo and the episode's name are nearly always here already
            try { logoFor(NP.d, function (u) { logo = u; part(); }); } catch (e) {}
            if (NP.ep && GO.direct) GO.names(NP.ep.s, part); else part();
            setTimeout(go, NP.ep ? 700 : 250);
        },
        film: function (data, logo) {
            var d = NP.d || {}, ep = NP.ep, full = GO.full && GO.full.id === d.id ? GO.full : null, tv = !!ep, q = data.quality, list = [], url = data.url, best = 0, cap = parseInt(Lampa.Storage.field('video_quality_default'), 10) || 2160;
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
                more: !!(GO.direct && SRC.more()), min: GO.direct ? SRC.floor() : 0, short: !!(full && full.runtime && full.runtime < 5), ru: L('ru', 'en') === 'ru'
            };
            if (d.id) o.inList = inList(d);
            return o;
        },
        send: function (data, logo) {
            if (!this.on || this.data !== data) return;
            for (var a = 'abcdefghijklmnopqrstuvwxyz0123456789', i = 0; i < 24; i++) this.t += a.charAt(Math.floor(Math.random() * 36));
            var o = this.film(data, logo);
            LNT.play = LNT.play || {}; LNT.play.how = 'native';
            this.hadList = o.inList;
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
                    if (r && r.state === 'play') me.n = 0;
                    // it never opened: not on this TV
                    else if (++me.n > 14) { me.on = false; Lampa.Storage.set('ln_nv_no', String(Date.now())); LNT.play.how = 'native player missing'; NP.toApp = true; Lampa.Player.play(me.data); return; }
                    me.poll(250);
                }
                if (window.LN_NV) return window.LN_NV.ask(t, got);
                try { var n = new Lampa.Reguest(); n.timeout(1500); n.native('http://127.0.0.1:47811/r/' + t, got, function () { got(null); }, false, { dataType: 'text' }); } catch (e) { got(null); }
                setTimeout(function () { got(null); }, 2500);
            }, ms);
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
            this.on = false; clearTimeout(this.pollT);
            LNT.play = LNT.play || {};
            LNT.play.fmt = r.fmt; if (r.shown) { LNT.play.ms = r.ms; LNT.play.fa = r.frames + r.lost; LNT.play.fd = r.lost; }
            if (r.shown && r.dur > 0 && tl) {
                var p = done ? 100 : Math.min(99, Math.round(r.pos / r.dur * 100)), at = done ? r.dur : r.pos;
                tl.percent = p; tl.time = at; tl.duration = r.dur;
                try { if (tl.handler) tl.handler(p, at, r.dur); else if (tl.hash) Lampa.Timeline.update({ hash: tl.hash, percent: p, time: at, duration: r.dur }); } catch (e) {}
            }
            if (d && d.id && this.hadList != null && r.inList !== this.hadList && inList(d) !== r.inList) toggleList(d);
            if (r.shown && r.end !== 'fail') SRC.good(r.height);
            GO.at = null;
            if (!GO.direct || !GO.obj) {
                GO.done();
                if (next) Lampa.Player.play(next.playlist ? next : Object.assign({}, next, { playlist: data.playlist }));
                else if (r.end === 'fail') try { Lampa.Noty.show(L('Видео не воспроизводится', 'This video can’t be played')); } catch (e) {}
                return;
            }
            if (r.end === 'fail') {
                // quietly the next source, from the same second
                GO.on = true; GO.t0 = Date.now(); if (r.shown) { GO.tf = GO.t0; GO.at = r.pos; }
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

