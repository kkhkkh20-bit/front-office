/* 12-18 cafe: an extension talk whose 7-day window passed shows the reopen day on the disabled submit button,
   and the button works again on that day. Screenshots at 1366x768 and 390x844. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.SHOT_DIR||path.resolve(__dirname,'../dist');

function setup(){
  DEMO.on=false;
  withRng(121801,()=>{buildWorld({lite:true});claimTeam(6);});
  G.tut={done:true,step:99}; G.medSet=true; G.stops=[]; G.evs=[];
  G.day=G.cal.open+40;
  const p=domestic(G.user).filter(q=>!q.foreign&&!milServing(q)&&!q.ys&&!q.prospect&&!q.extNext).find(q=>{ q.faC=false; q.yrs=1; delete q.extNg; delete q.extCounter; return canExtend(q)&&!extWhy(q); });
  if(!p)throw Error('no extendable player');
  p.name='가나다라마바사아자차카타파하';
  p.extNg={rounds:1,d0:G.day-9,tid:G.user,log:[]}; /* the reported state: window passed, never folded */
  UI.title=false; A.go('home');
  return p.id;
}
const read=page=>page.evaluate(()=>{ const b=document.querySelector('#sheet [data-a="ngtSubmit"]'); const kp=document.querySelector('#sheet .ng-kp'); const res=document.querySelector('#sheet .ng-res');
  return {txt:b&&b.innerText.trim(),off:!!(b&&b.disabled),kp:kp&&kp.innerText.replace(/\s+/g,' '),res:res&&res.innerText.replace(/\s+/g,' '),
    back:dmd(G.day-9+CT_ROUND_DAYS+1+CT_COOL_DAYS),hov:document.documentElement.scrollWidth>innerWidth+1,pscroll:document.scrollingElement.scrollHeight>innerHeight+1}; });
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const [w,h] of [[1366,768],[390,844]]){
      const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:w<1100,isMobile:w<1100});
      const errors=[]; page.on('pageerror',e=>errors.push(e.message)); await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const pid=await page.evaluate(setup);
      await page.evaluate(id=>{ A.ngtOpen('ext:'+id); },pid); await page.waitForTimeout(300);
      const a=await read(page); console.log(w,'before settle',JSON.stringify(a));
      assert.ok(a.off&&a.txt.includes('협상 기한 지남')&&a.txt.includes(a.back+'부터 다시 제안'),'expired button without reopen day');
      await page.evaluate(id=>{ A.ngtClose(); A.extNgt(id); },pid); await page.waitForTimeout(300);
      const b=await read(page); console.log(w,'after open',JSON.stringify(b));
      assert.ok(b.off&&b.txt.includes(b.back+'부터 다시 제안')&&b.res&&b.res.startsWith('협상 기한 지남'),'settled screen lost the reopen day');
      assert.ok(!b.hov,'horizontal overflow'); if(w>=1100)assert.ok(!b.pscroll,'PC page scroll');
      await page.screenshot({path:path.join(OUT,`neg-expired-1218-${w}.png`)});
      await page.evaluate(id=>{ A.ngtClose(); const p=G.players[id]; G.day=p.extNg.fold; A.extNgt(id); },pid); await page.waitForTimeout(300);
      const c=await read(page); console.log(w,'reopen day',JSON.stringify(c)); assert.ok(!c.off&&!c.txt.includes('기한 지남'),'button still off on the reopen day');
      assert.deepEqual(errors,[]); await page.close();
    }
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e.stack); process.exitCode=1; });
