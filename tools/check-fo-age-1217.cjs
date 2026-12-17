// 12-17 front office age chip: member candidate list at PC and phone widths (frame issues + screenshots).
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const out=process.env.SHOT_DIR;
async function run(app,width,height){
  const {page,go,errors,settle}=await app.prepare(width,height);
  try{
    await go('staff:coach');
    await page.evaluate(()=>{
      G.day=dnum(G.year,11,1);frtInit();
      const d='mkt',L=frtCands(G.user,d,'h',true).sort((a,b)=>a.c.age-b.c.age);
      const e=frtHire(d,'h',L[0].c.id,2);if(e)throw Error(e);
      G.frt.mkt[0].age=frtSeat(G.user,d,'h').age+21; G.frt.mkt[0].name='남궁황보영태';
      UI.foSel='mkt:s';render();
    });
    await page.locator('nav.subtabs button:is([data-v="staff:front"],[data-v^="staff|front|"]):visible').first().click();
    await settle(200);
    await page.evaluate(()=>{UI.foSel='mkt:s';render();});await settle(150);
    const n=await page.locator('.fdp-age').count();
    assert(n>=1,'age chip shown');
    const iss=await page.evaluate(()=>{const r=document.scrollingElement,I=[];if(r.scrollWidth>innerWidth+1)I.push('h overflow');if(innerWidth>=1100&&r.scrollHeight>innerHeight+1)I.push('page scroll');
      for(const el of document.querySelectorAll('.fdp-candidate,.fdp-age'))if(el.offsetWidth&&el.scrollWidth>el.clientWidth+1)I.push('clipped '+el.className);
      const a=document.querySelector('.fdp-age').getBoundingClientRect();if(a.right>innerWidth)I.push('chip outside');return I;});
    await page.locator('.fdp-age').first().scrollIntoViewIfNeeded();
    if(out)await page.screenshot({path:path.join(out,`fo-age-${width}.png`)});
    assert.deepEqual(errors,[]);assert.deepEqual(iss,[]);
    console.log('PASS',width,'chips',n);
  }catch(err){console.log('FAIL',width,String(err.stack||err).slice(0,500),errors.slice(0,5));process.exitCode=1;}
  finally{await page.close();}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const app=await reviewBrowser(process.argv[2]||'index.html',{site:!!process.env.SITE});
  try{await run(app,1366,768);await run(app,390,844);}finally{await app.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
