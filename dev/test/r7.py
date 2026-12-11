# Catalogue: rows that go on to the right, pages that go on downwards, focus kept, memory bounded (real Lampa + real TMDB)
import asyncio, sys, os, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
ROW="""()=>{const f=document.querySelector('.n-view .is-f'),r=f&&f.closest('.n-row');if(!r)return null;const t=[...r.querySelector('.n-row__track').children];
 const keys=t.map(x=>x.n_data?((x.n_data.name||x.n_data.first_air_date||x.n_data.media_type=='tv')?'tv':'movie')+x.n_data.id:'?');
 return {title:r.querySelector('.n-row__title').textContent,n:t.length,at:t.indexOf(f.closest('.n-row__track>*')),dup:keys.length-new Set(keys).size,
  drawn:t.filter(x=>x.children.length).length,page:r.n_cat&&r.n_cat.page,x:r.querySelector('.n-row__track').style.transform}}"""
PAGE="""()=>{const s=document.querySelector('.n-view .n-scroll');const rows=[...s.querySelectorAll(':scope>.n-row')];
 return {rows:rows.length,holds:s.querySelectorAll(':scope>.n-hold').length,empty:rows.filter(r=>!r.querySelector('.n-row__track').children.length).length,
  titles:rows.map(r=>r.querySelector('.n-row__title').textContent),imgs:s.querySelectorAll('img').length,tiles:s.querySelectorAll('.n-tile').length,
  heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0,focus:!!document.querySelector('.n-view .is-f')}}"""
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        b,pg=await setup(p,init="localStorage.setItem('ln_cat','true');"); J=pg.evaluate
        async def k(key,n=1,w=140):
            for _ in range(n): await pg.keyboard.press(key); await pg.wait_for_timeout(w)
        # into the rows: down until a row that pages (not Continue watching / Top 10 / Coming soon)
        for i in range(12):
            await k('ArrowDown',1,500); r=await J(ROW)
            if r and r['page'] and await J("()=>document.querySelector('.n-view .is-f').closest('.n-row').n_cat.pages>=50"): break
        r=await J(ROW); need(r and r['page']==1,'a long row that pages: %s'%(r and r['title']))
        t0=time.time(); await k('ArrowRight',150,130); await pg.wait_for_timeout(2500); r=await J(ROW)
        print('   after 150 x right:',r,'%.1fs'%(time.time()-t0))
        need(r['at']==150,'focus followed every press (at %d)'%r['at'])
        need(r['n']>=r['at']+10 and r['page']>=8,'pages kept coming ahead of the focus: %d titles, page %d'%(r['n'],r['page']))
        need(r['dup']==0,'no title twice in the row')
        need(r['drawn']<=60,'only tiles near the focus are drawn (%d of %d)'%(r['drawn'],r['n']))
        await k('ArrowLeft',30,130); r2=await J(ROW); need(r2['at']==120 and r2['dup']==0,'back left 30: at %d'%r2['at'])
        # details and back: the same title keeps the focus
        before=await J("()=>document.querySelector('.n-view .is-f').n_data.id")
        await k('Enter',1,1500)
        if not await J("()=>document.querySelector('.n-over.on')!==null"): await k('Enter',1,1500)
        need(await J("()=>document.querySelector('.n-over.on')!==null"),'details opened')
        await k('Escape',1,1500); after=await J("()=>{const f=document.querySelector('.n-view .is-f');return f&&f.n_data&&f.n_data.id}")
        need(after==before,'back from details: same title focused (%s / %s)'%(before,after))
        # downwards: rows keep coming
        s0=await J(PAGE); await k('ArrowDown',45,450); await pg.wait_for_timeout(3000); s1=await J(PAGE)
        print('   rows %d -> %d, holds %d, imgs %d, tiles %d, heap %d MB'%(s0['rows'],s1['rows'],s1['holds'],s1['imgs'],s1['tiles'],s1['heap']))
        need(s1['rows']>=s0['rows']+25,'rows kept coming downwards')
        need(s1['empty']==0 and s1['focus'],'no empty row, focus kept')
        dup=[t for t in set(s1['titles']) if s1['titles'].count(t)>1]; need(not dup,'no row twice %s'%dup)
        r=await J(ROW); need(r is not None,'focus sits in a row: %s'%(r and r['title']))
        # memory: a long way right in this row too, then the rows far above have given their pictures back
        await k('ArrowRight',80,120); await pg.wait_for_timeout(2000); s2=await J(PAGE)
        drawn=await J("()=>[...document.querySelectorAll('.n-view .n-row')].map(r=>[...r.querySelectorAll('.n-tile')].filter(t=>t.children.length).length)")
        print('   drawn per row:',drawn,'imgs',s2['imgs'],'heap',s2['heap'])
        need(sum(drawn[:max(0,len(drawn)-20)])==0 or s2['imgs']<1500,'far rows empty, %d pictures in the page'%s2['imgs'])
        # a page fails: the row tries again and goes on
        state={'fail':True}
        async def flaky(route):
            if state['fail'] and 'page=' in route.request.url: return await route.abort()
            await route.continue_()
        await pg.route('**/*page=*',flaky)
        n0=(await J(ROW))['n']; await k('ArrowRight',(n0-(await J(ROW))['at'])-3,130); await pg.wait_for_timeout(3000)
        n1=(await J(ROW))['n']; state['fail']=False; await pg.wait_for_timeout(18000); await k('ArrowRight',1)
        await pg.wait_for_timeout(2500); n2=(await J(ROW))['n']
        print('   failing pages: %d -> %d, back: %d'%(n0,n1,n2))
        need(n1==n0 and n2>n1,'while TMDB fails the row waits; then it goes on')
        # switching pages quickly
        for scr in ['movies','series','home','series','movies']:
            await k('Backspace',0); await J("s=>{const t=document.querySelector('.n-nav__tab[data-go=\"'+s+'\"]');jQuery(t).trigger('n:enter')}",scr); await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(5000); s3=await J(PAGE)
        need(s3['rows']>=8 and s3['empty']==0,'Films after fast switching: %d rows'%s3['rows'])
        await k('ArrowDown',30,450); await pg.wait_for_timeout(3000); s4=await J(PAGE)
        need(s4['rows']>s3['rows']+10,'Films page goes on downwards: %d rows'%s4['rows'])
        print('   films rows:',s4['titles'][:40])
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no page errors %s'%errs[:3])
        await b.close()
        print('PASS' if not bad else 'FAIL %d'%len(bad))
asyncio.run(main())
