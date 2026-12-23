import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        cx=await b.new_context(viewport={'width':1360,'height':790}); pg=await cx.new_page(); err=[]
        pg.on('pageerror',lambda e:err.append(str(e)+(e.stack or '')[:400])); pg.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(open('mock.js').read())
        await pg.goto('http://localhost:8124/'); await pg.wait_for_timeout(1500)
        s=lambda n:pg.screenshot(path=f'shots/{n}.png'); w=pg.wait_for_timeout
        await pg.evaluate("go('recit')"); await w(300); await s('c1')
        await pg.evaluate("go('recherches')"); await w(300); await s('c2')
        await pg.evaluate("go('arbre')"); await pg.click('#banner button'); await w(300); await s('c3')
        await pg.click('[data-wz="0"]'); await w(1500)
        async def f(i,v): await pg.fill('#'+i,v)
        await f('w-r-g','Camille'); await f('w-r-s','Martin'); await f('w-r-bd','12/03/1988'); await f('w-r-bp','dourd'); await w(400); await pg.keyboard.press('Enter'); await w(400)
        print('lieu',await pg.input_value('#w-r-bp')); await pg.click('#wf .btn.p'); await w(300)
        await f('w-f-g','Paul'); await f('w-f-bd','1955'); await f('w-f-bp','Paris'); await f('w-m-g','Lucia'); await f('w-m-s','Rossi'); await f('w-m-bd','31/02/1957'); await pg.click('#wf .btn.p'); await w(200); print('bad:',await pg.inner_text('#fer'))
        await f('w-m-bd','1957'); await pg.click('#wf .btn.p'); await w(300)
        await f('w-ff-g','Louis'); await f('w-ff-bd','4 mars 1894'); await f('w-ff-bp','Dourdan (91)'); await pg.check('#w-ff-dead'); await w(200); await f('w-ff-ed','1972'); await f('w-fm-g','Jeanne'); await f('w-fm-s','Petit'); await pg.check('#w-fm-dead'); await w(300); await f('w-c-d','1921'); await f('w-c-p','Dourdan (91)'); await w(600); await s('c4')
        await pg.click('#wf .btn.p'); await w(300)
        await f('w-mf-g','Angelo'); await f('w-mf-bd','1899'); await f('w-mf-bp','bergame'); await f('w-mf-bp','bergamo'); await w(300); await pg.keyboard.press('Enter'); await pg.check('#w-mf-dead'); await w(300)
        await pg.click('#wf .btn.p'); await w(1300); await s('c5'); await w(2200); await s('c6')
        print(await pg.evaluate("JSON.stringify(S.t.people)"))
        await pg.wait_for_function('!S.busy&&PIL.sum'); await w(400); await s('c7')
        print('calls',await pg.evaluate("__calls.length+' '+/Camille|Paul|Lucia/.test(__calls.join())+' xss '+window.__xss+' js '+document.body.innerHTML.includes('javascript:alert')"))
        await pg.evaluate("go('recherches');S.rTab='cands';draw()"); await pg.click('[data-bok]'); await w(400)
        await pg.evaluate("go('arbre');fan.fit(true)"); await w(400); await s('c8')
        await pg.evaluate("openPanel(Object.keys(S.t.people).find(i=>S.t.people[i].g==='Louis'),'sources')"); await w(300); await s('d1')
        await pg.evaluate("letterDlg(Object.keys(S.t.people).find(i=>S.t.people[i].g==='Angelo'))"); await w(200); await s('d2'); await pg.keyboard.press('Escape')
        await pg.evaluate("shareDlg()"); await w(200); await s('d3'); await pg.click('[data-sh=html]'); await w(1200)
        h=await pg.evaluate("window.__dl"); open('exp.html','w').write(h); print('export',len(h),'Camille' in h,'Lucia' in h,'Louis' in h)
        await pg.evaluate("closeModal();S.sel=null;S.t.docs.length||(S.t.docs.push({id:'dx',t:'Acte',k:'Acte',who:[Object.keys(S.t.people).find(i=>S.t.people[i].g==='Angelo')],img:(()=>{const c=document.createElement('canvas');c.width=300;c.height=400;c.getContext('2d').fillRect(9,9,99,99);return c.toDataURL('image/jpeg')})()}),changed(),openDoc(0),readDoc(0))"); await w(900); await s('d4')
        print(await pg.evaluate("S.t.cands.length+' '+JSON.stringify(S.t.docs[0].marks)"))
        await pg.evaluate("DO.vclose();writeAll()"); await w(500); await pg.evaluate("go('recit')"); await w(300); await s('d5')
        await pg.evaluate("flush()"); await w(3000); print('cloud',await pg.evaluate("Object.keys(__LS).join()"))
        lk=await pg.evaluate("Store.publish(outTree()).then(id=>Store.fetchShared(id)).then(t=>Object.values(t.people).map(p=>p.g).join())"); print('partage',lk)
        cd=await pg.evaluate("pack(outTree()).then(unpack).then(sanitize).then(t=>Object.keys(t.people).length)"); print('code',cd)
        # reprise
        await pg.reload(); await w(1500); print('reprise',await pg.evaluate("S.t.title+' '+Object.keys(S.t.people).length+' '+S.ro")); 
        pg2=await cx.new_page(); e2=[]; pg2.on('pageerror',lambda e:e2.append(str(e))); await pg2.goto('file:///home/claude/app/exp.html'); await pg2.wait_for_timeout(1200); await pg2.screenshot(path='shots/d6.png'); print('exp err',e2)
        # mobile + sombre
        mb=await b.new_page(viewport={'width':390,'height':800},color_scheme='dark',has_touch=True); mb.on('pageerror',lambda e:err.append('mob '+str(e))); await mb.goto('http://localhost:8124/'); await mb.wait_for_timeout(1500); k=0
        for js in ["0","openPanel('Q276010')","closePanel();openDoc(4)","DO.vclose();go('chronologie')","go('recherches')","go('lieux')","go('recit')","wizard(0)"]:
            await mb.evaluate(js); await mb.wait_for_timeout(700); await mb.screenshot(path=f'shots/m{k}.png'); k+=1
        print('overflow',await mb.evaluate("document.documentElement.scrollWidth"))
        print(err); await b.close()
asyncio.run(main())
