/*!
 * Lampa Plus v2.5
 * Nicer look, Turbo (speed) mode, background trailers and one-press trailers for Lampa.
 * Install: Settings → Extensions → Add plugin → paste this file's URL.
 */
(function () {
    'use strict';

    if (window.lampa_plus_ready) return;
    window.lampa_plus_ready = true;

    var VERSION = '2.5';
    var COMPONENT = 'lampa_plus';

    var THEMES = {
        violet:  { accent: '#8b5cf6', soft: 'rgba(139,92,246,0.28)', glow: 'rgba(139,92,246,0.55)' },
        crimson: { accent: '#e11d48', soft: 'rgba(225,29,72,0.28)',  glow: 'rgba(225,29,72,0.55)' },
        ocean:   { accent: '#0ea5e9', soft: 'rgba(14,165,233,0.28)', glow: 'rgba(14,165,233,0.55)' },
        emerald: { accent: '#10b981', soft: 'rgba(16,185,129,0.28)', glow: 'rgba(16,185,129,0.55)' },
        gold:    { accent: '#f59e0b', soft: 'rgba(245,158,11,0.28)', glow: 'rgba(245,158,11,0.55)' }
    };

    // How dark the background trailer is (strength of the shade on top of the video)
    var DIM = { light: 0.25, medium: 0.4, strong: 0.55 };

    // Built-in Lampa settings that Turbo mode switches off (and restores later)
    var TURBO_KEYS = ['animation', 'advanced_animation', 'glass_style'];

    /* ───────────────────────── helpers ───────────────────────── */

    function field(name) { return Lampa.Storage.field(name); }
    function t(key) { return Lampa.Lang.translate(key); }
    function bool(v) { return v === true || v === 'true'; }

    function safe(name, fn) {
        return function () {
            try { return fn.apply(this, arguments); }
            catch (err) {
                console.error('Lampa Plus', name, err);
                try { Lampa.Noty.show('Lampa Plus: ' + name + ' — ' + (err && err.message ? err.message : err)); } catch (e) {}
            }
        };
    }

    function dbg(msg) {
        if (!bool(field('lp_debug'))) return;
        console.log('Lampa Plus', msg);
        try { Lampa.Noty.show('LP: ' + msg); } catch (e) {}
    }

    /* ───────────────────────── text ───────────────────────── */

    function addLang() {
        Lampa.Lang.add({
            lp_title:            { ru: 'Lampa Plus', en: 'Lampa Plus' },
            lp_theme:            { ru: 'Цветовая тема', en: 'Colour theme' },
            lp_theme_descr:      { ru: 'Цвет выделения кнопок, карточек и меню', en: 'Highlight colour for buttons, cards and menus' },
            lp_theme_off:        { ru: 'Стандартная', en: 'Lampa default' },
            lp_theme_violet:     { ru: 'Фиолетовая', en: 'Violet' },
            lp_theme_crimson:    { ru: 'Красная', en: 'Crimson' },
            lp_theme_ocean:      { ru: 'Океан', en: 'Ocean' },
            lp_theme_emerald:    { ru: 'Изумруд', en: 'Emerald' },
            lp_theme_gold:       { ru: 'Золото', en: 'Gold' },
            lp_turbo:            { ru: 'Турбо-режим', en: 'Turbo mode' },
            lp_turbo_descr:      { ru: 'Отключает анимации и размытие — интерфейс работает быстрее', en: 'Turns off animations and blur so the app feels faster' },
            lp_bg:               { ru: 'Трейлер на фоне', en: 'Background trailer' },
            lp_bg_descr:         { ru: 'Тихий затемнённый трейлер за карточкой, плавно появляется', en: 'A muted, darkened trailer plays behind the card and fades in smoothly' },
            lp_bg_dim:           { ru: 'Затемнение фона', en: 'Background darkness' },
            lp_dim_light:        { ru: 'Лёгкое', en: 'Light' },
            lp_dim_medium:       { ru: 'Среднее', en: 'Medium' },
            lp_dim_strong:       { ru: 'Сильное', en: 'Strong' },
            lp_bg_delay:         { ru: 'Задержка запуска', en: 'Start delay' },
            lp_bg_delay_descr:   { ru: 'Пауза перед загрузкой, чтобы листать без тормозов', en: 'Wait before loading, so browsing stays smooth' },
            lp_bg_sound:         { ru: 'Звук фонового трейлера', en: 'Background trailer sound' },
            lp_sec:              { ru: 'сек', en: 's' },
            lp_trailer_mode:     { ru: 'Кнопка «Трейлер»', en: 'Trailer button' },
            lp_trailer_descr:    { ru: 'Полный трейлер со звуком одним нажатием', en: 'Full trailer with sound in one press' },
            lp_trailer_default:  { ru: 'Выключена', en: 'Off' },
            lp_trailer_clean:    { ru: 'Чистый плеер (без YouTube)', en: 'Clean player (no YouTube UI)' },
            lp_trailer_inner:    { ru: 'Встроенный плеер', en: 'Built-in player' },
            lp_trailer_youtube:  { ru: 'Приложение YouTube', en: 'YouTube app' },
            lp_trailer_lang:     { ru: 'Язык трейлера', en: 'Trailer language' },
            lp_lang_auto:        { ru: 'Язык Lampa, потом английский', en: 'Lampa language, then English' },
            lp_lang_ru:          { ru: 'Русский', en: 'Russian' },
            lp_lang_en:          { ru: 'Английский', en: 'English' },
            lp_rating_colors:    { ru: 'Цветные рейтинги', en: 'Coloured ratings' },
            lp_rating_descr:     { ru: 'Зелёный — хорошо, жёлтый — средне, красный — слабо', en: 'Green = good, yellow = average, red = weak' },
            lp_hide_reactions:   { ru: 'Скрыть реакции', en: 'Hide reactions' },
            lp_hide_reactions_d: { ru: 'Убирает строку с эмодзи на карточке', en: 'Removes the emoji reaction row on cards' },
            lp_debug:            { ru: 'Диагностика', en: 'Diagnostics' },
            lp_debug_descr:      { ru: 'Показывает сообщения о каждом шаге трейлера', en: 'Shows a message at each trailer step, to find problems' },
            lp_btn_trailer:      { ru: 'Трейлер', en: 'Trailer' },
            lp_loaded:           { ru: 'Lampa Plus ' + VERSION + ' включён', en: 'Lampa Plus ' + VERSION + ' is on' }
        });
    }

    /* ───────────────────────── styles ───────────────────────── */

    var CSS = [
        /* Theme accent */
        'body.lp-themed .full-start__button.focus{background:var(--lp-accent)!important;color:#fff!important;box-shadow:0 0 1.2em var(--lp-glow)}',
        'body.lp-themed .full-start__button.focus svg{color:#fff}',
        'body.lp-themed .card.focus .card__view::after,body.lp-themed .card.hover .card__view::after{border-color:var(--lp-accent)!important;box-shadow:0 0 1.6em var(--lp-glow)}',
        'body.lp-themed .card__view{border-radius:1em}',
        'body.lp-themed .menu__item.focus,body.lp-themed .menu__item.traverse,body.lp-themed .menu__item.hover{background:var(--lp-accent)!important;color:#fff!important}',
        'body.lp-themed .menu__item.focus .menu__ico>img,body.lp-themed .menu__item.traverse .menu__ico>img,body.lp-themed .menu__item.hover .menu__ico>img{filter:none!important}',
        'body.lp-themed .menu__item.focus .menu__ico [stroke],body.lp-themed .menu__item.traverse .menu__ico [stroke],body.lp-themed .menu__item.hover .menu__ico [stroke]{stroke:#fff!important}',
        'body.lp-themed .menu__item.focus .menu__ico [fill]:not([fill="none"]),body.lp-themed .menu__item.traverse .menu__ico [fill]:not([fill="none"]),body.lp-themed .menu__item.hover .menu__ico [fill]:not([fill="none"]){fill:#fff!important}',
        'body.lp-themed .settings-folder.focus,body.lp-themed .settings-param.focus,body.lp-themed .selectbox-item.focus{background:var(--lp-soft)!important;box-shadow:inset 0.3em 0 0 var(--lp-accent)}',
        'body.lp-themed .lp-trailer-btn svg{color:var(--lp-accent)}',
        'body.lp-themed .lp-trailer-btn.focus svg{color:#fff}',

        /* Turbo mode */
        'body.lp-turbo .card,body.lp-turbo .card__view,body.lp-turbo .menu__item,body.lp-turbo .selector,body.lp-turbo .full-start__button,body.lp-turbo .settings-param,body.lp-turbo .selectbox-item{transition:none!important}',
        'body.lp-turbo *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',

        /* Text always readable on the card (shadow only, no boxes) */
        '.full-start-new__title,.full-start-new__tagline,.full-start-new__details,.full-start-new__head,.full-start__rate{text-shadow:0 0.08em 0.6em rgba(0,0,0,0.85)}',

        /* Background trailer: video layer sits right above Lampa's own background, below everything else */
        '.lp-bgt{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1;overflow:hidden;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:#000}',
        '.lp-bgt.lp-bgt--on{opacity:1}',
        '.lp-bgt iframe{position:absolute;left:50%;top:50%;width:100vw;height:56.25vw;min-width:177.78vh;min-height:100vh;transform:translate(-50%,-50%) scale(1.25);border:0;pointer-events:none}',
        '.lp-bgt__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:' +
            'linear-gradient(90deg,rgba(0,0,0,0.85) 0%,rgba(0,0,0,0.55) 40%,rgba(0,0,0,0.15) 75%,rgba(0,0,0,0) 100%),' +
            'linear-gradient(0deg,rgba(0,0,0,0.9) 0%,rgba(0,0,0,0) 45%),' +
            'linear-gradient(180deg,rgba(0,0,0,0.6) 0%,rgba(0,0,0,0) 20%)}',
        '.lp-bgt__dim{position:absolute;left:0;top:0;right:0;bottom:0;background:#000}',
        /* While the trailer plays, hide the card's still backdrop so the video shows through */
        'body.lp-bgt-playing .full-start__background{opacity:0!important;transition:opacity 1.2s ease!important}',
        'body.lp-bgt-playing .background{opacity:0!important}',

        /* Clean trailer player: black screen + spinner until the video really plays, then fade in */
        '.lp-tp{position:fixed;left:0;top:0;right:0;bottom:0;z-index:9999;background:#000;overflow:hidden}',
        '.lp-tp iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0;transition:opacity .5s ease}',
        '.lp-tp.lp-tp--on iframe{opacity:1}',
        '.lp-tp.lp-tp--on .lp-tp__spin{display:none}',
        '.lp-tp.lp-tp--closing{opacity:0;transition:opacity .3s ease}',
        '.lp-tp__spin{position:absolute;left:50%;top:50%;width:3em;height:3em;margin:-1.5em 0 0 -1.5em;border-radius:50%;border:.3em solid rgba(255,255,255,.2);border-top-color:#fff;animation:lp-spin 0.9s linear infinite}',
        '@keyframes lp-spin{to{transform:rotate(360deg)}}',

        /* Hide reactions */
        'body.lp-no-reactions .full-start-new__reactions{display:none!important}',

        /* Rating colours */
        '.full-start__rate.lp-good>div:first-child{color:#4ade80!important}',
        '.full-start__rate.lp-mid>div:first-child{color:#facc15!important}',
        '.full-start__rate.lp-bad>div:first-child{color:#f87171!important}',

        /* Trailer button */
        '.lp-trailer-btn svg{width:1.6em;height:1.6em}'
    ].join('\n');

    function injectStyles() {
        var old = document.getElementById('lampa-plus-css');
        if (old) old.parentNode.removeChild(old);
        var style = document.createElement('style');
        style.id = 'lampa-plus-css';
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    function applyTheme() {
        var theme = THEMES[field('lp_theme')];
        var body = document.body;

        if (theme) {
            body.style.setProperty('--lp-accent', theme.accent);
            body.style.setProperty('--lp-soft', theme.soft);
            body.style.setProperty('--lp-glow', theme.glow);
            body.classList.add('lp-themed');
        } else {
            body.classList.remove('lp-themed');
        }

        body.classList.toggle('lp-no-reactions', bool(field('lp_hide_reactions')));
        body.classList.toggle('lp-turbo', bool(field('lp_turbo')));
    }

    /* ───────────────────────── turbo mode ───────────────────────── */

    function setTurbo(on) {
        if (on) {
            var saved = {};
            TURBO_KEYS.forEach(function (key) {
                saved[key] = Lampa.Storage.get(key, 'unset');
                Lampa.Storage.set(key, false);
            });
            if (!Lampa.Storage.get('lp_turbo_saved', '')) Lampa.Storage.set('lp_turbo_saved', JSON.stringify(saved));
        } else {
            var raw = Lampa.Storage.get('lp_turbo_saved', '');
            var prev = {};
            try { prev = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {}); } catch (e) { prev = {}; }
            TURBO_KEYS.forEach(function (key) {
                if (prev[key] !== undefined && prev[key] !== 'unset') Lampa.Storage.set(key, prev[key]);
                else Lampa.Storage.set(key, key === 'animation');
            });
            Lampa.Storage.set('lp_turbo_saved', '');
        }
        applyTheme();
    }

    /* ───────────────────────── trailer picking ───────────────────────── */

    // The language trailers should be in: Lampa's own interface language unless set otherwise
    function wantedLang() {
        var pref = field('lp_trailer_lang');
        if (pref && pref !== 'auto') return pref;
        return Lampa.Storage.get('language', '') || field('tmdb_lang') || 'ru';
    }

    function hasLang(videos, lang) {
        var list = (videos && videos.results) || [];
        for (var i = 0; i < list.length; i++) if (list[i] && list[i].iso_639_1 === lang && list[i].key) return true;
        return false;
    }

    function cardIds(object) {
        var card = (object && (object.card || object.movie)) || {};
        var id = (object && object.id) || card.id;
        var method = (object && object.method) || (card.name || card.original_name || card.first_air_date ? 'tv' : 'movie');
        return { id: id, method: method };
    }

    var TMDB_KEY = '4ef0d7355d9ffb5151e987764708ce96';

    function getJSON(url, ok, fail) {
        try {
            if (Lampa.Reguest) {
                var net = new Lampa.Reguest();
                if (net.timeout) net.timeout(8000);
                net.silent(url, ok, fail);
                return;
            }
        } catch (e) {}
        try {
            var x = new XMLHttpRequest();
            x.open('GET', url, true);
            x.timeout = 8000;
            x.onload = function () { try { ok(JSON.parse(x.responseText)); } catch (e) { fail(); } };
            x.onerror = x.ontimeout = function () { fail(); };
            x.send();
        } catch (e) { fail(); }
    }

    // Ask TMDB for trailers in one language: first through Lampa's own relay, then directly
    function fetchLang(ids, lang, stats, done) {
        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
        var path = ids.method + '/' + ids.id + '/videos?api_key=' + key + '&language=' + lang;
        var direct = 'https://api.themoviedb.org/3/' + path;
        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;

        function tryDirect(why) {
            if (relay === direct) { stats.push(lang + ':' + why); return done([]); }
            getJSON(direct, function (json) {
                var r = (json && json.results) || [];
                stats.push(lang + ':' + r.length + '(direct)');
                done(r);
            }, function () { stats.push(lang + ':fail'); done([]); });
        }

        getJSON(relay, function (json) {
            var r = (json && json.results) || [];
            if (r.length) { stats.push(lang + ':' + r.length); done(r); }
            else tryDirect('0');
        }, function () { tryDirect('err'); });
    }

    // Trailers in several languages, merged
    function fetchVideos(object, langs, done) {
        var ids = cardIds(object);
        var out = [];
        var stats = [];
        var left = langs.length;

        if (!ids.id) { dbg('no card id'); return done({ results: [] }, ['no id']); }

        langs.forEach(function (lang) {
            fetchLang(ids, lang, stats, function (r) {
                out = out.concat(r);
                if (--left <= 0) done({ results: out }, stats);
            });
        });
    }

    // Make sure we have trailers in the wanted language: ask TMDB directly if Lampa didn't load them
    function withLangTrailers(videos, object, done) {
        var lang = wantedLang();
        var base = (videos && videos.results) || (Array.isArray(videos) ? videos : []);
        var info = 'Lampa list:' + base.length;

        if (hasLang({ results: base }, lang)) return done({ results: base }, info);

        var langs = base.length ? [lang] : (lang === 'en' ? ['en'] : [lang, 'en']);

        fetchVideos(object, langs, function (json, stats) {
            var extra = json.results || [];
            var all = extra.concat(base);
            if (!all.length && langs.indexOf('en') < 0) {
                // Nothing at all yet: also ask for English
                return fetchVideos(object, ['en'], function (json2, stats2) {
                    done({ results: json2.results || [] }, info + ', TMDB ' + stats.concat(stats2).join(' '));
                });
            }
            done({ results: all }, info + ', TMDB ' + stats.join(' '));
        });
    }

    function pickTrailer(videos) {
        var list = (videos && videos.results) ? videos.results.slice() : [];

        list = list.filter(function (v) {
            return v && v.key && (v.site === undefined || v.site === 'YouTube' || v.youtube === true);
        });
        if (!list.length) return null;

        var mine = wantedLang();
        var order = [mine, 'en'];

        function score(v) {
            var s = 0;
            var li = order.indexOf(v.iso_639_1);
            s += li === 0 ? 400 : li === 1 ? 200 : 0;
            if (v.type === 'Trailer') s += 100;
            else if (v.type === 'Teaser') s += 40;
            if (v.official) s += 30;
            if (v.size >= 1080) s += 10;
            return s;
        }

        list.sort(function (a, b) {
            var d = score(b) - score(a);
            if (d) return d;
            return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
        });

        return list[0];
    }

    /* ───────────────────────── background trailer ───────────────────────── */

    var BG = {
        layer: null, frame: null, bridgeId: '', timer: null, fail: null,
        video: null, owner: null,

        start: function (video, owner) {
            this.stop();
            if (!bool(field('lp_bg_trailer')) || !video) return;

            this.video = video;
            this.owner = owner;

            var self = this;
            var delay = parseInt(field('lp_bg_delay'), 10);
            if (isNaN(delay)) delay = 1;

            dbg('trailer found (' + (video.iso_639_1 || '?') + '), starting in ' + delay + 's');
            this.timer = setTimeout(function () { self.load(); }, delay * 1000);
        },

        load: safe('background trailer', function () {
            var video = this.video;
            if (!video) return;

            var bridge = (Lampa.Manifest && Lampa.Manifest.github_lampa) || 'https://yumata.github.io/lampa/';
            var mute = bool(field('lp_bg_sound')) ? 0 : 1;

            this.bridgeId = 'lpbg_' + Math.random().toString(36).slice(2);

            var dim = DIM[field('lp_bg_dim')];
            if (dim === undefined) dim = DIM.medium;

            var layer = document.createElement('div');
            layer.className = 'lp-bgt';
            layer.innerHTML = '<div class="lp-bgt__dim" style="opacity:' + dim + '"></div><div class="lp-bgt__shade"></div>';

            var frame = document.createElement('iframe');
            frame.setAttribute('allow', 'autoplay; encrypted-media');
            frame.setAttribute('tabindex', '-1');
            frame.setAttribute('aria-hidden', 'true');
            frame.src = bridge + 'youtube.html?bridgeId=' + this.bridgeId + '&videoId=' + encodeURIComponent(video.key) +
                '&autoplay=1&controls=0&mute=' + mute + '&start=0';

            layer.insertBefore(frame, layer.firstChild);

            // Right above Lampa's own background, below the menu and the card
            var bg = document.querySelector('body > .background');
            if (bg && bg.parentNode) bg.parentNode.insertBefore(layer, bg.nextSibling);
            else document.body.insertBefore(layer, document.body.firstChild);

            this.layer = layer;
            this.frame = frame;

            dbg('loading video...');
            this.bridgeSeen = false;

            // If YouTube never starts, give up quietly and keep the normal backdrop
            var self = this;
            this.fail = setTimeout(function () {
                dbg(self.bridgeSeen ? 'video did not start in 25s (YouTube slow or blocked)' : 'YouTube player page did not load');
                self.stop();
            }, 25000);
        }),

        onMessage: function (event) {
            var msg = event.data;
            if (msg && TP.bridgeId && msg.bridgeId === TP.bridgeId) return TP.onMessage(msg);
            if (!msg || !BG.bridgeId || msg.bridgeId !== BG.bridgeId) return;

            if (msg.type === 'bridgeReady') { BG.bridgeSeen = true; dbg('YouTube player page loaded'); }
            if (msg.type === 'ready') { BG.bridgeSeen = true; dbg('YouTube ready'); }
            if (msg.type === 'stateChange') {
                var state = msg.data ? msg.data.state : -1;
                if (state === 1) { if (!BG.shown) dbg('playing OK'); BG.show(); }
                if (state === 0) BG.stop();
            }
            if (msg.type === 'error') { dbg('YouTube error ' + (msg.data ? msg.data.error : '') + ' (101/150 = owner blocks embedding, 152/153 = YouTube blocked the player)'); BG.stop(); }
        },

        show: function () {
            if (!this.layer) return;
            clearTimeout(this.fail);
            this.shown = true;
            this.layer.classList.add('lp-bgt--on');
            document.body.classList.add('lp-bgt-playing');
        },

        post: function (type) {
            try {
                if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage({ bridgeId: this.bridgeId, type: type, data: {} }, '*');
            } catch (e) {}
        },

        stop: function () {
            clearTimeout(this.timer);
            clearTimeout(this.fail);
            document.body.classList.remove('lp-bgt-playing');

            var layer = this.layer;
            if (layer) {
                this.post('destroy');
                layer.classList.remove('lp-bgt--on');
                setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1300);
            }

            this.layer = null;
            this.frame = null;
            this.bridgeId = '';
            this.shown = false;
        },

        clear: function () {
            this.stop();
            this.video = null;
            this.owner = null;
        }
    };

    /* ───────────────────────── clean full-screen trailer player ───────────────────────── */

    var TP = {
        el: null, frame: null, bridgeId: '', prev: '', video: null, time: 0, paused: false, fail: null, keep: null,

        open: function (video) {
            this.close(true);
            this.video = video;
            this.time = 0;
            this.paused = false;

            try { this.prev = Lampa.Controller.enabled().name; } catch (e) { this.prev = 'full_start'; }

            this.bridgeId = 'lptp_' + Math.random().toString(36).slice(2);
            var bridge = (Lampa.Manifest && Lampa.Manifest.github_lampa) || 'https://yumata.github.io/lampa/';

            var el = document.createElement('div');
            el.className = 'lp-tp';
            el.innerHTML = '<div class="lp-tp__spin"></div>';

            var frame = document.createElement('iframe');
            frame.setAttribute('allow', 'autoplay; encrypted-media');
            frame.setAttribute('tabindex', '-1');
            frame.src = bridge + 'youtube.html?bridgeId=' + this.bridgeId + '&videoId=' + encodeURIComponent(video.key) +
                '&autoplay=1&controls=0&mute=0&start=0';
            el.appendChild(frame);
            document.body.appendChild(el);

            this.el = el;
            this.frame = frame;

            var self = this;
            Lampa.Controller.add('lp_trailer', {
                invisible: true,
                toggle: function () {},
                enter: function () { self.post(self.paused ? 'play' : 'pause'); self.paused = !self.paused; },
                right: function () { self.post('seekTo', { time: self.time + 10 }); },
                left: function () { self.post('seekTo', { time: Math.max(0, self.time - 10) }); },
                up: function () {},
                down: function () {},
                gone: function () { self.close(true); },
                back: function () { self.close(); }
            });
            Lampa.Controller.toggle('lp_trailer');

            // Keep the screensaver away while watching
            this.keep = setInterval(function () {
                try { if (Lampa.Screensaver && Lampa.Screensaver.resetTimer) Lampa.Screensaver.resetTimer(); } catch (e) {}
            }, 5000);

            // If it never starts, fall back to the YouTube app on Android
            this.fail = setTimeout(function () { self.fallback('did not start'); }, 20000);
        },

        onMessage: function (msg) {
            if (msg.type === 'time' && msg.data) this.time = msg.data.currentTime || 0;
            if (msg.type === 'stateChange') {
                var state = msg.data ? msg.data.state : -1;
                if (state === 1 && this.el) { clearTimeout(this.fail); this.el.classList.add('lp-tp--on'); this.paused = false; }
                if (state === 0) this.close();
            }
            if (msg.type === 'error') this.fallback('YouTube error ' + (msg.data ? msg.data.error : ''));
        },

        fallback: function (why) {
            var video = this.video;
            dbg('trailer player: ' + why);
            this.close();
            if (video && Lampa.Platform.is('android')) Lampa.Android.openYoutube(video.key);
        },

        post: function (type, data) {
            try {
                if (this.frame && this.frame.contentWindow) this.frame.contentWindow.postMessage({ bridgeId: this.bridgeId, type: type, data: data || {} }, '*');
            } catch (e) {}
        },

        close: function (silent) {
            clearTimeout(this.fail);
            clearInterval(this.keep);
            if (!this.el) return;

            this.post('destroy');
            var el = this.el;
            el.classList.remove('lp-tp--on');
            el.classList.add('lp-tp--closing');
            setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);

            this.el = null;
            this.frame = null;
            this.bridgeId = '';

            if (!silent) {
                try { Lampa.Controller.toggle(this.prev || 'full_start'); } catch (e) {}
                // Bring the background trailer back on the card
                if (BG.owner && BG.video) setTimeout(function () { BG.start(BG.video, BG.owner); }, 600);
            }
        }
    };

    /* ───────────────────────── trailer button ───────────────────────── */

    function playTrailer(video) {
        BG.stop();

        var mode = field('lp_trailer_mode');

        if (mode === 'clean') { TP.open(video); return; }

        if (mode === 'youtube' && Lampa.Platform.is('android') && video.youtube !== false) {
            Lampa.Android.openYoutube(video.key);
            return;
        }

        var item = {
            title: video.name || t('lp_btn_trailer'),
            id: video.key,
            url: video.url || 'https://www.youtube.com/watch?v=' + video.key,
            youtube: typeof video.youtube !== 'undefined' ? video.youtube : true,
            player: video.player
        };

        Lampa.Player.play(item);
        Lampa.Player.playlist([item]);
    }

    var TRAILER_ICON = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" stroke-width="2"/>' +
        '<path d="M10 8.8v6.4c0 .4.45.65.8.43l5-3.2a.5.5 0 0 0 0-.86l-5-3.2a.5.5 0 0 0-.8.43Z" fill="currentColor"/></svg>';

    function addTrailerButton(root, video) {
        if (field('lp_trailer_mode') === 'default' || !video || !root) return;
        if (root.find('.lp-trailer-btn').length) return;

        var btn = $('<div class="full-start__button selector lp-trailer-btn">' + TRAILER_ICON + '<span>' + t('lp_btn_trailer') + '</span></div>');
        btn.on('hover:enter', function () { playTrailer(video); });

        var play = root.find('.full-start-new__buttons .button--play, .full-start__buttons .button--play').eq(0);
        if (play.length) play.after(btn);
        else {
            var buttons = root.find('.full-start-new__buttons, .full-start__buttons').eq(0);
            if (!buttons.length) return;
            buttons.append(btn);
        }
    }

    /* ───────────────────────── ratings ───────────────────────── */

    function colourRatings(root) {
        if (!bool(field('lp_rating_colors')) || !root) return;
        root.find('.full-start__rate').each(function () {
            var el = $(this);
            var val = parseFloat((el.children().first().text() || '').replace(',', '.'));
            el.removeClass('lp-good lp-mid lp-bad');
            var num = el.children().first()[0];
            if (num) num.style.removeProperty('color');
            if (isNaN(val) || val <= 0) return;
            var cls = val >= 7 ? 'lp-good' : val >= 5.5 ? 'lp-mid' : 'lp-bad';
            el.addClass(cls);
            if (num) num.style.setProperty('color', cls === 'lp-good' ? '#4ade80' : cls === 'lp-mid' ? '#facc15' : '#f87171', 'important');
        });
    }

    /* ───────────────────────── card handling ───────────────────────── */

    function processCard(root, videos, object, how) {
        if (object) object.lp_done = true;
        withLangTrailers(videos, object, function (all, info) { processCardWith(root, all, object, how, info); });
    }

    function processCardWith(root, videos, object, how, info) {
        if (root && !root.find) root = $(root);
        var video = pickTrailer(videos);
        var ids = cardIds(object);
        dbg('card ' + ids.method + '/' + ids.id + ' (' + how + ') | ' + (info || '') + ' | ' +
            (video ? 'playing ' + (video.iso_639_1 || '?') + ' trailer' : 'no trailer found'));

        safe('trailer button', addTrailerButton)(root, video);

        colourRatings(root);
        setTimeout(function () { colourRatings(root); }, 1500);
        setTimeout(function () { colourRatings(root); }, 4000);

        BG.start(video, object);
    }

    var onFull = safe('card', function (e) {
        if (!e || e.type !== 'complite') return;
        if (e.object && e.object.lp_done) return;

        var root = (e.object && e.object.activity && e.object.activity.render) ? e.object.activity.render() : e.body;
        processCard(root, e.data && e.data.videos, e.object, 'event');
    });

    // Backup path: if Lampa's card event never reached us, find the card on screen and fetch trailers ourselves
    function fallback(object, tries) {
        if (!object || object.lp_done) return;
        if (Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active() !== object) return;

        var root = object.activity && object.activity.render ? object.activity.render() : null;
        var ready = root && root.find('.full-start-new__buttons, .full-start__buttons').length;

        if (!ready) {
            if (tries < 8) setTimeout(function () { fallback(object, tries + 1); }, 1000);
            return;
        }

        var id = object.id || (object.card && object.card.id);
        var method = object.method || (object.card && object.card.name ? 'tv' : 'movie');
        var src = Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb;

        if (!id || !src || !src.videos) { dbg('backup: cannot read this card'); return; }

        src.videos({ method: method, id: id }, safe('backup', function (json) {
            if (object.lp_done) return;
            processCard(root, json, object, 'backup');
        }), function () { dbg('backup: trailer list failed to load'); });
    }

    var onActivity = safe('activity', function (e) {
        if (!e) return;

        if (e.component === 'full') {
            // Leaving a card: stop the background trailer
            if (e.type === 'archive' || e.type === 'destroy') {
                if (e.type === 'destroy' && BG.owner === e.object) BG.clear();
                else BG.stop();
            }
            // Coming back to the same card: start it again
            if (e.type === 'start' && BG.owner === e.object && BG.video && !BG.layer) BG.start(BG.video, BG.owner);
            // A new card is about to load: make sure we run before other plugins
            if (e.type === 'create') putFirst();
            // Backup check a few seconds after a card appears
            if (e.type === 'start' && !(e.object && e.object.lp_done)) {
                var obj = e.object;
                setTimeout(function () { fallback(obj, 0); }, 3500);
            }
        } else if (e.type === 'start') {
            BG.stop();
        }
    });

    // Third path: look at the screen every second. Works even if Lampa's events never reach the plugin.
    var lastActive = null;
    var scan = function () {
        try {
            var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;

            if (act !== lastActive) {
                lastActive = act;
                // Left the card: stop the background trailer
                if (BG.layer && BG.owner && BG.owner !== act) BG.stop();
                // Came back to the card: start it again
                if (act && act === BG.owner && BG.video && !BG.layer && !TP.el) BG.start(BG.video, BG.owner);
            }

            if (!act || act.component !== 'full' || act.lp_done) return;

            var root = act.activity && act.activity.render ? act.activity.render() : null;
            if (root && !root.find) root = $(root);
            if (!root || !root.find('.full-start-new__buttons, .full-start__buttons').length) return;

            act.lp_done = true;
            dbg('card found (watcher)');
            processCard(root, null, act, 'watcher');
        } catch (err) {
            dbg('watcher: ' + err.message);
        }
    };

    // Lampa stops calling the remaining plugins if one of them crashes.
    // Moving our listener to the front keeps Lampa Plus working even when another plugin breaks.
    function putFirst() {
        try {
            var all = Lampa.Listener._listeners || {};
            [['full', onFull], ['activity', onActivity]].forEach(function (pair) {
                var list = all[pair[0]];
                if (!list) return;
                var i = list.indexOf(pair[1]);
                if (i > 0) { list.splice(i, 1); list.unshift(pair[1]); }
            });
        } catch (err) {}
    }

    /* ───────────────────────── settings ───────────────────────── */

    var ICON = '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M22 4l4.6 10.4L37 19l-10.4 4.6L22 34l-4.6-10.4L7 19l10.4-4.6L22 4z" stroke="white" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="35" cy="35" r="3.5" fill="white"/></svg>';

    function param(name, type, def, label, descr, values, onChange) {
        var p = { name: name, type: type, default: def };
        if (values) p.values = values;
        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: p,
            field: descr ? { name: t(label), description: t(descr) } : { name: t(label) },
            onChange: onChange
        });
    }

    function addSettings() {
        Lampa.SettingsApi.addComponent({ component: COMPONENT, name: t('lp_title') + ' ' + VERSION, icon: ICON, before: 'interface' });

        param('lp_theme', 'select', 'violet', 'lp_theme', 'lp_theme_descr', {
            off: t('lp_theme_off'), violet: t('lp_theme_violet'), crimson: t('lp_theme_crimson'),
            ocean: t('lp_theme_ocean'), emerald: t('lp_theme_emerald'), gold: t('lp_theme_gold')
        }, applyTheme);

        param('lp_bg_trailer', 'trigger', true, 'lp_bg', 'lp_bg_descr', null, function () { if (!bool(field('lp_bg_trailer'))) BG.clear(); });

        param('lp_bg_dim', 'select', 'medium', 'lp_bg_dim', null, {
            light: t('lp_dim_light'), medium: t('lp_dim_medium'), strong: t('lp_dim_strong')
        });

        param('lp_bg_delay', 'select', '1', 'lp_bg_delay', 'lp_bg_delay_descr', {
            '0': '0 ' + t('lp_sec'), '1': '1 ' + t('lp_sec'), '2': '2 ' + t('lp_sec'), '3': '3 ' + t('lp_sec')
        });

        param('lp_bg_sound', 'trigger', false, 'lp_bg_sound');

        param('lp_trailer_mode', 'select', 'clean', 'lp_trailer_mode', 'lp_trailer_descr', {
            clean: t('lp_trailer_clean'), youtube: t('lp_trailer_youtube'), inner: t('lp_trailer_inner'), 'default': t('lp_trailer_default')
        }, function () {
            var m = field('lp_trailer_mode');
            if (m === 'youtube' || m === 'inner') Lampa.Storage.set('player_launch_trailers', m);
        });

        param('lp_trailer_lang', 'select', 'auto', 'lp_trailer_lang', null, {
            auto: t('lp_lang_auto'), ru: t('lp_lang_ru'), en: t('lp_lang_en')
        });

        param('lp_turbo', 'trigger', false, 'lp_turbo', 'lp_turbo_descr', null, function () { setTurbo(bool(field('lp_turbo'))); });
        param('lp_rating_colors', 'trigger', true, 'lp_rating_colors', 'lp_rating_descr');
        param('lp_hide_reactions', 'trigger', false, 'lp_hide_reactions', 'lp_hide_reactions_d', null, applyTheme);
        param('lp_debug', 'trigger', false, 'lp_debug', 'lp_debug_descr');
    }

    /* ───────────────────────── start ───────────────────────── */

    var init = safe('start', function () {
        addLang();
        injectStyles();
        addSettings();
        applyTheme();

        Lampa.Listener.follow('full', onFull);
        Lampa.Listener.follow('activity', onActivity);
        putFirst();
        // Other plugins may register after us, so keep moving to the front
        setTimeout(putFirst, 3000);
        setTimeout(putFirst, 10000);
        window.addEventListener('message', BG.onMessage);
        setInterval(scan, 1000);

        // Never play the background trailer under a real video
        if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.follow('start', function () { BG.stop(); });

        // Say hello once per version, so it's clear the plugin loaded
        if (Lampa.Storage.get('lp_version', '') !== VERSION) {
            if (Lampa.Storage.get('lp_trailer_mode', '') === 'youtube') Lampa.Storage.set('lp_trailer_mode', 'clean');
            Lampa.Storage.set('lp_version', VERSION);
            setTimeout(function () { Lampa.Noty.show(t('lp_loaded')); }, 1500);
        }
    });

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
