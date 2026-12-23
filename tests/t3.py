import asyncio,json,sys
from playwright.async_api import async_playwright
TREE='''(()=>{const t=newTree('Test');const P=t.people;P.r={g:'Camille',s:'Martin',x:'F',b:{d:'1988'},f:'f',m:'m',t:'m',src:[]};P.f={g:'Paul',s:'Martin',x:'M',b:{d:'1955'},f:'ff',t:'m',src:[]};P.m={g:'Lucia',s:'Rossi',x:'F',b:{d:'1957'},t:'m',src:[]};P.ff={g:'Louis',s:'Martin',x:'M',b:{d:'1894',p:'Dourdan (91)'},e:{d:'1972'},t:'m',src:[]};P.w1={g:'Jeanne',s:'Petit',x:'F',e:{d:'1980'},t:'c',src:[]};P.w2={g:'Jeanne',s:'Petit',x:'F',b:{d:'1900'},t:'c',src:[]};t.mar={'ff|w1':{},'ff|w2':{}};t.root='r';return t})()'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':1360,'height':820}); err=[]
        pg.on('pageerror',lambda e:err.append(str(e)+(e.stack or '')[:300]))
        await pg.add_init_script(open('mock2.js').read()); await pg.goto('http://localhost:8124/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("t=>{t=eval(t);S.list.push(t);load(t);go('recherches')}",TREE); await pg.wait_for_timeout(200)
        print('dedup',await pg.evaluate("Object.keys(S.t.people).length")); await pg.screenshot(path='shots/p1.png')
        await pg.click('[data-do=auto]'); await pg.wait_for_timeout(700); await pg.screenshot(path='shots/p2.png')
        await pg.wait_for_function("!S.busy&&PIL.sum",timeout=60000); await pg.wait_for_timeout(500)
        q="JSON.stringify({pers:Object.keys(S.t.people).length,gen:S.M.maxG+1,calls:__calls.length,done:Object.keys(S.t.done).length,cands:S.t.cands.length,front:frontier(S.M).length,pv:Object.values(S.t.people).filter(p=>p.pv).length,sibs:Object.keys(S.t.people).filter(i=>/Frere/.test(S.t.people[i].g)).length,imp:Object.values(S.t.people).filter(p=>/Impossible/.test(p.g)).length,sum:PIL.sum,xss:window.__xss,vivants:/Camille|Lucia|Paul/.test(__calls.join())})"
        print(await pg.evaluate(q)); print('doublons de recherche',await pg.evaluate("(()=>{const c={};__calls.forEach(q=>{const m=q.match(/PERSONNE\\n(.*)/);if(m)c[m[1]]=(c[m[1]]||0)+1});return Object.values(c).filter(n=>n>1).length})()"))
        await pg.evaluate("$('#v-recherches').scrollTop=0"); await pg.screenshot(path='shots/p3.png')
        await pg.evaluate("go('arbre');fan.fit(true)"); await pg.wait_for_timeout(400); await pg.screenshot(path='shots/p4.png')
        await pg.evaluate("openPanel(Object.keys(S.t.people).find(i=>S.t.people[i].pv),'histoire')"); await pg.wait_for_timeout(400); await pg.screenshot(path='shots/p5.png')
        n0=await pg.evaluate("Object.keys(S.t.people).length")
        await pg.evaluate("(()=>{const M=S.M,a=M.by.get(16);window.__x=a;closePanel();noP([a])})()"); await pg.wait_for_timeout(200); print('refus',n0,'->',await pg.evaluate("Object.keys(S.t.people).length+' '+(__x in S.t.people)")); await pg.evaluate("clearTimeout(kickT)")
        await pg.evaluate("go('recherches');S.rTab='cands';draw()"); await pg.click('[data-bok]'); print('valide',await pg.evaluate("Object.values(S.t.people).filter(p=>p.pv).length"))
        print('sanit',await pg.evaluate("(()=>{const a=sanitize(JSON.parse(JSON.stringify(S.t)));return Object.keys(a.people).length+' '+a.docs.length})()"))
        soc="Lecomte, Augustine\nTalpin, Emile\nÂge\n2\nGenre\nhomme\nLien avec le chef de ménage\nfils\nProfession (index)\ncultivateur\nDate et commune du recensement\n1891 ; Fléty (Nièvre, France)\nPage et position de la ligne dans le recensement\n15 ; 20\nVoir les autres membres du ménage\nTalpin, Jean, chef\nDurand, Jeanne, femme\nTalpin, Paul, fils\nVoir tous les membres du ménage\n"
        print('soc',await pg.evaluate("""s=>{const t=newTree('X');t.people.e={g:'Emile',s:'Talpin',x:'M',b:{d:'1888',p:'Fléty (58)'},t:'c',src:[]};t.root='e';S.list.push(t);load(t);const r=takeSoc(s,'e');hydrate(t);changed();return JSON.stringify([r,Object.values(t.people).map(p=>p.g+' '+p.s+' '+p.x+' '+p.sc),t.docs.length])}""",soc)); await pg.evaluate("clearTimeout(kickT);openDoc(0)"); await pg.wait_for_timeout(500); await pg.screenshot(path='shots/p6.png')
        print('ERR',err); await b.close()
asyncio.run(main())
