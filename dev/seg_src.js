    /* ── The source engine: which source of a provider (MODS's, BWA, Filmix…) a film starts from ──
       Runs behind the film's picture. The provider's own "Source" list is opened there, read and pressed:
       MODS's own source, then the second and third from Settings (FXpro, ManGo) – never weighed against each other or the rest –,
       then the others by quality. One of the others that turns out to have fewer lines than another promises is left before its picture shows.
       A source that has nothing, won't start, plays silently or keeps stopping is left for the next one;
       after the provider's last source come the other providers, and last the player app (EMBER). */
    var SRC_TILE = '.online_modss.selector, .online-prestige.selector, .online.selector, .season-episode.selector, [class*="-lcard"].selector';
    var PROVIDERS = ['mods', 'bwa', 'filmix'];

    function store(k) { var o = Lampa.Storage.get(k, '{}') || {}; if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { o = {}; } } return o; }
    // keeps the newest n entries ({t: time} in each)
    function storeSet(k, o, n) {
        var ids = Object.keys(o);
        if (ids.length > n) { ids.sort(function (a, b) { return (o[a].t || 0) - (o[b].t || 0); }); ids.slice(0, ids.length - n).forEach(function (i) { delete o[i]; }); }
        Lampa.Storage.set(k, o);
    }
    // the texts inside an element, kept apart ("FHD" + "Winmedia" must not become one word)
    // a copy filmed in a cinema (or from its projector): marked down when choosing, shown as a TS box in the player
    var CAM = /(^|[^a-z\u0430-\u044f])(ts|hdts|tc|hdtc|cam|camrip|hdcam|telesync|telecine|\u044d\u043a\u0440\u0430\u043d\u043a\S*)([^a-z\u0430-\u044f]|$)/i;
    function words(el) {
        var out = [];
        (function walk(n) { for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) { var t = c.nodeValue.trim(); if (t) out.push(t); } else if (c.nodeType === 1) walk(c); } })(el);
        return out.join(' ');
    }
    function qOf(s) {
        s = ' ' + String(s).toLowerCase().replace(/[^a-zа-я0-9]+/g, ' ') + ' ';
        if (/ (4k|uhd|2160p?) /.test(s)) return 2160;
        if (/ (2k|1440p?) /.test(s)) return 1440;
        if (/ (fhd|full hd|1080p?) /.test(s)) return 1080;
        if (/ (hd|720p?) /.test(s)) return 720;
        return / (sd|480p?|360p?) /.test(s) ? 480 : 0;
    }

    /* Dev mode (Settings → Watching): every decision of the engine, live over the film's picture and then in the player. Names only, never links. */
    var DEV = {
        log: [],
        on: function () { return bool(field('ln_dev')); },
        clear: function () { this.log = []; this.draw(); },
        add: function (s) {
            this.log.push(((Date.now() - (GO.tf || Date.now())) / 1000).toFixed(1) + '  ' + String(s).replace(/https?:\/\/\S+/g, 'link').slice(0, 400));
            if (this.log.length > 60) this.log.shift();
            this.draw();
        },
        draw: function () {
            var c = document.querySelector('.n-load'), e = c && c.querySelector('.n-dev');
            if (!c || !this.on()) { if (e) e.parentNode.removeChild(e); return; }
            if (!e) { e = document.createElement('div'); e.className = 'n-dev'; c.appendChild(e); }
            e.innerHTML = '<b>' + esc(L('Режим разработчика · выбор источника', 'Dev mode · choosing a source')) + '</b>' + this.log.slice(-14).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
        }
    };
    // what was learnt with the web player (it couldn't play MODS's files) says nothing about the native one
    function srcFresh() {
        if (String(Lampa.Storage.get('ln_src_v', '')) === '9') return;
        ['ln_src_best', 'ln_src_stat', 'ln_src_real', 'ln_src_no'].forEach(function (k) { Lampa.Storage.set(k, {}); });
        Lampa.Storage.set('ln_src_v', '9');
    }
    // the best quality wanted: the one chosen in Lampa's settings, else all there is (Lampa's own default is 1080p)
    function qCap() {
        var own = parseInt(Lampa.Storage.get('video_quality_default', ''), 10);
        return own || ((window.AndroidJS || window.LN_NV) && NV.can() ? 2160 : parseInt(Lampa.Storage.field('video_quality_default'), 10) || 2160);
    }

    // the order from Settings → Watching
    function srcOrder() { var o = ['mods s']; [field('ln_second'), field('ln_third'), 'fxpro', 'mango'].forEach(function (x) { x = String(x || ''); if (x && o.indexOf(x) < 0) o.push(x); }); return o; }
    function srcFast() { return field('ln_first') === 'fast'; }
    // the biggest file of MODS's in GB; 0: any
    function srcSize() { return parseInt(field('ln_size'), 10) || 0; }
    // another order or size: what was learnt under the old one doesn't count
    function srcForget() { ['ln_src_best', 'ln_src_no'].forEach(function (k) { Lampa.Storage.set(k, {}); }); }

    var SRC = {
        // a new film or episode; keep: the same search goes on with another provider
        begin: function (prov, keep) {
            this.menu = false; srcFresh();
            if (!keep) DEV.clear();
            DEV.add((keep ? 'Next provider: ' : 'Provider from Settings: ') + prov);
            if (keep && this.E) { this.E.prov = prov; this.E.list = null; this.E.cur = null; return; }
            this.E = { prov: prov, provs: PROVIDERS.filter(function (p) { return p !== prov && !(prov === 'online' && p === 'filmix'); }), list: null, cur: null, tried: {}, seen: {}, low: null, app: null, n: 0 };
        },
        id: function () { var d = GO.d || {}; return (isTv(d) ? 't' : 'm') + d.id; },
        key: function (name) { return this.E.prov + '|' + normName(name); },
        button: function (R) { var b = R.querySelector('.filter--sort'); return b && !b.classList.contains('hide') ? b : null; },
        shown: function (R) { var b = this.button(R), v = b && b.querySelector('div'); return v ? v.textContent.trim() : ''; },

        // opens a list of the page and hands over its lines; null: there is none
        open: function (btn, cb) {
            var me = this, n = 0, my = GO.t0;
            if (!btn) return cb(null);
            this.menu = true;
            try { $(btn).trigger('hover:enter'); } catch (e) {}
            (function look() {
                if (GO.t0 !== my || !GO.on) { me.menu = false; return; }
                var l = document.body.classList.contains('selectbox--open') ? Array.prototype.slice.call(document.querySelectorAll('.selectbox .selectbox-item, .selectbox-item')) : [];
                if (l.length) return cb(l);
                if (++n < 25) setTimeout(look, 80); else { me.menu = false; cb(null); }
            })();
        },
        shut: function () {
            try { if (document.body.classList.contains('selectbox--open')) Lampa.Select.close(); } catch (e) {}
            this.menu = false;
        },
        press: function (el) {
            var me = this;
            try { $(el).trigger('hover:focus'); $(el).trigger('hover:enter'); } catch (e) {}
            setTimeout(function () { me.menu = false; }, 350);
        },

        read: function (items) {
            var me = this, real = store('ln_src_real'), stat = store('ln_src_stat'), best = store('ln_src_best')[this.id()], now = Date.now(), day = 864e5;
            var cap = qCap(), order = srcOrder(), fast = srcFast();
            if (best && (best.p !== this.E.prov || now - best.t > 7 * day)) best = null;
            return items.map(function (el, i) {
                var nm = el.querySelector('.modss-src-name') || el.querySelector('.selectbox-item__title') || el, name = (nm.className && /src-name/.test(nm.className) ? nm.textContent : words(nm)).trim();
                var all = words(el), q = qOf(all), lang = Array.prototype.map.call(el.querySelectorAll('[title]'), function (x) { return x.getAttribute('title'); }).join(' ').toLowerCase();
                var k = me.key(name), r = real[me.id() + '|' + k], st = stat[k], o = { el: el, name: name, k: k, said: q };
                if (r && now - r.t < 30 * day && (!q || r.h < q)) q = r.h;
                o.q = Math.min(q || 1080, Math.max(cap, 720));
                // a list that names its languages, and Russian isn't one of them (or a source with UA in its name)
                o.far = (lang ? !/рус|rus/.test(lang) : /^ua|[( ]ua[) ]?$|^uk/i.test(name)) || /uaflix|eneida|uakino|kinoukr|ashdi|tortuga|uafilm/i.test(name);
                o.weak = !!(st && now - st.t < 7 * day && st.bad > (st.ok || 0));
                o.won = !!(best && best.s === k);
                o.ord = order.indexOf(normName(name)); if (me.E.prov !== 'mods' || o.ord < 0) o.ord = 10 + i;
                o.last = fast && o.ord === 0; o.known = !!r;
                return o;
            }).filter(function (o) { return o.name; }).map(function (o, i, l) {
                // the owner's first source (MODS's) always goes first when nobody promises more, unless it failed for this very title in the last two hours
                o.top = o.ord === 0 && !fast && !o.far && !me.failed(o.k) && !l.some(function (x) { return !x.far && x.q > o.q; });
                // the second and third from Settings, in that order, whatever quality the others promise: the owner knows which is better
                o.line = (o.ord === 1 || o.ord === 2) && !o.far && !me.failed(o.k) ? 3 - o.ord : 0;
                return o;
            }).sort(function (a, b) {
                // Ukrainian sound only when nothing else is left (Tony), even after a source that worked last time
                return (a.far - b.far) || (a.last - b.last) || (b.top - a.top) || (b.line - a.line) || (b.won - a.won) || (a.far - b.far) || (b.q - a.q) || (a.weak - b.weak) || (a.ord - b.ord);
            });
        },

        // is it the owner's first source that plays now
        first: function () { var E = this.E, c = E && E.cur; return !!(c && E.prov === 'mods' && normName(c.name).indexOf('mods s') === 0); },
        failed: function (k) { var x = store('ln_src_no')[this.id() + '|' + k]; return !!(x && Date.now() - x.t < (x.why === 'too big' ? 7 * 864e5 : 72e5)); },

        // choose on this page: done(true) when the right source is on it already, done(false) when another one was pressed or nothing is left
        choose: function (R, done) {
            var me = this, E = this.E, my = GO.t0;
            function next0(l) { return l.some(function (o) { return o.won || o.q >= 2160; }); }
            this.open(this.button(R), function (items) {
                if (!items) { if (!E.list) E.list = []; return done(!E.n++); }
                var l = me.read(items), cur = normName(me.shown(R)), next = l.filter(function (o) { return !E.tried[o.k]; })[0];
                // MODS's fills in the quality marks a moment after its list is there
                if (E.prov === 'mods' && !E.re && !next0(l)) { E.re = 1; me.shut(); return setTimeout(function () { if (GO.on && GO.t0 === my) me.choose(R, done); }, 1200); }
                E.list = l;
                DEV.add(l.length + ' sources, in the order they are tried: ' + l.map(function (o) { return o.name + ' ' + (o.said || '?') + (o.q !== o.said && o.said ? '→' + o.q : '') + (o.won ? ' (worked last time)' : '') + (o.weak ? ' (failed lately)' : '') + (o.last ? ' (Fast start: last)' : '') + (o.far ? ' (not Russian)' : '') + (E.tried[o.k] ? ' (tried)' : ''); }).join(', '));
                // everything was tried: a source that only had less than it said is better than none
                if (!next && E.low) { next = l.filter(function (o) { return o.k === E.low.k; })[0]; E.last = true; E.low = null; }
                if (!next) { me.shut(); return setTimeout(function () { if (GO.on && GO.t0 === my) me.over('none'); }, 150); }
                E.cur = next; E.n++; DEV.add('Trying ' + next.name + ' ' + (next.said || '?') + ': ' + (next.top ? 'your first source, and nobody promises more' : next.won ? 'worked last time' : next.line ? (next.line === 2 ? 'second' : 'third') + ' in your Settings' : E.last ? 'best of what was left' : Object.keys(E.tried).length ? 'next in order' : 'first in order')); LNT.play.srcs = (LNT.play.srcs || []).concat(next.name + ' ' + (next.q || '?'));
                if (cur && cur === normName(next.name).slice(0, cur.length)) { me.shut(); return setTimeout(function () { done(true); }, 120); }
                me.press(next.el); done(false);
            });
        },
        // a minute and a half is enough
        late: function () { return Date.now() - GO.tf > 90000; },
        more: function () {
            var E = this.E;
            if (!E || E.last || !GO.direct || !GO.obj || E.n > 9) return false;
            return !E.list || E.list.some(function (o) { return !E.tried[o.k]; }) || !!E.low || E.provs.length > 0;
        },
        // this source didn't do: the next one (the page of the source is still open behind the picture)
        next: function (why) {
            var E = this.E, c = E && E.cur, st;
            if (!E) return GO.fail(why);
            DEV.add((c ? c.name : 'This source') + ' left: ' + why);
            LNT.play.srcs = (LNT.play.srcs || []).concat('(' + why + ')');
            if (c) {
                E.tried[c.k] = 1;
                var no = store('ln_src_no'); no[this.id() + '|' + c.k] = { t: Date.now(), why: why }; storeSet('ln_src_no', no, 60);
                if (why !== 'none' && why !== 'lower' && why !== 'too big') { st = store('ln_src_stat'); var s = st[c.k] || (st[c.k] = { ok: 0, bad: 0 }); s.bad++; s.t = Date.now(); storeSet('ln_src_stat', st, 80); }
            }
            else if (GO.obj) E.tried[this.key(this.shown(GO.root(GO.obj)))] = 1;
            var b = store('ln_src_best'), id = this.id();
            if (b[id] && (!c || b[id].s === c.k)) { delete b[id]; storeSet('ln_src_best', b, 200); }
            E.list = E.list && E.list.length ? E.list : null;
            if (this.late()) { if (!E.low || !E.list) return this.over(why); E.list.forEach(function (o) { E.tried[o.k] = 1; }); }
            if (E.n > 9 || !this.button(GO.root(GO.obj))) return this.over(why);
            GO.again();
        },
        // nothing left at this provider
        over: function (why) {
            var E = this.E, p;
            if (!GO.on) return;
            if (!this.late() && (p = E.provs.shift())) return GO.hop(p);
            // last: the player app with the first stream the TV's own player refused (started from Lampa N's page, so its Back ends there)
            if (E.app && window.AndroidJS) { var d = E.app; E.app = null; GO.home(function () { NP.launchApp(d); }, true); return; }
            if (E.app) why = 'play';
            GO.fail(why === 'none' && E.n < 2 ? 'none' : why);
        },
        // the film runs: remember what worked, and what the source really had
        good: function (h) {
            var E = this.E, c = E && E.cur, st, b;
            if (!E || !GO.direct) return;
            if (!c && GO.obj) { var nm = this.shown(GO.root(GO.obj)); if (nm) c = { k: this.key(nm), name: nm, said: 0 }; }
            if (!c) return;
            st = store('ln_src_stat'); var s = st[c.k] || (st[c.k] = { ok: 0, bad: 0 }); s.ok++; s.bad = Math.max(0, s.bad - 1); s.t = Date.now(); storeSet('ln_src_stat', st, 80);
            b = store('ln_src_best'); var was = b[this.id()];
            // m: sources that come before this one in Settings (MODS's when it promises no less, the second before the third): they get their turn again next time
            var cl = (E.list || []).filter(function (o) { return o.k === c.k; })[0], line = cl ? cl.line : 0;
            b[this.id()] = { p: E.prov, s: c.k, n: c.name, h: h, t: Date.now(), m: E.list ? E.list.filter(function (o) { return o.k !== c.k && !o.far && !o.last && (o.ord === 0 && !E.list.some(function (x) { return !x.far && x.q > o.q; }) || o.line > line); }).map(function (o) { return o.k; }) : was && was.m || [] }; storeSet('ln_src_best', b, 200);
            LNT.play.src = E.prov + ' · ' + c.name;
        },
        // the lines this source should have: what it said, or (it said nothing) the best another one promises
        due: function () {
            var E = this.E, c = E && E.cur, q = 0;
            if (!c || E.last || !E.list || c.line) return 0;
            E.list.forEach(function (o) { if (!E.tried[o.k] && o !== c && !o.far && !o.last && o.q > q) q = o.q; });
            return c.said ? (q > c.said * .74 ? c.said : 0) : c.line ? q : 0;
        },
        // before the picture shows: this source has clearly less than that
        lower: function (h) {
            var E = this.E, c = E && E.cur, due = this.due();
            if (!c || !h || !GO.direct || !(due || c.said) || h > (due || c.said) * .75) return false;
            var r = store('ln_src_real'); r[this.id() + '|' + c.k] = { h: h, t: Date.now() }; storeSet('ln_src_real', r, 200);
            if (c.line || E.last || !E.list || !E.list.some(function (o) { return !E.tried[o.k] && o !== c && !o.far && o.q > h * 1.2; })) return false;
            if (!E.low || E.low.h < h) E.low = { k: c.k, h: h };
            return true;
        },
        // the fewest lines worth showing
        floor: function () { return Math.round(this.due() * .74); },
        // a season in the page's own filter (providers without season buttons)
        season: function (R, s, cb) {
            var me = this, btn = R.querySelector('.filter--filter'), my = GO.t0;
            if (!btn || btn.classList.contains('hide')) return cb();
            this.open(btn, function (items) {
                var it = (items || []).filter(function (x) { return /сезон|season/i.test(words(x)); })[0];
                if (!it) { me.shut(); return cb(); }
                try { $(it).trigger('hover:enter'); } catch (e) {}
                setTimeout(function () {
                    if (GO.t0 !== my) return;
                    var l = Array.prototype.slice.call(document.querySelectorAll('.selectbox-item')), hit = l.filter(function (x) { var m = words(x).match(/(\d+)/); return m && +m[1] === +s; })[0];
                    if (hit) try { $(hit).trigger('hover:enter'); } catch (e) {}
                    setTimeout(function () { me.shut(); cb(); }, 300);
                }, 250);
            });
        }
    };

