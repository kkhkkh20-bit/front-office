/* 리그 뉴스·해외 뉴스 (owner 11-24 living world): league feed with filters and links, overseas feed, layout at 1366 and 390.
   Builds in memory; never writes index.html or dist. KBO_NEWS_OUT=<dir> saves screenshots. */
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
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.kbn-it, .kbn-it *, .kbn-chips button, .kbn-tm')].every(el=>{const r=el.getBoundingClientRect();return r.width===0||r.right<=innerWidth+2;})),'feed rows fit '+width+' '+tag);
  };
  /* 390: chip rows fold into a '검색·필터 설정' details; open it when the chip is hidden */
  const tap=async(page,sel)=>{const b=page.locator(sel).first();if(!await b.isVisible()){const d=page.locator('details:has('+sel+') > summary').first();if(await d.count())await d.click();}await b.click();};
  const shot=async(page,name)=>{if(process.env.KBO_NEWS_OUT){fs.mkdirSync(process.env.KBO_NEWS_OUT,{recursive:true});await page.screenshot({path:path.join(process.env.KBO_NEWS_OUT,name+'.png')});}};
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
      await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      /* a world in season with real feed items: AI-club items from the generators + one wire line + one user article + one overseas item */
      const ai=await page.evaluate(()=>{DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;closeSheets();
        G.day=G.cal.open+40; const t=G.teams.find(x=>x.id!==G.user), p=domestic(t.id).find(q=>!q.isP), q=domestic(t.id).find(q=>q.isP);
        for(let i=0;i<30;i++)kbnAdd('game',`점검 경기 소식 ${i}`,{tid:G.teams[i%G.teams.length].id});
        wire('트레이드',`${tshort(t.id)} 점검 트레이드 소식`,{tid:t.id});
        kbnAdd('pl',`${p.name}(${tshort(t.id)}), 20경기 연속 안타`,{tid:t.id,ref:p.id,b:'방망이가 뜨겁습니다. 아주 긴 본문이 들어와도 두 줄에서 잘려야 합니다. '.repeat(3)});
        kbnAdd('inc',`${ASSOC.s} 상벌위, ${q.name}(${tshort(t.id)})에 3경기 출장정지`,{tid:t.id,ref:q.id,b:'벤치 클리어링 징계'});
        kbnAdd('inj',`${p.name}(${tshort(t.id)}), 햄스트링으로 전열 이탈`,{tid:t.id,ref:p.id});
        kbnWAdd('lg','미국 프로야구 5월 순위: 점검 구단 승률 1위(20승 10패)');
        G.ovsFeed=[{y:G.year,d:G.day,id:p.id,t:'점검 해외파, 시즌 10호 홈런',p:5}];
        A.go('league:wire'); return {tid:t.id,pid:p.id}; });
      await page.locator('.kbn-it').first().waitFor();
      let txt=await page.locator('main').innerText(); assert.match(txt,/리그 뉴스/); assert.match(txt,/20경기 연속 안타/);
      await layout(page,width,'all'); await shot(page,'kbo-news-'+width);
      /* category filter: 사건·징계 */
      await tap(page,'.kbn-chips [data-a="wk"][data-v="inc"]');
      txt=await page.locator('main').innerText(); assert.match(txt,/출장정지/); assert.doesNotMatch(txt,/20경기 연속 안타/,'filter keeps other categories');
      await tap(page,'.kbn-chips [data-a="wk"][data-v="mv"]'); txt=await page.locator('main').innerText(); assert.match(txt,/점검 트레이드 소식/,'wire line in 이적');
      /* team filter */
      await tap(page,'.kbn-chips [data-a="wk"][data-v="team"]');
      await tap(page,`.kbn-tm[data-v="${ai.tid}"]`);
      const rows=await page.evaluate(()=>kbnFeed({c:'team',tid:UI.kbt}).length); assert.ok(rows>=4,'team feed rows '+rows);
      await layout(page,width,'team');
      /* links: player row opens the player, badge opens the club */
      await tap(page,'.kbn-chips [data-a="wk"][data-v=""]');
      const pr=page.locator(`.kbn-it[data-a="player"][data-v="${ai.pid}"]`).first(); assert.ok(await pr.count(),'player link row');
      const br=page.locator(`.kbn-it [data-a="lteamGo"][data-v="${ai.tid}"]`).first(); assert.ok(await br.count(),'club link badge');
      /* overseas feed */
      await page.evaluate(()=>A.go('league:world')); await page.locator('.kbn-it').first().waitFor();
      txt=await page.locator('main').innerText(); assert.match(txt,/해외 뉴스/); assert.match(txt,/점검 해외파/); assert.match(txt,/미국 프로야구 5월 순위/) /* old→new: MLB→미국 프로야구 (owner 11-24 fictional league names) */;
      const first=await page.locator('.kbn-it').first().innerText(); assert.match(first,/점검 해외파/,'KBO alumni first');
      await tap(page,'[data-a="kwc"][data-v="lg"]'); txt=await page.locator('main').innerText(); assert.doesNotMatch(txt,/점검 해외파/);
      await layout(page,width,'world'); await shot(page,'world-news-'+width);
      assert.deepEqual(errors,[],'browser errors '+width);
      console.log('PASS KBO news UI '+width+'x'+height+': feed, category/team filters, links, overseas feed, layout');
      await context.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}

(async()=>{const bundle=build({root,write:false});await checkBrowser(bundle.html);})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
