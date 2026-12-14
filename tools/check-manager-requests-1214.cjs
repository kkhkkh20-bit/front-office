/* New-game and real touch flows. Only the disposable league is modified.
   SITE=1 node tools/check-manager-requests-1214.cjs site */
const assert=require('node:assert/strict'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const {layout}=require('./check-savant-staff-talk-1214.cjs');
function setup(){
  const m=G.mgr[G.user],D=mgrOffice;
  m.rel=85;G.grants=[];
  const ps=playersOf(G.user).filter(p=>!hideOvr(p)&&D.canWatch(p,G.user)&&!p.promise&&!p.sqUp&&!rpLive(p));
  const [p,q,r]=ps.filter(p=>!D.complaint(p,G.user)?.block);
  q.mor=33;q.sqD=4;q.sqMt0=null;q.grv={pt:8};
  r.mor=37;r.grv={sal:8};
  p.name='관찰 <유망주> & "선수"';
  A.go('staff:mgr');A.meetOpen('mgr');
  return {id:p.id,care:q.id,salary:r.id};
}
function market(){
  A.meetClose();
  G.day=dnum(G.year,12,7);
  G.grants=[];G.mgr[G.user].rel=85;
  for(const x of playersOf(G.user).filter(p=>!p.e1&&!p.ys&&!p.foreign).slice(0,12))x.team=null;
  const ps=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.ys&&!p.foreign&&!p.prospect&&!p.arch).slice(0,5);
  for(const p of ps){p.faFrom=p.team;p.team=null;p.faGrade='C';p.ask={annual:500,years:2};}
  G.fa={pool:ps.map(p=>p.id),offers:{},ai:{},open:true,openDay:G.day,closed:false,results:[],cap:3,outN:{},y0:G.year};
  const list=ownWhyFA().filter(p=>!mgrOffice.supportWhy(G.user,'fa',p.id));
  const extra=ps.find(p=>!list.includes(p)&&!mgrOffice.supportWhy(G.user,'fa',p.id));
  if(list.length!==3||!extra)throw Error('no FA recipients');
  list.unshift(extra);
  A.go('staff:mgr');A.meetOpen('mgr');
  return list.map(x=>x.id);
}
async function check(app,width){
  const touch=width<700,{page:p,errors}=await app.prepare(width,touch?844:768);
  try{
    p.setDefaultTimeout(12000);
    const {id,care,salary}=await p.evaluate(setup);
    const button=v=>p.locator(`[data-a="meetDo"][data-v="${v}"]`);
    const press=async e=>{
      if(touch)await e.tap();else await e.click();
      await p.waitForTimeout(460);
    };
    const desk=async v=>{await press(button('desk:'+v));await p.evaluate(layout);};
    const choose=async id=>{
      await p.locator('[data-a=deskPlayer]').selectOption(String(id));await p.waitForTimeout(450);
      await p.evaluate(layout);
    };
    const close=()=>press(p.locator('.meet-page [data-a=meetClose]'));
    const checkMode=async v=>assert.equal(await button('desk:mode:'+v).getAttribute('aria-pressed'),'true');
    await checkMode('tree');
    assert.equal(await button('pitch').count(),0);
    await p.evaluate(()=>{
      window.preview=JSON.stringify(G);window.prevRand=FO_RNG;
      FO_RNG=()=>{throw Error('main RNG used for menu');};
    });
    const preview=p.locator('.mt-agenda .mt-lead').first();
    await press(preview);
    const panel=await p.evaluate(()=>UI.meet.panel);
    assert.ok(['watch','help'].includes(panel));
    assert.equal(await p.evaluate(()=>mgrOffice.desk(G.user)),null,'a lead committed an action');
    await desk('go:'+panel);if(panel==='help')await desk('go:care');await desk('go:home');
    await desk('go:game');assert.equal(await button('pitch').count(),1);
    await desk('go:home');await desk('go:market');assert.equal(await button('young').count(),1);
    await desk('go:home');await desk('mode:all');await checkMode('all');
    assert.equal(await button('pitch').count(),1);await desk('mode:tree');
    await desk('go:watch');await choose(id);
    assert.equal(await p.locator('.mt-opts 유망주').count(),0,'unescaped option');
    assert.ok(await p.evaluate(()=>JSON.stringify(G)===window.preview),'navigation changed the save');
    await p.evaluate(()=>{FO_RNG=window.prevRand;delete window.preview;});
    await desk('start:'+id);
    assert.equal(await button('desk:finish:'+id).count(),0);
    await close();
    const report=await p.evaluate(id=>{
      const a=mgrOffice.watches(G.user)[0];
      if(a.due-G.day!==7)throw Error('wrong date');
      G.day=a.due;cmDaily();cmDaily();
      const notes=G.mail.filter(x=>x.acts?.some(a=>a.v==='mgr|desk:inbox:'+id));
      A.mailJump(notes[0].id);
      return notes.length;
    },id);
    assert.equal(report,1);
    await press(p.getByRole('button',{name:'관찰 보고 듣기'}).last());
    await desk('finish:'+id);
    assert.match(await p.locator('.mt-log').innerText(),/다시 본 잠재력/);
    assert.ok(await p.evaluate(id=>{
      const p=G.players[id],r=mgrOffice.report(p,G.user);
      return r&&r.read.sd<r.first.sd&&mgrOpinion(p).includes('집중 관찰')&&
        potEstBox(p,{ofp:r.first.fut,sd:r.first.sd,cur:r.read.cur}).includes('집중 관찰');
    },id),'missing player report');
    await desk('result:'+id);await desk('go:watch');await desk('go:home');
    if(await button('desk:go:tips').count())await desk('go:tips');
    await press(button('room:choose'));
    await p.locator('[data-a="roomPlayer"]').selectOption(String(id));
    await p.waitForTimeout(480);await desk('drill:stats');
    await press(button('room:stats'));await p.evaluate(layout);
    await desk('drill:back');await press(button('room:exit'));
    await desk('go:care');await desk('go:help');await choose(salary);
    assert.equal(await p.locator('[data-v^="desk:give:"]').count(),0);
    assert.match(await p.locator('.mt-brief').innerText(),/연봉/);
    await desk('go:help');await choose(care);
    await desk('give:role:'+care);
    assert.ok(await p.evaluate(id=>G.players[id].mor>33&&mgrOffice.limit(G.user)===G.day+7,care));
    await desk('go:pep');assert.equal(await button('desk:give:low').count(),0);
    await close();
    await p.evaluate(()=>{G.day+=7;A.meetOpen('mgr');});
    await checkMode('tree');await desk('go:care');await desk('go:pep');await desk('give:low');
    assert.ok(await p.evaluate(id=>G.players[id].mor>=40&&G.players[id].grv.sal===8,salary));
    await desk('go:home');await desk('recent');
    assert.match(await p.locator('.mt-l.them').last().innerText(),/집중 관찰|관찰을 마쳤/);
    await desk('go:fund');await desk('fund:fac');
    await press(button('desk:owner'));
    const form=p.locator('.ow-fund');
    assert.match(await form.innerText(),/감독 동의/);
    assert.ok(await p.evaluate(()=>UI.ow.k==='fac'&&!G.grants.length&&!UI.meet&&mgrOffice.active(G.user).k==='fac'));
    const rect=await form.locator('[data-a=owGo]').boundingBox();
    assert.ok(rect.y>0&&rect.y+rect.height<=(touch?844:768),'grant request inaccessible');
    await press(form.locator('[data-a=owAmt]').nth(1));
    assert.equal(await p.evaluate(()=>G.grants.length),0);
    await press(form.locator('[data-a=owGo]'));
    assert.ok(await p.evaluate(()=>G.grants.length===1&&G.grants[0].pur.k==='fac'&&G.grants[0].mgrPoints>=5&&!mgrOffice.active(G.user)));
    await p.evaluate(()=>{A.go('staff:mgr');A.meetOpen('mgr');});
    const [b,a]=await p.evaluate(market);
    await desk('go:fund');await choose(b);
    assert.equal(await p.evaluate(()=>mgrOffice.active(G.user)),null,'selection consumed the only endorsement');
    await desk('fund:fa:'+b);
    assert.ok(await p.evaluate(id=>pitchCard(G.players[id]).includes('감독 동의'),b),'player pitch omits support');
    await press(button('desk:owner'));
    assert.equal(await p.evaluate(()=>UI.ow.pid),b,'wrong FA');
    assert.match(await form.innerText(),/감독 동의/);
    await press(form.locator(`[data-a=owPid][data-v="${a}"]`));
    assert.doesNotMatch(await form.innerText(),/감독 동의/);
    await press(form.locator(`[data-a=owPid][data-v="${b}"]`));
    await press(form.locator('[data-a=owGo]'));
    assert.ok(await p.evaluate(id=>G.grants[0]?.pur?.pid===id&&G.grants[0].mgrPoints>0&&!mgrOffice.active(G.user),b));
    await p.evaluate(layout);
    assert.ok(await p.evaluate(id=>!pitchCard(G.players[id]).includes('감독 동의'),b),'spent approval still on FA screen');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'grouped/list, report mail, frozen read, player opinion, protected claims, care and pep, facility + FA grants');
  }finally{
    if(errors.length)console.error(errors.slice(0,3));
    await p.close();
  }
}
if(require.main===module)(async()=>{
  const app=await reviewBrowser(process.argv[2]||path.resolve(__dirname,'../index.html'),{site:!!process.env.SITE});
  try{for(const width of (process.env.WIDTHS||'1366,390').split(',').map(Number))await check(app,width);}
  finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
