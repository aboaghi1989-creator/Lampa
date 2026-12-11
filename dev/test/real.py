# The real Lampa web app (lampa.mx) with Lampa N and a pretend MODS's source: direct play and the player, end to end.
# needs LN_VID=<folder with e1.webm and e2.webm, about 7 min each>; pictures go to LN_SHOTS
import os, sys, asyncio
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'..','..'))
from playwright.async_api import async_playwright
OUT=os.environ.get('LN_SHOTS',''); VID=os.environ['LN_VID']
MODS=r"""
(function(){
  window.MX={n:0,delay:600,mode:'ok'};
  Lampa.Component.add('modss_online',function(o){
    var h=$('<div class="activity__body"><div class="explorer"><div class="explorer__files"><div class="torrent-list"></div></div></div></div>'),me=this,list=h.find('.torrent-list');
    this.create=function(){return h}; this.render=function(){return h};
    this.start=function(){ if(me.st) return Lampa.Controller.toggle('content'); me.st=1; MX.n++;
      Lampa.Controller.add('content',{toggle:function(){Lampa.Controller.collectionSet(h)},back:function(){Lampa.Activity.backward()}}); Lampa.Controller.toggle('content');
      if(MX.src) return sources(); setTimeout(function(){ if(MX.mode=='none') return folder(); o.movie.name||o.movie.first_air_date?season(1):film(); },MX.delay) };
    var cur=null;
    function sources(){ cur=MX.src[MX.start||0]; var b=$('<div class="simple-button filter--sort selector"><span>Source</span><div></div></div>'); h.find('.explorer').prepend(b); b.find('div').text(cur.n);
      b.on('hover:enter',function(){ MX.menus=(MX.menus||0)+1; Lampa.Select.show({title:'Source',items:MX.src.map(function(x){return {title:'<div class="modss-src-row"><span class="modss-src-name">'+x.n+'</span>'+(x.q?'<span class="modss-src-qq__q">'+x.q+'</span>':'')+'<span class="modss-src-chip" title="Озвучка: '+(x.l||'Русский')+'"></span></div>',x:x}}),
        onSelect:function(a){ cur=a.x; b.find('div').text(cur.n); Lampa.Controller.toggle('content'); lines() },onBack:function(){Lampa.Controller.toggle('content')}}) }); lines() }
    function lines(){ list.empty(); var c=cur; setTimeout(function(){ if(c!==cur||c.m=='none') return;
      ['Дубляж','Оригинал'].forEach(function(n){ var e=$('<div class="online_modss selector"><div class="online_modss__title"><span class="modss-tag">'+(c.q||'')+'</span> '+n+'</div></div>'); e.on('hover:enter',function(){
        (MX.log=MX.log||[]).push(c.n); var u='http://v.test/'+(c.m=='bad'?'none.mp4':c.m=='stub'?'stub.webm':'e1.webm')+'?s='+encodeURIComponent(c.n),q={}; (c.m=='low'?['480p']:c.q=='4K'?['2160p','1080p']:['1080p']).forEach(function(k){q[k]=u+'&q='+k});
        var d={url:q[Object.keys(q)[0]],quality:q,title:n,timeline:Lampa.Timeline.view('film'+o.movie.id)},go=function(){ Lampa.Player.play(d); Lampa.Player.playlist([d]); Lampa.Player.callback(function(){Lampa.Controller.toggle('content')}) }; if(c.m=='ask') Lampa.Select.show({title:'Links',items:[{title:'Stream 1',subtitle:'https://x.test/1.m3u8'},{title:'Stream 2',subtitle:'https://x.test/2.m3u8'}],onSelect:function(a){MX.asked=a.title;go()},onBack:function(){Lampa.Controller.toggle('content')}}); else if(c.m=='odd') Lampa.Select.show({title:'Hm',items:[{title:'Log in'}],onSelect:function(){MX.asked='Log in'},onBack:function(){Lampa.Controller.toggle('content')}}); else go() }); list.append(e) }) },MX.delay) }
    function folder(){ list.append('<div class="online_modss online_modss--folder selector"><div class="online_modss__title">Something else</div><div class="online_modss__orig">Other</div><div class="online_modss__info">1999</div></div>') }
    function play(u,t,hash,pl){ var d={url:u,title:t,timeline:Lampa.Timeline.view(hash)}; if(pl)d.playlist=pl; Lampa.Player.play(d); Lampa.Player.playlist(pl||[d]); Lampa.Player.callback(function(){Lampa.Controller.toggle('content')}) }
    function film(){ ['TS dub','Дубляж','Оригинал'].forEach(function(n,i){ var e=$('<div class="online_modss selector"><div class="online_modss__title"><span class="modss-tag">FHD</span> '+(i?n:'Дублированный (TS)')+'</div></div>'); e.on('hover:enter',function(){ MX.last=n; play(MX.bad?'http://v.test/none.mp4':'http://v.test/e'+(i==2?2:1)+'.webm',n,'film'+o.movie.id) }); list.append(e)}) }
    function season(s,dub){ list.empty(); h.find('.modss-seasons__item,.modss-voices__item').remove(); if(MX.dubs){ dub=dub||MX.dubs[0]; MX.dub=dub; MX.dubs.forEach(function(n){ var c=$('<div class="selector modss-chip modss-voices__item'+(n==dub?' modss-chip--active':'')+'"><span>'+n+'</span><div>13 episodes</div></div>'); c.on('hover:enter',function(){season(s,n)}); h.find('.explorer__files').prepend(c)}) }
      [1,2].forEach(function(k){ var c=$('<div class="selector modss-seasons__item'+(k==s?' modss-chip--active':'')+'"><span>Сезон '+k+'</span></div>'); c.on('hover:enter',function(){season(k)}); h.find('.explorer__files').prepend(c)});
      var q=(o.movie.seasons||[]).filter(function(x){return x.season_number==s})[0],N=q&&q.episode_count||3,pl=Array.apply(null,{length:N}).map(function(_,i){var e=i+1;return {season:s,episode:e,title:'Ep '+e,url:'http://v.test/e'+(e%2?1:2)+'.webm?x='+s+e+(MX.dubs?'&d='+encodeURIComponent(dub):''),voice_name:MX.dubs?dub:'',timeline:Lampa.Timeline.view('ser'+o.movie.id+s+e)}});
      pl.forEach(function(p,i){ var e=$('<div class="online_modss online-prestige selector"><div class="online_modss__episode-number-season">S'+s+':E'+(i+1)+'</div><div class="online_modss__title">Ep</div></div>'); e.on('hover:enter',function(){ MX.last='S'+s+'E'+(i+1); var d=Object.assign({},p,{playlist:pl}); Lampa.Player.play(d); Lampa.Player.playlist(pl); Lampa.Player.callback(function(){Lampa.Controller.toggle('content')}) }); list.append(e)}) }
    this.pause=this.stop=function(){}; this.destroy=function(){h.remove()};
  });
  Lampa.Listener.follow('full',function(e){ if(e.type!='complite') return; var b=$('<div class="full-start__button selector"><span>MODS\'s</span></div>'); b.on('hover:enter',function(){Lampa.Activity.push({component:'modss_online',movie:e.data.movie,url:'',title:'M',page:1})}); e.object.activity.render().find('.full-start-new__buttons,.full-start__buttons').eq(0).append(b) });
})();
"""
async def setup(p, native=False, init='', lang='en'):
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    c=await b.new_context(viewport={'width':1280,'height':720}); pg=await c.new_page(); pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)[:160]))
    async def vid(r):
        n=r.request.url.split('/')[-1].split('?')[0]; f=os.path.join(VID,n)
        if not os.path.exists(f): return await r.fulfill(status=404)
        data=open(f,'rb').read(); rg=r.request.headers.get('range','bytes=0-')[6:].split('-'); a=int(rg[0] or 0); z=min(int(rg[1]) if len(rg)>1 and rg[1] else len(data)-1,a+400000,len(data)-1)
        await r.fulfill(status=206,body=data[a:z+1],headers={'Content-Type':'video/webm','Accept-Ranges':'bytes','Content-Range':'bytes %d-%d/%d'%(a,z,len(data)),'Access-Control-Allow-Origin':'*'})
    await pg.route('http://v.test/**',vid)
    await pg.route('**/ln-yt.html**',lambda r:r.fulfill(body='',content_type='text/html'))
    # the language is set once (a restart keeps what was chosen); the older tests keep the Russian sound they were written for
    await pg.add_init_script("if(!localStorage.getItem('ln_t_once')){localStorage.setItem('language','%s');localStorage.setItem('tmdb_lang','%s');localStorage.setItem('ln_audio','ru');localStorage.setItem('ln_t_once','1')}localStorage.setItem('keyboard_type','lampa');"%(lang,lang)+init)
    await boot(pg)
    return b,pg
async def boot(pg):
    await pg.goto('http://lampa.mx/')
    await pg.wait_for_function('window.Lampa&&Lampa.Player&&Lampa.Component&&window.appready',timeout=60000)
    await pg.evaluate(MODS); await pg.evaluate(open(ROOT+'/lampa-n.js').read()+';0')
    await pg.wait_for_function("document.querySelector('.n-app.on')&&document.querySelector('.n-hero .is-f')",timeout=60000); await pg.wait_for_timeout(2500)
