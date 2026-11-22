/* Synthetic standings; production renderers and news publisher at desktop/phone sizes. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const root=path.resolve(__dirname,'..'),out=process.env.STREAK_OUT||path.join(root,'artifacts/team-streak-1122');
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(process.env.STREAK_HTML||path.join(root,'index.html')),rows=[],errors=[];
  const check=(width,name,ok,data)=>{rows.push({width,name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+width+' '+name+' '+JSON.stringify(data));};
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
    for(const width of [1366,390]){
      const context=await browser.newContext({viewport:{width,height:width===390?844:768}}),page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true&&UI.sstep==='main');
      await page.evaluate(()=>{
        withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=G.cal.open+30;G.ps=null;G.rsEnd=false;G.rolled=G.year-1;
        G.sea.tl=[];for(const t of G.teams){G.sea.tl[t.id]=[];G.sea.rec[t.id]={w:0,l:0,t:0};}
        const me=G.user,op=G.teams.find(t=>t.id!==me).id;window.streakOpponent=op;
        for(let i=0;i<13;i++){
          G.sea.tl[me].push([-1,1,4,1,op,G.day-13+i]);G.sea.tl[op].push([1,4,1,0,me,G.day-13+i]);
        }
        G.sea.rec[me]={w:0,l:13,t:0};G.sea.rec[op]={w:13,l:0,t:0};G.sea.streak=-13;worldReset();render();
      });
      const state=await page.evaluate(()=>{window.streakRenderRngSource=FO_RNG;window.streakRenderRngCalls=0;FO_RNG=()=>{window.streakRenderRngCalls++;return(window.streakRenderRngSource||FO_RNG0)();};return {value:JSON.stringify(G)};});
      await page.evaluate(()=>A.go('league:stand'));
      const table=page.locator('.fx-st,.stt').first();await table.waitFor();
      const stand=await table.evaluate(el=>({headers:[...el.querySelectorAll('thead th')].map(x=>x.textContent),rows:[...el.querySelectorAll('tbody tr')].map(x=>x.textContent)}));
      check(width,'default standings show current streaks for both clubs',stand.headers.includes('연속')&&stand.rows.some(x=>x.includes('13연패'))&&stand.rows.some(x=>x.includes('13연승')),stand);
      check(width,'standings render leaves save data unchanged',await page.evaluate(value=>JSON.stringify(G)===value,state.value));
      await page.screenshot({path:path.join(out,'stand-'+width+'.png')});
      await page.evaluate(()=>{A.go('home');for(let i=0;i<8&&!document.querySelector('.hw-stand');i++)A.homePage('1');});
      const home=page.locator('.hw-stand').first();await home.waitFor();
      const homeData=await home.evaluate(el=>({headers:[...el.querySelectorAll('thead th')].map(x=>x.textContent),text:el.textContent}));
      check(width,'home standings show a numeric streak column',homeData.headers.includes('연속')&&homeData.text.includes('13연패'),homeData);
      check(width,'home has no page overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));
      await page.screenshot({path:path.join(out,'home-'+width+'.png')});
      const hidden=await page.evaluate(()=>{
        const games=G.games,live=G.live,last=G.sea.tl[G.user].at(-1);
        G.games=[{home:G.user,away:streakOpponent,day:last[5],hs:1,as:4,line:{h:[1],a:[4]},pbp:[]}];G.live={i:0,upto:0};
        try{
          const before=JSON.stringify(G),h=document.createElement('div'),s=document.createElement('div');h.innerHTML=spoilStand(homeStandingPanel);s.innerHTML=standView();
          return {home:h.querySelector('tr.own .strk')?.textContent,stand:s.querySelector('tr.me .strk')?.textContent,unchanged:JSON.stringify(G)===before};
        }finally{G.games=games;G.live=live;}
      });
      check(width,'unwatched result stays out of both streak columns without changing save',hidden.home==='12연패'&&hidden.stand==='12연패'&&hidden.unchanged,hidden);
      const renderRng=await page.evaluate(()=>{const calls=window.streakRenderRngCalls;FO_RNG=window.streakRenderRngSource;delete window.streakRenderRngSource;delete window.streakRenderRngCalls;return calls;});
      check(width,'standings, home and hidden-result rendering do not consume main RNG',renderRng===0,renderRng);
      const news=await page.evaluate(()=>{
        const oldQuote=mgrGameQuote,quotes=['"다음 경기 준비하겠습니다."','"선수들이 잘해 줬습니다."','"차분하게 준비하겠습니다."'];let qi=0;mgrGameQuote=()=>quotes[qi++];
        const op=streakOpponent,rec={home:G.user,away:op,hs:1,as:7,res:'패',kind:'',box:null};
        const m=G.mgr[G.user];m.interim=false;G.news=[];prInit();const before={fan:G.pr.fan,press:G.pr.press};
        try{
          ivNewsAfterGame(rec);const loss=G.news[0];
          G.sea.streak=12;ivNewsAfterGame({...rec,hs:7,as:1,res:'승'});const win=G.news[0];
          G.ps={done:false,cur:{round:'po'}};G.day=G.cal.end+2;ivNewsAfterGame(rec);const post=G.news[0];
          window.streakLossId=loss?.id;return {loss:loss?.t,win:win?.t,post:post?.t,counts:G.news.length,before,after:{fan:G.pr.fan,press:G.pr.press},saved:JSON.parse(JSON.stringify(loss))?.t};
        }finally{mgrGameQuote=oldQuote;}
      });
      check(width,'existing game headline records its own current loss/win streak',news.loss?.startsWith('14연패 · ')&&news.win?.startsWith('13연승 · ')&&news.saved===news.loss,news);
      check(width,'postseason headline excludes regular-season streak',!!news.post&&!/연승|연패/.test(news.post),news);
      check(width,'news count and zero-tone fan/press effects stay unchanged',news.counts===3&&news.before.fan===news.after.fan&&news.before.press===news.after.press,news);
      await page.evaluate(()=>{G.ps=null;G.day=G.cal.open+30;UI.homeNews=streakLossId;UI.homePage=0;A.go('home');for(let i=0;i<8&&!document.querySelector('.hw-news');i++)A.homePage('1');});
      const headline=await page.locator('.hw-news h3').first().evaluate(el=>{
        const r=document.createRange();r.setStart(el.firstChild,0);r.setEnd(el.firstChild,4);const a=r.getBoundingClientRect(),b=el.getBoundingClientRect();
        return {text:el.textContent,visible:a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1};
      });
      check(width,'streak is visible at the start of the actual news card',headline.text.startsWith('14연패 · ')&&headline.visible,headline);
      await page.screenshot({path:path.join(out,'news-'+width+'.png')});
      const controls=await page.evaluate(()=>{
        G.ps=null;G.day=G.cal.open+30;const me=G.user;G.sea.tl[me].push([0,2,2,1,streakOpponent,G.day]);
        const draw=streakOf(me);G.sea.tl[me]=[];const empty=streakOf(me);G.sea.tl[me]=[[1,2,1,1,streakOpponent,G.day]];
        G.day=dnum(G.year,1,2);G.history=[{y:G.year-1,order:G.teams.map(t=>({tid:t.id,w:70,l:74,t:0}))}];
        const html=homeStandingPanel();return {draw,empty,old:html.includes('1연승'),cols:(html.match(/<th>/g)||[]).length};
      });
      check(width,'draw, no games and previous-season display remain separate',controls.draw==='1무'&&controls.empty===''&&!controls.old,controls);
      await context.close();
    }
    check('all','no browser errors',errors.length===0,errors);
    fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({rows,errors},null,2));
    if(rows.some(r=>!r.ok))process.exitCode=1;
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
