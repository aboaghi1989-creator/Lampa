# Language (Settings → Language & look → Language / Язык): every screen in one language, switching both ways at once,
# kept after a restart, film data in that language, sound and subtitles asked of the player in that language
import asyncio, sys, os, re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
OUT=os.environ.get('LN_SHOTS','')
NVJ="""()=>{window.LAUNCH=[];window.PLAN=[];window.LN_NV={ans:{},launch(o){LAUNCH.push(o);const p=PLAN.shift();if(!p)return;setTimeout(()=>{this.ans[o.t]=Object.assign({state:'end',end:'user',why:'',extra:'',pos:0,dur:6000,shown:true,ms:2000,inList:!!o.inList,height:2160,fmt:'x',frames:100,lost:0},p)},400)},ask(t,cb){cb(this.ans[t]||{state:'play'})}}}"""
# the interface's own words on screen: film names, descriptions, people and pictures' text are the film data, not the interface
UI="""(cy)=>{const skip='.n-tile__name,.n-pt__name,.n-top__title,.n-hero__title,.n-dp__title,.n-top__text,.n-hero__text,.n-dp__text,.n-dp__cast,.n-tile__info p,.n-row__info,.n-ep__txt,.n-news__title,.n-news__txt p,.n-person,.n-saver,.n-set__tm,.n-kb__keys,.n-cat,.n-rank,.n-hero__meta,.n-tile__meta,.n-meta';
 const out=new Set();const w=document.createTreeWalker(document.querySelector('.n-app'),NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(!e||e.closest(skip))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height||r.right<0||r.left>1280||r.bottom<0||r.top>720)continue;
  const st=getComputedStyle(e);if(st.visibility=='hidden'||+st.opacity==0)continue;
  if(cy?/[\\u0400-\\u04ff]/.test(t.replace(/Language \\/ Язык|Язык \\/ Language/g,'')):/[a-z]{3,}/i.test(t.replace(/Language \\/ Язык|Язык \\/ Language|LampaN Original|Netflix Reference|Dolby Vision|Manrope|TOP 10|^TOP$|Lampa N|Lampa|MODS's|Netflix|Prime Video|Apple TV\\+|Disney\\+|Paramount\\+|HBO|TMDB|YouTube|Digital Digest|FXpro|ManGo|Filmix|BWA|Online|Alloha|VeoVeo|ViDEX|HDVB|LampaN Original|Netflix Reference|English|Dolby|HDR|UltraHD|loader|app|hero|Downloader|Google Play|Wi-?Fi/gi,'')))out.add(t.slice(0,70))}
 return [...out]}"""
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        b,pg=await setup(p,init="localStorage.setItem('ln_audio','same');",lang='en'); J=pg.evaluate
        async def shot(n):
            if OUT: await pg.screenshot(path=OUT+'/'+n+'.png')
        async def tab(t): await J("t=>jQuery(document.querySelector('.n-nav__tab[data-go=\"'+t+'\"]')).trigger('n:enter')",t); await pg.wait_for_timeout(3500)
        async def k(key,n=1,w=400):
            for _ in range(n): await pg.keyboard.press(key); await pg.wait_for_timeout(w)
        # every screen: words of the other language
        async def sweep(cy,lang):
            found={}
            for t in ['home','series','movies','new','mylist','search']:
                await tab(t); await pg.wait_for_timeout(1500); x=await J(UI,cy)
                if x: found[t]=x
                await shot('lang_%s_%s'%(lang,t))
            await J("()=>{jQuery(document.querySelector('.n-nav__ava')).trigger('n:enter');jQuery(document.querySelector('.n-pop__item[data-act=settings]')).trigger('n:enter')}"); await pg.wait_for_timeout(1500)
            gs=await J("()=>document.querySelectorAll('.n-set__group').length")
            for i in range(gs):
                await J("i=>jQuery(document.querySelectorAll('.n-set__group')[i]).trigger('n:focus')",i); await pg.wait_for_timeout(400)
                x=await J(UI,cy)
                if x: found['settings %d'%i]=x
            await shot('lang_%s_settings'%lang)
            # a category page and a details page
            await tab('home'); await J("()=>{const c=document.querySelector('.n-cat:nth-child(3)');if(c)jQuery(c).trigger('n:enter')}"); await pg.wait_for_timeout(5000)
            x=await J(UI,cy); found.update({'category':x} if x else {})
            await tab('home'); await J("()=>{const m=[...document.querySelectorAll('.n-hero .n-btn')].pop();jQuery(m).trigger('n:enter')}"); await pg.wait_for_timeout(5000)
            x=await J(UI,cy); found.update({'details':x} if x else {}); await shot('lang_%s_details'%lang)
            await k('Escape',1,1500)
            return found
        f=await sweep(True,'en'); print('   English, Russian words seen:',f); need(not f,'English: no Russian words in the interface')
        hero=await J("()=>(document.querySelector('.n-hero .n-top__text, .n-hero__text, .n-hero p')||{}).textContent||''")
        need(hero and not re.search('[Ѐ-ӿ]',hero),'English: the hero\'s description is English')
        # Settings: the Language row is the first of the first group; OK changes it at once
        await J("()=>{jQuery(document.querySelector('.n-nav__ava')).trigger('n:enter');jQuery(document.querySelector('.n-pop__item[data-act=settings]')).trigger('n:enter')}"); await pg.wait_for_timeout(1200)
        await k('Enter',1,600); row=await J("()=>{const f=document.querySelector('.n-app .is-f');return f&&f.textContent}"); print('  ',row)
        need(row and row.startswith('Language / Язык') and row.endswith('English'),'Language / Язык row, English')
        await k('Enter',1,2500)
        row=await J("()=>{const f=document.querySelector('.n-app .is-f');return f&&f.textContent}"); print('  ',row)
        need(row and 'Русский' in row and row.startswith('Язык / Language'),'OK: Русский at once, the focus stays on the row')
        need(await J("()=>[Lampa.Storage.get('language'),Lampa.Storage.get('tmdb_lang')].join()")=='ru,ru','Lampa\'s own language and TMDB language follow')
        need(await J("()=>document.querySelector('.n-nav__tab[data-go=home]').textContent")=='Главная','top bar in Russian without a restart')
        vals=await J("()=>[...document.querySelectorAll('.n-set__row em')].map(e=>e.textContent)"); print('  ',vals)
        need(vals and not any(re.search('[a-z]{3,}',v,re.I) and v not in ('English',) for v in vals[1:]),'Settings values in Russian at once')
        await shot('lang_switch')
        f=await sweep(False,'ru'); f={k:[x for x in v if re.search('[a-z]{3,}',re.sub('IMDb','',x),re.I)] for k,v in f.items()}; f={k:v for k,v in f.items() if v}; print('   Russian, English words seen:',f); need(not f,'Russian: no English words in the interface')
        await tab('home'); await pg.wait_for_timeout(2000)
        hero=await J("()=>(document.querySelector('.n-hero .n-top__text, .n-hero__text, .n-hero p')||{}).textContent||''"); print('   hero:',hero[:80])
        need(re.search('[Ѐ-ӿ]',hero),'Russian: the hero\'s description is Russian')
        rows=await J("()=>[...document.querySelectorAll('.n-view .n-row__title')].slice(0,6).map(x=>x.textContent)"); print('  ',rows)
        need(rows and all(re.search('[Ѐ-ӿ]',r) for r in rows),'Russian row names')
        # TMDB without a Russian description: filled from English, never empty
        miss=await J("""()=>new Promise(r=>lampaN.tmdb('discover/tv?with_original_language=ko&sort_by=popularity.asc&vote_count.gte=3',j=>r((j&&j.results||[]).filter(x=>!x.overview).length+'/'+(j&&j.results||[]).length)))""")
        print('   Korean series without a description after filling:',miss); need(miss.split('/')[0]=='0' or int(miss.split('/')[0])<int(miss.split('/')[1])//3,'missing Russian descriptions filled from English')
        # long Russian names: nothing spills out of the top bar or the Settings rows
        over=await J("()=>[...document.querySelectorAll('.n-nav__tab,.n-set__group,.n-btn')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent)")
        need(not over,'no Russian text cut off in the bar, Settings and buttons %s'%over)
        # restart: still Russian
        await boot(pg); J=pg.evaluate
        need(await J("()=>document.querySelector('.n-nav__tab[data-go=home]').textContent")=='Главная' and await J("()=>Lampa.Storage.get('language')")=='ru','after a restart: still Russian')
        # sound and subtitles go to the player in the language
        await J(NVJ); await J("a=>{MX.src=a}",[dict(n="MODS's",q='4K',m='ok',l='')]); await J("Lampa.Storage.set('subtitles_start',true)")
        async def play():
            await J("LAUNCH=[];PLAN.push({end:'user',pos:900})"); await tab('home'); await pg.wait_for_timeout(1500); await J("()=>jQuery(document.querySelector('.n-hero .n-btn--main')).trigger('n:enter')")
            for _ in range(300):
                if await J('LAUNCH.length'): break
                await pg.wait_for_timeout(100)
            l=await J('LAUNCH'); await pg.wait_for_timeout(3000); return l[0] if l else {}
        L=await play(); print('   Russian:',L.get('voice'),L.get('lang'),L.get('subsOn'),L.get('subLang'),L.get('ui'))
        need(L.get('lang',[''])[0]=='ru' and L.get('voice')=='Дубляж' and L.get('subsOn') and L.get('subLang')=='ru' and L.get('ui')=='ru','Russian: Russian dub, Russian sound first, Russian subtitles, Russian player')
        await J("Lampa.Storage.set('ln_voice',{})")
        await J("()=>lampaN.lang.set('en')"); await pg.wait_for_timeout(2000)
        need(await J("()=>document.querySelector('.n-nav__tab[data-go=home]').textContent")=='Home','switched back to English')
        L=await play(); print('   English:',L.get('voice'),L.get('lang'),L.get('subsOn'),L.get('subLang'),L.get('ui'))
        ll=L.get('lang',[]); need('en' in ll and 'ru' in ll and ll.index('en')<ll.index('ru') and L.get('voice')=='Оригинал' and L.get('subLang')=='en' and L.get('ui')=='en','English: original version, English sound first, English subtitles, English player')
        await J("Lampa.Storage.set('ln_voice',{});Lampa.Storage.set('ln_audio','ru');Lampa.Storage.set('subtitles_start',false)")
        L=await play(); print('   English, sound Russian, subtitles off:',L.get('voice'),L.get('lang'),L.get('subsOn'))
        need(L.get('lang',[''])[0]=='ru' and L.get('voice')=='Дубляж' and not L.get('subsOn'),'Sound language Russian with an English interface; subtitles off stay off')
        errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no page errors %s'%errs[:3])
        await b.close()
        # a TV that had Lampa N before keeps Russian sound; a new TV follows the Language
        for had,want in ((True,'ru'),(False,None)):
            b,pg=await setup(p,init="if(!sessionStorage.x){sessionStorage.x=1;['ln_audio','ln_audio_m','ln_voice','ln_hero_cache','ln_tr_store','ln_art','ln_src_best','ln_prop','ln_where2'].forEach(k=>localStorage.removeItem(k));%s}"%("localStorage.setItem('ln_tr_store','{}');" if had else ""))
            v=await pg.evaluate("()=>localStorage.getItem('ln_audio')"); need(v==want,'%s: Sound language %s'%('a TV that had Lampa N' if had else 'a new TV',v)); await b.close()
        print('PASS' if not bad else 'FAIL %d'%len(bad))
asyncio.run(main())
