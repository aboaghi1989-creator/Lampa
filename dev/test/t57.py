# Proportion profiles: switch in Settings without a restart, saved, nothing else changes, Original comes back exactly
import os, sys, json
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
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        J=pg.evaluate
        async def k(d,n=1,w=350):
            for _ in range(n): await J(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        BOX="[...document.querySelectorAll('.n-nav,.n-nav__tab,.n-hero,.n-hero__text,.n-row__title,.n-tile,.n-rank__box')].slice(0,60).map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(v=>Math.round(v*10)/10).join()}).join('|')"
        cls="document.querySelector('.n-app').className"
        foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
        need(await J("!!document.querySelector('.n-hero .is-f')"),'the hero has the focus'); home=await J(BOX)
        need('n-p-original' in await J(cls),'starts in LampaN Original')
        async def settings(card):
            await k('up',14,60); await k('left',10,60); await k('enter'); await pg.wait_for_timeout(300)
            for _ in range(8):
                if 'Настройки' in await J(foc) or 'Settings' in await J(foc): break
                await k('down')
            await k('enter'); await pg.wait_for_timeout(700)
            for _ in range(8):
                if 'Пропорции' in await J(foc): break
                await k('down')
            await k('right'); await pg.wait_for_timeout(200)
            for _ in range(3):
                if card in await J(foc): break
                await k('right' if card=='Netflix' else 'left')
            need(card in await J(foc),'card in focus: '+card)
            before=json.loads(await J('JSON.stringify(store)'))
            await k('enter'); await pg.wait_for_timeout(300)
            after=json.loads(await J('JSON.stringify(store)'))
            ch=[x for x in set(before)|set(after) if before.get(x)!=after.get(x)]
            need(ch==['ln_prop'],'only ln_prop was written: '+str(ch))
        await settings('Netflix'); await shot('set_netflix')
        need('n-p-netflix' in await J(cls) and 'n-p-original' not in await J(cls),'switched at once, one profile class only')
        need(await J("document.querySelector('.n-prop__c.is-on').textContent.indexOf('Netflix')>=0"),'the tick moved')
        async def tohome():
            await k('back'); await pg.wait_for_timeout(900)
            if not await J("!!document.querySelector('.n-hero')"): await k('back'); await pg.wait_for_timeout(900)
        await tohome()
        need(abs(await J("document.querySelector('.n-hero').getBoundingClientRect().height")-512)<1,'home uses the Netflix hero')
        await shot('nf_nav'); await k('down'); await pg.wait_for_timeout(500); await shot('nf_hero'); await k('down'); await pg.wait_for_timeout(1300); await shot('nf_row')
        r=await J("(()=>{const a=document.querySelector('.n-row.is-act'),q=s=>a.querySelector(s).getBoundingClientRect();return {t:q('.n-row__title').bottom,f:q('.is-f').top,fb:q('.is-f').bottom,i:q('.n-row__info').top,ib:a.querySelector('.n-row__info').lastElementChild.getBoundingClientRect().bottom,n:a.nextElementSibling.getBoundingClientRect().top,w:q('.is-f').width}})()")
        need(r['t']<=r['f'] and r['fb']<r['i'] and r['ib']<r['n'] and abs(r['w']-600)<1,'row: nothing overlaps '+str(r))
        await k('right',2); await pg.wait_for_timeout(700)
        need(abs(await J("document.querySelector('.n-row.is-act .is-f').getBoundingClientRect().left")-45.5)<1.5,'the frame stays at the left edge after moving')
        need(await J("[...document.querySelectorAll('.n-row.is-act .n-tile__po')].slice(0,6).every(i=>i.src)") and await J("!document.querySelector('.n-row.is-act').nextElementSibling.querySelector('img[data-src]')"),'posters of this row and the next are loaded')
        await settings('Original'); await shot('set_original'); await tohome(); await pg.wait_for_timeout(600)
        for _ in range(6):   # back to where the first measurement was taken: the hero's buttons
            if await J("!!document.querySelector('.n-hero .is-f')"): break
            await k('down' if await J("document.querySelector('.n-app').classList.contains('n-in-nav')") else 'up')
        await pg.wait_for_timeout(900)
        need('n-p-original' in await J(cls),'back in LampaN Original')
        now=await J(BOX); need(now==home,'Original home is exactly as before the switch')
        if now!=home: print([x for x in zip(home.split('|'),now.split('|')) if x[0]!=x[1]][:6])
        need(not errs,'no errors '+str(errs[:2]))
        print('PASS' if not bad else 'FAILED %d'%len(bad)); await b.close()
asyncio.run(main())
