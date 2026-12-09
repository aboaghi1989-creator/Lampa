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
                s.querySelector('.n-saver__label').textContent = list === pool ? L('Из вашего списка', 'From your list') : L('Популярное', 'Popular now');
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

