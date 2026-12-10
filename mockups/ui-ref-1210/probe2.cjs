// Scratch: DOM discovery for roster / player detail / inbox (pre-season, no day advance).
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(process.env.GAME_HTML);
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const p=await b.newPage({viewport:{width:1440,height:900}});
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:300000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');});
  const out={};
  out.blocker=await p.evaluate(()=>{try{return blocker();}catch(e){return 'err '+e.message;}});
  await p.click('.fmside [data-v="roster"]');await p.waitForTimeout(800);
  out.roster=await p.evaluate(()=>{const t=document.querySelector('.fmmain table,main table,#app table');return {head:t?.tHead?.outerHTML.slice(0,1500),row:t?.tBodies[0]?.rows[0]?.outerHTML.slice(0,3000),cls:t?.className};});
  await p.screenshot({path:path.join(__dirname,'p-roster.png')});
  // open first player
  const nm=await p.$('#app table tbody tr a, #app table tbody tr [data-a]');out.nameLink=nm?await nm.evaluate(e=>e.outerHTML.slice(0,300)):null;
  if(nm){await nm.click();await p.waitForTimeout(1200);}
  out.detail=await p.evaluate(()=>{const s=document.querySelector('.detail-page,.pf,.sheet,#sheet');return s?{cls:s.className,id:s.id,html:s.outerHTML.slice(0,6000)}:null;});
  await p.screenshot({path:path.join(__dirname,'p-detail.png')});
  await p.evaluate(()=>{try{A.detailBack();}catch(e){}});
  await p.click('.fmside [data-v="inbox"]');await p.waitForTimeout(800);
  out.inbox=await p.evaluate(()=>{const m=document.querySelector('#app main, #app .fmmain')||document.body;const li=m.querySelector('.ib-item,.mail,.ibl li,li,tr');return {mainCls:m.className,li:li?.outerHTML.slice(0,2000),parent:li?.parentElement?.className};});
  await p.screenshot({path:path.join(__dirname,'p-inbox.png')});
  fs.writeFileSync(path.join(__dirname,'probe2.json'),JSON.stringify(out,null,1));
  await b.close();await server.close();console.log('ok');
})().catch(e=>{console.error(e);process.exitCode=1;});
