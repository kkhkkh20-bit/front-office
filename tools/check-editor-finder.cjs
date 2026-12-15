const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      page.setDefaultTimeout(6000);
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
      await page.route('https://**/*',r=>r.abort());
      // Cold bundle startup can exceed the six-second interaction budget.
      await page.goto(server.url,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      const info=await page.evaluate(()=>{
        DEMO.on=false; withRng(112724,()=>{buildWorld({lite:true});claimTeam(6)});
        ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
        UI.title=false;UI.tab='home';G.cfg=G.cfg||{};delete G.cfg.edrAck;
        const p=playersOf(G.user)[0];p.fat=60;p.injOut=5;p.mor=40;
        render();return {id:p.id,tid:G.user,name:p.name};
      });
      const shot=async n=>{
        if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,n+width+'.png')});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+1)));
      };
      const click=(a,v)=>page.locator('[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]')).first().click();
      await shot('home');
      if(width===390){
        const pencil=page.getByRole('button',{name:'에디터',exact:true}).and(page.locator('.tbar .edr-top'));
        assert.equal(await pencil.locator('svg').count(),1);
        await pencil.tap();
        assert.ok(await page.locator('.edr-dd-ack').isVisible());
        await pencil.tap();
        assert.equal(await page.locator('#edr-menu').count(),0);
        await page.tap('.bnav [data-a="menu"]');
        await shot('menu');
        assert.ok(await page.locator('.menu-quick .edr-lock-m').isVisible());
        await page.tap('.menu-quick .edr-lock-m');
      }else await page.click('.fm-r .edr-lock');
      await shot('consent');
      assert.equal(await page.locator('.menu-sheet').count(),0);
      await click('edrMenuAck');
      assert.equal(await page.evaluate(()=>!!G.edited),false);
      await click('efClose');
      if(width===390){
        // This entry must work without a menu, explicit pin, or keyboard shortcut.
        await page.tap('.tbar .edr-top');
        assert.ok(await page.locator('#edr-menu.ef-panel').isVisible());
        await page.tap('[data-a="efClose"]');
        await page.evaluate(()=>{A.go('cfg:set');A.itab('setg:menu')});
        await page.tap('[data-a="edrEntry"][data-v="menu"]');
        assert.equal(await page.locator('.edr-top').count(),0);
        await page.tap('.bnav [data-a="menu"]');
        assert.ok(await page.locator('.menu-quick .edr-lock-m').isVisible());
        await page.tap('.menu-quick .edr-lock-m');
        await page.tap('#edr-menu [data-a="efClose"]');
        await page.tap('[data-a="edrEntry"][data-v="top"]');
        await page.evaluate(()=>A.go('home'));
        assert.ok(await page.locator('.tbar .edr-top').isVisible());
        assert.equal(await page.evaluate(()=>!!G.edited),false);
      }else assert.equal(await page.locator('.edr-top').count(),0);
      // Ctrl+Shift+E was reserved for the schedule before the editor shipped.
      await page.keyboard.press('Shift+F2');
      await click('efTools');
      await page.click('#edr-menu [data-a="edrFind"]');
      await click('efPin');
      await shot('find');
      await page.fill('.ef-query input','zzz000notfound');
      await click('efReset');
      await page.fill('.ef-query input','#'+info.id);
      assert.equal(await page.locator('.ef-list [data-a="efPick"]').count(),1);
      assert.equal(await page.locator('.ef-list button').first().getAttribute('data-v'),'p:'+info.id);
      await page.fill('.ef-query input',info.name);
      await page.selectOption('.ef-query select',String(info.tid));
      await page.focus('.ef-query input');
      await page.keyboard.press('ArrowDown');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.v),'p:'+info.id);
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>UI.edrPP.id),info.id);
      await shot('player');
      await click('ppTab','abil');
      await page.locator('#edr-pp input.edt-c').first().fill('63');
      await page.locator('#edr-pp [data-a="edrFind"]').click();
      const dialog=page.waitForEvent('dialog').then(d=>d.dismiss());
      await page.locator('.ef-list button').first().click();
      await dialog;
      await click('efClose');
      assert.equal(await page.locator('#edr-pp input.edt-c').first().inputValue(),'63');
      await click('ppRevert');
      await page.locator('#edr-pp [data-a="edrFind"]').click();
      await click('efKind','recent');
      assert.equal(await page.locator('.ef-list button').count(),1);
      await click('efKind','p');
      await click('efPage','1');
      assert.ok((await page.innerText('.ef-pages')).startsWith('25'));
      await click('efKind','s'); await page.locator('.ef-list button').first().click();
      assert.equal(await page.evaluate(()=>UI.edrFl.k),'staff');
      await click('flClose');
      await page.evaluate(()=>A.go('roster:list'));
      await shot('roster');
      if(width===1366){
        const b=await page.locator('#edr-pin').boundingBox();
        await page.mouse.move(b.x+10,b.y+10);
        await page.mouse.down();
        await page.mouse.move(90,120,{steps:5});
        await page.mouse.up();
        assert.equal(await page.locator('#edr-menu').count(),0);
        assert.ok((await page.locator('#edr-pin').boundingBox()).x<100);
      }
      await page.click('#edr-pin');
      await click('efKind','c');
      await click('efPick','c:'+info.tid);
      await shot('club');
      await click('efPreview','mor');
      await page.evaluate(id=>G.players[id].mor=39,info.id);
      await click('efApply');
      assert.equal(await page.evaluate(id=>G.players[id].mor,info.id),39);
      await page.evaluate(id=>G.players[id].mor=40,info.id);
      await click('efPreview','fat');
      await click('efCancel');
      assert.equal(await page.evaluate(id=>G.players[id].fat,info.id),60);
      for(const [k,old,target] of [['fat',60,0],['mor',40,100],['injOut',5,0]]){
        const read=()=>page.evaluate(([id,k])=>G.players[id][k]||0,[info.id,k]);
        await click('efPreview',k==='injOut'?'injClear':k);
        assert.equal(await read(),old);
        if(k==='mor'){
          await click('efAll','none');
          assert.ok(await page.isDisabled('[data-a="efApply"]'));
          await page.check('[data-ef-id="'+info.id+'"]');
          assert.equal(await page.innerText('[data-a="efApply"]'),'1명 적용');
          await click('efAll','all');
        }
        await shot(k);
        await click('efApply');
        console.log(width,k,await page.locator('.pp-msg').first().innerText());
        assert.equal(await read(),target);
        await click('flUndo');
        assert.equal(await read(),old);
      }
      assert.ok(await page.evaluate(()=>G.edited&&UI.tab==='roster'));
      await page.evaluate(()=>{UI.tab='uld';edrWindowSync(false)});
      assert.equal(await page.locator('#edr-pin,#edr-fl').count(),0);
      await page.evaluate(()=>{UI.tab='home';edrWindowSync(true);A.edrFind()});
      await click('efKind','recent');
      // Empty list without actions → one reset action, still no old targets or pin.
      assert.deepEqual(await page.locator('.ef-list button,#edr-pin').evaluateAll(bs=>bs.map(b=>b.dataset.a)),['efReset']);
      await page.keyboard.press('Escape');
      await page.evaluate(()=>{G.cfg.hard=true;A.edrFind()});
      if(width===390){
        await page.evaluate(()=>{A.go('home');render()});
        const pencil=page.locator('.tbar .edr-top.shut');
        assert.equal(await pencil.getAttribute('aria-disabled'),'true');
        // A real tap can still explain the restriction on a touchscreen.
        const r=await pencil.boundingBox();
        await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
        assert.match(await page.innerText('#toast'),/쉬움·보통/);
        assert.equal(await page.locator('#edr-pp,#edr-fl').count(),0);
      }
      assert.equal(await page.locator('#edr-menu').count(),0);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
