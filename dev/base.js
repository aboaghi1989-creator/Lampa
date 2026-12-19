/*!
 * Lampa N v2.1
 * Nicer look, Turbo (speed) mode, background trailers and one-press trailers for Lampa.
 * Install: Settings \u2192 Extensions \u2192 Add plugin \u2192 paste this file's URL.
 */
(function () {
    'use strict';

    if (window.lampa_n_ready) return;
    if (window.lampa_plus_ready) {
        // Lampa Plus is already running: two would fight over the same screens
        var warn = function () { try { Lampa.Noty.show('Lampa N: turn off Lampa Plus in Extensions, then restart Lampa'); } catch (e) {} };
        if (window.appready) warn(); else setTimeout(warn, 4000);
        return;
    }
    window.lampa_n_ready = true;
    window.lampa_plus_ready = true; // stops Lampa Plus if it loads after us

    var VERSION = '2.1';
    var COMPONENT = 'lampa_n';

    // Black "N" screen while Lampa starts (the loader puts it up first; this covers older loaders).
    // Lampa N's own identical splash replaces it, so Lampa's loading screen is never seen.
    function bootCover() {
        try {
            if (window.appready || document.getElementById('ln-boot')) return;
            if (String(localStorage.getItem('ln_app')) === 'false') return;
            var c = document.createElement('div');
            c.id = 'ln-boot';
            c.innerHTML = '<style>#ln-boot{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
                '#ln-boot b{font:800 9.375vw/1 Manrope,Roboto,Arial,sans-serif;color:#e50914;letter-spacing:-.3vw;animation:lnbP 1.6s ease-in-out infinite}' +
                '#ln-boot i{margin-top:2.344vw;width:2.656vw;height:2.656vw;border-radius:50%;border:3px solid rgba(229,9,20,.2);border-top-color:#e50914;animation:lnbS .9s linear infinite}' +
                '@keyframes lnbS{to{transform:rotate(360deg)}}@keyframes lnbP{50%{transform:scale(.94);opacity:.85}}</style><b>N</b><i></i>';
            (document.body || document.documentElement).appendChild(c);
            setTimeout(bootDrop, 20000);
        } catch (e) {}
    }
    function bootDrop() {
        var c = document.getElementById('ln-boot');
        if (c && c.parentNode) c.parentNode.removeChild(c);
    }
    bootCover();

    // start-up timing (ms since the page began loading), shown in Settings → About
    var LNT = {};
    function mark(k) { try { if (!LNT[k]) LNT[k] = Math.round(window.performance.now()); } catch (e) {} }
    try { if (window.ln_t_loader) LNT.loader = Math.round(window.ln_t_loader); } catch (e) {}
    mark('code');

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
    // Only the blur (glass) effect: switching off Lampa's animations made scrolling heavier on TVs
    var TURBO_KEYS = ['glass_style'];

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 helpers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function field(name) { return Lampa.Storage.field(name); }
    function t(key) { return Lampa.Lang.translate(key); }
    function bool(v) { return v === true || v === 'true'; }

    function safe(name, fn) {
        return function () {
            try { return fn.apply(this, arguments); }
            catch (err) {
                console.error('Lampa N', name, err);
                try { Lampa.Noty.show('Lampa N: ' + name + ' \u2014 ' + (err && err.message ? err.message : err)); } catch (e) {}
            }
        };
    }

    function dbg(msg) {
        if (!bool(field('ln_debug'))) return;
        console.log('Lampa N', msg);
        try { Lampa.Noty.show('LP: ' + msg); } catch (e) {}
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 text \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function addLang() {
        Lampa.Lang.add({
            ln_title:            { ru: 'Lampa N', en: 'Lampa N' },
            ln_theme:            { ru: '\u0426\u0432\u0435\u0442\u043e\u0432\u0430\u044f \u0442\u0435\u043c\u0430', en: 'Colour theme' },
            ln_theme_descr:      { ru: '\u0426\u0432\u0435\u0442 \u0432\u044b\u0434\u0435\u043b\u0435\u043d\u0438\u044f \u043a\u043d\u043e\u043f\u043e\u043a, \u043a\u0430\u0440\u0442\u043e\u0447\u0435\u043a \u0438 \u043c\u0435\u043d\u044e', en: 'Highlight colour for buttons, cards and menus' },
            ln_theme_off:        { ru: '\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u0430\u044f', en: 'Lampa default' },
            ln_theme_violet:     { ru: '\u0424\u0438\u043e\u043b\u0435\u0442\u043e\u0432\u0430\u044f', en: 'Violet' },
            ln_theme_crimson:    { ru: '\u041a\u0440\u0430\u0441\u043d\u0430\u044f', en: 'Crimson' },
            ln_theme_ocean:      { ru: '\u041e\u043a\u0435\u0430\u043d', en: 'Ocean' },
            ln_theme_emerald:    { ru: '\u0418\u0437\u0443\u043c\u0440\u0443\u0434', en: 'Emerald' },
            ln_theme_gold:       { ru: '\u0417\u043e\u043b\u043e\u0442\u043e', en: 'Gold' },
            ln_turbo:            { ru: '\u0422\u0443\u0440\u0431\u043e-\u0440\u0435\u0436\u0438\u043c', en: 'Turbo mode' },
            ln_turbo_descr:      { ru: '\u041e\u0442\u043a\u043b\u044e\u0447\u0430\u0435\u0442 \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435 (\u0441\u0442\u0435\u043a\u043b\u043e) \u0437\u0430 \u043c\u0435\u043d\u044e', en: 'Turns off the blur (glass) effect behind menus' },
            ln_bg:               { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u043d\u0430 \u0444\u043e\u043d\u0435', en: 'Background trailer' },
            ln_bg_descr:         { ru: '\u0422\u0438\u0445\u0438\u0439 \u0437\u0430\u0442\u0435\u043c\u043d\u0451\u043d\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0437\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u043e\u0439, \u043f\u043b\u0430\u0432\u043d\u043e \u043f\u043e\u044f\u0432\u043b\u044f\u0435\u0442\u0441\u044f', en: 'A muted, darkened trailer plays behind the card and fades in smoothly' },
            ln_bg_dim:           { ru: '\u0417\u0430\u0442\u0435\u043c\u043d\u0435\u043d\u0438\u0435 \u0444\u043e\u043d\u0430', en: 'Background darkness' },
            ln_dim_light:        { ru: '\u041b\u0451\u0433\u043a\u043e\u0435', en: 'Light' },
            ln_dim_medium:       { ru: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435', en: 'Medium' },
            ln_dim_strong:       { ru: '\u0421\u0438\u043b\u044c\u043d\u043e\u0435', en: 'Strong' },
            ln_bg_delay:         { ru: '\u0417\u0430\u0434\u0435\u0440\u0436\u043a\u0430 \u0437\u0430\u043f\u0443\u0441\u043a\u0430', en: 'Start delay' },
            ln_bg_delay_descr:   { ru: '\u041f\u0430\u0443\u0437\u0430 \u043f\u0435\u0440\u0435\u0434 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u043e\u0439, \u0447\u0442\u043e\u0431\u044b \u043b\u0438\u0441\u0442\u0430\u0442\u044c \u0431\u0435\u0437 \u0442\u043e\u0440\u043c\u043e\u0437\u043e\u0432', en: 'Wait before loading, so browsing stays smooth' },
            ln_bg_sound:         { ru: '\u0417\u0432\u0443\u043a \u0444\u043e\u043d\u043e\u0432\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Background trailer sound' },
            ln_sec:              { ru: '\u0441\u0435\u043a', en: 's' },
            ln_trailer_mode:     { ru: '\u041a\u043d\u043e\u043f\u043a\u0430 \u00ab\u0422\u0440\u0435\u0439\u043b\u0435\u0440\u00bb', en: 'Trailer button' },
            ln_trailer_descr:    { ru: '\u041f\u043e\u043b\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0441\u043e \u0437\u0432\u0443\u043a\u043e\u043c \u043e\u0434\u043d\u0438\u043c \u043d\u0430\u0436\u0430\u0442\u0438\u0435\u043c', en: 'Full trailer with sound in one press' },
            ln_trailer_default:  { ru: '\u0412\u044b\u043a\u043b\u044e\u0447\u0435\u043d\u0430', en: 'Off' },
            ln_trailer_clean:    { ru: '\u0427\u0438\u0441\u0442\u044b\u0439 \u043f\u043b\u0435\u0435\u0440 (\u0431\u0435\u0437 YouTube)', en: 'Clean player (no YouTube UI)' },
            ln_trailer_inner:    { ru: '\u0412\u0441\u0442\u0440\u043e\u0435\u043d\u043d\u044b\u0439 \u043f\u043b\u0435\u0435\u0440', en: 'Built-in player' },
            ln_trailer_failed:   { ru: '\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0437\u0430\u043f\u0443\u0441\u0442\u0438\u0442\u044c \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0432\u043e \u0432\u0441\u0442\u0440\u043e\u0435\u043d\u043d\u043e\u043c \u043f\u043b\u0435\u0435\u0440\u0435', en: 'Trailer could not start in the built-in player' },
            ln_trailer_youtube:  { ru: '\u041f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435 YouTube', en: 'YouTube app' },
            ln_trailer_lang:     { ru: '\u042f\u0437\u044b\u043a \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Trailer language' },
            ln_lang_auto:        { ru: '\u042f\u0437\u044b\u043a Lampa, \u043f\u043e\u0442\u043e\u043c \u0430\u043d\u0433\u043b\u0438\u0439\u0441\u043a\u0438\u0439', en: 'Lampa language, then English' },
            ln_lang_ru:          { ru: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', en: 'Russian' },
            ln_lang_en:          { ru: '\u0410\u043d\u0433\u043b\u0438\u0439\u0441\u043a\u0438\u0439', en: 'English' },
            ln_rating_colors:    { ru: '\u0426\u0432\u0435\u0442\u043d\u044b\u0435 \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u0438', en: 'Coloured ratings' },
            ln_rating_descr:     { ru: '\u0417\u0435\u043b\u0451\u043d\u044b\u0439 \u2014 \u0445\u043e\u0440\u043e\u0448\u043e, \u0436\u0451\u043b\u0442\u044b\u0439 \u2014 \u0441\u0440\u0435\u0434\u043d\u0435, \u043a\u0440\u0430\u0441\u043d\u044b\u0439 \u2014 \u0441\u043b\u0430\u0431\u043e', en: 'Green = good, yellow = average, red = weak' },
            ln_hide_reactions:   { ru: '\u0421\u043a\u0440\u044b\u0442\u044c \u0440\u0435\u0430\u043a\u0446\u0438\u0438', en: 'Hide reactions' },
            ln_hide_reactions_d: { ru: '\u0423\u0431\u0438\u0440\u0430\u0435\u0442 \u0441\u0442\u0440\u043e\u043a\u0443 \u0441 \u044d\u043c\u043e\u0434\u0437\u0438 \u043d\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435', en: 'Removes the emoji reaction row on cards' },
            ln_debug:            { ru: '\u0414\u0438\u0430\u0433\u043d\u043e\u0441\u0442\u0438\u043a\u0430', en: 'Diagnostics' },
            ln_debug_descr:      { ru: '\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u043e \u043a\u0430\u0436\u0434\u043e\u043c \u0448\u0430\u0433\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Shows a message at each trailer step, to find problems' },
            ln_yt_search:        { ru: '\u0418\u0441\u043a\u0430\u0442\u044c \u0440\u0443\u0441\u0441\u043a\u0438\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b \u043d\u0430 YouTube', en: 'Find Russian trailers on YouTube' },
            ln_yt_search_d:      { ru: '\u0415\u0441\u043b\u0438 \u0432 TMDB \u043d\u0435\u0442 \u0440\u0443\u0441\u0441\u043a\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430, \u0438\u0449\u0435\u0442 \u0435\u0433\u043e \u043d\u0430 YouTube', en: 'If TMDB has no Russian trailer, search YouTube for one' },
            ln_idle:             { ru: '\u0420\u0435\u0436\u0438\u043c \u043a\u0438\u043d\u043e', en: 'Cinema mode' },
            ln_idle_d:           { ru: '\u0427\u0435\u0440\u0435\u0437 \u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0441\u0435\u043a\u0443\u043d\u0434 \u0441\u043a\u0440\u044b\u0442\u044c \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0443 \u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0442\u043e\u043b\u044c\u043a\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440. \u041b\u044e\u0431\u0430\u044f \u043a\u043d\u043e\u043f\u043a\u0430 \u0432\u043e\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0443', en: 'Hide the card and show only the trailer after this many seconds. Any button brings it back' },
            ln_off:              { ru: '\u0412\u044b\u043a\u043b', en: 'Off' },
            ln_bg_quality:       { ru: '\u041a\u0430\u0447\u0435\u0441\u0442\u0432\u043e \u0444\u043e\u043d\u043e\u0432\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Background trailer quality' },
            ln_bg_quality_d:     { ru: '\u041d\u0438\u0436\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e \u2014 \u0431\u044b\u0441\u0442\u0440\u0435\u0435 \u043c\u0435\u043d\u044e. \u041f\u043e\u043b\u043d\u043e\u044d\u043a\u0440\u0430\u043d\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0432\u0441\u0435\u0433\u0434\u0430 \u0432 \u0445\u043e\u0440\u043e\u0448\u0435\u043c \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u0435', en: 'Lower = faster menus. The full-screen trailer always plays in good quality' },
            ln_q_low:            { ru: '\u041d\u0438\u0437\u043a\u043e\u0435 (\u0441\u0430\u043c\u043e\u0435 \u0431\u044b\u0441\u0442\u0440\u043e\u0435)', en: 'Low (fastest)' },
            ln_q_medium:         { ru: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435', en: 'Medium' },
            ln_q_high:           { ru: '\u0412\u044b\u0441\u043e\u043a\u043e\u0435', en: 'High' },
            ln_glass: { ru: '\u0421\u0442\u0438\u043b\u044c \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430', en: 'Interface style' },
            ln_glass_d: { ru: '\u0421\u043e\u0432\u0440\u0435\u043c\u0435\u043d\u043d\u044b\u0439 \u2014 \u0447\u0438\u0441\u0442\u043e \u0438 \u0431\u044b\u0441\u0442\u0440\u043e. \u0421\u0442\u0435\u043a\u043b\u043e \u2014 \u043f\u043e\u043b\u0443\u043f\u0440\u043e\u0437\u0440\u0430\u0447\u043d\u044b\u0435 \u043f\u0430\u043d\u0435\u043b\u0438, \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435 \u0442\u044f\u0436\u0435\u043b\u0435\u0435 \u0434\u043b\u044f \u0422\u0412', en: 'Modern is clean and fast. Glass adds see-through panels; blur is heavier for the TV' },
            ln_glass_lite: { ru: '\u0421\u0442\u0435\u043a\u043b\u043e (\u043b\u0451\u0433\u043a\u043e\u0435)', en: 'Glass (lite)' },
            ln_glass_blur: { ru: '\u0421\u0442\u0435\u043a\u043b\u043e \u0441 \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435\u043c', en: 'Glass with blur' },
            ln_focus_lift: { ru: '\u041f\u043e\u0434\u044a\u0451\u043c \u043f\u043e\u0441\u0442\u0435\u0440\u043e\u0432', en: 'Poster lift' },
            ln_focus_lift_d: { ru: '\u0412\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0439 \u043f\u043e\u0441\u0442\u0435\u0440 \u043f\u0440\u0438\u043f\u043e\u0434\u043d\u0438\u043c\u0430\u0435\u0442\u0441\u044f \u0438 \u0441\u0432\u0435\u0442\u0438\u0442\u0441\u044f', en: 'The selected poster lifts and glows' },
            ln_logo: { ru: '\u041b\u043e\u0433\u043e\u0442\u0438\u043f \u0432\u043c\u0435\u0441\u0442\u043e \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f', en: 'Logo instead of title' },
            ln_logo_d: { ru: '\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u044c\u043d\u044b\u0439 \u043b\u043e\u0433\u043e\u0442\u0438\u043f \u0444\u0438\u043b\u044c\u043c\u0430 \u043d\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435', en: 'The film\u2019s official logo on the card' },
            ln_poster_color: { ru: '\u0426\u0432\u0435\u0442\u0430 \u0438\u0437 \u043f\u043e\u0441\u0442\u0435\u0440\u0430', en: 'Colours from the poster' },
            ln_poster_color_d: { ru: '\u041a\u043d\u043e\u043f\u043a\u0438 \u0438 \u0441\u0432\u0435\u0447\u0435\u043d\u0438\u0435 \u0432 \u0446\u0432\u0435\u0442\u0430\u0445 \u0444\u0438\u043b\u044c\u043c\u0430', en: 'Buttons and glow take the film\u2019s colours' },
            ln_kp: { ru: '\u0420\u0435\u0439\u0442\u0438\u043d\u0433\u0438 \u041a\u0438\u043d\u043e\u043f\u043e\u0438\u0441\u043a\u0430 \u0438 IMDb', en: 'Kinopoisk and IMDb ratings' },
            ln_kp_d: { ru: '\u0412 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435, \u043d\u0430\u0434 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435\u043c', en: 'On the details screen, above the title' },
            ln_ends_at: { ru: '\u00ab\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432\u2026\u00bb', en: '\u201cEnds at\u2026\u201d' },
            ln_ends_at_d: { ru: '\u0412\u043e \u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0437\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0444\u0438\u043b\u044c\u043c, \u0435\u0441\u043b\u0438 \u043d\u0430\u0447\u0430\u0442\u044c \u0441\u0435\u0439\u0447\u0430\u0441', en: 'When the film ends if you start now' },
            ln_new_episode: { ru: '\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f', en: 'New episode' },
            ln_new_episode_d: { ru: '\u0414\u0430\u0442\u0430 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0435\u0439 \u0441\u0435\u0440\u0438\u0438 \u0443 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432', en: 'Date of the next episode for series' },
            ln_new_badge: { ru: '\u0417\u043d\u0430\u0447\u043e\u043a \u00ab\u041d\u043e\u0432\u0438\u043d\u043a\u0430\u00bb', en: '\u201cNew\u201d badge' },
            ln_new_badge_d: { ru: '\u041d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0430\u0445 \u0432\u044b\u0448\u0435\u0434\u0448\u0438\u0445 \u0437\u0430 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0435 2 \u043d\u0435\u0434\u0435\u043b\u0438', en: 'On posters released in the last 2 weeks' },
            ln_color_keys: { ru: '\u0426\u0432\u0435\u0442\u043d\u044b\u0435 \u043a\u043d\u043e\u043f\u043a\u0438 \u043f\u0443\u043b\u044c\u0442\u0430', en: 'Remote colour buttons' },
            ln_color_keys_d: { ru: '\u0417\u0435\u043b\u0451\u043d\u0430\u044f \u2014 \u0442\u0440\u0435\u0439\u043b\u0435\u0440, \u0436\u0451\u043b\u0442\u0430\u044f \u2014 \u0437\u0430\u043a\u043b\u0430\u0434\u043a\u0430, \u0441\u0438\u043d\u044f\u044f \u2014 \u0440\u0435\u0436\u0438\u043c \u043a\u0438\u043d\u043e, \u043a\u0440\u0430\u0441\u043d\u0430\u044f \u2014 \u043d\u0430\u0432\u0435\u0440\u0445', en: 'Green trailer, yellow bookmark, blue cinema mode, red back to top' },
            ln_cat: { ru: 'Большой каталог', en: 'Bigger catalogue' },
            ln_cat_d: { ru: 'Намного больше рядов на главной, в фильмах и сериалах (Netflix, Prime Video, Apple TV+, жанры, десятилетия…); ряды не кончаются ни вправо, ни вниз. Меняется при следующем открытии страницы.', en: 'Many more rows on Home, Films and Series (Netflix, Prime Video, Apple TV+, genres, decades…); rows never end, to the right or downwards. Takes effect the next time a page opens.' },
            ln_moods: { ru: '\u041f\u043e\u0434\u0431\u043e\u0440\u043a\u0438 \u043f\u043e \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043d\u0438\u044e', en: 'Mood rows' },
            ln_moods_d: { ru: '\u0420\u044f\u0434\u044b \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439: \u0414\u043e\u0436\u0434\u043b\u0438\u0432\u044b\u0439 \u0432\u0435\u0447\u0435\u0440, \u0421\u043c\u0435\u0448\u043d\u043e \u0434\u043e \u0441\u043b\u0451\u0437 \u0438 \u0434\u0440\u0443\u0433\u0438\u0435', en: 'Home rows: Rainy evening, Laugh out loud and more' },
            ln_preview: { ru: '\u041f\u0440\u0435\u0432\u044c\u044e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430 \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0435', en: 'Trailer preview on posters' },
            ln_preview_d: { ru: '\u0427\u0435\u0440\u0435\u0437 2 \u0441\u0435\u043a\u0443\u043d\u0434\u044b \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0435 \u0438\u0433\u0440\u0430\u0435\u0442 \u0442\u0438\u0445\u0438\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440. \u041d\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u0442 \u0422\u0412', en: 'After 2 seconds a muted trailer plays in the poster. Heavier for the TV' },
            ln_style_modern: { ru: '\u0421\u043e\u0432\u0440\u0435\u043c\u0435\u043d\u043d\u044b\u0439 (\u043f\u043b\u043e\u0441\u043a\u0438\u0439, \u0440\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0443\u0435\u0442\u0441\u044f)', en: 'Modern (flat, recommended)' },
            ln_top10:        { ru: '\u0422\u043e\u043f-10 \u043d\u0435\u0434\u0435\u043b\u0438', en: 'Top 10 this week' },
            ln_top10_d:      { ru: '\u0420\u044f\u0434 \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439 \u0441 \u0431\u043e\u043b\u044c\u0448\u0438\u043c\u0438 \u043d\u043e\u043c\u0435\u0440\u0430\u043c\u0438 1\u201310 \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0430\u0445', en: 'Home row with big 1-10 numbers on the posters' },
            ln_best_month:   { ru: '\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', en: 'Best of the month' },
            ln_best_month_d: { ru: '\u0424\u0438\u043b\u044c\u043c\u044b \u0441 \u043b\u0443\u0447\u0448\u0438\u043c\u0438 \u043e\u0446\u0435\u043d\u043a\u0430\u043c\u0438, \u0432\u044b\u0448\u0435\u0434\u0448\u0438\u0435 \u0437\u0430 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0435 30 \u0434\u043d\u0435\u0439', en: 'Highest-rated films released in the last 30 days' },
            ln_ntheme: { ru: '\u041e\u0444\u043e\u0440\u043c\u043b\u0435\u043d\u0438\u0435 Lampa N', en: 'Lampa N look' },
            ln_ntheme_d: { ru: '\u0422\u0451\u043c\u043d\u044b\u0439 \u043f\u043b\u043e\u0441\u043a\u0438\u0439 \u0441\u0442\u0438\u043b\u044c, \u0431\u0435\u043b\u043e\u0435 \u0432\u044b\u0434\u0435\u043b\u0435\u043d\u0438\u0435, \u0448\u0440\u0438\u0444\u0442 Manrope', en: 'Dark flat style, white selection, Manrope font' },
            ln_accent: { ru: '\u0410\u043a\u0446\u0435\u043d\u0442\u043d\u044b\u0439 \u0446\u0432\u0435\u0442', en: 'Accent colour' },
            ln_acc_crimson: { ru: '\u041c\u0430\u043b\u0438\u043d\u043e\u0432\u044b\u0439', en: 'Crimson' },
            ln_acc_red: { ru: '\u041a\u0440\u0430\u0441\u043d\u044b\u0439', en: 'Red' },
            ln_acc_amber: { ru: '\u042f\u043d\u0442\u0430\u0440\u043d\u044b\u0439', en: 'Amber' },
            ln_acc_blue: { ru: '\u0421\u0438\u043d\u0438\u0439', en: 'Blue' },
            ln_acc_violet: { ru: '\u0424\u0438\u043e\u043b\u0435\u0442\u043e\u0432\u044b\u0439', en: 'Violet' },
            ln_expand: { ru: '\u0423\u0432\u0435\u043b\u0438\u0447\u0435\u043d\u0438\u0435 \u043f\u043b\u0438\u0442\u043a\u0438', en: 'Tile grows when selected' },
            ln_expand_d: { ru: '\u0412\u044b\u0431\u0440\u0430\u043d\u043d\u0430\u044f \u043f\u043b\u0438\u0442\u043a\u0430 \u0443\u0432\u0435\u043b\u0438\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044f \u0438 \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442 \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044e', en: 'The selected tile grows and shows its info' },
            ln_dd: { ru: '\u0427\u0438\u0441\u0442\u044b\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b (Digital Digest)', en: 'Clean trailers (Digital Digest)' },
            ln_dd_d: { ru: '\u0410\u043d\u0433\u043b\u0438\u0439\u0441\u043a\u0438\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b \u0431\u0435\u0437 YouTube: \u0431\u0435\u0437 \u043d\u0430\u0434\u043f\u0438\u0441\u0435\u0439, \u0431\u044b\u0441\u0442\u0440\u0435\u0435, 1080p. YouTube \u2014 \u0435\u0441\u043b\u0438 \u0442\u0430\u043c \u043d\u0435\u0442', en: 'English trailers without YouTube: no overlays, faster, 1080p. YouTube when it has none' },
            ln_tr_next: { ru: '\u0413\u043e\u0442\u043e\u0432\u0438\u0442\u044c \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440', en: 'Get the next trailer ready' },
            ln_tr_next_d: { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u043f\u043b\u0438\u0442\u043a\u0438 \u0441\u043f\u0440\u0430\u0432\u0430 \u0437\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u0442\u0441\u044f \u0437\u0430\u0440\u0430\u043d\u0435\u0435: \u043f\u0435\u0440\u0435\u0445\u043e\u0434 \u0432\u043f\u0440\u0430\u0432\u043e \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442 \u0435\u0433\u043e \u043f\u043e\u0447\u0442\u0438 \u0441\u0440\u0430\u0437\u0443. \u041d\u0443\u0436\u043d\u0430 \u043c\u043e\u0449\u043d\u0430\u044f \u043f\u0440\u0438\u0441\u0442\u0430\u0432\u043a\u0430: \u043d\u0430 TCL \u0441 2 \u0413\u0411 Lampa \u043f\u0430\u0434\u0430\u043b\u0430', en: 'The trailer of the tile on the right loads in advance, so moving right shows it almost at once. Needs a stronger box: it crashed Lampa on the 2 GB TCL' },
            ln_expand_trailer: { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u0432 \u043f\u043b\u0438\u0442\u043a\u0435', en: 'Trailer inside the tile' },
            ln_expand_trailer_d: { ru: '\u0427\u0435\u0440\u0435\u0437 \u0441\u0435\u043a\u0443\u043d\u0434\u0443 \u0432 \u0443\u0432\u0435\u043b\u0438\u0447\u0435\u043d\u043d\u043e\u0439 \u043f\u043b\u0438\u0442\u043a\u0435 \u043f\u043b\u0430\u0432\u043d\u043e \u0437\u0430\u043f\u0443\u0441\u043a\u0430\u0435\u0442\u0441\u044f \u0442\u0438\u0445\u0438\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440', en: 'After a moment a muted trailer fades in inside the grown tile' },
            ln_wide: { ru: '\u0428\u0438\u0440\u043e\u043a\u0438\u0435 \u043f\u043b\u0438\u0442\u043a\u0438', en: 'Wide tiles' },
            ln_wide_d: { ru: '\u0420\u044f\u0434\u044b \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439 \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u044e\u0442 \u043a\u0430\u0434\u0440\u044b \u0438\u0437 \u0444\u0438\u043b\u044c\u043c\u0430 \u0432\u043c\u0435\u0441\u0442\u043e \u043f\u043e\u0441\u0442\u0435\u0440\u043e\u0432', en: 'Home rows show wide film stills instead of posters' },
            ln_showcase: { ru: '\u0412\u0438\u0442\u0440\u0438\u043d\u0430 \u0441\u0432\u0435\u0440\u0445\u0443', en: 'Showcase at the top' },
            ln_showcase_d: { ru: '\u041d\u0430\u0437\u0432\u0430\u043d\u0438\u0435 \u0438 \u043e\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u0433\u043e \u0444\u0438\u043b\u044c\u043c\u0430 \u0432\u0432\u0435\u0440\u0445\u0443 \u0433\u043b\u0430\u0432\u043d\u043e\u0439', en: 'The selected title\u2019s name and story at the top of home' },
            ln_top_badge: { ru: '\u0417\u043d\u0430\u0447\u043e\u043a \u0422\u043e\u043f-10', en: 'Top 10 badge' },
            ln_top_badge_d: { ru: '\u041d\u0430 \u043f\u043b\u0438\u0442\u043a\u0430\u0445 \u0438\u0437 \u0441\u0435\u0433\u043e\u0434\u043d\u044f\u0448\u043d\u0435\u0433\u043e \u0422\u043e\u043f-10', en: 'On tiles in today\u2019s Top 10' },
            ln_list_badge: { ru: '\u0417\u043d\u0430\u0447\u043e\u043a \u00ab\u0412 \u043c\u043e\u0451\u043c \u0441\u043f\u0438\u0441\u043a\u0435\u00bb', en: '\u201cIn my list\u201d tick' },
            ln_list_badge_d: { ru: '\u0413\u0430\u043b\u043e\u0447\u043a\u0430 \u043d\u0430 \u0444\u0438\u043b\u044c\u043c\u0430\u0445 \u0438\u0437 \u0437\u0430\u043a\u043b\u0430\u0434\u043e\u043a', en: 'A tick on bookmarked titles' },
            ln_app: { ru: '\u041e\u0442\u043a\u0440\u044b\u0432\u0430\u0442\u044c Lampa N \u043f\u0440\u0438 \u0437\u0430\u043f\u0443\u0441\u043a\u0435', en: 'Open Lampa N at start' },
            ln_app_d: { ru: '\u0421\u043e\u0431\u0441\u0442\u0432\u0435\u043d\u043d\u044b\u0435 \u044d\u043a\u0440\u0430\u043d\u044b Lampa N: \u0433\u043b\u0430\u0432\u043d\u0430\u044f, \u043f\u043e\u0438\u0441\u043a, \u043d\u043e\u0432\u0438\u043d\u043a\u0438, \u043c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a. \u0412\u044b\u043a\u043b\u044e\u0447\u0438\u0442\u0435, \u0447\u0442\u043e\u0431\u044b \u0441\u0442\u0430\u0440\u0442\u043e\u0432\u0430\u0442\u044c \u0432 \u043e\u0431\u044b\u0447\u043d\u043e\u0439 Lampa', en: 'Lampa N\u2019s own screens: home, search, new & popular, my list. Turn off to start in classic Lampa' },
            ln_saver: { ru: '\u0417\u0430\u0441\u0442\u0430\u0432\u043a\u0430', en: 'Screensaver' },
            ln_saver_d: { ru: '\u0427\u0430\u0441\u044b \u0438 \u043a\u0430\u0434\u0440\u044b \u0438\u0437 \u0432\u0430\u0448\u0435\u0433\u043e \u0441\u043f\u0438\u0441\u043a\u0430, \u043a\u043e\u0433\u0434\u0430 \u0422\u0412 \u043f\u0440\u043e\u0441\u0442\u0430\u0438\u0432\u0430\u0435\u0442', en: 'Clock and stills from your list when the TV sits idle' },
            ln_min: { ru: '\u043c\u0438\u043d', en: 'min' },
            ln_tr_sound: { ru: '\u0417\u0432\u0443\u043a \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u043e\u0432', en: 'Trailer sound' },
            ln_tr_sound_d: { ru: '\u0413\u0440\u043e\u043c\u043a\u043e\u0441\u0442\u044c \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u043e\u0432 \u0432 Lampa N. \u00ab\u0412\u044b\u043a\u043b\u00bb \u2014 \u0431\u0435\u0437 \u0437\u0432\u0443\u043a\u0430', en: 'How loud trailers play in Lampa N. Off plays them silent' },
            ln_vol_low: { ru: '\u0422\u0438\u0445\u043e', en: 'Quiet' },
            ln_vol_mid: { ru: '\u0421\u0440\u0435\u0434\u043d\u0435', en: 'Medium' },
            ln_vol_full: { ru: '\u0413\u0440\u043e\u043c\u043a\u043e', en: 'Full' },
            ln_player: { ru: 'Плеер', en: 'Player' },
            ln_player_d: { ru: '\u041f\u043b\u0435\u0435\u0440 Lampa N (\u043f\u043e\u043b\u043d\u043e\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e, \u0432\u0441\u0435 \u0444\u043e\u0440\u043c\u0430\u0442\u044b) \u0438\u043b\u0438 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435, \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u0435 \u0432 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430\u0445 Lampa. \u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b \u0432\u0441\u0435\u0433\u0434\u0430 \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435.', en: 'The Lampa N player (full quality, all formats), or the app chosen in Lampa settings. Torrents always use the app.' },
            ln_dev: { ru: '\u0420\u0435\u0436\u0438\u043c \u0440\u0430\u0437\u0440\u0430\u0431\u043e\u0442\u0447\u0438\u043a\u0430', en: 'Dev mode' },
            ln_dev_d: { ru: '\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442, \u043a\u0430\u043a\u043e\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a \u0432\u044b\u0431\u0440\u0430\u043d \u0438 \u043f\u043e\u0447\u0435\u043c\u0443: \u043f\u043e\u043a\u0430 \u0444\u0438\u043b\u044c\u043c \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442\u0441\u044f, \u0432 \u043d\u0430\u0447\u0430\u043b\u0435 \u0444\u0438\u043b\u044c\u043c\u0430 \u0438 \u0432\u043c\u0435\u0441\u0442\u0435 \u0441 \u043a\u043d\u043e\u043f\u043a\u0430\u043c\u0438 \u043f\u043b\u0435\u0435\u0440\u0430.', en: 'Shows which source was chosen and why: while a film opens, when it starts and together with the player\u2019s buttons.' },
            ln_lang: { ru: 'Язык / Language', en: 'Language / Язык' },
            ln_lang_d: { ru: 'Интерфейс, названия и описания фильмов, трейлеры, звук и субтитры. Меняется сразу.', en: 'Interface, film titles and descriptions, trailers, sound and subtitles. Changes at once.' },
            ln_audio: { ru: 'Язык звука', en: 'Sound language' },
            ln_audio_d: { ru: 'Какую дорожку плеер ищет первой. Нет такой: звук фильма в оригинале, потом остальные. В плеере всегда можно выбрать другую, она запоминается для этого фильма.', en: 'The track the player looks for first. None in that language: the film\u2019s original sound, then the others. You can always pick another in the player; it is remembered for that film.' },
            ln_audio_same: { ru: 'Как язык приложения', en: 'Same as Language' },
            ln_audio_orig: { ru: 'Оригинал', en: 'Original' },
            ln_first: { ru: 'Первый источник', en: 'First source' },
            ln_first_d: { ru: 'MODS\'s: лучшее качество, но запуск дольше. Быстрый запуск: сразу следующий источник, MODS\'s только если больше ничего нет.', en: 'MODS\'s: best quality, slower to start. Fast start: straight to the next source, MODS\'s only when nothing else plays.' },
            ln_first_mods: { ru: 'MODS\'s', en: 'MODS\'s' },
            ln_first_fast: { ru: 'Быстрый запуск', en: 'Fast start' },
            ln_second: { ru: 'Второй источник', en: 'Second source' },
            ln_second_d: { ru: 'Идёт сразу после MODS\'s, а при быстром запуске первым.', en: 'Comes right after MODS\'s, or first with Fast start.' },
            ln_third: { ru: 'Третий источник', en: 'Third source' },
            ln_third_d: { ru: 'Остальные идут по качеству.', en: 'The others follow by quality.' },
            ln_size: { ru: 'Размер файла MODS\'s', en: 'MODS\'s file size' },
            ln_size_d: { ru: 'Для медленного интернета: большие файлы пропускаются, берётся версия поменьше или следующий источник. Размер для фильма; серии считаются по длине (2 часа = весь размер).', en: 'For slower internet: bigger files are skipped for a smaller version or the next source. Meant for a film; an episode counts by its length (2 hours = the full size).' },
            ln_size_any: { ru: 'Любой', en: 'Any size' },
            ln_nv_app: { ru: 'Плеер Lampa N', en: 'Lampa N player' },
            ln_nv_app_d: { ru: 'Устанавливает новую версию плеера с GitHub. На новом ТВ открывает приложение Downloader, оно само скачает плеер (нет Downloader — откроется Google Play).', en: 'Installs the newest player from GitHub. On a new TV it opens the Downloader app, which downloads the player by itself (no Downloader yet: Google Play opens on it).' },
            ln_hdr: { ru: 'Яркость HDR', en: 'HDR brightness' },
            ln_hdr_d: { ru: 'Для HDR без данных о яркости (FXpro, ManGo). На Dolby Vision не влияет.', en: 'For HDR films that come without brightness data (FXpro, ManGo). Dolby Vision is not affected.' },
            ln_hdr_std: { ru: 'Обычная', en: 'Standard' },
            ln_hdr_bright: { ru: 'Ярче', en: 'Brighter' },
            ln_player_app: { ru: 'Приложение', en: 'Player app' },
            ln_prop: { ru: 'Пропорции интерфейса', en: 'Interface proportions' },
            ln_prop_d: { ru: 'Размеры меню, плиток и текста. Источники и просмотр не меняются.', en: 'Sizes of the menu, tiles and text. Sources and playback stay the same.' },
            ln_play_src: { ru: '\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0447\u0435\u0440\u0435\u0437', en: 'Play with' },
            ln_play_src_d: { ru: '\u041e\u0442\u0441\u044e\u0434\u0430 \u043d\u0430\u0447\u0438\u043d\u0430\u0435\u0442\u0441\u044f \u043f\u043e\u0438\u0441\u043a: Lampa N \u0441\u0430\u043c\u0430 \u0431\u0435\u0440\u0451\u0442 \u043b\u0443\u0447\u0448\u0435\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e, \u0430 \u0435\u0441\u043b\u0438 \u043d\u0435 \u0438\u0434\u0451\u0442 \u2014 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a', en: 'Where the search starts: Lampa N takes the best quality by itself, and the next source if one fails' },
            ln_src_tor: { ru: '\u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b (Lampa N)', en: 'Torrents (Lampa N)' },
            ln_src_ask: { ru: '\u0421\u043f\u0440\u0430\u0448\u0438\u0432\u0430\u0442\u044c \u043a\u0430\u0436\u0434\u044b\u0439 \u0440\u0430\u0437', en: 'Ask every time' },
            ln_btn_trailer:      { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440', en: 'Trailer' },
            ln_loaded:           { ru: 'Lampa N ' + VERSION + ' \u0432\u043a\u043b\u044e\u0447\u0451\u043d', en: 'Lampa N ' + VERSION + ' is on' }
        });
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 styles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var CSS = [
        /* Theme accent */
        'body.ln-themed .full-start__button.focus{background:var(--ln-accent)!important;color:#fff!important;box-shadow:0 0 1.2em var(--ln-glow)}',
        'body.ln-themed .full-start__button.focus svg{color:#fff}',
        'body.ln-themed .card.focus .card__view::after,body.ln-themed .card.hover .card__view::after{border-color:var(--ln-accent)!important;box-shadow:0 0 1.6em var(--ln-glow)}',
        'body.ln-themed .card__view{border-radius:1em}',
        'body.ln-themed .menu__item.focus,body.ln-themed .menu__item.traverse,body.ln-themed .menu__item.hover{background:var(--ln-accent)!important;color:#fff!important}',
        'body.ln-themed .menu__item.focus .menu__ico>img,body.ln-themed .menu__item.traverse .menu__ico>img,body.ln-themed .menu__item.hover .menu__ico>img{filter:none!important}',
        'body.ln-themed .menu__item.focus .menu__ico [stroke],body.ln-themed .menu__item.traverse .menu__ico [stroke],body.ln-themed .menu__item.hover .menu__ico [stroke]{stroke:#fff!important}',
        'body.ln-themed .menu__item.focus .menu__ico [fill]:not([fill="none"]),body.ln-themed .menu__item.traverse .menu__ico [fill]:not([fill="none"]),body.ln-themed .menu__item.hover .menu__ico [fill]:not([fill="none"]){fill:#fff!important}',
        'body.ln-themed .settings-folder.focus,body.ln-themed .settings-param.focus,body.ln-themed .selectbox-item.focus{background:var(--ln-soft)!important;box-shadow:inset 0.3em 0 0 var(--ln-accent)}',
        'body.ln-themed .ln-trailer-btn svg{color:var(--ln-accent)}',
        'body.ln-themed .ln-trailer-btn.focus svg{color:#fff}',

        /* Turbo mode */

        /* Text always readable on the card (shadow only, no boxes) */
        '.full-start-new__title,.full-start-new__tagline,.full-start-new__details,.full-start-new__head,.full-start__rate{text-shadow:0 0.08em 0.6em rgba(0,0,0,0.85)}',

        /* Background trailer: video layer sits right above Lampa's own background, below everything else */
        '.ln-bgt{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1;overflow:hidden;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:#000}',
        '.ln-bgt.ln-bgt--on{opacity:1}',
        /* The background player is made small and scaled up, so YouTube sends a lighter video (much less work for the TV) */
        '.ln-bgt iframe{position:absolute;left:50%;top:50%;width:100vw;height:56.25vw;min-width:177.78vh;min-height:100vh;transform:translate(-50%,-50%) scale(1.2);border:0;pointer-events:none}',
        '.ln-bgt.ln-bgt--away{opacity:0!important;transition:opacity .3s ease}',
        '.ln-bgt__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:' +
            'linear-gradient(90deg,rgba(0,0,0,0.85) 0%,rgba(0,0,0,0.55) 40%,rgba(0,0,0,0.15) 75%,rgba(0,0,0,0) 100%),' +
            'linear-gradient(0deg,rgba(0,0,0,0.9) 0%,rgba(0,0,0,0) 45%),' +
            'linear-gradient(180deg,rgba(0,0,0,0.6) 0%,rgba(0,0,0,0) 20%)}',
        '.ln-bgt__dim{position:absolute;left:0;top:0;right:0;bottom:0;background:#000}',
        /* While the trailer plays, hide the card's still backdrop so the video shows through */
        'body.ln-bgt-playing .full-start__background{opacity:0!important;transition:opacity 1.2s ease!important}',
        'body.ln-bgt-playing .background{opacity:0!important}',

        /* Clean trailer player keeps the title art visible until the video really plays */
        '.ln-tp{position:fixed;left:0;top:0;right:0;bottom:0;z-index:9999;background:#000;overflow:hidden}',
        '.ln-tp__still{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:.72;transition:opacity .4s ease}',
        '.ln-tp.ln-tp--on .ln-tp__still{opacity:0}',
        '.ln-tp iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0;transition:opacity .5s ease;transform:scale(1.12)}',
        '.ln-tp.ln-tp--on iframe{opacity:1}',
        '.ln-tp.ln-tp--on .ln-tp__spin{display:none}',
        '.ln-tp.ln-tp--closing{opacity:0;transition:opacity .3s ease}',
        '.ln-tp__spin{position:absolute;left:50%;top:50%;z-index:2;width:3em;height:3em;margin:-1.5em 0 0 -1.5em;border-radius:50%;border:.3em solid rgba(255,255,255,.2);border-top-color:#fff;animation:ln-spin 0.9s linear infinite}',
        '@keyframes ln-spin{to{transform:rotate(360deg)}}',

        /* Background player promoted to full screen */
        '.ln-bgt.ln-full{z-index:9999;opacity:1;transition:none}',
        '.ln-bgt.ln-full .ln-bgt__dim,.ln-bgt.ln-full .ln-bgt__shade{opacity:0!important;transition:opacity .4s ease}',
        'body .ln-bgt.ln-full iframe{width:100vw;height:56.25vw;min-width:177.78vh;min-height:100vh;transform:translate(-50%,-50%) scale(1.12);opacity:0;transition:opacity .4s ease}',
        '.ln-bgt.ln-full.ln-full--on iframe{opacity:1}',
        '.ln-bgt.ln-full.ln-full--on .ln-tp__spin{display:none}',
        '.ln-bgt.ln-tp--closing{opacity:0;transition:opacity .3s ease}',

        /* Cinema mode: card fades away, trailer at full brightness */
        '.wrap,.head{transition:opacity .8s ease}',
        'body.ln-cinema .wrap,body.ln-cinema .head{opacity:0!important}',
        '.ln-bgt__dim,.ln-bgt__shade{transition:opacity .8s ease}',
        'body.ln-cinema .ln-bgt__dim,body.ln-cinema .ln-bgt__shade{opacity:0!important}',


        'body.ln-glass .head__action:not(.focus):not(.hover){background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.ln-glass .head__time{padding:.35em 1em;border-radius:2em;margin-top:0;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.ln-glass .full-start__button:not(.focus){border-radius:2em;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.ln-glass .full-start__button.focus{border-radius:2em}',
        'body.ln-glass .full-start__rate{padding:.25em .8em;border-radius:1em;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.ln-glass .menu{border-radius:1.6em;padding:.6em 0;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.03)),rgba(18,18,26,.6);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 1em 2.4em rgba(0,0,0,.45)}',
        'body.ln-glass .menu__item{border-radius:1.4em}',
        'body.ln-glass .settings__content,body.ln-glass .selectbox__content{background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.02)),rgba(22,22,30,.94)!important;border-left:1px solid rgba(255,255,255,.16);border-radius:1.6em 0 0 1.6em;box-shadow:inset 1px 0 0 rgba(255,255,255,.2),-1em 0 3em rgba(0,0,0,.5)}',
        'body.ln-glass .card__vote{border-radius:.8em;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18)}',
        'body.ln-glass-blur .head__action,body.ln-glass-blur .head__time,body.ln-glass-blur .full-start__button,body.ln-glass-blur .full-start__rate,body.ln-glass-blur .menu,body.ln-glass-blur .settings__content,body.ln-glass-blur .ln-chip{-webkit-backdrop-filter:blur(1.2em) saturate(160%);backdrop-filter:blur(1.2em) saturate(160%)}',
        '.ln-chip{display:inline-block;margin-left:.7em;padding:.2em .8em;border-radius:1em;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.3);white-space:nowrap}',
        '.ln-chip--hot{background:var(--ln-soft,rgba(139,92,246,.3));border-color:var(--ln-accent,#8b5cf6);font-weight:600}',
        '.full-start-new__title.ln-has-logo{line-height:0}',
        '.ln-logo{display:block;max-width:min(32em,90%);max-height:7em;object-fit:contain;object-position:left bottom;filter:drop-shadow(0 .3em 1em rgba(0,0,0,.6))}',
        '.card__vote.ln-v-good{color:#4ade80!important}',
        '.card__vote.ln-v-mid{color:#facc15!important}',
        '.card__vote.ln-v-bad{color:#f87171!important}',
        '.ln-badge-new{position:absolute;left:.4em;top:.4em;z-index:2;padding:.15em .6em;border-radius:1em;font-size:.85em;font-weight:700;color:#fff;background:var(--ln-accent,#8b5cf6);box-shadow:0 .3em .8em rgba(0,0,0,.45)}',
        'body.ln-lift .card .card__view{transition:transform .25s ease,box-shadow .25s ease}',
        'body.ln-lift .card.focus .card__view{transform:translateY(-.35em) scale(1.04);box-shadow:0 1.2em 2em rgba(0,0,0,.55),0 0 1.8em var(--ln-glow,rgba(255,255,255,.25))}',
        '.ln-pv{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;border-radius:inherit;opacity:0;transition:opacity .5s ease;z-index:1;pointer-events:none;background:#000}',
        '.ln-pv.ln-pv--on{opacity:1}',
        '.ln-pv iframe{position:absolute;left:50%;top:50%;width:300%;height:115%;transform:translate(-50%,-50%);border:0;pointer-events:none}',

        'body.ln-modern .full-start__button{border-radius:.7em}',
        'body.ln-modern .full-start__button.focus{transform:scale(1.05);box-shadow:none!important}',
        'body.ln-modern .full-start__button:not(.focus){background:rgba(255,255,255,.1)}',
        'body.ln-modern .head__action:not(.focus):not(.hover){background:rgba(255,255,255,.07)}',
        'body.ln-modern .menu__item{border-radius:.7em}',
        'body.ln-modern .ln-chip{background:none;border:0;box-shadow:none;padding:0;margin-left:.9em;opacity:.9}',
        'body.ln-modern .ln-chip:before{content:\'\\2022\';margin-right:.9em;opacity:.6}',
        'body.ln-modern .ln-chip--hot{color:var(--ln-accent,#a78bfa);font-weight:700;opacity:1}',
        'body.ln-modern.ln-lift .card.focus .card__view{box-shadow:0 1em 1.8em rgba(0,0,0,.55)}',
        'body.ln-modern .ln-badge-new{border-radius:.4em;box-shadow:none}',
        '.ln-rank{position:absolute;left:.08em;bottom:-.12em;z-index:2;font-size:4.6em;font-weight:900;line-height:1;letter-spacing:-.06em;color:rgba(0,0,0,.35);-webkit-text-stroke:.035em #fff;text-shadow:0 .08em .35em rgba(0,0,0,.7);pointer-events:none}',

        /* Hide reactions */
        'body.ln-no-reactions .full-start-new__reactions{display:none!important}',

        /* Rating colours */
        '.full-start__rate.ln-good>div:first-child{color:#4ade80!important}',
        '.full-start__rate.ln-mid>div:first-child{color:#facc15!important}',
        '.full-start__rate.ln-bad>div:first-child{color:#f87171!important}',

        /* Trailer button */
        '.ln-trailer-btn svg{width:1.6em;height:1.6em}'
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
        var theme = THEMES[field('ln_theme')];
        var body = document.body;

        if (theme) {
            body.style.setProperty('--ln-accent', theme.accent);
            body.style.setProperty('--ln-soft', theme.soft);
            body.style.setProperty('--ln-glow', theme.glow);
            body.classList.add('ln-themed');
        } else {
            body.classList.remove('ln-themed');
        }

        body.classList.toggle('ln-no-reactions', bool(field('ln_hide_reactions')));

        body.classList.toggle('ln-turbo', bool(field('ln_turbo')));
        var glass = field('ln_glass');
        body.classList.toggle('ln-modern', glass === 'modern' || glass === undefined);
        body.classList.toggle('ln-glass', glass === 'lite' || glass === 'blur');
        body.classList.toggle('ln-glass-blur', glass === 'blur');
        body.classList.toggle('ln-lift', bool(field('ln_focus_lift')));
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 turbo mode \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function setTurbo(on) {
        if (on) {
            var saved = {};
            TURBO_KEYS.forEach(function (key) {
                saved[key] = Lampa.Storage.get(key, 'unset');
                Lampa.Storage.set(key, false);
            });
            if (!Lampa.Storage.get('ln_turbo_saved', '')) Lampa.Storage.set('ln_turbo_saved', JSON.stringify(saved));
        } else {
            var raw = Lampa.Storage.get('ln_turbo_saved', '');
            var prev = {};
            try { prev = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {}); } catch (e) { prev = {}; }
            TURBO_KEYS.forEach(function (key) {
                if (prev[key] !== undefined && prev[key] !== 'unset') Lampa.Storage.set(key, prev[key]);
                else Lampa.Storage.set(key, key === 'animation');
            });
            Lampa.Storage.set('ln_turbo_saved', '');
        }
        applyTheme();
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 trailer picking \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    // The language trailers should be in: Lampa's own interface language unless set otherwise
    function trailerPref() {
        var pref = field('ln_trailer_lang');
        return pref === 'ru' || pref === 'en' ? pref : 'auto';
    }

    function wantedLang() {
        var pref = trailerPref();
        if (pref && pref !== 'auto') return pref;
        return LANG.code();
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

    /* \u2500\u2500 Russian (or other) trailers straight from YouTube search, when TMDB has none \u2500\u2500 */

    var BAD_WORDS = ['\u0440\u0435\u0430\u043a\u0446\u0438\u044f', '\u043e\u0431\u0437\u043e\u0440', '\u0440\u0430\u0437\u0431\u043e\u0440', 'review', 'reaction', '\u0444\u0430\u043d\u0430\u0442\u0441\u043a', '\u043f\u0430\u0440\u043e\u0434\u0438\u044f', 'fan made', 'fanmade'];

    function ytCacheGet(id) {
        try { var c = Lampa.Storage.get('ln_yt_cache', '{}'); if (typeof c === 'string') c = JSON.parse(c || '{}'); return c[id]; } catch (e) { return null; }
    }
    function ytCacheSet(id, keys) {
        try {
            var c = Lampa.Storage.get('ln_yt_cache', '{}');
            if (typeof c === 'string') c = JSON.parse(c || '{}');
            var k = Object.keys(c);
            if (k.length > 300) k.slice(0, 100).forEach(function (x) { delete c[x]; });
            c[id] = keys;
            Lampa.Storage.set('ln_yt_cache', c);
        } catch (e) {}
    }

    function parseYouTube(html) {
        var out = [];
        var start = html.indexOf('ytInitialData');
        if (start >= 0) {
            var a = html.indexOf('{', start);
            var b = html.indexOf(';</script>', a);
            try {
                var data = JSON.parse(html.slice(a, b));
                (function walk(o, depth) {
                    if (!o || typeof o !== 'object' || depth > 40 || out.length > 25) return;
                    if (o.videoRenderer && o.videoRenderer.videoId) {
                        var r = o.videoRenderer;
                        out.push({
                            id: r.videoId,
                            title: (r.title && r.title.runs && r.title.runs[0] && r.title.runs[0].text) || '',
                            length: (r.lengthText && r.lengthText.simpleText) || ''
                        });
                        return;
                    }
                    for (var k in o) if (o.hasOwnProperty(k)) walk(o[k], depth + 1);
                })(data, 0);
            } catch (e) {}
        }
        if (!out.length) {
            var re = /"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,1500}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g, m;
            while ((m = re.exec(html)) && out.length < 25) out.push({ id: m[1], title: m[2], length: '' });
        }
        return out;
    }

    function seconds(len) {
        if (!len) return 0;
        var p = len.split(':').map(function (x) { return parseInt(x, 10) || 0; });
        return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0];
    }

    function ytSearch(object, lang, done) {
        var card = (object && (object.card || object.movie)) || {};
        var ids = cardIds(object);
        var title = card.title || card.name || '';
        if (!title || !Lampa.Reguest) return done([], 'no title');

        var cacheId = ids.method + ids.id + lang;
        var cached = ytCacheGet(cacheId);
        if (cached && cached.length) return done(cached.map(function (k) { return { key: k, iso_639_1: lang, type: 'Trailer', site: 'YouTube', yt: true }; }), 'cache');

        var year = (card.release_date || card.first_air_date || '').slice(0, 4);
        var words = lang === 'ru' ? ' \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u043d\u0430 \u0440\u0443\u0441\u0441\u043a\u043e\u043c' : ' trailer';
        var query = title + (year ? ' ' + year : '') + words;
        var url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query) + '&hl=' + lang + '&gl=RU&persist_hl=1&ucbcb=1';

        var titleWords = title.toLowerCase().replace(/[^\w\u0430-\u044f\u0451 ]/gi, ' ').split(' ').filter(function (w) { return w.length >= 3; });

        function handle(html) {
            if (typeof html !== 'string') { try { html = JSON.stringify(html); } catch (e) { html = ''; } }
            var found = parseYouTube(html).filter(function (r) {
                var t = r.title.toLowerCase();
                if (!(t.indexOf('\u0442\u0440\u0435\u0439\u043b\u0435\u0440') >= 0 || t.indexOf('\u0442\u0438\u0437\u0435\u0440') >= 0 || t.indexOf('trailer') >= 0)) return false;
                for (var i = 0; i < BAD_WORDS.length; i++) if (t.indexOf(BAD_WORDS[i]) >= 0) return false;
                var sec = seconds(r.length);
                if (sec && sec > 360) return false;
                if (titleWords.length && !titleWords.some(function (w) { return t.indexOf(w) >= 0; })) return false;
                return true;
            }).slice(0, 4);

            var keys = found.map(function (r) { return r.id; });
            if (keys.length) ytCacheSet(cacheId, keys);
            done(keys.map(function (k) { return { key: k, iso_639_1: lang, type: 'Trailer', site: 'YouTube', yt: true }; }), keys.length ? 'found ' + keys.length : (html.indexOf('consent') >= 0 ? 'consent page' : 'none'));
        }

        try {
            var net = new Lampa.Reguest();
            if (net.timeout) net.timeout(8000);
            if (Lampa.Platform.is('android') && net.native) net.native(url, handle, function () { done([], 'request failed'); }, false, { dataType: 'text' });
            else net.silent(url, handle, function () { done([], 'blocked (not Android)'); }, false, { dataType: 'text' });
        } catch (err) { done([], 'error ' + err.message); }
    }

    // Make sure we have trailers in the wanted language: ask TMDB directly if Lampa didn't load them
    function withLangTrailers(videos, object, done) {
        var lang = wantedLang();
        var pref = trailerPref();
        var base = (videos && videos.results) || (Array.isArray(videos) ? videos : []);
        var info = 'Lampa list:' + base.length;

        if (hasLang({ results: base }, lang)) return done({ results: base }, info);

        var langs = base.length ? [lang] : (lang === 'en' ? ['en'] : [lang, 'en']);

        function addSearch(all, text) {
            // Public YouTube search results do not expose spoken-audio language. Keep it as an
            // auto-mode best effort only; an explicitly selected RU/EN language uses verified
            // language tags from the catalogue and fails closed if none are available.
            if (pref !== 'auto' || lang === 'en' || hasLang({ results: all }, lang) || !bool(field('ln_yt_search'))) return done({ results: all }, text);
            ytSearch(object, lang, function (found, why) {
                done({ results: found.concat(all) }, text + ', YouTube ' + lang + ':' + why);
            });
        }

        fetchVideos(object, langs, function (json, stats) {
            var extra = json.results || [];
            var all = extra.concat(base);
            if (!all.length && langs.indexOf('en') < 0) {
                // Nothing at all yet: also ask for English
                return fetchVideos(object, ['en'], function (json2, stats2) {
                    addSearch(json2.results || [], info + ', TMDB ' + stats.concat(stats2).join(' '));
                });
            }
            addSearch(all, info + ', TMDB ' + stats.join(' '));
        });
    }

    /* Reels (YouTube Shorts, vertical videos) are never trailers (Tony, 18 Dec 2026). TMDB lists dozens of a film's
       official reels as "Teaser", some even as "Trailer" ("Official Vertical Trailer"): 6-30 per big 2025 film.
       YouTube keeps a tall cover picture (oar2.jpg, 1080x1920) only for a vertical video; a normal video has none
       (a 1 KB "not found") or a wide one. Each video is checked once and remembered (localStorage ln_reel); the
       picture is only downloaded, never drawn. */
    function reelName(n) { return /vertical|\bshorts?\b|#short|\u0432\u0435\u0440\u0442\u0438\u043a\u0430\u043b/i.test(String(n || '')); }
    var REEL = null;
    function reelMem() {
        if (!REEL) { try { REEL = JSON.parse(localStorage.getItem('ln_reel') || '{}') || {}; } catch (e) { REEL = {}; } }
        return REEL;
    }
    function reelSave() {
        clearTimeout(reelSave.t);
        reelSave.t = setTimeout(function () {
            var m = reelMem(), k = Object.keys(m);
            if (k.length > 800) k.slice(0, k.length - 600).forEach(function (x) { delete m[x]; });
            try { localStorage.setItem('ln_reel', JSON.stringify(m)); } catch (e) {}
        }, 3000);
    }
    function isReel(key, cb) {
        var m = reelMem();
        if (!key || /^dd:/.test(key)) return cb(false);
        if (m[key] !== undefined) return cb(m[key] === 1);
        var im = new Image(), over = false;
        function fin(r, keep) {
            if (over) return;
            over = true; im.onload = im.onerror = null;
            if (keep) { m[key] = r ? 1 : 0; reelSave(); }
            cb(r);
        }
        im.onload = function () { fin(im.naturalHeight > im.naturalWidth, true); };
        im.onerror = function () { fin(false, true); };
        setTimeout(function () { fin(false, false); }, 4000);
        im.src = 'https://i.ytimg.com/vi/' + key + '/oar2.jpg';
    }
    // a picked trailer and its back-ups with the reels taken out (null when nothing but reels was found)
    function unreel(v, cb) {
        if (!v || !v.key) return cb(v || null);
        var all = [v].concat(v.alts || []), left = all.length, bad = {};
        all.forEach(function (x) {
            isReel(x && x.key, function (r) {
                if (r) bad[x.key] = 1;
                if (--left) return;
                var ok = all.filter(function (y) { return y && y.key && !bad[y.key]; });
                if (!ok.length) return cb(null);
                ok[0].alts = ok.slice(1);
                cb(ok[0]);
            });
        });
    }

    function pickTrailer(videos) {
        var list = (videos && videos.results) ? videos.results.slice() : [];

        var reels = reelMem();
        list = list.filter(function (v) {
            return v && v.key && (v.site === undefined || v.site === 'YouTube' || v.youtube === true) && !reelName(v.name) && reels[v.key] !== 1;
        });
        if (!list.length) return null;

        var mine = wantedLang();
        var pref = trailerPref();
        // An explicitly selected language must never fall through to a differently tagged
        // trailer. Auto keeps the prior English fallback for compatibility with the interface.
        if (pref && pref !== 'auto') list = list.filter(function (v) { return v.iso_639_1 === pref; });
        if (!list.length) return null;
        var order = pref && pref !== 'auto' ? [pref] : [mine, 'en'];

        function score(v) {
            var s = 0;
            var li = order.indexOf(v.iso_639_1);
            s += li === 0 ? 400 : li === 1 ? 200 : 0;
            if (v.type === 'Trailer') s += 100;
            else if (v.type === 'Teaser') s += 40;
            if (v.official) s += 30;
            if (v.size >= 1080) s += 10;
            // in a language other than English the dubbed trailer first; one with subtitles printed over it last
            var n = String(v.name || '').toLowerCase();
            if (mine !== 'en' && /\u0434\u0443\u0431\u043b|dub/.test(n)) s += 20;
            if (/\u0441\u0443\u0431\u0442\u0438\u0442\u0440|subtit/.test(n)) s -= 60;
            // the real trailer before what TMDB files next to it (18 Dec: the newest "Trailer" of Superman and Minecraft
            // was the sign-language one, with a signer in a corner; adverts like "Tickets on sale" came next)
            if (/sign language|\basl\b|audio descri|descriptive/.test(n)) s -= 150;
            if (/ticket|on sale|stream(ing)? on|at home|own (it )?(now|today|on)|rent|available now|in (cinemas|theaters|theatres)|now playing|review|reaction|\bbts\b|behind|featurette|clip|\bspot\b|interview|recap|\u0431\u0438\u043b\u0435\u0442|\u043e\u0431\u0437\u043e\u0440|\u0440\u0435\u0430\u043a\u0446/.test(n)) s -= 80;
            if (/(official|final|main) (trailer|teaser)|^(trailer|teaser)( ?#?\d)?$|\u043e\u0444\u0438\u0446\u0438\u0430\u043b\u044c\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440/.test(n)) s += 15;
            return s;
        }

        list.sort(function (a, b) {
            var d = score(b) - score(a);
            if (d) return d;
            return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
        });

        // Remove duplicates and keep the others as back-ups (if YouTube refuses the first one)
        var seen = {};
        list = list.filter(function (v) { if (seen[v.key]) return false; seen[v.key] = 1; return true; });
        var best = list[0];
        best.alts = list.slice(1, 5);
        return best;
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 background trailer \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 cinema mode: hide the card while the trailer plays \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    /* ---------- YouTube player: direct embed at the TV's real size (YouTube starts light and steps up in quality).
       Falls back to Lampa's bridge if the direct player does not work on this device. ---------- */

    var YT = {
        direct: (function () { try { return !Lampa.Storage.get('ln_yt_bridge', false); } catch (e) { return true; } })(),

        canDirect: function () {
            var o = window.location && window.location.origin;
            return this.direct && o && o.indexOf('http') === 0;
        },

        // Build the player frame. opts: { muted: bool }
        make: function (key, id, opts) {
            var frame = document.createElement('iframe');
            frame.setAttribute('allow', 'autoplay; encrypted-media');
            frame.setAttribute('tabindex', '-1');
            frame.setAttribute('aria-hidden', 'true');
            frame.setAttribute('data-lpid', id);

            if (this.canDirect()) {
                frame.setAttribute('data-direct', '1');
                frame.src = 'https://www.youtube.com/embed/' + encodeURIComponent(key) +
                    '?enablejsapi=1&autoplay=1&mute=' + (opts.muted ? 1 : 0) +
                    '&controls=0&disablekb=1&fs=0&rel=0&iv_load_policy=3&modestbranding=1&playsinline=1&cc_load_policy=0' +
                    '&origin=' + encodeURIComponent(window.location.origin);
                frame.onload = function () { YT.listen(frame, id, 0); };
            } else {
                var bridge = (Lampa.Manifest && Lampa.Manifest.github_lampa) || 'https://yumata.github.io/lampa/';
                frame.src = bridge + 'youtube.html?bridgeId=' + id + '&videoId=' + encodeURIComponent(key) +
                    '&autoplay=0&controls=0&mute=0&start=0';
            }
            return frame;
        },

        // Ask the YouTube player to report its state to us
        listen: function (frame, id, n) {
            if (!frame.contentWindow || frame.getAttribute('data-heard') || n > 20) return;
            try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: id, channel: 'widget' }), '*'); } catch (e) {}
            setTimeout(function () { YT.listen(frame, id, n + 1); }, 400);
        },

        cmd: function (frame, id, func, args) {
            try { frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [], id: id, channel: 'widget' }), '*'); } catch (e) {}
        },

        // Same commands for both kinds of player
        send: function (frame, id, type, data) {
            if (!frame || !frame.contentWindow) return;
            data = data || {};
            if (frame.getAttribute('data-direct') === '1') {
                if (type === 'play') this.cmd(frame, id, 'playVideo');
                else if (type === 'pause') this.cmd(frame, id, 'pauseVideo');
                else if (type === 'seekTo') this.cmd(frame, id, 'seekTo', [data.time || 0, true]);
                else if (type === 'setVolume') {
                    if (!data.volume) this.cmd(frame, id, 'mute');
                    else { this.cmd(frame, id, 'unMute'); this.cmd(frame, id, 'setVolume', [data.volume]); }
                }
                else if (type === 'destroy') this.cmd(frame, id, 'stopVideo');
            } else {
                try { frame.contentWindow.postMessage({ bridgeId: id, type: type, data: data }, '*'); } catch (e) {}
            }
        },

        // Turn YouTube's own messages into the same simple messages the bridge sends
        onMessage: function (event) {
            if (typeof event.data !== 'string' || String(event.origin).indexOf('youtube') < 0) return;
            var msg;
            try { msg = JSON.parse(event.data); } catch (e) { return; }
            if (!msg || !msg.event) return;

            var frames = document.querySelectorAll('iframe[data-lpid]');
            var frame = null;
            for (var i = 0; i < frames.length; i++) if (frames[i].contentWindow === event.source) frame = frames[i];
            if (!frame) return;

            var id = frame.getAttribute('data-lpid');
            frame.setAttribute('data-heard', '1');

            function out(type, data) { BG.onMessage({ data: { bridgeId: id, type: type, data: data || {} } }); }

            if (msg.event === 'onReady') out('ready');
            else if (msg.event === 'onStateChange') { frame.lpState = msg.info; out('stateChange', { state: msg.info }); }
            else if (msg.event === 'onError') out('error', { error: msg.info });
            else if ((msg.event === 'infoDelivery' || msg.event === 'initialDelivery') && msg.info) {
                if (typeof msg.info.currentTime === 'number') out('time', { currentTime: msg.info.currentTime });
                if (typeof msg.info.playerState === 'number' && msg.info.playerState !== frame.lpState) {
                    frame.lpState = msg.info.playerState;
                    out('stateChange', { state: msg.info.playerState });
                }
            }
        },

        // The direct player didn't answer or was refused: use Lampa's bridge from now on
        giveUp: function (why) {
            if (!this.direct) return false;
            this.direct = false;
            try { Lampa.Storage.set('ln_yt_bridge', true); } catch (e) {}
            dbg('direct YouTube player failed (' + why + '), using Lampa bridge');
            return true;
        }
    };

    var IDLE = {
        timer: null, hidden: false,

        delay: function () {
            var v = parseInt(field('ln_idle'), 10);
            return isNaN(v) ? 6 : v;
        },

        // Can we hide now? Only on a card, with the background trailer playing, nothing else open
        allowed: function () {
            if (!this.delay() || !BG.layer || !BG.shown || BG.away || TP.el) return false;
            var b = document.body.classList;
            if (b.contains('settings--open') || b.contains('menu--open') || b.contains('selectbox--open')) return false;
            if (document.querySelector('.selectbox, .modal')) {
                var open = document.querySelector('.selectbox:not(.hide), .modal:not(.hide)');
                if (open && open.offsetParent !== null) return false;
            }
            var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
            return !act || act.component === 'full';
        },

        arm: function () {
            clearTimeout(this.timer);
            var self = this, d = this.delay();
            if (!d) return;
            this.timer = setTimeout(function () { if (self.allowed()) self.hide(); else self.arm(); }, d * 1000);
        },

        hide: function () {
            this.hidden = true;
            document.body.classList.add('ln-cinema');
        },

        // Bring the card back. Returns true if the card was hidden (so the key press only wakes it).
        wake: function (noRearm) {
            var was = this.hidden;
            this.hidden = false;
            document.body.classList.remove('ln-cinema');
            clearTimeout(this.timer);
            if (!noRearm && BG.shown) this.arm();
            return was;
        },

        swallowUp: false,

        onInput: function (e) {
            if (!BG.shown) return;
            if (IDLE.wake()) {
                // First press only brings the card back (Lampa acts on OK when the key is released, so eat that too)
                if (e && e.type === 'keydown') {
                    IDLE.swallowUp = true;
                    try { e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); } catch (err) {}
                }
            }
        },

        onKeyUp: function (e) {
            if (!IDLE.swallowUp) return;
            IDLE.swallowUp = false;
            try { e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); } catch (err) {}
        }
    };

    // Pause and hide the background trailer while you browse below the top buttons (or open menus/settings)
    function checkAway() {
        try {
            if (!BG.layer || !BG.shown || TP.el) return;
            var name = Lampa.Controller && Lampa.Controller.enabled ? (Lampa.Controller.enabled() || {}).name : 'full_start';
            var away = name !== 'full_start' && name !== 'ln_trailer';
            if (away && !BG.away) {
                BG.away = true;
                BG.layer.classList.add('ln-bgt--away');
                BG.post('pause');
                document.body.classList.remove('ln-bgt-playing');
                IDLE.wake(true);
            } else if (!away && BG.away) {
                BG.away = false;
                BG.layer.classList.remove('ln-bgt--away');
                BG.post('play');
                document.body.classList.add('ln-bgt-playing');
                IDLE.arm();
            }
        } catch (e) {}
    }

    var BG = {
        away: false,
        layer: null, frame: null, bridgeId: '', timer: null, fail: null,
        video: null, owner: null,

        start: function (video, owner) {
            // Already waiting to start this same trailer: nothing to do
            if (this.pending && this.video === video && this.owner === owner) return;
            this.stop();
            if (!bool(field('ln_bg_trailer')) || !video) return;

            this.video = video;
            this.owner = owner;

            var self = this;
            var delay = parseInt(field('ln_bg_delay'), 10);
            if (isNaN(delay)) delay = 1;

            dbg('trailer found (' + (video.iso_639_1 || '?') + '), starting in ' + delay + 's');
            this.pending = true;
            this.timer = setTimeout(function () { self.pending = false; self.load(); }, delay * 1000);
        },

        load: safe('background trailer', function () {
            var video = this.video;
            if (!video) return;

            this.bridgeId = 'lpbg_' + Math.random().toString(36).slice(2);

            var dim = DIM[field('ln_bg_dim')];
            if (dim === undefined) dim = DIM.medium;

            var layer = document.createElement('div');
            layer.className = 'ln-bgt';
            layer.innerHTML = '<div class="ln-bgt__dim" style="opacity:' + dim + '"></div><div class="ln-bgt__shade"></div>';

            var frame = YT.make(video.key, this.bridgeId, { muted: true });
            this.direct = frame.getAttribute('data-direct') === '1';

            layer.insertBefore(frame, layer.firstChild);

            // Right above Lampa's own background, below the menu and the card
            var bg = document.querySelector('body > .background');
            if (bg && bg.parentNode) bg.parentNode.insertBefore(layer, bg.nextSibling);
            else document.body.insertBefore(layer, document.body.firstChild);

            this.layer = layer;
            this.frame = frame;

            dbg('loading video...');
            this.bridgeSeen = false;

            var self = this;

            // Direct player silent for 8 seconds: switch to Lampa's bridge and try again
            if (this.direct) {
                this.check = setTimeout(function () {
                    if (self.frame === frame && !frame.getAttribute('data-heard') && YT.giveUp('no answer')) {
                        var v = self.video, o = self.owner;
                        self.stop(); self.video = v; self.owner = o; self.load();
                    }
                }, 8000);
            }

            // If YouTube never starts, give up quietly and keep the normal backdrop
            this.fail = setTimeout(function () {
                dbg(self.bridgeSeen ? 'video did not start in 25s (YouTube slow or blocked)' : 'YouTube player page did not load');
                self.stop();
            }, 25000);
        }),

        onMessage: function (event) {
            var msg = event.data;
            if (msg && TP.bridgeId && msg.bridgeId === TP.bridgeId) return TP.onMessage(msg);
            if (msg && TX.id && msg.bridgeId === TX.id) return TX.onMessage(msg);
            if (msg && msg.bridgeId && onPlayerMsg(msg)) return;
            if (!msg || !BG.bridgeId || msg.bridgeId !== BG.bridgeId) return;

            if (msg.type === 'bridgeReady') { BG.bridgeSeen = true; dbg('YouTube player page loaded'); }
            if (msg.type === 'ready') {
                BG.bridgeSeen = true;
                // Set the volume before playing, so nothing is heard unless sound is on
                BG.post('setVolume', { volume: bool(field('ln_bg_sound')) ? 100 : 0 });
                BG.post('play');
            }
            if (msg.type === 'stateChange') {
                var state = msg.data ? msg.data.state : -1;
                if (state === 1) { if (!BG.shown) dbg('playing OK'); BG.show(); }
                // Loop the background trailer instead of stopping
                if (state === 0) { BG.post('seekTo', { time: 0 }); BG.post('play'); }
            }
            if (msg.type === 'error' && BG.direct && (msg.data && (msg.data.error == 152 || msg.data.error == 153 || msg.data.error == 2 || msg.data.error == 5)) && YT.giveUp('error ' + msg.data.error)) {
                var vv = BG.video, oo = BG.owner;
                BG.stop(); BG.video = vv; BG.owner = oo; BG.load();
                return;
            }
            if (msg.type === 'error') {
                var code = msg.data ? msg.data.error : '';
                var next = BG.video && BG.video.alts && BG.video.alts.length ? BG.video.alts.shift() : null;
                dbg('YouTube error ' + code + (next ? ', trying next trailer' : ''));
                if (next) {
                    next.alts = BG.video.alts;
                    var owner = BG.owner;
                    BG.stop();
                    BG.video = next; BG.owner = owner;
                    BG.load();
                    syncButton(next);
                } else BG.stop();
            }
        },

        show: function () {
            if (!this.layer) return;
            clearTimeout(this.fail);
            this.shown = true;
            this.layer.classList.add('ln-bgt--on');
            IDLE.arm();
            document.body.classList.add('ln-bgt-playing');
        },

        post: function (type, data) { YT.send(this.frame, this.bridgeId, type, data); },

        // Hand the running player to the full-screen trailer (instant start, no second download)
        detach: function () {
            clearTimeout(this.timer);
            clearTimeout(this.fail);
            clearTimeout(this.check);
            var got = { layer: this.layer, frame: this.frame, bridgeId: this.bridgeId, shown: this.shown };
            this.layer = null; this.frame = null; this.bridgeId = ''; this.shown = false;
            return got;
        },

        // Take the player back from the full-screen trailer and keep it running behind the card
        attach: function (got) {
            this.layer = got.layer; this.frame = got.frame; this.bridgeId = got.bridgeId; this.shown = true; this.away = false;
            this.post('setVolume', { volume: bool(field('ln_bg_sound')) ? 100 : 0 });
            this.post('play');
            document.body.classList.add('ln-bgt-playing');
        },

        stop: function () {
            this.pending = false;
            clearTimeout(this.timer);
            clearTimeout(this.fail);
            clearTimeout(this.check);
            IDLE.wake(true);
            document.body.classList.remove('ln-bgt-playing');

            var layer = this.layer;
            if (layer) {
                this.post('destroy');
                layer.classList.remove('ln-bgt--on');
                setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1300);
            }

            this.layer = null;
            this.frame = null;
            this.bridgeId = '';
            this.shown = false;
            this.away = false;
        },

        clear: function () {
            this.stop();
            this.video = null;
            this.owner = null;
        }
    };

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 clean full-screen trailer player \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var TP = {
        el: null, frame: null, bridgeId: '', prev: '', video: null, time: 0, paused: false, fail: null, keep: null,

        promoted: null,

        still: function () {
            var sels = ['.n-over .n-det__media', '.n-det__media', '.n-hero__bg', '.n-tile__media', '.n-news__img', '.n-ep__img',
                '.full-start__background', '.full-start-new__background', '.full-start__poster', '.full-start-new__poster'];
            for (var i = 0; i < sels.length; i++) {
                var box = document.querySelector(sels[i]);
                if (!box) continue;
                var img = box.matches('img') ? box : box.querySelector('img');
                var src = img && (img.currentSrc || img.src);
                if (src) return src;
                var bg = window.getComputedStyle(box).backgroundImage || '';
                var m = /url\(["']?(.*?)["']?\)/.exec(bg);
                if (m && m[1]) return m[1];
            }
            return '';
        },

        open: function (video) {
            this.close(true);
            this.video = video;
            this.time = 0;
            this.paused = false;

            try { this.prev = Lampa.Controller.enabled().name; } catch (e) { this.prev = 'full_start'; }

            // Fast path: the same trailer is already loaded behind the card, so just bring it to the front
            if (BG.layer && BG.video && BG.video.key === video.key) {
                var got = BG.detach();
                this.promoted = got;
                this.el = got.layer;
                this.frame = got.frame;
                this.bridgeId = got.bridgeId;
                if (!this.el.querySelector('.ln-tp__spin')) {
                    var sp = document.createElement('div');
                    sp.className = 'ln-tp__spin';
                    this.el.appendChild(sp);
                }
                this.el.classList.remove('ln-bgt--away');
                this.el.classList.add('ln-full');
                if (got.shown) this.el.classList.add('ln-full--on');
                this.post('seekTo', { time: 0 });
                this.post('setVolume', { volume: 100 });
                this.post('play');
                dbg('trailer: instant (already loaded)');
                this.bindKeys();
                return;
            }

            this.promoted = null;
            BG.stop();

            this.bridgeId = 'lptp_' + Math.random().toString(36).slice(2);

            var el = document.createElement('div');
            el.className = 'ln-tp';
            var poster = this.still();
            if (poster) {
                var still = document.createElement('img');
                still.className = 'ln-tp__still';
                still.alt = '';
                still.src = poster;
                el.appendChild(still);
            }
            var spin = document.createElement('div');
            spin.className = 'ln-tp__spin';
            el.appendChild(spin);

            var frame = YT.make(video.key, this.bridgeId, { muted: false });
            if (frame.getAttribute('data-direct') !== '1') frame.src = frame.src.replace('autoplay=0', 'autoplay=1');
            el.appendChild(frame);
            document.body.appendChild(el);

            this.el = el;
            this.frame = frame;

            this.bindKeys();

            // If it never starts, fall back to the YouTube app on Android
            var me = this;
            this.fail = setTimeout(function () { me.fallback('did not start'); }, 20000);
            if (frame.getAttribute('data-direct') === '1') {
                setTimeout(function () {
                    if (me.frame === frame && !frame.getAttribute('data-heard') && YT.giveUp('trailer no answer')) me.swap();
                }, 6000);
            }
        },

        // Direct player refused on this TV: same trailer through Lampa's bridge
        swap: function () {
            if (!this.el || !this.video) return;
            var old = this.frame;
            var frame = YT.make(this.video.key, this.bridgeId, { muted: false });
            frame.src = frame.src.replace('autoplay=0', 'autoplay=1');
            this.el.appendChild(frame);
            this.frame = frame;
            if (old && old.parentNode) old.parentNode.removeChild(old);
            var me = this;
            clearTimeout(this.fail);
            this.fail = setTimeout(function () { me.fallback('did not start'); }, 20000);
        },

        bindKeys: function () {
            var self = this;
            Lampa.Controller.add('ln_trailer', {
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
            Lampa.Controller.toggle('ln_trailer');

            // Keep the screensaver away while watching
            clearInterval(this.keep);
            this.keep = setInterval(function () {
                try { if (Lampa.Screensaver && Lampa.Screensaver.resetTimer) Lampa.Screensaver.resetTimer(); } catch (e) {}
            }, 5000);
        },

        onMessage: function (msg) {
            if (msg.type === 'ready' && !this.promoted) { this.post('setVolume', { volume: 100 }); this.post('play'); }
            if (msg.type === 'time' && msg.data) this.time = msg.data.currentTime || 0;
            if (msg.type === 'stateChange') {
                var state = msg.data ? msg.data.state : -1;
                if (state === 1 && this.el) { clearTimeout(this.fail); this.el.classList.add(this.promoted ? 'ln-full--on' : 'ln-tp--on'); this.paused = false; }
                if (state === 0) this.close(false, true);
            }
            if (msg.type === 'error') {
                var code = msg.data ? msg.data.error : '';
                if (this.frame && this.frame.getAttribute('data-direct') === '1' && (code == 152 || code == 153 || code == 2 || code == 5) && YT.giveUp('trailer error ' + code)) return this.swap();
                this.fallback('YouTube error ' + code);
            }
        },

        fallback: function (why) {
            dbg('trailer player: ' + why);
            this.close();
            // Keep playback inside Lampa. Launching the native YouTube app exposes its
            // home/watch UI and breaks the clean full-screen trailer experience.
            try { Lampa.Noty.show(t('ln_trailer_failed')); } catch (e) {}
        },

        post: function (type, data) { YT.send(this.frame, this.bridgeId, type, data); },

        close: function (silent, ended) {
            clearTimeout(this.fail);
            clearInterval(this.keep);
            if (!this.el) return;

            // Promoted player: shrink it back behind the card and keep it playing quietly
            if (this.promoted && !ended) {
                var got = this.promoted;
                var spin = got.layer.querySelector('.ln-tp__spin');
                if (spin) spin.parentNode.removeChild(spin);
                got.layer.classList.remove('ln-full', 'ln-full--on');
                this.promoted = null;
                this.el = null; this.frame = null; this.bridgeId = '';
                BG.attach(got);
                if (!silent) { try { Lampa.Controller.toggle(this.prev || 'full_start'); } catch (e) {} }
                return;
            }
            this.promoted = null;

            this.post('destroy');
            var el = this.el;
            el.classList.remove('ln-tp--on');
            el.classList.add('ln-tp--closing');
            document.body.classList.remove('ln-bgt-playing');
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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 trailer button \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function playTrailer(video) {
        var mode = field('ln_trailer_mode');
        // one video at a time: TVs like the TCL crash when two video decoders run together
        try { if (typeof PV !== 'undefined' && PV) PV.stop(); if (typeof NAPP !== 'undefined' && NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; } } catch (e) {}

        // a plain video file (Digital Digest): Lampa's own player, full quality with sound
        if (video && video.url && /^dd:/.test(String(video.key))) {
            var it = { title: video.name || t('ln_btn_trailer'), url: video.url, youtube: false };
            Lampa.Player.play(it);
            Lampa.Player.playlist([it]);
            return;
        }
        if (mode === 'clean') { TP.open(video); return; }

        BG.stop();

        if (mode === 'youtube' && Lampa.Platform.is('android') && video.youtube !== false) {
            Lampa.Android.openYoutube(video.key);
            return;
        }

        var item = {
            title: video.name || t('ln_btn_trailer'),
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
        if (field('ln_trailer_mode') === 'default' || !video || !root) return;
        if (root.find('.ln-trailer-btn').length) return;

        var btn = $('<div class="full-start__button selector ln-trailer-btn">' + TRAILER_ICON + '<span>' + t('ln_btn_trailer') + '</span></div>');
        btn.data('ln_video', video);
        btn.on('hover:enter', function () { playTrailer(btn.data('ln_video') || video); });

        var play = root.find('.full-start-new__buttons .button--play, .full-start__buttons .button--play').eq(0);
        if (play.length) play.after(btn);
        else {
            var buttons = root.find('.full-start-new__buttons, .full-start__buttons').eq(0);
            if (!buttons.length) return;
            buttons.append(btn);
        }
    }

    function syncButton(video) {
        try { $('.ln-trailer-btn').data('ln_video', video); } catch (e) {}
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 ratings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function colourRatings(root) {
        if (!bool(field('ln_rating_colors')) || !root) return;
        root.find('.full-start__rate').each(function () {
            var el = $(this);
            var val = parseFloat((el.children().first().text() || '').replace(',', '.'));
            el.removeClass('ln-good ln-mid ln-bad');
            var num = el.children().first()[0];
            if (num) num.style.removeProperty('color');
            if (isNaN(val) || val <= 0) return;
            var cls = val >= 7 ? 'ln-good' : val >= 5.5 ? 'ln-mid' : 'ln-bad';
            el.addClass(cls);
            if (num) num.style.setProperty('color', cls === 'ln-good' ? '#4ade80' : cls === 'ln-mid' ? '#facc15' : '#f87171', 'important');
        });
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 card handling \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function processCard(root, videos, object, how) {
        if (object) object.ln_done = true;
        decorateCard(root, object);
        withLangTrailers(videos, object, function (all, info) { unreel(pickTrailer(all), function (v) { processCardWith(root, { results: v ? [v].concat(v.alts) : [] }, object, how, info); }); });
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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: card extras (logo, poster colours, ends at, new episode) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    /* ── the language: one place for the whole app (interface, film data, trailers, sound, subtitles) ──
       Lampa keeps it in its own 'language' setting (its own Settings → Interface sets it too), so Lampa,
       MODS's and Lampa N always agree and it survives restarts and updates.
       Another language: add it to LANG.list and give LANG.dict[code] the texts, keyed by the English text;
       a text missing there shows in English. */
    var LANG = {
        list: [{ code: 'en', name: 'English' }, { code: 'ru', name: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439' }],
        dict: {},
        has: function (c) { for (var i = 0; i < LANG.list.length; i++) if (LANG.list[i].code === c) return true; return false; },
        // Lampa's other languages (uk, be…) were shown in Russian before: kept so
        code: function () { var c = Lampa.Storage.get('language', 'ru'); return LANG.has(c) ? c : 'ru'; },
        // the sound the player should look for first
        audio: function () { var a = String(field('ln_audio') || 'same'); return a === 'same' ? LANG.code() : a; },
        names: function () { var o = {}; LANG.list.forEach(function (l) { o[l.code] = l.name; }); return o; },
        // a new language: Lampa's own setting, then everything that was built or kept in the old one
        set: function (code) {
            if (!LANG.has(code) || code === LANG.code()) return;
            // written quietly, as Lampa's own language menu does: announced, Lampa's Android app restarts itself (seen on the TCL)
            Lampa.Storage.set('language', code, true);
            Lampa.Storage.set('tmdb_lang', code, true);
            // should Lampa restart anyway, Lampa N opens again on the Language row
            try { localStorage.setItem('ln_lang_back', String(Date.now())); } catch (e) {}
            LANG.redo.forEach(function (f) { try { f(code); } catch (e) {} });
        },
        redo: []
    };
    // TVs that had Lampa N before the language system keep the Russian sound they had (Tony, 11 Dec 2026);
    // a new TV follows the Language. Once, before anything of Lampa N's is written on a first start
    (function () {
        try {
            if (localStorage.getItem('ln_audio_m')) return;
            localStorage.setItem('ln_audio_m', '1');
            var before = ['ln_voice', 'ln_hero_cache', 'ln_tr_store', 'ln_art', 'ln_src_best', 'ln_prop', 'ln_where2'].some(function (k) { return localStorage.getItem(k) != null; });
            if (before && localStorage.getItem('ln_audio') == null) localStorage.setItem('ln_audio', 'ru');
        } catch (e) {}
    })();

    function L(ru, en) {
        var c = LANG.code();
        if (c === 'ru') return ru;
        if (c === 'en') return en;
        var d = LANG.dict[c];
        return (d && d[en]) || en;
    }

    function imgUrl(size, path) {
        try { if (Lampa.TMDB && Lampa.TMDB.image) return Lampa.TMDB.image('t/p/' + size + path); } catch (e) {}
        return 'https://image.tmdb.org/t/p/' + size + path;
    }

    function chip(root, cls, html) {
        var box = root.find('.full-start-new__details, .full-start__details').eq(0);
        if (!box.length) return;
        box.find('.' + cls).remove();
        box.append('<span class="ln-chip ' + cls + '">' + html + '</span>');
    }

    // "Ends at 23:41"
    function endsAt(root, movie) {
        if (!bool(field('ln_ends_at')) || !movie) return;
        var min = movie.runtime || (movie.episode_run_time && movie.episode_run_time[0]) || 0;
        if (!min) return;
        var d = new Date(Date.now() + min * 60000);
        var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
        chip(root, 'ln-ends', L('\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432 ', 'Ends at ') + hh + ':' + mm);
    }

    // "New episode Fri, 12 Dec"
    function newEpisode(root, movie) {
        if (!bool(field('ln_new_episode')) || !movie || !movie.next_episode_to_air || !movie.next_episode_to_air.air_date) return;
        var d = new Date(movie.next_episode_to_air.air_date + 'T12:00:00');
        if (isNaN(d.getTime())) return;
        var days = Math.round((d.getTime() - Date.now()) / 86400000);
        var when;
        if (days <= 0) when = L('\u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'today');
        else if (days === 1) when = L('\u0437\u0430\u0432\u0442\u0440\u0430', 'tomorrow');
        else {
            try { when = d.toLocaleDateString(L('ru-RU', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'short' }); }
            catch (e) { when = movie.next_episode_to_air.air_date; }
        }
        chip(root, 'ln-newep ln-chip--hot', L('\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f: ', 'New episode: ') + when);
    }

    // Official logo artwork instead of plain text title
    function logoTitle(root, movie, object) {
        if (!bool(field('ln_logo'))) return;
        var title = root.find('.full-start-new__title').eq(0);
        if (!title.length || title.find('.ln-logo').length) return;

        var lang = wantedLang();

        function pick(logos) {
            if (!logos || !logos.length) return null;
            var order = [lang, 'en', null];
            var best = null, bestScore = -1;
            logos.forEach(function (l) {
                var i = order.indexOf(l.iso_639_1 === undefined ? null : l.iso_639_1);
                if (i < 0) return;
                var s = (3 - i) * 100 + (l.file_path && /\.png$/i.test(l.file_path) ? 10 : 0) + (l.vote_average || 0);
                if (s > bestScore) { bestScore = s; best = l; }
            });
            return best;
        }

        function show(logo) {
            if (!logo || !logo.file_path || title.find('.ln-logo').length) return;
            var text = title.text();
            var img = new Image();
            img.className = 'ln-logo';
            img.alt = text;
            img.onload = function () {
                title.addClass('ln-has-logo').attr('aria-label', text);
                title.empty().append(img);
            };
            img.src = imgUrl('w500', logo.file_path);
        }

        var have = movie && movie.images && movie.images.logos;
        var found = pick(have);
        if (found) return show(found);

        var ids = cardIds(object);
        if (!ids.id) return;
        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
        var path = ids.method + '/' + ids.id + '/images?api_key=' + key + '&include_image_language=' + lang + ',en,null';
        var direct = 'https://api.themoviedb.org/3/' + path;
        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;
        getJSON(relay, function (json) {
            var p = pick(json && json.logos);
            if (p) show(p);
            else if (relay !== direct) getJSON(direct, function (j2) { show(pick(j2 && j2.logos)); }, function () {});
        }, function () {
            if (relay !== direct) getJSON(direct, function (j2) { show(pick(j2 && j2.logos)); }, function () {});
        });
    }

    // Colours from the poster: buttons, glow and focus follow each film
    var POSTER = { on: false };

    function posterColours(movie) {
        if (!bool(field('ln_poster_color')) || !movie || !movie.poster_path) return;

        function tryLoad(src, next) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function () {
                try {
                    var c = document.createElement('canvas');
                    c.width = 24; c.height = 36;
                    var x = c.getContext('2d');
                    x.drawImage(img, 0, 0, 24, 36);
                    var d = x.getImageData(0, 0, 24, 36).data;
                    var best = null, bestScore = -1;
                    // Favour bright, colourful pixels
                    for (var i = 0; i < d.length; i += 4) {
                        var r = d[i], g = d[i + 1], b = d[i + 2];
                        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                        var sat = mx ? (mx - mn) / mx : 0;
                        var s = sat * 2 + mx / 255;
                        if (mx > 60 && s > bestScore) { bestScore = s; best = [r, g, b]; }
                    }
                    if (!best || bestScore < 0.9) return;
                    // Keep it vivid but readable with white text
                    var k = 200 / Math.max(best[0], best[1], best[2]);
                    var rgb = best.map(function (v) { return Math.min(235, Math.round(v * k)); });
                    var c1 = 'rgb(' + rgb.join(',') + ')';
                    var body = document.body;
                    body.style.setProperty('--ln-accent', c1);
                    body.style.setProperty('--ln-soft', 'rgba(' + rgb.join(',') + ',0.28)');
                    body.style.setProperty('--ln-glow', 'rgba(' + rgb.join(',') + ',0.6)');
                    body.classList.add('ln-themed');
                    POSTER.on = true;
                } catch (e) { if (next) next(); }
            };
            img.onerror = function () { if (next) next(); };
            img.src = src;
        }

        var direct = 'https://image.tmdb.org/t/p/w92' + movie.poster_path;
        var mine = imgUrl('w92', movie.poster_path);
        tryLoad(mine, mine !== direct ? function () { tryLoad(direct); } : null);
    }

    function posterColoursOff() {
        if (!POSTER.on) return;
        POSTER.on = false;
        applyTheme();
    }

    function decorateCard(root, object) {
        if (root && !root.find) root = $(root);
        var movie = (object && (object.ln_movie || object.card || object.movie)) || null;
        safe('logo', logoTitle)(root, movie, object);
        safe('ends at', endsAt)(root, movie);
        safe('new episode', newEpisode)(root, movie);
        safe('top10 chip', function () {
            var d = movie || (object && object.card);
            var lbl = TOP.label(d);
            var wk = TOP.weeks(d);
            if (wk >= 1) lbl += (lbl ? ' \u00b7 ' : '') + wk + L(' \u043d\u0435\u0434. \u0432 \u0422\u043e\u043f-10', ' wk in Top 10');
            if (lbl) chip(root, 'ln-rank ln-chip--hot', lbl);
        })();
        safe('poster colours', posterColours)(movie);
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: posters in rows (ratings, New badge, focus lift, trailer preview) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function cardRelease(d) {
        if (d && d.ln_rel) return d.ln_rel; // a streaming premiere found for a film that was in cinemas before
        var s = d && (d.release_date || d.first_air_date || '');
        if (!s) return null;
        var t = new Date(s + 'T12:00:00').getTime();
        return isNaN(t) ? null : t;
    }

    function scanPosters() {
        try {
            var list = document.querySelectorAll('.card:not(.ln-seen)');
            for (var i = 0; i < list.length && i < 80; i++) {
                var el = list[i];
                var data = el.card_data;
                var vote = el.querySelector('.card__vote');
                if (vote && !data) continue; // wait until Lampa attaches the data
                el.classList.add('ln-seen');

                if (vote && bool(field('ln_rating_colors'))) {
                    var v = parseFloat((vote.textContent || '').replace(',', '.'));
                    if (!isNaN(v) && v > 0 && v <= 10) vote.classList.add(v >= 7 ? 'ln-v-good' : v >= 5.5 ? 'ln-v-mid' : 'ln-v-bad');
                }

                if (data && data.ln_rank) {
                    var rv = el.querySelector('.card__view');
                    if (rv && !rv.querySelector('.ln-rank')) {
                        var rk = document.createElement('div');
                        rk.className = 'ln-rank';
                        rk.textContent = data.ln_rank;
                        rv.appendChild(rk);
                    }
                }

                if (data && bool(field('ln_new_badge'))) {
                    var rel = cardRelease(data);
                    var age = rel ? (Date.now() - rel) / 86400000 : 999;
                    var view = el.querySelector('.card__view');
                    if (view && age >= 0 && age <= 14) {
                        var b = document.createElement('div');
                        b.className = 'ln-badge-new';
                        b.textContent = L('\u041d\u043e\u0432\u0438\u043d\u043a\u0430', 'New');
                        view.appendChild(b);
                    }
                }
            }
        } catch (e) {}
    }

    // Small muted trailer inside the focused poster, after a short rest
    var PV = {
        el: null, card: null, timer: null, frame: null, id: '',

        check: function () {
            if (!bool(field('ln_preview'))) { this.stop(); return; }
            var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
            var focus = document.querySelector('.card.focus');
            if (!focus || (act && act.component === 'full') || TP.el) { this.stop(); return; }
            if (focus === this.card) return;
            this.stop();
            this.card = focus;
            var self = this;
            this.timer = setTimeout(function () { self.load(focus); }, 2000);
        },

        load: function (card) {
            if (this.card !== card || !card.card_data) return;
            var data = card.card_data;
            var obj = { id: data.id, method: data.name || data.first_air_date ? 'tv' : 'movie', card: data };
            var self = this;
            withLangTrailers(null, obj, function (all) { unreel(pickTrailer(all), function (v) {
                if (!v || self.card !== card) return;
                var view = card.querySelector('.card__view');
                if (!view) return;
                self.id = 'lppv_' + Math.random().toString(36).slice(2);
                var box = document.createElement('div');
                box.className = 'ln-pv';
                var f = YT.make(v.key, self.id, { muted: true });
                if (f.getAttribute('data-direct') !== '1') f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
                box.appendChild(f);
                view.appendChild(box);
                self.el = box; self.frame = f;
            }); });
        },

        onMessage: function (msg) {
            if (msg.type === 'ready') { YT.send(this.frame, this.id, 'setVolume', { volume: 0 }); YT.send(this.frame, this.id, 'play'); }
            if (msg.type === 'stateChange' && msg.data && msg.data.state === 1 && this.el) this.el.classList.add('ln-pv--on');
            if (msg.type === 'error') this.stop();
        },

        stop: function () {
            clearTimeout(this.timer);
            if (this.frame) YT.send(this.frame, this.id, 'destroy');
            if (this.el && this.el.parentNode) this.el.parentNode.removeChild(this.el);
            this.el = null; this.frame = null; this.card = null; this.id = '';
        }
    };

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: remote colour buttons on the movie card \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var COLOR_KEYS = { 403: 'red', 183: 'red', 404: 'green', 184: 'green', 405: 'yellow', 185: 'yellow', 406: 'blue', 186: 'blue' };

    function onColourKey(e) {
        var c = COLOR_KEYS[e.keyCode];
        if (!c || !bool(field('ln_color_keys'))) return;
        var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
        if (!act || act.component !== 'full' || TP.el) return;
        var ctrl = '';
        try { ctrl = Lampa.Controller.enabled().name; } catch (err) {}
        if (ctrl === 'settings' || ctrl === 'select' || ctrl === 'modal') return;

        var root = act.activity && act.activity.render ? act.activity.render() : null;
        if (root && !root.find) root = $(root);

        if (c === 'green') {
            var b = root && root.find('.ln-trailer-btn');
            var v = b && b.length ? b.data('ln_video') : null;
            if (!v) return;
            playTrailer(v);
        } else if (c === 'yellow') {
            var bk = root && root.find('.button--book').eq(0);
            if (!bk || !bk.length) return;
            bk.trigger('hover:enter');
        } else if (c === 'blue') {
            if (!BG.shown) return;
            if (IDLE.hidden) IDLE.wake(); else IDLE.hide();
        } else if (c === 'red') {
            try { Lampa.Controller.toggle('full_start'); } catch (err) {}
        }
        try { e.stopImmediatePropagation(); e.preventDefault(); } catch (err) {}
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: mood rows on the home screen \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var MOODS = [
        { name: 'ln_mood_rain',  ru: '\u0414\u043e\u0436\u0434\u043b\u0438\u0432\u044b\u0439 \u0432\u0435\u0447\u0435\u0440', en: 'Rainy evening', q: 'with_genres=18,10749&vote_average.gte=7&vote_count.gte=300' },
        { name: 'ln_mood_laugh', ru: '\u0421\u043c\u0435\u0448\u043d\u043e \u0434\u043e \u0441\u043b\u0451\u0437', en: 'Laugh out loud', q: 'with_genres=35&vote_average.gte=6.8&vote_count.gte=500' },
        { name: 'ln_mood_edge',  ru: '\u041d\u0430 \u043a\u0440\u0430\u044e \u043a\u0440\u0435\u0441\u043b\u0430', en: 'Edge of your seat', q: 'with_genres=53&vote_average.gte=7&vote_count.gte=500' },
        { name: 'ln_mood_mind',  ru: '\u0412\u0437\u0440\u044b\u0432 \u043c\u043e\u0437\u0433\u0430', en: 'Mind-benders', q: 'with_genres=878,9648&vote_average.gte=7.2&vote_count.gte=500' },
        { name: 'ln_mood_family', ru: '\u0421\u0435\u043c\u0435\u0439\u043d\u044b\u0439 \u0432\u0435\u0447\u0435\u0440', en: 'Family night', q: 'with_genres=10751&vote_average.gte=6.8&vote_count.gte=300' }
    ];

    function tmdbRow(name, ru, en, index, setting, pathFn, rank) {
        Lampa.ContentRows.add({
            name: name,
            title: L(ru, en),
            index: index,
            screen: ['main'],
            call: function () {
                if (!bool(field(setting))) return;
                return function (call) {
                    var lang = LANG.code();
                    var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
                    var path = pathFn() + (pathFn().indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + key + '&language=' + lang;
                    var direct = 'https://api.themoviedb.org/3/' + path;
                    var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;
                    function done(json) {
                        var res = ((json && json.results) || []).slice(0, rank ? 10 : 20);
                        res.forEach(function (r, i) { r.source = 'tmdb'; if (rank) r.ln_rank = i + 1; });
                        call({ title: L(ru, en), results: res, total_pages: 1, source: 'tmdb', ln_top10: !!rank });
                    }
                    getJSON(relay, function (j) {
                        if (j && j.results && j.results.length) done(j);
                        else if (relay !== direct) getJSON(direct, done, function () { done(null); });
                        else done(null);
                    }, function () {
                        if (relay !== direct) getJSON(direct, done, function () { done(null); }); else done(null);
                    });
                };
            }
        });
    }

    function isoDay(offset) {
        var d = new Date(Date.now() + offset * 86400000);
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }

    function addTopRows() {
        if (!Lampa.ContentRows || !Lampa.ContentRows.add) return;
        tmdbRow('ln_top10', '\u0422\u043e\u043f-10 \u043d\u0435\u0434\u0435\u043b\u0438', 'Top 10 this week', 1, 'ln_top10', function () { return 'trending/movie/week'; }, true);
        tmdbRow('ln_best_month', '\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', 'Best of the month', 2, 'ln_best_month', function () {
            return 'discover/movie?sort_by=vote_average.desc&vote_count.gte=40&primary_release_date.gte=' + isoDay(-30) + '&primary_release_date.lte=' + isoDay(0);
        }, false);
    }

    function addMoods() {
        if (!Lampa.ContentRows || !Lampa.ContentRows.add) return;
        MOODS.forEach(function (m, n) {
            Lampa.ContentRows.add({
                name: m.name,
                title: L(m.ru, m.en),
                index: 3 + n * 2,
                screen: ['main'],
                call: function () {
                    if (!bool(field('ln_moods'))) return;
                    return function (call) {
                        var lang = LANG.code();
                        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
                        var page = 1 + Math.floor(Math.random() * 3);
                        var path = 'discover/movie?api_key=' + key + '&language=' + lang + '&sort_by=popularity.desc&page=' + page + '&' + m.q;
                        var direct = 'https://api.themoviedb.org/3/' + path;
                        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;
                        function done(json) {
                            var res = (json && json.results) || [];
                            res.forEach(function (r) { r.source = 'tmdb'; });
                            call({ title: L(m.ru, m.en), results: res, total_pages: 1, source: 'tmdb' });
                        }
                        getJSON(relay, function (j) {
                            if (j && j.results && j.results.length) done(j);
                            else if (relay !== direct) getJSON(direct, done, function () { done(null); });
                            else done(null);
                        }, function () {
                            if (relay !== direct) getJSON(direct, done, function () { done(null); }); else done(null);
                        });
                    };
                }
            });
        });
    }

    /* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 LAMPA N LAYER \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */

    var ACCENTS = { crimson: '#e11d48', red: '#dc2626', amber: '#f59e0b', blue: '#3b82f6', violet: '#8b5cf6' };

    var GENRE_NAMES = {
        28: ['\u0411\u043e\u0435\u0432\u0438\u043a', 'Action'], 12: ['\u041f\u0440\u0438\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u044f', 'Adventure'], 16: ['\u041c\u0443\u043b\u044c\u0442\u0444\u0438\u043b\u044c\u043c', 'Animation'], 35: ['\u041a\u043e\u043c\u0435\u0434\u0438\u044f', 'Comedy'],
        80: ['\u041a\u0440\u0438\u043c\u0438\u043d\u0430\u043b', 'Crime'], 99: ['\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u044b\u0439', 'Documentary'], 18: ['\u0414\u0440\u0430\u043c\u0430', 'Drama'], 10751: ['\u0421\u0435\u043c\u0435\u0439\u043d\u044b\u0439', 'Family'],
        14: ['\u0424\u044d\u043d\u0442\u0435\u0437\u0438', 'Fantasy'], 36: ['\u0418\u0441\u0442\u043e\u0440\u0438\u044f', 'History'], 27: ['\u0423\u0436\u0430\u0441\u044b', 'Horror'], 10402: ['\u041c\u0443\u0437\u044b\u043a\u0430', 'Music'],
        9648: ['\u0414\u0435\u0442\u0435\u043a\u0442\u0438\u0432', 'Mystery'], 10749: ['\u041c\u0435\u043b\u043e\u0434\u0440\u0430\u043c\u0430', 'Romance'], 878: ['\u0424\u0430\u043d\u0442\u0430\u0441\u0442\u0438\u043a\u0430', 'Sci-Fi'], 53: ['\u0422\u0440\u0438\u043b\u043b\u0435\u0440', 'Thriller'],
        10752: ['\u0412\u043e\u0435\u043d\u043d\u044b\u0439', 'War'], 37: ['\u0412\u0435\u0441\u0442\u0435\u0440\u043d', 'Western'], 10759: ['\u0411\u043e\u0435\u0432\u0438\u043a', 'Action'], 10765: ['\u0424\u0430\u043d\u0442\u0430\u0441\u0442\u0438\u043a\u0430', 'Sci-Fi'],
        10762: ['\u0414\u0435\u0442\u0441\u043a\u0438\u0439', 'Kids'], 10763: ['\u041d\u043e\u0432\u043e\u0441\u0442\u0438', 'News'], 10764: ['\u0420\u0435\u0430\u043b\u0438\u0442\u0438', 'Reality'], 10766: ['\u041c\u044b\u043b\u044c\u043d\u0430\u044f \u043e\u043f\u0435\u0440\u0430', 'Soap'],
        10767: ['\u0422\u043e\u043a-\u0448\u043e\u0443', 'Talk'], 10768: ['\u0412\u043e\u0439\u043d\u0430 \u0438 \u043f\u043e\u043b\u0438\u0442\u0438\u043a\u0430', 'War & Politics']
    };

    function genreText(d) {
        var ids = (d && d.genre_ids) || ((d && d.genres) || []).map(function (g) { return g.id; });
        var out = [];
        ids.forEach(function (id) { var g = GENRE_NAMES[id]; if (g && out.length < 2) out.push(L(g[0], g[1])); });
        return out.join(' \u00b7 ');
    }

    function isTv(d) { return !!(d && (d.name || d.first_air_date || d.media_type === 'tv')); }

    function activeComponent() {
        try { var a = Lampa.Activity.active(); return a ? a.component : ''; } catch (e) { return ''; }
    }

    function overlayOpen() {
        var b = document.body.classList;
        return b.contains('menu--open') || b.contains('settings--open') || b.contains('selectbox--open') || b.contains('search--open');
    }

    /* \u2500\u2500 Top 10 map + "weeks in Top 10" history \u2500\u2500 */

    var TOP = {
        map: {}, loaded: 0,

        key: function (d) { return (isTv(d) ? 'tv' : 'movie') + ':' + d.id; },

        load: function () {
            if (Date.now() - this.loaded < 6 * 3600000) return;
            this.loaded = Date.now();
            var self = this;
            var lang = LANG.code();
            var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
            var path = 'trending/all/day?api_key=' + key + '&language=' + lang;
            var direct = 'https://api.themoviedb.org/3/' + path;
            var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;
            function done(json) {
                var res = ((json && json.results) || []).filter(function (r) { return r.media_type === 'movie' || r.media_type === 'tv'; }).slice(0, 10);
                if (!res.length) { self.loaded = 0; return; }
                var map = {};
                var films = 0, series = 0;
                res.forEach(function (r) {
                    var tv = r.media_type === 'tv';
                    map[(tv ? 'tv' : 'movie') + ':' + r.id] = { rank: tv ? ++series : ++films, tv: tv };
                });
                self.map = map;
                self.record(Object.keys(map));
            }
            getJSON(relay, function (j) {
                if (j && j.results && j.results.length) done(j);
                else if (relay !== direct) getJSON(direct, done, function () { self.loaded = 0; });
            }, function () { if (relay !== direct) getJSON(direct, done, function () { self.loaded = 0; }); else self.loaded = 0; });
        },

        // Count the days each title spends in the Top 10, from the day Lampa N is installed
        record: function (keys) {
            try {
                var h = Lampa.Storage.get('ln_top_hist', '{}');
                if (typeof h === 'string') h = JSON.parse(h || '{}');
                var today = isoDay(0);
                keys.forEach(function (k) {
                    var e = h[k] || { days: 0, last: '' };
                    if (e.last !== today) { e.days++; e.last = today; }
                    h[k] = e;
                });
                var cutoff = isoDay(-60);
                Object.keys(h).forEach(function (k) { if (h[k].last < cutoff) delete h[k]; });
                Lampa.Storage.set('ln_top_hist', h);
            } catch (e) {}
        },

        info: function (d) { return d && d.id ? this.map[this.key(d)] : null; },

        weeks: function (d) {
            try {
                var h = Lampa.Storage.get('ln_top_hist', '{}');
                if (typeof h === 'string') h = JSON.parse(h || '{}');
                var e = h[this.key(d)];
                return e ? Math.floor(e.days / 7) : 0;
            } catch (e) { return 0; }
        },

        label: function (d) {
            var i = this.info(d);
            if (!i) return '';
            return '#' + i.rank + ' ' + (i.tv ? L('\u0441\u0440\u0435\u0434\u0438 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'in Series today') : L('\u0441\u0440\u0435\u0434\u0438 \u0444\u0438\u043b\u044c\u043c\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'in Films today'));
        }
    };

    /* \u2500\u2500 Badges on tiles \u2500\u2500 */

    function tileBadges(el, data) {
        var view = el.querySelector('.card__view');
        if (!view || !data) return;

        if (bool(field('ln_top_badge')) && TOP.info(data) && !view.querySelector('.ln-top')) {
            var t = document.createElement('div');
            t.className = 'ln-top';
            t.innerHTML = '<span>TOP</span><b>10</b>';
            view.appendChild(t);
        }

        var rel = cardRelease(data);
        if (rel && rel > Date.now() && bool(field('ln_new_badge')) && !view.querySelector('.ln-strip')) {
            var s = document.createElement('div');
            s.className = 'ln-strip ln-strip--soon';
            var d = new Date(rel), when;
            try { when = d.toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'short' }); } catch (e) { when = ''; }
            s.textContent = L('\u0421\u043a\u043e\u0440\u043e', 'Coming') + (when ? ' \u00b7 ' + when : '');
            view.appendChild(s);
        }

        try {
            if (bool(field('ln_list_badge')) && Lampa.Favorite && Lampa.Favorite.check && !view.querySelector('.ln-mylist')) {
                var st = Lampa.Favorite.check(data);
                if (st && (st.book || st.like || st.wath)) {
                    var m = document.createElement('div');
                    m.className = 'ln-mylist';
                    m.textContent = '\u2713';
                    view.appendChild(m);
                }
            }
        } catch (e) {}
    }

    function scanTilesN() {
        try {
            var list = document.querySelectorAll('.card:not(.ln-nseen)');
            for (var i = 0; i < list.length && i < 80; i++) {
                var el = list[i];
                if (!el.card_data) continue;
                el.classList.add('ln-nseen');
                tileBadges(el, el.card_data);
            }
        } catch (e) {}
    }

    /* \u2500\u2500 Wide landscape tiles on the home rows \u2500\u2500 */

    function onLine(e) {
        try {
            if (!e || e.type !== 'create' || !bool(field('ln_wide')) || !e.data) return;
            if (activeComponent() && activeComponent() !== 'main') return;
            if (e.data.ln_top10) return;
            var res = e.data.results;
            if (!res || !res.length) return;
            res.forEach(function (c) {
                if (!c || !c.backdrop_path) return;
                if (!c.params) c.params = {};
                if (!c.params.style) c.params.style = { name: 'wide' };
            });
        } catch (err) {}
    }

    /* \u2500\u2500 Selected tile grows, trailer plays inside it \u2500\u2500 */

    var TX = {
        card: null, box: null, timer: null, vtimer: null, frame: null, id: '', rect: null,

        poll: function () {
            if (!bool(field('ln_expand')) || TP.el || overlayOpen() || activeComponent() === 'full') return this.close();
            var f = document.querySelector('.card.focus');
            if (!f || !f.card_data || !f.closest || !f.closest('.items-line')) return this.close();
            if (f === this.card) { this.follow(); return; }
            this.close();
            this.card = f;
            var self = this;
            this.timer = setTimeout(function () { self.open(f); }, 350);
        },

        open: function (card) {
            if (card !== this.card) return;
            var view = card.querySelector('.card__view') || card;
            var r = view.getBoundingClientRect();
            if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
            var d = card.card_data;

            var W = Math.max(r.width * 1.3, window.innerWidth * 0.24);
            var H = W * 9 / 16;
            var left = Math.min(Math.max(8, r.left + r.width / 2 - W / 2), window.innerWidth - W - 8);
            var top = Math.max(8, r.top + r.height / 2 - H / 2);

            var box = document.createElement('div');
            box.className = 'ln-tx';
            box.style.left = left + 'px';
            box.style.top = top + 'px';
            box.style.width = W + 'px';

            var media = document.createElement('div');
            media.className = 'ln-tx__media';
            media.style.height = H + 'px';
            var img = document.createElement('img');
            img.className = 'ln-tx__img';
            if (d.backdrop_path) img.src = imgUrl('w780', d.backdrop_path);
            else if (d.poster_path) img.src = imgUrl('w500', d.poster_path);
            media.appendChild(img);
            var vid = document.createElement('div');
            vid.className = 'ln-tx__vid';
            media.appendChild(vid);
            var ttl = document.createElement('div');
            ttl.className = 'ln-tx__title';
            ttl.textContent = d.title || d.name || '';
            media.appendChild(ttl);
            if (TOP.info(d)) {
                var tb = document.createElement('div');
                tb.className = 'ln-top';
                tb.innerHTML = '<span>TOP</span><b>10</b>';
                media.appendChild(tb);
            }
            box.appendChild(media);

            var info = document.createElement('div');
            info.className = 'ln-tx__info';
            var meta = document.createElement('div');
            meta.className = 'ln-tx__meta';
            var vote = parseFloat(d.vote_average);
            if (vote > 0) {
                var v = document.createElement('b');
                v.textContent = vote.toFixed(1);
                v.style.color = vote >= 7 ? '#4ade80' : vote >= 5.5 ? '#facc15' : '#f87171';
                meta.appendChild(v);
            }
            var year = ((d.release_date || d.first_air_date || '') + '').slice(0, 4);
            [year, isTv(d) ? L('\u0421\u0435\u0440\u0438\u0430\u043b', 'Series') : L('\u0424\u0438\u043b\u044c\u043c', 'Film'), genreText(d)].forEach(function (x) {
                if (!x) return;
                var s = document.createElement('span');
                s.textContent = x;
                meta.appendChild(s);
            });
            info.appendChild(meta);
            var extra = TOP.label(d);
            var wk = TOP.weeks(d);
            if (wk >= 1) extra += (extra ? ' \u00b7 ' : '') + wk + L(' \u043d\u0435\u0434. \u0432 \u0422\u043e\u043f-10', ' wk in Top 10');
            if (extra) {
                var ex = document.createElement('div');
                ex.className = 'ln-tx__rank';
                ex.textContent = extra;
                info.appendChild(ex);
            }
            box.appendChild(info);

            document.body.appendChild(box);
            this.box = box;
            this.rect = { left: r.left, top: r.top };
            // next frame: grow in smoothly
            setTimeout(function () { box.classList.add('ln-tx--on'); }, 20);

            var self = this;
            this.vtimer = setTimeout(function () { self.loadTrailer(card, vid); }, 850);
        },

        // keep the panel on its tile if the row moves a little
        follow: function () {
            if (!this.box || !this.card) return;
            var view = this.card.querySelector('.card__view') || this.card;
            var r = view.getBoundingClientRect();
            if (!this.rect) return;
            var dx = r.left - this.rect.left, dy = r.top - this.rect.top;
            if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                // the row scrolled: close quickly and reopen at the new place
                var c = this.card;
                this.close(true);
                this.card = c;
                var self = this;
                this.timer = setTimeout(function () { self.open(c); }, 200);
            }
        },

        loadTrailer: function (card, holder) {
            if (card !== this.card || !this.box || !bool(field('ln_expand_trailer'))) return;
            var d = card.card_data;
            var obj = { id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d };
            var self = this;
            withLangTrailers(null, obj, function (all) { unreel(pickTrailer(all), function (v) {
                if (card !== self.card || !self.box) return;
                if (!v) return;
                self.id = 'lntx_' + Math.random().toString(36).slice(2);
                var f = YT.make(v.key, self.id, { muted: true });
                if (f.getAttribute('data-direct') !== '1') f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
                holder.appendChild(f);
                self.frame = f;
            }); });
        },

        onMessage: function (msg) {
            if (!this.box) return;
            if (msg.type === 'ready') { YT.send(this.frame, this.id, 'setVolume', { volume: 0 }); YT.send(this.frame, this.id, 'play'); }
            if (msg.type === 'stateChange' && msg.data) {
                // fade in only on a real playing frame; back to the picture at the end
                if (msg.data.state === 1) this.box.classList.add('ln-tx--play');
                if (msg.data.state === 0) this.box.classList.remove('ln-tx--play');
            }
            if (msg.type === 'error') this.box.classList.remove('ln-tx--play');
        },

        close: function (fast) {
            clearTimeout(this.timer);
            clearTimeout(this.vtimer);
            var box = this.box, frame = this.frame, id = this.id;
            this.box = null; this.frame = null; this.id = ''; this.card = null; this.rect = null;
            if (!box) return;
            var playing = box.classList.contains('ln-tx--play');
            box.classList.remove('ln-tx--play');
            // video fades out first, then the panel shrinks
            setTimeout(function () {
                if (frame) YT.send(frame, id, 'destroy');
                box.classList.remove('ln-tx--on');
                setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 230);
            }, fast ? 0 : playing ? 250 : 0);
        }
    };

    /* \u2500\u2500 Showcase: the selected title's info at the top of the home screen \u2500\u2500 */

    var SHOW = {
        el: null, cur: null,

        poll: function () {
            var on = bool(field('ln_showcase')) && activeComponent() === 'main' && !overlayOpen();
            document.body.classList.toggle('ln-main', on);
            if (!on) { if (this.el) this.el.classList.remove('ln-show--on'); this.cur = null; return; }
            var f = document.querySelector('.items-line .card.focus');
            var d = f && f.card_data;
            if (!d || d === this.cur) return;
            this.cur = d;
            this.render(d);
        },

        render: function (d) {
            if (!this.el) {
                this.el = document.createElement('div');
                this.el.className = 'ln-show';
                document.body.appendChild(this.el);
            }
            var el = this.el;
            el.classList.remove('ln-show--on');
            setTimeout(function () {
                el.innerHTML = '';
                var t = document.createElement('div');
                t.className = 'ln-show__title';
                t.textContent = d.title || d.name || '';
                el.appendChild(t);
                var meta = document.createElement('div');
                meta.className = 'ln-show__meta';
                var vote = parseFloat(d.vote_average);
                if (vote > 0) {
                    var v = document.createElement('b');
                    v.textContent = vote.toFixed(1);
                    v.style.color = vote >= 7 ? '#4ade80' : vote >= 5.5 ? '#facc15' : '#f87171';
                    meta.appendChild(v);
                }
                [((d.release_date || d.first_air_date || '') + '').slice(0, 4), isTv(d) ? L('\u0421\u0435\u0440\u0438\u0430\u043b', 'Series') : L('\u0424\u0438\u043b\u044c\u043c', 'Film'), genreText(d)].forEach(function (x) {
                    if (!x) return;
                    var s = document.createElement('span');
                    s.textContent = x;
                    meta.appendChild(s);
                });
                el.appendChild(meta);
                var rank = TOP.label(d);
                if (rank) {
                    var r = document.createElement('div');
                    r.className = 'ln-show__rank';
                    r.textContent = rank;
                    el.appendChild(r);
                }
                if (d.overview) {
                    var o = document.createElement('div');
                    o.className = 'ln-show__text';
                    o.textContent = d.overview;
                    el.appendChild(o);
                }
                el.classList.add('ln-show--on');
            }, 180);
        }
    };

    /* \u2500\u2500 Theme \u2500\u2500 */

    function applyN() {
        var b = document.body;
        var on = bool(field('ln_ntheme'));
        b.classList.toggle('ln-n', on);
        var acc = ACCENTS[field('ln_accent')] || ACCENTS.crimson;
        b.style.setProperty('--ln-n', acc);
        if (on && !document.getElementById('ln-font')) {
            var l = document.createElement('link');
            l.id = 'ln-font';
            l.rel = 'stylesheet';
            l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap';
            document.head.appendChild(l);
        }
    }

    var N_CSS = [
        /* base look */
        'body.ln-n{background:#000}',
        'body.ln-n .background{filter:brightness(.32) saturate(.85)}',
        'html body.ln-n,html body.ln-n .wrap,html body.ln-n .wrap__content,html body.ln-n .activity,html body.ln-n .activity__body{background-color:#000!important}',
        'html body.ln-n .selectbox__content,html body.ln-n .settings__content,html body.ln-n .modal__content{background:#141414!important;color:#fff!important}',
        'html body.ln-n .selectbox-item,html body.ln-n .settings-param,html body.ln-n .settings-folder{color:#e5e5e5!important}',
        'html body.ln-n .selectbox-item.focus,html body.ln-n .settings-param.focus,html body.ln-n .settings-folder.focus{background:#fff!important;color:#000!important}',
        'html body.ln-n .head{background:linear-gradient(180deg,rgba(0,0,0,.85),rgba(0,0,0,0))!important}',
        'html body.ln-n .full-start__button,html body.ln-n .full-start-new__button{background:rgba(255,255,255,.16)!important;color:#fff!important}',
        'html body.ln-n .full-start__button.focus,html body.ln-n .full-start-new__button.focus{background:#fff!important;color:#000!important}',
        'body.ln-n,body.ln-n .head,body.ln-n .menu,body.ln-n .settings,body.ln-n .selectbox,body.ln-n .full-start-new,body.ln-n .items-line{font-family:Manrope,Roboto,sans-serif}',
        'body.ln-n .items-line__title{font-weight:800;letter-spacing:-.01em}',
        'body.ln-n .card__img{border-radius:.45em}',
        'body.ln-n .card.focus .card__view::after,body.ln-n .card.hover .card__view::after{border-radius:.6em!important;border-color:#fff!important;box-shadow:none!important}',
        'body.ln-n .card--wide{width:19em}',
        'body.ln-n .card--wide .card__promo-text{display:none}',
        'body.ln-n .card--wide .card__promo-title{font-weight:800;text-transform:uppercase;letter-spacing:-.01em;text-shadow:0 .1em .5em rgba(0,0,0,.8)}',
        /* buttons: flat, white when selected */
        'body.ln-n .full-start__button{border-radius:.35em!important;background:rgba(255,255,255,.12)}',
        'body.ln-n .full-start__button.focus{background:#fff!important;color:#000!important;box-shadow:none!important;transform:scale(1.04)}',
        'body.ln-n .full-start__button.focus svg{color:#000!important}',
        'body.ln-n .head__action.focus,body.ln-n .head__action.hover{background:#fff;color:#000}',
        /* menu: black panel, white selection */
        'body.ln-n .wrap__left{background:linear-gradient(90deg,#000 0%,rgba(0,0,0,.92) 70%,rgba(0,0,0,0) 100%)}',
        'body.ln-n .menu__item{border-radius:.35em}',
        'body.ln-n .menu__item.focus,body.ln-n .menu__item.traverse,body.ln-n .menu__item.hover{background:#fff!important;color:#000!important}',
        /* settings and pop-ups */
        'body.ln-n .settings__content,body.ln-n .selectbox__content{background:#111114!important}',
        'body.ln-n .settings-folder.focus,body.ln-n .settings-param.focus,body.ln-n .selectbox-item.focus{background:#fff!important;color:#000!important;box-shadow:none!important}',
        /* badges */
        '.ln-top{position:absolute;right:0;top:0;z-index:3;width:2.1em;height:2.5em;background:var(--ln-n,#e11d48);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;font-weight:800;color:#fff;border-radius:0 .45em 0 0}',
        '.ln-top span{font-size:.55em;letter-spacing:.05em}',
        '.ln-top b{font-size:1.05em}',
        '.ln-strip{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:.3em .5em;text-align:center;font-size:.8em;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:#fff;background:var(--ln-n,#e11d48);border-radius:0 0 .45em .45em}',
        '.ln-strip--soon{background:rgba(0,0,0,.78)}',
        '.ln-mylist{position:absolute;left:.4em;bottom:.4em;z-index:3;width:1.5em;height:1.5em;border-radius:50%;background:rgba(0,0,0,.7);color:#fff;font-size:.9em;font-weight:800;display:flex;align-items:center;justify-content:center}',
        'body.ln-n .ln-badge-new{left:0;top:auto;bottom:0;right:0;border-radius:0 0 .45em .45em;text-align:center;text-transform:uppercase;font-size:.8em;letter-spacing:.03em;background:var(--ln-n,#e11d48);box-shadow:none}',
        /* growing tile with trailer */
        '.ln-tx{position:fixed;z-index:14;border-radius:.6em;overflow:hidden;background:#18181b;box-shadow:0 0 0 .2em #fff,0 1.4em 3em rgba(0,0,0,.75);opacity:0;transform:scale(.76);transform-origin:50% 40%;transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .2s ease;pointer-events:none;font-family:Manrope,Roboto,sans-serif}',
        '.ln-tx.ln-tx--on{opacity:1;transform:scale(1)}',
        '.ln-tx__media{position:relative;overflow:hidden;background:#000}',
        '.ln-tx__img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',
        '.ln-tx__vid{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;transition:opacity .45s ease;overflow:hidden}',
        '.ln-tx.ln-tx--play .ln-tx__vid{opacity:1}',
        '.ln-tx__vid iframe{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%) scale(1.18);border:0;pointer-events:none}',
        '.ln-tx__title{position:absolute;left:.7em;right:2.8em;bottom:.5em;font-weight:800;font-size:1.15em;text-transform:uppercase;text-shadow:0 .1em .5em rgba(0,0,0,.85);transition:opacity .45s ease}',
        '.ln-tx.ln-tx--play .ln-tx__title{opacity:0}',
        '.ln-tx__info{padding:.6em .8em .75em}',
        '.ln-tx__meta{display:flex;flex-wrap:wrap;gap:.25em .7em;align-items:center;font-size:.85em;color:#d4d4d8}',
        '.ln-tx__rank{margin-top:.35em;font-size:.8em;font-weight:700;color:#fff}',
        /* showcase on the home screen */
        'body.ln-main .activity--active .activity__body{padding-top:15em;box-sizing:border-box}',
        '.ln-show{position:fixed;left:6.5em;top:5.2em;width:42%;z-index:9;opacity:0;transform:translateY(.4em);transition:opacity .3s ease,transform .3s ease;pointer-events:none;font-family:Manrope,Roboto,sans-serif;text-shadow:0 .1em .6em rgba(0,0,0,.85)}',
        'body.ln-main .ln-show.ln-show--on{opacity:1;transform:none}',
        '.ln-show__title{font-size:2.6em;font-weight:800;line-height:1;letter-spacing:-.03em;text-transform:uppercase}',
        '.ln-show__meta{display:flex;flex-wrap:wrap;gap:.3em .8em;margin-top:.6em;font-size:1em;color:#e4e4e7}',
        '.ln-show__rank{margin-top:.4em;font-weight:800;color:#fff}',
        '.ln-show__text{margin-top:.5em;font-size:.95em;line-height:1.45;color:#e4e4e7;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}'
    ].join('\n');

    function blockCubTheme() {
        try {
            var on = document.body.classList.contains('ln-n');
            var l = document.getElementById('cub-theme');
            if (l) l.disabled = on;
        } catch (e) {}
    }
    setInterval(blockCubTheme, 1000);

    function injectN() {
        if (document.getElementById('ln-n-css')) return;
        var st = document.createElement('style');
        st.id = 'ln-n-css';
        st.textContent = N_CSS;
        document.head.appendChild(st);
    }

    var APP_CSS = "body.n-app-on .wrap,body.n-app-on .head{visibility:hidden}\n.n-app{position:fixed;left:0;top:0;right:0;bottom:0;z-index:19;background:#0b0b0f;color:#fff;font-family:Manrope,Roboto,sans-serif;display:none;overflow:hidden;font-size:1.25vw}\n.n-app.on{display:block}\n.n-app *{box-sizing:border-box}\n.n-meta{display:flex;flex-wrap:wrap;align-items:center;gap:0.312vw 0.938vw;font-size:1.094vw;color:#d4d4d8}\n.n-age{border:1px solid #71717a;padding:0 0.469vw;border-radius:3px;font-size:0.938vw}\n.n-hot{color:#fb7185;font-weight:800}\n.is-f{outline:none}\n\n.n-rail{position:absolute;left:0;top:0;bottom:0;width:5.625vw;z-index:6;padding-top:2.031vw;transition:width .25s cubic-bezier(.2,.8,.2,1),background .25s ease;background:linear-gradient(90deg,rgba(11,11,15,.95),rgba(11,11,15,0))}\n.n-rail__logo{width:5.625vw;text-align:center;font-weight:800;font-size:2.188vw;color:var(--ln-n,#e11d48);margin-bottom:2.031vw;letter-spacing:-1px}\n.n-rail__list{display:flex;flex-direction:column;gap:0.469vw;padding:0 0.938vw}\n.n-rail__item{display:flex;align-items:center;gap:1.406vw;height:3.594vw;padding:0 0.938vw;border-radius:0.469vw;color:#a1a1aa;white-space:nowrap;overflow:hidden;position:relative}\n.n-rail__item svg{width:1.719vw;height:1.719vw;flex:none}\n.n-rail__item span{font-size:1.406vw;font-weight:600;opacity:0;transition:opacity .2s ease}\n.n-rail__item.is-cur{color:#fff}\n.n-rail__item.is-cur:before{content:'';position:absolute;left:0;top:0.938vw;bottom:0.938vw;width:3px;border-radius:2px;background:var(--ln-n,#e11d48)}\n.n-rail-open .n-rail{width:25.781vw;background:linear-gradient(90deg,#000 0%,rgba(0,0,0,.94) 72%,rgba(0,0,0,0) 100%)}\n.n-rail-open .n-rail__item span{opacity:1}\n.n-rail-open .n-rail__item.is-f{background:#fff;color:#000}\n.n-rail-open .n-rail__item.is-f:before{display:none}\n.n-rail-open .n-view{filter:brightness(.45);transition:filter .25s ease}\n\n.n-view{position:absolute;left:0;top:0;right:0;bottom:0;transition:filter .25s ease}\n.n-top{position:absolute;left:0;right:0;top:0;height:100%;transition:height .35s cubic-bezier(.2,.8,.2,1)}\n.n-top__bg,.n-top__bg img{position:absolute;left:0;top:0;width:100%;height:100%}\n.n-top__bg img{object-fit:cover;object-position:70% 20%;opacity:0;transition:opacity .6s ease}\n.n-top__bg img.a{opacity:1}\n.n-top__bg.to-b img.a{opacity:0}\n.n-top__bg.to-b img.b{opacity:1}\n.n-top__vid{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;opacity:0;transition:opacity .6s ease}\n.n-top.is-play .n-top__vid{opacity:1}\n.n-top__vid iframe,.n-det__vid iframe,.n-tile__vid iframe{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%) scale(1.2);border:0;pointer-events:none}\n.n-top__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,#0b0b0f 0%,rgba(11,11,15,.85) 26%,rgba(11,11,15,0) 62%),linear-gradient(0deg,#0b0b0f 0%,rgba(11,11,15,.55) 30%,rgba(11,11,15,0) 55%)}\n.n-top__info{position:absolute;left:8.75vw;top:6.562vw;width:43.75vw;transition:top .35s ease}\n.n-top__label{font-size:1.016vw;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#e4e4e7;min-height:1.25vw}\n.n-top__label b{color:var(--ln-n,#e11d48)}\n.n-top__title{margin-top:0.938vw;font-size:5vw;line-height:.95;font-weight:800;letter-spacing:-2px;text-transform:uppercase;text-shadow:0 2px 1.406vw rgba(0,0,0,.5);transition:font-size .35s ease}\n.n-top__title.has-logo img{display:block;max-width:34.375vw;max-height:11.719vw;object-fit:contain;object-position:left bottom;filter:drop-shadow(0 0.312vw 1.094vw rgba(0,0,0,.6))}\n.n-top__meta{margin-top:1.25vw;font-size:1.172vw}\n.n-top__rank{margin-top:0.625vw;font-weight:800;font-size:1.172vw}\n.n-top__text{margin-top:0.938vw;font-size:1.328vw;line-height:1.5;color:#e4e4e7;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 0.625vw rgba(0,0,0,.6)}\n.n-top__btns{display:flex;gap:0.938vw;margin-top:1.719vw}\n.n-mute{position:absolute;right:0;top:25.781vw;padding:0.625vw 2.031vw 0.625vw 1.094vw;border-left:3px solid #d4d4d8;background:rgba(39,39,42,.6);font-size:1.094vw;opacity:0;transition:opacity .4s}\n.n-top.is-play .n-mute{opacity:1}\n.n-browse .n-top{height:56%}\n.n-browse .n-top__info{top:3.125vw}\n.n-browse .n-top__title{font-size:3.438vw}\n.n-browse .n-top__title.has-logo img{max-height:7.5vw;max-width:25vw}\n.n-browse .n-top__text{-webkit-line-clamp:2;font-size:1.172vw}\n.n-browse .n-top__btns,.n-browse .n-top__label,.n-browse .n-mute{display:none}\n.n-browse .n-top.is-play .n-top__vid{opacity:0}\n\n.n-btn{height:3.906vw;padding:0 1.875vw;border-radius:0.469vw;background:rgba(113,113,122,.55);color:#fff;font-weight:700;font-size:1.328vw;display:flex;align-items:center;gap:0.781vw;transition:transform .15s ease,background .15s ease}\n.n-btn svg{width:1.562vw;height:1.562vw}\n.n-btn--main{background:#fff;color:#0b0b0f;font-weight:800}\n.n-btn--round{width:3.906vw;padding:0;justify-content:center;border-radius:1.953vw;background:rgba(20,20,24,.5);box-shadow:inset 0 0 0 2px #a1a1aa}\n.n-btn--sm{height:2.969vw;padding:0 1.25vw;font-size:1.094vw;background:#27272a}\n.n-btn.is-f{background:#fff;color:#0b0b0f;transform:scale(1.05);box-shadow:0 0 0 3px rgba(255,255,255,.25)}\n.n-btn--round.is-f{box-shadow:none}\n\n.n-rows{position:absolute;left:0;right:0;top:72%;bottom:0;overflow:hidden;transition:top .35s cubic-bezier(.2,.8,.2,1)}\n.n-browse .n-rows{top:48%}\n.n-scroll{padding:0 0 3.125vw 8.75vw;transition:transform .35s cubic-bezier(.2,.8,.2,1)}\n.n-row{contain:layout;margin-bottom:1.719vw}\n.n-row__title{margin:0 0 0.781vw;font-size:1.484vw;font-weight:700}\n.n-row__clip{overflow:hidden;margin:-0.469vw 0 -2.5vw -0.469vw;padding:0.469vw 0 2.5vw 0.469vw}\n.n-row__track{display:flex;gap:0.781vw;align-items:flex-start;transition:transform .3s cubic-bezier(.2,.8,.2,1);padding:0.312vw 0 0.469vw}\n\n.n-tile{width:17.812vw;flex:none;border-radius:0.469vw;overflow:hidden;background:#18181b;transition:width .28s cubic-bezier(.2,.8,.2,1),box-shadow .28s ease}\n.n-tile__media{position:relative;height:10vw;transition:height .28s cubic-bezier(.2,.8,.2,1);background:#1f1f23}\n.n-tile__media img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.n-tile__vid{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;opacity:0;transition:opacity .45s ease}\n.n-tile.is-play .n-tile__vid{opacity:1}\n.n-tile__name{position:absolute;left:0.781vw;right:3.125vw;bottom:0.781vw;font-weight:800;font-size:1.172vw;line-height:1.1;text-transform:uppercase;text-shadow:0 2px 0.625vw rgba(0,0,0,.8);transition:opacity .45s ease}\n.n-tile.is-play .n-tile__name{opacity:0}\n.n-tile__name.up{bottom:2.4vw}\n.n-tile__info{height:0;overflow:hidden;padding:0 0.938vw;transition:height .28s cubic-bezier(.2,.8,.2,1),padding .28s ease}\n.n-tile__rank{margin-top:0.312vw;font-size:0.938vw;font-weight:800}\n.n-tile.is-f{width:28.125vw;box-shadow:0 0 0 3px #fff,0 1.406vw 3.125vw rgba(0,0,0,.7)}\n.n-tile.is-f .n-tile__media{height:15.781vw}\n.n-tile.is-f .n-tile__info{height:5vw;padding:0.781vw 0.938vw}\n.n-top .n-t10{position:absolute;right:0;top:0;left:auto;width:2.344vw;height:2.812vw;background:var(--ln-n,#e11d48);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;font-weight:800;z-index:2;transition:none}\n.n-t10 span{font-size:0.625vw;letter-spacing:.0.391vw}\n.n-t10 b{font-size:1.172vw}\n.n-strip{position:absolute;left:0;right:0;bottom:0;padding:0.312vw 0.469vw;background:var(--ln-n,#e11d48);font-size:0.859vw;font-weight:800;letter-spacing:.0.312vw;text-align:center;text-transform:uppercase;z-index:2}\n.n-strip--dark{background:rgba(0,0,0,.78)}\n.n-tick{position:absolute;left:0.625vw;top:0.625vw;width:1.719vw;height:1.719vw;border-radius:0.859vw;background:rgba(0,0,0,.7);font-size:1.016vw;font-weight:800;display:flex;align-items:center;justify-content:center;z-index:2}\n.n-prog{position:absolute;left:0;right:0;bottom:0;height:0.312vw;background:rgba(255,255,255,.25);z-index:2}\n.n-prog i{display:block;height:0.312vw;background:var(--ln-n,#e11d48)}\n\n.n-rank{display:flex;align-items:flex-end;flex:none;width:17.031vw}\n.n-rank__num{font-size:10.312vw;line-height:.78;font-weight:800;letter-spacing:-0.781vw;color:#0b0b0f;-webkit-text-stroke:3px #52525b;width:7.5vw;text-align:right;transition:-webkit-text-stroke-color .2s}\n.n-rank__img{width:8.594vw;height:12.5vw;border-radius:0.391vw;overflow:hidden;background:#1f1f23;transition:transform .2s ease,box-shadow .2s ease}\n.n-rank__img img{width:100%;height:100%;object-fit:cover}\n.n-rank.is-f .n-rank__img{transform:scale(1.06);box-shadow:0 0 0 3px #fff}\n.n-rank.is-f .n-rank__num{-webkit-text-stroke-color:#fff}\n\n.n-genre .n-top{height:56%}\n.n-genre .n-top__info{top:9.219vw}\n.n-ghead{position:absolute;left:8.75vw;top:2.344vw;right:3.125vw;z-index:2;display:flex;align-items:center;gap:1.719vw}\n.n-ghead h1{margin:0;font-size:2.344vw;font-weight:800;letter-spacing:-.0.391vw;white-space:nowrap}\n.n-chips{display:flex;gap:0.625vw;flex-wrap:nowrap;overflow:hidden}\n.n-chip{padding:0.625vw 1.25vw;border-radius:1.562vw;background:#27272a;font-size:1.094vw;font-weight:600;white-space:nowrap;transition:transform .15s}\n.n-chip.is-on{background:#52525b}\n.n-chip.is-f{background:#fff;color:#0b0b0f;font-weight:800;transform:scale(1.05)}\n\n.n-page .n-rows{top:7.5vw}\n.n-grid{display:flex;flex-wrap:wrap;gap:1.094vw;padding-right:3.125vw;margin-bottom:1.875vw}\n.n-grid .n-row__title{width:100%}\n.n-grid .n-tile{width:13.594vw}\n.n-grid .n-tile .n-tile__media{height:7.656vw}\n.n-grid .n-tile.is-f{width:13.594vw}\n.n-grid .n-tile.is-f .n-tile__media{height:7.656vw}\n.n-grid .n-tile.is-f .n-tile__info{height:4.531vw}\n.n-empty{color:#a1a1aa;font-size:1.25vw;padding:3.125vw 0}\n\n.n-news{display:flex;gap:1.719vw;align-items:stretch;margin-bottom:1.406vw;padding-right:4.688vw}\n.n-news__date{width:5.469vw;flex:none;text-align:center;padding-top:0.312vw}\n.n-news__date span{display:block;font-size:1.094vw;font-weight:700;color:#a1a1aa;text-transform:uppercase}\n.n-news__date b{font-size:3.125vw;font-weight:800;line-height:1}\n.n-news__num{width:5.469vw;flex:none;font-size:6.25vw;font-weight:800;line-height:.9;color:#0b0b0f;-webkit-text-stroke:2px #71717a;text-align:center}\n.n-news__img{width:23.594vw;height:13.281vw;flex:none;border-radius:0.625vw;overflow:hidden;position:relative;background:#1f1f23;transition:transform .15s}\n.n-news__img img{width:100%;height:100%;object-fit:cover}\n.n-news__img.is-f{box-shadow:0 0 0 3px #fff;transform:scale(1.03)}\n.n-news__txt{flex:1;min-width:0;padding-top:0.312vw}\n.n-news__when{font-size:1.094vw;font-weight:700;color:#fb7185;min-height:1.406vw}\n.n-news__title{font-size:1.719vw;font-weight:800;margin:0.312vw 0 0.469vw}\n.n-news__txt p{margin:0.625vw 0 0;font-size:1.094vw;line-height:1.5;color:#d4d4d8;max-width:43.75vw;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.n-news__btns{display:flex;gap:0.781vw;margin-top:0.781vw}\n\n.n-search .n-rows{top:0}\n.n-sw{position:absolute;left:8.75vw;right:0;top:0;bottom:0;display:flex}\n.n-kb{width:30.469vw;flex:none;padding-top:3.125vw}\n.n-kb__label{font-size:1.016vw;color:#a1a1aa;font-weight:600}\n.n-kb__input{margin-top:0.625vw;height:4.062vw;padding:0 1.25vw;border-radius:0.469vw;border:2px solid #fff;background:#18181b;font-size:1.562vw;font-weight:700;display:flex;align-items:center;white-space:nowrap;overflow:hidden}\n.n-kb__input.is-empty{border-color:#52525b}\n.n-kb__keys{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0.469vw;margin-top:1.094vw}\n.n-kb__fn{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.469vw;margin-top:0.469vw}\n.n-key{height:3.125vw;border-radius:0.312vw;background:#27272a;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1.25vw}\n.n-key--wide{font-size:1.016vw}\n.n-key.is-f{background:#fff;color:#0b0b0f}\n.n-sres{position:relative;flex:1;min-width:0;margin-left:3.125vw}\n.n-sres .n-rows{top:3.125vw}\n.n-sres .n-scroll{padding-left:0}\n.n-grid--3 .n-tile{width:calc(33.3% - 1.094vw)}\n.n-grid--3 .n-tile.is-f{width:calc(33.3% - 1.094vw)}\n.n-people__list{display:flex;gap:1.406vw;flex-wrap:wrap}\n.n-person{width:7.031vw;text-align:center;font-size:0.938vw;color:#a1a1aa}\n.n-person img{width:5.625vw;height:5.625vw;border-radius:2.812vw;object-fit:cover;display:block;margin:0 auto 0.469vw;background:#27272a}\n.n-person.is-f img{box-shadow:0 0 0 3px #fff}\n.n-person.is-f{color:#fff}\n\n.n-over{position:absolute;left:0;top:0;right:0;bottom:0;z-index:8;background:rgba(0,0,0,.75);opacity:0;pointer-events:none;transition:opacity .25s ease}\n.n-over.on{opacity:1}\n.n-det{position:absolute;left:10.938vw;right:10.938vw;top:0;bottom:0;background:#141418;box-shadow:0 0 4.688vw rgba(0,0,0,.8);transform:translateY(1.25vw);transition:transform .3s cubic-bezier(.2,.8,.2,1)}\n.n-over.on .n-det{transform:none}\n.n-det__rows{top:0}\n.n-det .n-scroll{padding:0 0 3.125vw 0}\n.n-det__top{position:relative;height:25.781vw;margin:0}\n.n-det__media,.n-det__media img{position:absolute;left:0;top:0;width:100%;height:100%}\n.n-det__media img{object-fit:cover}\n.n-det__vid{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;opacity:0;transition:opacity .6s ease}\n.n-det__top.is-play .n-det__vid{opacity:1}\n.n-det__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(0deg,#141418 0%,rgba(20,20,24,0) 60%)}\n.n-det__head{position:absolute;left:3.438vw;bottom:2.188vw;right:3.438vw}\n.n-det__title{font-weight:800;font-size:4.062vw;line-height:.95;letter-spacing:-2px;text-transform:uppercase;text-shadow:0 2px 1.094vw rgba(0,0,0,.6)}\n.n-det__title.has-logo img{display:block;max-width:31.25vw;max-height:9.375vw;object-fit:contain;object-position:left bottom}\n.n-det__btns{display:flex;gap:0.938vw;margin-top:1.406vw}\n.n-det__body{display:flex;gap:2.812vw;padding:0.625vw 3.438vw 0}\n.n-det__left{flex:1.6;min-width:0}\n.n-det__rank{margin-top:0.469vw;font-weight:800;font-size:1.094vw}\n.n-det__text{margin:0.781vw 0 0;font-size:1.172vw;line-height:1.55;color:#e4e4e7}\n.n-det__right{flex:1;min-width:0;font-size:1.016vw;line-height:1.6;color:#e4e4e7}\n.n-det__right i{font-style:normal;color:#71717a}\n.n-det__more{padding:1.406vw 3.438vw 0}\n.n-det .n-row{margin-top:0.781vw}\n.n-eps__head{display:flex;align-items:center;justify-content:space-between;gap:1.25vw;margin-bottom:0.469vw}\n.n-eps__head .n-row__title{margin:0}\n.n-ep{display:flex;gap:1.25vw;align-items:center;padding:0.938vw 1.094vw;margin-top:0.625vw;border-radius:0.469vw;transition:background .15s}\n.n-ep.is-f{background:#27272a}\n.n-ep__n{width:1.719vw;font-size:1.562vw;color:#a1a1aa;font-weight:700;flex:none}\n.n-ep__img{width:10.156vw;height:5.703vw;flex:none;border-radius:0.312vw;overflow:hidden;background:#27272a}\n.n-ep__img img{width:100%;height:100%;object-fit:cover}\n.n-ep__txt{flex:1;min-width:0}\n.n-ep__row{display:flex;justify-content:space-between;gap:0.938vw;font-size:1.172vw}\n.n-ep__row span{color:#a1a1aa;white-space:nowrap}\n.n-ep__txt p{margin:0.312vw 0 0;font-size:1.016vw;color:#a1a1aa;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n\n.n-saver{position:absolute;left:0;top:0;right:0;bottom:0;z-index:20;background:#000;opacity:0;pointer-events:none;transition:opacity .8s ease}\n.n-saver.on{opacity:1}\n.n-saver__img{position:absolute;left:-3%;top:-3%;width:106%;height:106%;background-size:cover;background-position:center;transition:background-image 1s ease}\n.n-saver__img.drift{animation:nDrift 30s linear forwards}\n@keyframes nDrift{from{transform:scale(1) translate(0,0)}to{transform:scale(1.06) translate(-1.5%,-1%)}}\n.n-saver__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(0deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,0) 45%),linear-gradient(90deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 40%)}\n.n-saver__clock{position:absolute;right:4.688vw;top:3.438vw;text-align:right}\n.n-saver__time{font-size:5vw;font-weight:300;line-height:1;letter-spacing:-2px}\n.n-saver__date{font-size:1.25vw;color:#d4d4d8;margin-top:0.469vw;text-transform:capitalize}\n.n-saver__info{position:absolute;left:4.688vw;bottom:4.219vw;width:48.438vw}\n.n-saver__label{font-size:1.016vw;font-weight:800;letter-spacing:2px;color:#fb7185;text-transform:uppercase}\n.n-saver__title{font-size:4.375vw;line-height:.95;font-weight:800;letter-spacing:-2px;text-transform:uppercase;margin:0.781vw 0 1.094vw}\n\n@media (prefers-reduced-motion:reduce){.n-app *{transition:none!important;animation:none!important}}\n\nbody.ln-n .player-panel__position{background:var(--ln-n,#e11d48)!important}\nbody.ln-n .player-panel__position>div{background:var(--ln-n,#e11d48)!important;box-shadow:0 0 0 .3em rgba(225,29,72,.35)}\nbody.ln-n .player-panel__peding{background:rgba(255,255,255,.35)!important}\nbody.ln-n .player-panel .button.focus,body.ln-n .player-panel__playpause.focus{background:#fff!important;color:#000!important;border-radius:50%}\nbody.ln-n .player-info__name,body.ln-n .player-info{font-family:Manrope,Roboto,sans-serif}\n";

    /* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 LAMPA N APP (own screens) \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */

    var NAPP = {
        el: null, body: null, rail: null, view: null, over: null,
        screen: '', focusEl: null, railOpen: false, visible: false, idleTimer: null,
        heroTimer: null, heroFrame: null, heroId: '', tileTimer: null, tileFrame: null, tileId: '', tileEl: null,
        cache: {}, saverOn: false
    };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    function tmdb(path, cb) {
        var lang = LANG.code();
        var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
        var full = path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + key + (path.indexOf('language=') >= 0 ? '' : '&language=' + lang);
        var ck = full;
        if (NAPP.cache[ck] && Date.now() - NAPP.cache[ck].t < 20 * 60000) return cb(NAPP.cache[ck].d);
        var direct = 'https://api.themoviedb.org/3/' + full;
        var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(full) : direct;
        function ok(j) { NAPP.cache[ck] = { t: Date.now(), d: j }; cb(j); }
        getJSON(relay, function (j) {
            if (j && (j.results || j.id || j.episodes || j.cast)) ok(j);
            else if (relay !== direct) getJSON(direct, ok, function () { cb(null); });
            else cb(null);
        }, function () { if (relay !== direct) getJSON(direct, ok, function () { cb(null); }); else cb(null); });
    }

    function backdrop(d, size) { return d && d.backdrop_path ? imgUrl(size || 'w780', d.backdrop_path) : (d && d.poster_path ? imgUrl('w500', d.poster_path) : ''); }
    function poster(d) { return d && d.poster_path ? imgUrl('w342', d.poster_path) : ''; }
    function titleOf(d) { return (d && (d.title || d.name)) || ''; }
    function yearOf(d) { return ((d && (d.release_date || d.first_air_date)) || '').slice(0, 4); }
    function voteHtml(d) {
        var v = parseFloat(d && d.vote_average);
        if (!(v > 0)) return '';
        return '<b style="color:' + (v >= 7 ? '#4ade80' : v >= 5.5 ? '#facc15' : '#f87171') + '">' + v.toFixed(1) + '</b>';
    }
    function metaHtml(d) {
        var p = [voteHtml(d), esc(yearOf(d)), esc(isTv(d) ? L('\u0421\u0435\u0440\u0438\u0430\u043b', 'Series') : L('\u0424\u0438\u043b\u044c\u043c', 'Film')), esc(genreText(d))];
        return p.filter(function (x) { return x; }).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    }

    /* \u2500\u2500 open the real Lampa card (MODS's lives there) \u2500\u2500 */
    function openFull(d) {
        if (!d) return;
        closeDetails(true);
        Lampa.Activity.push({ url: '', component: 'full', id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d, source: 'tmdb' });
    }

    function inList(d) {
        try { var s = Lampa.Favorite.check(d); return !!(s && s.book); } catch (e) { return false; }
    }
    function toggleList(d) {
        try { Lampa.Favorite.toggle('book', d); } catch (e) { try { if (inList(d)) Lampa.Favorite.remove('book', d); else Lampa.Favorite.add('book', d); } catch (e2) {} }
    }
    function listCards(type) {
        try { return (Lampa.Favorite.get({ type: type }) || []).slice(0, 60); } catch (e) { return []; }
    }

    /* \u2500\u2500 focus: generic spatial navigation over .n-f elements \u2500\u2500 */

    function focusables() {
        var root = NAPP.over && NAPP.over.classList.contains('on') ? NAPP.over : (NAPP.railOpen ? NAPP.rail : NAPP.el);
        var list = root.querySelectorAll('.n-f');
        var out = [];
        for (var i = 0; i < list.length; i++) {
            var e = list[i];
            if (e.offsetParent === null) continue;
            if (!NAPP.railOpen && NAPP.rail.contains(e) && root === NAPP.el) continue;
            out.push(e);
        }
        return out;
    }

    function setFocus(e, quiet) {
        if (!e) return;
        if (NAPP.focusEl && NAPP.focusEl !== e) {
            NAPP.focusEl.classList.remove('is-f');
            $(NAPP.focusEl).trigger('n:blur');
        }
        var prev = NAPP.focusEl !== e ? NAPP.focusEl : null;
        NAPP.focusEl = e;
        e.classList.add('is-f');
        bringIntoView(e, prev);
        if (!quiet) $(e).trigger('n:focus');
    }

    // size an element will have once its focus transition ends (old focus is still shrinking)
    function restSize(el, prev, dim) {
        if (!prev || el !== prev) return dim === 'w' ? el.offsetWidth : el.offsetHeight;
        var p = el.parentNode, kids = p ? p.children : [];
        for (var i = 0; i < kids.length; i++) {
            var o = kids[i];
            if (o !== el && !o.classList.contains('is-f') && o.className.split(' ')[0] === el.className.split(' ')[0]) return dim === 'w' ? o.offsetWidth : o.offsetHeight;
        }
        return dim === 'w' ? el.offsetWidth : el.offsetHeight;
    }

    function bringIntoView(e, prev) {
        // horizontal rows
        var row = e.closest('.n-row__track');
        if (row) {
            var items = row.children, idx = 0;
            for (var i = 0; i < items.length; i++) if (items[i] === e || items[i].contains(e)) idx = i;
            var x = 0;
            for (var k = 0; k < idx; k++) x += restSize(items[k], prev, 'w') + parseFloat(getComputedStyle(row).columnGap || getComputedStyle(row).gap || 0);
            row.style.transform = 'translateX(' + (-Math.max(0, x)) + 'px)';
        }
        // vertical page
        var page = e.closest('.n-scroll');
        if (page) {
            var sec = e.closest('.n-sec') || e;
            var top = sec.offsetTop;
            if (prev && prev.parentNode && page.contains(prev)) {
                var ps = prev.closest('.n-sec');
                if (ps && ps !== sec && ps.offsetTop < sec.offsetTop) top -= Math.max(0, prev.offsetHeight - restSize(prev, prev, 'h'));
            }
            var keep = parseFloat(page.getAttribute('data-keep') || '0');
            if (page.closest('.n-det')) {
                var viewH = page.parentNode.clientHeight || window.innerHeight;
                var need = top + sec.offsetHeight + 40 - viewH;
                if (e.closest('.n-det__top')) need = 0;
                page.style.transform = 'translateY(' + (-Math.max(0, need)) + 'px)';
                // the focused tile is still growing: measure again once it has
                if (prev !== 'again') setTimeout(function () { if (NAPP.focusEl === e) bringIntoView(e, 'again'); }, 320);
                return;
            }
            page.style.transform = 'translateY(' + (-Math.max(0, top - keep)) + 'px)';
        }
    }

    function move(dir) {
        var cur = NAPP.focusEl;
        var list = focusables();
        if (!cur || list.indexOf(cur) < 0) { setFocus(list[0]); return true; }
        var a = cur.getBoundingClientRect();
        var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        var best = null, bestScore = Infinity;
        list.forEach(function (e) {
            if (e === cur) return;
            var b = e.getBoundingClientRect();
            var bx = b.left + b.width / 2, by = b.top + b.height / 2;
            var dx = bx - ax, dy = by - ay, main, side;
            if (dir === 'right') { if (b.left < a.right - 2 && dx <= 2) return; main = dx; side = Math.abs(dy); }
            if (dir === 'left') { if (b.right > a.left + 2 && dx >= -2) return; main = -dx; side = Math.abs(dy); }
            if (dir === 'down') { if (b.top < a.bottom - 2 && dy <= 2) return; main = dy; side = Math.abs(dx); }
            if (dir === 'up') { if (b.bottom > a.top + 2 && dy >= -2) return; main = -dy; side = Math.abs(dx); }
            if (main <= 0) return;
            // stay in the same row when moving sideways
            if ((dir === 'left' || dir === 'right') && side > Math.max(a.height, b.height) * 0.8) return;
            var score = main + side * (dir === 'up' || dir === 'down' ? 0.35 : 2.5);
            if (score < bestScore) { bestScore = score; best = e; }
        });
        if (best) { setFocus(best); return true; }
        return false;
    }

    function key(dir) {
        wakeSaver();
        if (NAPP.saverOn) return;
        if (dir === 'enter') { if (NAPP.focusEl) $(NAPP.focusEl).trigger('n:enter'); return; }
        if (dir === 'back') return back();
        if (NAPP.railOpen) {
            if (dir === 'right') return closeRail();
            move(dir);
            return;
        }
        if (!move(dir) && dir === 'left' && !(NAPP.over && NAPP.over.classList.contains('on'))) openRail();
    }

    function back() {
        if (NAPP.over && NAPP.over.classList.contains('on')) return closeDetails();
        if (NAPP.railOpen) return closeRail();
        if (NAPP.screen !== 'home') return go('home');
        openRail();
    }

    /* \u2500\u2500 rail menu \u2500\u2500 */

    var RAIL = [
        ['search', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16l-4-4', '\u041f\u043e\u0438\u0441\u043a', 'Search'],
        ['home', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', '\u0413\u043b\u0430\u0432\u043d\u0430\u044f', 'Home'],
        ['series', 'M3 7h18v12H3zM8 3l4 4 4-4', '\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series'],
        ['movies', 'M3 5h18v14H3zM3 9h18M8 5v4M16 5v4', '\u0424\u0438\u043b\u044c\u043c\u044b', 'Movies'],
        ['new', 'M12 2c1 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-6 1-8z', '\u041d\u043e\u0432\u043e\u0435 \u0438 \u043f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', 'New & popular'],
        ['mylist', 'M12 5v14M5 12h14', '\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list'],
        ['settings', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 2h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z', '\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438', 'Settings'],
        ['classic', 'M4 12h16M4 12l6-6M4 12l6 6', '\u041a\u043b\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043a\u0430\u044f Lampa', 'Classic Lampa']
    ];

    function buildRail() {
        var r = document.createElement('nav');
        r.className = 'n-rail';
        var html = '<div class="n-rail__logo">N</div><div class="n-rail__list">';
        RAIL.forEach(function (x) {
            html += '<div class="n-rail__item n-f" data-go="' + x[0] + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + x[1] + '"/></svg><span>' + esc(L(x[2], x[3])) + '</span></div>';
        });
        html += '</div>';
        r.innerHTML = html;
        $(r).find('.n-rail__item').each(function () {
            var it = this;
            $(it).on('n:enter', function () {
                var g = it.getAttribute('data-go');
                closeRail(true);
                if (g === 'settings') { try { Lampa.Controller.toggle('settings'); } catch (e) {} return; }
                if (g === 'classic') { leaveApp(); return; }
                go(g);
            });
        });
        return r;
    }

    function markRail() {
        $(NAPP.rail).find('.n-rail__item').each(function () {
            this.classList.toggle('is-cur', this.getAttribute('data-go') === NAPP.screen);
        });
    }

    function openRail() {
        NAPP.railOpen = true;
        NAPP.el.classList.add('n-rail-open');
        NAPP.lastContent = NAPP.focusEl;
        var cur = NAPP.rail.querySelector('.n-rail__item.is-cur') || NAPP.rail.querySelector('.n-rail__item');
        setFocus(cur);
        stopTile();
    }

    function closeRail(keepFocus) {
        NAPP.railOpen = false;
        NAPP.el.classList.remove('n-rail-open');
        if (!keepFocus && NAPP.lastContent && NAPP.el.contains(NAPP.lastContent)) setFocus(NAPP.lastContent);
    }

    /* \u2500\u2500 trailers inside hero and tiles \u2500\u2500 */

    function trailerFor(d, cb) {
        var obj = { id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d };
        withLangTrailers(null, obj, function (all) { unreel(pickTrailer(all), cb); });
    }

    function playIn(holder, video, owner, onPlay) {
        var id = 'lnn_' + Math.random().toString(36).slice(2);
        var f = YT.make(video.key, id, { muted: true });
        if (f.getAttribute('data-direct') !== '1') f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
        holder.appendChild(f);
        var rec = { id: id, frame: f, onPlay: onPlay, owner: owner, holder: holder, video: video };
        NAPP.players[id] = rec;
        if (f.getAttribute('data-direct') === '1') {
            setTimeout(function () {
                if (NAPP.players[id] === rec && !rec.frame.getAttribute('data-heard') && YT.giveUp('preview no answer')) toBridge(rec);
            }, 6000);
        }
        return rec;
    }

    function toBridge(rec) {
        if (!rec.holder || !rec.holder.parentNode) return;
        var old = rec.frame;
        var f = YT.make(rec.video.key, rec.id, { muted: true });
        f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
        rec.holder.appendChild(f);
        rec.frame = f;
        if (old && old.parentNode) old.parentNode.removeChild(old);
    }

    NAPP.players = {};

    function stopPlayer(p, wrap) {
        if (!p) return;
        clearTimeout(p.frameWait);
        if (wrap) wrap.classList.remove('is-play');
        var f = p.frame, id = p.id;
        delete NAPP.players[id];
        setTimeout(function () { YT.send(f, id, 'destroy'); if (f.parentNode) f.parentNode.removeChild(f); }, 300);
    }

    function onPlayerMsg(msg) {
        var p = NAPP.players[msg.bridgeId];
        if (!p) return false;
        if (msg.type === 'ready') { YT.send(p.frame, msg.bridgeId, 'setVolume', { volume: 0 }); YT.send(p.frame, msg.bridgeId, 'play'); }
        if (msg.type === 'time' && p.waitFrame && p.waitingFrame) {
            var ct = Number(msg.data && msg.data.currentTime), prev = p.lastTime;
            if (isFinite(ct)) {
                p.lastTime = ct;
                if (prev !== null && prev !== undefined && ct > prev + 0.04) {
                    p.waitingFrame = false;
                    clearTimeout(p.frameWait);
                    if (p.onPlay) p.onPlay(true);
                }
            }
        }
        if (msg.type === 'stateChange' && msg.data) {
            if (msg.data.state === 1 && p.onPlay) {
                if (p.waitFrame) {
                    p.waitingFrame = true; p.lastTime = null;
                    clearTimeout(p.frameWait);
                    p.frameWait = setTimeout(function () {
                        if (!p.waitingFrame || NAPP.players[p.id] !== p) return;
                        if (p.onPlay) p.onPlay(false);
                        stopPlayer(p, p.owner);
                    }, 2200);
                }
                else p.onPlay(true);
            }
            if (msg.data.state === 0 && p.onPlay) {
                clearTimeout(p.frameWait);
                p.waitingFrame = false;
                p.onPlay(false);
                if (p.loop === false) stopPlayer(p, p.owner);
            }
        }
        if (msg.type === 'error') {
            var code = msg.data ? msg.data.error : '';
            if (p.frame.getAttribute('data-direct') === '1' && (code == 152 || code == 153 || code == 2 || code == 5) && YT.giveUp('preview error ' + code)) { toBridge(p); return true; }
            if (p.onPlay) p.onPlay(false);
        }
        return true;
    }

    function stopTile() {
        clearTimeout(NAPP.tileTimer);
        if (NAPP.tilePlayer) { stopPlayer(NAPP.tilePlayer, NAPP.tileEl); NAPP.tilePlayer = null; }
        NAPP.tileEl = null;
    }

    function startTile(el, d) {
        stopTile();
        if (!bool(field('ln_expand_trailer'))) return;
        NAPP.tileEl = el;
        NAPP.tileTimer = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            trailerFor(d, function (v) {
                if (!v || NAPP.focusEl !== el) return;
                var holder = el.querySelector('.n-tile__vid');
                if (!holder) return;
                NAPP.tilePlayer = playIn(holder, v, el, function (on) { el.classList.toggle('is-play', on); });
            });
        }, 1200);
    }

    /* \u2500\u2500 tiles and rows \u2500\u2500 */

    function tileHtml(d, opt) {
        opt = opt || {};
        var top = TOP.info(d);
        var rel = cardRelease(d);
        var badge = '';
        if (rel && rel > Date.now()) badge = '<div class="n-strip n-strip--dark">' + esc(L('\u0421\u043a\u043e\u0440\u043e', 'Coming')) + '</div>';
        else if (rel && Date.now() - rel < 14 * 86400000) badge = '<div class="n-strip">' + esc(L('\u041d\u0435\u0434\u0430\u0432\u043d\u043e \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e', 'Recently added')) + '</div>';
        var html = '<div class="n-tile__media"><img loading="lazy" src="' + esc(backdrop(d, 'w500')) + '" alt="">' +
            '<div class="n-tile__vid"></div><div class="n-tile__name' + (badge ? ' up' : '') + '">' + esc(titleOf(d)) + '</div>' +
            (top ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') + badge +
            (inList(d) ? '<div class="n-tick">\u2713</div>' : '') +
            (opt.progress ? '<div class="n-prog"><i style="width:' + opt.progress + '%"></i></div>' : '') +
            '</div><div class="n-tile__info"><div class="n-meta">' + metaHtml(d) + '</div>' +
            (TOP.label(d) ? '<div class="n-tile__rank">' + esc(TOP.label(d)) + '</div>' : '') + '</div>';
        return html;
    }

    function makeTile(d, opt) {
        var el = document.createElement('div');
        el.className = 'n-tile n-f';
        el.innerHTML = tileHtml(d, opt);
        el.n_data = d;
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function makePoster(d, rank) {
        var el = document.createElement('div');
        el.className = 'n-rank n-f';
        el.innerHTML = '<span class="n-rank__num">' + rank + '</span><div class="n-rank__img"><img loading="lazy" src="' + esc(poster(d)) + '" alt=""></div>';
        el.n_data = d;
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function onTileFocus(el, d) {
        if (NAPP.screen === 'home' || NAPP.screen === 'movies' || NAPP.screen === 'series') showTop(d);
        if (el.classList.contains('n-tile')) startTile(el, d);
    }

    function makeRow(title, items, opt) {
        opt = opt || {};
        var sec = document.createElement('section');
        sec.className = 'n-sec n-row' + (opt.cls ? ' ' + opt.cls : '');
        sec.innerHTML = '<h2 class="n-row__title">' + esc(title) + '</h2><div class="n-row__clip"><div class="n-row__track"></div></div>';
        var track = sec.querySelector('.n-row__track');
        items.forEach(function (d, i) {
            if (!d) return;
            track.appendChild(opt.rank ? makePoster(d, i + 1) : makeTile(d, opt.progress ? { progress: opt.progress(d) } : null));
        });
        return sec;
    }

    // a row whose items load later
    function lazyRow(parent, title, path, opt) {
        opt = opt || {};
        var holder = document.createElement('div');
        parent.appendChild(holder);
        tmdb(path, function (j) {
            var res = ((j && j.results) || []).filter(function (r) { return r && (r.backdrop_path || r.poster_path) && r.media_type !== 'person'; });
            if (opt.tv) res.forEach(function (r) { if (!r.name && r.title) r.name = r.title; });
            res = res.slice(0, opt.rank ? 10 : 20);
            if (!res.length) { holder.parentNode && holder.parentNode.removeChild(holder); return; }
            var row = makeRow(title, res, opt);
            holder.parentNode.replaceChild(row, holder);
            if (opt.after) opt.after(res);
        });
    }

    /* \u2500\u2500 the top area (hero / selected title) \u2500\u2500 */

    function buildTop() {
        var t = document.createElement('div');
        t.className = 'n-top';
        t.innerHTML = '<div class="n-top__bg"><img class="a" alt=""><img class="b" alt=""></div><div class="n-top__vid"></div><div class="n-top__shade"></div>' +
            '<div class="n-top__info"><div class="n-top__label"></div><div class="n-top__title"></div><div class="n-meta n-top__meta"></div>' +
            '<div class="n-top__rank"></div><div class="n-top__text"></div><div class="n-top__btns"></div></div>' +
            '<div class="n-mute">' + esc(L('\u0411\u0435\u0437 \u0437\u0432\u0443\u043a\u0430', 'Muted')) + '</div>';
        return t;
    }

    function setBg(top, url) {
        if (!url) return;
        var bg = top.querySelector('.n-top__bg');
        var a = bg.querySelector('img.a'), b = bg.querySelector('img.b');
        var show = bg.classList.contains('to-b') ? a : b;
        if (show.getAttribute('src') === url) return;
        show.onload = function () {
            afterImageDecode(show, function () {
                if (show.getAttribute('src') === url) bg.classList.toggle('to-b');
            });
        };
        show.src = url;
    }

    function fillTop(top, d, hero) {
        top.n_data = d;
        setBg(top, backdrop(d, 'w1280'));
        var title = top.querySelector('.n-top__title');
        title.textContent = titleOf(d);
        title.classList.remove('has-logo');
        top.querySelector('.n-top__meta').innerHTML = metaHtml(d);
        top.querySelector('.n-top__rank').textContent = TOP.label(d);
        top.querySelector('.n-top__text').textContent = d.overview || '';
        top.querySelector('.n-top__label').innerHTML = hero ? '<b>N</b> ' + esc(isTv(d) ? L('\u0421\u0435\u0440\u0438\u0430\u043b \u043d\u0435\u0434\u0435\u043b\u0438', 'Series of the week') : L('\u0424\u0438\u043b\u044c\u043c \u043d\u0435\u0434\u0435\u043b\u0438', 'Film of the week')) : '';
        // logo artwork when TMDB has one
        if (bool(field('ln_logo'))) {
            var want = d;
            tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/images?include_image_language=' + wantedLang() + ',en,null&language=', function (j) {
                if (top.n_data !== want || !j || !j.logos || !j.logos.length) return;
                var lang = wantedLang(), best = null, score = -1;
                j.logos.forEach(function (l) {
                    var s = l.iso_639_1 === lang ? 3 : l.iso_639_1 === 'en' ? 2 : l.iso_639_1 == null ? 1 : 0;
                    if (s > score) { score = s; best = l; }
                });
                if (!best || score <= 0) return;
                var img = new Image();
                img.onload = function () { if (top.n_data !== want) return; title.innerHTML = ''; title.appendChild(img); title.classList.add('has-logo'); };
                img.alt = titleOf(d);
                img.src = imgUrl('w500', best.file_path);
            });
        }
    }

    function showTop(d) {
        var top = NAPP.view && NAPP.view.querySelector('.n-top');
        if (!top || top.n_data === d) return;
        stopHero();
        NAPP.view.classList.add('n-browse');
        clearTimeout(NAPP.topTimer);
        NAPP.topTimer = setTimeout(function () { fillTop(top, d, false); }, 120);
    }

    function stopHero() {
        clearTimeout(NAPP.heroTimer);
        var top = NAPP.view && NAPP.view.querySelector('.n-top');
        if (NAPP.heroPlayer) { stopPlayer(NAPP.heroPlayer, top); NAPP.heroPlayer = null; }
    }

    function startHero(d) {
        stopHero();
        if (!bool(field('ln_bg_trailer'))) return;
        var top = NAPP.view.querySelector('.n-top');
        NAPP.heroTimer = setTimeout(function () {
            trailerFor(d, function (v) {
                if (!v || NAPP.view.classList.contains('n-browse')) return;
                NAPP.heroPlayer = playIn(top.querySelector('.n-top__vid'), v, top, function (on) { top.classList.toggle('is-play', on); });
            });
        }, 2500);
    }

    function heroButtons(top, d) {
        var box = top.querySelector('.n-top__btns');
        box.innerHTML = '';
        var play = $('<div class="n-btn n-btn--main n-f"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>' + esc(L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play')) + '</div>');
        var more = $('<div class="n-btn n-f"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>' + esc(L('\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u0435\u0435', 'More info')) + '</div>');
        play.on('n:enter', function () { openFull(d); });
        more.on('n:enter', function () { openDetails(d); });
        var heroFocus = function () {
            if (NAPP.view.classList.contains('n-browse')) {
                NAPP.view.classList.remove('n-browse');
                fillTop(top, d, true);
                startHero(d);
            }
        };
        play.on('n:focus', heroFocus);
        more.on('n:focus', heroFocus);
        box.appendChild(play[0]);
        box.appendChild(more[0]);
    }

    /* \u2500\u2500 screens \u2500\u2500 */

    function clearView() {
        stopTile(); stopHero();
        NAPP.view.innerHTML = '';
        NAPP.view.className = 'n-view';
        NAPP.focusEl = null;
    }

    function go(screen) {
        NAPP.screen = screen;
        markRail();
        clearView();
        var f = SCREENS[screen] || SCREENS.home;
        safe('screen ' + screen, f)();
        setTimeout(function () {
            if (!NAPP.focusEl) {
                var first = NAPP.view.querySelector('.n-f');
                if (first) setFocus(first, true);
            }
        }, 60);
    }

    var SCREENS = {};

    SCREENS.home = function () {
        var top = buildTop();
        NAPP.view.appendChild(top);
        var scroll = document.createElement('div');
        scroll.className = 'n-scroll';
        scroll.setAttribute('data-keep', '0');
        var clip = document.createElement('div');
        clip.className = 'n-rows';
        clip.appendChild(scroll);
        NAPP.view.appendChild(clip);

        tmdb('trending/all/day', function (j) {
            var list = ((j && j.results) || []).filter(function (r) { return r.backdrop_path && (r.media_type === 'movie' || r.media_type === 'tv'); });
            var d = list[Math.floor(Math.random() * Math.min(3, list.length))];
            if (!d) return;
            fillTop(top, d, true);
            heroButtons(top, d);
            setFocus(top.querySelector('.n-btn'), true);
            startHero(d);
        });

        var hist = listCards('history');
        if (hist.length) scroll.appendChild(makeRow(L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440', 'Continue watching'), hist.slice(0, 20)));
        lazyRow(scroll, L('\u0422\u043e\u043f-10 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'Top 10 today'), 'trending/all/day', { rank: true, cls: 'n-row--rank' });
        lazyRow(scroll, L('\u0412 \u0442\u0440\u0435\u043d\u0434\u0435', 'Trending now'), 'trending/all/week');
        lazyRow(scroll, L('\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', 'Best of the month'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=40&primary_release_date.gte=' + isoDay(-30) + '&primary_release_date.lte=' + isoDay(0));
        lazyRow(scroll, L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Popular series'), 'tv/popular', { tv: true });
        MOODS.forEach(function (m) { lazyRow(scroll, L(m.ru, m.en), 'discover/movie?sort_by=popularity.desc&' + m.q); });
        var my = listCards('book');
        if (my.length) scroll.appendChild(makeRow(L('\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list'), my.slice(0, 20)));
    };

    function genreScreen(kind) {
        var tv = kind === 'series';
        var top = buildTop();
        NAPP.view.appendChild(top);
        NAPP.view.classList.add('n-browse', 'n-genre');
        var head = document.createElement('div');
        head.className = 'n-ghead';
        head.innerHTML = '<h1>' + esc(tv ? L('\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series') : L('\u0424\u0438\u043b\u044c\u043c\u044b', 'Movies')) + '</h1><div class="n-chips"></div>';
        NAPP.view.appendChild(head);
        var clip = document.createElement('div');
        clip.className = 'n-rows';
        var scroll = document.createElement('div');
        scroll.className = 'n-scroll';
        clip.appendChild(scroll);
        NAPP.view.appendChild(clip);

        var gl = [];
        Object.keys(GENRE_NAMES).forEach(function (id) {
            id = parseInt(id, 10);
            var movieOnly = [28, 12, 14, 36, 27, 10402, 878, 53, 10752, 10749].indexOf(id) >= 0;
            var tvOnly = [10759, 10765, 10762, 10763, 10764, 10766, 10767, 10768].indexOf(id) >= 0;
            if (tv ? movieOnly : tvOnly) return;
            gl.push(id);
        });
        var chips = head.querySelector('.n-chips');
        var all = $('<div class="n-chip n-f is-on">' + esc(L('\u0412\u0441\u0435', 'All')) + '</div>');
        chips.appendChild(all[0]);
        gl.forEach(function (id) { chips.appendChild($('<div class="n-chip n-f" data-g="' + id + '">' + esc(L(GENRE_NAMES[id][0], GENRE_NAMES[id][1])) + '</div>')[0]); });

        function fill(g) {
            scroll.innerHTML = '';
            scroll.style.transform = '';
            var base = tv ? 'discover/tv?' : 'discover/movie?';
            var gq = g ? '&with_genres=' + g : '';
            lazyRow(scroll, L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', 'Popular'), base + 'sort_by=popularity.desc' + gq, { tv: tv, after: function (res) { if (!top.n_data) fillTop(top, res[0], false); } });
            lazyRow(scroll, L('\u0421 \u0432\u044b\u0441\u043e\u043a\u0438\u043c \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u043e\u043c', 'Highest rated'), base + 'sort_by=vote_average.desc&vote_count.gte=500' + gq, { tv: tv });
            lazyRow(scroll, L('\u041d\u043e\u0432\u0438\u043d\u043a\u0438', 'New releases'), base + (tv ? 'sort_by=first_air_date.desc&first_air_date.lte=' : 'sort_by=primary_release_date.desc&primary_release_date.lte=') + isoDay(0) + '&vote_count.gte=20' + gq, { tv: tv });
            lazyRow(scroll, L('\u0422\u043e\u043f-10', 'Top 10'), 'trending/' + (tv ? 'tv' : 'movie') + '/week', { rank: true, cls: 'n-row--rank' });
        }
        $(chips).find('.n-chip').each(function () {
            var c = this;
            $(c).on('n:enter', function () {
                $(chips).find('.n-chip').removeClass('is-on');
                c.classList.add('is-on');
                top.n_data = null;
                fill(c.getAttribute('data-g') || '');
            });
        });
        fill('');
    }

    SCREENS.movies = function () { genreScreen('movies'); };
    SCREENS.series = function () { genreScreen('series'); };

    SCREENS.mylist = function () {
        NAPP.view.classList.add('n-page');
        var page = document.createElement('div');
        page.className = 'n-pagewrap';
        page.innerHTML = '<div class="n-ghead"><h1>' + esc(L('\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list')) + '</h1><div class="n-chips"></div></div><div class="n-rows"><div class="n-scroll"></div></div>';
        NAPP.view.appendChild(page);
        var chips = page.querySelector('.n-chips');
        var scroll = page.querySelector('.n-scroll');
        var book = listCards('book');
        var hist = listCards('history');
        [['all', L('\u0412\u0441\u0435', 'All') + ' ' + book.length], ['movie', L('\u0424\u0438\u043b\u044c\u043c\u044b', 'Films')], ['tv', L('\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series')]].forEach(function (x, i) {
            var c = $('<div class="n-chip n-f' + (i === 0 ? ' is-on' : '') + '" data-k="' + x[0] + '">' + esc(x[1]) + '</div>');
            c.on('n:enter', function () { $(chips).find('.n-chip').removeClass('is-on'); c[0].classList.add('is-on'); fill(x[0]); });
            chips.appendChild(c[0]);
        });
        function fill(k) {
            scroll.innerHTML = '';
            scroll.style.transform = '';
            var list = book.filter(function (d) { return k === 'all' || (k === 'tv') === isTv(d); });
            var grid = document.createElement('section');
            grid.className = 'n-sec n-grid';
            if (!list.length) grid.innerHTML = '<div class="n-empty">' + esc(L('\u0417\u0434\u0435\u0441\u044c \u043f\u043e\u043a\u0430 \u043f\u0443\u0441\u0442\u043e. \u0414\u043e\u0431\u0430\u0432\u043b\u044f\u0439\u0442\u0435 \u0444\u0438\u043b\u044c\u043c\u044b \u043a\u043d\u043e\u043f\u043a\u043e\u0439 \u00ab\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a\u00bb.', 'Nothing here yet. Add titles with the My list button.')) + '</div>';
            list.forEach(function (d) { grid.appendChild(makeTile(d)); });
            scroll.appendChild(grid);
            if (hist.length) scroll.appendChild(makeRow(L('\u0418\u0441\u0442\u043e\u0440\u0438\u044f', 'History'), hist.slice(0, 20)));
        }
        fill('all');
    };

    /* New & popular */
    SCREENS['new'] = function () {
        NAPP.view.classList.add('n-page');
        var page = document.createElement('div');
        page.className = 'n-pagewrap';
        page.innerHTML = '<div class="n-ghead"><div class="n-chips"></div></div><div class="n-rows"><div class="n-scroll"></div></div>';
        NAPP.view.appendChild(page);
        var chips = page.querySelector('.n-chips');
        var scroll = page.querySelector('.n-scroll');
        var tabs = [
            ['soon', L('\u0421\u043a\u043e\u0440\u043e', 'Coming soon'), 'movie/upcoming'],
            ['week', L('\u041d\u043e\u0432\u043e\u0435 \u0437\u0430 \u043d\u0435\u0434\u0435\u043b\u044e', 'New this week'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-7) + '&primary_release_date.lte=' + isoDay(0)],
            ['tm', L('\u0422\u043e\u043f-10 \u0444\u0438\u043b\u044c\u043c\u043e\u0432', 'Top 10 films'), 'trending/movie/day'],
            ['tt', L('\u0422\u043e\u043f-10 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432', 'Top 10 series'), 'trending/tv/day']
        ];
        tabs.forEach(function (x, i) {
            var c = $('<div class="n-chip n-f' + (i === 0 ? ' is-on' : '') + '">' + esc(x[1]) + '</div>');
            c.on('n:enter', function () { $(chips).find('.n-chip').removeClass('is-on'); c[0].classList.add('is-on'); fill(x); });
            chips.appendChild(c[0]);
        });
        function fill(tab) {
            scroll.innerHTML = '';
            scroll.style.transform = '';
            tmdb(tab[2], function (j) {
                var res = ((j && j.results) || []).filter(function (r) { return r.backdrop_path; });
                if (tab[0] === 'soon') res = res.filter(function (r) { var t = cardRelease(r); return t && t > Date.now() - 86400000; }).sort(function (a, b) { return cardRelease(a) - cardRelease(b); });
                if (tab[0] === 'tm' || tab[0] === 'tt') res = res.slice(0, 10);
                res.slice(0, 20).forEach(function (d, i) { scroll.appendChild(newItem(d, tab[0], i)); });
            });
        }
        fill(tabs[0]);
    };

    function reminders() {
        try { var r = Lampa.Storage.get('ln_remind', '{}'); return typeof r === 'string' ? JSON.parse(r || '{}') : (r || {}); } catch (e) { return {}; }
    }

    function newItem(d, tab, i) {
        var sec = document.createElement('section');
        sec.className = 'n-sec n-news';
        var rel = cardRelease(d), mon = '', day = '';
        if (rel) {
            var dt = new Date(rel);
            try { mon = dt.toLocaleDateString(L('ru-RU', 'en-GB'), { month: 'short' }).replace('.', ''); } catch (e) {}
            day = dt.getDate();
        }
        var side = (tab === 'tm' || tab === 'tt') ? '<div class="n-news__num">' + (i + 1) + '</div>' : '<div class="n-news__date"><span>' + esc(mon) + '</span><b>' + day + '</b></div>';
        sec.innerHTML = side + '<div class="n-news__img n-f"><img loading="lazy" src="' + esc(backdrop(d, 'w500')) + '" alt=""><div class="n-tile__name">' + esc(titleOf(d)) + '</div></div>' +
            '<div class="n-news__txt"><div class="n-news__when"></div><div class="n-news__title">' + esc(titleOf(d)) + '</div><div class="n-meta">' + metaHtml(d) + '</div><p>' + esc(d.overview || '') + '</p><div class="n-news__btns"></div></div>';
        var when = sec.querySelector('.n-news__when');
        if (rel && rel > Date.now()) {
            var dd = Math.round((rel - Date.now()) / 86400000);
            when.textContent = dd <= 0 ? L('\u0421\u0435\u0433\u043e\u0434\u043d\u044f', 'Today') : dd === 1 ? L('\u0417\u0430\u0432\u0442\u0440\u0430', 'Tomorrow') : L('\u0427\u0435\u0440\u0435\u0437 ' + dd + ' \u0434\u043d.', 'In ' + dd + ' days');
        } else if (TOP.label(d)) when.textContent = TOP.label(d);
        var img = sec.querySelector('.n-news__img');
        $(img).on('n:enter', function () { openDetails(d); });
        var btns = sec.querySelector('.n-news__btns');
        var rem = $('<div class="n-btn n-btn--sm n-f"></div>');
        function label() {
            var on = !!reminders()[d.id];
            rem.html((on ? '\u2713 ' : '') + esc(on ? L('\u041d\u0430\u043f\u043e\u043c\u043d\u044e', 'Reminder set') : L('\u041d\u0430\u043f\u043e\u043c\u043d\u0438\u0442\u044c', 'Remind me')));
        }
        label();
        rem.on('n:enter', function () {
            var r = reminders();
            if (r[d.id]) delete r[d.id]; else r[d.id] = { t: titleOf(d), date: d.release_date || d.first_air_date || '', tv: isTv(d) };
            Lampa.Storage.set('ln_remind', r);
            label();
        });
        var tr = $('<div class="n-btn n-btn--sm n-f">' + esc(L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440', 'Trailer')) + '</div>');
        tr.on('n:enter', function () { trailerFor(d, function (v) { if (v) playTrailer(v); else Lampa.Noty.show(L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d', 'No trailer found')); }); });
        if (rel && rel > Date.now()) btns.appendChild(rem[0]);
        btns.appendChild(tr[0]);
        return sec;
    }

    // Tell the user when a reminded title comes out
    function checkReminders() {
        var r = reminders(), today = isoDay(0), changed = false;
        Object.keys(r).forEach(function (id) {
            var x = r[id];
            if (x.date && x.date <= today) {
                Lampa.Noty.show(L('\u0412\u044b\u0448\u043b\u043e: ', 'Out now: ') + x.t);
                delete r[id];
                changed = true;
            }
        });
        if (changed) Lampa.Storage.set('ln_remind', r);
    }

    /* Search */
    var KB = {
        ru: '\u0430\u0431\u0432\u0433\u0434\u0435\u0451\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044b\u044c\u044d\u044e\u044f',
        en: 'abcdefghijklmnopqrstuvwxyz1234567890'
    };

    SCREENS.search = function () {
        NAPP.view.classList.add('n-page', 'n-search');
        var lang = LANG.code();
        var q = '';
        var wrap = document.createElement('div');
        wrap.className = 'n-sw';
        wrap.innerHTML = '<div class="n-kb"><div class="n-kb__label">' + esc(L('\u041f\u043e\u0438\u0441\u043a \u0444\u0438\u043b\u044c\u043c\u043e\u0432, \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432, \u0430\u043a\u0442\u0451\u0440\u043e\u0432', 'Search films, series, actors')) + '</div><div class="n-kb__input"></div><div class="n-kb__keys"></div><div class="n-kb__fn"></div></div>' +
            '<div class="n-sres"><div class="n-rows"><div class="n-scroll"></div></div></div>';
        NAPP.view.appendChild(wrap);
        var input = wrap.querySelector('.n-kb__input');
        var keys = wrap.querySelector('.n-kb__keys');
        var fn = wrap.querySelector('.n-kb__fn');
        var scroll = wrap.querySelector('.n-scroll');
        var timer;

        function draw() {
            input.textContent = q || ' ';
            input.classList.toggle('is-empty', !q);
        }
        function type(ch) { q += ch; draw(); search(); }
        function buildKeys() {
            keys.innerHTML = '';
            KB[lang].split('').forEach(function (ch) {
                var k = $('<div class="n-key n-f">' + esc(ch) + '</div>');
                k.on('n:enter', function () { type(ch); });
                keys.appendChild(k[0]);
            });
        }
        [[L('\u041f\u0440\u043e\u0431\u0435\u043b', 'Space'), function () { type(' '); }],
         [L('\u0423\u0434\u0430\u043b\u0438\u0442\u044c', 'Delete'), function () { q = q.slice(0, -1); draw(); search(); }],
         [L('\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c', 'Clear'), function () { q = ''; draw(); search(); }],
         ['RU / EN', function () { lang = lang === 'ru' ? 'en' : 'ru'; buildKeys(); }]].forEach(function (x) {
            var k = $('<div class="n-key n-key--wide n-f">' + esc(x[0]) + '</div>');
            k.on('n:enter', x[1]);
            fn.appendChild(k[0]);
        });

        function search() {
            clearTimeout(timer);
            timer = setTimeout(function () {
                scroll.innerHTML = '';
                scroll.style.transform = '';
                if (q.trim().length < 2) { trending(); return; }
                tmdb('search/multi?query=' + encodeURIComponent(q.trim()) + '&include_adult=false', function (j) {
                    var res = (j && j.results) || [];
                    var titles = res.filter(function (r) { return (r.media_type === 'movie' || r.media_type === 'tv') && (r.backdrop_path || r.poster_path); });
                    var people = res.filter(function (r) { return r.media_type === 'person' && r.profile_path; }).slice(0, 8);
                    var grid = document.createElement('section');
                    grid.className = 'n-sec n-grid n-grid--3';
                    grid.innerHTML = '<h2 class="n-row__title">' + esc(titles.length ? L('\u041b\u0443\u0447\u0448\u0438\u0435 \u0441\u043e\u0432\u043f\u0430\u0434\u0435\u043d\u0438\u044f', 'Top results') : L('\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e', 'Nothing found')) + '</h2>';
                    titles.slice(0, 12).forEach(function (d) { grid.appendChild(makeTile(d)); });
                    scroll.appendChild(grid);
                    if (people.length) {
                        var ps = document.createElement('section');
                        ps.className = 'n-sec n-people';
                        ps.innerHTML = '<h2 class="n-row__title">' + esc(L('\u041b\u044e\u0434\u0438', 'People')) + '</h2><div class="n-people__list"></div>';
                        var pl = ps.querySelector('.n-people__list');
                        people.forEach(function (p) {
                            var e = $('<div class="n-person n-f"><img loading="lazy" src="' + esc(imgUrl('w185', p.profile_path)) + '" alt=""><span>' + esc(p.name) + '</span></div>');
                            e.on('n:enter', function () { Lampa.Activity.push({ url: '', component: 'actor', id: p.id, source: 'tmdb', title: p.name }); });
                            pl.appendChild(e[0]);
                        });
                        scroll.appendChild(ps);
                    }
                });
            }, 450);
        }
        function trending() {
            tmdb('trending/all/day', function (j) {
                if (q.trim().length >= 2) return;
                var grid = document.createElement('section');
                grid.className = 'n-sec n-grid n-grid--3';
                grid.innerHTML = '<h2 class="n-row__title">' + esc(L('\u0427\u0430\u0441\u0442\u043e \u0438\u0449\u0443\u0442', 'Popular searches')) + '</h2>';
                ((j && j.results) || []).filter(function (r) { return r.backdrop_path && r.media_type !== 'person'; }).slice(0, 9).forEach(function (d) { grid.appendChild(makeTile(d)); });
                scroll.appendChild(grid);
            });
        }
        buildKeys();
        draw();
        trending();
    };

    /* \u2500\u2500 Details overlay \u2500\u2500 */

    function openDetails(d) {
        if (!d) return;
        stopTile(); stopHero();
        var o = NAPP.over;
        o.innerHTML = '';
        o.n_back = NAPP.focusEl;
        var tv = isTv(d);
        var panel = document.createElement('div');
        panel.className = 'n-det';
        panel.innerHTML = '<div class="n-rows n-det__rows"><div class="n-scroll" data-keep="0">' +
            '<section class="n-sec n-det__top"><div class="n-det__media"><img src="' + esc(backdrop(d, 'w1280')) + '" alt=""><div class="n-det__vid"></div><div class="n-det__shade"></div></div>' +
            '<div class="n-det__head"><div class="n-det__title">' + esc(titleOf(d)) + '</div><div class="n-det__btns"></div></div></section>' +
            '<section class="n-sec n-det__body"><div class="n-det__left"><div class="n-meta n-det__meta">' + metaHtml(d) + '</div><div class="n-det__rank"></div><p class="n-det__text">' + esc(d.overview || '') + '</p></div>' +
            '<div class="n-det__right"></div></section>' +
            '<div class="n-det__more"></div></div></div>';
        o.appendChild(panel);
        o.classList.add('on');
        NAPP.el.classList.add('n-over-open');

        var btns = panel.querySelector('.n-det__btns');
        var play = $('<div class="n-btn n-btn--main n-f"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>' + esc(L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play')) + '</div>');
        play.on('n:enter', function () { openFull(d); });
        var list = $('<div class="n-btn n-btn--round n-f"></div>');
        function listIcon() { list.html(inList(d) ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>'); }
        listIcon();
        list.on('n:enter', function () { toggleList(d); listIcon(); });
        var trl = $('<div class="n-btn n-btn--round n-f"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg></div>');
        trl.on('n:enter', function () { trailerFor(d, function (v) { if (v) playTrailer(v); }); });
        btns.appendChild(play[0]); btns.appendChild(list[0]); btns.appendChild(trl[0]);
        setFocus(play[0], true);

        var rank = TOP.label(d), wk = TOP.weeks(d);
        if (wk >= 1) rank += (rank ? ' \u00b7 ' : '') + wk + L(' \u043d\u0435\u0434. \u0432 \u0422\u043e\u043f-10', ' wk in Top 10');
        panel.querySelector('.n-det__rank').textContent = rank;

        // trailer in the panel after a moment
        var top = panel.querySelector('.n-det__top');
        NAPP.detTimer = setTimeout(function () {
            if (!NAPP.over.classList.contains('on')) return;
            trailerFor(d, function (v) {
                if (!v || !NAPP.over.classList.contains('on')) return;
                NAPP.detPlayer = playIn(panel.querySelector('.n-det__vid'), v, top, function (on) { top.classList.toggle('is-play', on); });
            });
        }, 1500);

        // full details: runtime, age, cast, logo, seasons
        tmdb((tv ? 'tv/' : 'movie/') + d.id + '?append_to_response=credits,' + (tv ? 'content_ratings' : 'release_dates') + ',images&include_image_language=' + wantedLang() + ',en,null', function (full) {
            if (!full || !NAPP.over.classList.contains('on')) return;
            var meta = panel.querySelector('.n-det__meta');
            var extra = [];
            var age = '';
            try {
                if (tv) (full.content_ratings.results || []).forEach(function (r) { if (!age && (r.iso_3166_1 === 'RU' || r.iso_3166_1 === 'US') && r.rating) age = r.rating; });
                else (full.release_dates.results || []).forEach(function (r) { if (!age && (r.iso_3166_1 === 'RU' || r.iso_3166_1 === 'US')) (r.release_dates || []).forEach(function (x) { if (!age && x.certification) age = x.certification; }); });
            } catch (e) {}
            if (age) extra.push('<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>');
            var mins = full.runtime || (full.episode_run_time && full.episode_run_time[0]) || 0;
            if (tv && full.number_of_seasons) extra.push('<span>' + full.number_of_seasons + ' ' + esc(L('\u0441\u0435\u0437.', full.number_of_seasons > 1 ? 'seasons' : 'season')) + '</span>');
            else if (mins) extra.push('<span>' + Math.floor(mins / 60) + L(' \u0447 ', ' h ') + (mins % 60) + L(' \u043c\u0438\u043d', ' min') + '</span>');
            if (mins && bool(field('ln_ends_at'))) {
                var e2 = new Date(Date.now() + mins * 60000);
                extra.push('<span>' + esc(L('\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432 ', 'Ends at ')) + ('0' + e2.getHours()).slice(-2) + ':' + ('0' + e2.getMinutes()).slice(-2) + '</span>');
            }
            if (tv && full.next_episode_to_air && full.next_episode_to_air.air_date) extra.push('<span class="n-hot">' + esc(L('\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f ', 'New episode ')) + esc(full.next_episode_to_air.air_date) + '</span>');
            meta.innerHTML = metaHtml(full) + extra.join('');

            var right = panel.querySelector('.n-det__right');
            var cast = ((full.credits && full.credits.cast) || []).slice(0, 5).map(function (c) { return esc(c.name); }).join(', ');
            var genres = (full.genres || []).map(function (g) { return esc(g.name); }).join(', ');
            right.innerHTML = (cast ? '<div><i>' + esc(L('\u0412 \u0440\u043e\u043b\u044f\u0445:', 'Cast:')) + '</i> ' + cast + '</div>' : '') + (genres ? '<div><i>' + esc(L('\u0416\u0430\u043d\u0440\u044b:', 'Genres:')) + '</i> ' + genres + '</div>' : '');

            var logos = (full.images && full.images.logos) || [];
            if (logos.length && bool(field('ln_logo'))) {
                var lang = wantedLang(), best = null, sc = -1;
                logos.forEach(function (l) { var s = l.iso_639_1 === lang ? 3 : l.iso_639_1 === 'en' ? 2 : l.iso_639_1 == null ? 1 : 0; if (s > sc) { sc = s; best = l; } });
                if (best && sc > 0) {
                    var img = new Image();
                    img.onload = function () { var t = panel.querySelector('.n-det__title'); t.innerHTML = ''; t.appendChild(img); t.classList.add('has-logo'); };
                    img.alt = titleOf(d);
                    img.src = imgUrl('w500', best.file_path);
                }
            }

            var more = panel.querySelector('.n-det__more');
            if (tv && full.seasons && full.seasons.length) episodes(more, full);
            else tmdb('movie/' + d.id + '/recommendations', function (j) {
                var res = ((j && j.results) || []).filter(function (r) { return r.backdrop_path; }).slice(0, 12);
                if (res.length && NAPP.over.classList.contains('on')) more.appendChild(makeRow(L('\u041f\u043e\u0445\u043e\u0436\u0435\u0435', 'More like this'), res));
            });
        });
    }

    function episodes(box, show) {
        var seasons = show.seasons.filter(function (s) { return s.season_number > 0 && s.episode_count > 0; });
        if (!seasons.length) return;
        var cur = seasons[seasons.length - 1].season_number;
        try {
            var last = show.last_episode_to_air;
            if (last) cur = last.season_number;
        } catch (e) {}
        var head = document.createElement('section');
        head.className = 'n-sec n-eps__head';
        head.innerHTML = '<h2 class="n-row__title">' + esc(L('\u042d\u043f\u0438\u0437\u043e\u0434\u044b', 'Episodes')) + '</h2><div class="n-chips"></div>';
        box.appendChild(head);
        var list = document.createElement('div');
        box.appendChild(list);
        var chips = head.querySelector('.n-chips');
        seasons.forEach(function (s) {
            var c = $('<div class="n-chip n-f' + (s.season_number === cur ? ' is-on' : '') + '">' + esc(L('\u0421\u0435\u0437\u043e\u043d ', 'Season ')) + s.season_number + '</div>');
            c.on('n:enter', function () { $(chips).find('.n-chip').removeClass('is-on'); c[0].classList.add('is-on'); load(s.season_number); });
            chips.appendChild(c[0]);
        });
        function load(n) {
            list.innerHTML = '';
            tmdb('tv/' + show.id + '/season/' + n, function (j) {
                ((j && j.episodes) || []).forEach(function (ep) {
                    var sec = document.createElement('section');
                    sec.className = 'n-sec n-ep n-f';
                    var aired = ep.air_date && ep.air_date <= isoDay(0);
                    sec.innerHTML = '<span class="n-ep__n">' + ep.episode_number + '</span><div class="n-ep__img">' + (ep.still_path ? '<img loading="lazy" src="' + esc(imgUrl('w300', ep.still_path)) + '" alt="">' : '') + '</div>' +
                        '<div class="n-ep__txt"><div class="n-ep__row"><b>' + esc(ep.name || '') + '</b><span>' + (ep.runtime ? ep.runtime + L(' \u043c\u0438\u043d', ' min') : esc(ep.air_date || '')) + '</span></div><p>' + esc(aired ? (ep.overview || '') : L('\u0412\u044b\u0439\u0434\u0435\u0442 ', 'Coming ') + (ep.air_date || '')) + '</p></div>';
                    $(sec).on('n:enter', function () { openFull(show); });
                    list.appendChild(sec);
                });
            });
        }
        load(cur);
    }

    function closeDetails(silent) {
        clearTimeout(NAPP.detTimer);
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        if (!NAPP.over || !NAPP.over.classList.contains('on')) return;
        NAPP.over.classList.remove('on');
        NAPP.el.classList.remove('n-over-open');
        var back = NAPP.over.n_back;
        setTimeout(function () { if (!NAPP.over.classList.contains('on')) NAPP.over.innerHTML = ''; }, 300);
        if (!silent && back && NAPP.el.contains(back)) setFocus(back);
    }

    /* \u2500\u2500 Screensaver \u2500\u2500 */

    function armSaver() {
        clearTimeout(NAPP.idleTimer);
        var min = parseFloat(field('ln_saver'));
        if (!min || !NAPP.visible) return;
        NAPP.idleTimer = setTimeout(showSaver, min * 60000);
    }

    function wakeSaver() {
        if (NAPP.saverOn) {
            NAPP.saverOn = false;
            NAPP.saver.classList.remove('on');
            clearInterval(NAPP.saverTick);
            NAPP.justWoke = true;
            setTimeout(function () { NAPP.justWoke = false; }, 50);
        }
        armSaver();
    }

    function showSaver() {
        if (!NAPP.visible || TP.el) return;
        var pool = listCards('book').filter(function (d) { return d.backdrop_path; });
        function run(list) {
            if (!list.length) return;
            NAPP.saverOn = true;
            stopTile(); stopHero();
            var s = NAPP.saver;
            s.classList.add('on');
            var i = 0;
            function slide() {
                var d = list[i++ % list.length];
                s.querySelector('.n-saver__img').style.backgroundImage = 'url("' + backdrop(d, 'w1280') + '")';
                s.querySelector('.n-saver__label').textContent = list === pool ? L('\u0418\u0437 \u0432\u0430\u0448\u0435\u0433\u043e \u0441\u043f\u0438\u0441\u043a\u0430', 'From your list') : L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', 'Popular now');
                s.querySelector('.n-saver__title').textContent = titleOf(d);
                s.querySelector('.n-saver__meta').innerHTML = metaHtml(d);
                var img = s.querySelector('.n-saver__img');
                img.classList.remove('drift'); void img.offsetWidth; img.classList.add('drift');
            }
            function clock() {
                var n = new Date();
                s.querySelector('.n-saver__time').textContent = ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2);
                try { s.querySelector('.n-saver__date').textContent = n.toLocaleDateString(L('ru-RU', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) {}
            }
            slide(); clock();
            var c = 0;
            NAPP.saverTick = setInterval(function () { clock(); if (++c % 3 === 0) slide(); }, 10000);
        }
        if (pool.length >= 3) run(pool);
        else tmdb('trending/all/week', function (j) { run(((j && j.results) || []).filter(function (r) { return r.backdrop_path; }).slice(0, 15)); });
    }

    /* \u2500\u2500 App shell: a Lampa screen that hosts everything above \u2500\u2500 */

    function buildApp() {
        var el = document.createElement('div');
        el.className = 'n-app';
        el.innerHTML = '<div class="n-view"></div><div class="n-over"></div>' +
            '<div class="n-saver"><div class="n-saver__img"></div><div class="n-saver__shade"></div><div class="n-saver__clock"><div class="n-saver__time"></div><div class="n-saver__date"></div></div>' +
            '<div class="n-saver__info"><div class="n-saver__label"></div><div class="n-saver__title"></div><div class="n-meta n-saver__meta"></div></div></div>';
        NAPP.rail = buildRail();
        el.insertBefore(NAPP.rail, el.firstChild);
        NAPP.el = el;
        NAPP.view = el.querySelector('.n-view');
        NAPP.over = el.querySelector('.n-over');
        NAPP.saver = el.querySelector('.n-saver');
        document.body.appendChild(el);
    }

    function showApp() {
        if (!NAPP.el) buildApp();
        NAPP.visible = true;
        document.body.classList.add('n-app-on');
        NAPP.el.classList.add('on');
        if (!NAPP.screen) go('home');
        else if (NAPP.focusEl) setFocus(NAPP.focusEl, true);
        armSaver();
    }

    function hideApp() {
        NAPP.visible = false;
        document.body.classList.remove('n-app-on');
        if (NAPP.el) NAPP.el.classList.remove('on');
        stopTile(); stopHero();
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

    function initApp() {
        Lampa.Component.add('lampa_n_app', AppComponent);
        // Any other screen showing: keep the app hidden
        Lampa.Listener.follow('activity', function (e) {
            if (e && e.type === 'start' && e.component !== 'lampa_n_app') hideApp();
        });
        // menu entry in classic Lampa to come back
        try {
            var item = $('<li class="menu__item selector"><div class="menu__ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 20V4l12 16V4"/></svg></div><div class="menu__text">Lampa N</div></li>');
            item.on('hover:enter', openApp);
            $('.menu .menu__list').eq(0).prepend(item);
        } catch (e) {}
        checkReminders();
        if (bool(field('ln_app'))) setTimeout(openApp, 600);
    }

    var onFull = safe('card', function (e) {
        if (!e || e.type !== 'complite') return;
        if (e.object && e.object.ln_done) return;
        if (e.object && e.data && e.data.movie) e.object.ln_movie = e.data.movie;

        var root = (e.object && e.object.activity && e.object.activity.render) ? e.object.activity.render() : e.body;
        processCard(root, e.data && e.data.videos, e.object, 'event');
    });

    // Backup path: if Lampa's card event never reached us, find the card on screen and fetch trailers ourselves
    function fallback(object, tries) {
        if (!object || object.ln_done) return;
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
            if (object.ln_done) return;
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
            if (e.type === 'start' && !(e.object && e.object.ln_done)) {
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
                if (!act || act.component !== 'full') posterColoursOff();
                // Left the card: stop the background trailer
                if (BG.layer && BG.owner && BG.owner !== act) BG.stop();
                // Came back to the card: start it again
                if (act && act === BG.owner && BG.video && !BG.layer && !TP.el) BG.start(BG.video, BG.owner);
            }

            if (!act || act.component !== 'full' || act.ln_done) return;

            var root = act.activity && act.activity.render ? act.activity.render() : null;
            if (root && !root.find) root = $(root);
            if (!root || !root.find('.full-start-new__buttons, .full-start__buttons').length) return;

            act.ln_done = true;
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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 settings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var ICON = '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M22 4l4.6 10.4L37 19l-10.4 4.6L22 34l-4.6-10.4L7 19l10.4-4.6L22 4z" stroke="white" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="35" cy="35" r="3.5" fill="white"/></svg>';

    var LN_PARAMS = {}, PARAM_REDO = false;
    function param(name, type, def, label, descr, values, onChange) {
        LN_PARAMS[name] = { name: name, type: type, def: def, label: label, descr: descr, values: values, onChange: onChange };
        if (PARAM_REDO) return; // a new language: only the choices' names are made again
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
        if (!PARAM_REDO) Lampa.SettingsApi.addComponent({ component: COMPONENT, name: t('ln_title') + ' ' + VERSION, icon: ICON, before: 'interface' });
        // the language is Lampa's own setting: Lampa N's Settings shows and changes it in place (LANG)
        LN_PARAMS.ln_lang = { name: 'ln_lang', type: 'select', label: 'ln_lang', descr: 'ln_lang_d', values: LANG.names(), get: LANG.code, set: LANG.set };
        param('ln_audio', 'select', 'same', 'ln_audio', 'ln_audio_d', { same: t('ln_audio_same'), ru: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', en: 'English', orig: t('ln_audio_orig') });

        param('ln_app', 'trigger', true, 'ln_app', 'ln_app_d');
        param('ln_prop', 'select', 'original', 'ln_prop', 'ln_prop_d', { original: 'LampaN Original', netflix: 'Netflix Reference' }, applyProp);
        param('ln_play_src', 'select', 'mods', 'ln_play_src', 'ln_play_src_d', { mods: "MODS's", torrents: t('ln_src_tor'), filmix: 'Filmix', bwa: 'BWA', online: 'Online', ask: t('ln_src_ask') });
        param('ln_player', 'select', 'web', 'ln_player', 'ln_player_d', { web: 'Lampa N', app: t('ln_player_app') });
        var others = { fxpro: 'FXpro', mango: 'ManGo', alloha: 'Alloha', veoveo: 'VeoVeo', videx: 'ViDEX', hdvb: 'HDVB' };
        param('ln_first', 'select', 'mods', 'ln_first', 'ln_first_d', { mods: t('ln_first_mods'), fast: t('ln_first_fast') }, srcForget);
        param('ln_second', 'select', 'fxpro', 'ln_second', 'ln_second_d', others, srcForget);
        param('ln_third', 'select', 'mango', 'ln_third', 'ln_third_d', others, srcForget);
        param('ln_size', 'select', 'any', 'ln_size', 'ln_size_d', { '30': L('до 30 ГБ', 'up to 30 GB'), '50': L('до 50 ГБ', 'up to 50 GB'), '80': L('до 80 ГБ', 'up to 80 GB'), any: t('ln_size_any') }, srcForget);
        param('ln_hdr', 'select', 'std', 'ln_hdr', 'ln_hdr_d', { std: t('ln_hdr_std'), bright: t('ln_hdr_bright') });
        param('ln_nv_app', 'button', null, 'ln_nv_app', 'ln_nv_app_d', null, function () { NV.update(); });
        param('ln_dev', 'trigger', false, 'ln_dev', 'ln_dev_d');
        param('ln_saver', 'select', '5', 'ln_saver', 'ln_saver_d', { '0': t('ln_off'), '3': '3 ' + t('ln_min'), '5': '5 ' + t('ln_min'), '10': '10 ' + t('ln_min') });
        param('ln_ntheme', 'trigger', true, 'ln_ntheme', 'ln_ntheme_d', null, applyN);
        param('ln_accent', 'select', 'crimson', 'ln_accent', null, {
            crimson: t('ln_acc_crimson'), red: t('ln_acc_red'), amber: t('ln_acc_amber'), blue: t('ln_acc_blue'), violet: t('ln_acc_violet')
        }, applyN);
        param('ln_expand', 'trigger', true, 'ln_expand', 'ln_expand_d', null, function () { TX.close(true); });
        param('ln_expand_trailer', 'trigger', true, 'ln_expand_trailer', 'ln_expand_trailer_d');
        // a second paused video keeps a second hardware decoder open: the TCL (2 GB, Realtek) crashed with it, so only stronger boxes start with it on
        if (bigTv()) param('ln_tr_next', 'trigger', true, 'ln_tr_next', 'ln_tr_next_d', null, function () { if (!bool(field('ln_tr_next'))) PV.dropNext(); });
        param('ln_dd', 'trigger', true, 'ln_dd', 'ln_dd_d');
        param('ln_tr_sound', 'select', '60', 'ln_tr_sound', 'ln_tr_sound_d', { '0': t('ln_off'), '30': t('ln_vol_low'), '60': t('ln_vol_mid'), '100': t('ln_vol_full') });
        param('ln_wide', 'trigger', true, 'ln_wide', 'ln_wide_d');
        param('ln_showcase', 'trigger', true, 'ln_showcase', 'ln_showcase_d');
        param('ln_top_badge', 'trigger', true, 'ln_top_badge', 'ln_top_badge_d');
        param('ln_list_badge', 'trigger', true, 'ln_list_badge', 'ln_list_badge_d');

        param('ln_theme', 'select', 'off', 'ln_theme', 'ln_theme_descr', {
            off: t('ln_theme_off'), violet: t('ln_theme_violet'), crimson: t('ln_theme_crimson'),
            ocean: t('ln_theme_ocean'), emerald: t('ln_theme_emerald'), gold: t('ln_theme_gold')
        }, applyTheme);

        param('ln_bg_trailer', 'trigger', true, 'ln_bg', 'ln_bg_descr', null, function () { if (!bool(field('ln_bg_trailer'))) BG.clear(); });

        param('ln_bg_dim', 'select', 'medium', 'ln_bg_dim', null, {
            light: t('ln_dim_light'), medium: t('ln_dim_medium'), strong: t('ln_dim_strong')
        });

        param('ln_bg_delay', 'select', '1', 'ln_bg_delay', 'ln_bg_delay_descr', {
            '0': '0 ' + t('ln_sec'), '1': '1 ' + t('ln_sec'), '2': '2 ' + t('ln_sec'), '3': '3 ' + t('ln_sec')
        });

        param('ln_bg_sound', 'trigger', false, 'ln_bg_sound');


        param('ln_idle', 'select', '6', 'ln_idle', 'ln_idle_d', {
            '0': t('ln_off'), '4': '4 ' + t('ln_sec'), '6': '6 ' + t('ln_sec'), '10': '10 ' + t('ln_sec'), '15': '15 ' + t('ln_sec')
        }, function () { IDLE.wake(); });

        param('ln_trailer_mode', 'select', 'clean', 'ln_trailer_mode', 'ln_trailer_descr', {
            clean: t('ln_trailer_clean'), youtube: t('ln_trailer_youtube'), inner: t('ln_trailer_inner'), 'default': t('ln_trailer_default')
        }, function () {
            var m = field('ln_trailer_mode');
            if (m === 'youtube' || m === 'inner') Lampa.Storage.set('player_launch_trailers', m);
        });

        param('ln_yt_search', 'trigger', true, 'ln_yt_search', 'ln_yt_search_d');

        param('ln_trailer_lang', 'select', 'auto', 'ln_trailer_lang', null, {
            auto: t('ln_lang_auto'), ru: t('ln_lang_ru'), en: t('ln_lang_en')
        });

        param('ln_focus_lift', 'trigger', false, 'ln_focus_lift', 'ln_focus_lift_d', null, applyTheme);
        param('ln_logo', 'trigger', true, 'ln_logo', 'ln_logo_d');
        param('ln_poster_color', 'trigger', true, 'ln_poster_color', 'ln_poster_color_d', null, function () { if (!bool(field('ln_poster_color'))) posterColoursOff(); });
        param('ln_kp', 'trigger', true, 'ln_kp', 'ln_kp_d');
        param('ln_ends_at', 'trigger', true, 'ln_ends_at', 'ln_ends_at_d');
        param('ln_new_episode', 'trigger', true, 'ln_new_episode', 'ln_new_episode_d');
        param('ln_new_badge', 'trigger', true, 'ln_new_badge', 'ln_new_badge_d');
        param('ln_color_keys', 'trigger', true, 'ln_color_keys', 'ln_color_keys_d');
        param('ln_top10', 'trigger', true, 'ln_top10', 'ln_top10_d');
        param('ln_best_month', 'trigger', true, 'ln_best_month', 'ln_best_month_d');
        param('ln_moods', 'trigger', true, 'ln_moods', 'ln_moods_d');
        param('ln_cat', 'trigger', true, 'ln_cat', 'ln_cat_d');

        param('ln_turbo', 'trigger', false, 'ln_turbo', 'ln_turbo_descr', null, function () { setTurbo(bool(field('ln_turbo'))); });
        param('ln_rating_colors', 'trigger', true, 'ln_rating_colors', 'ln_rating_descr');
        param('ln_hide_reactions', 'trigger', false, 'ln_hide_reactions', 'ln_hide_reactions_d', null, applyTheme);
        param('ln_debug', 'trigger', false, 'ln_debug', 'ln_debug_descr');
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 start \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    var init = safe('start', function () {
        mark('ready');
        addLang();
        injectStyles();
        addSettings();
        // first: the Settings choices' names, before the screen in front is made again
        LANG.redo.unshift(function () { PARAM_REDO = true; try { addSettings(); } finally { PARAM_REDO = false; } });
        applyTheme();

        Lampa.Listener.follow('full', onFull);
        Lampa.Listener.follow('activity', onActivity);
        putFirst();
        // Other plugins may register after us, so keep moving to the front
        setTimeout(putFirst, 3000);
        setTimeout(putFirst, 10000);
        window.addEventListener('message', BG.onMessage);
        window.addEventListener('message', YT.onMessage);
        window.addEventListener('keydown', IDLE.onInput, true);
        window.addEventListener('keyup', IDLE.onKeyUp, true);
        window.addEventListener('mousemove', IDLE.onInput, true);
        window.addEventListener('touchstart', IDLE.onInput, true);
        window.addEventListener('wheel', IDLE.onInput, true);
        window.addEventListener('keydown', onColourKey, true);
        setInterval(scanPosters, 700);
        injectN();
        (function () { var st = document.createElement('style'); st.id = 'ln-app-css'; st.textContent = APP_CSS; document.head.appendChild(st); })();
        applyN();
        safe('top10', function () { TOP.load(); })();
        setInterval(function () { TOP.load(); }, 30 * 60000);
        Lampa.Listener.follow('line', onLine);
        setInterval(scanTilesN, 700);
        setInterval(function () { try { TX.poll(); } catch (e) {} }, 300);
        setInterval(function () { try { SHOW.poll(); } catch (e) {} }, 300);
        safe('app', initApp)();
        safe('top rows', addTopRows)();
        safe('moods', addMoods)();
        setInterval(scan, 1000);
        setInterval(checkAway, 400);
        try { if (Lampa.Controller.listener) Lampa.Controller.listener.follow('toggle', function () { setTimeout(checkAway, 0); }); } catch (e) {}

        // Never play the background trailer under a real video
        if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.follow('start', function () { BG.stop(); });

        // Say hello once per version, so it's clear the plugin loaded
        try {
            var raw = Lampa.Storage.get('ln_turbo_saved', '');
            var prev = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
            ['animation', 'advanced_animation'].forEach(function (key) {
                if (prev && prev[key] !== undefined) {
                    Lampa.Storage.set(key, prev[key] !== 'unset' ? prev[key] : key === 'animation');
                    delete prev[key];
                }
            });
            if (raw) Lampa.Storage.set('ln_turbo_saved', JSON.stringify(prev));
        } catch (e) {}

        if (Lampa.Storage.get('ln_version', '') !== VERSION) {
            if (Lampa.Storage.get('ln_glass', '') === 'lite' || Lampa.Storage.get('ln_glass', '') === 'blur') { Lampa.Storage.set('ln_glass', 'modern'); applyTheme(); }
            if (Lampa.Storage.get('ln_trailer_mode', '') === 'youtube') Lampa.Storage.set('ln_trailer_mode', 'clean');
            Lampa.Storage.set('ln_version', VERSION);
            setTimeout(function () { Lampa.Noty.show(t('ln_loaded')); }, 1500);
        }
    });

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
