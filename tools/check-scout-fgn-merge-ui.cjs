const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=path.join(root,'docs/claude/scout-lock-fgn-1212-ui');fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(path.join(root,'index.html'));let browser;const rows=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  for(const width of [1366,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:768},isMobile:width===390,hasTouch:width===390}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
   await page.evaluate(()=>{FO_RNG=seededRand('scout-fgn-merge-ui');DEMO.on=false;newGame(6);fdStart();fdAdvance(false);while(G.fd&&!G.fd.done)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=dnum(G.year,1,2);G.last=null;G.stops=[];const s=G.scouts[0];s.role='intl';s.region='us';delete s.nat;delete s.moveD;s.since=G.day-100;G.scouts=[s];assignScout(s.id,'intl','jp');UI.scSel=s.id;G.ovsInq={k:ovqKey(),n:{[G.user]:1},L:[]};});
   const shot=async(name)=>{await page.waitForTimeout(180);const dim=await page.evaluate(()=>{const d=document.documentElement;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight];});assert(dim[0]<=dim[1]+1,name+' horizontal overflow');if(width===1366)assert(dim[2]<=dim[3]+1,name+' page scroll');await page.screenshot({path:path.join(out,name+'-'+width+'.png')});rows.push({name,width,dimensions:dim});};
   await page.evaluate(()=>A.go('transfer:foreign'));assert.match(await page.locator('.fgc').innerText(),/남은 해외 문의 2\/3/);await shot('remaining-two');
   const lock=await page.evaluate(()=>{const s=G.scouts[0],before=JSON.stringify(G.ovsInq),m=s.moveD;const why=assignScout(s.id,'intl','us');return !!why&&s.moveD===m&&JSON.stringify(G.ovsInq)===before;});assert(lock,'reassignment must remain locked and preserve inquiry count');
   await page.evaluate(()=>{G.ovsInq.n[G.user]=3;render();});assert.match(await page.locator('.fgc').innerText(),/남은 해외 문의 0\/3/);await shot('remaining-zero');
   await page.evaluate(()=>{UI.it={...(UI.it||{}),ovlv:'top'};A.go('league:ovs');});await page.waitForTimeout(180);for(let i=0;i<12&&!(await page.locator('.ovq-left:visible').count());i++){const next=page.locator('.twpg button[aria-label="다음 열"]:enabled:visible').first();if(!await next.count())break;await next.click();await page.waitForTimeout(80);}const inquiry=await page.evaluate(()=>{const e=[...document.querySelectorAll('.ovq-left')].find(e=>e.offsetWidth&&e.offsetHeight);if(!e)return null;return {text:e.textContent,disabled:e.previousElementSibling.disabled};});assert(inquiry,'inquiry row visible');assert.match(inquiry.text,/남은 문의 0\/3/);assert(inquiry.disabled,'exhausted inquiry button disabled');await page.locator('.ovq-left:visible').first().evaluate(e=>e.scrollIntoView({block:'center',inline:'end'}));await shot('inquiry-disabled');
   await page.evaluate(phone=>{A.go('staff:scouts');A.itab('scoutpg:'+(phone?'board':'team'));},width===390);assert.match(await page.locator('main').innerText(),/다음 배정 변경/);assert.equal(await page.evaluate(()=>ovqLimitInfo().left),0);await shot('assignment-locked');
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{if(browser)await browser.close();await server.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(rows,null,2));console.log('PASS inquiry display and reassignment lock at 1366x768 and 390px');
})().catch(e=>{console.error(e);process.exitCode=1;});
