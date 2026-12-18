/* 12-18 owner: 리그 › 퓨처스리그. Plays real futures days in a new game, then screenshots every tab in season and the
   summary/standings in the offseason (last season from G.flHist) at 1366x768 and 390x844.
   Checks no PC page scroll, no 390px horizontal overflow, no page errors, no game-state change from rendering (the shared portrait cache G.f6* aside).
   Usage: node tools/check-futures-hub-1218.cjs [outDir] */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/cafe'),html=require('./build.cjs').build({root,write:false}).html;
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((q,r)=>{if(q.url!=='/'){r.writeHead(404);r.end();return;}r.setHeader('Content-Type','text/html;charset=utf-8');r.end(html);});
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){const context=await browser.newContext({viewport:{width,height},hasTouch:width<1100,isMobile:width<700}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,undefined,{timeout:120000});
   /* real days (1군 + 2군, daily recovery) through the shared headless setup, about five weeks past the opening */
   await page.evaluate(src=>{ (new Function('const mark=()=>{},finish=()=>{},NEW_GAME_ONLY=false;'+src+';let i=0;while(G.day<G.cal.open+35&&i++<200)step();'))();
    G.tut={done:true,step:99};G.medSet=true;G.live=null;G.castHold=null;UI.title=false;UI.it=UI.it||{};A.go('league:fut'); },require('./lib/headless-season.cjs').play);
   await page.waitForTimeout(300);
   const shot=async(tab,name,want)=>{ const s0=await page.evaluate(t=>{const s=JSON.stringify(G,(k,v)=>/^f6/.test(k)?undefined:v);window.__g0=JSON.parse(s);UI.it.flh=t;render();return s;},tab);await page.waitForTimeout(250);
    await page.screenshot({path:path.join(out,`2026-12-18-futures-${name}-${width}.png`)});
    const txt=await page.evaluate(()=>document.body.innerText);for(const w of want)assert.ok(txt.includes(w),name+' '+width+': '+w+' | '+txt.slice(0,600));
    assert.ok(await page.evaluate(s=>JSON.stringify(G,(k,v)=>/^f6/.test(k)?undefined:v)===s,s0),'rendering changed the game '+name+' '+await page.evaluate(()=>{const a=window.__g0,out=[];for(const k of Object.keys(G))if(JSON.stringify(G[k])!==JSON.stringify(a[k])){if(k==='players'){for(const id in G.players)if(JSON.stringify(G.players[id])!==JSON.stringify(a.players[id]))for(const f in G.players[id])if(JSON.stringify(G.players[id][f])!==JSON.stringify((a.players[id]||{})[f]))out.push('p.'+f);}else out.push(k);}return [...new Set(out)].join(',');}));
    const m=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ch:innerHeight,sw:document.scrollingElement.scrollWidth,cw:innerWidth}));
    if(width>=1100)assert.ok(m.sh<=m.ch+1,'PC 페이지 스크롤 '+name+' '+JSON.stringify(m));else assert.ok(m.sw<=m.cw+1,'390 가로 넘침 '+name+' '+JSON.stringify(m));
    };
   await shot('sum','season-sum',['퓨처스리그','우리 2군','북부리그','남부리그','진행 중']);
   await shot('stand','season-stand',['북부리그','남부리그','상무','최근 10']);
   await shot('games','season-games',['일정·결과']);
   await shot('lead','season-lead',['개인 순위','홈런','평균자책점']);
   await shot('team','season-team',['팀 타격','팀 투구']);
   await shot('ours','season-ours',['우리 2군 타자','우리 2군 투수']);
   /* offseason: season closed and summary stored; next season's G.fl not yet played */
   await page.evaluate(()=>{ const y=G.fl.y; G.day=G.cal.end+45; flHistSave(y); G.year=y+1; G.fl={y:y+1,div:G.fl.div,rec:{},games:[],rot:{},round:0,balanceFrom:0,byDay:{},playedDays:{}}; UI.flhY=null; render(); });
   await shot('sum','off-sum',['퓨처스리그','시즌 종료','우승','북부리그']);
   await shot('stand','off-stand',['북부리그','남부리그','우승']);
   await shot('lead','off-lead',['개인 순위','홈런']);
   assert.deepEqual(errors,[],'페이지 오류 '+width);await context.close();console.log('ok',width);}
 }finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1);});
