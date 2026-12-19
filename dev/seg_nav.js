    /* ── focus: spatial navigation over .n-f elements, section by section ── */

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

    /* ── proportion profiles (dev/profiles): one class on the app decides every size ── */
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
            // Rank cards do not all have the same width: two-digit numbers are wider than 1–9.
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
        y2 = Math.max(0, y2);
        var y1 = -parseFloat((page.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0;
        if (!page.animate || !page.style.transform) { page.style.transform = 'translateY(' + (-y2) + 'px)'; return; }
        if (Math.abs(y2 - y1) < 0.5) return; // along a row: the page stays, or goes on with what it is doing
        page.style.transition = 'none';
        page.style.transform = 'translateY(' + (-y2) + 'px)';
        var g = glide(page, y2 - y1, function (px) { return 'translateY(' + (px - y2) + 'px)'; }, [page], 270);
        // the page's own slide comes back for other moves once this place has been drawn
        requestAnimationFrame(function () { requestAnimationFrame(function () { if (page.n_gl === g) page.style.transition = ''; }); });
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

    /* ── top menu ── */

    var NAV = [
        ['home', 'Главная', 'Home'],
        ['series', 'Сериалы', 'Series'],
        ['movies', 'Фильмы', 'Films'],
        ['new', 'Новое и популярное', 'New & popular'],
        ['mylist', 'Мой список', 'My list']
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
        html += '<div class="n-pop"><div class="n-pop__item n-f" data-act="settings">' + ICONS.gear + '<span>' + esc(L('Настройки', 'Settings')) + '</span></div>' +
            '<div class="n-pop__item n-f" data-act="saver">' + ICONS.saver + '<span>' + esc(L('Заставка', 'Screensaver')) + '</span></div>' +
            '<div class="n-pop__item n-f" data-act="classic">' + ICONS.out + '<span>' + esc(L('Классическая Lampa', 'Classic Lampa')) + '</span></div></div>';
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

