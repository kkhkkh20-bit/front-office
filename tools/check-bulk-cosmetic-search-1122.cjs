/* Owner removed the last bulk-name search; scope filters, drafts and CSV export remain usable. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.BULK_SEARCH_OUT||path.join(root,'artifacts/bulk-cosmetic-search-1122');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(name,pass,data){checks.push({name,pass:!!pass,data});console.log((pass?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));}
(async()=>{const server=await startHtmlServer(path.join(root,'index.html'));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const width of [1366,390]){const ctx=await browser.newContext({viewport:{width,height:width===390?844:900}}),p=await ctx.newPage();await p.route('https://**/*',r=>r.abort());await p.goto(server.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
  await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('roster');A.cosmOpen();});
  check(width+' bulk search control is absent',await p.locator('[data-cosm="q"]').count()===0);
  const stale=await p.evaluate(()=>{const before=cosmList(UI.cosm.sc,'').map(x=>x.id);UI.cosm.q='__OLD_SEARCH_NO_MATCH__';renderSheet();const after=cosmList(UI.cosm.sc,UI.cosm.q).map(x=>x.id),rows=document.querySelectorAll('.cosm-nm').length;UI.cosm.q='';renderSheet();return {before,after,rows,limit:COSM_PG};});
  check(width+' stale removed query does not hide players',JSON.stringify(stale.before)===JSON.stringify(stale.after)&&stale.rows===Math.min(stale.before.length,stale.limit),{before:stale.before.length,after:stale.after.length,rows:stale.rows});
  const target=await p.locator('.cosm-nm').first().getAttribute('data-id'),selector='.cosm-nm[data-id="'+target+'"]',original=await p.evaluate(id=>G.players[id].name,target);await p.fill(selector,'일괄초안검증');await p.locator('[data-a="cosmIo"]').click();
  check(width+' CSV panel opens on the first click after editing',await p.locator('.cosm-io').isVisible());
  check(width+' edit remains a draft',await p.evaluate(({id,name})=>UI.cosm.d[id]==='일괄초안검증'&&G.players[id].name===name,{id:target,name:original}));
  await p.focus(selector);await p.evaluate(()=>renderSheet());check(width+' name input focus survives redraw',await p.evaluate(id=>document.activeElement?.dataset.id===id,target));
  const scope='t:'+await p.evaluate(()=>G.user);await p.selectOption('select[data-cosm="sc"]','fa');const filtered=await p.evaluate(()=>({ids:cosmList(UI.cosm.sc,UI.cosm.q).map(x=>x.id),expected:Object.values(G.players).filter(x=>!x.persona&&x.team==null&&!x.prospect).map(x=>x.id)}));
  check(width+' remaining scope filter selects actual free players',JSON.stringify(filtered.ids.slice().sort((a,b)=>a-b))===JSON.stringify(filtered.expected.slice().sort((a,b)=>a-b)));
  await p.selectOption('select[data-cosm="sc"]',scope);check(width+' scope roundtrip preserves unsaved name',await p.inputValue(selector)==='일괄초안검증'&&await p.evaluate(({id,name})=>G.players[id].name===name,{id:target,name:original}));
  await p.focus('select[data-cosm="sc"]');await p.evaluate(()=>renderSheet());check(width+' scope focus survives redraw',await p.evaluate(()=>document.activeElement?.dataset.cosm==='sc'));
  await p.locator('[data-a="cosmExp"][data-v="text"]').click();const csv=await p.inputValue('.cosm-txt'),count=await p.evaluate(()=>cosmList(UI.cosm.sc,UI.cosm.q).length);check(width+' scoped CSV export still contains the full scope',csv.trim().split('\n').length===count+1,{rows:csv.trim().split('\n').length,expected:count+1});
  check(width+' no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:path.join(out,'bulk-no-search-'+width+'.png')});await ctx.close();
 }
}finally{await browser?.close();await server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));}assert.ok(checks.every(x=>x.pass));console.log('Bulk cosmetic search checks passed: '+checks.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
