    /* Search */
    var KB = {
        ru: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
        en: 'abcdefghijklmnopqrstuvwxyz1234567890'
    };

    var KB_GENRES = [
        ['Комедии', 'Comedies', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=35'],
        ['Боевики', 'Action', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=28'],
        ['Для всей семьи', 'Kids & family', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=10751'],
        ['Ужасы', 'Horror', 'discover/movie?sort_by=popularity.desc&vote_count.gte=100&with_genres=27'],
        ['Документальные', 'Documentaries', 'discover/movie?sort_by=popularity.desc&vote_count.gte=20&with_genres=99'],
        ['Аниме', 'Anime', 'discover/tv?sort_by=popularity.desc&vote_count.gte=50&with_genres=16&with_original_language=ja', true]
    ];

    // Netflix: a small 6-column keyboard with space and delete on top, genres under it, tall posters on the right
    SCREENS.search = function () {
        NAPP.view.classList.add('n-page', 'n-search');
        var lang = Lampa.Storage.get('language', 'ru') === 'en' ? 'en' : 'ru';
        var q = '', ask = 0, timer;
        var wrap = document.createElement('div');
        wrap.className = 'n-sw';
        wrap.innerHTML = '<div class="n-kbw"><div class="n-kb__input"></div><div class="n-sec n-kb"><div class="n-kb__fn"></div><div class="n-kb__keys"></div></div><div class="n-sec n-kb__gen"></div></div>' +
            '<div class="n-sres"><div class="n-rows"><div class="n-scroll" data-mode="fit"></div></div></div>';
        NAPP.view.appendChild(wrap);
        var input = wrap.querySelector('.n-kb__input'), keys = wrap.querySelector('.n-kb__keys'), fn = wrap.querySelector('.n-kb__fn');
        var gen = wrap.querySelector('.n-kb__gen'), scroll = wrap.querySelector('.n-scroll');

        function draw() {
            input.innerHTML = q ? '<span>' + esc(q) + '</span><i></i>' : '<em>' + esc(L('Фильмы, сериалы, актёры', 'Films, series, actors')) + '</em>';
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
         [esc(L('Сброс', 'Clear')), function () { q = ''; draw(); search(); }],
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
            grid.innerHTML = '<h2 class="n-row__title">' + esc(res.length ? title : L('Ничего не найдено', 'Nothing found')) + '</h2>';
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
                    fill(L('Лучшие совпадения', 'Top results'), res, 12);
                    if (people.length) {
                        var ps = document.createElement('section');
                        ps.className = 'n-sec n-people';
                        ps.innerHTML = '<h2 class="n-row__title">' + esc(L('Люди', 'People')) + '</h2><div class="n-people__list"></div>';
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
            tmdb('trending/all/day', function (j) { if (my === ask) fill(L('Рекомендации для вас', 'Your search recommendations'), (j && j.results) || [], 8); });
        }
        buildKeys();
        draw();
        trending();
    };

