/* First winter, real winter-start roster. Old → new: all 8 rows and premature
   actions → actionable work on home, the same 8 jobs and dates in 전체 보기.
   SHOT=dir writes local captures, including the embedded card. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const root=path.join(__dirname,'..'); let server,browser;
  try{
    server=await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(),errors=[]; page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort()); await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{ FO_RNG=seededRand('onboard-winter-ui'); DEMO.on=false; newGame(3,{real:true}); G.cfg={...G.cfg,hard:false}; UI.title=false; A.tab('home'); render(); });
      const card=page.locator('.hw-win'), actions=()=>card.locator('button[data-a="guideGo"]').evaluateAll(a=>a.map(e=>e.dataset.v));
      const toggle=async(a)=>{ await page.waitForTimeout(450); await card.locator(`button[data-a="${a}"]`).click(); };
      const check=async(name,w=width)=>{
        await page.waitForTimeout(120);
        const m=await card.evaluate(c=>{
          const doc=document.documentElement;
          const visible=Array.from(c.querySelectorAll('button')).filter(e=>e.getBoundingClientRect().width>0);
          const overlaps=visible.filter((b,i)=>{
            const r=b.getBoundingClientRect();
            return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||visible.slice(0,i).some(e=>{
              const a=e.getBoundingClientRect(); return Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1;
            });
          });
          const bad=[...c.querySelectorAll('.hw-wn>li:not(.hw-wn-doing) button,.ovf-all')];
          return {w:doc.scrollWidth,cw:doc.clientWidth,h:doc.scrollHeight,ch:doc.clientHeight,spill:c.scrollWidth-c.clientWidth,
            overlaps:overlaps.map(b=>b.innerText),invalid:bad.map(b=>b.innerText)};
        });
        assert.ok(m.w<=m.cw+1&&m.spill<=1,`${w} ${name} overflow ${JSON.stringify(m)}`);
        if(w>=1100)assert.ok(m.h<=m.ch+1,`${w} ${name} page scroll ${m.h}>${m.ch}`);
        assert.deepEqual(m.overlaps,[],name+' clipped or overlapping controls');
        assert.deepEqual(m.invalid,[],name+' unavailable or duplicate actions');
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true}); const out=path.join(process.env.SHOT,`onboard-${name}-${w}`);
          await page.evaluate(()=>{ const t=document.getElementById('toast'); if(t)t.style.display='none'; const c=document.querySelector('.hw-win'); c.scrollTop=0; c.scrollIntoView({block:'nearest'}); });
          await page.screenshot({path:out+'.png'}); const clip=await card.boundingBox(); assert.ok(clip); await page.screenshot({clip,path:out+'-card.png'});
        }
      };
      const marks=async()=>{
        const deltas=await card.locator('.hw-wn-done .hw-ck-m').evaluateAll(a=>a.map(e=>{
          const box=t=>t.getBoundingClientRect(), center=(r,k,l)=>r[k]+r[l]/2, circle=box(e.querySelector('circle')), tick=box(e.querySelector('path'));
          return [Math.abs(center(tick,'left','width')-center(circle,'left','width')),Math.abs(center(tick,'top','height')-center(circle,'top','height')),circle.width-tick.width];
        }));
        assert.ok(deltas.length>=2&&deltas.every(([dx,dy,g])=>dx<.1&&dy<.1&&g>3),`${width} tick centers ${JSON.stringify(deltas)}`);
      };
      await card.waitFor();
      assert.deepEqual(await actions(),['hold'],'October has one available decision, no hired or future jobs');
      assert.match(await card.innerText(),/직원에게 맡기기/);
      await check('now');
      await page.evaluate(()=>{ A.guideGo('fsign'); A.guideGo('fa'); A.guideDeleg('sal'); });
      assert.deepEqual(await page.evaluate(()=>[UI.tab,autoOn('sal')]),['home',false],'stale actions ignored');
      await toggle('winAll');
      const rows=card.locator('.hw-wn>li');
      assert.deepEqual(await rows.evaluateAll(a=>a.map(e=>e.dataset.task)),['hold','fre','fa','fsign','sal','staff','sd2','camp']);
      const txt=await card.innerText(); for(const s of ['보류 명단','외국인 재계약','FA 시장','외국인 영입','연봉 협상','스태프 점검','2차 드래프트','캠프 준비','11월 25일','1월 31일','직원에게 맡기기'])assert.ok(txt.includes(s),'missing '+s);
      assert.match(await card.locator('[data-task=fsign]').innerText(),/정원 충족[\s\S]*외국인 3\/3 · 아시아쿼터 1\/1/);
      assert.deepEqual(await actions(),['hold']); await marks(); await check('open');
      await toggle('winFold'); await page.locator('.hw-win.fold').waitFor();
      assert.equal(await rows.count(),8); assert.equal(await card.locator('.hw-wn button').count(),0); await check('fold');
      await toggle('winFold'); await card.locator('.hw-wn button[data-a="guideGo"]').waitFor();
      if(width===390){
        await page.setViewportSize({width:320,height:667}); await page.waitForTimeout(320); await marks(); await check('open',320);
        await page.setViewportSize({width,height}); await page.waitForTimeout(320);
      }
      await toggle('guideDeleg');
      await card.locator('.hw-wn-empty').waitFor(); assert.deepEqual(await actions(),[]); await check('empty');
      assert.equal(await page.evaluate(()=>!!G.tutFlags.hold),true,'existing staff hand-off');
      await toggle('winAll'); await marks(); assert.equal(await rows.count(),8);
      await toggle('winAll');
      /* Exercise date gates independently of an actual season sim. Only this disposable context is modified. */
      const cases=await page.evaluate(()=>{
        const tid=G.user,Y=G.tut.win-1, d=(m,n)=>dnum(Y,m,n), info=(k)=>guideItems().find(x=>x.k===k), can=k=>info(k).actionable;
        const sg=foreignOf(tid).find(p=>p.foreign==='용병'), asia=foreignOf(tid).find(p=>p.foreign==='아시아'), t=team(tid), born=t.born;
        const val={}, S=G.sd2, F=G.fa;
        val.fullBeforeOpening=info('fsign').ok&&!can('fsign');
        t.born=Y; val.expansion=!info('fsign').ok&&info('fsign').prog.includes('3/4'); t.born=born;
        G.day=d(11,12); G.fa={...F,y0:Y,openDay:G.day+1,open:true,closed:false};
        val.faTooSoon=!can('fa'); G.fa.openDay=G.day; val.faOpen=can('fa'); G.fa.closed=true; val.faClosed=!can('fa'); G.fa=F;
        G.sd2={y:Y,stage:'protect',exp:d(11,19),subs:{}}; val.protect=can('sd2'); G.sd2.subs[tid]=true; val.submitted=!can('sd2');
        G.day=G.sd2.exp; Object.assign(G.sd2,{stage:'pick',seq:[{tid:tid+1},{tid}],cur:0});
        val.waitTurn=!can('sd2'); G.sd2.cur=1; val.ourTurn=can('sd2'); G.sd2=S;
        G.day=d(12,1); val.noContract=!can('sal')&&!can('fre');
        G.contract={y:Y,tid,ended:[],foreignEnd:[sg.id,asia.id],foreignDrop:[],fre:{},neg:{},done:false};
        const C=G.contract; val.renewOnly=can('fre')&&can('sal')&&!can('fsign')&&info('fsign').ok;
        C.foreignDrop=[sg.id]; G.day=d(11,30); val.dropBefore=!can('fsign')&&!info('fsign').ok;
        G.day=d(12,1); val.dropDuring=can('fsign')&&info('fsign').prog.includes('2/3');
        C.foreignDrop=[asia.id]; val.asia=can('fsign')&&info('fsign').prog.includes('0/1');
        C.foreignDrop=[]; C.fre[sg.id]={ok:true}; C.fre[asia.id]={ok:true};
        val.bothAgreed=!can('fre')&&info('fre').ok&&!can('fsign')&&info('fsign').ok;
        autoSet('sal',true); val.handed=!can('sal')&&info('sal').by==='운영팀'; autoSet('sal',false);
        C.foreignDrop=[sg.id]; delete C.fre[sg.id]; delete C.fre[asia.id];
        autoSet('fhire',true); val.hireAuto=!can('fsign'); autoSet('fhire',false);
        G.cfg.hard=true; val.hard=guideItems().every(x=>!x.deleg?.length&&!x.dAct); G.cfg.hard=false;
        C.done=true; val.contractClosed=!can('sal')&&!can('fre'); C.done=false;
        G.tutFlags.fa=true; G.sd2={y:Y,stage:'done',exp:d(11,19)};
        render(); return val;
      });
      for(const [k,v] of Object.entries(cases))assert.equal(v,true,`${width} ${k}`);
      assert.deepEqual(await actions(),['fre','fsign','sal','camp'],'December tasks and order'); await check('dec');
      await page.evaluate(()=>{ G.contract.foreignDrop=[]; render(); });
      assert.deepEqual(await actions(),['fre','sal','camp'],'refilling the last slot removes recruitment only');
      // Real release and signing functions. The vacancy must appear and disappear on the home page.
      const signed=await page.evaluate(()=>{
        const asia=foreignOf(G.user).find(p=>p.foreign==='아시아');
        refreshFMarket(24,0);
        A.fdrop(String(asia.id));
        const open=guideItems().find(x=>x.k==='fsign').actionable;
        const recruit=G.fmarket.map(id=>G.players[id]).find(p=>p&&p.team==null&&p.foreign==='아시아'&&!foreignCheck(G.user,p));
        if(!recruit)return {open,error:'no eligible Asia quota player'};
        const error=signForeign(G.user,recruit.id); render();
        return {open,error,added:recruit.team===G.user,full:guideItems().find(x=>x.k==='fsign').ok};
      });
      assert.deepEqual(signed,{open:true,error:'',added:true,full:true},'actual Asian quota signing');
      assert.deepEqual(await actions(),['fre','sal','camp'],'contract signed, remove only recruitment');
      await page.evaluate(()=>{ G.contract.done=true; const P=sprcPlan(G.user); P.s1=Object.keys(SPRC1)[0]; P.s2=Object.keys(SPRC2)[0]; render(); });
      assert.equal(await card.count(),0,'all tasks finished');
      await page.evaluate(()=>{ G.contract.done=false; G.tut.done=true; render(); });
      assert.equal(await card.count(),0,'finished guide shows nothing');
      assert.deepEqual(errors,[]); await context.close(); console.log('ok',width,Object.keys(cases).length,'winter decision cases, live signing, centered ticks and navigation');
    }
  } finally { await browser?.close(); await server?.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
