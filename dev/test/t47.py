# 2.17 checks: next trailer prepared and swapped in, screensaver crossfade, cinema / streaming badges
import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio,time
from t20 import png, YTE
from playwright.async_api import async_playwright
STUB = """<html><body style="margin:0;background:#222"><script>
var id=new URLSearchParams(location.search).get('id'),cur='';
function send(t,d){parent.postMessage({lnb:id,type:t,data:d||{}},'*')}
send('hello'); setTimeout(()=>send('ready'),300);
addEventListener('message',e=>{var m=e.data;if(!m||m.lnb!==id)return; send('log',{t:m.type,k:(m.data||{}).key||cur});
 if(m.type==='load'){cur=m.data.key;document.body.style.background='linear-gradient(120deg,#22c55e,#0ea5e9)';setTimeout(()=>send('state',{state:1,key:cur,q:'hd1080'}),400)}
 if(m.type==='pause'){send('state',{state:2,key:cur})}
 if(m.type==='play'){setTimeout(()=>send('state',{state:1,key:cur,q:'hd1080'}),60)}
 if(m.type==='stop'){cur='';document.body.style.background='#222'}});
</script></body></html>"""
PATCH = """(function(){var O=Lampa.Reguest;Lampa.Reguest=function(){O.call(this);var s=this.silent;this.silent=function(u,ok,er){
 if(u.indexOf('watch/providers/')>=0)return ok({results:[{provider_name:'Netflix',logo_path:'/nf.png'},{provider_name:'Netflix basic with Ads',logo_path:'/nfa.png'},{provider_name:'Apple TV Plus',logo_path:'/atv.png'}]});
 var m=/movie\\/(\\d+)\\?append_to_response=release_dates/.exec(u);
 if(m){var i=+m[1];return ok({id:i,release_dates:{results:[{iso_3166_1:'US',release_dates:[{type:i%2?3:4,note:i%2?'':'Netflix',release_date:'2027-01-05T00:00:00.000Z'}]}]}});}
 return s.apply(this,arguments);};};})();"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        H4 = open(HERE+'/h4.html', encoding='utf-8').read().replace('<script src="http://lampa.test/ln.js">', '<script>'+PATCH+'</script><script src="http://lampa.test/ln.js">')
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(body=H4,content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(body=STUB,content_type='text/html'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.add_init_script("window.__log=[];addEventListener('message',function(e){var m=e.data;if(m&&m.lnb&&m.type==='log')__log.push(m.lnb+':'+m.data.t+':'+m.data.k)});")
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(4500)
        async def k(d,n=1,w=300):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await k('down'); await pg.wait_for_timeout(4500)
        log = await pg.evaluate('__log')
        print('second player prepared:', [x for x in log if x.startswith('lnpv2')])
        await pg.evaluate('__log=[]')
        t0=time.time(); await k('right',1,0)
        for i in range(60):
            await pg.wait_for_timeout(50)
            if 'is-play' in await pg.evaluate("document.querySelector('.is-f').className"): break
        print('next tile plays after %.2fs' % (time.time()-t0), 'msgs:', await pg.evaluate('__log'))
        print('frames opacity:', await pg.evaluate("[].map.call(document.querySelectorAll('.n-pv iframe'),f=>f.id||f.src.slice(-12)+'='+f.style.opacity)"))
        await pg.screenshot(path='/tmp/t47_swap.png')
        # badges: hero / coming soon row strips, New & popular
        strips = await pg.evaluate("[].map.call(document.querySelectorAll('.n-strip--soon'),s=>s.innerHTML.slice(0,40)).slice(0,4)")
        print('strips:', strips)
        await k('up',3); await k('right',8,150); await k('left',1); await k('enter'); await pg.wait_for_timeout(1500)
        print('news where:', await pg.evaluate("[].map.call(document.querySelectorAll('.n-news__where'),s=>s.textContent).slice(0,4)"))
        print('news chips:', await pg.evaluate("[].map.call(document.querySelectorAll('.n-news__chip'),s=>s.className).slice(0,4)"))
        await pg.screenshot(path='/tmp/t47_news.png')
        # screensaver
        await k('up',3); await k('left',8,150); await k('enter'); await k('down'); await k('enter'); await pg.wait_for_timeout(2600)
        print('saver:', await pg.evaluate("[document.querySelector('.n-saver').className,[].map.call(document.querySelectorAll('.n-saver__img'),i=>i.className+' '+i.style.animation.slice(0,12)),document.querySelector('.n-saver__info').className,document.querySelector('.n-saver__title').textContent]"))
        await pg.screenshot(path='/tmp/t47_saver.png')
        await k('right'); await pg.wait_for_timeout(1200)
        print('woken, motion stopped:', await pg.evaluate("[document.querySelector('.n-saver').className,[].map.call(document.querySelectorAll('.n-saver__img'),i=>i.style.animation)]"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
