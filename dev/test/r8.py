# Category buttons (Bigger catalogue): Home in Netflix's order (under Top 10 films, above Only on Netflix), Films / Series with
# their own kind only; going round, opening a category page, Back to the button
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
OUT=os.environ.get('LN_SHOTS','')
F="()=>{const f=document.querySelector('.n-view .is-f');if(!f)return null;return {cat:f.classList.contains('n-cat'),i:f.n_cat,at:[...f.parentNode.children].indexOf(f),text:f.textContent,screen:document.querySelector('.n-nav__tab.is-cur')?document.querySelector('.n-nav__tab.is-cur').dataset.go:'-',x:f.parentNode.style.transform,left:Math.round(f.getBoundingClientRect().left)}}"
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        b,pg=await setup(p,); J=pg.evaluate
        async def k(key,n=1,w=350):
            for _ in range(n): await pg.keyboard.press(key); await pg.wait_for_timeout(w)
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        ROWS="()=>[...document.querySelector('.n-view .n-scroll').children].map(x=>x.classList.contains('n-cats')?'[buttons]':x.classList.contains('n-hero')?'[hero]':(x.querySelector('.n-row__title')||{}).textContent||'?')"
        await pg.wait_for_timeout(3000); order=await J(ROWS); print('   home:',order[:9])
        i=order.index('[buttons]') if '[buttons]' in order else -1
        need(i>0 and order[i-1]=='Top 10 films today' and order[i+1]=='Only on Netflix','home: buttons under Top 10 films today, above Only on Netflix')
        need(order[:3]==['[hero]','Top 10 series today','Coming soon'] or order[:4]==['[hero]','Top 10 series today','Continue watching','Coming soon'],'home: Netflix order at the top')
        async def down_to_buttons():
            for _ in range(12):
                f=await J(F)
                if f and f['cat']: return f
                await k('ArrowDown',1,500)
            return await J(F)
        f=await down_to_buttons(); need(f and f['cat'] and f['i']==0,'down to the first category button %s'%(f and f['text']))
        x0=f['left']; await shot('c_chips')
        await k('ArrowRight',3); f=await J(F); need(f['i']==3 and abs(f['left']-x0)<3,'right 3: %s, still in the first place (%d)'%(f['text'],f['left']))
        n=await J("CATS_N=document.querySelectorAll('.n-cat').length/2"); await k('ArrowRight',int(n)-3+2,300); await pg.wait_for_timeout(600); f=await J(F)
        need(f['i']==2 and f['at']==2 and abs(f['left']-x0)<3,'round the end: %s (button %d of %d, copy place %d)'%(f['text'],f['i'],n,f['at']))
        await k('ArrowLeft',3,300); await pg.wait_for_timeout(500); f=await J(F); need(f['i']==n-1,'left round the start: %s'%f['text'])
        await k('ArrowRight',3,300); await pg.wait_for_timeout(500); f=await J(F); need(f['i']==2,'on %s'%f['text'])
        await k('Enter',1,4000); await shot('c_page')
        h=await J("()=>(document.querySelector('.n-catpage__h')||{}).textContent"); need(h=='Thrillers','category page: %s'%h)
        await k('ArrowDown',8,500); await pg.wait_for_timeout(2500); await shot('c_rows')
        t=await J("()=>[...document.querySelectorAll('.n-view .n-row__title')].map(x=>x.textContent)"); print('   rows:',t)
        need(len(t)>=10 and 'Films' in t and 'Series' in t,'its rows: %d'%len(t))
        need(await J("()=>!!document.querySelector('.n-view .n-row .is-f')"),'focus in a row')
        await k('ArrowRight',30,150); await pg.wait_for_timeout(2000)
        r=await J("()=>{const f=document.querySelector('.n-view .is-f');return [...f.parentNode.children].indexOf(f)}"); need(r==30,'its rows go on to the right (%d)'%r)
        await k('Escape',1,900); await k('Escape',1,3500); f=await J(F)
        need(f and f['cat'] and f['i']==2 and f['screen']=='home','Back, Back: home, on the same button (%s)'%(f and f['text']))
        await shot('c_back')
        await k('ArrowRight',1); await k('ArrowLeft',3); await k('Enter',1,3000)
        need(await J("()=>(document.querySelector('.n-nav__tab.is-cur')||{dataset:{}}).dataset.go")=='new','New & popular opens its own page')
        await k('Escape',1,900); await k('Escape',1,3500); f=await J(F); need(f and f['cat'] and f['i']==0,'and Back, Back returns to its button (%s)'%(f and f['text']))
        # Films: film categories only; a category page of films only; Back to the Films tab, on that button
        async def tab(t): await J("t=>jQuery(document.querySelector('.n-nav__tab[data-go=\"'+t+'\"]')).trigger('n:enter')",t); await pg.wait_for_timeout(3500)
        await tab('movies'); f=await down_to_buttons(); names=await J("()=>[...document.querySelectorAll('.n-cat')].slice(0,document.querySelectorAll('.n-cat').length/2).map(x=>x.textContent)")
        need(f and f['cat'] and 'Horror' in names and 'Reality' not in names and 'New & popular' not in names,'Films: film categories only (%d) %s %s'%(len(names),f,names[:4]))
        hi=names.index('Horror'); await k('ArrowRight',hi,300); await k('Enter',1,4500); await k('ArrowDown',6,500); await pg.wait_for_timeout(2000)
        t=await J("()=>[...document.querySelectorAll('.n-view .n-row__title')].map(x=>x.textContent)"); print('   films/horror rows:',t)
        need(t and not any('eries' in x for x in t),'Horror from Films: no series rows')
        kinds=await J("()=>[...document.querySelectorAll('.n-view .n-tile')].filter(x=>x.n_data).map(x=>x.n_data.media_type||(x.n_data.name?'tv':'movie'))")
        need(kinds and all(x=='movie' for x in kinds),'and only films on it (%d tiles)'%len(kinds))
        await k('Escape',1,900); await k('Escape',1,4000); f=await J(F)
        need(f and f['cat'] and f['text']=='Horror' and f['screen']=='movies','Back, Back: Films tab, on Horror (%s, %s)'%(f and f['text'],f and f['screen']))
        await tab('series'); f=await down_to_buttons(); names=await J("()=>[...document.querySelectorAll('.n-cat')].slice(0,document.querySelectorAll('.n-cat').length/2).map(x=>x.textContent)")
        need(f and 'Reality' in names and 'Horror' not in names,'Series: series categories only (%d)'%len(names))
        await shot('c_series')
        await J("Lampa.Storage.set('ln_cat',false)"); await k('ArrowUp',3); await J("jQuery(document.querySelector('.n-nav__tab[data-go=\"series\"]')).trigger('n:enter')"); await pg.wait_for_timeout(1500)
        await J("jQuery(document.querySelector('.n-nav__tab[data-go=\"home\"]')).trigger('n:enter')"); await pg.wait_for_timeout(3000)
        need(await J("()=>!document.querySelector('.n-cats')"),'switched off: no buttons')
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no page errors %s'%errs[:3])
        await b.close()
        print('PASS' if not bad else 'FAIL %d'%len(bad))
asyncio.run(main())
