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
        UI.title=false; closeSheets(); A.inbox();
        return {summary1:summary1.id,summary2:summary2.id,summary3:summary3.id,reference:reference.id,normal:normal.id,urgent:urgent.id,offer:offer.id};
      });
      const row=id=>page.locator('.ibr[data-mid="'+id+'"]');
      const summary=page.getByRole('button',{name:/오늘 위임 처리 3건/});
      const filter=key=>page.locator('[data-a=mfPriority][data-v='+key+']');
      await summary.waitFor();
      assert.equal(await summary.count(),1);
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
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'×'+height+' importance, summary, links and layout');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    await server.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
