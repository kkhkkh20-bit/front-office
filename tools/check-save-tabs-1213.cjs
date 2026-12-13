/* A second tab commits a new IndexedDB body while the first tab has the slot list open.
   A card must keep its own destination even when the old body is no longer cached. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const errors=[];
      await context.route('https://**/*',r=>r.abort());
      const tab=async()=>{
        const p=await context.newPage();
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(server.url);
        await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
        return p;
      };
      const first=await tab();
      await first.evaluate(async()=>{
        DEMO.on=false;
        withRng(1312,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;UI.menu=false;
        CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;
        localStorage.setItem(RP_CFG,'off');
        G.slotProbe='first';
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
        const other={...G,slotProbe:'other'};
        if(!await writeSlotConfirmed(2,packJ(JSON.stringify(other)),slotInfoOf(other),0))throw Error(SAVE_ERR);
        A.toTitle();UI.sstep='slots';render();
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR);
      });
      const card=first.getByRole('button',{name:'슬롯 1 이어하기',exact:true});
      await card.waitFor();
      const second=await tab();
      await second.evaluate(async()=>{
        const old=await sbCommitted(1), g=unpack(old.body);
        g.slotProbe='newer';g.day++;
        if(!await writeSlotConfirmed(1,packJ(JSON.stringify(g)),slotInfoOf(g),old.info.rev,{forceIDB:true,body:old.body}))throw Error(SAVE_ERR);
      });
      await first.waitForFunction(()=>meta().slots[1]?.idb&&!slotHas(1)&&slotHas(2));
      await first.bringToFront();
      assert.equal(await first.evaluate(()=>svFp(prepG())===_svJ&&!SAVE_CONFL),true,'unchanged source');
      // A failed read must leave the old game and the selected destination intact.
      const failed=await first.evaluate(async()=>{
        const w=SaveStore.web;
        try{
          SaveStore.use({...w,big:{...w.big,read:async()=>{throw Error('temporary read error');}}});
          A.tsGo('main');
          const target=document.querySelector('[data-a=tsCont]')?.dataset.v;
          const ok=await A.tsCont();
          return [target,ok,curSlot(),G.slotProbe,UI.title,meta().active,UI.slotMsg];
        }finally{SaveStore.use(w);}
      });
      assert.deepEqual(failed.slice(0,6),['1',false,1,'first',true,1]);
      assert.match(failed[6],/슬롯 1의 최신 저장을 읽지 못해/);
      await first.evaluate(()=>{UI.slotMsg='';A.tsGo('slots');});
      await card.click();
      await first.waitForFunction(()=>!UI.title||UI.slotMsg);
      const state=await first.evaluate(()=>[curSlot(),G.slotProbe,meta().active,UI.slotMsg||'',UI.confLoad?.key]);
      assert.deepEqual(state.slice(0,3),[1,'newer',1],JSON.stringify(state));
      assert.equal(await first.evaluate(()=>unpack(sbGet(2)).slotProbe),'other');
      assert.deepEqual(errors,[]);
      console.log(width+'×'+height+' PASS latest selected save across tabs');
      await context.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
