// Shared boot for scratch mockup scripts: new game, jump to opening day, play `days` days with interruptions cleared
// (same approach as tools/check-cast-watch-skip.cjs). Not shipped.
const path=require('node:path'),{chromium}=require('../../tools/node_modules/playwright'),{startHtmlServer}=require('../../tools/lib/ui-server.cjs');
async function boot({days=30,toEnd=false,w=1440,h=900}={}){
  const server=await startHtmlServer(process.env.GAME_HTML||path.resolve(__dirname,'../../index.html'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(server.url);
  await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:300000});
  await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+2;G.fOkY=G.year;for(const t of G.teams)setEntry(t.id);G.entryY=G.year;G.res=null;G.stops=[];G.evs=[];G.offers=[];G.noRain=true;
    window.process_ps_guard=()=>period()==='post'||!!(G.ps&&!G.ps.done);const base=processDay;processDay=function(){base();G.stops=[];for(const e of G.evs||[])e.done=true;G.offers=[];};UI.title=false;UI.tab='home';render();});
  const step=async n=>{for(let i=0;i<n;i+=5){await p.evaluate(k=>{for(let j=0;j<k;j++){G.stops=[];G.live=null;G.res=null;if(G.iv&&!G.iv.done){let q=0;while(!G.iv.done&&q++<9)ivAnswer(0);}const d=G.day;try{advance('day');}catch(e){window.__advErr=e.message;}if(G.day===d){const bl=(typeof blocker==='function'&&blocker())||'';window.__stall=(window.__stall||[]).concat([G.day+':'+bl+':'+(window.__advErr||'')]).slice(-5);if(/엔트리|등록|로스터/.test(bl))try{setEntry(G.user);}catch(e){}if(window.__stall.length>3&&!process_ps_guard())G.day++;}}},Math.min(5,n-i));}};
  await step(days);
  if(toEnd){let guard=0;while(guard++<60){const st=await p.evaluate(()=>({per:period(),y:G.year,psDone:!!(G.ps&&G.ps.done),day:G.day}));if(st.psDone||st.per==='off'||st.per==='winter')break;await step(5);}}
  await p.evaluate(()=>{G.res=null;G.live=null;UI.tab='home';render();});
  return {server,b,p,errs,step};
}
module.exports={boot};
