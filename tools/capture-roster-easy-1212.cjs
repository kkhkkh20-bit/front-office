/* roster-easy 12-12: editor home cards, in-game table (typing, Enter, paste block, invalid cell, IME, undo, apply), wizard and
   pencil shortcut at 1366x768 and 390x844. SHOT=<dir> writes screenshots. Needs index.html (bash build.sh). */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const phone=width===390;
      const context=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:process.env.SHOT?2:1});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const shot=async n=>{ if(!process.env.SHOT)return; fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); };
      const fit=async n=>{ const f=await page.evaluate(()=>{ const d=document.documentElement,b=document.querySelector('.edr-body'),s=document.querySelector('.edr-sheet').getBoundingClientRect();
          return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight,bw:b.scrollWidth,bcw:b.clientWidth,l:s.left,r:s.right,sb:s.bottom}; });
        assert.ok(f.w<=f.cw+1&&f.bw<=f.bcw+1&&f.l>=-1&&f.r<=width+1,n+' horizontal overflow '+JSON.stringify(f));
        if(!phone)assert.ok(f.h<=f.ch+1&&f.sb<=height+1,n+' page scroll on PC '+JSON.stringify(f)); return f; };
      await page.evaluate(()=>{ DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false; render(); A.edrOpen(); });
      /* home: three cards + wizard + 더 보기 */
      await page.locator('.edr-path').first().waitFor();
      assert.equal(await page.locator('.edr-paths .edr-path').count(),3);
      assert.ok(await page.locator('.edr-nav button',{hasText:'더 보기'}).count()===1);
      await fit('home'); await shot('home');
      /* table */
      await page.locator('.edr-path',{hasText:'게임 안에서 바로 고치기'}).click();
      await page.locator('[data-tc]').first().waitFor();
      const ids=await page.evaluate(()=>UI.edr.tb.ids.slice(0,4));
      const age=page.locator(`[data-tc="${ids[0]}|age"]`);
      await age.fill('33'); await age.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.tc),phone?`${ids[0]}|no`:`${ids[1]}|age`,'Enter moves to the next cell');
      /* IME: no state change or re-render while composing */
      const ime=await page.evaluate(id=>{ const el=document.querySelector(`[data-tc="${id}|name"]`); const sheet=document.querySelector('.edr-sheet');
        el.focus(); el.dispatchEvent(new CompositionEvent('compositionstart')); el.value='한'; el.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:'한'}));
        const during=!!(UI.edr.tb.pend[id]&&UI.edr.tb.pend[id].name); el.value='한별'; el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'한별'}));
        return {during,after:UI.edr.tb.pend[id]&&UI.edr.tb.pend[id].name,same:document.querySelector('.edr-sheet')===sheet&&document.activeElement===el}; },ids[2]);
      assert.deepEqual(ime,{during:false,after:'한별',same:true},'IME composing');
      /* paste a block copied from a spreadsheet: ages and numbers of two players */
      const pasted=await page.evaluate(id=>{ const el=document.querySelector(`[data-tc="${id}|age"]`); el.focus(); const ids=UI.edr.tb.ids, i=ids.indexOf(id), nx=a=>a>=30?a-1:a+1, a1=nx(G.players[ids[i]].age), a2=nx(G.players[ids[i+1]].age); const dt=new DataTransfer(); dt.setData('text/plain',`${a1}\t71\n${a2}\t72\n`);
        el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})); const P=UI.edr.tb.pend;
        return [P[ids[i]]?.age===String(a1),P[ids[i]]?.no,P[ids[i+1]]?.age===String(a2),P[ids[i+1]]?.no]; },ids[1]);
      assert.deepEqual(pasted,[true,'71',true,'72'],'paste block');
      /* invalid cell turns red with a reason in the change list */
      const bad=page.locator(`[data-tc="${ids[3]}|age"]`); await bad.fill('101');
      assert.ok(await bad.evaluate(el=>el.classList.contains('bad')&&/16~45/.test(el.title)),'invalid cell');
      await page.locator('#edt-diff li.bad',{hasText:'16~45'}).waitFor();
      await fit('table'); await shot('table');
      await page.locator('[data-a="edtApply"]').click();
      await page.locator('.edr-msg.bad').waitFor();
      assert.equal(await page.evaluate(()=>isEdited()),false,'nothing applied while a cell is invalid');
      await page.locator(`#edt-diff [data-a="edtUndo"][data-v="${ids[3]}|age"]`).click();
      assert.equal(await page.locator(`[data-tc="${ids[3]}|age"]`).inputValue(),await page.evaluate(id=>String(G.players[id].age),ids[3]),'undo restores the cell');
      /* number clash is decided by the bulk check; drop the pasted numbers, keep ages and names */
      for(const id of ids.slice(1,3))await page.evaluate(id=>{ edtUndo(UI.edr.tb.pend,id,'no'); },id);
      await page.evaluate(()=>edrRedraw());
      await page.locator('[data-a="edtApply"]').click();
      await page.locator('.edr-msg.good').waitFor();
      const after=await page.evaluate(ids=>({a:G.players[ids[0]].age,n:G.players[ids[2]].name,e:isEdited(),b:!!editedBlock()}),ids);
      assert.deepEqual(after,{a:33,n:'한별',e:true,b:true});
      /* wizard */
      await page.evaluate(()=>A.edrOpen('wiz'));
      await page.locator('.edr-steps').waitFor(); await fit('wizard1'); await shot('wizard1');
      await page.locator('[data-a="wzNext"][data-v="2"]').click();
      await page.locator('[data-a="wzStart"][data-v="cur"]').click();
      await fit('wizard2'); await shot('wizard2');
      await page.locator('[data-a="wzNext"][data-v="3"]').click();
      const wid=await page.evaluate(()=>UI.edr.tb.ids[0]);
      await page.locator(`[data-tc="${wid}|age"]`).fill('35');
      await fit('wizard3'); await shot('wizard3');
      await page.locator('[data-a="wzNext"][data-v="4"]').click();
      await page.locator('.edr-wz .exl-preview').waitFor(); await fit('wizard4'); await shot('wizard4');
      await page.locator('[data-a="wzApply"]').click();
      await page.locator('.edr-wz-done').waitFor();
      assert.equal(await page.evaluate(id=>G.players[id].age,wid),35);
      /* pencil on the player sheet -> table row */
      const pid=await page.evaluate(()=>{ A.edrClose(); const p=edtRows(G.user,'P')[2]; A.player(p.id); return p.id; });
      await page.locator('#sheet .edr-b:visible').first().click();
      await page.locator(`tr[data-row="${pid}"].edt-hit, article[data-row="${pid}"].edt-hit`).waitFor();
      assert.equal(await page.evaluate(()=>UI.edr.tb.g),'P');
      /* owner addition: injury and 소속 cells for another club, then the free-agent list */
      const inj=await page.evaluate(()=>{ A.edrClose(); const ai=G.teams.find(t=>t.id!==G.user).id, L=edtRows(ai,'B').filter(p=>!p.foreign); L[0].injOut=9; A.edrOpen('tbl:'+L[0].id); return {ai,a:L[0].id,b:L[1].id}; });
      await page.locator('[data-a="edtGrp"][data-v="body"]').click();
      await page.locator(`[data-tc="${inj.a}|injClear"]`).check();
      await page.locator(`[data-tc="${inj.b}|inj"]`).fill('20');
      await page.locator('[data-a="edtGrp"][data-v="basic"]').click();
      await page.locator(`[data-tc="${inj.b}|team"]`).selectOption('fa');
      await page.locator('[data-a="edtGrp"][data-v="body"]').click();
      await fit('table-injury'); await shot('table-injury');
      await page.locator('[data-a="edtApply"]').click(); await page.locator('.edr-msg.good').waitFor();
      assert.deepEqual(await page.evaluate(o=>[G.players[o.a].injOut,G.players[o.b].team,G.players[o.b].inj],inj),[0,null,.2]);
      /* owner 12-12: personality and traits groups */
      await page.locator('[data-a="edtGrp"][data-v="pers"]').click();
      const pp=await page.evaluate(()=>UI.edr.tb.ids[2]);
      await page.locator(`[data-tc="${pp}|pers.pro"]`).fill('25');
      assert.ok(await page.locator(`[data-tc="${pp}|pers.pro"]`).evaluate(el=>el.classList.contains('bad')),'personality range');
      await page.locator(`[data-tc="${pp}|pers.pro"]`).fill('18');
      assert.ok(await page.locator('.edt-tw .hi-i, .edt-gd').count()>0,'field hints');
      await fit('table-pers'); await shot('table-pers');
      await page.locator('[data-a="edtGrp"][data-v="sty"]').click(); await page.locator(`[data-tc="${pp}|sty"]`).waitFor(); await fit('table-sty'); await shot('table-sty');
      await page.locator('[data-a="edtGrp"][data-v="ct"]').click(); await fit('table-ct');
      await page.locator('[data-a="edtApply"]').click(); await page.locator('.edr-msg.good').waitFor();
      assert.equal(await page.evaluate(id=>G.players[id].pers.pro,pp),18);
      await page.locator('[data-a="edtGrp"][data-v="basic"]').click();
      await page.locator('[data-edr="tbt"]').selectOption('fa');
      await page.locator(`[data-row="${inj.b}"]`).waitFor(); await fit('table-fa');
      await page.evaluate(()=>A.edrOpen('home')); assert.ok(await page.locator('[data-edr="homeT"] option[value="fa"]').count()===1,'home club picker with 자유계약');
      /* Excel path: one scope select over club / league */
      await page.evaluate(()=>A.edrOpen('xl')); await page.getByRole('combobox',{name:'고칠 범위'}).waitFor(); await fit('excel'); await shot('excel');
      assert.deepEqual(errors,[]);
      console.log(`PASS roster-easy ${width}x${height}`);
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
