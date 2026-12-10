// Scratch: dump player detail + inbox DOM (function calls, no clicks).
const path=require('node:path'),fs=require('node:fs'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(process.env.GAME_HTML||path.resolve(__dirname,'../../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(30000);
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:300000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('home');});
  console.log('booted');
  const out={};
  const pid=await p.evaluate(()=>{const ps=Object.values(G.players).filter(x=>x.t===G.user||x.team===G.user);return (ps.find(x=>!x.pit&&x.pos!=='P')||ps[0])?.id;});
  out.pid=pid;
  await p.evaluate(id=>{A.player(String(id));},pid);await p.waitForTimeout(1500);
  out.detail=await p.evaluate(()=>{const s=document.querySelector('.detail-page,#sheet .sheet,#sheet');return s?{cls:s.className,id:s.id,html:s.outerHTML.slice(0,40000)}:document.body.className;});
  await p.screenshot({path:path.join(__dirname,'p-detail.png')});console.log('detail');
  await p.evaluate(()=>{try{A.detailBack();}catch(e){} A.tab('inbox');});await p.waitForTimeout(1000);
  out.inbox=await p.evaluate(()=>{const m=document.querySelector('.fmmain,main')||document.body;return m.outerHTML.slice(0,15000);});
  await p.screenshot({path:path.join(__dirname,'p-inbox.png')});
  fs.writeFileSync(path.join(__dirname,'probe3.json'),JSON.stringify(out,null,1));
  await b.close();await server.close();console.log('ok');
})().catch(e=>{console.error(e);process.exit(1);});
