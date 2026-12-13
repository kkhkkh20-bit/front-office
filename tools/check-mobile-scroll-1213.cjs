// Regression for reports 915 / 916. Real swipes, including the first one.
// A script setting scrollTop on an overflow:hidden parent can hide a broken UI.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const roster='.roster-list>.ws-scroll',book='.trait-book-body';

async function swipe(page,cdp,selector,dir='down'){
  const r=await page.locator(selector).boundingBox();
  const x=r.x+r.width*.59,top=Math.max(0,r.y),bottom=Math.min(r.y+r.height,page.viewportSize().height);
  const y0=bottom-(bottom-top)*.11, y1=top+Math.min(46,(bottom-top)*.24);
  const a=dir==='across'?[r.x+.88*r.width,(y0+y1)/2]:[x,y0];
  const b=dir==='across'?[r.x+.15*r.width,(y0+y1)/2]:[x,y1];
  if(dir==='up'){a[1]=y1;b[1]=y0;}
  const move=(type,u)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:u==null?[]:[{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,id:1}]});
  await move('touchStart',0);
  for(let i=1;i<=8;i++){await move('touchMove',i/8);await page.waitForTimeout(15);}
  await move('touchEnd');
  await page.waitForTimeout(410);
}
async function read(page,selector){
  return page.locator(selector).evaluate(e=>{
    const r=e.getBoundingClientRect(),row=e.querySelector('.rt-slot tbody tr.click:last-child')||[...e.querySelectorAll('.rt-slot tbody tr.click,.trait-book-card')].at(-1);
    const rr=row.getBoundingClientRect(),anc=[];
    for(let n=row.parentElement;n;n=n.parentElement)if(n.scrollHeight-n.clientHeight>1&&/auto|scroll/.test(getComputedStyle(n).overflowY))anc.push(n.className);
    const nav=document.querySelector('nav.bnav,.bnav');
    const limit=nav?.getBoundingClientRect().top||innerHeight;
    return {y:e.scrollTop,x:e.scrollLeft,max:e.scrollHeight-e.clientHeight,anc,top:r.top,bottom:r.bottom,last:rr.bottom,
      h:r.height,end:limit,slid:document.querySelector('main')?.classList.contains('ws-slid'),width:document.scrollingElement.scrollWidth-innerWidth};
  });
}
async function checkList(page,cdp,sel,label,full=true){
  // A revisit can restore its last position. Start each gesture sequence at
  // the top. Only native touch input may move the list toward the last item.
  await page.locator(sel).evaluate(e=>e.scrollTo(0,0));
  await page.waitForTimeout(120);
  const start=await read(page,sel);
  const report=t=>label+' '+JSON.stringify(t);
  assert.ok(start.width<=1&&start.h>60&&start.bottom<=start.end+1,report(start));
  assert.equal(start.anc.length,start.max>1?1:0,report(start));
  if(start.max>1){
    assert.equal(start.y,0,report(start));
    await swipe(page,cdp,sel);
    let now=await read(page,sel);
    assert.ok(!now.slid&&now.y>0&&Math.abs(now.top-start.top)<1,report(now));
    if(full){
      for(let i=0;i<35&&now.y<now.max-1;i++){await swipe(page,cdp,sel);now=await read(page,sel);}
      assert.ok(now.y>=now.max-1&&now.last<=now.bottom+1&&!now.slid,report(now));
      if(process.env.SHOT_DIR)await page.screenshot({path:path.join(process.env.SHOT_DIR,label+'-end.png')});
      await swipe(page,cdp,sel,'up');
      const back=await read(page,sel);
      assert.ok(back.y<now.y,report(back));
    }
  }else assert.ok(start.last<=start.bottom+1,report(start));
  console.log('PASS',label,'scroll range',start.max,'px',full?'through last item':'first swipe');
}
async function checkMap(page,label){
  const result=await page.evaluate(()=>{
    const box=s=>document.querySelector('.scm '+s).getBoundingClientRect();
    const s=box('.scm-svg'),k=box('.scm-key'),t=box('.scm-tbl'),table=document.querySelector('.scm .scm-tbl');
    const gs=[...document.querySelectorAll('.scm .scm-a')];
    const fit=gs.every(e=>{const r=e.getBoundingClientRect();return r.top>=s.top-2&&r.bottom<=s.bottom+2&&r.x>=s.x-2&&r.right<=s.right+2;});
    return {fit,n:gs.length,rows:table.tBodies[0].rows.length,labels:document.querySelectorAll('.scm .scm-key>span').length,
      height:Math.round(s.height),gaps:[s.y-box('.scm-level').bottom,k.y-s.bottom,t.y-k.bottom],
      x:document.scrollingElement.scrollWidth-innerWidth,y:document.scrollingElement.scrollHeight-innerHeight,
      tableBottom:t.bottom,cardBottom:box('.scm-l').bottom,buttons:document.querySelectorAll('.scm [data-a=setIntl]').length};
  });
  const detail=label+' '+JSON.stringify(result);
  assert.ok(result.height>145&&result.fit&&result.gaps.every(v=>v>=0)&&result.x<=1&&result.y<=1,detail);
  assert.equal(result.n,9,detail);assert.equal(result.rows,9,detail);assert.equal(result.buttons,4,detail);assert.equal(result.labels,6,detail);
  if(/^(1366x768|1280x720|1920x1080)$/.test(label))assert.ok(result.tableBottom<result.cardBottom,detail);
  await page.locator('.scm-tbl [data-a=scArea][data-v="제주"]').click({timeout:5000});
  await page.locator('.scm-svg .scm-a.on[data-v="제주"]').waitFor({state:'attached',timeout:5000});
  assert.equal(await page.locator('.scm-tbl .on').count(),1);
  console.log('PASS',label,'domestic map, legend, nine rows and selection');
}

async function run(){
  const app=await reviewBrowser(process.argv[2]||'index.html');
  if(process.env.SHOT_DIR)fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});
  try{
    for(const phone of [true,false]){
      const sizes=phone?[[390,844],[360,722],[320,600],[568,320],[844,390],[768,1024]]:[[1366,768],[1280,720],[1100,620],[1920,1080]];
      const {page,go,settle,errors}=await app.prepare(...sizes[0]);
      const cdp=await page.context().newCDPSession(page);
      for(const [width,height] of sizes){
        const label=width+'x'+height;
        await page.setViewportSize({width,height});await settle(230);
        if(phone){
          await go('roster:all');
          await checkList(page,cdp,roster,label+'-roster');
          if(width===390){
            await swipe(page,cdp,roster,'across');
            assert.ok((await read(page,roster)).x>10,'table still pans horizontally');
            assert.equal(await page.locator('#sheet .pf-board:visible').count(),0,'dragging must not open a player');
          }
          await go('roster:traits');
          await checkList(page,cdp,book,label+'-book',width===390);
        }
        await go('staff:map');
        await checkMap(page,label);
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await app.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
