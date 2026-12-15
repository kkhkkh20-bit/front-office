/* Check the first sort and rapid reversals in rendered tables. No ladder server or user save. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');

async function check(page,width,press){
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.evaluate(()=>{
    DEMO.on=false;
    withRng(121477,()=>{buildWorld({lite:true});claimTeam(6);});
    G.medSet=true;G.tut={done:true,step:99};UI.title=false;G.stops=[];G.evs=[];
    if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
    G.tsArch={[G.year-1]:G.teams.map((_,i)=>({
      b:{...ZB,pa:100,ab:100,h:10+i,hr:i},p:{...ZP,er:i+1,outs:90},g:10,rs:20,ra:i+3
    }))};
    for(const pit of [false,true]){
      const y=G.year-1,ps=Object.values(G.players).filter(p=>p.team===G.user&&!!p.isP===pit&&!p.prospect).slice(0,4);
      ps.forEach((p,i)=>{
        const line={...(pit?ZP:ZB),y,lvl:'1군',t:G.user,g:10,...(pit?{bf:300,outs:210}:{pa:300,ab:300})};
        line[pit?'qp':'qb']=[300,42000,170,2800,70,14,40,140,40,95,25,100,100,100];
        line[pit?'qy':'qx']=[75000,100000,90000+i*6000];
        p.hist=[line];
      });
    }
    UI.lrec='team';delete UI.ls;A.go('league:rec');
  });

  // Read actual cells, including the mobile pager which may move a column.
  const column=button=>button.evaluate(el=>{
    const th=el.closest('th'),table=th.closest('table');
    return Array.from(table.tBodies[0].rows,tr=>Number(tr.cells[th.cellIndex].innerText));
  });
  const numeric=async(button,dir,label)=>{
    const values=await column(button);
    assert.ok(values.every(Number.isFinite)&&new Set(values).size>1,width+' '+label+' populated');
    assert.deepEqual(values,[...values].sort((a,b)=>dir*(a-b)),width+' '+label);
    assert.match(await button.innerText(),dir===1?/▲/:/▼/);
  };
  const ops=page.locator('[data-a="lsort"][data-v="team:ops"]');
  await numeric(ops,-1,'initial OPS');
  for(const dir of [1,-1,1,-1]){
    await press(ops);
    await numeric(ops,dir,'OPS');
  }
  if(width>=1100){
    const era=page.locator('[data-a="lsort"][data-v="team:era"]');
    for(const dir of [1,-1,1]){
      await press(era);
      await numeric(era,dir,'ERA');
    }
    await page.evaluate(()=>{
      G.day+=7;
      const ps=playersOf(G.user).filter(p=>!p.prospect&&!p.ys&&!milServing(p)&&!p.injOut).slice(0,3);
      ps.forEach((p,i)=>injStart(p,{day:G.day-i-1,days:17,k:'tj'}));
      UI.mdTab='inj';A.go('staff:med');workspaceReveal('[data-a="injSort"]');
    });
    const injuries=page.locator('button[data-a="injSort"]');
    const injuredIds=()=>page.locator('.imt-g [data-a="player"]').evaluateAll(els=>els.map(el=>el.dataset.v));
    const initial=await injuredIds();
    assert.ok(initial.length>=3);
    for(const up of [true,false,true]){
      await press(injuries);
      assert.deepEqual(await injuredIds(),up?[...initial].reverse():initial,width+' injury order');
    }
  }

  // The default direction is opposite for hitters and pitchers in the batted-ball table.
  for(const pit of [false,true]){
    await page.evaluate(pit=>{
      UI.lrec='bbe';UI.bxSide=pit?'p':'b'; A.go('league:rec');
    },pit);
    const x=page.locator('[data-a="lsort"][data-v="'+(pit?'bxp':'bxb')+':xwoba"]');
    const initial=pit?1:-1;
    await numeric(x,initial,'initial xwOBA');
    for(const dir of [-initial,initial]){
      await press(x);
      await numeric(x,dir,'xwOBA');
    }
  }

  await page.evaluate(()=>{
    const U=uld();UL.srv='off';UL.ds=null;U.ps={};
    for(let i=1;i<=5;i++)U.ps['p'+i]={n:'검수'+i,pos:'C',age:25,s:{'S1|0':{b:[1,10,10,i,0,0,i,0,0,0,i,i,0,0]}}};
    UI.it.uldata='pl';A.go('uld:data');workspaceReveal('.ul-dt');
  });
  const homers=page.locator('.ul-dt [data-a="ulDsSort"][data-v="hr"]');
  for(const dir of [-1,1,-1]){
    await press(homers);
    await numeric(homers,dir,'ladder HR');
  }

  await page.evaluate(()=>{closeSheets();UI.title=true;UI.sstep=null;render();A.rseHome();});
  await page.waitForFunction(()=>UI.rse&&UI.rse.sheets,null,{timeout:120000});
  await page.evaluate(()=>A.rseTab('c'));
  const club=page.locator('[data-a="rseSort"]').first();
  assert.equal(await club.innerText(),'구단명');
  const rows=()=>page.locator('.rse-t tr[data-rse-row]').evaluateAll(els=>els.map(e=>e.dataset.rseRow));
  const original=await rows();
  assert.ok(original.length>=2);
  await press(club);
  const asc=await rows();
  assert.match(await club.innerText(),/▲/);
  await press(club);
  assert.match(await club.innerText(),/▼/);
  assert.deepEqual(await rows(),[...asc].reverse(),width+' editor descending');
  await press(club);
  assert.equal(await club.innerText(),'구단명');
  assert.deepEqual(await rows(),original,width+' restore editor order');
  assert.deepEqual(errors,[]);
  console.log(width,'팀 기록·타구 분석·래더·로스터 편집'+(width>=1100?'·부상 날짜':'')+' 정렬 전환 통과');
}
(async()=>{
  const site=process.env.SORT_SITE;
  const server=await startSiteServer(site?path.resolve(site):path.resolve(__dirname,'..'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [390,1180,1366]){
      const touch=width!==1366;
      const page=await browser.newPage({viewport:{width,height:width===390?844:820},isMobile:touch,hasTouch:touch});
      try{
        await page.route('https://**/*',r=>r.abort());
        if(site)await openSiteGame(page,server.url);
        else{
          await page.goto(server.url);
          await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        }
        await check(page,width,el=>touch?el.tap():el.click());
      }finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
