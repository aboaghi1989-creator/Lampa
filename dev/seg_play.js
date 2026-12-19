
    /* ── Direct play: a film or an episode starts from Lampa N without showing a source's page ──
       The source (MODS's, Filmix, BWA, Online…) still opens and works, behind the film's picture and a ring;
       GO presses the right line there. If it can't, the user is back in Lampa N with a choice. */
    function srcName() { var v = (LN_PARAMS.ln_play_src.values || {})[playSource()]; return v || playSource(); }
    function normName(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim(); }
    // a dub's own name, without the words every dub has: "MVO [NewStudio]" and "NewStudio" are the same dub
    var DUB_WORDS = ' mvo dvo avo vo rus ru eng en ukr ua многоголосый многоголосая многоголосое двухголосый двухголосая одноголосый одноголосая закадровый закадровая профессиональный профессиональная любительский любительская озвучка озвучание перевод ac3 eac3 aac dts truehd atmos kbps ch ';
    function dubKey(s) { return normName(s).split(' ').filter(function (w) { return w && DUB_WORDS.indexOf(' ' + w + ' ') < 0 && !/^\d+$/.test(w); }).join(' '); }
    function sameDub(a, b) {
        if (!a || !b) return false;
        if (normName(a) === normName(b)) return true;
        var x = dubKey(a), y = dubKey(b), s = x.length < y.length ? x : y, l = s === x ? y : x;
        return !!s && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0;
    }
    // Ukrainian sound: only when there is nothing else (Tony). "+UKR" is a Russian dub with a Ukrainian track besides
    function isUkr(s) { s = String(s || ''); return /укра|україн|ukr|(^|[^a-z])ua([^a-z]|$)/i.test(s) && !/\+\s*(ukr|укр|ua)/i.test(s); }

    // while a film is starting only Back works: other keys would move and press things on the source's hidden page
    (function () {
        var eaten = {};
        function eat(e) { e.stopImmediatePropagation(); e.preventDefault(); }
        window.addEventListener('keydown', function (e) {
            if ((GO.on || GO.hopping || NV.on) && !NP.on && !/^(8|27|88|461|10009)$/.test(String(e.keyCode)) && !document.body.classList.contains('selectbox--open')) { eaten[e.keyCode] = 1; eat(e); }
            else eaten[e.keyCode] = 0;
        }, true);
        window.addEventListener('keyup', function (e) { if (eaten[e.keyCode]) { eaten[e.keyCode] = 0; eat(e); } }, true);
    })();

    var GO = {
        on: false, d: null, ctx: null, obj: null, voices: [], dubs: [], dub: '',
        // keep: the same search goes on at another provider
        start: function (d, ctx, prov, keep) {
            this.on = true; this.d = d; this.ctx = ctx && ctx.episode != null ? ctx : null; this.obj = null; this.voices = []; this.dubs = []; this.dub = this.want = this.line = ''; this.ext = 0;
            this.t0 = Date.now(); this.direct = true;
            if (!keep) { this.tf = this.t0; this.full = null; LNT.play = { src: prov, how: 'looking', t: [] }; }
            SRC.begin(prov, keep);
            var me = this, my = this.t0;
            if (!this.full) tmdb(fullUrl(d), function (f) { if (me.d === d) me.full = f; });
            if (!keep) this.at = null;
            this.names();
            this.cover(true);
            this.wait(45000, 'slow');
        },
        // the episodes' names and texts, for the player
        names: function (season, cb) {
            var d = this.d, s = season || (this.ctx && this.ctx.season), e;
            if (!s || !d || !d.id) { if (cb) cb(); return; }
            e = this.eps && this.eps.id === d.id ? this.eps : (this.eps = { id: d.id });
            if (e[s]) { if (cb) cb(); return; }
            tmdb('tv/' + d.id + '/season/' + s, function (j) { var m = {}; ((j && j.episodes) || []).forEach(function (q) { m[q.episode_number] = q; }); e[s] = m; if (cb) cb(); });
        },
        // nothing happened for this long: the next source, or the choice
        wait: function (ms, why) {
            var me = this, my = this.t0;
            clearTimeout(this.limit);
            this.limit = setTimeout(function () { if (me.on && me.t0 === my && !NP.on) { if (me.obj && SRC.more()) SRC.next(why); else SRC.over(why); } }, ms);
        },
        // the film's picture, dimmed, and after a moment the ring (Netflix)
        cover: function (on) {
            loadCover(on, true);
            var c = document.querySelector('.n-load');
            if (!c) return;
            c.classList.toggle('is-film', !!on);
            if (!on) return;
            var src = this.d ? PIC.src(backdrop(this.d, 'w1280')) : '';
            c.querySelector('.n-load__bg').style.backgroundImage = src ? 'url("' + src + '")' : '';
        },
        // how long each step took (shown in About)
        mark: function (w) { if (w === 'page') DEV.add('The source’s page is open'); if (LNT.play && LNT.play.t) LNT.play.t.push(w + ' ' + ((Date.now() - this.tf) / 1000).toFixed(1)); },
        done: function () { this.on = false; clearTimeout(this.limit); this.cover(false); },
        root: function (obj) { var r = obj && obj.activity && obj.activity.render ? obj.activity.render() : null; r = r && r.jquery ? r[0] : r; return r || document; },
        // a page of the source opened
        page: function (obj) {
            if (!this.on || NP.on) return;
            // Lampa has one online source only and opened it again: nothing new here
            var E = SRC.E, c = obj && obj.component;
            if (E.hop && !E.named && E.seen[c]) { this.obj = obj; SRC.over('none'); return; }
            E.seen[c] = 1; E.named = false;
            this.obj = obj; this.mark('page'); this.run(obj);
        },
        again: function () { this.run(this.obj, true); },
        // first the source (SRC), then the film's or the episode's line on its page
        run: function (obj, change) {
            var me = this, my = this.t0, tok = this.tok = (this.tok || 0) + 1, n = 0, seen = 0, ready = 0, seasonTry = 0, lastTry = 0, ctx = this.ctx, E = SRC.E, dubbed = 0;
            var chosen = !change && !!(E && E.cur);
            this.wait(45000, 'slow');
            function old(on) { Array.prototype.forEach.call(me.root(obj).querySelectorAll(SRC_TILE), function (t) { t.n_old = on; }); }
            function choose() {
                chosen = true; old(true);
                SRC.choose(me.root(obj), function (same) { if (same) old(false); n = 0; seen = 0; seasonTry = 0; lastTry = 0; look(); });
            }
            function look() {
                if (!me.on || me.t0 !== my || me.tok !== tok || NP.on || me.obj !== obj) return;
                var a = Lampa.Activity.active && Lampa.Activity.active();
                if (a !== obj) return;
                if (SRC.menu) { setTimeout(look, 150); return; }
                // the source asks something itself: show it
                if (document.body.classList.contains('selectbox--open')) {
                    if (me.answer()) { setTimeout(look, 600); return; }
                    if (SRC.more()) { SRC.shut(); SRC.next('asks something'); return; }
                    LNT.play.how = 'source asked'; me.done(); return;
                }
                var R = me.root(obj), all = Array.prototype.slice.call(R.querySelectorAll(SRC_TILE)).filter(function (t) { return !t.n_old; });
                var files = all.filter(function (t) { return !/folder/.test(t.className); }), dirs = all.filter(function (t) { return /folder/.test(t.className); });
                if (!chosen) {
                    var btn = SRC.button(R), b = store('ln_src_best')[SRC.id()], now = btn && SRC.shown(R);
                    if (change) return choose();
                    // what worked for this title last time is on the page already
                    if (b && now && b.p === E.prov && b.s === SRC.key(now) && [].concat(b.m === true ? [SRC.key("MODS's")] : b.m || []).every(function (k) { return SRC.failed(k); }) && Date.now() - b.t < 7 * 864e5) { chosen = true; E.cur = { k: b.s, name: now, said: 0 }; DEV.add('Trying ' + now + ': worked last time and is on the page already'); }
                    else if (files.length || dirs.length || n > 30) {
                        if (btn && ++ready > 1) return choose();
                        if (!btn && ++ready > 3) chosen = true; // a provider without a list
                    }
                    if (!chosen) { if (++n < 75) setTimeout(look, 200); else SRC.next('none'); return; }
                }
                var pick = null;
                if (dubbed && !all.length && Date.now() - dubbed > 5000) { old(false); dubbed += 1e9; }
                if (files.length) {
                    if (ctx) {
                        pick = me.episode(files, ctx);
                        if (!pick && Date.now() - lastTry > 3000 && seasonTry < 3) { lastTry = Date.now(); seasonTry++; me.season(R, ctx.season, seasonTry > 1); }
                    }
                    else pick = me.film(files);
                }
                else if (dirs.length) pick = me.folder(dirs);
                // a series: the season is there, now its dub (the page then draws the episodes again)
                if (isTv(me.d) && files.length && !dubbed && (pick || seasonTry > 1)) {
                    dubbed = Date.now(); var dub = me.bestDub(R);
                    if (dub) { old(true); DEV.add('Dub: ' + dub.n + ' of ' + me.dubs.map(function (x) { return x.n; }).join(', ')); try { $(dub.el).trigger('hover:enter'); } catch (e) {} seen = 0; setTimeout(look, 400); return; }
                }
                if (pick) {
                    // the page may still be building: the same line must be there twice
                    if (seen++ > 0) { me.readDubs(R); me.line = words(pick); me.press(pick, R); if (!/folder/.test(pick.className)) return; pick.n_old = true; seen = 0; setTimeout(look, 1500); return; }
                }
                else if (dirs.length && !files.length && ++n > 12) { SRC.next('none'); return; }
                if (++n < (files.length ? 70 : 50)) setTimeout(look, 200);
                else SRC.next('none');
            }
            look();
        },
        // the provider has nothing: the next one, still behind the film's picture
        hop: function (prov) {
            var me = this, d = this.d, ctx = this.ctx;
            this.hopping = true; SRC.E.hop = true;
            this.home(function (ok) { me.hopping = false; if (ok) openFull(d, ctx, { src: prov, keep: true }); else me.cover(false); }, true);
        },
        label: function (t) { var e = t.querySelector('[class*="__voice-name"]') || t.querySelector('[class*="__title"]'); if (!e) return ''; e = e.cloneNode(true); $(e).find('.modss-tag').remove(); return e.textContent.trim(); },
        episode: function (files, ctx) {
            var tag = 'S' + ctx.season + ':E' + ctx.episode, i, e, m;
            for (i = 0; i < files.length; i++) { e = files[i].querySelector('.online_modss__episode-number-season'); if (e && e.textContent.replace(/\s+/g, '') === tag) return files[i]; }
            if (files[0].classList.contains('online_modss')) return null;
            // Filmix and the like show one season; its number is on the page's filter or in the line itself
            for (i = 0; i < files.length; i++) {
                e = files[i].querySelector('[class*="episode-number"]');
                m = e ? e.textContent.match(/(\d+)/) : this.label(files[i]).match(/(?:серия|episode|e)\s*(\d+)/i);
                if (m && +m[1] === +ctx.episode && this.seasonShown(files[i], ctx.season)) return files[i];
            }
            return null;
        },
        // a series' dubs are buttons with the number of their episodes
        readDubs: function (R) {
            this.dubs = Array.prototype.filter.call(R.querySelectorAll('.modss-chip'), function (c) { return !/season/.test(c.className) && c.querySelector('div') && /\d/.test(c.querySelector('div').textContent); }).map(function (c) {
                var n = c.querySelector('span') || c; return { el: c, n: n.textContent.trim(), c: parseInt(c.querySelector('div').textContent, 10) || 0, on: /--active/.test(c.className) };
            }).filter(function (x) { return x.n; });
            this.dub = (this.dubs.filter(function (x) { return x.on; })[0] || {}).n || '';
            return this.dubs;
        },
        dubScore: function (n) {
            var s = 0;
            if (/дубл|dub|пифагор|невафильм|мосфильм|продубляж|red head|\brhs\b|iyuno|sdi media|netflix|нетфликс/i.test(n)) s += 60;
            if (/lostfilm|newstudio|tvshows|hdrezka|rezka|кубик|кураж|coldfilm|jask|alexfilm|амедиа|amedia|baibako/i.test(n)) s += 30;
            // Russian sound: original voice-overs go down; English or original sound: they come first
            if (/оригинал|original|\beng\b/i.test(n)) s += LANG.audio() === 'ru' ? -80 : 400;
            if (isUkr(n)) s -= 3000;
            return s;
        },
        // the one to change to, or null when the right one is on
        bestDub: function (R) {
            var l = this.readDubs(R), me = this, saved = store('ln_voice'), w = normName(this.want), top = null, max = 0;
            if (l.length < 2) return null;
            l.forEach(function (x) { if (x.c > max) max = x.c; });
            l.forEach(function (x, i) {
                var n = normName(x.n); x.s = me.dubScore(x.n) - i + (x.on ? 5 : 0) - (x.c < max ? 70 : 0);
                // the one asked for, else this series' own dub, also when this source spells it another way
                if (w && sameDub(n, w)) x.s += 5000 + (n === w ? 10 : 0);
                if (sameDub(n, saved['t' + me.d.id])) x.s += 1000 + (n === saved['t' + me.d.id] ? 10 : 0);
                if (sameDub(n, saved.last)) x.s += 300;
                if (!top || x.s > top.s) top = x;
            });
            return top && !top.on ? top : null;
        },
        // auto: the dub a series played in by itself becomes its dub, unless it has one already (never a Ukrainian one)
        keepVoice: function (name, auto) {
            var v = store('ln_voice'), d = this.d || NP.d, k = (isTv(d) ? 't' : 'm') + d.id, n = normName(name);
            if (!n || auto && (v[k] || isUkr(name))) return;
            v[k] = n; if (!auto) v.last = n;
            Lampa.Storage.set('ln_voice', v);
        },
        seasonShown: function (tile, s) {
            var R = tile.closest('.activity') || document, txt = (this.label(tile) + ' ' + $(R).find('.filter--filter').text()), m = txt.match(/(?:сезон|season|s)\s*(\d+)/i) || txt.match(/(\d+)\s*(?:сезон|season)/i);
            return m ? +m[1] === +s : +s === 1;
        },
        season: function (R, s, force) {
            var chips = R.querySelectorAll('.modss-seasons__item');
            for (var k = 0; k < chips.length; k++) {
                var sp = chips[k].querySelector('span'), m = sp && sp.textContent.match(/(\d+)/);
                if (m && +m[1] === +s && (force || !chips[k].classList.contains('modss-chip--active'))) { try { $(chips[k]).trigger('hover:enter'); } catch (e) {} return; }
            }
            if (!chips.length) SRC.season(R, s, function () {});
        },
        // a film's lines are its voice-overs: the one chosen for this film, else the one used last, else the first that isn't filmed in a cinema
        film: function (files) {
            var me = this, saved = store('ln_voice'), best = null, top = -1e9, size = srcSize(), fit = store('ln_fit')[me.d.id];
            // a version's name ("[+UKR, DV] Дубляж") is on its line in pieces
            function is(t, name) { var w = ' ' + normName(words(t)) + ' '; return !!name && (normName(me.label(t)) === name || name.split(' ').every(function (x) { return w.indexOf(' ' + x + ' ') >= 0; })); }
            this.voices = files.map(function (t) { return me.label(t); }); var why = [];
            files.forEach(function (t, i) {
                var n = normName(me.label(t)), w = words(t), l = w.toLowerCase(), s = -i + qOf(w) / 10;
                if (is(t, saved['m' + me.d.id])) s += 1000;
                if (n && n === saved.last) s += 300;
                // the version that was small enough last time
                if (SRC.first() && size && fit && fit.size === size && is(t, fit.n)) s += 1500;
                var gb = w.match(/(\d+(?:[.,]\d+)?)\s*(gb|гб|tb|тб)/i);
                if (gb && size && parseFloat(gb[1].replace(',', '.')) * (/t|т/i.test(gb[2]) ? 1000 : 1) > size) s -= 2500;
                if (CAM.test(w)) s -= 600;
                if (/дубл|dub/.test(l)) s += 40;
                if (/дубл|dub/.test(n)) s += 20;
                if (/оригинал|original|\beng\b/.test(n)) s += LANG.audio() === 'ru' ? -80 : 400;
                // Ukrainian only; "+UKR" is the dub with a Ukrainian track besides: more languages
                if (/укра|ukr/.test(n) && !/\+\s*(ukr|укр)/i.test(me.label(t) + ' ' + w)) s -= 3000;
                // sound the web view can't decode by itself; at equal quality the AAC one is safer
                if (!NV.can() && /ac3|ac-3|eac3|dts|truehd/.test(l) && !/aac/.test(l)) s -= 30;
                why.push(me.label(t) + ' ' + Math.round(s));
                if (s > top) { top = s; best = t; }
            });
            DEV.add('Remembered dub: ' + (saved['m' + me.d.id] || '–') + ', last one: ' + (saved.last || '–') + ' · scores: ' + why.join(', '));
            return best;
        },
        // a list of titles: only the same title from the same year is opened, never a similar one
        folder: function (dirs) {
            var d = this.d, y = +yearOf(d), names = [d.title, d.name, d.original_title, d.original_name].map(normName).filter(Boolean);
            for (var i = 0; i < dirs.length; i++) {
                var t = normName(this.label(dirs[i])), o = dirs[i].querySelector('[class*="__orig"]'), on = o ? normName(o.textContent) : '';
                var inf = dirs[i].querySelector('[class*="__info"]'), m = inf && inf.textContent.match(/(19|20)\d\d/);
                if ((names.indexOf(t) >= 0 || (on && names.indexOf(on) >= 0)) && (!m || !y || Math.abs(+m[0] - y) <= 1)) return dirs[i];
            }
            return null;
        },
        // for dev mode: what the source's page offers
        trace: function (t, R) {
            var me = this, l = Array.prototype.slice.call(R.querySelectorAll(SRC_TILE)), i = l.indexOf(t);
            var b = Array.prototype.map.call(R.querySelectorAll('.simple-button, [class*="chip"].selector'), function (x) { return words(x); }).filter(Boolean);
            DEV.add('Buttons: ' + b.slice(0, 14).join(' | '));
            DEV.add(l.length + ' lines: ' + l.slice(0, 10).map(function (x) { return words(x).slice(0, 60); }).join(' | '));
            DEV.add('Pressed line ' + (i + 1) + ': ' + words(t).slice(0, 80));
        },
        // "Stream 1, Stream 2", "1080p, 720p": the source lets the user choose a link; the best or first one is taken
        answer: function () {
            var l = Array.prototype.slice.call(document.querySelectorAll('.selectbox-item')), top = null, q = -1;
            if (!l.length) return false;
            l.forEach(function (x) { var w = words(x); if (!/https?:|stream|поток|ссылк|link|сервер|server|\d{3,4}p/i.test(w)) return; var n = qOf(w.replace(/https?:\S+/g, '')); if (n > q) { q = n; top = x; } });
            if (!top) return false;
            DEV.add('The source asks which link: ' + l.map(function (x) { return words(x).replace(/https?:\S+/g, '').trim(); }).join(', ') + ' → ' + words(top).replace(/https?:\S+/g, '').trim());
            try { $(top).trigger('hover:focus'); $(top).trigger('hover:enter'); } catch (e) {}
            return true;
        },
        press: function (t, R) {
            var me = this, my = this.t0, tok = this.tok, n = 0;
            if (!/folder/.test(t.className)) (function ask() {
                if (!me.on || me.t0 !== my || me.tok !== tok || NP.on || NV.on) return;
                if (n > 1 && !SRC.menu && document.body.classList.contains('selectbox--open')) { if (!me.answer()) { if (SRC.more()) { SRC.shut(); SRC.next('asks something'); } else { LNT.play.how = 'source asked'; me.done(); } } return; }
                if (++n < 70) setTimeout(ask, 200);
            })();
            LNT.play.how = 'pressed'; this.mark('line'); this.trace(t, R); this.voice = this.ctx ? '' : this.label(t);
            try { Lampa.Controller.collectionFocus(t, $(R)); } catch (e) {}
            try { $(t).trigger('hover:focus'); } catch (e) {}
            setTimeout(function () { try { $(t).trigger('hover:enter'); } catch (e) {} }, 150);
            if (/folder/.test(t.className)) return;
            // no film after that: the source has no link
            this.wait(15000, 'link');
        },
        // another voice-over of the same film: its line on the source's page, from the same second
        switchVoice: function (name) {
            var me = this, obj = this.obj;
            this.keepVoice(name); this.want = name; if (SRC.E) SRC.E.named = true;
            this.on = true; this.t0 = this.tf = Date.now(); this.cover(true); DEV.clear(); DEV.add('Other dub: ' + name);
            NP.quit(function () { setTimeout(function () { me.page(obj); }, 300); });
        },
        // an episode the running list doesn't hold (the next season): its line on the same source's page
        goTo: function (c) {
            var me = this, obj = this.obj;
            this.on = true; this.ctx = c; this.names(); this.t0 = this.tf = Date.now(); this.at = null; SRC.begin(SRC.E ? SRC.E.prov : playSource()); LNT.play = { src: playSource(), how: 'looking', t: [] }; this.cover(true);
            NP.quit(function () { setTimeout(function () { me.page(obj); }, 300); });
        },
        // step back to Lampa N; the source's page and Lampa's card are never drawn
        home: function (then, stay) {
            this.on = false; clearTimeout(this.limit);
            var bc = document.body.classList, a = Lampa.Activity.active && Lampa.Activity.active();
            if (a && a.component !== 'lampa_n_app') {
                bc.add('ln-bounce');
                if (NAPP.el && NAPP.screen) { bc.add('n-app-on'); NAPP.el.classList.add('on'); }
                clearTimeout(NAPP.bounceT);
                NAPP.bounceT = setTimeout(function () { bc.remove('ln-bounce'); }, 3000);
                setTimeout(function () { try { if (Lampa.Activity.active() === a) Lampa.Activity.backward(); } catch (e) {} }, 0);
            }
            if (!stay) this.cover(false);
            if (!then) return;
            var n = 0;
            (function wait() { if (NAPP.visible) setTimeout(function () { then(true); }, 60); else if (++n < 40) setTimeout(wait, 100); else if (stay) then(false); })();
        },
        fail: function (why) {
            if (!this.on) return;
            var d = this.d, ctx = this.ctx, name = srcName(), me = this;
            LNT.play.how = 'not found: ' + why;
            this.home(function () {
                var items = [];
                if (Lampa.Parser && Lampa.Torrent) items.push({ title: L('Торренты', 'Torrents'), go: 't' });
                if (why !== 'none') items.unshift({ title: L('Попробовать ещё раз', 'Try again'), go: 'a' });
                items.push({ title: L('Открыть ', 'Open ') + name, go: 'p' }, { title: L('Назад', 'Back'), go: '' });
                function back() { Lampa.Controller.toggle('content'); }
                Lampa.Select.show({
                    title: why === 'none' ? L('Фильм не нашёлся', 'Not found') : why === 'play' ? L('Видео не воспроизводится', 'This video can’t be played') : name + L(' не отвечает', ' isn’t answering'), items: items, onBack: back,
                    onSelect: function (a) {
                        back();
                        if (a.go === 'a') openFull(d, ctx);
                        if (a.go === 't') openFull(d, ctx, { src: 'torrents' });
                        if (a.go === 'p') { me.direct = false; openFull(d, ctx, { plain: true }); }
                    }
                });
            });
        }
    };

    /* ── The player: Lampa's own video engine (sources, streams, tracks, subtitles, saved position, next episode)
       with Lampa N's Netflix screen over it. Sizes: design-research/NETFLIX_UI_AUDIT.md, part 2.
       A file the web view can't play, or plays without sound, goes to the player chosen on the TV (EMBER Player). */
    function clock(s) { s = Math.max(0, Math.round(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = ('0' + s % 60).slice(-2); return h ? h + ':' + ('0' + m).slice(-2) + ':' + x : m + ':' + x; }
    var PI = {
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4M11 5l-7 7 7 7"/></svg>',
        again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v5h5"/><path d="M4.6 9A8.5 8.5 0 1 1 3.5 13"/></svg>',
        next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l10 7-10 7zM19 5v14"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
        pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>',
        gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" stroke-linecap="round"/></svg>'
    };

    var NP = {
        on: false, mode: '', data: null, tracks: [], subs: [], levels: null, pics: {},
        want: function (d) {
            if (!d || typeof d.url !== 'string' || !d.url || d.torrent_hash || d.iptv || d.tv) return false;
            if (field('ln_player') === 'app' || !Lampa.PlayerVideo || !Lampa.PlayerPanel) return false;
            return !/youtube\.com|youtu\.be/.test(d.url);
        },
        // The web view paints every picture itself, on a 1080p page on most TVs: 4K is decoded, copied and made smaller
        // again, which the TV can't do 24 times a second (pictures get lost) and nobody sees. Not more than the page has.
        cap: function () {
            var page = Math.round(Math.min(window.screen.width, window.screen.height) * (window.devicePixelRatio || 1)), set = parseInt(Lampa.Storage.field('video_quality_default'), 10) || 2160;
            return Math.min(set, window.AndroidJS || window.LN_CAP ? Math.max(page, 1080) : 2160);
        },
        fit: function (d) {
            var q = d.quality, cap = this.cap() + 50, best = 0, out = {}, cut = false, me = this;
            if (!q || typeof q !== 'object' || d.n_full) return;
            function u(k) { return typeof q[k] === 'object' && q[k] ? q[k].url : q[k]; }
            Object.keys(q).forEach(function (k) { var h = parseInt(k, 10) || 0; if (h > cap) { cut = true; return; } out[k] = q[k]; if (h > best && typeof u(k) === 'string' && u(k)) { best = h; me.fitK = k; } });
            if (!cut || best < 700) return;
            d.n_full = { url: d.url, quality: q };
            d.url = u(this.fitK); d.quality = out;
        },
        // a source's "video not available" clip instead of the film
        stub: function (v) {
            if (!GO.direct || !v || !isFinite(v.duration) || !(v.duration > 0) || v.duration > 150) return false;
            var f = GO.full, run = f && !this.ep ? f.runtime || 0 : 0;
            return !run || run > 8;
        },
        init: function () {
            var P = Lampa.Player, me = this;
            if (!P || !P.play || P.play.n_wrap) return;
            var orig = P.play;
            P.play = function (data) {
                // On a TV the web view can't play films well: it loses half the pictures (measured on the TCL, WebView 158, even at
                // 720p with nothing else on the page) and paints 1080p at most. A player app draws straight on the panel.
                // something else than the film Lampa N started (a trailer, a source's own page): that film has nothing to do with it
                var act = Lampa.Activity.active && Lampa.Activity.active();
                if (!GO.on && GO.direct && act !== GO.obj) GO.direct = false;
                var tv = !me.toApp && (window.AndroidJS || window.LN_NV) && !window.LN_WEB && me.want(data);
                if (tv && NV.can()) { NV.play(data); return; }
                var app = me.toApp || !!tv, as = function (x) { try { if (P.runas) P.runas(x); } catch (e) {} };
                me.armed = me.toApp = false;
                // Lampa keeps the last launcher until its own player closes: after the player app every film would go there
                if (app) { data.launch_player = 'android'; as('android'); }
                else if (me.want(data)) { data.launch_player = 'inner'; as('inner'); me.armed = true; }
                else {
                    as('');
                    // a torrent-like stream only the player app takes: other sources first
                    if (GO.on && GO.direct && data && data.torrent_hash && field('ln_player') !== 'app' && SRC.more()) { SRC.E.app = SRC.E.app || data; setTimeout(function () { SRC.next('app only'); }, 50); return; }
                }
                var r = orig.apply(this, arguments);
                if (app) as('');
                return r;
            };
            P.play.n_wrap = true;
            // the source's own list of episodes comes right after the film
            var list = P.playlist;
            if (list) P.playlist = function (l) { if (NV.on && l && l.length) NV.list = l; return list.apply(this, arguments); };
            // a player that answered before is installed: one bad end must not keep it away for a day
            if (NV.known() && Lampa.Storage.get('ln_nv_no', '0') != '0') Lampa.Storage.set('ln_nv_no', '0');
            setTimeout(function () { NV.recover(); }, 4000);
            var l = P.listener, V = Lampa.PlayerVideo;
            l.follow('create', function (e) { if (me.armed && e && e.data) me.fit(e.data); });
            l.follow('start', function (d) { if (me.armed) me.open(d); });
            l.follow('ready', function () { if (me.on) me.ready(); });
            l.follow('external', function () { GO.ext = GO.on || GO.direct ? Date.now() : 0; LNT.play = LNT.play || {}; LNT.play.how = (LNT.play.how ? LNT.play.how + ', ' : '') + 'player app'; clearTimeout(GO.limit); });
            // between two episodes the engine closes and opens again at once
            l.follow('destroy', function () { if (!me.on || me.leaving) return; me.unhook(); me.set('load'); clearTimeout(me.goneT); me.goneT = setTimeout(function () { if (me.on) me.leave(); }, 12000); });
            if (!V || !V.listener) return;
            V.listener.follow('tracks', function (e) { if (me.on) { me.tracks = e.tracks || []; me.recall('a'); me.chips(); } });
            V.listener.follow('subs', function (e) { if (me.on) { me.subs = (e.subs || []).filter(function (s) { return s.index !== -1; }); me.recall('s'); me.chips(); } });
            V.listener.follow('levels', function (e) { if (me.on && e.levels) { me.levels = e.levels; me.bestLevel(); me.chips(); } });
            // the list of episodes comes a moment after the film starts
            try { Lampa.PlayerPlaylist.listener.follow('set', function () { if (me.on) setTimeout(function () { if (me.on && me.mode !== 'ctl') me.icons(); }, 0); }); } catch (e) {}
            V.listener.follow('error', function (e) { if (me.on && e && e.fatal) me.trouble(e.error); });
            V.listener.follow('ended', function () { if (me.on) setTimeout(function () { if (me.on && me.mode !== 'load' && !me.leaving) me.leave(); }, 900); });
            try { Lampa.Controller.listener.follow('toggle', function (e) { if (me.on && e && e.name === 'player') setTimeout(function () { if (me.on) me.keys(); }, 0); }); } catch (e) {}
            // back from the player app: straight to Lampa N
            function again() {
                if (!GO.ext || Date.now() - GO.ext < 2500 || document.hidden) return;
                GO.ext = 0;
                var a = Lampa.Activity.active && Lampa.Activity.active();
                if (GO.direct && a && a === GO.obj) GO.home(); else GO.done();
            }
            document.addEventListener('visibilitychange', again);
            window.addEventListener('focus', again);
        },
        v: function () { try { return Lampa.PlayerVideo.video(); } catch (e) { return null; } },
        q: function (s) { return this.el.querySelector(s); },
        build: function () {
            var e = document.createElement('div');
            e.className = 'n-pl';
            e.innerHTML = '<div class="n-pl__dim"></div><div class="n-pl__age"><i></i><div><b></b><span></span></div></div>' +
                '<div class="n-pl__top"><div class="n-pl__ics"></div><div class="n-pl__name"><b></b><span></span></div></div>' +
                '<div class="n-pl__bot"><div class="n-pl__line"><div class="n-pl__pp"></div><em class="n-pl__t"></em><div class="n-pl__bar"><i></i><u></u></div><em class="n-pl__left"></em></div><div class="n-pl__chips"></div></div>' +
                '<div class="n-pl__strip"><div class="n-pl__pics"></div><div class="n-pl__sline"><em></em><div class="n-pl__bar"><i></i><u></u></div><em></em></div></div>' +
                '<div class="n-pl__side"><div class="n-pl__list"></div></div>' +
                '<div class="n-pl__style"><p></p><div></div></div>' +
                '<div class="n-pl__info"></div><div class="n-pl__nx"></div><div class="n-pl__ring"></div>';
            document.body.appendChild(e);
            this.el = e;
        },
        // whose film this is: the title, the episode, where it was left
        who: function (data, again) {
            var d = data.card || (GO.direct && GO.d) || data.movie || {};
            if (GO.direct && GO.d && (!d.id || d.id === GO.d.id)) d = GO.d;
            this.d = d;
            // which episode: what the source says, else the one picked, else one further after "next"
            var s = data.season, x = data.episode;
            if (x == null && GO.ctx && GO.direct) { if (again && this.ep) { s = this.ep.s; x = this.ep.e + 1; } else { s = GO.ctx.season; x = GO.ctx.episode; } }
            // MODS's sends episode 0 for films
            this.ep = +x > 0 && (!d.id || isTv(d) || GO.ctx) ? { s: +s || 1, e: +x, name: GO.ctx && +GO.ctx.episode === +x && GO.ctx.name || '', text: '' } : null;
            // "ask where to start" would put Lampa's window over the film: Lampa N always resumes (and offers the beginning)
            var tl = data.timeline;
            this.resume = tl && tl.time > 10 && tl.percent < 90 ? tl.time : 0;
        },
        open: function (data) {
            if (!this.el) this.build();
            var again = this.on, me = this;
            clearTimeout(this.goneT);
            this.on = true; this.leaving = false; this.data = data; this.tracks = data.voiceovers || []; this.subs = []; this.levels = null; this.pics = {}; this.played = false; this.credits = false; this.stalls = []; if (!again) this.ownLevel = false;
            this.t0 = Date.now(); if (GO.on) GO.mark('link');
            this.who(data, again); var d = this.d, tl = data.timeline;
            this.seekTo = 0;
            try { if (tl && tl.percent && Lampa.Storage.field('player_timecode') !== 'continue') { tl.stop_recording = true; tl.percent = 0; tl.continued = true; this.seekTo = this.resume; } } catch (e) {}
            document.body.classList.add('ln-pl');
            this.el.className = 'n-pl on';
            this.q('.n-pl__name b').textContent = titleOf(d) || String(data.title || '').replace(/<[^>]+>/g, '');
            this.names(); this.chips(); this.icons();
            this.set('load');
            if (this.ep && d.id) tmdb('tv/' + d.id + '/season/' + this.ep.s, function (j) {
                var ep = me.ep;
                ((j && j.episodes) || []).forEach(function (q) { if (ep && q.episode_number === ep.e) { ep.name = q.name || ep.name; ep.text = q.overview || ''; ep.still = q.still_path; } });
                if (me.on) me.names();
            });
        },
        names: function () {
            var ep = this.ep;
            this.q('.n-pl__name span').textContent = ep ? L('С', 'S') + ep.s + L(': Э', ': E') + ep.e + (ep.name ? L(' «' + ep.name + '»', ' “' + ep.name + '”') : '') : '';
        },
        ready: function () {
            this.keys(); this.unhook();
            var v = this.v(), me = this;
            if (!v || !v.addEventListener) return;
            var f = this.f = {
                playing: function () { clearTimeout(me.ringT); me.ring(false); if (!me.played) me.first(); },
                waiting: function () { clearTimeout(me.ringT); me.ringT = setTimeout(function () { me.ring(true); if (me.played && !v.seeking && !v.paused && Date.now() - (me.jumpT || 0) > 8000) me.stall(); }, 450); },
                timeupdate: function () { me.tick(); },
                loadedmetadata: function () { if (me.stub(v)) { me.data.timeline && (me.data.timeline.stop_recording = true); v.muted = true; GO.cover(true); setTimeout(function () { if (me.on && me.vid === v) { v.muted = false; me.noFilm(); } }, 0); return; } if (me.seekTo) { try { v.currentTime = me.seekTo; } catch (e) {} me.seekTo = 0; } var t = me.data.timeline; if (t && t.stop_recording) setTimeout(function () { t.stop_recording = false; }, 1500); }
            };
            f.seeking = function () { me.jumpT = Date.now(); f.waiting(); };
            f.seeked = function () { if (!v.paused && v.readyState > 2) f.playing(); else if (v.paused) { clearTimeout(me.ringT); me.ring(false); } };
            this.vid = v;
            for (var k in f) v.addEventListener(k, f[k]);
            f.waiting();
            clearTimeout(this.slowT);
            this.slowT = setTimeout(function () { if (me.on && !me.played) me.toPlayerApp('slow'); }, GO.direct && SRC.more() ? 18000 : 35000);
        },
        unhook: function () { if (this.vid && this.f) for (var k in this.f) this.vid.removeEventListener(k, this.f[k]); this.vid = null; clearTimeout(this.ringT); clearTimeout(this.slowT); clearTimeout(this.sndT); clearTimeout(this.errT); clearTimeout(this.ageT); },
        // the first picture (after the jump to the saved position): the cover goes, the film is there
        first: function () {
            var me = this, v = this.vid, n = 0;
            if (this.firstOn) return;
            this.firstOn = true;
            (function wait() {
                if (!me.on || me.vid !== v) { me.firstOn = false; return; }
                if (me.resume && v.currentTime < me.resume - 20 && ++n < 80) { setTimeout(wait, 100); return; }
                if ((v.seeking || v.readyState < 3) && ++n < 80) { setTimeout(wait, 100); return; }
                me.firstOn = false;
                var h = me.height(v);
                if (GO.on && SRC.lower(h)) { me.swap('lower'); return; }
                me.played = true; me.df = null;
                clearTimeout(me.slowT); clearTimeout(me.errT);
                LNT.play = LNT.play || {};
                LNT.play.how = 'Lampa N player'; LNT.play.ms = Date.now() - (GO.on ? GO.tf : me.t0); if (GO.direct) SRC.good(h);
                LNT.play.fmt = ((me.data.url.split('?')[0].match(/\.(m3u8|mp4|mkv|mpd|webm|avi|ts)\b/i) || [])[1] || 'stream').toLowerCase() + ' ' + v.videoWidth + 'x' + v.videoHeight;
                GO.done();
                me.set('');
                me.ageT = setTimeout(function () { me.age(); }, 1000);
                me.sndT = setTimeout(function () { me.sound(); }, 6000);
            })();
        },
        // a web view without the film's sound format plays the picture silently: the player app can play it
        sound: function () {
            var v = this.vid;
            if (!v || v.paused || v.seeking) return;
            if ('webkitAudioDecodedByteCount' in v && v.webkitVideoDecodedByteCount > 0 && v.webkitAudioDecodedByteCount === 0) return this.toPlayerApp('no sound');
            if (v.currentTime > 0 && !v.videoWidth) this.toPlayerApp('no picture');
        },
        trouble: function (msg) {
            var me = this;
            clearTimeout(this.errT);
            LNT.play = LNT.play || {}; LNT.play.err = String(msg || '').slice(0, 50);
            // the engine tries the source's spare address first
            this.played = false;
            this.ring(true);
            this.errT = setTimeout(function () { if (me.on && !me.played) me.toPlayerApp('error ' + String(msg || '').slice(0, 60)); }, this.data.url_reserve || this.data.error ? (GO.direct && SRC.more() ? 6000 : 12000) : 2500);
        },
        // the lines of a picture, counted by its width too (3840x1600 is 4K)
        height: function (v) {
            var h = Math.max(v.videoHeight || 0, Math.round((v.videoWidth || 0) / 1.778));
            if (this.data.n_full) Object.keys(this.data.n_full.quality).forEach(function (k) { h = Math.max(h, Math.min(parseInt(k, 10) || 0, 2160)); });
            this.qual().forEach(function (o) { h = Math.max(h, Math.min(parseInt(o.name, 10) || 0, 2160)); });
            return h;
        },
        // this source won't do: the next one, from the same second
        swap: function (why) {
            GO.on = true; GO.t0 = Date.now(); if (why !== 'lower') GO.tf = GO.t0;
            GO.cover(true);
            this.quit(function () { var my = GO.t0; setTimeout(function () { if (GO.on && GO.t0 === my) SRC.next(why); }, 350); });
        },
        noFilm: function () {
            if (SRC.more()) return this.swap('no film');
            var t = this.data.timeline; GO.on = true;
            this.quit(function () { if (t) t.stop_recording = false; SRC.over('play'); });
        },
        toPlayerApp: function (why) {
            if (GO.direct && SRC.more()) { if (!SRC.E.app && !/^slow/.test(why)) SRC.E.app = this.data; return this.swap(why.slice(0, 24)); }
            LNT.play = LNT.play || {}; LNT.play.how = 'web: ' + why;
            if (GO.direct && GO.obj && SRC.E && SRC.E.n > 1) { var d = SRC.E.app || this.data; SRC.E.app = null; return this.launchApp(d); }
            this.launchApp(this.data);
        },
        launchApp: function (data) {
            var me = this;
            if (!window.AndroidJS) {
                if (this.on) this.quit();
                if (GO.direct && GO.obj) { GO.on = true; GO.fail('play'); } else { try { Lampa.Noty.show(L('Видео не воспроизводится', 'This video can’t be played')); } catch (e) {} GO.done(); }
                return;
            }
            GO.cover(true);
            if (data.n_full) { data.url = data.n_full.url; data.quality = data.n_full.quality; delete data.n_full; }
            function go() { me.toApp = true; setTimeout(function () { Lampa.Player.play(data); }, 300); }
            if (this.on) this.quit(go); else go();
        },
        // close the engine (it saves the position), stay where we are
        quit: function (then) {
            if (!this.on || !this.el) { if (then) then(); return; }
            this.leaving = true; this.unhook();
            clearTimeout(this.hideT); clearTimeout(this.goneT); clearTimeout(this.pauseT); clearInterval(this.nxT);
            this.on = false; this.mode = ''; this.firstOn = false;
            try { Lampa.Player.close(); } catch (e) {}
            document.body.classList.remove('ln-pl', 'ln-pl-up');
            this.el.className = 'n-pl';
            if (then) then();
        },
        leave: function (then) {
            var direct = GO.direct && GO.obj;
            if (direct) GO.cover(true);
            this.quit();
            if (direct) GO.home(then); else GO.done();
        },
        keys: function () {
            var me = this;
            function k(n) { return function () { me.key(n); }; }
            Lampa.Controller.add('ln_player', {
                invisible: true, toggle: function () { try { Lampa.Controller.clear(); } catch (e) {} },
                up: k('up'), down: k('down'), left: k('left'), right: k('right'), enter: k('enter'), long: k('enter'), back: k('back'),
                playpause: k('pp'), play: function () { if (me.vid && me.vid.paused) me.key('pp'); }, pause: function () { if (me.vid && !me.vid.paused) me.key('pp'); },
                rewindForward: k('right'), rewindBack: k('left'), stop: function () { me.leave(); }
            });
            Lampa.Controller.toggle('ln_player');
        },
        ring: function (on) { this.el.classList.toggle('is-ring', !!on); },
        pauseFilm: function () { try { Lampa.PlayerVideo.pause(); } catch (e) {} this.pp(); },
        playFilm: function () { try { Lampa.PlayerVideo.play(); } catch (e) {} var me = this; setTimeout(function () { me.pp(); }, 60); },
        pp: function () { if (this.vid) this.q('.n-pl__pp').innerHTML = this.vid.paused ? PI.play : PI.pause; },

        /* screens: '' film only, ctl controls, seek pictures, side audio and subtitles, style, info paused details, nx next episode, load */
        set: function (m) {
            var was = this.mode, me = this;
            this.mode = m;
            this.el.className = 'n-pl on' + (m ? ' m-' + m : '') + (this.el.classList.contains('is-ring') ? ' is-ring' : '');
            document.body.classList.toggle('ln-pl-up', m === 'ctl');
            clearTimeout(this.hideT); clearTimeout(this.pauseT);
            if (m !== 'nx') clearInterval(this.nxT);
            if (m) this.ageOff();
            if (m === 'ctl') { if (was !== 'ctl') { this.row = 1; this.col = 0; } this.pp(); this.tick(true); this.paint(); this.arm(); }
        },
        arm: function () {
            var me = this;
            clearTimeout(this.hideT); clearTimeout(this.pauseT);
            this.hideT = setTimeout(function () { if (me.mode === 'ctl' && me.vid && !me.vid.paused) me.set(''); }, 4500);
            this.pauseT = setTimeout(function () { if (me.mode === 'ctl' && me.vid && me.vid.paused) me.info(); }, 60000);
        },
        key: function (k) {
            if (!this.on) return;
            if (this.mode === 'load') { if (k === 'back') this.leave(); return; }
            if (k === 'pp') { if (!this.vid) return; if (this.vid.paused) { this.playFilm(); this.set(''); } else { this.pauseFilm(); this.set('ctl'); } return; }
            this['k_' + (this.mode || 'film')](k);
        },
        k_film: function (k) {
            if (k === 'back') return this.info();
            if (k === 'left' || k === 'right') return this.seek(k);
            if (k === 'enter') this.pauseFilm();
            this.set('ctl');
        },
        rows: function () { return [this.el.querySelectorAll('.n-pl__ics > *'), this.el.querySelectorAll('.n-pl__pp'), this.el.querySelectorAll('.n-pl__chips > *')]; },
        paint: function () {
            var r = this.rows(), me = this;
            r.forEach(function (list, i) { for (var j = 0; j < list.length; j++) list[j].classList.toggle('is-f', i === me.row && j === me.col); });
        },
        k_ctl: function (k) {
            var r = this.rows();
            if (k === 'back') return this.vid && this.vid.paused ? this.info() : this.set('');
            if (k === 'up' && this.row > 0) { this.row--; this.col = 0; }
            else if (k === 'down') { if (this.row < 2 && r[this.row + 1].length) { this.row++; this.col = 0; } }
            else if (k === 'left' || k === 'right') {
                if (this.row === 1) return this.seek(k);
                this.col = Math.max(0, Math.min(r[this.row].length - 1, this.col + (k === 'right' ? 1 : -1)));
            }
            else if (k === 'enter') { var e = r[this.row][this.col]; if (e) { if (this.row === 1) this.toggle(); else if (e.n_go) return e.n_go(); } }
            this.paint(); this.arm();
        },
        toggle: function () { if (!this.vid) return; if (this.vid.paused) { this.playFilm(); this.set(''); } else this.pauseFilm(); },
        inList: function () { try { return !!(this.ep || this.data.playlist) && Lampa.PlayerPlaylist.canNext(); } catch (e) { return false; } },
        canNext: function () { return this.inList() || !!this.after(); },
        // the episode after this one by the series' own seasons, if it is already out
        after: function () {
            var ep = this.ep, f = GO.full, out = f && f.last_episode_to_air, r = null;
            if (!ep || !GO.direct || !GO.obj || !f || !this.d || f.id !== this.d.id || !f.seasons) return null;
            f.seasons.forEach(function (x) {
                if (x.season_number === ep.s && ep.e < x.episode_count) r = { season: ep.s, episode: ep.e + 1 };
                else if (!r && x.season_number === ep.s + 1 && x.episode_count > 0) r = { season: ep.s + 1, episode: 1 };
            });
            if (r && out && (r.season > out.season_number || (r.season === out.season_number && r.episode > out.episode_number))) r = null;
            return r;
        },
        icons: function () {
            var box = this.q('.n-pl__ics'), me = this;
            box.innerHTML = '';
            function ic(svg, name, go) { var e = document.createElement('div'); e.className = 'n-pl__ic'; e.innerHTML = svg + '<em>' + esc(name) + '</em>'; e.n_go = go; box.appendChild(e); }
            ic(PI.back, L('Назад', 'Back'), function () { me.info(); });
            ic(PI.again, L('Сначала', 'Start again'), function () { me.restart(); });
            if (this.canNext()) ic(PI.next, L('След. серия', 'Next episode'), function () { me.next(false); });
        },
        restart: function () { try { Lampa.PlayerVideo.to(0); } catch (e) {} this.set(''); },
        next: function (end) {
            var a = this.inList() ? null : this.after();
            if (a) { GO.goTo(a); return; }
            this.set('load'); this.ring(true); try { if (end) Lampa.PlayerPanel.listener.send('to_end', {}); else Lampa.PlayerPlaylist.next(); } catch (e) { this.leave(); }
        },

        tick: function (force) {
            var v = this.vid;
            if (!v || !v.duration) return;
            var c = v.currentTime, d = v.duration;
            if (this.mode === 'ctl' || force) this.bar(this.q('.n-pl__bot'), c, d);
            if (!this.played) return;
            this.snap(c); this.frames();
            // the last seconds of an episode: the next one is offered
            if (!this.credits && !this.mode && isFinite(d) && d > 300 && d - c < 25 && d - c > 4 && this.canNext()) this.nextCard();
        },
        bar: function (box, c, d) {
            var t = box.querySelectorAll('em'), b = box.querySelector('.n-pl__bar'), v = this.vid, buf = 0;
            t[0].textContent = clock(c); t[1].textContent = clock(d - c);
            b.querySelector('i').style.width = Math.min(100, c / d * 100) + '%';
            try { if (v.buffered.length) buf = v.buffered.end(v.buffered.length - 1); } catch (e) {}
            b.querySelector('u').style.width = Math.min(100, buf / d * 100) + '%';
        },
        // a small picture every 10 s of what was watched, for the skipping strip (the sources have none of their own)
        snap: function (c) {
            var i = Math.round(c / 10), v = this.vid;
            if (this.pics[i] || this.noPics || this.lossy || v.paused || v.seeking || Math.abs(c - i * 10) > 1 || !v.videoWidth) return;
            this.shoot(i);
        },
        shoot: function (i) {
            var v = this.vid;
            this.pics[i] = 1;
            try {
                var cv = this.cv || (this.cv = document.createElement('canvas'));
                cv.width = 310; cv.height = 174;
                cv.getContext('2d').drawImage(v, 0, 0, 310, 174);
                this.pics[i] = cv.toDataURL('image/jpeg', 0.6);
            } catch (e) { this.noPics = true; }
        },

        seek: function (k) {
            var v = this.vid;
            if (!v || !v.duration || !isFinite(v.duration)) return;
            if (this.mode !== 'seek') {
                this.wasPlay = !v.paused; this.at = v.currentTime; this.peeked = false; this.sk = Math.round(v.currentTime / 10); this.sk0 = this.sk; this.rep = 0;
                this.q('.n-pl__pics').innerHTML = '';
                this.pauseFilm(); this.set('seek');
            }
            var now = Date.now(); this.rep = now - (this.repT || 0) < 260 ? (this.rep || 0) + 1 : 0; this.repT = now;
            var by = this.rep > 30 ? 6 : this.rep > 12 ? 3 : 1, max = Math.floor((v.duration - 3) / 10);
            this.sk = Math.max(0, Math.min(max, this.sk + (k === 'right' ? by : -by)));
            this.strip();
            var me = this;
            clearTimeout(this.peekT);
            this.peekT = setTimeout(function () { me.peek(); }, 450);
        },
        // pictures ahead: the stopped film itself goes to the place the user rests on (one video only)
        peek: function () {
            var v = this.vid, i = this.sk, me = this;
            if (this.mode !== 'seek' || !v || this.noPics || typeof this.pics[i] === 'string' || i === this.sk0) return;
            function got() {
                v.removeEventListener('seeked', got);
                if (me.mode !== 'seek' || me.vid !== v) return;
                setTimeout(function () {
                    if (me.mode !== 'seek' || v.seeking || Math.abs(v.currentTime - i * 10) > 3) return;
                    me.shoot(i);
                    var l = me.el.querySelectorAll('.n-pl__pic');
                    for (var n = 0; n < l.length; n++) if (l[n].n_i === i && !l[n].querySelector('img') && typeof me.pics[i] === 'string') l[n].insertAdjacentHTML('afterbegin', '<img src="' + me.pics[i] + '" alt="">');
                }, 120);
            }
            v.addEventListener('seeked', got);
            try { v.currentTime = i * 10; this.peeked = true; } catch (e) {}
        },
        strip: function () {
            var box = this.q('.n-pl__pics'), me = this, v = this.vid, keep = {}, max = Math.floor((v.duration - 3) / 10), have = {}, i, e;
            for (i = 0; i < box.children.length; i++) have[box.children[i].n_i] = box.children[i];
            for (i = this.sk - 3; i <= this.sk + 3; i++) {
                if (i < 0 || i > max) continue;
                keep[i] = 1; e = have[i];
                if (!e) {
                    e = document.createElement('div'); e.n_i = i; e.className = 'n-pl__pic';
                    var p = this.pics[i];
                    e.innerHTML = (typeof p === 'string' ? '<img src="' + p + '" alt="">' : '') + '<span>' + clock(i * 10) + '</span>';
                    box.appendChild(e);
                }
                e.style.transform = 'translateX(' + ((i - this.sk) * 102.3) + '%)';
                e.classList.toggle('is-f', i === this.sk);
            }
            for (i in have) if (!keep[i]) box.removeChild(have[i]);
            this.bar(this.q('.n-pl__sline'), this.sk * 10, v.duration);
        },
        k_seek: function (k) {
            if (k === 'left' || k === 'right') return this.seek(k);
            clearTimeout(this.peekT);
            if (k === 'back' && this.peeked) { try { this.vid.currentTime = this.at; } catch (e) {} }
            if (k === 'enter') { var t = this.sk * 10, me = this; this.set(''); if (this.sk === this.sk0 && this.peeked) { try { this.vid.currentTime = this.at; } catch (e) {} } try { if (this.sk !== this.sk0) { this.ring(false); Lampa.PlayerVideo.to(t); } else this.playFilm(); } catch (e) {} clearTimeout(this.ageT); this.ageT = setTimeout(function () { me.age(); }, 1800); return; }
            if (k === 'back') { if (this.wasPlay) { this.playFilm(); this.set(''); } else this.set('ctl'); }
        },

        /* audio, subtitles, quality */
        // "01. Дубляж. Пифагор (RUS)" -> "Дубляж. Пифагор"; another language's code stays
        trackName: function (t, i) {
            var l = String(t.label || t.name || '').replace(/^\s*\d+\s*[.)]\s*/, '').replace(/\s*#\d+/, '').trim(), g = String(t.language || '').trim();
            var n = l.replace(/\s*\((rus?|рус)\)\s*$/i, '').trim() || l;
            if (g && n && n.toLowerCase().indexOf(g.toLowerCase()) < 0 && !/^(ru|rus|und|\d+)$/i.test(g)) n = g + ' · ' + n;
            return n || g || L('Дорожка ', 'Track ') + (i + 1);
        },
        // what was chosen for this title comes back with the next episode and the next evening
        pref: function (k, v) {
            var all = Lampa.Storage.get('ln_lang', '{}') || {}, id = (this.ep ? 't' : 'm') + ((this.d && this.d.id) || 0);
            if (typeof all === 'string') { try { all = JSON.parse(all); } catch (e) { all = {}; } }
            if (v === undefined) return (all[id] || {})[k];
            (all[id] = all[id] || {})[k] = v; all[id].t = Date.now();
            var ids = Object.keys(all);
            if (ids.length > 150) { ids.sort(function (a, b) { return (all[a].t || 0) - (all[b].t || 0); }); delete all[ids[0]]; }
            Lampa.Storage.set('ln_lang', all);
        },
        useTrack: function (t) { Array.prototype.forEach.call(this.tracks, function (x) { x.enabled = false; x.selected = false; }); t.enabled = true; t.selected = true; if (t.onSelect) t.onSelect(t); },
        audio: function () {
            var me = this, out = [];
            if (GO.direct && NP.ep && GO.dubs.length > 1) GO.dubs.forEach(function (x) { out.push({ name: x.n, on: x.n === GO.dub, go: function () { GO.switchVoice(x.n); return true; } }); });
            if (GO.direct && !NP.ep && !GO.ctx && GO.voices.length > 1) GO.voices.forEach(function (n) { out.push({ name: n, on: n === GO.voice, go: function () { GO.switchVoice(n); return true; } }); });
            else Array.prototype.forEach.call(this.tracks, function (t, i) {
                out.push({ name: me.trackName(t, i), on: t === me.curTrack(), go: function () { me.useTrack(t); me.pref('a', normName(me.trackName(t, i))); } });
            });
            return out;
        },
        curTrack: function () { var l = this.tracks, i; for (i = 0; i < l.length; i++) if (l[i].selected) return l[i]; for (i = 0; i < l.length; i++) if (l[i].enabled) return l[i]; return null; },
        subOn: function () { return this.subs.filter(function (s) { return s.selected || s.mode === 'showing'; })[0]; },
        setSub: function (s) {
            this.subs.forEach(function (x) { x.mode = 'disabled'; x.selected = false; });
            if (s) { s.mode = 'showing'; s.selected = true; this.lastSub = s; }
            try { Lampa.PlayerPanel.listener.send('subsview', { status: !!s }); } catch (e) {}
            if (s && s.onSelect) s.onSelect(s);
        },
        recall: function (k) {
            var want = this.pref(k), me = this, list = k === 'a' ? this.tracks : this.subs, i;
            if (!want) return;
            if (k === 's' && want === '-') { if (this.subOn()) this.setSub(null); return; }
            for (i = 0; i < list.length; i++) if (normName(me.trackName(list[i], i)) === want) {
                if (k === 'a') { if (list[i] !== this.curTrack()) this.useTrack(list[i]); }
                else if (list[i] !== this.subOn()) this.setSub(list[i]);
                return;
            }
        },
        // the interface's language, whole dialogue (not only the forced lines)
        bestSub: function () {
            var me = this, re = L('ru', 'en') === 'ru' ? /rus|рус|^ru/i : /eng|^en/i, full = this.subs.filter(function (s, i) { return !/forced|форс/i.test(me.trackName(s, i)); });
            return full.filter(function (s, i) { return re.test((s.language || '') + ' ' + me.trackName(s, i)); })[0] || full[0] || this.subs[0];
        },
        pickSub: function (s) { this.setSub(s); this.pref('s', s ? normName(this.trackName(s, this.subs.indexOf(s))) : '-'); },
        subList: function () {
            var me = this, cur = this.subOn();
            if (!this.subs.length) return [];
            return [{ name: L('Выкл.', 'Off'), on: !cur, go: function () { me.pickSub(null); } }].concat(this.subs.map(function (s, i) { return { name: me.trackName(s, i), on: s === cur, go: function () { me.pickSub(s); } }; }));
        },
        qual: function () {
            var me = this, q = this.data.quality, out = [];
            if (q && typeof q === 'object') Object.keys(q).sort(function (a, b) { return (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0); }).forEach(function (n) {
                var u = typeof q[n] === 'object' && q[n] ? q[n].url : q[n];
                if (typeof u !== 'string' || !u) return;
                out.push({ name: n, on: u === me.data.url, go: function () { if (u === me.data.url) return; me.resume = 0; me.wait(); Lampa.PlayerPanel.listener.send('quality', { name: n, url: u }); setTimeout(function () { if (me.on) me.ready(); }, 50); } });
            });
            else if (this.levels && this.levels.length > 1) Array.prototype.forEach.call(this.levels, function (l) {
                out.push({ name: String(l.title || l.quality || '').replace(/<[^>]+>/g, ' '), on: !!l.selected, go: function () { Array.prototype.forEach.call(me.levels, function (x) { x.selected = false; }); l.enabled = true; l.selected = true; if (l.change_quality) { me.wait(); Lampa.PlayerPanel.listener.send('quality', { name: l.quality, url: l.url }); setTimeout(function () { if (me.on) me.ready(); }, 50); } else { me.ownLevel = true; me.jumpT = Date.now(); if (l.instance && l.instance.trigger) l.instance.trigger(); } } });
            });
            return out;
        },
        // the engine starts low when the TV's usual quality isn't offered: take the best the TV is set to
        bestLevel: function () {
            var l = this.qual(), cap = this.cap() + 50, best = null, me = this;
            if (this.ownLevel || !this.levels || l.length < 2 || (this.data.quality && typeof this.data.quality === 'object')) return;
            l.forEach(function (o) { var h = parseInt(o.name, 10) || 0; if (h && h <= cap && (!best || h > best.h)) best = { h: h, o: o }; });
            if (best && !best.o.on) { this.ownLevel = true; setTimeout(function () { if (me.on) best.o.go(); }, 0); }
        },
        // not smooth: one quality down (not below 720p), else another source
        down: function (why) {
            var l = this.qual(), cur = 0, best = null;
            l.forEach(function (o) { if (o.on) cur = parseInt(o.name, 10) || 0; });
            l.forEach(function (o) { var h = parseInt(o.name, 10) || 0; if (h >= 700 && h < cur && (!best || h > best.h)) best = { h: h, o: o }; });
            LNT.play = LNT.play || {}; LNT.play.err = why + (best ? ' -> ' + best.h : '');
            if (best) { this.ownLevel = true; best.o.go(); this.chips(); }
            else if (GO.direct && SRC.more()) this.swap(why);
        },
        // three stops for loading within two minutes
        stall: function () {
            var now = Date.now();
            this.stalls = (this.stalls || []).filter(function (t) { return now - t < 120000; });
            this.stalls.push(now);
            if (this.stalls.length >= 3) { this.stalls = []; this.down('stops'); }
        },
        // the TV can't keep up: more than one picture in ten lost, twice in a row
        frames: function () {
            var v = this.vid, q = v && v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : null, f = this.df, now = Date.now();
            if (!q || v.paused || v.seeking) { this.df = null; return; }
            if (!f) { this.df = { t: now, a: q.totalVideoFrames, d: q.droppedVideoFrames, n: 0 }; return; }
            if (now - f.t < 5000) return;
            var all = q.totalVideoFrames - f.a, lost = q.droppedVideoFrames - f.d, n = all > 60 && lost / all > .1 ? f.n + 1 : 0;
            this.lossy = all > 60 && lost / all > .03;
            if (LNT.play) { LNT.play.fa = (LNT.play.fa || 0) + all; LNT.play.fd = (LNT.play.fd || 0) + lost; }
            this.df = { t: now, a: q.totalVideoFrames, d: q.droppedVideoFrames, n: n };
            if (n >= 2) { this.df = null; this.down('jerky'); }
        },
        wait: function () { this.played = false; this.ring(true); },
        chips: function () {
            if (!this.el) return;
            var box = this.q('.n-pl__chips'), me = this, au = this.audio(), cur = au.filter(function (a) { return a.on; })[0], sub = this.subOn(), n = 0;
            box.innerHTML = '';
            function chip(html, go, on) { var e = document.createElement('div'); e.className = 'n-pl__chip' + (on ? ' is-on' : ''); e.innerHTML = html; e.n_go = go; box.appendChild(e); n++; }
            function use(o) { return function () { if (!o.go()) { me.chips(); me.paint(); me.arm(); } }; }
            var base = cur ? cur.name : GO.direct && GO.voice ? GO.voice : L('Основной звук', 'Main audio'), w = L(' с субтитрами', ' with subtitles');
            chip(ICONS.check + '<span>' + esc(base + (sub ? w : '')) + '</span>', function () { me.toggle(); }, true);
            if (this.subs.length) chip('<span>' + esc(base + (sub ? '' : w)) + '</span>', use({ go: function () { me.pickSub(sub ? null : me.lastSub || me.bestSub()); } }));
            au.filter(function (a) { return !a.on; }).slice(0, 3 - n).forEach(function (a) { chip('<span>' + esc(a.name) + '</span>', use(a)); });
            if (au.length > 1 || this.subs.length || this.qual().length > 1) chip('<span>' + esc(L('Другие…', 'Other…')) + '</span>', function () { me.side(); });
            if (this.subs.length) chip(PI.gear, function () { me.style(); });
            if (this.mode === 'ctl') this.paint();
        },
        side: function (from) {
            var box = this.q('.n-pl__list'), me = this;
            this.sideFrom = from || '';
            this.pauseFilm();
            this.more = {};
            this.lines = [];
            function part(key, title, list) {
                if (!list.length) return;
                var h = document.createElement('h3'); h.textContent = title; box.appendChild(h);
                var cut = list.length > 9 ? 7 : list.length;
                list.forEach(function (o, i) { add(o, i >= cut && !o.on); });
                if (cut < list.length) { var m = add({ name: L('Показать еще (', 'Show more (') + (list.length - cut) + ')', more: 1 }); m.n_o.go = function () { var n = m; $(box).find('.is-cut[data-k="' + key + '"]').removeClass('is-cut'); n.parentNode.removeChild(n); me.li = Math.max(0, me.li - 1); me.sidePaint(); return 'stay'; }; }
                function add(o, hide) { var e = document.createElement('div'); e.className = 'n-pl__li' + (o.on ? ' is-on' : '') + (hide ? ' is-cut' : ''); e.setAttribute('data-k', key); e.innerHTML = (o.more ? '' : ICONS.check) + '<span>' + esc(o.name) + '</span>'; e.n_o = o; box.appendChild(e); return e; }
            }
            box.innerHTML = ''; box.style.transform = '';
            part('s', L('Субтитры', 'Subtitles'), this.subList());
            part('a', L('Аудио', 'Audio'), this.audio());
            part('q', L('Качество', 'Quality'), this.qual());
            if (!box.children.length) { box.innerHTML = '<h3>' + esc(L('У этого видео одна дорожка', 'This video has one track')) + '</h3>'; }
            this.li = Math.max(0, Array.prototype.findIndex.call(box.querySelectorAll('.n-pl__li:not(.is-cut)'), function (e) { return e.classList.contains('is-on'); }));
            this.set('side'); this.sidePaint();
        },
        sidePaint: function () {
            var box = this.q('.n-pl__list'), l = box.querySelectorAll('.n-pl__li:not(.is-cut)');
            this.lines = l;
            for (var i = 0; i < l.length; i++) l[i].classList.toggle('is-f', i === this.li);
            if (!l[this.li]) return;
            var top = l[this.li].offsetTop, H = window.innerHeight;
            box.style.transform = 'translateY(' + Math.min(0, H * 0.45 - top) + 'px)';
        },
        k_side: function (k) {
            if (k === 'up') this.li = Math.max(0, this.li - 1);
            if (k === 'down') this.li = Math.min(this.lines.length - 1, this.li + 1);
            if (k === 'back') return this.sideEnd();
            if (k === 'enter' && this.lines[this.li]) { var r = this.lines[this.li].n_o.go(); if (r === 'stay' || r === true) return; return this.sideEnd(); }
            this.sidePaint();
        },
        sideEnd: function () { this.chips(); if (this.sideFrom === 'info') return this.info(); this.playFilm(); this.set('ctl'); },

        style: function () {
            var me = this, size = Lampa.Storage.field('subtitles_size') || 'normal', back = Lampa.Storage.field('subtitles_backdrop'), stroke = Lampa.Storage.field('subtitles_stroke');
            back = back === true || back === 'true'; stroke = stroke === true || stroke === 'true';
            this.st = { r: this.st && this.mode === 'style' ? this.st.r : 0, c: this.st && this.mode === 'style' ? this.st.c : 0 };
            var rows = [[L('Размер', 'Size'), [['small', size === 'small'], ['normal', size === 'normal'], ['large', size === 'large']]], [L('Стиль', 'Style'), [['plain', !back && !stroke], ['stroke', stroke && !back], ['back', back]]]];
            this.q('.n-pl__style p').textContent = L('Так будут выглядеть субтитры', 'Your subtitles will look like this');
            this.q('.n-pl__style p').className = 's-' + size + (back ? ' s-back' : '') + (stroke ? ' s-stroke' : '');
            this.q('.n-pl__style div').innerHTML = rows.map(function (r, i) { return '<section><b>' + esc(r[0]) + '</b>' + r[1].map(function (x, j) { return '<span class="a-' + x[0] + (x[1] ? ' is-on' : '') + (me.st.r === i && me.st.c === j ? ' is-f' : '') + '">Aa</span>'; }).join('') + '</section>'; }).join('');
            this.st.rows = rows;
            if (this.mode !== 'style') { this.pauseFilm(); this.set('style'); }
        },
        k_style: function (k) {
            var s = this.st;
            if (k === 'back') { this.playFilm(); return this.set('ctl'); }
            if (k === 'up') s.r = 0; if (k === 'down') s.r = 1;
            if (k === 'left') s.c = Math.max(0, s.c - 1); if (k === 'right') s.c = Math.min(2, s.c + 1);
            if (k === 'enter') {
                var x = s.rows[s.r][1][s.c][0];
                if (s.r === 0) Lampa.Storage.set('subtitles_size', x);
                else { Lampa.Storage.set('subtitles_backdrop', x === 'back'); Lampa.Storage.set('subtitles_stroke', x !== 'plain'); }
                var e = document.querySelector('.player-video__subtitles'), size = s.r === 0 ? x : Lampa.Storage.field('subtitles_size');
                if (e) { e.classList.remove('size--small', 'size--normal', 'size--large'); e.classList.add('size--' + size); if (s.r === 1) { e.classList.toggle('has--backdrop', x === 'back'); e.classList.toggle('has--stroke', x !== 'plain'); } }
            }
            this.style();
        },

        /* Back or a long pause: the film stands still and darkens, its details come over it */
        info: function () {
            var box = this.q('.n-pl__info'), me = this, d = this.d, ep = this.ep, full = GO.full && d && GO.full.id === d.id ? GO.full : null;
            this.pauseFilm();
            var tv = !!ep, meta = metaHtml(full || d) + (full ? lengthBits(full, tv).join('') : '');
            box.innerHTML = '<div class="n-pl__ititle">' + esc(titleOf(d) || this.q('.n-pl__name b').textContent) + '</div><div class="n-meta">' + meta + '</div>' +
                (ep ? '<h3>' + esc(ep.e + '. ' + (ep.name || L('Серия ', 'Episode ') + ep.e)) + '</h3>' : '') + '<p>' + esc((ep && ep.text) || (d && d.overview) || '') + '</p><div class="n-pl__im"></div>';
            try { putLogo(box.querySelector('.n-pl__ititle'), d, function () { return me.mode === 'info'; }); } catch (e) {}
            var m = box.querySelector('.n-pl__im'), tag = ep ? L(' С', ' S') + ep.s + L(':Э', ':E') + ep.e : '';
            function it(svg, name, go) { var e = document.createElement('div'); e.className = 'n-mi'; e.innerHTML = svg + '<span>' + esc(name) + '</span>'; e.n_go = go; m.appendChild(e); return e; }
            it(PI.play, L('Продолжить', 'Resume') + tag, function () { me.playFilm(); me.set(''); clearTimeout(me.ageT); me.ageT = setTimeout(function () { me.age(); }, 1000); });
            it(PI.again, L('Смотреть сначала', 'Watch from the beginning'), function () { me.restart(); });
            var pg = GO.direct && overOn() && NAPP.over.querySelector('.n-dp');
            if (ep && pg && pg.n_full) it(ICONS.eps, L('Эпизоды и другое', 'Episodes & more'), function () { me.leave(function () { if (overOn() && !NAPP.eps.classList.contains('on')) openEps(pg.n_full, { s: ep.s, e: ep.e }); }); });
            if (pg && pg.n_data) it(ICONS.like, L('Похожее', 'More like this'), function () { me.leave(function () { if (overOn()) openMore(pg, pg.n_data); }); });
            it(ICONS.cc || PI.gear, L('Аудио и субтитры', 'Audio & subtitles'), function () { me.side('info'); });
            if (d && d.id) var li = it('', '', function () { toggleList(d); lab(); });
            function lab() { var on = inList(d); li.innerHTML = (on ? ICONS.check : ICONS.plus) + '<span>' + esc(on ? L('В моём списке', 'In My list') : L('Добавить в Мой список', 'Add to My list')) + '</span>'; }
            if (li) lab();
            this.ii = 0; m.children[0].classList.add('is-f');
            this.set('info');
        },
        k_info: function (k) {
            var l = this.el.querySelectorAll('.n-pl__im .n-mi');
            if (k === 'back') return this.leave();
            if (k === 'enter') return l[this.ii] && l[this.ii].n_go();
            if (k === 'up') this.ii = Math.max(0, this.ii - 1);
            if (k === 'down') this.ii = Math.min(l.length - 1, this.ii + 1);
            for (var i = 0; i < l.length; i++) l[i].classList.toggle('is-f', i === this.ii);
        },

        nextCard: function () {
            var box = this.q('.n-pl__nx'), me = this, left = 10;
            this.credits = true;
            box.innerHTML = '<div class="n-pl__chip">' + esc(L('Смотреть титры', 'Watch credits')) + '</div><div class="n-pl__chip is-f"><i></i>' + PI.play + '<span>' + esc(L('Следующая серия', 'Next episode')) + '</span></div>';
            this.ni = 1;
            this.set('nx');
            this.nxT = setInterval(function () { if (me.mode !== 'nx') { clearInterval(me.nxT); return; } if (me.vid && me.vid.paused) return; if (--left <= 0) { clearInterval(me.nxT); if (me.ni === 1) me.next(true); } }, 1000);
        },
        k_nx: function (k) {
            var l = this.el.querySelectorAll('.n-pl__nx .n-pl__chip');
            if (k === 'left' || k === 'right') { this.ni = k === 'right' ? 1 : 0; for (var i = 0; i < 2; i++) l[i].classList.toggle('is-f', i === this.ni); l[1].classList.toggle('is-still', this.ni === 0); return; }
            if (k === 'enter' && this.ni === 1) return this.next(true);
            if (k === 'enter' || k === 'back') this.set('');
        },

        // the age mark, a second after the film starts
        age: function () {
            var d = this.d, f = GO.full && d && GO.full.id === d.id ? GO.full : null, me = this;
            if (!f || this.mode || !this.on) return;
            var a = ageOf(f, !!this.ep), e = this.q('.n-pl__age');
            if (!a) return;
            e.querySelector('b').textContent = L('Возрастная категория ', 'Age rating ') + (/^\d+$/.test(a) ? a + '+' : a);
            e.querySelector('span').textContent = ageWhy(f, !!this.ep);
            e.classList.add('on');
            clearTimeout(this.ageOffT);
            this.ageOffT = setTimeout(function () { me.ageOff(); }, 5000);
        },
        ageOff: function () { clearTimeout(this.ageOffT); this.q('.n-pl__age').classList.remove('on'); }
    };
