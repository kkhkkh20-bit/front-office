const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

const root=path.resolve(__dirname,'..');
const out=process.env.SHOT_DIR||path.join(root,'docs/claude/tiebreak-1212');

function start(){
  DEMO.on=false;
  FO_RNG=seededRand('tiebreak-screen');
  newGame(6);
  fdStart();
  fdAdvance(false);
  for(let n=0;G.fd&&!G.fd.done&&n<500;n++)fdAdvance(true);
  if(G.fd&&!G.fd.done)throw Error('Founding draft did not finish');
  hireMgr(G.mmarket[0].id,3);
  UI.title=false;
  G.tut={done:true,step:99};
  G.medSet=true;
  G.noRain=true;
  patchMark();
  G.day=G.cal.end;
  G.entryY=G.year;
  const a=G.user, b=G.teams.find(t=>t.id!==a).id;
  const ids=[a,b,...G.teams.map(t=>t.id).filter(t=>t!==a&&t!==b)];
  ids.forEach((tid,i)=>{
    G.sea.rec[tid]={w:i<2?90:90-i*4,l:i<2?54:54+i*4,t:0};
    setEntry(tid);
  });
  G.sea.tl=G.teams.map(()=>[]);
  G.sea.tl[a]=[[1,4,1,1,b,G.day]];
  G.sea.tl[b]=[[-1,1,4,0,a,G.day]];
  closeRegularSeason(G.day);
  G.stops=[];
  A.go('league:stand');
  A.itab('stand:tbl');
}

function layout(){
  const doc=document.documentElement;
  return {width:innerWidth,height:innerHeight,sw:doc.scrollWidth,sh:doc.scrollHeight};
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(start);
    for(const [width,height] of [[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{A.go('league:stand');A.itab('stand:tbl');});
      /* screens-1213 (owner): the tie-break paragraph moved into the panel title's help tip */
      const rules=page.locator('.hi-i[data-tip*="단판 결정전"]').first(), game=page.locator('.stand-tie-game');
      await rules.waitFor({state:'visible'});
      assert.match(await rules.getAttribute('data-tip'),/상대 전적, 다음은 맞대결 다득점, 다음은 지난 시즌 순위/);
      assert.match(await rules.getAttribute('data-tip'),/단판 결정전/);
      assert.match(await game.innerText(),/1위 결정전/);
      const size=await page.evaluate(layout);
      assert(size.sw<=width,JSON.stringify(size));
      if(width===1366)assert(size.sh<=height,JSON.stringify(size));
      await page.screenshot({path:path.join(out,'stand-'+width+'.png')});
      await page.evaluate(()=>{
        team(G.user).disp='동해안광역연합 프런트야구공동운영프로야구단';
        A.itab('stand:full');
      });
      assert((await page.evaluate(layout)).sw<=width);
      await page.evaluate(()=>{delete team(G.user).disp;A.calJump(G.day+1);});
      assert.match(await page.locator('.cal-dg').first().innerText(),/1위 결정전/);
      assert((await page.evaluate(layout)).sw<=width);
      console.log('PASS '+width+'×'+height+' · standing rules, long names, detailed table and calendar');
    }
    const status=await page.evaluate(()=>{
      A.watchNext();
      return {kind:G.games[0]?.kind,cast:!!UI.cast};
    });
    assert.deepEqual(status,{kind:'1위 결정전',cast:true});
    assert.deepEqual(errors,[]);
    console.log('PASS watchNext starts the tiebreak broadcast');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
