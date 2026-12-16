/* HS start (owner 12-16): clean storage, packaged site, clicks from the title: 새 게임 -> 리그 [고교 리그] -> school list -> 단장 소개 -> start -> home.
   node tools/capture-hs-start-1216.cjs <site dir> <out dir>   (site: node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})")
   Reports page scroll (PC), horizontal overflow (390px) and console errors per step. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
const [site,outDir]=process.argv.slice(2);const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
(async()=>{fs.mkdirSync(outDir,{recursive:true});const server=await startSiteServer(path.resolve(site));const browser=await chromium.launch({executablePath:exe});const rep=[];
  try{for(const dev of ['pc','m']){const phone=dev==='m';const ctx=await browser.newContext({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1});const page=await ctx.newPage();
    const errs=[];page.on('pageerror',e=>errs.push('pageerror '+String(e).slice(0,200)));page.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
    const chk=async name=>{await page.waitForTimeout(500);const r=await page.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth}));
      rep.push({dev,name,pageScroll:r.sh>r.ih+1,hOverflow:r.sw>r.iw+1,errors:errs.length});await page.screenshot({path:path.join(outDir,`hss-${name}-${dev==='pc'?'1366':'390'}.png`)});};
    await openSiteGame(page,server.url);
    await page.click('button[data-a="tsGo"][data-v="mode"]');await page.waitForSelector('button[data-a="sLg"][data-v="hs"]');await chk('1-league-pro');
    await page.click('button[data-a="sLg"][data-v="hs"]');await page.waitForSelector('.hss-row',{timeout:600000});await chk('2-hs-list');
    const rows=page.locator('.hss-row');const pick=rows.nth(Math.min(12,(await rows.count())-1));const school=await pick.getAttribute('data-v');await pick.click();
    await page.waitForSelector('#gp-name');await chk('3-profile');
    await page.fill('#gp-name','김고교');await page.click('button[data-a="gpStart"]');await page.waitForFunction(()=>typeof G!=='undefined'&&G&&G.hsDir,null,{timeout:600000});
    await page.evaluate(()=>{const n=document.querySelector('.tpn-w .tpn-ok');if(n)n.click();});await chk('4-start-inbox');
    await page.evaluate(()=>A.tab('home'));await chk('5-home');
    const st=await page.evaluate(()=>({school:G.hsDir&&G.hsDir.n,k:G.unemp&&G.unemp.k,mail:G.mail.some(m=>/운영 이사로 모십니다/.test(m.subj)),day:dmd(G.day)+' '+G.year}));
    rep.push({dev,school,state:st,errors:errs});await ctx.close();}}
  finally{await browser.close();await server.close();}
  fs.writeFileSync(path.join(outDir,'hss-report.json'),JSON.stringify(rep,null,1));console.log(JSON.stringify(rep));})().catch(e=>{console.error(e);process.exit(1);});
