/* 정식↔육성 맞바꾸기 (12-17, 03_depth ysSwap / 39_player_sheet ysSwapPanel): a 육성 player on a full formal roster shows
   '맞바꿀 정식 선수 고르기', the list fits, the approval shows both moves, approving swaps both. Run against the local build. SHOT=<dir> saves screenshots. */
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
      const fit=async(tag,sel)=>{
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const m=await page.evaluate(s=>{ const d=document.scrollingElement,box=document.querySelector(s); const r=box?box.getBoundingClientRect():null;
          const wide=box?Array.from(box.querySelectorAll('*')).filter(e=>{ const q=e.getBoundingClientRect(); return e.checkVisibility()&&q.width&&(q.right>innerWidth+1||q.left<-1); }).map(e=>e.className).slice(0,5):[];
          return {x:d.scrollWidth-d.clientWidth,y:d.scrollHeight-d.clientHeight,box:!!box,vis:!!(r&&r.width>0&&r.height>0),wide,stale:/NaN|undefined|Infinity/.test(box?box.innerText:'')}; },sel);
        const msg=width+' '+tag+' '+JSON.stringify(m);
        assert.ok(m.box&&m.vis&&m.x<=1&&(phone||m.y<=1)&&!m.wide.length&&!m.stale,msg);
        if(SHOT)await page.screenshot({path:path.join(SHOT,`${tag}-${width}.png`)});
      };
      const id=await page.evaluate(()=>withRng(1217,()=>{
        DEMO.on=false;newGame(3);fdStart();fdAdvance(false);
        let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user]&&G.mmarket[0])hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        G.day=KD(6,1);
        const U=G.user, mk=o=>{ const q=newPlayer(Object.assign({age:24,base:25,pot:28,team:U,isP:false,pos:'LF'},o)); q.e1=false; q.injOut=0; q.mil={done:true}; q.joinY=G.year; delete q.faC; delete q.ext; delete q.extNext; return q; };
        const c=mk({age:21,base:55,pot:68}); c.ys=true; c.name='남궁육성외야수에이스';
        const w=mk({age:31}); w.ys=false; w.sal=60; w.name='황보정식베테랑외야수';
        let k=0; while(!ysRoomFull(U,c)&&k++<120){ const q=mk({}); q.ys=false; q.sal=300; }
        render(); return {c:c.id,w:w.id}; }));
      await page.evaluate(i=>{ A.player(i); UI.ptab='mgmt'; renderSheet(); },id.c);
      await page.waitForSelector('[data-a="ysSwapPick"]',{state:'attached'});
      await page.evaluate(()=>{ const el=document.querySelector('[data-a="ysSwapPick"]'); if(el.checkVisibility())return; const b=[...document.querySelectorAll('.ws-page')].find(x=>x.textContent.includes('엔트리')); if(b)b.click(); });
      const pick=page.locator('[data-a="ysSwapPick"]'); await pick.waitFor(); assert.match(await page.locator('.ysw-note').innerText(),/꽉 찼습니다/); await pick.scrollIntoViewIfNeeded(); await pick.click();
      await page.locator('.ysw').waitFor();
      const txt=await page.locator('.ysw').innerText(); assert.match(txt,/맞바꿀 정식 선수/); assert.match(txt,/황보정식베테랑외야수/);
      await page.locator('.ysw').scrollIntoViewIfNeeded(); await fit('ys-swap-list','.ysw');
      await page.locator(`.ysw [data-v="${id.c}:${id.w}"]`).click();
      await page.locator('#cfm [data-a="cfmOk"]').waitFor();
      const doc=await page.locator('#cfm').innerText(); assert.match(doc,/정식 등록: 남궁육성외야수에이스/); assert.match(doc,/육성 전환: 황보정식베테랑외야수/);
      await fit('ys-swap-confirm','#cfm [role="dialog"]');
      await page.locator('#cfm [data-a="cfmOk"]').click();
      await page.waitForFunction(i=>!G.players[i.c].ys&&G.players[i.w].ys,id);
      const st=await page.evaluate(i=>({n:rosterN(G.user),M:ROSTER_MAX,pj:rosterProj(G.user)}),id); assert.ok(st.n<=st.M&&st.pj<=st.M,JSON.stringify(st));
      assert.ok(!errors.length,errors.join('\n'));
      await ctx.close();
      console.log('PASS',width,'swap list, approval with both moves, swap done');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
