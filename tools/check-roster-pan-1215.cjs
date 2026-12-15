// Exercise the actual touch scroll compositor, not just the eventual scrollLeft/Top.
// Usage: node tools/check-roster-pan-1215.cjs [built site directory or index.html]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const list='#app .roster-list > .tw:has(>table.rt-slot)';

function instrument(el){
  window.testPan={el,writes:[],samples:[]};
  for(const key of ['scrollLeft','scrollTop']){
    const d=Object.getOwnPropertyDescriptor(Element.prototype,key);
    Object.defineProperty(el,key,{
      configurable:true,get:d.get,set(v){
        testPan.writes.push([key,d.get.call(this),v]);
        d.set.call(this,v);
      }
    });
  }
  el.addEventListener('scroll',()=>testPan.samples.push([el.scrollLeft,el.scrollTop]),{passive:true});
}
function read(){
  const {el,writes,samples}=testPan,s=getComputedStyle(el),r=el.getBoundingClientRect();
  return {
    x:el.scrollLeft,y:el.scrollTop,maxX:el.scrollWidth-el.clientWidth,maxY:el.scrollHeight-el.clientHeight,
    lock:el.dataset.rosterPan||'',overflow:[s.overflowX,s.overflowY],sheet:!!UI.sheet,
    connected:el.isConnected,pageX:scrollX,top:r.top,over:document.documentElement.scrollWidth-innerWidth,
    writes,samples
  };
}

async function test(B){
  const {page,errors,settle}=await B.prepare(390,844);
  const c=await page.context().newCDPSession(page);
  const touch=(type,...points)=>c.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))
  });
  const state=()=>page.evaluate(read);
  async function reset(x=0,y=0){
    await page.waitForFunction(()=>!testPan.el.dataset.rosterPan,null,{timeout:3500});
    await page.evaluate(([x,y])=>{testPan.el.scrollTo(x,y);},[x,y]);
    await settle(135);
    await page.evaluate(()=>{testPan.writes=[];testPan.samples=[];});
    return state();
  }

  async function drag(axis,dx,dy,{first,stop='End',quick=false}={}){
    const px=dx<0?287:93,py=Math.round((await state()).top+358);
    await touch('Start',[px,py]);
    await page.evaluate(()=>{testPan.writes=[];testPan.samples=[];});
    const start=await state();
    const [fx,fy]=first||[dx/2,dy/2];
    for(let i=1;i<=14;i++){
      const z=i/7;
      const move=(a,b)=>z<=1?a*z:a+(b-a)*(z-1);
      await touch('Move',[px+move(fx,dx),py+move(fy,dy)]);
      await page.waitForTimeout(11);
    }
    const midway=await state();
    assert.equal(midway.lock,axis,'gesture direction '+[dx,dy,midway.lock]);
    const other=axis==='x'?'y':'x',index=other==='x'?0:1;
    assert.equal(midway.overflow[index],'hidden','close the other axis before scrolling');
    if(stop==='Pinch'){
      await touch('Start',[px+dx,py+dy],[px+dx+36,py+dy]);
      assert.equal((await state()).lock,'','a second finger must release the lock');
      await touch('Cancel');
    }else await touch(stop);
    if(!quick)await page.waitForFunction(()=>!testPan.el.dataset.rosterPan,null,{timeout:3500});
    const end=await state(),drift=Math.abs(end[other]-start[other]);
    const corrections=end.writes.filter(([k])=>k===['scrollLeft','scrollTop'][index]);
    const peak=Math.max(drift,...end.samples.map(a=>Math.abs(a[index]-start[other])));
    assert(end.connected&&!end.sheet&&end.over<=1&&end.pageX===0,'page moved or opened a player');
    assert(peak<=1&&corrections.length<=2,JSON.stringify({axis,dx,dy,peak,corrections}));
    const distance=Math.abs(start[axis]-end[axis]);
    assert(distance>20,JSON.stringify({axis,dx,dy,start:start[axis],end:end[axis]}));
    console.log('PASS',page.viewportSize().width,axis,[dx,dy],stop,{distance,peak,writes:corrections.length});
    return end;
  }

  try{
    for(const [width,height] of [[390,844],[768,838]]){
      if(width!==390){await page.setViewportSize({width,height});await settle(460);}
      await page.evaluate(()=>{closeSheets();UI.seg='bat';UI.rscope='all';A.go('roster:list');});
      await settle(350);
      await page.locator(list).first().evaluate(instrument);
      const ext=await state();
      assert(ext.maxX>31&&ext.maxY>225,'insufficient columns or rows '+JSON.stringify(ext));
      const x=Math.min(210,Math.floor(ext.maxX/2));
      await reset(x,120);await drag('y',-94,-167);
      await reset(x,120);await drag('y',-151,-149);
      await reset(0,120);await drag('x',-170,-96);
      await reset(x,120);await drag('x',-146,-175,{first:[-86,-29],stop:'Cancel'});
      if(width===390){
        await reset(x,120);await drag('x',-132,-73,{stop:'Pinch'});
        await reset(x,120);await drag('x',155,94,{quick:true});
        await drag('y',-87,-172);
        await reset(x,165);await drag('y',99,154);
        await reset(0,125);await drag('x',-174,-108);
      }
      // The following real tap must be accepted even within the swipe-suppression interval.
      await page.locator(list+' [data-a=player]').nth(7).tap({timeout:4500});
      await settle(260);
      assert(await page.evaluate(()=>!!UI.sheet),'player tap lost after a drag');
      await page.goBack({waitUntil:'commit'});await settle(280);
      assert(await page.evaluate(()=>!UI.sheet&&fmKey()==='roster:list'),'return to roster');
      console.log('PASS',width,'player and back');
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}

(async()=>{
  const file=path.resolve(process.argv[2]||'index.html');
  const B=await reviewBrowser(file,{site:fs.statSync(file).isDirectory()});
  try{await test(B);}finally{await B.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
