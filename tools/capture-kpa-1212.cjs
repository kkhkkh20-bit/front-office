const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[2]||path.join(root,'docs/claude/kpa-1212'));

function setup(){
  DEMO.on=false;
  withRng(1212,()=>{
    buildWorld({lite:true});
    claimTeam(0);
    hireMgr(G.mmarket[0].id,3);
  });
  G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.menu=false;
  G.day=KD(6,30); kpaDaily(G.day);
  G.day=KD(7,1); kpaDaily(G.day);
  const other=G.teams.find(t=>t.id!==G.user).id;
  const pitcher=domestic(other).find(p=>p.isP&&kpaActive(p));
  G.day=KD(8,3);
  kpaGameLoad(G.day,{S:{
    h:{tid:other,pitchers:[pitcher.id],sp:pitcher,box:new Map([[pitcher.id,{pc:126}]])},
    a:{tid:G.user,pitchers:[]}}});
  const player=domestic(G.user).find(kpaActive);
  delete player.faC; delete player.ext; delete player.ctEnd; player.sal=180;
  G.day=KD(11,18); applyRenewalPay(player,130,G.year);
  G.day=KD(11,20); G.kpa.pres.until=G.year; kpaDaily(G.day);
  G.day=KD(11,25); kpaDaily(G.day);
  G.day=KD(12,1); kpaDaily(G.day);
  G.day=KD(12,12);
  const pitcher2=domestic(G.user).find(p=>p.isP&&kpaActive(p));
  const winners=[
    {id:player.id,name:player.name,t:player.team,label:'선수협 선수상'},
    {id:pitcher2.id,name:pitcher2.name,t:pitcher2.team,label:'선수협 글러브(투수)'}
  ];
  winterAwardsDaily({y:G.year,days:{mvp:G.day-1,gg:G.day+5},winter:[{key:'union',day:G.day,winners}]},G.year);
  G.kpa.agenda=[{k:'fa',y:G.year},{k:'minSal',y:G.year}];
  G.day=KD(12,20); kpaDaily(G.day);
  render();
  A.go('league:assoc');
  const before=JSON.stringify(G.kpa), html=kpaView();
  if(JSON.stringify(G.kpa)!==before||!html.includes('역대 회장'))throw Error('Reading the association altered its state');
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
    for(const [width,height] of [[1366,768],[390,844]]){
      const errors=[],page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(setup);
      await page.getByRole('button',{name:'선수협회',exact:true}).click();
      const panel=page.locator('.kpa-grid');
      await panel.waitFor({state:'visible'});
      for(const heading of ['프로야구선수협회','이사회 · 구단별 선수 대표','최근 성명·소식','역대 회장','겨울 선수 투표 시상식'])
        assert.equal(await panel.getByRole('heading',{name:heading}).count(),1,heading);
      const content=await panel.innerText();
      for(const label of ['사무총장','최근 선수 대표 면담','혹사','연봉','글러브'])
        assert(content.includes(label),label);
      const frame=await page.evaluate(()=>({
        vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,
        total:document.querySelectorAll('.kpa-rep').length,teams:G.teams.length
      }));
      assert.equal(frame.vw,width);
      assert.equal(frame.total,frame.teams);
      assert(frame.sw<=width,'Horizontal overflow');
      if(width===1366)assert(frame.sh<=height,'Desktop page scroll');
      assert.deepEqual(errors,[]);
      await page.screenshot({path:path.join(out,'association-'+width+'.png')});
      console.log('PASS '+width+'×'+height+' · board, meetings, statements, presidents and awards');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
