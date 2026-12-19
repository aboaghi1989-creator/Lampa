"""Tile previews keep their poster until playback advances and restore it at the end."""
import asyncio, os
from t20 import png
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

YT_STUB = r'''(function(){
  window.YT={Player:function(_,opts){
    var me=this; me.time=0; me.seekCalls=0; me.playCalls=0;
    window.__fakeYT={advance:function(t){me.time=t},end:function(){opts.events.onStateChange({data:0})},
      stats:function(){return {seek:me.seekCalls,play:me.playCalls,loaded:me.loaded||0}}};
    this.getPlaybackQuality=function(){return 'hd720'};
    this.getCurrentTime=function(){return me.time};
    this.getIframe=function(){return document.createElement('iframe')};
    this.loadVideoById=function(){me.time=0;me.loaded=(me.loaded||0)+1;setTimeout(function(){opts.events.onStateChange({data:1})},80)};
    this.playVideo=function(){me.playCalls++};
    this.seekTo=function(){me.seekCalls++};
    this.stopVideo=function(){};
    this.mute=this.unMute=this.setVolume=this.unloadModule=function(){};
    setTimeout(function(){opts.events.onReady()},20);
  }};
  if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();
})();'''

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={'width': 1920, 'height': 1080})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        html = open(HERE + '/h4.html', encoding='utf-8').read()
        html = html.replace("var store={language:'ru'},defs", "var store={language:'ru',ln_expand_trailer:true},defs")
        await page.route('http://lampa.test/h.html', lambda r: r.fulfill(body=html, content_type='text/html; charset=utf-8'))
        await page.route('http://lampa.test/jq.js', lambda r: r.fulfill(path=HERE + '/jquery.min.js', content_type='application/javascript'))
        await page.route('http://lampa.test/ln.js', lambda r: r.fulfill(path=ROOT + '/lampa-n.js', content_type='application/javascript'))
        await page.route('https://aboaghi1989-creator.github.io/Lampa/ln-yt.html**', lambda r: r.fulfill(path=ROOT + '/ln-yt.html', content_type='text/html'))
        await page.route('https://www.youtube.com/iframe_api', lambda r: r.fulfill(body=YT_STUB, content_type='application/javascript'))
        await page.route('https://img.youtube.com/**', lambda r: r.fulfill(body=b'', content_type='image/jpeg'))
        # real pictures: since 3.20 a card picture stays hidden until it has fully arrived (an empty file never does)
        await page.route('https://img.test/**', lambda r: r.fulfill(body=png(r.request.url), content_type='image/png'))
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await page.goto('http://lampa.test/h.html')
        await page.wait_for_timeout(4800)
        for _ in range(6):
            await page.evaluate("ctrls.content['down']()")
            await page.wait_for_timeout(260)
            if await page.evaluate("!!document.querySelector('.n-row.is-act .n-tile.is-f')"):
                break
        if not await page.evaluate("!!document.querySelector('.n-row.is-act .n-tile.is-f')"):
            raise AssertionError('Could not focus a home carousel tile')

        await page.wait_for_selector('.n-pv iframe')
        iframe = await page.query_selector('.n-pv iframe')
        bridge = await iframe.content_frame()
        await bridge.wait_for_function("window.__fakeYT && window.__fakeYT.stats().loaded", timeout=5000)
        await page.wait_for_timeout(700)
        before = await page.evaluate("""()=>{
          const el=document.querySelector('.n-row.is-act .n-tile.is-f'),pv=document.querySelector('.n-pv');
          return {playing:el.classList.contains('is-play'),previewOn:pv.classList.contains('on'),posterOpacity:getComputedStyle(el.querySelector('.n-tile__bd')).opacity};
        }""")
        print('before first advancing frame:', before)
        if before['playing'] or before['previewOn'] or before['posterOpacity'] != '1':
            raise AssertionError('Tile hid its artwork before playback time advanced')

        await bridge.evaluate("window.__fakeYT.advance(3.4)")
        # 3.36: a YouTube trailer stays hidden 3.4 s after its picture starts (YouTube's pause mark, t81)
        await page.wait_for_function("document.querySelector('.n-row.is-act .n-tile.is-f').classList.contains('is-play')", timeout=4500)
        shown = await page.evaluate("""()=>({
          playing:document.querySelector('.n-row.is-act .n-tile.is-f').classList.contains('is-play')
        })""")
        print('after playback advances:', shown)

        await bridge.evaluate("window.__fakeYT.end()")
        end_stats = await bridge.evaluate("window.__fakeYT.stats()")
        await page.wait_for_function("!document.querySelector('.n-row.is-act .n-tile.is-f').classList.contains('is-play')", timeout=1500)
        ended = await page.evaluate("""()=>({
          playing:document.querySelector('.n-row.is-act .n-tile.is-f').classList.contains('is-play'),
          previewOn:document.querySelector('.n-pv').classList.contains('on'),
          posterOpacity:getComputedStyle(document.querySelector('.n-row.is-act .n-tile.is-f .n-tile__bd')).opacity,
          player:null
        })""")
        print('after preview ends:', ended, 'errors:', errors)
        if ended['playing'] or ended['previewOn'] or ended['posterOpacity'] != '1':
            raise AssertionError('Tile did not return to its artwork at end of preview')
        if end_stats['seek'] or end_stats['play']:
            raise AssertionError('Ended tile preview was replayed and can expose YouTube end cards')
        if errors:
            raise AssertionError('Browser errors: ' + '; '.join(errors))

        await page.evaluate("ctrls.content['right']()")
        await bridge.wait_for_function("window.__fakeYT.stats().loaded >= 2", timeout=5000)
        await page.wait_for_timeout(2600)
        stalled = await page.evaluate("""()=>{
          const el=document.querySelector('.n-row.is-act .n-tile.is-f'),pv=document.querySelector('.n-pv');
          return {playing:el.classList.contains('is-play'),previewOn:pv.classList.contains('on'),posterOpacity:getComputedStyle(el.querySelector('.n-tile__bd')).opacity};
        }""")
        print('after stalled preview fails:', stalled)
        if stalled['playing'] or stalled['previewOn'] or stalled['posterOpacity'] != '1':
            raise AssertionError('Stalled preview did not fall back to its poster')
        if errors:
            raise AssertionError('Browser errors: ' + '; '.join(errors))
        print('PASS: poster stays until time advances, returns at preview end, and survives a stalled preview')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
