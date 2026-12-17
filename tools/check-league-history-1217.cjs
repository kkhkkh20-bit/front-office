/* 12-17 cafe 김응삼 (on phones the shared table pager shows the score columns on its second page): 리그 > 역사 uses one league-year source. Screenshots of 리그 연감 (a pre-start year with standings, series, awards,
   leaders) and 포스트시즌 기록 (series-only year), plus 지난 시즌 and 우승팀, at 1366x768 and 390x844.
   Checks no PC page scroll, no 390px horizontal overflow, no page errors. Usage: node tools/check-league-history-1217.cjs [outDir] */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/cafe'),html=require('./build.cjs').build({root,write:false}).html;
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   await page.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;UI.title=false;
    if(!G.clubLore)G.clubLore={v:1,dv:CLUB_LORE_DATA_V,cutoff:CLUB_LORE_CUTOFF,excluded:[]};
    /* a roster-file style pre-start year with every part, and long club names */
    G.rosterSet={y:G.year,yrs:[{y:1992,tid:8,club:'부산 자이언츠 베이스볼 클럽',rk:1,w:80,l:45,t:1,fin:1,stage:'한국시리즈 우승'},{y:1992,tid:5,club:'대전 이글스',rk:2,w:78,l:47,t:1,fin:2,stage:'한국시리즈 준우승'},{y:1992,tid:0,club:'',rk:3,w:70,l:55,t:1,fin:3,stage:'플레이오프'},{y:1992,club:'쌍방울 레이더스',rk:8,w:41,l:84,t:1,fin:8,stage:''}],
     psr:[{y:1992,r:'준플레이오프',k:'spo',wn:'서울 코메츠',wt:0,ln:'해태',ww:2,lw:1,t:0},{y:1992,r:'플레이오프',k:'po',wn:'대전 이글스',wt:5,ln:'서울 코메츠',lt:0,ww:3,lw:2,t:0},{y:1992,r:'한국시리즈',k:'ks',wn:'부산 자이언츠 베이스볼 클럽',wt:8,ln:'대전 이글스',lt:5,ww:4,lw:1,t:0},{y:1991,r:'한국시리즈',k:'ks',wn:'해태',ln:'빙그레',ww:4,lw:0,t:0}],
     medals:[{y:1992,name:'가온별',club:'부산 자이언츠',pos:''},{y:1992,name:'나래솔',club:'대전 이글스',pos:'',k:'roy'},{y:1992,name:'다솜결',club:'부산 자이언츠',pos:'',k:'ksmvp'},{y:1992,name:'라온빛',club:'부산 자이언츠',pos:'포수'},{y:1992,name:'마루한',club:'대전 이글스',pos:'유격수'}]};
    const p=Object.values(G.players).find(p=>p.team===8&&!p.isP), q=Object.values(G.players).find(p=>p.team===8&&p.isP);
    p.hist.push({y:1992,lvl:'1군',src:'import',t:8,g:126,pa:560,ab:500,h:170,d:30,tr:2,hr:40,rbi:120,sb:20,bb:50,r:100,so:80});
    q.hist.push({y:1992,lvl:'1군',src:'import',t:8,g:30,gs:30,outs:600,w:20,l:5,so:200,er:40,bf:800,ph:150,bb:50});
    UI.it=UI.it||{};A.go('league:hist');});
   await page.waitForTimeout(300);
   const shot=async(tab,set,name,want)=>{ await page.evaluate(([t,s])=>{UI.it.histv=t;Object.assign(UI,s);render();},[tab,set]);await page.waitForTimeout(250);
    const txt=await page.evaluate(()=>document.body.innerText);for(const w of want.filter(w=>width>=1100||!/^\d(-|승)/.test(w)))assert.ok(txt.includes(w),name+' '+width+': '+w+' | '+txt.slice(txt.indexOf('1992 시작 전'),txt.indexOf('1992 시작 전')+900));
    const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
    if(width>=1100)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 '+name+' '+JSON.stringify(m));else assert.ok(m.sw<=m.cw+1,'390 가로 넘침 '+name+' '+JSON.stringify(m));
    await page.screenshot({path:path.join(out,`2026-12-17-league-history-${name}-${width}.png`)}); };
   await shot('book',{ybY:1992},'yearbook',['리그 연감','1992','시작 전','순위','부산 자이언츠 베이스볼 클럽','쌍방울 레이더스','포스트시즌','4-1-0','시상','한국시리즈 MVP','다솜결','골든글러브','부문별 1위']);
   await shot('book',{ybY:1984},'yearbook-1984',['1984','시작 전','우승']);
   await shot('psrec',{psy:1992},'psrec',['포스트시즌 기록','1992 시리즈 결과','준플레이오프','플레이오프','한국시리즈','4-1-0','시리즈 결과만']);
   await shot('champs',{},'champs',['시작 전 우승 기록','1992','부산 자이언츠 베이스볼 클럽','4승 1패']);
   await shot('sum',{},'sum',width>=1100?['역대 한국시리즈 우승','시작 전','플레이 중','연도별 시즌 요약','1992']:['연도별 시즌 요약','1992','시작 전']);
   assert.deepEqual(errors,[],'페이지 오류 '+width);await context.close();console.log('ok',width);}
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
