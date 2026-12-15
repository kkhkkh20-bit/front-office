/* Drive the real title and roster library. All data and uploads stay local. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./site-server.cjs');
const root=path.resolve(__dirname,'../..'), shots=process.env.SHOT;
module.exports=async function runRosterBrowser(test){
  const server=await startSiteServer(process.env.ROSTER_SITE||root);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const context=await browser.newContext({viewport:{width:1366,height:768},hasTouch:true,acceptDownloads:true});
  if(process.env.ROSTER_OFFLINE)await context.route(/^https?:/,r=>r.request().url()===server.url?r.continue():r.abort());
  const page=await context.newPage(), errors=[],posts=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',d=>d.accept());
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/api/**',r=>{ if(r.request().method()==='POST'&&/\/rosters/.test(r.request().url()))posts.push(r.request().url()); return r.abort(); });
  const act=(a,v)=>page.locator('[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]')).first();
  const click=async(a,v)=>{
    const el=act(a,v);
    /* The shell ignores a different action in the same spot for 400 ms after a redraw. */
    const ms=await el.evaluate(b=>{const r=b.getBoundingClientRect(),last=UI._clk;
      return last&&Math.hypot(r.x+r.width/2-last.x,r.y+r.height/2-last.y)<35?last.t+420-performance.now():0;
    });
    if(ms>0)await page.waitForTimeout(ms);
    await el.click();
  };
  const wait=async fn=>page.waitForFunction(fn,null,{timeout:300000});
  const loadTitle=async reload=>{
    // The split site serves a light title first. Both visits must open the actual game.
    if(process.env.ROSTER_SITE)return require('./open-site-game.cjs').openSiteGame(page,server.url);
    if(reload)await page.reload();else await page.goto(server.url);
    await wait(()=>performance.getEntriesByName('fronttime-menu-ready').length);
  };
  const fit=async label=>{
    for(const [width,height] of [[1366,768],[390,844],[320,720]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(180);
      const b=await page.evaluate(()=>{const d=document.documentElement;return [d.clientWidth,d.scrollWidth,d.clientHeight,d.scrollHeight];});
      assert.ok(b[1]<=b[0]+1,label+' at '+width+' horizontal overflow '+b);
      if(width>1000)assert.ok(b[3]<=b[2]+1,label+' desktop page scroll '+b);
      if(shots){ fs.mkdirSync(shots,{recursive:true}); await page.screenshot({path:path.join(shots,label+'-'+width+'.png')}); }
    }
    await page.setViewportSize({width:1366,height:768});
  };
  const download=async action=>{
    const [d]=await Promise.all([page.waitForEvent('download'),action()]);
    return {name:d.suggestedFilename(),mimeType:'application/zip',buffer:fs.readFileSync(await d.path())};
  };
  const q=s=>page.locator(s).first();
  const option=(key,v)=>q('[data-rsa-opt="'+key+'"]').selectOption(v);
  const set=(key,v)=>q('[data-rsa-field="'+key+'"]').fill(v);
  const contents=()=>q('[data-rsa-copy]').inputValue();
  const file=async(name,body)=>{
    await q('[data-rsx-file]').setInputFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(body)});
    await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
    assert.equal(await page.evaluate(()=>UI.rse.tool.error),'');
  };
  const plan=async()=>{
    await click('rsePlan');
    await wait(()=>UI.rse.tool.step===2||UI.rse.tool.error);
    return page.evaluate(()=>{const t=UI.rse.tool,p=t.plan; return p?[p.errors,p.add,p.edit,p.records,p.removed]:[t.error];});
  };
  try{
    await loadTitle(false);
    await page.evaluate(()=>{DEMO.on=false; A.tsGo('mode');});
    assert.equal(await page.locator('[data-a=hubOpenLink]').count(),0);
    await click('rsOpen'); await wait(()=>UI.rs?.tab==='hub'); await click('rsTab','make'); await wait(()=>RS_WORLDS[RS_Y0]?.j);
    await fit('library');
    const output=await test({server,context,page,act,click,wait,loadTitle,fit,download,q,option,set,contents,file,plan});
    assert.deepEqual(posts,[]); assert.deepEqual(errors,[]);
    return output;
  }catch(err){
    console.error('browser status',await page.evaluate(()=>[UI.sstep,UI.rse?.msg,UI.rse?.tool?.error,UI.rs?.msg,UI.rs?.shareMsg,UI.edr?.msg,UI.edr?.localRoster?.msg]).catch(()=>null),errors);
    if(shots)await page.screenshot({path:path.join(shots,'failure.png')}).catch(()=>{});
    throw err;
  }finally{ await browser.close(); await server.close(); }
};
