/* cafe 12-07d browser checks (uses the built index.html; rebuild first).
   1) 선수 명단 footer "2군 투수/야수 n명은 2군 탭에서 보기" opens the 2군 투수/야수 card of 전력 구성 at its top (phone folder tabs 390, PC 1366)
   2) phone header: 진행하기 stays on one line and the whole group stays on screen at 320/360/390/412 with root font 100/112/125% and text zoom 112/125%
   SHOTS=<dir> writes the 360 x 125% header and the phone 2군 card after the tap. */
const path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
let fails=0;const bad=m=>{fails++;console.error('FAIL '+m);},good=m=>console.log('ok   '+m);
const SHOTS=process.env.SHOTS||'';
(async()=>{
 const srv=await startHtmlServer(path.resolve(__dirname,'../index.html'));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 const open=async(width,height,pre)=>{ const touch=width<768,ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  await page.evaluate(pre=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(6,30);
   if(pre&&pre.root)document.documentElement.style.fontSize=pre.root; if(pre&&pre.tsa)document.documentElement.style.cssText+=`;-webkit-text-size-adjust:${pre.tsa};text-size-adjust:${pre.tsa}`; A.tab('roster');},pre||null);
  await page.waitForTimeout(120); return {page,ctx,errors}; };
 const done=async o=>{ if(o.errors.length)bad('page errors '+o.errors.slice(0,2).join(' | ')); await o.ctx.close(); };
 /* 1 */
 for(const [w,h] of [[390,844],[1366,768]]) for(const side of ['pit','bat']){ const o=await open(w,h),p=o.page,want=side==='pit'?'2군 투수':'2군 야수';
  await p.evaluate(side=>{ UI.it.roster='depth'; render(); },side); await p.waitForTimeout(80);
  /* scroll the target card down first so a remembered position would show if the link did not reset it */
  await p.evaluate(want=>{ workspaceReveal(`[data-wsl="${want}"]`); const el=document.querySelector(`[data-wsl="${want}"]`), sc=el&&el.querySelector(':scope > .ws-scroll'); if(sc){ sc.scrollTop=400; sc.dispatchEvent(new Event('scroll')); } },want); await p.waitForTimeout(80);
  await p.evaluate(side=>{ A.tab('home'); UI.seg=side; UI.it.roster='list'; UI.rscope='one'; A.tab('roster'); },side); await p.waitForTimeout(120);
  const btn=await p.evaluate(()=>{ const b=[...document.querySelectorAll('button[data-a="rosterCard"]')].find(x=>x.offsetParent!==null); if(!b)return null; b.scrollIntoView({block:'center'}); return b.textContent; });
  if(!btn){ bad(`${w} ${side}: no visible 2군 link in 선수 명단`); await done(o); continue; }
  await p.click('button[data-a="rosterCard"]:visible'); await p.waitForTimeout(1400);
  const r=await p.evaluate(want=>{ const el=document.querySelector(`[data-wsl="${want}"]`); if(!el)return {none:true}; const pn=el.closest('.ws-panel')||el, rc=el.getBoundingClientRect(), sc=el.querySelector(':scope > .ws-scroll');
      return {tab:UI.it.roster,hidden:!!pn.hidden,vis:rc.width>0&&rc.top<innerHeight&&rc.bottom>0,top:Math.round(rc.top),st:sc?sc.scrollTop:0,ih:innerHeight,ov:document.documentElement.scrollWidth>innerWidth+1}; },want);
  const ok=!r.none&&r.tab==='depth'&&!r.hidden&&r.vis&&r.top<r.ih*.45&&r.st<2&&!r.ov;
  ok?good(`${w} ${side}: "${btn.trim()}" opens ${want} at its top`):bad(`${w} ${side}: ${want} not shown ${JSON.stringify(r)}`);
  if(SHOTS&&w===390&&side==='pit')await p.screenshot({path:path.join(SHOTS,'roster-2gun-pit-390.png')});
  await done(o); }
 /* 2 */
 for(const w of [320,360,390,412]) for(const pre of [{root:'100%'},{root:'112%'},{root:'125%'},{tsa:'112%'},{tsa:'125%'}]){ const o=await open(w,780,pre),p=o.page;
  const r=await p.evaluate(()=>{ const c=document.querySelector('.goset .continue'),b=c.querySelector('.cl b'),i=c.querySelector('.cl i'),g=document.querySelector('.goset'),R=e=>e.getBoundingClientRect();
   const lh=parseFloat(getComputedStyle(b).lineHeight)||parseFloat(getComputedStyle(b).fontSize)*1.3, rb=R(b), rc=R(c.querySelector('.cl'));
   return {lines:b.getClientRects().length,h:Math.round(rb.height),lh,fs:getComputedStyle(b).fontSize,clipB:rb.right>rc.right+1||b.scrollWidth>b.clientWidth+1,iEll:getComputedStyle(i).textOverflow,gr:Math.round(R(g).right),vw:innerWidth,ov:document.documentElement.scrollWidth>innerWidth+1}; });
  const ok=r.lines===1&&r.h<r.lh*1.5&&!r.clipB&&r.gr<=r.vw&&!r.ov&&r.iEll==='ellipsis';
  ok?good(`header ${w} ${JSON.stringify(pre)}: 진행하기 one line (${r.fs}), group ends ${r.gr}/${r.vw}`):bad(`header ${w} ${JSON.stringify(pre)}: ${JSON.stringify(r)}`);
  if(SHOTS&&w===360&&pre.tsa==='125%')await p.screenshot({path:path.join(SHOTS,'header-360-text125.png'),clip:{x:0,y:0,width:360,height:72}});
  if(SHOTS&&w===360&&pre.root==='125%')await p.screenshot({path:path.join(SHOTS,'header-360-root125.png'),clip:{x:0,y:0,width:360,height:72}});
  await done(o); }
 await browser.close(); srv.close();
 if(fails){ console.error(fails+' failure(s)'); process.exit(1); } console.log('PASS check-cafe-1207d');
})().catch(e=>{ console.error(e); process.exit(1); });
