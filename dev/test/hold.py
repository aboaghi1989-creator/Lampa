"""What the eye sees while a key is pressed at a steady pace: rows (Right), the page (Down), the tabs pill (Right in the menu).
hold.py OLD.js NEW.js [rounds=3]   Run it with nothing else going on. Mac only: the TVs decide.
Positions are read after each drawn frame and judged by the animations' own clock (a frame made in the same tick as the last one
shows the same moment); keys are pressed right after a reading, so a press never falls between the two."""
import os, sys, asyncio
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from t20 import png, YTE
from playwright.async_api import async_playwright
TWO="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"
REST="(()=>{const q=s=>document.querySelector(s);return ['.n-view .n-scroll','.n-row.is-act .n-row__track','.n-nav__pill'].every(s=>!q(s)||!q(s).getAnimations({subtree:s!=='.n-view .n-scroll'}).length)})()"
IDX="[...document.querySelector('.n-row.is-act .n-row__track').children].findIndex(e=>e.classList.contains('is-f')||e.querySelector('.is-f'))"
RUN="""async ([what,gap,n,busy])=>{const q=s=>document.querySelector(s), t=what==='row'&&q('.n-row.is-act .n-row__track'), F=[], p=[]; let on=true, k=0, next=0, dir=what==='page'?'down':'right';
 const pos=()=>{ if(what==='page') return [0,[q('.n-view .n-scroll').getBoundingClientRect().top]]; if(what==='pill') return [0,[-q('.n-nav__pill').getBoundingClientRect().left]];
  const c=t.children; let i=0; for(;i<c.length;i++) if(c[i].classList.contains('is-f')||c[i].querySelector('.is-f')) break; return [i,[...c].slice(0,26).map(e=>e.getBoundingClientRect().left)] };
 return await new Promise(done=>{ const g=()=>{const now=performance.now(), a=pos(); F.push([now,a[0],a[1],document.timeline.currentTime]); if(!next) next=now+80; if(k<n&&now>=next-4){ p.push(now); next+=gap; k++; ctrls.content[dir]() } else if(k>=n&&now>next+700) return done({F,p}); requestAnimationFrame(()=>{ if(busy){const e=performance.now()+busy; while(performance.now()<e);} setTimeout(g,0)}) }; requestAnimationFrame(()=>setTimeout(g,0)) })}"""
async def page(b, js):
    pg=await b.new_page(viewport={'width':1280,'height':720}); pg.errs=[]; pg.on('pageerror',lambda e: pg.errs.append(str(e)))
    def give(a): return lambda r: r.fulfill(**a)
    for u,a in (('http://lampa.test/h.html',dict(path=H+'/h4.html',content_type='text/html; charset=utf-8')),('http://lampa.test/jq.js',dict(path=H+'/jquery.min.js',content_type='application/javascript')),('http://lampa.test/ln.js',dict(path=js,content_type='application/javascript')),('https://aboaghi1989-creator.github.io/**',dict(body='',content_type='text/html')),('https://www.youtube.com/embed/**',dict(body=YTE,content_type='text/html')),('https://fonts.googleapis.com/**',dict(body='',content_type='text/css'))): await pg.route(u,give(a))
    await pg.route('https://img.test/**',lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
    await pg.goto('http://lampa.test/h.html'); await pg.wait_for_function("document.querySelector('.n-hero')&&[...document.querySelectorAll('.n-row__track')].some(t=>t.children.length>=18)",timeout=20000); await pg.wait_for_function(REST)
    return pg
async def press(pg,d): await pg.evaluate(f"ctrls.content['{d}']()"); await pg.evaluate(TWO); await pg.wait_for_function(REST)
async def to_row(pg):
    for _ in range(14):
        if await pg.evaluate("(()=>{const t=document.querySelector('.n-row.is-act .n-row__track');return !!t&&t.children.length>=18})()"): break
        await press(pg,'down')
    else: raise SystemExit('no long row')
    while await pg.evaluate(IDX)>0: await press(pg,'left')
async def to_top(pg,menu):
    for _ in range(30):
        if await pg.evaluate("!!document.querySelector('.n-nav .is-f')"): break
        await press(pg,'up')
    if not menu: return await press(pg,'down')
    for _ in range(8): # from the current page's tab, so four more are left to the right
        if await pg.evaluate("!!document.querySelector('.n-nav__tab.is-cur.is-f')"): return
        await press(pg,'left')
    raise SystemExit('the current tab did not get the focus')
async def measure(pg,what,gap,busy=0):
    """(top speed as a multiple of the average, % of the time standing still, frames backwards, unevenness, frames)"""
    if what=='row': await to_row(pg)
    else: await to_top(pg,what=='pill')
    n={'row':9,'page':6,'pill':4}[what]; d=await pg.evaluate(RUN,[what,gap,n,busy]); F0,p=d['F'],d['p']; V=[]; D=[]; F=F0[:1]
    for f in F0[1:]: # several looks at one tick are one
        if f[3]-F[-1][3]<1: F[-1]=f
        else: F.append(f)
    for (t0,i0,x0,c0),(t1,i1,x1,c1) in zip(F,F[1:]):
        j=i1+2 if what=='row' else 0
        if t1>p[2 if busy else 1] and t1<=p[-1]+4 and j<len(x1): V.append(x0[j]-x1[j]); D.append(c1-c0)
    if abs(sum(V))<1: raise SystemExit('nothing moved: %s every %d ms, %d presses'%(what,gap,len(p)))
    T=sum(D); sp=sum(V)/T
    return max(v/d for v,d in zip(V,D))/sp, sum(d for v,d in zip(V,D) if abs(v)<.5)/T*100, sum(1 for v in V if v<-.5), (sum((v/d-sp)**2*d for v,d in zip(V,D))/T)**.5/sp, len(V)
async def main():
    JS={'old':os.path.abspath(sys.argv[1]),'new':os.path.abspath(sys.argv[2])}; N=int(sys.argv[3]) if len(sys.argv)>3 else 3; R={}; errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for rnd in range(N):
            for name in (('old','new') if rnd%2==0 else ('new','old')):
                pg=await page(b,JS[name])
                for what in ('pill','page','row'):
                    for gap in (250,160,110): R.setdefault((what,gap,name),[]).append(await measure(pg,what,gap))
                errs+=pg.errs; await pg.close()
        await b.close()
    print('what  every   build | top speed (1 = the average) | time standing still | backwards | unevenness (0 = even)')
    for what in ('row','page','pill'):
        for gap in (250,160,110):
            for n in ('old','new'):
                r=R[(what,gap,n)]; print('%-4s %d ms  %s   %-12s  %-14s  %-6s  %s  (%d frames)'%(what,gap,n,'/'.join('%.1f'%x[0] for x in r),'/'.join('%.0f'%x[1] for x in r)+'%','/'.join(str(x[2]) for x in r),'/'.join('%.2f'%x[3] for x in r),r[0][4]))
    print('page errors',errs)
if __name__=='__main__': asyncio.run(main())
