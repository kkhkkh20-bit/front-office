// Browser check for the cafe UI batch 12-16 (offline, disposable context, never opens a save):
//  1) sidebar 리그 / 고교·대학 and the phone bottom 리그 always open the first tab; in-page tabs and back keep their place
//  2) 고교·대학 요약 in January with a wallpaper and a custom league name: no empty half-screen panel
//  3) 1:1 compare of a batter with an 이도류 shows batting rows
// node tools/ui-cafe-1216.cjs index.html F:/dev/shots-1216   (set CHROMIUM_EXECUTABLE_PATH)
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,out]=process.argv.slice(2);
if(!file||!out)throw Error('Usage: node tools/ui-cafe-1216.cjs index.html shot-directory');
let fails=0;
const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++; };
async function run(browser,url,width,height){
  const phone=width<700;
  const page=await browser.newPage({viewport:{width,height},locale:'ko-KR',hasTouch:phone,isMobile:phone,deviceScaleFactor:1});
  page.setDefaultTimeout(180000);
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('fronttime-ui-background',JSON.stringify({mode:'park',light:55,blur:8})));
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort());
  await page.goto(url);
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const st=await page.evaluate(()=>{ DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1216); localStorage.setItem('fo_snd','0'); newGame(6);
    G.tut={done:true,step:99}; G.medSet=true; UI.title=false; UI.trimHidden=true; if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
    G.patchLeagueName='리그'; /* the owner's capture: a league name from the editor / roster set */
    render(); return {d:dobj(G.day),bg:document.documentElement.dataset.foBg}; });
  ok(st.d.m===1&&st.bg==='park',width+' January with wallpaper '+JSON.stringify(st));
  const settle=()=>page.waitForTimeout(400);
  const click=async sel=>{ const el=page.locator(sel).first(); if(phone)await el.tap(); else await el.click(); await settle(); };
  const shot=n=>page.screenshot({path:path.join(out,'uic-'+n+'-'+width+'.png')});
  const edge=()=>page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight}));
  // 1) league: leave it on another sub tab and inner tab, then enter from the side bar / bottom bar
  await page.evaluate(()=>{ A.go('league:stand'); UI.it.stand='h2h'; A.go('league:rec'); });
  await settle();
  const sideL=phone?'nav.bnav button[data-a=tab][data-v=league]':'.fms-g button[data-first][data-v^=league]:not([data-v="league:am"])';
  await click(sideL);
  let s=await page.evaluate(()=>({t:UI.tab,l:UI.lseg,st:(UI.it||{}).stand||null,on:document.querySelector('[data-a=itab][data-v^="stand:"].on')?.dataset.v||null}));
  ok(s.t==='league'&&s.l==='stand'&&s.st==null&&(s.on==null||s.on==='stand:tbl'),width+' 리그 entry opens 순위 first tab '+JSON.stringify(s));
  if(!phone){ const e=await edge(); ok(e.y<=0,width+' league no page scroll '+JSON.stringify(e)); }
  else { const e=await edge(); ok(e.x<=0,width+' league no horizontal overflow '+JSON.stringify(e)); }
  { const id=await page.evaluate(()=>{ const e=document.querySelector('#app main .lg-id'); return e&&{h:Math.round(e.getBoundingClientRect().height),inPanel:!!e.closest('.ws-panels')}; });
    ok(id&&!id.inPanel&&id.h<=48,width+' league name is a slim header line, not a panel '+JSON.stringify(id)); }
  await shot('league');
  // in-page tab change still works and back returns to it
  await page.evaluate(()=>A.lseg('rec')); await settle();
  ok(await page.evaluate(()=>UI.lseg==='rec'),width+' in-page tab move kept');
  if(!phone){
    await click(sideL);
    await page.evaluate(()=>fmHistoryBack()); await settle();
    ok(await page.evaluate(()=>UI.tab==='league'&&UI.lseg==='rec'),width+' back returns to the previous league tab');
    // 2) 고교·대학: leave it on 주말리그 inside a school page, then enter from the side bar
    await page.evaluate(()=>{ A.go('league:am'); UI.it.amhub='lg'; render(); }); await settle();
    await click('.fms-g button[data-first][data-v="league:am"]');
  }else{
    await page.evaluate(()=>{ UI.it.amhub='lg'; A.go('league:am'); }); await settle();
    // phones reach 고교·대학 through the league sub tabs; check the action with the entry flag
    await page.evaluate(()=>{ const b=document.createElement('button'); b.dataset.first='1'; A.go('league:am',b); }); await settle();
  }
  s=await page.evaluate(()=>({t:UI.tab,l:UI.lseg,h:(UI.it||{}).amhub,p:UI.amP??null,sc:UI.amSch??null}));
  ok(s.t==='league'&&s.l==='am'&&s.h==='sum'&&s.p==null&&!s.sc,width+' 고교·대학 entry opens 요약 '+JSON.stringify(s));
  const am=await page.evaluate(()=>{ const P=[...document.querySelectorAll('#app main .ws-panels > *')].map(e=>({c:e.className,w:Math.round(e.getBoundingClientRect().width),t:(e.textContent||'').trim().slice(0,20)}));
    const id=document.querySelector('#app main .lg-id'); const r=id&&id.getBoundingClientRect(); return {P,id:id?{w:Math.round(r.width),h:Math.round(r.height),inPanel:!!id.closest('.ws-panels')}:null}; });
  ok(!am.id,width+' no pro league name line on 고교·대학 '+JSON.stringify(am.id));
  ok(!am.P.some(x=>/lg-id/.test(x.c))&&!am.P.some(x=>x.t===''),width+' no empty panel '+JSON.stringify(am.P));
  if(!phone){ const e=await edge(); ok(e.y<=0,width+' am no page scroll '+JSON.stringify(e)); }
  else { const e=await edge(); ok(e.x<=0,width+' am no horizontal overflow '+JSON.stringify(e)); }
  await shot('am');
  // 3) batter (1B) vs 이도류 on the 1:1 compare
  const cmp=await page.evaluate(()=>{ const mine=playersOf(G.user).filter(q=>!q.foreign&&!q.tw), bat=mine.find(q=>!q.isP&&q.pos==='1B')||mine.find(q=>!q.isP), p=mine.filter(q=>q.isP&&q.role==='SP')[0]||mine.find(q=>q.isP);
    p.tw={m:'two',r:{con:68,pow:70,eye:62,spd:55,def:48,vit:55},pot:72,potB:66,pos:'RF',y0:G.year,hist:[],ch:{y:G.year,d:G.day,c:'two',by:'gm'}}; twReg(p);
    UI.pcmp=[bat.id,p.id]; A.pcmpOpen(); return {bat:bat.name,two:p.name}; });
  await settle();
  const c=await page.evaluate(()=>{ const sh=document.querySelector('.pc2-sheet'); const t=sh?sh.textContent:''; return {heads:[...(sh?sh.querySelectorAll('h3'):[])].map(h=>h.textContent),con:t.includes('컨택'),pow:t.includes('파워'),stf:t.includes('구위'),verdict:sh?.querySelector('.pc2-verdict')?.textContent||''}; });
  ok(c.con&&c.pow&&!c.stf&&c.heads.some(h=>h.includes('타격')),width+' batter vs 이도류 compares batting '+JSON.stringify(c));
  const vs=c.verdict.match(/\d+/g)||[]; ok(vs.length===3&&vs.reduce((a,b)=>a+ +b,0)>4,width+' verdict counts the batting rows '+c.verdict);
  if(phone){ const e=await page.evaluate(()=>{ const s=document.querySelector('.pc2-sheet'); return s?s.scrollWidth-s.clientWidth:-1; }); ok(e<=0,width+' compare sheet no horizontal overflow '+e); }
  await shot('cmp');
  ok(!errors.length,width+' no page errors '+errors.join(' | '));
  await page.close();
}
async function main(){
  fs.mkdirSync(out,{recursive:true});
  const server=await startHtmlServer(file);
  const exe=process.env.CHROMIUM_EXECUTABLE_PATH;
  const browser=await chromium.launch(exe?{executablePath:exe}:{});
  try{ for(const [w,h] of [[1366,768],[390,844]])await run(browser,server.url,w,h); }
  finally{ await browser.close(); await server.close(); }
  console.log(fails?`FAIL ${fails}`:'PASS all');
  if(fails)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
