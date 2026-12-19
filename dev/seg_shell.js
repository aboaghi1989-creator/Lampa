    /* ── App shell: a Lampa screen that hosts everything above ── */

    function buildApp() {
        var el = document.createElement('div');
        el.className = 'n-app n-p-' + propName();
        el.innerHTML = '<div class="n-tint"></div><div class="n-view"></div><div class="n-over"></div>' +
            '<div class="n-splash"><div class="n-splash__n">N</div><div class="n-splash__spin"></div></div>' +
            '<div class="n-saver"><div class="n-saver__stage"><img class="n-saver__img" alt=""><img class="n-saver__img" alt=""></div><div class="n-saver__shade"></div><div class="n-saver__clock"><div class="n-saver__time"></div><div class="n-saver__date"></div></div>' +
            '<div class="n-saver__info"><div class="n-saver__label"></div><div class="n-saver__title"></div><div class="n-meta n-saver__meta"></div><div class="n-saver__bar"><i></i></div></div></div>';
        NAPP.nav = buildNav();
        el.insertBefore(NAPP.nav, el.firstChild);
        NAPP.splash = el.querySelector('.n-splash');
        setTimeout(hideSplash, 6000);
        NAPP.el = el;
        NAPP.view = el.querySelector('.n-view');
        NAPP.over = el.querySelector('.n-over');
        NAPP.saver = el.querySelector('.n-saver');
        document.body.appendChild(el);
        // a picture whose stored copy was freed meanwhile loads from the web instead of showing a broken icon
        // (error does not bubble: listen while it goes down)
        el.addEventListener('error', function (ev) { var t = ev.target; if (t && t.tagName === 'IMG') PIC.fix(t); }, true);
        // the tabs change width when the font arrives: put the pill back under its tab
        try { document.fonts.addEventListener('loadingdone', navPill); } catch (e) {}
        // the trailer player (YouTube) is heavy for a TV: it starts once home is on screen
        document.documentElement.style.setProperty('--ln-watching', JSON.stringify(L('Вы смотрите', "You're watching")));
    }

    // a new language (Settings → Language): what was fetched or drawn in the old one goes, the top bar
    // and the screen in front are made again at once; no restart
    LANG.redo.push(function () {
        NAPP.cache = {}; NAPP.tr = {}; NAPP.heroPick = null; NAPP.tabHero = {};
        try { localStorage.removeItem('ln_hero_cache'); } catch (e) {}
        try { TOP.loaded = 0; } catch (e) {}
        document.documentElement.style.setProperty('--ln-watching', JSON.stringify(L('Вы смотрите', "You're watching")));
        if (!NAPP.el) return;
        var nav = buildNav();
        NAPP.el.replaceChild(nav, NAPP.nav);
        NAPP.nav = nav;
        NAPP.langBack = NAPP.screen === 'settings';
        if (NAPP.visible) go(NAPP.screen || 'home');
        setTimeout(function () { try { localStorage.removeItem('ln_lang_back'); } catch (e) {} }, 3000);
    });

    // for other extensions and the tests: the language and Lampa N's TMDB reader (cache, English filling)
    window.lampaN = { lang: LANG, tmdb: tmdb };

    function hideSplash() {
        if (!NAPP.splash || NAPP.splash.classList.contains('off')) return;
        mark('hero');
        // rows still arriving would hold up the splash's short timer below (see pumpRowPaint)
        NAPP.rowHold = true;
        setTimeout(function () { NAPP.rowHold = false; }, 2500); // never longer than this
        setTimeout(function () {
            NAPP.splash.classList.add('off'); mark('home');
            // once faded out it leaves the page: its pulsing N and spinning ring otherwise run for ever, hidden,
            // and keep the TV drawing every frame (measured on the Chromecast, 13 Dec)
            setTimeout(function () { NAPP.splash.style.display = 'none'; NAPP.rowHold = false; }, 300);
            setTimeout(function () { PV.init(); mark('pv'); }, bool(field('ln_dd')) ? 200 : 1500);
        }, 150);
    }

    // Lampa is still starting while this runs: fetch the home hero and its pictures now,
    // so home can appear the moment Lampa is ready instead of waiting for the network then
    function heroList(j, pickTv) {
        var list = ((j && j.results) || []).filter(function (r) { return r.backdrop_path && r.overview && r.media_type !== 'person'; });
        if (pickTv) list.forEach(function (r) { if (!r.media_type) r.media_type = 'tv'; });
        return list;
    }
    // the home hero list, remembered between starts (only the fields the hero needs)
    function heroCacheGet() {
        try {
            var c = JSON.parse(localStorage.getItem('ln_hero_cache') || 'null');
            if (c && c.list && Date.now() - c.t < 24 * 3600000 && (c.lang || 'ru') === LANG.code()) return c.list;
        } catch (e) {}
        return [];
    }
    function heroCacheSet(list) {
        try {
            var keep = ['id', 'media_type', 'title', 'name', 'original_title', 'original_name', 'overview', 'backdrop_path', 'poster_path', 'vote_average', 'release_date', 'first_air_date', 'genre_ids'];
            var out = (list || []).slice(0, 8).map(function (d) { var o = {}; keep.forEach(function (k) { if (d[k] != null) o[k] = d[k]; }); return o; });
            if (out.length) localStorage.setItem('ln_hero_cache', JSON.stringify({ t: Date.now(), lang: LANG.code(), list: out }));
        } catch (e) {}
    }

    function prefetchHome() {
        PIC.open();
        try {
            if (String(localStorage.getItem('ln_app')) === 'false') return;
            // a remembered title is ready at once; its pictures load now
            var saved = heroCacheGet();
            if (saved.length && !NAPP.heroPick) {
                var s0 = saved[Math.floor(Math.random() * Math.min(4, saved.length))];
                NAPP.heroPick = s0;
                new Image().src = backdrop(s0, 'w1280');
                artFor(s0, function (logo, clean, big) { PIC.open(function () { PIC.keep(logo); PIC.keep(big); }); });
                saved.slice(0, 6).forEach(function (h) { artFor(h, function (l, c, b) { artKeep(h, l, c, b); PIC.open(function () { PIC.keep(l); PIC.keep(b); }); }); });
                mark('prefetch');
                return;
            }
            tmdb('trending/all/day', function (j) {
                var list = heroList(j);
                heroCacheSet(list);
                var d = list[Math.floor(Math.random() * Math.min(4, list.length))];
                if (!d || NAPP.heroUsed) return;
                NAPP.heroPick = d;
                new Image().src = backdrop(d, 'w1280');
                artFor(d, function (logo, clean, big) { PIC.open(function () { PIC.keep(logo); PIC.keep(big); }); });
                mark('prefetch');
            });
        } catch (e) {}
    }
    if (!window.appready) setTimeout(prefetchHome, 0);

    function showApp() {
        if (!NAPP.el) buildApp();
        NAPP.visible = true;
        document.body.classList.add('n-app-on');
        // Lampa's own screensaver came on over ours after the same five minutes: the first key closed only that one
        if (!NAPP.oneSaver) NAPP.oneSaver = setInterval(function () { try { if (NAPP.visible && parseFloat(field('ln_saver'))) Lampa.Screensaver.resetTimer(); } catch (e) {} }, 30000);
        NAPP.el.classList.add('on');
        mark('app');
        bootDrop(); // our own splash is up now: the start-up cover can go
        if (!NAPP.screen) {
            // a language change made Lampa start again: back to the Language row in Settings
            var lb = +localStorage.getItem('ln_lang_back') || 0;
            try { localStorage.removeItem('ln_lang_back'); } catch (e) {}
            if (Date.now() - lb < 90000) { NAPP.langBack = true; go('settings'); } else go('home');
        }
        else if (NAPP.focusEl) setFocus(NAPP.focusEl, true);
        // back from watching: the details page's Play now names the next episode
        try { if (NAPP.over && NAPP.over.classList.contains('on')) { playLabel(NAPP.over.querySelector('.n-dp')); epsMarks(); } } catch (e) {}
        armSaver();
    }

    function hideApp() {
        NAPP.visible = false;
        document.body.classList.remove('n-app-on');
        if (NAPP.el) NAPP.el.classList.remove('on');
        clearTimeout(NAPP.detTimer); clearTimeout(NAPP.detIdle);
        stopTile(); stopHero(); PV.stop();
        if (NAPP.detOwn) NAPP.detOwn.stop(true);
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        clearTimeout(NAPP.idleTimer);
    }

    function leaveApp() {
        hideApp();
        Lampa.Storage.set('ln_classic_once', '1');
        try {
            var was = Lampa.Activity.active();
            Lampa.Activity.backward();
            // Lampa N was the first screen (classic home never built): build classic home only now
            if (Lampa.Activity.active() === was) Lampa.Activity.replace({ url: '', title: L('Главная', 'Home'), component: 'main', source: Lampa.Storage.field('source'), page: 1 });
        } catch (e) {}
    }

    function AppComponent(object) {
        var html = $('<div class="n-host"></div>');
        this.create = function () { return html; };
        this.render = function () { return html; };
        this.start = function () {
            showApp();
            Lampa.Controller.add('content', {
                toggle: function () { Lampa.Controller.collectionSet(html); },
                up: function () { key('up'); },
                down: function () { key('down'); },
                left: function () { key('left'); },
                right: function () { key('right'); },
                enter: function () { if (!NAPP.justWoke) key('enter'); },
                // Lampa counts OK as a long press when its release comes late (the TV was busy for 0.8 s): still OK
                long: function () { if (!NAPP.justWoke) key('enter'); },
                back: function () { if (NAPP.saverOn) return wakeSaver(); key('back'); }
            });
            Lampa.Controller.toggle('content');
        };
        this.pause = function () { hideApp(); };
        this.stop = function () { hideApp(); };
        this.destroy = function () { hideApp(); html.remove(); };
    }

    function openApp() {
        Lampa.Activity.push({ url: '', title: 'Lampa N', component: 'lampa_n_app', page: 1 });
    }

    function menuEntry() {
        try {
            var list = $('.menu .menu__list').eq(0);
            if (!list.length) return;
            var have = list.children('.ln-menu-n');
            // Lampa sorts its menu by a saved order that puts new entries last: keep Lampa N first
            if (have.length) { if (list.children().first()[0] !== have[0]) list.prepend(have); return; }
            var item = $('<li class="menu__item selector ln-menu-n"><div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 20V4l12 16V4"/></svg></div><div class="menu__text">Lampa N</div></li>');
            item.on('hover:enter', openApp);
            list.prepend(item);
        } catch (e) {}
    }

    /* MODS's opens a show at season 1: go to the season and episode picked in Lampa N and start it */
    function modsEpisode(obj) {
        var want = NAPP.wantEp;
        NAPP.wantEp = null;
        if (!want || Date.now() - want.t > 30000 || want.season == null || want.episode == null) return;
        var tag = 'S' + want.season + ':E' + want.episode, n = 0, seasonTried = 0, lastTry = 0, done = false;
        loadCover(true);
        function finish() { if (done) return; done = true; setTimeout(function () { loadCover(false); }, 300); }
        function root() {
            var r = obj && obj.activity && obj.activity.render ? obj.activity.render() : null;
            r = r && r.jquery ? r[0] : r;
            return r || document;
        }
        function num(t) { var m = String(t || '').match(/(\d+)/); return m ? +m[1] : null; }
        (function look() {
            var a = Lampa.Activity.active && Lampa.Activity.active();
            if (a !== obj || done) { finish(); return; }
            var R = root();
            // the episode's tile, when the right season is showing
            var tiles = R.querySelectorAll('.online_modss');
            for (var i = 0; i < tiles.length; i++) {
                var lab = tiles[i].querySelector('.online_modss__episode-number-season');
                if (lab && String(lab.textContent).replace(/\s+/g, '') === tag) {
                    var t = tiles[i];
                    try { Lampa.Controller.collectionFocus(t, $(R)); } catch (x) {}
                    try { $(t).trigger('hover:focus'); } catch (x) {}
                    setTimeout(function () { try { $(t).trigger('hover:enter'); } catch (x) {} finish(); }, 250);
                    return;
                }
            }
            // otherwise press the season chip once the list has loaded
            if (tiles.length && seasonTried < 2 && Date.now() - lastTry > 3000) {
                lastTry = Date.now();
                var chips = R.querySelectorAll('.modss-seasons__item');
                for (var k = 0; k < chips.length; k++) {
                    var sp = chips[k].querySelector('span');
                    if (sp && num(sp.textContent) === want.season) {
                        if (!chips[k].classList.contains('modss-chip--active') || seasonTried) { try { $(chips[k]).trigger('hover:enter'); } catch (x) {} }
                        seasonTried++;
                        break;
                    }
                }
                if (!chips.length) seasonTried = 9; // no season chips: the episode may still appear
            }
            if (++n < 70) setTimeout(look, 200);
            else finish(); // not found: leave MODS's page as it is
        })();
    }

    function initApp() {
        PIC.open();
        // any film or trailer in Lampa's own player: Lampa N's trailer stops at once
        try { Lampa.Player.listener.follow('start', function () { stopTile(); stopHero(); PV.stop(); clearTimeout(NAPP.detTimer); }); } catch (e) {}
        NP.init();
        Lampa.Component.add('lampa_n_app', AppComponent);
        // Any other screen showing: keep the app hidden
        Lampa.Listener.follow('activity', function (e) {
            if (e && e.type === 'start' && e.component !== 'lampa_n_app') hideApp();
            // Back from MODS's lands on Lampa's card page that Lampa N opened only to press MODS's: hide the whole
            // screen in this same moment (before the TV draws it) and step straight back to Lampa N's details page
            if (e && e.type === 'start' && e.object && e.object.ln_auto && e.object.ln_done) {
                var bc = document.body.classList;
                bc.add('ln-bounce');
                // Lampa N's page (details) is drawn now, over Lampa, instead of black until Lampa has stepped back
                if (NAPP.el && NAPP.screen) { bc.add('n-app-on'); NAPP.el.classList.add('on'); }
                clearTimeout(NAPP.bounceT);
                NAPP.bounceT = setTimeout(function () {
                    bc.remove('ln-bounce');
                    var now = Lampa.Activity.active && Lampa.Activity.active();
                    if (now && now.component !== 'lampa_n_app' && !NAPP.visible) hideApp();
                }, 2500);
                setTimeout(function () { try { if (Lampa.Activity.active() === e.object) Lampa.Activity.backward(); } catch (x) {} }, 0);
            }
            else if (e && e.type === 'start' && document.body.classList.contains('ln-bounce')) {
                setTimeout(function () { clearTimeout(NAPP.bounceT); document.body.classList.remove('ln-bounce'); }, 400);
            }
        });
        // menu entry in classic Lampa to come back (Lampa may build or rebuild its menu after plugins start)
        menuEntry();
        Lampa.Listener.follow('activity', function () { setTimeout(menuEntry, 50); });
        Lampa.Listener.follow('activity', function (e) {
            if (e && e.type === 'start' && GO.on) {
                if (e.component === 'lampa_n_app') GO.done();               // Back while it was starting
                else if (e.component !== 'full') { NAPP.wantEp = null; GO.page(e.object); }
            }
            else if (e && e.type === 'start' && /modss/i.test(String(e.component || ''))) modsEpisode(e.object);
            if (e && e.type === 'start') { if (/modss/i.test(String(e.component || ''))) MODS.on(e.object); else MODS.off(); }
        });
        try { Lampa.Controller.listener.follow('toggle', function (e) { document.body.classList.toggle('ln-mods-head', !!(e && e.name === 'head')); }); } catch (e) {}
        try { Lampa.Listener.follow('menu', function () { setTimeout(menuEntry, 0); }); } catch (e) {}
        var tries = 0, mt = setInterval(function () { menuEntry(); if (++tries > 20) clearInterval(mt); }, 1000);
        checkReminders();
        // Tony (14 Dec): Lampa's own background is not wanted. Its setting is switched off once, so Lampa neither
        // draws nor blurs pictures for it on its own screens either; it can be switched on again in Lampa's settings.
        try { if (!localStorage.getItem('ln_bg_off_m')) { localStorage.setItem('ln_bg_off_m', '1'); Lampa.Storage.set('background', false); } } catch (e) {}
        if (bool(field('ln_app'))) {
            // Lampa picks its first screen 0.5 s after "ready" and checks a start link first: make Lampa N that
            // first screen, so Lampa does not build its classic home underneath (saves ~1-3 s of TV work)
            var first = false;
            try { first = !Lampa.Activity.active() && !window.start_deep_link && !(window.lampa_settings && window.lampa_settings.iptv); } catch (e) {}
            if (first) {
                window.start_deep_link = { url: '', title: 'Lampa N', component: 'lampa_n_app', page: 1 };
                NAPP.noClassic = true;
                // if Lampa did not take it (older Lampa), open as before
                setTimeout(function () { try { var a = Lampa.Activity.active(); if (!a || a.component !== 'lampa_n_app') openApp(); } catch (e) {} }, 2500);
            }
            else setTimeout(openApp, 200);
        }
        else bootDrop();
    }


    /* ── MODS's pages in the approved preview design (artboards MODS and MODSVoice) ──
       MODS's keeps its own page and playback; Lampa N adds the film's picture and title block,
       and app.css turns its buttons into pills and its lists into the preview's rows */
    // The "TMDB proxy" plugin from lampa.run (installed on the TV) now sends Lampa's TMDB requests to its own
    // page path (/__showy/...), which exists only on lampa.run's site: on lampa.mx every card page then waits
    // for ever. Those requests go straight to TMDB instead (works from the TV). Re-checked, as plugins load late.
    function tmdbGuard() {
        try {
            var T = Lampa.TMDB;
            if (!T || !T.api || T.api.n_guard || /(^|\.)lampa\.run$/.test(location.hostname)) return;
            var orig = T.api;
            T.api = function (u) {
                var r = orig.apply(this, arguments);
                if (typeof r === 'string' && r.indexOf(location.host + '/__showy/') >= 0) r = Lampa.Utils.protocol() + 'api.themoviedb.org/3/' + u;
                return r;
            };
            T.api.n_guard = true;
        } catch (e) {}
    }
    tmdbGuard();
    setInterval(tmdbGuard, 3000);
    function imp(el, props) { for (var k in props) { try { el.style.setProperty(k, props[k], 'important'); } catch (x) {} } }
    var MODS = {
        obj: null, timer: null,
        on: function (obj) {
            if (!document.body.classList.contains('ln-n')) return;
            this.obj = obj;
            document.body.classList.add('ln-mods');
            clearInterval(this.timer);
            var me = this;
            this.timer = setInterval(function () { try { me.dress(); } catch (x) {} }, 400);
            try { this.dress(); } catch (x) {}
        },
        off: function () {
            clearInterval(this.timer); this.timer = null; this.obj = null;
            document.body.classList.remove('ln-mods', 'ln-mods-head', 'ln-mods-ready');
        },
        root: function () {
            var o = this.obj, r = o && o.activity && o.activity.render ? o.activity.render() : null;
            r = r && r.jquery ? r[0] : r;
            return r;
        },
        card: function () { var o = this.obj || {}; return o.movie || o.card || {}; },
        meta: function (d) {
            var bits = [], y = yearOf(d);
            if (y) bits.push(y);
            var g = (d.genres || []).slice(0, 2).map(function (x) { return x.name; }).filter(Boolean);
            if (g.length) bits.push(g.join(' · '));
            if (d.runtime > 0) bits.push(Math.floor(d.runtime / 60) ? Math.floor(d.runtime / 60) + L(' ч ', ' h ') + (d.runtime % 60) + L(' мин', ' min') : d.runtime + L(' мин', ' min'));
            else if (d.number_of_seasons > 0) bits.push(d.number_of_seasons + ' ' + L('сез.', d.number_of_seasons > 1 ? 'seasons' : 'season'));
            return bits.map(esc).join('<i>•</i>');
        },
        dress: function () {
            var r = this.root();
            if (!r || !document.body.contains(r)) return;
            var d = this.card(), ex = r.querySelector('.explorer');
            // nothing is touched until MODS's has built its page
            if (!ex) return;
            // the film's picture on the right, fading into black (the preview's look): Lampa N's own layer behind Lampa
            var bg = r.querySelector('.ln-mods-bg');
            if (!bg) { bg = document.createElement('div'); bg.className = 'ln-mods-bg'; bg.innerHTML = '<i></i>'; r.insertBefore(bg, r.firstChild); }
            var src = backdrop(d, 'w1280');
            if (bg.n_src !== src) { bg.n_src = src; bg.firstChild.style.backgroundImage = src ? 'url("' + src + '")' : ''; }
            document.body.classList.add('ln-mods-ready');
            var tiles = ex.classList.contains('modss-layout--tiles');
            ex.classList.toggle('ln-mods-tiles', tiles);
            ex.classList.toggle('ln-mods-list', !tiles);
            if (tiles) {
                // series: the title block in place of MODS's poster; MODS's "Watch · S2 E3" stays under it
                var th = ex.querySelector('.explorer-card__head-img');
                if (th) {
                    var tsrc = ((ex.querySelector('.filter--sort > div') || {}).textContent || '').trim();
                    if (/^mods/i.test(tsrc)) tsrc = '';
                    var tmt = th.querySelector('.ln-mt');
                    if (!tmt) { tmt = document.createElement('div'); tmt.className = 'ln-mt'; th.insertBefore(tmt, th.firstChild); }
                    var thtml = '<div class="ln-mt__k">' + "MODS's" + (tsrc ? ' · ' + esc(tsrc) : '') + '</div><div class="ln-mt__t">' + esc(titleOf(d) || '') + '</div><div class="ln-mt__m">' + this.meta(d) + '</div>';
                    if (tmt.n_html !== thtml) { tmt.innerHTML = thtml; tmt.n_html = thtml; }
                    // MODS's "Watch · S2 E3" in the page's flow under the title (its own place is outside the screen here)
                    var cont = th.querySelector('.modss-continue');
                    if (cont && !cont.n_flow) {
                        cont.n_flow = true;
                        imp(th, { height: 'auto', 'min-height': '0', 'max-height': 'none', 'aspect-ratio': 'auto' });
                        imp(cont, { position: 'static', display: 'block', width: 'auto', height: 'auto', 'min-height': '0', margin: '1.25vw 0 0', padding: '0', transform: 'none', background: 'none', opacity: '1' });
                        var cr = cont.querySelector('.modss-continue__row');
                        if (cr) imp(cr, { position: 'static', display: 'flex', 'align-items': 'center', height: 'auto', margin: '0', padding: '0' });
                        var cp = cont.querySelector('.modss-continue__play');
                        if (cp) imp(cp, { display: 'inline-flex', 'align-items': 'center', position: 'static', margin: '0 1vw 0 0' });
                    }
                    // MODS's thin progress line would run across the button: "Left 46 m." says the same
                    if (cont) $(th).find('div,span').each(function () {
                        if (tmt.contains(this) || this.contains(cont) || (this.textContent || '').trim() || this.querySelector('svg,img')) return;
                        if (this.offsetWidth > 60 && this.offsetHeight > 0 && this.offsetHeight < 12) imp(this, { display: 'none' });
                    });
                }
                return;
            }
            var rows = ex.querySelectorAll('.torrent-list > .online_modss');
            var folders = ex.querySelectorAll('.torrent-list > .online_modss--folder').length;
            var voices = rows.length && !folders;
            ex.classList.toggle('ln-mods-voices', !!voices);
            // MODS's buttons as one pill row under the title, whatever their container is called on this page
            var left = ex.querySelector('.explorer__left'), btn = left && left.querySelector('.simple-button');
            if (btn && btn.parentNode && btn.parentNode.n_row !== (voices ? 2 : 1)) {
                // set on the elements themselves: MODS's own rules for these are stronger than any stylesheet
                var prow = btn.parentNode;
                prow.n_row = voices ? 2 : 1;
                prow.classList.add('ln-mods-btnrow');
                imp(prow, { display: 'flex', 'flex-direction': 'row', 'flex-wrap': 'nowrap', 'justify-content': 'flex-start', 'align-items': 'center', width: 'auto', height: 'auto', 'max-height': 'none', transform: 'none', padding: '0', margin: (voices ? '2.031vw' : '3.438vw') + ' 0 0 5vw', position: 'static' });
                for (var up = prow.parentNode; up && up !== left; up = up.parentNode) {
                    up.classList.add('ln-mods-btnwrap');
                    imp(up, { display: 'block', width: 'auto', height: 'auto', 'max-height': 'none', transform: 'none', padding: '0', margin: '0', overflow: 'visible', 'text-align': 'left', '-webkit-mask-image': 'none', position: 'static' });
                }
                for (var c = prow.firstElementChild; c; c = c.nextElementSibling) imp(c, { width: 'auto', 'min-width': '0', margin: '0 0.625vw 0 0', flex: 'none' });
            }
            // title block where MODS's had its card picture
            var head = ex.querySelector('.explorer-card__head-img');
            var src2 = '';
            try { src2 = (ex.querySelector('.filter--sort > div') || {}).textContent || ''; } catch (x) {}
            src2 = src2.trim(); if (/^mods/i.test(src2)) src2 = '';
            var kick = voices ? "MODS's" + (src2 ? ' · ' + src2 : '') : L('Выберите, где смотреть', 'Choose where to watch');
            if (head) {
                var mt = head.querySelector('.ln-mt');
                if (!mt) { mt = document.createElement('div'); mt.className = 'ln-mt'; head.appendChild(mt); }
                var html = '<div class="ln-mt__k">' + (voices ? '' : '<b>N</b>') + esc(kick) + '</div><div class="ln-mt__t">' + esc(titleOf(d) || '') + '</div>' +
                    (voices ? '<div class="ln-mt__h">' + esc(L('Выберите озвучку. Lampa N запомнит выбор для следующих фильмов.', 'Pick a voice-over. Lampa N remembers it for the next films.')) + '</div>' : '<div class="ln-mt__m">' + this.meta(d) + '</div>');
                if (mt.n_html !== html) { mt.innerHTML = html; mt.n_html = html; }
            }
            // "Found in MODS's · N"
            var files = ex.querySelector('.explorer__files');
            if (files) {
                var lab = ex.querySelector('.ln-mods-found');
                if (!lab) { lab = document.createElement('div'); lab.className = 'ln-mods-found'; ex.appendChild(lab); }
                var t = voices ? L('Озвучка', 'Voice-over') + ' · ' + rows.length : L("Найдено в MODS's", "Found in MODS's") + ' · ' + rows.length;
                if (!rows.length) t = '';
                if (lab.textContent !== t) lab.textContent = t;
            }
            // quality badge and play mark on each found title
            for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                if (row.n_dressed) continue;
                row.n_dressed = true;
                if (row.classList.contains('online_modss--folder')) {
                    var info = (row.querySelector('.online_modss__info') || {}).textContent || '';
                    var q = /2160|4K|UHD/i.test(info) ? '4K' : /1080/.test(info) ? '1080p' : /720/.test(info) ? '720p' : /480|SD/.test(info) ? '480p' : '';
                    if (q) { var b = document.createElement('span'); b.className = 'ln-mq' + (q === '4K' ? ' is-4k' : ''); b.textContent = q; row.appendChild(b); }
                    var pl = document.createElement('span'); pl.className = 'ln-mplay';
                    pl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>';
                    row.appendChild(pl);
                }
            }
        }
    };
