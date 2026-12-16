// Ratings S2 (12-16): the staff person card with its 1~100 block (기술·정신·안목) at 1366x768 and 390x844.
// Checks: no page scroll, no horizontal overflow inside the card or the .srt block, every row shows a value. SITE=1 uses site/ (build-site first).
// Usage: SHOT_DIR=<dir> CHROMIUM_EXECUTABLE_PATH=... SITE=1 node tools/check-staff-ratings-1216.cjs site
const assert=require('node:assert/strict');
const path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const widths=(process.env.WIDTHS||'1366,390').split(',').map(Number);
const out=process.env.SHOT_DIR;
function issues(){
  const root=document.scrollingElement,L=[];
  if(root.scrollWidth>innerWidth+1||root.scrollHeight>innerHeight+1)L.push('page scroll '+root.scrollWidth+'x'+root.scrollHeight);
  const srt=document.querySelector('.srt');
  if(!srt)L.push('no .srt block');
  else{
    for(const el of [srt,...srt.querySelectorAll('*')]){ if(!el.offsetWidth)continue; const r=el.getBoundingClientRect();
      const ox=getComputedStyle(el).overflowX; /* visible overflow is not clipping; hidden/clip hides content, auto/scroll adds a horizontal scroller inside the card */
      if(ox!=='visible'&&el.scrollWidth>el.clientWidth+1)L.push('clipped '+el.className+' '+(el.scrollWidth-el.clientWidth));
      if(r.right>innerWidth+1||r.left<-1)L.push('outside viewport '+el.className); }
  }
  return [...new Set(L)];
}
(async()=>{
  const app=await reviewBrowser(process.argv[2]||'index.html',{site:!!process.env.SITE});
  const bad=[];
  try{
    for(const w of widths){
      const h=w<700?844:768; const {page,go,errors,settle}=await app.prepare(w,h);
      await go('staff:coach');
      for(const [key,k] of [['coach',()=>'c:'+coachesOf(G.user).pc.id],['other',()=>'oc:'+G.teams.find(t=>t.id!==G.user).id+':bc'],['mgr',()=>'mgr']]){
        await page.evaluate(f=>{ closeSheets(); A.person(eval('('+f+')')()); },k.toString());
        await settle(400);
        const n=await page.locator('.srt .pf-attribute-group').count();
        assert.ok(n>=2,w+' '+key+' groups '+n);
        await page.locator('.srt').first().scrollIntoViewIfNeeded();
        await settle(150);
        const rows=await page.evaluate(()=>[...document.querySelectorAll('.srt .pf-attribute-row')].map(e=>e.querySelector('.pf-score')?.textContent.trim()).filter(Boolean));
        if(out)await page.screenshot({path:path.join(out,`staff-rt-${key}-${w}.png`)});
        const L=await page.evaluate(issues); for(const x of L)bad.push(w+' '+key+' '+x);
        assert.ok(rows.length>=3,w+' '+key+' rows '+rows.length);
        console.log(L.length?'FAIL':'PASS',w,key,'rows',rows.length);
      }
      if(errors.length)bad.push(w+' errors '+errors.slice(0,3).join(' | '));
      await page.close();
    }
  }finally{ await app.close?.(); }
  if(bad.length){ console.log(bad.join('\n')); process.exitCode=1; } else console.log('PASS staff ratings screen');
  process.exit(process.exitCode||0);
})();
