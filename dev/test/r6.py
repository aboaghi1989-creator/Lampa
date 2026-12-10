# Settings → Watching: first source, second and third, MODS's file size, HDR brightness
import asyncio, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from real import *
from r5 import NVJ
S=lambda n,q='',m='ok',l='': dict(n=n,q=q,m=m,l=l)
SRCS=[S('VeoVeo','FHD'),S("MODS's",'4K'),S('ManGo','4K'),S('Alloha','4K'),S('FXpro','4K')]
async def main():
    async with async_playwright() as p:
        bad=[]
        def need(c,m):
            print(('ok   ' if c else 'FAIL ')+m)
            if not c: bad.append(m)
        async def run(sets, plan, n=1, js=''):
            b,pg=await setup(p); J=pg.evaluate; await J(NVJ)
            await J("a=>{MX.src=a[0];Object.keys(a[1]).forEach(k=>Lampa.Storage.set(k,a[1][k]));PLAN.push(...a[2])}",[SRCS,sets,plan])
            if js: await J(js)
            await pg.keyboard.press('Enter')
            for i in range(600):
                if await J('LAUNCH.length>=%d'%n): break
                await pg.wait_for_timeout(50)
            await pg.wait_for_timeout(500); L=await J('LAUNCH'); return b,pg,J,L
        name=lambda x: x['url'].split('s=')[1].split('&')[0].replace('%27',"'")
        b,pg,J,L=await run({},[{'end':'user','pos':10}]); need(name(L[0])=="MODS's" and L[0]['wait']==45 and L[0]['max']==0 and L[0]['hdr']=='std','as before: MODS\'s first, any size'); await b.close()
        b,pg,J,L=await run({'ln_first':'fast'},[{'end':'user','pos':10}]); need(name(L[0])=='FXpro' and L[0]['wait']==0,'Fast start: FXpro first, MODS\'s skipped'); await b.close()
        b,pg,J,L=await run({'ln_first':'fast'},[{'end':'fail','why':'http','shown':False},{'end':'fail','why':'http','shown':False},{'end':'fail','why':'http','shown':False},{'end':'fail','why':'http','shown':False},{'end':'user','pos':10}],5)
        need([name(x) for x in L]==['FXpro','ManGo','Alloha','VeoVeo',"MODS's"],'Fast start: when nothing else plays, MODS\'s after all %s'%[name(x) for x in L]); await b.close()
        b,pg,J,L=await run({'ln_second':'mango','ln_third':'alloha','ln_first':'fast'},[{'end':'fail','why':'http','shown':False},{'end':'user','pos':10}],2)
        need([name(x) for x in L]==['ManGo','Alloha'],'second and third as chosen %s'%[name(x) for x in L]); await b.close()
        b,pg,J,L=await run({},[{'end':'fail','why':'http','shown':False},{'end':'user','pos':10},{'end':'user','pos':10}],2,"MX.src=MX.src.map(x=>x.n=='FXpro'?Object.assign({},x,{q:'FHD'}):x)")
        need([name(x) for x in L]==["MODS's",'FXpro'],'MODS\'s fails: FXpro next even when it promises less than ManGo %s'%[name(x) for x in L])
        await J("LAUNCH.length=0"); await pg.wait_for_timeout(2500); await pg.keyboard.press('Enter')
        for i in range(300):
            if await J('LAUNCH.length>=1'): break
            await pg.wait_for_timeout(50)
        L=await J('LAUNCH'); need(L and name(L[0])=='FXpro','next time: MODS\'s failed for this film within 2 hours, so FXpro, never ManGo %s'%[name(x) for x in L]); await b.close()
        b,pg,J,L=await run({'ln_size':'50','ln_hdr':'bright'},[{'end':'fail','why':'too big','shown':False},{'end':'user','pos':10}],2)
        need(L[0]['max']==50000 and L[0]['hdr']=='bright' and name(L[1])=='FXpro','size and brightness go to the player; too big: the next source')
        no=await J("Lampa.Storage.get('ln_src_no')"); need(any(v['why']=='too big' for v in no.values()),'remembered as too big'); await J("LAUNCH.length=0;PLAN.push({end:'user',pos:10})"); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter')
        for i in range(300):
            if await J('LAUNCH.length>=1'): break
            await pg.wait_for_timeout(50)
        L=await J('LAUNCH'); need(L and name(L[0])=='FXpro','the next time straight past MODS\'s');
        await b.close()
        b,pg,J,L=await run({'ln_size':'50'},[{'end':'user','pos':10,'fit':'Оригинал','voice':'Оригинал'},{'end':'user','pos':10}],1)
        await pg.wait_for_timeout(1500); fit=await J("Lampa.Storage.get('ln_fit')"); v=await J("Lampa.Storage.get('ln_voice')")
        need(list(fit.values())[0]['n']=='оригинал' and not v,'a smaller version found by the player is kept for this size only %s %s'%(fit,v))
        await pg.wait_for_timeout(2500); await J("LAUNCH.length=0"); await pg.keyboard.press('Enter')
        for i in range(300):
            if await J('LAUNCH.length>=1'): break
            await pg.wait_for_timeout(50)
        L=await J('LAUNCH'); need(L and L[0]['voice']=='Оригинал','and taken straight away next time'); errs=[e for e in pg.errs if 'video id' not in e]; need(not errs,'no errors %s'%errs); await b.close()
        print('PASS' if not bad else 'FAILED: %s'%bad)
if __name__=='__main__': asyncio.run(main())
