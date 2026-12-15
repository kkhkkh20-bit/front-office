/* Browser exercise of the league hub, funding, player and dormant school routes.
   SHOT=<dir> captures each view. No network or public server required. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const root=path.join(__dirname,'..'),site=process.env.SITE_DIR;
  let server,browser;
  try{
    server=site?await startSiteServer(path.resolve(site)):await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844],[320,700]]){
      if(process.env.WIDTH&&width!==+process.env.WIDTH)continue;
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(20000);
      if(process.env.UI_NAV_MS)page.setDefaultNavigationTimeout(Number(process.env.UI_NAV_MS));
      page.on('pageerror',e=>{failures.push(e.stack);console.error('PAGE',e.stack);});
      page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to load resource/.test(m.text())){failures.push(m.text());console.error(m.text());}});
      await page.route('https://**/*',r=>r.abort());
      if(site)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:45000});
      }
      const shot=async name=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          // Help icons extend their hit area with a pseudo-element. Only report actual text clipping.
          clipped:[...document.querySelectorAll('.aml button:not(.hi-i),.aml h2,.aml b,.aml-hint,.aml-path span')].filter(e=>{
            if(!e.clientWidth||!['clip','hidden'].includes(getComputedStyle(e).overflowX))return false;
            const limit=e.getBoundingClientRect(), range=document.createRange();
            for(const child of e.childNodes){
              if(child.nodeType!==Node.TEXT_NODE||!child.textContent.trim())continue;
              range.selectNodeContents(child);
              if([...range.getClientRects()].some(r=>r.left<limit.left-2||r.right>limit.right+2))return true;
            }
            return false;
          }).map(e=>e.innerText).slice(0,5)}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        assert.deepEqual(m.clipped,[],`${width} ${name} clipped labels: ${m.clipped.join(' / ')}`);
        console.log(width,name,'OK');
      };
      const click=async sel=>{
        // Let the app's protection against accidental double taps expire.
        await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=405);
        const e=page.locator(sel+':visible').first();
        if(width<700)await e.tap();else await e.click();
      };
      const go=async k=>click(`.aml-bar [data-a="amDesk"][data-v="${k}"]`);
      const start=await page.evaluate(()=>{
        FO_RNG=seededRand('local-ball-browser');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList();if(!G.amU?.yr)amBoot(G.year);
        amFillOpen(G.year-2);
        G.day=dnum(G.year,3,1);G.amL=amNewSeason(G.year,true);
        amCollegeOpen(G.year);
        G.pop=popDefault();
        G.pop.c['광주'].pop*=.53;G.pop.c['서울'].pop*=1.45;
        // Historical winter population rows mirror popYear (the year just completed).
        for(const [n,,p] of POP_CITY){
          const c=G.pop.c[n];
          c.h=Array.from({length:4},(_,i)=>[G.year-3+i,p+(c.pop-p)*i/3,c.fan]);
        }
        const S=G.amL, home=amLocalArea(G.user);
        for(const n of [home.hs[0],home.un[0]])amLocalSchool(n).local={y:G.year-1,grant:{tid:G.user,d:dnum(G.year-1,9,1)}};
        amInviteDay(S,G.day);
        for(;G.day<dnum(G.year,9,1);G.day++)amPlayDay(S,G.day);
        amSeasonEnd(S);
        const id=Object.values(G.players).find(p=>p.team===G.user&&!p.prospect&&!p.foreign).id;
        const u=Object.keys(G.col.P)[0], s=AREA[0].hs[0];
        G.dlog=G.dlog||{};G.dlog[G.year]=[{id,nm:G.players[id].name,t:G.user,rd:2,no:3,pos:'투수',schoolRoute:{hs:s,un:u,watched:[G.user]}}];
        amProDebut({...G.players[id],draft:{y:G.year}},G.day,G.teams.find(t=>t.id!==G.user).id);
        const entry=Object.values(G.amU.L).find(e=>e.c&&e.y?.length);
        if(entry){entry.hs4School=s;entry.hs4Grad=G.year-1;entry.hsY=[{...amRowObj(entry,entry.y[0]),y:G.year-1,gr:3}];}
        A.go('league:am');UI.it=Object.assign(UI.it||{},{amhub:'sum'});render();
        return {entry:entry?.id,un:u,hs:s,cash:team(G.user).cash,crown:S.tour.uc?.ch,risk:G.amLife?.plan.risk.length};
      });
      console.log(width,start);
      assert.ok(start.crown&&start.risk);
      await shot('summary');
      await click('.aml-strip [data-a="amDesk"][data-v="region"]');
      await page.locator('.aml .aml-school-head').waitFor();
      await shot('region');
      assert.match(await page.locator('.aml-pop tfoot').innerText(),/102/);
      await click('.aml [data-a="go"][data-v="league:city"]');
      await page.locator('.city-wrap').first().waitFor();await shot('city');
      await page.evaluate(()=>A.amDesk('region'));
      const grant='.aml button[data-a="amPledge"][data-v="grant"]';
      // Fork the same September review. Only the grant should pay the school
      // and prevent a pause. A visit still improves training if pupils move.
      if(width===1366){
        const cases=await page.evaluate(()=>{
          const saved=G, user=G.user, snapshot=JSON.stringify(G);
          const target=G.amLife.plan.risk.find(r=>r.a===amLocalArea(user).k), n=target.n;
          try{
            return [[],['mentor'],['grant'],['grant','mentor']].map(keys=>{
              G=JSON.parse(snapshot);amNewSync();
              const s=G.schools[n], club=team(user), cash=club.cash, initial=hsdSeed(s);
              for(const k of keys){
                const problem=amSupport(n,k,user);
                if(problem)throw Error(problem);
              }
              const gap=amLocalBudget(s,amRegions()[s.area],amAlumCounts()).gap;
              const growth=amLocalGrow(n,G.year+1);
              G.year++;G.day=dnum(G.year,1,1);
              const row=amLocalWinter(G.year);
              const off=row.off.find(x=>x.n===n);
              const move=off&&G.amLife.moves.find(m=>m.from===n&&m.y===G.year);
              const transferred=move&&amDepE(move.id,G.year);
              const skill=transferred?.r[move?.P?'stf':'con'];
              return {n,cost:cash-club.cash,credit:hsdSeed(s)-initial,gap,growth,student:move?.id,skill,
                transfers:Object.values(off?.moves||{}).reduce((a,b)=>a+b,0),active:!!G.schools[n]};
            });
          }finally{G=saved;amNewSync();}
        });
        assert.deepEqual(cases.map(x=>x.cost),[0,5,20,25]);
        assert.deepEqual(cases.map(x=>x.credit),[0,0,20,20]);
        assert.deepEqual(cases.map(x=>x.active),[false,false,true,true]);
        assert.ok(cases[0].gap>0&&cases[1].gap===cases[0].gap&&cases[2].gap===0&&cases[3].gap===0);
        assert.ok(cases[0].transfers>0&&cases[0].transfers===cases[1].transfers&&!cases[2].transfers&&!cases[3].transfers);
        assert.ok(cases[1].growth>0&&cases[3].growth>cases[1].growth);
        assert.ok(cases[0].student&&cases[1].student===cases[0].student);
        assert.ok(Math.abs(cases[1].skill-cases[0].skill-cases[1].growth)<1e-7,'mentorship follows the transfer');
        console.log('same-season aid comparison',JSON.stringify(cases));
      }
      const before=await page.evaluate(()=>team(G.user).cash);
      await click(grant);await shot('confirmation');
      await click('[data-a="amPledgeCancel"]');
      assert.equal(await page.evaluate(()=>team(G.user).cash),before);
      await click(grant);await click('[data-a="amPledgeConfirm"]');
      const partner=await page.evaluate(()=>UI.amPick);
      assert.equal(await page.evaluate(()=>team(G.user).cash),before-20);
      assert.equal(await page.locator(grant).isDisabled(),true);
      await click('[data-a="amPledge"][data-v="mentor"]');
      const trainer=await page.locator('select[data-a="hsoPledgePro"] option').last().getAttribute('value');
      await page.selectOption('select[data-a="hsoPledgePro"]',trainer);
      await shot('trainer');
      await click('[data-a="amPledgeConfirm"]');
      assert.equal(await page.evaluate(n=>String(amSupportOf(G.schools[n]).mentor.id),partner),trainer);
      assert.equal(await page.evaluate(()=>team(G.user).cash),before-25);
      await shot('funded');
      await click('[data-a="amInviteGo"]');
      assert.match(await page.locator('.aml-score').innerText(),/초청전은 공식 기록/);
      await shot('invitation');
      await click('[data-a="amMatchKind"][data-v="all"]');
      await go('region');
      await page.selectOption('select[data-a="amKind"]','col');
      assert.ok(await page.evaluate(()=>!!colProg(document.querySelector('.aml-school-head button').dataset.v)));
      await click(grant);await click('[data-a="amPledgeConfirm"]');
      assert.equal(await page.evaluate(()=>team(G.user).cash),before-45);
      assert.match(await page.locator('.aml-invites').innerText(),/3월 후보/);
      await click('.aml-school-head [data-a="amSch"]');await shot('college-club');
      await click('[data-a="amPartner"]');
      assert.ok(await page.locator('[data-am-desk="region"]').count());
      await page.selectOption('select[data-a="amKind"]','all');
      await page.evaluate(()=>A.amPartner('제주고'));
      assert.equal(await page.locator('.aml [data-am-home]').getAttribute('data-am-home'),'');
      assert.equal(await page.locator('.aml [data-a="amPledge"]').count(),0);
      await shot('no-local-club');
      await page.evaluate(()=>A.amPartner('부천정보고'));
      assert.match(await page.locator('.aml [data-am-home]').innerText(),/고양/);
      assert.equal(await page.locator('.aml [data-a="amPledge"]').count(),0);
      await shot('one-local-club');
      await page.selectOption('select[data-a="amArea"]','서울');
      assert.equal(await page.evaluate(()=>UI.amArea),'서울');
      await go('cycle');await shot('cycle');
      const notice=await page.evaluate(()=>{
        const m=G.mail.find(m=>m.acts?.some(a=>a.a==='amDesk'));
        if(!m)return '';
        A.go('inbox');A.mailJump(m.id);
        return m.id+':'+m.acts.findIndex(x=>x.a==='amDesk');
      });
      assert.ok(notice,'regional inbox notice missing');
      await click(`button[data-a="mailAct"][data-v="${notice}"]`);
      await page.locator('[data-am-desk="cycle"]').waitFor();
      await go('games');await shot('recap');
      await click('[data-a="amInning"][data-v="0"]');
      assert.equal(await page.locator('.aml-star').count(),0);
      await click('[data-a="amInning"][data-v="1"]');
      assert.match(await page.locator('.aml-score').innerText(),/1회초/);
      await shot('inning');
      await click('[data-a="amMatchKind"][data-v="col"]');
      assert.ok(await page.locator('.aml-star').count());
      await go('path');await shot('routes');
      assert.match(await page.locator('.aml-debut').innerText(),/첫 1군/);
      // The school path view must agree with the actual draft even if the
      // second player has left the league and has no recorded institution.
      await page.evaluate(()=>{
        G.dlog[G.year].push({id:987614321,nm:'박승일',t:G.user,rd:9,no:5,pos:'포수'});
        render();
      });
      const pathCount=k=>page.locator('[data-a="amPathKind"][data-v="'+k+'"]').innerText();
      assert.equal(await pathCount('all'),'전체 2');
      assert.equal(await pathCount('hs'),'고졸 0');
      assert.equal(await pathCount('col'),'대졸 1');
      assert.equal(await pathCount('via'),'고교부터 추적 1');
      assert.equal(await pathCount('missing'),'학교 미확인 1');
      await click('[data-a="amPathKind"][data-v="missing"]');
      assert.equal(await page.locator('.aml-drafted').count(),1);
      assert.match(await page.locator('.aml-drafted').innerText(),/박승일[\s\S]*학교 미확인[\s\S]*9R 5순위/);
      assert.equal(await page.locator('.aml-drafted button').count(),0);
      await shot('unknown-school');
      assert.equal(await page.evaluate(()=>{
        const extra=G.dlog[G.year].pop();render();
        return !extra.schoolRoute&&UI.amPathKind==='missing';
      }),true);
      assert.equal(await page.locator('[data-a="amPathKind"][data-v="all"]').getAttribute('aria-pressed'),'true');
      // A skipped territorial turn must not look like a shortage in the
      // ordinary rounds. Use a different league size from the current one.
      const draftSplit=await page.evaluate(()=>{
        const y=G.year, keep=G.dlog[y], pools=G.amPools, teams=11, regular=teams*DRAFT_ROUNDS;
        window.__returnLog=()=>{G.dlog[y]=keep;G.amPools=pools;render();};
        const row=(i,rd,no,terr=0)=>({id:990000+i,nm:'학교선수'+i,t:G.user,rd,no,pos:'포수',terr,schoolRoute:{hs:AREA[0].hs[0]}});
        const ordered=Array.from({length:regular},(_,i)=>row(i,Math.floor(i/teams)+1,i%teams+1));
        const early=Array.from({length:teams-1},(_,i)=>row(regular+i,0,i+2,1));
        G.dlog[y]=[...early,...ordered];
        const r={y,teams,slots:regular+teams,picked:regular+early.length};
        G.amPools=[r];
        const invalid=[amPickUsage({...r,teams:undefined}),amPickUsage({...r,picked:r.picked-1}),amPickUsage({...r,slots:regular-1})];
        const before=JSON.stringify([G.dlog[y],G.amPools]);render();
        if(JSON.stringify([G.dlog[y],G.amPools])!==before)throw Error('draft summary changed the archive');
        return {regular,teams,invalid};
      });
      assert.deepEqual(draftSplit.invalid,['','','']);
      const usage=await page.locator('.aml-usage').innerText();
      assert.ok(usage.includes('1~11라운드 121/121')&&usage.includes('우선·연고 지명 10/11')&&usage.includes('건너뛴 순번 1개'),usage);
      assert.equal(await pathCount('all'),'전체 131');
      assert.match(await page.locator('.aml-drafted').first().innerText(),/연고 지명/);
      await page.locator('.aml-usage').evaluate(e=>e.scrollIntoView({block:'center'}));
      await shot('territorial-turn');
      await page.evaluate(()=>{
        const k=G.dlog[G.year][0];k.terr=0;k.no=1;render();
      });
      assert.match(await page.locator('.aml-drafted').first().innerText(),/우선지명 1순위/);
      await page.evaluate(()=>{window.__returnLog();delete window.__returnLog;});
      assert.equal(await page.locator('.aml-usage').count(),0);
      const nameLabel=page.locator('.aml-drafted>div:first-child>b').first();
      // Measure text lines independently from the link's minimum touch height.
      const lines=await nameLabel.evaluate(b=>{
        const text=document.createTreeWalker(b,NodeFilter.SHOW_TEXT), range=document.createRange(), tops=new Set();
        while(text.nextNode()){
          if(!text.currentNode.data.trim())continue;
          range.selectNodeContents(text.currentNode);
          for(const rect of range.getClientRects())if(rect.width>0)tops.add(Math.round(rect.top));
        }
        return [...tops];
      });
      assert.equal(lines.length,1,'drafted player name must fit on one line even beside a long debut matchup');
      await click('[data-a="amPathKind"][data-v="via"]');
      assert.match(await page.locator('.aml-paths').innerText(),new RegExp(start.un));
      if(start.entry){
        await click('button[data-a="amPathYear"][data-v="-1"]');
        const tracked=page.locator('.aml-paths [data-a="amFollow"]').first();
        assert.equal(await tracked.getAttribute('aria-pressed'),'false');
        await click('.aml-paths [data-a="amFollow"]');
        assert.equal(await tracked.getAttribute('aria-pressed'),'true');
        await click('.aml [data-a="amPathKind"][data-v="watch"]');
        assert.ok(await page.locator('.aml-paths .aml-path').count());
        await shot('varsity');
        await click('.aml-paths [data-a="amP"]');
        assert.match(await page.locator('.am-pf').innerText(),/고교 기록/);
        await page.evaluate(()=>A.amBack());
      }
      await page.evaluate(()=>{UI.it.amhub='col';render();});
      assert.equal(await page.locator('table.col-prog tbody tr').count(),25);
      assert.match(await page.locator('.am-col').innerText(),/대학 왕중왕전/);
      await shot('college');
      if(start.entry){
        await page.evaluate(id=>A.amP(String(id)),start.entry);
        await shot('student');
        assert.match(await page.locator('.am-pf').innerText(),/고교 기록/);
        await page.evaluate(()=>A.amBack());
      }
      const sleeper=await page.evaluate(()=>{
        G.year++;G.day=dnum(G.year,1,1);
        // Match the real year turn so calendar validation also runs on the test slot.
        G.cal=buildCalendar(G.year);G.ps=null;
        G.sea={y:G.year,rec:G.teams.map(()=>({w:0,l:0,t:0})),months:[],fspend:{},repl:{},asiaRepl:{},mark:null};
        G.amLp=amLiteRes(G.amL);delete G.amL;
        const row=amLocalWinter(G.year), n=row.off[0]?.n;
        if(n)A.amSch(n);
        return n;
      });
      assert.ok(sleeper);
      if(width===1366){
        const check=await page.evaluate(async ({sleeper,partner})=>{
          const schools=()=>AREA.flatMap(a=>a.hs).length;
          const data=()=>{
            const m=G.amLife.moves[0], aid=amSupportOf(G.schools[partner],G.year-1);
            return [schools(),amSleeping(sleeper)?.paused,amFId(m.id)?.sch,m.to,aid?.grant?.tid,aid?.mentor?.id,G.amLp?.recaps?.invite?.[0]?.stage,
              G.amLp?.tour?.uc?.ch,G.dlog?.[G.year-1]?.[0]?.schoolRoute?.debut?.d];
          };
          const prior=data();
          const bad=saveCheck(G);
          if(bad)throw Error('fixture '+bad);
          if(!saveNow())throw Error(SAVE_ERR||'failed to write slot');
          await sbSettle(curSlot());
          UI.amPledge={tid:G.user,n:partner,d:G.day,k:'grant',ask:false};
          const next=load();
          if(!next)throw Error('failed to load slot');
          G=next;worldReset();uiSaveSync();
          if(UI.amPledge)throw Error('pending sponsorship carried to new slot');
          A.amSch(sleeper);
          return {prior,after:data(),duplicate:!!amLocalWinter(G.year),active:AREA.some(a=>a.hs.includes(sleeper))};
        },{sleeper,partner});
        assert.ok(check.prior.every(x=>x!=null)&&check.prior[2]===check.prior[3]);
        assert.deepEqual(check.after,check.prior);
        assert.ok(!check.duplicate&&!check.active);
        console.log('PASS slot save/load',check.after);
      }
      await shot('paused');
      assert.equal(await page.locator('[data-a="schTab"][data-v="roster"]').count(),0);
      await click('[data-a="amDesk"][data-v="cycle"]');
      await shot('winter');
      assert.equal(await page.locator('.aml-trend .aml-popline circle').count(),4);
      await page.selectOption('select[data-a="amTrendArea"]','서울');
      assert.match(await page.locator('.aml-trend').getAttribute('aria-label'),/서울.*45\.0%/);
      await click('.aml-years summary');
      const last=await page.locator('.aml-years tbody tr:last-child td:last-child').innerText();
      assert.equal(Number(last),await page.evaluate(()=>areaDef('서울').hs.length));
      await page.locator('.aml-trend').evaluate(el=>el.scrollIntoView({block:'center'}));
      await shot('trend');
      await page.evaluate(n=>A.amPartner(n),partner);
      await click('.aml-outcomes summary');
      assert.match(await page.locator('.aml-outcomes').innerText(),/존속 · 운영비 확보/);
      await click('.aml-past summary');await shot('history');
      assert.match(await page.locator('.aml-past').innerText(),/운영비 .*방문 지도/s);
      const admin=await page.evaluate(()=>{
        const refused=resignGM();if(refused)throw Error(refused);
        G.day=dnum(G.year,9,1);
        const n=hsDirOpenings().find(n=>amHomeClub(G.schools[n])),e=hsDirTake(n);if(e)throw Error(e);
        A.hsdGo('fin');return n;
      });
      await shot('director');
      await click('[data-a="amPartner"]');
      await page.locator('.aml [data-am-home]').waitFor();
      assert.equal(await page.locator('.aml [data-a="amAskTid"]').count(),0);
      assert.match(await page.locator('.aml-school-head').innerText(),new RegExp(admin));
      const ask=await page.evaluate(()=>{
        const n=hsDir().n, s=G.schools[n],tid=+document.querySelector('.aml [data-am-home]').dataset.amHome;
        if(amHomeClub(s)?.id!==tid||G.teams.filter(t=>amLocalReach(s,t.id)).length!==1)throw Error('school is not locked to its home club');
        return {n,tid,bud:hsDir().bud,cash:team(tid).cash,approved:hsqU('amAsk',G.year,'grant',n,tid)*100<amAskPct(s,'grant',tid)};
      });
      // G.unemp is the career transition record. The director flag must be
      // a boolean, as it is in both the pledge and confirmation handlers.
      assert.equal(await page.evaluate(()=>typeof G.unemp),'object');
      await click(grant);
      assert.equal(await page.locator('[data-a="amPledgeConfirm"]').textContent(),'신청 확정');
      await click('[data-a="amPledgeCancel"]');
      assert.equal(await page.locator('[data-a="amPledgeConfirm"]').count(),0);
      assert.deepEqual(await page.evaluate(({n,tid})=>[hsDir().bud,team(tid).cash,amSupportOf(G.schools[n])?.asks?.grant?.length||0],ask),[ask.bud,ask.cash,0]);
      await click(grant);
      assert.equal(await page.evaluate(()=>UI.amPledge.ask===true),true);
      await shot('director-ask');
      await click('[data-a="amPledgeConfirm"]');
      const ledger=await page.evaluate(({n,tid})=>({cash:team(tid).cash,bud:hsDir().bud,asks:G.schools[n].local?.asks?.grant}),ask);
      assert.deepEqual(ledger.asks,[ask.tid]);
      assert.equal(ledger.cash,ask.cash-(ask.approved?20:0));
      assert.equal(ledger.bud,ask.bud+(ask.approved?20:0));
      assert.equal(await page.locator(grant).isDisabled(),true);
      assert.equal(await page.locator('.aml [data-a="amAskTid"]').count(),0);
      assert.equal(await page.locator('.aml [data-am-home]').getAttribute('data-am-home'),String(ask.tid));
      await shot('director-reply');
      const lesson='[data-a="amPledge"][data-v="mentor"]';
      assert.equal(await page.locator(lesson).isEnabled(),true);
      await click(lesson);
      assert.equal(await page.locator('[data-a="amPledgeConfirm"]').textContent(),'신청 확정');
      const speaker=await page.locator('select[data-a="hsoPledgePro"] option').last().getAttribute('value');
      await page.selectOption('select[data-a="hsoPledgePro"]',speaker);
      const expected=await page.evaluate(({n,tid,speaker})=>{
        if(String(UI.amPledge.pid)!==speaker||UI.amPledge.tid!==tid)throw Error('selected instructor lost');
        return hsqU('amAsk',G.year,'mentor',n,tid)*100<amAskPct(G.schools[n],'mentor',tid,speaker);
      },{...ask,speaker});
      await shot('director-lesson');
      await click('[data-a="amPledgeConfirm"]');
      const result=await page.evaluate(({n,tid})=>{
        const a=amSupportOf(G.schools[n]);
        return {ask:a.asks.mentor,grant:a.asks.grant,player:String(a.mentor?.id||''),bud:hsDir().bud,cash:team(tid).cash};
      },ask);
      assert.deepEqual(result,{ask:[ask.tid],grant:[ask.tid],player:expected?speaker:'',bud:ledger.bud,cash:ledger.cash-(expected?5:0)});
      assert.equal(await page.locator(lesson).isDisabled(),true);
      await inView(lesson);
      await shot('director-lesson-reply');
      await page.evaluate(({n,tid})=>{
        team(tid).city=G.schools[n].area==='제주'?'광주':'제주';
        A.amPartner(n);
      },ask);
      assert.equal(await page.locator('.aml [data-am-home]').getAttribute('data-am-home'),'');
      assert.match(await page.locator('.aml-focus').innerText(),/협력 구단이 연고지를 옮겼습니다/);
      assert.equal(await page.locator('.aml-focus [data-a="amPledge"]').count(),0);
      await selectedSchool();
      await shot('director-club-moved');
      // Reuse one team in the fixture to preview a November expansion and
      // first-season registration without advancing the entire pro calendar.
      const expansion=await page.evaluate(()=>{
        const s=Object.values(G.schools).find(q=>q.n.startsWith('부천')&&amHomeClub(q)&&amAnnualPartner(q)==null);
        if(!s)throw Error('Expected a free school in Bucheon');
        const old=amHomeClub(s).id,t=G.teams.find(t=>t.id!==old&&teamArea(t.id)!==s.area);
        t.city='부천';t.born=G.year+1;A.amPartner(s.n);
        return {id:t.id,old,n:s.n};
      });
      assert.equal(await page.locator('.aml [data-am-home]').getAttribute('data-am-home'),String(expansion.old));
      assert.match(await page.locator('.aml-focus').innerText(),/내년부터 참여/);
      assert.ok((await selectedSchool()).includes(expansion.n));
      await shot('club-next-season');
      await page.evaluate(({id,n})=>{team(id).born=G.year;A.amPartner(n);},expansion);
      assert.equal(await page.locator('.aml [data-am-home]').getAttribute('data-am-home'),String(expansion.id));
      assert.doesNotMatch(await page.locator('.aml-focus').innerText(),/내년부터 참여/);
      assert.ok((await selectedSchool()).includes(expansion.n));
      await shot('club-first-season');
      const table=page.locator('.aml-pop');
      const layout=await table.evaluate(t=>{
        const box=t.closest('.tw'), buttons=[...t.querySelectorAll('button[data-a="amArea"]')];
        const lines=buttons.map(b=>{
          const r=document.createRange();r.selectNodeContents(b);
          return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size;
        });
        const counts=[...t.querySelectorAll('tbody tr,tfoot tr')].map(r=>(r.innerText.match(/%/g)||[]).length);
        t.scrollIntoView({block:'start',inline:'nearest'});
        return {count:buttons.length,wrap:Math.max(...lines),width:box.scrollWidth-box.clientWidth,counts};
      });
      assert.equal(layout.count,9);
      assert.equal(layout.wrap,1,'Regional names must fit on a line');
      assert.ok(layout.width<=1,'Regional columns clipped at '+width+'px by '+layout.width+'px');
      assert.deepEqual(layout.counts,Array(10).fill(1),'Show one population change for each region and nationwide');
      await shot('region-population');
      async function inView(selector){
        // Both the old scroll position and the new explicit destination can
        // arrive after the first render, especially on the phone workspace.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        await page.waitForFunction(sel=>{
          const el=document.querySelector(sel);
          if(!el)return false;
          const r=el.getBoundingClientRect();
          let top=0,bottom=innerHeight;
          for(let p=el.parentElement;p;p=p.parentElement)if(/auto|scroll/.test(getComputedStyle(p).overflowY)){
            const box=p.getBoundingClientRect();
            top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);
          }
          return r.height>0&&r.top>=top-1&&r.bottom<=bottom+1;
        },selector,{timeout:4000});
      }
      async function selectedSchool(){
        await inView('.aml-focus .aml-school-head');
        return page.locator('.aml-focus .aml-school-head').innerText();
      }
      await click('.aml-pop button[data-a="amArea"][data-v="부산·울산·경남"]');
      await selectedSchool();
      assert.equal(await page.locator('select[data-a="amArea"]').inputValue(),'부산·울산·경남');
      const target=await page.locator('.aml-pool button[data-a="amPick"]').last().getAttribute('data-v');
      await click('.aml-pool button[data-a="amPick"][data-v="'+target+'"]');
      assert.ok((await selectedSchool()).includes(target));
      await shot('school-from-end');
      await context.close();
    }
    console.log('PASS regional baseball school aid, season, playback and player links');
  }finally{await browser?.close();await server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
