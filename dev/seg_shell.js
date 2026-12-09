    /* ── App shell: a Lampa screen that hosts everything above ── */

    function buildApp() {
        var el = document.createElement('div');
        el.className = 'n-app';
        el.innerHTML = '<div class="n-tint"></div><div class="n-view"></div><div class="n-over"></div>' +
            '<div class="n-splash"><div class="n-splash__n">N</div><div class="n-splash__spin"></div></div>' +
            '<div class="n-saver"><div class="n-saver__stage"><img class="n-saver__img" alt=""><img class="n-saver__img" alt=""></div><div class="n-saver__shade"></div><div class="n-saver__clock"><div class="n-saver__time"></div><div class="n-saver__date"></div></div>' +
            '<div class="n-saver__info"><div class="n-saver__label"></div><div class="n-saver__title"></div><div class="n-meta n-saver__meta"></div><div class="n-saver__bar"><i></i></div></div></div>';
        NAPP.nav = buildNav();
        el.insertBefore(NAPP.nav, el.firstChild);
        NAPP.splash = el.querySelector('.n-splash');
        setTimeout(hideSplash, 4000);
        NAPP.el = el;
        NAPP.view = el.querySelector('.n-view');
        NAPP.over = el.querySelector('.n-over');
        NAPP.saver = el.querySelector('.n-saver');
        document.body.appendChild(el);
        // the trailer player (YouTube) is heavy for a TV: it starts once home is on screen
        document.documentElement.style.setProperty('--ln-watching', JSON.stringify(L('Вы смотрите', "You're watching")));
    }

    function hideSplash() {
        if (!NAPP.splash || NAPP.splash.classList.contains('off')) return;
        mark('hero');
        setTimeout(function () {
            NAPP.splash.classList.add('off'); mark('home');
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
            if (c && c.list && Date.now() - c.t < 24 * 3600000) return c.list;
        } catch (e) {}
        return [];
    }
    function heroCacheSet(list) {
        try {
            var keep = ['id', 'media_type', 'title', 'name', 'original_title', 'original_name', 'overview', 'backdrop_path', 'poster_path', 'vote_average', 'release_date', 'first_air_date', 'genre_ids'];
            var out = (list || []).slice(0, 8).map(function (d) { var o = {}; keep.forEach(function (k) { if (d[k] != null) o[k] = d[k]; }); return o; });
            if (out.length) localStorage.setItem('ln_hero_cache', JSON.stringify({ t: Date.now(), list: out }));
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
                saved.slice(0, 6).forEach(function (h) { artFor(h, function (l, c, b) { PIC.open(function () { PIC.keep(b); }); }); });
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
        NAPP.el.classList.add('on');
        mark('app');
        bootDrop(); // our own splash is up now: the start-up cover can go
        if (!NAPP.screen) go('home');
        else if (NAPP.focusEl) setFocus(NAPP.focusEl, true);
        armSaver();
    }

    function hideApp() {
        NAPP.visible = false;
        document.body.classList.remove('n-app-on');
        if (NAPP.el) NAPP.el.classList.remove('on');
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
        Lampa.Component.add('lampa_n_app', AppComponent);
        // Any other screen showing: keep the app hidden
        Lampa.Listener.follow('activity', function (e) {
            if (e && e.type === 'start' && e.component !== 'lampa_n_app') hideApp();
            if (e && e.type === 'start' && e.object && e.object.ln_auto && e.object.ln_done) {
                setTimeout(function () { try { if (Lampa.Activity.active() === e.object) Lampa.Activity.backward(); } catch (x) {} }, 30);
            }
        });
        // menu entry in classic Lampa to come back (Lampa may build or rebuild its menu after plugins start)
        menuEntry();
        Lampa.Listener.follow('activity', function () { setTimeout(menuEntry, 50); });
        Lampa.Listener.follow('activity', function (e) {
            if (e && e.type === 'start' && /modss/i.test(String(e.component || ''))) modsEpisode(e.object);
        });
        try { Lampa.Listener.follow('menu', function () { setTimeout(menuEntry, 0); }); } catch (e) {}
        var tries = 0, mt = setInterval(function () { menuEntry(); if (++tries > 20) clearInterval(mt); }, 1000);
        checkReminders();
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

    // TEMP dev: post MODS's page outline to the Mac (removed after capture)
    (function () {
        var last = '', t0 = Date.now();
        function outline(root) {
            var out = [];
            (function walk(e, d) {
                if (!e || d > 30 || out.length > 1500) return;
                if (e.classList && (e.classList.contains('n-app') || e.id === 'ln-boot')) return;
                var r = e.getBoundingClientRect ? e.getBoundingClientRect() : { width: 0, height: 0, left: 0, top: 0 };
                if (r.width < 1 || r.height < 1) { if (e.tagName !== 'BODY' && d > 0) return; }
                var txt = '';
                for (var i = 0; i < e.childNodes.length; i++) if (e.childNodes[i].nodeType === 3) txt += e.childNodes[i].nodeValue;
                txt = txt.replace(/\s+/g, ' ').trim().slice(0, 50);
                var cs = window.getComputedStyle(e);
                out.push(new Array(d + 1).join(' ') + e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().replace(/\s+/g, '.') : '') +
                    ' [' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ']' +
                    ' fs=' + cs.fontSize + ' bg=' + cs.backgroundColor + (cs.backgroundImage !== 'none' ? ' bgi' : '') + (txt ? ' "' + txt + '"' : ''));
                for (var j = 0; j < e.children.length; j++) walk(e.children[j], d + 1);
            })(root, 0);
            return out.join('\n');
        }
        setInterval(function () {
            if (Date.now() - t0 > 25 * 60000) return;
            try {
                var a = Lampa.Activity.active();
                if (!a || !/modss|online/i.test(String(a.component || '')) && !document.querySelector('.selectbox.animate, body.selectbox--open')) return;
                var s = 'component=' + a.component + '\nbody=' + document.body.className + '\n' + outline(document.body);
                if (s === last) return; last = s;
                var x = new XMLHttpRequest(); x.open('POST', 'http://192.168.1.12:8765/mods', true); x.send(s);
            } catch (e) {}
        }, 3000);
    })();
    // TEMP dev: log remote keys to the Mac
    (function () {
        var buf = [];
        function rec(tag, e) {
            try {
                var a = document.activeElement, c = '';
                try { c = Lampa.Controller.enabled().name; } catch (x) {}
                buf.push(Date.now() % 100000 + ' ' + tag + ' ' + e.type + ' ' + (e.keyCode || '') + ' trusted=' + e.isTrusted + ' prev=' + e.defaultPrevented + ' act=' + (a ? a.tagName + (a.className ? '.' + String(a.className).slice(0, 20) : '') : '-') + ' ctrl=' + c + ' f=' + (NAPP.focusEl ? NAPP.focusEl.className.slice(0, 25) : '-'));
            } catch (x) {}
        }
        window.addEventListener('keydown', function (e) { rec('cap', e); }, true);
        window.addEventListener('keyup', function (e) { rec('cap', e); }, true);
        window.addEventListener('keyup', function (e) { rec('bub', e); }, false);
        window.addEventListener('message', function (e) { if (e.data && e.data.type === 'key') buf.push(Date.now() % 100000 + ' msg ' + JSON.stringify(e.data.data)); });
        try { Lampa.Listener.follow('keypad', function (e) { buf.push(Date.now() % 100000 + ' lampa ' + (e && e.code)); }); } catch (x) {}
        setInterval(function () {
            if (!buf.length) return;
            var s = buf.join('\n'); buf = [];
            try { var x = new XMLHttpRequest(); x.open('POST', 'http://192.168.1.12:8765/keys', true); x.send(s); } catch (e) {}
        }, 1500);
    })();
