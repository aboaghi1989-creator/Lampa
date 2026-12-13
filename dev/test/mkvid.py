"""Makes the two test videos the real-Lampa tests (real.py, r1-r9) play: dev/test/vid/e1.webm and e2.webm,
7 minutes each, 640x360, with a running clock and a quiet tone, recorded by Chromium itself (no ffmpeg needed).
Takes about 7 minutes (recording is real time; both are made at once). Then: LN_VID=dev/test/vid python3 dev/test/r1.py"""
import os, sys, asyncio, base64, glob, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'vid')
SECS = int(os.environ.get('LN_VID_SECS', '420'))
PAGE = """<canvas id=c width=640 height=360></canvas><script>
window.rec = function (name, hue, secs) { return new Promise(function (done) {
  var c = document.getElementById('c'), g = c.getContext('2d'), t0 = performance.now();
  (function draw() { var s = (performance.now() - t0) / 1000;
    g.fillStyle = 'hsl(' + hue + ',60%,25%)'; g.fillRect(0, 0, 640, 360);
    g.fillStyle = '#fff'; g.font = 'bold 56px sans-serif'; g.fillText(name, 30, 90);
    g.font = '40px monospace'; g.fillText(Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2) + '.' + Math.floor(s * 10 % 10), 30, 170);
    g.fillRect(30, 300, (s / secs) * 580, 20); if (s < secs + 1) requestAnimationFrame(draw); })();
  var ac = new AudioContext(), o = ac.createOscillator(), v = ac.createGain(), d = ac.createMediaStreamDestination();
  o.frequency.value = 220 + hue; v.gain.value = 0.05; o.connect(v); v.connect(d); o.start();
  var st = new MediaStream(c.captureStream(25).getVideoTracks().concat(d.stream.getAudioTracks()));
  var mr = new MediaRecorder(st, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 300000 }), parts = [];
  mr.ondataavailable = function (e) { parts.push(e.data); };
  mr.onstop = function () { var r = new FileReader(); r.onload = function () { done(r.result.split(',')[1]); }; r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); };
  mr.start(1000); setTimeout(function () { mr.stop(); }, secs * 1000);
}); };
</script>"""

async def one(b, name, hue):
    pg = await b.new_page()
    await pg.set_content(PAGE)
    data = await pg.evaluate('([n,h,s]) => rec(n,h,s)', [name, hue, SECS])
    raw, out = os.path.join(OUT, name + '.raw.webm'), os.path.join(OUT, name + '.webm')
    open(raw, 'wb').write(base64.b64decode(data))
    # Chromium's recording has no length and no seek index (players can't jump in it): Playwright's own ffmpeg
    # rewrites it with both, the pictures and sound untouched
    ff = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/ffmpeg-*/ffmpeg-*')) + glob.glob(os.path.expanduser('~/.cache/ms-playwright/ffmpeg-*/ffmpeg-*')))
    if not ff: raise SystemExit('Playwright ffmpeg not found: run  python3 -m playwright install ffmpeg')
    subprocess.run([ff[-1], '-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-c', 'copy', out], check=True)
    os.remove(raw)
    print(name, os.path.getsize(out) // 1024, 'KB')

async def main():
    from playwright.async_api import async_playwright
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        await asyncio.gather(one(b, 'e1', 200), one(b, 'e2', 20))
        await b.close()
asyncio.run(main())
