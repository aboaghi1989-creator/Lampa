# 2.21: an episode picked in Lampa N starts that exact episode in MODS's (season chip, then the episode tile)
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright

FAKE = r"""
window.played=null; window.chipPress=0;
Lampa.Component.add('full',function(o){this.create=()=>{setTimeout(()=>{var h=$('<div class="fake"><div class="full-start__button selector">MODS\'s</div></div>');h.find('.selector').on('hover:enter',()=>{h.remove();Lampa.Activity.push({component:'modss_online'})});$('body').append(h);},300)};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});
Lampa.Component.add('modss_online',function(){
  var box;
  function tiles(s,n){ box.find('.torrent-list').empty(); for(var e=1;e<=n;e++){ (function(e){ var t=$('<div class="online_modss selector"><div class="online_modss__episode-number-season">S'+s+':E'+e+'</div></div>'); t.on('hover:enter',()=>{window.played='S'+s+':E'+e}); box.find('.torrent-list').append(t); })(e);} }
  this.create=()=>{ box=$('<div class="mods-fake"><div class="seasons"></div><div class="torrent-list"></div></div>'); $('body').append(box);
    [1,2,3].forEach(s=>{ var c=$('<div class="modss-seasons__item selector'+(s==1?' modss-chip--active':'')+'"><span>Сезон '+s+'</span><div>8 episodes</div></div>');
      c.on('hover:enter',()=>{window.chipPress++; box.find('.modss-seasons__item').removeClass('modss-chip--active'); c.addClass('modss-chip--active'); box.find('.torrent-list').empty(); setTimeout(()=>tiles(s,8),900);}); box.find('.seasons').append(c); });
    setTimeout(()=>tiles(1,8),700); };
  this.start=()=>{};this.stop=()=>{};this.destroy=()=>{box.remove()};
});
"""

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        async def k(d,n=1,w=380):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        foc="(document.querySelector('.is-f')||{}).textContent"
        await pg.evaluate(FAKE)
        await k('up',3); await k('left',8,150); await k('right',3); await k('enter'); await pg.wait_for_timeout(2000)
        await k('down'); await k('down'); await k('enter'); await pg.wait_for_timeout(1800)
        menu = await pg.evaluate("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent)")
        idx = next((i for i,t in enumerate(menu) if 'Эпизод' in t or 'Episode' in t), None)
        print('details menu:', menu)
        await k('down', idx); await k('enter'); await pg.wait_for_timeout(1500)
        chips = await pg.evaluate("[...document.querySelectorAll('.n-eps .n-es__s')].map(e=>e.textContent+(e.classList.contains('is-on')?'*':''))")
        print('season chips:', chips)
        # the 2nd season in the column, then the 3rd episode
        await k('up',5); await k('down'); await pg.wait_for_timeout(1200)
        await k('right'); await k('down',2)
        ep = await pg.evaluate(foc); on = await pg.evaluate("(document.querySelector('.n-eps .n-es__s.is-on b')||{}).textContent")
        print('picked:', on, '/', ep[:40])
        await k('enter'); await pg.wait_for_timeout(5500)
        print('stack:', await pg.evaluate("stack.map(s=>s.component)"), 'played:', await pg.evaluate("played"), 'chip presses:', await pg.evaluate("chipPress"), 'cover:', await pg.evaluate("(document.querySelector('.n-load')||{}).className"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
