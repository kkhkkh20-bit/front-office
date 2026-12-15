'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

const output=process.argv[2]||path.join(os.tmpdir(),'trait-show-1212');
const built=path.resolve(__dirname,'../index.html');
const viewports=[[1366,768],[390,844]];

// Counts and baseball situations (e.g. two strikes) are useful. Engine factors aren't.
async function checkEffects(container,count){
  const effects=await container.locator('.trait-effect').allTextContents();
  assert.equal(effects.length,count);
  for(const text of effects){
    assert.ok(text.trim().length>10,'Missing trait explanation');
    assert.doesNotMatch(text,/[×÷%°=+−±]|\d\.\d|\b[fm]\b|\d+(?:점|배)|필요 능력 평균|배수|계수|판정값/);
  }
}

async function check(page,width,height){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**/*',route=>route.abort());
  await page.goto(server.url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const sample=await page.evaluate(()=>{
    DEMO.on=false;
    withRng(1212,()=>{ buildWorld({lite:true}); claimTeam(6); });
    G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; G.day=KD(5,10);
    UI.title=false; UI.trimHidden=true;
    if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
    A.go('roster');
    const d=gpShowDepth(G.user);
    const player=d.start.find(p=>playStyles(p).length>=3)||d.start[0];
    if(playStyles(player).length<3)player.sty=['bunt','run','headfirst'];
    player.name='김하늘프로야구장기이름선수';
    const rival=Object.values(G.players).find(p=>p.team!=null&&p.team!==G.user&&playStyles(p).length>=2);
    render();
    return {id:player.id, count:playStyles(player).length, rival:rival.id, rivalCount:playStyles(rival).length, textKinds:Object.keys(TRAIT_TEXT), kinds:Object.keys(PLAY_STYLE)};
  });
  assert.deepEqual(sample.textKinds,sample.kinds,'Every trait has its own copy');
  assert.equal(sample.kinds.length,40);
  const bounds=async label=>{
    const fit=await page.evaluate(()=>({x:document.documentElement.scrollWidth,y:document.documentElement.scrollHeight}));
    assert.ok(fit.x<=width+1,label+' page overflow '+fit.x);
    if(width===1366)assert.ok(fit.y<=height+1,label+' page scroll '+fit.y);
  };
  const shot=name=>page.screenshot({path:path.join(output,name+'-'+width+'.png'),animations:'disabled'});
  const openProfile=id=>page.evaluate(v=>{ closeSheets(); A.player(v); A.ptab('abil'); },id);
  await openProfile(sample.id);
  let traits=page.locator('#sheet .traits-player:visible');
  await traits.waitFor();
  assert.equal(await traits.locator('.trait-line').count(),sample.count);
  await checkEffects(traits,sample.count);
  const line=traits.locator('.trait-line').first();
  await line.locator('summary').click();
  assert.equal(await line.locator('.trait-guide').isVisible(),true);
  for(const text of ['필요 능력','잘 맞는 자리','운영 방침'])assert.ok(await line.getByText(text,{exact:true}).isVisible());
  assert.ok(await page.locator('#sheet .sheet:visible').first().isVisible());
  await bounds('Player profile');
  await line.getByText('운영 방침',{exact:true}).scrollIntoViewIfNeeded();
  await line.locator('summary').click();
  await traits.locator('h3').scrollIntoViewIfNeeded();
  await shot('player');

  await openProfile(sample.rival);
  traits=page.locator('#sheet .traits-player:visible');
  await traits.getByText('? 특성 '+sample.rivalCount+'개',{exact:true}).waitFor();
  assert.equal(await traits.locator('.trait-line').count(),0);

  await page.evaluate(()=>{ closeSheets(); A.go('roster'); A.itab('roster:list'); });
  const grid=page.locator('.roster-list .tw').filter({has:page.locator('table.rt')});
  await grid.locator('th.rtc-traits').waitFor();
  if(width===390){
    const scroll=await grid.evaluate(el=>{
      const start=el.scrollLeft, name=el.querySelector('th.rtc-name');
      const left=name.getBoundingClientRect().left;
      el.scrollLeft=100;
      const result={width:el.clientWidth,content:el.scrollWidth,moved:el.scrollLeft>start,pinned:Math.abs(name.getBoundingClientRect().left-left)<2};
      el.scrollLeft=start;
      return result;
    });
    assert.ok(scroll.width<scroll.content&&scroll.moved&&scroll.pinned,'Only the roster wrapper scrolls horizontally');
  }
  const preview=grid.locator(`tr[data-v="${sample.id}"] .trait-preview`);
  const summary=preview.locator('summary');
  await summary.scrollIntoViewIfNeeded();
  assert.match(await summary.innerText(),/\+[12]/);
  assert.ok((await summary.getAttribute('title')).length>12);
  await summary.click();
  assert.equal(await preview.locator('li').count(),sample.count);
  assert.equal(await preview.getAttribute('open'),'');
  assert.equal(await page.locator('#sheet .sheet:visible').count(),0,'Opening row traits must not navigate');
  await bounds('Roster');
  await summary.click();
  await grid.evaluate(el=>{el.scrollLeft=0;});
  await shot('roster');

  // The reference book moved from the roster to Settings. Keep in-row previews.
  assert.equal(await page.getByRole('button',{name:'특성 도감',exact:true}).count(),0);
  await page.evaluate(()=>A.go('cfg:set'));
  const book=page.getByRole('button',{name:'특성 도감',exact:true}).first();
  await book.click();
  const body=page.locator('.trait-book-body');
  await body.waitFor();
  assert.ok(await page.getByText('다른 구단 선수는 발견한 특성만 리그 보유자 수에 포함합니다.',{exact:true}).isVisible());
  assert.equal(await body.locator('.trait-book-card').count(),40);
  await checkEffects(body,40);
  assert.match(await body.locator('#tb-steal .trait-effect').textContent(),/2아웃/);
  assert.match(await body.locator('#tb-hiball .trait-effect').textContent(),/2스트라이크/);
  assert.match(await body.locator('#tb-upper .trait-guide').textContent(),/당겨치기/);
  const publicCount=await page.evaluate(()=>[...document.querySelectorAll('.trait-book-card header span')].reduce((n,x)=>n+Number(x.textContent.match(/\d+/)[0]),0));
  const ownCount=await page.evaluate(()=>playersOf(G.user).filter(p=>!p.prospect).reduce((n,p)=>n+playStyles(p).length,0));
  assert.equal(publicCount,ownCount,'Initial book does not count hidden opponents');
  await bounds('Trait book');
  await shot('book');
  await body.locator('.trait-book-card').last().scrollIntoViewIfNeeded();
  assert.ok(await body.getByText('직구 위주로 승부함',{exact:true}).isVisible());
  await page.evaluate(()=>{ closeSheets(); A.go('roster:gplan'); });
  const gp=page.locator('.gp-wrap');
  await gp.waitFor();
  for(const panel of ['def','off','pit']){
    await page.evaluate(tab=>{ UI.gpTab=tab; render(); },panel);
    const badges=gp.locator('.trait-badge:visible');
    assert.ok(await badges.count()>0,'Game plan '+panel+' shows trait badges');
    await bounds('Game plan '+panel);
  }
  const settings=gp.locator('.fmc-m[data-a="gpMenu"]:visible').first();
  await settings.click();
  const menu=gp.getByRole('dialog');
  await menu.waitFor();
  assert.ok(await menu.locator('button').first().isVisible(),'Open tactic dialog renders interactive content');
  await bounds('Open tactic dialog');
  assert.deepEqual(errors,[]);
  console.log('PASS '+width+'×'+height+' profile, roster and trait book');
}

let server;
(async()=>{
  fs.mkdirSync(output,{recursive:true});
  server=await startHtmlServer(built);
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const [width,height] of viewports){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      try{ await check(await context.newPage(),width,height); }
      finally{ await context.close(); }
    }
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
