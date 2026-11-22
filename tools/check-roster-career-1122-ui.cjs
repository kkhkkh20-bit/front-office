/* Historical records are fixtures; verify real roster cells and the career tab. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=process.env.ROSTER_CAREER_OUT||path.join(root,'artifacts','roster-career-1122');fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(process.env.ROSTER_CAREER_HTML||path.join(root,'index.html')),rows=[],errors=[];let b;
 const check=(width,name,ok,data)=>{rows.push({width,name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+width+' '+name+' '+JSON.stringify(data));};
 try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of [1366,390]){
   const c=await b.newContext({viewport:{width,height:width===390?844:900}}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());await p.goto(server.url);
   await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0&&UI.title===true&&UI.sstep==='main');
   const id=await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+20;for(const x of domestic(G.user))x.hist=[];const q=domestic(G.user).find(x=>!x.isP&&!x.foreign&&!x.ys);q.age=27;q.injOut=0;delete q.mil;q.e1=true;q.name='통산검수';q.hist=[3,2,1].map((n,i)=>Object.assign({},ZB,{y:G.year-n,t:G.user,lvl:'1군',g:40,pa:200,ab:180,h:60,hr:7,bb:20}));q.pw={};q.hist.forEach((h,i)=>q.pw[warKey(h)]=[3.56,4.57,2.43][i]);window.careerPid=q.id;UI.rcols={bat:['war']};UI.rs={bat:{k:'war',dir:-1}};UI.rscope='all';UI.it={roster:'list'};UI.trimHidden=true;A.go('roster');A.rsea('car');return q.id;});
   const cell=async k=>p.locator('tr[data-rowtap][data-v="'+id+'"] .rtc-'+k).first().textContent();
   const listed=(await cell('war')).trim();await p.screenshot({path:path.join(out,'career-list-'+width+'.png')});
   await p.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await p.locator('tr[data-rowtap][data-v="'+id+'"]').first().click();
   await p.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await p.locator('[data-a="ptab"][data-v="story"]:visible').first().click();
   const detail=await p.locator('.ch-sum-i').filter({hasText:'통산 WAR'}).locator('b').first().textContent();check(width,'roster and actual career tab agree on 10.6 WAR',listed==='10.6'&&detail.trim()==='10.6',{listed,detail});await p.screenshot({path:path.join(out,'career-detail-'+width+'.png')});
   const before=await p.evaluate(()=>{UI.sheet=null;UI.negWin=null;const q=G.players[careerPid];q.hist=[[G.year-6,40,160,2],[G.year-5,40,163,3],[G.year-4,33,140,3],[G.year-1,72,290,7]].map(([y,g,pa,hr])=>Object.assign({},ZB,{y,t:G.user,lvl:'퓨처스',g,pa,ab:pa-20,h:60,hr,bb:20}));q.draft={y:G.year-8};q.prospect=false;q.pw={};UI.rcols={bat:['g','pa','hr']};UI.rs={};A.go('roster');A.rsea('car');return {g:rstat(q,'g'),pa:rstat(q,'pa'),hr:rstat(q,'hr')};});
   await p.evaluate(()=>{compactPlayers();render();});const after={g:(await cell('g')).trim(),pa:(await cell('pa')).trim(),hr:(await cell('hr')).trim()};check(width,'compressed Futures totals remain 185 games, 753 PA, 15 HR',before.g===185&&before.pa===753&&before.hr===15&&after.g==='185'&&after.pa==='753'&&after.hr==='15',{before,after});await p.screenshot({path:path.join(out,'futures-compressed-'+width+'.png')});
   const reload=await p.evaluate(()=>{G=JSON.parse(JSON.stringify(G));worldReset();render();const q=G.players[careerPid];return {g:rstat(q,'g'),pa:rstat(q,'pa'),hr:rstat(q,'hr')};});check(width,'reload retains compressed totals',reload.g===185&&reload.pa===753&&reload.hr===15,reload);
   check(width,'no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await c.close();
  }
  check('all','no page errors',!errors.length,errors);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results:rows,errors},null,2));if(rows.some(x=>!x.ok))process.exitCode=1;
 }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
