"""3.40: slides go on from where they are, at an even speed while a key is held (Tony, 19 Dec 2026: "no motions at all of
smoothness"). The posters and the tabs pill (Up/Down moves as in 3.39: the same change there brought nothing on the TVs); a single press moves as before; every movement ends in the same place as
when it is made slowly. Fails on 3.39. Optional argument: the build to test."""
import os, sys, asyncio
import hold
from playwright.async_api import async_playwright
JS=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.abspath(os.path.join(hold.H,'..','..','lampa-n.js')); bad=[]
def need(c,m,x=''):
    print(('ok   ' if c else 'FAIL ')+m+(f'  [{x}]' if x!='' else ''),flush=True)
    if not c: bad.append(m)
PLACE="""(()=>{const r=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.width].map(v=>Math.round(v*10)/10).join(' ')}; const f=document.querySelector('.n-view .is-f,.n-nav .is-f');
 const t=f.closest('.n-row__track'); return JSON.stringify([r(f),t?[...t.children].slice(0,20).map(r):[],r(document.querySelector('.n-view .n-scroll')),r(document.querySelector('.n-nav__pill'))])})()"""
async def keys(pg,dirs,gap):
    await pg.evaluate("async([d,g])=>{for(const x of d){ctrls.content[x]();await new Promise(r=>setTimeout(r,g))}}",[dirs,gap]); await pg.evaluate(hold.TWO); await pg.wait_for_function(hold.REST)
    await pg.wait_for_timeout(350) # the tiles' own width change after a move
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await hold.page(b,JS)
        for what,name in (('pill','the tabs pill'),('row','the posters')):
            top,still,back,uneven,n=await hold.measure(pg,what,160)
            need(top<2.2 and uneven<0.6 and not back,f'{name}: even while a key is held',f'top speed {top:.1f} x the average, unevenness {uneven:.2f}, backwards {back}')
        # a slow TV (the page's thread busy 90 ms in every frame): a slide must not wait for the drawing, or every press holds it
        # back and the posters stand still, then leap (seen on the TCL with the first 3.40, 19 Dec). Judged from the third press:
        # the first one is a single slide, as before
        for what,name in (('row','the posters'),):
            top,still,back,uneven,n=await hold.measure(pg,what,160,90)
            need(still<15 and uneven<0.8 and not back,f'{name}, slow TV: goes on while a key is held',f'standing still {still:.0f}% of the time, top speed {top:.1f} x, unevenness {uneven:.2f}, {n} frames')
        # one press: the same slide as before
        await hold.to_row(pg); await pg.wait_for_timeout(400)
        t=await pg.evaluate("(async()=>{ctrls.content.right();await "+hold.TWO+";const t=document.querySelector('.n-row.is-act .n-row__track');const a=t.getAnimations({subtree:true}).filter(x=>x.effect.getKeyframes().some(k=>/translateX/.test(k.transform||'')))[0];return a?a.effect.getTiming().duration:0})()")
        need(t==160,'one press: the posters slide in 0.16 s as before',t)
        for name,fast in (('Right x6',['right']*6),('Right, then back',['right','right','right','left','left']),('Down x3, Up x2',['down','down','down','up','up'])):
            await hold.to_top(pg,True); await hold.to_row(pg); await keys(pg,fast,90); quick=await pg.evaluate(PLACE)
            left=await pg.evaluate("[...document.querySelectorAll('.n-row.is-act .n-row__track>*,.n-view .n-scroll,.n-nav__pill')].filter(e=>e.getAnimations().some(a=>a.playState==='running')).length")
            await hold.to_top(pg,True); await hold.to_row(pg); await keys(pg,fast,600); slow=await pg.evaluate(PLACE)
            need(quick==slow and not left,f'{name}: fast and slow end in the same place','' if quick==slow else quick[:120]+' | '+slow[:120])
        await hold.to_top(pg,True); await keys(pg,['right','right','right','left'],90)
        d=await pg.evaluate("(()=>{const a=document.querySelector('.n-nav__pill').getBoundingClientRect(),b=document.querySelector('.n-nav__tab.is-f').getBoundingClientRect();return Math.max(Math.abs(a.left-b.left),Math.abs(a.width-b.width))})()")
        need(d<1,'the pill ends exactly on its tab',round(d,2)); need(not pg.errs,'no page errors',' '.join(pg.errs)); await b.close()
    print('PASS' if not bad else f'FAIL {len(bad)}'); sys.exit(1 if bad else 0)
asyncio.run(main())
