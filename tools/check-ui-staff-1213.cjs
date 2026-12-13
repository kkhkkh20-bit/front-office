// Browser-only game data. Do not load another save, use a real account or send a request outside localhost.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const widths=(process.env.WIDTHS||'1366,390,320,844,1100').split(',').map(Number);
const out=process.env.SHOT_DIR;
function frameIssues(){
  const root=document.scrollingElement,issues=[];
  if(root.scrollWidth>innerWidth+1||root.scrollHeight>innerHeight+1)issues.push('page scroll');
  const targets='.fdp, .fdp .ui-bar, .fdp-seat, .fdp-options, .fdp-summary, .fdp-current, .fdp-table-head, .fdp-candidate, .fdp-skill, .fdp button, .an-bar,.an-board .ui-tools,.an-board .an-jump,.anlb-b,.anlb-cmp,.anlb-b .sf-r';
  for(const el of document.querySelectorAll(targets)){
    if(!el.offsetWidth)continue;
    if(el.scrollWidth>el.clientWidth+1)issues.push(el.className+' horizontally clipped by '+(el.scrollWidth-el.clientWidth));
    if(el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+2)issues.push(el.textContent.trim()+' too short');
    if(el.matches('.fdp-skill')&&innerWidth>=360&&el.querySelector('.ui-delta')){
      const grade=el.querySelector('.rc').getBoundingClientRect(),delta=el.querySelector('.ui-delta').getBoundingClientRect();
      if(Math.abs((grade.top+grade.bottom-delta.top-delta.bottom)/2)>3||grade.right>delta.left+0.5)issues.push('score and difference misaligned');
    }
    if(el.matches('.fdp-candidate,.fdp-seat,.fdp-current,.fdp-summary,.ui-bar,.an-jump')){
      const children=Array.from(el.children).filter(c=>c.offsetWidth);
      children.forEach((c,i)=>{
        const a=c.getBoundingClientRect();
        if(a.left<-1||a.right>innerWidth+1)issues.push('outside '+c.className);
        for(const sib of children.slice(i+1)){
          const b=sib.getBoundingClientRect();
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
            issues.push('overlap '+c.className+'/'+sib.className);
        }
      });
    }
  }
  return [...new Set(issues)];
}
async function exercise(app,width){
  const phone=width<1100,narrow=width<970;
  const height=({320:667,360:780,390:844,568:320,844:390,1100:680,1366:768,1600:900})[width]||768;
  const {page,go,errors,settle}=await app.prepare(width,height);
  page.setDefaultTimeout(6500);
  const issues=[];
  const take=async key=>{
    await settle(110);
    if(out)await page.screenshot({path:path.join(out,`staff-${key}-${width}.png`)});
    for(const x of await page.evaluate(frameIssues))issues.push(key+' '+x);
  };
  const act=async (sel,idx=0)=>{
    const item=page.locator(sel).nth(idx);
    await item.scrollIntoViewIfNeeded();
    if(phone)await item.tap();else await item.click();
    await settle(115);
  };
  const seat=(d,r)=>page.evaluate(([d,r])=>frtSeat(G.user,d,r),[d,r]);
  const heading=d=>`.fdp-seat[data-v="${d}:h"]`;
  const post=d=>`.fdp-seat[data-v="${d}:s"]`;
  try{
    await go('staff:coach');
    await act('nav.subtabs button:is([data-v="staff:front"],[data-v^="staff|front|"]):visible');
    assert.equal(await page.locator('.fdp-intro>div').count(),5,'department preview');
    await take('opening');
    await page.evaluate(()=>{
      G.day=dnum(G.year,11,1);frtInit();UI.foSel=null;
      // Prepare a populated office, including a vacancy and one staffed team.
      for(const d of ['ops','dev','mkt','intl']){
        for(const r of d==='dev'?['h','s']:['h']){
          const L=frtCands(G.user,d,r,true).sort((a,b)=>b.ab-a.ab);
          const e=frtHire(d,r,L[0].c.id,2);if(e)throw Error(e);
        }
      }
      render();
    });
    await take('office');
    assert.equal(await page.locator('.fdp-seat').count(),10);
    assert(await page.locator(post('pr')).isDisabled(),'members need a head');
    const auto=()=>page.evaluate(()=>autoOn('fvac'));
    const init=await auto();
    // The shell rejects a replacement button at the same coordinates for 400ms after a redraw.
    await act('[data-a=foAuto]');assert.equal(await auto(),!init,'change automatic staffing');
    await page.waitForTimeout(425);
    await act('[data-a=foAuto]');assert.equal(await auto(),init,'restore automatic staffing');
    await act(heading('pr'));
    await act('[data-a=foOrder][data-v=cost]');
    const wages=await page.evaluate(()=>Array.from(document.querySelectorAll('[data-a=frtHire]'),n=>frtCands(G.user,'pr','h',true).find(x=>x.c.id===n.dataset.v).sal));
    assert(wages.length>=5&&wages.every((v,i)=>!i||wages[i-1]<=v),'salary order');
    await act('[data-a=foOrder][data-v=ability]');
    await act('[data-a=foYrs][data-v="3"]');
    await take('vacancy');
    const mark=page.locator('.fdp-current .fdp-empty svg');
    assert(await mark.isVisible(),'vacancy missing department icon');
    assert(await mark.evaluate(el=>{
      const r=el.getBoundingClientRect(),style=getComputedStyle(el);
      return r.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)>=12;
    }),'department icon lost to padding');
    const list=page.locator('.fdp-options'),box=await list.boundingBox();
    assert(box&&box.height>=50,'unreachable list');
    if(phone){
      const cdp=await page.context().newCDPSession(page);
      const swipe=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:f==null?[]:[{x:box.x+box.width*.45,y:box.y+box.height*f,id:1}]});
      await swipe('touchStart',.88);
      for(let i=1;i<=8;i++){await swipe('touchMove',.88-i*.09);await page.waitForTimeout(16);}
      await swipe('touchEnd');await page.waitForTimeout(420);
    }else{
      await page.mouse.move(box.x+box.width*.5,box.y+box.height*.7);
      await page.mouse.wheel(0,500);await page.waitForTimeout(250);
    }
    const moved=await list.evaluate(n=>n.scrollHeight<=n.clientHeight+1||n.scrollTop>0);
    assert(moved,'first swipe did not move candidates');
    await act('[data-a=frtHire]',-1);await take('offer');
    assert.match(await page.locator('#cfm').innerText(),/3년/);
    assert.equal(await seat('pr','h'),null);
    await act('#cfm [data-a=cfmNo]');assert.equal(await seat('pr','h'),null);
    const id=await page.locator('[data-a=frtHire]').first().getAttribute('data-v');
    await act('[data-a=frtHire]');await act('#cfm [data-a=cfmOk]');
    const hire=await seat('pr','h');
    assert.equal(hire?.id,id);assert.equal(hire.yrs,3);
    await act(heading('pr'));await take('replacement');
    assert.equal(await page.locator('.fdp-current [data-a=foFireAsk]').count(),1);
    assert(await page.locator('.fdp-skill').first().evaluate(n=>/[+\-−]/.test(n.textContent)||n.querySelector('.delta')||n.children.length>1),'compare possible replacement');
    await act('[data-a=frtHire]');assert.match(await page.locator('#cfm').innerText(),/정산금/);
    await act('#cfm [data-a=cfmNo]');assert.equal((await seat('pr','h')).id,id);
    if(narrow)await act('[data-a=foBack]');
    await act(post('pr'));await act('[data-a=foYrs][data-v="1"]');
    await act('[data-a=frtHire]');await act('#cfm [data-a=cfmOk]');
    const member=await seat('pr','s');assert.equal(member.yrs,1);
    await act(heading('pr'));await act('[data-a=foFireAsk]');
    assert((await page.locator('#cfm').innerText()).includes(member.name));
    await act('#cfm [data-a=cfmNo]');assert.equal((await seat('pr','h')).id,id);
    await act('[data-a=foFireAsk]');await act('#cfm [data-a=cfmOk]');
    assert.equal((await seat('pr','h')).id,member.id);assert.equal(await seat('pr','s'),null);
    await act('.fdp-links [data-v="staff:anl"]');
    assert(await page.locator('.an-board').isVisible());
    await go('staff:anl9');await take('board');
    const people=page.locator('.an-person');
    const first=await people.first().getAttribute('data-ana');
    const role=()=>page.evaluate(id=>anaList().find(a=>a.id===id)?.role,first);
    if(phone){
      assert.equal(await page.locator('.ws-filter-controls .an-jump').count(),0,'analyst navigation in filter menu');
      await act('[data-a=anlJump][data-v=vid]');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.anrole),'vid');
      await act('.an-person[data-ana="'+first+'"] .an-roles [data-v=trk]');
    }else{
      await people.first().locator('.an-id').dragTo(page.locator('[data-anrole=trk] .an-heading'),{sourcePosition:{x:3,y:6}});
      await settle();
    }
    assert.equal(await role(),'trk','assigned to tracking');
    await take('moved');
    await act('.an-person[data-ana="'+first+'"] .an-roles [data-v=opp]');
    assert.equal(await role(),'opp');
    await act('[data-a=anlReport]');await take('report');
    assert.equal(await page.locator('.anlb-cmp .sf-r').count(),4);
    await act('[data-a=anlReport]');assert.equal(await people.count(),9);
    assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
    console.log('PASS',width,'office, real scroll, cancellation, signed terms, promotion, assignment and reports');
  }catch(err){
    console.log('FAIL',width,String(err.stack||err).slice(0,570),errors.slice(0,5),issues.slice(0,12));
    if(out)await page.screenshot({path:path.join(out,`staff-failed-${width}.png`)});
    process.exitCode=1;
  }finally{await page.close();}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const app=await reviewBrowser(process.argv[2]||'index.html',{site:!!process.env.SITE});
  try{for(const w of widths)await exercise(app,w);}
  finally{await app.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
