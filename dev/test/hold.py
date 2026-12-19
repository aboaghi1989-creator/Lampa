"""What the posters right of the focus do, frame by frame, while Right is pressed 9 times at a steady pace.
hold.py NOW.js OTHER.js [rounds=3]   Run it with nothing else going on. Mac only: the TVs decide.
A single backwards reading at the fast paces is the script catching the page between a press and its drawing."""
import os, sys, asyncio, statistics as st
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); JS={'now':os.path.abspath(sys.argv[1]),'glide':os.path.abspath(sys.argv[2])}; N=int(sys.argv[3]) if len(sys.argv)>3 else 3
from t20 import png, YTE
from playwright.async_api import async_playwright
TWO="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"
REST="(()=>{const s=document.querySelector('.n-scroll'),t=document.querySelector('.n-row.is-act .n-row__track');return !s.getAnimations().length&&(!t||!t.getAnimations({subtree:true}).length)})()"
IDX="[...document.querySelector('.n-row.is-act .n-row__track').children].findIndex(e=>e.classList.contains('is-f')||e.querySelector('.is-f'))"
RUN="""async (gap)=>{const t=document.querySelector('.n-row.is-act .n-row__track'), F=[]; let on=true;
 const g=()=>{const c=t.children; let i=0; for(;i<c.length;i++) if(c[i].classList.contains('is-f')||c[i].querySelector('.is-f')) break; F.push([performance.now(),i,[...c].slice(0,26).map(e=>e.getBoundingClientRect().left)]); if(on) requestAnimationFrame(f)}; const f=()=>{setTimeout(g,0)};
 requestAnimationFrame(f); await new Promise(r=>setTimeout(r,100)); const p=[]; let n0=performance.now();
 for(let k=0;k<9;k++){ p.push(performance.now()); ctrls.content.right(); const w=n0+gap*(k+1)-performance.now(); await new Promise(r=>setTimeout(r,Math.max(0,w))) }
 await new Promise(r=>setTimeout(r,600)); on=false; return {F,p,n:t.children.length}}"""
async def page(b, js):
    pg=await b.new_page(viewport={'width':1280,'height':720})
    def give(a): return lambda r: r.fulfill(**a)
    for u,a in (('http://lampa.test/h.html',dict(path=H+'/h4.html',content_type='text/html; charset=utf-8')),('http://lampa.test/jq.js',dict(path=H+'/jquery.min.js',content_type='application/javascript')),('http://lampa.test/ln.js',dict(path=js,content_type='application/javascript')),('https://aboaghi1989-creator.github.io/**',dict(body='',content_type='text/html')),('https://www.youtube.com/embed/**',dict(body=YTE,content_type='text/html')),('https://fonts.googleapis.com/**',dict(body='',content_type='text/css'))): await pg.route(u,give(a))
    await pg.route('https://img.test/**',lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
    await pg.goto('http://lampa.test/h.html'); await pg.wait_for_function("document.querySelector('.n-hero')",timeout=15000); await pg.wait_for_function("[...document.querySelectorAll('.n-row__track')].some(t=>t.children.length>=18)",timeout=15000)
    for _ in range(12):
        await pg.evaluate("ctrls.content.down()"); await pg.evaluate(TWO); await pg.wait_for_function(REST)
        if await pg.evaluate("(()=>{const t=document.querySelector('.n-row.is-act .n-row__track');return !!t&&t.children.length>=18})()"): break
    else: raise SystemExit('no long row: '+str(await pg.evaluate("[...document.querySelectorAll('.n-row')].map(r=>(r.classList.contains('is-act')?'*':'')+((r.querySelector('.n-row__track')||{children:[]}).children.length))")))
    return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); R={}
        for rnd in range(N):
            for name in (('now','glide') if rnd%2==0 else ('glide','now')):
                pg=await page(b,JS[name])
                for gap in (250,160,110):
                    d=await pg.evaluate(RUN,gap); F=d['F']; a,z=d['p'][1],d['p'][-1]; V=[]
                    for (t0,i0,x0),(t1,i1,x1) in zip(F,F[1:]):
                        j=i1+2
                        if t1<a or t1>z or j>=len(x1): continue
                        V.append((x0[j]-x1[j],t1-t0))
                    if not V: raise SystemExit('nothing measured: %s %s'%(gap,[f[1] for f in F][::10]))
                    total=sum(v for v,_ in V); step=total/8; R.setdefault((gap,name),[]).append((max(v for v,_ in V)/step*100, sum(1 for v,_ in V if abs(v)<.5)/len(V)*100, sum(1 for v,_ in V if v<-.5), st.pstdev([v for v,_ in V])/st.mean([v for v,_ in V]), len(V), step))
                    while await pg.evaluate(IDX)>0: await pg.evaluate("ctrls.content.left()"); await pg.evaluate(TWO); await pg.wait_for_function(REST)
                await pg.close()
        print('press every | build | biggest move in one frame (% of a step) | frames standing still | frames backwards | unevenness (0 = perfectly even)')
        for gap in (250,160,110):
            for n in ('now','glide'):
                r=R[(gap,n)]; print('%d ms  %-5s  %s%%  %s%%  %s  %s   (step %.0f px, %d frames)'%(gap,n,'/'.join('%.0f'%x[0] for x in r),'/'.join('%.0f'%x[1] for x in r),'/'.join(str(x[2]) for x in r),'/'.join('%.2f'%x[3] for x in r),r[0][5],r[0][4]))
        await b.close()
asyncio.run(main())
