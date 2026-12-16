/* Cafe 12-16: editor 학교 이름 (rename a school) and the new name on a player's profile, at 1366x768 and 390px.
   SHOT=<dir> saves screenshots. No network. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const NEW='한빛미래과학고';
(async()=>{
  const root=path.join(__dirname,'..');
  let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>failures.push(e.stack));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:60000});
      const shot=async name=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        console.log(width,name,'OK');
      };
      const info=await page.evaluate(()=>{
        FO_RNG=seededRand('school-name');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;
        const HS=AREA.flatMap(a=>a.hs), p=Object.values(G.players).find(q=>q.team!=null&&!q.foreign&&q.school&&HS.includes(q.school)&&(q.draft||q.rsDraft))||Object.values(G.players).find(q=>q.team!=null&&!q.foreign&&q.school&&HS.includes(q.school));
        render(); A.edrOpen('sch'); UI.edr.sch=p.school; renderSheet(); return {id:p.id,school:p.school};
      });
      await page.locator('#sheet [data-edr="schTo"]').fill(NEW);
      await page.locator('#sheet [data-a="edrSchSet"]').first().click();
      await page.locator('#sheet .edr-sch-l li').first().waitFor();
      assert.equal(await page.evaluate(s=>G.schAlias&&G.schAlias[s],info.school),NEW);
      assert.ok(!(await page.evaluate(()=>!!G.edited)),'no edited flag');
      // The editor list keeps the original name next to the new one.
      assert.ok((await page.locator('#sheet .edr-sch-l').innerText()).includes(info.school),'original shown in the editor');
      await shot('editor-school');
      await page.evaluate(id=>{UI.edr=null;closeSheets();UI.sheet=id;renderSheet();render();},info.id);
      await page.waitForFunction(n=>document.body.innerText.includes(n),NEW);
      const txt=await page.evaluate(()=>document.body.innerText);
      assert.ok(txt.includes(NEW),'new name on the profile');
      assert.ok(!new RegExp('(^|[^가-힣])'+info.school+'(?![가-힣])').test(txt.split(NEW).join('')),'original name gone from the profile');
      await page.evaluate(n=>{ const W=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let t; while((t=W.nextNode())){ const e=t.parentElement; if(t.nodeValue.includes(n)&&e&&e.getClientRects().length){ e.scrollIntoView({block:'center'}); break; } } },NEW);
      await shot('profile-school');
      await context.close();
    }
  }finally{
    if(browser)await browser.close();
    if(server)await server.close();
  }
})().catch(e=>{console.error(e);process.exit(1);});
