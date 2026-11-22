/* Real chart comparison and release-confirmation controls; synthetic archive/contract. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=process.env.COMPARE_RELEASE_OUT||path.join(root,'artifacts','compare-release-1122');fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(process.env.COMPARE_RELEASE_HTML||path.join(root,'index.html')),results=[],errors=[];let b;
 const check=(w,n,ok,data)=>{results.push({w,n,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+w+' '+n+' '+JSON.stringify(data));};
 try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of [1366,390]){
   const c=await b.newContext({viewport:{width,height:width===390?844:900}}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0&&UI.title===true&&UI.sstep==='main');
   const ids=await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.day=KD(2,1);G.tut={done:true,step:99};G.medSet=true;UI.title=false;const L=domestic(G.user).filter(x=>!x.isP&&!x.foreign&&!x.ys).slice(0,3);for(let i=0;i<L.length;i++){const q=L[i];q.name=['현역비교','보관비교','현역대조'][i];q.hist=[Object.assign({},ZB,{y:statY(),t:G.user,lvl:'1군',g:80,pa:300,ab:270,h:90,hr:10+i,bb:30,so:30})];}L[1].retY=G.year-1;archPlayer(L[1]);delete G.players[L[1].id];window.compareIds=L.map(x=>x.id);UI.dsMin=0;UI.dsY=null;UI.dsG='B';UI.dsLv='1군';UI.pcmp=[];A.go('league:dist');window.compareBase=JSON.stringify(G);return compareIds;});
   const click=async l=>{await p.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await l.click();};
   const add=async id=>{await p.evaluate(id=>A.dsPick(String(id)),id);await click(p.locator('[data-a="dsCmp"][data-v="'+id+'"]:visible').first());};
   for(const order of [[ids[0],ids[1]],[ids[1],ids[0]],[ids[0],ids[2]]]){
    await p.evaluate(()=>{closeSheets();G=JSON.parse(compareBase);worldReset();uiSaveSync();UI.title=false;UI.pcmp=[];UI.dsSel=null;A.go('league:dist');});await add(order[0]);await add(order[1]);
    const selected=await p.evaluate(()=>UI.pcmp.slice());check(width,'chart retains selected pair '+order.join(','),order.every(x=>selected.includes(x)),selected);
    if(await p.locator('[data-a="dsCmpOpen"]:visible').count())await click(p.locator('[data-a="dsCmpOpen"]:visible').first());else await p.evaluate(()=>A.pcmpOpen());
    const headers=await p.locator('table.pcmp thead th button[data-a="player"]').allTextContents();check(width,'comparison renders both selected columns '+order.join(','),headers.length===2,headers);
    if(order.includes(ids[1])){const cells=await p.locator('table.pcmp tbody tr').evaluateAll(rs=>Object.fromEntries(rs.map(r=>[r.cells[0].textContent,[...r.cells].slice(1).map(c=>c.textContent)])));const j=headers.findIndex(n=>n==='보관비교');check(width,'archive shows saved stats without invented current ratings',j>=0&&cells['현재']?.[j]==='-'&&cells['잠재력']?.[j]==='-'&&cells['계약']?.[j]==='-'&&Object.entries(cells).some(([k,v])=>k.includes('성적')&&v[j].includes('11홈런')),cells);await p.screenshot({path:path.join(out,'comparison-'+width+'-'+order[0]+'.png')});}
   }
   const cost=await p.evaluate(()=>{closeSheets();const q=G.players[compareIds[0]];q.sal=1375;q.yrs=2;q.faC=true;q.ctT=G.user;q.mil={done:true};delete q.extNext;delete G.last;G.contract=null;UI.trimOn=true;UI.trimHidden=false;UI.trimSel=[q.id];A.go('roster');return relCost(q).tot;});
   const text=await p.locator('.trimc').innerText();check(width,'trim guide describes current and future guarantee',text.includes('당해 잔여 연봉')&&text.includes('80%')&&!text.includes('남은 계약의 절반'));
   await click(p.locator('[data-a="relBatch"]:visible').first());const body=await p.locator('#cfm .cfm:visible').innerText();check(width,'confirmation preserves 24.75억 amount with correct formula',cost===2475&&body.includes('24.75억')&&body.includes('80%')&&!body.includes('50%'),{cost,body});await p.screenshot({path:path.join(out,'release-confirm-'+width+'.png')});
   check(width,'confirmation did not release or change the salary',await p.evaluate(()=>G.players[compareIds[0]].team===G.user&&G.players[compareIds[0]].sal===1375));await c.close();
  }
  check('all','no page errors',!errors.length,errors);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));if(results.some(x=>!x.ok))process.exitCode=1;
 }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
