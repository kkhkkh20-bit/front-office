/* Pause a real IndexedDB write while a second tab performs boot recovery.
   A running tab must finish. Closing it must still recover the exact predecessor. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const ctx=await browser.newContext({viewport:{width:1366,height:768}});
    await ctx.route('https://**/*',r=>r.abort());
    const errors=[];
    const tab=async()=>{
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      return page;
    };
    const writer=await tab();
    await writer.evaluate(async()=>{
      DEMO.on=false;
      withRng(6021,()=>{buildWorld({lite:true});claimTeam(6);});
      G.tut={done:true,step:99}; G.qcProbe='before';localStorage.setItem(RP_CFG,'off');
      if(!await writeSlotConfirmed(1,packJ(JSON.stringify(G)),slotInfoOf(G),0,{forceIDB:true,activate:true}))throw Error(SAVE_ERR);
      G=null;CUR_SLOT=null;
    });
    const reader=await tab();
    const next=async name=>{
      await writer.evaluate(async name=>{
        const w=SaveStore.web, prev=await sbCommitted(1), g=unpack(prev.body);
        g.qcProbe=name;g.day++;
        window.__release=null;
        SaveStore.use({...w,big:{...w.big,put:async(k,v)=>{
          if(!String(k).endsWith(':commit'))await new Promise(resolve=>{window.__release=resolve;});
          return w.big.put(k,v);
        }}});
        window.__saving=writeSlotConfirmed(1,packJ(JSON.stringify(g)),slotInfoOf(g),prev.info.rev,{forceIDB:true,body:prev.body});
      },name);
      await writer.waitForFunction(()=>!!window.__release&&!!meta().slots[1]?.pending);
    };
    await next('committed');
    await reader.evaluate(()=>{
      window.__refreshing=sbRefresh([1]);
    });
    // Make sure the racing recovery has had time to read the previous body.
    await reader.waitForTimeout(180);
    const inFlight=await reader.evaluate(async()=>[!!meta().slots[1]?.pending,(await sbCommitted(1))==null]);
    const wrote=await writer.evaluate(async()=>{window.__release();const ok=await window.__saving;SaveStore.use(SaveStore.web);return ok;});
    const after=await reader.evaluate(async()=>{
      await window.__refreshing;
      const z=await sbCommitted(1);return [unpack(z?.body)?.qcProbe,!!meta().slots[1]?.pending];
    });
    assert.deepEqual([inFlight,wrote,after],[[true,true],true,['committed',false]],'recovery interrupted an active save');
    console.log('PASS boot recovery cannot cancel another tab’s active write');
    // A slow background writer can outlive the boot wait. Timing out should defer this
    // one slot without treating the writer as crashed or exposing its uncommitted body.
    await next('slow');
    const pending=await reader.evaluate(async()=>{
      const ok=await sbRefresh([1]);
      return [ok,!!meta().slots[1]?.pending,(await sbCommitted(1))==null];
    });
    assert.deepEqual(pending,[false,true,true],'bounded wait must leave the live write alone');
    assert.equal(await writer.evaluate(async()=>{window.__release();const ok=await window.__saving;SaveStore.use(SaveStore.web);return ok;}),true);
    assert.equal(await reader.evaluate(async()=>{await sbRefresh([1]);return unpack((await sbCommitted(1)).body).qcProbe;}),'slow');
    console.log('PASS timeout defers recovery while the writer is still alive');
    const rev=await reader.evaluate(()=>meta().slots[1].rev);
    await next('interrupted');
    await writer.close();
    const recovered=await reader.evaluate(async()=>{
      await sbRefresh([1]);
      const z=await sbCommitted(1);return [unpack(z?.body)?.qcProbe,!!meta().slots[1]?.pending,z?.info.rev];
    });
    assert.deepEqual(recovered,['slow',false,rev],'closed writer lost its predecessor');
    await reader.reload();
    await reader.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    assert.deepEqual(await reader.evaluate(()=>[curSlot(),G?.qcProbe,meta().slots[1].rev ]),[1,'slow',rev]);
    assert.deepEqual(errors,[]);
    console.log('PASS a closed tab releases the writer lock and recovery keeps the previous committed slot');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
