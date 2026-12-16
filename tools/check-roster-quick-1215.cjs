/* Synthetic league. Local static files and the production browser workbook codec only. */
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const server=await startSiteServer(process.env.ROSTER_SITE||path.resolve(__dirname,'../site'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const shot=process.env.SHOT,errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:800},acceptDownloads:true});
    page.setDefaultTimeout(60000);
    page.on('pageerror',e=>{console.error('page',e.message);errors.push(e.message);});
    page.on('dialog',d=>d.accept());
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/api/**',r=>r.abort());
    await openSiteGame(page,server.url);
    await page.evaluate(()=>{DEMO.on=false;A.tsGo('mode');A.rsOpen();rsWorld(2027);});
    await page.waitForFunction(()=>!!RS_WORLDS[2027]?.j);
    const content=await page.evaluate(async()=>{
      const codec=await exlLoad(),b=rosterSetSimpleTemplate(2027),c=tfull(JSON.parse(RS_WORLDS[2027].j).teams[0]);
      b.선수=[['이름','구단','생년월일','포지션','투타','지명 연도','지명 방식','충성심','메이저 선호도'],
        ['예구름',c,'2000-03-04','3B','우투우타',2019,'1차 지명',15,87]];
      for(let i=1;i<=46;i++)b.선수.push(['나'+String.fromCharCode(0xac00+i)+'별',c,'2004-03-06',i<20?'SP':i<25?'C':'CF','우투우타']);
      b.기록=[['이름','구단','생년월일','구분','역할','리그','경기','타석','타수','안타','2루타','3루타','홈런','볼넷','사구','삼진','도루','도루실패']];
      for(const [y,g,pa,ab,h,d,hr,bb,so] of [[2026,130,546,490,160,25,29,51,87],[2025,28,120,110,32,5,4,8,22],[2024,136,571,513,171,26,37,52,98],[2023,53,173,150,32,8,2,19,47]]){
        b.기록.push(['예구름',c,'2000-03-04',y,'타자','1군',g,pa,ab,h,d,0,hr,bb,2,so,4,2]);
      }
      b.지명이력=[RS_PICK_HEADERS,[2019,'새벽','2차 지명',2,18,'예바람','2000-01-20','SS','하늘고'],
        [2019,'물결','육성선수','','','예물결','1999-11-17','C','바다고'],[2018,'새벽','2차 지명',1,7,'예누리','1999-02-02','투수','푸른고']];
      b.수비기록=[RS_FIELD_HEADERS,['예구름','2000-03-04',2026,'하늘','CF',5,4,34,9,0,0],
        ['예구름','2000-03-04',2025,'하늘','중견수',20,7,81,14,1,1],['예구름','2000-03-04',2026,'하늘','3B',124,116,'986.2',86,267,9]];
      b.구단연혁=[RS_STORY_H,[0,1989,'창단','','하늘'],[0,2007,'첫 우승','한국시리즈','하늘'],['',1998,'우승','한국시리즈','구름']];
      b.구단인물=[RS_ICON_H,[0,'예다솜','외야수','1989~2007','창단 멤버',89,'예',2007]];
      b.수상=[RS_MEDAL_HEADERS,[2024,'MVP','','예구름','하늘','2000-03-04']];
      const H=b.구단[0];b.구단[1][H.indexOf('구단주')]='예여름';
      b.스태프=[['구단','보직','이름','보직 코드','작전','감독 경력'],[c,'감독','예겨울','mgr',71,'명문 감독']];
      return Array.from(codec.write(b));
    });
    const snap=async label=>{
      await page.evaluate(()=>document.activeElement?.blur());
      for(const width of [1366,390,320]){
        await page.setViewportSize({width,height:width===1366?768:844});
        if(label==='park'){
          await page.evaluate(()=>listSheetClose());
          await page.click('.tp-club[data-v="0"]');
          await page.waitForSelector('.tp-squad.has-park');
          assert.ok(await page.locator('.tp-squad').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
        }
        if(label==='icons')await page.locator('[data-rsh="구단인물"] .rsh-item[open]').evaluate(el=>el.scrollIntoView({block:'start'}));
        if(label==='three')await page.locator('[data-rse-recent]').evaluate(el=>el.scrollIntoView({block:'start'}));
        const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(excess<=1,label+' horizontal overflow '+width+' '+excess);
        if(shot){fs.mkdirSync(shot,{recursive:true});await page.screenshot({path:path.join(shot,label+'-'+width+'.png')});}
      }
      await page.setViewportSize({width:1366,height:768});
      // Let the title shell finish its delayed viewport redraw before the next form action.
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.waitForFunction(()=>!window.__readingRedraw&&!window.__rzWide||window.__rzHeld);
    };
    const button=(a,v)=>page.locator('[data-a="'+a+'"]'+(v===undefined?'':'[data-v="'+v+'"]')).first().click();
    const entry=name=>page.locator('.rsq-entry').filter({hasText:name}).first().click();
    const set=async(label,text)=>{
      const input=page.locator('.rse-field').filter({has:page.locator('span').filter({hasText:new RegExp('^'+label+'$')})}).locator('input:not([type="file"]),textarea').first();
      await input.fill(text);
      await input.press('Tab');
    };
    const fail=async()=>console.log('ui',await page.evaluate(()=>[UI.sstep,UI.rse?.tab,UI.rse?.detail,UI.rse?.msg,UI.rs?.msg,UI.rs?.preview?.errors?.slice(0,3),UI.rs?.preview?.warnings?.slice(0,3),document.body.innerText.slice(0,300)]));
    try{
      await snap('home'); await button('rsTab','make');
      await page.locator('[data-rs-edit-file]').first().setInputFiles({name:'practice.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(content)});
      await page.waitForFunction(()=>!!UI.rse?.sheets&&!!UI.rse.simple);
      const original=await page.evaluate(()=>UI.rs.sel);
      await page.fill('[data-rsq-find]','예구름');
      assert.equal(await page.locator('.rsq-entry').count(),1);
      await snap('list');
      await button('rseTab','c');await entry('예여름');await set('구단주','예가을');await set('구장명','별자리 야구장');
      const park=await page.evaluate(()=>{
        const c=document.createElement('canvas');c.width=960;c.height=540;
        const g=c.getContext('2d'),a=g.createLinearGradient(0,0,0,540);
        a.addColorStop(0,'#5094be');a.addColorStop(.33,'#ffdcac');a.addColorStop(.34,'#234160');a.addColorStop(1,'#073044');
        g.fillStyle=a;g.fillRect(0,0,960,540);
        for(const [x,y,col] of [[540,276,'#329560'],[346,198,'#b8874d'],[284,155,'#57a347']]){
          g.fillStyle=col;g.beginPath();g.moveTo(480,464);g.ellipse(480,464,x,y,0,-2.49,-.65);g.fill();
        }
        return c.toDataURL().split(',')[1];
      });
      const pickFile=page.locator('.rse-park [data-rse-img]').first();
      await pickFile.setInputFiles({name:'park.png',mimeType:'image/png',buffer:Buffer.from(park,'base64')});
      await page.waitForSelector('.rse-park img');
      await page.click('[data-rsh="구단인물"]>summary');
      await button('rseHeritageRow','구단인물:0');
      const icon=page.locator('[data-rsh="구단인물"] .rsh-item[open]');
      await icon.getByLabel('이름',{exact:true}).fill('예노을');
      await icon.getByLabel('포지션',{exact:true}).fill('포수');
      const reservedNo=await page.evaluate(()=>{
        const [h,...players]=UI.rse.sheets.선수, [c,...clubs]=UI.rse.sheets.구단;
        return String(players.find(r=>clubs[0][c.indexOf('구단명')]===r[h.indexOf('구단')]&&r[h.indexOf('이름')]==='예구름')[h.indexOf('등번호')]);
      });
      await icon.getByLabel('등번호',{exact:true}).fill(reservedNo);
      await icon.getByLabel('소개',{exact:true}).fill('리그 첫 우승 포수');
      await icon.getByLabel('영구결번',{exact:true}).selectOption({label:'예'});
      await icon.getByLabel('결번 연도',{exact:true}).fill('2015');
      assert.ok((await page.locator('[data-rsh-alert]').textContent()).includes('예구름'));
      await button('rseFreeNumbers');
      await icon.getByLabel('이름',{exact:true}).scrollIntoViewIfNeeded();
      await snap('icons');
      await page.click('[data-rsh="구단연혁"]>summary');
      await button('rseHeritageRow','구단연혁:0');
      const story=page.locator('[data-rsh="구단연혁"] .rsh-item[open]');
      await story.getByLabel('연도',{exact:true}).fill('1993');
      await story.getByLabel('내용',{exact:true}).fill('새 구장 개장');
      await button('rseDetail','0');
      await button('rseTab','f');await button('rseAddCandidate');
      await set('이름','예하늘');await set('감독 경력','강팀 감독');await set('작전','28');
      await snap('candidate');await button('rseDropCandidate');
      await button('rseUndo');
      assert.ok(await page.evaluate(()=>UI.rse.sheets.스태프.some(r=>r.includes('예하늘'))));
      await button('rseTab','p');await page.fill('[data-rsq-find]','예구름');await entry('예구름');
      const report=page.locator('[data-rse-recent]');
      const fields=()=>page.evaluate(()=>{
        const sh=UI.rse.sheets.선수,row=sh.find(r=>r[sh[0].indexOf('이름')]==='예구름');
        return ['컨택','파워','선구안','충성심','잠재력','세부 BABIP'].map(k=>row[sh[0].indexOf(k)]);
      });
      await set('컨택','31');
      const previous=await fields();
      await report.locator('summary').click();
      await report.locator('[data-rse-grade]').first().waitFor();
      assert.equal(await report.locator('.rse-recent-years>div').count(),4);
      assert.ok((await report.innerText()).includes('2026년 50%')&&!(await report.innerText()).includes('2023'));
      assert.deepEqual(await fields(),previous);
      assert.equal(await report.locator('label').filter({hasText:'컨택'}).locator('input').isChecked(),false);
      await snap('three');
      await button('rseRecentAll');
      const all=report.locator('[data-rse-grade]:enabled');
      assert.equal(await all.count(),await report.locator('[data-rse-grade]:checked').count());
      await button('rseRecentAll');
      assert.ok(await page.locator('[data-a=rseRecentApply]').isDisabled());
      await report.locator('label').filter({hasText:'컨택'}).click();
      await button('rseRecentApply');
      const applied=await fields();
      assert.ok(applied[0]>31&&previous[0]===31);
      assert.deepEqual(applied.slice(1),previous.slice(1));
      await button('rseDetail','0');await button('rseUndo');
      assert.deepEqual(await fields(),previous);
      await entry('예구름');await set('컨택','');
      await page.locator('[data-rse-special=pick] summary').click();await set('메이저 선호도','98');
      await snap('history');await button('rseAwardAdd','gg');
      await snap('medals');
      await button('rseDetail','0');
      await page.waitForFunction(()=>UI.rse?.tab==='p'&&UI.rse.detail&&performance.now()-UI._clk.t>=410);
      assert.ok((await page.locator('.rse-form').innerText()).includes('2026 골든글러브 3루수'));
      await button('rseDetail','0');await button('rseSavePlay');
      await page.waitForFunction(()=>!!document.querySelector('.tp-club')||!!UI.rse?.bad||!!UI.rs?.bad||UI.sstep==='roster'&&UI.rs?.preview?.warnings?.length&&!!UI.rs?.msg);
      assert.equal(await page.locator('.tp-club').count(),10);
      const saved=await page.evaluate(async id=>{
        const a=await rsLibGet(id),b=await rsLibGet(UI.rs.sel);
        return [!!a,!!b,id!==UI.rs.sel,b?.editor,b?.layout];
      },original);
      assert.deepEqual(saved,[true,true,true,true,'list']);
      await page.click('.tp-club[data-v="0"]');
      await page.waitForSelector('.tp-squad.has-park');
      assert.equal(await page.locator('.tp-squad-head small').textContent(),'별자리 야구장');
      await page.click('[data-cpick=club][data-v="1"]');
      assert.equal(await page.locator('.tp-squad.has-park,.tp-squad-head small').count(),0);
      await page.click('[data-cpick=club][data-v="-1"]');
      assert.match(await page.locator('.tp-squad-head').evaluate(e=>getComputedStyle(e).backgroundImage),/data:image/);
      const draft=await page.locator('.tp-overview span').last().textContent();
      assert.match(draft,/^신인 \d+순위$/);
      await snap('park');
      await page.evaluate(()=>listSheetClose());
      await page.click('.tp-club[data-v="0"]');
      await page.click('[data-cpick=choose][data-v="0"]');
      await page.waitForSelector('.tp-gm-park');
      assert.equal(await page.locator('.tp-gm-park .ts-h small').textContent(),'별자리 야구장');
      assert.equal(await page.locator('.gp-dr1 b').textContent(),draft.slice(3));
      await snap('parkGM');
      await page.fill('#gp-name','단장');await page.click('[data-a=gpStart]');
      await page.waitForFunction(()=>!UI.title&&G?.players&&!document.querySelector('[data-a=gpStart]'));
      const state=await page.evaluate(()=>{
        const p=domestic(0).find(q=>q.name==='예구름'), cand=G.mmarket.find(m=>m.name==='예하늘');
        return [p?.pers?.pro,p?.pers?.loy,p?.mlb,rsDraftText(p),p?.aw?.join('/'),mentalRead(p,'pro').t,bossOf(0).own.name,G.mgr[0].name,cand?.small,cand?.career];
      });
      console.log('claimed',state);
      assert.deepEqual(state,[10,15,98,'2019년 1차 지명','2024 MVP/2026 골든글러브(3루수)','보통(기본)','예가을','예겨울',28,'강팀 감독']);
      assert.deepEqual(await page.evaluate(()=>[clubLoreFor(0)?.events.length,playerReservedNos(0).map(p=>p.no).sort(),clubLoreFor(0)?.legends[0]?.name,rsPreTitlesView([]).includes('구름'),clubLoreRoom().includes('새 구장 개장')]),[3,[+reservedNo,89].sort(),'예노을',true,true]);
      await snap('started');
      const field=await page.evaluate(()=>{
        const p=domestic(0).find(q=>q.name==='예구름');
        const t=document.createElement('div');t.innerHTML=fdTable(p);
        const rows=[...t.querySelectorAll('.tot')].find(r=>r.textContent.includes('중견수'));
        return [p?.rsField?.length,posExp(p,'CF'),rows?[...rows.cells].slice(3,6).map(c=>c.textContent):[]];
      });
      assert.deepEqual(field,[3,56,['25','11','115']]);
      await page.evaluate(()=>A.rsPicksGo('2019'));
      await page.waitForSelector('.rs-pick-item');
      await snap('picks');
      assert.equal(await page.locator('.rs-pick-item').count(),3);
      assert.match(await page.locator('.rs-pick-card').innerText(),/전체 18순위/);
      await page.selectOption('[data-rs-pick=club]','새벽');
      assert.equal(await page.locator('.rs-pick-item').count(),1);
      await page.selectOption('[data-rs-pick=y]','2018');
      assert.match(await page.locator('.rs-pick-item').innerText(),/예누리/);
      await button('rsPicksReset');await page.fill('[data-rs-pick=q]','예구름');
      await page.click('.rs-pick-item [data-a=player]');
      await page.waitForSelector('.pf-posfield');
      await snap('field');
      assert.match(await page.locator('.pf-posfield [title*="중견수"]').getAttribute('title'),/25경기/);
      assert.deepEqual(errors,[]);
      console.log('PASS quick file edit, candidate undo, biography, awards, independent copy and start');
    }catch(e){await fail();throw e;}
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
