    /* ── Screensaver ── */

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
                            s.querySelector('.n-saver__label').textContent = list === pool ? L('Из вашего списка', 'From your list') : L('Популярное', 'Popular now');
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
