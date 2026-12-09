    /* Search */
    var KB = {
        ru: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
        en: 'abcdefghijklmnopqrstuvwxyz1234567890'
    };

    SCREENS.search = function () {
        NAPP.view.classList.add('n-page', 'n-search');
        var lang = Lampa.Storage.get('language', 'ru') === 'en' ? 'en' : 'ru';
        var q = '';
        var wrap = document.createElement('div');
        wrap.className = 'n-sw';
        wrap.innerHTML = '<div class="n-sec n-kb"><div class="n-kb__label">' + esc(L('Поиск фильмов, сериалов, актёров', 'Search films, series, actors')) + '</div><div class="n-kb__input"></div><div class="n-kb__keys"></div><div class="n-kb__fn"></div></div>' +
            '<div class="n-sres"><div class="n-rows"><div class="n-scroll" data-mode="fit"></div></div></div>';
        NAPP.view.appendChild(wrap);
        var input = wrap.querySelector('.n-kb__input');
        var keys = wrap.querySelector('.n-kb__keys');
        var fn = wrap.querySelector('.n-kb__fn');
        var scroll = wrap.querySelector('.n-scroll');
        var timer;

        function draw() {
            input.textContent = q || ' ';
            input.classList.toggle('is-empty', !q);
        }
        function type(ch) { q += ch; draw(); search(); }
        function buildKeys() {
            keys.innerHTML = '';
            KB[lang].split('').forEach(function (ch) {
                var k = $('<div class="n-key n-f">' + esc(ch) + '</div>');
                k.on('n:enter', function () { type(ch); });
                keys.appendChild(k[0]);
            });
        }
        [[L('Пробел', 'Space'), function () { type(' '); }],
         [L('Удалить', 'Delete'), function () { q = q.slice(0, -1); draw(); search(); }],
         [L('Очистить', 'Clear'), function () { q = ''; draw(); search(); }],
         ['RU / EN', function () { lang = lang === 'ru' ? 'en' : 'ru'; buildKeys(); }]].forEach(function (x) {
            var k = $('<div class="n-key n-key--wide n-f">' + esc(x[0]) + '</div>');
            k.on('n:enter', x[1]);
            fn.appendChild(k[0]);
        });

        function search() {
            clearTimeout(timer);
            timer = setTimeout(function () {
                scroll.innerHTML = '';
                scroll.style.transform = '';
                if (q.trim().length < 2) { trending(); return; }
                tmdb('search/multi?query=' + encodeURIComponent(q.trim()) + '&include_adult=false', function (j) {
                    var res = (j && j.results) || [];
                    var titles = res.filter(function (r) { return (r.media_type === 'movie' || r.media_type === 'tv') && (r.backdrop_path || r.poster_path); });
                    var people = res.filter(function (r) { return r.media_type === 'person' && r.profile_path; }).slice(0, 8);
                    var grid = document.createElement('section');
                    grid.className = 'n-sec n-grid n-grid--3';
                    grid.innerHTML = '<h2 class="n-row__title">' + esc(titles.length ? L('Лучшие совпадения', 'Top results') : L('Ничего не найдено', 'Nothing found')) + '</h2>';
                    titles.slice(0, 12).forEach(function (d) { grid.appendChild(makeTile(d)); });
                    scroll.appendChild(grid);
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
            tmdb('trending/all/day', function (j) {
                if (q.trim().length >= 2) return;
                var grid = document.createElement('section');
                grid.className = 'n-sec n-grid n-grid--3';
                grid.innerHTML = '<h2 class="n-row__title">' + esc(L('Часто ищут', 'Popular searches')) + '</h2>';
                ((j && j.results) || []).filter(function (r) { return r.backdrop_path && r.media_type !== 'person'; }).slice(0, 9).forEach(function (d) { grid.appendChild(makeTile(d)); });
                scroll.appendChild(grid);
            });
        }
        buildKeys();
        draw();
        trending();
    };

