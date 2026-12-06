/*!
 * Lampa Plus v1.0
 * Nicer look, Turbo (speed) mode and one-press trailers for Lampa.
 * Install: Settings → Extensions → Add plugin → paste this file's URL.
 */
(function () {
    'use strict';

    if (window.lampa_plus_ready) return;
    window.lampa_plus_ready = true;

    var COMPONENT = 'lampa_plus';

    var THEMES = {
        violet:  { accent: '#8b5cf6', soft: 'rgba(139,92,246,0.28)', glow: 'rgba(139,92,246,0.55)' },
        crimson: { accent: '#e11d48', soft: 'rgba(225,29,72,0.28)',  glow: 'rgba(225,29,72,0.55)' },
        ocean:   { accent: '#0ea5e9', soft: 'rgba(14,165,233,0.28)', glow: 'rgba(14,165,233,0.55)' },
        emerald: { accent: '#10b981', soft: 'rgba(16,185,129,0.28)', glow: 'rgba(16,185,129,0.55)' },
        gold:    { accent: '#f59e0b', soft: 'rgba(245,158,11,0.28)', glow: 'rgba(245,158,11,0.55)' }
    };

    // Built-in Lampa settings that Turbo mode switches off (and restores later)
    var TURBO_KEYS = ['animation', 'advanced_animation', 'glass_style', 'background'];

    /* ───────────────────────── helpers ───────────────────────── */

    function field(name) { return Lampa.Storage.field(name); }

    function t(key) { return Lampa.Lang.translate(key); }

    function bool(v) { return v === true || v === 'true'; }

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
            lp_turbo_descr:      { ru: 'Отключает анимации, размытие и фон — интерфейс работает быстрее', en: 'Turns off animations, blur and moving backgrounds so the app feels faster' },
            lp_trailer_mode:     { ru: 'Трейлеры', en: 'Trailers' },
            lp_trailer_descr:    { ru: 'Кнопка «Трейлер» на карточке запускает лучший трейлер одним нажатием', en: 'A Trailer button on each card plays the best trailer in one press' },
            lp_trailer_default:  { ru: 'Как в Lampa', en: 'Lampa default' },
            lp_trailer_inner:    { ru: 'Одно нажатие — встроенный плеер', en: 'One press — built-in player' },
            lp_trailer_youtube:  { ru: 'Одно нажатие — приложение YouTube', en: 'One press — YouTube app' },
            lp_trailer_lang:     { ru: 'Язык трейлера', en: 'Trailer language' },
            lp_lang_auto:        { ru: 'Мой язык, потом английский', en: 'My language, then English' },
            lp_lang_ru:          { ru: 'Русский', en: 'Russian' },
            lp_lang_en:          { ru: 'Английский', en: 'English' },
            lp_readable:         { ru: 'Читаемая карточка', en: 'Readable card' },
            lp_readable_descr:   { ru: 'Затемняет фон за текстом, чтобы фоновые трейлеры не мешали читать', en: 'Darkens behind the text so background trailers don\'t wash it out' },
            lp_rating_colors:    { ru: 'Цветные рейтинги', en: 'Coloured ratings' },
            lp_rating_descr:     { ru: 'Зелёный — хорошо, жёлтый — средне, красный — слабо', en: 'Green = good, yellow = average, red = weak' },
            lp_hide_reactions:   { ru: 'Скрыть реакции', en: 'Hide reactions' },
            lp_hide_reactions_d: { ru: 'Убирает строку с эмодзи на карточке', en: 'Removes the emoji reaction row on cards' },
            lp_btn_trailer:      { ru: 'Трейлер', en: 'Trailer' },
            lp_no_trailer:       { ru: 'Трейлер не найден', en: 'No trailer found' }
        });
    }

    /* ───────────────────────── styles ───────────────────────── */

    var BASE_CSS = [
        /* Theme accent (only when body has lp-themed) */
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

        /* Turbo mode: no transitions or blur */
        'body.lp-turbo .card,body.lp-turbo .card__view,body.lp-turbo .menu__item,body.lp-turbo .selector,body.lp-turbo .full-start__button,body.lp-turbo .settings-param,body.lp-turbo .selectbox-item{transition:none!important}',
        'body.lp-turbo *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
        'body.lp-turbo .full-start__background{filter:none!important;transition:none!important}',

        /* Readable card: dark gradient and text shadow over backdrops/background trailers */
        'body.lp-readable .full-start-new{position:relative}',
        'body.lp-readable .full-start-new::before{content:"";position:absolute;left:0;top:0;bottom:0;width:75%;background:linear-gradient(90deg,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.55) 55%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:0}',
        'body.lp-readable .full-start-new__body{position:relative;z-index:1}',
        'body.lp-readable .full-start-new__title,body.lp-readable .full-start-new__tagline,body.lp-readable .full-start-new__details,body.lp-readable .full-start-new__head,body.lp-readable .full-start__rate{text-shadow:0 0.1em 0.5em rgba(0,0,0,0.9)}',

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
        if (document.getElementById('lampa-plus-css')) return;
        var style = document.createElement('style');
        style.id = 'lampa-plus-css';
        style.textContent = BASE_CSS;
        document.head.appendChild(style);
    }

    function applyTheme() {
        var name = field('lp_theme');
        var body = document.body;
        var theme = THEMES[name];

        if (theme) {
            body.style.setProperty('--lp-accent', theme.accent);
            body.style.setProperty('--lp-soft', theme.soft);
            body.style.setProperty('--lp-glow', theme.glow);
            body.classList.add('lp-themed');
        } else {
            body.classList.remove('lp-themed');
        }

        body.classList.toggle('lp-readable', bool(field('lp_readable')));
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
            // Remember the user's previous values only once, so toggling twice can't lose them
            if (!Lampa.Storage.get('lp_turbo_saved', '')) Lampa.Storage.set('lp_turbo_saved', JSON.stringify(saved));
        } else {
            var raw = Lampa.Storage.get('lp_turbo_saved', '');
            var prev = {};
            try { prev = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {}); } catch (e) { prev = {}; }
            TURBO_KEYS.forEach(function (key) {
                if (prev[key] !== undefined && prev[key] !== 'unset') Lampa.Storage.set(key, prev[key]);
                else Lampa.Storage.set(key, key === 'animation' || key === 'background');
            });
            Lampa.Storage.set('lp_turbo_saved', '');
        }
        applyTheme();
    }

    /* ───────────────────────── trailers ───────────────────────── */

    function syncTrailerPlayer() {
        var mode = field('lp_trailer_mode');
        if (mode === 'youtube') Lampa.Storage.set('player_launch_trailers', 'youtube');
        else if (mode === 'inner') Lampa.Storage.set('player_launch_trailers', 'inner');
    }

    function pickTrailer(videos) {
        var list = (videos && videos.results) ? videos.results.slice() : [];

        list = list.filter(function (v) {
            return v && v.key && (v.site === undefined || v.site === 'YouTube' || v.youtube === true);
        });
        if (!list.length) return null;

        var pref = field('lp_trailer_lang');
        var mine = pref === 'auto' ? (field('tmdb_lang') || 'ru') : pref;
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

    function playTrailer(video) {
        var mode = field('lp_trailer_mode');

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

    function addTrailerButton(e) {
        if (field('lp_trailer_mode') === 'default') return;

        var root = e.object && e.object.activity ? e.object.activity.render() : e.body;
        if (!root || root.find('.lp-trailer-btn').length) return;

        var video = pickTrailer(e.data && e.data.videos);
        if (!video) return;

        var btn = $('<div class="full-start__button selector lp-trailer-btn">' + TRAILER_ICON + '<span>' + t('lp_btn_trailer') + '</span></div>');

        btn.on('hover:enter', function () { playTrailer(video); });

        var play = root.find('.full-start-new__buttons .button--play');
        if (play.length) play.after(btn);
        else {
            var buttons = root.find('.full-start-new__buttons, .full-start__buttons').eq(0);
            if (buttons.length) buttons.append(btn);
            else return;
        }

        // Let the remote see the new button
        try {
            if (Lampa.Controller.enabled().name === 'full_start') Lampa.Controller.toggle('full_start');
        } catch (err) {}
    }

    /* ───────────────────────── ratings ───────────────────────── */

    function colourRatings(root) {
        if (!bool(field('lp_rating_colors')) || !root) return;
        root.find('.full-start__rate').each(function () {
            var el = $(this);
            var val = parseFloat((el.children().first().text() || '').replace(',', '.'));
            el.removeClass('lp-good lp-mid lp-bad');
            if (isNaN(val) || val <= 0) return;
            el.addClass(val >= 7 ? 'lp-good' : val >= 5.5 ? 'lp-mid' : 'lp-bad');
        });
    }

    /* ───────────────────────── settings ───────────────────────── */

    var ICON = '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M22 4l4.6 10.4L37 19l-10.4 4.6L22 34l-4.6-10.4L7 19l10.4-4.6L22 4z" stroke="white" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="35" cy="35" r="3.5" fill="white"/></svg>';

    function addSettings() {
        Lampa.SettingsApi.addComponent({
            component: COMPONENT,
            name: t('lp_title'),
            icon: ICON,
            before: 'interface'
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: {
                name: 'lp_theme', type: 'select', default: 'violet',
                values: {
                    off: t('lp_theme_off'), violet: t('lp_theme_violet'), crimson: t('lp_theme_crimson'),
                    ocean: t('lp_theme_ocean'), emerald: t('lp_theme_emerald'), gold: t('lp_theme_gold')
                }
            },
            field: { name: t('lp_theme'), description: t('lp_theme_descr') },
            onChange: applyTheme
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'lp_turbo', type: 'trigger', default: false },
            field: { name: t('lp_turbo'), description: t('lp_turbo_descr') },
            onChange: function () { setTurbo(bool(field('lp_turbo'))); }
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: {
                name: 'lp_trailer_mode', type: 'select', default: 'youtube',
                values: { 'default': t('lp_trailer_default'), inner: t('lp_trailer_inner'), youtube: t('lp_trailer_youtube') }
            },
            field: { name: t('lp_trailer_mode'), description: t('lp_trailer_descr') },
            onChange: syncTrailerPlayer
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: {
                name: 'lp_trailer_lang', type: 'select', default: 'auto',
                values: { auto: t('lp_lang_auto'), ru: t('lp_lang_ru'), en: t('lp_lang_en') }
            },
            field: { name: t('lp_trailer_lang') }
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'lp_readable', type: 'trigger', default: true },
            field: { name: t('lp_readable'), description: t('lp_readable_descr') },
            onChange: applyTheme
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'lp_rating_colors', type: 'trigger', default: true },
            field: { name: t('lp_rating_colors'), description: t('lp_rating_descr') }
        });

        Lampa.SettingsApi.addParam({
            component: COMPONENT,
            param: { name: 'lp_hide_reactions', type: 'trigger', default: false },
            field: { name: t('lp_hide_reactions'), description: t('lp_hide_reactions_d') },
            onChange: applyTheme
        });
    }

    /* ───────────────────────── start ───────────────────────── */

    function init() {
        addLang();
        injectStyles();
        addSettings();
        applyTheme();
        syncTrailerPlayer();

        Lampa.Listener.follow('full', function (e) {
            if (e.type !== 'complite') return;

            addTrailerButton(e);

            var root = e.object && e.object.activity ? e.object.activity.render() : e.body;
            // IMDb / KP ratings arrive a little later, so colour a few times
            colourRatings(root);
            setTimeout(function () { colourRatings(root); }, 1500);
            setTimeout(function () { colourRatings(root); }, 4000);
        });
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
