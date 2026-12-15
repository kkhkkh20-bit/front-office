/* Run after node tools/build-site.cjs. Synthetic local game only. */
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const out=process.env.PLAYER_SEARCH_OUT;
if(out)fs.mkdirSync(out,{recursive:true});

function season(){
  DEMO.on=false;
  withRng(1280,()=>{buildWorld({});claimTeam(6);});
  ovsWorldStart();wpsMigrate();
  G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];
  UI.title=false;UI.trimHidden=true;G.entryY=G.year;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open+15;G.sea.y=G.year;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);
  A.go('league:gg');
  const players=Object.values(G.players).filter(p=>p.team!=null&&!p.prospect);
  const unseen=players.filter(p=>p.team!==G.user&&scoutReport(p).unseen&&!p.e1);
  return {total:players.length,other:players.filter(p=>p.team!==G.user).length,
    unseen:unseen.length,id:unseen.find(p=>p.isP&&!p.ys)?.id??unseen[0]?.id};
}
function checkRows(){
  const errors=[],rows=[...document.querySelectorAll('.pd-list tbody [data-rowtap]')];
  const all=new Set(rows.map(e=>e.dataset.v));let previous=Infinity;
  for(const row of rows){
    const p=G.players[row.dataset.v],value=+row.querySelector('.pd-cur').textContent;
    if(p.team==null||p.prospect||value!==(p.team===G.user?dv(ovr(p)):dv(Math.round(ovr(p))))||value>previous)errors.push([p.id,'current',value]);
    previous=value;
    const raw=scoutReport(p);
    if(raw.ofp==null&&row.querySelector('.pd-pot .pst'))errors.push([p.id,'potential']);
    const cells=[...row.querySelectorAll('.pd-ability b')].map(e=>e.textContent);
    const keys=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
    if(keys.some((k,i)=>cells[i]!==String(dv(p.r[k]))))errors.push([p.id,'tool',cells]);
    if(p.isP&&parseFloat(cells[3])!==veloOf(p))errors.push([p.id,'velocity',cells]);
  }
  return {count:all.size,rows:rows.length,errors:errors.slice(0,5)};
}
function layout(){
  const bad=[],el=q=>document.querySelector(q);
  for(const q of ['html','body','main','.pdir','.pd-bar','.pd-list']){
    const x=el(q);
    if(x.scrollWidth>x.clientWidth+2||(q!=='.pd-list'&&x.scrollHeight>x.clientHeight+2))bad.push([q,x.clientWidth,x.scrollWidth,x.clientHeight,x.scrollHeight]);
  }
  const t=el('.pd-list'),box=t.getBoundingClientRect();
  if(t.clientHeight<130||box.bottom>innerHeight+1)bad.push(['list',box.top,box.bottom]);
  for(const c of document.querySelectorAll('.pd-bar button,.pd-bar input,.pd-bar select')){
    if(!c.offsetWidth)continue;
    if(c.getBoundingClientRect().right>box.right+2||c.scrollWidth>c.clientWidth+2)bad.push([c.outerHTML.slice(0,60),c.scrollWidth,c.clientWidth]);
  }
  return bad;
}

async function check(browser,url,phone){
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1366,height:768},hasTouch:phone,isMobile:phone});
  const err=[];page.on('pageerror',e=>err.push(e.message));
  page.setDefaultTimeout(30000);
  const find=s=>page.locator(s),act=(k,v)=>find('.pdir [data-a="'+k+'"]'+(v?'[data-v="'+v+'"]':'')),
    ev=(fn,arg)=>page.evaluate(fn,arg),rows=find('.pd-list tbody [data-rowtap]'),
    pick=(k,v)=>find('.pd-bar [data-pd="'+k+'"]').selectOption(v),
    sheet=k=>find('.pd-filters [name="'+k+'"]'),
    click=el=>phone?el.tap():el.click();
  const next=()=>ev(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res(true)))));
  const shot=async name=>{
    await next();
    if(!out)return;
    if(!phone)await page.mouse.move(0,0);
    await page.screenshot({path:path.join(out,name+(phone?'-mobile':'-pc')+'.png')});
  };
  try{
    await page.route('https://**/*',r=>r.abort());
    await openSiteGame(page,url);
    const sample=await ev(season);
    assert(sample.total>600&&sample.unseen>0&&sample.id!=null,JSON.stringify(sample));
    await click(find('[data-global-search-toggle]'));
    await shot('entry');
    await click(find('.gsearch-all'));
    await rows.first().waitFor();
    assert(!(await find('[data-global-search-panel]').isVisible()));
    assert.deepEqual(await ev(checkRows),{count:sample.total,rows:sample.total,errors:[]});
    assert.deepEqual(await ev(layout),[]);
    await shot('directory');
    const bottom=await find('.pd-list').evaluate(async l=>{
      l.scrollTop=l.scrollHeight;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const rect=l.getBoundingClientRect(),final=l.querySelector('tbody tr:last-child').getBoundingClientRect();
      return {last:final.top<rect.bottom&&final.bottom<=rect.bottom+3,sticky:Math.abs(rect.top-l.querySelector('thead').getBoundingClientRect().top)<3};
    });
    assert.deepEqual(bottom,{last:true,sticky:true});
    await pick('club','others');
    assert.equal(await rows.count(),sample.other);
    await click(act('pdKind','pit'));
    await click(act('pdFilters'));
    await sheet('scope').selectOption('two');
    await sheet('rating').selectOption('unknown');
    await click(find('.pd-filters [type="submit"]'));
    const other=await ev(id=>{const p=G.players[id];return {id,name:p.name,club:p.team,cur:dv(Math.round(ovr(p))),vals:['stf','ctl','sta'].map(k=>String(dv(p.r[k])))}} ,sample.id);
    assert(await rows.count()>0);
    const link=act('player',String(other.id));
    assert.equal(await link.locator('.pd-cur').textContent(),String(other.cur));
    assert.equal(await link.locator('.pd-pot').textContent(),'미확인');
    await link.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await next();
    const scroll=await find('.pd-list').evaluate(e=>e.scrollTop);
    if(phone)await click(link);else await link.press('Enter');
    await page.waitForFunction(id=>Number(UI.sheet)===id,other.id);
    const profile=await find('#sheet .pf-core-now').allTextContents();
    assert.deepEqual(profile,other.vals,'profile and row show the same current tools');
    await page.keyboard.press('Escape');await next();
    assert.equal(await ev(()=>UI.sheet),null);
    assert(Math.abs(await find('.pd-list').evaluate(e=>e.scrollTop)-scroll)<=3);
    assert.match(await find('.pd-summary').innerText(),/2군.*잠재력 미확인/);
    assert((await act("pdReset").first().boundingBox()).y>=0);
    await click(act('pdReset').first());
    assert.equal(await rows.count(),sample.total);
    console.log('PASS complete list, public league ratings, private potential, sticky header and profile return',phone?'phone':'PC',sample);

    const input=find('.pd-search');
    await input.evaluate((i,name)=>{
      i.focus();i.value=name;
      i.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    },other.name);
    assert.equal(await rows.count(),sample.total,'IME does not filter mid-composition');
    await input.evaluate(i=>i.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
    assert(await link.isVisible());
    assert(await rows.count()<sample.total);
    assert(await input.evaluate(i=>document.activeElement===i));
    await input.fill('존재하지않는선수XYZ');
    await find('.pd-empty').waitFor({state:'visible'});
    await click(find('.pd-empty button'));
    await pick('club','others');
    await click(act('pdKind','bat'));
    await pick('pos','IF');
    const expected=await ev(()=>Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.prospect&&
      !p.isP&&['1B','2B','3B','SS','DH'].includes(p.pos)&&p.age<=31&&dv(p.r.pow)>=35).length);
    assert(expected>1);
    await click(act('pdFilters'));
    await sheet('minAge').fill('32');
    await sheet('maxAge').fill('31');
    assert(!(await sheet('maxAge').evaluate(i=>i.checkValidity())));
    await sheet('minAge').fill('');
    await sheet('tool').selectOption('pow');await sheet('minTool').fill('35');
    const submit=find('.pd-filters [type="submit"]');
    assert.equal(await submit.innerText(),expected+'명 보기');
    await shot('details');await click(submit);
    assert.equal(await rows.count(),expected);
    assert.deepEqual(await ev(layout),[]);
    if(phone)await pick('order','pow:-1');else await click(act('pdSort','pow'));
    const grades=await find('tbody .pd-pow b').evaluateAll(cells=>cells.map(e=>+e.textContent));
    assert.equal(grades.length,expected);assert.deepEqual(grades,grades.slice().sort((a,b)=>b-a));
    await shot('power');
    await click(act('pdFilters'));await click(find('.pd-filters [data-cpick]'));
    await page.keyboard.press('Escape');
    assert.equal(await rows.count(),expected,'closing without applying keeps the old filters');
    await click(act('pdReset').first());
    await click(act('pdKind','pit'));
    await pick('pos','RP');await pick('club',String(other.club));
    assert.equal(await rows.count(),await ev(tid=>Object.values(G.players).filter(p=>p.team===tid&&p.isP&&isSPr(p)===false).length,other.club));
    await click(act('pdReset').first());
    console.log('PASS IME, live counts, age limits, role, club, ability minimum, ordering, cancel and reset');

    const check=await ev(id=>{
      const p=G.players[id],r=scoutReport(p),b=JSON.stringify(G);let calls=0;
      const rng=FO_RNG;FO_RNG=()=>{calls++;return rng();};
      try{playerDirectory.view();}finally{FO_RNG=rng;}
      const ok=JSON.stringify(G)===b&&calls===0;
      const visible=publicRosterVisiblePlayers(p.team).includes(p);
      const assigned=leagueCurrentReport(p,r);
      const old=G.lg2;G.lg2={on:true,from:G.year+1,L:{[p.team]:1,[G.user]:0}};
      const before=leagueCurrentReport(p,r).exact;G.lg2.from=G.year;
      const separate=leagueCurrentReport(p,r)===r;G.lg2.L[p.team]=0;
      const together=leagueCurrentReport(p,r).exact;G.lg2=old;
      const restricted=Object.values(G.players).filter(q=>q.prospect||q.foreign&&q.team==null);
      const noLeak=restricted.length>0&&restricted.every(q=>leagueCurrentReport(q,r)===r);
      return [ok,visible,!!r.unseen,r.ofp==null,r.cur==null,assigned.exact,assigned.ofp==null,before,separate,together,noLeak];
    },sample.id);
    assert(check.every(Boolean),'display-only report boundaries '+JSON.stringify(check));
    await ev(({id})=>{
      G.cfg={...G.cfg,scale:'2080'};const p=G.players[id];p.name='긴 이름 황금 <외야수> & "Test"';
      A.go('league:players');
    },other);
    await input.fill('긴이름황금');
    assert.equal(await rows.count(),1);assert.equal(await link.locator('.pd-name b').textContent(),'긴 이름 황금 <외야수> & "Test"');
    assert.equal(await link.locator('.pd-cur').textContent(),await ev(id=>String(dv(Math.round(ovr(G.players[id])))),sample.id));
    await click(act('pdFilters'));
    assert.equal(await sheet('minCur').getAttribute('max'),'80');
    await page.keyboard.press('Escape');await next();
    assert.deepEqual(await ev(layout),[]);
    await shot('long');
    await ev(()=>{
      G.cfg.scale='100';UI.it.mg_league_stat='gg';A.go('league:stat');
    });
    assert(await find('.ggc').count()>0);
    if(phone)await click(page.getByRole('button',{name:'전체 선수',exact:true}).first());
    else{
      await find('.sec-row [data-v="league|stat||"]').hover();
      await click(find('[data-a="secgo"][data-v$="mg_league_stat:players"]:visible').first());
    }
    await find('.pdir').waitFor();
    await click(act('pdReset').first());
    assert.equal(await rows.count(),sample.total);
    await ev(()=>{
      const ps=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.prospect);
      const [fa,free]=ps;
      fa.faFrom=fa.team;fa.team=free.team=null;free.freeSince=G.day;
      G.fa={pool:[fa.id],closed:false,open:true};A.go('league:players');
    });
    await pick('club','none');
    assert.deepEqual((await find('.pd-list td.pd-scope').allTextContents()).sort(),['FA','무적']);
    assert.equal(await rows.count(),2);
    if(phone){
      await click(act('pdReset').first());
      await page.setViewportSize({width:320,height:640});await page.waitForTimeout(460);
      assert.deepEqual(await ev(layout),[]);await shot('narrow');
    }
    assert.deepEqual(err,[]);
    console.log('PASS RNG/save, same-league projection, overseas and prospects, 20–80 scale, long name, menu and unaffiliated players');
  }finally{await page.close();}
}
(async()=>{
  const server=await startSiteServer(path.resolve('site'));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  try{
    for(const phone of [false,true])if(!process.env.PLAYER_SEARCH_ONLY||process.env.PLAYER_SEARCH_ONLY===(phone?'phone':'pc'))await check(b,server.url,phone);
  }finally{await b.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
