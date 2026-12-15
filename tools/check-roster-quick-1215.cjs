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
      b.기록=[];
      b.수상=[RS_MEDAL_HEADERS,[2024,'MVP','','예구름','하늘','2000-03-04']];
      const H=b.구단[0];b.구단[1][H.indexOf('구단주')]='예여름';
      b.스태프=[['구단','보직','이름','보직 코드','작전','감독 경력'],[c,'감독','예겨울','mgr',71,'명문 감독']];
      return Array.from(codec.write(b));
    });
    const snap=async label=>{
      for(const width of [1366,390,320]){
        await page.setViewportSize({width,height:width===1366?768:844});
        const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(excess<=1,label+' horizontal overflow '+width+' '+excess);
        if(shot){fs.mkdirSync(shot,{recursive:true});await page.screenshot({path:path.join(shot,label+'-'+width+'.png')});}
      }
      await page.setViewportSize({width:1366,height:768});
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
      await snap('home');
      await page.locator('[data-rs-edit-file]').first().setInputFiles({name:'practice.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(content)});
      await page.waitForFunction(()=>!!UI.rse?.sheets&&!!UI.rse.simple);
      const original=await page.evaluate(()=>UI.rs.sel);
      await page.fill('[data-rsq-find]','예구름');
      assert.equal(await page.locator('.rsq-entry').count(),1);
      await snap('list');
      await button('rseTab','c');await entry('예여름');await set('구단주','예가을');await button('rseDetail','0');
      await button('rseTab','f');await button('rseAddCandidate');
      await set('이름','예하늘');await set('감독 경력','강팀 감독');await set('작전','28');
      await snap('candidate');await button('rseDropCandidate');
      await button('rseUndo');
      assert.ok(await page.evaluate(()=>UI.rse.sheets.스태프.some(r=>r.includes('예하늘'))));
      await button('rseTab','p');await page.fill('[data-rsq-find]','예구름');await entry('예구름');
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
      await page.click('[data-cpick=choose][data-v="0"]');
      await page.fill('#gp-name','단장');await page.click('[data-a=gpStart]');
      await page.waitForFunction(()=>!UI.title&&G?.players&&!document.querySelector('[data-a=gpStart]'));
      const state=await page.evaluate(()=>{
        const p=domestic(0).find(q=>q.name==='예구름'), cand=G.mmarket.find(m=>m.name==='예하늘');
        return [p?.pers?.pro,p?.pers?.loy,p?.mlb,rsDraftText(p),p?.aw?.join('/'),mentalRead(p,'pro').t,bossOf(0).own.name,G.mgr[0].name,cand?.small,cand?.career];
      });
      console.log('claimed',state);
      assert.deepEqual(state,[10,15,98,'2019년 1차 지명','2024 MVP/2026 골든글러브(3루수)','보통(기본)','예가을','예겨울',28,'강팀 감독']);
      await snap('started');
      assert.deepEqual(errors,[]);
      console.log('PASS quick file edit, candidate undo, biography, awards, independent copy and start');
    }catch(e){await fail();throw e;}
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
