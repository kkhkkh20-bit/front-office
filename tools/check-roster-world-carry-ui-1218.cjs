/* 12-18 roster world carry (cafe 다다고): the 학교/해외 구단 editor pages show the 새 게임에서도 쓰기 help, and the
   내 로스터 import preview lists 바뀌는 해외 구단 / 바뀌는 학교 with dated same-title copies, at 1366x768 and 390px.
   Usage: build the site first (tools/build-site.cjs). SHOT=dir saves screenshots. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const frame=()=>({docW:document.documentElement.scrollWidth,vw:innerWidth,pageScroll:document.scrollingElement.scrollHeight>innerHeight+1});
async function run(page,url,width){
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://**/*',r=>r.abort());
  await openSiteGame(page,url);
  await page.evaluate(()=>{
    DEMO.on=false;
    withRng(121801,()=>{buildWorld({lite:true,year:2026});claimTeam(6);});
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];G.cfg={...G.cfg,hard:false,edrAck:true};
    const png='data:image/png;base64,iVBORw0KGgo=', n=AREA[0].hs[0];
    edrOvlName('NPB:0',{disp:'파도 하늘새'}); edrOvlLogo('NPB:0',{img:png,c1:'#aa0000'});
    edrSchName(n,'푸른솔고'); edrSchLogo(n,{img:png,c1:'#003366'});
    window.__book=rsPatchBook('2026 리그 개막 로스터',''); window.__images={};
    for(const [k,v] of Object.entries(rsBookImages(window.__book,exlImageFiles())))window.__images[exlImageRef(k.split('/').pop())]=v;
    withRng(121802,()=>{buildWorld({lite:true,year:2025});claimTeam(6);});
    G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];G.cfg={...G.cfg,hard:false,edrAck:true};
    UI.title=false;A.go('home');A.edrOpen('sch');
  });
  await page.waitForSelector('#sheet .edr-keep');
  const sch=await page.evaluate(()=>{ const k=document.querySelector('#sheet .edr-keep'), b=k.getBoundingClientRect(), tip=k.querySelector('.hi-i');
    return {tip:tip?tip.getAttribute('data-tip'):'',vis:b.width>0&&b.height>0,...(()=>{ const f={docW:document.documentElement.scrollWidth,vw:innerWidth}; return f; })()}; });
  console.log(width,'sch',JSON.stringify({...sch,tip:sch.tip.slice(0,60)}));
  assert.match(sch.tip,/내 로스터에 사본 저장/); assert.ok(sch.vis); assert.ok(sch.docW<=sch.vw,'horizontal overflow '+sch.docW);
  if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'rwc-sch-'+width+'.png')});
  await page.evaluate(()=>A.edrOpen('ovl'));
  await page.waitForSelector('#sheet .edr-keep');
  const ovl=await page.evaluate(()=>({tip:document.querySelector('#sheet .edr-keep .hi-i')?.getAttribute('data-tip')||'',docW:document.documentElement.scrollWidth,vw:innerWidth}));
  assert.match(ovl.tip,/로스터 모드/); assert.ok(ovl.docW<=ovl.vw,'horizontal overflow ovl');
  await page.evaluate(()=>{
    A.edrOpen('patch'); const S=UI.edr; S.hubTab='lib';
    const s=rslState(S), d0=new Date(2026,11,15,21,4).getTime(), d1=new Date(2026,11,18,9,30).getTime();
    s.files=[{id:'b',title:'2026 리그 개막 로스터',y:2026,added:d1},{id:'a',title:'2026 리그 개막 로스터',y:2026,added:d0},{id:'c',title:'다른 로스터',y:2025,added:d0}];
    s.id='b'; s.name='2026 리그 개막 로스터'; s.data={sheets:window.__book,images:window.__images};
    s.opt={...RS_LIVE_DEFAULTS,world:true,schools:true}; rslPreview(S); renderSheet();
  });
  await page.waitForSelector('#sheet .rsl-preview');
  const pv=await page.evaluate(()=>{
    const sums=[...document.querySelectorAll('#sheet .rsl-preview details summary')].map(e=>e.textContent.trim());
    const opts=[...document.querySelectorAll('#sheet [data-rsl-id] option, #sheet [data-rsl-id] [role=option]')].map(e=>e.textContent.trim());
    const box=[...document.querySelectorAll('#sheet [data-rsl-opt]')].map(e=>e.getAttribute('data-rsl-opt'));
    const btn=document.querySelector('#sheet [data-a=rslApply]');
    return {sums,opts,box,apply:!!btn&&!btn.disabled,docW:document.documentElement.scrollWidth,vw:innerWidth,pageScroll:document.scrollingElement.scrollHeight>innerHeight+1,
      errs:[...document.querySelectorAll('#sheet .rsl-preview .bad')].map(e=>e.textContent.trim())};
  });
  console.log(width,'preview',JSON.stringify(pv));
  assert.ok(pv.sums.includes('바뀌는 해외 구단 1곳'),'overseas list'); assert.ok(pv.sums.includes('바뀌는 학교 1곳'),'school list');
  assert.ok(pv.box.includes('schools'),'school option');
  assert.ok(pv.opts.some(t=>/2026\.12\.18 09:30 · 최신/.test(t))&&pv.opts.some(t=>/2026\.12\.15 21:04/.test(t)),'dated copies');
  assert.ok(pv.apply,'apply disabled '+pv.errs); assert.ok(pv.docW<=pv.vw,'horizontal overflow '+pv.docW);
  if(width>=1366)assert.ok(!pv.pageScroll,'PC page scroll');
  if(process.env.SHOT){
    await page.evaluate(()=>document.querySelector('#sheet .rsl-preview').scrollIntoView({block:'start'}));
    await page.screenshot({path:path.join(process.env.SHOT,'rwc-preview-'+width+'.png')});
  }
  await page.evaluate(()=>A.rslApply&&A.rslApply());
  const after=await page.evaluate(()=>({ovl:ovlNm('NPB',0),sch:schNm(AREA[0].hs[0])}));
  console.log(width,'applied',JSON.stringify(after));
  assert.equal(after.ovl,'파도 하늘새'); assert.equal(after.sch,'푸른솔고');
  assert.deepEqual(errors,[]);
}
(async()=>{
  const server=await startSiteServer(path.resolve(__dirname,'../site'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const page=await browser.newPage({viewport:{width,height:width===390?844:768},isMobile:width<1100,hasTouch:width<1100});
      try{await run(page,server.url,width);}finally{await page.close();}
    }
    console.log('PASS roster world carry UI');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
