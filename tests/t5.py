import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':1360,'height':860}); err=[]
        pg.on('pageerror',lambda e:err.append(str(e)+(e.stack or '')[:300]))
        m=open('mock2.js').read().replace("const cand=[];if(m&&","const cand=[];if(/Antoine Marie/.test(q)){window.__q=(window.__q||[]).concat(q);if(!/Deuxième passage/.test(q))return{text:JSON.stringify({resume:'Premier passage vide.',candidats:[],rien:['A']}),sources:[]};return{text:JSON.stringify({resume:'r',candidats:[{lien:'pere',prenoms:'Giovanni',nom:'Milani',sexe:'M',naissance:{date:'1840',lieu:'Is-sur-Tille, France'},niveau:'serieux',sources:[{titre:'x',url:'https://gw.geneanet.org/z',nature:'publiee'}]}]}),sources:[{url:'https://gw.geneanet.org/z'}]}}if(m&&")
        await pg.add_init_script(m); await pg.goto('http://localhost:8124/'); await pg.wait_for_timeout(1200)
        await pg.evaluate("t=>{t.auto=0;S.list.push(t);load(t);go('arbre')}",json.load(open('ut3.json'))); await pg.wait_for_timeout(500)
        await pg.evaluate("openPanel('p4wjhn0r','histoire');fan.focus('p4wjhn0r')"); await pg.wait_for_timeout(900); await pg.screenshot(path='shots/d1.png')
        await pg.click('.dig [data-do=dig]'); await pg.wait_for_timeout(200); await pg.fill('#dg-h','Son père venait d’Italie, arrivé à 34 ans à Is-sur-Tille.'); await pg.screenshot(path='shots/d2.png')
        await pg.click('#fdg .btn.p >> nth=-1'); await pg.wait_for_timeout(8); await pg.screenshot(path='shots/d3.png')
        await pg.wait_for_function('!S.busy&&PIL.sum',timeout=30000); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/d4.png')
        print(await pg.evaluate("JSON.stringify({q:__q.length,hint:/venait d’Italie/.test(__q[0]),pass2:/DÉJÀ TENTÉ/.test(__q[1]),goal:__q[0].split('CE QUE JE CHERCHE')[1].slice(0,60),pere:S.M.name(S.t.people.p4wjhn0r.f),sel:S.sel,auto:S.t.auto,view:S.view,up:__calls.some(q=>/PERSONNE\\nGiovanni/.test(q)),eli:S.t.people.pac4n9zw.x,n:__calls.length})"))
        # fantome
        await pg.evaluate("closePanel();fan.fit(true)"); await pg.wait_for_timeout(300)
        xy=await pg.evaluate("(()=>{const n=fan.N.find(n=>!n.id),a=(n.a0+n.a1)/2,r=(rad(n.g)+rad(n.g-1))/2;return[fan.tx+Math.cos(a)*r*fan.k,fan.ty-Math.sin(a)*r*fan.k]})()"); await pg.mouse.click(*xy); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/d5.png')
        await pg.click('[data-digadd] >> nth=0'); await pg.wait_for_timeout(200); print('ajout',await pg.inner_text('.dlg h2')); await pg.keyboard.press('Escape')
        await pg.set_viewport_size({'width':390,'height':800}); await pg.evaluate("dig('peevompp')"); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/d6.png'); print('ov',await pg.evaluate('document.documentElement.scrollWidth'))
        await pg.evaluate("closeModal();dig('p1pfopet')"); print('vivant',await pg.evaluate("$$('[data-want]').length+' '+$('#fdg .btn.p').textContent"))
        await pg.evaluate("closeModal();S.t.people.ph0qe591.hint='Sa famille serait venue d’Espagne';openPanel('ph0qe591','histoire')"); await pg.wait_for_timeout(400); await pg.set_viewport_size({'width':1360,'height':900}); await pg.wait_for_timeout(300)
        print('liens',await pg.evaluate("$$('.dig .links a').map(a=>a.textContent.trim()+' '+a.href.slice(0,60)).join(' | ')"))
        await pg.evaluate("dig('ph0qe591')"); await pg.wait_for_timeout(200); await pg.click('#fdg .btn.p >> nth=-1'); await pg.wait_for_timeout(1500)
        print('espagne',await pg.evaluate("/PARES|Espagne/.test(__calls.at(-1)||'')"))
        await pg.screenshot(path='shots/d7.png')
        print(err); await b.close()
asyncio.run(main())
