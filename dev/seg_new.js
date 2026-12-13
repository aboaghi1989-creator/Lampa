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
            ['soon', L('Скоро', 'Coming soon'), 'movie/upcoming'],
            ['week', L('Новое за неделю', 'New this week'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + isoDay(-7) + '&primary_release_date.lte=' + isoDay(0)],
            ['tm', L('Топ-10 фильмов', 'Top 10 films'), 'trending/movie/day'],
            ['tt', L('Топ-10 сериалов', 'Top 10 series'), 'trending/tv/day']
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
            when.textContent = dd <= 0 ? L('Сегодня', 'Today') : dd === 1 ? L('Завтра', 'Tomorrow') : L('Через ' + dd + ' дн.', 'In ' + dd + ' days');
        } else if (TOP.label(d)) when.textContent = TOP.label(d);
        var img = sec.querySelector('.n-news__img');
        $(img).on('n:enter', function () { openDetails(d); });
        var btns = sec.querySelector('.n-news__btns');
        var rem = $('<div class="n-btn n-btn--sm n-f"></div>');
        function label() {
            var on = !!reminders()[d.id];
            rem.html((on ? '✓ ' : '') + esc(on ? L('Напомню', 'Reminder set') : L('Напомнить', 'Remind me')));
        }
        label();
        rem.on('n:enter', function () {
            var r = reminders();
            if (r[d.id]) delete r[d.id]; else r[d.id] = { t: titleOf(d), date: d.release_date || d.first_air_date || '', tv: isTv(d) };
            Lampa.Storage.set('ln_remind', r);
            label();
        });
        var tr = $('<div class="n-btn n-btn--sm n-f">' + esc(L('Трейлер', 'Trailer')) + '</div>');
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
                Lampa.Noty.show(L('Вышло: ', 'Out now: ') + x.t);
                delete r[id];
                changed = true;
            }
        });
        if (changed) Lampa.Storage.set('ln_remind', r);
    }

