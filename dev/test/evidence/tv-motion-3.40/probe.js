
    /* PROBE (scratch only): key 1 makes the page press its own keys at an even pace and reports what each drawn frame showed */
    var PRB = { q: [], t0: Date.now(), busy: false, ms: 0, n: 0, add: function (x) {
        var me = this; me.q.push(((Date.now() - me.t0) / 1000).toFixed(1) + ' ' + x);
        if (!me.tm) me.tm = setTimeout(function () { me.tm = 0; var d = me.q.splice(0, 12).join('|'); new Image().src = 'http://192.168.1.12:18765/log?n=' + Date.now() + '&d=' + encodeURIComponent(d); if (me.q.length) me.add('-'); }, 400);
    } };
    var prbPaint = focusPaint;
    focusPaint = function () { var t = performance.now(); prbPaint(); PRB.ms += performance.now() - t; PRB.n++; };
    function prbQ(s) { return document.querySelector(s); }
    function prbWait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    async function prbRest() {
        var still = 0, e = Date.now() + 8000;
        while (still < 6 && Date.now() < e) { await prbWait(100); var run = NAPP.paintRaf || ['.n-view .n-scroll', '.n-nav__pill', '.n-row.is-act .n-row__track'].some(function (s) { var x = prbQ(s); return x && x.getAnimations({ subtree: s.indexOf('track') > 0 }).some(function (a) { return a.playState === 'running'; }); }); still = run ? 0 : still + 1; }
    }
    async function prbPlace(what) {
        var i; document.querySelectorAll('.n-view .n-row').forEach(function (x) { x.n_last = null; });
        for (i = 0; i < 40 && !inNav(NAPP.focusEl); i++) { key('up'); await prbWait(250); }
        for (i = 0; i < 8 && !prbQ('.n-nav__tab.is-cur.is-f'); i++) { key('left'); await prbWait(250); }
        if (what !== 'pill') { key('down'); await prbWait(400); }
        if (what === 'row') for (i = 0; i < 12; i++) { var t = prbQ('.n-row.is-act .n-row__track'); if (t && t.children.length >= 13 && !NAPP.focusEl.classList.contains('n-rank')) break; key('down'); await prbWait(500); }
        await prbRest();
    }
    function prbPos(what) {
        if (what === 'page') return { 0: prbQ('.n-view .n-scroll').getBoundingClientRect().top };
        if (what === 'pill') return { 0: -prbQ('.n-nav__pill').getBoundingClientRect().left };
        var c = NAPP.focusEl.parentNode.children, i = Array.prototype.indexOf.call(c, NAPP.focusEl), o = { f: i };
        for (var k = i + 1; k < i + 5 && k < c.length; k++) o[k] = c[k].getBoundingClientRect().left;
        return o;
    }
    function prbRun(what, gap) {
        var n = { row: 9, page: 6, pill: 4 }[what], F = [], P = [], k = 0, next = 0; PRB.ms = 0; PRB.n = 0;
        return new Promise(function (done) {
            function g() {
                var now = performance.now(); var ck = document.timeline ? document.timeline.currentTime : now, ps = prbPos(what); if (F.length && ck - F[F.length - 1][2] < 1) F[F.length - 1] = [now, ps, ck]; else F.push([now, ps, ck]); if (!next) next = now + 80;
                if (k < n && now >= next - 4) { P.push(now); next = Math.max(next + gap, now + gap * 0.6); k++; key(what === 'page' ? 'down' : 'right'); }
                else if (k >= n && now > next + 600) return done();
                requestAnimationFrame(function () { setTimeout(g, 0); });
            }
            requestAnimationFrame(function () { setTimeout(g, 0); });
        }).then(function () {
            var V = [], D = [], i, s = 0, t = 0;
            for (i = 1; i < F.length; i++) {
                var a = F[i - 1][1], b = F[i][1], j = what === 'row' ? b.f + 2 : 0;
                if (F[i][0] <= P[1] || F[i][0] > P[n - 1] + 4 || a[j] === undefined || b[j] === undefined) continue;
                V.push(a[j] - b[j]); D.push(F[i][2] - F[i - 1][2]); s += a[j] - b[j]; t += F[i][2] - F[i - 1][2];
            }
            var sp = s / t, err = 0, still = 0, top = 0, srt = D.slice().sort(function (x, y) { return x - y; });
            for (i = 0; i < V.length; i++) { err += Math.pow(V[i] / D[i] - sp, 2) * D[i]; if (Math.abs(V[i]) < 0.5) still += D[i]; top = Math.max(top, V[i] / D[i] / sp); }
            return [what, gap, 'frames/s ' + (V.length / t * 1000).toFixed(0), 'slowest ' + srt[srt.length - 1].toFixed(0), 'still ' + (still / t * 100).toFixed(0), 'top ' + top.toFixed(1), 'back ' + V.filter(function (v) { return v < -0.5; }).length, 'uneven ' + (Math.sqrt(err / t) / sp).toFixed(2), 'paint ' + (PRB.ms / Math.max(1, PRB.n)).toFixed(0), 'pace ' + ((P[n - 1] - P[0]) / (n - 1)).toFixed(0)].join(' ');
        });
    }
    window.addEventListener('keydown', function (e) {
        if (e.keyCode !== 49 || PRB.busy || !NAPP.visible) return;
        e.preventDefault(); e.stopPropagation(); PRB.busy = true; PRB.add('RUN ' + VERSIONTAG);
        (async function () {
            for (var r = 0; r < 2; r++) for (var w of ['pill', 'page', 'row']) for (var gp of [250, 160]) { await prbPlace(w); PRB.add('M ' + await prbRun(w, gp)); await prbRest(); }
            PRB.add('END'); PRB.busy = false;
        })()['catch'](function (x) { PRB.add('ERR ' + x); PRB.busy = false; });
    }, true);
