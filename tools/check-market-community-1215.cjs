'use strict';

// Exercise a real negotiation, a blind clue with two plausible answers and the ensuing fan disputes.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
const site=process.env.SITE_DIR;
const HEADLESS=require('./lib/headless-season.cjs'),root=path.resolve(__dirname,'..'),out=process.env.OUT;
function season(){
  if(process.env.SIX_GAME_SAVE)return fs.readFileSync(process.env.SIX_GAME_SAVE,'utf8');
  const engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
  const autostart='const mark=()=>{}, finish=()=>null, NEW_GAME_ONLY=false;';
  return new Function('SEED',engine+HEADLESS.rng+autostart+HEADLESS.play+String.raw`
    let guard=300;while(--guard&&(G.games||[]).length<6&&step()){}
    if(!guard||G.games.length<6)throw Error('Missing six-game season');
    return JSON.stringify(G);`)(121523);
}
// Drafts change club ownership between engine revisions. Find a real, signable
// counter on disposable copies, then replay the original offer through the UI.
function findOffer(state){
  const engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
  return new Function('state',engine+String.raw`
    for(let i=0;i<48;i++){
      G=JSON.parse(state);worldReset();G.stops=[];G.live=G.res=G.matchAwait=G.castHold=null;
      const clubs=G.teams.filter(t=>t.id!==G.user),t=clubs[i%clubs.length],rel=40+(i*7)%25;
      t.rel=rel;
      const pool=domestic(t.id).filter(p=>!p.ys&&ovr(p)>=45&&!ntcOf([p.id]));
      const target=pool[(i*13)%pool.length];
      if(!target||!galDeskCanAsk(t.id,target.id)||galDeskLive(G.user,t.id,target.id))continue;
      const mine=domestic(G.user).filter(p=>!p.ys&&!(p.joinY>G.year)&&!ntcOf([p.id])&&Math.abs(ovr(p)-ovr(target))<=8);
      const player=mine[(i*5)%mine.length];
      if(!player)continue;
      const c=proposeTrade(t.id,[player.id],[target.id],0).counters?.[0];
      if(!c?.get.includes(target.id)||!proposeTrade(t.id,c.give,c.get,c.cash||0,c.pk).ok)continue;
      return {tid:t.id,give:player.id,get:target.id,rel};
    }
    throw Error('No real counteroffer retained the requested player');
  `)(state);
}
async function exercise(browser,url,state,offer,width,height){
  const mobile=width<700, page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load|favicon|net::/.test(m.text()))errors.push(m.text().slice(0,350));});
  await page.route('https://**/*',r=>r.abort());
  if(site)await openSiteGame(page,url);
  else{
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  }
  const click=async selector=>{await page.locator(selector).first().click({timeout:7000});};
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const stats=await page.evaluate(()=>({
      x:document.documentElement.scrollWidth-innerWidth,y:document.scrollingElement.scrollHeight-innerHeight,
      bad:[...document.querySelectorAll('main .fcm, main .gal-post, main .gal-card, main .gal-tip-by, main .gal-approach, main .gal-sources, main .gal-heads, main .fan-news-actions, main .gal-feature, main .hub-it')]
        .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className).slice(0,3),
      short:[...document.querySelectorAll('main .gal-choices button, main .gal-related button, main .gal-tip-by button, main .gal-approach button, main .fan-news-actions button, main .gal-tabs button, main .gal-heads button, main .kbn-chips [data-a=wk]')].filter(el=>
        innerWidth<700&&el.getClientRects().length&&el.offsetHeight<44).map(el=>el.dataset.a),
      blank:/undefined|NaN|\{[A-Z]+\}/.test(document.querySelector('main').innerText)
    }));
    if(out)await page.screenshot({path:path.join(out,name+'-'+width+'.png')});
    assert.ok(stats.x<=1&&(mobile||height<700||stats.y<=1),name+' '+JSON.stringify(stats));
    assert.deepEqual(stats.bad,[],name+' clipped');
    assert.deepEqual(stats.short,[],name+' small touch target');
    assert.equal(stats.blank,false,name+' missing data');
    assert.deepEqual(errors,[],name);
  };
  const openId=()=>page.locator('main .gal-post').getAttribute('data-post',{timeout:3500});
  const answer=async n=>{
    const box=page.locator('main .gal-post .gal-reply');
    const button=page.locator('main .gal-post [data-a=galReply]').nth(n);
    const text=await button.innerText({timeout:3500});
    const before=await page.evaluate(()=>JSON.stringify([G.galTips,G.galDesk,G.trades,G.lgTrades,G.pr,G.fpul,G.news]));
    await button.click();
    assert.ok(await box.evaluate(el=>el===document.activeElement),'Answer focus');
    const comments=box.locator('.fcm');
    assert.equal(await comments.count(),3,'Reader, author, opponent');
    assert.equal(await comments.first().locator('p').textContent(),text);
    assert.equal(await box.locator('.re').count(),2);
    assert.equal(await page.evaluate(()=>JSON.stringify([G.galTips,G.galDesk,G.trades,G.lgTrades,G.pr,G.fpul,G.news])),before);
  };
  const selection=()=>page.evaluate(()=>[UI.trade.tid,UI.trade.give,UI.trade.get,UI.trade.cash,JSON.stringify(negTurn(UI.trade.tid))]);
  const article=(id)=>page.locator('.kbn-it').filter({has:page.locator('[data-a=nco][data-v="'+id+'"]')}).first();
  const openArticle=async id=>{
    const story=article(id);
    assert.equal(await story.locator('[data-a=nco]').getAttribute('aria-expanded',{timeout:3500}),'true');
    assert.equal(await page.evaluate(()=>UI.wk),'desk');
    assert.ok((await story.locator('.fcm').count())>=3);
    // A player link may extend its own touch target below the line. Test the
    // actual glyphs rather than counting that padding as a clipped paragraph.
    const body=await story.locator('.kbn-m>p').first().evaluate(p=>{
      const box=p.getBoundingClientRect(), walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT), range=new Range();
      const bad=[];
      while(walk.nextNode()){
        range.selectNodeContents(walk.currentNode);
        for(const r of range.getClientRects())if(r.bottom>box.bottom+1||r.top<box.top-1||r.left<box.left-1||r.right>box.right+1)
          bad.push({text:walk.currentNode.textContent,box:box.toJSON(),r:r.toJSON()});
      }
      return {bad:bad.slice(0,2),display:getComputedStyle(p).display};
    });
    assert.deepEqual(body.bad,[],'Story body was clipped '+JSON.stringify(body));
    assert.equal(body.display,'block');
    assert.ok(await story.evaluate(el=>el.getBoundingClientRect().top<innerHeight&&el.getBoundingClientRect().bottom>0),'Story scrolled out of view');
  };
  const dialogue=async(button,yes)=>{
    await click(button);
    const action=yes?'cfmOk':'cfmNo';
    await click('[data-a='+action+']:visible');
    await page.locator('[data-a='+action+']:visible').first().waitFor({state:'hidden',timeout:3000});
  };
  try{
    const lead=await page.evaluate(({state,offer:{tid,give,get,rel}})=>{
      DEMO.on=false; G=JSON.parse(state);worldReset();G.tut={done:true,step:99};
      G.live=G.res=G.matchAwait=G.castHold=null; G.stops=[];UI.title=false;closeSheets();UI.nco={};UI.hubC='news';
      team(tid).rel=rel;A.go('trade:table');
      UI.trade={tid,give:[give],get:[get],cash:0,stage:'review',seg:'bat',side:'get',sort:'cur',msg:''}; UI.tri=null;
      render();
      return {n:galDeskLog().length,name:G.players[get].name,owner:G.players[get].team,ours:G.players[give].team,user:G.user};
    },{state,offer});
    assert.equal(lead.owner,offer.tid);assert.equal(lead.ours,lead.user);
    await shot('trade-table');
    const draft=await selection();
    assert.deepEqual(draft.slice(0,4),[offer.tid,[offer.give],[offer.get],0]);
    await dialogue('[data-a=tpropose]:visible',false);
    assert.equal(await page.evaluate(()=>galDeskLog().length),lead.n,'Cancelling emitted an interest story');
    const find='main .gal-approach [data-a=galInquire][data-v="'+offer.tid+':'+offer.get+'"]';
    await click(find);
    assert.deepEqual(await selection(),draft);
    const q=await page.evaluate(({tid,get})=>galDeskLive(G.user,tid,get),offer);
    assert.equal(q.kind,'ask');
    await shot('inquiry');
    const ask='desk:'+q.id+':ask',voice='desk:'+q.id+':voice';
    await click('.gal-approach [data-a=galArticle][data-v="'+ask+'"]');
    await openArticle(ask);await shot('interest');
    assert.ok((await article(ask).innerText()).includes(lead.name));
    await article(ask).locator('[data-a=galArticle][data-v="'+voice+'"]').click({timeout:4000});
    await openArticle(voice);await shot('interview');
    assert.match(await article(voice).innerText(),/인터뷰/);
    await article(voice).locator('[data-a=galHub]').click({timeout:4000});
    assert.equal(await openId(),'duel:'+q.id+':voice');
    await shot('reaction');await answer(1);await shot('response');
    await click('.gal-post .gal-related [data-a=go][data-v="trade:table"]');
    assert.deepEqual(await selection(),draft,'Reading a story changed the offer');
    await dialogue('main [data-a=tpropose]:visible',true);
    await shot('counter');
    assert.ok(await page.evaluate(id=>UI.trade.counters?.[0].get.includes(id),offer.get),'Expected a real counter');
    await dialogue('main [data-a=tcounter][data-v="0"]:visible',true);
    const result=await page.evaluate(id=>{
      const e=galDeskFeed().find(({article:n})=>n.desk==='trade'&&n.ref===id&&n.d===G.day);
      if(!e)throw Error('No receipt for the completed trade');
      const a=e.article;
      A.go('club:news');
      return {now:G.players[id].team,id:a.id,post:a.postId,steps:a.related.map(x=>x.tag),
        both:a.clubs.every(tid=>fanLeagueFeed({c:'team',tid}).some(n=>n.id===a.id)),title:a.t};
    },offer.get);
    assert.equal(result.now,lead.user);assert.ok(result.both);
    for(const tag of ['ask','voice','counter'])assert.ok(result.steps.includes(tag),'Missing '+tag);
    await shot('club-deal');
    await click('main [data-a=galHub][data-v="'+result.post+'"]');
    assert.equal(await openId(),result.post);
    await shot('deal-post');await answer(0);
    await click('.gal-post .gal-related [data-a=galArticle]');
    await openArticle(result.id);await shot('receipt');

    // Choose two real players with the same initials. A controlled pair of
    // conflicting insider claims makes the denial test independent of the AI.
    const clue=await page.evaluate(()=>{
      const eligible=Object.values(G.players).filter(p=>p?.team!=null&&!p.foreign&&!p.retired&&!p.prospect&&
        p.name?.length===3&&G.teams[p.team]&&p.team!==G.user&&!galTipUnsafe(galInitials(p.name))&&
        !galDeskLog().some(q=>q.pid===p.id));
      const p=eligible.find(p=>eligible.some(t=>p.team!==t.team&&p.name!==t.name&&galInitials(t.name)===galInitials(p.name)));
      const L=G.teams.map(t=>t.id).filter(t=>t!==p.team&&t!==G.user);
      const q={n:1,d:G.day,due:G.day+3,fa:false,move:false,b:p.team,pid:p.id,nm:p.name,pos:posLabel(p),
        picks:[{a:L[0],by:0,fresh:true},{a:L[1],by:1,fresh:true}],...galTipCodeBook(p,eligible,galRng('test'))};
      G.galTips={v:1,n:1,next:3,cast:[0,1,2],L:[q]};
      UI.wk='';UI.nco={};A.go('league:wire');
      return {name:p.name,guess:q.guesses[0].name,code:q.code,who:galTipName(0)};
    });
    await click('main [data-a=wk][data-v=desk]');
    const blind='desk:tip:1:blind', first='duel:tip:1:blind', row=article(blind);
    assert.ok((await row.innerText({timeout:4000})).includes(clue.code));
    assert.ok(!(await row.innerText()).includes(clue.name));
    assert.equal(await row.locator('[data-a=player],[data-a=lteamGo],[data-pid]').count(),0);
    await row.locator('[data-a=nco]').click();
    await shot('clue-news');
    await row.locator('[data-a=galHub]').click();
    assert.equal(await openId(),first);
    assert.equal(await page.locator('main .gal-post [data-a=player],main .gal-post [data-pid]').count(),0);
    assert.equal(await page.locator('.gal-post [data-v$=":decode"]').count(),0);
    await shot('clue');await answer(0);await shot('guess');
    await page.evaluate(()=>{G.day++;render();});
    await click('.gal-post .gal-related [data-a=galHub][data-v$=":decode"]');
    assert.equal(await openId(),'duel:tip:1:decode');
    const mine=await page.locator('.gal-my-guess').innerText({timeout:3500});
    assert.ok(mine.includes(clue.guess)&&mine.includes(clue.name));
    assert.ok(await page.locator('.gal-post [data-a=player]').count()>0,'Revealed player card missing');
    await shot('decoded');
    await page.evaluate(()=>{const q=G.galTips.L[0];G.day=q.due+1;galTipSettle(q);render();});
    await click('.gal-post .gal-related [data-a=galHub][data-v$=":debunk"]');
    assert.match(await page.locator('.gal-post').innerText(),/썰자이/);
    await shot('debunk');
    await click('.gal-post [data-a=galWriter][data-v="0"]');
    assert.equal(await page.locator('main [data-a=galO][data-v^="duel:tip:"]').count(),3);
    const sheet=page.locator('.gal-sources');
    assert.match(await sheet.innerText(),/빗나감 1/);
    await click('.gal-sources summary');
    assert.equal(await sheet.locator('.gal-choices [data-a=galWriter]').count(),2);
    await shot('scorecard');
    await click('.gal-sources .gal-choices [data-a=galWriter][data-v="1"]');
    await click('main [data-a=galO][data-v="'+first+'"]');
    assert.equal(await openId(),first);
    assert.equal(await page.locator('.gal-post .gal-reply .fcm').count(),3);
    await click('main [data-a=galH][data-v="갤 분쟁"]');
    await click('main [data-a=galO][data-v^="row:"][data-v$=":2"]');
    const counter=await openId();
    await shot('dispute');await click('.gal-post [data-a=galJump]');
    assert.equal(await openId(),counter.slice(0,-2));
    await shot('original');await answer(1);
    await click('.gal-post [data-a=galJump]');assert.equal(await openId(),counter);
    await page.evaluate(()=>A.go('club:hub'));await shot('hub');
    if(mobile)await click('main [data-a=hubC][data-v=comm]');
    const away=await page.evaluate(()=>galDeskFeed().find(({thread:p})=>p.desk==='match'&&!p.clubs.includes(G.user))?.thread);
    assert.ok(away,'No non-user matchup');
    await click('main [data-a=galHub][data-v=""]');
    await click('main [data-a=galT][data-v=duel]');
    await click('main [data-a=galH][data-v="구단 대결"]');
    await click('main [data-a=galO][data-v="'+away.id+'"]');
    await shot('rivalry');assert.equal(await openId(),away.id);
    await answer(0);
    await page.evaluate(()=>A.go('club:media'));await shot('neighbor-media');

    // The origin can be many pages behind a first meeting. The gallery should
    // open the requested article, with its replies, even from a deep link.
    const old=await page.evaluate(({state,tid})=>{
      G=JSON.parse(state);worldReset();G.tut={done:true,step:99};
      G.live=G.res=G.matchAwait=G.castHold=null;G.stops=[];UI.title=false;closeSheets();UI.nco={};
      UI.trade={tid,give:[],get:[],seg:'bat',side:'get',sort:'cur',msg:''};UI.tri=null;
      const L=fanLeagueFeed({c:'desk'}), i=L.findLastIndex((n,i)=>i>=15&&n.postId&&n.desk==='trade');
      const idx=i<0?L.findLastIndex((n,j)=>j>=15&&n.postId):i;
      if(idx<15)throw Error('No older articles in the six-game fixture');
      const n=L[idx];
      A.galHub(n.postId);
      return {id:n.id,postId:n.postId,pg:Math.floor(idx/15)};
    },{state,tid:offer.tid});
    assert.equal(await openId(),old.postId);
    await click('.gal-post .gal-related [data-a=galArticle]');
    assert.equal(await page.evaluate(()=>UI.pg.kbndesk),old.pg);
    await openArticle(old.id);await shot('archive');

    // Exercise the other two entry points with independent selections.
    await page.evaluate(id=>A.findT(String(id)),offer.get);
    await shot('find');await click(find);
    const name=await page.evaluate(({tid,get})=>galDeskLive(G.user,tid,get).id,offer);
    const card='desk:'+name+':ask';
    await click('main .gal-approach [data-a=galArticle][data-v="'+card+'"]');
    await openArticle(card);
    await article(card).locator('[data-a=go][data-v="trade:find"]').click({timeout:3500});
    assert.equal(await page.evaluate(()=>UI.findT),offer.get);
    assert.equal(await page.locator('main .gal-approach [data-a=galArticle][data-v="'+card+'"]').count(),1);
    await shot('find-return');
    const tri=await page.evaluate(({tid:a,give,get})=>{
      A.go('trade:table');
      const tid=G.teams.find(t=>t.id!==a&&t.id!==G.user).id;
      const p=Object.values(G.players).find(p=>p?.team===tid&&galDeskCanAsk(tid,p.id));
      UI.tri={a,b:tid,legs:[{pid:give,to:a},{pid:get,to:tid},{pid:p.id,to:G.user}],cash:{},side:'u',seg:'bat',msg:''};
      render();
      return {pid:p.id,tid,legs:UI.tri.legs};
    },offer);
    assert.equal(tri.legs.length,3);
    // On phones the partner picker, proposal and player list occupy three
    // separate panels. Use the visible workspace switch just as a player does.
    const three=page.locator('main .tri-board');
    if(!await three.isVisible()){
      const select=page.locator('main select.ws-sel:visible').first();
      const option=select.locator('option').filter({hasText:'삼각 트레이드 안'});
      assert.equal(await option.count(),1,'Missing three-way proposal panel');
      await select.selectOption(await option.getAttribute('value'));
    }
    assert.ok(await three.isVisible(),'Three-way proposal did not open');
    assert.equal(await page.locator('main .gal-approach [data-a=galInquire]').count(),1);
    await click('main .gal-approach [data-a=galInquire][data-v="'+tri.tid+':'+tri.pid+'"]');
    const triId=await page.evaluate(({tid,pid})=>'desk:'+galDeskLive(G.user,tid,pid).id+':voice',tri);
    await click('main .gal-approach [data-a=galArticle][data-v="'+triId+'"]');
    await openArticle(triId);
    await article(triId).locator('[data-a=go][data-v="trade:table"]').click({timeout:3500});
    assert.deepEqual(await page.evaluate(()=>UI.tri.legs),tri.legs);
    await shot('three-clubs');
    assert.ok(await three.isVisible(),'Returned to a hidden three-way proposal');

    // This seed contains two independently reported approaches for the same
    // player. Only the public follow-up may point back to the earlier one.
    const repeat=await page.evaluate(()=>{
      const list=galDeskFeed();
      const item=list.find(({thread:t})=>t.desk==='decode'&&t.related.some(l=>l.label==='이 선수의 지난 썰'));
      if(!item)return null;
      const t=item.thread, old=t.related.find(l=>l.label==='이 선수의 지난 썰');
      const original=t.related.find(l=>l.tag==='blind');
      A.galHub(original.id);
      return {id:t.id,first:original.id,old:old.id,receipt:old.articleId,ref:t.ref,was:list.find(e=>e.thread.id===old.id)?.thread.ref};
    });
    assert.ok(repeat&&repeat.ref===repeat.was&&repeat.ref!=null,'Missing a repeated rumor with the same player');
    assert.equal(await openId(),repeat.first);
    const oldButton='.gal-post .gal-related [data-a=galHub][data-v="'+repeat.old+'"]';
    assert.equal(await page.locator(oldButton).count(),0,'Blind post points to the prior player');
    await click('.gal-post .gal-related [data-a=galHub][data-v="'+repeat.id+'"]');
    assert.equal(await openId(),repeat.id);
    assert.match(await page.locator(oldButton).innerText({timeout:3500}),/지난 썰/);
    await shot('repeat');await click(oldButton);assert.equal(await openId(),repeat.old);
    await click('.gal-post .gal-related [data-a=galArticle][data-v="'+repeat.receipt+'"]');
    await openArticle(repeat.receipt);await shot('earlier-story');
    console.log('PASS '+width+'x'+height,clue.code,clue.name,result.title,'inquiry / counter / trade / blind / denial / disputes / non-user clubs / archive / player search / three clubs / repeat');

  }catch(e){
    if(out)await page.screenshot({path:path.join(out,'failed-'+width+'.png')});
    if(errors.length)console.error(errors.slice(0,2));
    throw e;
  }finally{await page.close();}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const state=season(),offer=findOffer(state);
  const server=site?await startSiteServer(site):await startHtmlServer(path.join(root,'index.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
  try{for(const [w,h] of [[1366,768],[390,844]])await exercise(browser,server.url,state,offer,w,h);}
  finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
