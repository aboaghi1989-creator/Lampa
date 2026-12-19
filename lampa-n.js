/*!
 * Lampa N v3.41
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

    var VERSION = '3.41';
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

    // start-up timing (ms since the page began loading), shown in Settings \u2192 About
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
            ln_cat: { ru: '\u0411\u043e\u043b\u044c\u0448\u043e\u0439 \u043a\u0430\u0442\u0430\u043b\u043e\u0433', en: 'Bigger catalogue' },
            ln_cat_d: { ru: '\u041d\u0430\u043c\u043d\u043e\u0433\u043e \u0431\u043e\u043b\u044c\u0448\u0435 \u0440\u044f\u0434\u043e\u0432 \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439, \u0432 \u0444\u0438\u043b\u044c\u043c\u0430\u0445 \u0438 \u0441\u0435\u0440\u0438\u0430\u043b\u0430\u0445 (Netflix, Prime Video, Apple TV+, \u0436\u0430\u043d\u0440\u044b, \u0434\u0435\u0441\u044f\u0442\u0438\u043b\u0435\u0442\u0438\u044f\u2026); \u0440\u044f\u0434\u044b \u043d\u0435 \u043a\u043e\u043d\u0447\u0430\u044e\u0442\u0441\u044f \u043d\u0438 \u0432\u043f\u0440\u0430\u0432\u043e, \u043d\u0438 \u0432\u043d\u0438\u0437. \u041c\u0435\u043d\u044f\u0435\u0442\u0441\u044f \u043f\u0440\u0438 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0435\u043c \u043e\u0442\u043a\u0440\u044b\u0442\u0438\u0438 \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u044b.', en: 'Many more rows on Home, Films and Series (Netflix, Prime Video, Apple TV+, genres, decades\u2026); rows never end, to the right or downwards. Takes effect the next time a page opens.' },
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
            ln_player: { ru: '\u041f\u043b\u0435\u0435\u0440', en: 'Player' },
            ln_player_d: { ru: '\u041f\u043b\u0435\u0435\u0440 Lampa N (\u043f\u043e\u043b\u043d\u043e\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e, \u0432\u0441\u0435 \u0444\u043e\u0440\u043c\u0430\u0442\u044b) \u0438\u043b\u0438 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435, \u0432\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u0435 \u0432 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0430\u0445 Lampa. \u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b \u0432\u0441\u0435\u0433\u0434\u0430 \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435.', en: 'The Lampa N player (full quality, all formats), or the app chosen in Lampa settings. Torrents always use the app.' },
            ln_dev: { ru: '\u0420\u0435\u0436\u0438\u043c \u0440\u0430\u0437\u0440\u0430\u0431\u043e\u0442\u0447\u0438\u043a\u0430', en: 'Dev mode' },
            ln_dev_d: { ru: '\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442, \u043a\u0430\u043a\u043e\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a \u0432\u044b\u0431\u0440\u0430\u043d \u0438 \u043f\u043e\u0447\u0435\u043c\u0443: \u043f\u043e\u043a\u0430 \u0444\u0438\u043b\u044c\u043c \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442\u0441\u044f, \u0432 \u043d\u0430\u0447\u0430\u043b\u0435 \u0444\u0438\u043b\u044c\u043c\u0430 \u0438 \u0432\u043c\u0435\u0441\u0442\u0435 \u0441 \u043a\u043d\u043e\u043f\u043a\u0430\u043c\u0438 \u043f\u043b\u0435\u0435\u0440\u0430.', en: 'Shows which source was chosen and why: while a film opens, when it starts and together with the player\u2019s buttons.' },
            ln_lang: { ru: '\u042f\u0437\u044b\u043a / Language', en: 'Language / \u042f\u0437\u044b\u043a' },
            ln_lang_d: { ru: '\u0418\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441, \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f \u0438 \u043e\u043f\u0438\u0441\u0430\u043d\u0438\u044f \u0444\u0438\u043b\u044c\u043c\u043e\u0432, \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b, \u0437\u0432\u0443\u043a \u0438 \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044b. \u041c\u0435\u043d\u044f\u0435\u0442\u0441\u044f \u0441\u0440\u0430\u0437\u0443.', en: 'Interface, film titles and descriptions, trailers, sound and subtitles. Changes at once.' },
            ln_audio: { ru: '\u042f\u0437\u044b\u043a \u0437\u0432\u0443\u043a\u0430', en: 'Sound language' },
            ln_audio_d: { ru: '\u041a\u0430\u043a\u0443\u044e \u0434\u043e\u0440\u043e\u0436\u043a\u0443 \u043f\u043b\u0435\u0435\u0440 \u0438\u0449\u0435\u0442 \u043f\u0435\u0440\u0432\u043e\u0439. \u041d\u0435\u0442 \u0442\u0430\u043a\u043e\u0439: \u0437\u0432\u0443\u043a \u0444\u0438\u043b\u044c\u043c\u0430 \u0432 \u043e\u0440\u0438\u0433\u0438\u043d\u0430\u043b\u0435, \u043f\u043e\u0442\u043e\u043c \u043e\u0441\u0442\u0430\u043b\u044c\u043d\u044b\u0435. \u0412 \u043f\u043b\u0435\u0435\u0440\u0435 \u0432\u0441\u0435\u0433\u0434\u0430 \u043c\u043e\u0436\u043d\u043e \u0432\u044b\u0431\u0440\u0430\u0442\u044c \u0434\u0440\u0443\u0433\u0443\u044e, \u043e\u043d\u0430 \u0437\u0430\u043f\u043e\u043c\u0438\u043d\u0430\u0435\u0442\u0441\u044f \u0434\u043b\u044f \u044d\u0442\u043e\u0433\u043e \u0444\u0438\u043b\u044c\u043c\u0430.', en: 'The track the player looks for first. None in that language: the film\u2019s original sound, then the others. You can always pick another in the player; it is remembered for that film.' },
            ln_audio_same: { ru: '\u041a\u0430\u043a \u044f\u0437\u044b\u043a \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u044f', en: 'Same as Language' },
            ln_audio_orig: { ru: '\u041e\u0440\u0438\u0433\u0438\u043d\u0430\u043b', en: 'Original' },
            ln_first: { ru: '\u041f\u0435\u0440\u0432\u044b\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a', en: 'First source' },
            ln_first_d: { ru: 'MODS\'s: \u043b\u0443\u0447\u0448\u0435\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e, \u043d\u043e \u0437\u0430\u043f\u0443\u0441\u043a \u0434\u043e\u043b\u044c\u0448\u0435. \u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u0437\u0430\u043f\u0443\u0441\u043a: \u0441\u0440\u0430\u0437\u0443 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a, MODS\'s \u0442\u043e\u043b\u044c\u043a\u043e \u0435\u0441\u043b\u0438 \u0431\u043e\u043b\u044c\u0448\u0435 \u043d\u0438\u0447\u0435\u0433\u043e \u043d\u0435\u0442.', en: 'MODS\'s: best quality, slower to start. Fast start: straight to the next source, MODS\'s only when nothing else plays.' },
            ln_first_mods: { ru: 'MODS\'s', en: 'MODS\'s' },
            ln_first_fast: { ru: '\u0411\u044b\u0441\u0442\u0440\u044b\u0439 \u0437\u0430\u043f\u0443\u0441\u043a', en: 'Fast start' },
            ln_second: { ru: '\u0412\u0442\u043e\u0440\u043e\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a', en: 'Second source' },
            ln_second_d: { ru: '\u0418\u0434\u0451\u0442 \u0441\u0440\u0430\u0437\u0443 \u043f\u043e\u0441\u043b\u0435 MODS\'s, \u0430 \u043f\u0440\u0438 \u0431\u044b\u0441\u0442\u0440\u043e\u043c \u0437\u0430\u043f\u0443\u0441\u043a\u0435 \u043f\u0435\u0440\u0432\u044b\u043c.', en: 'Comes right after MODS\'s, or first with Fast start.' },
            ln_third: { ru: '\u0422\u0440\u0435\u0442\u0438\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a', en: 'Third source' },
            ln_third_d: { ru: '\u041e\u0441\u0442\u0430\u043b\u044c\u043d\u044b\u0435 \u0438\u0434\u0443\u0442 \u043f\u043e \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u0443.', en: 'The others follow by quality.' },
            ln_size: { ru: '\u0420\u0430\u0437\u043c\u0435\u0440 \u0444\u0430\u0439\u043b\u0430 MODS\'s', en: 'MODS\'s file size' },
            ln_size_d: { ru: '\u0414\u043b\u044f \u043c\u0435\u0434\u043b\u0435\u043d\u043d\u043e\u0433\u043e \u0438\u043d\u0442\u0435\u0440\u043d\u0435\u0442\u0430: \u0431\u043e\u043b\u044c\u0448\u0438\u0435 \u0444\u0430\u0439\u043b\u044b \u043f\u0440\u043e\u043f\u0443\u0441\u043a\u0430\u044e\u0442\u0441\u044f, \u0431\u0435\u0440\u0451\u0442\u0441\u044f \u0432\u0435\u0440\u0441\u0438\u044f \u043f\u043e\u043c\u0435\u043d\u044c\u0448\u0435 \u0438\u043b\u0438 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0439 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a. \u0420\u0430\u0437\u043c\u0435\u0440 \u0434\u043b\u044f \u0444\u0438\u043b\u044c\u043c\u0430; \u0441\u0435\u0440\u0438\u0438 \u0441\u0447\u0438\u0442\u0430\u044e\u0442\u0441\u044f \u043f\u043e \u0434\u043b\u0438\u043d\u0435 (2 \u0447\u0430\u0441\u0430 = \u0432\u0435\u0441\u044c \u0440\u0430\u0437\u043c\u0435\u0440).', en: 'For slower internet: bigger files are skipped for a smaller version or the next source. Meant for a film; an episode counts by its length (2 hours = the full size).' },
            ln_size_any: { ru: '\u041b\u044e\u0431\u043e\u0439', en: 'Any size' },
            ln_nv_app: { ru: '\u041f\u043b\u0435\u0435\u0440 Lampa N', en: 'Lampa N player' },
            ln_nv_app_d: { ru: '\u0423\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0435\u0442 \u043d\u043e\u0432\u0443\u044e \u0432\u0435\u0440\u0441\u0438\u044e \u043f\u043b\u0435\u0435\u0440\u0430 \u0441 GitHub. \u041d\u0430 \u043d\u043e\u0432\u043e\u043c \u0422\u0412 \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u0435\u0442 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435 Downloader, \u043e\u043d\u043e \u0441\u0430\u043c\u043e \u0441\u043a\u0430\u0447\u0430\u0435\u0442 \u043f\u043b\u0435\u0435\u0440 (\u043d\u0435\u0442 Downloader \u2014 \u043e\u0442\u043a\u0440\u043e\u0435\u0442\u0441\u044f Google Play).', en: 'Installs the newest player from GitHub. On a new TV it opens the Downloader app, which downloads the player by itself (no Downloader yet: Google Play opens on it).' },
            ln_hdr: { ru: '\u042f\u0440\u043a\u043e\u0441\u0442\u044c HDR', en: 'HDR brightness' },
            ln_hdr_d: { ru: '\u0414\u043b\u044f HDR \u0431\u0435\u0437 \u0434\u0430\u043d\u043d\u044b\u0445 \u043e \u044f\u0440\u043a\u043e\u0441\u0442\u0438 (FXpro, ManGo). \u041d\u0430 Dolby Vision \u043d\u0435 \u0432\u043b\u0438\u044f\u0435\u0442.', en: 'For HDR films that come without brightness data (FXpro, ManGo). Dolby Vision is not affected.' },
            ln_hdr_std: { ru: '\u041e\u0431\u044b\u0447\u043d\u0430\u044f', en: 'Standard' },
            ln_hdr_bright: { ru: '\u042f\u0440\u0447\u0435', en: 'Brighter' },
            ln_player_app: { ru: '\u041f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435', en: 'Player app' },
            ln_prop: { ru: '\u041f\u0440\u043e\u043f\u043e\u0440\u0446\u0438\u0438 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430', en: 'Interface proportions' },
            ln_prop_d: { ru: '\u0420\u0430\u0437\u043c\u0435\u0440\u044b \u043c\u0435\u043d\u044e, \u043f\u043b\u0438\u0442\u043e\u043a \u0438 \u0442\u0435\u043a\u0441\u0442\u0430. \u0418\u0441\u0442\u043e\u0447\u043d\u0438\u043a\u0438 \u0438 \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u043d\u0435 \u043c\u0435\u043d\u044f\u044e\u0442\u0441\u044f.', en: 'Sizes of the menu, tiles and text. Sources and playback stay the same.' },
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

    /* \u2500\u2500 the language: one place for the whole app (interface, film data, trailers, sound, subtitles) \u2500\u2500
       Lampa keeps it in its own 'language' setting (its own Settings \u2192 Interface sets it too), so Lampa,
       MODS's and Lampa N always agree and it survives restarts and updates.
       Another language: add it to LANG.list and give LANG.dict[code] the texts, keyed by the English text;
       a text missing there shows in English. */
    var LANG = {
        list: [{ code: 'en', name: 'English' }, { code: 'ru', name: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439' }],
        dict: {},
        has: function (c) { for (var i = 0; i < LANG.list.length; i++) if (LANG.list[i].code === c) return true; return false; },
        // Lampa's other languages (uk, be\u2026) were shown in Russian before: kept so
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

    var APP_CSS = ".n-p-original{--pageBackground:#000;--metaFontSize:1.016vw;--ageFontSize:0.859vw;--ageLineHeight:1.25vw;--navigationHeight:4.688vw;--screenPadding:3.75vw;--avatarSize:2.344vw;--navigationGap:0.469vw;--navigationPillHeight:2.344vw;--navigationPillShift:-1.172vw;--navigationPillRadius:1.172vw;--navigationTabPadding:1.094vw;--navigationFontSize:1.094vw;--navigationIconPadding:0.703vw;--navigationIconSize:1.406vw;--logoFontSize:2.188vw;--menuPopTop:4.375vw;--heroMarginTop:0.312vw;--heroMarginBottom:1.719vw;--heroHeight:32.812vw;--heroTextLeft:2.812vw;--heroTextBottom:2.656vw;--heroTextWidth:36.719vw;--heroTitleFontSize:3.906vw;--heroLogoWidth:25.781vw;--heroLogoHeight:10.156vw;--descriptionFontSize:1.094vw;--heroBadgeRight:1.719vw;--heroBadgeBottom:2.812vw;--buttonHeight:3.125vw;--buttonPadding:1.562vw;--buttonRadius:1.562vw;--buttonFontSize:1.172vw;--buttonIconSize:1.406vw;--buttonFocusedScale:1.04;--badgeHeight:1.875vw;--badgeFontSize:0.938vw;--badgePadding:0.703vw;--verticalSpacing:1.25vw;--rowTitleGap:0.625vw;--rowTitleFontSize:1.25vw;--rowTitleActiveFontSize:1.328vw;--cardGap:0.625vw;--rowInfoTop:1.094vw;--rowInfoWidth:46.875vw;--rowInfoHeight:5.156vw;--closedTileWidth:11.719vw;--closedTileHeight:6.562vw;--closedPosterOpacity:0;--closedNameFontSize:0.859vw;--tileLogoHeight:4.375vw;--top10Width:1.562vw;--top10Height:1.875vw;--top10SmallFontSize:0.469vw;--top10FontSize:0.859vw;--posterWidth:10.938vw;--posterHeight:16.406vw;--backdropWidth:29.141vw;--focusFrame:3px;--titleFontSize:1.719vw;--rankNumberAlign:flex-end;--closedRankFontSize:6.562vw;--closedRankSpacing:-0.469vw;--closedRankWidth:3.594vw;--closedRankShift:-0.469vw;--closedRankPosterWidth:4.375vw;--rankFontSize:16.406vw;--rankWidth:8.75vw;--rankShift:-0.938vw;--chipHeight:2.5vw;--chipPadding:1.25vw;--chipRadius:1.25vw;--chipFontSize:1.094vw;--pageHeadTop:5.312vw;--pageRowsTop:8.75vw;--newsWidth:23.594vw;--newsHeight:13.281vw;--newsTitleFontSize:1.719vw;--holdHeight:8.828vw;--holdTop:2.266vw;--holdStep:12.344vw;--keyboardWidth:19.688vw;--keyboardTop:1.094vw;--keyGap:0.312vw;--keyHeight:2.656vw;--keyFontSize:1.172vw;--genreHeight:2.109vw;--genreRadius:1.094vw;--genreFontSize:1.016vw;--searchGap:3.438vw;--searchTop:0.781vw;--posterHeadMargin:0;--posterHeadFontSize:1.328vw;--searchPosterGap:1.094vw 1.562vw;--searchPosterWidth:14.219vw;--tallPosterRatio:150%;--posterLabelFontSize:0.781vw;--detailsTop:3.594vw;--detailsLeft:5vw;--detailsTextWidth:43.75vw;--detailsTitleFontSize:4.062vw;--detailsLogoHeight:10.156vw;--detailsFontSize:1.172vw;--detailsLineHeight:1.5;--detailsCastFontSize:1.016vw;--detailsMenuWidth:25.781vw;--detailsMenuGap:0.312vw;--detailsButtonHeight:2.969vw;--detailsButtonRadius:1.484vw;--detailsButtonFontSize:1.172vw;--detailsIconSize:1.484vw;--episodeGap:1.719vw;--episodeSpacing:1.562vw;--episodeWidth:18.438vw;--episodeHeight:10.391vw;--episodeLabelFontSize:1.016vw;--episodeTitleFontSize:1.25vw;--episodeTextTop:0.312vw;--episodeFontSize:1.016vw;--seasonsWidth:25.781vw;--seasonsShift:-1.25vw;--seasonsTop:14.375vw;--seasonHeight:4.062vw;--seasonGap:0.312vw;--seasonRadius:0.625vw;--seasonDirection:column;--seasonJustify:center;--seasonFontSize:1.25vw;--seasonCountFontSize:0.938vw;--episodesLeft:34.375vw;--episodesRight:5vw;--episodesTop:3.594vw;--moreLeft:31.25vw;--moreRight:3.125vw;--navigationFocusedScale:none;--seasonAlign:normal;--detailsMetaRight:0px;--detailsCastWrap:normal;--seasonNamePad:0px}\n.n-p-netflix{--pageBackground:#090909;--metaFontSize:1.25vw;--ageFontSize:1.016vw;--ageLineHeight:1.484vw;--navigationHeight:7.031vw;--screenPadding:3.555vw;--avatarSize:2.5vw;--navigationGap:0.312vw;--navigationPillHeight:3.281vw;--navigationPillShift:-1.641vw;--navigationPillRadius:1.641vw;--navigationTabPadding:1.641vw;--navigationFontSize:1.25vw;--navigationIconPadding:0.859vw;--navigationIconSize:1.641vw;--logoFontSize:3.438vw;--menuPopTop:6.25vw;--heroMarginTop:0.352vw;--heroMarginBottom:1.641vw;--heroHeight:40vw;--heroTextLeft:1.641vw;--heroTextBottom:1.719vw;--heroTextWidth:39.062vw;--heroTitleFontSize:4.844vw;--heroLogoWidth:31.25vw;--heroLogoHeight:11.719vw;--descriptionFontSize:1.406vw;--heroBadgeRight:1.562vw;--heroBadgeBottom:1.719vw;--buttonHeight:4.375vw;--buttonPadding:1.953vw;--buttonRadius:2.188vw;--buttonFontSize:1.406vw;--buttonIconSize:1.875vw;--buttonFocusedScale:1;--badgeHeight:2.656vw;--badgeFontSize:1.094vw;--badgePadding:0.859vw;--verticalSpacing:3.203vw;--rowTitleGap:0.742vw;--rowTitleFontSize:1.719vw;--rowTitleActiveFontSize:1.719vw;--cardGap:0.898vw;--rowInfoTop:1.094vw;--rowInfoWidth:53.906vw;--rowInfoHeight:8.203vw;--closedTileWidth:16.211vw;--closedTileHeight:26.367vw;--closedPosterOpacity:1;--closedNameFontSize:1.172vw;--tileLogoHeight:7.031vw;--top10Width:2.422vw;--top10Height:2.969vw;--top10SmallFontSize:0.781vw;--top10FontSize:1.328vw;--posterWidth:16.211vw;--posterHeight:26.367vw;--backdropWidth:46.875vw;--focusFrame:2px;--titleFontSize:2.5vw;--rankNumberAlign:flex-start;--closedRankFontSize:15.938vw;--closedRankSpacing:-1.25vw;--closedRankWidth:7.5vw;--closedRankShift:-0.703vw;--closedRankPosterWidth:16.211vw;--rankFontSize:15.938vw;--rankWidth:7.5vw;--rankShift:-0.703vw;--chipHeight:3.281vw;--chipPadding:1.562vw;--chipRadius:1.641vw;--chipFontSize:1.328vw;--pageHeadTop:7.344vw;--pageRowsTop:11.562vw;--newsWidth:29.375vw;--newsHeight:16.562vw;--newsTitleFontSize:2.031vw;--holdHeight:38.75vw;--holdTop:3.086vw;--holdStep:17.109vw;--keyboardWidth:20.43vw;--keyboardTop:0.312vw;--keyGap:0.242vw;--keyHeight:3.203vw;--keyFontSize:1.484vw;--genreHeight:2.969vw;--genreRadius:1.484vw;--genreFontSize:1.328vw;--searchGap:5.156vw;--searchTop:0.312vw;--posterHeadMargin:0 0 3px;--posterHeadFontSize:1.875vw;--searchPosterGap:0.625vw 0.586vw;--searchPosterWidth:15.391vw;--tallPosterRatio:139.6%;--posterLabelFontSize:1.016vw;--detailsTop:2.656vw;--detailsLeft:3.594vw;--detailsTextWidth:42.969vw;--detailsTitleFontSize:4.375vw;--detailsLogoHeight:8.594vw;--detailsFontSize:1.406vw;--detailsLineHeight:1.45;--detailsCastFontSize:1.172vw;--detailsMenuWidth:30.234vw;--detailsMenuGap:0.242vw;--detailsButtonHeight:3.438vw;--detailsButtonRadius:1.719vw;--detailsButtonFontSize:1.406vw;--detailsIconSize:1.797vw;--episodeGap:2.031vw;--episodeSpacing:1.484vw;--episodeWidth:23.516vw;--episodeHeight:13.203vw;--episodeLabelFontSize:1.25vw;--episodeTitleFontSize:1.406vw;--episodeTextTop:1.719vw;--episodeFontSize:1.172vw;--seasonsWidth:28.438vw;--seasonsShift:0px;--seasonsTop:17.656vw;--seasonHeight:3.32vw;--seasonGap:0.352vw;--seasonRadius:1.641vw;--seasonDirection:row;--seasonJustify:space-between;--seasonFontSize:1.406vw;--seasonCountFontSize:1.172vw;--episodesLeft:39.922vw;--episodesRight:1.25vw;--episodesTop:7.344vw;--moreLeft:27.812vw;--moreRight:2.656vw;--navigationFocusedScale:scale(1.18);--seasonAlign:center;--detailsMetaRight:-18.75vw;--detailsCastWrap:nowrap;--seasonNamePad:0.312vw 0}\nbody.n-app-on .wrap,body.n-app-on .head,body.n-app-on .background{visibility:hidden}\n.n-app{position:fixed;left:0;top:0;right:0;bottom:0;z-index:19;background:var(--pageBackground);color:#fff;font-family:Manrope,Roboto,sans-serif;display:none;overflow:hidden;font-size:1.25vw}\n.n-app.on{display:block}\n.n-app *{box-sizing:border-box}\n.n-meta{display:flex;flex-wrap:wrap;align-items:center;gap:0.312vw 0;font-size:var(--metaFontSize);color:#d4d4d8;font-weight:600}\n.n-meta span+span:before{content:'\\2022';margin:0 0.625vw;color:#a1a1aa;font-weight:400}\n.n-age{border:1px solid #a1a1aa;padding:0 0.391vw;border-radius:3px;font-size:var(--ageFontSize);line-height:var(--ageLineHeight)}\n.n-meta span.n-age{margin-left:0.781vw}\n.n-meta span.n-age:before{content:none}\n.n-meta span.n-age+span:before{content:'\\2022'}\n.n-meta span.n-age+span.n-age:before{content:none}\n.n-meta span.n-age:first-child{margin-left:0}\n.n-hot{color:#fb7185;font-weight:800}\n.n-snap,.n-snap *{transition:none!important}\n\n/* top menu */\n.n-nav{position:absolute;left:0;right:0;top:0;height:var(--navigationHeight);z-index:6;display:flex;align-items:center;padding:0 var(--screenPadding);background:linear-gradient(180deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,0) 100%);transition:opacity .3s}\n.n-nav__left{width:14.062vw;display:flex;align-items:center}\n.n-nav__ava{width:var(--avatarSize);height:var(--avatarSize);border-radius:0.469vw;background:linear-gradient(135deg,#2563eb,#7c3aed);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.172vw;transition:transform .15s,box-shadow .15s}\n.n-nav__ava.is-f{box-shadow:0 0 0 3px #fff;transform:scale(1.08)}\n.n-nav__mid{flex:1;display:flex;justify-content:center;align-items:center;gap:var(--navigationGap);position:relative}\n.n-nav__pill{position:absolute;top:50%;left:0;width:0;height:var(--navigationPillHeight);margin-top:var(--navigationPillShift);border-radius:var(--navigationPillRadius);background:rgba(255,255,255,.2);opacity:0;pointer-events:none;transform-origin:0 50%;transition:background-color .12s}\n.n-nav__pill.is-w{background:#fff}\n.n-nav__tab{position:relative;z-index:1;height:var(--navigationPillHeight);padding:0 var(--navigationTabPadding);border-radius:var(--navigationPillRadius);display:flex;align-items:center;font-size:var(--navigationFontSize);font-weight:700;color:#d4d4d8;white-space:nowrap;transition:color .12s}\n.n-nav__tab--ico{padding:0 var(--navigationIconPadding)}\n.n-nav__tab svg{width:var(--navigationIconSize);height:var(--navigationIconSize)}\n.n-nav__tab.is-cur{color:#fff}\n.n-nav__tab.is-f{color:#000}\n.n-nav__logo{width:14.062vw;text-align:right;font-weight:800;font-size:var(--logoFontSize);color:#e50914;letter-spacing:-1px}\n.n-pop{position:absolute;left:3.438vw;top:var(--menuPopTop);width:19.531vw;padding:0.625vw;border-radius:0.781vw;background:rgba(24,24,27,.96);box-shadow:0 1.406vw 3.906vw rgba(0,0,0,.6);display:none}\n.n-pop-open .n-pop{display:block}\n.n-pop__item{display:flex;align-items:center;gap:0.938vw;height:3.125vw;padding:0 0.938vw;border-radius:0.547vw;font-size:1.172vw;font-weight:600;color:#e4e4e7}\n.n-pop__item svg{width:1.406vw;height:1.406vw}\n.n-pop__item.is-f{background:#fff;color:#000}\n\n.n-view{position:absolute;left:0;top:0;right:0;bottom:0}\n.n-tint{position:absolute;left:0;top:0;right:0;height:56.25vw;opacity:0;transition:opacity .5s ease;pointer-events:none;will-change:opacity}\n.n-tint.on{opacity:1}\n.n-low .n-tint{opacity:0}\n.n-row.is-act .n-tile.is-f .n-tile__name::before,.n-row.is-act .n-rank.is-f .n-tile__name::before{content:attr(data-kind);display:block;margin-bottom:0.391vw;padding-left:0.859vw;font-size:0.625vw;font-weight:800;letter-spacing:3px;line-height:0.859vw;color:#fff;text-shadow:0 1px 0.312vw rgba(0,0,0,.6);background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 16'%3E%3Cpath fill='%23e50914' d='M0 0h3.2l3.6 10.2V0H10v16H6.8L3.2 5.8V16H0z'/%3E%3C/svg%3E\") no-repeat 0 50%/0.547vw 0.859vw}\n/* compact hero while the top bar has the focus (Netflix): description and buttons come in when you go down */\n.n-hero__text,.n-hero__btns{transition:opacity .25s,max-height .3s cubic-bezier(.2,.8,.2,1),margin .3s;max-height:7.031vw}\n.n-in-nav .n-hero__text,.n-in-nav .n-hero__btns{opacity:0;max-height:0;margin-top:0;overflow:hidden}\n.n-pv{position:absolute;left:0;top:0;width:0.781vw;height:0.781vw;overflow:hidden;opacity:0;transition:opacity .45s ease;pointer-events:none}\n.n-pv.on{opacity:1}\n.n-pv__in{position:absolute;left:0;top:0;right:0;bottom:0}\n.n-pv iframe{position:absolute;border:0}\n/* details trailer: a full-screen-size player (sharp, small YouTube bars), zoomed so its bars fall outside */\n.n-dp .n-dp__vid iframe{position:absolute;left:50%;top:50%;width:100vw;height:56.25vw;transform:translate(-50%,-50%) scale(1.27);border:0;pointer-events:none}\n.n-dp .n-dp__vid iframe.is-direct{transform:translate(-50%,-50%)}\n.n-load{position:fixed;left:0;top:0;right:0;bottom:0;z-index:9998;background:#000;display:none;flex-direction:column;align-items:center;justify-content:center;font-family:Manrope,Roboto,sans-serif}\n.n-load.on{display:flex}\n.n-tile.is-play{background:transparent}\n.n-tile.is-play .n-tile__media>img{opacity:0!important;transition:opacity .45s ease}\n.n-rank.is-play .n-rank__box{background:transparent}\n.n-rank.is-play .n-tile__media>img{opacity:0!important;transition:opacity .45s ease}\n.n-hero.is-play{background:transparent}\n.n-hero.is-play .n-hero__bg{opacity:0;transition:opacity .6s ease}\n.n-row__track,.n-scroll{will-change:transform}\n.n-rows{position:absolute;left:0;right:0;top:var(--navigationHeight);bottom:0;overflow:hidden}\n.n-scroll{padding:0 0 18.75vw;transition:transform .27s cubic-bezier(.2,.8,.2,1)}\n.n-rows--page .n-scroll{padding-top:1.094vw}\n.n-empty{color:#a1a1aa;font-size:1.328vw;padding:9.375vw 3.75vw}\n\n/* hero card */\n.n-hero{position:relative;margin:var(--heroMarginTop) var(--screenPadding) var(--heroMarginBottom);height:var(--heroHeight);border-radius:1.094vw;overflow:hidden;background:#111}\n.n-hero__bg,.n-hero__bg img{position:absolute;left:0;top:0;width:100%;height:100%}\n.n-hero__bg img{object-fit:cover;object-position:60% 20%;opacity:0;transition:opacity .7s ease}\n.n-hero__bg img.a{opacity:1}\n.n-hero__bg.to-b img.a{opacity:0}\n.n-hero__bg.to-b img.b{opacity:1}\n.n-hero__vid,.n-tile__vid,.n-dp__vid{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;opacity:0;transition:opacity .6s ease}\n.n-hero.is-play .n-hero__vid{opacity:1}\n.n-hero__vid iframe,.n-tile__vid iframe{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%) scale(1.22);border:0;pointer-events:none}\n.n-hero__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,rgba(0,0,0,.8) 0%,rgba(0,0,0,.45) 32%,rgba(0,0,0,0) 60%),linear-gradient(0deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,0) 40%)}\n.n-hero__n{position:absolute;left:1.406vw;top:1.094vw;color:#e50914;font-weight:800;font-size:1.719vw}\n.n-hero__info{position:absolute;left:var(--heroTextLeft);bottom:var(--heroTextBottom);width:var(--heroTextWidth)}\n.n-hero__title{font-size:var(--heroTitleFontSize);line-height:.95;font-weight:800;letter-spacing:-1.5px;text-transform:uppercase;text-shadow:0 2px 1.25vw rgba(0,0,0,.5)}\n.n-hero__title.has-logo img,.n-dp__title.has-logo img{display:block;max-width:var(--heroLogoWidth);max-height:var(--heroLogoHeight);object-fit:contain;object-position:left bottom;filter:drop-shadow(0 3px 0.938vw rgba(0,0,0,.55))}\n.n-hero__meta{margin-top:1.094vw}\n.n-hero__text{margin-top:0.625vw;font-size:var(--descriptionFontSize);line-height:1.45;color:#f4f4f5;font-weight:500;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 0.469vw rgba(0,0,0,.6);transition:opacity .4s}\n.n-hero__btns{display:flex;gap:0.781vw;margin-top:1.25vw}\n.n-hero__bdgs{position:absolute;right:var(--heroBadgeRight);bottom:var(--heroBadgeBottom);display:flex;gap:0.625vw}\n\n.n-btn{height:var(--buttonHeight);padding:0 var(--buttonPadding);border-radius:var(--buttonRadius);background:rgba(255,255,255,.24);color:#fff;font-weight:700;font-size:var(--buttonFontSize);display:flex;align-items:center;gap:0.625vw;transition:transform .15s ease,background .15s ease,color .15s}\n.n-btn svg{width:var(--buttonIconSize);height:var(--buttonIconSize)}\n.n-btn--main{background:rgba(255,255,255,.24)}\n.n-btn--sm{height:2.656vw;padding:0 1.094vw;font-size:1.016vw;background:#27272a}\n.n-btn.is-f{background:#fff;color:#000;transform:scale(var(--buttonFocusedScale))}\n\n/* badges */\n.n-bdg{display:inline-flex;align-items:center;gap:0.469vw;height:var(--badgeHeight);padding:0 var(--badgePadding);border-radius:0.391vw;background:rgba(20,20,22,.78);font-size:var(--badgeFontSize);font-weight:700;color:#fff;white-space:nowrap}\n.n-bdg i{font-style:normal;width:1.094vw;height:1.25vw;border-radius:2px;background:#e50914;display:inline-flex;align-items:center;justify-content:center;font-size:0.781vw;font-weight:800}\n.n-bdg--soon{background:rgba(20,20,22,.78);color:#fff}\n/* coming to cinemas (icon) or to a streaming service (its app icon, or its white wordmark) */\n.n-bdg svg{width:1.25vw;height:1.25vw;flex:none}\n.n-tile__media .n-bdg img,.n-tile__media .n-strip img{position:static}\n.n-bdg img.n-wl{width:1.25vw;height:1.25vw;border-radius:0.312vw;flex:none;object-fit:cover}\n.n-bdg img.n-wm{height:0.859vw;width:auto;max-width:5vw;flex:none;filter:brightness(0) invert(1)}\n.n-strip svg,.n-strip img{display:inline-block;vertical-align:-2px;margin-right:0.312vw}\n.n-strip svg,.n-strip img.n-wl{width:0.703vw;height:0.703vw;border-radius:2px}\n.n-strip img.n-wm{height:0.547vw;width:auto;max-width:2.188vw;filter:brightness(0) invert(1)}\n.n-news__chip{position:absolute;right:0.781vw;top:0.781vw;height:2.656vw;min-width:2.656vw;border-radius:0.625vw;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 0.312vw 1.094vw rgba(0,0,0,.55)}\n.n-news__chip.is-none{display:none}\n.n-news__chip.is-app img{width:2.656vw;height:2.656vw;object-fit:cover}\n.n-news__chip.is-cinema{background:rgba(10,10,12,.82);color:#fff}\n.n-news__chip.is-cinema svg{width:1.562vw;height:1.562vw}\n.n-news__chip.is-wm{background:rgba(10,10,12,.82);padding:0 0.781vw}\n.n-news__chip.is-wm img{height:1.094vw;width:auto;max-width:7.031vw;filter:brightness(0) invert(1)}\n.n-news__where{margin-top:0.625vw}\n.n-bdg--new{color:#fff}\n\n/* rows */\n.n-row{position:relative;padding-left:var(--screenPadding);margin-bottom:var(--verticalSpacing);contain:layout}\n.n-row__title{margin:0 0 var(--rowTitleGap);font-size:var(--rowTitleFontSize);font-weight:700;color:#a1a1aa;transition:color .25s}\n.n-row__clip{transition:opacity .25s}\n.n-rows .n-row:not(.is-act) .n-row__clip{opacity:.55}\n.n-row__clip{overflow:hidden;margin:-0.469vw 0 -0.469vw -0.469vw;padding:0.469vw 0 0.469vw 0.469vw}\n.n-row__track{display:flex;gap:var(--cardGap);align-items:flex-start;transition:transform .32s cubic-bezier(.2,.8,.2,1)}\n.n-row__info{display:none}\n.n-row.is-act .n-row__info{display:block;margin-top:var(--rowInfoTop);width:var(--rowInfoWidth);min-height:var(--rowInfoHeight)}\n.n-row__info p{margin:0.469vw 0 0;font-size:var(--descriptionFontSize);line-height:1.45;color:#e4e4e7;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n.n-row.is-act .n-row__title{color:#fff;font-size:var(--rowTitleActiveFontSize)}\n\n.n-tile{position:relative;flex:none;width:var(--closedTileWidth);height:var(--closedTileHeight);border-radius:0.469vw;overflow:hidden;background:#18181b}\n.n-tile__media{position:absolute;left:0;top:0;right:0;bottom:0}\n.n-tile__media img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.n-tile__po{opacity:var(--closedPosterOpacity)}\n/* the dark shade under the title is drawn by the picture frame itself (one element less per card, 13 Dec); the red strip,\n   Top 10 corner, tick and progress line are lifted so they stay above the shade as before. No isolation on the frame:\n   it made Right slower on the Chromecast and changed how a playing Top 10 card looks */\n.n-app .n-tile__media::after{content:'';position:absolute;left:0;right:0;bottom:0;height:60%;background:linear-gradient(0deg,rgba(0,0,0,.75),rgba(0,0,0,0));opacity:0;transition:opacity .3s;pointer-events:none}\n.n-app .n-tile__media>.n-strip,.n-app .n-tile__media>.n-t10,.n-app .n-tile__media>.n-tick,.n-app .n-tile__media>.n-prog{z-index:1}\n.n-tile__name{position:absolute;left:0.625vw;right:0.625vw;bottom:0.469vw;font-weight:800;font-size:var(--closedNameFontSize);line-height:1.1;text-transform:uppercase;text-shadow:0 1px 0.469vw rgba(0,0,0,.9)}\n.n-tile__name.has-logo{bottom:1.094vw}\n.n-tile__name.has-logo img{position:static;width:auto;height:auto;display:block;max-width:58%;max-height:var(--tileLogoHeight);object-fit:contain;object-position:left bottom;filter:drop-shadow(0 2px 0.625vw rgba(0,0,0,.6))}\n.n-tile__bdgs{position:absolute;right:0.938vw;bottom:1.094vw;display:none;gap:0.469vw}\n.n-strip{position:absolute;left:0;right:0;bottom:0;height:1.094vw;line-height:1.094vw;background:#e50914;font-size:0.625vw;font-weight:800;letter-spacing:.0.312vw;text-align:center;text-transform:uppercase}\n.n-strip--soon{background:rgba(0,0,0,.78)}\n.n-strip--top,.n-strip--wk{display:none}\n.has-strip .n-tile__name{bottom:1.406vw}\n.n-t10{position:absolute;right:0;top:0;width:var(--top10Width);height:var(--top10Height);background:#e50914;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;font-weight:800}\n.n-t10 span{font-size:var(--top10SmallFontSize)}\n.n-t10 b{font-size:var(--top10FontSize)}\n.n-tick{position:absolute;left:0.469vw;top:0.469vw;width:1.406vw;height:1.406vw;border-radius:0.703vw;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center}\n.n-tick svg{width:0.938vw;height:0.938vw}\n.n-prog{position:absolute;left:0.625vw;right:0.625vw;bottom:0.312vw;height:3px;border-radius:2px;background:rgba(255,255,255,.3)}\n.n-prog i{display:block;height:3px;border-radius:2px;background:#e50914}\n\n/* the row in focus: posters, and one wide tile */\n/* each title in the focused row is its own GPU layer: when the wide tile opens, the posters beside it\n   are moved, not redrawn, so the opening stays smooth on slow TVs */\n.n-row.is-act .n-tile,.n-row.is-act .n-rank{will-change:transform}\n.n-row.is-act .n-tile{width:var(--posterWidth);height:var(--posterHeight);transition:width .24s cubic-bezier(.25,.8,.25,1)}\n.n-row.is-act .n-tile .n-tile__po{opacity:1;transition:opacity .2s}\n.n-row.is-act .n-tile .n-tile__name,.n-row.is-act .n-tile .n-strip,.n-row.is-act .n-tile .n-t10{opacity:0}\n.n-row.is-act .n-tile.is-f{width:var(--backdropWidth);box-shadow:0 0 0 var(--focusFrame) #fff;border-radius:0.625vw}\n.n-row.is-act .n-tile.is-f .n-tile__po{opacity:0}\n.n-row.is-act .n-tile.is-f .n-tile__name{opacity:1;left:1.25vw;right:40%;bottom:1.25vw;font-size:var(--titleFontSize);line-height:1}\n.n-row.is-act .n-tile.is-f .n-tile__media::after{opacity:1}\n.n-row.is-act .n-tile.is-f .n-tile__bdgs{display:flex}\n.n-row.is-act .n-tile.is-f .n-tick{opacity:1}\n/* Netflix move: the new title's picture and its description fade in inside the fixed frame */\n@keyframes nIn{from{opacity:.25}to{opacity:1}}\n.n-row.is-act .n-tile.n-in .n-tile__media,.n-row.is-act .n-rank.n-in .n-rank__box .n-tile__media{animation:nIn .2s ease-out}\n.n-row.is-act .n-row__info.n-in{animation:nIn .2s ease-out}\n.n-row.is-act .n-tile.is-f,.n-row.is-act .n-rank.is-f{z-index:2}\n.n-tile.is-play .n-tile__vid{opacity:1}\n.n-tile__name,.n-tile__bdgs{z-index:1}\n.n-tile.is-play .n-tile__media::after{opacity:.6}\n\n/* Top 10 rows */\n.n-rank{position:relative;flex:none;display:flex;align-items:var(--rankNumberAlign)}\n.n-rank__num{font-weight:800;line-height:.8;color:#000;-webkit-text-stroke:2px #71717a;font-size:var(--closedRankFontSize);letter-spacing:var(--closedRankSpacing);min-width:var(--closedRankWidth);text-align:right;margin-right:var(--closedRankShift);position:relative;z-index:0}\n.n-rank__box{position:relative;z-index:1;width:var(--closedRankPosterWidth);height:var(--closedTileHeight);border-radius:0.391vw;overflow:hidden;background:#18181b}\n.n-rank .n-tile__po{opacity:1}\n.n-rank .n-tile__bd,.n-rank .n-tile__name{opacity:0}\n.n-row.is-act .n-rank__num{font-size:var(--rankFontSize);min-width:var(--rankWidth);letter-spacing:-1.25vw;-webkit-text-stroke:3px #a1a1aa;margin-right:var(--rankShift)}\n.n-row.is-act .n-rank__box{width:var(--posterWidth);height:var(--posterHeight);transition:width .24s cubic-bezier(.25,.8,.25,1)}\n.n-row.is-act .n-rank.is-f .n-rank__box{width:var(--backdropWidth);box-shadow:0 0 0 var(--focusFrame) #fff;border-radius:0.625vw}\n.n-row.is-act .n-rank.is-f .n-rank__num{-webkit-text-stroke-color:#fff}\n/* \"10\" (Tony's photo, 13 Dec): two digits were 90 px wider than the others, so with the card kept in its place the \"1\"\n   went off the screen's left edge. Netflix's way: the digits sit closer and the 0 tucks further behind the card; the\n   item keeps the width of the others, so the card before it stays out of sight */\n.n-rank--2 .n-rank__num{letter-spacing:calc(var(--closedRankSpacing) - .2em);margin-right:calc(var(--closedRankShift) - .12em);min-width:calc(var(--closedRankWidth) + .12em)}\n.n-row.is-act .n-rank--2 .n-rank__num{letter-spacing:calc(-1.25vw - .2em);margin-right:calc(var(--rankShift) - .12em);min-width:calc(var(--rankWidth) + .12em)}\n/* while a trailer plays the card is see-through (the video is underneath), so the part of the number behind the card\n   is cut off there instead of showing inside the trailer */\n.n-rank.is-play .n-rank__num{clip-path:polygon(-50% -50%,calc(100% + var(--rankShift)) -50%,calc(100% + var(--rankShift)) 150%,-50% 150%)}\n.n-rank--2.is-play .n-rank__num{clip-path:polygon(-50% -50%,calc(100% + var(--rankShift) - .12em) -50%,calc(100% + var(--rankShift) - .12em) 150%,-50% 150%)}\n.n-row.is-act .n-rank.is-f .n-tile__po{opacity:0}\n.n-row.is-act .n-rank.is-f .n-tile__bd,.n-row.is-act .n-rank.is-f .n-tile__name{opacity:1}\n.n-row.is-act .n-rank.is-f .n-tile__name{left:1.25vw;right:40%;bottom:1.25vw;font-size:var(--titleFontSize);line-height:1}\n.n-row.is-act .n-rank.is-f .n-tile__media::after{opacity:1}\n.n-row.is-act .n-rank.is-f .n-tile__bdgs{display:flex}\n.n-rank.is-play .n-tile__vid{opacity:1}\n.n-rank .n-tile__media img{transition:opacity .25s}\n\n/* chips (New & popular, seasons) */\n.n-chips{display:flex;gap:0.625vw;flex-wrap:nowrap;overflow:hidden;padding:0.312vw 0.781vw;margin:-0.312vw -0.781vw}\n/* the focused chip grows 5%: the padding (taken back by the margin, so nothing moves) keeps it from being cut flat on the left */\n.n-chip{height:var(--chipHeight);padding:0 var(--chipPadding);border-radius:var(--chipRadius);background:rgba(255,255,255,.14);font-size:var(--chipFontSize);font-weight:700;white-space:nowrap;display:flex;align-items:center;transition:transform .15s}\n.n-chip.is-on{background:rgba(255,255,255,.32)}\n.n-chip.is-f{background:#fff;color:#000;transform:scale(1.05)}\n.n-ghead{position:absolute;left:var(--screenPadding);top:var(--pageHeadTop);right:3.75vw;z-index:2}\n.n-pagewrap .n-rows{top:var(--pageRowsTop)}\n/* New & popular: the first card's white frame sits 3px above it; the list starts 0.312vw higher with 0.312vw of room,\n   so the frame is not cut off at the top and nothing moves */\n.n-pagewrap .n-rows--np{top:calc(var(--pageRowsTop) - 0.312vw)}\n.n-rows--np .n-scroll{padding-top:0.312vw}\n\n/* New & popular */\n.n-news{display:flex;gap:1.719vw;align-items:stretch;margin:0 var(--screenPadding) 1.406vw;padding-right:1.562vw}\n.n-news__date{width:5vw;flex:none;text-align:center;padding-top:0.312vw}\n.n-news__date span{display:block;font-size:1.016vw;font-weight:700;color:#a1a1aa;text-transform:uppercase}\n.n-news__date b{font-size:2.969vw;font-weight:800;line-height:1}\n.n-news__num{width:5vw;flex:none;font-size:6.25vw;font-weight:800;line-height:.9;color:#000;-webkit-text-stroke:2px #71717a;text-align:center}\n.n-news__img{width:var(--newsWidth);height:var(--newsHeight);flex:none;border-radius:0.625vw;overflow:hidden;position:relative;background:#18181b;transition:box-shadow .15s ease}\n.n-news__img img{width:100%;height:100%;object-fit:cover}\n.n-news__img .n-tile__name{font-size:1.094vw;bottom:0.781vw;left:0.938vw}\n.n-news__img.is-f{box-shadow:0 0 0 3px #fff}\n.n-news__txt{flex:1;min-width:0;padding-top:0.312vw}\n.n-news__when{font-size:1.016vw;font-weight:800;color:#fb7185;min-height:1.406vw}\n.n-news__title{font-size:var(--newsTitleFontSize);font-weight:800;margin:0.312vw 0 0.469vw}\n.n-news__txt p{margin:0.625vw 0 0;font-size:var(--descriptionFontSize);line-height:1.5;color:#d4d4d8;max-width:43.75vw;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.n-news__btns{display:flex;gap:0.781vw;margin-top:0.781vw}\n\n/* search */\n.n-sw{position:absolute;left:var(--screenPadding);right:0;top:var(--navigationHeight);bottom:0;display:flex}\n.n-kbw{width:var(--keyboardWidth);flex:none;padding-top:var(--keyboardTop);animation:nFade .2s ease-out}\n.n-kb__input{height:3.125vw;font-size:1.484vw;font-weight:700;display:flex;align-items:center;justify-content:flex-end;white-space:nowrap;overflow:hidden;border-bottom:2px solid #fff;margin-bottom:0.938vw;direction:ltr}\n.n-kb__input.is-empty{justify-content:flex-start;border-color:#3f3f46}\n.n-kb__input em{font-style:normal;font-size:1.094vw;font-weight:600;color:#a1a1aa}\n.n-kb__input:not(.is-empty){justify-content:flex-start}\n.n-kb__input i{width:2px;height:1.562vw;margin-left:3px;background:#e50914;flex:none}\n.n-kb__fn{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--keyGap)}\n.n-kb__keys{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:var(--keyGap);margin-top:var(--keyGap)}\n.n-key{height:var(--keyHeight);border-radius:0.312vw;background:#1f1f22;color:#d4d4d8;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:var(--keyFontSize)}\n.n-key svg{width:1.484vw;height:1.484vw}\n.n-key--wide{font-size:0.938vw;background:#2c2c30}\n.n-key.is-f{background:#fff;color:#000}\n.n-kb__gen{margin-top:0.938vw}\n.n-kb__g{height:var(--genreHeight);padding:0 0.781vw;margin-left:-0.781vw;border-radius:var(--genreRadius);display:inline-flex;align-items:center;font-size:var(--genreFontSize);font-weight:700;color:#a1a1aa;white-space:nowrap;clear:both;float:left}\n.n-kb__g.is-f{background:#fff;color:#000}\n.n-sres{position:relative;flex:1;min-width:0;margin-left:var(--searchGap);animation:nFade .3s ease-out .25s backwards}\n.n-sres .n-rows{top:var(--searchTop)}\n.n-sres .n-scroll{padding:0.625vw 3.75vw 9.375vw 0.312vw}\n.n-grid{display:flex;flex-wrap:wrap;gap:0.938vw;margin-bottom:1.875vw}\n.n-grid .n-row__title{width:100%}\n.n-grid .n-tile{width:calc(33.3% - 0.625vw);height:auto;padding-top:calc(18.7% - 0.312vw);transition:box-shadow .15s ease}\n.n-grid .n-tile.is-f{box-shadow:0 0 0 3px #fff;z-index:1}\n.n-grid .n-tile .n-tile__name{font-size:0.938vw}\n.n-people__list{display:flex;gap:1.406vw;flex-wrap:wrap}\n.n-person{width:7.031vw;text-align:center;font-size:0.938vw;color:#a1a1aa}\n.n-person img{width:5.625vw;height:5.625vw;border-radius:2.812vw;object-fit:cover;display:block;margin:0 auto 0.469vw;background:#27272a}\n.n-person.is-f img{box-shadow:0 0 0 3px #fff}\n.n-person.is-f{color:#fff}\n\n/* details page */\n.n-over{position:absolute;left:0;top:0;right:0;bottom:0;z-index:8;background:#000;opacity:0;pointer-events:none;transition:opacity .3s ease}\n.n-over.on{opacity:1}\n.n-over-open .n-nav{opacity:0}\n.n-dp{position:absolute;left:0;top:0;right:0;bottom:0}\n.n-dp__media{position:absolute;left:24%;top:0;right:0;height:100%}\n.n-dp__media img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%}\n.n-dp.is-play .n-dp__vid{opacity:1}\n.n-dp__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,#000 0%,#000 24%,rgba(0,0,0,.75) 40%,rgba(0,0,0,0) 70%),linear-gradient(0deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,0) 35%);transition:opacity .8s}\n.n-dp__rows{top:0}\n.n-dp .n-scroll{padding-bottom:4.688vw}\n.n-dp__top{padding:var(--detailsTop) 0 0 var(--detailsLeft);transition:opacity .8s}\n.n-dp__info{width:var(--detailsTextWidth)}\n.n-dp__n{display:flex;align-items:center;gap:0.625vw;font-size:0.938vw;font-weight:800;letter-spacing:2px;color:#d4d4d8}\n.n-dp__n b{color:#e50914;font-size:1.562vw;letter-spacing:0}\n.n-dp__rates{display:flex;align-items:center;gap:0.625vw;margin-left:0.469vw;letter-spacing:0;font-weight:700;white-space:nowrap}\n.n-dp__rates em{font-style:normal;margin-right:0.312vw}\n.n-dp__rates em b{font-size:inherit}\n.n-dp__title{margin-top:0.625vw;font-size:var(--detailsTitleFontSize);line-height:.95;font-weight:800;letter-spacing:-1.5px;text-transform:uppercase}\n.n-dp__title.has-logo img{max-width:29.688vw;max-height:var(--detailsLogoHeight)}\n.n-dp__meta{margin-top:1.094vw;margin-right:var(--detailsMetaRight)}\n.n-dp__cast div{white-space:var(--detailsCastWrap);overflow:hidden;text-overflow:ellipsis}\n.n-dp__bdgs{display:flex;gap:0.625vw;margin-top:0.781vw}\n.n-dp__bdgs:empty{display:none}\n.n-dp__text{margin:0.938vw 0 0;font-size:var(--detailsFontSize);line-height:var(--detailsLineHeight);color:#f4f4f5;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}\n.n-dp__cast{margin-top:0.781vw;font-size:var(--detailsCastFontSize);line-height:1.55;color:#e4e4e7}\n.n-dp__cast i{font-style:normal;color:#a1a1aa}\n.n-dp__menu{margin-top:1.406vw;width:var(--detailsMenuWidth);display:flex;flex-direction:column;gap:var(--detailsMenuGap)}\n.n-mi{height:var(--detailsButtonHeight);padding:0 1.25vw;border-radius:var(--detailsButtonRadius);display:flex;align-items:center;gap:1.094vw;font-size:var(--detailsButtonFontSize);font-weight:700;color:#e4e4e7;transition:background .15s,color .15s}\n.n-mi svg{width:var(--detailsIconSize);height:var(--detailsIconSize);flex:none}\n.n-mi.is-f{background:#fff;color:#000}\n.n-dp.is-cinema .n-dp__top{opacity:0}\n.n-dp.is-cinema .n-dp__shade{opacity:.15}\n.n-dp.is-cinema .n-dp__media{left:0}\n.n-dp__media{transition:left .9s cubic-bezier(.2,.8,.2,1)}\n.n-dp.is-eps .n-dp__rows{opacity:0}\n\n/* episodes */\n.n-eps{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,rgba(0,0,0,.97) 0%,rgba(0,0,0,.9) 60%,rgba(0,0,0,.75) 100%);display:none}\n.n-eps.on{display:block}\n.n-eps__head{position:absolute;left:5vw;top:3.125vw}\n.n-eps__title{font-size:2.344vw;font-weight:800;letter-spacing:-.0.391vw}\n.n-eps__rows{top:7.5vw}\n.n-eps__seasons{padding:0 5vw 0.781vw}\n.n-eps__list{padding:0 5vw}\n.n-ep{display:flex;gap:var(--episodeGap);align-items:flex-start;padding:0;margin-bottom:var(--episodeSpacing)}\n.n-ep__img{position:relative;width:var(--episodeWidth);height:var(--episodeHeight);flex:none;border-radius:0.469vw;background:#18181b}\n.n-ep__img img{width:100%;height:100%;object-fit:cover;border-radius:0.469vw;display:block}\n.n-ep__img>i{position:absolute;left:0;right:0;bottom:0;height:4.688vw;border-radius:0 0 0.469vw 0.469vw;background:linear-gradient(0deg,rgba(0,0,0,.8),rgba(0,0,0,0))}\n.n-ep__img em{position:absolute;left:0.781vw;bottom:0.781vw;font-style:normal;font-size:var(--episodeLabelFontSize);font-weight:800}\n.n-ep.is-f .n-ep__img{box-shadow:0 0 0 3px #000,0 0 0 0.469vw #fff}\n.n-ep__txt{flex:1;min-width:0;padding-top:var(--episodeTextTop);opacity:.6;transition:opacity .15s}\n.n-ep.is-f .n-ep__txt{opacity:1}\n.n-ep__txt b{display:block;font-size:var(--episodeTitleFontSize);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.n-ep__txt p{margin:0.469vw 0 0;font-size:var(--episodeFontSize);color:#d4d4d8;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}\n.n-ep__txt span{display:block;margin-top:0.391vw;font-size:var(--episodeFontSize);font-weight:600;color:#a1a1aa}\n.n-ep--sk{height:var(--episodeHeight);position:relative}\n.n-ep--sk:before{content:'';width:var(--episodeWidth);height:var(--episodeHeight);border-radius:0.469vw;background:#18181b;flex:none}\n.n-ep--sk:after{content:'';width:21.875vw;height:1.25vw;margin-top:0.469vw;border-radius:0.312vw;background:#18181b}\n\n/* start screen */\n.n-splash{position:absolute;left:0;top:0;right:0;bottom:0;z-index:30;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .25s ease}\n.n-splash.off{opacity:0;pointer-events:none}\n.n-splash__n{font-weight:800;font-size:9.375vw;color:#e50914;letter-spacing:-0.312vw;line-height:1;animation:nPulse 1.6s ease-in-out infinite}\n.n-splash__spin{margin-top:2.344vw;width:2.656vw;height:2.656vw;border-radius:50%;border:3px solid rgba(229,9,20,.2);border-top-color:#e50914;animation:nSpin .9s linear infinite}\n@keyframes nSpin{to{transform:rotate(360deg)}}\n@keyframes nPulse{50%{transform:scale(.94);opacity:.85}}\n\n/* screensaver */\n.n-saver{position:absolute;left:0;top:0;right:0;bottom:0;z-index:20;background:#000;opacity:0;pointer-events:none;transition:opacity .8s ease}\n.n-saver.on{opacity:1}\n.n-saver__stage{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden}\n.n-saver__img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.8s cubic-bezier(.4,0,.2,1);will-change:transform,opacity;transform:scale(1.08)}\n.n-saver__img.on{opacity:1}\n@keyframes nKb1{from{transform:scale(1.05) translate3d(-1.2%,.4%,0)}to{transform:scale(1.15) translate3d(1.2%,-1%,0)}}\n@keyframes nKb2{from{transform:scale(1.15) translate3d(1%,1%,0)}to{transform:scale(1.05) translate3d(-1%,-.2%,0)}}\n@keyframes nKb3{from{transform:scale(1.07) translate3d(1.6%,-.6%,0)}to{transform:scale(1.13) translate3d(-1.6%,.6%,0)}}\n@keyframes nKb4{from{transform:scale(1.13) translate3d(0,-1.2%,0)}to{transform:scale(1.05) translate3d(.6%,1%,0)}}\n@keyframes nBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}\n.n-saver__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(0deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,0) 45%),linear-gradient(90deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 40%)}\n.n-saver__clock{position:absolute;right:4.688vw;top:3.438vw;text-align:right}\n.n-saver__time{font-size:5vw;font-weight:300;line-height:1;letter-spacing:-2px}\n.n-saver__date{font-size:1.25vw;color:#d4d4d8;margin-top:0.469vw;text-transform:capitalize}\n.n-saver__info{position:absolute;left:4.688vw;bottom:4.219vw;width:48.438vw;opacity:0;transform:translate3d(0,1.406vw,0);transition:opacity .8s ease,transform 1s cubic-bezier(.2,.8,.2,1)}\n.n-saver__info.in{opacity:1;transform:translate3d(0,0,0)}\n.n-saver__title.has-logo{margin:1.094vw 0 1.25vw}\n.n-saver__title img{display:block;max-width:35.938vw;max-height:10.938vw;object-fit:contain;object-position:left bottom;filter:drop-shadow(0 0.312vw 1.406vw rgba(0,0,0,.6))}\n.n-saver__bar{margin-top:1.406vw;width:9.375vw;height:3px;border-radius:2px;background:rgba(255,255,255,.22);overflow:hidden}\n.n-saver__bar i{display:block;height:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}\n.n-saver__label{font-size:1.016vw;font-weight:800;letter-spacing:2px;color:#fb7185;text-transform:uppercase}\n.n-saver__title{font-size:4.375vw;line-height:.95;font-weight:800;letter-spacing:-2px;text-transform:uppercase;margin:0.781vw 0 1.094vw}\n\n@media (prefers-reduced-motion:reduce){.n-app *{transition:none!important;animation:none!important}}\n\nbody.ln-n .player-panel__position{background:#e50914!important}\nbody.ln-n .player-panel__position>div{background:#e50914!important;box-shadow:0 0 0 .3em rgba(229,9,20,.35)}\nbody.ln-n .player-panel__peding{background:rgba(255,255,255,.35)!important}\nbody.ln-n .player-panel .button.focus,body.ln-n .player-panel__playpause.focus{background:#fff!important;color:#000!important;border-radius:50%}\nbody.ln-n .player-info__name,body.ln-n .player-info{font-family:Manrope,Roboto,sans-serif}\n\n.n-tor__for{color:#a1a1aa;font-weight:600;font-size:1.562vw;margin-left:0.781vw}\n.n-chip--sort{margin-left:1.094vw;background:rgba(255,255,255,.08)}\n.n-tor__list{padding:0 5vw}\n.n-tor__wait{display:flex;align-items:center;gap:1.25vw;color:#a1a1aa;font-size:1.25vw;padding:3.125vw 0}\n.n-tor__wait .n-splash__spin{margin:0;width:2.031vw;height:2.031vw}\n.n-tr{display:flex;align-items:center;gap:1.406vw;padding:0.938vw 1.25vw;margin-top:0.625vw;border-radius:0.625vw;max-width:84.375vw;background:rgba(255,255,255,.04);transition:background .15s}\n.n-tr.is-f{background:#fff;color:#000}\n.n-tr__q{width:5.469vw;flex:none;height:3.125vw;border-radius:0.469vw;background:#27272a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.094vw;color:#fff}\n.n-tr__q.is-4k{background:#e50914}\n.n-tr__txt{flex:1;min-width:0}\n.n-tr__txt b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:1.094vw;line-height:1.35;font-weight:700}\n.n-tr__txt .n-meta{margin-top:0.312vw;font-size:0.938vw}\n.n-tr.is-f .n-meta{color:#3f3f46}\n.n-tr__side{width:9.375vw;flex:none;text-align:right}\n.n-tr__size{font-weight:800;font-size:1.25vw}\n.n-tr__seed{margin-top:3px;font-size:1.016vw;font-weight:700;color:#4ade80}\n.n-tr__seed i{font-style:normal;font-size:0.781vw;margin-right:3px}\n.n-tr__seed em{font-style:normal;color:#a1a1aa;margin-left:0.469vw}\n.n-tr.is-f .n-tr__seed{color:#15803d}\n\n/* settings */\n.n-set{position:absolute;left:0;top:var(--navigationHeight);right:0;bottom:0}\n.n-set__side{position:absolute;left:0;top:0;bottom:0;width:26.562vw;padding:1.406vw 0 0 4.688vw;border-right:1px solid #1f1f23}\n.n-set__side h1{margin:0 0 1.719vw;font-size:2.344vw;font-weight:800;letter-spacing:-.0.391vw}\n.n-set__group{height:3.438vw;display:flex;align-items:center;padding:0 1.094vw;margin-left:-1.094vw;width:17.969vw;border-radius:0.469vw;font-size:1.328vw;font-weight:600;color:#d4d4d8}\n.n-set__group.is-on{color:#fff;background:rgba(255,255,255,.1)}\n.n-set__group.is-f{background:#fff;color:#000;font-weight:800}\n.n-set__ver{position:absolute;left:4.688vw;bottom:2.344vw;font-size:1.016vw;color:#71717a}\n.n-set__main{position:absolute;left:31.25vw;right:6.25vw;top:1.406vw;bottom:0}\n.n-set__main h2{margin:0 0 0.469vw;font-size:1.719vw;font-weight:800}\n.n-set__main p{margin:0 0 1.25vw;font-size:1.094vw;color:#a1a1aa;min-height:1.406vw}\n.n-set__rows{top:6.25vw}\n.n-set__rows .n-scroll{padding-bottom:6.25vw}\n.n-set__row{display:flex;align-items:center;gap:1.562vw;padding:1.094vw 1.406vw;border-radius:0.469vw;background:#151518;margin-bottom:0.469vw}\n.n-set__row.is-f{background:#fff;color:#000}\n.n-set__txt{flex:1;min-width:0}\n.n-set__txt b{display:block;font-size:1.25vw;font-weight:700}\n.n-set__txt span{display:block;font-size:1.016vw;color:#a1a1aa;margin-top:3px}\n.n-set__row.is-f .n-set__txt span{color:#52525b}\n.n-set__row em{font-style:normal;font-size:1.172vw;font-weight:800;white-space:nowrap}\n.n-set__row em.is-on{color:#4ade80}\n.n-set__row em.is-off{color:#a1a1aa}\n.n-set__row.is-f em.is-on{color:#15803d}\n.n-set__about{padding:0.469vw 0}\n.n-set__big{font-size:2.656vw;font-weight:800;letter-spacing:-1px}\n.n-set__about p{margin:0.781vw 0 1.719vw;font-size:1.172vw;color:#d4d4d8;max-width:43.75vw}\n.n-set__about p.n-set__tm{margin-top:-0.938vw;font-size:0.938vw;color:#71717a}\n.n-set__btns{display:flex;gap:0.781vw}\n\n/* Lampa's player, Netflix style (Lampa N on) */\nbody.ln-n .player-info{background:linear-gradient(180deg,rgba(0,0,0,.8) 0%,rgba(0,0,0,0) 100%)!important;font-family:Manrope,Roboto,sans-serif}\nbody.ln-n .player-info__body::before{content:var(--ln-watching,'');display:block;font-size:1.1em;font-weight:600;color:#a1a1aa}\nbody.ln-n .player-info__title{font-weight:800!important;letter-spacing:-.02em;font-size:2.3em!important}\nbody.ln-n .player-info__name{color:#d4d4d8;font-size:1.25em!important;margin-top:.2em!important}\nbody.ln-n .player-panel{background:linear-gradient(0deg,rgba(0,0,0,.88) 0%,rgba(0,0,0,.5) 55%,rgba(0,0,0,0) 100%)!important;font-family:Manrope,Roboto,sans-serif}\nbody.ln-n .player-panel__timeline{height:.35em!important;background:rgba(255,255,255,.25)!important}\nbody.ln-n .player-panel__peding{background:rgba(255,255,255,.4)!important}\nbody.ln-n .player-panel__position>div:after{display:block!important;background:#e50914!important;width:1.1em!important;height:1.1em!important;box-shadow:0 0 0 .3em rgba(229,9,20,.35)}\nbody.ln-n .player-panel__timenow,body.ln-n .player-panel__timeend{font-weight:700}\nbody.ln-n .player-panel__timeend{color:#a1a1aa}\nbody.ln-n .player-panel__box-buttons{background:transparent!important;gap:.5em}\nbody.ln-n .player-panel .button{background:rgba(255,255,255,.12)!important;color:#fff!important;transition:transform .15s,background .15s}\nbody.ln-n .player-panel .button.focus{background:#fff!important;color:#000!important;transform:scale(1.08)}\nbody.ln-n .player-panel__playpause{background:#fff!important;color:#000!important;font-size:1.6em!important}\nbody.ln-n .player-panel__playpause.focus{box-shadow:0 0 0 .25em rgba(255,255,255,.3)}\nbody.ln-n .player-panel__quality{width:auto!important;padding:0 1.1em!important;border-radius:2em!important;font-weight:800}\nbody.ln-n .player-panel .tooltip{font-weight:700}\n/* Lampa's own notices, Netflix style: a dark toast bottom centre (was a mint-green bar) */\nbody.ln-n .noty{left:50%;right:auto;bottom:3.125vw;min-width:28.125vw;max-width:59.375vw;border-radius:0.938vw;background:rgba(24,24,27,.95);color:#fff;transform:translate(-50%,180%);box-shadow:0 0.781vw 2.344vw rgba(0,0,0,.6);border-left:0.312vw solid #e50914}\nbody.ln-n .noty--visible{transform:translate(-50%,0)}\nbody.ln-n .noty__body{padding:1.094vw 1.719vw;text-align:left}\nbody.ln-n .noty__text{font-size:1.172vw;font-weight:600}\n/* Lampa's \"working\u2026\" pill sat over the N avatar: bottom right inside Lampa N */\nbody.n-app-on .processing{left:auto!important;top:auto!important;right:3.75vw!important;bottom:2.188vw!important;z-index:30!important}\nbody.n-app-on .processing>div{background:rgba(24,24,27,.92)!important;color:#e4e4e7!important;box-shadow:0 0.469vw 1.562vw rgba(0,0,0,.5)}\n/* \u2500\u2500 MODS's pages in the approved preview design (artboards MODS and MODSVoice) \u2500\u2500 */\nbody.ln-n.ln-mods .head{opacity:0;transition:opacity .2s}\nbody.ln-n.ln-mods.ln-mods-head .head{opacity:1}\n/* the clock bar is hidden on MODS's pages: its space goes to the page (shown again with the bar when it has focus) */\nbody.ln-n.ln-mods:not(.ln-mods-head) .wrap__content{padding-top:0!important}\n/* the film's picture: a layer inside MODS's page, added only once MODS's has built the page */\nhtml body.ln-n.ln-mods-ready .activity--active{position:relative;background-color:#000!important}\nhtml body.ln-n.ln-mods-ready .activity--active .activity__body{position:relative;z-index:1;background:transparent!important;background-color:transparent!important}\n.ln-mods-bg{position:absolute;left:0;top:0;right:0;bottom:0;z-index:0;pointer-events:none;background:#000}\n.ln-mods-bg i{position:absolute;left:34%;top:0;right:0;bottom:0;background:center 20%/cover no-repeat}\n.ln-mods-bg:after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,#000 0%,#000 30%,rgba(0,0,0,.82) 48%,rgba(0,0,0,.35) 100%),linear-gradient(0deg,rgba(0,0,0,.9) 0%,rgba(0,0,0,.6) 55%,rgba(0,0,0,0) 80%)}\nbody.ln-mods .explorer,body.ln-mods .explorer *{font-family:Manrope,Roboto,Arial,sans-serif}\n/* title block */\n.ln-mods-list{position:relative}\n.ln-mods-list .explorer__left{position:absolute!important;left:0;top:0;width:100%!important;height:auto!important;z-index:2}\n.ln-mods-list .explorer__left>.scroll,.ln-mods-list .explorer__left>.scroll>.scroll__content{height:auto!important;overflow:visible!important;padding:0!important;-webkit-mask-image:none!important;mask-image:none!important}\n.ln-mods-list .explorer__left>.scroll>.scroll__content>.scroll__body{transform:none!important;padding:0!important}\n.ln-mods-list .explorer__card,.ln-mods-list .explorer-card,.ln-mods-list .explorer-card__head,.ln-mods-list .explorer-card__head-left{padding:0!important;margin:0!important;width:auto!important;height:auto!important;background:none!important;display:block!important}\n.ln-mods-list .explorer-card__head-img{position:relative;display:block!important;margin:0 0 0 5vw!important;padding:2.344vw 0 0!important;width:59.375vw!important;height:auto!important;background:none!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;transform:none!important}\n.ln-mods-list .explorer-card__head-img>img,.ln-mods-list .explorer-card__head-img>.modss-head-logo,.ln-mods-list .explorer-card__head-img>.modss-continue-badges,.ln-mods-list .explorer-card__head-img>.modss-continue{display:none!important}\n.ln-mods-list .explorer-card__head-img:before,.ln-mods-list .explorer-card__head-img:after{display:none!important}\n.ln-mt__k{display:flex;align-items:center;gap:0.625vw;font-size:0.938vw;font-weight:800;letter-spacing:2px;color:#d4d4d8;text-transform:uppercase}\n.ln-mt__k b{color:#e50914;font-size:1.562vw;letter-spacing:0}\n.ln-mt__t{margin-top:0.625vw;font-size:3.438vw;line-height:1.05;font-weight:800;letter-spacing:-1.5px;text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.ln-mods-voices .ln-mt__t{font-size:3.125vw;letter-spacing:-1.2px}\n.ln-mt__m{display:flex;align-items:center;margin-top:0.938vw;font-size:1.016vw;font-weight:600;color:#d4d4d8}\n.ln-mt__m i{font-style:normal;color:#71717a;margin:0 0.625vw}\n.ln-mt__h{margin-top:0.781vw;font-size:1.094vw;font-weight:600;color:#a1a1aa}\n.ln-mods-list .explorer-card__head-img.focus .ln-mt__t{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:0.469vw}\n/* buttons \u2192 pills */\n.ln-mods-list .modss-buttons{width:auto!important;height:auto!important;margin:0!important;padding:0!important;overflow:visible!important;-webkit-mask-image:none!important;mask-image:none!important}\n/* MODS's button container differs per page: Lampa N tags it and its parents */\nbody.ln-mods .ln-mods-list .ln-mods-btnwrap{display:block!important;width:auto!important;height:auto!important;max-height:none!important;transform:none!important;padding:0!important;margin:0!important;overflow:visible!important;text-align:left!important;-webkit-mask-image:none!important;mask-image:none!important;position:static!important}\nbody.ln-mods .ln-mods-list .ln-mods-btnrow{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;justify-content:flex-start!important;align-items:center!important;gap:0.625vw;width:auto!important;height:auto!important;transform:none!important;padding:0!important;margin:3.438vw 0 0 5vw!important;position:static!important}\nbody.ln-mods .ln-mods-voices .ln-mods-btnrow{margin-top:2.031vw!important}\n.ln-mods-list .modss-buttons>.scroll__content{height:auto!important;overflow:visible!important;padding:0!important}\n.ln-mods-list .modss-buttons>.scroll__content>.scroll__body{transform:none!important;padding:0!important}\nbody.ln-mods .torrent-filter{display:flex!important;flex-wrap:nowrap;align-items:center;gap:0.625vw;padding:0!important;margin:0!important;width:auto!important}\nbody.ln-mods .torrent-filter .simple-button,body.ln-mods .ln-mods-btnrow>.simple-button,body.ln-mods .modss-chip{display:flex!important;align-items:center;gap:0.625vw;height:2.5vw!important;min-height:0!important;padding:0 1.094vw!important;margin:0!important;border:0!important;border-radius:1.25vw!important;background:rgba(255,255,255,.14)!important;color:#fff!important;font-size:1.094vw!important;font-weight:700!important;width:auto!important;box-shadow:none!important;transform:none!important;white-space:nowrap}\nbody.ln-mods .torrent-filter .simple-button>span,body.ln-mods .ln-mods-btnrow>.simple-button>span,body.ln-mods .modss-chip>span{font-size:1.094vw!important;font-weight:700!important;color:inherit!important}\nbody.ln-mods .torrent-filter .filter--sort>span:after,body.ln-mods .ln-mods-btnrow>.filter--sort>span:after,body.ln-mods .torrent-filter .modss-filter-button--order>span:after,body.ln-mods .ln-mods-btnrow>.modss-filter-button--order>span:after,body.ln-mods .torrent-filter .modss-filter-button--view>span:after,body.ln-mods .ln-mods-btnrow>.modss-filter-button--view>span:after{content:':'}\nbody.ln-mods .torrent-filter .simple-button>div,body.ln-mods .ln-mods-btnrow>.simple-button>div{background:none!important;padding:0!important;margin:0!important;border-radius:0!important;font-size:1.094vw!important;font-weight:700!important;color:inherit!important;opacity:.9}\nbody.ln-mods .torrent-filter .simple-button>svg,body.ln-mods .ln-mods-btnrow>.simple-button>svg{width:1.094vw!important;height:1.094vw!important;margin:0!important}\nbody.ln-mods .torrent-filter .modss-filter-button--reset,body.ln-mods .ln-mods-btnrow>.modss-filter-button--reset{background:rgba(255,255,255,.06)!important;color:#a1a1aa!important}\nbody.ln-n.ln-mods .explorer .simple-button.selector.focus,body.ln-n.ln-mods .explorer .modss-chip.selector.focus{background:#fff!important;color:#000!important}\n/* the list */\n.ln-mods-found{position:absolute;left:5vw;top:18.75vw;z-index:2;font-size:1.25vw;font-weight:700;color:#e4e4e7}\n.ln-mods-list .explorer__files{position:absolute!important;left:3.906vw;right:5.156vw;top:20.781vw;width:auto!important;z-index:1}\n.ln-mods-voices .ln-mods-found{top:16.562vw}\n.ln-mods-voices.ln-mods-list .explorer__files{top:18.594vw;right:auto;width:48.438vw}\n.ln-mods-list .explorer__files>.explorer__files-head{display:none!important}\n.ln-mods-list .explorer__files .scroll.layer--wheight{height:calc(100vh - 20.781vw)!important;-webkit-mask-image:linear-gradient(180deg,#000 0,#000 88%,transparent 100%)!important;mask-image:linear-gradient(180deg,#000 0,#000 88%,transparent 100%)!important}\n.ln-mods-voices.ln-mods-list .explorer__files .scroll.layer--wheight{height:calc(100vh - 18.594vw)!important}\n.ln-mods-list .explorer__files .scroll>.scroll__content{padding:0!important}\n.ln-mods-list .torrent-list{padding:0 1.094vw 3.125vw!important}\nbody.ln-mods .online_modss--folder{display:flex!important;align-items:center;gap:1.406vw;padding:0.625vw 1.094vw!important;margin:0 0 0.625vw!important;border-radius:0.625vw!important;background:rgba(255,255,255,.05)!important;color:#fff!important;transform:none!important;box-shadow:none!important;width:auto!important;min-height:0!important}\nbody.ln-mods .online_modss--folder:before,body.ln-mods .online_modss--folder:after{display:none!important}\nbody.ln-n.ln-mods .explorer .torrent-list>.online_modss--folder.selector.focus{background:#fff!important;color:#000!important}\nbody.ln-mods .online_modss__folder--poster{flex:none;width:10vw!important;height:5.625vw!important;padding:0!important;margin:0!important}\nbody.ln-mods .online_modss--folder .online_modss__poster{width:10vw!important;height:5.625vw!important;margin:0!important;border-radius:0.469vw!important;background-size:cover!important;background-position:center 25%!important}\nbody.ln-mods .online_modss--folder .online_modss__body{flex:1;min-width:0;padding:0!important}\nbody.ln-mods .online_modss--folder .online_modss__head{margin:0!important}\nbody.ln-mods .online_modss--folder .online_modss__title{font-size:1.328vw!important;font-weight:800!important;line-height:1.25!important;color:inherit!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\nbody.ln-mods .online_modss--folder .online_modss__orig{margin-top:2px!important;font-size:1.016vw!important;color:#a1a1aa!important}\nbody.ln-mods .online_modss--folder .online_modss__footer{margin-top:0.469vw!important}\nbody.ln-mods .online_modss--folder .online_modss__info{font-size:0.938vw!important;font-weight:600!important;color:#a1a1aa!important}\nbody.ln-mods .online_modss--folder.focus .online_modss__orig,body.ln-mods .online_modss--folder.focus .online_modss__info{color:#3f3f46!important}\nbody.ln-mods .online_modss-split{font-size:0.391vw!important;vertical-align:middle;margin:0 0.547vw!important;color:#71717a!important}\n.ln-mq{flex:none;height:2.188vw;padding:0 0.781vw;border-radius:0.391vw;background:#3f3f46;color:#fff;display:flex;align-items:center;font-size:1.016vw;font-weight:800}\n.ln-mq.is-4k{background:#e50914}\n.ln-mplay{flex:none;width:1.562vw;height:1.562vw;opacity:0}\n.ln-mplay svg{width:100%;height:100%;display:block}\n.focus>.ln-mplay{opacity:1}\n/* voice-over list (MODSVoice) */\nbody.ln-mods .ln-mods-voices .online_modss{position:relative;display:flex!important;align-items:center;flex-wrap:wrap;min-height:3.594vw;padding:0.625vw 1.25vw 0.625vw 3.594vw!important;margin:0 0 0.469vw!important;border-radius:1.797vw!important;background:rgba(255,255,255,.06)!important;color:#fff!important;transform:none!important;box-shadow:none!important;width:auto!important}\nbody.ln-mods .ln-mods-voices .online_modss:after{display:none!important}\nbody.ln-mods .ln-mods-voices .online_modss:before{content:'';position:absolute;left:1.25vw;top:50%;width:1.406vw;height:1.406vw;margin-top:-0.703vw;opacity:0;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E\") center/contain no-repeat}\nbody.ln-n.ln-mods .explorer.ln-mods-voices .torrent-list>.online_modss.selector.focus{background:#fff!important;color:#000!important}\nbody.ln-mods .ln-mods-voices .online_modss.focus:before{opacity:1}\nbody.ln-mods .ln-mods-voices .online_modss__img,body.ln-mods .ln-mods-voices .online_modss__folder{display:none!important}\nbody.ln-mods .ln-mods-voices .online_modss__body{flex:1;min-width:0;padding:0!important}\nbody.ln-mods .ln-mods-voices .online_modss__title{font-size:1.25vw!important;font-weight:700!important;color:inherit!important}\nbody.ln-mods .ln-mods-voices .online_modss__info,body.ln-mods .ln-mods-voices .online_modss__time,body.ln-mods .ln-mods-voices .online_modss__footer{font-size:1.016vw!important;font-weight:600!important;color:#a1a1aa!important}\nbody.ln-mods .ln-mods-voices .online_modss.focus .online_modss__info,body.ln-mods .ln-mods-voices .online_modss.focus .online_modss__time,body.ln-mods .ln-mods-voices .online_modss.focus .online_modss__footer{color:#3f3f46!important}\n/* series page: chips, the continue card and episode tiles */\nbody.ln-mods .modss-chips__title{font-size:1.016vw!important;font-weight:700!important;color:#e4e4e7!important;text-transform:none!important;letter-spacing:0!important}\nbody.ln-mods .modss-chip{flex-direction:column;align-items:flex-start!important;justify-content:center;gap:0!important;height:auto!important;min-height:2.969vw!important;padding:0.312vw 1.25vw!important;border-radius:1.484vw!important;background:rgba(255,255,255,.1)!important}\nbody.ln-mods .modss-chip>div{background:none!important;padding:0!important;font-size:0.859vw!important;font-weight:600!important;color:inherit!important;opacity:.7}\nbody.ln-mods .modss-chip--active{background:rgba(255,255,255,.3)!important}\nbody.ln-n.ln-mods .explorer .modss-chip.selector.focus{background:#fff!important;color:#000!important}\nbody.ln-mods .modss-continue__play{background:#fff!important;color:#000!important;border-radius:1.25vw!important;font-weight:800}\n/* series: title block instead of MODS's poster card; the continue button is a pill under it */\nbody.ln-mods .ln-mods-tiles .explorer-card__head-img{background:transparent!important;box-shadow:none!important;border-radius:0!important;overflow:visible!important;padding:0 0 0 2.344vw!important}\nbody.ln-mods .ln-mods-tiles .explorer-card__head-img>img,body.ln-mods .ln-mods-tiles .modss-head-logo,body.ln-mods .ln-mods-tiles .modss-continue-badges{display:none!important}\nbody.ln-mods .ln-mods-tiles .explorer-card__head-img:before,body.ln-mods .ln-mods-tiles .explorer-card__head-img:after{display:none!important}\nbody.ln-mods .ln-mods-tiles .ln-mt{padding-top:1.094vw}\nbody.ln-mods .ln-mods-tiles .ln-mt__t{font-size:2.5vw;line-height:1.05;max-height:2.1em;overflow:hidden}\nbody.ln-mods .ln-mods-tiles .modss-continue{background:none!important;left:2.344vw!important;right:auto!important;bottom:0.469vw!important;padding:0!important}\nbody.ln-mods .ln-mods-tiles .modss-continue__play{background:rgba(255,255,255,.14)!important;color:#fff!important;border-radius:1.562vw!important;padding:0 1.406vw!important;height:2.969vw!important;font-weight:700}\nbody.ln-n.ln-mods .ln-mods-tiles .explorer-card__head-img.focus .modss-continue__play{background:#fff!important;color:#000!important}\nbody.ln-n.ln-mods .ln-mods-tiles .explorer-card__head-img.focus .modss-continue__play svg{fill:#000!important;color:#000!important}\nbody.ln-mods .online-prestige{background:none!important;box-shadow:none!important}\nbody.ln-mods .online-prestige:before,body.ln-mods .online-prestige:after{display:none!important}\nbody.ln-mods .online-prestige .online_modss__img{border-radius:0.469vw!important;overflow:hidden}\nbody.ln-mods .online-prestige.focus .online_modss__img{box-shadow:0 0 0 3px #fff!important}\nbody.ln-mods .online-prestige .online_modss__title{font-weight:800!important;color:#fff!important}\nbody.ln-mods .online-prestige .online_modss__descr{color:#a1a1aa!important}\n/* Back from MODS's: Lampa's card page underneath is never drawn on the way back to Lampa N */\nbody.ln-bounce{background:#000!important}\nbody.ln-bounce .wrap,body.ln-bounce .head{visibility:hidden!important}\n/* Back from details (Netflix 1.10): details fade out over ~0.5 s, the row brightens from dim, the nav bar comes last */\n.n-back-in .n-over{transition:opacity .5s ease}\n.n-back-in .n-row.is-act .n-row__clip,.n-back-in .n-row.is-act .n-row__info{animation:nBackIn .6s ease-out}\n.n-back-in .n-nav{transition:opacity .25s ease .4s}\n@keyframes nBackIn{from{opacity:.45}to{opacity:1}}\n/* hero: the title waits a moment for its logo instead of changing in front of the viewer */\n.n-hero__title{transition:opacity .25s ease}\n.n-hero__title.is-wait{opacity:0}\n/* MODS's series page: episodes start under the title, the search pill stays inside the row */\nbody.ln-mods .ln-mods-tiles .torrent-list>.online_modss:first-child{margin-left:3.594vw!important}\nbody.ln-mods .ln-mods-tiles .torrent-filter .filter--search>div{max-width:7.5vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n@keyframes nFade{from{opacity:0}to{opacity:1}}\n/* avatar: the small arrow beside it */\n.n-nav__car{width:0;height:0;margin-left:0.625vw;border:0.312vw solid transparent;border-top:0.391vw solid #d4d4d8;border-bottom:0}\n/* a page that is still loading: grey boxes where the picture and the rows will be */\n.n-hero.is-skel{background:#151517}\n.n-hero.is-skel .n-hero__info,.n-hero.is-skel .n-hero__bdgs,.n-hero.is-skel .n-hero__shade{opacity:0}\n.n-hero__info,.n-hero__bdgs,.n-hero__shade{transition:opacity .25s ease}\n.n-hold{position:relative;height:var(--holdHeight);margin:0 0 var(--verticalSpacing) var(--screenPadding)}\n.n-hold:before{content:'';position:absolute;left:0;top:0.312vw;width:11.719vw;height:1.016vw;border-radius:0.312vw;background:#151517}\n.n-hold:after{content:'';position:absolute;left:0;right:0;top:var(--holdTop);height:var(--closedTileHeight);background:repeating-linear-gradient(90deg,#151517 0,#151517 var(--closedTileWidth),transparent var(--closedTileWidth),transparent var(--holdStep))}\n/* details: cut to black, the picture or the running trailer fades in, then the text (Netflix) */\n.n-over.on{transition:none}\n.n-dp.is-in .n-dp__media,.n-dp.is-in .n-dp__shade{animation:nFade .5s ease-out backwards}\n.n-dp.is-in .n-dp__top{animation:nFade .15s ease-out .45s backwards}\n.n-over-play .n-over{background:transparent}\n.n-over-play .n-view,.n-over-play .n-tint{visibility:hidden}\n.n-dp__media img{transition:opacity .6s ease}\n.n-dp.is-play .n-dp__media img{opacity:0}\n.n-why{color:#a1a1aa}\n/* episodes and more-like-this pages */\n.n-es,.n-ml{background:#000}\n.n-es__bg{position:absolute;right:0;top:0;width:62%;height:74%}\n.is-in .n-es__bg{animation:nFade .4s ease-out backwards}\n.n-es__bg img{width:100%;height:100%;object-fit:cover;object-position:50% 20%;opacity:.42;display:block}\n.n-es__bg:after{content:'';position:absolute;left:0;top:0;right:0;bottom:-1px;background:linear-gradient(90deg,#000 0%,rgba(0,0,0,0) 55%),linear-gradient(0deg,#000 0%,rgba(0,0,0,0) 60%)}\n.n-es__side{position:absolute;left:var(--detailsLeft);top:0;bottom:0;width:var(--seasonsWidth)}\n.n-es__title{position:absolute;left:0;bottom:calc(100% - 10.625vw);max-height:7.188vw;width:23.438vw;font-size:2.344vw;line-height:1.02;font-weight:800;letter-spacing:-.0.625vw;text-transform:uppercase;overflow:hidden}\n.is-in .n-es__title{animation:nFade .3s ease-out backwards}\n.n-es__title.has-logo img{display:block;max-width:17.969vw;max-height:7.031vw;object-fit:contain;object-position:left bottom}\n.n-es__meta{position:absolute;left:0;top:11.719vw}\n.is-in .n-es__meta{animation:nFade .3s ease-out backwards}\n.n-es__seasons{left:var(--seasonsShift);right:0;top:var(--seasonsTop);bottom:0}\n.is-in .n-es__seasons{animation:nFade .25s ease-out .25s backwards}\n.n-es__seasons .n-scroll{padding:0.312vw 0 6.25vw}\n.n-es__s{height:var(--seasonHeight);padding:0 1.406vw;margin-bottom:var(--seasonGap);border-radius:var(--seasonRadius);display:flex;flex-direction:var(--seasonDirection);align-items:var(--seasonAlign);justify-content:var(--seasonJustify);color:#a1a1aa}\n.n-es__s b{font-size:var(--seasonFontSize);font-weight:700;padding:var(--seasonNamePad);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.n-es__s span{font-size:var(--seasonCountFontSize);font-weight:600;opacity:.75;margin-top:1px}\n.n-es__s.is-on{color:#fff;background:rgba(255,255,255,.12)}\n.n-es__s.is-f{background:#fff;color:#000}\n.n-es__list{left:var(--episodesLeft);right:var(--episodesRight);top:0}\n.is-in .n-es__list{animation:nFade .3s ease-out .45s backwards}\n.n-es__list .n-scroll{padding:var(--episodesTop) 0.625vw 10.938vw}\n.n-ml__list{left:var(--moreLeft);right:var(--moreRight);top:0}\n.is-in .n-ml__list{animation:nFade .3s ease-out .3s backwards}\n.n-ml__list .n-scroll{padding:3.594vw 0.625vw 10.938vw}\n/* tall posters */\n.n-pg{display:flex;flex-wrap:wrap;gap:1.094vw}\n.n-pg .n-row__title{width:100%;margin:var(--posterHeadMargin);color:#fff;font-size:var(--posterHeadFontSize)}\n.n-pt{width:calc(25% - 0.82vw)}\n.n-pt__in{position:relative;padding-top:var(--tallPosterRatio);border-radius:0.469vw;background:#18181b;overflow:hidden}\n.n-pt__in>img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}\n.n-pt.is-f .n-pt__in{box-shadow:0 0 0 3px #000,0 0 0 0.469vw #fff}\n.n-pt__name{position:absolute;left:0.781vw;right:0.781vw;bottom:0.938vw;font-size:1.094vw;font-weight:800}\n.n-pt__lab{position:absolute;left:50%;bottom:0;transform:translateX(-50%);padding:3px 0.703vw;border-radius:0.312vw 0.312vw 0 0;background:#e50914;font-size:var(--posterLabelFontSize);font-weight:800;white-space:nowrap}\n.n-pt__lab--soon{background:rgba(0,0,0,.8)}\n.n-sres .n-pg{gap:var(--searchPosterGap)}\n.n-sres .n-pt{width:var(--searchPosterWidth)}\n/* hero: N SERIES above the title; it fades as the rows take over */\n.n-hero__k{margin-bottom:0.469vw;text-shadow:0 1px 0.469vw rgba(0,0,0,.6)}\n.n-hero{transition:opacity .3s ease;will-change:opacity} /* own layer: fading back in at the top only changes its transparency, the big picture is not drawn again */\n.n-low .n-hero{opacity:0}\n/* small labels on the posters beside the big tile, and the Top 10 corner */\n.n-row.is-act .n-tile:not(.is-f) .n-strip,.n-row.is-act .n-rank:not(.is-f) .n-strip{opacity:1;left:50%;right:auto;transform:translateX(-50%);height:1.484vw;line-height:1.484vw;padding:0 0.703vw;font-size:0.781vw;letter-spacing:0;text-transform:none;border-radius:0.312vw 0.312vw 0 0;white-space:nowrap;z-index:1}\n.n-row.is-act .n-tile:not(.is-f) .n-t10{opacity:1}\n.n-rank .n-strip{opacity:0}\n/* proportion profiles: every size above that differs is a token from dev/profiles/*.json (one complete file per profile) */\n.n-in-nav .n-nav__mid{transform:var(--navigationFocusedScale)}\n/* Settings, Interface proportions: each card carries its own profile class, so its small screen is drawn from the real tokens */\n.n-prop{display:flex;gap:1.719vw;padding:0.469vw}\n.n-prop__c{width:29.375vw;padding:0.938vw;border-radius:0.938vw;background:#151518}\n.n-prop__c.is-f{background:#fff;color:#000}\n.n-prop__s{position:relative;width:27.5vw;height:15.469vw;border-radius:0.469vw;overflow:hidden;background:#000}\n.n-prop__s i{position:absolute;display:block;border-radius:2px;background:#3f3f46}\n.n-prop__s .p-nav{left:50%;width:7.812vw;margin-left:-3.906vw;top:calc(var(--navigationHeight)*.1);height:calc(var(--navigationPillHeight)*.275)}\n.n-prop__s .p-t{left:calc(var(--screenPadding)*.275);top:calc(var(--navigationHeight)*.275 + 2px);width:5.469vw;height:calc(var(--rowTitleActiveFontSize)*.2);background:#a1a1aa}\n.n-prop__r{position:absolute;display:flex;left:calc(var(--screenPadding)*.275);top:calc(var(--navigationHeight)*.275 + var(--rowTitleActiveFontSize)*.34 + 0.391vw)}\n.n-prop__s .n-prop__r i{position:relative;flex:none;margin-right:calc(var(--cardGap)*.275);width:calc(var(--posterWidth)*.275);height:calc(var(--posterHeight)*.275)}\n.n-prop__s .n-prop__r i:first-child{width:calc(var(--backdropWidth)*.275);background:#7f1d1d;box-shadow:0 0 0 1px #fff}\n.n-prop__s .p-d{left:calc(var(--screenPadding)*.275);width:calc(var(--rowInfoWidth)*.275);height:calc(var(--descriptionFontSize)*.2);top:calc(var(--navigationHeight)*.275 + var(--rowTitleActiveFontSize)*.34 + var(--posterHeight)*.275 + 0.938vw)}\n.n-prop__s .p-d+.p-d{width:calc(var(--rowInfoWidth)*.2);margin-top:calc(var(--descriptionFontSize)*.4)}\n.n-prop__c b{display:flex;align-items:center;gap:0.625vw;margin-top:0.938vw;font-size:1.328vw;font-weight:800}\n.n-prop__c b svg{width:1.406vw;height:1.406vw;visibility:hidden}\n.n-prop__c.is-on b svg{visibility:visible}\n.n-prop__c span{display:block;margin-top:0.312vw;font-size:1.016vw;line-height:1.4;color:#a1a1aa}\n.n-prop__c.is-f span{color:#52525b}\n\n/* \u2500\u2500 a film is starting: its picture and a ring \u2500\u2500 */\n.n-load__bg{display:none}\n.n-load.is-film .n-splash__n{display:none}\n.n-load.is-film .n-load__bg{display:block;position:absolute;left:0;top:0;right:0;bottom:0;background-size:cover;background-position:50% 20%;opacity:.45;animation:nDim .5s ease-out}\n.n-load.is-film .n-splash__spin{position:relative;margin:0;width:4.062vw;height:4.062vw;border-width:3px;animation:nSpin .9s linear infinite,nFade .2s ease-out .45s backwards}\n@keyframes nDim{from{opacity:1}to{opacity:.45}}\n/* \u2500\u2500 the player \u2500\u2500 */\nbody.ln-pl .player-panel,body.ln-pl .player-info,body.ln-pl .player-footer,body.ln-pl .player-video__paused,body.ln-pl .player-video__loader,body.ln-pl .player-video__backwork-icon,body.ln-pl .player-video__forward-icon{display:none!important}\nbody.ln-pl .player-video__subtitles{transition:transform .25s ease}\nbody.ln-pl-up .player-video__subtitles{transform:translateY(-10.938vw)}\n.n-pl{position:fixed;left:0;top:0;right:0;bottom:0;z-index:55;display:none;overflow:hidden;color:#fff;font-family:Manrope,Roboto,sans-serif;font-size:1.25vw}\n.n-pl.on{display:block}\n.n-pl *{box-sizing:border-box}\n.n-pl em{font-style:normal}\n.n-pl__dim{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;transition:opacity .25s ease;background:linear-gradient(180deg,rgba(0,0,0,.7) 0%,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 62%,rgba(0,0,0,.82) 100%)}\n.m-ctl .n-pl__dim,.m-style .n-pl__dim{opacity:1}\n.m-seek .n-pl__dim{opacity:1;background:rgba(0,0,0,.45)}\n.n-pl__top,.n-pl__bot,.n-pl__strip{position:absolute;left:0;right:0;opacity:0;transition:transform .25s cubic-bezier(.2,.8,.2,1),opacity .2s ease}\n.n-pl__top{top:0;height:11.719vw;transform:translateY(-5.469vw)}\n.n-pl__bot{bottom:0;height:13.281vw;transform:translateY(6.25vw)}\n.m-ctl .n-pl__top,.m-ctl .n-pl__bot{opacity:1;transform:none}\n.n-pl__ics{position:absolute;left:7.578vw;top:3.828vw;display:flex;gap:0.547vw}\n.n-pl__ic{position:relative;width:5.312vw;height:5.312vw;border-radius:2.656vw;display:flex;align-items:center;justify-content:center}\n.n-pl__ic svg{width:2.656vw;height:2.656vw}\n.n-pl__ic em{position:absolute;left:50%;top:5.781vw;transform:translateX(-50%);white-space:nowrap;font-size:1.094vw;font-weight:700;opacity:0}\n.n-pl__ic.is-f{background:#fff;color:#000}\n.n-pl__ic.is-f em{opacity:1;color:#fff}\n.n-pl__name{position:absolute;right:6.328vw;top:4.531vw;max-width:50vw;text-align:right}\n.n-pl__name b{display:block;font-size:1.875vw;font-weight:800;line-height:1.2}\n.n-pl__name span{display:block;margin-top:3px;font-size:1.328vw;font-weight:600;color:#e4e4e7}\n.n-pl__line{position:absolute;left:8.516vw;right:6.328vw;top:1.172vw;height:5vw;display:flex;align-items:center}\n.n-pl__pp{width:5vw;height:5vw;flex:none;border-radius:2.5vw;display:flex;align-items:center;justify-content:center}\n.n-pl__pp svg{width:2.656vw;height:2.656vw}\n.n-pl__pp.is-f{background:#fff;color:#000}\n.n-pl__t,.n-pl__left,.n-pl__sline em{width:7.5vw;flex:none;text-align:center;font-size:1.328vw;font-weight:600;font-variant-numeric:tabular-nums}\n.n-pl__bar{position:relative;flex:1;height:0.391vw;border-radius:3px;background:rgba(255,255,255,.28);overflow:hidden}\n.n-pl__bar i,.n-pl__bar u{position:absolute;left:0;top:0;bottom:0;width:0}\n.n-pl__bar u{background:rgba(255,255,255,.35)}\n.n-pl__bar i{z-index:1;background:#e50914}\n.n-pl__chips{position:absolute;left:8.516vw;right:6.328vw;top:7.188vw;display:flex;gap:0.781vw;overflow:hidden}\n.n-pl__chip{position:relative;flex:none;height:2.969vw;padding:0 1.328vw;border-radius:1.484vw;display:flex;align-items:center;gap:0.625vw;max-width:22.656vw;font-size:1.25vw;font-weight:700;color:#e4e4e7;white-space:nowrap;overflow:hidden;background:rgba(70,70,74,.6)}\n.n-pl__chip span{overflow:hidden;text-overflow:ellipsis}\n.n-pl__chip svg{width:1.484vw;height:1.484vw;flex:none}\n.n-pl__chip.is-f{background:#fff;color:#000}\n.n-pl__strip{bottom:0;height:30.469vw;transform:translateY(15.625vw)}\n.m-seek .n-pl__strip{opacity:1;transform:none;transition-duration:.3s}\n.n-pl:not(.m-seek) .n-pl__strip{transition:none}\n.n-pl__pics{position:absolute;left:37.891vw;top:1.797vw;width:24.141vw;height:13.594vw}\n.n-pl__pic{position:absolute;left:0;top:0;width:24.141vw;height:13.594vw;border-radius:0.312vw;background:#2b2b2f;transition:transform .16s ease-out}\n.n-pl__pic img{display:block;width:100%;height:100%;object-fit:cover;border-radius:0.312vw}\n.n-pl__pic span{position:absolute;left:0;right:0;bottom:0.781vw;text-align:center;font-size:1.25vw;font-weight:700;text-shadow:0 1px 0.469vw #000}\n.n-pl__pic.is-f{z-index:1;box-shadow:0 0 0 0.312vw #fff}\n.n-pl__sline{position:absolute;left:8.516vw;right:6.328vw;top:18.75vw;display:flex;align-items:center}\n.n-pl__side{position:absolute;left:56.016vw;top:0;right:0;bottom:0;background:#000;opacity:0;overflow:hidden}\n.m-side .n-pl__side{opacity:1;transition:opacity .2s ease}\n.n-pl__list{position:relative;margin:0 4.688vw 0 6.797vw;padding-top:5.469vw;transition:transform .2s ease-out}\n.m-side .n-pl__list{animation:nFade .2s ease-out .2s backwards}\n.n-pl__list h3{margin:0 0 0.938vw;font-size:1.719vw;font-weight:800}\n.n-pl__li+h3{margin-top:2.344vw}\n.n-pl__li{height:3.281vw;padding:0 1.406vw;margin-left:-1.406vw;width:30.391vw;border-radius:1.641vw;display:flex;align-items:center;gap:0.938vw;font-size:1.406vw;font-weight:600;color:#d4d4d8;white-space:nowrap;overflow:hidden}\n.n-pl__li.is-cut{display:none}\n.n-pl__li span{overflow:hidden;text-overflow:ellipsis}\n.n-pl__li svg{width:1.484vw;height:1.484vw;flex:none;visibility:hidden}\n.n-pl__li.is-on svg{visibility:visible}\n.n-pl__li.is-f{background:#fff;color:#000}\n.n-pl__style{position:absolute;left:0;right:0;bottom:4.375vw;text-align:center;display:none}\n.m-style .n-pl__style{display:block;animation:nFade .2s ease-out}\n.n-pl__style p{display:inline-block;margin:0 0 3.594vw;padding:0.312vw 0.938vw;font-size:2.344vw;font-weight:600}\n.n-pl__style p.s-small{font-size:1.875vw}\n.n-pl__style p.s-large{font-size:3.125vw}\n.n-pl__style p.s-back{background:rgba(0,0,0,.75)}\n.n-pl__style p.s-stroke{text-shadow:0 0 0.312vw #000,0 0 0.312vw #000,1px 1px 2px #000,-1px -1px 2px #000}\n.n-pl__style section{display:inline-flex;align-items:center;gap:0.625vw;margin:0 1.719vw}\n.n-pl__style section b{margin-right:0.625vw;font-size:1.328vw}\n.n-pl__style section span{width:4.844vw;height:3.281vw;border-radius:1.641vw;display:flex;align-items:center;justify-content:center;font-size:1.406vw;font-weight:700;background:rgba(70,70,74,.6)}\n.n-pl__style .a-small{font-size:1.094vw}\n.n-pl__style .a-large{font-size:1.875vw}\n.n-pl__style .a-stroke{text-shadow:0 0 0.312vw #000,1px 1px 2px #000}\n.n-pl__style .is-on{box-shadow:inset 0 0 0 2px #fff}\n.n-pl__style .is-f{background:#fff;color:#000;text-shadow:none}\n.n-pl__info{position:absolute;left:0;top:0;right:0;bottom:0;padding:4.219vw 0 0 3.594vw;opacity:0;pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.94) 0%,rgba(0,0,0,.82) 38%,rgba(0,0,0,.3) 75%,rgba(0,0,0,.2) 100%);transition:opacity .18s ease}\n.m-info .n-pl__info{opacity:1;transition:opacity .6s ease}\n.m-info .n-pl__info>*{animation:nFade .25s ease-out .5s backwards}\n.n-pl__ititle{max-width:42.969vw;margin-bottom:1.25vw;font-size:3.594vw;line-height:1;font-weight:800;letter-spacing:-1px}\n.n-pl__ititle img{display:block;max-width:25.781vw;max-height:8.594vw;object-fit:contain;object-position:left bottom}\n.n-pl__info .n-meta{font-size:1.25vw}\n.n-pl__info h3{margin:1.562vw 0 0;font-size:1.562vw;font-weight:800}\n.n-pl__info p{width:42.969vw;margin:0.781vw 0 0;font-size:1.406vw;line-height:1.45;color:#f4f4f5;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}\n.n-pl__im{margin-top:1.875vw;width:30.234vw}\n.n-pl__im .n-mi{height:3.438vw;margin-bottom:3px;border-radius:1.719vw;font-size:1.406vw}\n.n-pl__im .n-mi svg{width:1.797vw;height:1.797vw}\n.n-pl__nx{position:absolute;right:5vw;bottom:5vw;display:none;gap:0.938vw}\n.m-nx .n-pl__nx{display:flex;animation:nFade .25s ease-out}\n.n-pl__nx .n-pl__chip{max-width:none;height:4.062vw;padding:0 2.031vw;border-radius:2.031vw;font-size:1.406vw}\n.n-pl__nx .n-pl__chip i{position:absolute;left:0;top:0;bottom:0;width:100%;background:rgba(0,0,0,.16);transform-origin:0 50%;animation:nBar 10s linear both}\n.n-pl__nx .is-still i{display:none}\n.n-pl__ring{position:absolute;left:50%;top:50%;width:4.062vw;height:4.062vw;margin:-2.031vw 0 0 -2.031vw;border-radius:50%;border:3px solid rgba(229,9,20,.2);border-top-color:#e50914;animation:nSpin .9s linear infinite;display:none}\n.is-ring .n-pl__ring{display:block}\n.m-seek .n-pl__ring,.m-side .n-pl__ring,.m-info .n-pl__ring{display:none}\n.n-pl__age{position:absolute;left:5vw;top:5.156vw;display:flex;gap:1.094vw;opacity:0;transition:opacity .3s ease}\n.n-pl__age.on{opacity:1}\n.n-pl__age i{width:0.312vw;background:#e50914;transform:scaleY(0)}\n.n-pl__age.on i{transform:none;transition:transform .3s ease-out}\n.n-pl__age div{padding:3px 0;opacity:0}\n.n-pl__age.on div{opacity:1;transition:opacity .3s ease .25s}\n.n-pl__age b{display:block;font-size:1.562vw;font-weight:800;text-transform:uppercase}\n.n-pl__age span{display:block;font-size:1.328vw;font-weight:600}\n.n-pl .n-age{font-size:1.016vw;line-height:1.484vw}\n.n-dev{position:absolute;left:3.125vw;top:2.812vw;width:64.062vw;padding:1.25vw 1.562vw;border-radius:0.625vw;background:rgba(0,0,0,.78);color:#d4d4d8;font-size:1.094vw;line-height:1.4;text-align:left;z-index:3}\n.n-dev b{display:block;color:#fff;font-size:1.25vw;margin-bottom:0.625vw}\n.n-dev p{margin:0 0 3px}\n\n/* category buttons under the home hero (Bigger catalogue) and the category page's name */\n.n-cats{position:relative;padding-left:var(--screenPadding);margin:0.469vw 0 var(--verticalSpacing)}\n.n-cats__clip{overflow:hidden;margin:-0.312vw 0 -0.312vw -0.312vw;padding:0.312vw 0 0.312vw 0.312vw}\n.n-cats__track{display:flex;gap:1.094vw;transition:transform .27s cubic-bezier(.2,.8,.2,1)}\n.n-cat{flex:none;height:7.5vw;min-width:14.844vw;padding:0 2.344vw;border-radius:1.25vw;display:flex;align-items:center;justify-content:center;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,.16));box-shadow:inset 0 1px 0 rgba(255,255,255,.22);font-size:1.875vw;font-weight:800;text-transform:uppercase;color:#f4f4f5;white-space:nowrap}\n.n-cat.is-f{box-shadow:0 0 0 3px #fff,inset 0 1px 0 rgba(255,255,255,.3);background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,.24));color:#fff}\n.n-catpage__h{padding:0.625vw 0 1.094vw var(--screenPadding);font-size:2.656vw;font-weight:800;letter-spacing:-.0.391vw}\n/* details \u2192 Trailer full screen in the warm preview player (PVF) */\n.n-pvf{position:absolute;left:0;top:0;right:0;bottom:0;z-index:40;background:#000;transition:opacity .3s}\n.n-pvf.off{opacity:0}\n.n-pvf img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:.45}\n.n-pvf__spin{position:absolute;left:50%;top:50%;width:3.75vw;height:3.75vw;margin:-1.875vw 0 0 -1.875vw;border:0.312vw solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:nSpin 1s linear infinite}\n.n-pvf.is-play .n-pvf__spin{display:none}\n.n-app .n-pv.is-full{z-index:41;border-radius:0!important}\n/* a card picture waits until it has fully arrived (no blurry first draft); a title waits for its logo (no second title) */\n.n-app img.n-ld{opacity:0!important}\n.n-app .n-tile__name.n-wait{visibility:hidden}\n";


    /* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 LAMPA N APP (own screens) \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */

    var NAPP = {
        el: null, body: null, nav: null, pop: null, popOpen: false, view: null, over: null, eps: null, splash: null,
        screen: '', focusEl: null, visible: false, idleTimer: null,
        heroTimer: null, heroFrame: null, heroId: '', tileTimer: null, tileFrame: null, tileId: '', tileEl: null,
        cache: {}, saverOn: false, lastHeroUrl: ''
    };

    // Reveal replacement artwork only after the browser has decoded it. The off-screen
    // buffer keeps the current picture visible while a new image downloads and decodes.
    function afterImageDecode(img, done) {
        var src = img && (img.currentSrc || img.src);
        if (!img || !done) return;
        function ready() { if ((img.currentSrc || img.src) === src) done(); }
        if (typeof img.decode === 'function') {
            try { img.decode().then(ready, function () {}); } catch (e) {}
        } else ready();
    }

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
        function ok(j) {
            if (lang !== 'en' && path.indexOf('language=') < 0 && enGaps(j)) return tmdb(path + (path.indexOf('?') >= 0 ? '&' : '?') + 'language=en', function (en) { enFill(j, en); keep(j); });
            keep(j);
        }
        function keep(j) {
            NAPP.cache[ck] = { t: Date.now(), d: j };
            var ks = Object.keys(NAPP.cache);
            if (ks.length > 300) ks.sort(function (a, b) { return NAPP.cache[a].t - NAPP.cache[b].t; }).slice(0, 100).forEach(function (k) { delete NAPP.cache[k]; });
            cb(j);
        }
        getJSON(relay, function (j) {
            if (j && (j.results || j.id || j.episodes || j.cast)) ok(j);
            else if (relay !== direct) getJSON(direct, ok, function () { cb(null); });
            else cb(null);
        }, function () { if (relay !== direct) getJSON(direct, ok, function () { cb(null); }); else cb(null); });
    }

    // TMDB has no text in this language for some titles: the description is then empty and the title stays in
    // its own alphabet (Korean, Japanese\u2026). Those are filled from English, one more request for the page
    function enList(j) { return !j ? [] : j.results || j.episodes || (j.id && ('overview' in j) ? [j] : []); }
    function enOdd(x) {
        var t = x.title || x.name, o = x.original_title || x.original_name, ol = x.original_language;
        return !!(t && o && t === o && ol && ol !== LANG.code() && ol !== 'en');
    }
    function enGaps(j) { return enList(j).some(function (x) { return x && x.media_type !== 'person' && (('overview' in x && !x.overview) || enOdd(x)); }); }
    function enFill(j, en) {
        var by = {};
        enList(en).forEach(function (x) { if (x && x.id != null) by[x.id] = x; });
        enList(j).forEach(function (x) {
            var e = x && by[x.id];
            if (!e) return;
            // n_en, n_ent: these words are English only because TMDB has no others (kpWords looks for Russian ones)
            if ('overview' in x && !x.overview) { x.overview = e.overview || ''; x.n_en = 1; }
            if (enOdd(x)) { if (x.title && e.title) x.title = e.title; if (x.name && e.name) x.name = e.name; x.n_ent = 1; }
        });
    }

    function backdrop(d, size) { return d && d.backdrop_path ? imgUrl(size || 'w780', d.backdrop_path) : (d && d.poster_path ? imgUrl('w500', d.poster_path) : ''); }
    function bigArt(d) { return d && d.backdrop_path ? imgUrl('original', d.backdrop_path) : backdrop(d, 'w1280'); }
    function poster(d) { return d && d.poster_path ? imgUrl('w500', d.poster_path) : ''; }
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

    /* Kinopoisk, through Lampa N's service (the key stays there): its rating with IMDb's, and the Russian description and
       title of what TMDB has none for. A title is asked for once per start; the service keeps every answer. */
    NAPP.kp = {};
    function kpFor(d, cb) {
        if (!d || !d.id) return cb(null);
        var k = svcKey(d), c = NAPP.kp[k];
        if (c) { if (c.done) cb(c.v); else c.wait.push(cb); return; }
        c = NAPP.kp[k] = { done: false, v: null, wait: [cb] };
        function fin(v, keep) {
            if (c.done) return;
            c.done = true; c.v = v;
            if (!keep) delete NAPP.kp[k]; // no answer this time: asked again when the title is opened again
            c.wait.forEach(function (f) { f(v); });
        }
        setTimeout(function () { fin(null); }, 8000);
        getJSON(LNS + '/kp/' + k.replace(':', '/'), function (j) { if (j && !j.reason) fin(j, true); else fin(null); }, function () { fin(null); });
    }
    function kpWords(full, d, cb) {
        if (LANG.code() !== 'ru' || !full || !(full.n_en || full.n_ent)) return;
        kpFor(d, function (v) {
            if (!v || LANG.code() !== 'ru') return;
            var was = full.overview, name = titleOf(full), ch = false;
            function put(x, t) { if (x.title) x.title = t; else x.name = t; }
            if (full.n_en && v.text) {
                if (d !== full && (!d.overview || d.overview === was)) { d.overview = v.text; d.n_en = 0; }
                full.overview = v.text; full.n_en = 0; ch = true;
            }
            if (full.n_ent && /[\u0400-\u04ff]/.test(v.name || '')) {
                if (d !== full && titleOf(d) === name) { put(d, v.name); d.n_ent = 0; }
                put(full, v.name); full.n_ent = 0; ch = true;
            }
            if (ch) cb();
        });
    }
    function kpRates(v) {
        var out = [];
        if (v && v.kp) out.push(esc(L('\u041a\u0438\u043d\u043e\u043f\u043e\u0438\u0441\u043a', 'Kinopoisk')) + ' ' + voteHtml({ vote_average: v.kp }));
        if (v && v.imdb) out.push('IMDb ' + voteHtml({ vote_average: v.imdb }));
        return out.map(function (x) { return '<em>' + x + '</em>'; }).join('');
    }

    /* Quality labels (4K, HDR, Dolby Vision, Atmos, TS\u2026). What really played here last counts for two weeks; else what
       versions the title has, from Lampa N's service (it reads their names once for every TV). */
    NAPP.ql = {};
    function qPlayed(d, fmt, cam) {
        var m = /^(\d+)x(\d+) (\S+)( HDR)?(?: \u00b7 (\S+) (\d+))?/.exec(fmt || ''), l = [];
        if (!m || !d || !d.id) return;
        var big = Math.max(+m[1], +m[2]), small = Math.min(+m[1], +m[2]);
        if (cam) l.push('TS');
        if (big >= 3200 || small >= 2000) l.push('4K'); else if (big >= 1250 || small >= 700) l.push('HD');
        if (/dolby/i.test(m[3])) l.push('DV'); else if (m[4]) l.push('HDR');
        if (/joc/i.test(m[5] || '')) l.push('ATMOS'); else if (+m[6] === 8) l.push('7.1'); else if (+m[6] === 6) l.push('5.1');
        var o = store('ln_q'); o[svcKey(d)] = { t: Date.now(), l: l }; storeSet('ln_q', o, 200);
    }
    function qualFor(d, cb) {
        var k = svcKey(d), p = store('ln_q')[k];
        if (p && p.l && Date.now() - p.t < 14 * 864e5) return cb(p.l);
        if (NAPP.ql[k]) return cb(NAPP.ql[k]);
        getJSON(LNS + '/q/' + k.replace(':', '/'), function (j) { if (j && j.l) { NAPP.ql[k] = j.l; cb(j.l); } }, function () {});
    }
    function qualHtml(l) {
        return (l || []).map(function (x) { return '<span class="n-age">' + esc(x === 'DV' ? 'Dolby Vision' : x === 'ATMOS' ? 'Atmos' : x) + '</span>'; }).join('');
    }

    // seasons or running time and the age box, from a full TMDB answer (as Netflix's line under a title)
    function ageOf(full, tv) {
        // one country's marks everywhere: Russian (18+) with a Russian interface, else American (R, TV-14); the other only if it is missing
        var by = {};
        try {
            if (tv) ((full.content_ratings && full.content_ratings.results) || []).forEach(function (r) { if (r.rating && !by[r.iso_3166_1]) by[r.iso_3166_1] = r.rating; });
            else ((full.release_dates && full.release_dates.results) || []).forEach(function (r) { (r.release_dates || []).forEach(function (x) { if (x.certification && !by[r.iso_3166_1]) by[r.iso_3166_1] = x.certification; }); });
        } catch (e) {}
        var first = L('RU', 'US');
        return by[first] || by[first === 'RU' ? 'US' : 'RU'] || '';
    }
    // why that age ("Violence, Language"): TMDB has it in English for some titles
    function ageWhy(full, tv) {
        var out = '';
        try {
            if (L('ru', 'en') !== 'en') return '';
            if (tv) full.content_ratings.results.forEach(function (r) { if (!out && r.iso_3166_1 === 'US' && r.descriptors) out = r.descriptors.slice(0, 2).join(', '); });
            else full.release_dates.results.forEach(function (r) { if (r.iso_3166_1 === 'US') (r.release_dates || []).forEach(function (x) { if (!out && x.descriptors) out = x.descriptors.slice(0, 2).join(', '); }); });
        } catch (e) {}
        return out;
    }
    function lengthBits(full, tv) {
        var out = [], age = ageOf(full, tv);
        var mins = full.runtime || (full.episode_run_time && full.episode_run_time[0]) || 0;
        if (tv && full.number_of_seasons) out.push('<span>' + full.number_of_seasons + ' ' + esc(L(full.number_of_seasons === 1 ? '\u0441\u0435\u0437\u043e\u043d' : full.number_of_seasons < 5 ? '\u0441\u0435\u0437\u043e\u043d\u0430' : '\u0441\u0435\u0437\u043e\u043d\u043e\u0432', full.number_of_seasons > 1 ? 'seasons' : 'season')) + '</span>');
        else if (mins) out.push('<span>' + (Math.floor(mins / 60) ? Math.floor(mins / 60) + L(' \u0447 ', ' h ') : '') + (mins % 60) + L(' \u043c\u0438\u043d', ' min') + '</span>');
        if (age) out.push('<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>');
        return out;
    }
    function fullUrl(d) { var tv = isTv(d); return (tv ? 'tv/' : 'movie/') + d.id + '?append_to_response=credits,' + (tv ? 'content_ratings' : 'release_dates'); }

    /* \u2500\u2500 open the real Lampa card (MODS's lives there) \u2500\u2500 */
    // where Play goes: MODS's, Lampa N's torrents, an online source from Lampa's list (Filmix, BWA\u2026) or Lampa's own menu
    function playSource() { return String(field('ln_play_src') || 'mods'); }

    // how: {src: another source this once, plain: show the source's own page}
    function openFull(d, ctx, how) {
        if (!d) return;
        var srcPick = (how && how.src) || playSource();
        if (srcPick === 'torrents') {
            // this title's page is open already: its torrents open over it, so Back goes one step
            var pg = overOn() && NAPP.over.querySelector('.n-dp');
            if (pg && pg.n_full && pg.n_data && pg.n_data.id === d.id && isTv(pg.n_data) === isTv(d)) openTorrents(pg.n_full, pg.n_data, ctx);
            else openDetails(d, { torrents: true, ctx: ctx });
            return;
        }
        // the details page stays open underneath, so Back returns to it (and to the episode picked);
        // its trailer stops when the app hides
        // open it exactly the way Lampa's own rows do, with Lampa's own catalogue source
        var src = d.source || (Lampa.Storage.field ? Lampa.Storage.field('source') : '') || Lampa.Storage.get('source', 'tmdb') || 'tmdb';
        if (src !== 'tmdb' && src !== 'cub') src = 'tmdb';
        if (isTv(d) && !d.name && d.title) d.name = d.title;
        if (isTv(d) && !d.original_name) d.original_name = d.original_title || d.name;
        var obj = { url: d.url || '', component: 'full', id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d, source: src, page: 1, ln_auto: srcPick !== 'ask', ln_src: srcPick, ln_ctx: ctx || null };
        if (srcPick !== 'ask' && !(how && how.plain)) GO.start(d, ctx, srcPick, how && how.keep); else { GO.on = false; GO.direct = false; }
        Lampa.Activity.push(obj);
        if (srcPick !== 'ask') autoWatch(obj);
    }

    // Press the card's watch button for the user (MODS's first), behind a black loading screen
    function loadCover(on, go) {
        if (GO.on && !go) return; // a film is starting: its picture stays until the film is there
        var c = document.querySelector('.n-load');
        if (!c) {
            c = document.createElement('div');
            c.className = 'n-load';
            c.innerHTML = '<div class="n-load__bg"></div><div class="n-splash__n">N</div><div class="n-splash__spin"></div>';
            document.body.appendChild(c);
        }
        c.classList.toggle('on', !!on);
    }

    function watchButton(root) {
        var btns = root.querySelectorAll('.full-start__button, .full-start-new__buttons .selector');
        var mods = null, play = null, tor = null;
        for (var i = 0; i < btns.length; i++) {
            var b = btns[i], txt = (b.textContent || '').toLowerCase();
            if (!mods && txt.indexOf('mods') >= 0) mods = b;
            if (!play && (b.classList.contains('button--play') || b.classList.contains('view--online'))) play = b;
            if (!tor && b.classList.contains('view--torrent')) tor = b;
        }
        return { mods: mods, play: play, tor: tor };
    }

    // MODS's failed to load this time (Lampa lists it among its plugin errors): don't wait for its button
    function modsMissing() {
        try {
            var P = Lampa.Plugins, bad = P && P.errors ? P.errors() || [] : [];
            for (var i = 0; i < bad.length; i++) if (/modss/i.test(String(bad[i]))) return true;
        } catch (e) {}
        return false;
    }

    // Lampa's source menu was closed without a choice: go straight back to Lampa N
    function backIfMenuClosed(obj) {
        var seen = false, n = 0;
        (function tick() {
            var a = Lampa.Activity.active && Lampa.Activity.active();
            if (a !== obj) return;
            if (document.body.classList.contains('selectbox--open')) seen = true;
            else if (seen) {
                setTimeout(function () {
                    var a2 = Lampa.Activity.active && Lampa.Activity.active(), playing = false;
                    try { playing = !!(Lampa.Player.opened && Lampa.Player.opened()); } catch (e) {}
                    if (a2 === obj && !playing && !document.body.classList.contains('selectbox--open')) { try { Lampa.Activity.backward(); } catch (e) {} }
                }, 700);
                return;
            }
            if (++n < 600) setTimeout(tick, 200);
        })();
    }

    function autoWatch(obj) {
        loadCover(true);
        var tries = 0;
        var noMods = modsMissing();
        if (noMods && (obj.ln_src || 'mods') === 'mods') { try { Lampa.Noty.show(L('MODS\'s \u043d\u0435 \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u043b\u0441\u044f \u2014 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a', 'MODS\'s did not load \u2014 pick a source')); } catch (e) {} }
        (function look() {
            var act = Lampa.Activity.active && Lampa.Activity.active();
            if (!act || act !== obj) { loadCover(false); return; }
            var root = obj.activity && obj.activity.render ? obj.activity.render(true) : document;
            if (root && root.jquery) root = root[0];
            var found = watchButton(root || document);
            var want = obj.ln_src || 'mods';
            // MODS's adds its button a moment after the card loads: wait for it, the plain play button is the last resort
            // the search moved on to this provider by itself: only this one will do
            var hop = GO.on && SRC.E && SRC.E.hop;
            if (hop) { if (want === 'mods') found.play = null; else found.mods = null; if (tries > 40 && !found.play && !found.mods) { SRC.over('none'); return; } }
            var btn = want === 'mods' ? (found.mods || (tries > 40 || noMods ? found.play : null)) : (found.play || (tries > 40 ? found.mods : null));
            if (btn) {
                obj.ln_done = true;
                setTimeout(function () {
                    var ctx = obj.ln_ctx && obj.ln_ctx.season != null ? { season: obj.ln_ctx.season } : {};
                    // MODS's then gets taken to this exact episode (seg_shell modsEpisode)
                    NAPP.wantEp = btn === found.mods && obj.ln_ctx && obj.ln_ctx.episode != null ? { season: obj.ln_ctx.season, episode: obj.ln_ctx.episode, t: Date.now() } : null;
                    try { $(btn).trigger('hover:enter', ctx); } catch (e) {}
                    // an online source by name (Filmix, BWA\u2026): pick it in Lampa's source menu
                    if (want !== 'mods' && btn === found.play) pickFromMenu(want);
                    if (btn === found.play) backIfMenuClosed(obj);
                    // keep the old card hidden until MODS's own page or menu is up
                    var w = 0;
                    (function gone() {
                        var a = Lampa.Activity.active && Lampa.Activity.active();
                        var b = document.body.classList;
                        if (a !== obj || b.contains('selectbox--open') || ++w > 40) { setTimeout(function () { loadCover(false); }, 250); return; }
                        setTimeout(gone, 150);
                    })();
                }, 200);
                return;
            }
            if (++tries < 80) setTimeout(look, 150);
            else loadCover(false);
        })();
    }

    function pickFromMenu(want) {
        var names = { filmix: ['filmix'], bwa: ['bwa'], online: ['online', '\u043e\u043d\u043b\u0430\u0439\u043d'], lampac: ['lampac'] }[want] || [want];
        var n = 0;
        (function look() {
            if (document.body.classList.contains('selectbox--open')) {
                var items = document.querySelectorAll('.selectbox-item');
                for (var i = 0; i < items.length; i++) {
                    var txt = (items[i].textContent || '').toLowerCase();
                    for (var k = 0; k < names.length; k++) if (txt.indexOf(names[k]) >= 0) { if (SRC.E) SRC.E.named = true; $(items[i]).trigger('hover:enter'); return; }
                }
                // the menu is up but the source isn't in it
                if (GO.on) { try { (Lampa.Select.closeAll || Lampa.Select.hide)(); } catch (e) {} SRC.over('none'); }
                return;
            }
            if (++n < 30) setTimeout(look, 120);
        })();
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


    /* \u2500\u2500 picture store: pictures are kept on the TV (IndexedDB) so they show at once next time \u2500\u2500
       The TV's own web cache is small (~20 MB) and the big pictures push the others out.
       PIC.src(url): the stored copy if it is already read, else the web address.
       PIC.get(url, cb): the stored copy when there is one (read from storage), else the web address;
       a picture not stored yet is fetched and kept in the background. Oldest removed first over 300 MB. */
    var PIC = {
        ON: false,
        db: null, keys: {}, mem: {}, q: [], busy: 0, total: 0, LIMIT: 300 * 1024 * 1024, opened: false,
        waits: [],
        t0: Date.now(),
        open: function (cb0) {
            if (PIC.ready) return cb0 && cb0();
            if (cb0) PIC.waits.push(cb0);
            if (PIC.opened) return;
            PIC.opened = true;
            function cb() { PIC.ready = true; var w = PIC.waits; PIC.waits = []; w.forEach(function (f) { try { f(); } catch (e) {} }); }
            try {
                if (!window.indexedDB) return cb && cb();
                // Switched off (Tony, 13 Dec): measured on the Chromecast, 6 runs each, the store made Down no faster
                // (on ~240 ms, off ~232 ms per key) and posters no earlier (both ~1% seen loading), while it downloaded
                // every new picture a second time and once froze the page 0.35 s handing a picture over. The TV's own web
                // cache keeps TMDB pictures (they are sent with a one-year lifetime). The old copies are removed once.
                // Set PIC.ON = true to bring it back.
                if (!PIC.ON) {
                    if (localStorage.getItem('ln_pic_total') !== null) {
                        try { indexedDB.deleteDatabase('ln_pics'); } catch (e) {}
                        try { localStorage.removeItem('ln_pic_total'); } catch (e) {}
                    }
                    return cb && cb();
                }
                var rq = indexedDB.open('ln_pics', 1);
                rq.onupgradeneeded = function () {
                    var st = rq.result.createObjectStore('p', { keyPath: 'u' });
                    st.createIndex('t', 't');
                };
                rq.onsuccess = function () {
                    PIC.db = rq.result;
                    PIC.total = parseInt(localStorage.getItem('ln_pic_total'), 10) || 0;
                    try {
                        var k = PIC.db.transaction('p').objectStore('p').getAllKeys();
                        k.onsuccess = function () { (k.result || []).forEach(function (u) { PIC.keys[u] = 1; }); cb && cb(); PIC.pump(); };
                        k.onerror = function () { cb && cb(); };
                    } catch (e) { cb && cb(); }
                };
                rq.onerror = function () { cb && cb(); };
            } catch (e) { cb && cb(); }
        },
        ok: function (url) { return url && /^https?:\/\/.*\/t\/p\/(w\d+|original)\//.test(url); },
        src: function (url) { if (url && PIC.mem[url]) { PIC.memT[url] = Date.now(); return PIC.mem[url]; } return url; },
        // pictures read back from storage stay in memory only while they are in use: at most ~300, those not
        // used for a minute go first (endless rows would otherwise keep every picture ever shown)
        // back: picture copy -> its web address. A copy freed while a picture still points at it (a poster drawn
        // later from data-src, Back to a row after a long time) breaks; the picture then loads from the web.
        memT: {}, memN: 0, back: {},
        fix: function (img) {
            var s = img && img.getAttribute('src'), u = s && PIC.back[s];
            if (!u || img.n_picFix) return;
            img.n_picFix = true; img.n_picJust = true;
            img.src = u;
        },
        memTrim: function () {
            if (PIC.memN <= 350) return;
            var now = Date.now(), ks = Object.keys(PIC.mem).filter(function (u) { return now - (PIC.memT[u] || 0) > 60000; });
            ks.sort(function (a, b) { return (PIC.memT[a] || 0) - (PIC.memT[b] || 0); });
            ks.slice(0, PIC.memN - 250).forEach(function (u) {
                try { URL.revokeObjectURL(PIC.mem[u]); } catch (e) {}
                delete PIC.mem[u]; delete PIC.memT[u]; PIC.memN--;
            });
        },
        // read stored pictures into memory before a row is drawn; cb runs when done or after `wait` ms
        warm: function (urls, cb, wait) {
            var need = (urls || []).filter(function (u) { return u && PIC.keys[u] && !PIC.mem[u]; }), done = false;
            function fin() { if (!done) { done = true; cb && cb(); } }
            if (!PIC.db || !need.length) return fin();
            setTimeout(fin, wait || 150);
            try {
                var st = PIC.db.transaction('p').objectStore('p');
                need.forEach(function (u) {
                    var g = st.get(u);
                    g.onsuccess = function () { if (g.result && g.result.b && !PIC.mem[u]) { PIC.mem[u] = URL.createObjectURL(g.result.b); PIC.back[PIC.mem[u]] = u; PIC.memT[u] = Date.now(); PIC.memN++; } };
                });
                st.transaction.oncomplete = function () { fin(); PIC.memTrim(); };
                st.transaction.onerror = fin;
            } catch (e) { fin(); }
        },
        get: function (url, cb) {
            if (!url) return cb(url);
            if (PIC.mem[url]) { PIC.memT[url] = Date.now(); return cb(PIC.mem[url]); }
            if (PIC.keys[url] && PIC.db) return PIC.warm([url], function () { cb(PIC.mem[url] || url); }, 400);
            cb(url);
            PIC.keep(url);
        },
        // fetch and store a picture in the background (also how pictures are loaded ahead)
        keep: function (url) {
            if (!PIC.db || !PIC.ok(url) || PIC.keys[url] || PIC.q.indexOf(url) >= 0) return;
            PIC.q.push(url);
            if (PIC.q.length > 200) { PIC.q.pop(); return; }
            PIC.pump();
        },
        pump: function () {
            if (!PIC.db || PIC.busy >= 2 || !PIC.q.length) return;
            // start-up and the first trailer come first: background fetching waits ~20 s after Lampa starts
            var wait = PIC.t0 + 20000 - Date.now();
            if (wait > 0) { clearTimeout(PIC.later); PIC.later = setTimeout(PIC.pump, wait); return; }
            // never while a video is starting or the remote is moving fast
            if (typeof NAPP !== 'undefined' && (NAPP.busyUntil || 0) > Date.now()) { clearTimeout(PIC.later); PIC.later = setTimeout(PIC.pump, 800); return; }
            var url = PIC.q.shift();
            if (PIC.keys[url]) return PIC.pump();
            PIC.busy++;
            var x = new XMLHttpRequest(), fin = false;
            function next() { if (fin) return; fin = true; PIC.busy--; setTimeout(PIC.pump, 30); }
            try {
                x.open('GET', url, true);
                x.responseType = 'blob';
                x.timeout = 20000;
                x.onload = function () {
                    var b = x.response;
                    if (x.status !== 200 || !b || !b.size || !/image/.test(b.type || 'image')) return next();
                    try {
                        var tx = PIC.db.transaction('p', 'readwrite');
                        tx.objectStore('p').put({ u: url, b: b, t: Date.now(), s: b.size });
                        tx.oncomplete = function () {
                            PIC.keys[url] = 1;
                            PIC.total += b.size;
                            try { localStorage.setItem('ln_pic_total', String(PIC.total)); } catch (e) {}
                            if (PIC.total > PIC.LIMIT) PIC.trim();
                            next();
                        };
                        tx.onerror = tx.onabort = next;
                    } catch (e) { next(); }
                };
                x.onerror = x.ontimeout = x.onabort = next;
                x.send();
            } catch (e) { next(); }
        },
        trim: function () {
            if (PIC.trimming) return;
            PIC.trimming = true;
            try {
                var tx = PIC.db.transaction('p', 'readwrite'), goal = PIC.LIMIT * 0.85;
                var cur = tx.objectStore('p').index('t').openCursor();
                cur.onsuccess = function () {
                    var c = cur.result;
                    if (!c || PIC.total <= goal) return;
                    PIC.total -= (c.value.s || 0);
                    delete PIC.keys[c.value.u];
                    if (PIC.mem[c.value.u]) { try { URL.revokeObjectURL(PIC.mem[c.value.u]); } catch (e) {} delete PIC.mem[c.value.u]; PIC.memN--; }
                    c['delete']();
                    c['continue']();
                };
                tx.oncomplete = tx.onerror = function () {
                    PIC.trimming = false;
                    try { localStorage.setItem('ln_pic_total', String(Math.max(0, PIC.total))); } catch (e) {}
                };
            } catch (e) { PIC.trimming = false; }
        },
        // how much is stored (for Settings \u2192 About)
        info: function () { return PIC.ON ? Object.keys(PIC.keys).length + ' / ' + Math.round(PIC.total / 1048576) + ' MB' : L('\u0432\u044b\u043a\u043b\u044e\u0447\u0435\u043d\u043e', 'off'); },
        clear: function () {
            try { if (PIC.db) PIC.db.transaction('p', 'readwrite').objectStore('p').clear(); } catch (e) {}
            PIC.keys = {}; PIC.total = 0;
            try { localStorage.setItem('ln_pic_total', '0'); } catch (e) {}
        }
    };
    /* \u2500\u2500 focus: spatial navigation over .n-f elements, section by section \u2500\u2500 */

    function overOn() { return NAPP.over && NAPP.over.classList.contains('on'); }

    function rootEl() {
        if (NAPP.popOpen) return NAPP.pop;
        if (overOn()) return NAPP.eps && NAPP.eps.classList.contains('on') ? NAPP.eps : NAPP.over;
        return NAPP.el;
    }

    function visible(e) { return e && e.offsetParent !== null; }

    function focusables(scope) {
        var list = (scope || rootEl()).querySelectorAll('.n-f');
        var out = [];
        if (scope && scope.classList.contains('n-f') && visible(scope)) out.push(scope);
        for (var i = 0; i < list.length; i++) {
            var e = list[i];
            if (!visible(e)) continue;
            if (!scope && !NAPP.popOpen && NAPP.pop && NAPP.pop.contains(e)) continue;
            if (!scope && overOn() && NAPP.eps && NAPP.eps.classList.contains('on') === false && NAPP.eps.contains(e)) continue;
            if (!scope && rootEl() === NAPP.el && NAPP.over && NAPP.over.contains(e)) continue;
            out.push(e);
        }
        return out;
    }

    function inNav(e) { return !!(e && NAPP.nav && NAPP.nav.contains(e)); }

    function setFocus(e, quiet) {
        if (!e) return;
        var prev = NAPP.focusEl !== e ? NAPP.focusEl : null;
        // fast Up into the top menu passes the big picture: draw that step first, so the page scrolls back to the
        // top (Chromecast: 10 x Up left the page stuck on the Top 10 row with the focus in the menu)
        if (NAPP.inKey && NAPP.paintP && prev && inNav(e) && !inNav(prev)) focusPaint();
        if (prev) prev.classList.remove('is-f');
        NAPP.focusEl = e;
        e.classList.add('is-f');
        var sec = e.closest('.n-sec');
        if (sec) sec.n_last = e;
        if (!inNav(e) && rootEl() === NAPP.el) NAPP.lastContent = e;
        if (!NAPP.paintP) NAPP.paintP = { from: NAPP.shownEl, loud: false };
        if (!quiet) NAPP.paintP.loud = true;
        // an arrow from the remote: the page is drawn once per frame, for where the focus is by then.
        // Fast presses only move the white frame; rows open, slide and scroll for the last one (measured on
        // the TCL: one press cost 35-280 ms of layout, so presses queued up and the screen froze).
        // Rows and pictures never wait for the remote (3.04 lesson); only this drawing is per frame.
        if (NAPP.inKey && window.requestAnimationFrame) {
            if (!NAPP.paintRaf) NAPP.paintRaf = requestAnimationFrame(focusPaint);
            return;
        }
        focusPaint();
    }

    function focusPaint() {
        if (NAPP.paintRaf) { cancelAnimationFrame(NAPP.paintRaf); NAPP.paintRaf = 0; }
        var p = NAPP.paintP, e = NAPP.focusEl;
        NAPP.paintP = null;
        if (!p || !e) return;
        var prev = p.from && p.from !== e ? p.from : null;
        NAPP.shownEl = e;
        if (prev) $(prev).trigger('n:blur');
        catFocus(e);
        NAPP.el.classList.toggle('n-in-nav', inNav(e));
        // Netflix: the colour around the hero goes black once the rows have the focus
        NAPP.el.classList.toggle('n-low', !!(e.closest && e.closest('.n-row')));
        activateRow(e, prev);
        bringIntoView(e, prev);
        if (p.loud) $(e).trigger('n:focus');
        clearTimeout(NAPP.aheadT);
        NAPP.aheadT = setTimeout(postersAhead, 450);
    }

    // The rows just below and above the focus: their posters are loaded and unpacked while the remote rests, so the
    // row that opens next shows them at once and the move itself has less to unpack (measured: unpacking pictures
    // during a move down is what makes its frames late)
    function postersAhead() {
        var act = NAPP.view && NAPP.view.querySelector('.n-row.is-act');
        if (!act) return;
        var rows = [], n;
        for (n = act.nextElementSibling; n; n = n.nextElementSibling) if (n.classList.contains('n-row')) { rows.push(n); break; }
        for (n = act.previousElementSibling; n; n = n.previousElementSibling) if (n.classList.contains('n-row')) { rows.push(n); break; }
        rows.forEach(function (row) {
            var track = row.querySelector('.n-row__track');
            if (!track) return;
            var items = track.children, at = 0, last = row.n_last, i;
            for (i = 0; i < items.length; i++) if (last && (items[i] === last || items[i].contains(last))) at = i;
            for (i = at; i < items.length && i <= at + 6; i++) {
                var im = items[i].querySelector('img.n-tile__po');
                if (!im) continue;
                var ds = im.getAttribute('data-src');
                if (ds) { im.src = PIC.src(ds); im.removeAttribute('data-src'); holdPic(im); }
                if (!im.n_dec && im.decode) { im.n_dec = 1; im.decode()['catch'](function () {}); }
            }
        });
    }

    // The row holding the focus shows big tiles; every other row shows small ones
    function activateRow(e, prev) {
        var row = e.closest('.n-row');
        var scroll = e.closest('.n-scroll');
        if (!scroll) return;
        var acts = scroll.querySelectorAll('.n-row.is-act');
        for (var i = 0; i < acts.length; i++) {
            if (acts[i] === row) continue;
            acts[i].classList.remove('is-act');
            placeTrack(acts[i]);
        }
        if (row && !row.classList.contains('is-act')) {
            // switch sizes without animation, then measure
            row.classList.add('n-snap', 'is-act');
            loadPostersNear(row);
            void row.offsetWidth;
            placeTrack(row);
            setTimeout(function () { row.classList.remove('n-snap'); }, 30);
        }
        nearPosters();
    }

    /* \u2500\u2500 proportion profiles (dev/profiles): one class on the app decides every size \u2500\u2500 */
    function propName() { return field('ln_prop') === 'netflix' ? 'netflix' : 'original'; }

    function applyProp() {
        var app = NAPP.el, name = propName();
        if (!app || app.classList.contains('n-p-' + name)) return;
        app.classList.add('n-snap');
        app.classList.remove('n-p-original', 'n-p-netflix');
        app.classList.add('n-p-' + name);
        void app.offsetWidth;
        nearPosters();
        var rows = app.querySelectorAll('.n-row');
        for (var i = 0; i < rows.length; i++) placeTrack(rows[i]);
        if (NAPP.focusEl && app.contains(NAPP.focusEl)) bringIntoView(NAPP.focusEl);
        navPill();
        setTimeout(function () { app.classList.remove('n-snap'); }, 60);
    }

    // Netflix proportions: closed rows show posters too. Like Lampa's own screens (pictures for everything within
    // about two screens), the three rows below the focus and the one above get theirs early, so fast Down finds
    // them drawn
    function nearPosters() {
        if (!NAPP.view || propName() !== 'netflix') return;
        var act = NAPP.view.querySelector('.n-row.is-act'), n = act ? act.nextElementSibling : NAPP.view.querySelector('.n-row'), k = 0;
        for (; n && k < 3; n = n.nextElementSibling) if (n.classList.contains('n-row')) { if (!n.n_pl) loadPosters(n); k++; }
        for (n = act && act.previousElementSibling; n; n = n.previousElementSibling) if (n.classList.contains('n-row')) { if (!n.n_pl) loadPosters(n); break; }
    }

    // a row opening for the first time: the posters on screen (2 before to 8 after its place) at once, the rest of
    // the row a moment later (it may hold 50; asking for all of them at once was part of the slow first frame of a
    // move down). Never waits for the remote to rest.
    function loadPostersNear(row) {
        var track = row.querySelector('.n-row__track');
        if (row.n_pl || !track) { loadPosters(row); return; }
        var items = track.children, at = 0, last = row.n_last, i, j;
        for (i = 0; i < items.length; i++) if (last && (items[i] === last || items[i].contains(last))) { at = i; break; }
        row.n_pl = 1;
        for (i = Math.max(0, at - 2); i < items.length && i <= at + 8; i++) {
            var im = items[i].querySelectorAll('img[data-src]');
            for (j = 0; j < im.length; j++) { im[j].src = PIC.src(im[j].getAttribute('data-src')); im[j].removeAttribute('data-src'); holdPic(im[j]); }
        }
        setTimeout(function () { if (row.isConnected) loadPosters(row); }, 250);
    }

    function loadPosters(row) {
        row.n_pl = 1;
        var imgs = row.querySelectorAll('img[data-src]');
        for (var i = 0; i < imgs.length; i++) { imgs[i].src = PIC.src(imgs[i].getAttribute('data-src')); imgs[i].removeAttribute('data-src'); holdPic(imgs[i]); }
    }

    function gapOf(track) {
        var cs = getComputedStyle(track);
        return parseFloat(cs.columnGap || cs.gap || 0) || 0;
    }

    // Slide a row so its remembered item sits at the left edge
    /* Slides go on from where they are (3.40). Every press used to start from the old resting place, also while the last
       slide was still moving, and braked on every step: at a steady pace the posters stood still in half of the frames
       and then leapt up to half a step (Mac, test/hold.py). YouTube TV (Cobalt, smooth-key-scroll) and LG (Enact,
       ScrollAnimator) keep an even speed while a key is held; so do we. A single press moves as before. */
    var GL_PACE = 300, GL_END = 160; // presses closer than this (ms) are one movement; how long it brakes at its end
    // how much of a slide is still to go: 1 at its start, 0 when it has ended. From the animation's own clock: its
    // getComputedTiming().progress is only made new when something asks for a layout
    function glideLeft(g) {
        var t, lo = 0, hi = 1, s, i;
        if (!g || !g.a) return 0;
        t = g.a.currentTime || 0;
        if (t >= (g.even ? g.even + GL_END : g.ms)) return 0;
        if (g.even) {
            if (t < g.even) return 1 - t / (g.even + GL_END / 2);
            t = 1 - (t - g.even) / GL_END;
            return t * t * GL_END / 2 / (g.even + GL_END / 2);
        }
        t /= g.ms; // cubic-bezier(.2,.8,.2,1): find its point at this time
        for (i = 0; i < 12; i++) { s = (lo + hi) / 2; if (0.6 * s * (1 - s) + s * s * s < t) lo = s; else hi = s; }
        return 1 - (2.4 * s * (1 - s) * (1 - s) + 3 * s * s * (1 - s) + s * s * s);
    }
    // move: px this press adds; draw(px, k): the style for a place px before the end (k: part of the way left);
    // els: the elements that move together; ms: a single press's time
    function glide(own, move, draw, els, ms) {
        var old = own.n_gl, now = Date.now(), gap = old ? now - old.t : 9999, rest = old ? old.from * glideLeft(old) : 0;
        var g = own.n_gl = { t: now, from: move + rest, ms: ms, pace: 0, even: 0, a: null };
        if (gap < GL_PACE) {
            // the remote's own pace, evened out: a slow TV sees presses 90 and 180 ms apart that were 160 apart. What is
            // left of the last slide is caught up with half as fast, not all at once
            g.pace = old.pace ? (old.pace * 2 + gap) / 3 : gap;
            g.even = Math.max(60, g.pace * 1.05 * Math.max(0.5, Math.min(2, 1 + (move ? rest / move : 0) / 2)));
        }
        if (Math.abs(g.from) < 0.5 || !els.length) return g;
        var end = GL_END / 2 / (g.even + GL_END / 2);
        var frames = g.even ? [
            { transform: draw(g.from, 1), easing: 'linear' },
            { transform: draw(g.from * end, end), offset: g.even / (g.even + GL_END), easing: 'cubic-bezier(.33,.67,.67,1)' },
            { transform: draw(0, 0) }
        ] : [{ transform: draw(g.from, 1) }, { transform: draw(0, 0) }];
        var opt = g.even ? { duration: g.even + GL_END, easing: 'linear' } : { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' };
        // while a key is held the slide goes by the clock: left alone, the browser starts it only once the TV has drawn
        // the page, the next press comes before that, and the posters stand still and then leap (TCL, 19 Dec)
        var at = g.even && document.timeline ? document.timeline.currentTime : null;
        for (var i = 0; i < els.length; i++) {
            var a = els[i].animate(frames, opt);
            if (at != null) try { a.startTime = at; } catch (e) {}
            if (!g.a) g.a = a;
        }
        return g;
    }

    function placeTrack(row, prev) {
        var track = row.querySelector('.n-row__track');
        if (!track) return;
        var items = track.children, idx = 0, last = row.n_last;
        for (var i = 0; i < items.length; i++) if (last && (items[i] === last || items[i].contains(last))) idx = i;
        var x = 0, g = gapOf(track), prevIdx = -1;
        for (var pi = 0; pi < items.length; pi++) if (prev && (items[pi] === prev || items[pi].contains(prev))) { prevIdx = pi; break; }
        function before(index) {
            var sum = 0;
            // exact widths (offsetWidth rounds to whole pixels: on the Chromecast the frame drifted ~0.5 px left
            // per step, 64 -> 59 px after 10 steps; Tony saw the wide tile out of line with the row title)
            for (var j = 0; j < index; j++) sum += items[j].getBoundingClientRect().width + g;
            return sum;
        }
        function mediaInset(item) {
            var box = item && item.querySelector('.n-rank__box');
            return box ? box.getBoundingClientRect().left - item.getBoundingClientRect().left : 0;
        }
        function targetX() {
            return Math.max(0, before(idx) + mediaInset(items[idx]) - mediaInset(items[0]));
        }
        // moving left: the new title jumps into the first place at once and opens to the right,
        // exactly like moving right (no sliding in from the left)
        var back = false;
        if (prevIdx >= 0 && prev !== 'again') back = prevIdx > idx;
        var fwd = !back && prevIdx >= 0 && prev !== 'again' && prevIdx < idx;
        if (back || fwd) {
            // Netflix TV (measured from Tony's video): the white frame never moves or grows. The old title and the
            // new one change size at once, the new picture fades in inside the frame (~.2 s) and the posters
            // beside it slide one step (~.16 s).
            var cur = items[idx];
            var boxes = [prev, cur].concat(Array.prototype.slice.call(prev.querySelectorAll('.n-rank__box')), cur ? Array.prototype.slice.call(cur.querySelectorAll('.n-rank__box')) : []);
            boxes.forEach(function (b) { if (b) b.style.transition = 'none'; });
            void track.offsetWidth;
            // Rank cards do not all have the same width: two-digit numbers are wider than 1\u20139.
            // Sum the actual settled widths so the selected media stays on the same left anchor.
            x = targetX();
            var oldX = 0, tm = /translateX\(\s*(-?[\d.]+)px\s*\)/.exec(track.style.transform || '');
            if (tm) oldX = -parseFloat(tm[1]);
            var shift = x - oldX;
            track.style.transition = 'none';
            track.style.transform = 'translateX(' + (-Math.max(0, x)) + 'px)';
            var after = [];
            for (var a = idx + 1; a < items.length && a <= idx + 8; a++) after.push(items[a]);
            var info = row.querySelector('.n-row__info');
            if (cur && cur.animate) {
                // the same slide and fade, started by the browser's own animations: no second full layout of the
                // page per press (the class way needed one to restart them)
                glide(row, shift, function (px) { return 'translateX(' + px + 'px)'; }, after, 160);
                var media = cur.querySelector('.n-rank__box .n-tile__media') || cur.querySelector('.n-tile__media');
                if (media) media.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
                if (info) info.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
                // the same marks as the class way, so a row opened again later fades its title in as before
                if (cur) cur.classList.add('n-in');
                if (info) info.classList.add('n-in');
                // the row's own slide comes back for later moves once this frame has its new place
                requestAnimationFrame(function () { track.style.transition = ''; });
                setTimeout(function () { boxes.forEach(function (b) { if (b) b.style.transition = ''; }); }, 200);
                return;
            }
            if (Math.abs(shift) > 0.5) after.forEach(function (it) { it.style.transition = 'none'; it.style.transform = 'translateX(' + shift + 'px)'; });
            if (cur) { cur.classList.remove('n-in'); }
            if (info) info.classList.remove('n-in');
            void track.offsetWidth;
            track.style.transition = '';
            if (cur) cur.classList.add('n-in');
            if (info) info.classList.add('n-in');
            after.forEach(function (it) { it.style.transition = 'transform .16s cubic-bezier(.2,.8,.2,1)'; it.style.transform = ''; });
            setTimeout(function () {
                boxes.forEach(function (b) { if (b) b.style.transition = ''; });
                after.forEach(function (it) { if (!it.style.transform) it.style.transition = ''; });
            }, 200);
            return;
        }
        x = targetX();
        track.style.transform = 'translateX(' + (-Math.max(0, x)) + 'px)';
    }

    function bringIntoView(e, prev) {
        var row = e.closest('.n-row');
        if (row && row.classList.contains('is-act')) placeTrack(row, prev);
        var page = e.closest('.n-scroll');
        if (!page) return;
        var sec = e.closest('.n-sec') || e;
        // the page of a details view moves only as much as it must
        if (page.closest('.n-dp') || page.closest('.n-eps') || page.getAttribute('data-mode') === 'fit') {
            var viewH = page.parentNode.clientHeight || window.innerHeight;
            var top = 0, n = e;
            while (n && n !== page) { top += n.offsetTop; n = n.offsetParent; if (n && !page.contains(n)) break; }
            var r = e.getBoundingClientRect(), pr = page.getBoundingClientRect();
            var y = r.top - pr.top; // position inside the page
            var cur = -parseFloat((page.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0;
            var need = cur;
            var pad = viewH * 0.08;
            var h = Math.max(r.height, sec.classList.contains('n-row') ? sec.offsetHeight : 0);
            var sTop = sec.classList.contains('n-row') ? sec.getBoundingClientRect().top - pr.top : y;
            if (sTop + h > cur + viewH - pad) need = sTop + h - viewH + pad;
            if (sTop < cur + pad) need = Math.max(0, sTop - pad);
            if (e.closest('.n-dp__top')) need = 0;
            page.style.transform = 'translateY(' + (-Math.max(0, need)) + 'px)';
            return;
        }
        var first = page.querySelector('.n-sec');
        var y2 = sec === first ? 0 : sec.offsetTop - (sec.classList.contains('n-row') ? 4 : 12);
        page.style.transform = 'translateY(' + (-Math.max(0, y2)) + 'px)';
    }

    function nearest(list, from, dir) {
        var a = from.getBoundingClientRect();
        var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        var best = null, bestScore = Infinity;
        list.forEach(function (e) {
            if (e === from) return;
            var b = e.getBoundingClientRect();
            var bx = b.left + b.width / 2, by = b.top + b.height / 2;
            var dx = bx - ax, dy = by - ay, main, side;
            if (dir === 'right') { if (b.left < a.right - 2 && dx <= 2) return; main = dx; side = Math.abs(dy); }
            if (dir === 'left') { if (b.right > a.left + 2 && dx >= -2) return; main = -dx; side = Math.abs(dy); }
            if (dir === 'down') { if (b.top < a.bottom - 2 && dy <= 2) return; main = dy; side = Math.abs(dx); }
            if (dir === 'up') { if (b.bottom > a.top + 2 && dy >= -2) return; main = -dy; side = Math.abs(dx); }
            if (main <= 0) return;
            if ((dir === 'left' || dir === 'right') && side > Math.max(a.height, b.height) * 0.8) return;
            var score = main + side * (dir === 'up' || dir === 'down' ? 0.35 : 2.5);
            if (score < bestScore) { bestScore = score; best = e; }
        });
        return best;
    }

    // Track order of items in a row, so left/right is exact even while tiles resize
    function rowStep(cur, dir) {
        var track = cur.closest('.n-row__track');
        if (!track) return null;
        var items = track.children, i = 0;
        for (var k = 0; k < items.length; k++) if (items[k] === cur) i = k;
        var j = i + (dir === 'right' ? 1 : -1);
        return items[j] && items[j].classList.contains('n-f') ? items[j] : null;
    }

    function sections(root) {
        var all = root.querySelectorAll('.n-sec'), out = [];
        for (var i = 0; i < all.length; i++) {
            if (!visible(all[i])) continue;
            if (root === NAPP.el && NAPP.over.contains(all[i])) continue;
            if (focusables(all[i]).length) out.push(all[i]);
        }
        return out;
    }

    function enterSection(sec, from) {
        var last = sec.n_last;
        if (last && sec.contains(last) && visible(last)) return setFocus(last);
        var list = focusables(sec);
        if (sec.classList.contains('n-row') || sec.classList.contains('n-cats') || !from) return setFocus(list[0]);
        var a = from.getBoundingClientRect(), ax = a.left + a.width / 2, best = list[0], bd = Infinity;
        list.forEach(function (e) { var b = e.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - ax); if (d < bd) { bd = d; best = e; } });
        setFocus(best);
    }

    function focusNav() {
        var cur = NAPP.nav.querySelector('.n-nav__tab.is-cur') || NAPP.nav.querySelector('.n-nav__tab');
        setFocus(cur);
    }

    function move(dir) {
        var cur = NAPP.focusEl;
        var root = rootEl();
        if (!cur || !root.contains(cur) || !visible(cur)) {
            var l = focusables();
            if (l.length) setFocus(l[0]);
            return true;
        }
        // avatar menu (Settings / Screensaver / Classic Lampa): up and down move inside it only
        if (NAPP.popOpen) {
            if (dir === 'up' || dir === 'down') {
                var items = focusables(NAPP.pop), at0 = items.indexOf(cur);
                var nx = items[at0 + (dir === 'down' ? 1 : -1)];
                if (nx) setFocus(nx);
            }
            return true;
        }
        if (epsMove(cur, dir)) return true;
        // top menu
        if (inNav(cur)) {
            if (dir === 'left' || dir === 'right') { var n = nearest(focusables(NAPP.nav), cur, dir); if (n) setFocus(n); return true; }
            if (dir === 'down') {
                var back = NAPP.lastContent;
                if (back && NAPP.view.contains(back) && visible(back)) setFocus(back);
                else { var ss = sections(NAPP.view); if (ss.length) enterSection(ss[0]); }
                return true;
            }
            return false;
        }
        if (dir === 'left' || dir === 'right') {
            var step = rowStep(cur, dir) || catWrap(cur, dir);
            if (step) { setFocus(step); return true; }
            if (cur.closest('.n-row__track')) return false;
            var sec0 = cur.closest('.n-sec');
            var inSec = sec0 ? nearest(focusables(sec0), cur, dir) : null;
            var any = inSec || nearest(focusables(), cur, dir);
            if (any && !inNav(any)) { setFocus(any); return true; }
            return false;
        }
        // up / down: inside the section first (lists, grids, keyboard), then the next section
        var sec = cur.closest('.n-sec');
        if (sec && !sec.classList.contains('n-row')) {
            var inner = nearest(focusables(sec), cur, dir);
            if (inner) { setFocus(inner); return true; }
        }
        var secs = sections(root === NAPP.el ? NAPP.view : root);
        var at = secs.indexOf(sec);
        if (at < 0) {
            var g = nearest(focusables(), cur, dir);
            if (g && !inNav(g)) { setFocus(g); return true; }
        } else {
            var to = secs[at + (dir === 'down' ? 1 : -1)];
            // search: the keyboard and the results are side by side, not one under the other
            if (to && cur.closest('.n-sw') && !!cur.closest('.n-sres') !== !!to.closest('.n-sres')) { if (dir === 'up') focusNav(); return true; }
            if (to) { enterSection(to, cur); return true; }
        }
        if (dir === 'up' && root === NAPP.el) { focusNav(); return true; }
        return false;
    }

    function key(dir) {
        NAPP.keyTok = (NAPP.keyTok || 0) + 1;
        var wasSaver = NAPP.saverOn;
        wakeSaver();
        if (wasSaver) return; // the first press only wakes the screen
        // the trailer plays clean: arrows only bring the text back; OK and Back work at once
        if (detWake() && dir !== 'back' && dir !== 'enter') return;
        if (dir === 'enter') { focusPaint(); if (NAPP.focusEl) $(NAPP.focusEl).trigger('n:enter'); return; }
        if (dir === 'back') { focusPaint(); return back(); }
        NAPP.inKey = true;
        try { move(dir); } finally { NAPP.inKey = false; }
    }

    function back() {
        if (NAPP.popOpen) return closePop();
        if (overOn()) {
            if (NAPP.eps && NAPP.eps.classList.contains('on')) return closeEps();
            return closeDetails();
        }
        // Settings: Back goes straight home
        if (NAPP.screen === 'settings') return go('home');
        var cur = NAPP.focusEl;
        // a category page: Back from its top goes home, to the category's button
        if (NAPP.screen === 'cat' && (!cur || inNav(cur) || !cur.closest('.n-row'))) return go((NAPP.catNow && NAPP.catNow.from) || 'home');
        if (cur && !inNav(cur)) {
            var secs = sections(NAPP.view);
            var sec = cur.closest('.n-sec');
            if (secs.length && sec !== secs[0] && !(cur.closest('.n-sw'))) { enterSection(secs[0]); return; }
            return focusNav();
        }
        if (NAPP.screen !== 'home') return go('home');
        leaveApp();
    }

    /* \u2500\u2500 top menu \u2500\u2500 */

    var NAV = [
        ['home', '\u0413\u043b\u0430\u0432\u043d\u0430\u044f', 'Home'],
        ['series', '\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series'],
        ['movies', '\u0424\u0438\u043b\u044c\u043c\u044b', 'Films'],
        ['new', '\u041d\u043e\u0432\u043e\u0435 \u0438 \u043f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', 'New & popular'],
        ['mylist', '\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list']
    ];

    var ICONS = {
        like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="10" rx="1.5"/><path d="M4 18.5h16" stroke-linecap="round"/></svg>',
        cinema: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.2 8.6L19.6 4.2a1.3 1.3 0 0 1 1.6.9l.5 1.8L4.3 11.6l-.5-1.8a1.3 1.3 0 0 1 .9-1.6zM6.4 7.7l3 2.3 2.6-.7-3-2.3zm5.3-1.4l3 2.3 2.6-.7-3-2.3z"/><path d="M3.5 12.6h17.3v6.6a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8z"/></svg>',
        search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
        play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
        film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>',
        eps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h14v12"/></svg>',
        bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/></svg>',
        gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.4 7.4 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.8-1L14.8 3.4h-4l-.4 2.6a7 7 0 0 0-1.8 1l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.8 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.8-1l2.4 1 2-3.4z"/></svg>',
        out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/></svg>',
        magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4"/></svg>',
        saver: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
    };

    function buildNav() {
        var n = document.createElement('nav');
        n.className = 'n-nav';
        var html = '<div class="n-nav__left"><div class="n-nav__ava n-f" data-go="profile"><span>N</span></div><i class="n-nav__car"></i></div><div class="n-nav__mid"><i class="n-nav__pill"></i>' +
            '<div class="n-nav__tab n-nav__tab--ico n-f" data-go="search">' + ICONS.search + '</div>';
        NAV.forEach(function (x) { html += '<div class="n-nav__tab n-f" data-go="' + x[0] + '">' + esc(L(x[1], x[2])) + '</div>'; });
        html += '</div><div class="n-nav__logo">N</div>';
        html += '<div class="n-pop"><div class="n-pop__item n-f" data-act="settings">' + ICONS.gear + '<span>' + esc(L('\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438', 'Settings')) + '</span></div>' +
            '<div class="n-pop__item n-f" data-act="saver">' + ICONS.saver + '<span>' + esc(L('\u0417\u0430\u0441\u0442\u0430\u0432\u043a\u0430', 'Screensaver')) + '</span></div>' +
            '<div class="n-pop__item n-f" data-act="classic">' + ICONS.out + '<span>' + esc(L('\u041a\u043b\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043a\u0430\u044f Lampa', 'Classic Lampa')) + '</span></div></div>';
        n.innerHTML = html;
        NAPP.pop = n.querySelector('.n-pop');
        $(n).find('.n-nav__tab').each(function () {
            var it = this;
            $(it).on('n:enter', function () { go(it.getAttribute('data-go')); });
            $(it).on('n:focus n:blur', function () { setTimeout(navPill, 0); });
        });
        $(n).find('.n-nav__ava').on('n:enter', openPop);
        $(n).find('.n-pop__item').each(function () {
            var it = this;
            $(it).on('n:enter', function () {
                var a = it.getAttribute('data-act');
                closePop();
                if (a === 'settings') go('settings');
                if (a === 'saver') showSaver(true);
                if (a === 'classic') leaveApp();
            });
        });
        return n;
    }

    function markNav() {
        $(NAPP.nav).find('.n-nav__tab').each(function () {
            this.classList.toggle('is-cur', this.getAttribute('data-go') === NAPP.screen);
        });
        navPill();
    }

    // Netflix: one pill slides between the tabs: white on the focused tab, grey on the current page
    function navPill() {
        var nav = NAPP.nav, pill = nav && nav.querySelector('.n-nav__pill');
        if (!pill) return;
        var t = nav.querySelector('.n-nav__tab.is-f') || nav.querySelector('.n-nav__tab.is-cur');
        if (!t) { pill.style.opacity = '0'; return; }
        var x = t.offsetLeft, w = t.offsetWidth, x0 = pill.n_x, w0 = pill.n_w, was = pill.style.opacity === '1';
        pill.style.opacity = '1';
        pill.style.left = x + 'px';
        pill.style.width = w + 'px';
        pill.n_x = x; pill.n_w = w;
        // it slides by transform (the graphics chip's work); left and width animated made the whole page lay out per frame
        if (pill.animate && was && w0 && w && (x !== x0 || w !== w0)) {
            var left = glideLeft(pill.n_gl), k0 = (w0 + (pill.n_dw || 0) * left) / w;
            pill.n_dw = (k0 - 1) * w;
            glide(pill, x0 - x, function (px, k) { return 'translateX(' + px + 'px) scaleX(' + (1 + (k0 - 1) * k) + ')'; }, [pill], 160);
        }
        pill.classList.toggle('is-w', t.classList.contains('is-f'));
    }

    function openPop() {
        NAPP.popOpen = true;
        NAPP.el.classList.add('n-pop-open');
        NAPP.popBack = NAPP.focusEl;
        setFocus(NAPP.pop.querySelector('.n-pop__item'));
    }

    function closePop() {
        NAPP.popOpen = false;
        NAPP.el.classList.remove('n-pop-open');
        if (NAPP.popBack) setFocus(NAPP.popBack);
    }

    /* \u2500\u2500 trailers inside hero and tiles \u2500\u2500 */

    // Trailer lookup with memory: one quick TMDB call, the slower search only when it finds nothing
    NAPP.tr = {};
    // trailers found before, kept between starts (7 days, newest 400 titles)
    var TRS = null;
    function trStore() {
        if (!TRS) { try { TRS = JSON.parse(localStorage.getItem('ln_tr_store') || '{}') || {}; } catch (e) { TRS = {}; } }
        return TRS;
    }
    function trRemember(sid, v, other) {
        var st = trStore();
        st[sid] = { t: Date.now(), o: other ? 1 : undefined, v: { key: v.key, url: v.url || undefined, q: v.q || undefined, iso_639_1: v.iso_639_1 || undefined, alts: (v.alts || []).map(function (a) { return { key: a.key, url: a.url || undefined }; }) } };
        clearTimeout(trRemember.timer);
        trRemember.timer = setTimeout(function () {
            var out = {};
            Object.keys(st).sort(function (a, b) { return st[b].t - st[a].t; }).slice(0, 400).forEach(function (k) { out[k] = st[k]; });
            TRS = out;
            try { localStorage.setItem('ln_tr_store', JSON.stringify(out)); } catch (e) {}
        }, 2000);
    }

    /* Lampa N's service (Tony's Cloudflare, service/ in this repo): trailers in the viewer's language that TMDB lacks,
       found once with YouTube's search (Tony's key) and kept for good for every TV; EMBER's finds are shared. */
    var LNS = 'https://lampa-n.embertv-updates-7k3q.workers.dev/v1';
    NAPP.svc = {};
    function svcKey(d) { return (isTv(d) ? 'tv:' : 'movie:') + d.id; }
    function svcTrailer(d, lang, cb) {
        var k = svcKey(d), got = NAPP.svc[k + lang], done = false;
        if (got) return cb(got.length ? got : null);
        function fin(ids) { if (done) return; done = true; NAPP.svc[k + lang] = ids || []; cb(ids && ids.length ? ids : null); }
        setTimeout(function () { done = true; cb(null); }, 6000);
        getJSON(LNS + '/trailer/' + k.replace(':', '/') + '?lang=' + lang, function (j) { fin(j && j.ids); }, function () { if (!done) { done = true; cb(null); } });
    }
    // a row asks once for what is already known about all its titles, so its trailers start without a search
    function svcRow(track, lang) {
        if (!track || track.n_svc === lang || lang === 'en') return;
        track.n_svc = lang;
        var ks = [];
        for (var i = 0; i < track.children.length && ks.length < 40; i++) { var dd = track.children[i].n_data; if (dd && dd.id && !NAPP.svc[svcKey(dd) + lang]) ks.push(svcKey(dd)); }
        if (!ks.length) return;
        getJSON(LNS + '/trailers?lang=' + lang + '&t=' + ks.join(','), function (j) {
            if (!j) return;
            Object.keys(j).forEach(function (k) { if (j[k] && j[k].length) NAPP.svc[k + lang] = j[k]; });
        }, function () {});
    }
    function svcVideo(ids, lang) {
        return { key: ids[0], iso_639_1: lang, type: 'Trailer', site: 'YouTube', alts: ids.slice(1).map(function (x) { return { key: x }; }) };
    }

    // soft: a look-ahead for a title not focused yet; in a language other than English it uses only what the
    // service already knows (a new YouTube search is spent only on a title the viewer stops on)
    function trailerFor(d, cb, soft) {
        var id = (isTv(d) ? 'tv' : 'movie') + d.id;
        // remembered per language: a trailer found while English was chosen must not come back once Russian is
        // (the Trailer language setting does not empty this memory; the Lampa language does)
        var mk = id + ':' + wantedLang() + (bool(field('ln_dd')) ? ':dd' : '');
        if (soft && wantedLang() !== 'en' && !NAPP.tr[mk] && !NAPP.svc[svcKey(d) + wantedLang()]) return cb(null);
        var c = NAPP.tr[mk];
        // "none" is asked again after 2 minutes: it may have been the line, not the title
        if (c && c.done && (c.v || Date.now() - c.at < 120000)) return cb(c.v);
        if (c && c.done) c = null;
        if (c) { c.wait.push(cb); return; }
        var sid = 'v5:' + mk, old = trStore()[sid];
        // an answer in another language than the one wanted (none was found then) is asked again after a day
        if (old && old.v && Date.now() - old.t < (old.o ? 86400000 : 7 * 86400000)) { NAPP.tr[mk] = { done: true, v: old.v, wait: [] }; return cb(old.v); }
        c = NAPP.tr[mk] = { done: false, v: null, wait: [cb] };
        // Digital Digest (clean English trailers, plain video) is looked up at the same time as YouTube's;
        // it wins unless the Lampa language is not English and a trailer in that language exists
        var dd = { done: false, v: null }, yt = { done: false, v: null };
        ddFind(d, function (x) { dd.done = true; dd.v = x; both(); });
        function finish(v) { yt.done = true; yt.v = v || null; both(); }
        function both() {
            if (c.done || !yt.done || !dd.done) return;
            var v = yt.v, lang = wantedLang();
            if (dd.v && !(v && lang !== 'en' && v.iso_639_1 === lang)) {
                var a = [];
                if (v && v.key) { a.push({ key: v.key }); (v.alts || []).forEach(function (x) { a.push(x); }); }
                v = { key: dd.v.key, url: dd.v.url, q: dd.v.q, name: dd.v.name, alts: a };
            }
            done(v);
        }
        // reels are taken out first (see unreel in base.js): a title whose best "trailer" was a reel gets its next one
        function done(v0) { unreel(v0, function (v) {
            if (v && v.key) trRemember(sid, v, wantedLang() !== 'en' && v.iso_639_1 !== wantedLang());
            c.done = true; c.v = v || null; c.at = Date.now();
            var w = c.wait; c.wait = [];
            w.forEach(function (f) { try { f(c.v); } catch (e) {} });
        }); }
        var lang = wantedLang();
        tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/videos?include_video_language=' + lang + ',en,null', function (j) {
            var res = (j && j.results) || [];
            var v = pickTrailer({ results: res });
            var hasMine = res.some(function (r) { return r.iso_639_1 === lang; });
            if (v && (hasMine || lang === 'en')) return finish(v);
            // not in TMDB in this language: Lampa N's service (kept answers, one search per title for all TVs)
            svcTrailer(d, lang, function (ids) {
                if (ids) return finish(svcVideo(ids, lang));
                if (v && !bool(field('ln_yt_search'))) return finish(v);
                rest();
            });
            function rest() {
            var obj = { id: d.id, method: isTv(d) ? 'tv' : 'movie', card: d };
            withLangTrailers({ results: res }, obj, function (all) {
                var got = pickTrailer(all) || v;
                if (got || !Lampa.Reguest) return finish(got);
                // nothing anywhere: search YouTube for the English trailer
                ytSearch(obj, 'en', function (found) { finish(pickTrailer({ results: found })); });
            });
            }
        });
    }

    /* \u2500\u2500 Digital Digest: clean trailers as plain video files (PeerTube, trailers.ddigest.com) \u2500\u2500 */
    var DD = 'https://trailers.ddigest.com';
    function ddNorm(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); }
    function ddFind(d, cb) {
        if (!bool(field('ln_dd')) || !d || !d.id) return cb(null);
        var tv = isTv(d), y = parseInt(yearOf(d), 10) || 0, done = false;
        function fin(v) { if (!done) { done = true; cb(v); } }
        setTimeout(function () { fin(null); }, 9000);
        function look(title) {
            var want = ddNorm(title);
            if (!want) return fin(null);
            getJSON(DD + '/api/v1/search/videos?search=' + encodeURIComponent(title) + '&count=25', function (j) {
                var best = null, bs = -1;
                ((j && j.data) || []).forEach(function (v) {
                    // names look like "DUNE: PART THREE (2026) - Final Trailer [4K Ultra HD]"
                    var m = /^(.*?)\s*\((\d{4})\)\s*-\s*(.*)$/.exec(String(v.name || ''));
                    if (!m) return;
                    var n = ddNorm(m[1]);
                    if (n !== want && !(tv && n.indexOf(want) === 0 && /^(season)?\d+$/.test(n.slice(want.length)))) return;
                    if (!tv && y && Math.abs(parseInt(m[2], 10) - y) > 1) return;
                    var kind = m[3].toLowerCase();
                    if (!/trailer|teaser/.test(kind) || /music|clip|featurette|behind|interview|review|recap|spot|scene|sneak|promo|making|reaction|vs\b/.test(kind)) return;
                    var s = (/teaser/.test(kind) ? 1 : 3) + (/final|official|main/.test(kind) ? 1 : 0) - (/imax|dolby|red band|international|japan|chin|korea|uk |anime/.test(kind) ? 1 : 0);
                    var sc = s * 1e13 + (Date.parse(v.publishedAt) || 0); // the best kind, then the newest
                    if (sc > bs) { bs = sc; best = v; }
                });
                if (!best) return fin(null);
                getJSON(DD + '/api/v1/videos/' + best.uuid, function (full) {
                    var files = [];
                    ((full && full.streamingPlaylists) || []).forEach(function (p) { files = files.concat(p.files || []); });
                    files = files.concat((full && full.files) || []).filter(function (f) { return f && f.fileUrl && f.resolution && f.resolution.id > 0; });
                    if (!files.length) return fin(null);
                    // the TV draws 1080p; 4K files are 4x bigger for nothing
                    files.sort(function (a, b) { return b.resolution.id - a.resolution.id; });
                    var f = files.filter(function (x) { return x.resolution.id <= 1080; })[0] || files[files.length - 1];
                    fin({ key: 'dd:' + best.uuid, url: f.fileUrl, q: f.resolution.label, name: best.name });
                }, function () { fin(null); });
            }, function () { fin(null); });
        }
        var orig = tv ? d.original_name : d.original_title;
        if (d.original_language === 'en' && orig) return look(orig);
        tmdb((tv ? 'tv/' : 'movie/') + d.id + '?language=en-US', function (j) { look(j && (j.title || j.name)); });
    }

    // a trailer may start only while Lampa N is what the viewer looks at: two videos at once make the TCL close the app
    function playerOn() { try { return !!(TP.el || PVF.on || (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened())); } catch (e) { return !!TP.el; } }
    function canPlay() { return NAPP.visible && !NAPP.saverOn && !playerOn(); }

    // the Trailer button: the answer counts only if no other key was pressed meanwhile
    function askTrailer(d) {
        var tok = NAPP.keyTok;
        trailerFor(d, function (v) {
            if (tok !== NAPP.keyTok || !canPlay()) return;
            if (v) { if (!PVF.open(d, v)) playTrailer(v); } else Lampa.Noty.show(L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d', 'No trailer found'));
        });
    }

    function trVolume() { var v = parseInt(field('ln_tr_sound'), 10); return isNaN(v) ? 60 : v; }

    // Clean picture (no text) and logo for a title, from TMDB images
    // remembered between starts for the home hero's titles, so its final picture and logo are known at once
    var ARTC = null;
    function artKey(d) { return (isTv(d) ? 't' : 'm') + d.id + wantedLang(); }
    function artMem() { if (!ARTC) { try { ARTC = JSON.parse(localStorage.getItem('ln_art') || '{}') || {}; } catch (e) { ARTC = {}; } } return ARTC; }
    function artKeep(d, l, c, b) {
        var m = artMem(), k = artKey(d), ks;
        if (m[k] && m[k].b === b && m[k].l === l && Date.now() - m[k].t < 7 * 86400000) return; // same age: asked again after 7 days
        m[k] = { t: Date.now(), l: l, c: c, b: b };
        ks = Object.keys(m);
        if (ks.length > 40) { ks.sort(function (x, y) { return m[x].t - m[y].t; }); ks.slice(0, ks.length - 40).forEach(function (x) { delete m[x]; }); }
        try { localStorage.setItem('ln_art', JSON.stringify(m)); } catch (e) {}
    }
    function artFor(d, cb) {
        var have = artMem()[artKey(d)];
        if (have && Date.now() - have.t < 7 * 86400000) return cb(have.l, have.c, have.b);
        tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id + '/images?include_image_language=' + wantedLang() + ',en,null&language=', function (j) {
            if (!j) return;
            var lang = wantedLang(), logo = null, score = -1;
            (j.logos || []).forEach(function (l) {
                var s = l.iso_639_1 === lang ? 3 : l.iso_639_1 === 'en' ? 2 : l.iso_639_1 == null ? 1 : 0;
                if (s > score) { score = s; logo = l; }
            });
            var bds = (j.backdrops || []).filter(function (b) { return b.iso_639_1 == null; });
            var clean = bds[0];
            // the big picture: the TV draws 1920 pixels wide, so a full-size picture 1920\u20132560 wide is as sharp
            // as it can show; a 3840 one looks the same and takes 4x the memory (2 GB TVs)
            var big = bds.slice(0, 6).filter(function (b) { return b.width >= 1920 && b.width <= 2560; })[0] ||
                bds.slice(0, 6).filter(function (b) { return b.width >= 1920; })[0] || clean;
            cb(logo && score > 0 ? imgUrl('w500', logo.file_path) : '', clean ? imgUrl('w1280', clean.file_path) : '',
                big ? imgUrl('original', big.file_path) : bigArt(d));
        });
    }

    // Look the next titles up while the user is still looking at this one
    function prefetchAround(el) {
        var track = el && el.parentNode;
        if (!track || !track.children) return;
        svcRow(track, wantedLang());
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        for (var k = i + 1; k <= i + 3 && k < items.length; k++) if (items[k].n_data) trailerFor(items[k].n_data, function () {}, true);
        if (i > 0 && items[i - 1].n_data) trailerFor(items[i - 1].n_data, function () {}, true);
    }

    /* \u2500\u2500 one light player that stays loaded and only swaps videos \u2500\u2500 */

    // how long YouTube's pause mark stays after a trailer's picture starts (see OwnPlayer.onMsg), from pictures the TVs took
    // of themselves (19 Dec): Chromecast to 3.0 s, gone by 3.2-3.7 s; TCL (a slow TV) still there at 3.5 s, gone by 3.8 s.
    // 2.8 s, measured on the Mac, let its end be seen on both
    var MARK_MS = 3400, MARK_SLOW_MS = 4000;
    function markMs() { return slowTv() ? MARK_SLOW_MS : MARK_MS; }
    var MARK_AGAIN_MS = 4200; // and after it stopped to load or jumped: 3.9-4.0 s from the moment it plays on (Mac, 19 Dec)
    function OwnPlayer(id) {
        this.id = id; this.ready = false; this.ok = null; this.key = ''; this.cb = null; this.alts = []; this.frameGate = false;
    }
    OwnPlayer.prototype.url = function () {
        var base = Lampa.Storage.get('ln_yt_page', '') || 'https://aboaghi1989-creator.github.io/Lampa/ln-yt.html';
        return base + '?v=14&id=' + encodeURIComponent(this.id) + (this.ytDelay ? '&yd=' + this.ytDelay : '');
    };
    OwnPlayer.prototype.mount = function (holder) {
        var f = document.createElement('iframe');
        f.setAttribute('allow', 'autoplay; encrypted-media');
        f.setAttribute('tabindex', '-1');
        f.setAttribute('aria-hidden', 'true');
        f.onload = function () { try { if (document.activeElement === f) { f.blur(); window.focus(); } } catch (e) {} };
        f.src = this.url();
        holder.appendChild(f);
        this.frame = f;
        var me = this;
        clearTimeout(this.check);
        this.check = setTimeout(function () { if (!me.ready && !me.dready) { me.ok = false; dbg('own trailer player unreachable'); } }, 10000 + (this.ytDelay || 0));
        OwnPlayer.all[this.id] = this;
    };
    OwnPlayer.all = {};
    // YouTube's player keeps a little more memory with every video it loads: measured on the Chromecast (13 Dec), the
    // page's memory climbed 205 -> 500+ MB in an hour of browsing with trailers and stayed flat (~250 MB) without them.
    // After RENEW videos the trailer page is swapped for a fresh one, once nothing has played for 5 s.
    OwnPlayer.RENEW = 30;
    OwnPlayer.prototype.renew = function () {
        var old = this.frame, holder = old && old.parentNode;
        if (this.key || this.pending || !holder) return;
        var css = old.style.cssText, cls = old.className;
        this.ready = false; this.dready = false; this.ok = null; this.loads = 0; this.ytDelay = 0;
        this.mount(holder);
        this.frame.style.cssText = css; this.frame.className = cls;
        holder.insertBefore(this.frame, old);
        try { old.src = 'about:blank'; } catch (e) {}
        holder.removeChild(old);
        this.renewed = true;
        dbg('trailer page renewed');
    };
    // A fresh page's first YouTube video starts ~1 s slower than the ones after it (measured on the Chromecast,
    // 14 Dec: 2.9-3.4 s against 1.7-2.8 s). So a renewed page loads the last trailer once, silent and out of
    // sight, up to its first picture, and stops it at once: no video is left holding the TV's decoder.
    OwnPlayer.prototype.warm = function () {
        var k = this.lastKey;
        if (!k || this.key || this.pending || !document.body.classList.contains('n-app-on')) return;
        this.load({ key: k }, { muted: true, start: 3, prepare: true, warm: true, loop: false }, null);
    };
    // a trailer frame must never keep the remote: on the TV the keys would then go into the frame
    function keepRemote() {
        try {
            var a = document.activeElement;
            if (a && a.tagName === 'IFRAME' && /ln-yt|youtube/.test(a.src || '')) { a.blur(); window.focus(); document.body.focus && document.body.focus(); }
        } catch (e) {}
    }
    setInterval(keepRemote, 300);
    // the moment the focus leaves the app for a frame, not up to 0.3 s later
    window.addEventListener('blur', function () { keepRemote(); setTimeout(keepRemote, 0); setTimeout(keepRemote, 60); });
    OwnPlayer.prototype.post = function (type, data) {
        try { this.frame.contentWindow.postMessage({ lnb: this.id, type: type, data: data || {} }, '*'); } catch (e) {}
    };
    // cb(true) when the picture moves, cb(false) when it stops or fails
    OwnPlayer.prototype.load = function (video, opt, cb) {
        opt = opt || {};
        // a stop still waiting from the last move is not sent when this load goes to the page at once: the page's load
        // replaces the old video itself (YouTube to YouTube, YouTube to a plain video and back), so YouTube's slow stop
        // is skipped altogether. A load that must wait for YouTube's player stops the old video at once, as before.
        if (this.stopT && !this.key && (this.ready || (video.url && this.dready))) { clearTimeout(this.stopT); this.stopT = 0; }
        this.stop(true);
        clearTimeout(this.renewT);
        this.shown = false; this.free = 0;
        this.key = video.key;
        this.vurl = video.url || '';
        if (this.frame) this.frame.classList.toggle('is-direct', !!this.vurl);
        this.alts = (video.alts || []).slice();
        this.opt = opt;
        this.cb = cb;
        this.playing = false; this.stalled = false;
        this.prepared = false;
        if (!this.ready && !(this.vurl && this.dready)) {
            this.pending = true;
            // a YouTube trailer is wanted now: the page loads YouTube's player at once instead of after its start-up pause
            if (!this.vurl && this.dready) this.post('yt');
            return;
        }
        this.pending = false;
        this.send();
    };
    // play a video that was prepared (loaded and paused)
    OwnPlayer.prototype.resume = function (opt, cb) {
        var me = this, key = this.key;
        clearTimeout(this.stopT); this.stopT = 0;
        opt.start = this.opt.start;
        this.opt = opt; this.cb = cb; this.playing = false; this.stalled = false; this.shown = false;
        this.post('play', { loop: opt.loop !== false });
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, me.vurl ? 11000 : 7000);
    };
    OwnPlayer.prototype.send = function () {
        var me = this, key = this.key;
        this.shown = false;
        clearTimeout(this.stopT); this.stopT = 0;
        this.playing = false; this.stalled = false;
        this.sentAt = Date.now();
        // the warm-up is not one of the RENEW videos (it would start another renewal by itself)
        if (!(this.opt && this.opt.warm)) { this.loads = (this.loads || 0) + 1; if (!this.vurl) this.lastKey = key; }
        this.post('load', { key: key, url: this.vurl || '', start: this.opt.start || 0, muted: this.opt.muted !== false, q: this.opt.q || 'hd720', loop: this.opt.loop !== false });
        clearTimeout(this.wait);
        this.wait = setTimeout(function () { if (me.key === key && !me.playing) me.next('slow'); }, me.vurl ? 11000 : 7000);
    };
    // where the trailer is now, in seconds (by the clock; the page does not tell)
    OwnPlayer.prototype.time = function () {
        return (this.pos || 0) + (this.playing && !this.stalled ? (Date.now() - this.since) / 1000 : 0);
    };
    // a trailer that is on the screen stops to load, or starts over: YouTube draws its ring and then its big pause mark in
    // the middle, so the picture comes back over it until the mark is gone (Tony: never show them)
    OwnPlayer.prototype.cover = function () {
        clearTimeout(this.reveal); this.reveal = 0;
        this.pos = this.time();
        this.stalled = true; this.shown = false;
        if (this.opt && this.opt.volume > 0) this.post('mute');
        if (this.onCover) this.onCover();
    };
    OwnPlayer.prototype.next = function (why) {
        if (this.opt && this.opt.warm) { this.stop(true); return; }
        dbg('trailer ' + this.key + ' ' + why);
        if (!this.playing && this.key) TRBAD.add(this.key, /^error (2|100|101|150)$/.test(String(why)));
        var alt = this.alts.shift();
        if (alt && alt.key) { this.key = alt.key; this.vurl = alt.url || ''; this.playing = false; if (!this.vurl && !this.ready) { this.pending = true; return; } this.send(); return; }
        var cb = this.cb;
        this.stop();
        if (cb) cb(false);
    };
    OwnPlayer.prototype.stop = function (quiet, later) {
        clearTimeout(this.wait);
        clearTimeout(this.reveal); this.reveal = 0; this.stalled = false; this.shown = false;
        if (this.key || this.stopT) {
            clearTimeout(this.stopT); this.stopT = 0;
            // later: the remote is moving on from a trailer that is still loading (not shown yet). YouTube's stop runs
            // on the page's own thread (traces 18 Dec: ~150 ms per press on the TCL, 60-450 ms pieces on the
            // Chromecast) and landed in the middle of the move, so it is sent 0.45 s later (a new trailer loaded by
            // then replaces the old one instead). A trailer already playing stops at once as before: holding it
            // made the next move redraw ~19 pictures on the Chromecast (first Down 0.18 -> 0.47 s).
            if (later && !this.playing) { var me = this; this.stopT = setTimeout(function () { me.stopT = 0; if (!me.key) me.post('stop'); }, 450); }
            else this.post('stop');
        }
        var cb = this.cb, was = this.playing;
        this.key = ''; this.cb = null; this.playing = false; this.pending = false; this.prepared = false;
        if (!quiet && cb && was) cb(false);
        else if (quiet && cb && was) cb(false);
        if (this.loads >= OwnPlayer.RENEW) { var me = this; clearTimeout(this.renewT); this.renewT = setTimeout(function () { me.renew(); }, 5000); }
    };
    OwnPlayer.prototype.onMsg = function (m) {
        var d = m.data || {};
        if (m.type === 'ready') {
            this.ready = true; this.ok = true; this.frameGate = !!d.frameGate;
            if (this.id === 'lnpv') mark('pvready');
            try { Lampa.Storage.set('ln_own_ok', true); } catch (e) {}
            if (this.pending && this.key) { this.pending = false; this.renewed = false; this.send(); }
            else if (this.renewed && !this.key) { this.renewed = false; this.warm(); }
            return;
        }
        if (m.type === 'dready') {
            // the page can play plain video files at once (YouTube's player may still be starting)
            this.dready = true; this.ok = true; this.frameGate = !!d.frameGate;
            if (this.pending && this.key && this.vurl) { this.pending = false; this.send(); }
            else if (this.pending && this.key) this.post('yt');
            return;
        }
        if (m.type === 'fail') { if (!this.dready) this.ok = false; return; }
        if (m.type === 'q') { (LNT.tr || []).forEach(function (x) { if (x.key === d.key) x.q = d.q; }); return; }
        if (!this.key || (d.key && d.key !== this.key)) return;
        if (m.type === 'alive') { clearTimeout(this.wait); return; } // it plays; only the first bright frame is awaited
        if (m.type === 'state') {
            if (d.state === 1 && this.opt && this.opt.prepare) {
                // ready in the background: hold it at the first frame until it is wanted
                if (!this.prepared) { this.prepared = true; clearTimeout(this.wait); this.post('pause'); }
                if (this.opt.warm) { this.stop(true); dbg('trailer page warmed'); }
                return;
            }
            if (d.state === 1 && !this.playing) {
                this.playing = true; this.pos = (this.opt && this.opt.start) || 0; this.since = Date.now(); this.hide = markMs(); clearTimeout(this.wait);
                var t0 = this.opt && this.opt.t0, tPlay = t0 ? Date.now() - t0 : 0, what = (this.opt && this.opt.what) || '';
                var me = this, key = this.key;
                // the trailer page reports a picture only once its clock moves (frameGate): a tile shows it almost at once;
                // the crop already hides YouTube's title bar; a plain video shows at once
                clearTimeout(this.reveal);
                this.show = function () {
                    me.reveal = 0; me.stalled = false;
                    if (me.key !== key || !me.cb) return;
                    me.shown = true;
                    var vol = me.opt && me.opt.volume;
                    // sound starts with the picture, not over the still before it
                    if (vol > 0) me.post('unmute', { volume: vol });
                    me.cb(true);
                    if (t0) { LNT.tr = (LNT.tr || []).concat([{ w: what + (me.vurl ? ' DD' : ''), look: (me.opt && me.opt.tl) || 0, sent: me.sentAt && t0 ? Math.max(0, me.sentAt - t0) : 0, play: tPlay, shown: Date.now() - t0, key: key, q: d.q || '' }]).slice(-10); t0 = 0; }
                };
                // YouTube draws its pause mark (a round "||" button) in the middle from the moment the picture moves, for
                // ~3 s (MARK_MS) and longer while it buffers. Tony: never show it. Every YouTube
                // trailer (tile, home picture, details, full screen) keeps its picture until the mark is gone; the wait
                // starts again if YouTube buffers meanwhile. The hidden seconds are also YouTube's soft start (480p/720p).
                // A plain video (Digital Digest) has no mark and shows at once.
                this.reveal = setTimeout(this.show, this.vurl ? 60 : this.hide);
            } else if (d.state === 3 && this.playing && this.reveal && !this.vurl) {
                clearTimeout(this.reveal); this.reveal = 0; this.pos = this.time(); this.stalled = true;
            } else if (d.state === 1 && this.playing && this.stalled) {
                this.stalled = false; clearTimeout(this.reveal); this.since = Date.now(); this.hide = MARK_AGAIN_MS;
                this.reveal = setTimeout(this.show, this.hide);
            } else if ((d.state === 3 || (d.state === 0 && this.opt && this.opt.loop !== false)) && this.shown && !this.vurl && Date.now() > (this.free || 0)) {
                this.cover(); // on the screen already: it stops to load, or goes round again
                if (d.state === 0) this.pos = this.opt.start || 0;
            }
            if (d.state === 0 && this.opt && this.opt.loop === false && this.cb) { var c = this.cb; this.stop(true); c(false); }
        }
        if (m.type === 'error') this.next('error ' + d.error);
    };

    var keySynth = false, keyUpSeen = { k: 0, t: 0 };
    window.addEventListener('keyup', function (e) { if (!keySynth) keyUpSeen = { k: e.keyCode, t: Date.now() }; }, true);
    window.addEventListener('message', function (e) {
        var m = e.data;
        if (!m || typeof m !== 'object' || !m.lnb) return;
        if (m.type === 'key') {
            // a remote key that went into a trailer frame: replay it here, where Lampa listens
            try {
                var k = (m.data && m.data.k) | 0;
                var a = document.activeElement;
                if (a && a.tagName === 'IFRAME') a.blur();
                window.focus();
                var t = m.data.t === 'keyup' ? 'keyup' : 'keydown';
                // the release already reached the app by itself: a late press would read as a long press
                // (OK acts on release in Lampa, so a late OK press is dropped; arrows act on press and still go through)
                if (t === 'keydown' && keyUpSeen.k === k && Date.now() - keyUpSeen.t < 250 && /^(13|29443|65385|117)$/.test(String(k))) k = 0;
                if (t === 'keyup' && keyUpSeen.k === k && Date.now() - keyUpSeen.t < 250) k = 0;
                if (k) {
                    keySynth = true;
                    var ev = document.createEvent('Event');
                    ev.initEvent(t, true, true);
                    try { Object.defineProperty(ev, 'keyCode', { get: function () { return k; } }); Object.defineProperty(ev, 'which', { get: function () { return k; } }); } catch (x) {}
                    window.dispatchEvent(ev);
                    keySynth = false;
                    if (t === 'keyup') keyUpSeen = { k: k, t: Date.now() };
                }
            } catch (x) {}
            return;
        }
        var p = OwnPlayer.all[m.lnb];
        if (p) p.onMsg(m);
    });

    // Videos that did not play. Only YouTube's own no (the video is gone, or may not be shown outside YouTube) counts
    // against a video, for 7 days. Slow to start, no picture, a player error: that is the TV or the line at that moment.
    // Such a one goes behind its alternatives for 10 minutes and is still tried when nothing else is left.
    // (Until 3.38 two slow starts hid a trailer for a week: on 19 Dec the Chromecast had 99 good ones on that list.)
    var TRBAD = {
        m: null, late: {},
        mem: function () {
            if (!this.m) {
                try { localStorage.removeItem('ln_tr_bad'); this.m = JSON.parse(localStorage.getItem('ln_tr_no') || '{}') || {}; } catch (e) { this.m = {}; }
            }
            return this.m;
        },
        has: function (k) { return Date.now() - (this.mem()[k] || 0) < 7 * 86400000; },
        add: function (k, sure) {
            if (!sure) { this.late[k] = Date.now(); return; }
            var m = this.mem(), ks;
            m[k] = Date.now();
            ks = Object.keys(m);
            if (ks.length > 100) { ks.sort(function (a, b) { return m[a] - m[b]; }); ks.slice(0, ks.length - 100).forEach(function (z) { delete m[z]; }); }
            try { localStorage.setItem('ln_tr_no', JSON.stringify(m)); } catch (e) {}
        },
        // the video to play: this one or its alternatives, those that just failed last; null when YouTube refuses them all
        pick: function (video) {
            if (!video) return video;
            var me = this, all = [video].concat(video.alts || []).filter(function (a) { return a && a.key && !me.has(a.key); });
            function slow(a) { return Date.now() - (me.late[a.key] || 0) < 600000; }
            all = all.filter(function (a) { return !slow(a); }).concat(all.filter(slow));
            if (!all.length) return null;
            if (all[0] === video && all.length === 1 + (video.alts || []).length) return video;
            var v = {}, k;
            for (k in video) v[k] = video[k];
            v.key = all[0].key; v.url = all[0].url || '';
            v.alts = all.slice(1).map(function (a) { return { key: a.key, url: a.url || '' }; });
            return v;
        }
    };

    // The shared preview player sits under the app and shows through the tile that plays
    var PV = {
        p: null, el: null, owner: null,
        init: function () {
            if (this.el) return;
            var w = document.createElement('div');
            w.className = 'n-pv';
            w.innerHTML = '<div class="n-pv__in"></div>';
            NAPP.el.insertBefore(w, NAPP.el.firstChild);
            this.el = w;
            this.p = new OwnPlayer('lnpv');
            this.p.onCover = function () { PV.cover(this); };
            // at start-up the TV is busy: plain videos can play at once, YouTube's heavy player (now only the fallback) loads a little later
            if (bool(field('ln_dd'))) this.p.ytDelay = 4000;
            this.p.mount(w.querySelector('.n-pv__in'));
        },
        usable: function () {
            if (!this.p) return true; // not started yet: play() starts it and the video waits until it is ready
            return this.p.ok !== false && (this.p.ready || this.p.dready || Lampa.Storage.get('ln_own_ok', false));
        },
        // The player always has the size of the whole screen (YouTube then sends a sharp picture and draws
        // its title bar and buttons small); it is shrunk onto the tile, so only the picture is redrawn.
        lay: function () {
            if (!this.L) {
                var w = Math.min(1920, Math.max(960, window.innerWidth || 960));
                this.L = { w: w, h: Math.round(w * 9 / 16) };
            }
            var p = this.p;
            if (p && !p.laid) {
                p.laid = true;
                var fs = p.frame.style;
                fs.left = '0px'; fs.top = '0px'; fs.width = this.L.w + 'px'; fs.height = this.L.h + 'px';
                fs.transformOrigin = '0 0';
            }
            return this.L;
        },
        // the second player: holds the next tile's trailer, loaded and paused, out of sight
        q: null,
        prepare: function (video) {
            video = TRBAD.pick(video);
            if (!this.el || !this.p || !video) return;
            if (!this.q) {
                this.q = new OwnPlayer('lnpv2');
                this.q.onCover = function () { PV.cover(this); };
                this.q.mount(this.el.querySelector('.n-pv__in'));
                this.q.frame.style.opacity = '0';
            }
            var q = this.q;
            if (q.key === video.key) return;
            if (!q.laid) {
                var L = this.lay(), fs = q.frame.style;
                q.laid = true;
                fs.left = '0px'; fs.top = '0px'; fs.width = L.w + 'px'; fs.height = L.h + 'px'; fs.transformOrigin = '0 0';
            }
            q.frame.style.opacity = '0';
            q.load(video, { muted: true, start: 3, prepare: true }, null);
        },
        dropNext: function () {
            if (!this.q) return;
            this.q.stop(true);
            var f = this.q.frame;
            if (f && f.parentNode) f.parentNode.removeChild(f);
            delete OwnPlayer.all[this.q.id];
            this.q = null;
        },
        place: function (target) {
            var r = target.getBoundingClientRect(), a = NAPP.el.getBoundingClientRect();
            var s = this.el.style;
            s.left = (r.left - a.left) + 'px'; s.top = (r.top - a.top) + 'px';
            s.width = r.width + 'px'; s.height = r.height + 'px';
            s.borderRadius = getComputedStyle(target).borderRadius;
            // YouTube's title bar (top ~10%) and buttons (bottom ~11%) stay outside the box: only the
            // middle 79% of the picture's height shows; wide boxes (hero) crop more and need no zoom
            var L = this.lay();
            var k = this.direct ? Math.max(r.width / L.w, r.height / L.h) : Math.max(r.width / L.w, r.height / (L.h * 0.79));
            // full screen (details \u2192 Trailer) is cropped the same way: YouTube's title bar and "More videos" show there too
            var vw = L.w * k, vh = L.h * k;
            var tx = (r.width - vw) / 2, ty = (r.height - vh) / 2 + vh * 0.006;
            this.p.frame.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
        },
        // the trailer is hidden for a moment and stays with its tile or page; the next cb(true) shows it again
        cover: function (p) {
            if (p !== this.p || !this.owner) return;
            this.el.style.transition = 'opacity .12s linear';
            this.el.classList.remove('on');
            this.owner.classList.remove('is-play');
            NAPP.el.classList.remove('n-over-play');
        },
        cbFor: function (owner, onShown) {
            var me = this;
            return function (on) {
                if (me.owner !== owner) return;
                me.el.style.transition = '';
                owner.classList.toggle('is-play', on);
                me.el.classList.toggle('on', on);
                // a details page shows the player through itself: home behind it steps aside
                NAPP.el.classList.toggle('n-over-play', on && owner.classList.contains('n-dp'));
                if (!on) me.owner = null;
                if (on && onShown) { var f = onShown; onShown = null; setTimeout(f, 1500); }
            };
        },
        // the trailer of this title is in the player already (playing or loading)
        has: function (d) {
            var o = this.owner, x = o && o.n_data;
            return !!(x && d && this.p && this.p.key && x.id === d.id && isTv(x) === isTv(d));
        },
        // move the trailer to a new place without stopping it (tile or hero \u2192 details page): cut to black, then
        // the same video, still running, fades in there (Netflix)
        take: function (target, owner, onShown) {
            var me = this, was = this.owner, on = this.p.playing && this.el.classList.contains('on');
            clearInterval(this.fol);
            if (was) was.classList.remove('is-play');
            this.owner = owner;
            this.p.cb = this.cbFor(owner, onShown);
            if (this.p.opt) this.p.opt.what = 'details';
            this.el.style.transition = 'none';
            this.el.classList.remove('on');
            void this.el.offsetWidth;
            this.place(target);
            this.el.style.transition = '';
            if (!this.p.playing || this.p.stalled) return; // still loading: it shows itself when it plays
            // a tile shows YouTube's trailer early, with the small pause mark: full screen waits until the mark is gone
            var left = this.p.vurl ? 60 : Math.max(60, (this.p.hide || markMs()) - (Date.now() - (this.p.since || 0)));
            clearTimeout(this.p.reveal);
            this.p.reveal = setTimeout(on ? function () { if (me.owner === owner && me.p.cb && me.p.playing) me.p.cb(true); } : this.p.show, left);
        },
        play: function (target, owner, video, opt, onShown) {
            if (!canPlay()) return; // a late answer: Lampa N is hidden, or a film, a trailer or the screensaver is on
            video = TRBAD.pick(video);
            if (!video) return;
            var me = this;
            NAPP.busyUntil = Date.now() + 4000;
            this.direct = !!video.url;
            if (!this.el) this.init();
            // a trailer still loading is not stopped first: the load below replaces it (see OwnPlayer.load)
            this.stop(true);
            this.owner = owner;
            var cb = this.cbFor(owner, onShown);
            var q = this.q;
            if (q && q.prepared && q.key === video.key) {
                // the next trailer is already loaded: swap the two players and just press play
                var old = this.p;
                this.p = q; this.q = old;
                old.frame.style.opacity = '0';
                this.place(target);
                q.frame.style.opacity = '1';
                q.resume(opt, cb);
                this.follow(target, owner);
                return;
            }
            this.place(target);
            this.p.frame.style.opacity = '1';
            this.p.load(video, opt, cb);
            this.follow(target, owner);
        },
        // the page may still be scrolling to the row when the trailer starts: keep the picture on its tile
        follow: function (target, owner) {
            var me = this, last = '';
            clearInterval(this.fol);
            this.fol = setInterval(function () {
                if (me.owner !== owner || !target.isConnected) { clearInterval(me.fol); return; }
                var r = target.getBoundingClientRect(), k = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height);
                if (k !== last) { last = k; me.place(target); }
            }, 120);
        },
        stop: function (later) {
            clearInterval(this.fol);
            if (this.owner) this.owner.classList.remove('is-play');
            if (NAPP.el) NAPP.el.classList.remove('n-over-play');
            this.owner = null;
            if (this.el) this.el.classList.remove('on');
            if (this.p) this.p.stop(true, later === true);
        }
    };

    // Details \u2192 Trailer, full screen with sound, in the preview player that is already loaded (often already playing
    // this very trailer on the details page). The old way built a new YouTube player from nothing for every press:
    // slow on the Chromecast (Tony, 13 Dec). If this one fails before it shows anything, the old way is tried.
    var PVF = {
        on: false, box: null, shown: false, paused: false, base: 0, at: 0, keep: null, prev: '',
        open: function (d, video) {
            if (field('ln_trailer_mode') !== 'clean' || /^dd:/.test(String(video.key)) || !NAPP.el) return false;
            if (!PV.p || !PV.usable()) return false;
            var me = this;
            try { if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; } } catch (e) {}
            try { this.prev = Lampa.Controller.enabled().name; } catch (e) { this.prev = ''; }
            var box = document.createElement('div'), still = '';
            box.className = 'n-pvf';
            try { var im = NAPP.over && NAPP.over.querySelector('.n-det__media img, .n-dp img'); still = im ? (im.currentSrc || im.src) : ''; } catch (e) {}
            box.innerHTML = (still ? '<img src="' + esc(still) + '" alt="">' : '') + '<div class="n-pvf__spin"></div>';
            NAPP.el.appendChild(box);
            this.box = box; this.shown = false; this.paused = false; this.base = 0; this.at = Date.now();
            PV.full = true;
            PV.el.classList.add('is-full');
            // this title's trailer is running already (perhaps one of its alternatives, when the first did not start)
            var same = PV.has(d) && PV.p.playing && !PV.p.vurl;
            if (same) {
                // already running: it goes on from where it is and only grows, at once and with its sound (Tony, 19 Dec:
                // "continue at once"). Starting it over would bring YouTube's pause mark for ~4 s.
                clearInterval(PV.fol);
                if (PV.owner) PV.owner.classList.remove('is-play');
                NAPP.el.classList.remove('n-over-play');
                PV.owner = box;
                PV.place(box);
                PV.p.opt.loop = false; PV.p.opt.what = 'full'; PV.p.opt.volume = 100;
                PV.p.cb = this.cb(PV.cbFor(box), video);
                // not on the screen yet (its first seconds, or it is loading again): it comes by itself, as everywhere
                if (PV.p.shown) { clearTimeout(PV.p.reveal); PV.p.show(); }
            } else {
                PV.play(box, box, video, { muted: false, volume: 100, loop: false, start: 0, what: 'full', t0: Date.now() });
                if (PV.owner !== box) { this.close(true); return false; }
                PV.p.cb = this.cb(PV.p.cb, video);
            }
            this.on = true;
            this.keys();
            return true;
        },
        cb: function (inner, video) {
            var me = this, box = this.box;
            return function (on) {
                if (me.box !== box) return;
                if (inner) inner(on);
                if (on) { me.started(); return; }
                // ended, or never played: back to the details page (the old player gets a try if nothing showed)
                var never = !me.shown;
                me.close();
                if (never) { try { TP.open(video); } catch (e) {} }
            };
        },
        started: function () {
            if (this.shown) return;
            this.shown = true; this.at = Date.now();
            this.base = PV.p ? PV.p.time() : 0; // it ran before it was full screen
            if (this.box) this.box.classList.add('is-play');
        },
        time: function () { return this.base + (this.paused || !this.shown ? 0 : (Date.now() - this.at) / 1000); },
        seek: function (t) {
            if (!PV.p) return;
            t = Math.max(0, t);
            PV.p.free = Date.now() + 8000; // the viewer's own jump stays on the screen
            PV.p.post('seek', { time: t });
            this.base = t; this.at = Date.now();
        },
        keys: function () {
            var me = this;
            Lampa.Controller.add('ln_pvtrailer', {
                invisible: true,
                toggle: function () {},
                enter: function () {
                    if (!PV.p) return;
                    PV.p.free = Date.now() + 8000;
                    if (me.paused) { PV.p.post('play', { loop: false }); me.at = Date.now(); }
                    else { me.base = me.time(); PV.p.post('pause'); }
                    me.paused = !me.paused;
                },
                right: function () { me.seek(me.time() + 10); },
                left: function () { me.seek(me.time() - 10); },
                up: function () {}, down: function () {},
                gone: function () { me.close(true); },
                back: function () { me.close(); }
            });
            Lampa.Controller.toggle('ln_pvtrailer');
            clearInterval(this.keep);
            this.keep = setInterval(function () { try { if (Lampa.Screensaver && Lampa.Screensaver.resetTimer) Lampa.Screensaver.resetTimer(); } catch (e) {} }, 5000);
        },
        close: function (silent) {
            var box = this.box;
            if (!box) return;
            this.box = null; this.on = false;
            clearInterval(this.keep);
            PV.full = false;
            PV.stop();
            PV.el.classList.remove('is-full');
            box.classList.add('off');
            setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 300);
            if (!silent && this.prev) { try { Lampa.Controller.toggle(this.prev); } catch (e) {} }
        }
    };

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
        if (wrap) wrap.classList.remove('is-play');
        var f = p.frame, id = p.id;
        delete NAPP.players[id];
        setTimeout(function () { YT.send(f, id, 'destroy'); if (f.parentNode) f.parentNode.removeChild(f); }, 300);
    }

    function onPlayerMsg(msg) {
        var p = NAPP.players[msg.bridgeId];
        if (!p) return false;
        if (msg.type === 'ready') { YT.send(p.frame, msg.bridgeId, 'setVolume', { volume: 0 }); YT.send(p.frame, msg.bridgeId, 'play'); }
        if (msg.type === 'stateChange' && msg.data) {
            if (msg.data.state === 1 && p.onPlay) p.onPlay(true);
            if (msg.data.state === 0 && p.onPlay) p.onPlay(false);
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
        if (PV.owner && PV.owner === NAPP.tileEl) PV.stop(true);
        NAPP.tileEl = null;
    }

    // TMDB's pictures are progressive JPEGs: while one is still arriving the TV draws a coarse, blurry copy first
    // (Tony, 13 Dec: "posters blurry for less than a second"). A card picture stays hidden until it has fully arrived;
    // the dark card shows meanwhile. One already in memory shows at once.
    // A picture that has fully arrived once (this session) is not held: measured on the Chromecast (14 Dec), when
    // Series opened 5 of 7 'late' posters had arrived already but stayed hidden until the busy page got round to
    // their load event.
    var PIC_OK = {};
    function holdPic(img) {
        var src = img && img.getAttribute('src');
        if (!src) return;
        if (PIC_OK[src] || (img.complete && img.naturalWidth)) { PIC_OK[src] = 1; return; }
        img.classList.add('n-ld');
        img.addEventListener('load', function () { PIC_OK[src] = 1; img.classList.remove('n-ld'); });
    }
    function holdPics(el) {
        var a = el.querySelectorAll('.n-tile__bd,.n-tile__po');
        for (var i = 0; i < a.length; i++) holdPic(a[i]);
    }

    // The sharp wide picture and the title logo of the titles next to the focus are fetched and unpacked ahead, so a
    // tile that gets the focus shows them at once: no small copy first, and no written title that the logo replaces a
    // moment later (Tony, 13 Dec: "we don't need two titles"). The text-free picture when one exists.
    var SHARP = { ok: {}, busy: {}, keys: [], art: {} };
    function artNow(d) {
        var k = d && artKey(d), a = k && (SHARP.art[k] || artMem()[k]);
        return a && (!a.t || Date.now() - a.t < 7 * 86400000) ? a : null;
    }
    function sharpOf(d) {
        var a = artNow(d);
        return a && a.c ? a.c.replace('/w1280/', '/w780/') : backdrop(d, 'w780');
    }
    function warmPic(u) {
        if (!u || SHARP.ok[u] || SHARP.busy[u]) return;
        SHARP.busy[u] = 1;
        PIC.get(u, function (x) {
            var im = new Image();
            im.onload = function () {
                var t0 = window.performance.now();
                afterImageDecode(im, function () {
                    speedAdd(window.performance.now() - t0);
                    delete SHARP.busy[u];
                    SHARP.ok[u] = im; SHARP.keys.push(u);
                    // a few unpacked pictures only (2 GB TVs)
                    if (SHARP.keys.length > 16) delete SHARP.ok[SHARP.keys.shift()];
                });
            };
            im.onerror = function () { delete SHARP.busy[u]; };
            im.src = x;
        });
    }
    function sharpWarm(d) {
        if (!d) return;
        artFor(d, function (logo, clean) {
            SHARP.art[artKey(d)] = { l: logo || '', c: clean || '' };
            warmPic(clean ? clean.replace('/w1280/', '/w780/') : backdrop(d, 'w780'));
            if (logo && bool(field('ln_logo'))) warmPic(logo);
        });
    }
    // the logo in place of the written title, from the unpacked copy: shown in the same frame
    function logoNow(box, d, url) {
        var img = new Image();
        img.alt = titleOf(d);
        img.src = SHARP.ok[url].src;
        box.innerHTML = '';
        box.appendChild(img);
        box.classList.add('has-logo');
        box.classList.remove('n-wait');
    }
    function sharpAround(el) {
        var track = el && el.parentNode, row = el && el.closest('.n-row');
        if (!track || !track.children) return;
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        [i + 1, i + 2, i - 1].forEach(function (k) { if (items[k] && items[k].n_data) sharpWarm(items[k].n_data); });
        // where Up and Down land: the other row's remembered title, else its first
        [row && row.previousElementSibling, row && row.nextElementSibling].forEach(function (r) {
            if (!r || !r.classList || !r.classList.contains('n-row')) return;
            var t = r.querySelector('.n-row__track'), it = r.n_last && t && t.contains(r.n_last) ? r.n_last : t && t.firstElementChild;
            while (it && it.parentNode !== t) it = it.parentNode;
            if (it && it.n_data) sharpWarm(it.n_data);
        });
    }

    // How fast this TV unpacks a picture. The fetch-ahead above made moving along a row slower on the TCL (measured
    // 15-18 Dec: 15x Right, 1 frame in 20 slower than 77 ms with it, 53 ms without; the Chromecast is fine). Unpacking
    // one wide picture took the TCL 122 ms (middle of 40), the Chromecast 36 ms. The TV times its own first 12, keeps the
    // middle one for 7 days, then times again. Over 80 ms counts as slow: a slow TV fetches ahead only the tile on the
    // right, and only once the remote has rested; a fast one (the Chromecast) keeps everything as before.
    var SPEED = { dec: [], ms: 0, n: 0 };
    try { (function (s) { if (s && s.ms > 0 && Date.now() - s.t < 7 * 86400000) { SPEED.ms = s.ms; SPEED.n = s.n || 0; } })(JSON.parse(localStorage.getItem('ln_unpack') || 'null')); } catch (e) {}
    var SLOW_MS = 80;
    function slowTv() { return SPEED.ms > SLOW_MS; }
    function speedAdd(ms) {
        if (SPEED.ms) return;
        SPEED.dec.push(Math.round(ms));
        if (SPEED.dec.length < 12) return;
        var a = SPEED.dec.slice().sort(function (x, y) { return x - y; });
        SPEED.ms = a[Math.floor(a.length / 2)]; SPEED.n = a.length;
        try { localStorage.setItem('ln_unpack', JSON.stringify({ ms: SPEED.ms, n: SPEED.n, t: Date.now() })); } catch (e) {}
    }
    function sharpNext(el) {
        var track = el && el.parentNode;
        if (!track || !track.children) return;
        var items = track.children, i = Array.prototype.indexOf.call(items, el);
        if (items[i + 1] && items[i + 1].n_data) sharpWarm(items[i + 1].n_data);
    }

    function startTile(el, d) {
        stopTile();
        NAPP.tileEl = el;
        var t0 = Date.now();
        // rows load small pictures; the focused tile gets a sharp one almost at once
        var bd = el.querySelector('.n-tile__bd');
        // the title: its logo at once when it was fetched ahead; while it is still coming the written title waits
        // (it shows only when the title has no logo, or the logo is slow)
        var name = el.querySelector('.n-tile__name');
        if (name && !name.n_logo && bool(field('ln_logo'))) {
            var an = artNow(d);
            clearTimeout(name.n_waitT);
            if (an && an.l && SHARP.ok[an.l]) { name.n_logo = true; logoNow(name, d, an.l); }
            else if (!(an && !an.l)) {
                name.classList.add('n-wait');
                name.n_waitT = setTimeout(function () { name.classList.remove('n-wait'); }, 1500);
            }
        }
        var su = bd && !bd.n_sharp && sharpOf(d);
        if (su && SHARP.ok[su] && bd.getAttribute('src') !== su) {
            // fetched ahead: sharp from the first frame
            bd.n_sharp = true; bd.classList.remove('n-ld');
            if (su !== backdrop(d, 'w780')) { bd.n_clean = true; bd.n_want = su; }
            bd.src = su;
        }
        clearTimeout(NAPP.sharpTimer);
        if (bd && !bd.n_sharp) NAPP.sharpTimer = setTimeout(function () {
            if (NAPP.focusEl !== el || bd.n_sharp) return;
            bd.n_sharp = true;
            var want = backdrop(d, 'w780');
            if (!want || bd.getAttribute('src') === want) return;
            PIC.get(want, function (u) {
                var pre = new Image();
                pre.onload = function () {
                    afterImageDecode(pre, function () { if (!bd.n_clean && NAPP.focusEl === el) bd.src = u; });
                };
                pre.src = u;
            });
        }, 120);
        // a short pause: while the remote is moving fast nothing heavy runs
        NAPP.tileTimer = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            // then the text-free picture and the logo
            if (name && !name.n_logo) { name.n_logo = true; putLogo(name, d); }
            if (bd && !bd.n_clean) cleanArt(bd, d, 'w780');
            prefetchAround(el);
            if (!slowTv()) sharpAround(el);
            else { clearTimeout(NAPP.warmT); NAPP.warmT = setTimeout(function () { if (NAPP.focusEl === el) sharpNext(el); }, 450); }
            artFor(d, function (logo, clean, big) { PIC.keep(big); });
            if (!bool(field('ln_expand_trailer'))) return;
            // inside a details page its own trailer plays; a second video at once crashes some TVs (TCL)
            if (NAPP.over && NAPP.over.contains(el)) return;
            trailerFor(d, function (v) {
                if (!v || NAPP.focusEl !== el) return;
                var media = el.querySelector('.n-rank__box') || el.querySelector('.n-tile__media') || el;
                if (PV.usable()) {
                    PV.play(media, el, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'tile', loop: false }, function () { prepareNext(el); });
                    return;
                }
                var holder = tilePart(el, 'n-tile__vid');
                if (!holder) return;
                NAPP.tilePlayer = playIn(holder, v, el, function (on) { el.classList.toggle('is-play', on); });
                NAPP.tilePlayer.waitFrame = true;
                NAPP.tilePlayer.loop = false;
            });
        }, 250);
    }

    // A second video needs a second hardware decoder. The TCL has one to give: its firmware then ends the whole app
    // ("Decoder is absent, kill current process") or Lampa freezes, ~40 s after a tile was left alone. So this is
    // only for TVs with more than 2 GB, even if the setting was once switched on.
    function bigTv() { return (navigator.deviceMemory || 2) > 2; }
    function nextOk() { return bigTv() && bool(field('ln_tr_next')); }

    // the tile on the right: its trailer waits, loaded and paused, in the second player
    function prepareNext(el) {
        if (!nextOk()) return;
        var nx = el.nextElementSibling;
        while (nx && !nx.n_data) nx = nx.nextElementSibling;
        if (!nx) return;
        trailerFor(nx.n_data, function (v) { if (v && NAPP.focusEl === el) PV.prepare(v); });
    }

    /* \u2500\u2500 logos (title artwork) \u2500\u2500 */

    function logoFor(d, cb) {
        if (!bool(field('ln_logo'))) return;
        artFor(d, function (logo) { if (logo) cb(logo); });
    }

    // swap a picture for the clean one (no title written on it); size: a smaller picture for tiles
    function cleanArt(img, d, size) {
        if (!img) return;
        artFor(d, function (logo, clean, big) {
            var want = size ? (clean ? clean.replace('/w1280/', '/' + size + '/') : backdrop(d, size)) : (big || clean);
            if (!want || img.getAttribute('src') === want || img.n_want === want) return;
            img.n_want = want;
            PIC.get(want, function (u) {
                var pre = new Image();
                pre.onload = function () {
                    afterImageDecode(pre, function () {
                        if (img.n_want === want) { img.n_clean = true; img.src = u; }
                    });
                };
                pre.src = u;
            });
        });
    }

    function putLogo(box, d, check) {
        // the written title waits only while a logo may still come
        function text() { clearTimeout(box.n_waitT); box.classList.remove('n-wait'); }
        if (!bool(field('ln_logo'))) return text();
        artFor(d, function (url) {
            if (!url) return text();
            var img = new Image();
            img.onload = function () {
                if (check && !check()) return text();
                box.innerHTML = '';
                box.appendChild(img);
                box.classList.add('has-logo');
                text();
            };
            img.onerror = text;
            img.alt = titleOf(d);
            PIC.get(url, function (u) { img.src = u; });
        });
    }

    /* \u2500\u2500 badges, Netflix style \u2500\u2500 */

    function shortDate(t) {
        try { return new Date(t).toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    // a series with a new season or episode in the last 14 days (known once its details were fetched)
    function airBadge(full) {
        try {
            var l = full.last_episode_to_air, day = 86400000;
            if (!l || !l.air_date || !(l.season_number > 0)) return null;
            var ago = Date.now() - Date.parse(l.air_date);
            if (!(ago >= -day) || ago > 14 * day) return null;
            var sea = (full.seasons || []).filter(function (s) { return s.season_number === l.season_number; })[0];
            var sAgo = sea && sea.air_date ? Date.now() - Date.parse(sea.air_date) : Infinity;
            if (l.season_number > 1 && sAgo <= 14 * day) return ['new', L('\u041d\u043e\u0432\u044b\u0439 \u0441\u0435\u0437\u043e\u043d', 'New season')];
            return ['new', L('\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f', 'New episode')];
        } catch (e) { return null; }
    }

    function badges(d) {
        var out = [];
        if (d.n_air) out.push(d.n_air);
        var rel = cardRelease(d);
        if (rel && rel > Date.now()) out.push(['soon', L('\u0412\u044b\u0445\u043e\u0434\u0438\u0442 ', 'Coming ') + shortDate(rel)]);
        else if (!d.n_air && rel && Date.now() - rel < 14 * 86400000) out.push(['new', L('\u041d\u0435\u0434\u0430\u0432\u043d\u043e \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u043e', 'Recently added')]);
        var r = TOP.info(d);
        if (r) out.push(['top', L('\u2116', '#') + r.rank + ' ' + (isTv(d) ? L('\u0432 \u0441\u0435\u0440\u0438\u0430\u043b\u0430\u0445', 'in TV Shows') : L('\u0432 \u0444\u0438\u043b\u044c\u043c\u0430\u0445', 'in Movies'))]);
        var wk = TOP.weeks(d);
        if (wk >= 2) out.push(['wk', wk + ' ' + L('\u043d\u0435\u0434. \u0432 \u0422\u043e\u043f-10', 'weeks in Top 10')]);
        return out;
    }

    function badgesHtml(d, max) {
        return badges(d).slice(0, max || 2).map(function (b) {
            return '<span class="n-bdg n-bdg--' + b[0] + '">' + (b[0] === 'new' || b[0] === 'top' || b[0] === 'wk' ? '<i>N</i>' : '') + esc(b[1]) + '</span>';
        }).join('');
    }

    /* \u2500\u2500 where a coming title comes out: in cinemas, or on which streaming service \u2500\u2500 */

    var WHERE = { mem: null, prov: null, wait: {}, pwait: null };
    function whereStore() {
        if (!WHERE.mem) { try { WHERE.mem = JSON.parse(localStorage.getItem('ln_where2') || '{}') || {}; } catch (e) { WHERE.mem = {}; } }
        return WHERE.mem;
    }
    function whereSave() {
        clearTimeout(WHERE.st);
        WHERE.st = setTimeout(function () {
            var m = whereStore(), out = {};
            Object.keys(m).sort(function (a, b) { return m[b].t - m[a].t; }).slice(0, 300).forEach(function (k) { out[k] = m[k]; });
            WHERE.mem = out;
            try { localStorage.setItem('ln_where2', JSON.stringify(out)); } catch (e) {}
        }, 1500);
    }
    // one name for every spelling of a service ("Amazon Prime Video", "Prime Video"...)
    function provKey(name) {
        var n = String(name || '').toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9\u0430-\u044f]/g, '');
        var map = [['netflix', 'netflix'], ['amazonprime', 'prime'], ['primevideo', 'prime'], ['amazon', 'prime'], ['appletv', 'appletv'], ['apple', 'appletv'], ['disney', 'disney'],
            ['hbomax', 'max'], ['hbo', 'max'], ['max', 'max'], ['paramount', 'paramount'], ['peacock', 'peacock'], ['hulu', 'hulu'], ['skyshowtime', 'skyshowtime'],
            ['kinopoisk', 'kinopoisk'], ['\u043a\u0438\u043d\u043e\u043f\u043e\u0438\u0441\u043a', 'kinopoisk'], ['okko', 'okko'], ['wink', 'wink'], ['start', 'start'], ['premier', 'premier'],
            ['kion', 'kion'], ['ivi', 'ivi'], ['more', 'more'], ['crunchyroll', 'crunchyroll'], ['mubi', 'mubi'], ['nowtv', 'now'], ['now', 'now'], ['sky', 'sky']];
        for (var i = 0; i < map.length; i++) if (n.indexOf(map[i][0]) === 0) return map[i][1];
        return '';
    }
    // the services TMDB knows, with their square app icons (kept for two weeks)
    function provList(cb) {
        if (WHERE.prov) return cb(WHERE.prov);
        if (WHERE.pwait) { WHERE.pwait.push(cb); return; }
        try {
            var c = JSON.parse(localStorage.getItem('ln_prov') || 'null');
            if (c && c.l && Date.now() - c.t < 14 * 86400000) { WHERE.prov = c.l; return cb(c.l); }
        } catch (e) {}
        WHERE.pwait = [cb];
        var out = {}, left = 3;
        function add(j) {
            ((j && j.results) || []).forEach(function (p) {
                var k = provKey(p.provider_name), raw = String(p.provider_name || '').toLowerCase();
                // the service's own app, not a channel inside Amazon / Apple / Roku, nor the "with ads" plan
                if (!k || !p.logo_path || /channel|with ads|kids/.test(raw)) return;
                var pr = function (x) { return (k === 'prime' && x.indexOf('prime') < 0 ? 100 : 0) + x.length; };
                if (!out[k] || pr(raw) < pr(out[k].n.toLowerCase())) out[k] = { n: p.provider_name, l: p.logo_path };
            });
            if (--left) return;
            WHERE.prov = out;
            if (Object.keys(out).length) { try { localStorage.setItem('ln_prov', JSON.stringify({ t: Date.now(), l: out })); } catch (e) {} }
            var w = WHERE.pwait; WHERE.pwait = null;
            w.forEach(function (f) { try { f(out); } catch (e) {} });
        }
        tmdb('watch/providers/movie?watch_region=US', add);
        tmdb('watch/providers/tv?watch_region=US', add);
        tmdb('watch/providers/tv?watch_region=RU', add);
    }
    function provFrom(j, prov) {
        var r = (j && j['watch/providers'] && j['watch/providers'].results) || {}, w = null;
        ['RU', 'IE', 'GB', 'US'].some(function (c) {
            var f = r[c] && r[c].flatrate;
            if (f && f[0]) { var k = provKey(f[0].provider_name); w = { k: 'stream', n: f[0].provider_name, l: k && prov[k] ? prov[k].l : f[0].logo_path }; }
            return !!w;
        });
        return w;
    }
    // cb({k:'cinema'}) or cb({k:'stream', n:name, l:logo path, wm:true for a wordmark}) or cb(null); kept 3 days
    function whereFor(d, cb) {
        var id = (isTv(d) ? 'tv' : 'movie') + d.id, st = whereStore(), c = st[id];
        if (c && Date.now() - c.t < 3 * 86400000) return cb(c.w);
        if (WHERE.wait[id]) { WHERE.wait[id].push(cb); return; }
        WHERE.wait[id] = [cb];
        function done(w, keep) {
            if (keep !== false) { st[id] = { t: Date.now(), w: w }; whereSave(); }
            var l = WHERE.wait[id]; delete WHERE.wait[id];
            l.forEach(function (f) { try { f(w); } catch (e) {} });
        }
        provList(function (prov) {
            function byName(name) { var k = provKey(name); return k && prov[k] ? { k: 'stream', n: prov[k].n, l: prov[k].l } : null; }
            if (isTv(d)) {
                tmdb('tv/' + d.id + '?append_to_response=watch/providers', function (j) {
                    if (!j) return done(null, false);
                    var w = null;
                    (j.networks || []).some(function (nw) {
                        w = byName(nw.name);
                        if (!w && nw.logo_path) w = { k: 'stream', n: nw.name, l: nw.logo_path, wm: true };
                        return !!w;
                    });
                    done(w || provFrom(j, prov));
                });
                return;
            }
            tmdb('movie/' + d.id + '?append_to_response=release_dates,watch/providers', function (j) {
                if (!j) return done(null, false);
                var since = Date.now() - 45 * 86400000, tc = 0, tl = 0, ts = 0, stream = null;
                ((j.release_dates && j.release_dates.results) || []).forEach(function (r) {
                    (r.release_dates || []).forEach(function (x) {
                        var t = new Date(x.release_date).getTime();
                        if (!(t > since)) return;
                        if (x.type === 3 && (!tc || t < tc)) tc = t;
                        if (x.type === 2 && (!tl || t < tl)) tl = t;
                        if ((x.type === 4 || x.type === 6) && x.note) {
                            var b = byName(x.note);
                            if (b && (!ts || t < ts)) { ts = t; stream = b; stream.t = t; }
                        }
                    });
                });
                // a streaming premiere (or one within ~6 weeks of a short cinema run) shows the service
                var w = stream && (!tc || ts - tc < 45 * 86400000) ? stream : tc ? { k: 'cinema' } : (provFrom(j, prov) || (tl ? { k: 'cinema' } : null));
                done(w);
            });
        });
    }
    function whereIcon(w, size) {
        if (!w) return '';
        if (w.k === 'cinema') return ICONS.cinema;
        return '<img class="' + (w.wm ? 'n-wm' : 'n-wl') + '" src="' + esc(imgUrl(size || 'w92', w.l)) + '" alt="">';
    }
    function whereText(w, rel) {
        var day = shortDate(rel);
        if (w.k === 'cinema') return L('\u0412 \u043a\u0438\u043d\u043e ', 'In cinemas ') + day;
        var name = String(w.n || '').replace(/ (Premium|Standard)$/i, '').replace(/ Plus$/i, '+').replace(/^Amazon Prime Video$/i, 'Prime Video');
        return (w.wm ? '' : name + ' \u00b7 ') + L('\u0432\u044b\u0445\u043e\u0434\u0438\u0442 ', 'coming ') + day;
    }
    // put the cinema icon / service logo on everything in el that says "coming"
    function applyWhere(el, d) {
        var rel = cardRelease(d);
        if (!el || !d || !rel || rel <= Date.now()) return;
        whereFor(d, function (w) {
            if (!w || (el.n_data && el.n_data !== d)) return;
            $(el).find('.n-bdg--soon').each(function () { this.innerHTML = whereIcon(w) + '<span>' + esc(whereText(w, rel)) + '</span>'; this.classList.add('n-bdg--where'); });
            $(el).find('.n-strip--soon').each(function () { this.innerHTML = whereIcon(w) + esc(L('\u0421\u043a\u043e\u0440\u043e', 'Coming')); });
            $(el).find('.n-news__chip').each(function () { this.innerHTML = whereIcon(w, 'w154'); this.className = 'n-news__chip is-' + (w.k === 'cinema' ? 'cinema' : w.wm ? 'wm' : 'app'); });
            $(el).find('.n-news__where').each(function () { this.innerHTML = '<span class="n-bdg n-bdg--where">' + whereIcon(w) + '<span>' + esc(whereText(w, rel)) + '</span></span>'; });
        });
    }

    /* \u2500\u2500 tiles and rows \u2500\u2500 */

    // Lighter cards (13 Dec): a card is drawn with fewer elements. The badge box is there only when the card has badges,
    // the old fallback player's holder only when that player is used, and the shade is drawn by the frame (app.css).
    function bdgsBox(d) {
        var h = badgesHtml(d, 1);
        return h ? '<div class="n-tile__bdgs">' + h + '</div>' : '';
    }
    function tilePart(el, cls) {
        var media = el.querySelector('.n-tile__media'), part = media && media.querySelector('.' + cls);
        if (part || !media) return part;
        part = document.createElement('div');
        part.className = cls;
        var name = media.querySelector('.n-tile__name');
        if (cls === 'n-tile__vid') media.insertBefore(part, name);
        else media.insertBefore(part, name ? name.nextSibling : null);
        return part;
    }

    function tileHtml(d, opt) {
        opt = opt || {};
        var top = TOP.info(d);
        var b = badges(d)[0];
        return '<div class="n-tile__media' + (b && (b[0] === 'new' || b[0] === 'soon') ? ' has-strip' : '') + '">' +
            '<img class="n-tile__bd" src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" data-src="' + esc(poster(d)) + '" alt="">' : '') +
            '<div class="n-tile__name" data-kind="' + esc(isTv(d) ? L('\u0421\u0415\u0420\u0418\u0410\u041b', 'SERIES') : L('\u0424\u0418\u041b\u042c\u041c', 'FILM')) + '">' + esc(titleOf(d)) + '</div>' +
            bdgsBox(d) +
            (b ? '<div class="n-strip n-strip--' + b[0] + '">' + esc(b[0] === 'top' ? L('\u0422\u043e\u043f-10', 'Top 10') : b[0] === 'wk' ? L('\u0422\u043e\u043f-10', 'Top 10') : b[0] === 'soon' ? L('\u0421\u043a\u043e\u0440\u043e', 'Coming') : L('\u041d\u043e\u0432\u0438\u043d\u043a\u0430', 'New')) + '</div>' : '') +
            (top && (!b || b[0] !== 'top') ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') +
            (inList(d) ? '<div class="n-tick">' + ICONS.check + '</div>' : '') +
            (opt.progress ? '<div class="n-prog"><i style="width:' + opt.progress + '%"></i></div>' : '') +
            '</div>';
    }

    // Keep a failed backdrop from leaving a focused wide card as a black rectangle.
    // The poster is already part of the card markup; use it as the single fallback.
    function wireCardImageFallback(el, d) {
        var bd = el.querySelector('.n-tile__bd');
        var po = el.querySelector('.n-tile__po');
        if (!bd || !po) return;
        var fallback = poster(d); // the web address: a stored copy may be freed by the time it is needed
        if (!fallback || bd.getAttribute('src') === fallback) return;
        bd.onerror = function () {
            if (bd.n_picJust) { bd.n_picJust = false; return; } // a freed copy: PIC.fix reloads the same picture
            if (bd.n_fallback) return;
            bd.n_fallback = true;
            bd.onerror = null;
            bd.src = fallback;
        };
    }

    function makeTile(d, opt) {
        var el = document.createElement('div');
        el.className = 'n-tile n-f';
        el.innerHTML = tileHtml(d, opt);
        wireCardImageFallback(el, d);
        holdPics(el);
        el.n_data = d;
        el.n_opt = opt;
        applyWhere(el, d);
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    // a tall poster (search, More like this): Top 10 corner, red label, tick when it is in My list
    function makePoster(d) {
        var el = document.createElement('div'), top = TOP.info(d), lab = '';
        el.className = 'n-pt n-f';
        badges(d).forEach(function (b) { if (!lab && (b[0] === 'new' || b[0] === 'soon')) lab = '<div class="n-pt__lab n-pt__lab--' + b[0] + '">' + esc(b[1]) + '</div>'; });
        var src = poster(d);
        el.innerHTML = '<div class="n-pt__in">' + (src ? '<img src="' + esc(PIC.src(src)) + '" alt="">' : '<img src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt=""><span class="n-pt__name">' + esc(titleOf(d)) + '</span>') +
            (top ? '<div class="n-t10"><span>TOP</span><b>10</b></div>' : '') + (inList(d) ? '<div class="n-tick">' + ICONS.check + '</div>' : '') + lab + '</div>';
        el.n_data = d;
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function makeRank(d, rank) {
        var el = document.createElement('div');
        el.className = 'n-rank n-f' + (String(rank).length > 1 ? ' n-rank--2' : '');
        el.innerHTML = '<span class="n-rank__num">' + rank + '</span>' +
            '<div class="n-rank__box"><div class="n-tile__media">' +
            '<img class="n-tile__bd" src="' + esc(PIC.src(backdrop(d, 'w300'))) + '" alt="">' +
            (poster(d) ? '<img class="n-tile__po" src="' + esc(PIC.src(poster(d))) + '" alt="">' : '') +
            '<div class="n-tile__name" data-kind="' + esc(isTv(d) ? L('\u0421\u0415\u0420\u0418\u0410\u041b', 'SERIES') : L('\u0424\u0418\u041b\u042c\u041c', 'FILM')) + '">' + esc(titleOf(d)) + '</div>' + bdgsBox(d) +
            badges(d).filter(function (b) { return b[0] === 'new' || b[0] === 'soon'; }).slice(0, 1).map(function (b) { return '<div class="n-strip n-strip--' + b[0] + '">' + esc(b[0] === 'soon' ? L('\u0421\u043a\u043e\u0440\u043e', 'Coming') : L('\u041d\u043e\u0432\u0438\u043d\u043a\u0430', 'New')) + '</div>'; }).join('') + '</div></div>';
        wireCardImageFallback(el, d);
        holdPics(el);
        el.n_data = d;
        applyWhere(el, d);
        $(el).on('n:focus', function () { onTileFocus(el, d); });
        $(el).on('n:blur', function () { if (NAPP.tileEl === el) stopTile(); });
        $(el).on('n:enter', function () { openDetails(d); });
        return el;
    }

    function onTileFocus(el, d) {
        var row = el.closest('.n-row');
        if (row) {
            var info = row.querySelector('.n-row__info');
            if (info && info.n_data !== d) {
                info.n_data = d;
                var draw = function () { info.innerHTML = '<div class="n-meta">' + metaHtml(d) + (d.n_len || []).join('') + '</div><p>' + esc(d.overview || '') + '</p>'; };
                draw();
                // Netflix's line also has seasons or running time and the age box: fetched once the title is
                // held a moment (not while the remote runs along the row); the details page reuses this answer
                clearTimeout(NAPP.lenTimer);
                if (!d.n_len && d.id) NAPP.lenTimer = setTimeout(function () {
                    if (info.n_data !== d) return;
                    tmdb(fullUrl(d), function (j) {
                        if (!j) return;
                        if (j.overview && !d.overview) d.overview = j.overview;
                        if (!d.genre_ids && j.genres) d.genre_ids = j.genres.map(function (g) { return g.id; });
                        d.n_len = lengthBits(j, isTv(d));
                        if (isTv(d) && (d.n_air = airBadge(j))) { var bb = tilePart(el, 'n-tile__bdgs'); if (bb) bb.innerHTML = badgesHtml(d, 1); }
                        if (info.n_data === d) draw();
                        kpWords(j, d, function () { if (info.n_data === d) draw(); });
                    });
                }, d.overview ? 600 : 50);
            }
        }
        startTile(el, d);
    }

    // saved lists (Continue watching, My list) keep a title in the language it was saved in: such a tile
    // asks TMDB in the language now chosen and takes its title and description from there
    function relang(track) {
        var c = LANG.code(), cy = /[\u0400-\u04ff]/;
        if (c !== 'ru' && c !== 'en') return;
        Array.prototype.forEach.call(track.children, function (el) {
            var d = el.n_data, t = d && titleOf(d);
            if (!t || !d.id || cy.test(t) === (c === 'ru')) return;
            tmdb((isTv(d) ? 'tv/' : 'movie/') + d.id, function (j) {
                var nt = titleOf(j);
                if (!nt || nt === t || el.n_data !== d) return;
                // a copy: Lampa's own saved card stays as it is
                var n2 = Object.assign({}, d);
                if (d.name && !d.title) n2.name = nt; else n2.title = nt;
                if (j.overview) n2.overview = j.overview;
                el.n_data = n2;
                var n = el.querySelector('.n-tile__name, .n-pt__name');
                if (n) n.textContent = nt;
            });
        });
    }

    function makeRow(title, items, opt) {
        opt = opt || {};
        var sec = document.createElement('section');
        sec.className = 'n-sec n-row' + (opt.rank ? ' n-row--rank' : '') + (opt.cls ? ' ' + opt.cls : '');
        sec.innerHTML = '<h2 class="n-row__title">' + esc(title) + '</h2><div class="n-row__clip"><div class="n-row__track"></div></div><div class="n-row__info"></div>';
        var track = sec.querySelector('.n-row__track');
        items.forEach(function (d, i) {
            if (!d) return;
            track.appendChild(opt.rank ? makeRank(d, i + 1) : makeTile(d, opt.progress ? { progress: opt.progress(d) } : null));
        });
        setTimeout(nearPosters, 60);
        relang(track);
        // keep this row's pictures on the TV (and so load the posters ahead)
        setTimeout(function () { items.forEach(function (d) { if (d) { PIC.keep(backdrop(d, 'w300')); PIC.keep(poster(d)); } }); }, 1500);
        return sec;
    }

    // a row whose items load later
    // Coming soon: films coming to cinemas, films premiering on streaming services, and new series
    function comingList(cb) {
        var parts = [
            ['movie/upcoming', 'movie', 20],
            ['discover/movie?sort_by=popularity.desc&with_release_type=4|6&release_date.gte=' + isoDay(1) + '&release_date.lte=' + isoDay(90), 'movie', 8],
            ['discover/tv?sort_by=popularity.desc&first_air_date.gte=' + isoDay(1) + '&first_air_date.lte=' + isoDay(90), 'tv', 8]
        ];
        var got = [], left = parts.length;
        function part() {
            if (--left) return;
            var seen = {}, now = Date.now();
            var out = got.filter(function (r) {
                var k = r.media_type + r.id, t = cardRelease(r);
                if (seen[k]) return false;
                seen[k] = 1;
                return t && t > now - 86400000;
            });
            out.sort(function (a, b) { return cardRelease(a) - cardRelease(b); });
            cb({ results: out.slice(0, 20) });
        }
        parts.forEach(function (p, pi) {
            tmdb(p[0], function (j) {
                var list = ((j && j.results) || []).filter(function (r) { return r && r.backdrop_path; }).slice(0, p[2]);
                list.forEach(function (r) { r.media_type = p[1]; });
                if (pi !== 1) { got = got.concat(list); return part(); }
                // films coming to a streaming service: keep those whose premiere there is still ahead, on that date
                var n = list.length;
                if (!n) return part();
                list.forEach(function (r) {
                    whereFor(r, function (w) {
                        if (w && w.k === 'stream' && w.t > Date.now()) { r.ln_rel = w.t; got.push(r); }
                        if (!--n) part();
                    });
                });
            });
        });
    }

    // Category tabs create many rows at once. Letting every request complete and build its DOM
    // in the same frame can stall the WebView while hundreds of image elements are inserted.
    // Keep a small number of row data requests in flight and paint ready rows in document order,
    // one row per animation frame. Detached rows are dropped when the viewer changes screens.
    var ROW_LOAD = { q: [], busy: 0, limit: 4 };
    var ROW_PAINT = { q: [], raf: 0 };

    function pumpRowLoad() {
        while (ROW_LOAD.busy < ROW_LOAD.limit && ROW_LOAD.q.length) {
            var task = ROW_LOAD.q.shift();
            if (!task.holder.parentNode || !NAPP.view.contains(task.holder)) continue;
            ROW_LOAD.busy++;
            (function (t) {
                var settled = false, timer = setTimeout(finish, 15000);
                function finish() {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    ROW_LOAD.busy = Math.max(0, ROW_LOAD.busy - 1);
                    pumpRowLoad();
                }
                try {
                    t.load(function (data) {
                        if (settled) return;
                        finish();
                        if (t.holder.parentNode && NAPP.view.contains(t.holder)) t.done(data);
                    });
                } catch (e) { finish(); }
            })(task);
        }
    }

    function rowPaintOrder(a, b) {
        if (a.holder === b.holder) return 0;
        var pos = a.holder.compareDocumentPosition(b.holder);
        return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    }

    function pumpRowPaint() {
        ROW_PAINT.raf = 0;
        // the start-up splash is lifting: rows further down wait that moment, so it isn't held up behind them
        // (each new row is ~0.2 s of drawing on the Chromecast; splash told to go -> gone 0.2-0.5 s vs 0.9-1.4 s, 14 Dec)
        if (NAPP.rowHold) { ROW_PAINT.raf = setTimeout(pumpRowPaint, 60); return; }
        while (ROW_PAINT.q.length) {
            ROW_PAINT.q.sort(rowPaintOrder);
            var task = ROW_PAINT.q.shift();
            if (!task.holder.parentNode || !NAPP.view.contains(task.holder)) continue;
            task.draw();
            break;
        }
        if (ROW_PAINT.q.length && window.requestAnimationFrame) ROW_PAINT.raf = requestAnimationFrame(pumpRowPaint);
        else if (ROW_PAINT.q.length) setTimeout(pumpRowPaint, 16);
    }

    function queueRowPaint(holder, draw) {
        ROW_PAINT.q.push({ holder: holder, draw: draw });
        if (!ROW_PAINT.raf) {
            if (window.requestAnimationFrame) ROW_PAINT.raf = requestAnimationFrame(pumpRowPaint);
            else ROW_PAINT.raf = setTimeout(pumpRowPaint, 16);
        }
    }

    function lazyRow(parent, title, path, opt) {
        opt = opt || {};
        var holder = document.createElement('div');
        holder.className = 'n-hold';
        parent.appendChild(holder);
        // a row of a list with more pages goes on to the right (catalogue, seg_cat); Top 10 and own lists do not
        var paged = catOn() && !opt.rank && !opt.load;
        var fetch = opt.pager || function (page, f) { tmdb(page > 1 ? path + (path.indexOf('?') >= 0 ? '&' : '?') + 'page=' + page : path, f); };
        function clean(j) {
            var res = ((j && j.results) || []).filter(function (r) { return r && r.id && r.backdrop_path && r.media_type !== 'person'; });
            if (opt.tv) res.forEach(function (r) { if (!r.name && r.title) r.name = r.title; if (!r.media_type) r.media_type = 'tv'; });
            if (opt.filter) res = res.filter(opt.filter);
            return res;
        }
        var scroll = parent;
        function gone() { if (holder.parentNode) holder.parentNode.removeChild(holder); catAfter(scroll); }
        ROW_LOAD.q.push({ holder: holder, load: function (f) { (opt.load || function (done) { fetch(1, done); })(f); }, done: function (j) {
            if (!holder.parentNode || (NAPP.view && !NAPP.view.contains(holder))) return;   // that page was left
            var res = clean(j), seen = {};
            if (opt.sort) res.sort(opt.sort);
            res = res.filter(function (d) { var k = catKey(d); if (seen[k]) return false; seen[k] = 1; return true; });
            var first = res.slice(0, opt.rank ? 10 : 20);
            if (!first.length) return gone();
            if (opt.cat && catSame(scroll, first)) return gone();
            catNote(scroll, first);
            var urls = [];
            first.forEach(function (d) { urls.push(backdrop(d, 'w300'), poster(d)); });
            PIC.warm(urls, function () {
                if (!holder.parentNode) return;
                queueRowPaint(holder, function () {
                    if (!holder.parentNode || !NAPP.view.contains(holder)) return;
                    var row = makeRow(title, first, opt);
                    if (paged) {
                        // the rest of page 1 stays for the next step; it is shown before page 2 is asked for
                        var s2 = {};
                        first.forEach(function (d) { s2[catKey(d)] = 1; });
                        row.n_cat = { fetch: fetch, clean: clean, page: 1, pages: Math.min((j && j.total_pages) || 1, 500), seen: s2, rest: res.slice(first.length) };
                    }
                    holder.parentNode.replaceChild(row, holder);
                    if (opt.after) opt.after(first);
                    catAfter(scroll);
                });
            });
        }});
        pumpRowLoad();
    }

    /* \u2500\u2500 hero card \u2500\u2500 */

    function buildHero() {
        var t = document.createElement('section');
        t.className = 'n-sec n-hero is-skel';
        t.innerHTML = '<div class="n-hero__bg"><img class="a" alt=""><img class="b" alt=""></div><div class="n-hero__vid"></div><div class="n-hero__shade"></div>' +
            '<div class="n-hero__info"><div class="n-dp__n n-hero__k"></div><div class="n-hero__title"></div><div class="n-meta n-hero__meta"></div>' +
            '<div class="n-hero__text"></div><div class="n-hero__btns"></div></div>' +
            '<div class="n-hero__bdgs"></div>';
        // Keep the last successfully decoded hero in view during a tab's first data request.
        // The new tab replaces it through the other, hidden image buffer when its own art is ready.
        if (NAPP.lastHeroUrl) t.querySelector('img.a').src = PIC.src(NAPP.lastHeroUrl);
        return t;
    }

    function setBg(box, url, done) {
        if (!url) return done && done();
        var a = box.querySelector('img.a'), b = box.querySelector('img.b');
        var show = box.classList.contains('to-b') ? a : b;
        if (show.getAttribute('src') === url || box.n_url === url) return done && done();
        box.n_url = url;
        PIC.get(url, function (u) {
            if (box.n_url !== url) return;
            show.onload = function () {
                afterImageDecode(show, function () {
                    if (box.n_url !== url) return;
                    box.classList.toggle('to-b');
                    NAPP.lastHeroUrl = url;
                    if (done) done();
                });
            };
            show.src = u;
        });
    }

    // Netflix tints the page around the hero card with the hero picture's colour
    function heroTint(d) {
        var tint = NAPP.el && NAPP.el.querySelector('.n-tint');
        if (!tint) return;
        var url = backdrop(d, 'w300');
        if (!url) return;
        PIC.get(url, function (u) {
            var im = new Image();
            if (!/^blob:/.test(u)) im.crossOrigin = 'anonymous';
            im.onload = function () {
                try {
                    var c = document.createElement('canvas');
                    c.width = 6; c.height = 4;
                    var g = c.getContext('2d');
                    g.drawImage(im, 0, 0, 6, 4);
                    var px = g.getImageData(0, 0, 6, 4).data, r = 0, gg = 0, b = 0, n = 0;
                    for (var i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; n++; }
                    r /= n; gg /= n; b /= n;
                    // keep the hue, make it deep and calm
                    var mx = Math.max(r, gg, b, 1), k = 110 / mx;
                    var col = 'rgba(' + Math.round(r * k) + ',' + Math.round(gg * k) + ',' + Math.round(b * k) + ',';
                    tint.style.background = 'radial-gradient(120% 75% at 50% 28%,' + col + '.55) 0%,' + col + '.22) 45%,rgba(0,0,0,0) 80%)';
                    tint.classList.add('on');
                } catch (e) {}
            };
            im.src = u;
        });
    }

    function fillHero(hero, d, ready) {
        hero.n_data = d;
        var shown = false;
        function show() { if (shown) return; shown = true; hero.classList.remove('is-skel'); if (ready) ready(); }
        setTimeout(show, 2600); // a slow network: do not wait for the picture longer than this
        heroTint(d);
        var bgBox = hero.querySelector('.n-hero__bg'), title = hero.querySelector('.n-hero__title');
        // the final (text-free) picture and the logo are usually known within a moment: wait for them, so the
        // picture and the title do not change in front of the viewer; after 1.2 s show what there is
        var plain = setTimeout(function () { if (hero.n_data === d) setBg(bgBox, backdrop(d, 'w1280'), show); }, 1200);
        hero.querySelector('.n-hero__k').innerHTML = '<b>N</b>' + esc(isTv(d) ? L('\u0421\u0415\u0420\u0418\u0410\u041b', 'SERIES') : L('\u0424\u0418\u041b\u042c\u041c', 'FILM'));
        title.textContent = titleOf(d);
        title.classList.remove('has-logo');
        title.classList.add('is-wait');
        artFor(d, function (logo, clean, big) {
            if (hero.n_data !== d) return;
            clearTimeout(plain);
            artKeep(d, logo, clean, big);
            var best = big || clean || backdrop(d, 'w1280'), small = best.replace('/original/', '/w1280/');
            setBg(bgBox, best, show);
            // the full-size picture is slow to come: the same picture smaller, then the sharp one
            if (small !== best) setTimeout(function () { if (!shown && hero.n_data === d) setBg(bgBox, small, function () { show(); setBg(bgBox, best); }); }, 1500);
            if (!logo) title.classList.remove('is-wait');
        });
        setTimeout(function () { if (hero.n_data === d) title.classList.remove('is-wait'); }, 4000);
        putLogo(title, d, function () { if (hero.n_data !== d) return false; title.classList.remove('is-wait'); return true; });
        hero.querySelector('.n-hero__meta').innerHTML = metaHtml(d);
        hero.querySelector('.n-hero__text').textContent = d.overview || '';
        kpWords(d, d, function () {
            if (hero.n_data !== d) return;
            hero.querySelector('.n-hero__text').textContent = d.overview || '';
            if (!title.classList.contains('has-logo')) title.textContent = titleOf(d);
        });
        hero.querySelector('.n-hero__bdgs').innerHTML = badgesHtml(d, 2);
        applyWhere(hero, d);

        var box = hero.querySelector('.n-hero__btns');
        box.innerHTML = '';
        var play = $('<div class="n-btn n-btn--main n-f">' + ICONS.play + esc(L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play')) + '</div>');
        var more = $('<div class="n-btn n-f">' + ICONS.info + esc(L('\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u0435\u0435', 'More info')) + '</div>');
        play.on('n:enter', function () { openFull(d); });
        more.on('n:enter', function () { openDetails(d); });
        var onFocus = function () { if (!NAPP.heroPlayer && !NAPP.heroTimer) startHero(hero, d); };
        play.on('n:focus', onFocus);
        more.on('n:focus', onFocus);
        play.on('n:blur', function () { setTimeout(function () { if (!hero.contains(NAPP.focusEl)) stopHero(); }, 0); });
        more.on('n:blur', function () { setTimeout(function () { if (!hero.contains(NAPP.focusEl)) stopHero(); }, 0); });
        box.appendChild(play[0]);
        box.appendChild(more[0]);
    }

    function stopHero() {
        clearTimeout(NAPP.heroTimer);
        NAPP.heroTimer = null;
        if (NAPP.heroPlayer) { stopPlayer(NAPP.heroPlayer, NAPP.heroPlayer.owner); NAPP.heroPlayer = null; }
        if (PV.owner && PV.owner.classList.contains('n-hero')) PV.stop();
    }

    function startHero(hero, d) {
        stopHero();
        var t0 = Date.now();
        trailerFor(d, function () {});
        if (!bool(field('ln_bg_trailer'))) return;
        NAPP.heroTimer = setTimeout(function () {
            trailerFor(d, function (v) {
                NAPP.heroTimer = null;
                if (!v || !hero.contains(NAPP.focusEl) || hero.n_data !== d) return;
                if (PV.usable()) { PV.play(hero, hero, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'hero' }); return; }
                NAPP.heroPlayer = playIn(hero.querySelector('.n-hero__vid'), v, hero, function (on) { hero.classList.toggle('is-play', on); });
            });
        }, 900);
    }

    /* \u2500\u2500 screens \u2500\u2500 */

    function clearView() {
        stopTile(); stopHero();
        var tint = NAPP.el.querySelector('.n-tint');
        if (tint) tint.classList.remove('on');
        NAPP.view.innerHTML = '';
        NAPP.view.className = 'n-view';
        // the old focus may sit in the top bar (avatar, a tab): take its ring off too
        if (NAPP.focusEl) { NAPP.focusEl.classList.remove('is-f'); $(NAPP.focusEl).trigger('n:blur'); }
        $(NAPP.nav).find('.is-f').removeClass('is-f');
        NAPP.focusEl = null;
        NAPP.lastContent = null;
    }

    function go(screen) {
        var fromNav = inNav(NAPP.focusEl);
        NAPP.screen = screen;
        markNav();
        clearView();
        // pages fade in (Netflix: ~0.2 s)
        NAPP.view.style.animation = 'none'; void NAPP.view.offsetWidth; NAPP.view.style.animation = 'nFade .2s ease-out';
        setTimeout(function () { NAPP.view.style.animation = 'none'; }, 400);
        var f = SCREENS[screen] || SCREENS.home;
        safe('screen ' + screen, f)();
        // a tab picked in the top bar keeps the focus there (Netflix); pages without a tab (Settings) take it
        var tab = fromNav && NAPP.nav.querySelector('.n-nav__tab[data-go="' + screen + '"]');
        if (tab) setFocus(tab, true);
        NAPP.wantFocus = !tab;
        var tries = 0, token = NAPP.goToken = (NAPP.goToken || 0) + 1;
        (function wait() {
            if (token !== NAPP.goToken || !NAPP.wantFocus) return;
            if (NAPP.focusEl && NAPP.view.contains(NAPP.focusEl)) { NAPP.wantFocus = false; return; }
            var hero = NAPP.view.querySelector('.n-hero');
            var ss = sections(NAPP.view);
            if ((!hero || hero.querySelector('.n-f')) && ss.length) { NAPP.wantFocus = false; enterSection(ss[0]); return; }
            if (++tries < 60) setTimeout(wait, 100);
        })();
    }

    function pageScroll(cls) {
        var clip = document.createElement('div');
        clip.className = 'n-rows' + (cls ? ' ' + cls : '');
        var scroll = document.createElement('div');
        scroll.className = 'n-scroll';
        clip.appendChild(scroll);
        NAPP.view.appendChild(clip);
        return scroll;
    }

    // Each tab's big picture ready before the tab opens (Tony: never a black or old picture on a tab change).
    // A tab keeps its title for the session, as Netflix does; Films and Series are chosen, and their big picture
    // downloaded and unpacked, a few seconds after Home is up.
    NAPP.tabHero = {};
    function heroPrepare(path, pickTv) {
        if (NAPP.tabHero[path]) return;
        tmdb(path, function (j) {
            if (NAPP.tabHero[path]) return;
            var list = heroList(j, pickTv), d = list[Math.floor(Math.random() * Math.min(4, list.length))];
            if (d) heroReady(path, d);
        });
    }
    function heroReady(path, d) {
        var rec = NAPP.tabHero[path] = { d: d };
        artFor(d, function (logo, clean, big) {
            if (NAPP.tabHero[path] !== rec) return;
            artKeep(d, logo, clean, big);
            var best = big || clean || backdrop(d, 'w1280');
            if (logo) { rec.logo = new Image(); rec.logo.src = logo; }
            PIC.get(best, function (u) {
                var im = new Image(), set = false;
                im.alt = '';
                // ready once unpacked; the TV's web view does not always report that for a picture not on the page,
                // so a loaded picture counts as ready half a second later anyway
                function fin() { if (set || NAPP.tabHero[path] !== rec) return; set = true; rec.url = best; rec.src = u; rec.img = im; }
                im.onload = function () { afterImageDecode(im, fin); setTimeout(fin, 500); };
                im.src = u;
            });
        });
        return rec;
    }

    // a hero that takes a title as soon as one is known
    function heroFrom(scroll, path, pickTv) {
        var hero = buildHero();
        scroll.appendChild(hero);
        var home = path === 'trending/all/day';
        // this tab's title is known already (prepared, or shown before): it is there at once, with its unpacked picture
        var pre = NAPP.tabHero[path];
        if (pre && pre.d && (!home || NAPP.heroUsed)) {
            if (pre.img) {
                // the unpacked picture itself goes in (a new src would be loaded again and show a frame later)
                var box = hero.querySelector('.n-hero__bg'), old = box.querySelector('img.a');
                box.classList.remove('to-b');
                pre.img.className = 'a';
                if (pre.img.parentNode) pre.img.parentNode.removeChild(pre.img);
                box.replaceChild(pre.img, old);
                box.n_url = pre.url;
            }
            fillHero(hero, pre.d, hideSplash);
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(hero.querySelector('.n-btn')); }
            return hero;
        }
        // home at start: show a title from the list remembered last time at once, no network wait
        if (home && !NAPP.heroUsed && !NAPP.heroPick) {
            var saved = heroCacheGet();
            if (saved.length) NAPP.heroPick = saved[Math.floor(Math.random() * Math.min(4, saved.length))];
        }
        if (home && NAPP.heroPick && !NAPP.heroUsed) {
            var d0 = NAPP.heroPick;
            NAPP.heroUsed = true;
            heroReady(path, d0);
            fillHero(hero, d0, hideSplash);
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(hero.querySelector('.n-btn')); }
            tmdb(path, function (j) { heroCacheSet(heroList(j)); });
            return hero;
        }
        tmdb(path, function (j) {
            var list = heroList(j, pickTv);
            if (home) heroCacheSet(list);
            var d = list[Math.floor(Math.random() * Math.min(4, list.length))];
            // the title fetched (with its pictures) while Lampa was starting
            if (path === 'trending/all/day' && NAPP.heroPick && !NAPP.heroUsed) d = NAPP.heroPick;
            NAPP.heroUsed = true;
            if (!d) { hero.parentNode && hero.parentNode.removeChild(hero); return; }
            if (!NAPP.tabHero[path]) heroReady(path, d);
            fillHero(hero, NAPP.tabHero[path].d, hideSplash);
            var b = hero.querySelector('.n-btn');
            if (NAPP.wantFocus && !overOn()) { NAPP.wantFocus = false; setFocus(b); }
        });
        return hero;
    }

    var SCREENS = {};

    SCREENS.home = function () {
        var scroll = pageScroll();
        heroFrom(scroll, 'trending/all/day');
        var on = function (k) { return bool(field(k)) !== false; }, big = catOn();
        var hist = listCards('history'), my = listCards('book');
        function cont() { if (hist.length) scroll.appendChild(makeRow(L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440', 'Continue watching'), hist.slice(0, 20))); }
        function coming() {
            lazyRow(scroll, L('\u0421\u043a\u043e\u0440\u043e', 'Coming soon'), 'movie/upcoming', {
                load: comingList,
                filter: function (r) { var t = cardRelease(r); return t && t > Date.now(); },
                sort: function (a, b) { return cardRelease(a) - cardRelease(b); }
            });
        }
        function top(tv) {
            if (!on('ln_top10')) return;
            if (tv) lazyRow(scroll, L('\u0422\u043e\u043f-10 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'Top 10 series today'), 'trending/tv/day', { rank: true, tv: true });
            else lazyRow(scroll, L('\u0422\u043e\u043f-10 \u0444\u0438\u043b\u044c\u043c\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'Top 10 films today'), 'trending/movie/day', { rank: true });
        }
        function mine() { if (my.length) scroll.appendChild(makeRow(L('\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list'), my.slice(0, 20))); }
        if (big) {
            // Netflix's own order (Tony's video, 0-40 s): Top 10 series, Continue watching, Coming soon, (UltraHD 4K: no such
            // data), Top 10 films, the category buttons, Only on Netflix, (Games: none in Lampa), My list
            top(true); cont(); coming(); top(false);
            catChips(scroll, 'all');
            lazyRow(scroll, L('\u0422\u043e\u043b\u044c\u043a\u043e \u043d\u0430 Netflix', 'Only on Netflix'), 'discover/tv?sort_by=popularity.desc&with_networks=213', { tv: true, cat: true, pager: catPager({ k: 't', p: 'discover/tv?sort_by=popularity.desc&with_networks=213' }) });
            mine();
        } else {
            cont(); coming(); top(false);
        }
        lazyRow(scroll, L('\u041d\u043e\u0432\u0438\u043d\u043a\u0438', 'New on Lampa'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-45) + '&primary_release_date.lte=' + isoDay(0) + '&vote_count.gte=20');
        if (!big) top(true);
        lazyRow(scroll, L('\u0412 \u0442\u0440\u0435\u043d\u0434\u0435', 'Trending now'), 'trending/all/week');
        if (on('ln_best_month')) lazyRow(scroll, L('\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', 'Best of the month'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=40&primary_release_date.gte=' + isoDay(-30) + '&primary_release_date.lte=' + isoDay(0));
        lazyRow(scroll, L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Popular series'), 'tv/popular', { tv: true });
        if (on('ln_moods')) MOODS.forEach(function (m) { lazyRow(scroll, L(m.ru, m.en), 'discover/movie?sort_by=popularity.desc&' + m.q); });
        if (!big) mine();
        lazyRow(scroll, L('\u0421\u0435\u0440\u0438\u0430\u043b\u044b, \u043f\u043e\u043b\u0443\u0447\u0438\u0432\u0448\u0438\u0435 \u043f\u0440\u0438\u0437\u043d\u0430\u043d\u0438\u0435 \u043a\u0440\u0438\u0442\u0438\u043a\u043e\u0432', 'Critically acclaimed series'), 'discover/tv?sort_by=vote_average.desc&vote_count.gte=1500', { tv: true });
        catFeed(scroll, 'home');
        // the other tabs' big pictures, once Home is up and its own trailer has started
        clearTimeout(NAPP.tabPrep);
        NAPP.tabPrep = setTimeout(function () { heroPrepare('movie/popular'); heroPrepare('tv/popular', true); tabRowsPrepare('movies'); tabRowsPrepare('series'); }, 9000);
    };

    // The first rows a tab shows under its big picture, ready too: measured on the Chromecast (14 Dec), on the first
    // opening of Series / Films after a start 7 of 14 and 4 of 14 pictures on screen came late (later visits 2 of 26).
    // Their lists are asked now (kept in tmdb's memory) and their first pictures loaded (the web view keeps them).
    function tabRowsPrepare(kind) {
        var tv = kind === 'series', want = [['discover/' + (tv ? 'tv' : 'movie') + '?sort_by=popularity.desc', 8], ['trending/' + (tv ? 'tv' : 'movie') + '/day', 5]];
        want.forEach(function (w) {
            tmdb(w[0], function (j) {
                ((j && j.results) || []).filter(function (r) { return r && r.id && r.backdrop_path; }).slice(0, w[1]).forEach(function (r) {
                    [backdrop(r, 'w300'), poster(r)].forEach(function (u) { if (u && !PIC.mem[u]) PIC.get(u, function (x) { var im = new Image(); im.onload = function () { PIC_OK[x] = 1; }; im.src = x; }); });
                });
            });
        });
    }

    function genreScreen(kind) {
        var tv = kind === 'series';
        var scroll = pageScroll();
        var base = tv ? 'discover/tv?' : 'discover/movie?';
        heroFrom(scroll, (tv ? 'tv' : 'movie') + '/popular', tv);
        lazyRow(scroll, tv ? L('\u041b\u044e\u0431\u0438\u043c\u044b\u0435 \u0438 \u043f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Popular series') : L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u044b\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'Popular films'), base + 'sort_by=popularity.desc', { tv: tv });
        lazyRow(scroll, tv ? L('\u0422\u043e\u043f-10 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'Top 10 series today') : L('\u0422\u043e\u043f-10 \u0444\u0438\u043b\u044c\u043c\u043e\u0432 \u0441\u0435\u0433\u043e\u0434\u043d\u044f', 'Top 10 films today'), 'trending/' + (tv ? 'tv' : 'movie') + '/day', { rank: true, tv: tv });
        // category buttons of this kind only (films / series), under Top 10 as on Home
        if (catOn()) catChips(scroll, tv ? 't' : 'm');
        lazyRow(scroll, L('\u041d\u043e\u0432\u0438\u043d\u043a\u0438', 'New releases'), base + (tv ? 'sort_by=popularity.desc&first_air_date.gte=' + isoDay(-90) + '&first_air_date.lte=' : 'sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-60) + '&primary_release_date.lte=') + isoDay(0) + '&vote_count.gte=10', { tv: tv });
        lazyRow(scroll, L('\u0421 \u0432\u044b\u0441\u043e\u043a\u0438\u043c \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u043e\u043c', 'Highest rated'), base + 'sort_by=vote_average.desc&vote_count.gte=800', { tv: tv });
        var picks = tv ? [80, 18, 10765, 35, 9648, 99, 10759, 16] : [28, 53, 35, 878, 27, 18, 10749, 16, 12, 14];
        picks.forEach(function (g) {
            var nm = GENRE_NAMES[g];
            if (!nm) return;
            lazyRow(scroll, L(nm[0], nm[1]), base + 'sort_by=popularity.desc&vote_count.gte=100&with_genres=' + g, { tv: tv });
        });
        catFeed(scroll, kind);
    }

    SCREENS.movies = function () { genreScreen('movies'); };
    SCREENS.cat = function () { catScreen(); };
    SCREENS.series = function () { genreScreen('series'); };

    SCREENS.mylist = function () {
        var scroll = pageScroll('n-rows--page');
        var book = listCards('book');
        var hist = listCards('history');
        if (!book.length && !hist.length) {
            var e = document.createElement('div');
            e.className = 'n-empty';
            e.textContent = L('\u0417\u0434\u0435\u0441\u044c \u043f\u043e\u043a\u0430 \u043f\u0443\u0441\u0442\u043e. \u0414\u043e\u0431\u0430\u0432\u043b\u044f\u0439\u0442\u0435 \u0444\u0438\u043b\u044c\u043c\u044b \u043a\u043d\u043e\u043f\u043a\u043e\u0439 \u00ab\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a\u00bb.', 'Nothing here yet. Add titles with the My list button.');
            scroll.appendChild(e);
            return;
        }
        if (book.length) scroll.appendChild(makeRow(L('\u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'My list'), book));
        var films = book.filter(function (d) { return !isTv(d); }), shows = book.filter(isTv);
        if (films.length && shows.length) {
            scroll.appendChild(makeRow(L('\u0424\u0438\u043b\u044c\u043c\u044b', 'Films'), films));
            scroll.appendChild(makeRow(L('\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series'), shows));
        }
        if (hist.length) scroll.appendChild(makeRow(L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440', 'Continue watching'), hist.slice(0, 30)));
    };


    /* \u2500\u2500 Lampa N's own settings screen \u2500\u2500 */

    var SET_GROUPS = [
        ['look', '\u042f\u0437\u044b\u043a \u0438 \u0432\u0438\u0434', 'Language & look', '\u042f\u0437\u044b\u043a \u0438 \u043a\u0430\u043a \u0432\u044b\u0433\u043b\u044f\u0434\u0438\u0442 Lampa N \u0438 \u043e\u0431\u044b\u0447\u043d\u0430\u044f Lampa.', 'The language, and how Lampa N and classic Lampa look.',
            ['ln_lang', 'ln_ntheme', 'ln_accent', 'ln_logo', 'ln_rating_colors', 'ln_top_badge', 'ln_list_badge', 'ln_new_badge']],
        ['size', '\u041f\u0440\u043e\u043f\u043e\u0440\u0446\u0438\u0438 \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430', 'Interface proportions', '\u0420\u0430\u0437\u043c\u0435\u0440\u044b \u043c\u0435\u043d\u044e, \u043f\u043b\u0438\u0442\u043e\u043a \u0438 \u0442\u0435\u043a\u0441\u0442\u0430. \u041c\u0435\u043d\u044f\u044e\u0442\u0441\u044f \u0441\u0440\u0430\u0437\u0443; \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a\u0438 \u0438 \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u043e\u0441\u0442\u0430\u044e\u0442\u0441\u044f \u043f\u0440\u0435\u0436\u043d\u0438\u043c\u0438.', 'Sizes of the menu, tiles and text. Changes at once; sources and playback stay the same.', ['ln_prop']],
        ['trailers', '\u0422\u0440\u0435\u0439\u043b\u0435\u0440\u044b', 'Trailers', '\u041a\u0430\u043a \u0438\u0433\u0440\u0430\u044e\u0442 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439, \u0432 \u043f\u043b\u0438\u0442\u043a\u0430\u0445 \u0438 \u0432 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435.', 'How trailers play on the home screen, on tiles and on the details screen.',
            ['ln_bg_trailer', 'ln_expand_trailer', 'ln_tr_next', 'ln_tr_sound', 'ln_trailer_lang', 'ln_dd', 'ln_yt_search']],
        ['home', '\u0413\u043b\u0430\u0432\u043d\u0430\u044f', 'Home rows', '\u0427\u0442\u043e \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0442\u044c \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439.', 'What the home screen shows.',
            ['ln_app', 'ln_cat', 'ln_top10', 'ln_best_month', 'ln_moods', 'ln_saver']],
        ['details', '\u041a\u0430\u0440\u0442\u043e\u0447\u043a\u0430', 'Details screen', '\u0427\u0442\u043e \u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0442\u044c \u0432 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435 \u0444\u0438\u043b\u044c\u043c\u0430 \u0438\u043b\u0438 \u0441\u0435\u0440\u0438\u0430\u043b\u0430.', 'What the details screen shows.',
            ['ln_kp', 'ln_ends_at', 'ln_new_episode']],
        ['watch', '\u041f\u0440\u043e\u0441\u043c\u043e\u0442\u0440', 'Watching', '\u041a\u0443\u0434\u0430 \u0432\u0435\u0434\u0451\u0442 \u043a\u043d\u043e\u043f\u043a\u0430 \u00ab\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c\u00bb \u0438 \u0441\u0435\u0440\u0438\u044f \u0432 \u0441\u043f\u0438\u0441\u043a\u0435 \u044d\u043f\u0438\u0437\u043e\u0434\u043e\u0432.', 'Where Play and an episode in the episode list take you.',
            ['ln_play_src', 'ln_audio', 'ln_first', 'ln_second', 'ln_third', 'ln_size', 'ln_hdr', 'ln_player', 'ln_nv_app', 'ln_dev']],
        ['remote', '\u041a\u043d\u043e\u043f\u043a\u0438 \u043f\u0443\u043b\u044c\u0442\u0430', 'Remote buttons', '\u0426\u0432\u0435\u0442\u043d\u044b\u0435 \u043a\u043d\u043e\u043f\u043a\u0438 \u043f\u0443\u043b\u044c\u0442\u0430.', 'The coloured remote buttons.',
            ['ln_color_keys']],
        ['about', '\u041e Lampa N', 'About', '', '', []]
    ];

    function setValue(p) {
        if (p.type === 'button') { var ver = Lampa.Storage.get('ln_nv_ver', ''); return { text: ver ? '1.' + ver + ' \u00b7 ' + L('\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c', 'Update') : L('\u0423\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u044c', 'Install'), cls: '' }; }
        var v = p.get ? p.get() : Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') { var on = v === true || v === 'true'; return { text: on ? L('\u0412\u043a\u043b', 'On') : L('\u0412\u044b\u043a\u043b', 'Off'), cls: on ? 'is-on' : 'is-off' }; }
        var vals = p.values || {};
        if (v == null || !Object.prototype.hasOwnProperty.call(vals, v)) v = p.def;
        return { text: vals[v] != null ? vals[v] : String(v), cls: '' };
    }

    function setNext(p) {
        if (p.type === 'button') { try { p.onChange(); } catch (e) {} return; }
        var v = p.get ? p.get() : Lampa.Storage.get(p.name, p.def);
        if (p.type === 'trigger') v = !(v === true || v === 'true');
        else {
            var keys = Object.keys(p.values || {});
            var i = keys.indexOf(String(v));
            if (i < 0) i = keys.indexOf(String(p.def));
            v = keys[(i + 1) % keys.length];
        }
        if (p.set) return p.set(v);
        Lampa.Storage.set(p.name, v);
        try { if (p.onChange) p.onChange(v); } catch (e) {}
    }

    SCREENS.settings = function () {
        NAPP.view.className = 'n-view n-setv';
        var wrap = document.createElement('div');
        wrap.className = 'n-set';
        wrap.innerHTML = '<aside class="n-sec n-set__side"><h1>' + esc(L('\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438', 'Settings')) + '</h1><div class="n-set__groups"></div>' +
            '<div class="n-set__ver">Lampa N ' + esc(VERSION) + '</div></aside>' +
            '<section class="n-set__main"><h2></h2><p></p><div class="n-rows n-set__rows"><div class="n-scroll" data-mode="fit"></div></div></section>';
        NAPP.view.appendChild(wrap);
        var groupsBox = wrap.querySelector('.n-set__groups');
        var head = wrap.querySelector('.n-set__main h2'), sub = wrap.querySelector('.n-set__main p');
        var list = wrap.querySelector('.n-set__rows .n-scroll');

        function show(g) {
            head.textContent = L(g[1], g[2]);
            sub.textContent = L(g[3], g[4]);
            list.innerHTML = '';
            list.style.transform = '';
            if (g[0] === 'about') {
                var about = document.createElement('section');
                about.className = 'n-sec n-set__about';
                about.innerHTML = '<div class="n-set__big">Lampa N ' + esc(VERSION) + '</div><p>' + esc(L('Netflix-\u043e\u0444\u043e\u0440\u043c\u043b\u0435\u043d\u0438\u0435 \u0434\u043b\u044f Lampa. \u0424\u0438\u043b\u044c\u043c\u044b \u0441\u043c\u043e\u0442\u0440\u044f\u0442\u0441\u044f \u0447\u0435\u0440\u0435\u0437 MODS\'s \u0438 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a\u0438 Lampa.', 'A Netflix-style look for Lampa. Films play through MODS\'s and Lampa\'s own sources.')) + '</p>' +
                    '<p class="n-set__tm">' + esc(L('\u0417\u0430\u043f\u0443\u0441\u043a', 'Start-up')) + ': ' + [['loader', 'loader'], ['code', 'Lampa N'], ['ready', L('Lampa \u0433\u043e\u0442\u043e\u0432\u0430', 'Lampa ready')], ['prefetch', L('\u0433\u0435\u0440\u043e\u0439', 'hero data')], ['app', 'app'], ['home', L('\u0433\u043b\u0430\u0432\u043d\u0430\u044f', 'home')], ['pv', L('\u043f\u043b\u0435\u0435\u0440', 'player')], ['pvready', L('\u043f\u043b\u0435\u0435\u0440 \u0433\u043e\u0442\u043e\u0432', 'player ready')]].map(function (x) {
                        return esc(x[1]) + ' ' + (LNT[x[0]] ? (LNT[x[0]] / 1000).toFixed(1) + ' s' : '\u2013');
                    }).join(' \u00b7 ') + '</p>' +
                    (LNT.tr && LNT.tr.length ? '<p class="n-set__tm">' + esc(L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440\u044b (\u043f\u043e\u0438\u0441\u043a / \u0437\u0430\u043f\u0440\u043e\u0441 / \u0432\u0438\u0434\u0435\u043e / \u043f\u043e\u043a\u0430\u0437)', 'Trailers (found / asked / video / shown)')) + ': ' + LNT.tr.map(function (x) {
                        return esc(x.w) + ' ' + (x.look / 1000).toFixed(1) + '/' + ((x.sent || 0) / 1000).toFixed(1) + '/' + (x.play / 1000).toFixed(1) + '/' + (x.shown / 1000).toFixed(1) + ' s' + (x.q ? ' ' + esc(String(x.q).replace('hd', '').replace('large', '480').replace('medium', '360')) : '');
                    }).join(' \u00b7 ') + '</p>' : '') +
                    (LNT.play ? '<p class="n-set__tm">' + esc(L('\u041f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0439 \u0444\u0438\u043b\u044c\u043c', 'Last film')) + ': ' + esc([LNT.play.src, LNT.play.how, LNT.play.fmt, LNT.play.ms ? (LNT.play.ms / 1000).toFixed(1) + ' s' : '', (LNT.play.t || []).join(' / '), (LNT.play.srcs || []).join(' \u2192 '), LNT.play.fa ? L('\u043f\u043e\u0442\u0435\u0440\u044f\u043d\u043e \u043a\u0430\u0434\u0440\u043e\u0432 ', 'pictures lost ') + (100 * LNT.play.fd / LNT.play.fa).toFixed(1) + '% / ' + LNT.play.fa : '', LNT.play.err].filter(Boolean).join(' \u00b7 ')) + '</p>' : '') +
                    '<p class="n-set__tm">' + esc(L('\u041a\u0430\u0440\u0442\u0438\u043d\u043a\u0438 \u043d\u0430 \u0422\u0412', 'Pictures kept on the TV')) + ': ' + esc(PIC.info()) + '</p>' +
                    (bool(field('ln_dev')) ? '<p class="n-set__tm">' + esc(L('\u0420\u0430\u0441\u043f\u0430\u043a\u043e\u0432\u043a\u0430 \u043a\u0430\u0440\u0442\u0438\u043d\u043a\u0438', 'Picture unpacking')) + ': ' + (SPEED.ms ? SPEED.ms + ' ms (' + SPEED.n + ') \u00b7 ' + (slowTv() ? L('\u043c\u0435\u0434\u043b\u0435\u043d\u043d\u044b\u0439 \u0422\u0412: \u043f\u043e\u0434\u0433\u043e\u0442\u043e\u0432\u043a\u0430 \u0442\u043e\u043b\u044c\u043a\u043e \u043f\u043b\u0438\u0442\u043a\u0438 \u0441\u043f\u0440\u0430\u0432\u0430', 'slow TV: only the tile on the right is prepared') : L('\u0431\u044b\u0441\u0442\u0440\u044b\u0439 \u0422\u0412', 'fast TV')) : L('\u043c\u0435\u0440\u044f\u0435\u0442\u0441\u044f', 'measuring') + ' ' + SPEED.dec.length + '/12') + '</p>' : '');
                var all = $('<div class="n-btn n-f">' + esc(L('\u0412\u0441\u0435 \u043d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438 Lampa', 'All Lampa settings')) + '</div>');
                all.on('n:enter', function () { try { Lampa.Controller.toggle('settings'); } catch (e) {} });
                var cl = $('<div class="n-btn n-f">' + esc(L('\u041a\u043b\u0430\u0441\u0441\u0438\u0447\u0435\u0441\u043a\u0430\u044f Lampa', 'Classic Lampa')) + '</div>');
                cl.on('n:enter', leaveApp);
                var btns = document.createElement('div');
                btns.className = 'n-set__btns';
                btns.appendChild(all[0]); btns.appendChild(cl[0]);
                // Dev mode: the loader tries a test copy from the developer's Mac first, for 24 hours at most
                if (bool(field('ln_dev'))) {
                    var testOn = function () { try { var t = JSON.parse(localStorage.getItem('ln_test_src') || 'null'); return !!(t && t.until > Date.now()); } catch (e) { return false; } };
                    var tb = $('<div class="n-btn n-f"></div>');
                    var tbPaint = function () { tb.text(L('\u0422\u0435\u0441\u0442\u043e\u0432\u0430\u044f \u043a\u043e\u043f\u0438\u044f \u0441 Mac: ', 'Test copy from the Mac: ') + (testOn() ? L('\u0432\u043a\u043b.', 'on') : L('\u0432\u044b\u043a\u043b.', 'off')) + (window.lampa_n_test ? L(' (\u0438\u0434\u0451\u0442)', ' (running)') : '')); };
                    tb.on('n:enter', function () {
                        try { if (testOn()) localStorage.removeItem('ln_test_src'); else localStorage.setItem('ln_test_src', JSON.stringify({ url: 'http://192.168.1.12:18765/lampa-n.js', until: Date.now() + 24 * 3600000 })); } catch (e) {}
                        tbPaint();
                    });
                    tbPaint();
                    btns.appendChild(tb[0]);
                }
                about.appendChild(btns);
                list.appendChild(about);
                return;
            }
            if (g[0] === 'size') {
                var box = document.createElement('section');
                box.className = 'n-sec n-prop';
                [['original', 'LampaN Original', L('\u041d\u0430\u0448\u0430 \u0441\u043e\u0431\u0441\u0442\u0432\u0435\u043d\u043d\u0430\u044f \u0440\u0430\u0441\u043a\u043b\u0430\u0434\u043a\u0430 \u0438 \u0440\u0430\u0437\u043c\u0435\u0440\u044b Lampa.', 'Our current custom Lampa layout and sizing.')],
                    ['netflix', 'Netflix Reference', L('\u041f\u0440\u043e\u043f\u043e\u0440\u0446\u0438\u0438 \u043d\u0430\u0441\u0442\u043e\u044f\u0449\u0435\u0433\u043e \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u044f Netflix \u0434\u043b\u044f \u0442\u0435\u043b\u0435\u0432\u0438\u0437\u043e\u0440\u0430.', 'Interface proportions based on the actual Netflix TV application.')]].forEach(function (o) {
                    var c = document.createElement('div');
                    c.className = 'n-prop__c n-f' + (propName() === o[0] ? ' is-on' : '');
                    c.innerHTML = '<div class="n-prop__s n-p-' + o[0] + '"><i class="p-nav"></i><i class="p-t"></i><div class="n-prop__r"><i></i><i></i><i></i><i></i><i></i><i></i></div><i class="p-d"></i><i class="p-d"></i></div><b>' + o[1] + ICONS.check + '</b><span>' + esc(o[2]) + '</span>';
                    $(c).on('n:enter', function () {
                        Lampa.Storage.set('ln_prop', o[0]);
                        applyProp();
                        $(box).find('.n-prop__c').removeClass('is-on');
                        c.classList.add('is-on');
                    });
                    box.appendChild(c);
                });
                list.appendChild(box);
                return;
            }
            g[5].forEach(function (name) {
                var p = LN_PARAMS[name];
                if (!p) return;
                var row = document.createElement('section');
                row.className = 'n-sec n-set__row n-f';
                function paint() {
                    var v = setValue(p);
                    row.innerHTML = '<div class="n-set__txt"><b>' + esc(t(p.label)) + '</b>' + (p.descr ? '<span>' + esc(t(p.descr)) + '</span>' : '') + '</div><em class="' + v.cls + '">' + esc(v.text) + '</em>';
                }
                paint();
                $(row).on('n:enter', function () { setNext(p); paint(); });
                list.appendChild(row);
            });
        }

        SET_GROUPS.forEach(function (g, i) {
            var it = $('<div class="n-set__group n-f">' + esc(L(g[1], g[2])) + '</div>');
            it.on('n:focus', function () {
                $(groupsBox).find('.n-set__group').removeClass('is-on');
                it[0].classList.add('is-on');
                show(g);
            });
            it.on('n:enter', function () { var first = list.querySelector('.n-f'); if (first) setFocus(first); });
            groupsBox.appendChild(it[0]);
            if (i === 0) { it[0].classList.add('is-on'); show(g); }
        });
        // made again after a new language: the focus goes back to the Language row
        if (NAPP.langBack) { NAPP.langBack = false; var lr = list.querySelector('.n-f'); if (lr) { NAPP.wantFocus = false; setFocus(lr); } }
    };

    /* \u2500\u2500 catalogue: many more rows, rows that never end to the right, pages that never end downwards \u2500\u2500
       Every title comes from TMDB as it is; a row TMDB leaves empty is not shown. See dev/PLAN-catalogue.md. */

    var CAT = {
        region: 'IE',
        near: 12,     // the next page is asked for this many titles before the end of a row
        ahead: 12,    // rows kept ready below the focus; more are added when fewer are left (fast presses down outrun the network)
        batch: 6,     // rows added at a time
        band: 6,      // rows further than this from the focus give their pictures back
        keepL: 20, keepR: 30,   // the focused row keeps this many tiles before / after the focus drawn
        restL: 3, restR: 12     // the other rows near the focus keep this many
    };

    var CAT_SVC = [[8, 'Netflix'], [119, 'Prime Video'], [350, 'Apple TV+'], [337, 'Disney+'], [531, 'Paramount+']];
    var CAT_ANY = '8|119|350|337|531';
    var CAT_DECADES = [2020, 2010, 2000, 1990, 1980];

    function catProv(ids) { return 'with_watch_providers=' + ids + '&watch_region=' + CAT.region + '&with_watch_monetization_types=flatrate'; }
    function catYears(y, tv) { var f = tv ? 'first_air_date' : 'primary_release_date'; return f + '.gte=' + y + '-01-01&' + f + '.lte=' + (y + 9) + '-12-31'; }
    function catDisc(tv, q) { return 'discover/' + (tv ? 'tv' : 'movie') + '?' + q; }

    // a row: { ru, en, k: 'm' films | 't' series | 'mix' both (q is the discover query for both) | 'rec', p: list }
    function R(ru, en, k, p) { return { ru: ru, en: en, k: k, p: p }; }
    function svc(i, k) {
        var s = CAT_SVC[i], q = catProv(s[0]) + '&sort_by=popularity.desc';
        if (k === 'mix') return R('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435 \u043d\u0430 ' + s[1], 'Popular on ' + s[1], 'mix', q);
        return k === 't' ? R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b ' + s[1], s[1] + ' series', 't', catDisc(true, q)) : R('\u0424\u0438\u043b\u044c\u043c\u044b ' + s[1], s[1] + ' films', 'm', catDisc(false, q));
    }
    function gen(g, tv, ru, en, extra) {
        var nm = GENRE_NAMES[g];
        if (!nm && !ru) return null;
        return R(ru || nm[0], en || nm[1], tv ? 't' : 'm', catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 50 : 100) + '&with_genres=' + g + (extra || '')));
    }
    function kw(id, ru, en) { return R(ru, en, 'm', catDisc(false, 'sort_by=popularity.desc&vote_count.gte=50&with_keywords=' + id)); }
    function studio(id, name) { return R(name, name, 'm', catDisc(false, 'sort_by=popularity.desc&with_companies=' + id)); }
    function net(id, ru, en) { return R(ru, en, 't', catDisc(true, 'sort_by=popularity.desc&with_networks=' + id)); }
    function lang(l, tv, ru, en, extra) { return R(ru, en, tv ? 't' : 'm', catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 20 : 50) + '&with_original_language=' + l + (extra || ''))); }
    function decade(y, tv) {
        var s = (y % 100 < 10 ? '0' : '') + (y % 100);
        return R((tv ? '\u0421\u0435\u0440\u0438\u0430\u043b\u044b ' : '\u0424\u0438\u043b\u044c\u043c\u044b ') + (y >= 2000 ? y : s) + '-\u0445', (tv ? 'Series of the ' : 'Films of the ') + (y >= 2000 ? y : s) + 's', tv ? 't' : 'm',
            catDisc(tv, 'sort_by=popularity.desc&vote_count.gte=' + (tv ? 100 : 300) + '&' + catYears(y, tv)));
    }
    function fresh(tv) {
        var f = tv ? 'first_air_date' : 'primary_release_date';
        return R('\u041d\u043e\u0432\u043e\u0435 \u043d\u0430 \u0441\u0435\u0440\u0432\u0438\u0441\u0430\u0445', 'New on streaming', tv ? 't' : 'm', catDisc(tv, catProv(CAT_ANY) + '&sort_by=' + f + '.desc&' + f + '.lte=' + isoDay(0) + '&vote_count.gte=' + (tv ? 10 : 20)));
    }
    function blockbusters() { return R('\u0411\u043b\u043e\u043a\u0431\u0430\u0441\u0442\u0435\u0440\u044b', 'Blockbusters', 'm', catDisc(false, 'sort_by=revenue.desc&primary_release_date.gte=' + (new Date().getFullYear() - 6) + '-01-01')); }
    function best(tv) { return R(tv ? '\u041b\u0443\u0447\u0448\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b \u0432\u0441\u0435\u0445 \u0432\u0440\u0435\u043c\u0451\u043d' : '\u041b\u0443\u0447\u0448\u0438\u0435 \u0444\u0438\u043b\u044c\u043c\u044b \u0432\u0441\u0435\u0445 \u0432\u0440\u0435\u043c\u0451\u043d', tv ? 'Best series of all time' : 'Best films of all time', tv ? 't' : 'm', catDisc(tv, 'sort_by=vote_average.desc&vote_count.gte=' + (tv ? 1500 : 3000))); }

    // the lists for each page (today's rows stay first; these come after them)
    function catList(screen) {
        var out = [];
        function add() { for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]); }
        if (screen === 'home') {
            add(svc(0, 'mix'),
                R('\u0424\u0438\u043b\u044c\u043c\u044b \u043d\u0435\u0434\u0435\u043b\u0438', 'Films of the week', 'm', 'trending/movie/week'),
                { k: 'rec', at: 0 },
                svc(1, 'mix'), R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b \u043d\u0435\u0434\u0435\u043b\u0438', 'Series of the week', 't', 'trending/tv/week'),
                svc(2, 'mix'), R('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435 \u043d\u0430 \u0432\u0441\u0435\u0445 \u0441\u0435\u0440\u0432\u0438\u0441\u0430\u0445', 'Popular across all services', 'mix', catProv(CAT_ANY) + '&sort_by=popularity.desc'),
                lang('ru', false, '\u0420\u043e\u0441\u0441\u0438\u0439\u0441\u043a\u0438\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'Russian films'), gen(28, false), svc(3, 'mix'), fresh(false), gen(35, false),
                { k: 'rec', at: 1 },
                net(49, '\u0421\u0435\u0440\u0438\u0430\u043b\u044b HBO', 'HBO series'), gen(53, false), blockbusters(), lang('ru', true, '\u0420\u043e\u0441\u0441\u0438\u0439\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Russian series'),
                gen(27, false), gen(878, false), kw(9672, '\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u043e \u043d\u0430 \u0440\u0435\u0430\u043b\u044c\u043d\u044b\u0445 \u0441\u043e\u0431\u044b\u0442\u0438\u044f\u0445', 'Based on a true story'),
                lang('ko', true, '\u041a\u043e\u0440\u0435\u0439\u0441\u043a\u0438\u0435 \u0434\u043e\u0440\u0430\u043c\u044b', 'Korean dramas', '&with_genres=18'), gen(16, true, '\u0410\u043d\u0438\u043c\u0435', 'Anime', '&with_original_language=ja'),
                gen(80, true, '\u041a\u0440\u0438\u043c\u0438\u043d\u0430\u043b\u044c\u043d\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Crime series'), svc(4, 'mix'), gen(99, false, '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u044b\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'Documentaries'),
                gen(10751, false, '\u0421\u0435\u043c\u0435\u0439\u043d\u043e\u0435 \u043a\u0438\u043d\u043e', 'Family films'), gen(16, false), R('\u041c\u0438\u043d\u0438-\u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Limited series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=100&with_type=2')),
                gen(10749, false), kw(9715, '\u0421\u0443\u043f\u0435\u0440\u0433\u0435\u0440\u043e\u0438', 'Superheroes'), kw(10051, '\u041e\u0433\u0440\u0430\u0431\u043b\u0435\u043d\u0438\u044f', 'Heists'), kw(4379, '\u041f\u0443\u0442\u0435\u0448\u0435\u0441\u0442\u0432\u0438\u044f \u0432\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438', 'Time travel'),
                kw(207317, '\u041d\u043e\u0432\u043e\u0433\u043e\u0434\u043d\u0435\u0435 \u0438 \u0440\u043e\u0436\u0434\u0435\u0441\u0442\u0432\u0435\u043d\u0441\u043a\u043e\u0435', 'Christmas films'), R('\u0411\u0440\u0438\u0442\u0430\u043d\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'British series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&with_origin_country=GB')),
                studio(420, 'Marvel Studios'), studio(3, 'Pixar'), best(false), best(true), decade(1990, false), decade(1980, false), decade(2000, false));
        } else if (screen === 'movies') {
            add(R('\u0424\u0438\u043b\u044c\u043c\u044b \u043d\u0435\u0434\u0435\u043b\u0438', 'Films of the week', 'm', 'trending/movie/week'), svc(0, 'm'), svc(1, 'm'), fresh(false), blockbusters(),
                lang('ru', false, '\u0420\u043e\u0441\u0441\u0438\u0439\u0441\u043a\u0438\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'Russian films'), svc(2, 'm'), kw(9672, '\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u043e \u043d\u0430 \u0440\u0435\u0430\u043b\u044c\u043d\u044b\u0445 \u0441\u043e\u0431\u044b\u0442\u0438\u044f\u0445', 'Based on a true story'), svc(3, 'm'),
                gen(80, false), gen(9648, false), kw(9715, '\u0421\u0443\u043f\u0435\u0440\u0433\u0435\u0440\u043e\u0438', 'Superheroes'), svc(4, 'm'), gen(10751, false, '\u0421\u0435\u043c\u0435\u0439\u043d\u043e\u0435 \u043a\u0438\u043d\u043e', 'Family films'),
                kw(10051, '\u041e\u0433\u0440\u0430\u0431\u043b\u0435\u043d\u0438\u044f', 'Heists'), gen(99, false, '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u044b\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'Documentaries'), gen(10752, false), gen(36, false),
                kw(4379, '\u041f\u0443\u0442\u0435\u0448\u0435\u0441\u0442\u0432\u0438\u044f \u0432\u043e \u0432\u0440\u0435\u043c\u0435\u043d\u0438', 'Time travel'), kw(207317, '\u041d\u043e\u0432\u043e\u0433\u043e\u0434\u043d\u0435\u0435 \u0438 \u0440\u043e\u0436\u0434\u0435\u0441\u0442\u0432\u0435\u043d\u0441\u043a\u043e\u0435', 'Christmas films'),
                studio(420, 'Marvel Studios'), studio(3, 'Pixar'), studio(10342, 'Studio Ghibli'), studio(41077, 'A24'), best(false),
                lang('fr', false, '\u0424\u0440\u0430\u043d\u0446\u0443\u0437\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'French films'), lang('ko', false, '\u041a\u043e\u0440\u0435\u0439\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'Korean films'), lang('es', false, '\u0418\u0441\u043f\u0430\u043d\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'Spanish films'),
                lang('ja', false, '\u042f\u043f\u043e\u043d\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'Japanese films'), lang('hi', false, '\u0418\u043d\u0434\u0438\u0439\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'Indian films'),
                R('\u0418\u0440\u043b\u0430\u043d\u0434\u0441\u043a\u043e\u0435 \u043a\u0438\u043d\u043e', 'Irish films', 'm', catDisc(false, 'sort_by=popularity.desc&vote_count.gte=20&with_origin_country=IE')),
                gen(37, false), gen(10402, false), decade(2010, false), decade(2000, false), decade(1990, false), decade(1980, false));
        } else {
            add(R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b \u043d\u0435\u0434\u0435\u043b\u0438', 'Series of the week', 't', 'trending/tv/week'), net(213, '\u0422\u043e\u043b\u044c\u043a\u043e \u043d\u0430 Netflix', 'Only on Netflix'), svc(0, 't'), svc(1, 't'),
                net(2552, '\u0421\u0435\u0440\u0438\u0430\u043b\u044b Apple TV+', 'Apple TV+ originals'), net(49, '\u0421\u0435\u0440\u0438\u0430\u043b\u044b HBO', 'HBO series'), fresh(true), lang('ru', true, '\u0420\u043e\u0441\u0441\u0438\u0439\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Russian series'),
                svc(3, 't'), R('\u041c\u0438\u043d\u0438-\u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Limited series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=100&with_type=2')),
                lang('ko', true, '\u041a\u043e\u0440\u0435\u0439\u0441\u043a\u0438\u0435 \u0434\u043e\u0440\u0430\u043c\u044b', 'Korean dramas', '&with_genres=18'), gen(16, true, '\u0410\u043d\u0438\u043c\u0435', 'Anime', '&with_original_language=ja'),
                R('\u0411\u0440\u0438\u0442\u0430\u043d\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'British series', 't', catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&with_origin_country=GB')),
                svc(4, 't'), gen(10764, true, '\u0420\u0435\u0430\u043b\u0438\u0442\u0438-\u0448\u043e\u0443', 'Reality TV'), gen(10751, true, '\u0421\u0435\u043c\u0435\u0439\u043d\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Family series'), gen(10762, true, '\u0414\u0435\u0442\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Kids'),
                gen(10768, true), gen(37, true, '\u0412\u0435\u0441\u0442\u0435\u0440\u043d\u044b', 'Westerns'), best(true),
                lang('es', true, '\u0418\u0441\u043f\u0430\u043d\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Spanish series'), lang('tr', true, '\u0422\u0443\u0440\u0435\u0446\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Turkish series'), lang('ja', true, '\u042f\u043f\u043e\u043d\u0441\u043a\u0438\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'Japanese series'),
                decade(2010, true), decade(2000, true), decade(1990, true));
        }
        // after the list: every genre of every decade, so the page goes on as long as anyone scrolls
        var tv = screen === 'series', films = [28, 35, 53, 878, 27, 18, 10749, 12, 14, 80, 9648, 16, 10751], series = [80, 18, 35, 10765, 10759, 9648, 99, 16];
        CAT_DECADES.forEach(function (y) {
            var gs = screen === 'movies' ? films : tv ? series : films.slice(0, 7).concat(series.slice(0, 4));
            gs.forEach(function (g, i) {
                var isTvG = tv || (screen === 'home' && i >= 7), nm = GENRE_NAMES[g];
                if (!nm) return;
                var d = decade(y, isTvG);
                var when = d.ru.replace(/^(\u0424\u0438\u043b\u044c\u043c\u044b|\u0421\u0435\u0440\u0438\u0430\u043b\u044b) /, ''), whenEn = d.en.replace(/^(Films|Series) /, '');
                out.push(R(isTvG ? '\u0421\u0435\u0440\u0438\u0430\u043b\u044b: ' + nm[0].toLowerCase() + ' ' + when : nm[0] + ' ' + when, nm[1] + (isTvG ? ' series ' : ' ') + whenEn, isTvG ? 't' : 'm',
                    catDisc(isTvG, 'sort_by=popularity.desc&vote_count.gte=' + (isTvG ? 30 : 80) + '&with_genres=' + g + '&' + catYears(y, isTvG))));
            });
        });
        return out;
    }

    // how to ask TMDB for page N of a row
    function catPager(r) {
        function one(path, kind) {
            return function (page, cb) {
                tmdb(page > 1 ? path + (path.indexOf('?') >= 0 ? '&' : '?') + 'page=' + page : path, function (j) {
                    if (j && j.results && kind) j.results.forEach(function (x) { if (x && !x.media_type) x.media_type = kind; });
                    cb(j);
                });
            };
        }
        if (r.k !== 'mix') return one(r.p, r.k === 't' ? 'tv' : r.k === 'm' ? 'movie' : '');
        // films and series together, the most watched first, one page of each at a time
        var fm = one(catDisc(false, r.pm || r.p), 'movie'), fs = one(catDisc(true, r.pt || r.p), 'tv');
        return function (page, cb) {
            var a = null, b = null, left = 2;
            function done() {
                if (--left) return;
                if (!a && !b) return cb(null);
                var list = ((a && a.results) || []).concat((b && b.results) || []);
                list.sort(function (x, y) { return (y.popularity || 0) - (x.popularity || 0); });
                cb({ results: list, total_pages: Math.max((a && a.total_pages) || 0, (b && b.total_pages) || 0) });
            }
            fm(page, function (j) { a = j; done(); });
            fs(page, function (j) { b = j; done(); });
        };
    }

    function catKey(d) { return (isTv(d) ? 'tv' : 'movie') + d.id; }

    // the rows of a page, added a few at a time as the focus goes down
    function catOn() { return bool(field('ln_cat')); }

    function catFeed(scroll, screen) {
        if (!catOn()) return;
        scroll.n_feed = { list: catList(screen), at: 0, screen: screen };
        // the first new rows start loading once the page has settled (start-up stays as fast as before)
        setTimeout(function () { if (NAPP.view && NAPP.view.contains(scroll) && scroll.n_feed.at === 0) catAddRows(scroll, CAT.batch); }, 5000);
    }

    function catAddRows(scroll, n) {
        var f = scroll.n_feed;
        if (!f) return;
        var hist = listCards('history');
        while (n > 0 && f.at < f.list.length) {
            var r = f.list[f.at++];
            if (r.k === 'rec') {
                var d = hist[r.at];
                if (!d || !d.id) continue;
                var tv = isTv(d);
                lazyRow(scroll, L('\u041f\u043e\u0442\u043e\u043c\u0443 \u0447\u0442\u043e \u0432\u044b \u0441\u043c\u043e\u0442\u0440\u0435\u043b\u0438 \u00ab' + titleOf(d) + '\u00bb', 'Because you watched ' + titleOf(d)), (tv ? 'tv/' : 'movie/') + d.id + '/recommendations',
                    { tv: tv, cat: true, pager: catPager({ k: tv ? 't' : 'm', p: (tv ? 'tv/' : 'movie/') + d.id + '/recommendations' }) });
            } else lazyRow(scroll, L(r.ru, r.en), r.p, { tv: r.k === 't', cat: true, pager: catPager(r) });
            n--;
        }
    }

    // a catalogue row shows nothing new when most of its first titles open another row of this page
    function catSame(scroll, res) {
        var mine = res.slice(0, 10).map(catKey), rows = scroll.n_firsts || [];
        for (var i = 0; i < rows.length; i++) {
            var n = 0;
            for (var k = 0; k < mine.length; k++) if (rows[i][mine[k]]) n++;
            if (n >= 7) return true;
        }
        return false;
    }
    function catNote(scroll, res) {
        var m = {};
        res.slice(0, 10).forEach(function (d) { m[catKey(d)] = 1; });
        (scroll.n_firsts = scroll.n_firsts || []).push(m);
    }

    /* \u2500\u2500 a row's next page \u2500\u2500 */

    function catPut(row, list) {
        var c = row.n_cat, track = row.querySelector('.n-row__track');
        var add = list.filter(function (d) { var k = catKey(d); if (c.seen[k]) return false; c.seen[k] = 1; return true; });
        add.forEach(function (d) { track.appendChild(makeTile(d)); });
        if (row.n_pl) loadPosters(row);
        catWindow(row);
        return add.length;
    }

    function catMore(row) {
        var c = row.n_cat;
        if (!c || c.busy || c.end || (c.wait || 0) > Date.now()) return;
        // the rest of the page already here first
        if (c.rest && c.rest.length) { var r = c.rest; c.rest = null; catPut(row, r); return catNear(row); }
        if (c.page >= c.pages || c.page >= 500) { c.end = true; return; }
        c.busy = true;
        var pg = c.page + 1;
        c.fetch(pg, function (j) {
            c.busy = false;
            if (!NAPP.view || !NAPP.view.contains(row)) return;   // that page was left
            if (!j || !j.results) {
                // try again after 2, 5, then 15 s; and again whenever the focus comes near after that
                c.fails = (c.fails || 0) + 1;
                var ms = [2000, 5000, 15000][Math.min(c.fails, 3) - 1];
                c.wait = Date.now() + ms;
                setTimeout(function () { if (c.fails <= 3) catNear(row); }, ms + 50);
                return;
            }
            c.fails = 0;
            c.page = pg;
            if (j.total_pages) c.pages = Math.min(j.total_pages, 500);
            var n = catPut(row, c.clean(j));
            if (!n && c.page < c.pages) return catMore(row);   // a page of titles already shown: the next one
            catNear(row);
        });
    }

    function catIndex(row) {
        var track = row.querySelector('.n-row__track'), last = row.n_last;
        if (!track || !last) return 0;
        var items = track.children;
        for (var i = 0; i < items.length; i++) if (items[i] === last || items[i].contains(last)) return i;
        return 0;
    }

    function catNear(row) {
        if (!row.n_cat || !NAPP.focusEl || !row.contains(NAPP.focusEl)) return;
        var n = row.querySelector('.n-row__track').children.length;
        if (catIndex(row) >= n - CAT.near) catMore(row);
    }

    /* \u2500\u2500 memory: only the tiles near the focus are drawn; the others keep their place, empty \u2500\u2500 */

    function catDry(el) {
        if (el.n_dry || !el.n_data || el.classList.contains('is-f')) return;
        el.n_dry = 1;
        el.innerHTML = '';
    }
    function catWet(el, row) {
        if (!el.n_dry) return;
        el.n_dry = 0;
        el.innerHTML = tileHtml(el.n_data, el.n_opt);
        holdPics(el);
        applyWhere(el, el.n_data);
        row.n_wet = 1;
    }
    // keep the tiles from `a` before to `b` after the row's place drawn, the rest empty
    function catWindow(row, a, b) {
        if (row.classList.contains('n-row--rank')) return;
        var track = row.querySelector('.n-row__track');
        if (!track) return;
        var act = row.classList.contains('is-act');
        if (a == null) { a = act ? CAT.keepL : CAT.restL; b = act ? CAT.keepR : CAT.restR; }
        var items = track.children, at = catIndex(row);
        row.n_wet = 0;
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (!it.classList.contains('n-tile')) continue;
            if (a < 0 || i < at - a || i > at + b) catDry(it); else catWet(it, row);
        }
        if (row.n_wet && row.n_pl) loadPosters(row);
    }

    // tiles from `a` before to `b` after the row's place drawn; nothing is emptied here
    function catWetOnly(row, a, b) {
        if (row.classList.contains('n-row--rank')) return;
        var track = row.querySelector('.n-row__track');
        if (!track) return;
        var items = track.children, at = catIndex(row);
        row.n_wet = 0;
        for (var i = Math.max(0, at - a); i < items.length && i <= at + b; i++) if (items[i].classList.contains('n-tile')) catWet(items[i], row);
        if (row.n_wet && row.n_pl) loadPosters(row);
    }

    // called on every focus change, before the row opens. What can be seen is drawn at once: the focused row's
    // titles from 2 before to 10 after the focus. Work out of sight (the row's wider window, rows coming near, rows
    // far away giving their pictures back) runs a moment later, at most once every 0.25 s, so it never holds up the
    // move. It never waits for the remote to rest (3.04: on a fast Down the rows must be there before the focus):
    // rows come near 6 away, the focus moves at most ~3 rows in 0.25 s.
    function catFocus(e) {
        if (!catOn() || !NAPP.view || !e || !NAPP.view.contains(e)) return;
        var scroll = e.closest('.n-scroll');
        if (!scroll || scroll.closest('.n-dp') || scroll.closest('.n-eps')) return;
        var row = e.closest('.n-row'), sec = e.closest('.n-sec');
        if (row) {
            row.n_last = e;
            catWetOnly(row, 2, 10);
            catNear(row);
        }
        if (!NAPP.catT) NAPP.catT = setTimeout(function () { NAPP.catT = 0; catLater(); }, 250);
        if (sec === NAPP.catSec) return;
        NAPP.catSec = sec;
        var kids = scroll.children, at = -1, i;
        for (i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        // safety net: rows that can be on screen (the page may still be scrolling after a fast run of presses) are
        // drawn at once if that pass hasn't reached them yet
        for (i = Math.max(0, at - 4); at >= 0 && i < kids.length && i <= at + 4; i++) {
            var k = kids[i];
            if (k !== row && k.classList.contains('n-row') && k.n_far !== 0) { k.n_far = 0; catWindow(k); }
        }
        // the page goes on: more rows when few are left below
        if (scroll.n_feed && at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }

    // the work out of sight, for wherever the focus is now
    function catLater() {
        var e = NAPP.focusEl;
        if (!catOn() || !NAPP.view || !e || !NAPP.view.contains(e)) return;
        var scroll = e.closest('.n-scroll');
        if (!scroll || scroll.closest('.n-dp') || scroll.closest('.n-eps')) return;
        var row = e.closest('.n-row'), sec = e.closest('.n-sec');
        if (row) catWindow(row, CAT.keepL, CAT.keepR);
        // rows near the focus are drawn, those far away give their pictures back
        var kids = scroll.children, at = -1, i;
        for (i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        for (i = 0; i < kids.length; i++) {
            var k = kids[i];
            if (!k.classList.contains('n-row') || k === row) continue;
            var far = at >= 0 && Math.abs(i - at) > CAT.band;
            if (far && !k.n_far) { k.n_far = 1; catWindow(k, -1, -1); }
            else if (!far && (k.n_far || k.n_far === undefined)) { k.n_far = 0; catWindow(k); }
        }
    }

    // a row arrived or was dropped: the page may need more below the focus
    function catAfter(scroll) {
        if (!scroll.n_feed || !NAPP.focusEl || !scroll.contains(NAPP.focusEl)) return;
        var sec = NAPP.focusEl.closest('.n-sec'), kids = scroll.children, at = -1;
        for (var i = 0; i < kids.length; i++) if (kids[i] === sec) at = i;
        if (at >= 0 && kids.length - 1 - at < CAT.ahead) catAddRows(scroll, CAT.batch);
    }

    /* \u2500\u2500 categories: the button row under the hero on Home (Netflix: Holidays, Thrillers, Action\u2026) \u2500\u2500
       Each opens its own page: that category's films and series, as on Films / Series. m / t: the TMDB discover
       query for films / series (null: TMDB has nothing of that kind). */
    var CATS = [
        { ru: '\u041d\u043e\u0432\u043e\u0435 \u0438 \u043f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', en: 'New & popular', go: 'new' },
        { ru: '\u041f\u0440\u0430\u0437\u0434\u043d\u0438\u043a\u0438', en: 'Holidays', m: 'with_keywords=207317', t: 'with_keywords=207317' },
        { ru: '\u0422\u0440\u0438\u043b\u043b\u0435\u0440\u044b', en: 'Thrillers', m: 'with_genres=53', t: 'with_genres=9648' },
        { ru: '\u042d\u043a\u0448\u0435\u043d', en: 'Action', m: 'with_genres=28', t: 'with_genres=10759' },
        { ru: '\u041e \u043f\u0440\u0435\u0441\u0442\u0443\u043f\u043b\u0435\u043d\u0438\u044f\u0445', en: 'Crime', m: 'with_genres=80', t: 'with_genres=80' },
        { ru: '\u0414\u0440\u0430\u043c\u044b', en: 'Dramas', m: 'with_genres=18', t: 'with_genres=18' },
        { ru: '\u0424\u044d\u043d\u0442\u0435\u0437\u0438', en: 'Fantasy', m: 'with_genres=14', t: 'with_genres=10765' },
        { ru: '\u041d\u0430\u0443\u0447\u043d\u0430\u044f \u0444\u0430\u043d\u0442\u0430\u0441\u0442\u0438\u043a\u0430', en: 'Sci-fi', m: 'with_genres=878', t: 'with_genres=10765' },
        { ru: '\u0423\u0436\u0430\u0441\u044b', en: 'Horror', m: 'with_genres=27', t: null },
        { ru: '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u0438\u0441\u0442\u0438\u043a\u0430', en: 'Documentaries', m: 'with_genres=99', t: 'with_genres=99' },
        { ru: '\u041a\u043e\u043c\u0435\u0434\u0438\u0438', en: 'Comedies', m: 'with_genres=35', t: 'with_genres=35' },
        { ru: '\u0421\u0442\u0435\u043d\u0434\u0430\u043f', en: 'Stand-up', m: 'with_keywords=9716', t: 'with_keywords=9716' },
        { ru: '\u0420\u043e\u043c\u0430\u043d\u0442\u0438\u043a\u0430', en: 'Romance', m: 'with_genres=10749', t: 'with_keywords=9840' },
        { ru: '\u0421\u0435\u043c\u0435\u0439\u043d\u043e\u0435 \u043a\u0438\u043d\u043e', en: 'Family', m: 'with_genres=10751', t: 'with_genres=10751' },
        { ru: '\u0410\u043d\u0438\u043c\u0430\u0446\u0438\u044f', en: 'Animation', m: 'with_genres=16', t: 'with_genres=16' },
        { ru: '\u0410\u043d\u0438\u043c\u0435', en: 'Anime', m: 'with_genres=16&with_original_language=ja', t: 'with_genres=16&with_original_language=ja' },
        { ru: '\u0420\u0435\u0430\u043b\u0438\u0442\u0438', en: 'Reality', m: null, t: 'with_genres=10764' },
        { ru: '\u0414\u0435\u0442\u044f\u043c', en: 'Kids', m: 'with_genres=10751,16', t: 'with_genres=10762' },
        { ru: '\u041f\u043e \u043b\u044e\u0431\u0438\u043c\u044b\u043c \u043a\u043d\u0438\u0433\u0430\u043c', en: 'Based on books', m: 'with_keywords=818', t: 'with_keywords=818' },
        { ru: '\u0420\u0435\u0430\u043b\u044c\u043d\u044b\u0435 \u0438\u0441\u0442\u043e\u0440\u0438\u0438', en: 'True stories', m: 'with_keywords=9672', t: 'with_keywords=9672' },
        { ru: '\u0421\u0443\u043f\u0435\u0440\u0433\u0435\u0440\u043e\u0438', en: 'Superheroes', m: 'with_keywords=9715', t: 'with_keywords=9715' },
        { ru: '\u0414\u0435\u0442\u0435\u043a\u0442\u0438\u0432\u044b', en: 'Mysteries', m: 'with_genres=9648', t: 'with_genres=9648' },
        { ru: '\u041f\u0440\u0438\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u044f', en: 'Adventure', m: 'with_genres=12', t: 'with_genres=10759' },
        { ru: '\u0412\u043e\u0435\u043d\u043d\u044b\u0435', en: 'War', m: 'with_genres=10752', t: 'with_genres=10768' },
        { ru: '\u0418\u0441\u0442\u043e\u0440\u0438\u0447\u0435\u0441\u043a\u0438\u0435', en: 'History', m: 'with_genres=36', t: null },
        { ru: '\u0412\u0435\u0441\u0442\u0435\u0440\u043d\u044b', en: 'Westerns', m: 'with_genres=37', t: 'with_genres=37' },
        { ru: '\u041c\u0443\u0437\u044b\u043a\u0430 \u0438 \u043c\u044e\u0437\u0438\u043a\u043b\u044b', en: 'Music & musicals', m: 'with_genres=10402', t: null },
        { ru: '\u0420\u043e\u0441\u0441\u0438\u0439\u0441\u043a\u043e\u0435', en: 'Russian', m: 'with_original_language=ru', t: 'with_original_language=ru' },
        { ru: '\u041a\u043e\u0440\u0435\u0439\u0441\u043a\u043e\u0435', en: 'Korean', m: 'with_original_language=ko', t: 'with_original_language=ko' }
    ];

    // each button has its own lettering, as on Netflix (free fonts with Russian letters, not Netflix's artwork):
    // [font, weight, italic, size in px of the 1280-wide design, letter spacing px, keep the case (no capitals), two lines]
    var CAT_LOOK = [
        ['Manrope', 800, 0, 19, 0, 1, 1], ['Comfortaa', 400, 0, 22, 3], ['Oswald', 700, 1, 27, 1], ['Russo One', 400, 0, 26, 2],
        ['Oswald', 700, 0, 20, 1], ['PT Serif', 700, 0, 25, 1], ['Cormorant SC', 600, 0, 27, 5, 1], ['Exo 2', 900, 1, 19, 0],
        ['Rubik', 900, 0, 27, 1], ['Oswald', 400, 0, 20, 1], ['Fira Sans Extra Condensed', 800, 0, 27, 1], ['Ubuntu Condensed', 400, 0, 27, 2],
        ['Cormorant Garamond', 500, 0, 26, 3], ['Comfortaa', 700, 0, 20, 0, 0, 1], ['Nunito', 900, 0, 24, 1], ['Unbounded', 700, 0, 22, 2],
        ['Exo 2', 900, 1, 24, 3], ['Amatic SC', 700, 0, 36, 2, 1], ['PT Serif', 700, 1, 19, 0, 1, 1], ['Old Standard TT', 700, 0, 21, 1],
        ['Russo One', 400, 1, 22, 1], ['Playfair Display', 700, 1, 24, 0, 1], ['Montserrat Alternates', 800, 0, 20, 1], ['Oswald', 700, 0, 24, 4],
        ['Yeseva One', 400, 0, 24, 1], ['Kelly Slab', 400, 0, 25, 2], ['Lobster', 400, 0, 25, 0, 1], ['Ruslan Display', 400, 0, 26, 1], ['Jura', 700, 0, 25, 3]
    ];
    // one request for all those fonts, only the letters the buttons use (a few KB each)
    function catFonts() {
        if (document.getElementById('ln-catfont')) return;
        var fam = {}, chars = {};
        CAT_LOOK.forEach(function (l) { (fam[l[0]] = fam[l[0]] || {})[(l[2] ? 1 : 0) + ',' + l[1]] = 1; });
        CATS.forEach(function (c) { (c.ru + c.en + c.ru.toUpperCase() + c.en.toUpperCase() + c.ru.toLowerCase() + c.en.toLowerCase() + '&+-').split('').forEach(function (ch) { chars[ch] = 1; }); });
        var q = Object.keys(fam).filter(function (n) { return n !== 'Manrope'; }).map(function (n) {
            var v = Object.keys(fam[n]).sort();
            return 'family=' + n.replace(/ /g, '+') + ':ital,wght@' + v.join(';');
        }).join('&');
        var l = document.createElement('link');
        l.id = 'ln-catfont';
        l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?' + q + '&text=' + encodeURIComponent(Object.keys(chars).join('')) + '&display=swap';
        document.head.appendChild(l);
    }
    function catLook(i) {
        var l = CAT_LOOK[i] || CAT_LOOK[0], vw = function (px) { return (px / 12.8).toFixed(3) + 'vw'; };
        return 'font-family:\'' + l[0] + '\',Manrope,sans-serif;font-weight:' + l[1] + ';font-style:' + (l[2] ? 'italic' : 'normal') + ';font-size:' + vw(l[3]) +
            ';letter-spacing:' + vw(l[4]) + (l[5] ? ';text-transform:none' : '') + (l[6] ? ';white-space:normal;max-width:' + vw(150) + ';line-height:1.05' : '');
    }

    // the rows of one category's page
    function catPage(c, kind) {
        var out = [], m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        function both(ru, en, qm, qt) {
            if (m && t) out.push({ ru: ru, en: en, k: 'mix', pm: m + '&' + qm, pt: t + '&' + (qt || qm) });
            else if (m) out.push(R(ru, en, 'm', catDisc(false, m + '&' + qm)));
            else if (t) out.push(R(ru, en, 't', catDisc(true, t + '&' + (qt || qm))));
        }
        if (m) out.push(R('\u0424\u0438\u043b\u044c\u043c\u044b', 'Films', 'm', catDisc(false, m + '&sort_by=popularity.desc&vote_count.gte=50')));
        if (t) out.push(R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b', 'Series', 't', catDisc(true, t + '&sort_by=popularity.desc&vote_count.gte=20')));
        if (m) out.push(R('\u041d\u043e\u0432\u044b\u0435 \u0444\u0438\u043b\u044c\u043c\u044b', 'New films', 'm', catDisc(false, m + '&sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-150) + '&primary_release_date.lte=' + isoDay(0))));
        if (t) out.push(R('\u041d\u043e\u0432\u044b\u0435 \u0441\u0435\u0440\u0438\u0430\u043b\u044b', 'New series', 't', catDisc(true, t + '&sort_by=popularity.desc&first_air_date.gte=' + isoDay(-240) + '&first_air_date.lte=' + isoDay(0))));
        if (m) out.push(R('\u0424\u0438\u043b\u044c\u043c\u044b \u0441 \u0432\u044b\u0441\u043e\u043a\u0438\u043c \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u043e\u043c', 'Highest rated films', 'm', catDisc(false, m + '&sort_by=vote_average.desc&vote_count.gte=300')));
        if (t) out.push(R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b \u0441 \u0432\u044b\u0441\u043e\u043a\u0438\u043c \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u043e\u043c', 'Highest rated series', 't', catDisc(true, t + '&sort_by=vote_average.desc&vote_count.gte=150')));
        CAT_SVC.forEach(function (s) { both('\u041d\u0430 ' + s[1], 'On ' + s[1], catProv(s[0]) + '&sort_by=popularity.desc'); });
        if (m) out.push(R('\u0412\u044b \u043c\u043e\u0433\u043b\u0438 \u043f\u0440\u043e\u043f\u0443\u0441\u0442\u0438\u0442\u044c', 'You might have missed', 'm', catDisc(false, m + '&sort_by=vote_average.desc&vote_count.gte=80&vote_count.lte=700')));
        CAT_DECADES.forEach(function (y) {
            if (m) out.push(R('\u0424\u0438\u043b\u044c\u043c\u044b ' + (y >= 2000 ? y : y % 100) + '-\u0445', 'Films of the ' + (y >= 2000 ? y : y % 100) + 's', 'm', catDisc(false, m + '&sort_by=popularity.desc&vote_count.gte=30&' + catYears(y, false))));
            if (t && y >= 1990) out.push(R('\u0421\u0435\u0440\u0438\u0430\u043b\u044b ' + (y >= 2000 ? y : y % 100) + '-\u0445', 'Series of the ' + (y >= 2000 ? y : y % 100) + 's', 't', catDisc(true, t + '&sort_by=popularity.desc&vote_count.gte=10&' + catYears(y, true))));
        });
        return out;
    }

    // the category page (opened from a button; Back returns to that button)
    function catScreen() {
        var c = NAPP.catNow && NAPP.catNow.c, kind = NAPP.catNow && NAPP.catNow.kind;
        if (!c) return SCREENS.home();
        var m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        var scroll = pageScroll();
        var h = document.createElement('div');
        h.className = 'n-catpage__h';
        h.textContent = L(c.ru, c.en);
        scroll.appendChild(h);
        var hp = catHeroPath(c, kind);
        heroFrom(scroll, hp[0], hp[1]);
        scroll.n_feed = { list: catPage(c, kind), at: 0, screen: 'cat' };
        catAddRows(scroll, CAT.batch);
    }

    // the big picture of a category's page: [TMDB list, series?]
    function catHeroPath(c, kind) {
        var m = kind === 't' ? null : c.m, t = kind === 'm' ? null : c.t;
        return m ? [catDisc(false, 'sort_by=popularity.desc&vote_count.gte=100&' + m), false] : [catDisc(true, 'sort_by=popularity.desc&vote_count.gte=50&' + t), true];
    }
    // the focus rests on a category button: its page's big picture is made ready, so the page opens with its own
    // picture (before: the last screen's picture, another film, showed under the category's name until it came).
    // Only the last button's unpacked picture is kept.
    function catHeroSoon(c, kind) {
        clearTimeout(NAPP.catHeroT);
        NAPP.catHeroT = setTimeout(function () {
            var p = catHeroPath(c, kind), old = NAPP.catHeroAt, rec = NAPP.tabHero[p[0]];
            if (old && old !== p[0] && NAPP.tabHero[old]) { delete NAPP.tabHero[old].img; delete NAPP.tabHero[old].logo; }
            NAPP.catHeroAt = p[0];
            if (rec && rec.d && !rec.img) heroReady(p[0], rec.d);
            else heroPrepare(p[0], p[1]);
        }, 250);
    }

    // the button row: the focus stays in the first place and the buttons slide; the row goes round for ever.
    // kind 'all' (Home: films and series), 'm' (Films: film categories only), 't' (Series: series only)
    function catChips(scroll, kind) {
        var list = CATS.filter(function (c) { return kind === 'all' ? true : !c.go && (kind === 'm' ? c.m : c.t); });
        var from = NAPP.screen;
        var sec = document.createElement('section');
        sec.className = 'n-sec n-cats';
        sec.innerHTML = '<div class="n-cats__clip"><div class="n-row__track n-cats__track"></div></div>';
        var track = sec.querySelector('.n-cats__track');
        catFonts();
        track.n_n = list.length;
        // two copies, so the row can go round without an end in sight
        [0, 1].forEach(function (copy) {
            list.forEach(function (c, i) {
                var el = document.createElement('div');
                el.className = 'n-cat n-f';
                el.innerHTML = '<span style="' + catLook(CATS.indexOf(c)) + '">' + esc(L(c.ru, c.en)) + '</span>';
                el.n_cat = i;
                $(el).on('n:focus', function () { catSlide(track, el); if (!c.go) catHeroSoon(c, kind); });
                $(el).on('n:enter', function () {
                    NAPP.catBack = { screen: from, i: i };
                    if (c.go) return go(c.go);
                    NAPP.catNow = { c: c, kind: kind, from: from };
                    go('cat');
                });
                track.appendChild(el);
            });
        });
        scroll.appendChild(sec);
        // back from a category: the focus returns to its button (once the rows above it have their real height)
        var bk = NAPP.catBack;
        if (bk && bk.screen === from) {
            var want = track.children[bk.i], tries = 0;
            NAPP.catBack = null;
            (function put() {
                if (!NAPP.view || !NAPP.view.contains(want)) return;
                var waiting = false;
                for (var p = sec.previousElementSibling; p; p = p.previousElementSibling) if (p.classList.contains('n-hold')) waiting = true;
                if (!waiting || ++tries > 40) { NAPP.wantFocus = false; setFocus(want); return; }
                setTimeout(put, 100);
            })();
        }
        return sec;
    }

    function catSlide(track, el, quiet) {
        if (quiet) track.style.transition = 'none';
        track.style.transform = 'translateX(' + (-(el.offsetLeft - track.firstChild.offsetLeft)) + 'px)';
        if (quiet) { void track.offsetWidth; track.style.transition = ''; }
        // in the second copy: back to the same button in the first one once the slide has ended (nothing moves on screen)
        var n = track.n_n, items = track.children, at = Array.prototype.indexOf.call(items, el);
        clearTimeout(track.n_t);
        if (at >= n) track.n_t = setTimeout(function () {
            if (NAPP.focusEl !== el) return;
            var twin = items[at - n];
            catSlide(track, twin, true);
            setFocus(twin, true);
        }, 320);
    }

    // left from the first button: jump to its twin in the second copy (no movement), then step left as usual
    function catWrap(cur, dir) {
        if (!cur.classList.contains('n-cat')) return null;
        var track = cur.parentNode, items = track.children, n = track.n_n, at = Array.prototype.indexOf.call(items, cur);
        if (dir === 'left' && at === 0) { catSlide(track, items[n], true); return items[n - 1]; }
        if (dir === 'right' && at === items.length - 1) return items[n];
        return null;
    }
    /* New & popular */
    SCREENS['new'] = function () {
        NAPP.view.classList.add('n-page');
        var page = document.createElement('div');
        page.className = 'n-pagewrap';
        page.innerHTML = '<section class="n-sec n-ghead"><div class="n-chips"></div></section><div class="n-rows n-rows--np"><div class="n-scroll" data-mode="fit"></div></div>';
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
            (tab[0] === 'soon' ? comingList : function (f) { tmdb(tab[2], f); })(function (j) {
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
        var soon = rel && rel > Date.now();
        // The first few cards are already visible (or immediately below the fold) on TV.
        // Don't make the browser wait for lazy-load intersection on artwork the user can see.
        sec.innerHTML = side + '<div class="n-news__img n-f"><img loading="' + (i < 4 ? 'eager' : 'lazy') + '" src="' + esc(backdrop(d, 'w500')) + '" alt=""><div class="n-tile__name">' + esc(titleOf(d)) + '</div>' + (soon ? '<div class="n-news__chip is-none"></div>' : '') + '</div>' +
            '<div class="n-news__txt"><div class="n-news__when"></div><div class="n-news__title">' + esc(titleOf(d)) + '</div><div class="n-meta">' + metaHtml(d) + '</div>' + (soon ? '<div class="n-news__where"></div>' : '') + '<p>' + esc(d.overview || '') + '</p><div class="n-news__btns"></div></div>';
        sec.n_data = d;
        if (soon) applyWhere(sec, d);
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
        tr.on('n:enter', function () { askTrailer(d); });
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

    var KB_GENRES = [
        ['\u041a\u043e\u043c\u0435\u0434\u0438\u0438', 'Comedies', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=35'],
        ['\u0411\u043e\u0435\u0432\u0438\u043a\u0438', 'Action', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=28'],
        ['\u0414\u043b\u044f \u0432\u0441\u0435\u0439 \u0441\u0435\u043c\u044c\u0438', 'Kids & family', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=10751'],
        ['\u0423\u0436\u0430\u0441\u044b', 'Horror', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=27'],
        ['\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u044b\u0435', 'Documentaries', 'discover/movie?sort_by=popularity.desc&vote_count.gte=20&with_genres=99'],
        ['\u0410\u043d\u0438\u043c\u0435', 'Anime', 'discover/tv?sort_by=popularity.desc&vote_count.gte=50&with_genres=16&with_original_language=ja', true]
    ];

    // Netflix: a small 6-column keyboard with space and delete on top, genres under it, tall posters on the right
    SCREENS.search = function () {
        NAPP.view.classList.add('n-page', 'n-search');
        var lang = LANG.code();
        var q = '', ask = 0, timer;
        var wrap = document.createElement('div');
        wrap.className = 'n-sw';
        wrap.innerHTML = '<div class="n-kbw"><div class="n-kb__input"></div><div class="n-sec n-kb"><div class="n-kb__fn"></div><div class="n-kb__keys"></div></div><div class="n-sec n-kb__gen"></div></div>' +
            '<div class="n-sres"><div class="n-rows"><div class="n-scroll" data-mode="fit"></div></div></div>';
        NAPP.view.appendChild(wrap);
        var input = wrap.querySelector('.n-kb__input'), keys = wrap.querySelector('.n-kb__keys'), fn = wrap.querySelector('.n-kb__fn');
        var gen = wrap.querySelector('.n-kb__gen'), scroll = wrap.querySelector('.n-scroll');

        function draw() {
            input.innerHTML = q ? '<span>' + esc(q) + '</span><i></i>' : '<em>' + esc(L('\u0424\u0438\u043b\u044c\u043c\u044b, \u0441\u0435\u0440\u0438\u0430\u043b\u044b, \u0430\u043a\u0442\u0451\u0440\u044b', 'Films, series, actors')) + '</em>';
            input.classList.toggle('is-empty', !q);
        }
        function type(ch) { q += ch; draw(); search(); }
        var langKey;
        function buildKeys() {
            keys.innerHTML = '';
            (KB[lang] + (lang === 'ru' ? '1234567890' : '')).split('').forEach(function (ch) {
                var k = $('<div class="n-key n-f">' + esc(ch) + '</div>');
                k.on('n:enter', function () { type(ch); });
                keys.appendChild(k[0]);
            });
            if (langKey) langKey.textContent = lang === 'ru' ? 'EN' : 'RU';
        }
        [['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v5h16v-5"/></svg>', function () { type(' '); }],
         ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11v12H9l-6-6z"/><path d="M12 10l4 4m0-4l-4 4"/></svg>', function () { q = q.slice(0, -1); draw(); search(); }],
         [esc(L('\u0421\u0431\u0440\u043e\u0441', 'Clear')), function () { q = ''; draw(); search(); }],
         ['', function () { lang = lang === 'ru' ? 'en' : 'ru'; buildKeys(); }]].forEach(function (x, i) {
            var k = $('<div class="n-key n-key--wide n-f">' + x[0] + '</div>');
            k.on('n:enter', x[1]);
            fn.appendChild(k[0]);
            if (i === 3) langKey = k[0];
        });
        KB_GENRES.forEach(function (g) {
            var k = $('<div class="n-kb__g n-f">' + esc(L(g[0], g[1])) + '</div>');
            k.on('n:enter', function () {
                clearTimeout(timer);
                var my = ++ask;
                q = ''; draw();
                tmdb(g[2], function (j) {
                    if (my !== ask) return;
                    var res = (j && j.results) || [];
                    if (g[3]) res.forEach(function (r) { if (!r.media_type) r.media_type = 'tv'; });
                    fill(L(g[0], g[1]), res, 20);
                });
            });
            gen.appendChild(k[0]);
        });

        function fill(title, res, max) {
            var here = NAPP.focusEl && scroll.contains(NAPP.focusEl); // the remote is on an old poster: move it to the new ones
            scroll.innerHTML = '';
            scroll.style.transform = '';
            res = res.filter(function (r) { return r.media_type !== 'person' && (r.poster_path || r.backdrop_path); }).slice(0, max);
            var grid = document.createElement('section');
            grid.className = 'n-sec n-pg n-pg--4';
            grid.innerHTML = '<h2 class="n-row__title">' + esc(res.length ? title : L('\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e', 'Nothing found')) + '</h2>';
            res.forEach(function (d) { grid.appendChild(makePoster(d)); });
            scroll.appendChild(grid);
            if (here) setFocus(grid.querySelector('.n-f') || keys.firstChild);
        }
        function search() {
            clearTimeout(timer);
            var my = ++ask;
            timer = setTimeout(function () {
                if (q.trim().length < 2) { trending(); return; }
                tmdb('search/multi?query=' + encodeURIComponent(q.trim()) + '&include_adult=false', function (j) {
                    if (my !== ask) return; // something newer was typed
                    var res = (j && j.results) || [];
                    var people = res.filter(function (r) { return r.media_type === 'person' && r.profile_path; }).slice(0, 8);
                    fill(L('\u041b\u0443\u0447\u0448\u0438\u0435 \u0441\u043e\u0432\u043f\u0430\u0434\u0435\u043d\u0438\u044f', 'Top results'), res, 20); // all of TMDB's first page (was 12)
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
            var my = ++ask;
            tmdb('trending/all/day', function (j) { if (my === ask) fill(L('\u0420\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0430\u0446\u0438\u0438 \u0434\u043b\u044f \u0432\u0430\u0441', 'Your search recommendations'), (j && j.results) || [], 8); });
        }
        buildKeys();
        draw();
        trending();
    };

    /* \u2500\u2500 Details page (full screen, Netflix style) \u2500\u2500 */

    function menuItem(icon, text, fn) {
        var it = $('<div class="n-mi n-f">' + icon + '<span>' + esc(text) + '</span></div>');
        it.on('n:enter', function () { fn(it); });
        return it;
    }

    function openDetails(d, opt) {
        if (!d) return;
        clearTimeout(NAPP.backInT);
        if (NAPP.el) NAPP.el.classList.remove('n-back-in');
        opt = opt || {};
        // the title's trailer is already running in its tile or in the hero: it goes on in the details page
        var carry = PV.has(d);
        if (carry) { clearTimeout(NAPP.tileTimer); NAPP.tileEl = null; clearTimeout(NAPP.heroTimer); NAPP.heroTimer = null; }
        else { stopTile(); stopHero(); PV.stop(); }
        clearTimeout(NAPP.detTimer); clearTimeout(NAPP.detIdle);
        var o = NAPP.over, prevPage = overOn() && o.querySelector('.n-dp');
        // a title opened from another title's page (More like this): Back returns to that page
        if (!prevPage) { NAPP.detStack = []; o.n_back = NAPP.focusEl; }
        else if (!opt.back && prevPage.n_data && prevPage.n_data.id !== d.id) (NAPP.detStack = NAPP.detStack || []).push(prevPage.n_data);
        o.innerHTML = '';
        var tv = isTv(d);
        var page = document.createElement('div');
        page.className = 'n-dp is-in'; // the opening fades run once, not again when Lampa N comes back from a film
        setTimeout(function () { page.classList.remove('is-in'); }, 1000);
        page.innerHTML = '<div class="n-dp__media"><img src="' + esc(PIC.src(backdrop(d, 'w1280'))) + '" alt=""><div class="n-dp__vid"></div></div><div class="n-dp__shade"></div>' +
            '<div class="n-rows n-dp__rows"><div class="n-scroll">' +
            '<section class="n-sec n-dp__top"><div class="n-dp__info">' +
            '<div class="n-dp__n"><b>N</b>' + esc(tv ? L('\u0421\u0415\u0420\u0418\u0410\u041b', 'SERIES') : L('\u0424\u0418\u041b\u042c\u041c', 'FILM')) + '<span class="n-dp__rates"></span></div>' +
            '<div class="n-dp__title">' + esc(titleOf(d)) + '</div>' +
            '<div class="n-meta n-dp__meta">' + metaHtml(d) + '</div>' +
            '<div class="n-dp__bdgs">' + badgesHtml(d, 3) + '</div>' +
            '<p class="n-dp__text">' + esc(d.overview || '') + '</p><div class="n-dp__cast"></div></div>' +
            '<div class="n-dp__menu"></div></section>' +
            '</div></div>' +
            '<div class="n-eps"></div>';
        o.appendChild(page);
        NAPP.eps = page.querySelector('.n-eps');
        o.classList.add('on');
        NAPP.el.classList.add('n-over-open');
        var title = page.querySelector('.n-dp__title');
        cleanArt(page.querySelector('.n-dp__media img'), d);
        putLogo(title, d, function () { return overOn() && NAPP.over.contains(title); });
        page.n_data = d;
        applyWhere(page, d);

        var menu = page.querySelector('.n-dp__menu');
        // Play names the episode it starts (Netflix: "Resume Episode 3"); set once the series' details arrive
        var play = menuItem(ICONS.play, L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play'), function () {
            var nx = page.n_next;
            if (nx) openFull(page.n_full || d, { season: nx.s, episode: nx.e });
            else openFull(d);
        });
        menu.appendChild(play[0]);
        if (!tv) { page.n_film = d; page.n_play = play; playLabel(page); }
        if (Lampa.Parser && Lampa.Torrent) {
            menu.appendChild(menuItem(ICONS.magnet, L('\u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b', 'Torrents'), function () {
                if (page.n_full) openTorrents(page.n_full, d, null);
                else tmdb((tv ? 'tv/' : 'movie/') + d.id, function (j) { if (j && overOn() && NAPP.over.contains(page) && !NAPP.eps.classList.contains('on')) openTorrents(j, d); });
            })[0]);
        }
        var epsItem = null;
        if (tv) { epsItem = menuItem(ICONS.eps, L('\u042d\u043f\u0438\u0437\u043e\u0434\u044b \u0438 \u0434\u0440\u0443\u0433\u043e\u0435', 'Episodes & more'), function () { if (page.n_full) openEps(page.n_full); }); menu.appendChild(epsItem[0]); }
        menu.appendChild(menuItem(ICONS.like, L('\u041f\u043e\u0445\u043e\u0436\u0435\u0435', 'More like this'), function () { openMore(page, d); })[0]);
        menu.appendChild(menuItem(ICONS.film, L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440', 'Trailer'), function () {
            askTrailer(d);
        })[0]);
        var list = menuItem(ICONS.plus, '', function () { toggleList(d); listLabel(); });
        function listLabel() {
            var on = inList(d);
            list.html((on ? ICONS.check : ICONS.plus) + '<span>' + esc(on ? L('\u0412 \u043c\u043e\u0451\u043c \u0441\u043f\u0438\u0441\u043a\u0435', 'In My list') : L('\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0432 \u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'Add to My list')) + '</span>');
        }
        listLabel();
        menu.appendChild(list[0]);
        var rel = cardRelease(d);
        if (rel && rel > Date.now()) {
            var rem = menuItem(ICONS.bell, '', function () {
                var r = reminders();
                if (r[d.id]) delete r[d.id]; else r[d.id] = { t: titleOf(d), date: d.release_date || d.first_air_date || '', tv: tv };
                Lampa.Storage.set('ln_remind', r);
                remLabel();
            });
            var remLabel = function () {
                var on = !!reminders()[d.id];
                rem.html((on ? ICONS.check : ICONS.bell) + '<span>' + esc(on ? L('\u041d\u0430\u043f\u043e\u043c\u043d\u044e \u043e \u0432\u044b\u0445\u043e\u0434\u0435', 'Reminder set') : L('\u041d\u0430\u043f\u043e\u043c\u043d\u0438\u0442\u044c', 'Remind me')) + '</span>');
            };
            remLabel();
            menu.appendChild(rem[0]);
        }
        setFocus(play[0], true);

        // trailer behind the page, then the page steps aside (cinema)
        if (carry) PV.take(page, page, detArm);
        else NAPP.detTimer = setTimeout(function () {
            if (!overOn()) return;
            var t0 = Date.now();
            trailerFor(d, function (v) {
                if (!v || !canPlay() || !overOn() || !NAPP.over.contains(page) || (NAPP.eps && NAPP.eps.classList.contains('on'))) return;
                // the same player as the tiles: it is loaded already, so the trailer starts sooner, and there is never a second video
                if (PV.usable()) { PV.play(page, page, v, { muted: true, start: 3, volume: trVolume(), t0: t0, tl: Date.now() - t0, what: 'details' }, detArm); return; }
                NAPP.detPlayer = playIn(page.querySelector('.n-dp__vid'), v, page, function (on) {
                    page.classList.toggle('is-play', on);
                    if (on) detArm();
                });
            });
        }, 150);

        // asked together with TMDB's answer, so both are usually there at once
        var kp = null, ql = null;
        // on the small line above the title, where there is room: whenever they come, nothing else on the page moves
        function rates() { page.querySelector('.n-dp__rates').innerHTML = kpRates(kp) + qualHtml(ql); }
        if (bool(field('ln_kp'))) kpFor(d, function (v) { kp = v; if (overOn() && NAPP.over.contains(page)) rates(); });
        qualFor(d, function (l) { ql = l; if (overOn() && NAPP.over.contains(page)) rates(); });

        tmdb(fullUrl(d), function (full) {
            if (!full || !overOn() || !NAPP.over.contains(page)) return;
            page.n_full = full;
            kpWords(full, d, function () {
                if (!overOn() || !NAPP.over.contains(page)) return;
                page.querySelector('.n-dp__text').textContent = full.overview || '';
                if (!title.classList.contains('has-logo')) title.textContent = titleOf(full);
            });
            if (opt.torrents) openTorrents(full, d, opt.ctx);
            var extra = lengthBits(full, tv), mins = full.runtime || 0, why = ageWhy(full, tv);
            if (why) extra.push('<span class="n-why">' + esc(why) + '</span>');
            if (mins && !tv && bool(field('ln_ends_at'))) {
                var e2 = new Date(Date.now() + mins * 60000);
                extra.push('<span>' + esc(L('\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432 ', 'Ends at ')) + ('0' + e2.getHours()).slice(-2) + ':' + ('0' + e2.getMinutes()).slice(-2) + '</span>');
            }
            if (tv && full.next_episode_to_air && full.next_episode_to_air.air_date) extra.push('<span class="n-hot">' + esc(L('\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f ', 'New episode ')) + esc(shortDate(full.next_episode_to_air.air_date)) + '</span>');
            page.querySelector('.n-dp__meta').innerHTML = metaHtml(full) + extra.join('');
            if (tv) page.n_play = play;
            playLabel(page);

            var orig = full.original_title || full.original_name || '';
            var cast = ((full.credits && full.credits.cast) || []).slice(0, 4).map(function (c) { return esc(c.name); }).join(', ');
            var crew = ((full.credits && full.credits.crew) || []).filter(function (c) { return c.job === 'Director' || c.job === 'Creator'; }).slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            if (tv && full.created_by && full.created_by.length) crew = full.created_by.slice(0, 2).map(function (c) { return esc(c.name); }).join(', ');
            page.querySelector('.n-dp__cast').innerHTML = (cast ? '<div><i>' + esc(L('\u0412 \u0440\u043e\u043b\u044f\u0445: ', 'Cast: ')) + '</i>' + cast + '</div>' : '') +
                (crew ? '<div><i>' + esc(tv ? L('\u0421\u043e\u0437\u0434\u0430\u0442\u0435\u043b\u0438: ', 'Creators: ') : L('\u0420\u0435\u0436\u0438\u0441\u0441\u0451\u0440: ', 'Director: ')) + '</i>' + crew + '</div>' : '') +
                // the title in its own language beside the translated one
                (orig && orig !== titleOf(full) ? '<div><i>' + esc(L('\u041e\u0440\u0438\u0433\u0438\u043d\u0430\u043b\u044c\u043d\u043e\u0435 \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u0435: ', 'Original title: ')) + '</i>' + esc(orig) + '</div>' : '');
            // ready before More like this is opened: the list, and (once the trailer has had its start) the first
            // posters loaded (the web view keeps them), so the page opens with its pictures drawn (before: 14 of the first 34 came late)
            moreFor(d, function (res) {
                setTimeout(function () {
                    if (!overOn() || !NAPP.over.contains(page)) return;
                    res.slice(0, 12).forEach(function (r) {
                        var u = poster(r) || backdrop(r, 'w300');
                        if (u && !PIC.mem[u]) PIC.get(u, function (x) { var im = new Image(); im.src = x; });
                    });
                }, 3000);
            });
        });
    }

    /* cinema: after a while the page steps aside and the trailer plays clean */
    function detArm() {
        clearTimeout(NAPP.detIdle);
        NAPP.detIdle = setTimeout(function () {
            var p = NAPP.over && NAPP.over.querySelector('.n-dp');
            if (p && overOn() && p.classList.contains('is-play') && !(NAPP.eps && NAPP.eps.classList.contains('on'))) p.classList.add('is-cinema');
        }, 7000);
    }

    // returns true when the key only woke the page
    function detWake() {
        var p = overOn() && NAPP.over.querySelector('.n-dp');
        if (!p) return false;
        var was = p.classList.contains('is-cinema');
        p.classList.remove('is-cinema');
        if (p.classList.contains('is-play')) detArm();
        return was;
    }

    // how much of an episode was watched, from Lampa's own history (the same marks Lampa's card shows)
    function epWatched(show, s, e) {
        try {
            var T = Lampa.Timeline;
            if (T.watchedEpisode) return T.watchedEpisode(show, s, e, true) || {};
            var name = show.original_name || show.original_title || '';
            return T.view(Lampa.Utils.hash([s, s > 10 ? ':' : '', e, name].join(''))) || {};
        } catch (x) { return {}; }
    }

    // Play's label on a series' details page; run again whenever Lampa N shows again (after watching)
    function playLabel(page) {
        if (page && page.n_film && page.n_play) {
            var f = page.n_full || page.n_film, pc = 0;
            try { pc = parseFloat((Lampa.Timeline.view(Lampa.Utils.hash(f.original_title || page.n_film.original_title || '')) || {}).percent) || 0; } catch (e) {}
            page.n_play.html(ICONS.play + '<span>' + esc(pc > 0 && pc < 92 ? L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c', 'Resume') : L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play')) + '</span>');
            return;
        }
        if (!page || !page.n_play || !page.n_full) return;
        var nx = nextEpisode(page.n_full);
        page.n_next = nx;
        var lab = !nx ? L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play') : (nx.resume ? L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c', 'Resume') : L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Play')) + ' S' + nx.s + ':E' + nx.e;
        page.n_play.html(ICONS.play + '<span>' + esc(lab) + '</span>');
    }

    // the episode Play should start: the one left part-way, else the one after the last finished
    // (only episodes already out), else the first episode
    function nextEpisode(show) {
        var seasons = (show.seasons || []).filter(function (x) { return x.season_number > 0 && x.episode_count > 0; })
            .sort(function (a, b) { return a.season_number - b.season_number; });
        if (!seasons.length) return null;
        var lastOut = show.last_episode_to_air && show.last_episode_to_air.season_number > 0 ? show.last_episode_to_air : null;
        function out(s, e) { return !lastOut || s < lastOut.season_number || (s === lastOut.season_number && e <= lastOut.episode_number); }
        var last = null;
        for (var i = 0; i < seasons.length; i++) {
            for (var e = 1; e <= seasons[i].episode_count; e++) {
                var pct = parseFloat(epWatched(show, seasons[i].season_number, e).percent) || 0;
                if (pct > 0) last = { i: i, s: seasons[i].season_number, e: e, pct: pct };
            }
        }
        if (!last) return { s: seasons[0].season_number, e: 1, resume: false };
        if (last.pct < 90) return { s: last.s, e: last.e, resume: true };
        var ns = last.s, ne = last.e + 1;
        if (ne > seasons[last.i].episode_count) { if (!seasons[last.i + 1]) return null; ns = seasons[last.i + 1].season_number; ne = 1; }
        return out(ns, ne) ? { s: ns, e: ne, resume: false } : null;
    }

    // a panel over the details page (episodes, more like this): the trailer stops, the page steps back
    function openPanel(cls) {
        var box = NAPP.eps, page = NAPP.over.querySelector('.n-dp');
        if (PV.owner === page) PV.stop();
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        clearTimeout(NAPP.detIdle);
        box.className = 'n-eps on is-in ' + cls;
        clearTimeout(box.n_inT);
        box.n_inT = setTimeout(function () { box.classList.remove('is-in'); }, 1000);
        box.n_back = NAPP.focusEl;
        if (page) { page.classList.add('is-eps'); page.classList.remove('is-cinema'); }
        return box;
    }
    function panelSide(d, meta) {
        return '<div class="n-es__bg"><img src="' + esc(PIC.src(backdrop(d, 'w1280'))) + '" alt=""></div><div class="n-es__side"><div class="n-es__title">' + esc(titleOf(d)) + '</div><div class="n-meta n-es__meta">' + meta + '</div>';
    }

    // Episodes & more, Netflix layout: seasons in a column on the left, episodes on the right
    function openEps(show, at) {
        var seasons = (show.seasons || []).filter(function (s) { return s.season_number > 0 && s.episode_count > 0; });
        if (!seasons.length) { Lampa.Noty.show(L('\u041d\u0435\u0442 \u0434\u0430\u043d\u043d\u044b\u0445 \u043e \u0441\u0435\u0440\u0438\u044f\u0445', 'No episode details yet')); return; }
        var box = openPanel('n-es');
        box.n_show = show;
        var age = ageOf(show, true), total = 0;
        seasons.forEach(function (s) { total += s.episode_count; });
        function count(n, one, few, many, en) { var m = n % 10, h = n % 100; return n + ' ' + L(m === 1 && h !== 11 ? one : m > 1 && m < 5 && (h < 12 || h > 14) ? few : many, n === 1 ? en : en + 's'); }
        var meta = [yearOf(show), count(total, '\u0441\u0435\u0440\u0438\u044f', '\u0441\u0435\u0440\u0438\u0438', '\u0441\u0435\u0440\u0438\u0439', 'episode')].filter(Boolean).map(function (x) { return '<span>' + esc(String(x)) + '</span>'; }).join('') + (age ? '<span class="n-age">' + esc(/^\d+$/.test(age) ? age + '+' : age) + '</span>' : '');
        box.innerHTML = panelSide(show, meta) +
            '<div class="n-rows n-es__seasons"><div class="n-scroll"><section class="n-sec n-es__sl"></section></div></div></div>' +
            '<div class="n-rows n-es__list"><div class="n-scroll n-eps__list"></div></div>';
        cleanArt(box.querySelector('.n-es__bg img'), show);
        putLogo(box.querySelector('.n-es__title'), show, function () { return box.classList.contains('n-es'); });
        var side = box.querySelector('.n-es__sl'), list = box.querySelector('.n-eps__list');
        // open on the season Play would start, with the next episode ready under "right"
        var nx = at || nextEpisode(show), cur = seasons[seasons.length - 1].season_number;
        if (nx) cur = nx.s;
        else if (show.last_episode_to_air && show.last_episode_to_air.season_number > 0) cur = show.last_episode_to_air.season_number;
        if (!seasons.some(function (s) { return s.season_number === cur; })) cur = seasons[0].season_number;
        var first = null, loadId = 0;
        function item(name, sub, on, fill) {
            var c = $('<div class="n-es__s n-f' + (on ? ' is-on' : '') + '"><b>' + esc(name) + '</b><span>' + esc(sub) + '</span></div>');
            function pick() {
                if (c[0].classList.contains('is-on')) return;
                $(side).find('.n-es__s').removeClass('is-on'); c[0].classList.add('is-on'); fill();
            }
            c.on('n:enter', function () { pick(); move('right'); });
            // moving along the seasons shows each one, after a short pause so fast moves load nothing
            c.on('n:focus', function () { clearTimeout(box.n_seasonT); box.n_seasonT = setTimeout(function () { if (NAPP.focusEl === c[0]) pick(); }, 350); });
            c[0].n_pick = pick;
            side.appendChild(c[0]);
            return c[0];
        }
        seasons.forEach(function (s) {
            var plain = /^(season|\u0441\u0435\u0437\u043e\u043d)\s*\d+$/i.test(s.name || '') || !s.name;
            var e = item(plain ? L('\u0421\u0435\u0437\u043e\u043d ', 'Season ') + s.season_number : s.name, count(s.episode_count, '\u0441\u0435\u0440\u0438\u044f', '\u0441\u0435\u0440\u0438\u0438', '\u0441\u0435\u0440\u0438\u0439', 'episode'), s.season_number === cur, function () { load(s.season_number); });
            e.n_season = s.season_number;
            if (s.season_number === cur) first = e;
        });
        setFocus(first || side.firstChild);
        // trailers and clips, as the last entry
        tmdb('tv/' + show.id + '/videos?include_video_language=' + wantedLang() + ',en', function (j) {
            var vids = ((j && j.results) || []).filter(function (v) { return v.site === 'YouTube' && v.key; }).slice(0, 20);
            if (!vids.length || !box.classList.contains('n-es') || !box.contains(side)) return;
            item(L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440\u044b \u0438 \u0434\u0440\u0443\u0433\u043e\u0435', 'Trailers & more'), L(vids.length + ' \u0432\u0438\u0434\u0435\u043e', vids.length + (vids.length === 1 ? ' video' : ' videos')), false, function () { videos(vids); });
        });
        // back from the player, which went on to a later episode by itself: stand on that one (its season first if needed)
        var goTo = null;
        function goNow() {
            var r = goTo && $(list).children('.n-ep').filter(function () { return this.n_ep && this.n_ep.s === goTo.s && this.n_ep.e === goTo.e; })[0];
            if (!r) return false;
            goTo = null; list.n_last = r; setFocus(r);
            return true;
        }
        box.n_goto = function (s, e) {
            if (!box.classList.contains('n-es') || box.n_show !== show) return;
            goTo = { s: +s, e: +e }; nx = goTo;
            if (goNow()) return;
            var it = $(side).children('.n-es__s').filter(function () { return this.n_season === goTo.s; })[0];
            if (it && !it.classList.contains('is-on') && it.n_pick) { clearTimeout(box.n_seasonT); it.n_pick(); }
        };
        function reset() { list.innerHTML = ''; list.style.transform = ''; list.n_last = null; list.n_start = null; }
        function row(pic, tag, title, text, len, over, go) {
            var sec = document.createElement('section');
            sec.className = 'n-sec n-ep n-f';
            sec.innerHTML = '<div class="n-ep__img">' + (pic ? '<img src="' + esc(pic) + '" alt="">' : '') + '<i></i><em>' + esc(tag) + '</em>' + over + '</div>' +
                '<div class="n-ep__txt"><b>' + esc(title) + '</b><p>' + esc(text) + '</p>' + (len ? '<span>' + esc(len) + '</span>' : '') + '</div>';
            $(sec).on('n:enter', go);
            $(sec).on('n:focus', function () { list.n_last = sec; });
            list.appendChild(sec);
            return sec;
        }
        function videos(vids) {
            loadId++;
            reset();
            vids.forEach(function (v) {
                row('https://img.youtube.com/vi/' + encodeURIComponent(v.key) + '/mqdefault.jpg', v.type === 'Teaser' ? L('\u0422\u0438\u0437\u0435\u0440', 'Teaser') : v.type === 'Trailer' ? L('\u0422\u0440\u0435\u0439\u043b\u0435\u0440', 'Trailer') : L('\u0412\u0438\u0434\u0435\u043e', 'Video'), v.name || '', v.published_at ? shortDate(v.published_at) + ' ' + String(v.published_at).slice(0, 4) : '', '', '', function () { playTrailer({ key: v.key, name: v.name }); });
            });
        }
        function load(n) {
            var my = ++loadId;
            reset();
            list.innerHTML = '<div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div><div class="n-ep n-ep--sk"></div>';
            tmdb('tv/' + show.id + '/season/' + n, function (j) {
                // a newer season was picked meanwhile, or the panel closed: drop this answer
                if (my !== loadId || !box.classList.contains('on') || !box.classList.contains('n-es')) return;
                reset();
                var eps = (j && j.episodes) || [];
                if (!eps.length) { list.innerHTML = '<div class="n-tor__wait">' + esc(L('\u041d\u0435\u0442 \u0434\u0430\u043d\u043d\u044b\u0445 \u043e \u0441\u0435\u0440\u0438\u044f\u0445', 'No episode details yet')) + '</div>'; return; }
                eps.forEach(function (ep) {
                    var aired = ep.air_date && ep.air_date <= isoDay(0);
                    var seen = epWatched(show, n, ep.episode_number);
                    var over = epMark(seen.percent);
                    var sec = row(ep.still_path ? PIC.src(imgUrl('w300', ep.still_path)) : PIC.src(backdrop(show, 'w300')), L('\u0421\u0435\u0440\u0438\u044f ', 'Episode ') + ep.episode_number, ep.name || '',
                        aired ? (ep.overview || '') : ep.air_date ? L('\u0412\u044b\u0439\u0434\u0435\u0442 ', 'Coming ') + shortDate(ep.air_date) : L('\u0421\u043a\u043e\u0440\u043e', 'Coming soon'), ep.runtime ? '(' + ep.runtime + L(' \u043c\u0438\u043d)', 'm)') : '', over,
                        function () { openFull(show, { season: n, episode: ep.episode_number, name: ep.name }); });
                    sec.n_ep = { show: show, s: n, e: ep.episode_number };
                    if (nx && nx.s === n && nx.e === ep.episode_number) list.n_start = sec;
                });
                // back from this episode's torrents: stand on it again
                if (at && list.n_start && NAPP.focusEl === first) setFocus(list.n_start);
                at = null;
                goNow();
            });
        }
        load(cur);
    }

    // ticks and progress bars of the episodes on screen, drawn again after watching
    function epMark(pct) {
        pct = Math.max(0, Math.min(100, parseFloat(pct) || 0));
        return (pct >= 90 ? '<div class="n-tick">' + ICONS.check + '</div>' : '') + (pct > 0 ? '<div class="n-prog"><i style="width:' + pct + '%"></i></div>' : '');
    }
    function epsMarks() {
        if (!NAPP.eps || !NAPP.eps.classList.contains('n-es')) return;
        $(NAPP.eps).find('.n-ep').each(function () {
            var x = this.n_ep, img = this.querySelector('.n-ep__img');
            if (!x || !img) return;
            $(img).find('.n-tick,.n-prog').remove();
            $(img).append(epMark(epWatched(x.show, x.s, x.e).percent));
        });
    }

    // left/right/up/down on the episodes page; true = handled
    function epsMove(cur, dir) {
        var es = cur.closest('.n-es');
        if (!es) return false;
        var list = es.querySelector('.n-eps__list');
        if (cur.classList.contains('n-es__s')) {
            if (dir === 'right') {
                if (cur.n_pick) { clearTimeout(es.n_seasonT); cur.n_pick(); }
                var to = list.n_last || list.n_start || list.querySelector('.n-f');
                if (to && list.contains(to)) setFocus(to);
            }
            else if (dir === 'up' || dir === 'down') { var s = dir === 'up' ? cur.previousElementSibling : cur.nextElementSibling; if (s) setFocus(s); }
            return true;
        }
        if (dir === 'left') { var on = es.querySelector('.n-es__s.is-on'); if (on) setFocus(on); }
        else if (dir !== 'right') { var e = dir === 'up' ? cur.previousElementSibling : cur.nextElementSibling; if (e && e.classList.contains('n-f')) setFocus(e); }
        return true;
    }

    /* \u2500\u2500 More like this: a page of posters \u2500\u2500 */
    function moreFor(d, cb) {
        var tv = isTv(d), kind = tv ? 'tv/' : 'movie/';
        function tidy(j) {
            var res = ((j && j.results) || []).filter(function (r) { return r.poster_path || r.backdrop_path; });
            if (tv) res.forEach(function (r) { if (!r.media_type) r.media_type = 'tv'; });
            return res.slice(0, 20);
        }
        tmdb(kind + d.id + '/recommendations', function (j) {
            var res = tidy(j);
            if (res.length) return cb(res);
            tmdb(kind + d.id + '/similar', function (k) { cb(tidy(k)); });
        });
    }
    function openMore(page, d) {
        moreFor(d, function (res) {
            if (!overOn() || !NAPP.over.contains(page) || NAPP.eps.classList.contains('on')) return;
            if (!res.length) { Lampa.Noty.show(L('\u041f\u043e\u0445\u043e\u0436\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0448\u043b\u043e\u0441\u044c', 'Nothing similar found')); return; }
            var box = openPanel('n-ml');
            box.innerHTML = panelSide(d, '<span>' + esc(L('\u041f\u043e\u0445\u043e\u0436\u0435\u0435', 'More like this')) + '</span>') + '</div><div class="n-rows n-ml__list"><div class="n-scroll"><section class="n-sec n-pg n-pg--4"></section></div></div>';
            cleanArt(box.querySelector('.n-es__bg img'), d);
            putLogo(box.querySelector('.n-es__title'), d, function () { return box.classList.contains('n-ml'); });
            var g = box.querySelector('.n-pg');
            res.forEach(function (r) { g.appendChild(makePoster(r)); });
            setFocus(g.firstChild);
        });
    }

    /* \u2500\u2500 Torrents, in the same Netflix look \u2500\u2500 */

    function torQuality(t) {
        t = t.toLowerCase();
        if (/2160|\b4k\b|uhd/.test(t)) return '4K';
        if (/1080/.test(t)) return '1080p';
        if (/720/.test(t)) return '720p';
        if (/480|dvdrip|sd\b/.test(t)) return 'SD';
        return '';
    }

    function epRe(ctx) {
        var s = ctx.season, e = ctx.episode;
        return {
            ep: new RegExp('s0?' + s + '[ ._-]?e0?' + e + '(?!\\d)|' + s + 'x0?' + e + '(?!\\d)|\u0441\u0435\u0440\u0438[\u044f\u0438]\\s*' + e + '(?!\\d)', 'i'),
            season: new RegExp('s0?' + s + '(?!\\d)|\u0441\u0435\u0437\u043e\u043d\\s*' + s + '(?!\\d)|' + s + '\\s*\u0441\u0435\u0437\u043e\u043d', 'i')
        };
    }

    /* \u2500\u2500 torrent search server: if the one set in Lampa does not answer, move to one that does \u2500\u2500 */
    // checked 9 Dec 2026 from Tony's network: only this one answered (jac.red 403, jac-red.ru times out, spawn.pp.ua refuses)
    var PARSERS = ['https://jr.maxvol.pro'];
    function parserUrl(u) { u = String(u || '').trim(); if (!u) return ''; u = u.replace('jacred.xyz', 'jac.red'); return /^https?:\/\//.test(u) ? u.replace(/\/+$/, '') : 'http://' + u.replace(/\/+$/, ''); }
    function parserCheck(u, cb) {
        var done = false;
        function fin(ok) { if (!done) { done = true; cb(ok); } }
        setTimeout(function () { fin(false); }, 7000);
        getJSON(parserUrl(u) + '/api/v2.0/indexers/all/results?apikey=&Query=matrix', function (j) { fin(!!(j && j.Results)); }, function () { fin(false); });
    }
    function parserFix(cb) {
        try {
            var type = Lampa.Storage.field('parser_torrent_type') || 'jackett';
            if (type !== 'jackett') return cb();
            var cur = Lampa.Storage.get('jackett_url', '') || '', memo = {};
            try { memo = JSON.parse(localStorage.getItem('ln_parser_ok') || '{}') || {}; } catch (e) {}
            if (cur && memo.url === cur && Date.now() - memo.t < 6 * 3600000) return cb();
            parserCheck(cur, function (ok) {
                if (ok) { localStorage.setItem('ln_parser_ok', JSON.stringify({ url: cur, t: Date.now() })); return cb(); }
                var list = PARSERS.filter(function (p) { return parserUrl(p) !== parserUrl(cur); }), i = 0;
                (function next() {
                    if (i >= list.length) return cb();
                    var p = list[i++];
                    parserCheck(p, function (ok2) {
                        if (!ok2) return next();
                        if (cur && !Lampa.Storage.get('jackett_url_two', '')) Lampa.Storage.set('jackett_url_two', cur);
                        Lampa.Storage.set('jackett_url', p);
                        Lampa.Storage.set('parser_use_link', 'one');
                        Lampa.Storage.set('parser_use', true);
                        localStorage.setItem('ln_parser_ok', JSON.stringify({ url: p, t: Date.now() }));
                        try { Lampa.Noty.show(L('\u041f\u043e\u0438\u0441\u043a \u0442\u043e\u0440\u0440\u0435\u043d\u0442\u043e\u0432 \u043f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0451\u043d \u043d\u0430 ', 'Torrent search moved to ') + p.replace(/^https?:\/\//, '') + L(': \u043f\u0440\u0435\u0436\u043d\u0438\u0439 \u0441\u0435\u0440\u0432\u0435\u0440 \u043d\u0435 \u043e\u0442\u0432\u0435\u0447\u0430\u043b', ': the one set before did not answer')); } catch (e) {}
                        cb();
                    });
                })();
            });
        } catch (e) { cb(); }
    }
    // checked once a while after start, so Lampa's own torrent screens work too
    setTimeout(function () { try { if (Lampa.Parser) parserFix(function () {}); } catch (e) {} }, 40000);

    function openTorrents(full, card, ctx) {
        var tv = isTv(card);
        var movie = $.extend({}, full);
        movie.title = full.title || full.name || titleOf(card);
        movie.original_title = full.original_title || full.original_name || movie.title;
        if (tv && !movie.original_name) movie.original_name = full.original_name || movie.original_title;
        movie.genres = full.genres || [];
        movie.img = poster(card) || backdrop(card, 'w500');
        var year = ((movie.first_air_date || movie.release_date || '0000') + '').slice(0, 4);
        var combos = {
            df: movie.original_title, df_year: movie.original_title + ' ' + year,
            df_lg: movie.original_title + ' ' + movie.title, df_lg_year: movie.original_title + ' ' + movie.title + ' ' + year,
            lg: movie.title, lg_year: movie.title + ' ' + year,
            lg_df: movie.title + ' ' + movie.original_title, lg_df_year: movie.title + ' ' + movie.original_title + ' ' + year
        };
        var search = combos[field('parse_lang')] || movie.original_title || movie.title;
        if (ctx && ctx.season != null) search += ' S' + (ctx.season < 10 ? '0' : '') + ctx.season;
        var re = ctx && ctx.episode != null ? epRe(ctx) : null;
        var params = { url: '', component: 'torrents', search: search, search_one: movie.title, search_two: movie.original_title, movie: movie, page: 1 };

        var box = NAPP.eps;
        box.innerHTML = '<div class="n-eps__head"><div class="n-eps__title">' + esc(L('\u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b', 'Torrents')) + ' <span class="n-tor__for">' + esc(movie.title) + (re ? ' \u00b7 ' + esc(L('\u0421\u0435\u0437\u043e\u043d ', 'Season ') + ctx.season + L(' \u00b7 \u0421\u0435\u0440\u0438\u044f ', ' \u00b7 Episode ') + ctx.episode) : '') + '</span></div></div>' +
            '<div class="n-rows n-eps__rows"><div class="n-scroll"><section class="n-sec n-eps__seasons"><div class="n-chips"></div></section><div class="n-tor__list"><div class="n-tor__wait"><div class="n-splash__spin"></div>' + esc(L('\u0418\u0449\u0443 \u0440\u0430\u0437\u0434\u0430\u0447\u0438\u2026', 'Searching\u2026')) + '</div></div></div></div>';
        if (PV.owner && PV.owner.classList.contains('n-dp')) PV.stop();
        box.n_ret = box.classList.contains('on') && box.classList.contains('n-es') ? { show: box.n_show, at: ctx && ctx.episode != null ? { s: ctx.season, e: ctx.episode } : null } : null; // opened from an episode: Back returns to the episodes
        box.className = 'n-eps on n-tor';
        box.n_back = NAPP.focusEl;
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.add('is-eps');
        var chips = box.querySelector('.n-chips');
        var list = box.querySelector('.n-tor__list');
        var all = [], q = re ? 'ep' : 'all', sort = 'seeds';

        function draw() {
            list.innerHTML = '';
            var items = all.filter(function (r) {
                if (q === 'ep') return re.ep.test(r.Title || '') || (re.season.test(r.Title || '') && !/e\d{1,3}/i.test(r.Title || ''));
                if (q === 'season') return re.season.test(r.Title || '');
                return q === 'all' || r.n_q === q;
            });
            items.sort(function (a, b) {
                if (sort === 'size') return (b.Size || 0) - (a.Size || 0);
                if (sort === 'new') return (b.PublisTime || 0) - (a.PublisTime || 0);
                return (b.Seeders || 0) - (a.Seeders || 0);
            });
            if (!items.length) { list.innerHTML = '<div class="n-tor__wait">' + esc(L('\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e', 'Nothing found')) + '</div>'; return; }
            items.slice(0, 80).forEach(function (r) {
                var sec = document.createElement('section');
                sec.className = 'n-sec n-tr n-f';
                var flags = [];
                if (/hdr/i.test(r.Title)) flags.push('HDR');
                if (/\bdv\b|dolby vision/i.test(r.Title)) flags.push('DV');
                var date = '';
                try { if (r.PublishDate) date = new Date(r.PublishDate).toLocaleDateString(L('ru-RU', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) {}
                sec.innerHTML = '<div class="n-tr__q' + (r.n_q === '4K' ? ' is-4k' : '') + '">' + esc(r.n_q || '\u2014') + '</div>' +
                    '<div class="n-tr__txt"><b>' + esc(r.Title) + '</b><div class="n-meta">' +
                    flags.map(function (f) { return '<span class="n-age">' + f + '</span>'; }).join('') +
                    (r.Tracker ? '<span>' + esc(r.Tracker) + '</span>' : '') + (date ? '<span>' + esc(date) + '</span>' : '') + '</div></div>' +
                    '<div class="n-tr__side"><div class="n-tr__size">' + esc(r.size || '') + '</div><div class="n-tr__seed"><i>\u25b2</i>' + (r.Seeders || 0) + ' <em>\u25bc' + (r.Peers || 0) + '</em></div></div>';
                $(sec).on('n:enter', function () {
                    r.poster = movie.img;
                    if (re) { r.ln_season = ctx.season; r.ln_episode = ctx.episode; }
                    try { Lampa.Torrent.start(r, movie); } catch (e) { Lampa.Noty.show(L('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043e\u0442\u043a\u0440\u044b\u0442\u044c \u0442\u043e\u0440\u0440\u0435\u043d\u0442', 'Could not open the torrent')); }
                });
                list.appendChild(sec);
            });
        }

        var chipList = [['all', L('\u0412\u0441\u0435', 'All')], ['4K', '4K'], ['1080p', '1080p'], ['720p', '720p']];
        if (re) chipList = [['ep', L('\u0421\u0435\u0440\u0438\u044f ', 'Episode ') + ctx.episode], ['season', L('\u0412\u0435\u0441\u044c \u0441\u0435\u0437\u043e\u043d ', 'Whole season ') + ctx.season]].concat(chipList);
        chipList.forEach(function (x, i) {
            var c = $('<div class="n-chip n-f' + (i === 0 ? ' is-on' : '') + '" data-q="' + x[0] + '">' + esc(x[1]) + '</div>');
            c.on('n:enter', function () { $(chips).find('[data-q]').removeClass('is-on'); c[0].classList.add('is-on'); q = x[0]; draw(); });
            chips.appendChild(c[0]);
        });
        var sorts = [['seeds', L('\u041f\u043e \u0441\u0438\u0434\u0430\u043c', 'Most seeds')], ['size', L('\u041f\u043e \u0440\u0430\u0437\u043c\u0435\u0440\u0443', 'Biggest')], ['new', L('\u041d\u043e\u0432\u044b\u0435', 'Newest')]];
        var si = 0;
        var sc = $('<div class="n-chip n-chip--sort n-f">\u21c5 ' + esc(sorts[0][1]) + '</div>');
        sc.on('n:enter', function () { si = (si + 1) % sorts.length; sort = sorts[si][0]; sc.html('\u21c5 ' + esc(sorts[si][1])); draw(); });
        chips.appendChild(sc[0]);
        setFocus(chips.firstChild);

        try {
            parserFix(function () { Lampa.Parser.get(params, function (data) {
                if (!box.classList.contains('n-tor') || !box.classList.contains('on')) return;
                all = ((data && data.Results) || []).map(function (r) { r.n_q = torQuality(r.Title || ''); return r; });
                draw();
            }, function (text) {
                list.innerHTML = '<div class="n-tor__wait">' + esc(L('\u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b \u043d\u0435\u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b: ', 'Torrents unavailable: ') + (text || '')) + '</div>';
            }); });
        } catch (e) {
            list.innerHTML = '<div class="n-tor__wait">' + esc(L('\u041f\u043e\u0438\u0441\u043a \u0442\u043e\u0440\u0440\u0435\u043d\u0442\u043e\u0432 \u043d\u0435 \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043d \u0432 Lampa', 'Torrent search is not set up in Lampa')) + '</div>';
        }
    }

    function closeEps() {
        var box = NAPP.eps;
        if (!box) return;
        if (box.classList.contains('n-tor') && box.n_ret) { var ret = box.n_ret; box.n_ret = null; openEps(ret.show, ret.at); return; }
        box.className = 'n-eps';
        var page = NAPP.over.querySelector('.n-dp');
        if (page) page.classList.remove('is-eps');
        if (box.n_back && NAPP.over.contains(box.n_back) && !box.contains(box.n_back)) setFocus(box.n_back);
        else { var m0 = NAPP.over.querySelector('.n-dp__menu .n-mi'); if (m0) setFocus(m0); }
    }

    function closeDetails(silent) {
        if (!silent && overOn() && NAPP.detStack && NAPP.detStack.length) { openDetails(NAPP.detStack.pop(), { back: true }); return; }
        NAPP.detStack = [];
        if (PV.owner && PV.owner.classList.contains('n-dp')) PV.stop();
        clearTimeout(NAPP.detTimer);
        clearTimeout(NAPP.detIdle);
        if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
        if (NAPP.detOwn) { NAPP.detOwn.stop(true); delete OwnPlayer.all[NAPP.detOwn.id]; NAPP.detOwn = null; }
        if (!overOn()) return;
        // Netflix: details fade out and home fades back in (~0.6 s); the row comes back dim and brightens,
        // the nav bar appears last
        if (!silent) {
            NAPP.el.classList.add('n-back-in');
            clearTimeout(NAPP.backInT);
            NAPP.backInT = setTimeout(function () { NAPP.el.classList.remove('n-back-in'); }, 800);
        }
        NAPP.over.classList.remove('on');
        NAPP.el.classList.remove('n-over-open');
        var back = NAPP.over.n_back;
        setTimeout(function () { if (!overOn()) { NAPP.over.innerHTML = ''; NAPP.eps = null; } }, 600);
        if (!silent && back && NAPP.el.contains(back)) {
            // the tile is wide already when home comes back (Netflix): no growing again
            var brow = back.closest && back.closest('.n-row');
            if (brow) { brow.classList.add('n-snap'); setTimeout(function () { brow.classList.remove('n-snap'); }, 80); }
            setFocus(back);
        }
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
            clearTimeout(NAPP.saverNext);
            NAPP.justWoke = true;
            setTimeout(function () { NAPP.justWoke = false; }, 50);
            // once faded out, stop the motion so the TV does no work for it
            setTimeout(function () {
                if (NAPP.saverOn) return;
                $(NAPP.saver).find('.n-saver__img').each(function () { this.classList.remove('on'); this.style.animation = 'none'; });
                NAPP.saver.querySelector('.n-saver__info').classList.remove('in');
            }, 900);
        }
        armSaver();
    }

    // each picture drifts slowly (zoom and pan, a different way each time) while the next one fades in over it
    var SAVER_SLIDE = 16000, SAVER_MOVES = ['nKb1', 'nKb2', 'nKb3', 'nKb4'];

    function whenDecoded(img, cb) {
        var fired = false;
        function f() { if (!fired) { fired = true; cb(); } }
        if (img.decode) img.decode().then(f, f); else { img.onload = f; img.onerror = f; }
        setTimeout(f, 5000);
    }

    function showSaver() {
        if (!NAPP.visible || playerOn()) return;
        var pool = listCards('book').filter(function (d) { return d.backdrop_path; });
        function run(list) {
            if (!list.length) return;
            NAPP.saverOn = true;
            stopTile(); stopHero(); PV.stop();
            clearTimeout(NAPP.detTimer); clearTimeout(NAPP.detIdle);
            if (NAPP.detPlayer) { stopPlayer(NAPP.detPlayer); NAPP.detPlayer = null; }
            var s = NAPP.saver;
            s.classList.add('on');
            var imgs = s.querySelectorAll('.n-saver__img'), info = s.querySelector('.n-saver__info');
            var bar = s.querySelector('.n-saver__bar i');
            var cur = 0, i = 0, n = 0;
            function slide() {
                if (!NAPP.saverOn) return;
                var d = list[i++ % list.length], move = SAVER_MOVES[n++ % SAVER_MOVES.length];
                // the next picture is fetched and kept while this one shows
                var nd = list[i % list.length];
                if (nd && nd !== d) artFor(nd, function (l, c, b) { PIC.keep(l); PIC.keep(b); });
                var got = false;
                function show(pic0, logo) {
                    if (got || !NAPP.saverOn) return;
                    got = true;
                    PIC.get(pic0, function (pic) { show2(pic, logo); });
                }
                function show2(pic, logo) {
                    if (!NAPP.saverOn) return;
                    var next = imgs[cur ^ 1], prev = imgs[cur];
                    next.style.animation = 'none';
                    next.src = pic;
                    whenDecoded(next, function () {
                        if (!NAPP.saverOn) return;
                        // start the drift, then fade the new picture in over the old one (which keeps drifting)
                        void next.offsetWidth;
                        next.style.animation = move + ' ' + (SAVER_SLIDE + 6000) + 'ms linear forwards';
                        next.classList.add('on');
                        prev.classList.remove('on');
                        cur ^= 1;
                        info.classList.remove('in');
                        setTimeout(function () {
                            if (!NAPP.saverOn) return;
                            s.querySelector('.n-saver__label').textContent = list === pool ? L('\u0418\u0437 \u0432\u0430\u0448\u0435\u0433\u043e \u0441\u043f\u0438\u0441\u043a\u0430', 'From your list') : L('\u041f\u043e\u043f\u0443\u043b\u044f\u0440\u043d\u043e\u0435', 'Popular now');
                            var t = s.querySelector('.n-saver__title');
                            t.innerHTML = logo ? '<img src="' + esc(logo) + '" alt="">' : esc(titleOf(d));
                            t.classList.toggle('has-logo', !!logo);
                            s.querySelector('.n-saver__meta').innerHTML = metaHtml(d);
                            if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = 'nBar ' + SAVER_SLIDE + 'ms linear forwards'; }
                            void info.offsetWidth;
                            info.classList.add('in');
                        }, 650);
                        NAPP.saverNext = setTimeout(slide, SAVER_SLIDE);
                    });
                }
                // the text-free picture and the film's logo when TMDB has them; the plain picture otherwise
                var fallback = setTimeout(function () { show(backdrop(d, 'w1280'), ''); }, 2500);
                artFor(d, function (logo, clean0, clean) {
                    clearTimeout(fallback);
                    if (!logo) return show(clean || bigArt(d), '');
                    var li = new Image();
                    li.onload = li.onerror = function () { show(clean || bigArt(d), li.naturalWidth ? logo : ''); };
                    li.src = logo;
                });
            }
            function clock() {
                var t = new Date();
                s.querySelector('.n-saver__time').textContent = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
                try { s.querySelector('.n-saver__date').textContent = t.toLocaleDateString(L('ru-RU', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) {}
            }
            clearInterval(NAPP.saverTick); clearTimeout(NAPP.saverNext);
            slide(); clock();
            NAPP.saverTick = setInterval(clock, 10000);
        }
        if (pool.length >= 3) run(pool);
        else tmdb('trending/all/week', function (j) { run(((j && j.results) || []).filter(function (r) { return r.backdrop_path; }).slice(0, 15)); });
    }
    /* \u2500\u2500 The source engine: which source of a provider (MODS's, BWA, Filmix\u2026) a film starts from \u2500\u2500
       Runs behind the film's picture. The provider's own "Source" list is opened there, read and pressed:
       MODS's own source, then the second and third from Settings (FXpro, ManGo) \u2013 never weighed against each other or the rest \u2013,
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
        s = ' ' + String(s).toLowerCase().replace(/[^a-z\u0430-\u044f0-9]+/g, ' ') + ' ';
        if (/ (4k|uhd|2160p?) /.test(s)) return 2160;
        if (/ (2k|1440p?) /.test(s)) return 1440;
        if (/ (fhd|full hd|1080p?) /.test(s)) return 1080;
        if (/ (hd|720p?) /.test(s)) return 720;
        return / (sd|480p?|360p?) /.test(s) ? 480 : 0;
    }

    /* Dev mode (Settings \u2192 Watching): every decision of the engine, live over the film's picture and then in the player. Names only, never links. */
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
            e.innerHTML = '<b>' + esc(L('\u0420\u0435\u0436\u0438\u043c \u0440\u0430\u0437\u0440\u0430\u0431\u043e\u0442\u0447\u0438\u043a\u0430 \u00b7 \u0432\u044b\u0431\u043e\u0440 \u0438\u0441\u0442\u043e\u0447\u043d\u0438\u043a\u0430', 'Dev mode \u00b7 choosing a source')) + '</b>' + this.log.slice(-14).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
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

    // the order from Settings \u2192 Watching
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
                o.far = (lang ? !/\u0440\u0443\u0441|rus/.test(lang) : /^ua|[( ]ua[) ]?$|^uk/i.test(name)) || /uaflix|eneida|uakino|kinoukr|ashdi|tortuga|uafilm/i.test(name);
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
                DEV.add(l.length + ' sources, in the order they are tried: ' + l.map(function (o) { return o.name + ' ' + (o.said || '?') + (o.q !== o.said && o.said ? '\u2192' + o.q : '') + (o.won ? ' (worked last time)' : '') + (o.weak ? ' (failed lately)' : '') + (o.last ? ' (Fast start: last)' : '') + (o.far ? ' (not Russian)' : '') + (E.tried[o.k] ? ' (tried)' : ''); }).join(', '));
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
            LNT.play.src = E.prov + ' \u00b7 ' + c.name;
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
                var it = (items || []).filter(function (x) { return /\u0441\u0435\u0437\u043e\u043d|season/i.test(words(x)); })[0];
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

    /* \u2500\u2500 The native player (player/, app.lampan.player): the film is drawn straight on the panel, in its own resolution \u2500\u2500
       The page chooses the source and hands the film over in an intent link. The app's window is see-through until its first
       picture, so the film's starting picture stays up; how it ended is asked at http://127.0.0.1:47811/r/<token>.
       The page's timers stand still while the app is in front. LN_NV: the tests' stand-in. */
    // the sound tracks the player looks for, in order: Settings \u2192 Sound language (Same as Language by default),
    // then the film's own language, then the other one. Only tracks that are really in the file can be chosen
    function soundLangs(voice, d) {
        var want = LANG.audio(), orig = (d && d.original_language) || '', out = [];
        if (want === 'orig') want = orig || 'en';
        // a voice-over named "Original" / "ENG" is the film's own sound: that language first
        var l = /\u043e\u0440\u0438\u0433\u0438\u043d\u0430\u043b|original|\beng\b/i.test(voice) ? [orig || 'en', want, 'en', 'ru'] : [want, orig, want === 'ru' ? 'en' : 'ru'];
        l.forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
        return out;
    }
    // subtitles as Lampa's own player settings say: off stays off; on looks for its language (auto = Language)
    function subsWanted() {
        var on = false, lang = '';
        try { on = bool(Lampa.Storage.field('subtitles_start')); lang = String(Lampa.Storage.field('subtitles_lang') || 'auto'); } catch (e) {}
        return { on: on, lang: !lang || lang === 'auto' ? LANG.code() : lang };
    }

    var NV = {
        on: false, data: null,
        // Settings \u2192 Watching \u2192 Lampa N player: the player updates itself from GitHub. Not on this TV: Downloader opens with the
        // player's link and downloads it by itself; no Downloader either: Google Play on Downloader's page.
        update: function () {
            var T = Date.now(), link = 'github.com/aboaghi1989-creator/Lampa/releases/latest/download/lampan-player.apk';
            var steps = [
                'intent://update#Intent;component=app.lampan.player/.UpdateActivity;S.lang=' + L('ru', 'en') + ';S.t=' + T + ';end',
                'intent://' + link + '#Intent;scheme=https;package=com.esaba.downloader;S.t=' + T + ';end',
                'intent://details?id=com.esaba.downloader#Intent;scheme=market;package=com.android.vending;S.t=' + T + ';end'
            ];
            function say(ru, en) { try { Lampa.Noty.show(L(ru, en)); } catch (e) {} }
            Lampa.Storage.set('ln_nv_no', '0');
            (function go(i) {
                if (i >= steps.length) return say('\u0423\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u0435 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435 Downloader \u0438\u0437 Google Play, \u0437\u0430\u0442\u0435\u043c \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u044d\u0442\u0443 \u043a\u043d\u043e\u043f\u043a\u0443 \u0435\u0449\u0451 \u0440\u0430\u0437', 'Install the Downloader app from Google Play, then press this button again');
                if (i === 2) say('\u0423\u0441\u0442\u0430\u043d\u043e\u0432\u0438\u0442\u0435 Downloader, \u0437\u0430\u0442\u0435\u043c \u0441\u043d\u043e\u0432\u0430 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u044d\u0442\u0443 \u043a\u043d\u043e\u043f\u043a\u0443', 'Install Downloader, then press this button again');
                var t0 = Date.now();
                /* the same link twice is not opened again: S.t */
                try { window.location.href = steps[i]; } catch (e) {}
                // nothing opened: the next way. The page's timers stand still while another app is in front.
                setTimeout(function () { if (Date.now() - t0 < 3500 && !document.hidden) go(i + 1); }, 2000);
            })(0);
        },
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
        clean: function (x) { var e = document.createElement('i'); e.innerHTML = String(x || '').replace(/<svg[\s\S]*?<\/svg>/g, ''); return e.textContent.replace(/\s+/g, ' ').trim(); },
        // what changes from one version or episode to another: links, subtitles, places to skip
        part: function (x) {
            var me = this, q = x.quality, list = [], url = x.url, best = 0, cap = qCap();
            if (q && typeof q === 'object') Object.keys(q).forEach(function (n) {
                var u = typeof q[n] === 'object' && q[n] ? q[n].url : q[n], h = parseInt(n, 10) || 0;
                if (typeof u !== 'string' || !u) return;
                list.push({ n: n, u: u });
                if (h > best && h <= cap + 50) { best = h; url = u; }
            });
            return {
                url: url, q: list, reserve: typeof x.url_reserve === 'string' && url === x.url ? x.url_reserve : '', headers: x.headers && typeof x.headers === 'object' ? x.headers : {},
                subs: (x.subtitles && x.subtitles.length ? x.subtitles : []).map(function (s) { return { label: me.clean(s.label || s.name), url: s.url }; }).filter(function (s) { return typeof s.url === 'string'; }),
                segments: x.segments && typeof x.segments === 'object' ? x.segments : {}
            };
        },
        // the biggest file in MB: for a film as in Settings, an episode by its share of two hours
        max: function (min) { var g = GO.direct && SRC.first() ? srcSize() : 0; return g ? Math.round(g * 1000 * (min ? Math.max(.2, min / 120) : 1)) : 0; },
        epInfo: function (ep) {
            var d = NP.d || {}, i = GO.eps && GO.eps.id === d.id && GO.eps[ep.s] ? GO.eps[ep.s][ep.e] : null;
            if (i) { ep.name = i.name || ep.name; ep.text = i.overview || ''; }
            return { s: ep.s, e: ep.e, line: L('\u0421', 'S') + ep.s + L(': \u042d', ': E') + ep.e + (ep.name ? L(' \u00ab' + ep.name + '\u00bb', ' \u201c' + ep.name + '\u201d') : ''), heading: ep.e + '. ' + (ep.name || L('\u0421\u0435\u0440\u0438\u044f ', 'Episode ') + ep.e),
                tag: L(' \u0421', ' S') + ep.s + L(':\u042d', ':E') + ep.e, text: ep.text || d.overview || '', max: this.max(i && i.runtime || 50), short: !GO.direct || !!(i && i.runtime && i.runtime < 5) };
        },
        // the source's own list: the same film in other dubs, or the season's episodes, with links that work at once
        items: function () { return (this.list || []).filter(function (x) { return x && typeof x.url === 'string' && /^http/.test(x.url); }); },
        item: function (s, e) { return this.items().filter(function (x) { return +x.season === +s && +x.episode === +e; })[0] || null; },
        film: function (data, logo) {
            var me = this, d = NP.d || {}, ep = NP.ep, full = GO.full && GO.full.id === d.id ? GO.full : null, tv = !!ep, mine = !!(GO.direct && d.id), age = full ? ageOf(full, tv) : '', l = this.items(), seen = {}, voice = this.clean(data.voice_name), voices = [], dubs = [], queue = [], x, n;
            function bits(html) { return html.replace(/<\/span>/g, '\n').replace(/<[^>]+>/g, '').split('\n').map(me.clean).filter(Boolean); }
            function name(x) { var n = me.clean(x.title) || me.clean(x.voice_name); seen[n] = (seen[n] || 0) + 1; return seen[n] > 1 ? n + ' (' + seen[n] + ')' : n; }
            if (!ep) {
                if (l.length > 1 && !l.some(function (x) { return +x.episode > 0; })) l.slice(0, 40).forEach(function (x) { var n = name(x); voices.push(n); dubs.push(Object.assign({ n: n }, me.part(x))); if (x.url === data.url) voice = n; });
                else if (GO.direct) { voices = GO.voices; voice = GO.voice || voice; }
            } else {
                if (GO.direct) { voices = GO.dubs.map(function (x) { return x.n; }); voice = GO.dub || voice; }
                // the rest of the season: the player goes on by itself
                for (n = 1; n <= 12 && (x = this.item(ep.s, ep.e + n)); n++) queue.push(Object.assign({ pos: x.timeline && x.timeline.time > 10 && x.timeline.percent < 90 ? x.timeline.time : 0 }, this.part(x), this.epInfo({ s: ep.s, e: ep.e + n, name: '' })));
            }
            var o = Object.assign({
                t: this.t, id: d.id ? (tv ? 't' : 'm') + d.id : '', title: titleOf(d) || this.clean(data.title), logo: logo || '', line: '', heading: '', tag: '',
                meta: bits(metaHtml(full || d) + (full ? lengthBits(full, tv).filter(function (x) { return x.indexOf('n-age') < 0; }).join('') : '')), age: /^\d+$/.test(age) ? age + '+' : age, ageWhy: full && age ? ageWhy(full, tv) : '', text: d.overview || '',
                pos: GO.at != null && GO.direct ? GO.at : NP.resume || 0, max: this.max(0), hdr: String(field('ln_hdr') || 'std'), voices: voices, voice: voice, dubs: dubs, queue: queue,
                lang: soundLangs(voice, full || d), cam: CAM.test((GO.direct ? GO.line || '' : '') + ' ' + (data.voice_name || '') + ' ' + String(data.title || '').split(titleOf(d) || '\u0000').join(' ')), subsOn: subsWanted().on, subLang: subsWanted().lang, episodes: !!(ep && mine), moreLike: mine,
                more: !!(GO.direct && SRC.more()), wait: GO.direct && SRC.first() ? 45 : 0, min: GO.direct ? SRC.floor() : 0, short: !GO.direct || !!(full && full.runtime && full.runtime < 5), ru: L('ru', 'en') === 'ru', ui: LANG.code()
            }, this.part(data), ep ? this.epInfo(ep) : {});
            this.cam = o.cam;
            // is there anything after the source's list: the next season
            if (ep && GO.direct) { n = NP.ep; NP.ep = { s: ep.s, e: ep.e + queue.length }; o.tail = !!NP.after(); NP.ep = n; }
            else o.tail = !queue.length && !GO.direct && !!this.following();
            o.next = queue.length > 0 || o.tail;
            if (d.id) o.inList = inList(d);
            if (DEV.on()) o.dev = this.dev(data, o);
            // what Android can hand over in one go
            while (encodeURIComponent(JSON.stringify(o)).length > 600000 && (o.queue.length || o.dubs.length)) { if (o.queue.length) { o.queue = o.queue.slice(0, Math.floor(o.queue.length / 2)); o.tail = true; } else o.dubs = []; }
            return o;
        },
        dev: function (data, o) {
            var me = this, E = SRC.E, c = GO.direct && E && E.cur, v = data.voiceovers, pl = this.list, n = pl && pl.length;
            DEV.add('Link: ' + (o.q.length ? o.q.map(function (x) { return x.n; }).join(', ') : 'one quality') + ' \u00b7 ' + (v && v.length ? v.length + ' dubs: ' + v.slice(0, 12).map(function (x) { return [x.language, x.name, x.label, x.title].filter(Boolean).join(' '); }).join(', ') : 'no list of dubs') + ' \u00b7 ' + o.subs.length + ' subtitles' + (n ? ' \u00b7 list of ' + n + ' (' + typeof pl[Math.min(1, n - 1)].url + ')' : ''));
            DEV.add('Named: ' + [me.clean(data.title), me.clean(data.voice_name), me.clean(data.source || data.balanser)].join(' ; ') + (data.translate && data.translate.tracks ? ' \u00b7 tracks: ' + data.translate.tracks.map(function (x) { return [x.language, x.label].filter(Boolean).join(' '); }).join(', ') : ''));
            if (o.voices.length) DEV.add('Dubs: ' + o.voices.join(', '));
            if (data.thumbnails_vtt) DEV.add('Small pictures: ' + typeof data.thumbnails_vtt + ' ' + String(data.thumbnails_vtt.length || ''));
            if (o.queue.length) DEV.add('Ready for later: ' + o.queue.length + ' episodes');
            return [(GO.direct && E ? E.prov + ' \u2192 ' : '') + (c ? c.name : o.title), c ? (c.said ? 'Promised ' + c.said + 'p' : 'No quality promised') + (SRC.first() ? ', first in your order' : '') : 'Not chosen by the engine', 'Dub: ' + (o.voice || 'not named by the source')].concat(DEV.log.slice(-30));
        },
        send: function (data, logo) {
            if (!this.on || this.data !== data) return;
            for (var a = 'abcdefghijklmnopqrstuvwxyz0123456789', i = 0; i < 24; i++) this.t += a.charAt(Math.floor(Math.random() * 36));
            var o = this.film(data, logo), n;
            LNT.play = LNT.play || {}; LNT.play.how = 'native';
            this.hadList = o.inList;
            this.heard = null; this.away = 0; this.slept = this.woke = false; this.at = Date.now();
            // if the page itself dies behind the film, the place is picked up at the next start
            this.voice = o.voice; n = {}; this.items().forEach(function (x) { if (+x.episode > 0 && x.timeline && x.timeline.hash) n[x.season + ':' + x.episode] = x.timeline.hash; });
            if (data.timeline && data.timeline.hash) Lampa.Storage.set('ln_nv_open', { t: this.t, h: data.timeline.hash, q: n });
            if (window.LN_NV) window.LN_NV.launch(o);
            else try { window.location.href = 'intent://film#Intent;component=app.lampan.player/.PlayerActivity;S.film=' + encodeURIComponent(JSON.stringify(o)) + ';end'; } catch (e) {}
            this.poll(300);
        },
        // the page's timers stood still: the player was in front
        beat: function () { var t = Date.now(); if (t - this.at > 6000) this.slept = true; this.at = t; },
        poll: function (ms) {
            var me = this, t = this.t;
            clearTimeout(this.pollT);
            this.pollT = setTimeout(function () {
                if (!me.on || me.t !== t) return;
                me.beat();
                var heard = false;
                function got(r) {
                    if (heard || !me.on || me.t !== t) return;
                    heard = true; me.beat();
                    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                    if (r && r.state === 'end') return me.end(r);
                    // read back after the player was gone (`kept` since player 1.14): the film stopped there
                    if (r && r.state === 'play' && (r.kept || me.woke && !(r.v > 13))) return me.end(Object.assign({}, r, { state: 'end', end: 'user' }));
                    if (r && r.state === 'play') {
                        me.n = 0; me.heard = r;
                        if (Lampa.Storage.get('ln_nv_ok', '') != 1) Lampa.Storage.set('ln_nv_ok', 1);
                        if (r.v && Lampa.Storage.get('ln_nv_ver', '') != r.v) Lampa.Storage.set('ln_nv_ver', r.v);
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
        // it answered on this TV before
        known: function () { return !!Lampa.Storage.get('ln_nv_ver', ''); },
        // opened without a film, the player only reads its last report back from the disk and closes: nothing is seen of it
        wake: function () {
            if (window.LN_NV) { if (window.LN_NV.wake) window.LN_NV.wake(); return; }
            try { window.location.href = 'intent://film#Intent;component=app.lampan.player/.PlayerActivity;S.film=%7B%7D;S.t=' + Date.now() + ';end'; } catch (e) {}
        },
        // no answer any more: it crashed or the TV closed it in the middle of a film, or it isn't on this TV at all
        lost: function () {
            var r = this.heard, ok = Lampa.Storage.get('ln_nv_ok', '') == 1;
            if (this.known() && !this.woke) {
                // it was in front and is gone: where was the film? Never another player for this
                if (r || this.slept) { this.woke = true; this.n = 0; DEV.add('The player closed by itself: its last report'); this.wake(); return this.poll(500); }
                // a busy TV may still be starting it
                if (this.n < 40) return this.poll(250);
            }
            if (r) return this.end(Object.assign({}, r, { state: 'end', end: 'user' }));
            this.on = false;
            if (ok) Lampa.Storage.set('ln_nv_ok', 0); else Lampa.Storage.set('ln_nv_no', String(Date.now()));
            LNT.play.how = 'native player missing'; DEV.add('The native player doesn\u2019t answer: the player app'); NP.toApp = true; Lampa.Player.play(this.data);
        },
        ask: function (t, cb) {
            if (window.LN_NV) return window.LN_NV.ask(t, cb);
            try { var n = new Lampa.Reguest(); n.timeout(1500); n.native('http://127.0.0.1:47811/r/' + t, cb, function () { cb(null); }, false, { dataType: 'text' }); } catch (e) { cb(null); }
        },
        // at start-up: a film that was running when the page went away
        recover: function () {
            var me = this, o = store('ln_nv_open'), n = 0, woke = false;
            if (!window.AndroidJS && !window.LN_NV) return;
            if (!o.t) return;
            function done() { if (store('ln_nv_open').t === o.t) Lampa.Storage.set('ln_nv_open', {}); }
            (function go() { me.ask(o.t, function (r) {
                if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
                if (!r) {
                    // the TV closed the player too
                    if (++n > 12 || !me.known()) return done();
                    if (n > 1 && !woke && !me.on) { woke = true; me.wake(); }
                    return setTimeout(go, 600);
                }
                // the film is still on, in front of the new page
                if (r.state === 'play' && r.v > 13 && !r.kept) setTimeout(go, 5000); else done();
                (r.done || []).concat(r).forEach(function (x) {
                    var h = x.s && o.q && o.q[x.s + ':' + x.e] || (x === r && !r.moved ? o.h : '');
                    if (h && x.dur > 0 && x.pos > 10) try { Lampa.Timeline.update({ hash: h, percent: Math.min(x === r ? 99 : 100, Math.round(x.pos / x.dur * 100)), time: x.pos, duration: x.dur }); } catch (e) {}
                });
            }); })();
        },
        // the next one of the source's own list (a film opened on the source's page, not by Lampa N)
        following: function () {
            var l = this.list, u = this.data && this.data.url, i;
            // the same film in other dubs is no next one
            if (!l || !l.length || l.some(function (x) { return x.voice_name; }) && !l.some(function (x) { return +x.episode > 0; })) return null;
            for (i = 0; i < l.length - 1; i++) if (l[i].url === u || (l[i].title && l[i].title === this.data.title)) return typeof l[i + 1].url === 'string' ? l[i + 1] : null;
            return null;
        },
        save: function (tl, pos, dur, done) {
            if (!tl || !(dur > 0)) return;
            var p = done ? 100 : Math.min(99, Math.round(pos / dur * 100)), at = done ? dur : pos;
            tl.percent = p; tl.time = at; tl.duration = dur;
            try { if (tl.handler) tl.handler(p, at, dur); else if (tl.hash) Lampa.Timeline.update({ hash: tl.hash, percent: p, time: at, duration: dur }); } catch (e) {}
        },
        end: function (r) {
            var me = this, data = this.data, d = NP.d, ep = NP.ep, done = r.end === 'next' && r.dur && r.pos > r.dur * .85 || r.end === 'ended', next = r.end === 'next' && !GO.direct ? this.following() : null, x;
            this.on = false; clearTimeout(this.pollT); Lampa.Storage.set('ln_nv_open', {});
            // the player's version also from its last answer: on some TVs (Chromecast) Lampa's timers stand still while it plays, so its 'playing' answers are never read
            if (r.v && Lampa.Storage.get('ln_nv_ver', '') != r.v) Lampa.Storage.set('ln_nv_ver', r.v);
            if (r.v && Lampa.Storage.get('ln_nv_ok', '') != 1) Lampa.Storage.set('ln_nv_ok', 1);
            LNT.play = LNT.play || {};
            if (r.shown) qPlayed(d, r.fmt, this.cam);
            LNT.play.fmt = r.fmt; if (r.shown) { LNT.play.ms = r.ms; LNT.play.fa = r.frames + r.lost; LNT.play.fd = r.lost; }
            // the player went on to later episodes by itself
            if (r.moved && ep && r.e) {
                (r.done || []).forEach(function (q) { var i = me.item(q.s, q.e), t = i && i.timeline || (q.e === ep.e && q.s === ep.s ? data.timeline : null); me.save(t, q.pos, q.dur, q.pos > q.dur * .85); });
                x = this.item(r.s, r.e);
                if (x) { data = this.data = x; try { if (x.callback) x.callback(); } catch (e) {} }
                ep = NP.ep = { s: r.s, e: r.e, name: '', text: '' }; this.epInfo(ep);
                if (GO.direct) GO.ctx = { season: r.s, episode: r.e, name: ep.name };
            }
            if (r.shown || r.again) this.save(data.timeline, r.pos, r.dur, done);
            if (r.fit && d && d.id) { var ft = store('ln_fit'); ft[d.id] = { n: normName(r.fit), size: srcSize(), t: Date.now() }; storeSet('ln_fit', ft, 100); }
            if (r.voice && r.voice !== this.voice && r.voice !== r.fit && d && d.id) GO.keepVoice(r.voice);
            // a series keeps the dub it played in: the next episodes and any source taking over look for the same one
            else if (r.shown && ep && d && d.id && (r.voice || this.voice)) GO.keepVoice(r.voice || this.voice, true);
            if (d && d.id && this.hadList != null && r.inList !== this.hadList && inList(d) !== r.inList) toggleList(d);
            if (r.shown && r.end !== 'fail') SRC.good(r.height);
            var from = GO.at; GO.at = null;
            if (!GO.direct || !GO.obj) {
                GO.done();
                if (next) Lampa.Player.play(next.playlist ? next : Object.assign({}, next, { playlist: data.playlist }));
                else if (r.end === 'fail') try { Lampa.Noty.show(L('\u0412\u0438\u0434\u0435\u043e \u043d\u0435 \u0432\u043e\u0441\u043f\u0440\u043e\u0438\u0437\u0432\u043e\u0434\u0438\u0442\u0441\u044f', 'This video can\u2019t be played')); } catch (e) {}
                return;
            }
            // an episode from the source's list whose link is too old: a fresh one from the same source
            if (r.end === 'fail' && r.moved && !r.shown && r.why !== 'too big') return GO.goTo({ season: ep.s, episode: ep.e, name: ep.name });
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
                    // the list is open already (the episode was picked there): it moves to where the player stopped
                    if (NAPP.eps.classList.contains('on')) { if (ep && NAPP.eps.n_goto && NAPP.eps.n_show && NAPP.eps.n_show.id === d.id) NAPP.eps.n_goto(ep.s, ep.e); return; }
                    if (pg && r.end === 'more') return openMore(pg, pg.n_data);
                    if (pg && pg.n_full) return openEps(pg.n_full, ep ? { s: ep.s, e: ep.e } : null);
                    if (++n < 50) setTimeout(wait, 100);
                })();
            });
        }
    };


    /* \u2500\u2500 Direct play: a film or an episode starts from Lampa N without showing a source's page \u2500\u2500
       The source (MODS's, Filmix, BWA, Online\u2026) still opens and works, behind the film's picture and a ring;
       GO presses the right line there. If it can't, the user is back in Lampa N with a choice. */
    function srcName() { var v = (LN_PARAMS.ln_play_src.values || {})[playSource()]; return v || playSource(); }
    function normName(s) { return String(s || '').toLowerCase().replace(/\u0451/g, '\u0435').replace(/[^a-z\u0430-\u044f0-9]+/g, ' ').trim(); }
    // a dub's own name, without the words every dub has: "MVO [NewStudio]" and "NewStudio" are the same dub
    var DUB_WORDS = ' mvo dvo avo vo rus ru eng en ukr ua \u043c\u043d\u043e\u0433\u043e\u0433\u043e\u043b\u043e\u0441\u044b\u0439 \u043c\u043d\u043e\u0433\u043e\u0433\u043e\u043b\u043e\u0441\u0430\u044f \u043c\u043d\u043e\u0433\u043e\u0433\u043e\u043b\u043e\u0441\u043e\u0435 \u0434\u0432\u0443\u0445\u0433\u043e\u043b\u043e\u0441\u044b\u0439 \u0434\u0432\u0443\u0445\u0433\u043e\u043b\u043e\u0441\u0430\u044f \u043e\u0434\u043d\u043e\u0433\u043e\u043b\u043e\u0441\u044b\u0439 \u043e\u0434\u043d\u043e\u0433\u043e\u043b\u043e\u0441\u0430\u044f \u0437\u0430\u043a\u0430\u0434\u0440\u043e\u0432\u044b\u0439 \u0437\u0430\u043a\u0430\u0434\u0440\u043e\u0432\u0430\u044f \u043f\u0440\u043e\u0444\u0435\u0441\u0441\u0438\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u043f\u0440\u043e\u0444\u0435\u0441\u0441\u0438\u043e\u043d\u0430\u043b\u044c\u043d\u0430\u044f \u043b\u044e\u0431\u0438\u0442\u0435\u043b\u044c\u0441\u043a\u0438\u0439 \u043b\u044e\u0431\u0438\u0442\u0435\u043b\u044c\u0441\u043a\u0430\u044f \u043e\u0437\u0432\u0443\u0447\u043a\u0430 \u043e\u0437\u0432\u0443\u0447\u0430\u043d\u0438\u0435 \u043f\u0435\u0440\u0435\u0432\u043e\u0434 ac3 eac3 aac dts truehd atmos kbps ch ';
    function dubKey(s) { return normName(s).split(' ').filter(function (w) { return w && DUB_WORDS.indexOf(' ' + w + ' ') < 0 && !/^\d+$/.test(w); }).join(' '); }
    function sameDub(a, b) {
        if (!a || !b) return false;
        if (normName(a) === normName(b)) return true;
        var x = dubKey(a), y = dubKey(b), s = x.length < y.length ? x : y, l = s === x ? y : x;
        return !!s && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0;
    }
    // Ukrainian sound: only when there is nothing else (Tony). "+UKR" is a Russian dub with a Ukrainian track besides
    function isUkr(s) { s = String(s || ''); return /\u0443\u043a\u0440\u0430|\u0443\u043a\u0440\u0430\u0457\u043d|ukr|(^|[^a-z])ua([^a-z]|$)/i.test(s) && !/\+\s*(ukr|\u0443\u043a\u0440|ua)/i.test(s); }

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
        mark: function (w) { if (w === 'page') DEV.add('The source\u2019s page is open'); if (LNT.play && LNT.play.t) LNT.play.t.push(w + ' ' + ((Date.now() - this.tf) / 1000).toFixed(1)); },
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
                m = e ? e.textContent.match(/(\d+)/) : this.label(files[i]).match(/(?:\u0441\u0435\u0440\u0438\u044f|episode|e)\s*(\d+)/i);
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
            if (/\u0434\u0443\u0431\u043b|dub|\u043f\u0438\u0444\u0430\u0433\u043e\u0440|\u043d\u0435\u0432\u0430\u0444\u0438\u043b\u044c\u043c|\u043c\u043e\u0441\u0444\u0438\u043b\u044c\u043c|\u043f\u0440\u043e\u0434\u0443\u0431\u043b\u044f\u0436|red head|\brhs\b|iyuno|sdi media|netflix|\u043d\u0435\u0442\u0444\u043b\u0438\u043a\u0441/i.test(n)) s += 60;
            if (/lostfilm|newstudio|tvshows|hdrezka|rezka|\u043a\u0443\u0431\u0438\u043a|\u043a\u0443\u0440\u0430\u0436|coldfilm|jask|alexfilm|\u0430\u043c\u0435\u0434\u0438\u0430|amedia|baibako/i.test(n)) s += 30;
            // Russian sound: original voice-overs go down; English or original sound: they come first
            if (/\u043e\u0440\u0438\u0433\u0438\u043d\u0430\u043b|original|\beng\b/i.test(n)) s += LANG.audio() === 'ru' ? -80 : 400;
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
            var R = tile.closest('.activity') || document, txt = (this.label(tile) + ' ' + $(R).find('.filter--filter').text()), m = txt.match(/(?:\u0441\u0435\u0437\u043e\u043d|season|s)\s*(\d+)/i) || txt.match(/(\d+)\s*(?:\u0441\u0435\u0437\u043e\u043d|season)/i);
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
            // a version's name ("[+UKR, DV] \u0414\u0443\u0431\u043b\u044f\u0436") is on its line in pieces
            function is(t, name) { var w = ' ' + normName(words(t)) + ' '; return !!name && (normName(me.label(t)) === name || name.split(' ').every(function (x) { return w.indexOf(' ' + x + ' ') >= 0; })); }
            this.voices = files.map(function (t) { return me.label(t); }); var why = [];
            files.forEach(function (t, i) {
                var n = normName(me.label(t)), w = words(t), l = w.toLowerCase(), s = -i + qOf(w) / 10;
                if (is(t, saved['m' + me.d.id])) s += 1000;
                if (n && n === saved.last) s += 300;
                // the version that was small enough last time
                if (SRC.first() && size && fit && fit.size === size && is(t, fit.n)) s += 1500;
                var gb = w.match(/(\d+(?:[.,]\d+)?)\s*(gb|\u0433\u0431|tb|\u0442\u0431)/i);
                if (gb && size && parseFloat(gb[1].replace(',', '.')) * (/t|\u0442/i.test(gb[2]) ? 1000 : 1) > size) s -= 2500;
                if (CAM.test(w)) s -= 600;
                if (/\u0434\u0443\u0431\u043b|dub/.test(l)) s += 40;
                if (/\u0434\u0443\u0431\u043b|dub/.test(n)) s += 20;
                if (/\u043e\u0440\u0438\u0433\u0438\u043d\u0430\u043b|original|\beng\b/.test(n)) s += LANG.audio() === 'ru' ? -80 : 400;
                // Ukrainian only; "+UKR" is the dub with a Ukrainian track besides: more languages
                if (/\u0443\u043a\u0440\u0430|ukr/.test(n) && !/\+\s*(ukr|\u0443\u043a\u0440)/i.test(me.label(t) + ' ' + w)) s -= 3000;
                // sound the web view can't decode by itself; at equal quality the AAC one is safer
                if (!NV.can() && /ac3|ac-3|eac3|dts|truehd/.test(l) && !/aac/.test(l)) s -= 30;
                why.push(me.label(t) + ' ' + Math.round(s));
                if (s > top) { top = s; best = t; }
            });
            DEV.add('Remembered dub: ' + (saved['m' + me.d.id] || '\u2013') + ', last one: ' + (saved.last || '\u2013') + ' \u00b7 scores: ' + why.join(', '));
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
            l.forEach(function (x) { var w = words(x); if (!/https?:|stream|\u043f\u043e\u0442\u043e\u043a|\u0441\u0441\u044b\u043b\u043a|link|\u0441\u0435\u0440\u0432\u0435\u0440|server|\d{3,4}p/i.test(w)) return; var n = qOf(w.replace(/https?:\S+/g, '')); if (n > q) { q = n; top = x; } });
            if (!top) return false;
            DEV.add('The source asks which link: ' + l.map(function (x) { return words(x).replace(/https?:\S+/g, '').trim(); }).join(', ') + ' \u2192 ' + words(top).replace(/https?:\S+/g, '').trim());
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
                if (Lampa.Parser && Lampa.Torrent) items.push({ title: L('\u0422\u043e\u0440\u0440\u0435\u043d\u0442\u044b', 'Torrents'), go: 't' });
                if (why !== 'none') items.unshift({ title: L('\u041f\u043e\u043f\u0440\u043e\u0431\u043e\u0432\u0430\u0442\u044c \u0435\u0449\u0451 \u0440\u0430\u0437', 'Try again'), go: 'a' });
                items.push({ title: L('\u041e\u0442\u043a\u0440\u044b\u0442\u044c ', 'Open ') + name, go: 'p' }, { title: L('\u041d\u0430\u0437\u0430\u0434', 'Back'), go: '' });
                function back() { Lampa.Controller.toggle('content'); }
                Lampa.Select.show({
                    title: why === 'none' ? L('\u0424\u0438\u043b\u044c\u043c \u043d\u0435 \u043d\u0430\u0448\u0451\u043b\u0441\u044f', 'Not found') : why === 'play' ? L('\u0412\u0438\u0434\u0435\u043e \u043d\u0435 \u0432\u043e\u0441\u043f\u0440\u043e\u0438\u0437\u0432\u043e\u0434\u0438\u0442\u0441\u044f', 'This video can\u2019t be played') : name + L(' \u043d\u0435 \u043e\u0442\u0432\u0435\u0447\u0430\u0435\u0442', ' isn\u2019t answering'), items: items, onBack: back,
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

    /* \u2500\u2500 The player: Lampa's own video engine (sources, streams, tracks, subtitles, saved position, next episode)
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
            this.q('.n-pl__name span').textContent = ep ? L('\u0421', 'S') + ep.s + L(': \u042d', ': E') + ep.e + (ep.name ? L(' \u00ab' + ep.name + '\u00bb', ' \u201c' + ep.name + '\u201d') : '') : '';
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
                if (GO.direct && GO.obj) { GO.on = true; GO.fail('play'); } else { try { Lampa.Noty.show(L('\u0412\u0438\u0434\u0435\u043e \u043d\u0435 \u0432\u043e\u0441\u043f\u0440\u043e\u0438\u0437\u0432\u043e\u0434\u0438\u0442\u0441\u044f', 'This video can\u2019t be played')); } catch (e) {} GO.done(); }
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
            ic(PI.back, L('\u041d\u0430\u0437\u0430\u0434', 'Back'), function () { me.info(); });
            ic(PI.again, L('\u0421\u043d\u0430\u0447\u0430\u043b\u0430', 'Start again'), function () { me.restart(); });
            if (this.canNext()) ic(PI.next, L('\u0421\u043b\u0435\u0434. \u0441\u0435\u0440\u0438\u044f', 'Next episode'), function () { me.next(false); });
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
        // "01. \u0414\u0443\u0431\u043b\u044f\u0436. \u041f\u0438\u0444\u0430\u0433\u043e\u0440 (RUS)" -> "\u0414\u0443\u0431\u043b\u044f\u0436. \u041f\u0438\u0444\u0430\u0433\u043e\u0440"; another language's code stays
        trackName: function (t, i) {
            var l = String(t.label || t.name || '').replace(/^\s*\d+\s*[.)]\s*/, '').replace(/\s*#\d+/, '').trim(), g = String(t.language || '').trim();
            var n = l.replace(/\s*\((rus?|\u0440\u0443\u0441)\)\s*$/i, '').trim() || l;
            if (g && n && n.toLowerCase().indexOf(g.toLowerCase()) < 0 && !/^(ru|rus|und|\d+)$/i.test(g)) n = g + ' \u00b7 ' + n;
            return n || g || L('\u0414\u043e\u0440\u043e\u0436\u043a\u0430 ', 'Track ') + (i + 1);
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
            var me = this, re = L('ru', 'en') === 'ru' ? /rus|\u0440\u0443\u0441|^ru/i : /eng|^en/i, full = this.subs.filter(function (s, i) { return !/forced|\u0444\u043e\u0440\u0441/i.test(me.trackName(s, i)); });
            return full.filter(function (s, i) { return re.test((s.language || '') + ' ' + me.trackName(s, i)); })[0] || full[0] || this.subs[0];
        },
        pickSub: function (s) { this.setSub(s); this.pref('s', s ? normName(this.trackName(s, this.subs.indexOf(s))) : '-'); },
        subList: function () {
            var me = this, cur = this.subOn();
            if (!this.subs.length) return [];
            return [{ name: L('\u0412\u044b\u043a\u043b.', 'Off'), on: !cur, go: function () { me.pickSub(null); } }].concat(this.subs.map(function (s, i) { return { name: me.trackName(s, i), on: s === cur, go: function () { me.pickSub(s); } }; }));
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
            var base = cur ? cur.name : GO.direct && GO.voice ? GO.voice : L('\u041e\u0441\u043d\u043e\u0432\u043d\u043e\u0439 \u0437\u0432\u0443\u043a', 'Main audio'), w = L(' \u0441 \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u0430\u043c\u0438', ' with subtitles');
            chip(ICONS.check + '<span>' + esc(base + (sub ? w : '')) + '</span>', function () { me.toggle(); }, true);
            if (this.subs.length) chip('<span>' + esc(base + (sub ? '' : w)) + '</span>', use({ go: function () { me.pickSub(sub ? null : me.lastSub || me.bestSub()); } }));
            au.filter(function (a) { return !a.on; }).slice(0, 3 - n).forEach(function (a) { chip('<span>' + esc(a.name) + '</span>', use(a)); });
            if (au.length > 1 || this.subs.length || this.qual().length > 1) chip('<span>' + esc(L('\u0414\u0440\u0443\u0433\u0438\u0435\u2026', 'Other\u2026')) + '</span>', function () { me.side(); });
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
                if (cut < list.length) { var m = add({ name: L('\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0435\u0449\u0435 (', 'Show more (') + (list.length - cut) + ')', more: 1 }); m.n_o.go = function () { var n = m; $(box).find('.is-cut[data-k="' + key + '"]').removeClass('is-cut'); n.parentNode.removeChild(n); me.li = Math.max(0, me.li - 1); me.sidePaint(); return 'stay'; }; }
                function add(o, hide) { var e = document.createElement('div'); e.className = 'n-pl__li' + (o.on ? ' is-on' : '') + (hide ? ' is-cut' : ''); e.setAttribute('data-k', key); e.innerHTML = (o.more ? '' : ICONS.check) + '<span>' + esc(o.name) + '</span>'; e.n_o = o; box.appendChild(e); return e; }
            }
            box.innerHTML = ''; box.style.transform = '';
            part('s', L('\u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044b', 'Subtitles'), this.subList());
            part('a', L('\u0410\u0443\u0434\u0438\u043e', 'Audio'), this.audio());
            part('q', L('\u041a\u0430\u0447\u0435\u0441\u0442\u0432\u043e', 'Quality'), this.qual());
            if (!box.children.length) { box.innerHTML = '<h3>' + esc(L('\u0423 \u044d\u0442\u043e\u0433\u043e \u0432\u0438\u0434\u0435\u043e \u043e\u0434\u043d\u0430 \u0434\u043e\u0440\u043e\u0436\u043a\u0430', 'This video has one track')) + '</h3>'; }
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
            var rows = [[L('\u0420\u0430\u0437\u043c\u0435\u0440', 'Size'), [['small', size === 'small'], ['normal', size === 'normal'], ['large', size === 'large']]], [L('\u0421\u0442\u0438\u043b\u044c', 'Style'), [['plain', !back && !stroke], ['stroke', stroke && !back], ['back', back]]]];
            this.q('.n-pl__style p').textContent = L('\u0422\u0430\u043a \u0431\u0443\u0434\u0443\u0442 \u0432\u044b\u0433\u043b\u044f\u0434\u0435\u0442\u044c \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044b', 'Your subtitles will look like this');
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
                (ep ? '<h3>' + esc(ep.e + '. ' + (ep.name || L('\u0421\u0435\u0440\u0438\u044f ', 'Episode ') + ep.e)) + '</h3>' : '') + '<p>' + esc((ep && ep.text) || (d && d.overview) || '') + '</p><div class="n-pl__im"></div>';
            try { putLogo(box.querySelector('.n-pl__ititle'), d, function () { return me.mode === 'info'; }); } catch (e) {}
            var m = box.querySelector('.n-pl__im'), tag = ep ? L(' \u0421', ' S') + ep.s + L(':\u042d', ':E') + ep.e : '';
            function it(svg, name, go) { var e = document.createElement('div'); e.className = 'n-mi'; e.innerHTML = svg + '<span>' + esc(name) + '</span>'; e.n_go = go; m.appendChild(e); return e; }
            it(PI.play, L('\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c', 'Resume') + tag, function () { me.playFilm(); me.set(''); clearTimeout(me.ageT); me.ageT = setTimeout(function () { me.age(); }, 1000); });
            it(PI.again, L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0441\u043d\u0430\u0447\u0430\u043b\u0430', 'Watch from the beginning'), function () { me.restart(); });
            var pg = GO.direct && overOn() && NAPP.over.querySelector('.n-dp');
            if (ep && pg && pg.n_full) it(ICONS.eps, L('\u042d\u043f\u0438\u0437\u043e\u0434\u044b \u0438 \u0434\u0440\u0443\u0433\u043e\u0435', 'Episodes & more'), function () { me.leave(function () { if (overOn() && !NAPP.eps.classList.contains('on')) openEps(pg.n_full, { s: ep.s, e: ep.e }); }); });
            if (pg && pg.n_data) it(ICONS.like, L('\u041f\u043e\u0445\u043e\u0436\u0435\u0435', 'More like this'), function () { me.leave(function () { if (overOn()) openMore(pg, pg.n_data); }); });
            it(ICONS.cc || PI.gear, L('\u0410\u0443\u0434\u0438\u043e \u0438 \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044b', 'Audio & subtitles'), function () { me.side('info'); });
            if (d && d.id) var li = it('', '', function () { toggleList(d); lab(); });
            function lab() { var on = inList(d); li.innerHTML = (on ? ICONS.check : ICONS.plus) + '<span>' + esc(on ? L('\u0412 \u043c\u043e\u0451\u043c \u0441\u043f\u0438\u0441\u043a\u0435', 'In My list') : L('\u0414\u043e\u0431\u0430\u0432\u0438\u0442\u044c \u0432 \u041c\u043e\u0439 \u0441\u043f\u0438\u0441\u043e\u043a', 'Add to My list')) + '</span>'; }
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
            box.innerHTML = '<div class="n-pl__chip">' + esc(L('\u0421\u043c\u043e\u0442\u0440\u0435\u0442\u044c \u0442\u0438\u0442\u0440\u044b', 'Watch credits')) + '</div><div class="n-pl__chip is-f"><i></i>' + PI.play + '<span>' + esc(L('\u0421\u043b\u0435\u0434\u0443\u044e\u0449\u0430\u044f \u0441\u0435\u0440\u0438\u044f', 'Next episode')) + '</span></div>';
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
            e.querySelector('b').textContent = L('\u0412\u043e\u0437\u0440\u0430\u0441\u0442\u043d\u0430\u044f \u043a\u0430\u0442\u0435\u0433\u043e\u0440\u0438\u044f ', 'Age rating ') + (/^\d+$/.test(a) ? a + '+' : a);
            e.querySelector('span').textContent = ageWhy(f, !!this.ep);
            e.classList.add('on');
            clearTimeout(this.ageOffT);
            this.ageOffT = setTimeout(function () { me.ageOff(); }, 5000);
        },
        ageOff: function () { clearTimeout(this.ageOffT); this.q('.n-pl__age').classList.remove('on'); }
    };
    /* \u2500\u2500 App shell: a Lampa screen that hosts everything above \u2500\u2500 */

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
        document.documentElement.style.setProperty('--ln-watching', JSON.stringify(L('\u0412\u044b \u0441\u043c\u043e\u0442\u0440\u0438\u0442\u0435', "You're watching")));
    }

    // a new language (Settings \u2192 Language): what was fetched or drawn in the old one goes, the top bar
    // and the screen in front are made again at once; no restart
    LANG.redo.push(function () {
        NAPP.cache = {}; NAPP.tr = {}; NAPP.heroPick = null; NAPP.tabHero = {};
        try { localStorage.removeItem('ln_hero_cache'); } catch (e) {}
        try { TOP.loaded = 0; } catch (e) {}
        document.documentElement.style.setProperty('--ln-watching', JSON.stringify(L('\u0412\u044b \u0441\u043c\u043e\u0442\u0440\u0438\u0442\u0435', "You're watching")));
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
            if (Lampa.Activity.active() === was) Lampa.Activity.replace({ url: '', title: L('\u0413\u043b\u0430\u0432\u043d\u0430\u044f', 'Home'), component: 'main', source: Lampa.Storage.field('source'), page: 1 });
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


    /* \u2500\u2500 MODS's pages in the approved preview design (artboards MODS and MODSVoice) \u2500\u2500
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
            if (g.length) bits.push(g.join(' \u00b7 '));
            if (d.runtime > 0) bits.push(Math.floor(d.runtime / 60) ? Math.floor(d.runtime / 60) + L(' \u0447 ', ' h ') + (d.runtime % 60) + L(' \u043c\u0438\u043d', ' min') : d.runtime + L(' \u043c\u0438\u043d', ' min'));
            else if (d.number_of_seasons > 0) bits.push(d.number_of_seasons + ' ' + L('\u0441\u0435\u0437.', d.number_of_seasons > 1 ? 'seasons' : 'season'));
            return bits.map(esc).join('<i>\u2022</i>');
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
                // series: the title block in place of MODS's poster; MODS's "Watch \u00b7 S2 E3" stays under it
                var th = ex.querySelector('.explorer-card__head-img');
                if (th) {
                    var tsrc = ((ex.querySelector('.filter--sort > div') || {}).textContent || '').trim();
                    if (/^mods/i.test(tsrc)) tsrc = '';
                    var tmt = th.querySelector('.ln-mt');
                    if (!tmt) { tmt = document.createElement('div'); tmt.className = 'ln-mt'; th.insertBefore(tmt, th.firstChild); }
                    var thtml = '<div class="ln-mt__k">' + "MODS's" + (tsrc ? ' \u00b7 ' + esc(tsrc) : '') + '</div><div class="ln-mt__t">' + esc(titleOf(d) || '') + '</div><div class="ln-mt__m">' + this.meta(d) + '</div>';
                    if (tmt.n_html !== thtml) { tmt.innerHTML = thtml; tmt.n_html = thtml; }
                    // MODS's "Watch \u00b7 S2 E3" in the page's flow under the title (its own place is outside the screen here)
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
            var kick = voices ? "MODS's" + (src2 ? ' \u00b7 ' + src2 : '') : L('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435, \u0433\u0434\u0435 \u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c', 'Choose where to watch');
            if (head) {
                var mt = head.querySelector('.ln-mt');
                if (!mt) { mt = document.createElement('div'); mt.className = 'ln-mt'; head.appendChild(mt); }
                var html = '<div class="ln-mt__k">' + (voices ? '' : '<b>N</b>') + esc(kick) + '</div><div class="ln-mt__t">' + esc(titleOf(d) || '') + '</div>' +
                    (voices ? '<div class="ln-mt__h">' + esc(L('\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043e\u0437\u0432\u0443\u0447\u043a\u0443. Lampa N \u0437\u0430\u043f\u043e\u043c\u043d\u0438\u0442 \u0432\u044b\u0431\u043e\u0440 \u0434\u043b\u044f \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0438\u0445 \u0444\u0438\u043b\u044c\u043c\u043e\u0432.', 'Pick a voice-over. Lampa N remembers it for the next films.')) + '</div>' : '<div class="ln-mt__m">' + this.meta(d) + '</div>');
                if (mt.n_html !== html) { mt.innerHTML = html; mt.n_html = html; }
            }
            // "Found in MODS's \u00b7 N"
            var files = ex.querySelector('.explorer__files');
            if (files) {
                var lab = ex.querySelector('.ln-mods-found');
                if (!lab) { lab = document.createElement('div'); lab.className = 'ln-mods-found'; ex.appendChild(lab); }
                var t = voices ? L('\u041e\u0437\u0432\u0443\u0447\u043a\u0430', 'Voice-over') + ' \u00b7 ' + rows.length : L("\u041d\u0430\u0439\u0434\u0435\u043d\u043e \u0432 MODS's", "Found in MODS's") + ' \u00b7 ' + rows.length;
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
        param('ln_size', 'select', 'any', 'ln_size', 'ln_size_d', { '30': L('\u0434\u043e 30 \u0413\u0411', 'up to 30 GB'), '50': L('\u0434\u043e 50 \u0413\u0411', 'up to 50 GB'), '80': L('\u0434\u043e 80 \u0413\u0411', 'up to 80 GB'), any: t('ln_size_any') }, srcForget);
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
