const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(()=>withRng(1214,()=>{
      DEMO.on=false;newGame(6);fdStart();fdAdvance(false);
      let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
      team(G.user).cash=60000;render();
    }));
    // 12-04 old→new: excess cash alone used to trigger an extra dividend.
    // The single dividend is capped by operating profit. Exercise both sides.
    for(const size of [{width:1366,height:768},{width:390,height:844}]){
      await page.setViewportSize(size);
      for(const kind of ['parent','indie','loss']){
        const r=await page.evaluate(kind=>{
          const t=team(G.user),indie=kind!=='parent';
          t.indie=indie;t.cash=60000;G.cfg={...(G.cfg||{}),hard:indie};
          G.spend.compIn=0;G.spend.etc=0;
          const base=budget();
          if(kind==='indie')G.spend.compIn=Math.max(0,Math.ceil(base.E-base.I)+2000);
          if(kind==='loss')G.spend.etc=Math.max(0,Math.ceil(base.I-base.E)+2000);
          A.go('club:fin');render();
          const b=budget();
          return {text:document.querySelector('#app').innerText,sweep:b.sweepEst,div:b.divEst,
            back:b.backEst,profit:b.I-b.E,end:money(b.endCash),amount:money(indie?b.divEst:b.sweepEst),
            w:innerWidth,sw:document.documentElement.scrollWidth,h:innerHeight,sh:document.documentElement.scrollHeight};
        },kind);
        const label=kind==='parent'?'모기업 유보금 회수 예상':'투자사 배당 예상';
        if(kind==='loss'){
          assert.ok(r.profit<0);
          assert.equal(r.div,0);
          assert.ok(!r.text.includes(label),'적자 시즌에 배당 표시');
        }else{
          assert.ok((kind==='indie'?r.div:r.sweep)>0,'회수 전망 준비 실패');
          if(kind==='indie')assert.ok(r.div<=Math.round(r.profit),'영업 흑자 초과 배당');
          assert.ok(r.text.includes(label),'회수 항목 미표시');
          assert.ok(r.text.includes(r.amount),'회수액 미표시');
        }
        if(kind!=='parent')assert.deepEqual([r.back,r.sweep],[0,0],'독립구단 이중 회수');
        assert.ok(r.text.includes(r.end),'기말 현금 미표시');
        assert.ok(r.sw<=r.w+1,'가로 넘침 '+JSON.stringify(r));
        if(size.width>900)assert.ok(r.sh<=r.h+2,'PC 페이지 전체 스크롤');
        assert.deepEqual(errors,[]);
        console.log('#490~492 재정 전망·회수 명세·화면 맞춤',size.width,kind,'통과');
      }
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
