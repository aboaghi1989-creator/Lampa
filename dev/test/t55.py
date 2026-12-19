# 2.47: what the checker found — late trailers never start behind a film or the screensaver, Back steps with torrents, search keeps its focus
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright


OUT=os.environ.get('LN_SHOTS','')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.youtube.com/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.add_init_script("window.slow=0;window.slowS=0;window.plays=0;addEventListener('message',e=>{if(e.data&&e.data.lnb&&e.data.type==='state'&&e.data.data.state===1)window.plays++})")
        await pg.goto('http://lampa.test/h.html')
        await pg.evaluate("""()=>{const R=Lampa.Reguest;Lampa.Reguest=function(){R.apply(this,arguments);const s=this.silent;this.silent=(u,ok0,no,...r)=>{const ok=j=>{if(window.fresh&&j&&j.results&&!u.includes('/videos'))j.results.forEach(x=>{x.id+=window.fresh});ok0(j)};if(u.includes('/videos'))window.asked=Date.now();const w=u.includes('/videos')?window.slow:(u.includes('discover/')||u.includes('search/'))?window.slowS:0;w?setTimeout(()=>s(u,ok,no,...r),w):s(u,ok,no,...r)}};
            Lampa.Component.add('full',function(o){this.create=()=>{};this.start=()=>{};this.stop=()=>{};this.destroy=()=>{}});}""")
        await pg.wait_for_timeout(5000)
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        async def k(d,n=1,w=380):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        J=pg.evaluate
        foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
        async def series():
            await k('up',6,120); await k('left',8,100); await k('right',3,150); await k('enter'); await pg.wait_for_timeout(1500); await k('down'); await k('down')
        # 1. Play pressed before the trailer is known
        await J("window.fresh=5000;window.slow=3000"); await series(); await k('right',6,60); await k('enter',1,250)
        need(await J("!!document.querySelector('.n-over.on')"),'details open'); n0=await J("plays"); need(await J("Date.now()-window.asked")<2500,'its trailer is still being looked up')
        await k('enter',1,200); st=await J("stack.map(s=>s.component)"); await pg.wait_for_timeout(5000)
        need(st[-1]=='full' and await J("plays")==n0,'Play before the trailer is found: no trailer starts behind it '+str(st))
        await J("Lampa.Activity.backward()"); await pg.wait_for_timeout(800); await J("document.querySelectorAll('.n-load').forEach(e=>e.classList.remove('on'))")
        need(await J("document.querySelector('.n-app').classList.contains('on')"),'back in Lampa N')
        await k('back'); await pg.wait_for_timeout(900)
        # 2. Trailer pressed, then another key: the late answer is dropped
        await J("window.slow=2500; window.tp=0; Lampa.Player.play=()=>{window.tp++}; 0"); 
        # Return through the same known path used by section 1. The old sequence moved
        # down into the category chips, then Enter rebuilt the row instead of opening details.
        await series(); await k('right',4,150); await k('enter',1,250); await pg.wait_for_timeout(900)
        menu=await J("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent.trim())")
        if not await J("!!document.querySelector('.n-over.on .n-dp')"):
            raise AssertionError('section 2 setup did not open details; focus='+str(await J(foc))+' menu='+repr(menu))
        it=next((i for i,x in enumerate(menu) if 'Трейлер' in x or 'Trailer' in x),None)
        if it is None: raise AssertionError('section 2 details menu has no trailer action: '+repr(menu))
        await k('down',it,60); await k('enter',1,100); await k('up',1,100); await pg.wait_for_timeout(4000)
        need(await J("tp")==0 and not await J("!!document.querySelector('.ln-tp')"),'Trailer, then another key: the late trailer does not open')
        await k('back'); await pg.wait_for_timeout(900); await J("window.slow=0"); await series()
        # 3. torrents as the play source: one Back per step
        await J("""()=>{window.slow=0;store.ln_play_src='torrents';Lampa.Parser={get:(p,ok)=>setTimeout(()=>ok({Results:[{Title:'Show.S01E02.1080p',size:'3 GB',Seeders:820,Peers:9}]}),200)};Lampa.Torrent={start(){}}}""")
        await k('enter'); await pg.wait_for_timeout(1200)
        menu=await J("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent)"); ie=next(i for i,x in enumerate(menu) if 'Эпизод' in x)
        await k('enter'); await pg.wait_for_timeout(700); need(await J("!!document.querySelector('.n-eps.on.n-tor')"),'Play opens torrents')
        await k('back'); need(await J("!!document.querySelector('.n-over.on') && !document.querySelector('.n-eps.on')"),'Back: details')
        await k('down',ie); await k('enter'); await pg.wait_for_timeout(1200); await k('right'); await k('down'); ep=await J(foc)
        await k('enter'); await pg.wait_for_timeout(800); need(await J("!!document.querySelector('.n-eps.on.n-tor')"),'an episode opens its torrents')
        await k('back'); await pg.wait_for_timeout(1000); need(await J(foc)==ep and 'Серия' in ep,'Back: the same episode again')
        await k('back'); need(await J("!document.querySelector('.n-eps.on') && !!document.querySelector('.n-dp__menu .is-f')"),'Back: details')
        await k('up',6,80); await k('down'); await k('enter'); await pg.wait_for_timeout(700); await k('back'); need(await J("!document.querySelector('.n-eps.on')"),'Torrents, Back: details, not episodes')
        await k('back'); await pg.wait_for_timeout(900); need(await J("!document.querySelector('.n-over.on') && !!document.querySelector('.n-view .is-f')"),'Back: home row')
        # 4. search: results change under the remote
        await k('up',6,120); await k('left',8,100); await k('right'); await k('enter'); await pg.wait_for_timeout(1200)
        await J("window.slowS=1500"); await k('down',14,60); await k('enter',1,80); await k('right',1,80); on=await J("!!document.querySelector('.n-sres .is-f')"); await pg.wait_for_timeout(2500)
        need(on and await J("!!document.querySelector('.n-sres .is-f')"),'search: focus stays on the posters when new ones arrive')
        # 5. the screensaver stops a details trailer
        await J("window.slow=0"); await k('enter')
        try: await pg.wait_for_function("document.querySelector('.n-pv').classList.contains('on')",timeout=8000) # it shows once YouTube's mark is gone
        except Exception: pass
        playing=await J("document.querySelector('.n-pv').classList.contains('on')")
        need(playing,'details trailer plays')
        await J("document.querySelector('.n-pop__item[data-act=saver]') && $('.n-pop__item[data-act=saver]').trigger('n:enter')"); await pg.wait_for_timeout(1500)
        need(await J("document.querySelector('.n-saver').classList.contains('on')") and not await J("document.querySelector('.n-pv').classList.contains('on')"),'screensaver: the trailer stopped')
        print('PASS' if not bad and not errs else 'FAIL '+str(bad),'errors',errs)
        await b.close()
asyncio.run(main())
