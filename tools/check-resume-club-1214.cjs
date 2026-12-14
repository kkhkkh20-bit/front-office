// Follow a real scenario save to Continue. Expansion clubs have no TEAM_DEF entry.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {startHtmlServer}=require('./lib/ui-server.cjs');

function game(){
  return {
    slot:CUR_SLOT, team:G.user, name:tfull(G.user), day:G.day, clubs:G.teams.length,
    story:G.scn?.id, owner:G.scn?.tid, newClub:G.scn?.born, goal:G.scn?.wp,
    expansion:G.l16?.ids.map(id=>[id,domestic(id).length]),
    players:domestic(G.user).map(p=>p.id).sort((a,b)=>a-b)
  };
}

async function play(browser,url,width,height,tid,classic){
  const touch=width<600;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('https://**/*',r=>r.abort());
    const button=(action,value)=>p.locator('[data-a="'+action+'"]'+(value==null?'':'[data-v="'+value+'"]')).first();
    const shot=async page=>{
      await p.evaluate(()=>document.fonts.ready);
      if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,page+'-'+width+'.png')});
      const [w,h]=await p.evaluate(()=>[document.scrollingElement.scrollWidth,document.scrollingElement.scrollHeight]);
      assert(w<=width+1&&(touch||h<=height+1),page+' '+w+'x'+h);
    };
    await p.goto(url);
    await button('tsGo','mode').click({timeout:120000});
    if(classic)await button('startView',1).click();
    await button('scnMode').click();
    await button('scnPick','league16').click({timeout:300000});
    assert.equal(await p.locator('.scn-club').count(),16);
    const selected=button('scnClub',tid);
    const name=(await selected.locator('b').first().innerText()).trim();
    assert(name);
    await selected.click();
    await p.fill('#gp-name','단장검수');
    await button('gpStart').click();
    await p.waitForFunction(()=>G&&!UI.title&&CUR_SLOT!=null&&meta().slots[CUR_SLOT]?.rev>0,null,{timeout:300000});
    const before=await p.evaluate(game);
    assert.equal(before.team,tid);
    assert.equal(before.name,name);
    assert.equal(before.clubs,16);
    assert.equal(before.story,'league16');
    assert.equal(before.owner,tid);
    assert.equal(before.newClub,tid>=10);
    assert.equal(before.goal,tid>=10?0.4:0.5);
    assert.deepEqual(before.expansion,[10,11,12,13,14,15].map(i=>[i,50]));
    assert.equal(new Set(before.players).size,before.players.length);
    await p.reload();
    const next=button('tsCont',before.slot);
    await next.waitFor({timeout:120000});
    await shot('continue');
    const label=await next.locator('span').textContent();
    assert.equal(label,name+' · '+await p.evaluate(d=>dstr(d),before.day));
    await next.click();
    await p.waitForFunction(()=>G&&!UI.title&&CUR_SLOT!=null,null,{timeout:120000});
    assert.deepEqual(await p.evaluate(game),before);
    await p.evaluate(()=>A.go('roster:list'));
    await shot('roster');
    const teams=await p.locator('[data-a=player]:visible').evaluateAll(rows=>rows.map(e=>G.players[e.dataset.v]?.team));
    assert(teams.length>0&&teams.every(t=>t===tid),'the visible players belong to the resumed club');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,name,before.players.length,'players, same club and save after Continue');
  }finally{await ctx.close();}
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    await play(browser,server.url,390,844,15,false);
    await play(browser,server.url,1366,768,0,true);
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
