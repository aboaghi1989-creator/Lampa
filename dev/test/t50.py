# 2.25: pictures kept on the TV (IndexedDB): stored after the first start, shown from storage on the next one
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1280,'height':720})
        pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        hits={'n':0}
        def img(r):
            hits['n']+=1; return r.fulfill(body=png(r.request.url),content_type='image/png',headers={'Cache-Control':'no-store'})
        await ctx.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await ctx.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await ctx.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await ctx.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await ctx.route('https://img.test/**', img)
        await ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(26000)
        n1=await pg.evaluate("new Promise(res=>{const q=indexedDB.open('ln_pics');q.onsuccess=()=>{const c=q.result.transaction('p').objectStore('p').count();c.onsuccess=()=>res(c.result)}})")
        print('first start: stored', n1, 'image requests', hits['n'])
        hits['n']=0
        await pg.reload(); await pg.wait_for_timeout(6000)
        st=await pg.evaluate("(()=>{const a=[...document.querySelectorAll('.n-tile__bd')];return [a.length,a.filter(i=>i.src.startsWith('blob:')).length]})()")
        print('second start: tiles', st[0], 'from storage', st[1], 'image requests', hits['n'])
        print('errors', errs); await b.close()
        assert n1>20 and st[1]>10, 'store not used'
asyncio.run(main())
