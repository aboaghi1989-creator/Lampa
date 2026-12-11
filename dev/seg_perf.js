    /* ── Performance recorder (Settings → Watching → Dev mode): measures, changes nothing ──
       While keys are pressed, and for 8 s after a page opens, it records:
         · key → frame: from the remote's key event to the first frame drawn after it (what the eye feels);
         · waited: how long the key event sat in the queue before Lampa N could even start on it;
         · handled: Lampa N's own time for the key;
         · frames: time between drawn frames (P50 / P95 / P99; over 20 ms counts as a stutter at 60 Hz);
         · long tasks: page work over 50 ms that held everything up;
         · where the time went: Lampa N's own functions, inclusive times.
       The result shows in a small box (bottom right) and in Settings → About. Nothing leaves the TV. */
    // Dev mode A/B: every other start of Lampa loads every row's pictures at once as before (box and About show which)
    var PERF_AB = '';
    try {
        if (bool(field('ln_dev'))) {
            var abN = (+localStorage.getItem('ln_ab') || 0) + 1;
            localStorage.setItem('ln_ab', abN);
            PERF_AB = abN % 2 ? 'all pics' : 'pics near';
        }
    } catch (e) {}
    PICS.on = PERF_AB !== 'all pics';
    var PERF = {
        on: false, w: null, last: [], obs: null,
        init: function () {
            PERF.on = bool(field('ln_dev'));
            if (!PERF.on || !window.performance || !performance.now) return;
            PERF.t0 = performance.now();
            PERF.startLong = [];
            try {
                new PerformanceObserver(function (l) {
                    l.getEntries().forEach(function (x) {
                        var a = x.attribution && x.attribution[0];
                        if (x.startTime < PERF.t0 + 25000) PERF.startLong.push({ d: x.duration, y: !!(a && a.containerSrc), t: x.startTime });
                    });
                }).observe({ type: 'longtask', buffered: true });
            } catch (e) {}
            window.addEventListener('keydown', function (e) {
                if (!NAPP.visible || [37, 38, 39, 40, 13].indexOf(e.keyCode) < 0) return;
                var w = PERF.open('keys'), now = performance.now();
                w.keys++;
                if (w.keyT.length < 3) w.keyT.push(Math.round(now - w.t));
                if (e.timeStamp > 0 && e.timeStamp <= now + 1) w.wait.push(now - e.timeStamp);
                var t0 = e.timeStamp > 0 && e.timeStamp <= now + 1 ? e.timeStamp : now;
                requestAnimationFrame(function (ts) { if (PERF.w === w) w.k2f.push(Math.max(0, ts - t0)); });
                PERF.close(2500);
            }, true);
            try {
                PERF.obs = new PerformanceObserver(function (l) {
                    var w = PERF.w;
                    if (!w) return;
                    l.getEntries().forEach(function (x) {
                        w.long.push(x.duration);
                        // whose work it was: our page ('self') or a frame inside it (the trailer player)
                        var a = x.attribution && x.attribution[0], who = (x.name || '?') + (a && a.containerSrc ? ' ' + String(a.containerSrc).replace(/^https?:\/\/([^\/]+).*/, '$1') : '');
                        w.who[who] = (w.who[who] || 0) + x.duration;
                        if (w.when.length < 8) w.when.push(Math.round(x.startTime - w.t) + (a && a.containerSrc ? 'y' : 's') + Math.round(x.duration));
                    });
                });
                PERF.obs.observe({ entryTypes: ['longtask'] });
            } catch (e) {}
            // Lampa N's own work, timed where it is done (each name inclusive of what it calls)
            setFocus = PERF.wrap('focus', setFocus);
            placeTrack = PERF.wrap('slide', placeTrack);
            bringIntoView = PERF.wrap('scroll', bringIntoView);
            activateRow = PERF.wrap('row open', activateRow);
            catFocus = PERF.wrap('cat focus', catFocus);
            catAddRows = PERF.wrap('add rows', catAddRows);
            catMore = PERF.wrap('more titles', catMore);
            catWindow = PERF.wrap('draw window', catWindow);
            makeRow = PERF.wrap('make row', makeRow);
            makeTile = PERF.wrap('make tile', makeTile);
            makeRank = PERF.wrap('make rank', makeRank);
            loadPosters = PERF.wrap('posters', loadPosters);
            prefetchAround = PERF.wrap('trailer prefetch', prefetchAround);
            var mv = move;
            move = PERF.wrap('move', function (d) { PERF.flush('layout before key'); return mv(d); });
            var fp = focusPaint;
            focusPaint = function () { PERF.flush('layout before paint'); return fp.apply(this, arguments); };
            focusPaint = PERF.wrap('paint', focusPaint);
            var ap = activateRow;
            activateRow = function (e, prev) { PERF.flush('layout in paint'); return ap(e, prev); };
            freeRun = PERF.wrap('later', freeRun);
            var get = getJSON;
            getJSON = function (url, ok, fail) {
                return get(url, PERF.wrap('answers', ok), fail);
            };
            var on = $.fn.trigger;
            $.fn.trigger = function (ev) {
                if (ev === 'n:focus' || ev === 'n:blur') { var t = performance.now(), r = on.apply(this, arguments); PERF.add(ev === 'n:focus' ? 'on focus' : 'on blur', performance.now() - t); return r; }
                return on.apply(this, arguments);
            };
            PERF.box = document.createElement('div');
            PERF.box.className = 'n-perf';
            document.body.appendChild(PERF.box);
        },
        // time the browser needs to bring the page up to date before our code can read it (style + layout)
        flush: function (name) {
            if (!PERF.w) return;
            var t = performance.now();
            void document.body.offsetHeight;
            PERF.add(name, performance.now() - t);
        },
        wrap: function (name, fn) {
            if (typeof fn !== 'function') return fn;
            return function () {
                if (!PERF.w) return fn.apply(this, arguments);
                var t = performance.now();
                try { return fn.apply(this, arguments); } finally { PERF.add(name, performance.now() - t); }
            };
        },
        add: function (name, ms) {
            var w = PERF.w;
            if (!w) return;
            var s = w.fn[name] || (w.fn[name] = { n: 0, ms: 0, max: 0 });
            s.n++; s.ms += ms; if (ms > s.max) s.max = ms;
        },
        // a recording window: 'keys' while the remote is used, or a page opening
        open: function (kind) {
            if (PERF.w && (PERF.w.kind === kind || kind === 'keys')) { if (kind === 'keys' && PERF.w.kind !== 'keys') PERF.w.keysIn = true; return PERF.w; }
            if (PERF.w) PERF.done();
            var w = PERF.w = { kind: kind, t: performance.now(), keys: 0, wait: [], k2f: [], frames: [], long: [], fn: {}, who: {}, when: [], keyT: [], tr0: !!(NAPP.el && NAPP.el.querySelector('.is-play')) };
            var last = 0;
            (function tick(ts) {
                if (PERF.w !== w) return;
                if (last) w.frames.push(ts - last);
                last = ts;
                requestAnimationFrame(tick);
            })(0);
            return w;
        },
        close: function (ms) {
            clearTimeout(PERF.timer);
            PERF.timer = setTimeout(PERF.done, ms);
        },
        page: function (screen) {
            if (!PERF.on) return;
            if (PERF.w) PERF.done();
            PERF.open('open ' + screen);
            PERF.close(PERF.first ? 8000 : 25000);
            PERF.first = true;
        },
        done: function () {
            var w = PERF.w;
            if (!w) return;
            PERF.w = null;
            clearTimeout(PERF.timer);
            function pc(a, p) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; }
            function r(x) { return Math.round(x); }
            var fr = w.frames, slow = fr.filter(function (x) { return x > 20; }).length, mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0;
            var top = Object.keys(w.fn).map(function (k) { return [k, w.fn[k]]; }).sort(function (a, b) { return b[1].ms - a[1].ms; }).slice(0, 6)
                .map(function (x) { return x[0] + ' ' + r(x[1].ms) + '/' + x[1].n + (x[1].max > 30 ? ' max ' + r(x[1].max) : ''); });
            var s = {
                kind: w.kind + (w.keysIn ? '+keys' : '') + (PERF_AB ? ' [' + PERF_AB + ']' : ''), secs: ((performance.now() - w.t) / 1000).toFixed(1), keys: w.keys,
                k2f: w.k2f.length ? r(pc(w.k2f, .5)) + '/' + r(pc(w.k2f, .95)) + '/' + r(Math.max.apply(null, w.k2f)) : '-',
                wait: w.wait.length ? r(pc(w.wait, .5)) + '/' + r(pc(w.wait, .95)) : '-',
                frames: fr.length + ' · ' + r(pc(fr, .5)) + '/' + r(pc(fr, .95)) + '/' + r(pc(fr, .99)) + ' · slow ' + Math.round(100 * slow / Math.max(1, fr.length)) + '%',
                long: w.long.length + ' · ' + r(w.long.reduce(function (a, b) { return a + b; }, 0)) + ' ms · max ' + r(w.long.length ? Math.max.apply(null, w.long) : 0),
                top: top, mem: mem, dom: document.getElementsByTagName('*').length, rows: NAPP.view ? NAPP.view.querySelectorAll('.n-row').length : 0,
                imgs: NAPP.view ? NAPP.view.querySelectorAll('img[src]').length : 0, tr: (w.tr0 ? 'trailer at start' : 'no trailer at start') + ((NAPP.el && NAPP.el.querySelector('.is-play')) ? ', on at end' : ''),
                when: 'keys at ' + w.keyT.join(',') + ' · long at ' + w.when.join(' '),
                who: Object.keys(w.who).map(function (k) { return k + ' ' + r(w.who[k]); }).join(', ')
            };
            PERF.last.unshift(s);
            PERF.last = PERF.last.slice(0, 8);
            if (PERF.box) {
                PERF.box.innerHTML = PERF.last.slice(0, 3).map(function (x) {
                    return '<div><b>' + esc(x.kind) + '</b> ' + x.secs + ' s · keys ' + x.keys + ' · key→frame ' + x.k2f + ' · waited ' + x.wait + '<br>frames ' + x.frames + ' · long ' + x.long + ' · heap ' + x.mem + ' MB<br>page ' + x.dom + ' el · ' + x.rows + ' rows · ' + x.imgs + ' pics · ' + x.tr + (x.who ? ' · long by ' + esc(x.who) : '') + '<br>' + esc(x.when) + '<br>' + esc(x.top.join(' · ')) + '</div>';
                }).join('');
            }
        },
        // Dev mode, About: every Lampa extension with on/off, download time and size, and the page's long tasks
        // since it started (before Lampa N was loaded too)
        plugins: function () {
            var list = [];
            try { list = Lampa.Storage.get('plugins', []) || []; } catch (e) {}
            if (typeof list === 'string') try { list = JSON.parse(list); } catch (e) { list = []; }
            var res = performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
            var out = list.map(function (p) {
                var u = String(p.url || p.link || p || ''), short = u.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
                var r = res.filter(function (x) { return x.name.indexOf(short) >= 0; })[0];
                return (p.status === 0 || p.status === false ? 'OFF ' : '') + short + (r ? ' ' + Math.round(r.duration) + ' ms' + (r.transferSize ? ' ' + Math.round(r.transferSize / 1024) + ' KB' : '') : '');
            });
            var lt = PERF.startLong || [];
            function sum(f) { return Math.round(lt.filter(f).reduce(function (a, x) { return a + x.d; }, 0)); }
            var end = PERF.t0 + 25000;
            return (PERF_AB ? '[' + PERF_AB + '] ' : '') + 'Extensions (' + list.length + '): ' + out.join(' · ') + ' | long tasks up to 25 s after Lampa N: ' + lt.length + ', ' + sum(function () { return true; }) + ' ms, of them trailer frame ' + sum(function (x) { return x.y; }) +
                ' ms; first 10 s ' + sum(function (x) { return x.t < PERF.t0 + 10000; }) + ', 10-25 s ' + sum(function (x) { return x.t >= PERF.t0 + 10000 && x.t < end; }) + ' ms (Lampa N loaded at ' + Math.round(PERF.t0 || 0) + ' ms)';
        },
        text: function () {
            return PERF.last.map(function (x) { return x.kind + ' ' + x.secs + 's keys ' + x.keys + ' k→f ' + x.k2f + ' wait ' + x.wait + ' frames ' + x.frames + ' long ' + x.long + ' | ' + x.top.join(', '); }).join('\n');
        }
    };
    safe('perf', PERF.init)();
    window.lampaNPerf = PERF;
