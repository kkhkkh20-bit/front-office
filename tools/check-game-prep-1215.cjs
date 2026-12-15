/* Run with CHROMIUM_EXECUTABLE_PATH set on machines without Playwright's bundled Chromium.
   Use a disposable world, including the real inbox and recap actions. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

function setUp(){
  DEMO.on=false;
  withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
  ovsWorldStart();wpsMigrate();
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];
  UI.title=false;UI.trimHidden=true;G.day=G.cal.open-1;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);
  G.gpMailMode='game'; /* The series checks cover the default schedule. */
  gpPrepMail();
  A.go('roster:gplan');
}
function captureLayout(){
  const visible=e=>!!(e&&e.checkVisibility()&&e.clientWidth);
  const root=document.querySelector('.gpb-root');
  const doc=document.scrollingElement;
  const issues=[];
  if(doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1)issues.push('page scroll '+doc.scrollWidth+'x'+doc.scrollHeight);
  for(const el of document.querySelectorAll('.gpb-root,.gpb-hero,.gpb-board,.gpb-detail,.gpb-recs,.gpb-order,.gpb-tactics,.gpb-actions,.gpb-footer,.gpb-report,.gpb-score,.gpb-chapters,.gpb-switch,.gp-phtabs,.gpb-change')){
    if(!visible(el))continue;
    if(el.scrollWidth>el.clientWidth+1)issues.push(el.className+' overflow '+el.scrollWidth+'/'+el.clientWidth);
    const r=el.getBoundingClientRect();
    if(r.left<-.5||r.right>innerWidth+.5)issues.push(el.className+' outside viewport');
  }
  const buttons=[...document.querySelectorAll('.gpb-footer button,.gpb-switch button,.gp-phtabs .gp-tabs button,.gpb-hero button,.ibm>.gpb-report~.ibm-acts button')].filter(visible);
  for(const e of buttons){
    const r=e.getBoundingClientRect();
    if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)issues.push(e.textContent+' clipped');
    if(innerHeight>540&&!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(e.textContent+' covered');
  }
  if(root&&innerHeight>540&&root.scrollHeight>root.clientHeight+2)issues.push('board scroll outside its columns');
  if(root&&document.querySelectorAll('.gpb-switch [aria-pressed=true]').length!==1)issues.push('invalid local selection');
  const projection=root?.querySelector('.gpb-when span');
  if(projection&&!projection.checkVisibility())issues.push('starter projection hidden');
  if(visible(root?.querySelector('.gpb-board'))&&[...root.querySelectorAll('.gpb-role.warn')].some(e=>!visible(e)))issues.push('lineup alert hidden');
  return issues;
}
async function dragOrder(page,phone){
  const row=i=>page.locator('.gpb-slot[data-gpd="s:'+i+'"]');
  await row(2).evaluate(el=>el.scrollIntoView({block:'center'}));
  const [a,b]=await Promise.all([row(2).boundingBox(),row(3).boundingBox()]);
  const x=a.x+a.width*.35,y=a.y+a.height/2,dy=b.y+b.height/2-y;
  const session=phone?await page.context().newCDPSession(page):null;
  const touch=(type,py)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:py,id:1}]});
  if(phone){await touch('touchStart',y);await page.waitForTimeout(460);}
  else{await page.mouse.move(x,y);await page.mouse.down();}
  for(let i=1;i<=8;i++){
    if(phone)await touch('touchMove',y+dy*i/8);
    else await page.mouse.move(x,y+dy*i/8);
  }
  assert.equal(await page.locator('.gpb-slot.gp-ghost').count(),1,'no card being dragged');
  assert.equal(await row(3).evaluate(el=>el.classList.contains('over')),true,'missed the drop target');
  if(phone){await touch('touchEnd');await session.detach();}
  else await page.mouse.up();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.gp-ghost').count(),0,'drag left a ghost');
}
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    /* Match check-cast-highlights in headless CI. GP_WEBGL=1 also exercises
       the stadium renderer on hardware or a slower software GPU. */
    const webgl=process.env.GP_WEBGL==='1';
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:webgl?[]:['--disable-webgl']});
    for(const [width,height] of [[1366,768],[390,844],[320,568],[844,390],[1024,768],[768,1024]]){
      if(process.env.WIDTHS&&!process.env.WIDTHS.split(',').includes(String(width)))continue;
      const phone=width<900, tag=width+'x'+height;
      const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        if(m.type()!=='error'||m.text().includes('Failed to load resource'))return;
        if(!webgl&&/^THREE\.WebGLRenderer: (A WebGL context could not be created\.|Error creating WebGL context\.)/.test(m.text()))return;
        errors.push(m.text());
      });
      await page.route('https://**/*',r=>r.abort());
      const load=async reload=>{
        if(reload)await page.reload();else await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        await page.evaluate(setUp);
      };
      const layout=async label=>{
        await page.waitForTimeout(110);
        if(process.env.GP_SHOTS)await page.screenshot({path:path.join(process.env.GP_SHOTS,tag+'-'+label.replace(/ /g,'-')+'.png')});
        assert.deepEqual(await page.evaluate(captureLayout),[],tag+' '+label);
      };
      const use=async locator=>{
        await locator.waitFor({state:'visible',timeout:5000});
        const timeout=webgl?30000:5500;
        if(phone)await locator.tap({timeout});else await locator.click({timeout});
      };
      const act=(k,v)=>use(page.locator('[data-a="'+k+'"]'+(v==null?'':'[data-v="'+v+'"]')+':visible').first());
      const panel=v=>act('gpPanel',v);
      const top=v=>use(page.locator('.gp-top [data-v="'+v+'"]:visible,.gp-tabs [data-v="'+v+'"]:visible').first());
      const line=()=>page.evaluate(()=>gpDraft()['ln'+UI.gpH].map(x=>x[0]));
      await load(false);
      assert.equal(await page.locator('.gpb-root').count(),1,'a new preparation mail should surface the meeting on first use');
      await top('prep');
      await page.locator('.gpb-root').waitFor();
      assert.equal(await page.locator('.gpb-advice').count(),4);
      assert.equal(await page.locator('.gpb-meeting .ui-person').count(),5);
      assert.equal(await page.evaluate(()=>UI.gpH===gpNextMatch().hand),true);
      await layout('meeting');
      const plan=await page.evaluate(()=>JSON.stringify(G.gplan||null));
      await act('gpPrepUse','all');
      assert.equal(await page.evaluate(()=>JSON.stringify(G.gplan||null)),plan,'advice submitted itself');
      assert.ok(await page.locator('.gpb-advice.matched').count()===4);
      await panel('summary');await layout('draft changes');
      assert.ok(await page.locator('.gpb-change').count()>0);
      const undo=page.locator('.gpb-change [data-a="gpUndoLine"]').first();
      const target=await undo.getAttribute('data-v');
      await use(undo);
      assert.equal(await page.evaluate(k=>gpSame(k,gpDraft(),gplDefault()),target),true,'one amendment reverted');
      await act('gpReset');
      if(phone)await panel('line');
      const original=await line();
      if(width===1366||width===390){
        await dragOrder(page,phone);
        assert.deepEqual(await line(),[...original.slice(0,2),original[3],original[2],...original.slice(4)]);
        await act('gpReset');
        assert.deepEqual(await line(),original);
      }
      await act('gpTap','s:0');
      await page.locator('.gpb-compare').waitFor();
      await act('gpTap','s:1');
      const swapped=await line();
      assert.deepEqual(swapped,[original[1],original[0],...original.slice(2)]);
      await layout('batting order');
      if(phone)assert.match(await page.locator('.gpb-guide').innerText(),/길게 눌러/);
      const reserve=page.locator('.gpb-sub:visible').first();
      const reserveId=Number((await reserve.getAttribute('data-v')).split(':')[1]);
      await use(reserve);await act('gpTap','s:8');
      assert.equal((await line())[8],reserveId);
      assert.equal(new Set(await line()).size,9);
      const hand=await page.evaluate(()=>UI.gpH);
      await act('gpH',hand==='L'?'R':'L');assert.deepEqual(await line(),original);
      await act('gpH',hand);assert.equal((await line())[8],reserveId);
      await top('off');await page.locator('.gp-off').waitFor();
      assert.equal((await line())[8],reserveId,'detail lost the draft');
      await top('prep');await panel('tac');
      await act('gpTac','st:2');await act('gpTac','bu:2');
      await page.locator('.gpb-control select').selectOption('80');
      assert.equal(await page.evaluate(()=>gpDraft().pc),80);
      await layout('tactical controls');
      await panel('summary');await layout('review with a substituted player');
      const forecast=await page.evaluate(()=>{
        const m=gpMgr(G.user);
        return gpRel(m)+gpRelCost(gpOdds(gpDraft()),m);
      });
      await act('gpSend');
      assert.ok(await page.evaluate(()=>G.gplan?.L?.pc===80&&G.gplan.L.tac.st===2&&G.gplan.L.tac.bu===2));
      assert.equal(await page.evaluate(()=>gpRel(gpMgr(G.user))),forecast,'manager feedback mismatch');
      await layout('agreement');
      await act('gpPrepDelegate');
      await page.locator('#cfm [role=dialog]').waitFor();
      await act('cfmNo');
      assert.equal(await page.evaluate(()=>G.gplan?.L.pc),80);
      await act('matchOpen');
      await page.locator('[data-a="matchPlan"]').waitFor();
      assert.equal(await page.evaluate(()=>{
        const names=[...document.querySelectorAll('.me-sp b')].map(e=>e.textContent);
        const {ours,theirs}=gpNextMatch();
        return [ours,theirs].every(p=>p&&names.includes(p.name));
      }),true,'briefing and plan have different starters');
      await act('matchPlan');
      await page.locator('.gpb-root').waitFor();
      await layout('briefing back to plan');
      await act('gpBriefInbox');
      assert.equal(await page.evaluate(()=>UI.mf),'tactics');
      await act('mailJump',await page.evaluate(()=>G.mail.find(m=>m.gpBrief?.type==='pre').id));
      await page.locator('.gpb-report').waitFor();await layout('pregame mail');
      await use(page.locator('.ibm-acts button').filter({hasText:'경기 준비 열기'}).first());
      await page.locator('.gpb-root').waitFor();await layout('from mail');
      const game=await page.evaluate(()=>{
        UI.fromMail=null;G.stops=[];G.evs=[];
        withRng(6023,()=>processDay());
        const m=G.mail.find(m=>m.gpBrief?.type==='post'), rec=G.games.find(g=>g.gid===m?.sgid);
        if(!rec||!m)return null;
        return {id:m.id,gid:rec.gid,body:m.body,scenes:rec.gpReview.reel.length};
      });
      assert.ok(game?.body.includes('한도 80구'),tag+' missing match report');
      assert.ok(game.scenes>0,'no decisions to replay');
      const blocked=await page.evaluate(id=>{
        const g=G.games[0];G.live={i:0,upto:0};spoilNews();
        const hidden=!mailById(id)&&!G.mail.some(x=>x.gpBrief&&x.day>=g.day);
        delete G.live;spoilNews();
        return hidden&&!!mailById(id);
      },game.id);
      assert.ok(blocked,'end result visible during a live game or hidden after the last out');
      await page.evaluate(()=>A.gpPrepOpen());
      await act('gpBriefInbox',game.id);
      assert.equal(await page.evaluate(()=>UI.ibSel),game.id);
      assert.equal(await page.locator('.gpb-report .gpb-score>div').count(),3);
      await layout('review mail');
      await use(page.locator('.ibm-acts button').filter({hasText:'박스스코어'}).first());
      await page.locator('#sheet .gpb-box-review').waitFor();
      assert.equal(await page.evaluate(()=>G.games[UI.game].gid),game.gid);
      await page.evaluate(()=>{closeSheets();render();});
      if(width===1366||width===390){
        await act('gpReplay',game.id);
        await page.locator('.match-dashboard').waitFor();
        assert.ok(await page.evaluate(()=>UI.cast?.recap?.tactics&&UI.cast.recap.edit.keep.has(G.games[UI.cast.g].gpReview.reel[0])&&!UI.cast.hold));
        const cue=await page.evaluate(()=>UI.cast.recap.edit.scenes[0].cue);
        const title=page.locator('#cs-bn.on .cs-hl-copy header span');
        try{
          await title.waitFor({state:'visible',timeout:webgl?90000:24000});
          assert.equal(await title.innerText(),cue,'scene caption does not identify the tactic');
          const renderer=await page.locator('#cs-3d').getAttribute('data-state');
          assert.equal(renderer,webgl?'ready':'fallback','unexpected stadium renderer');
          console.log(tag,renderer,'first scene',cue);
          if(process.env.GP_SHOTS)await page.screenshot({path:path.join(process.env.GP_SHOTS,tag+'-replay.png')});
        }catch(err){
          console.error(tag,'replay',await page.evaluate(()=>({
            play:UI.cast?.play,k:UI.cast?.k,mode:UI.cast?.mode,model:document.querySelector('#cs-3d')?.dataset.state,
            message:document.querySelector('#cs-bn')?.innerText,pre:UI.cast?.pre,running:CT.run
          })),errors);
          throw err;
        }
        await act('castReturn');
        await page.locator('.gpb-report').waitFor();
        assert.equal(await page.evaluate(()=>UI.ibSel),game.id);
        await use(page.locator('.gpb-chapters summary'));
        await layout('play list');
        const last=page.locator('.gpb-chapters button').last();
        const index=Number((await last.getAttribute('data-v')).split('|')[1]);
        await use(last);
        await page.locator('.match-dashboard').waitFor();
        assert.equal(await page.evaluate(()=>UI.cast.k),index,'did not start at selected play');
        await act('castReturn');
        await page.locator('.gpb-chapters[open]').waitFor({timeout:5000});
        assert.equal(await page.evaluate(()=>UI.ibSel),game.id);
        assert.equal(await page.evaluate(()=>!!G.live||!!G.castHold||!!UI.cast),false,'replay changed live state');
      }
      await use(page.locator('.ibm-acts button').filter({hasText:'다음 경기 준비'}).first());
      await page.locator('.gpb-root').waitFor();
      await layout('next game');
      assert.equal(await page.evaluate(()=>UI.gpH===gpNextMatch().hand),true);
      await page.evaluate(()=>{
        const D=gpDraft();
        G.players[D['ln'+UI.gpH][0][0]].name='매우 긴 이름의 외국인선수';
        const coaches=coachesOf(G.user);if(coaches.bc)coaches.bc.name='긴이름 타격코치';
        render();
      });
      await layout('long names');
      await page.evaluate(id=>{
        G.games.length=0;A.gpBriefInbox(id);
      },game.id);
      assert.equal(await page.locator('.ibm-acts button:disabled').count(),1,'archived box link still active');
      assert.equal(await page.locator('.gpb-replay').count(),0,'expired replay still active');
      assert.equal(await page.evaluate(()=>mailFilter('tactics').every(m=>m.gpBrief)),true);
      assert.equal(await page.evaluate(id=>mailById(id).body,game.id),game.body);
      await page.evaluate(()=>{G.mail=G.mail.filter(m=>!m.gpBrief);A.gpBriefInbox();});
      await page.locator('.ibx-empty [data-a=gpPrepOpen]').waitFor({timeout:5000});
      await act('gpPrepOpen');
      await page.locator('.gpb-root').waitFor();
      if(width===1366||width===390){
        await load(true);
        assert.equal(await page.locator('.gpb-root').count(),1,'did not remember the preparation view');
        await top('def');
        await load(true);
        assert.equal(await page.locator('.gp-def').count(),1,'did not remember the field view');
        await top('prep');
      }
      assert.deepEqual(errors,[],tag+' browser errors');
      console.log('PASS '+tag+' lineup, meeting, agreement, mail, box, replay checks');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
