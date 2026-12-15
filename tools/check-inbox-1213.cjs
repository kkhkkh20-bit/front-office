'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

const root=path.resolve(__dirname,'..');
const output=process.env.SHOT_DIR||path.join(root,'docs/claude/inbox-1213');

async function verify(page,width,height){
  const sizes=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.scrollingElement.scrollHeight}));
  assert.ok(sizes.w<=width+1,'Horizontal page overflow at '+width);
  if(width>=1366)assert.ok(sizes.h<=height+1,'Desktop page scroll');
}
async function checkInboxActions(page,width,height){
  // An old folded day may have disappeared from this filter or been deleted.
  const ids=await page.evaluate(()=>{
    closeSheets();G.mail=[];G.stops=[];G.evs=[];G.offers=[];
    const add=(age,title,read=true)=>{
      const m=mail('운영팀',title,title+' 관련 안내입니다.',{kind:'일반'});
      m.day=G.day-age;m.read=read;return m;
    };
    const older=add(4,'예전 보고'),past=add(2,'지난 회의'),today=add(0,'오늘 안내');
    const offer=add(0,'트레이드 답변');offer.oid='qc-pending';const from=G.teams.find(t=>t.id!==G.user).id;
    const player=tid=>playersOf(tid).find(p=>!p.prospect&&!p.foreign&&!p.ys).id;
    G.offers=[{id:offer.oid,from,give:[player(from)],get:[player(G.user)],day:G.day,exp:G.day+2}];
    const event=add(0,'진행 중인 선택');G.evs=[{id:'qc-open',mid:event.id,done:false}];
    const unread=add(0,'추가 소식',false);
    G.stops=[past,offer,event,unread];G.ibFold={[G.day-12]:true};
    UI.mf='default';UI.mfPriority='all';UI.mfFrom=null;UI.mfUnread=false;UI._ibFirst=true;
    UI.ibSel=UI.ibOpen=UI.mailFocus=null;A.inbox();
    return {day:G.day,remove:[older.id,past.id,today.id],keep:[offer.id,event.id,unread.id],pending:ibDecide(offer)};
  });
  assert(ids.pending,'expected a live choice even after reading');
  const toggle=page.locator('.ibx-q-fold');
  const visible=()=>page.evaluate(day=>[day,day-2,day-4,day-12].map(d=>!!G.ibFold[d]),ids.day);
  assert.equal(await toggle.innerText(),'날짜 접기');
  await toggle.click();
  assert.deepEqual(await visible(),[false,true,true,true],'first click should fold only the current older days');
  assert.equal(await toggle.innerText(),'날짜 펼치기');
  assert.equal(await page.locator('.ibx-day[aria-expanded=false]').count(),2);
  await page.waitForTimeout(450);
  await toggle.click();
  assert.deepEqual(await visible(),[false,false,false,true],'unrelated date lost its preference');
  assert.equal(await page.locator('.ibx-day[aria-expanded=false]').count(),0);
  await verify(page,width,height);
  const options=page.locator('button.ibx-opt');
  await options.click();
  assert(await page.locator('[data-a=ibDelRead]').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.sec-menu').count(),0);
  for(const yes of [false,true]){
    await options.click();
    const del=page.locator('[data-a=ibDelRead]');
    assert(await del.isVisible(),'reopen after Escape or a cancelled command');
    let question;
    page.once('dialog',async d=>{question=d.message();if(yes)await d.accept();else await d.dismiss();});
    await del.click();
    assert.match(question,/읽은 소식 3건/);
    const result=await page.evaluate(ids=>{
      const has=(L,id)=>L.some(m=>m.id===id);
      return {kept:ids.keep.every(id=>has(G.mail,id)&&has(G.stops,id)),unread:!mailById(ids.keep[2]).read,
        read:ids.remove.filter(id=>has(G.mail,id)).length,stop:has(G.stops,ids.remove[1])};
    },ids);
    assert.deepEqual(result,{kept:true,unread:true,read:yes?0:3,stop:!yes});
    assert.equal(await page.locator('.sec-menu').count(),0,'stale menu after delete command');
  }
  await verify(page,width,height);
}
async function checkFilteredArticle(page,width,height){
  for(const mode of ['last','two','link','decision','matching']){
    const record=await page.evaluate(mode=>{
      closeSheets(); G.mail=[]; G.stops=[]; G.evs=[]; G.offers=[]; delete G.ibFold;
      UI.mf='default'; UI.mfPriority='all'; UI.mfFrom=null; UI.mfUnread=false; UI._ibFirst=true;
      UI.ibSel=UI.ibOpen=UI.mailFocus=null;
      // Each mode replaces every mail. Do not inherit a tap on the previous fixture at the same coordinates.
      UI._clk=null;
      const m=mail('운영팀','협상 결과 확인','검사용 협상 본문입니다.',{kind:'일반'});
      m.read=false;
      if(mode==='decision'){
        m.oid='filter-offer'; const from=G.teams.find(t=>t.id!==G.user).id;
        const player=tid=>playersOf(tid).find(p=>!p.prospect&&!p.foreign&&!p.ys).id;
        G.offers=[{id:m.oid,from,give:[player(from)],get:[player(G.user)],day:G.day,exp:G.day+2}];
      }
      let other;
      if(['two','decision','matching'].includes(mode)){
        other=mail('스카우트팀','별도 보고서','다른 보낸이의 내용입니다.',{kind:'일반'});
        other.read=false;
      }
      A.inbox();
      if(mode==='decision')A.mfFrom('스카우트팀');
      else{
        if(mode==='matching')A.mfFrom('운영팀');
        A.mfUnread();
      }
      return {id:m.id,other:other?.id,fold:Object.hasOwn(G,'ibFold'),unread:UI.mfUnread,from:UI.mfFrom};
    },mode);
    assert.equal(record.fold,false,'reading inbox allocated folding state');
    if(mode==='decision'){
      assert.equal(record.from,'스카우트팀');
      await page.locator('.ibx-q-dec').first().click();
    }else{
      assert.equal(record.unread,true);
      if(mode==='link')await page.evaluate(id=>A.openMail(id),record.id);
      else await page.locator('.ibr[data-mid="'+record.id+'"]').first().click();
    }
    const article=page.locator('article[data-mid="'+record.id+'"]');
    assert.ok(await article.isVisible(),mode+' at '+width+' hid the opened message');
    assert.match(await article.innerText(),/검사용 협상 본문/);
    const result=await page.evaluate(({id,other})=>[mailById(id).read,UI.mfUnread,UI.mfFrom,
      !!(other&&mailById(other).read),Object.hasOwn(G,'ibFold'),UI.ibSel===id],record);
    assert.deepEqual(result,[true,false,mode==='matching'?'운영팀':null,false,false,true],mode);
    await verify(page,width,height);
    if(mode==='last')await page.screenshot({path:path.join(output,'unread-'+width+'.png')});
    if(!await page.evaluate(()=>ibWide())){
      await page.locator('.ibx-mback [data-a=ibBack]').click();
      assert.ok(await page.locator('.ibr[data-mid="'+record.id+'"]').isVisible(),'back to list');
    }
  }
}

async function run(){
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    fs.mkdirSync(output,{recursive:true});
    for(const [width,height] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,{}, {timeout:120000});
      const ids=await page.evaluate(()=>{
        DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
        while(G.fd&&!G.fd.done)fdAdvance(true);
        G.tut={done:true,step:99}; G.medSet=true;
        G.mail=[]; G.stops=[]; G.evs=[];
        const p=playersOf(G.user).find(q=>!q.prospect);
        const summary1=mail('운영팀','외국인 재계약을 마쳤습니다',p.name+'의 재계약을 처리했습니다.',{kind:'연봉',delegated:true,ref:p.id,acts:[{a:'player',v:p.id,l:'선수 보기'}]});
        const summary2=mail('스카우트팀','출장 일정을 정했습니다','이번 주 고교 경기 세 곳에 보냅니다.',{kind:'스카우트',delegated:true,acts:[{a:'go',v:'staff:scouts',l:'스카우트 화면'}]});
        const summary3=mail('부단장','트레이드 검토를 마쳤습니다','현재 선수단을 유지합니다.',{kind:'위임'});
        const reference=mail('리그 사무국','리그 주간 소식','다른 구단의 선수 이동과 주간 기록입니다.',{kind:'리그'});
        const normal=mail('프런트','구단 방문 안내','다음 주 방문자 일정을 확인합니다.',{kind:'일반'});
        const urgent=mail('구단주실','구단주 신뢰 경고','성적 목표와 예산안을 다시 확인합니다.',{kind:'구단주'});
        const offer=mail('부단장','트레이드 제안 · 내일까지','입단 조건을 확인합니다.',{kind:'트레이드',deadline:G.day+1,delegated:true});
        G.teams[G.user].patchIdentity={...G.teams[G.user].patchIdentity,homeColor:'#ffffff'};
        UI.title=false; closeSheets(); A.inbox();
        return {summary1:summary1.id,summary2:summary2.id,summary3:summary3.id,reference:reference.id,normal:normal.id,urgent:urgent.id,offer:offer.id};
      });
      const row=id=>page.locator('.ibr[data-mid="'+id+'"]');
      const summary=page.locator('.ibx-list').getByRole('button',{name:/오늘 위임 처리 3건/});
      const recent=page.locator('.ibx-dash .ibs-box:last-child');
      const filter=key=>page.locator('[data-a=mfPriority][data-v='+key+']');
      await summary.waitFor();
      assert.equal(await summary.count(),1);
      if(width===1366){
        const shortcut=recent.getByRole('button',{name:/오늘 위임 처리 3건/});
        assert.equal(await shortcut.count(),1);
        assert.equal(await shortcut.getAttribute('data-v'),await summary.getAttribute('data-v'));
        for(const id of [ids.summary1,ids.summary2,ids.summary3]){
          assert.equal(await recent.locator('[data-v="'+id+'"]').count(),0,'individual delegated message in the recent list');
        }
      }else assert.equal(await recent.count(),0);
      assert.equal(await row(ids.summary1).count(),0);
      assert.equal(await row(ids.offer).count(),1);
      assert.equal(await page.evaluate(()=>ibImportantUnread()),2);
      await verify(page,width,height);
      if(width===1366){
        await summary.click();
        await page.locator('.ibx-summary-items li').first().waitFor();
        assert.equal(await page.locator('.ibx-summary-items li').count(),3);
        await verify(page,width,height);
      }
      await page.screenshot({path:path.join(output,'inbox-'+width+'.png')});

      if(width===390){
        await summary.click();
        await page.locator('.ibx-summary-items li').first().waitFor();
        assert.equal(await page.locator('.ibx-summary-items li').count(),3);
        await verify(page,width,height);
        await page.locator('[data-a=ibBack]').click();
      }
      assert.equal(await page.evaluate(ids=>[ids.summary1,ids.summary2,ids.summary3].every(id=>mailById(id).read),ids),true);
      await filter('important').click();
      assert.equal(await row(ids.urgent).count(),1);
      assert.equal(await row(ids.urgent).locator('img.av').evaluate(img=>getComputedStyle(img).boxShadow),'none',
        'A white home uniform must not draw a stripe below the sender portrait');
      assert.equal(await row(ids.normal).count(),0);
      assert.equal(await summary.count(),0);
      await filter('normal').click();
      assert.equal(await row(ids.normal).count(),1);
      assert.equal(await row(ids.urgent).count(),0);
      await filter('reference').click();
      assert.equal(await row(ids.reference).count(),1);
      await page.locator('[data-a=readReference]').click();
      assert.deepEqual(await page.evaluate(ids=>[ids.reference,ids.normal,ids.urgent,ids.offer].map(id=>mailById(id).read),ids),[true,false,false,false]);
      assert.equal(await page.evaluate(()=>ibImportantUnread()),2);
      await filter('all').click();
      await page.evaluate(id=>A.mailJump(id),ids.summary1);
      const target=page.locator('.ibx-summary-items').getByRole('button',{name:'선수 보기'});
      await target.click();
      await page.waitForFunction(()=>!!UI.person||UI.sheet!=null);
      await checkInboxActions(page,width,height);
      await checkFilteredArticle(page,width,height);
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'×'+height+' importance, summary, links, date folding, protected deletion, filtered articles and layout');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    await server.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
