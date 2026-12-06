/*!
 * Lampa Plus loader
 * This small file never changes. Every time Lampa starts, it downloads the newest
 * lampa-plus.js straight from GitHub, so updates arrive without any cache problems.
 */
(function () {
    'use strict';

    if (window.lampa_plus_loader) return;
    window.lampa_plus_loader = true;

    var SOURCES = [
        'https://raw.githubusercontent.com/aboaghi1989-creator/Lampa/main/lampa-plus.js',
        'https://cdn.jsdelivr.net/gh/aboaghi1989-creator/Lampa@main/lampa-plus.js'
    ];

    function run(code) {
        var s = document.createElement('script');
        s.type = 'text/javascript';
        try { s.appendChild(document.createTextNode(code)); }
        catch (e) { s.text = code; }
        document.body.appendChild(s);
    }

    function save(code) {
        try { localStorage.setItem('lampa_plus_code', code); } catch (e) {}
    }

    function fromSaved() {
        try {
            var code = localStorage.getItem('lampa_plus_code');
            if (code) { run(code); return true; }
        } catch (e) {}
        return false;
    }

    function get(i) {
        if (i >= SOURCES.length) {
            // Offline or GitHub unreachable: use the last copy that worked
            fromSaved();
            return;
        }

        var url = SOURCES[i] + '?t=' + Date.now();
        var x = new XMLHttpRequest();
        x.open('GET', url, true);
        x.timeout = 10000;
        x.onload = function () {
            var code = x.responseText || '';
            if (x.status === 200 && code.indexOf('Lampa Plus') >= 0) {
                save(code);
                run(code);
            } else get(i + 1);
        };
        x.onerror = x.ontimeout = function () { get(i + 1); };
        try { x.send(); } catch (e) { get(i + 1); }
    }

    get(0);
})();
