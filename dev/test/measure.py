# Measures every LampaN screen (boxes, fonts) in 1280x720 units. usage: measure.py out.json   or   measure.py --check saved.json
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
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=open(HERE+'/h4.html',encoding='utf-8').read().replace("var store={language:'ru'}","var store={language:'ru',ln_cat:false}"),content_type='text/html; charset=utf-8'))  # proportions are measured on the classic rows (Bigger catalogue off)
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=HERE+'/ownstub.html',content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.youtube.com/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(5000)
        if os.environ.get('PROP'): await pg.evaluate("p=>{Lampa.Storage.set('ln_prop',p);document.querySelector('.n-app').classList.remove('n-p-original');document.querySelector('.n-app').classList.add('n-p-'+p)}",os.environ['PROP'])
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
        R={}
        GET="""(L)=>{const o={};for(const [n,q] of L){const e=document.querySelector(q);if(!e){o[n]=null;continue}const r=e.getBoundingClientRect(),c=getComputedStyle(e);
          o[n]={x:+r.left.toFixed(1),y:+r.top.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),font:+parseFloat(c.fontSize).toFixed(1),line:c.lineHeight==='normal'?0:+parseFloat(c.lineHeight).toFixed(1),weight:c.fontWeight,radius:+parseFloat(c.borderTopLeftRadius||0).toFixed(1)}}return o}"""
        async def take(name,items): R[name]=await pg.evaluate(GET,items)
        NAV=[['bar','.n-nav'],['avatar','.n-nav__ava'],['current pill','.n-nav__pill'],['tab','.n-nav__tab.is-cur'],['logo','.n-nav__logo']]
        await take('home hero',NAV+[['hero','.n-hero'],['label','.n-hero__k'],['title','.n-hero__title'],['meta','.n-hero__meta'],['text','.n-hero__text'],['play','.n-hero__btns .n-btn'],['more info','.n-hero__btns .n-btn:nth-child(2)'],['first row title','.n-row .n-row__title'],['closed tile','.n-row .n-tile'],['closed tile 2','.n-row .n-tile:nth-child(2)']])
        await k('up'); await pg.wait_for_timeout(500); await take('menu focused',NAV); await k('down')
        await k('down'); await pg.wait_for_timeout(900)
        A='.n-row.is-act '
        await take('row',[['row title',A+'.n-row__title'],['focused tile',A+'.n-tile.is-f'],['poster 1',A+'.n-tile.is-f + .n-tile'],['poster 2',A+'.n-tile.is-f + .n-tile + .n-tile'],['info',A+'.n-row__info'],['description',A+'.n-row__info p'],['next row title',A+'+ .n-row .n-row__title'],['next row tile',A+'+ .n-row .n-tile']])
        for i in range(8):
            if await J("!!document.querySelector('.n-row.is-act .n-rank')"): break
            await k('down'); await pg.wait_for_timeout(700)
        await take('top 10',[['number',A+'.n-rank__num'],['focused',A+'.n-rank.is-f .n-rank__box'],['poster',A+'.n-rank.is-f + .n-rank .n-rank__box']])
        await k('up',12,90); await k('left',8,90); await k('right',3,150); await k('enter'); await pg.wait_for_timeout(1500); await k('down'); await k('down'); await k('enter'); await pg.wait_for_timeout(1800)
        await take('details',[['label','.n-dp .n-dp__n'],['title','.n-dp__title'],['meta','.n-dp__meta'],['text','.n-dp__text'],['button 1','.n-dp__menu .n-mi'],['button 2','.n-dp__menu .n-mi:nth-child(2)']])
        menu=await J("[...document.querySelectorAll('.n-dp__menu .n-mi')].map(e=>e.textContent)")
        ie=next(i for i,x in enumerate(menu) if 'Эпизод' in x)
        await k('down',ie); await k('enter'); await pg.wait_for_timeout(1800)
        await take('episodes',[['title','.n-es__title'],['season 1','.n-es__s'],['season 2','.n-es__s:nth-child(2)'],['picture 1','.n-ep__img'],['episode 1','.n-ep'],['episode 2','.n-ep + .n-ep']])
        await k('back'); await k('down'); await k('enter'); await pg.wait_for_timeout(1500)
        await take('more like this',[['poster 1','.n-ml .n-pt'],['poster 2','.n-ml .n-pt + .n-pt']])
        await k('back'); await k('back'); await pg.wait_for_timeout(900)
        await k('up',12,90); await k('left',8,90); await k('right'); await k('enter'); await pg.wait_for_timeout(1500)
        await take('search',[['keyboard','.n-kbw'],['input','.n-kb__input'],['space','.n-kb__fn .n-key'],['key a','.n-kb__keys .n-key'],['key b','.n-kb__keys .n-key:nth-child(2)'],['genre','.n-kb__g'],['poster 1','.n-sres .n-pt'],['poster 2','.n-sres .n-pt + .n-pt']])
        import json
        if sys.argv[1]=='--check':
            old=json.load(open(sys.argv[2])); d=[(s,n,old[s][n],(R.get(s) or {}).get(n)) for s in old for n in old[s] if old[s][n]!=(R.get(s) or {}).get(n)]
            for x in d: print('CHANGED',x)
            print('SAME' if not d else '%d changed'%len(d))
        else:
            json.dump(R,open(sys.argv[1],'w'),indent=1,ensure_ascii=False)
            for s in R:
                print('##',s)
                for n,v in R[s].items(): print('  ',n,v and (v['x'],v['y'],v['w'],v['h'],'f%s/%s'%(v['font'],v['line']),v['weight'],'r%s'%v['radius']))
        print('errors',errs); await b.close()
asyncio.run(main())
