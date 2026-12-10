// Scratch probe (not shipped): load built index.html, start a game, play ~30 days, dump DOM hints.
const path=require('node:path'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
async function boot(){
  const server=await startHtmlServer(process.env.GAME_HTML||path.resolve(__dirname,'../../index.html'));
  const b=await chromium.launch({executablePath:exe});
  const p=await b.newPage({viewport:{width:1440,height:900}});
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:180000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    let k=0,season=0; while(k++<400){ if(period()==='season')season++; if(season>32)break; G.stops=[]; for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; } if(G.iv&&!G.iv.done){ let j=0; while(!G.iv.done&&j++<9)ivAnswer(0); } try{ advance('day'); }catch(e){ G.day++; } G.live=null; G.res=null; }
    A.go('home');});
  await p.waitForTimeout(500);
  return {server,b,p};
}
module.exports={boot};
if(require.main===module)(async()=>{const {server,b,p}=await boot();
  const info=await p.evaluate(()=>({period:period(),day:G.day,user:G.user,team:Object.keys(G.teams?.[G.user]||G.T?.[G.user]||{}).slice(0,40),
    top:(document.querySelector('.fmtop,.fm-top,header')||{}).outerHTML?.slice(0,1500),
    side:document.querySelector('.fmside')?.outerHTML.slice(0,600),
    gkeys:Object.keys(G).slice(0,120).join(',')}));
  console.log(JSON.stringify(info,null,1));
  await p.screenshot({path:path.join(__dirname,'probe.png')});
  await b.close();await server.close();})().catch(e=>{console.error(e);process.exitCode=1;});
