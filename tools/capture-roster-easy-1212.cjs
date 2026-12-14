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
      const bad=page.locator(`[data-tc="${ids[3]}|age"]`); await bad.fill('101'); if(await page.evaluate(id=>UI.edr.tb.pend[id]?.age,ids[3])!=='101')await bad.fill('101'); /* a sheet re-render can race Playwright's fill */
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
      /* Profile pencil → table row now goes through the contextual window and Tools. */
      const pid=await page.evaluate(()=>{ A.edrClose(); const p=edtRows(G.user,'P')[2]; A.player(p.id); return p.id; });
      await page.locator('#sheet .edr-b:visible').first().click();
      await page.click('#edr-pp .pp-more');
      await page.click(`#edr-menu [data-a="edrMenuPick"][data-v="tbl:${pid}"]`);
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
      /* owner 12-12: 숨은 값 보기 (confirm, edited flag), player-sheet card with in-place edit, presets and undo */
      await page.locator('[data-a="edrRevAsk"]').click();
      await page.locator('.edr-rev.ask').waitFor(); await fit('home-reveal'); await shot('home-reveal');
      await page.locator('[data-a="edrRevOn"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
      await page.locator('[data-a="edrRevOn"]').click();
      if(!await page.evaluate(()=>edrRevealOn()))console.log('DEBUG', await page.evaluate(()=>({ask:UI.edr.revAsk,adv:UI.advRun,top:(()=>{ const b=document.querySelector('[data-a="edrRevOn"]').getBoundingClientRect(); const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2); return e&&(e.className+'|'+e.textContent.slice(0,20)); })()})));
      assert.equal(await page.evaluate(()=>edrRevealOn()&&isEdited()),true,'reveal on + edited '+JSON.stringify(await page.evaluate(()=>({c:G.cfg.reveal,e:isEdited(),w:edrWhy(),t:document.getElementById('toast')?.textContent}))));
      const hp=await page.evaluate(()=>{ A.edrClose(); const ai=G.teams.find(t=>t.id!==G.user).id, p=edtRows(ai,'B').find(x=>!x.foreign&&x.age<30); A.player(p.id); return p.id; });
      await page.locator('#sheet .edr-hid').waitFor();
      await page.locator(`#sheet [data-a="edrPPAt"][data-v="${hp}|pers|pers.pro"]`).click();
      await page.locator('#edr-pp .edr-pp').waitFor();
      const hv=page.locator(`#edr-pp [data-tc="${hp}|pers.pro"]`); await hv.fill('30');
      assert.ok(await hv.evaluate(el=>el.classList.contains('bad')),'hidden value range check');
      const hv17=await page.evaluate(id=>edrPersOf(G.players[id]).pro===17?'18':'17',hp); await hv.fill(hv17); await page.locator('#edr-pp [data-a="ppApply"]').click();
      await page.locator('#edr-pp .edr-pp').waitFor({state:'detached'});
      assert.equal(await page.evaluate(id=>G.players[id].pers.pro,hp),+hv17,'hidden value edit through the popup');
      await page.locator(`#sheet [data-a="edrPresetA"][data-v="${hp}|vet"]`).click();
      assert.ok(await page.evaluate(id=>G.players[id].age>=34,hp),'veteran preset');
      await page.locator('#sheet .edr-hid').scrollIntoViewIfNeeded(); { const f=await page.evaluate(()=>{ const d=document.documentElement, sh=document.querySelector('#sheet .sheet').getBoundingClientRect(); return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight,r:sh.right}; }); assert.ok(f.w<=f.cw+1&&f.r<=width+1&&(phone||f.h<=f.ch+1),'player sheet overflow '+JSON.stringify(f)); } await shot('player-hidden');
      await page.locator('#sheet [data-a="edrUndoA"]').click();
      assert.ok(await page.evaluate(id=>G.players[id].age<34,hp),'undo preset');
      /* club money for another club */
      const cm=await page.evaluate(()=>{ A.closeSheet&&A.closeSheet(); const ai=G.teams.find(t=>t.id!==G.user).id; A.edrOpen('team'); UI.edr.tid=ai; edrRedraw(); return ai; });
      await page.locator('[data-edr="sponX"]').fill('140'); await page.locator('[data-a="edrApply"]').click(); await page.locator('.edr-msg.good').waitFor();
      assert.equal(await page.evaluate(ai=>G.teams[ai].sponX,cm),140,'club sponsor rate');
      await page.locator('[data-edr="sponX"]').scrollIntoViewIfNeeded(); await fit('club-money'); await shot('club-money');
      await page.evaluate(()=>{ edrRevealSet(false); });
      /* Excel path: one scope select over club / league */
      await page.evaluate(()=>A.edrOpen('xl')); await page.getByRole('combobox',{name:'고칠 범위'}).waitFor(); await fit('excel'); await shot('excel');
      /* owner 12-12 FM-style: pencil menu under the top-bar pencil -> player popup over the dimmed player sheet */
      const mp=await page.evaluate(()=>{ closeSheets(); const p=edtRows(G.user,'B').find(x=>!x.foreign); A.player(p.id); return p.id; });
      await page.locator('#sheet .sheet').first().waitFor();
      if(phone)await page.evaluate(()=>A.edrLock()); else await page.locator('.fmtop .edr-lock').click();
      await page.locator('#edr-menu .edr-dd-i').first().waitFor();
      if(!phone){ const pos=await page.evaluate(()=>{ const a=document.querySelector('.fmtop .edr-lock').getBoundingClientRect(), m=document.getElementById('edr-menu').getBoundingClientRect(); return {top:m.top-a.bottom,right:Math.abs(m.right-a.right)}; }); assert.ok(pos.top>=0&&pos.top<=8&&pos.right<=2,'menu drops under the pencil '+JSON.stringify(pos)); }
      await shot('pencil-menu');
      await page.locator('#edr-menu .edr-dd-i').first().click();
      await page.locator('#edr-pp .edr-pp').waitFor();
      assert.ok(await page.locator('#sheet .sheet').count()>0,'player sheet stays behind the popup');
      await page.locator('#edr-pp [data-a="ppTab"][data-v="pers"]').click();
      const pr=page.locator(`#edr-pp [data-tc="${mp}|pers.pro"]`); await pr.fill('25');
      assert.ok(await pr.evaluate(el=>el.classList.contains('bad')),'popup range check');
      const pv=await page.evaluate(id=>edrPersOf(G.players[id]).pro===16?'15':'16',mp); await pr.fill(pv); assert.ok(await page.locator('#edr-pp .pp-row.chg').count()>0,'changed row highlighted');
      await page.locator('#edr-pp [data-a="ppTab"][data-v="abil"]').click();
      const o0=await page.locator('#pp-ovr').textContent(); const con=page.locator(`#edr-pp [data-tc="${mp}|r.con"]`);
      await con.fill(String(await page.evaluate(()=>dv(80)))); assert.notEqual(await page.locator('#pp-ovr').textContent(),o0,'live overall');
      { const f=await page.evaluate(()=>{ const d=document.documentElement, m=document.querySelector('#edr-pp .edr-pp').getBoundingClientRect(); return {w:d.scrollWidth,cw:d.clientWidth,l:m.left,r:m.right,b:m.bottom,h:innerHeight}; }); assert.ok(f.w<=f.cw+1&&f.l>=-1&&f.r<=width+1&&f.b<=f.h+1,'popup fits '+JSON.stringify(f)); }
      await shot('player-popup');
      await page.locator('#edr-pp [data-a="ppTab"][data-v="ct"]').click(); await shot('player-popup-ct');
      await page.locator('#edr-pp [data-a="ppApply"]').click(); await page.locator('#edr-pp .edr-pp').waitFor({state:'detached'});
      assert.equal(await page.evaluate(id=>G.players[id].pers.pro,mp),+pv,'popup apply');
      /* club popup from the menu (any club) */
      await page.evaluate(()=>{ closeSheets(); A.edrMenuGo('team'); UI.edr.tid=G.teams.find(t=>t.id!==G.user).id; renderSheet(); });
      await page.locator('[data-edr="tpop"]').waitFor(); await fit('club-popup'); await shot('club-popup');
      /* cafe 12-12: parent company + retired number in the club popup */
      await page.evaluate(()=>document.querySelector('[data-edr="pName"]').scrollIntoView({block:'center'})); await shot('club-parent');
      { const rn=await page.evaluate(()=>{ const tid=UI.edr.tid, u=teamNos(tid); return [...Array(99).keys()].find(n=>n>0&&!u.has(n)); });
        await page.locator('[data-rn="no"]').fill(String(rn)); await page.locator('[data-rn="name"]').fill('홍길동'); await page.locator('[data-a="edrRnAdd"]').click();
        await page.waitForFunction(n=>playerReservedNos(UI.edr.tid).some(r=>r.no===n),rn,{timeout:5000}).catch(async e=>{ console.log('RN DEBUG',await page.evaluate(()=>JSON.stringify({msg:UI.edr.msg,v:UI.edr.v,tid:UI.edr.tid,inSheet:!!document.querySelector('#sheet [data-rn="no"]'),val:(document.querySelector('[data-rn="no"]')||{}).value}))); throw e; }); await page.waitForTimeout(300); await page.evaluate(()=>{ const e=document.querySelector('.edr-rn'); if(e)e.scrollIntoView({block:'center'}); }); await shot('club-retno'); }
      /* 구종 tab on a pitcher */
      { const pid=await page.evaluate(()=>{ closeSheets(); const p=edtRows(G.user,'P').find(x=>!x.foreign)||Object.values(G.players).find(x=>x.team===G.user&&x.isP); A.player(p.id); A.edrPP(p.id); return p.id; });
        await page.locator('#edr-pp .edr-pp').waitFor(); await page.locator('#edr-pp [data-a="ppTab"][data-v="pit"]').click();
        const add=page.locator('#edr-pp [data-ars="add"]'); const k=await add.evaluate(el=>el.options[0].value); await add.selectOption(k); await page.locator('#edr-pp [data-a="ppArsAdd"]').click();
        await page.locator('#edr-pp [data-ars="fbU"]').fill('45'); await shot('player-popup-pit');
        { const f=await page.evaluate(()=>{ const d=document.documentElement; return {w:d.scrollWidth,cw:d.clientWidth}; }); assert.ok(f.w<=f.cw+1,'pit tab no horizontal overflow'); }
        await page.locator('#edr-pp [data-a="ppApply"]').click(); await page.locator('#edr-pp .edr-pp').waitFor({state:'detached'});
        const r=await page.evaluate(([id,k])=>{ const p=G.players[id]; return {has:(p.ars||[]).some(x=>x.k===k),sum:p.fbU+(p.ars||[]).reduce((a,x)=>a+x.u,0)}; },[pid,k]); assert.ok(r.has&&r.sum===100,'pitch added and shares normalized '+JSON.stringify(r)); }
      assert.deepEqual(errors,[]);
      console.log(`PASS roster-easy ${width}x${height}`);
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
