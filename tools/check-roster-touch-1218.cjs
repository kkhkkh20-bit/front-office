// Owner 12-18: phone roster swipes felt wrong. A sideways swipe that started on a
// position label, star rating, traits cell or (능력치 view) a player name did not move
// the table: those clipped boxes had overscroll-behavior-x:none (#app * rule), which
// ends the scroll chain before the table scroller. Real touch input through CDP.
// Usage: node tools/check-roster-touch-1218.cjs [index.html]
const assert=require('node:assert/strict');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const OWN='#app .roster-list > :is(.tw,.ws-scroll):has(table.rt-slot)';
const PUB='#app [data-public-roster] :is(.tw,.ws-scroll):has(> table.rt,> .tw > table.rt)';
// Clipped boxes inside cells that a finger lands on. Each must pass the swipe on.
const TARGETS=['.rtc-name .pn','.rt-pos','.pst','.ptier','td.rtc-ct','.rtc-st .chip','td.rtc-cur','td.rtc-fat'];

async function swipe(page,cdp,a,b,steps=10){
  const at=u=>[{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,id:1}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at(0)});
  for(let i=1;i<=steps;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at(i/steps)});await page.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(420);
  const open=await page.evaluate(()=>UI.sheet!=null||!!document.querySelector('#sheet .pf-board'));
  assert.ok(!open,'a drag must not open a player '+JSON.stringify([a,b]));
}
// Scroll positions of the table scroller and of everything around it.
function state(sel){
  const s=document.querySelector(sel), r=s.getBoundingClientRect(), outer=[];
  for(let n=s.parentElement;n;n=n.parentElement)outer.push(n.scrollLeft,n.scrollTop);
  const th=s.querySelector('thead th:nth-child(3)'), name=s.querySelector('tbody tr td.rtc-name');
  const st=getComputedStyle(s);
  return {x:s.scrollLeft,y:s.scrollTop,mx:s.scrollWidth-s.clientWidth,my:s.scrollHeight-s.clientHeight,
    outer:outer.join(','),head:th?Math.round(th.getBoundingClientRect().top-r.top):0,
    name:name?Math.round(name.getBoundingClientRect().left-r.left):0,ob:st.overscrollBehaviorX+'/'+st.overscrollBehaviorY,
    page:[document.scrollingElement.scrollWidth-innerWidth,scrollX,scrollY],pan:s.dataset.rosterPan||''};
}
// A start point on the target, inside the scroller, below the sticky header and with room to swipe.
function pick([sel,target]){
  const s=document.querySelector(sel), r=s.getBoundingClientRect(), head=s.querySelector('thead')?.getBoundingClientRect().bottom||r.top;
  for(const e of s.querySelectorAll('tbody '+target)){
    const b=e.getBoundingClientRect(), x=Math.round(b.left+b.width/2), y=Math.round(b.top+b.height/2);
    if(!b.width||y<head+4||y>r.bottom-30||x<r.left+70||x>r.right-6)continue;
    const hit=document.elementFromPoint(x,y);
    if(hit&&(hit===e||e.contains(hit)))return {x,y,left:r.left,top:r.top,bottom:r.bottom};
  }
  return null;
}

async function checkTable(page,cdp,sel,label){
  const reset=async(x=0,y=0)=>{
    await page.waitForFunction(s=>!document.querySelector(s).dataset.rosterPan,sel,{timeout:4000});
    await page.locator(sel).evaluate((e,[x,y])=>e.scrollTo(x,y),[x,y]);await page.waitForTimeout(80);
  };
  const read=()=>page.evaluate(state,sel);
  const pickAny=async()=>{ for(const t of ['.rt-pos','td.rtc-cur','td.rtc-fut','td.rtc-st']){ const p=await page.evaluate(pick,[sel,t]); if(p)return p; } throw Error(label+' no row to swipe'); };
  await reset();
  // Nothing (a sheet, a late render) may cover the table before the first swipe.
  await page.waitForFunction(sel=>{const s=document.querySelector(sel),r=s&&s.getBoundingClientRect();const e=r&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(e&&s.contains(e)&&!UI.sheet);},sel,{timeout:8000});
  const s0=await read();
  assert.ok(s0.mx>40,label+' table pans sideways '+JSON.stringify(s0));
  assert.equal(s0.ob,'none/none',label+' table scroller stops overscroll on both axes');
  assert.ok(s0.page[0]<=1,label+' page has no horizontal overflow '+JSON.stringify(s0));
  let tried=0;
  for(const t of TARGETS){
    await reset(0,Math.min(40,s0.my));
    const p=await page.evaluate(pick,[sel,t]);
    if(!p)continue;
    tried++;
    const dx=-Math.min(110,p.x-p.left-8);
    const before=await read();
    await swipe(page,cdp,[p.x,p.y],[p.x+dx,p.y]);
    const after=await read();
    const why=label+' sideways swipe on '+t+' '+JSON.stringify({p,before,after});
    assert.ok(after.x-before.x>=Math.abs(dx)/2,why);
    assert.equal(after.y,before.y,why);
    assert.equal(after.outer,before.outer,why);
    assert.equal(after.head,0,why);
    assert.equal(after.name,before.name,why);
  }
  assert.ok(tried>=3,label+' found cell targets '+tried+' '+await page.evaluate(()=>{const e=document.elementFromPoint(150,400);return (e&&e.outerHTML.slice(0,120))+' sheet='+UI.sheet;}));
  // Vertical and near-diagonal swipes move only the chosen axis; the header and the name column stay put.
  if(s0.my>60){
    await reset(60,0);
    const p=await pickAny();
    const before=await read();
    await swipe(page,cdp,[p.x,p.y],[p.x-25,p.y-130]);
    const after=await read();
    const why=label+' upward swipe '+JSON.stringify({before,after});
    assert.ok(after.y>before.y+40&&after.x===before.x&&after.outer===before.outer&&after.head===0&&after.name===before.name,why);
    const q=await pickAny();
    await reset(0,after.y);
    const b2=await read();
    await swipe(page,cdp,[q.x,q.y],[q.x-Math.min(110,q.x-q.left-8),q.y+28]);
    const a2=await read();
    assert.ok(a2.x>b2.x+30&&a2.y===b2.y&&a2.outer===b2.outer,label+' near-level swipe stays sideways '+JSON.stringify({b2,a2}));
    // Pulling past the bottom drags nothing outside the table.
    await reset(0,s0.my);
    const b3=await read();
    await swipe(page,cdp,[q.x,q.bottom-60],[q.x,q.top+120]);
    const a3=await read();
    assert.ok(a3.outer===b3.outer&&a3.page.join()===b3.page.join(),label+' bottom overscroll stays inside '+JSON.stringify({b3,a3}));
  }
  console.log('PASS',label,'swipes from',tried,'cell kinds; range',s0.mx,'x',s0.my);
}

async function run(){
  const app=await reviewBrowser(process.argv[2]||'index.html');
  try{
    {
      const {page,go,settle,errors}=await app.prepare(390,844);
      const cdp=await page.context().newCDPSession(page);
      for(const route of ['roster:all','roster:pit']){
        await go(route);
        for(const v of ['table','classic','rate']){
          await page.evaluate(v=>A.rviewMode(v),v);await settle(260);
          await checkTable(page,cdp,OWN,'390 '+route+' '+v);
        }
      }
      // Another club's roster uses the same table.
      await page.evaluate(()=>{closeSheets();A.lteamRos('1');A.itab('roster:list');});
      await page.locator('#app [data-public-roster="1"] .rt tbody tr').first().waitFor();await settle(260);
      await checkTable(page,cdp,PUB,'390 other club');
      // 12-19: the club page (구단 자료 › 선수단) folds its club card and tab rows while the table is pushed up; the same swipes must hold there.
      await page.evaluate(()=>{closeSheets();UI.rosterTeam=null;UI.publicRosters={1:{scope:'all'}};A.teamInspect('1');A.teamInspectTab('roster');});
      await page.locator('#app .club-profile [data-public-roster="1"] .rt tbody tr').first().waitFor();await settle(260);
      await checkTable(page,cdp,PUB,'390 club page');
      assert.ok(await page.evaluate(()=>document.querySelector('#app main.content').classList.contains('cp-fold')===document.querySelector('.club-page-mini').checkVisibility()),'fold line state');
      await page.evaluate(()=>{UI.publicRosters={};});
      await page.evaluate(()=>{A.itab('roster:list');UI.rosterTeam=null;});
      assert.deepEqual(errors,[]);await page.close();
    }
    {
      // PC: the wheel scrolls the table, never the page.
      const {page,go,settle,errors}=await app.prepare(1366,768);
      await go('roster:all');
      for(const v of ['table','classic']){
        await page.evaluate(v=>A.rviewMode(v),v);await settle(260);
        const sel=OWN;
        await page.locator(sel).evaluate(e=>e.scrollTo(0,0));
        const b=await page.locator(sel).boundingBox();
        await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
        const s0=await page.evaluate(state,sel);
        await page.mouse.wheel(0,300);await page.waitForTimeout(400);
        const s1=await page.evaluate(state,sel);
        assert.ok(s1.y>s0.y&&s1.page[0]<=1&&s1.page[1]===0&&s1.page[2]===0,'1366 '+v+' wheel '+JSON.stringify({s0,s1}));
        assert.equal(s1.outer,s0.outer,'1366 '+v+' wheel leaves outer boxes');
        if(s0.mx>1){await page.mouse.wheel(200,0);await page.waitForTimeout(300);const s2=await page.evaluate(state,sel);assert.ok(s2.x>s1.x&&s2.outer===s0.outer,'1366 '+v+' sideways wheel '+JSON.stringify(s2));}
        console.log('PASS 1366',v,'wheel');
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await app.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
