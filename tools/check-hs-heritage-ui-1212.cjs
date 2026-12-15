/* Real school season, archived alumnus and both layout widths. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        FO_RNG=seededRand('hs5-browser');
        DEMO.on=false; newGame(6); fdStart(); fdAdvance(false);
        while(G.fd&&!G.fd.done)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        schList(); const y=G.year, d0=dnum(y,3,1); G.day=d0; amFillOpen(y);
        const S=G.amL=amNewSeason(y,true);
        for(let d=d0;d<=dnum(y,8,31);d++){G.day=d;amPlayDay(S,d);}
        G.day=dnum(y,9,1); amSeasonEnd(S);
        const n=G.hs5.years[y].rank[0][0], s=G.schools[n];
        schSetCoach(s,{...s.coach,id:'ui-replacement',name:'새 지도자',y0:y},'dir');
        const tc=Object.values(G.coach[G.teams[0].id]).find(Boolean); tc.cpSchool=n; /* living world 12-14: alumni coach card */
        const p=Object.values(G.players).find(p=>!p.foreign&&!p.isP&&p.team!=null);
        p.school=n; p.retY=y; p.hist=[{...ZB,y,t:p.team,lvl:'1군',g:20,pa:70,ab:60,h:20,hr:3}];
        archPlayer(p); delete G.players[p.id];
        G.abroad.unshift({id:99123,name:'해외 직행 선수',lg:'MLB',club:'해외구단',pj:JSON.stringify({id:99123,school:n})});
        G.stops=[]; A.go('league:am'); A.amSch(n);
      });
      await page.locator('button[data-a="schTab"][data-v="heritage"]').first().click();
      const view=page.locator('.hs5-page');
      await view.getByRole('heading',{name:/전국 최종 순위/}).waitFor();
      const body=await view.innerText();
      for(const title of ['올해 신입생 평균','연고 학교','학교 명성을 다시 더하지 않습니다','올해의 학교','올해의 선수','프로 졸업생','은퇴','해외 현역','역대 감독','새 지도자','지도자가 된 동문']){
        assert.ok(body.includes(title),`Missing ${title} at ${width}`);
      }
      const size=await page.evaluate(()=>{const d=document.documentElement;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight];});
      assert.ok(size[0]<=size[1]+1,`${width} horizontal overflow ${size}`);
      if(width===1366)assert.ok(size[2]<=size[3]+1,`Desktop page scroll ${size}`);
      if(process.env.SHOT){
        fs.mkdirSync(process.env.SHOT,{recursive:true});
        await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
        await page.screenshot({path:path.join(process.env.SHOT,`heritage-${width}.png`)});
        if(width===390){
          await view.getByRole('heading',{name:'역대 감독'}).scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(process.env.SHOT,`history-${width}.png`)});
          await view.getByRole('heading',{name:/지도자가 된 동문/}).scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(process.env.SHOT,`alumni-coach-${width}.png`)});
        }
      }
      assert.doesNotMatch(body,/명성 20점 차이/);
      const visited=await page.evaluate(()=>{
        resignGM();
        const n=hsDirOpenings()[0];
        if(!n||hsDirTake(n))throw Error('Could not appoint a director');
        const M=hsdMs(), entry=M.L.find(e=>e.rv);
        if(!entry||hsdMsVisit(entry.id))throw Error('No recruit reached');
        G.stops=[]; A.hsdGo('rec');
        return String(entry.id);
      });
      // review9 12-12 old → new: prestige affects the natural school. Check actual
      // odds, not a second prestige bonus in the final choice.
      const odds=page.locator('.hsd-ms-b').filter({has:page.locator(`button[data-a="hsdVisit"][data-v="${visited}"]`)});
      await odds.waitFor();
      const recruiting=await page.locator('.hsd-rec').innerText();
      assert.match(recruiting,/이번 달 방문 .*12월 31일 결정/);
      const tip=await page.locator('.hsd-rec .hi-i[data-tip*="중학교 3학년"]').getAttribute('data-tip');
      assert.match(tip,/학교 명성은 연고 학교.*다시 더하지 않습니다/);
      async function checkOdds(){
        const result=await page.evaluate(id=>{
          const J=hsDir(), M=hsdMs(), rows=Array.from(document.querySelectorAll('.hsd-ms-b'));
          const actual=rows.map(row=>[row.querySelector('[data-a="hsdVisit"]').dataset.v,row.querySelector('.num').textContent]);
          const expected=M.L.map(e=>{
            const pr=hsdMsOdds(e)[J.n];
            return [String(e.id),pr==null?'-':Math.round(pr*100)+'%'];
          });
          const e=hsdMsE(id);
          return {expected,actual,pr:hsdMsOdds(e)[J.n],neutral:hsdMsOdds(e,true)[J.n],v:e.v,off:!!e.off};
        },visited);
        assert.deepEqual(result.actual.sort(),result.expected.sort());
        assert.equal(result.pr,result.neutral);
        assert.ok(result.pr>0&&result.pr<1&&result.v===1);
        assert.equal(await page.locator('.hsd-ms-b').filter({hasText:/명성 .*%p/}).count(),0);
        return result;
      }
      const before=await checkOdds();
      assert.equal(before.off,false);
      const waive=odds.locator('button[data-a="hsdWaive"]');
      async function toggleWaiver(label){
        // Cancel appears on the same spot. A distinct gesture must be outside
        // the 400 ms protection for a changed action (41_guard_boot).
        await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);
        assert.equal(await waive.innerText(),label);
        if(width===390)await waive.tap();
        else await waive.click();
      }
      await toggleWaiver('감면');
      const reduced=await checkOdds();
      assert.ok(reduced.off&&reduced.pr>before.pr,'Waiver should increase the chance');
      await toggleWaiver('감면 취소');
      assert.deepEqual(await checkOdds(),before);
      const recruitSize=await page.evaluate(()=>{const d=document.documentElement;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight];});
      assert.ok(recruitSize[0]<=recruitSize[1]+1,`Recruiting horizontal overflow ${recruitSize}`);
      if(width===1366)assert.ok(recruitSize[2]<=recruitSize[3]+1,`Recruiting desktop scroll ${recruitSize}`);
      if(process.env.SHOT){
        await odds.scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(process.env.SHOT,`recruit-${width}.png`)});
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS high-school heritage ${width}×${height}`);
      await context.close();
    }
  }catch(e){console.error(e);process.exitCode=1;}
  finally{if(browser)await browser.close();await server.close();}
})();
