const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const p=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      p.setDefaultTimeout(8500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('https://**/*',r=>r.abort());
      await p.goto(server.url);
      await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      await p.evaluate(async()=>{
        DEMO.on=false;withRng(1213,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};UI.title=false;UI.menu=false;UI.patchClosed=true;
        CUR_SLOT=1;SLOT_REV=0;SLOT_NEW=true;localStorage.setItem(RP_CFG,'off');
        if(!await saveCurrentConfirmed())throw Error('initial save');
        G.safetyProbe='checkpoint';saveNow();await sbSettle(1);
        if(!await rpPut(1,sbGet(1),G,'테스트'))throw Error('initial checkpoint');
        const rows=rpList();delete rows[0].y; rows[0].date='잘못된 날짜';rpSetList(rows);
        window.safetyStart=G.day;
        G.day++;G.safetyProbe='continued';saveNow();await sbSettle(1);
        A.toTitle();UI.sstep='slots';render();
      });
      const fit=async(label)=>{
        const box=await p.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight}));
        assert(box.w<=width+1,label+' width '+JSON.stringify(box));
        if(width===1366)assert(box.h<=height+1,label+' height '+JSON.stringify(box));
        if(process.env.SAVE_SAFETY_CAPTURE)await p.screenshot({path:path.join(process.env.SAVE_SAFETY_CAPTURE,label+'-'+width+'.png')});
      };
      const row=p.locator('.save-slot').filter({has:p.getByRole('button',{name:'슬롯 1 이어하기',exact:true})});
      assert.equal(await row.locator('.slot-act>.btn').innerText(),'이어하기');
      await p.waitForFunction(()=>rpList()[0]?.y===G.year&&rpList()[0].date===dstr(window.safetyStart));
      await fit('slots');
      await row.locator('b').first().click();
      await p.waitForFunction(()=>!UI.title&&G.safetyProbe==='continued'&&UI.newSlot==null).catch(async e=>{ console.error(await p.evaluate(()=>({title:UI.title,step:UI.sstep,msg:UI.slotMsg,probe:G?.safetyProbe,click:UI._clk})),errors);throw e; });
      await p.evaluate(()=>{A.toTitle();UI.sstep='slots';render();});
      const menu=row.locator('summary');
      await menu.click();
      await row.getByRole('button',{name:'덮어쓰고 새 게임'}).click();
      const dialog=p.locator('#cfm [role=dialog]');
      const info=await p.evaluate(()=>meta().slots[1]);
      const review=await dialog.innerText();
      for(const text of [info.name,info.date,info.y+'시즌'])assert(review.includes(text),review);
      await fit('overwrite-confirm');
      await dialog.getByRole('button',{name:'취소'}).click();
      assert(await p.evaluate(()=>UI.sstep==='slots'&&slotHas(1)));
      if(!await menu.evaluate(el=>el.parentElement.open))await menu.click();
      await row.getByRole('button',{name:'덮어쓰고 새 게임'}).click();
      await dialog.getByRole('button',{name:'덮어쓰고 새 게임'}).click();
      assert(await p.evaluate(()=>UI.sstep==='mode'&&slotHas(1)));
      await p.evaluate(()=>{UI.sstep='slots';render();});
      await p.getByRole('button',{name:'슬롯 1 이어하기',exact:true}).click();
      await p.waitForFunction(()=>!UI.title&&G.safetyProbe==='continued'&&UI.newSlot==null).catch(async e=>{ console.error(await p.evaluate(()=>({title:UI.title,step:UI.sstep,msg:UI.slotMsg,probe:G?.safetyProbe,click:UI._clk})),errors);throw e; });
      await p.evaluate(()=>{A.toTitle();UI.sstep='slots';render();});
      await p.getByRole('button',{name:'지금 슬롯 되돌리기'}).click();
      assert((await dialog.innerText()).includes('현재 진행은 복원 지점으로 따로 저장됩니다.'));
      await p.evaluate(()=>{window.rpPut0=RpDB.put;RpDB.put=()=>Promise.reject(new DOMException('full','QuotaExceededError'));});
      await dialog.getByRole('button',{name:'복원하기'}).click();
      await p.getByText(/현재 진행을 복원 지점으로 저장하지 못해 복원하지 않았습니다/).waitFor();
      assert(await p.evaluate(()=>G.safetyProbe==='continued'&&unpack(sbGet(1)).safetyProbe==='continued'));
      await p.evaluate(()=>{RpDB.put=window.rpPut0;});
      await p.getByRole('button',{name:'지금 슬롯 되돌리기'}).click();
      await dialog.getByRole('button',{name:'복원하기'}).click();
      await p.waitForFunction(()=>!UI.title&&G.safetyProbe==='checkpoint');
      const kept=await p.evaluate(async()=>{const x=rpList().find(x=>x.why==='복원 전');const g=unpack(await RpDB.read(x.k));return [x.day,g.day,g.safetyProbe];});
      assert(kept[0]===kept[1]&&kept[2]==='continued');
      const failure=await p.evaluate(async()=>{
        const w=SaveStore.web;window.originalRev=SLOT_REV;
        SaveStore.use({...w,set:(k,v)=>{if(k===slotKey(1))throw new DOMException('full','QuotaExceededError');w.set(k,v);},big:{...w.big,ok:()=>false}});
        G.safetyProbe='quota';const ok=await saveStoreAsync();
        return !ok&&SLOT_REV===window.originalRev&&unpack(sbGet(1)).safetyProbe==='checkpoint';
      });
      assert(failure);
      const banner=p.locator('#save-status [role=alert]');
      assert((await banner.innerText()).includes('저장 공간이 가득'));
      const toastIcon=()=>p.locator('#toast').evaluate(el=>getComputedStyle(el,'::before').content);
      assert.equal(await toastIcon(),'"!"','save failure cannot use the green confirmation icon');
      await fit('save-error');
      // A recovery download must include the unsaved game, even when both local stores are unavailable.
      const [file]=await Promise.all([p.waitForEvent('download',{timeout:30000}),banner.getByRole('button',{name:'파일로 내보내기',exact:true}).click()]);
      assert.match(file.suggestedFilename(),/^danjang-.*[.]txt$/);
      const code=await fs.readFile(await file.path(),'utf8');
      const backup=await p.evaluate(code=>{
        const g=JSON.parse(LZString.decompressFromBase64(code));
        return [g.safetyProbe,saveCheck(g)||null,g.day===G.day,unpack(sbGet(1)).safetyProbe,SLOT_REV===window.originalRev,!!SAVE_ERR];
      },code);
      assert.deepEqual(backup,['quota',null,true,'checkpoint',true,true]);
      await file.delete();
      await banner.getByRole('button',{name:'오래된 복원 지점 정리'}).click();
      const count=await p.evaluate(()=>rpList().length);
      await dialog.getByRole('button',{name:'복원 지점 지우기'}).click();
      await p.waitForFunction(n=>rpList().length===n-1,count);
      await p.evaluate(()=>SaveStore.use(SaveStore.web));
      await banner.getByRole('button',{name:'다시 저장'}).click();
      await p.waitForFunction(()=>!SAVE_ERR&&unpack(sbGet(1))?.safetyProbe==='quota');
      await p.waitForFunction(()=>document.getElementById('toast')?.textContent.includes('진행 상황을 저장했습니다.'));
      assert.equal(await toastIcon(),'"✓"','success clears error styling');
      const asynchronous=await p.evaluate(async()=>{
        const w=SaveStore.web;
        SaveStore.use({...w,set:(k,v)=>{if(k===slotKey(1))throw new DOMException('denied','SecurityError');w.set(k,v);},
          big:{...w.big,put:()=>Promise.reject(new DOMException('disk','UnknownError'))}});
        G.safetyProbe='write-fail';await saveStoreAsync();await sbSettle(1);
        const preserved=unpack(sbGet(1))?.safetyProbe==='quota';SaveStore.use(w);return preserved;
      });
      assert(asynchronous);
      assert((await banner.innerText()).includes('IndexedDB'));
      const events=await p.evaluate(()=>{
        G.safetyProbe='hidden'; save();
        Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;
        const hidden=unpack(sbGet(1))?.safetyProbe;
        G.safetyProbe='pagehide'; save();window.dispatchEvent(new Event('pagehide'));
        return [hidden,unpack(sbGet(1))?.safetyProbe];
      });
      assert.deepEqual(events,['hidden','pagehide']);
      await p.evaluate(()=>{A.toTitle();UI.sstep='slots';render();});
      await p.getByRole('button',{name:'빈 슬롯에 복원'}).first().click();
      await dialog.getByRole('button',{name:'복원하기'}).click();
      await p.waitForFunction(()=>!UI.title&&curSlot()===2);
      assert(await p.evaluate(()=>unpack(sbGet(1))?.safetyProbe==='pagehide'&&slotHas(2)));
      assert.deepEqual(errors,[]);
      console.log(width+'×'+height+' PASS');
      await p.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
