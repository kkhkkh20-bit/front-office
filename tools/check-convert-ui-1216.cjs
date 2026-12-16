/* Career-path change (12-16, 47c_convert / 39i_convert): 기록 tab high-school two-way card, 육성 tab card, the meeting topic and answer,
   the entry decision mail. Run against the local build. SHOT=<dir> saves screenshots. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const widths=[[1366,768],[390,844]], SHOT=process.env.SHOT;
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    if(SHOT)fs.mkdirSync(SHOT,{recursive:true});
    for(const [width,height] of widths){
      const phone=width<=700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone});
      const page=await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror',e=>errors.push(e.stack||e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      /* PC sheets show one group of cards at a time (51_table_pager): open the group that holds sel */
      const reveal=async sel=>{ await page.waitForSelector(sel,{state:'attached'}); await page.evaluate(s=>{ const el=document.querySelector(s); if(el.checkVisibility())return; const lab=(el.querySelector('h2,h3')||{}).textContent||''; const b=[...document.querySelectorAll('.ws-page')].find(x=>x.textContent.includes(lab.trim().split(/\s/)[0])); if(b)b.click(); },sel); await page.locator(sel).waitFor(); };
      const fit=async(tag,sel)=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(s=>{ const d=document.scrollingElement,box=document.querySelector(s); const r=box?box.getBoundingClientRect():null;
          const wide=box?Array.from(box.querySelectorAll('*')).filter(e=>{ const q=e.getBoundingClientRect(); return e.checkVisibility()&&q.width&&(q.right>innerWidth+1||q.left<-1)&&!e.closest('.tw,.ws-x,.col-w,.st-colw'); }).map(e=>e.className).slice(0,5):[];
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,box:!!box,vis:!!(r&&r.width>0&&r.height>0),wide,stale:/NaN|undefined|Infinity/.test(box?box.innerText:'')}; },sel);
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.box&&m.vis&&m.x<=1&&(phone||m.y<=1)&&!m.wide.length&&!m.stale,msg);
        if(SHOT)await page.screenshot({path:path.join(SHOT,`${tag}-${width}.png`)});
      };
      const id=await page.evaluate(()=>withRng(1216,()=>{
        DEMO.on=false;newGame(3);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user]&&G.mmarket[0])hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false; G.aiTruth=1;
        const p=Object.values(G.players).find(q=>q&&q.isP&&!q.foreign&&!q.tw&&q.team!=null&&!q.prospect&&cvHs(q)&&cvHs(q).tier>=2&&cvU(q.id,'pride')<.25);
        p.team=G.user; p.name='남궁투타겸업에이스'; p.hist=(p.hist||[]).filter(h=>!(h.lvl==='1군'&&+h.y>=G.year-1)); p.age=25; p.pot=Math.round((ovr(p)+1)*10)/10; p.mor=60; p.draft={y:G.year-5};
        render(); return p.id; }));
      await page.evaluate(i=>{ A.player(i); UI.ptab='rec'; renderSheet(); },id);
      await reveal('.cv-rec');
      const rec=await page.locator('.cv-rec').innerText();
      assert.match(rec,/고교 겸업 기록/); assert.match(rec,/고교 타격 기록\(타자 겸업\)/); assert.match(rec,/코치진: 타자 전향 가능성 있음/);
      await page.locator('.cv-rec').scrollIntoViewIfNeeded(); await fit('rec','.cv-rec');
      await page.evaluate(()=>{ UI.ptab='dev'; renderSheet(); });
      await reveal('.cv-card');
      const dev=await page.locator('.cv-card').innerText(); assert.match(dev,/진로 전향/); assert.match(dev,/면담에서 타자 권하기/);
      await page.locator('.cv-card').scrollIntoViewIfNeeded(); await fit('dev','.cv-card');
      await page.locator('.cv-card [data-a="meetOpen"]').first().click();
      await page.locator('.meet-page').waitFor();
      const log=await page.locator('.mt-log').innerText(); assert.match(log,/타자로 다시 시작/); assert.match(log,/타자로 해 보겠습니다|타자 ·/,'answer '+log.slice(-200));
      assert.equal(await page.evaluate(i=>G.players[i].isP,id),false);
      await fit('meeting','.meet-page');
      // entry decision mail
      const mid=await page.evaluate(()=>{ UI.meet=null; const q=Object.values(G.players).find(x=>x&&x.isP&&!x.foreign&&!x.tw&&!x.cv&&x.team!=null&&!x.prospect&&cvHs(x)&&cvHs(x).tier>=1&&x.age<=24); q.team=G.user; q.draft={y:G.year}; delete q.cvE; cvEntry(q); render(); return q.cvE.mid; });
      const body=await page.evaluate(m=>G.mail.find(x=>x.id===m).body,mid); assert.match(body,/선수 희망: (투수|타자|이도류)/); assert.match(body,/스카우트팀 추천/);
      assert.ok(!errors.length,errors.join('\n'));
      await ctx.close();
      console.log('PASS',width,'기록 card, 육성 card, meeting suggestion, entry mail');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
