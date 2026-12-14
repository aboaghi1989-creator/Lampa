/*!
 * Lampa N loader
 * This small file rarely changes. Every time Lampa starts, it downloads the newest
 * lampa-n.js straight from GitHub, so updates arrive without any cache problems.
 * If GitHub is slow and Lampa is already ready, the last saved copy starts at once
 * and the fresh one is kept for the next start.
 * It runs inside Lampa. (Lampa.Extensions checks for that word to mark it as working.)
 */
(function () {
    'use strict';

    if (window.lampa_n_loader) return;
    window.lampa_n_loader = true;

    var SOURCES = [
        'https://raw.githubusercontent.com/aboaghi1989-creator/Lampa/main/lampa-n.js',
        'https://cdn.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/lampa-n.js'
    ];

    // Black "N" screen straight away, so Lampa's own loading screen is hidden while Lampa N starts.
    // Lampa N swaps it for its own identical splash; it never stays longer than 20 s.
    function cover() {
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
            setTimeout(drop, 20000);
        } catch (e) {}
    }

    function drop() {
        var c = document.getElementById('ln-boot');
        if (c && c.parentNode) c.parentNode.removeChild(c);
    }

    // Developer only (Lampa N Settings -> About in Dev mode): a test copy from the developer's computer is tried
    // first for at most 24 hours. It is never saved, so the stored copy stays the published one.
    var TEST = null;
    try {
        TEST = JSON.parse(localStorage.getItem('ln_test_src') || 'null');
        if (TEST && TEST.url && TEST.until > Date.now() && TEST.until < Date.now() + 25 * 3600000) SOURCES.unshift(TEST.url);
        else TEST = null;
    } catch (e) { TEST = null; }
    var testing = !!TEST;

    var started = false;

    function run(code) {
        if (started) return;
        started = true;
        var s = document.createElement('script');
        s.type = 'text/javascript';
        try { s.appendChild(document.createTextNode(code)); }
        catch (e) { s.text = code; }
        document.body.appendChild(s);
        if (!window.lampa_n_ready) drop(); // it did not start (e.g. Lampa Plus is on): show Lampa
    }

    function save(code) {
        try { localStorage.setItem('lampa_n_code', code); } catch (e) {}
    }

    function fromSaved() {
        try {
            var code = localStorage.getItem('lampa_n_code');
            if (code) { run(code); return true; }
        } catch (e) {}
        return false;
    }

    function get(i) {
        if (i >= SOURCES.length) {
            // Offline or GitHub unreachable: use the last copy that worked
            if (!fromSaved()) drop();
            return;
        }

        var url = SOURCES[i] + '?t=' + Date.now();
        var test = !!TEST && i === 0;
        var x = new XMLHttpRequest();
        x.open('GET', url, true);
        x.timeout = test ? 4000 : 10000;
        x.onload = function () {
            var code = x.responseText || '';
            if (x.status === 200 && code.indexOf('Lampa N') >= 0) {
                if (test) window.lampa_n_test = true; else save(code);
                testing = false;
                run(code); // does nothing if the saved copy already started
            } else { testing = false; get(i + 1); }
        };
        x.onerror = x.ontimeout = function () { testing = false; get(i + 1); };
        try { x.send(); } catch (e) { get(i + 1); }
    }

    try { window.ln_t_loader = window.performance.now(); } catch (e) {}
    cover();
    get(0);

    // Lampa became ready and GitHub has not answered yet: don't keep Lampa N waiting
    try {
        if (!window.appready && window.Lampa && Lampa.Listener) {
            Lampa.Listener.follow('app', function (e) {
                if (e.type === 'ready' && !started && !testing) fromSaved();
            });
        }
    } catch (e) {}
})();
