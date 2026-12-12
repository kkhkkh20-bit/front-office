const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const output=process.argv[2]||path.resolve(__dirname,'../dist/defense-rules-shots');
  fs.mkdirSync(output,{recursive:true});
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [w,h] of [[1366,768],[390,844],[844,390]]){
      const phone=w!==1366;
      const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone});
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false;
        withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
        ovsWorldStart(); wpsMigrate(); G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
        UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.entryY=G.year;
        for(const t of G.teams)setEntry(t.id);
        roleSync(G.user);
        A.go('roster:gplan');
      });
      await page.evaluate(()=>document.fonts.ready);
      const save=(name,target=page)=>target.screenshot({path:path.join(output,'tsit-'+w+'-'+name+'.png')});
      for(const [name,id,ia] of [['normal','auto','auto'],['in','in','normal'],['right','normal','right'],['five','normal','five']]){
        await page.getByLabel('내야 깊이',{exact:true}).selectOption(id);
        await page.getByLabel('내야 좌우',{exact:true}).selectOption(ia);
        await page.waitForTimeout(350);
        const board=page.locator('.gp-def .fmp-box');
        const problems=await board.evaluate(e=>{
          const area=e.getBoundingClientRect(), cards=[...e.querySelectorAll('.fmp-at')].map(card=>[card.className,card.getBoundingClientRect()]);
          const clipped=cards.filter(([,r])=>r.left<area.left-1||r.right>area.right+1||r.top<area.top-1||r.bottom>area.bottom+1).map(([p])=>p);
          const overlaps=cards.flatMap(([p,r],i)=>cards.slice(i+1).filter(([,q])=>Math.min(q.right,r.right)-Math.max(q.left,r.left)>2&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>2).map(([q])=>p+' / '+q));
          return {clipped,overlaps};
        });
        if(w===1366)await save(name);
        else {
          // Keep the board's width and clear the sticky mobile controls from the capture.
          await page.setViewportSize({width:w,height:1100});
          await save(name,board);
          await page.setViewportSize({width:w,height:h});
        }
        console.log(w+'x'+h+' '+name+' '+JSON.stringify(problems));
        if(problems.clipped.length||problems.overlaps.length)process.exitCode=1;
      }
      if(w===390)await save('editor',page.locator('.gp-field-rules'));
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
