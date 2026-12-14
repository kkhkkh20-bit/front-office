// Exercise the real compression worker independently of debounce and IndexedDB.
// Compare every byte after decoding, including key order and same-length edits.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
    const result=await page.evaluate(async()=>{
      const rows=Array.from({length:160},(_,i)=>({id:i,t:'내야수',hist:[{y:2036,n:11}]}));
      const old=JSON.stringify(rows);
      const image='x'.repeat(270000);
      G={rows,clubs:JSON.parse(old),day:1,t:'확인',cimg:{photo:image}};
      const step=async (name,expected)=>{
        const snapshot=JSON.stringify(G), worker=packPartsWorker();
        if(!worker)throw Error('save worker unavailable');
        const {s,h,reused}=await worker;
        const text=new TextDecoder().decode(fflate.inflateSync(unz15(s)));
        const copy=JSON.stringify(svcOpen(JSON.parse(text)));
        if(copy!==snapshot||h!==svcHash(snapshot)||reused!==expected*old.length)
          throw Error(name+' / body '+(copy===snapshot)+' / fingerprint '+(h===svcHash(snapshot))+' / reused '+reused);
      };
      await step('cold',0);
      G.day++;
      await step('both unchanged',2);
      rows[7].hist[0].n=12;
      await step('one nested edit',1);
      G.cimg.photo=image.slice(1)+'y';
      await step('new photo',2);
      delete G.rows;
      await step('first key removed',0);
      G={clubs:G.clubs,day:33,rows:JSON.parse(old),t:'다른 저장'};
      await step('new game with same shape',1);
      G['\x01raw']=true;
      await step('switch to plain JSON',0);
      delete G['\x01raw'];
      await step('back to columns',0);
      // A bad nested key causes a packing failure. A future job must not
      // inherit invalid bytes, an unfinished stream or a stale photo token.
      G.rows[2]['\x01bad']=1;
      let rejected=false;
      try{ await packPartsWorker(); }catch(e){ rejected=true; }
      delete G.rows[2]['\x01bad'];
      await step('recover',1);
      const both=await Promise.all([step('concurrent 1',2),step('concurrent 2',2)]);
      return {rejected,pending:_zP.size,concurrent:both.length};
    });
    assert.deepEqual(result,{rejected:true,pending:0,concurrent:2});
    assert.deepEqual(errors,[]);
    console.log('PASS verified incremental save sections, in-place edits, order, photos, mode, rejection and concurrent streams');
  }finally{ await browser?.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
