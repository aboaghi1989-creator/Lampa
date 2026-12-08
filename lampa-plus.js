/*!
 * Lampa Plus v3.2
 * Nicer look, Turbo (speed) mode, background trailers and one-press trailers for Lampa.
 * Install: Settings \u2192 Extensions \u2192 Add plugin \u2192 paste this file's URL.
 */
(function () {
    'use strict';

    if (window.lampa_plus_ready) return;
    window.lampa_plus_ready = true;

    var VERSION = '3.2';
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
                console.error('Lampa Plus', name, err);
                try { Lampa.Noty.show('Lampa Plus: ' + name + ' \u2014 ' + (err && err.message ? err.message : err)); } catch (e) {}
            }
        };
    }

    function dbg(msg) {
        if (!bool(field('lp_debug'))) return;
        console.log('Lampa Plus', msg);
        try { Lampa.Noty.show('LP: ' + msg); } catch (e) {}
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 text \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function addLang() {
        Lampa.Lang.add({
            lp_title:            { ru: 'Lampa Plus', en: 'Lampa Plus' },
            lp_theme:            { ru: '\u0426\u0432\u0435\u0442\u043e\u0432\u0430\u044f \u0442\u0435\u043c\u0430', en: 'Colour theme' },
            lp_theme_descr:      { ru: '\u0426\u0432\u0435\u0442 \u0432\u044b\u0434\u0435\u043b\u0435\u043d\u0438\u044f \u043a\u043d\u043e\u043f\u043e\u043a, \u043a\u0430\u0440\u0442\u043e\u0447\u0435\u043a \u0438 \u043c\u0435\u043d\u044e', en: 'Highlight colour for buttons, cards and menus' },
            lp_theme_off:        { ru: '\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u0430\u044f', en: 'Lampa default' },
            lp_theme_violet:     { ru: '\u0424\u0438\u043e\u043b\u0435\u0442\u043e\u0432\u0430\u044f', en: 'Violet' },
            lp_theme_crimson:    { ru: '\u041a\u0440\u0430\u0441\u043d\u0430\u044f', en: 'Crimson' },
            lp_theme_ocean:      { ru: '\u041e\u043a\u0435\u0430\u043d', en: 'Ocean' },
            lp_theme_emerald:    { ru: '\u0418\u0437\u0443\u043c\u0440\u0443\u0434', en: 'Emerald' },
            lp_theme_gold:       { ru: '\u0417\u043e\u043b\u043e\u0442\u043e', en: 'Gold' },
            lp_turbo:            { ru: '\u0422\u0443\u0440\u0431\u043e-\u0440\u0435\u0436\u0438\u043c', en: 'Turbo mode' },
            lp_turbo_descr:      { ru: '\u041e\u0442\u043a\u043b\u044e\u0447\u0430\u0435\u0442 \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435 (\u0441\u0442\u0435\u043a\u043b\u043e) \u0437\u0430 \u043c\u0435\u043d\u044e', en: 'Turns off the blur (glass) effect behind menus' },
            lp_bg:               { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440 \u043d\u0430 \u0444\u043e\u043d\u0435', en: 'Background trailer' },
            lp_bg_descr:         { ru: '\u0422\u0438\u0445\u0438\u0439 \u0437\u0430\u0442\u0435\u043c\u043d\u0451\u043d\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0437\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u043e\u0439, \u043f\u043b\u0430\u0432\u043d\u043e \u043f\u043e\u044f\u0432\u043b\u044f\u0435\u0442\u0441\u044f', en: 'A muted, darkened trailer plays behind the card and fades in smoothly' },
            lp_bg_dim:           { ru: '\u0417\u0430\u0442\u0435\u043c\u043d\u0435\u043d\u0438\u0435 \u0444\u043e\u043d\u0430', en: 'Background darkness' },
            lp_dim_light:        { ru: '\u041b\u0451\u0433\u043a\u043e\u0435', en: 'Light' },
            lp_dim_medium:       { ru: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435', en: 'Medium' },
            lp_dim_strong:       { ru: '\u0421\u0438\u043b\u044c\u043d\u043e\u0435', en: 'Strong' },
            lp_bg_delay:         { ru: '\u0417\u0430\u0434\u0435\u0440\u0436\u043a\u0430 \u0437\u0430\u043f\u0443\u0441\u043a\u0430', en: 'Start delay' },
            lp_bg_delay_descr:   { ru: '\u041f\u0430\u0443\u0437\u0430 \u043f\u0435\u0440\u0435\u0434 \u0437\u0430\u0433\u0440\u0443\u0437\u043a\u043e\u0439, \u0447\u0442\u043e\u0431\u044b \u043b\u0438\u0441\u0442\u0430\u0442\u044c \u0431\u0435\u0437 \u0442\u043e\u0440\u043c\u043e\u0437\u043e\u0432', en: 'Wait before loading, so browsing stays smooth' },
            lp_bg_sound:         { ru: '\u0417\u0432\u0443\u043a \u0444\u043e\u043d\u043e\u0432\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Background trailer sound' },
            lp_sec:              { ru: '\u0441\u0435\u043a', en: 's' },
            lp_trailer_mode:     { ru: '\u041a\u043d\u043e\u043f\u043a\u0430 \u00ab\u0422\u0440\u0435\u0439\u043b\u0435\u0440\u00bb', en: 'Trailer button' },
            lp_trailer_descr:    { ru: '\u041f\u043e\u043b\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0441\u043e \u0437\u0432\u0443\u043a\u043e\u043c \u043e\u0434\u043d\u0438\u043c \u043d\u0430\u0436\u0430\u0442\u0438\u0435\u043c', en: 'Full trailer with sound in one press' },
            lp_trailer_default:  { ru: '\u0412\u044b\u043a\u043b\u044e\u0447\u0435\u043d\u0430', en: 'Off' },
            lp_trailer_clean:    { ru: '\u0427\u0438\u0441\u0442\u044b\u0439 \u043f\u043b\u0435\u0435\u0440 (\u0431\u0435\u0437 YouTube)', en: 'Clean player (no YouTube UI)' },
            lp_trailer_inner:    { ru: '\u0412\u0441\u0442\u0440\u043e\u0435\u043d\u043d\u044b\u0439 \u043f\u043b\u0435\u0435\u0440', en: 'Built-in player' },
            lp_trailer_youtube:  { ru: '\u041f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435 YouTube', en: 'YouTube app' },
            lp_trailer_lang:     { ru: '\u042f\u0437\u044b\u043a \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Trailer language' },
            lp_lang_auto:        { ru: '\u042f\u0437\u044b\u043a Lampa, \u043f\u043e\u0442\u043e\u043c \u0430\u043d\u0433\u043b\u0438\u0439\u0441\u043a\u0438\u0439', en: 'Lampa language, then English' },
            lp_lang_ru:          { ru: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', en: 'Russian' },
            lp_lang_en:          { ru: '\u0410\u043d\u0433\u043b\u0438\u0439\u0441\u043a\u0438\u0439', en: 'English' },
            lp_rating_colors:    { ru: '\u0426\u0432\u0435\u0442\u043d\u044b\u0435 \u0440\u0435\u0439\u0442\u0438\u043d\u0433\u0438', en: 'Coloured ratings' },
            lp_rating_descr:     { ru: '\u0417\u0435\u043b\u0451\u043d\u044b\u0439 \u2014 \u0445\u043e\u0440\u043e\u0448\u043e, \u0436\u0451\u043b\u0442\u044b\u0439 \u2014 \u0441\u0440\u0435\u0434\u043d\u0435, \u043a\u0440\u0430\u0441\u043d\u044b\u0439 \u2014 \u0441\u043b\u0430\u0431\u043e', en: 'Green = good, yellow = average, red = weak' },
            lp_hide_reactions:   { ru: '\u0421\u043a\u0440\u044b\u0442\u044c \u0440\u0435\u0430\u043a\u0446\u0438\u0438', en: 'Hide reactions' },
            lp_hide_reactions_d: { ru: '\u0423\u0431\u0438\u0440\u0430\u0435\u0442 \u0441\u0442\u0440\u043e\u043a\u0443 \u0441 \u044d\u043c\u043e\u0434\u0437\u0438 \u043d\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435', en: 'Removes the emoji reaction row on cards' },
            lp_debug:            { ru: '\u0414\u0438\u0430\u0433\u043d\u043e\u0441\u0442\u0438\u043a\u0430', en: 'Diagnostics' },
            lp_debug_descr:      { ru: '\u041f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u043e \u043a\u0430\u0436\u0434\u043e\u043c \u0448\u0430\u0433\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Shows a message at each trailer step, to find problems' },
            lp_yt_search:        { ru: '\u0418\u0441\u043a\u0430\u0442\u044c \u0440\u0443\u0441\u0441\u043a\u0438\u0435 \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u044b \u043d\u0430 YouTube', en: 'Find Russian trailers on YouTube' },
            lp_yt_search_d:      { ru: '\u0415\u0441\u043b\u0438 \u0432 TMDB \u043d\u0435\u0442 \u0440\u0443\u0441\u0441\u043a\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430, \u0438\u0449\u0435\u0442 \u0435\u0433\u043e \u043d\u0430 YouTube', en: 'If TMDB has no Russian trailer, search YouTube for one' },
            lp_idle:             { ru: '\u0420\u0435\u0436\u0438\u043c \u043a\u0438\u043d\u043e', en: 'Cinema mode' },
            lp_idle_d:           { ru: '\u0427\u0435\u0440\u0435\u0437 \u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0441\u0435\u043a\u0443\u043d\u0434 \u0441\u043a\u0440\u044b\u0442\u044c \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0443 \u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0442\u043e\u043b\u044c\u043a\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440. \u041b\u044e\u0431\u0430\u044f \u043a\u043d\u043e\u043f\u043a\u0430 \u0432\u043e\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u0442 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0443', en: 'Hide the card and show only the trailer after this many seconds. Any button brings it back' },
            lp_off:              { ru: '\u0412\u044b\u043a\u043b', en: 'Off' },
            lp_bg_quality:       { ru: '\u041a\u0430\u0447\u0435\u0441\u0442\u0432\u043e \u0444\u043e\u043d\u043e\u0432\u043e\u0433\u043e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430', en: 'Background trailer quality' },
            lp_bg_quality_d:     { ru: '\u041d\u0438\u0436\u0435 \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e \u2014 \u0431\u044b\u0441\u0442\u0440\u0435\u0435 \u043c\u0435\u043d\u044e. \u041f\u043e\u043b\u043d\u043e\u044d\u043a\u0440\u0430\u043d\u043d\u044b\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440 \u0432\u0441\u0435\u0433\u0434\u0430 \u0432 \u0445\u043e\u0440\u043e\u0448\u0435\u043c \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u0435', en: 'Lower = faster menus. The full-screen trailer always plays in good quality' },
            lp_q_low:            { ru: '\u041d\u0438\u0437\u043a\u043e\u0435 (\u0441\u0430\u043c\u043e\u0435 \u0431\u044b\u0441\u0442\u0440\u043e\u0435)', en: 'Low (fastest)' },
            lp_q_medium:         { ru: '\u0421\u0440\u0435\u0434\u043d\u0435\u0435', en: 'Medium' },
            lp_q_high:           { ru: '\u0412\u044b\u0441\u043e\u043a\u043e\u0435', en: 'High' },
            lp_glass: { ru: '\u0421\u0442\u0438\u043b\u044c \u0438\u043d\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430', en: 'Interface style' },
            lp_glass_d: { ru: '\u0421\u043e\u0432\u0440\u0435\u043c\u0435\u043d\u043d\u044b\u0439 \u2014 \u0447\u0438\u0441\u0442\u043e \u0438 \u0431\u044b\u0441\u0442\u0440\u043e. \u0421\u0442\u0435\u043a\u043b\u043e \u2014 \u043f\u043e\u043b\u0443\u043f\u0440\u043e\u0437\u0440\u0430\u0447\u043d\u044b\u0435 \u043f\u0430\u043d\u0435\u043b\u0438, \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435 \u0442\u044f\u0436\u0435\u043b\u0435\u0435 \u0434\u043b\u044f \u0422\u0412', en: 'Modern is clean and fast. Glass adds see-through panels; blur is heavier for the TV' },
            lp_glass_lite: { ru: '\u0421\u0442\u0435\u043a\u043b\u043e (\u043b\u0451\u0433\u043a\u043e\u0435)', en: 'Glass (lite)' },
            lp_glass_blur: { ru: '\u0421\u0442\u0435\u043a\u043b\u043e \u0441 \u0440\u0430\u0437\u043c\u044b\u0442\u0438\u0435\u043c', en: 'Glass with blur' },
            lp_focus_lift: { ru: '\u041f\u043e\u0434\u044a\u0451\u043c \u043f\u043e\u0441\u0442\u0435\u0440\u043e\u0432', en: 'Poster lift' },
            lp_focus_lift_d: { ru: '\u0412\u044b\u0431\u0440\u0430\u043d\u043d\u044b\u0439 \u043f\u043e\u0441\u0442\u0435\u0440 \u043f\u0440\u0438\u043f\u043e\u0434\u043d\u0438\u043c\u0430\u0435\u0442\u0441\u044f \u0438 \u0441\u0432\u0435\u0442\u0438\u0442\u0441\u044f', en: 'The selected poster lifts and glows' },
            lp_logo: { ru: '\u041b\u043e\u0433\u043e\u0442\u0438\u043f \u0432\u043c\u0435\u0441\u0442\u043e \u043d\u0430\u0437\u0432\u0430\u043d\u0438\u044f', en: 'Logo instead of title' },
            lp_logo_d: { ru: '\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u044c\u043d\u044b\u0439 \u043b\u043e\u0433\u043e\u0442\u0438\u043f \u0444\u0438\u043b\u044c\u043c\u0430 \u043d\u0430 \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0435', en: 'The film\u2019s official logo on the card' },
            lp_poster_color: { ru: '\u0426\u0432\u0435\u0442\u0430 \u0438\u0437 \u043f\u043e\u0441\u0442\u0435\u0440\u0430', en: 'Colours from the poster' },
            lp_poster_color_d: { ru: '\u041a\u043d\u043e\u043f\u043a\u0438 \u0438 \u0441\u0432\u0435\u0447\u0435\u043d\u0438\u0435 \u0432 \u0446\u0432\u0435\u0442\u0430\u0445 \u0444\u0438\u043b\u044c\u043c\u0430', en: 'Buttons and glow take the film\u2019s colours' },
            lp_ends_at: { ru: '\u00ab\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432\u2026\u00bb', en: '\u201cEnds at\u2026\u201d' },
            lp_ends_at_d: { ru: '\u0412\u043e \u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0437\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0444\u0438\u043b\u044c\u043c, \u0435\u0441\u043b\u0438 \u043d\u0430\u0447\u0430\u0442\u044c \u0441\u0435\u0439\u0447\u0430\u0441', en: 'When the film ends if you start now' },
            lp_new_episode: { ru: '\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f', en: 'New episode' },
            lp_new_episode_d: { ru: '\u0414\u0430\u0442\u0430 \u0441\u043b\u0435\u0434\u0443\u044e\u0449\u0435\u0439 \u0441\u0435\u0440\u0438\u0438 \u0443 \u0441\u0435\u0440\u0438\u0430\u043b\u043e\u0432', en: 'Date of the next episode for series' },
            lp_new_badge: { ru: '\u0417\u043d\u0430\u0447\u043e\u043a \u00ab\u041d\u043e\u0432\u0438\u043d\u043a\u0430\u00bb', en: '\u201cNew\u201d badge' },
            lp_new_badge_d: { ru: '\u041d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0430\u0445 \u0432\u044b\u0448\u0435\u0434\u0448\u0438\u0445 \u0437\u0430 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0435 2 \u043d\u0435\u0434\u0435\u043b\u0438', en: 'On posters released in the last 2 weeks' },
            lp_color_keys: { ru: '\u0426\u0432\u0435\u0442\u043d\u044b\u0435 \u043a\u043d\u043e\u043f\u043a\u0438 \u043f\u0443\u043b\u044c\u0442\u0430', en: 'Remote colour buttons' },
            lp_color_keys_d: { ru: '\u0417\u0435\u043b\u0451\u043d\u0430\u044f \u2014 \u0442\u0440\u0435\u0439\u043b\u0435\u0440, \u0436\u0451\u043b\u0442\u0430\u044f \u2014 \u0437\u0430\u043a\u043b\u0430\u0434\u043a\u0430, \u0441\u0438\u043d\u044f\u044f \u2014 \u0440\u0435\u0436\u0438\u043c \u043a\u0438\u043d\u043e, \u043a\u0440\u0430\u0441\u043d\u0430\u044f \u2014 \u043d\u0430\u0432\u0435\u0440\u0445', en: 'Green trailer, yellow bookmark, blue cinema mode, red back to top' },
            lp_moods: { ru: '\u041f\u043e\u0434\u0431\u043e\u0440\u043a\u0438 \u043f\u043e \u043d\u0430\u0441\u0442\u0440\u043e\u0435\u043d\u0438\u044e', en: 'Mood rows' },
            lp_moods_d: { ru: '\u0420\u044f\u0434\u044b \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439: \u0414\u043e\u0436\u0434\u043b\u0438\u0432\u044b\u0439 \u0432\u0435\u0447\u0435\u0440, \u0421\u043c\u0435\u0448\u043d\u043e \u0434\u043e \u0441\u043b\u0451\u0437 \u0438 \u0434\u0440\u0443\u0433\u0438\u0435', en: 'Home rows: Rainy evening, Laugh out loud and more' },
            lp_preview: { ru: '\u041f\u0440\u0435\u0432\u044c\u044e \u0442\u0440\u0435\u0439\u043b\u0435\u0440\u0430 \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0435', en: 'Trailer preview on posters' },
            lp_preview_d: { ru: '\u0427\u0435\u0440\u0435\u0437 2 \u0441\u0435\u043a\u0443\u043d\u0434\u044b \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0435 \u0438\u0433\u0440\u0430\u0435\u0442 \u0442\u0438\u0445\u0438\u0439 \u0442\u0440\u0435\u0439\u043b\u0435\u0440. \u041d\u0430\u0433\u0440\u0443\u0436\u0430\u0435\u0442 \u0422\u0412', en: 'After 2 seconds a muted trailer plays in the poster. Heavier for the TV' },
            lp_style_modern: { ru: '\u0421\u043e\u0432\u0440\u0435\u043c\u0435\u043d\u043d\u044b\u0439 (\u043f\u043b\u043e\u0441\u043a\u0438\u0439, \u0440\u0435\u043a\u043e\u043c\u0435\u043d\u0434\u0443\u0435\u0442\u0441\u044f)', en: 'Modern (flat, recommended)' },
            lp_top10:        { ru: '\u0422\u043e\u043f-10 \u043d\u0435\u0434\u0435\u043b\u0438', en: 'Top 10 this week' },
            lp_top10_d:      { ru: '\u0420\u044f\u0434 \u043d\u0430 \u0433\u043b\u0430\u0432\u043d\u043e\u0439 \u0441 \u0431\u043e\u043b\u044c\u0448\u0438\u043c\u0438 \u043d\u043e\u043c\u0435\u0440\u0430\u043c\u0438 1\u201310 \u043d\u0430 \u043f\u043e\u0441\u0442\u0435\u0440\u0430\u0445', en: 'Home row with big 1-10 numbers on the posters' },
            lp_best_month:   { ru: '\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', en: 'Best of the month' },
            lp_best_month_d: { ru: '\u0424\u0438\u043b\u044c\u043c\u044b \u0441 \u043b\u0443\u0447\u0448\u0438\u043c\u0438 \u043e\u0446\u0435\u043d\u043a\u0430\u043c\u0438, \u0432\u044b\u0448\u0435\u0434\u0448\u0438\u0435 \u0437\u0430 \u043f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0435 30 \u0434\u043d\u0435\u0439', en: 'Highest-rated films released in the last 30 days' },
            lp_btn_trailer:      { ru: '\u0422\u0440\u0435\u0439\u043b\u0435\u0440', en: 'Trailer' },
            lp_loaded:           { ru: 'Lampa Plus ' + VERSION + ' \u0432\u043a\u043b\u044e\u0447\u0451\u043d', en: 'Lampa Plus ' + VERSION + ' is on' }
        });
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 styles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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

        /* Text always readable on the card (shadow only, no boxes) */
        '.full-start-new__title,.full-start-new__tagline,.full-start-new__details,.full-start-new__head,.full-start__rate{text-shadow:0 0.08em 0.6em rgba(0,0,0,0.85)}',

        /* Background trailer: video layer sits right above Lampa's own background, below everything else */
        '.lp-bgt{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1;overflow:hidden;pointer-events:none;opacity:0;transition:opacity 1.2s ease;background:#000}',
        '.lp-bgt.lp-bgt--on{opacity:1}',
        /* The background player is made small and scaled up, so YouTube sends a lighter video (much less work for the TV) */
        '.lp-bgt iframe{position:absolute;left:50%;top:50%;width:100vw;height:56.25vw;min-width:177.78vh;min-height:100vh;transform:translate(-50%,-50%) scale(1.2);border:0;pointer-events:none}',
        '.lp-bgt.lp-bgt--away{opacity:0!important;transition:opacity .3s ease}',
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
        '.lp-tp iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;pointer-events:none;opacity:0;transition:opacity .5s ease;transform:scale(1.12)}',
        '.lp-tp.lp-tp--on iframe{opacity:1}',
        '.lp-tp.lp-tp--on .lp-tp__spin{display:none}',
        '.lp-tp.lp-tp--closing{opacity:0;transition:opacity .3s ease}',
        '.lp-tp__spin{position:absolute;left:50%;top:50%;width:3em;height:3em;margin:-1.5em 0 0 -1.5em;border-radius:50%;border:.3em solid rgba(255,255,255,.2);border-top-color:#fff;animation:lp-spin 0.9s linear infinite}',
        '@keyframes lp-spin{to{transform:rotate(360deg)}}',

        /* Background player promoted to full screen */
        '.lp-bgt.lp-full{z-index:9999;opacity:1;transition:none}',
        '.lp-bgt.lp-full .lp-bgt__dim,.lp-bgt.lp-full .lp-bgt__shade{opacity:0!important;transition:opacity .4s ease}',
        'body .lp-bgt.lp-full iframe{width:100vw;height:56.25vw;min-width:177.78vh;min-height:100vh;transform:translate(-50%,-50%) scale(1.12);opacity:0;transition:opacity .4s ease}',
        '.lp-bgt.lp-full.lp-full--on iframe{opacity:1}',
        '.lp-bgt.lp-full.lp-full--on .lp-tp__spin{display:none}',
        '.lp-bgt.lp-tp--closing{opacity:0;transition:opacity .3s ease}',

        /* Cinema mode: card fades away, trailer at full brightness */
        '.wrap,.head{transition:opacity .8s ease}',
        'body.lp-cinema .wrap,body.lp-cinema .head{opacity:0!important}',
        '.lp-bgt__dim,.lp-bgt__shade{transition:opacity .8s ease}',
        'body.lp-cinema .lp-bgt__dim,body.lp-cinema .lp-bgt__shade{opacity:0!important}',


        'body.lp-glass .head__action:not(.focus):not(.hover){background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.lp-glass .head__time{padding:.35em 1em;border-radius:2em;margin-top:0;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.lp-glass .full-start__button:not(.focus){border-radius:2em;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.lp-glass .full-start__button.focus{border-radius:2em}',
        'body.lp-glass .full-start__rate{padding:.25em .8em;border-radius:1em;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04))!important;border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 .6em 1.6em rgba(0,0,0,.35)}',
        'body.lp-glass .menu{border-radius:1.6em;padding:.6em 0;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.03)),rgba(18,18,26,.6);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 1em 2.4em rgba(0,0,0,.45)}',
        'body.lp-glass .menu__item{border-radius:1.4em}',
        'body.lp-glass .settings__content,body.lp-glass .selectbox__content{background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.02)),rgba(22,22,30,.94)!important;border-left:1px solid rgba(255,255,255,.16);border-radius:1.6em 0 0 1.6em;box-shadow:inset 1px 0 0 rgba(255,255,255,.2),-1em 0 3em rgba(0,0,0,.5)}',
        'body.lp-glass .card__vote{border-radius:.8em;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18)}',
        'body.lp-glass-blur .head__action,body.lp-glass-blur .head__time,body.lp-glass-blur .full-start__button,body.lp-glass-blur .full-start__rate,body.lp-glass-blur .menu,body.lp-glass-blur .settings__content,body.lp-glass-blur .lp-chip{-webkit-backdrop-filter:blur(1.2em) saturate(160%);backdrop-filter:blur(1.2em) saturate(160%)}',
        '.lp-chip{display:inline-block;margin-left:.7em;padding:.2em .8em;border-radius:1em;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.3);white-space:nowrap}',
        '.lp-chip--hot{background:var(--lp-soft,rgba(139,92,246,.3));border-color:var(--lp-accent,#8b5cf6);font-weight:600}',
        '.full-start-new__title.lp-has-logo{line-height:0}',
        '.lp-logo{display:block;max-width:min(32em,90%);max-height:7em;object-fit:contain;object-position:left bottom;filter:drop-shadow(0 .3em 1em rgba(0,0,0,.6))}',
        '.card__vote.lp-v-good{color:#4ade80!important}',
        '.card__vote.lp-v-mid{color:#facc15!important}',
        '.card__vote.lp-v-bad{color:#f87171!important}',
        '.lp-badge-new{position:absolute;left:.4em;top:.4em;z-index:2;padding:.15em .6em;border-radius:1em;font-size:.85em;font-weight:700;color:#fff;background:var(--lp-accent,#8b5cf6);box-shadow:0 .3em .8em rgba(0,0,0,.45)}',
        'body.lp-lift .card .card__view{transition:transform .25s ease,box-shadow .25s ease}',
        'body.lp-lift .card.focus .card__view{transform:translateY(-.35em) scale(1.04);box-shadow:0 1.2em 2em rgba(0,0,0,.55),0 0 1.8em var(--lp-glow,rgba(255,255,255,.25))}',
        '.lp-pv{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;border-radius:inherit;opacity:0;transition:opacity .5s ease;z-index:1;pointer-events:none;background:#000}',
        '.lp-pv.lp-pv--on{opacity:1}',
        '.lp-pv iframe{position:absolute;left:50%;top:50%;width:300%;height:115%;transform:translate(-50%,-50%);border:0;pointer-events:none}',

        'body.lp-modern .full-start__button{border-radius:.7em}',
        'body.lp-modern .full-start__button.focus{transform:scale(1.05);box-shadow:none!important}',
        'body.lp-modern .full-start__button:not(.focus){background:rgba(255,255,255,.1)}',
        'body.lp-modern .head__action:not(.focus):not(.hover){background:rgba(255,255,255,.07)}',
        'body.lp-modern .menu__item{border-radius:.7em}',
        'body.lp-modern .lp-chip{background:none;border:0;box-shadow:none;padding:0;margin-left:.9em;opacity:.9}',
        'body.lp-modern .lp-chip:before{content:\'\\2022\';margin-right:.9em;opacity:.6}',
        'body.lp-modern .lp-chip--hot{color:var(--lp-accent,#a78bfa);font-weight:700;opacity:1}',
        'body.lp-modern.lp-lift .card.focus .card__view{box-shadow:0 1em 1.8em rgba(0,0,0,.55)}',
        'body.lp-modern .lp-badge-new{border-radius:.4em;box-shadow:none}',
        '.lp-rank{position:absolute;left:.08em;bottom:-.12em;z-index:2;font-size:4.6em;font-weight:900;line-height:1;letter-spacing:-.06em;color:rgba(0,0,0,.35);-webkit-text-stroke:.035em #fff;text-shadow:0 .08em .35em rgba(0,0,0,.7);pointer-events:none}',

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
        var glass = field('lp_glass');
        body.classList.toggle('lp-modern', glass === 'modern' || glass === undefined);
        body.classList.toggle('lp-glass', glass === 'lite' || glass === 'blur');
        body.classList.toggle('lp-glass-blur', glass === 'blur');
        body.classList.toggle('lp-lift', bool(field('lp_focus_lift')));
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 turbo mode \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 trailer picking \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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

    /* \u2500\u2500 Russian (or other) trailers straight from YouTube search, when TMDB has none \u2500\u2500 */

    var BAD_WORDS = ['\u0440\u0435\u0430\u043a\u0446\u0438\u044f', '\u043e\u0431\u0437\u043e\u0440', '\u0440\u0430\u0437\u0431\u043e\u0440', 'review', 'reaction', '\u0444\u0430\u043d\u0430\u0442\u0441\u043a', '\u043f\u0430\u0440\u043e\u0434\u0438\u044f', 'fan made', 'fanmade'];

    function ytCacheGet(id) {
        try { var c = Lampa.Storage.get('lp_yt_cache', '{}'); if (typeof c === 'string') c = JSON.parse(c || '{}'); return c[id]; } catch (e) { return null; }
    }
    function ytCacheSet(id, keys) {
        try {
            var c = Lampa.Storage.get('lp_yt_cache', '{}');
            if (typeof c === 'string') c = JSON.parse(c || '{}');
            var k = Object.keys(c);
            if (k.length > 300) k.slice(0, 100).forEach(function (x) { delete c[x]; });
            c[id] = keys;
            Lampa.Storage.set('lp_yt_cache', c);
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
        var base = (videos && videos.results) || (Array.isArray(videos) ? videos : []);
        var info = 'Lampa list:' + base.length;

        if (hasLang({ results: base }, lang)) return done({ results: base }, info);

        var langs = base.length ? [lang] : (lang === 'en' ? ['en'] : [lang, 'en']);

        function addSearch(all, text) {
            if (lang === 'en' || hasLang({ results: all }, lang) || !bool(field('lp_yt_search'))) return done({ results: all }, text);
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
        direct: true,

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
            dbg('direct YouTube player failed (' + why + '), using Lampa bridge');
            return true;
        }
    };

    var IDLE = {
        timer: null, hidden: false,

        delay: function () {
            var v = parseInt(field('lp_idle'), 10);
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
            document.body.classList.add('lp-cinema');
        },

        // Bring the card back. Returns true if the card was hidden (so the key press only wakes it).
        wake: function (noRearm) {
            var was = this.hidden;
            this.hidden = false;
            document.body.classList.remove('lp-cinema');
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
            var away = name !== 'full_start' && name !== 'lp_trailer';
            if (away && !BG.away) {
                BG.away = true;
                BG.layer.classList.add('lp-bgt--away');
                BG.post('pause');
                document.body.classList.remove('lp-bgt-playing');
                IDLE.wake(true);
            } else if (!away && BG.away) {
                BG.away = false;
                BG.layer.classList.remove('lp-bgt--away');
                BG.post('play');
                document.body.classList.add('lp-bgt-playing');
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
            if (!bool(field('lp_bg_trailer')) || !video) return;

            this.video = video;
            this.owner = owner;

            var self = this;
            var delay = parseInt(field('lp_bg_delay'), 10);
            if (isNaN(delay)) delay = 1;

            dbg('trailer found (' + (video.iso_639_1 || '?') + '), starting in ' + delay + 's');
            this.pending = true;
            this.timer = setTimeout(function () { self.pending = false; self.load(); }, delay * 1000);
        },

        load: safe('background trailer', function () {
            var video = this.video;
            if (!video) return;

            this.bridgeId = 'lpbg_' + Math.random().toString(36).slice(2);

            var dim = DIM[field('lp_bg_dim')];
            if (dim === undefined) dim = DIM.medium;

            var layer = document.createElement('div');
            layer.className = 'lp-bgt';
            layer.innerHTML = '<div class="lp-bgt__dim" style="opacity:' + dim + '"></div><div class="lp-bgt__shade"></div>';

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
            if (msg && PV.id && msg.bridgeId === PV.id) return PV.onMessage(msg);
            if (!msg || !BG.bridgeId || msg.bridgeId !== BG.bridgeId) return;

            if (msg.type === 'bridgeReady') { BG.bridgeSeen = true; dbg('YouTube player page loaded'); }
            if (msg.type === 'ready') {
                BG.bridgeSeen = true;
                // Set the volume before playing, so nothing is heard unless sound is on
                BG.post('setVolume', { volume: bool(field('lp_bg_sound')) ? 100 : 0 });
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
            this.layer.classList.add('lp-bgt--on');
            IDLE.arm();
            document.body.classList.add('lp-bgt-playing');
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
            this.post('setVolume', { volume: bool(field('lp_bg_sound')) ? 100 : 0 });
            this.post('play');
            document.body.classList.add('lp-bgt-playing');
        },

        stop: function () {
            this.pending = false;
            clearTimeout(this.timer);
            clearTimeout(this.fail);
            clearTimeout(this.check);
            IDLE.wake(true);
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
                if (!this.el.querySelector('.lp-tp__spin')) {
                    var sp = document.createElement('div');
                    sp.className = 'lp-tp__spin';
                    this.el.appendChild(sp);
                }
                this.el.classList.remove('lp-bgt--away');
                this.el.classList.add('lp-full');
                if (got.shown) this.el.classList.add('lp-full--on');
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
            el.className = 'lp-tp';
            el.innerHTML = '<div class="lp-tp__spin"></div>';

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
        },

        bindKeys: function () {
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
                if (state === 1 && this.el) { clearTimeout(this.fail); this.el.classList.add(this.promoted ? 'lp-full--on' : 'lp-tp--on'); this.paused = false; }
                if (state === 0) this.close(false, true);
            }
            if (msg.type === 'error') this.fallback('YouTube error ' + (msg.data ? msg.data.error : ''));
        },

        fallback: function (why) {
            var video = this.video;
            dbg('trailer player: ' + why);
            this.close();
            if (video && Lampa.Platform.is('android')) Lampa.Android.openYoutube(video.key);
        },

        post: function (type, data) { YT.send(this.frame, this.bridgeId, type, data); },

        close: function (silent, ended) {
            clearTimeout(this.fail);
            clearInterval(this.keep);
            if (!this.el) return;

            // Promoted player: shrink it back behind the card and keep it playing quietly
            if (this.promoted && !ended) {
                var got = this.promoted;
                var spin = got.layer.querySelector('.lp-tp__spin');
                if (spin) spin.parentNode.removeChild(spin);
                got.layer.classList.remove('lp-full', 'lp-full--on');
                this.promoted = null;
                this.el = null; this.frame = null; this.bridgeId = '';
                BG.attach(got);
                if (!silent) { try { Lampa.Controller.toggle(this.prev || 'full_start'); } catch (e) {} }
                return;
            }
            this.promoted = null;

            this.post('destroy');
            var el = this.el;
            el.classList.remove('lp-tp--on');
            el.classList.add('lp-tp--closing');
            document.body.classList.remove('lp-bgt-playing');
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
        var mode = field('lp_trailer_mode');

        if (mode === 'clean') { TP.open(video); return; }

        BG.stop();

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
        btn.data('lp_video', video);
        btn.on('hover:enter', function () { playTrailer(btn.data('lp_video') || video); });

        var play = root.find('.full-start-new__buttons .button--play, .full-start__buttons .button--play').eq(0);
        if (play.length) play.after(btn);
        else {
            var buttons = root.find('.full-start-new__buttons, .full-start__buttons').eq(0);
            if (!buttons.length) return;
            buttons.append(btn);
        }
    }

    function syncButton(video) {
        try { $('.lp-trailer-btn').data('lp_video', video); } catch (e) {}
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 ratings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 card handling \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function processCard(root, videos, object, how) {
        if (object) object.lp_done = true;
        decorateCard(root, object);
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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: card extras (logo, poster colours, ends at, new episode) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function L(ru, en) { return (Lampa.Storage.get('language', 'ru') === 'en') ? en : ru; }

    function imgUrl(size, path) {
        try { if (Lampa.TMDB && Lampa.TMDB.image) return Lampa.TMDB.image('t/p/' + size + path); } catch (e) {}
        return 'https://image.tmdb.org/t/p/' + size + path;
    }

    function chip(root, cls, html) {
        var box = root.find('.full-start-new__details, .full-start__details').eq(0);
        if (!box.length) return;
        box.find('.' + cls).remove();
        box.append('<span class="lp-chip ' + cls + '">' + html + '</span>');
    }

    // "Ends at 23:41"
    function endsAt(root, movie) {
        if (!bool(field('lp_ends_at')) || !movie) return;
        var min = movie.runtime || (movie.episode_run_time && movie.episode_run_time[0]) || 0;
        if (!min) return;
        var d = new Date(Date.now() + min * 60000);
        var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
        chip(root, 'lp-ends', L('\u0417\u0430\u043a\u043e\u043d\u0447\u0438\u0442\u0441\u044f \u0432 ', 'Ends at ') + hh + ':' + mm);
    }

    // "New episode Fri, 12 Dec"
    function newEpisode(root, movie) {
        if (!bool(field('lp_new_episode')) || !movie || !movie.next_episode_to_air || !movie.next_episode_to_air.air_date) return;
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
        chip(root, 'lp-newep lp-chip--hot', L('\u041d\u043e\u0432\u0430\u044f \u0441\u0435\u0440\u0438\u044f: ', 'New episode: ') + when);
    }

    // Official logo artwork instead of plain text title
    function logoTitle(root, movie, object) {
        if (!bool(field('lp_logo'))) return;
        var title = root.find('.full-start-new__title').eq(0);
        if (!title.length || title.find('.lp-logo').length) return;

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
            if (!logo || !logo.file_path || title.find('.lp-logo').length) return;
            var text = title.text();
            var img = new Image();
            img.className = 'lp-logo';
            img.alt = text;
            img.onload = function () {
                title.addClass('lp-has-logo').attr('aria-label', text);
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
        if (!bool(field('lp_poster_color')) || !movie || !movie.poster_path) return;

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
                    body.style.setProperty('--lp-accent', c1);
                    body.style.setProperty('--lp-soft', 'rgba(' + rgb.join(',') + ',0.28)');
                    body.style.setProperty('--lp-glow', 'rgba(' + rgb.join(',') + ',0.6)');
                    body.classList.add('lp-themed');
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
        var movie = (object && (object.lp_movie || object.card || object.movie)) || null;
        safe('logo', logoTitle)(root, movie, object);
        safe('ends at', endsAt)(root, movie);
        safe('new episode', newEpisode)(root, movie);
        safe('poster colours', posterColours)(movie);
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 3.1: posters in rows (ratings, New badge, focus lift, trailer preview) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

    function cardRelease(d) {
        var s = d && (d.release_date || d.first_air_date || '');
        if (!s) return null;
        var t = new Date(s + 'T12:00:00').getTime();
        return isNaN(t) ? null : t;
    }

    function scanPosters() {
        try {
            var list = document.querySelectorAll('.card:not(.lp-seen)');
            for (var i = 0; i < list.length && i < 80; i++) {
                var el = list[i];
                var data = el.card_data;
                var vote = el.querySelector('.card__vote');
                if (vote && !data) continue; // wait until Lampa attaches the data
                el.classList.add('lp-seen');

                if (vote && bool(field('lp_rating_colors'))) {
                    var v = parseFloat((vote.textContent || '').replace(',', '.'));
                    if (!isNaN(v) && v > 0 && v <= 10) vote.classList.add(v >= 7 ? 'lp-v-good' : v >= 5.5 ? 'lp-v-mid' : 'lp-v-bad');
                }

                if (data && data.lp_rank) {
                    var rv = el.querySelector('.card__view');
                    if (rv && !rv.querySelector('.lp-rank')) {
                        var rk = document.createElement('div');
                        rk.className = 'lp-rank';
                        rk.textContent = data.lp_rank;
                        rv.appendChild(rk);
                    }
                }

                if (data && bool(field('lp_new_badge'))) {
                    var rel = cardRelease(data);
                    var age = rel ? (Date.now() - rel) / 86400000 : 999;
                    var view = el.querySelector('.card__view');
                    if (view && age >= 0 && age <= 14) {
                        var b = document.createElement('div');
                        b.className = 'lp-badge-new';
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
            if (!bool(field('lp_preview'))) { this.stop(); return; }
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
            withLangTrailers(null, obj, function (all) {
                var v = pickTrailer(all);
                if (!v || self.card !== card) return;
                var view = card.querySelector('.card__view');
                if (!view) return;
                self.id = 'lppv_' + Math.random().toString(36).slice(2);
                var box = document.createElement('div');
                box.className = 'lp-pv';
                var f = YT.make(v.key, self.id, { muted: true });
                if (f.getAttribute('data-direct') !== '1') f.src = f.src.replace('autoplay=0', 'autoplay=1').replace('mute=0', 'mute=1');
                box.appendChild(f);
                view.appendChild(box);
                self.el = box; self.frame = f;
            });
        },

        onMessage: function (msg) {
            if (msg.type === 'ready') { YT.send(this.frame, this.id, 'setVolume', { volume: 0 }); YT.send(this.frame, this.id, 'play'); }
            if (msg.type === 'stateChange' && msg.data && msg.data.state === 1 && this.el) this.el.classList.add('lp-pv--on');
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
        if (!c || !bool(field('lp_color_keys'))) return;
        var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
        if (!act || act.component !== 'full' || TP.el) return;
        var ctrl = '';
        try { ctrl = Lampa.Controller.enabled().name; } catch (err) {}
        if (ctrl === 'settings' || ctrl === 'select' || ctrl === 'modal') return;

        var root = act.activity && act.activity.render ? act.activity.render() : null;
        if (root && !root.find) root = $(root);

        if (c === 'green') {
            var b = root && root.find('.lp-trailer-btn');
            var v = b && b.length ? b.data('lp_video') : null;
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
        { name: 'lp_mood_rain',  ru: '\u0414\u043e\u0436\u0434\u043b\u0438\u0432\u044b\u0439 \u0432\u0435\u0447\u0435\u0440', en: 'Rainy evening', q: 'with_genres=18,10749&vote_average.gte=7&vote_count.gte=300' },
        { name: 'lp_mood_laugh', ru: '\u0421\u043c\u0435\u0448\u043d\u043e \u0434\u043e \u0441\u043b\u0451\u0437', en: 'Laugh out loud', q: 'with_genres=35&vote_average.gte=6.8&vote_count.gte=500' },
        { name: 'lp_mood_edge',  ru: '\u041d\u0430 \u043a\u0440\u0430\u044e \u043a\u0440\u0435\u0441\u043b\u0430', en: 'Edge of your seat', q: 'with_genres=53&vote_average.gte=7&vote_count.gte=500' },
        { name: 'lp_mood_mind',  ru: '\u0412\u0437\u0440\u044b\u0432 \u043c\u043e\u0437\u0433\u0430', en: 'Mind-benders', q: 'with_genres=878,9648&vote_average.gte=7.2&vote_count.gte=500' },
        { name: 'lp_mood_family', ru: '\u0421\u0435\u043c\u0435\u0439\u043d\u044b\u0439 \u0432\u0435\u0447\u0435\u0440', en: 'Family night', q: 'with_genres=10751&vote_average.gte=6.8&vote_count.gte=300' }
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
                    var lang = Lampa.Storage.get('tmdb_lang', '') || Lampa.Storage.get('language', 'ru') || 'ru';
                    var key = (Lampa.TMDB && Lampa.TMDB.key) ? Lampa.TMDB.key() : TMDB_KEY;
                    var path = pathFn() + (pathFn().indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + key + '&language=' + lang;
                    var direct = 'https://api.themoviedb.org/3/' + path;
                    var relay = (Lampa.TMDB && Lampa.TMDB.api) ? Lampa.TMDB.api(path) : direct;
                    function done(json) {
                        var res = ((json && json.results) || []).slice(0, rank ? 10 : 20);
                        res.forEach(function (r, i) { r.source = 'tmdb'; if (rank) r.lp_rank = i + 1; });
                        call({ title: L(ru, en), results: res, total_pages: 1, source: 'tmdb' });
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
        tmdbRow('lp_top10', '\u0422\u043e\u043f-10 \u043d\u0435\u0434\u0435\u043b\u0438', 'Top 10 this week', 1, 'lp_top10', function () { return 'trending/movie/week'; }, true);
        tmdbRow('lp_best_month', '\u041b\u0443\u0447\u0448\u0435\u0435 \u0437\u0430 \u043c\u0435\u0441\u044f\u0446', 'Best of the month', 2, 'lp_best_month', function () {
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
                    if (!bool(field('lp_moods'))) return;
                    return function (call) {
                        var lang = Lampa.Storage.get('tmdb_lang', '') || Lampa.Storage.get('language', 'ru') || 'ru';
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

    var onFull = safe('card', function (e) {
        if (!e || e.type !== 'complite') return;
        if (e.object && e.object.lp_done) return;
        if (e.object && e.data && e.data.movie) e.object.lp_movie = e.data.movie;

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
                if (!act || act.component !== 'full') posterColoursOff();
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

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 settings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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


        param('lp_idle', 'select', '6', 'lp_idle', 'lp_idle_d', {
            '0': t('lp_off'), '4': '4 ' + t('lp_sec'), '6': '6 ' + t('lp_sec'), '10': '10 ' + t('lp_sec'), '15': '15 ' + t('lp_sec')
        }, function () { IDLE.wake(); });

        param('lp_trailer_mode', 'select', 'clean', 'lp_trailer_mode', 'lp_trailer_descr', {
            clean: t('lp_trailer_clean'), youtube: t('lp_trailer_youtube'), inner: t('lp_trailer_inner'), 'default': t('lp_trailer_default')
        }, function () {
            var m = field('lp_trailer_mode');
            if (m === 'youtube' || m === 'inner') Lampa.Storage.set('player_launch_trailers', m);
        });

        param('lp_yt_search', 'trigger', true, 'lp_yt_search', 'lp_yt_search_d');

        param('lp_trailer_lang', 'select', 'auto', 'lp_trailer_lang', null, {
            auto: t('lp_lang_auto'), ru: t('lp_lang_ru'), en: t('lp_lang_en')
        });

        param('lp_glass', 'select', 'modern', 'lp_glass', 'lp_glass_d', {
            modern: t('lp_style_modern'), lite: t('lp_glass_lite'), blur: t('lp_glass_blur'), off: t('lp_off')
        }, applyTheme);
        param('lp_focus_lift', 'trigger', true, 'lp_focus_lift', 'lp_focus_lift_d', null, applyTheme);
        param('lp_logo', 'trigger', true, 'lp_logo', 'lp_logo_d');
        param('lp_poster_color', 'trigger', true, 'lp_poster_color', 'lp_poster_color_d', null, function () { if (!bool(field('lp_poster_color'))) posterColoursOff(); });
        param('lp_ends_at', 'trigger', true, 'lp_ends_at', 'lp_ends_at_d');
        param('lp_new_episode', 'trigger', true, 'lp_new_episode', 'lp_new_episode_d');
        param('lp_new_badge', 'trigger', true, 'lp_new_badge', 'lp_new_badge_d');
        param('lp_color_keys', 'trigger', true, 'lp_color_keys', 'lp_color_keys_d');
        param('lp_top10', 'trigger', true, 'lp_top10', 'lp_top10_d');
        param('lp_best_month', 'trigger', true, 'lp_best_month', 'lp_best_month_d');
        param('lp_moods', 'trigger', true, 'lp_moods', 'lp_moods_d');
        param('lp_preview', 'trigger', false, 'lp_preview', 'lp_preview_d');

        param('lp_turbo', 'trigger', false, 'lp_turbo', 'lp_turbo_descr', null, function () { setTurbo(bool(field('lp_turbo'))); });
        param('lp_rating_colors', 'trigger', true, 'lp_rating_colors', 'lp_rating_descr');
        param('lp_hide_reactions', 'trigger', false, 'lp_hide_reactions', 'lp_hide_reactions_d', null, applyTheme);
        param('lp_debug', 'trigger', false, 'lp_debug', 'lp_debug_descr');
    }

    /* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 start \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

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
        window.addEventListener('message', YT.onMessage);
        window.addEventListener('keydown', IDLE.onInput, true);
        window.addEventListener('keyup', IDLE.onKeyUp, true);
        window.addEventListener('mousemove', IDLE.onInput, true);
        window.addEventListener('touchstart', IDLE.onInput, true);
        window.addEventListener('wheel', IDLE.onInput, true);
        window.addEventListener('keydown', onColourKey, true);
        setInterval(scanPosters, 700);
        setInterval(function () { PV.check(); }, 400);
        safe('top rows', addTopRows)();
        safe('moods', addMoods)();
        setInterval(scan, 1000);
        setInterval(checkAway, 400);
        try { if (Lampa.Controller.listener) Lampa.Controller.listener.follow('toggle', function () { setTimeout(checkAway, 0); }); } catch (e) {}

        // Never play the background trailer under a real video
        if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.follow('start', function () { BG.stop(); });

        // Say hello once per version, so it's clear the plugin loaded
        try {
            var raw = Lampa.Storage.get('lp_turbo_saved', '');
            var prev = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
            ['animation', 'advanced_animation'].forEach(function (key) {
                if (prev && prev[key] !== undefined) {
                    Lampa.Storage.set(key, prev[key] !== 'unset' ? prev[key] : key === 'animation');
                    delete prev[key];
                }
            });
            if (raw) Lampa.Storage.set('lp_turbo_saved', JSON.stringify(prev));
        } catch (e) {}

        if (Lampa.Storage.get('lp_version', '') !== VERSION) {
            if (Lampa.Storage.get('lp_glass', '') === 'lite' || Lampa.Storage.get('lp_glass', '') === 'blur') { Lampa.Storage.set('lp_glass', 'modern'); applyTheme(); }
            if (Lampa.Storage.get('lp_trailer_mode', '') === 'youtube') Lampa.Storage.set('lp_trailer_mode', 'clean');
            Lampa.Storage.set('lp_version', VERSION);
            setTimeout(function () { Lampa.Noty.show(t('lp_loaded')); }, 1500);
        }
    });

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
