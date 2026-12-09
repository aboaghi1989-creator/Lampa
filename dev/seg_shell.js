    /* ── App shell: a Lampa screen that hosts everything above ── */

    function buildApp() {
        var el = document.createElement('div');
        el.className = 'n-app';
        el.innerHTML = '<div class="n-view"></div><div class="n-over"></div>' +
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
            setTimeout(function () { PV.init(); mark('pv'); }, 1500);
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
        try {
            if (String(localStorage.getItem('ln_app')) === 'false') return;
            // a remembered title is ready at once; its pictures load now
            var saved = heroCacheGet();
            if (saved.length && !NAPP.heroPick) {
                var s0 = saved[Math.floor(Math.random() * Math.min(4, saved.length))];
                NAPP.heroPick = s0;
                new Image().src = backdrop(s0, 'w1280');
                artFor(s0, function (logo, clean) { if (logo) new Image().src = logo; if (clean) new Image().src = clean; });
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
                artFor(d, function (logo, clean) { if (logo) new Image().src = logo; if (clean) new Image().src = clean; });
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
        try { Lampa.Activity.backward(); } catch (e) {}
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

    // TEMPORARY (dev): send an outline of MODS's screen to the developer's Mac on the home network
    function devOutline(tag) {
        try {
            var a = Lampa.Activity.active(), root = a && a.activity && a.activity.render ? a.activity.render()[0] || a.activity.render() : document.body;
            var out = [], n = 0;
            (function walk(el, d) {
                if (!el || n > 5000 || d > 40) return;
                n++;
                var own = '';
                for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) own += c.nodeValue;
                own = own.replace(/\s+/g, ' ').trim().slice(0, 60);
                var attrs = '';
                if (el.attributes) for (var i = 0; i < el.attributes.length; i++) { var at = el.attributes[i]; if (/^data-/.test(at.name)) attrs += ' ' + at.name + '=' + String(at.value).slice(0, 40); }
                out.push(new Array(d + 1).join(' ') + el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().replace(/\s+/g, '.') : '') + attrs + (own ? ' "' + own + '"' : ''));
                for (var k = el.firstElementChild; k; k = k.nextElementSibling) walk(k, d + 1);
            })(root, 0);
            var x = new XMLHttpRequest();
            x.open('POST', 'http://192.168.1.12:8765/' + tag, true);
            x.send('component=' + (a && a.component) + ' url=' + location.href + '\n' + out.join('\n'));
        } catch (e) {}
    }

    function initApp() {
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
            if (e && e.type === 'start' && e.component !== 'lampa_n_app') { setTimeout(function () { devOutline(e.component + '_a'); }, 3000); setTimeout(function () { devOutline(e.component + '_b'); }, 8000); }
        });
        try { Lampa.Listener.follow('menu', function () { setTimeout(menuEntry, 0); }); } catch (e) {}
        var tries = 0, mt = setInterval(function () { menuEntry(); if (++tries > 20) clearInterval(mt); }, 1000);
        checkReminders();
        if (bool(field('ln_app'))) setTimeout(openApp, 200);
        else bootDrop();
    }

