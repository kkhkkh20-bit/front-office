'use strict';
// Run after build.sh, or pass the path of a built site as the first argument.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');

function checkRows(){
  const rows=[...document.querySelectorAll('.flr.fur')];
  const rect=e=>e.getBoundingClientRect();
  // Touch links extend hit areas beyond their line boxes. Measure rendered
  // content, excluding the invisible padding of those pseudo-elements.
  const clipped=e=>{
    const r=document.createRange();r.selectNodeContents(e);
    const ink=r.getBoundingClientRect(),b=rect(e);
    return ink.left<b.left-1||ink.right>b.right+1||ink.top<b.top-2||ink.bottom>b.bottom+2;
  };
  const bad=[];
  for(const row of rows){
    const player=row.querySelector('.pm'),name=player.querySelector('b');
    const rating=player.querySelector('.pm-o'),info=row.querySelector(':scope>.small');
    const p=G.players[player.dataset.v],box=rect(row),a=rect(player),b=rect(info);
    if(!name.textContent.startsWith(p.name)||!rect(name).width||clipped(name)||
       rect(name).right>rect(rating).left+1||rect(rating).right>a.right+1||
       b.right>box.right+1||clipped(info)||(a.right>b.left+1&&a.bottom>b.top+1)||
       (UI.fuF==='P'&&!p.isP)||(UI.fuF==='H'&&p.isP))bad.push(p.name);
  }
  return {count:rows.length,bad};
}

(async()=>{
  const site=process.argv[2],dir=process.env.SHOT_DIR;
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const browser=await reviewBrowser(path.resolve(site||'index.html'),{site:!!site});
  try{
    const {page,errors,settle}=await browser.prepare(390,844);
    page.setDefaultTimeout(8000);
    await page.evaluate(()=>{G.day=KD(10,14);UI.fuF='P';A.go('transfer:fa');render();});
    const rows=async()=>{
      const {bad,count}=await page.evaluate(checkRows);
      assert.ok(count>0,'expected upcoming free agents');
      assert.deepEqual(bad,[],`overlap, truncation or wrong filter at ${page.viewportSize().width}px`);
      return count;
    };
    const open=async target=>{
      const id=await target.getAttribute('data-v');
      await target.locator('b').first().tap();await settle(420);
      assert.equal(await page.evaluate(()=>String(UI.sheet)),id,'name opens that player');
      await page.evaluate(()=>{closeSheets();render();});await settle(350);
    };
    const frame=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      document.documentElement.scrollHeight<=innerHeight);
    for(const [width,height] of [[768,1024],[684,912],[820,1094],[1024,1366],[621,938],[390,844],[320,568],[1366,768]]){
      await page.setViewportSize({width,height});await settle(300);
      await page.evaluate(()=>{UI.fuF='P';UI.fuAll=false;render();});await settle(330);
      assert.ok(await frame(),`page overflow at ${width}`);
      if(dir)await page.screenshot({path:path.join(dir,`fa-${width}.png`),animations:'disabled'});
      if(width===1366){
        const stats=page.locator('.tf-up .tf-t tbody td:nth-child(7)');
        assert.ok(await stats.count());
        assert.deepEqual(await stats.evaluateAll(cells=>cells.filter(c=>{
          const line=parseFloat(getComputedStyle(c).lineHeight);
          const text=document.createRange();text.selectNodeContents(c);
          return text.getBoundingClientRect().height>line*3+2||c.scrollWidth>c.clientWidth+1;
        }).map(c=>c.innerText)),[],'desktop season records stay readable');
        await open(page.locator('.tf-up .pm-n').first());
      }else{
        const n=await rows();
        const buttons=page.locator('.flr.fur .pm');
        if(width===768||width===390){
          await open(buttons.first());
          await page.locator('[data-a=fuAll]').tap();await settle(380);
          assert.ok(await rows()>n,'expanded list');
          await open(buttons.last());
          const filter=page.locator('.fu-fbar select[data-list-action=fuF]:visible').first();
          await filter.selectOption('H');await settle(350);
          assert.equal(await page.evaluate(()=>UI.fuF),'H');
          await rows();await open(buttons.first());
        }
        if(width===768||width===320){
          const id=await buttons.first().getAttribute('data-v');
          const old=await page.evaluate(id=>{
            const p=G.players[id],old=p.name;
            p.name='알렉산더 로드리게스 마르티네스';render();return old;
          },id);
          await settle();await rows();
          await page.evaluate(({id,old})=>{G.players[id].name=old;render();},{id,old});
        }
      }
      console.log('PASS upcoming FA',width,height);
    }
    await page.evaluate(()=>{A.go('transfer:free');render();});await settle();
    assert.ok(await frame());
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
