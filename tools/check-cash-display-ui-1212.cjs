/* cash-display 12-12 (cafe: top bar said 운영 75억 left, construction said 쓸 수 있는 돈 0원). With club cash set to -178.44억:
   top budget chip shows 현금 (red), facility refusal explains spendable() parts with ways out, finance shows 보유 현금 / 시설 투자.
   Checks: PC no page scroll, 390px no horizontal overflow, no page errors, rendering leaves G unchanged. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
// Tablet home has no subhead. Through 979px the full chip belongs in the bar.
// At 980px it becomes alert-only. Desktop starts at 1100px.
async function tabletHeader(page) {
  for(const width of [699,700,768,979,980,1024,1099,1100]){
    await page.setViewportSize({width,height:900});
    await page.evaluate(()=>{ A.go('home'); render(); });
    // Old club:fin (last finance tab) → club:mkt (spending overview on every click).
    const chip=page.locator('#app .chipn.bud[data-v="club:mkt"]:visible');
    await chip.first().waitFor({state:'visible',timeout:5000});
    assert.equal(await chip.count(),1,'duplicate budget at '+width);
    const state=await chip.evaluate(async el=>{
      await document.fonts.ready;
      const r=el.getBoundingClientRect();
      return {alert:!!el.querySelector('.bud-alert'),text:el.innerText,label:el.getAttribute('aria-label'),
        fit:el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1&&
          document.documentElement.scrollWidth<=innerWidth+1&&r.left>=0&&r.right<=innerWidth+1,
        hit:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))};
    });
    const why=width+' '+JSON.stringify(state);
    assert.equal(state.alert,width>=980,why);
    assert.match(state.text,/현금\s*-178/,why);
    assert.match(state.label,/현금\s*-178\.44억/,why);
    assert.ok(state.fit&&state.hit,why);
    if(width===768||width===1024){
      await chip.click();
      assert.ok(await page.evaluate(()=>UI.tab==='club'&&UI.sub.club==='fin'&&UI.it.fin==='bud'),'finance link at '+width);
    }
  }
}
// A third budget line used to leave only 10px for both the date and the current page at 320px.
async function phoneHeader(page) {
  await page.evaluate(()=>{ G.day=dnum(G.year,10,28); });
  for(const width of [320,340,341,360,365,366,375,380,381,390,420,421,480,499,500]){
    await page.setViewportSize({width,height:844});
    for(const tab of ['trade','home','roster:list']){
      await page.evaluate(tab=>{ A.go(tab); render(); },tab);
      const state=await page.evaluate(async()=>{
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const bar=document.querySelector('#app .top .tbar'), q=s=>bar.querySelector(s);
        const title=q('.club>div>b'), date=q('.club>div>span');
        const fits=e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth&&e.scrollHeight<=e.clientHeight+1;
        // 12-14 (62afbbe9c): phone home debt alert → full three-line budget.
        // Keep checking the debt-only alert on the roster at every width.
        const budget=q('.hbud :is(.bud-s,.bud-alert)');
        const controls=['.phone-back','.clubbtn','.hbud','.gsearch-toggle','.edr-top','.calbtn','.goset .continue','.advdrop'];
        const missed=controls.filter(sel=>{
          const e=q(sel), r=e?.getBoundingClientRect();
          return !r||r.width<(sel==='.phone-back'?29:24)||r.height<(sel==='.phone-back'?44:24)||r.left<0||r.right>innerWidth+1||
            !e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        });
        return {date:date.innerText, title:title.innerText, fits:fits(date)&&fits(title),
          budget:budget.innerText, budgetLabel:q('.hbud').getAttribute('aria-label'), budgetKind:budget.className,
          fitsBudget:fits(q('.hbud'))&&fits(budget), missed, height:bar.offsetHeight,
          overflow:document.scrollingElement.scrollWidth-innerWidth};
      });
      const why=width+' '+tab+' '+JSON.stringify(state);
      assert.match(state.date,/10\/28/,why);
      // 12-14: rounded -178 → -178.44, identical to the cash book at all widths.
      assert.match(state.budget,/현금\s*-178\.44억/,why);
      assert.match(state.budgetLabel,/현금\s*-178\.44억/,why);
      assert.equal(state.budgetKind,tab==='roster:list'?'bud-alert':'bud-s',why);
      if(tab!=='roster:list'){
        // Old 영입 label → 이적, matching the single transfer balance.
        assert.match(state.budget,/이적/,why);
        assert.match(state.budget,/운영/,why);
      }
      assert.ok(state.fitsBudget,why);
      assert.ok(state.fits&&state.height<=56&&state.overflow<=1,why);
      assert.deepEqual(state.missed,[],why);
      if(tab==='trade'){
        // No label should spill onto the adjacent tap target, even after the fourth tab was added.
        const tabs=await page.locator('#app .trade-workspace nav.subtabs:visible > button').evaluateAll(buttons=>buttons.map(b=>{
          const r=b.getBoundingClientRect(),text=document.createRange();
          text.selectNodeContents(b);
          const t=text.getBoundingClientRect();
          return {label:b.innerText,long:b.title||b.innerText,ok:t.left>=r.left-1&&t.right<=r.right+1&&t.top>=r.top-1&&t.bottom<=r.bottom+1&&
            r.left>=0&&r.right<=innerWidth+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
        }));
        // Full wording → equal-width short labels. Retain the original description on every tab.
        assert.deepEqual(tabs.map(t=>t.label),['선수 찾기','선수 제안','받은 제안','거래 기록'],why);
        assert.deepEqual(tabs.map(t=>t.long),['데려올 선수 찾기','내 선수를 제안하기','받은 제안 확인','거래 기록'],why);
        assert.ok(tabs.every(t=>t.ok),width+' trade '+JSON.stringify(tabs));
      }
      if(process.env.SHOT&&[320,360,390].includes(width)){
        await page.screenshot({path:path.join(process.env.SHOT,'cash-header-'+width+'-'+tab.replace(':','-')+'.png'),clip:{x:0,y:0,width,height:tab==='trade'?128:100}});
      }
    }
  }
}
(async()=>{
 const root=path.resolve(__dirname,'..'); let server,browser;
 try{
  server=await startHtmlServer(path.join(root,'index.html'));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort()); await page.goto(server.url,{timeout:120000});
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{ DEMO.on=false; newGame(1); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
     hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.day=G.cal.open+20; team(G.user).cash=-17844; render(); });
   const fit=async tag=>{ const a=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(a.sw<=a.cw+1,`${width} ${tag}: horizontal overflow ${a.sw}>${a.cw}`); if(width>=1100)assert.ok(a.sh<=a.ch+1,`${width} ${tag}: page scroll ${a.sh}>${a.ch}`); };
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); } };
   // A pending roster photo can still finish after the money screen opens.
   // Check the original target, not a fresh lookup after a full render.
   const keepTarget=async selector=>assert.ok(await page.evaluate(selector=>{
     const el=document.querySelector(selector);
     faceImageRefresh();
     return el?.isConnected&&el===document.querySelector(selector);
   },selector),width+' late photo replaced '+selector);
   await page.evaluate(()=>A.go('roster')); await fit('roster');
   const chip=await page.evaluate(()=>{ const e=[...document.querySelectorAll('.chipn.bud')].find(x=>x.getBoundingClientRect().width>0); return e?{t:e.innerText,title:e.getAttribute('title')}:null; });
   assert.ok(chip&&/현금\s*-178/.test(chip.t),'top chip has no 현금: '+(chip&&chip.t)); assert.match(chip.title,/예산은 올해 쓰기로 정한 한도/);
   await shot('topbar');
   const same=await page.evaluate(()=>{ const fl=(o,pre,acc)=>{ if(o&&typeof o==='object'){ for(const k of Object.keys(o))fl(o[k],pre+'.'+k,acc); } else acc[pre]=o; return acc; }, a=fl(JSON.parse(JSON.stringify(G)),'',{}); metaChips(); spendHelp(1000,{hints:['x']}); spendHelp(null); finSpendView(team(G.user),b3Of(G.user),finBudgetUse()); spendWhy(); capexTxt(); const c=fl(JSON.parse(JSON.stringify(G)),'',{}); return Object.keys({...a,...c}).every(k=>a[k]===c[k]); }); /* values only: key order may move */ assert.ok(same,'new display functions changed G');
   const k=await page.evaluate(()=>{ const k=FACK.find(x=>!facCanStart(G.user,x)); UI.invSel='fac:'+k; UI.it=Object.assign(UI.it||{},{inv:'train'}); UI.facMsg=buildFacItem(k)||null; A.go('club:inv'); return k; });
   assert.ok(k,'no facility can start');
   const fac=await page.evaluate(()=>document.body.innerText); assert.match(fac,/쓸 수 있는 돈 0원/); assert.match(fac,/보유 현금 -178\.44억/); assert.match(fac,/시설 공사 가용 자금/);
   assert.ok(await page.locator('.sph.short button[data-a="go"][data-v="club:owner"]').count()>0,'no owner-request button');
   await keepTarget('.sph.short');
   if(width<1100)await page.locator('.sph.short').first().scrollIntoViewIfNeeded(); await fit('facility'); await shot('facility');
   await page.evaluate(()=>{ UI.facMsg=null; UI.it=Object.assign(UI.it||{},{fin:'bud'}); A.go('club:fin'); });
   // 12-15: facility financing → immediately usable capital in the operations panel.
   const fin=await page.evaluate(()=>document.querySelector('.fin-cash')?.innerText||''); assert.match(fin,/보유 현금\s*-178\.44억/); assert.match(fin,/시설 투자/);
   assert.equal(await page.locator('[data-fund="x"] strong').innerText(),'0원');
   await keepTarget('.fin-cash');
   if(width<1100)await page.locator('.fin-cash').first().scrollIntoViewIfNeeded(); await fit('finance'); await shot('finance');
   if(width===390){await phoneHeader(page);await tabletHeader(page);}
   assert.deepEqual(errors,[],'page errors: '+errors.join(' | '));
   console.log(`ok ${width}: chip "${chip.t.replace(/\s+/g,' ')}"`); await context.close();
  }
  console.log('PASS cash display UI');
 }finally{ if(browser)await browser.close(); if(server)await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
