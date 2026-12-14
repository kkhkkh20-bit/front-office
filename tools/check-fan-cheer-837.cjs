/* Native agency/scale/autograph controls, month-end bill, injury cards and legacy photos at 390/1366px. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
async function reveal(p,s){await p.evaluate(s=>{workspaceReveal(s);UI._clk=null;},s);const closed=p.locator('details:not([open]):has('+s+')>summary');while(await closed.count())await closed.first().click();for(let i=0;i<4;i++)try{await p.locator(s+':visible').first().waitFor({state:'visible'});await p.locator(s+':visible').first().scrollIntoViewIfNeeded();return;}catch(e){if(i===3||!String(e.message).includes('not attached'))throw e;}}
async function click(p,s){await reveal(p,s);await p.locator(s+':visible').first().click();}
/* old→new: reserve checks use available operating funds after commitments.
   Keep the exact 32 threshold and compare the full cash balance before/after. */
async function fundClub(p,amount){
  const [cash,free]=await p.evaluate(amount=>{
    const t=team(G.user);
    t.cash=100000;
    b3Of(t.id);
    t.cash+=amount-sdCash(t.id);
    return [t.cash,opsFunds(t.id)];
  },amount);
  assert.equal(free,amount,'bad operating funds fixture');
  return cash;
}
async function show(p,tab){await p.evaluate(t=>{closeSheets();UI._clk=null;A.go(t);},tab);}
(async()=>{const out=process.env.FAN_CHEER_OUT||'/tmp/fan-cheer-837';fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(process.env.FAN_CHEER_HTML||path.join(__dirname,'../index.html')),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});let n=0;const check=(x,s)=>{assert.ok(x,s);console.log('PASS '+s);n++;};
try{for(const width of [390,1366].filter(w=>!process.env.FAN_CHEER_WIDTH||+process.env.FAN_CHEER_WIDTH===w)){const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.setDefaultTimeout(180000);p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForSelector('[data-a="tsGo"][data-v="mode"]');await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let i=0;while(G.fd&&!G.fd.done&&i++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.fdWait=false;uiSaveSync();UI.title=false;UI.menu=false;window.__fcMember=(id,extra)=>Object.assign({id,name:'화면단원'+id,age:22,yrs:1,vis:10,pop:10,svc:10,dance:10,sta:10,dil:10,fat:0,on:true,inj:0,sl:0,app:0,fol:0},extra||{});window.__fcReset=()=>{G.day=G.cal.open-5;G.fanOps={cheer:0,yt:0,sub:0,last:{},yr:{},boost:null,sup:null,log:[],crew:{}};delete team(G.user).fanOps;G.fanYrT={};G.spend.fan=0;G.spend.fanIn=0;G.spend.etc=0;G.spend.trC=0;G.pr={fan:55,press:50,hist:[]};UI.cheerMsg='';UI.fanMsg='';};__fcReset();team(G.user).indie=true;team(G.user).cash=100000;b3Of(G.user);team(G.user).cash=0;closeSheets();A.go('club:crew');});
const shot=async name=>{check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),width+' '+name+' no horizontal overflow');if(width>=1100)check(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),width+' '+name+' desktop internal scroll');await p.screenshot({path:path.join(out,width+'-'+name+'.png'),fullPage:width<1100});};
await click(p,'[data-a="cheerAg"][data-v="sky"]');check(await p.evaluate(()=>!G.fanOps.cs&&UI.cheerMsg.includes('부족')&&UI.cheerMsg.includes('최대 월 수수료')),width+' native agency rejects zero funding');check((await p.locator('body').innerText()).includes('신규 단원 배정 전 최대 월 수수료'),width+' reserve rule is visible');await shot('agency-denied');
const reserveCash=await fundClub(p,32);await click(p,'[data-a="cheerAg"][data-v="sky"]');check(await p.evaluate(cash=>G.fanOps.cs?.ag==='sky'&&G.fanOps.cs.L.length===8&&team(G.user).cash===cash&&!G.spend.fan,reserveCash),width+' native agency accepts exact reserve without extra debit');await p.evaluate(()=>{team(G.user).cash=0;});await show(p,'club:ops');await click(p,'[data-a="fanSet"][data-v="cheer:2"]');check(await p.evaluate(()=>G.fanOps.cheer===0&&G.fanOps.cs.L.length===8&&UI.fanMsg.includes('부족')),width+' native scale control rejects zero funding');await shot('scale-denied');
const scaleCash=await fundClub(p,200);await click(p,'[data-a="fanSet"][data-v="cheer:2"]');check(await p.evaluate(cash=>G.fanOps.cheer===2&&G.fanOps.cs.L.length===16&&!G.spend.fan&&team(G.user).cash===cash,scaleCash),width+' native scale control accepts sufficient reserve');await show(p,'club:crew');await p.evaluate(()=>{team(G.user).cash=0;});await click(p,'[data-a="cheerMeet"]');check(await p.evaluate(()=>G.fanOps.cs.ev==null&&!G.spend.fan&&UI.cheerMsg.includes('부족')),width+' native autograph control rejects zero funding');await fundClub(p,200);await click(p,'[data-a="cheerMeet"]');check(await p.evaluate(()=>G.fanOps.cs.ev===G.day&&G.spend.fan===5),width+' native autograph charges exactly five');check(await p.locator('[data-a="cheerMeet"]:visible').first().isDisabled(),width+' autograph cooldown disables repeat');await shot('autograph-paid');
await p.evaluate(()=>{__fcReset();G.day=KD(6,30);team(G.user).cash=100000;team(G.user).indie=false;});await show(p,'club:crew');await click(p,'[data-a="cheerAg"][data-v="sky"]');await p.evaluate(()=>{const S=G.fanOps.cs;S.L.forEach((m,i)=>Object.assign(m,{pop:i<6?20:17,dance:i<6?20:17,fol:0}));S.payPeak=cheerPay();G.day=KD(7,1);cheerMonthly();});await show(p,'club:ops');check(await p.evaluate(()=>G.spend.fan===1),width+' first monthly bill is one day of thirty');check((await p.locator('body').innerText()).includes('100만'),width+' actual marketing screen shows prorated bill');await shot('first-bill');
/* old→new (44bc5a7b2, rule #839): the old seven-day injury branch still
   consumes the same draws. No new injury is recorded and old ones heal on tick. */
const played=await p.evaluate(()=>{
  __fcReset();
  G.day=G.cal.open+5;
  const m=__fcMember(999,{name:'무대검수단원',fat:98,sta:3,dil:3});
  G.fanOps.cs={ag:'han',L:[m],nid:999,auto:true};
  withRng(266,()=>cheerGame(G.day,G.user));
  return [m.app,m.fat,m.inj];
});
assert.deepEqual(played,[1,100,0],width+' old injury seed still performs without an injury');
await p.evaluate(()=>{ G.fanOps.cs.L[0].inj=7; });
await show(p,'club:crew');
check((await p.locator('.chm').innerText()).includes('부상 7일'),width+' legacy injury is visible before recovery');
const stage=p.locator('[data-a="cheerOn"][data-v="999"]:visible');
check(await stage.isDisabled(),width+' legacy injury prevents native stage selection');
await reveal(p,'.chm');
await shot('legacy-injury');
await p.evaluate(()=>{ cheerDaily(); });
await show(p,'club:crew');
check(await p.evaluate(()=>G.fanOps.cs.L[0].inj===0),width+' daily update clears legacy injury');
check(await stage.isEnabled()&&!(await p.locator('.chm').innerText()).includes('부상 '),width+' recovered member is available again');
await p.evaluate(()=>{ G.day++; cheerDaily(); });
await show(p,'club:crew');
check(await stage.isEnabled()&&await p.evaluate(()=>G.fanOps.cs.L[0].inj===0),width+' no stale injury on the next day');
const legacy='data:image/gif;base64,R0lGODlhAQABAIAAAO8AAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';await p.evaluate(img=>{__fcReset();const B=G.teams.find(t=>t.id!==G.user).id;G.fanOps.cs={ag:'han',L:[__fcMember(1,{name:'현재단원'})],nid:1,auto:true};G.fanYrT[B]={cheer:0,log:[],cs:{ag:'han',L:[__fcMember(1,{name:'전구단단원'})],nid:1}};G.cimg={'P:cheerm:1':img};G.cimgO={'P:cheerm:1':img};fanOpsFix();fanOpsFix();},legacy);await show(p,'club:crew');check(await p.evaluate(img=>G.cimg['P:cheerm:1']===img&&G.cimgO['P:cheerm:1']===img&&!G.cimg[cheerKey(G.fanOps.cs.L[0])],legacy),width+' ambiguous legacy image and original stay unassigned');check(!await p.locator('.chm .crew-av img').evaluateAll((imgs,src)=>imgs.some(i=>i.getAttribute('src')===src),legacy),width+' native current member does not show another club image');await reveal(p,'.chm');await shot('legacy-photo');check(errors.length===0,width+' no browser errors '+errors.join('|'));await p.close();}console.log('Cheer audit UI '+n+' checks PASS');}finally{await browser.close();await server.close();}})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
