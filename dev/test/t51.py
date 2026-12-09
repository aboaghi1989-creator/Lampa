# 2.27: Digital Digest trailers: looked up by English title + year, played as a plain video in the player page
# (no YouTube); YouTube stays as the fallback
import os, sys, base64
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio
from t20 import png, YTE
from playwright.async_api import async_playwright
FAKE = """if(u.includes('ddigest.com/api/v1/search')){const q=decodeURIComponent((/search=([^&]+)/.exec(u)||[])[1]||'');DD.push(q);
  return ok({total:9,data:[2019,2020,2021,2022,2023,2024,2025,2026,2027].map((y,i)=>({uuid:'u'+y,name:q.toUpperCase()+' ('+y+') - Trailer [4K Ultra HD]',publishedAt:'2026-0'+(i%9+1)+'-01T00:00:00Z'})).concat([{uuid:'mus',name:q.toUpperCase()+' (2026) - Music Only Trailer',publishedAt:'2026-12-01T00:00:00Z'}])});}
  if(u.includes('ddigest.com/api/v1/videos/'))return ok({duration:9,streamingPlaylists:[{files:[{resolution:{id:2160,label:'2160p'},fileUrl:'https://dd.test/v2160.webm'},{resolution:{id:1080,label:'1080p'},fileUrl:'https://dd.test/v1080.webm'},{resolution:{id:0,label:'Audio only'},fileUrl:'https://dd.test/a.mp4'}]}]});
  if(u.includes('/videos'))"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); ctx=await b.new_context(viewport={'width':1280,'height':720})
        mk=await ctx.new_page()
        webm=await mk.evaluate("""new Promise(res=>{const c=document.createElement('canvas');c.width=320;c.height=180;const g=c.getContext('2d');let i=0;
          const t=setInterval(()=>{g.fillStyle='hsl('+(i++*20)+',80%,50%)';g.fillRect(0,0,320,180)},50);
          const st=c.captureStream(20);const ac=new AudioContext();const o=ac.createOscillator();const dst=ac.createMediaStreamDestination();o.connect(dst);o.start();st.addTrack(dst.stream.getAudioTracks()[0]);
          const mt=MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.640028,mp4a.40.2')?'video/mp4;codecs=avc1.640028,mp4a.40.2':'video/webm';window.MT=mt;
          const r=new MediaRecorder(st,{mimeType:mt});const ch=[];r.ondataavailable=e=>ch.push(e.data);
          r.onstop=()=>{clearInterval(t);const fr=new FileReader();fr.onload=()=>res(fr.result.split(';base64,')[1]);fr.readAsDataURL(new Blob(ch,{type:mt}))};r.start();setTimeout(()=>r.stop(),6000)})""")
        print('test video', await mk.evaluate('window.MT')); webm=base64.b64decode(webm); await mk.close()
        h=open(HERE+'/h4.html').read().replace("  if(u.includes('/videos'))", FAKE,1).replace('<script>','<script>window.DD=[];',1).replace("var store={language:'ru'}","var store={language:'en'}",1)
        assert 'ddigest' in h
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        got=[]
        await ctx.route('http://lampa.test/h.html', lambda r: r.fulfill(body=h,content_type='text/html; charset=utf-8'))
        await ctx.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await ctx.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await ctx.route('https://aboaghi1989-creator.github.io/**', lambda r: r.fulfill(path=ROOT+'/ln-yt.html',content_type='text/html'))
        await ctx.route('https://www.youtube.com/**', lambda r: r.fulfill(body='',content_type='application/javascript'))
        def vid(r):
            got.append(r.request.url); rg=r.request.headers.get('range')
            if rg:
                a,b2=rg.split('=')[1].split('-'); a=int(a); b2=min(int(b2),len(webm)-1)
                return r.fulfill(status=206,body=webm[a:b2+1],content_type='video/mp4',headers={'Content-Range':'bytes %d-%d/%d'%(a,b2,len(webm)),'Access-Control-Allow-Origin':'*'})
            return r.fulfill(body=webm,content_type='video/mp4')
        await ctx.route('https://dd.test/**', vid)
        await ctx.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html'); await pg.wait_for_timeout(6000)
        await pg.evaluate("ctrls.content.down()"); await pg.wait_for_timeout(400); await pg.evaluate("ctrls.content.down()")
        t=None
        for i in range(60):
            await pg.wait_for_timeout(100)
            if await pg.evaluate("!!document.querySelector('.n-row.is-act .is-f.is-play')"): t=(i+1)*100; break
        print('tile trailer shown after', t, 'ms; searched', await pg.evaluate("DD.slice(0,3)"), 'files', got[:2])
        fr=pg.frame_locator('.n-pv iframe').first
        st=await fr.locator('#v').evaluate("v=>[v.style.display,v.currentSrc.split('/').pop(),v.paused,v.muted,v.readyState]")
        print('video element', st)
        tf=await pg.evaluate("(()=>{const f=document.querySelector('.n-pv iframe');return f.style.transform})()")
        print('frame transform', tf)
        await pg.screenshot(path='/tmp/t51.png')
        # a stored match is used next time without a search
        print('stored', await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('ln_tr_store')||'{}')).filter(k=>k.endsWith(':dd')).length"))
        print('errors', errs); await b.close()
        assert t and got and 'v1080' in got[0] and not st[2] and st[4]>=2, 'DD trailer did not play'
asyncio.run(main())
