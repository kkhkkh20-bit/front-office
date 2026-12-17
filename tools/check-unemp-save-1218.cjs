/* 12-18 cafe (마스터쉐프): a jobless GM opens 설정 › 저장·기기 and must see the save slots, device card and 고급 fold.
   node tools/check-unemp-save-1218.cjs [out dir]   (needs index.html: bash build.sh) */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.argv[2]||path.join(root,'docs/claude/unemp-save-1218');fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(path.join(root,'index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});const rep=[];let bad=0;
  try{for(const [w,h] of [[1366,768],[390,844]]){const page=await browser.newPage({viewport:{width:w,height:h}});const errs=[];page.on('pageerror',e=>errs.push(String(e).slice(0,200)));
    await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>typeof newGame==='function');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    await page.evaluate(()=>{let seed=11;FO_RNG=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
      G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;firedFlow(G.year,'검수','fired');save();});
    for(const sub of ['save','set','info','auth']){await page.evaluate(s=>{A.go('cfg:'+s);},sub);await page.waitForTimeout(400);
      const r=await page.evaluate(()=>{const vis=sel=>{const e=document.querySelector(sel);if(!e)return false;const b=e.getBoundingClientRect();return b.height>0&&b.top<innerHeight&&b.bottom>0;};
        return {unemp:!!G.unemp,sub:curSub('cfg'),slots:vis('.sv-slots .slot'),slotTxt:(document.querySelector('main, #app')||document.body).innerText.includes('슬롯'),device:/다른 기기/.test(document.body.innerText),pageScroll:document.scrollingElement.scrollHeight>innerHeight+1,hOverflow:document.scrollingElement.scrollWidth>innerWidth+1};});
      rep.push({w,sub,...r,errors:errs.slice()});await page.screenshot({path:path.join(out,`unemp-${sub}-${w}.png`)});
      if(sub==='save'&&(!r.slots||!r.device))bad++; if(r.hOverflow&&w===390)bad++; if(w===1366&&r.pageScroll)bad++;}
    await page.close();}}
  finally{await browser.close();await server.close();}
  console.log(JSON.stringify(rep,null,1));if(bad){console.error('FAIL '+bad);process.exit(1);}console.log('PASS unemp save');})().catch(e=>{console.error(e);process.exit(1);});
