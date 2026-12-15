/* Local checkpoint only. Verify all 20 teams remain accessible in the
   financial comparison and TV allocation table, including on a phone.
   node tools/check-expanded-finance-ui-1215.cjs SAVE.json.gz */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const save=fs.readFileSync(process.argv[2]);
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844],[320,640]]){
      const phone=width<700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone});
      const page=await ctx.newPage();
      page.setDefaultTimeout(30000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.route('**/snapshot-20.json',r=>r.fulfill({contentType:'application/gzip',body:save}));
      await page.goto(server.url,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      const state=await page.evaluate(async()=>{
        DEMO.on=false;
        const file=await fetch('/snapshot-20.json');
        G=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).json();
        worldReset();migrateDraft();
        UI.title=false;G.tut={done:true,step:99};G.medSet=true;moneyRealSet(false);
        A.go('club:fin');A.itab('fin:clubs');
        return G.teams.map(t=>[t.id,t.cash,t.b3?.cx?.net,t.b3?.uS]);
      });
      assert.equal(state.length,20);
      const rows=page.locator('.fin-club-list tbody tr');
      const check=async key=>{
        await rows.last().waitFor();
        const n=await rows.count();
        assert.equal(n,20,key+' row count');
        const ids=await rows.locator('[data-a="lteamGo"]').evaluateAll(bs=>bs.map(b=>Number(b.dataset.v)).sort((a,b)=>a-b));
        assert.deepEqual(ids,Array.from({length:20},(_,i)=>i),key);
        const button=rows.last().locator('[data-a="lteamGo"]');
        await button.evaluate(b=>b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        const hit=await button.evaluate(b=>{
          const r=b.getBoundingClientRect();
          return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
        assert.ok(hit,width+' '+key+' last team unreachable');
        const layout=await page.evaluate(()=>{
          const d=document.scrollingElement,root=document.querySelector('.fin-league');
          const bad=[...root.querySelectorAll('.ui-bar,.fin-stats,.fin-pad,td,th')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1);
          return [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight,root.scrollWidth-root.clientWidth,
            /undefined|NaN|Infinity|그리지 못했습니다/.test(root.innerText),bad.map(x=>x.innerText.slice(0,16))];
        });
        assert.ok(layout.slice(0,3).every(x=>x<=1)&&!layout[3]&&!layout[4].length,width+' '+key+' '+JSON.stringify(layout));
        assert.deepEqual(errors,[]);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,'twenty-'+key+'-'+width+'.png')});
        }
      };
      await page.locator('.fin-clubs').waitFor();
      assert.match(await page.locator('.fin-clubs .fin-pad').first().innerText(),/20구단/);
      await check('cap');
      for(const part of ['cash','own']){
        const action=page.locator('[data-a="finClubSort"][data-v="'+part+'"]:visible').first();
        if(phone)await action.tap();else await action.click();
        await check(part);
      }
      await page.evaluate(()=>A.itab('fin:tv'));
      await page.locator('.fin-rights').waitFor();
      await check('rights');
      await page.evaluate(()=>A.itab('fin:bud'));
      const end=await page.evaluate(()=>G.teams.map(t=>[t.id,t.cash,t.b3?.cx?.net,t.b3?.uS]));
      assert.deepEqual(end,state,'views changed money');
      // A first January after expansion contains more table rows than last
      // year's standings. An appended club has no old finish, even in a league.
      const prior=await page.evaluate(()=>{
        const S=standOrder(),h=G.history?.[G.history.length-1];
        if(S.live||!h?.order||h.y!==G.year-1)return null;
        const user=G.user,ids=h.order.map(x=>x.tid??x),rows=[];
        try{
          for(const t of G.teams){
            G.user=t.id;
            const want=ids.indexOf(t.id)+1||null;
            const row=goalRankCell({rank:3});
            const lg=goalRankCell({rank:3,lg:1});
            rows.push([t.id,want,ibdRank(t.id),row.cur,lg.cur,row.detail,lg.detail]);
          }
        }finally{ G.user=user; }
        let club=null,mail=null,detail=null;
        if(G.goals?.rank&&!G.unemp){
          const d=document.createElement('div');d.innerHTML=ibdPR(true);mail=d.textContent;
          detail=goalRankCell(G.goals).detail;
          if(fmOn()){
            A.go('club:info');A.itab('clubppl:pr');
            club=document.querySelector('.fx-prs .fx-facts')?.innerText||'';
          }
        }
        return {rows,club,mail,detail};
      });
      if(prior){
        assert.equal(prior.rows.length,20);
        for(const [id,want,rank,cur,league,detail,lgDetail] of prior.rows){
          assert.deepEqual([rank,cur],[want,want],'previous place of club '+id);
          assert.equal(detail,want?'지난 시즌 '+want+'위':'지난 시즌 기록 없음');
          if(!want)assert.deepEqual([league,lgDetail],[null,'지난 시즌 기록 없음']);
        }
        if(prior.detail){
          assert.ok(prior.mail.includes(prior.detail));
          if(!phone)assert.ok(prior.club.includes(prior.detail));
        }
        console.log('PASS',width,'previous ranks, newcomers',prior.rows.filter(x=>x[1]===null).length);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'20 clubs, cap, last books and media rights, final row reachable');
      await ctx.close();
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
