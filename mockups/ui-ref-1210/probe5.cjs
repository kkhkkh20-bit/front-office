// Scratch: current pre-game / result / squad columns / game plan / save screens, mid-season.
const path=require('node:path'),fs=require('node:fs'),{boot}=require('./boot.cjs');
const S=(p,n)=>p.screenshot({path:path.join(__dirname,'shots','probe-'+n+'.png')});
(async()=>{const t0=Date.now();const {server,b,p,errs}=await boot({days:30});console.log('booted',(Date.now()-t0)/1000|0);
  const o={};
  o.state=await p.evaluate(()=>{const r=G.sea.rec[G.user];return {per:period(),day:G.day,rec:r,games:(G.games||[]).filter(g=>g.box&&(g.home===G.user||g.away===G.user)).length,ps:!!G.ps};});
  // pre-game
  await p.evaluate(()=>{try{A.matchOpen();}catch(e){window.__e=e.message;}});await p.waitForTimeout(1500);await S(p,'pregame');
  o.pre=await p.evaluate(()=>({e:window.__e,cls:[...document.querySelectorAll('.match-entry,.me,[class*=match]')].slice(0,6).map(e=>e.className)}));
  await p.evaluate(()=>{try{A.matchClose&&A.matchClose();}catch(e){} closeSheets&&closeSheets();UI.tab='home';render();});
  // result of our last game
  o.res=await p.evaluate(()=>{const gs=(G.games||[]).map((g,i)=>[g,i]).filter(([g])=>g.box&&(g.home===G.user||g.away===G.user));const [g,i]=gs[gs.length-1]||[];if(!g)return 'none';
    try{(A.openGame||window.openGame)(i);}catch(e){try{A.box(i);}catch(e2){return 'err '+e.message;}}return {i,keys:Object.keys(g).join(','),box:Object.keys(g.box).join(',')};});
  await p.waitForTimeout(1200);await S(p,'result');
  await p.evaluate(()=>{try{A.detailBack();}catch(e){} closeSheets&&closeSheets();render();});
  // squad: column presets
  await p.evaluate(()=>{A.tab('roster');render();});await p.waitForTimeout(800);
  o.cols=await p.evaluate(()=>[...document.querySelectorAll('#app select')].map(s=>[...s.options].map(x=>x.textContent).join('|')));
  await S(p,'squad');
  // game plan
  await p.evaluate(()=>{fmGoKey('roster:gplan');});await p.waitForTimeout(1200);await S(p,'gplan');
  o.gpTabs=await p.evaluate(()=>[...document.querySelectorAll('#app .seg button,#app .itabs button')].map(b=>b.textContent.trim()).slice(0,20));
  await p.evaluate(()=>{fmGoKey('cfg:save');});await p.waitForTimeout(1200);await S(p,'save');
  o.saveText=await p.evaluate(()=>(document.querySelector('.fmmain,main')||document.body).innerText.slice(0,5000));
  o.errs=errs.slice(0,5);
  fs.writeFileSync(path.join(__dirname,'shots','probe5.json'),JSON.stringify(o,null,1));
  await b.close();await server.close();console.log('ok',(Date.now()-t0)/1000|0);
})().catch(e=>{console.error(e);process.exit(1);});
