/* Fictional league names (owner 11-24): the game has no license, so real league trademarks are never shown.
   Walks overseas league screens, league news, inbox, foreign signing, draft rules, tryout and home at 1366 and 390,
   and checks visible text plus tooltips (title, data-tip, aria-label) for KBO/MLB/NPB/CPBL/ABL/메이저리그.
   The title-screen disclaimer is the only allowed mention. Also injects old-save display text (wire/news with 'MLB')
   to prove render-time conversion. PC: no page scroll; 390: no horizontal overflow. LEAGUE_NAMES_OUT=<dir> saves shots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright'),{buildSite}=require('./build-site.cjs'),{startSiteServer}=require('./lib/site-server.cjs');
const TM=/(?<![A-Za-z0-9])(KBO|MLB|NPB|CPBL|ABL|WBC)(?![A-Za-z0-9])|메이저리그|메이저리거|멕시칸 ?리그|한국시리즈|재팬시리즈|타이완시리즈|월드시리즈|클라이맥스 ?시리즈|센트럴 ?리그|퍼시픽 ?리그|아메리칸 ?리그|내셔널 ?리그|세리에 델 레이|(?<![A-Za-z0-9])[AN]L (동|중|서)부/;
const DISC='가상의 리그를 다룬 게임으로, KBO 및 실제 구단·선수와 관련이 없습니다.';
(async()=>{
 const root=path.resolve(__dirname,'..'),out=fs.mkdtempSync(path.join(os.tmpdir(),'fronttime-lgnames-'));
 let server,browser;
 try{
  buildSite({root,out});server=await startSiteServer(out);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const mobile=width<1100, context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const title=await page.evaluate(()=>document.body.innerText);
   const shot=async name=>{ if(process.env.LEAGUE_NAMES_OUT){ fs.mkdirSync(process.env.LEAGUE_NAMES_OUT,{recursive:true}); await page.screenshot({path:path.join(process.env.LEAGUE_NAMES_OUT,`${name}-${width}.png`)}); } };
   await shot('title');
   assert.ok(!TM.test(title.split(DISC).join('')),`${width}: title screen shows a real league name besides the disclaimer`);
   await page.evaluate(()=>{
    DEMO.on=false;newGame(1);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;try{ovlInit();}catch(e){}try{wpsMigrate();}catch(e){}UI.title=false;
    /* old-save display text: stored strings keep real names; screens must convert them */
    G.wire=G.wire||[];G.wire.unshift({d:G.day,k:'해외',t:'점검 해외파, MLB 콜업 · NPB 2군에서 이적 · KBO 출신',tid:null});
    G.news=G.news||[];G.news.unshift({id:'lgn1',d:G.day,k:'선수',t:'점검 선수, 메이저리그 도전 공식화',b:'CPBL을 거쳐 KBO 복귀 추진',oth:true}); G.news.unshift({id:'lgn2',d:G.day,k:'선수',t:'점검 구단, 한국시리즈 우승 · WBC 대표 발탁',b:'재팬시리즈 MVP 출신',oth:true});
    mail('운영팀','점검 포스팅 결과: MLB 구단 선택','받은 제안:\nMLB 점검 구단: 2년\nNPB 점검 구단: 1년');
   });
   const screens=[['home','tab:home'],['inbox','tab:inbox'],['ovs-stand','league:ovs'],['wire','league:wire'],['foreign','transfer:foreign'],['draft','transfer:draft'],['tryout','transfer:tryout'],['assoc','league:assoc'],['stand','league:stand'],['nt','league:nt'],['hist','league:hist']];
   const ovsTabs=[['stand','MLB'],['stand','NPB'],['stand','CPBL'],['stand','LMB'],['world',null],['top',null],['alum',null],['moves',null]];
   const check=async name=>{ await page.waitForTimeout(30);
    const r=await page.evaluate(()=>{ const T=document.body.innerText; const attrs=[...document.querySelectorAll('[title],[data-tip],[aria-label],[placeholder]')].flatMap(e=>['title','data-tip','aria-label','placeholder'].map(a=>e.getAttribute(a)||''));
     const de=document.documentElement; return {T,attrs,sw:de.scrollWidth,iw:innerWidth,sh:de.scrollHeight,ih:innerHeight}; });
    const hits=[r.T,...r.attrs].map(s=>s.split(DISC).join('')).filter(s=>TM.test(s)).map(s=>{ const i=s.search(TM); return s.slice(Math.max(0,i-30),i+30).replace(/\s+/g,' '); });
    assert.equal(hits.length,0,`${width} ${name}: real league names on screen: ${hits.slice(0,5).join(' | ')}`);
    if(mobile)assert.ok(r.sw<=r.iw+1,`${width} ${name}: horizontal overflow ${r.sw}>${r.iw}`); else assert.ok(r.sh<=r.ih+1,`${width} ${name}: page scroll ${r.sh}>${r.ih}`);
    await shot(name); };
   for(const [name,go] of screens){ await page.evaluate(g=>{ const [t,s]=g.split(':'); if(t==='tab')A.tab?A.tab(s):A.go(s+':'); else A.go(g); render(); },go); await check(name); }
   for(const [v,lg] of ovsTabs){ await page.evaluate(([v,lg])=>{ UI.it={...(UI.it||{}),ovlv:v,...(lg?{ovls:lg,ovlh:'stand'}:{})}; A.go('league:ovs'); render(); },[v,lg]); await check('ovs-'+v+(lg?'-'+lg:'')); }
   const wire=await page.evaluate(()=>{ A.go('league:wire'); render(); return document.body.innerText; });
   assert.match(wire,/빅리그 콜업 · 일본 2군에서 이적 · 국내 리그 출신/,`${width}: old-save wire text converted at render`);
   const inbox=await page.evaluate(()=>{ A.go('tab:inbox'); render(); const m=G.mail.find(x=>/점검 포스팅/.test(x.subj)); if(m&&A.openMail)A.openMail(m.id); else if(m){ UI.mail=m.id; } render(); return document.body.innerText; });
   assert.ok(!TM.test(inbox.split(DISC).join('')),`${width}: inbox shows a real league name`);
   assert.deepEqual(errors,[],`${width}: page errors`);
   console.log(`PASS league names ${width}x${height}: title, ${screens.length+ovsTabs.length} screens, old-save text converted`);
   await context.close(); }
 }finally{ if(browser)await browser.close(); if(server)await server.close(); fs.rmSync(out,{recursive:true,force:true}); }
})().catch(e=>{ console.error(e); process.exit(1); });
