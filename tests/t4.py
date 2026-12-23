import asyncio,json
from playwright.async_api import async_playwright
T2="(()=>{const t=newTree('Oise');t.people.r={g:'Octave',s:'Martin',x:'M',b:{d:'1850',p:'Milly-sur-Thérain (60)'},t:'m',src:[]};t.root='r';return t})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); err=[]
        for nm,tr in [('oise',None),('gauthe',json.load(open('ut.json')))]:
            pg=await b.new_page(viewport={'width':1360,'height':820}); pg.on('pageerror',lambda e:err.append(str(e)+(e.stack or '')[:300]))
            await pg.goto('http://localhost:8124/'); await pg.wait_for_timeout(1500)
            await pg.evaluate("t=>{t=t||%s;S.list.push(t);load(t);go('recherches')}"%T2,tr); print(nm,'mode',await pg.evaluate("NET.mode+' '+engines()+' '+Object.keys(S.t.people).length+' pers, cands '+S.t.cands.length+' front '+frontier(S.M).map(x=>S.M.name(x.id)).join()"))
            await pg.evaluate("pilot()"); await pg.wait_for_function("!S.busy&&PIL.sum",timeout=100000 if nm=='gauthe' else 60000)
            print(await pg.evaluate("JSON.stringify({p:Object.keys(S.t.people).length,g:S.M.maxG+1,docs:S.t.docs.map(d=>d.t+' | '+d.k+' | '+(d.img||'').length),sum:PIL.sum,nst:NET.st})"))
            print(await pg.evaluate("S.t.log.slice(-6).map(l=>l.h+' :: '+l.x).join('\\n')"))
            await pg.screenshot(path=f'shots/r-{nm}.png'); await pg.evaluate("go('documents')"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'shots/r-{nm}-d.png')
            if nm=='gauthe': open('ut2.json','w').write(await pg.evaluate("JSON.stringify(S.t)"))
        print(err); await b.close()
asyncio.run(main())
