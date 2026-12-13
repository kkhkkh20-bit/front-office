// Observe the standalone bundle's real status element while its HTML streams.
// No delay, database stub, game mutation or live site required.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

async function run(){
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[390,844],[1366,768],[568,320],[320,568]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<700,isMobile:width<700});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.addInitScript(()=>{
        const watch=new MutationObserver(()=>{
          const status=document.querySelector('#app .fb-loading[role="status"]');
          const mark=status?.querySelector('.fb-loading-mark');
          const text=status?.querySelector('p');
          if(!text?.textContent||!mark)return;
          watch.disconnect();
          const box=mark.getBoundingClientRect(),line=text.getBoundingClientRect();
          window.bootProof={
            message:text.textContent,logo:getComputedStyle(mark).backgroundImage,
            width:box.width,height:box.height,offset:Math.abs((box.left+box.right-innerWidth)/2),
            fits:box.top>=0&&box.bottom<=line.top&&line.bottom<=innerHeight&&status.scrollWidth<=innerWidth+1
          };
        });
        watch.observe(document,{childList:true,subtree:true});
      });
      await page.goto(server.url,{timeout:100000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      const proof=await page.evaluate(()=>{
        const status=window.bootProof,mark=document.querySelector('.fb-wordmark');
        if(!status||!mark)return null;
        const {logo,...measures}=status;
        return {...measures,same:/^url\(["']?data:image\/webp/.test(logo)&&getComputedStyle(mark).backgroundImage===logo,
          removed:!document.querySelector('#app .fb-loading')};
      });
      assert.ok(proof&&proof.same&&proof.removed&&proof.fits&&proof.offset<=1&&proof.width>80&&proof.height>30,JSON.stringify(proof));
      assert.match(proof.message,/불러오는 중/);
      const ok=page.locator('.tpn-ok:visible');
      if(await ok.count())await ok.click();
      await page.locator('.fb-menu [data-v="slots"]').click();
      await page.waitForFunction(()=>UI.sstep==='slots'&&!!document.querySelector('#app .slot'));
      assert.equal(await page.locator('.fb-loading').count(),0);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'standalone status, bundled logo, title and slot list');
      await page.close();
    }
  }finally{await browser?.close();await server.close();}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1;});
