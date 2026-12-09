import os, sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
import asyncio, zlib, struct, hashlib
from playwright.async_api import async_playwright
def png(name,w=64,h=36):
    c=hashlib.md5(name.encode()).digest()
    raw=b''.join(b'\x00'+bytes([min(255,c[0]//2+(x*2)),c[1]//2,min(255,c[2]//2+y*3),255])*1 for y in range(h) for x in range(w) if False) 
    rows=[]
    for y in range(h):
        r=b'\x00'
        for x in range(w): r+=bytes([min(255,c[0]//2+x*2),c[1]//3+y,min(255,c[2]//2+y*3),255])
        rows.append(r)
    raw=b''.join(rows)
    def ch(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
YTE='''<html><body style="margin:0;background:linear-gradient(120deg,#0ea5e9,#f43f5e)"><script>var id=null;addEventListener('message',e=>{var m=JSON.parse(e.data);if(m.event==='listening'&&!id){id=m.id;parent.postMessage(JSON.stringify({event:'onReady',id}),'*');setTimeout(()=>parent.postMessage(JSON.stringify({event:'onStateChange',info:1,id}),'*'),200)}})</script></body></html>'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
        logs=[]; pg.on('pageerror',lambda e:logs.append('PAGEERR '+str(e))); pg.on('console',lambda m:logs.append(m.text) if 'ERR' in m.text or 'Lampa N' in m.text else None)
        await pg.route('http://lampa.test/h.html', lambda r: r.fulfill(path=HERE+'/h4.html',content_type='text/html; charset=utf-8'))
        await pg.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE+'/jquery.min.js',content_type='application/javascript'))
        await pg.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT+'/lampa-n.js',content_type='application/javascript'))
        await pg.route('https://www.youtube.com/embed/**', lambda r: r.fulfill(body=YTE,content_type='text/html'))
        await pg.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url),content_type='image/png'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='',content_type='text/css'))
        await pg.goto('http://lampa.test/h.html')
        await pg.wait_for_timeout(1500)
        async def k(d,n=1,w=450):
            for _ in range(n):
                await pg.evaluate(f"ctrls.content['{d}']()"); await pg.wait_for_timeout(w)
        await pg.wait_for_timeout(3200); await pg.screenshot(path='/tmp/s1_home.png')
        await k('down'); await pg.wait_for_timeout(1800); await pg.screenshot(path='/tmp/s2_browse.png')
        await k('down'); await k('right',2); await pg.wait_for_timeout(1600); await pg.screenshot(path='/tmp/s3_trending.png')
        await k('enter'); await pg.wait_for_timeout(2200); await pg.screenshot(path='/tmp/s4_details.png')
        await k('down',3); await pg.screenshot(path='/tmp/s5_details_down.png')
        await k('back'); await k('left',4); await pg.screenshot(path='/tmp/s6_rail.png')
        info=await pg.evaluate("({stack:stack.map(s=>s.component),focus:NAPPF()})".replace('NAPPF()','(document.querySelector(".is-f")||{}).textContent'))
        print(info, logs[:10])
        await b.close()
if __name__=="__main__": asyncio.run(main())
