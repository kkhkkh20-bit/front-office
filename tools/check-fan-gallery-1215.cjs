'use strict';

// Follow real postgame and mail links in both directions. Use the same saved boxes at each width.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
const site=process.env.SITE_DIR;
const HEADLESS=require('./lib/headless-season.cjs'),root=path.resolve(__dirname,'..'),out=process.env.OUT;
function season(){
  if(process.env.SIX_GAME_SAVE&&process.env.FULL_SEASON!=='1')return fs.readFileSync(process.env.SIX_GAME_SAVE,'utf8');
  const engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
  const autostart='const mark=()=>{}, finish=()=>null, NEW_GAME_ONLY=false;';
  return new Function('SEED','full','assert',engine+HEADLESS.rng+autostart+HEADLESS.play+String.raw`
    let guard=600,sample=null,links=0,linkedGames=0;
    const stories=new Map(),titles=new Set(),scenes=new Set(),posts=new Set();
    while(--guard&&G.day<=G.cal.end+1&&step()){
      if(!sample&&(G.games||[]).length>=6&&G.games[0].day===G.day){
        const current=galGameEditions()[0];
        if(current?.thread.hot&&current.article.scene!=='again'&&current.article.cm.some(c=>/\d+회[초말]/.test(c.t)))sample=JSON.stringify(G);
      }
      if(!full){if(sample)break;continue;}
      const start=calls;
      for(const {article:a,thread:t} of galGameEditions()){
        if(stories.has(a.id)){assert.equal(a.t,stories.get(a.id));continue;}
        const game=G.games.find(g=>galBulId(g,G.user)===a.bul);
        assert.ok(game&&game.day<=G.day);
        const b=galBul(G.user,game),other=galGameStory(game,t.op);
        assert.equal(a.t,other.article.t);
        assert.equal(a.b,other.article.b);
        assert.equal(a.postId,'fb:'+t.id);
        assert.equal(t.bulId,b.id);
        const score=game.home===G.user?[game.hs,game.as]:[game.as,game.hs];
        assert.ok(t.body.includes(score.join(':')+' '+game.res));
        assert.ok(a.b.includes(score.sort((x,y)=>y-x).join(':')));
        const last=game.line.a.length;
        if(game.line.h[last-1]==null||game.line.h[last-1]==='X')assert.ok(!b.cm.some(c=>c.half===2*last-1));
        const pins=new Set();
        for(const c of a.cm)if(c.jump){
          assert.equal(c.jump.bul,b.id);
          for(const h of c.jump.halves){
            assert.ok(!pins.has(h)&&c.t.includes(galInnLabel(h)));
            assert.ok(game.line[h%2?'h':'a'][Math.floor(h/2)]>0&&b.cm.some(p=>p.half===h));
            pins.add(h);
          }
        }
        links+=pins.size;if(pins.size)linkedGames++;
        stories.set(a.id,a.t);titles.add(a.t);scenes.add(a.scene);posts.add(t.title);
      }
      assert.equal(calls,start,'Reading postgame coverage changed the simulation RNG');
    }
    assert.ok(sample,'No hot game with an inning reference after six games');
    if(full){
      assert.equal(stories.size,144);
      console.log('PASS regular season',JSON.stringify({games:stories.size,titles:titles.size,posts:posts.size,scenes:scenes.size,linkedGames,links}));
    }
    return sample;`)(121523,process.env.FULL_SEASON==='1',assert);
}
async function exercise(browser,url,state,width,height){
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
      bad:[...document.querySelectorAll('main .fcm, main .gal-post, main .gal-card, main .fan-news-actions, main .gal-feature, main .hub-it')]
        .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className).slice(0,3),
      short:[...document.querySelectorAll('main .gal-choices button, main .gal-related button')].filter(el=>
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
  const answer=async i=>{
    const actions=page.locator('.gal-post [data-a=galReply]');
    assert.equal(await actions.count(),2);
    const question=await actions.nth(i).innerText();
    const before=await page.evaluate(()=>JSON.stringify([G.pr,G.fpul,G.fanPoll,G.fanLeak,G.news,G.games]));
    await actions.nth(i).click();
    const box=page.locator('.gal-post .gal-reply');
    assert.ok(await box.evaluate(el=>el===document.activeElement),'Focus should move to the posted answer');
    assert.equal(await box.locator('.fcm').count(),2);
    assert.equal(await box.locator('.fcm p').first().textContent(),question);
    assert.equal(await box.locator('.re .gal-gnk').textContent(),'글쓴이');
    assert.equal(await box.locator('.re b').first().textContent(),await page.locator('.gal-pm .gal-gn').textContent());
    assert.equal(await page.evaluate(()=>JSON.stringify([G.pr,G.fpul,G.fanPoll,G.fanLeak,G.news,G.games])),before);
    assert.equal(await actions.count(),0);
  };
  const openId=()=>page.locator('main .gal-post').getAttribute('data-post',{timeout:3500});
  const checkInnings=async(bul,halves,label)=>{
    const seek=page.locator('main .fcms [data-a=galMoment]');
    const labels=halves.map(h=>String(1+Math.floor(h/2))+'회'+(h%2?'말':'초'));
    assert.ok(labels.length,'Expected a link to a scoring inning');
    assert.deepEqual(await seek.allTextContents(),labels.map(s=>s+' 불판 ›'));
    for(let i=0;i<halves.length;i++){
      if(i)await click('.gal-related [data-a=galArticle]');
      await seek.nth(i).click();await shot(label+(i?'-'+i:''));
      assert.equal(await openId(),bul);
      const target=page.locator('main .gal-post .fcm:focus');
      assert.equal(await target.count(),1);
      assert.ok(await target.evaluate(el=>{faceImageRefresh();return el.isConnected&&document.activeElement===el;}));
      assert.equal(await target.getAttribute('data-half'),String(halves[i]));
      assert.equal(await target.locator('.gal-inn').textContent(),labels[i]);
      assert.ok(await target.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
    }
    console.log('PASS',width,label,labels.join(', '));
  };
  try{
    const first=await page.evaluate(state=>{
      DEMO.on=false; G=JSON.parse(state);worldReset();G.tut={done:true,step:99};
      G.live=G.res=G.matchAwait=G.castHold=null; G.stops=[];UI.title=false;closeSheets();UI.nco={};UI.hubC='news';
      const snap=JSON.stringify(G), {article:a,thread:t}=galGameEditions()[0];
      const board=galPosts('lg',galBaseOf('lg')),club=galPosts(G.user,galBaseOf(G.user));
      const clean=JSON.stringify(G)===snap, cross=[board,club].every(l=>l.some(q=>q.id===a.postId)&&l.some(q=>q.id===a.bul));
      const stable=JSON.stringify(galGameEditions())===JSON.stringify(galGameEditions())&&
        JSON.stringify(newsComments(a))===JSON.stringify(fanLeagueFeed().find(n=>n.id===a.id)?.cm);
      const other=G.teams.find(t=>t.id!==G.user&&t.id!==a.op);
      const filtered=fanLeagueFeed({c:'game'}).some(n=>n.id===a.id)&&fanLeagueFeed({c:'team',tid:a.op}).some(n=>n.id===a.id)&&
        !fanLeagueFeed({c:'team',tid:other.id}).some(n=>n.id===a.id)&&!fanLeagueFeed({c:'inj'}).some(n=>n.src==='recap');
      G.live={i:0,upto:0};
      const hidden=!fanClubArticles().some(n=>n.id===a.id)&&!fanLeagueFeed().some(n=>n.id===a.id)&&
        !galPosts('lg',galBaseOf('lg'),fanBefore()).some(q=>q.id===a.bul||q.id===a.postId)&&!hubNews(30).includes(a.id);
      G.live=null;
      A.go('club:hub');
      return {clean,cross,stable,hidden,filtered,article:a.id,post:a.postId,bul:a.bul,line:G.games[0].line,news:a.cm.map(c=>c.t),board:t.cm.map(c=>c.t)};
    },state);
    for(const field of ['clean','cross','stable','hidden','filtered'])assert.ok(first[field],field);
    await shot('hub');
    const btn='main [data-a=nco][data-v="'+first.article+'"]';
    await click(btn);await shot('comments');
    assert.equal(await page.locator(btn).getAttribute('aria-expanded'),'true');
    const texts=()=>page.locator('main .fcms .fcm p').allTextContents();
    assert.deepEqual(await texts(),first.news);
    assert.ok(await page.locator('main .fan-to').count()>=1);
    await click('main [data-a=galHub][data-v="'+first.post+'"]');await shot('recap');
    assert.equal(await openId(),first.post);assert.deepEqual(await texts(),first.board);
    await answer(0);await shot('game-answer');
    await click('.gal-related [data-a=galJump][data-v^=bul]');await shot('inning');
    assert.equal(await openId(),first.bul);assert.ok(await page.locator('.gal-inn').count()>=4);
    await click('.gal-related [data-a=galArticle]');await shot('article');
    assert.equal(await page.locator(btn).getAttribute('aria-expanded'),'true');assert.deepEqual(await texts(),first.news);
    // The current simulation can score in different frames. Derive the expected
    // links from the comment text and the raw lines, independently of c.jump.
    const refs=first.news.flatMap(text=>Array.from(text.matchAll(/(\d+)회([초말])/g),m=>
      2*(Number(m[1])-1)+Number(m[2]==='말')).sort((a,b)=>a-b));
    const scored=[...new Set(refs)].filter(h=>first.line[h%2?'h':'a'][Math.floor(h/2)]>0);
    await checkInnings(first.bul,scored,'timestamp');
    await page.evaluate(()=>A.go('league:wire'));await shot('league');
    assert.equal(await page.locator(btn).getAttribute('aria-expanded'),'true');
    await click(btn);assert.equal(await page.locator(btn).getAttribute('aria-expanded'),'false');
    const ordinary=page.locator('main [data-a=nco][data-v^="feed:"]').first();
    await ordinary.click();assert.equal(await ordinary.getAttribute('aria-expanded'),'true');
    assert.ok((await texts()).length>0);await shot('league-other');
    await page.evaluate(()=>A.go('club:hub'));
    if(mobile)await click('[data-a=hubC][data-v=comm]');
    await click('main [data-a=galHub][data-v=""]');await shot('board');
    await click('main [data-a=galT][data-v=chat]');await shot('chat');
    const row='main [data-a=galO][data-v^=chat][data-v$=":2"]';
    if(!mobile)await page.locator(row+' .gal-title').first().press('Enter');else await click(row);
    await shot('follow');const follow=await openId();
    const author=await page.locator('.gal-pm .gal-gn').textContent();
    await answer(1);const saved=await page.locator('.gal-reply .re p').textContent();
    await shot('follow-answer');
    await click('.gal-related [data-a=galJump]');await shot('original');
    assert.equal(await openId(),follow.slice(0,-2));assert.equal(await page.locator('.gal-pm .gal-gn').textContent(),author);
    await click('.gal-related [data-a=galJump]');assert.equal(await openId(),follow);
    assert.equal(await page.locator('[data-a=galT][data-v=chat]').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('.gal-reply .re p').textContent(),saved);
    // A personal post is visible on both local boards. It cannot enter the press feed or save.
    const composer='main .gal-write', pick=composer+' button[data-a=galWrite]';
    await click(composer+' summary');await shot('composer');
    assert.equal(await page.locator(pick).count(),3);
    assert.ok(await page.locator(composer).evaluate(el=>{faceImageRefresh();return el.isConnected&&el.open;}));
    const topic=await page.locator(pick).first().innerText();
    const id=await page.locator(pick).first().getAttribute('data-v');
    await page.evaluate(()=>{window.beforePost=JSON.stringify(G);});
    await click(pick);await shot('posted');
    assert.equal(await openId(),id);
    assert.equal(await page.locator(composer).evaluate(el=>el.open),false);
    assert.ok((await page.locator('.gal-post h3').innerText()).includes(topic));
    assert.equal(await page.locator('.gal-post .gal-pm .gal-an').textContent(),'나');
    assert.equal(await page.locator('.gal-post .fcm').count(),3);
    assert.equal(await page.locator('.gal-post .fan-to').count(),2);
    assert.equal(await page.evaluate(id=>{
      A.galWrite(id);
      const own=galBoardPosts(G.user).filter(p=>p.id===id);
      const isolated=own.length===1&&galBoardPosts('lg')[0].id===id&&
        !galBoardPosts(G.teams.find(t=>t.id!==G.user).id).some(p=>p.id===id)&&
        !galWriteOptions('lg').some(q=>q.id===id)&&!fanThreads().some(t=>t.id===id)&&
        !galPosts('lg',galBaseOf('lg')).some(t=>t.id===id)&&JSON.stringify(G)===window.beforePost;
      const current=G; G=JSON.parse(window.beforePost);
      const clean=galPersonalPosts('lg').length===0; G=current; delete window.beforePost;
      return isolated&&clean;
    },id),true);
    await click('.gal-post .gal-related [data-a=galJump]');
    assert.equal(await openId(),first.post);
    await click('main [data-a=galT][data-v=chat]');
    await click(composer+' summary');assert.equal(await page.locator(pick).count(),2);
    await click(pick);await shot('posted-chat');
    assert.equal(await page.locator('.gal-post .fcm').count(),3);
    assert.equal(await page.evaluate(()=>galPersonalPosts('lg').length),2);
    const msg=await page.evaluate(()=>{
      const t=fanThreads().find(q=>q.cat==='경기'&&q.hot&&q.articleId&&q.d===G.day);
      if(!t)throw Error('The seeded fixture must have a current hot game.');
      G.mail=[];G.stops=[];G.evs=[];G.offers=[];G.fpul=null;
      const s=fpState();for(const q of fanThreads())if(q.id!==t.id)s.seen[q.id]=G.day;
      fanPulseDaily();fanPulseDaily();
      const m=G.mail.find(m=>m.fth===t.id);
      if(!m)throw Error('No press mail for the hot thread');
      G.live={i:0,upto:0};const held=ibSpoiled(m);G.live=null;
      UI.mf='default';UI.mfPriority='all';UI.mfFrom=null;UI.mfUnread=false;UI._ibFirst=true;
      UI.ibSel=UI.ibOpen=UI.mailFocus=null;A.inbox();
      return {held,id:m.id,total:G.mail.filter(m=>m.fth===t.id).length};
    });
    assert.equal(msg.total,1);assert.equal(msg.held,true);
    if(!await page.locator('.ibm-fth:visible').count())await click('.ibr[data-mid="'+msg.id+'"]');
    await shot('inbox');assert.deepEqual(await page.locator('.ibm-fth .fcm p').allTextContents(),first.board);
    await click('.ibm-acts [data-a=mailAct][data-v="'+msg.id+':0"]');
    await shot('from-mail');assert.equal(await openId(),first.post);assert.equal(await page.locator('.gal-reply .re').count(),1);
    await page.evaluate(()=>A.go('club:media'));await shot('neighbor');
    // Keep the earlier 6–1 box as a separate two-link regression even when the
    // live seed now features two homers in the same half of the eighth.
    const replay=await page.evaluate(()=>{
      const g={day:G.day,gid:9006,home:G.user,away:G.teams.find(t=>t.id!==G.user).id,hs:1,as:6,res:'패',
        line:{h:[0,1,0,0,0,0,0,0,0],a:[0,0,0,0,3,0,2,0,1]},
        box:{a:{bat:[{id:288,n:'최은우',h:2,hr:2,rbi:4},{id:645,n:'맷 리드',h:1,hr:1,rbi:1}]}},
        pg:{hr:[[8,288,3,1],[12,288,1,2],[12,645,1,1]]}};
      G.games=[g];UI.nco={};
      const a=galGameEditions()[0].article;
      A.galArticle(a.id);
      return {scene:a.scene,bul:galBulId(g,G.user)};
    });
    assert.equal(replay.scene,'multiHR');
    await checkInnings(replay.bul,[8,12],'two-homers');
    console.log('PASS news, replies, innings, chat, local posts, inbox, spoiler gate, adjacent page '+width+'x'+height);
  }catch(e){
    if(out)await page.screenshot({path:path.join(out,'failed-'+width+'.png')});
    if(errors.length)console.error(errors.slice(0,2));
    throw e;
  }finally{await page.close();}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const state=season();
  const server=site?await startSiteServer(site):await startHtmlServer(path.join(root,'index.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
  try{for(const [w,h] of [[1366,768],[390,844]])await exercise(browser,server.url,state,w,h);}
  finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
