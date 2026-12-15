/* Disposable worlds, real buttons and real games. GP_SITE=1 exercises the
   split production bundle. Set GP_SHOTS to keep the screenshots. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const packaged=process.env.GP_SITE==='1';

function startBoard(){
  DEMO.on=false;
  withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
  ovsWorldStart();wpsMigrate();
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
  UI.title=false;UI.trimHidden=true;G.day=G.cal.open-1;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);
  CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;localStorage.setItem(RP_CFG,'off');
  const m=gpPrepMail();
  A.gpPrepOpen();
  return m.id;
}
function inspect(){
  const issues=[], doc=document.scrollingElement;
  if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)issues.push('page '+doc.scrollWidth+'x'+doc.scrollHeight);
  for(const el of document.querySelectorAll('.gps-tools,.gps-sheet,.gps-wrap,.gps-sheet .list-sheet-body,.gps-sheet button,.gps-fields,.gps-foot,.gps-results,.gps-metric,.gps-mail,.gps-plan,.gps-opinion,.gps-when,.gps-links button')){
    if(!el.checkVisibility()||!el.clientWidth)continue;
    const rect=el.getBoundingClientRect(), id=el.dataset.cpick||el.className;
    if(rect.left<-.5||rect.right>innerWidth+.5||el.scrollWidth>el.clientWidth+1)issues.push([id,'width',el.clientWidth,el.scrollWidth]);
    if(el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+1)issues.push([id,'height',el.clientHeight,el.scrollHeight]);
  }
  const modal=document.querySelector('.gps-sheet');
  if(modal){
    const r=modal.getBoundingClientRect();
    if(r.top<-.5||r.bottom>innerHeight+.5)issues.push('dialog height');
    if(!modal.contains(document.activeElement))issues.push('no dialog focus');
  }
  return issues;
}
async function exercise(page,phone,tag){
  const $=s=>page.locator(s).first();
  const use=async q=>{
    if(!phone)return q.click();
    await q.scrollIntoViewIfNeeded();
    await q.tap();
  };
  const action=(k,v)=>use($('[data-a="'+k+'"]'+(v==null?'':'[data-v="'+v+'"]')+':visible'));
  const click=(k,v)=>use($('.gps-sheet [data-cpick="'+k+'"]'+(v==null?'':'[data-v="'+v+'"]')));
  const select=(key,v)=>$('.gps-sheet [data-gps="'+key+'"]').selectOption(String(v));
  const screen=async name=>{
    await page.waitForTimeout(100);
    if(process.env.GP_SHOTS)await page.screenshot({path:path.join(process.env.GP_SHOTS,tag+'-gp-'+name+'.png')});
    assert.deepEqual(await page.evaluate(inspect),[],tag+' '+name);
  };
  const close=()=>use($('[data-list-sheet-close]'));
  const pre=await page.evaluate(startBoard);
  await screen('meeting');
  await action('gpAnalyze');
  await screen('empty');
  assert.equal(await page.locator('.gps-empty').count(),1);
  await close();
  await action('gpBriefInbox');await action('mailJump',pre);
  await page.locator('.gps-mail').waitFor();
  await screen('pre');
  await action('gpMatchup',pre);
  await screen('opponent');
  assert.equal(await page.locator('.gps-opinion').count(),4);
  await click('adopt','runM');await click('adopt','runC');await click('adopt','penM');
  assert.equal(await page.locator('.gps-opinion.selected').count(),2);
  await screen('advice');
  await click('apply');
  assert.equal(await page.evaluate(()=>gpDraft().situ.every(r=>r.op===gpNextMatch().op)&&[...new Set(gpDraft().situ.map(r=>r.via))].join()==='runC,penM'&&!G.gplan),true);
  await action('gpPanel','summary');await screen('plan');
  assert.match(await $('.gpb-change').innerText(),/상황별 지시/);
  await action('gpReset');await action('gpPanel','tac');
  assert.equal(await page.locator('.gps-when').count(),8);
  await screen('tactics');
  for(const k of ['pr','ph','al','hook','ibb']){
    await action('gpSituation',k);await click('new');
    if(k==='hook')await select('pc',85);
    if(k==='al')await select('a','pull');
    await screen('editor-'+k);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog.gps-sheet').count(),0);
  }
  await action('gpSituation','st');await click('quick',0);await click('quick',1);
  await click('up',1);await click('toggle',0);await click('toggle',0);
  await click('new');await select('score','protect');await select('arm','rp');await select('from',7);
  await select('to',6);await select('outs','lt2');
  assert.equal(await $('[data-cpick=keep]').isDisabled(),true);
  await select('to',9);await select('on','first');await select('bat','top');await select('hand','R');
  await screen('rule');
  await click('keep');await click('edit',2);await select('a','less');await click('keep');
  await screen('priority');
  await click('apply');
  assert.equal(await page.evaluate(()=>gpDraft().situ[0]?.a==='ban'&&gpDraft().situ[2]?.arm==='rp'&&gpDraft().situ[2]?.a==='less'&&!G.gplan),true);
  await action('gpSituation','bu');await click('quick',0);await click('apply');
  await action('gpSituation','cl');await screen('closer');await click('quick',0);await click('apply');
  await action('gpLibrary');await screen('library');await click('new');
  await click('write');await page.locator('.gps-alert').waitFor();
  const name='후반 & 역전 <야구>';
  await $('[data-gps-name]').fill(name);await use($('[data-gps-roster]'));
  await screen('save');await click('write');
  await page.locator('.gps-book[data-v="u1"]').waitFor();
  assert.equal(await page.evaluate(()=>!!gpBooks()[0]?.players&&!G.gplan),true);
  assert.equal(await $('.gps-book[data-v="u1"] b').textContent(),name);
  await screen('named');
  await click('preview','pen');await screen('bullpen');await click('load','pen');
  assert.equal(await page.evaluate(()=>gpDraft().pc===90&&gpDraft().late===1&&!G.gplan),true);
  await action('gpLibrary');await click('preview','u1');await screen('restore');
  await use($('[data-gps-roster]'));await click('load','u1');
  assert.equal(await page.evaluate(()=>gpDraft().situ.length),5);
  await action('gpPanel','summary');await screen('review');
  await action('gpSend');
  assert.equal(await page.evaluate(()=>G.gplan?.L?.situ?.length),5);
  const match=await page.evaluate(()=>{
    G.stops=[];G.evs=[];UI.fromMail=null;withRng(6023,()=>processDay());
    const m=G.mail.find(x=>x.gpBrief?.type==='post');
    if(!m||G.gpLedger?.games.length!==1)throw Error('expected one game');
    A.gpPrepOpen();
    return {id:m.id,body:m.body,tid:G.user,hand:gpTrends().games[0].h};
  });
  assert.ok(match.body.includes(name)&&match.body.includes('상황 · '));
  await action('gpBriefInbox',match.id);await page.locator('.gps-mail').waitFor();
  await screen('post');
  assert.match(await $('.gps-events').innerText(),/5개 중/);
  assert.equal(await page.locator('.gps-events .gps-event').count(),5);
  if(tag.startsWith('1366')||tag.startsWith('390')){
    const before=await page.evaluate(async()=>{
      if(!await saveCurrentConfirmed())throw Error(SAVE_ERR||'unconfirmed slot');
      return JSON.stringify([G.gpBooks,G.gplan.L.situ,G.gpLedger]);
    });
    if(packaged)await openSiteGame(page,page.url());
    else{
      await page.reload();
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:45000});
    }
    const after=await page.evaluate(id=>{
      if(!G||!G.gplan?.L?.situ)throw Error('missing saved situation rules');
      UI.title=false;UI.patchClosed=true;UI.trimHidden=true;
      A.gpBriefInbox(id);
      return JSON.stringify([G.gpBooks,G.gplan.L.situ,G.gpLedger]);
    },match.id);
    assert.equal(after,before,'confirmed slot lost playbooks, agreement or seasonal decisions');
    await screen('from-save');
  }
  await action('gpAnalyze',match.id);
  await screen('analysis-1');
  assert.equal(await page.locator('.gps-metric').count(),8);
  await close();
  const visible=await page.evaluate(()=>{
    const g=G.games[0];G.live={i:0,upto:0};spoilNews();
    A.gpAnalyze(); const count=document.querySelectorAll('.gps-sheet').length;
    delete G.live;spoilNews();
    A.gpPrepOpen();
    return count;
  });
  assert.equal(visible,0,'analysis over a live game');
  if(tag.startsWith('1366')||tag.startsWith('390')){
    await page.evaluate(()=>{
      const opps=G.teams.filter(t=>t.id!==G.user).map(t=>t.id);
      for(let i=0;i<31;i++){
        const [h,a]=i%2?[opps[i%opps.length],G.user]:[G.user,opps[i%opps.length]];
        if(i%6===0)gpSubmit(gpBookLoad(gplDefault(),gpBookList()[1+i/6%4]));
        const raw=withRng(93100+i,()=>simGame(G.day,h,a,false));
        const rec=gameRecord(G.day,h,a,raw,'정규시즌');
        gpRecordFacts(rec);
      }
    });
  }
  await action('gpAnalyze');await screen('analysis');
  await click('range',30);
  const count=await page.evaluate(()=>gpTrends(30).n);
  assert.equal(await page.locator('.gps-chart i').count(),count);
  await click('range',0);await screen('season');
  await select('name','0');await select('hand',match.hand);await screen('filter');
  await click('range',10);await click('adjust');
  assert.ok((await $('.gps-sheet h2').innerText()).includes('상황별 지시'));
  await close();
  await action('gpLibrary');await click('preview','u1');await click('delete','u1');await click('back');
  assert.equal(await page.evaluate(()=>gpBooks().length),1);
  await click('preview','u1');await click('delete','u1');await click('erase','u1');await close();
  assert.equal(await page.evaluate(()=>gpBooks().length===0&&gpTrends(0).games.some(g=>g.name.includes('후반'))),true);
  await screen('finish');
}
(async()=>{
  const server=packaged?await startSiteServer(path.resolve(__dirname,'../site')):await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--disable-webgl']});
    for(const [w,h] of [[1366,768],[390,844],[320,568],[844,390],[768,1024],[1024,768]]){
      if(process.env.WIDTHS&&!process.env.WIDTHS.split(',').includes(String(w)))continue;
      const phone=w<900, tag=w+'x'+h, errors=[];
      const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone});
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        if(m.type()==='error'&&!/Failed to load resource|THREE\.WebGLRenderer/.test(m.text()))errors.push(m.text());
      });
      await page.route('https://**/*',r=>r.abort());
      try{
        if(packaged)await openSiteGame(page,server.url);
        else await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:35000});
        await exercise(page,phone,tag);
        assert.deepEqual(errors,[],tag+' browser errors');
        console.log('PASS '+tag+' tactics, priorities, opponent advice, save/load and season analysis');
      }catch(e){
        if(process.env.GP_SHOTS)await page.screenshot({path:path.join(process.env.GP_SHOTS,tag+'-failed.png')});
        if(errors.length)console.error(errors.slice(0,3));
        throw e;
      }finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
