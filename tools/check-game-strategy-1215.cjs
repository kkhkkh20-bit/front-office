/* Disposable worlds, real buttons and real games. GP_SITE=1 exercises the
   split production bundle. GP_SERIES=1 checks regular series and GP_FALL=1
   checks postseason delivery. Set GP_SHOTS to keep the screenshots. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const packaged=process.env.GP_SITE==='1';

function startBoard(mode='game'){
  DEMO.on=false;
  withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
  ovsWorldStart();wpsMigrate();
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
  UI.title=false;UI.trimHidden=true;G.day=G.cal.open-1;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);
  if(mode==='series'){
    const schedule=teamGames(G.user,G.cal.open,18);
    const i=schedule.findIndex((g,i)=>g.op!==schedule[i-1]?.op&&g.op===schedule[i+1]?.op&&g.op===schedule[i+2]?.op&&g.op!==schedule[i+3]?.op&&g.d+2===schedule[i+2].d);
    if(i<0)throw Error('no three-game series on calendar');
    G.day=schedule[i].d-1;G.noRain=true;
  }else G.gpMailMode='game';
  CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;localStorage.setItem(RP_CFG,'off');
  const m=gpPrepMail();
  A.gpPrepOpen();
  return m.id;
}
function setupFall(mode='series'){
  const me=G.user, all=G.teams.map(t=>t.id).filter(t=>t!==me), [champ,op,low,other,...tail]=all;
  const order=[champ,me,op,low,other,...tail].map((tid,i)=>({tid,w:85-i,l:59+i,t:0}));
  G.day=G.cal.end+1;G.noRain=true;G.gpMailMode=mode;
  G.mail=[];G.evs=[];G.stops=[];G.games=[];delete G.gpSeries;delete G.gpLedger;
  const d=G.day+1, series=mkSeries('po',me,op,d);
  G.ps={y:G.year,names:psNameSnapshot(G.year),seeds:order.map(r=>r.tid).slice(0,5),order,
     res:{wc:[low,other,1,0],spo:[op,low,3,2]},round:'po',cur:series,done:false,tbq:[]};
  const pre=gpPrepMail();
  if(!pre?.gpBrief?.playoff||pre.gpBrief.series?.starts.length!==5)throw Error('failed to prepare first game '+pre?.subj);
  return pre.id;
}
function playFallDay(seed){
  const s=G.ps.cur, k=s.gi;
  if(s.round!=='po'||!s.days[k])throw Error('no more games');
  G.stops=[];G.evs=[];G.res=null;
  G.day=s.days[k];
  withRng(seed,()=>psDay(G.day));
  const now=G.games[0];
  if(!now||now.day!==G.day||k===s.gi)throw Error('playoff did not advance '+G.day);
  const end=G.ps.cur!==s;
  const post=G.mail.filter(m=>m.gpBrief?.type==='post'&&m.sgid===now.gid);
  if(post.length!==1||!post[0].gpBrief.playoff||!!post[0].gpBrief.roundup!==end)throw Error('wrong review delivery for '+now.gid);
  if(mailImportance(post[0])!=='important'||post[0].imp)throw Error('priority');
  if(!end){
    G.day=s.days[s.gi]-1;
    const n=gpPrepMail();
    if(!n?.gpBrief?.playoff||n.gpBrief.playoff.no!==s.gi+1||!n.gpBrief.series?.single||mailImportance(n)!=='important')throw Error('bad follow-up mail');
    if(gpPrepMail())throw Error('duplicate');
  }
  return {end,post:post[0].id,game:now.gid,no:k+1,roundup:post[0].gpBrief.roundup?.earlier.length};
}

function inspect(){
  const issues=[], doc=document.scrollingElement;
  if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)issues.push('page '+doc.scrollWidth+'x'+doc.scrollHeight);
  for(const el of document.querySelectorAll('.gpx-fall-links,.gpx-fall-links .btn,.gpx-fall-total,.gpx-fall-prior .btn,.gps-tools,.gps-sheet,.gps-wrap,.gps-sheet .list-sheet-body,.gps-sheet button,.gps-fields,.gps-foot,.gps-results,.gps-metric,.gps-mail,.gps-plan,.gps-opinion,.gps-when,.gps-links button,.gpx-report,.gpx-games,.gpx-starter,.gpx-games button,.gpx-delivery,.gpx-delivery button')){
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
  if(process.env.GP_FALL==='1'){
    await page.evaluate(startBoard,'game');
    const id=await page.evaluate(setupFall,phone?'game':'series');
    const delayed=tag.startsWith('320x');
    if(delayed)await page.evaluate(id=>{
      const s=G.ps.cur;
      for(let i=0;i<2;i++){
        G.day=s.days[s.gi];psShiftDays(s,1);
        const updated=gpPrepMail();
        if(updated?.id!==id||updated.gpBrief.d!==G.day+1||G.mail.filter(m=>m.gpBrief).length!==1)throw Error('postponement created duplicate mail');
      }
    },id);
    const show=async tab=>{
      await page.evaluate(t=>{
        UI.fromMail=null;UI.ibOpen=null;UI.mailFocus=null;UI.ibSel=null;
        if(t==='home')A.go('home');
        else A.inbox();
      },tab);
      await $('.ps-main').waitFor();
    };
    const links=()=>page.locator('.ps-main .gpx-fall-links button:visible');
    await show('home');
    await screen('fall-home');
    assert.equal(await links().count(),1);
    assert.equal(await links().first().getAttribute('data-v'),id);
    await use(links().first());
    await $('.gpx-fall-head').waitFor();
    await screen('fall-first');
    if(delayed)assert.match(await page.locator('body').innerText(),/일정 변경/);
    assert.equal(await page.locator('.gpx-starter').count(),5);
    const first=await page.evaluate(playFallDay,62000);
    assert.equal(first.end,false);
    const hidden=await page.evaluate(r=>{
      const day=G.day;
      G.day=G.games[0].day;
      G.live={i:0,upto:0};spoilNews();
      const box=psMainCard();
      const leak=box.includes('gpx-fall-links')||!!mailById(r.post);
      delete G.live;spoilNews();G.day=day;
      return leak;
    },first);
    assert.equal(hidden,false,'a hidden result leaked');
    const legacy=await page.evaluate(()=>{
      const messages=G.mail.filter(m=>m.gpBrief);
      const before=messages.map(m=>m.gpBrief);
      try{
        for(const m of messages){
          const {playoff,series,...old}=m.gpBrief;
          m.gpBrief=old;
        }
        const node=document.createElement('div');
        node.innerHTML=psMainCard();
        const initial=[...node.querySelectorAll('.gpx-fall-links button')].map(el=>el.textContent);
        const wrongRound=gpFallLinks(psMainData().g,'tb');
        const other=G.teams.filter(t=>t.id!==G.user);
        const otherClub=gpFallLinks({...psMainData().g,h:other[0].id,a:other[1].id},'po');
        return {initial,wrongRound,otherClub};
      }finally{messages.forEach((m,i)=>m.gpBrief=before[i]);}
    });
    assert.deepEqual(legacy,{initial:['2차전 준비','1차전 복기'],wrongRound:'',otherClub:''});
    await show('inbox');
    await screen('fall-inbox');
    assert.deepEqual(await links().allTextContents(),['2차전 준비','1차전 복기']);
    await use(links().first());
    await $('.gpx-fall-head').waitFor();
    await screen('fall-next');
    assert.equal(await page.locator('.gpx-starter').count(),1);
    assert.match(await $('.gpx-team').innerText(),/직전 경기/);
    assert.match(await $('.gpx-team').innerText(),/우리 불펜/);
    await show('home');
    assert.equal(await links().count(),2);
    await use(links().last());
    await $('.gpx-fall-head').waitFor();
    assert.match(await $('.gpx-fall-head').innerText(),/1차전/);
    await screen('fall-report');
    let end=first;
    for(let i=1;i<12&&!end.end;i++)end=await page.evaluate(playFallDay,62000+i);
    await page.evaluate(out=>{
      const mail=G.mail.filter(m=>m.gpBrief?.playoff);
      if(!out.end||mail.length!==out.no*2||mail.some(m=>m.imp||mailImportance(m)!=='important'))throw Error('wrong playoff mail count or priority');
      if(G.stops.some(m=>m.gpBrief)||gpTrends(0).n!==out.no)throw Error('duplicate stats or stops');
      A.gpBriefInbox(out.post);
    },end);
    await $('.gpx-fall-total').waitFor();
    assert.equal(end.roundup,end.no-1);
    await use($('.gpx-fall-total>summary'));
    await screen('fall-final');
    const linksBefore=page.locator('.gpx-fall-prior>.btn');
    assert.equal(await linksBefore.count(),end.no-1);
    await use(linksBefore.first());
    await $('.gpx-fall-head').waitFor();
    assert.match(await $('.gpx-fall-head').innerText(),/1차전/);
    assert.equal(await $('.gpx-fall-total').count(),0);
    // Single-game reports dispatch box actions through the inbox footer.
    await use(page.locator('.ibm-acts button').filter({hasText:'박스스코어'}).first());
    await page.locator('#sheet .gpb-box-review').waitFor();
    assert.equal(await page.evaluate(()=>G.games[UI.game]?.gid),first.game);
    return;
  }
  if(process.env.GP_SERIES==='1'){
    const pre=await page.evaluate(startBoard,'series');
    const {id:starter,hand}=await page.evaluate(id=>{
      const q=mailById(id)?.gpBrief?.series;
      if(q?.starts.length!==3||new Set(q.starts.map(x=>x.id)).size!==3)throw Error('invalid series '+JSON.stringify(q?.starts));
      return q.starts[0];
    },pre);
    const original=await page.evaluate(()=>{
      const s=gpSeriesLive(), first={...s.expected[0]};
      Object.assign(s.expected[0],{id:0,name:'이전 선발'});
      render();
      return first;
    });
    assert.equal(await $('.gpb-hero .warn').textContent(),'예상 선발 변경');
    await action('gpMatchup');await screen('series-change');
    assert.match(await $('.gpx-starter .warn').textContent(),/이전 선발 → 현재 예상 /);
    await close();
    await page.evaluate(first=>{gpSeriesLive().expected[0]=first;render();},original);
    await action('gpBriefInbox');await action('mailJump',pre);
    await page.locator('.gpx-report').waitFor();await screen('series-inbox');
    assert.equal(await page.locator('.gpx-starter').count(),3);
    await action('gpDelivery','game');
    assert.equal(await page.evaluate(()=>gpSeriesLive().mode==='series'&&gpMailMode()==='game'),true,'changed the open series');
    await action('gpDelivery','series');
    await action('gpMatchup',pre);await screen('series-club');
    assert.equal(await page.locator('.gpx-starter').count(),3);
    const sides=await page.evaluate(()=>{
      const series=gpSeriesPreview(gpNextMatch(),gpDraft());
      return Object.values(gpSeriesOrders(series,gpDraft())).map(x=>({hand:x.hand,line:x.line}));
    });
    const bat=sides.find(q=>q.hand===hand);
    const order=$('.gps-sheet [data-cpick="order"][data-v="'+hand+'"]');
    const changed=await order.isEnabled();
    if(changed){
      await use(order);
      assert.equal(await order.getAttribute('aria-pressed'),'true');
      await use(order);
      assert.equal(await order.getAttribute('aria-pressed'),'false');
      await use(order);
    }
    await click('starter',0);await click('starter',1);
    await screen('series-starters');
    assert.equal(await page.locator('[data-cpick=starter][aria-pressed=true]').count(),2);
    await click('view','opinions');await click('adopt','penM');
    await click('view','series');await click('line',hand);
    assert.ok(await page.evaluate(([x,h])=>!G.gplan&&UI.gpH===h&&UI.gpPanel==='line'&&gpDraft().situ.length===3&&gpDraft().situ.some(q=>q.vs===x),[starter,hand]));
    assert.deepEqual(await page.evaluate(h=>gpDraft()['ln'+h],hand),bat.line,'series batting order');
    await action('gpPanel','tac');
    await action('gpSituation','st');await click('edit',1);
    await screen('series-direct');
    assert.equal(await $('[data-gps=vs]').inputValue(),String(starter));
    await select('a','ban');await select('from',6);await click('keep');await click('apply');
    await action('gpPanel','summary');await action('gpSend');
    assert.equal(await page.evaluate(()=>G.gplan?.L?.situ?.length),3);
    assert.ok(await page.evaluate(([x])=>G.gplan.L.situ.filter(r=>r.via==='series').length===1&&G.gplan.L.situ.some(r=>r.vs===x&&!r.via),[starter]),'edited starter rule must persist');
    const first=await page.evaluate(id=>{
      UI.fromMail=null;G.stops=[];G.evs=[];
      withRng(62681,()=>processDay());
      A.gpBriefInbox(id);
      return {games:G.gpLedger?.games.length,mail:G.mail.filter(m=>m.gpBrief).length,live:gpSeriesContains(mailById(id).gpBrief)};
    },pre);
    assert.deepEqual(first,{games:1,mail:1,live:true});
    assert.equal(await page.locator('.gpx-games>details').count(),1);
    await screen('series-active');
    if(tag.startsWith('390')||tag.startsWith('1366')){
      const save=await page.evaluate(async()=>{
        if(!await saveCurrentConfirmed())throw Error(SAVE_ERR||'unconfirmed series');
        return JSON.stringify(G.gpSeries);
      });
      if(packaged)await openSiteGame(page,page.url());
      else{
        await page.reload();
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:45000});
      }
      assert.equal(await page.evaluate(()=>{UI.title=false;UI.patchClosed=true;UI.trimHidden=true;return JSON.stringify(G.gpSeries);}),save,'mid-series save');
    }
    const end=await page.evaluate(id=>{
      for(let i=1;i<3;i++){G.stops=[];G.evs=[];G.res=null;withRng(62681+i,()=>processDay());}
      const m=G.mail.filter(x=>x.gpBrief?.type==='post');
      if(m.length!==1||m[0].gpBrief.series?.games.length!==3)throw Error('missing final series '+JSON.stringify(m.map(x=>[x.subj,x.gpBrief?.series?.games.length])));
      const r=m[0];
      const kept=G.gplan?.L?.situ||[];
      if(kept.length!==2||kept.some(q=>q.via==='series')||!kept.some(q=>q.vs!=null&&!q.via)||!kept.some(q=>q.via==='penM'))throw Error('series quick calls expired incorrectly');
      if(!r.gpBrief.rows.some(row=>row[0]==='상대 선발 공략'&&row[1].includes('구원')))throw Error('missing starter split');
      const parts=r.gpBrief.series.games, g=parts[0];
      const ids=G.gpLedger.games.map(q=>q.id).reverse();
      const detail=parts.find(q=>q.detail.reel.length);
      if(!detail||JSON.stringify(parts.map(x=>x.gid))!==JSON.stringify(ids))throw Error('series ids');
      const token=r.id+'~'+detail.gid;
      G.live={i:0,upto:0};spoilNews();
      if(mailById(r.id)||gpSeriesMail(token)||gpMailGames(mailById(id)).length)throw Error('end result visible during live play');
      delete G.live;spoilNews();
      if(gpSeriesContains(mailById(id).gpBrief)||!gpSeriesMail(token)||gpSeriesMail(r.id+'~1000000'))throw Error('review permissions or pre status');
      A.gpBriefInbox(r.id);
      return {id:r.id,play:detail.gid,token,cue:detail.detail.reel[0]};
    },pre);
    await page.locator('.gpx-games>details').first().waitFor();
    await screen('series-end');
    assert.equal(await page.locator('.gpx-games>details').count(),3);
    const detail=$('.gpx-games>details[data-k="gp-series:'+end.token+'"]');
    await use(detail.locator('summary').first());
    await screen('series-detail');
    await action('gpReviewBox',end.token);
    await page.locator('#sheet .gpb-box-review').waitFor();
    assert.equal(await page.evaluate(()=>G.games[UI.game]?.gid),end.play);
    await page.evaluate(()=>{closeSheets();render();});
    if(tag.startsWith('1366')||tag.startsWith('390')){
      if(!await detail.evaluate(el=>el.open))await use(detail.locator('summary').first());
      await action('gpReplay',end.token);
      await page.locator('.match-dashboard').waitFor();
      assert.equal(await page.evaluate(()=>G.games[UI.cast.g].gid),end.play);
      await action('castReturn');
      await page.locator('.gpx-games').waitFor();
    }
    await action('gpAnalyze',end.id);
    await screen('series-stats');
    assert.equal(await page.locator('.gps-chart i').count(),3);
    const actual=await page.evaluate(()=>G.gpLedger.games.at(-1).sp);
    await select('sp',actual.id);
    assert.match(await $('.gps-tip').innerText(),new RegExp(actual.n));
    await screen('series-pitcher');
    await select('sp','');
    await click('review',end.token);
    assert.equal(await detail.evaluate(el=>el.open),true);
    assert.equal(await page.evaluate(()=>gpTrends(0).n),3);
    return;
  }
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
        console.log('PASS '+tag+(process.env.GP_FALL==='1'?' playoff games, team links and round summary':process.env.GP_SERIES==='1'?' series scouting, reports and game replay':' tactics, priorities, opponent advice, save/load and season analysis'));
      }catch(e){
        if(process.env.GP_SHOTS)await page.screenshot({path:path.join(process.env.GP_SHOTS,tag+'-failed.png')});
        if(errors.length)console.error(errors.slice(0,3));
        throw e;
      }finally{await page.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
