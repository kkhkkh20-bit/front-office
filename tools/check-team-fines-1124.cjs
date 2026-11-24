/* Club internal fine rules (구단 내규 벌금, owner 11-24): preseason rule UI, inbox preset, lock after opening, save/reload, layout.
   Builds in memory; never writes index.html or dist. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {build}=require('./build.cjs');
const root=path.resolve(__dirname,'..');

async function checkBrowser(html){
  const {chromium}=require('playwright');
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(req.url.split('?')[0]);
    if(rel==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
    if(rel.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end('{"ok":false,"error":"not_configured"}');return;}
    const file=path.join(root,rel);if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){res.writeHead(200);fs.createReadStream(file).pipe(res);return;}res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
  const layout=async(page,width,tag)=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'no horizontal overflow '+width+' '+tag);
    if(width>=1000)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'no desktop page scroll '+tag);
    else assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.fine-card, .fine-card *')].every(el=>{const r=el.getBoundingClientRect();return r.width===0||r.right<=innerWidth+2;})),'fine card fits 390 '+tag);
  };
  /* PC workspace splits sections into panel pages: open the page holding the fine card through its real tab button */
  const showCard=async page=>{if(await page.locator('.fine-card:not([hidden])').count())return;const b=page.locator('button.ws-page',{hasText:'구단 내규'});assert.ok(await b.count(),'fine card page button');await b.first().click();await page.locator('.fine-card:not([hidden])').waitFor();};
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,900],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();
        G.day=KD(1,6);fineDaily(G.day);fineAiSet();A.go('inbox');});
      /* inbox preset from the actual preseason mail */
      const mid=await page.evaluate(()=>{const m=G.mail.find(x=>x.subj==='시즌 전 구단 내규(벌금)를 정해 주세요');if(!m)throw Error('preseason fine mail missing');A.mailJump(m.id);return m.id;});
      const idx=await page.evaluate(mid=>G.mail.find(m=>m.id===mid).acts.findIndex(a=>a.a==='fineMail'&&a.v==='rec'),mid);assert.ok(idx>=0);
      await page.locator('[data-a="mailAct"][data-v="'+mid+':'+idx+'"]').first().click();
      assert.deepEqual(await page.evaluate(()=>FINE_R.map(x=>fineTier(G.user,x.k))),[1,1,1],'inbox preset applies');
      /* leadership tab card */
      await page.evaluate(()=>{A.go('staff:lead');});
      if(!await page.locator('.fine-card').count())await page.evaluate(()=>{A.itab('mg_staff_train:lead');});
      await showCard(page);const card=page.locator('.fine-card');await card.waitFor();assert.match(await card.innerText(),/구단 내규 · 벌금/);assert.match(await card.innerText(),/시즌 전 설정/);
      assert.equal(await card.locator('[data-a="fineSet"]').count(),9);
      await layout(page,width,'pre');
      await card.locator('[data-a="fineSet"][data-v="hf:2"]').click();
      await page.waitForFunction(()=>fineTier(G.user,'hf')===2);assert.equal(await page.locator('.fine-card [data-v="hf:2"]').getAttribute('aria-pressed'),'true');
      assert.match(await page.locator('.fine-card').innerText(),/헤드퍼스트 시도 80% 감소/);
      /* persists through actual save and slot reload */
      await page.evaluate(async()=>{if(!saveNow())throw Error(SAVE_ERR||'Save failed');const n=curSlot();if(!await sbSettle(n))throw Error('Save did not settle');const g=G;if(!await A.slotLoad(n)||G===g)throw Error('Save reload did not replace the game');A.go('staff:lead');if(!document.querySelector('.fine-card'))A.itab('mg_staff_train:lead');});
      await showCard(page);assert.deepEqual(await page.evaluate(()=>FINE_R.map(x=>fineTier(G.user,x.k))),[2,1,1],'rules survive save/reload');
      assert.equal(await page.locator('.fine-card [data-v="hf:2"]').getAttribute('aria-pressed'),'true');
      /* locked after opening day */
      await page.evaluate(()=>{G.day=G.cal.open+3;render();});await showCard(page);
      assert.match(await page.locator('.fine-card').innerText(),/개막 뒤 잠김/);assert.ok(await page.locator('.fine-card [data-v="late:2"]').isDisabled(),'locked in season');
      const msg=await page.evaluate(()=>fineSet('late',2));assert.match(msg,/시즌 전/);assert.equal(await page.evaluate(()=>fineTier(G.user,'late')),1);
      await page.evaluate(()=>{const p=domestic(G.user).find(q=>!q.isP);fineHit(G.user,p,'priv','늦은 귀가');render();});await showCard(page);
      assert.match(await page.locator('.fine-card').innerText(),/올 시즌 벌금 1건 · 선수단 기금 500만원/);
      await page.locator('.fine-card details.fine-more summary').click();
      await layout(page,width,'season');
      if(process.env.FINE_OUT){fs.mkdirSync(process.env.FINE_OUT,{recursive:true});await page.screenshot({path:path.join(process.env.FINE_OUT,'fines-'+width+'.png')});}
      assert.deepEqual(errors,[],'browser errors '+width);
      console.log('PASS team fines UI '+width+'x'+height+': inbox preset, rule buttons, save/reload, season lock, fund line, layout');
      await context.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}

(async()=>{const bundle=build({root,write:false});await checkBrowser(bundle.html);})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
