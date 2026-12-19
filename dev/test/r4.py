# the native player's hand-over: a stand-in for the app answers as it would
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
NVJ="""()=>{window.LAUNCH=[];window.PLAN=[];window.LN_NV={ans:{},launch(o){LAUNCH.push(o);const p=PLAN.shift();if(!p)return;setTimeout(()=>{this.ans[o.t]=Object.assign({state:'end',end:'user',why:'',extra:'',pos:0,dur:6000,shown:true,ms:2000,inList:!!o.inList,height:2160,fmt:'x',frames:100,lost:0},p)},400)},ask(t,cb){cb(this.ans[t]||{state:'play'})}}}"""
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        S=lambda n,q='',m='ok',l='': dict(n=n,q=q,m=m,l=l)
        b,pg=await setup(p); J=pg.evaluate
        async def wait(js,s=30):
            for i in range(int(s*10)):
                if await J(js): return True
                await pg.wait_for_timeout(100)
            return False
        home="!document.querySelector('.n-load').classList.contains('on')&&(Lampa.Activity.active()||{}).component=='lampa_n_app'"
        await J(NVJ); await J("a=>{MX.src=a;Lampa.Storage.set('video_quality_default','2160')}",[S('VeoVeo','FHD'),S("MODS's",'4K'),S('ManGo','4K'),S('FXpro','4K')])
        # MODS's has no sound, ManGo stops after ten minutes, FXpro plays; then Back
        await J("PLAN.push({end:'fail',why:'no sound',shown:false},{end:'fail',why:'stops',pos:600},{end:'user',pos:900,inList:true})")
        await pg.keyboard.press('Enter'); need(await wait("LAUNCH.length==3"),'three sources one after the other'); need(await J('LAUNCH.map(x=>x.wait).join()')=='45,0,0','only MODS\'s gets 45 s'); need(await J("document.querySelector('.n-load').classList.contains('on')"),'behind the film\'s picture')
        need(await wait(home),'Back ends in Lampa N'); L=await J('LAUNCH')
        from urllib.parse import unquote
        us=[unquote(x['url']) for x in L]; print('     ',us,[x['pos'] for x in L])
        need("MODS's" in us[0] and 'FXpro' in us[1] and 'ManGo' in us[2] and all('2160p' in u for u in us),'4K each time, in the owner\'s order'); need(L[2]['pos']==600,'the third goes on from the second the other stopped')
        need(L[0]['title'] and L[0]['meta'] and L[0]['voices']==['Дубляж','Оригинал'] and L[0]['voice']=='Дубляж' and len(L[0]['q'])==2 and L[0]['more'],'title, details, versions and qualities go along')
        tl=await J("Lampa.Timeline.view('film'+JSON.parse('%s'.slice(1)))"%L[0]['id']); need(tl['time']==900 and tl['percent']==15,'the place is saved %s'%[tl['time'],tl['percent']])
        need(await J("(Lampa.Favorite.get({type:'book'})||[]).length")==1,'My list as chosen in the player')
        # again: straight from what worked; another version, then the end
        await pg.wait_for_timeout(1200); await J("LAUNCH=[];MX.start=2;MX.menus=0;PLAN.push({end:'voice',extra:'Оригинал',pos:1000},{end:'ended',pos:6000})")
        await pg.keyboard.press('Enter'); need(await wait("LAUNCH.length==2"),'another version starts'); L=await J('LAUNCH')
        need(L[0]['pos']==900 and await J('MX.menus')==0 and 'ManGo' in L[0]['url'],'resumes, from the source that worked, without the list'); need(L[1]['voice']=='Оригинал' and L[1]['pos']==1000 and L[1]['lang'][0]=='en','the other version from the same second')
        need(await wait(home),'the end: back in Lampa N'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs); await b.close()
        # a series: the next episode, then the episode list
        for again in range(6):
            b,pg=await setup(p); J=pg.evaluate; await J(NVJ)
            await J("PLAN.push({end:'next',pos:5990},{end:'episodes',pos:300})")
            K={'d':'ArrowDown','u':'ArrowUp','r':'ArrowRight','e':'Enter'}
            async def k(s,w=400):
                for c in s: await pg.keyboard.press(K[c]); await pg.wait_for_timeout(w)
            foc="(document.querySelector('.n-app .is-f')||{}).textContent||''"
            await k('ure'); await pg.wait_for_timeout(3500); await k('d',700)
            for _ in range(4):
                if 'info' in (await J(foc)).lower(): break
                await k('r')
            await k('e'); await pg.wait_for_timeout(3000)
            for _ in range(9):
                if 'Episodes' in await J(foc): break
                await k('d')
            await k('e'); await pg.wait_for_timeout(2500); await k('r'); await pg.wait_for_timeout(600); print('      on:',(await J(foc))[:40])
            await k('e'); ok=await wait("LAUNCH.length==2",40); L=await J('LAUNCH'); print('     ',[(x['line'],x['next'],x['episodes']) for x in L])
            # the banner's series changes from run to run: one whose second episode isn't out yet has nothing to go on to
            if ok: break
            out=await J("async id=>{const x=await (await fetch(Lampa.TMDB.api('tv/'+id+'?api_key='+Lampa.TMDB.key()))).json();return [x.name,x.last_episode_to_air&&[x.last_episode_to_air.season_number,x.last_episode_to_air.episode_number]]}",L[0]['id'][1:]) if L else None
            print('      stayed at',L and L[0]['line'],'| out so far',out)
            if not out or not out[1] or (out[1][0],out[1][1])!=(L[0]['s'],L[0]['e']): break
            print('      another series, please'); await b.close()
        need(ok and L[0]['tag']!=L[1]['tag'] and L[0]['next'],'the next episode follows'); need(await wait(home),'back in Lampa N'); await pg.wait_for_timeout(1500)
        if OUT: await pg.screenshot(path=OUT+'/r4_eps.png')
        need(await J("!!document.querySelector('.n-eps.on')"),'the episode list is open'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs); await b.close()
        # Play on the banner of the Series tab: the episode's name and its list are there too
        b,pg=await setup(p); J=pg.evaluate; await J(NVJ); await J("PLAN.push({end:'episodes',pos:300})")
        await k('ure'); await pg.wait_for_timeout(3500); await k('d',700); await k('e'); ok=await wait("LAUNCH.length==1",40); L=await J('LAUNCH'); print('     ',[(x['line'],x['episodes'],x['moreLike'],x['next']) for x in L])
        need(ok and '“' in L[0]['line'] and L[0]['episodes'] and L[0]['moreLike'],'from the banner: the episode by its name'); need(await wait("!!document.querySelector('.n-eps.on')"),'its episode list opens')
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs); await b.close()
        print('PASS' if not bad else 'FAILED: %s'%bad)
asyncio.run(main())
