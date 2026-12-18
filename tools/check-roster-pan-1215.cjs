// Exercise the actual touch scroll compositor, not just the eventual scrollLeft/Top.
// Usage: node tools/check-roster-pan-1215.cjs [built site directory or index.html]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const list='#app .roster-list > :is(.tw,.ws-scroll):has(table.rt-slot)';

function instrument(el){
  window.testPan={el,writes:[],samples:[]};
  el.addEventListener('touchstart',e=>{
    if(e.touches.length!==1)return;
    testPan.move=null;testPan.writes=[];testPan.samples=[];
  },{passive:true});
  el.addEventListener('touchmove',()=>{
    if(!testPan.move)testPan.move=[el.scrollLeft,el.scrollTop,testPan.samples.length];
  },{capture:true,passive:true});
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
  const {el,writes,samples,move}=testPan,s=getComputedStyle(el),r=el.getBoundingClientRect();
  return {
    x:el.scrollLeft,y:el.scrollTop,maxX:el.scrollWidth-el.clientWidth,maxY:el.scrollHeight-el.clientHeight,
    lock:el.dataset.rosterPan||'',overflow:[s.overflowX,s.overflowY],sheet:!!UI.sheet,
    connected:el.isConnected,pageX:scrollX,top:r.top,over:document.documentElement.scrollWidth-innerWidth,
    writes,samples,move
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
  }

  async function drag(axis,dx,dy,{first,stop='End',quick=false,edge=false,fling=false}={}){
    const px=dx<0?287:93,py=Math.round((await state()).top+358);
    await touch('Start',[px,py]);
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
    const end=await state();
    const corrections=end.writes.filter(([k])=>k===['scrollLeft','scrollTop'][index]);
    // A new finger may land between compositor frames. Only the end of the
    // previous leftward fling can precede the first move. Never snap back.
    let pinned=start[other],samples=end.samples;
    if(fling){
      const [x,,at]=end.move;
      assert.equal(other,'x');
      const tail=[...samples.slice(0,at).map(a=>a[0]),x];
      assert(tail.every((v,i)=>!i||v<=tail[i-1]),'previous fling reversed');
      assert(x<=start.x&&end.x<=x,'jumped back to the previous touchstart');
      pinned=x;samples=samples.slice(at);
    }
    const peak=Math.max(Math.abs(end[other]-pinned),...samples.map(a=>Math.abs(a[index]-pinned)));
    assert(end.connected&&!end.sheet&&end.over<=1&&end.pageX===0,'page moved or opened a player');
    assert(peak<=1&&corrections.length<=2,JSON.stringify({axis,dx,dy,peak,corrections}));
    const distance=Math.abs(start[axis]-end[axis]);
    assert(edge?distance<=1:distance>20,JSON.stringify({axis,dx,dy,start:start[axis],end:end[axis]}));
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
      // A rightward pull on the first column and a downward pull at the top must not leak.
      await reset(0,145);await drag('x',150,-96,{edge:true});
      await reset(x,0);await drag('y',-96,156,{edge:true});
      if(width===390){
        await reset(x,120);await drag('x',-132,-73,{stop:'Pinch'});
        for(let i=0;i<3;i++){
          await reset(x,120);await drag('x',155,94,{quick:true});
          await drag('y',-87,-172,{fling:true});
        }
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
      if(width===390){
        for(const view of ['classic','rate']){
          await page.evaluate(v=>{
            UI.seg='pit';UI.rscope='all';A.rviewMode(v);
          },view);
          await settle(245);
          assert.equal(await page.locator(list).count(),1,view+' scroll container');
          await page.locator(list).evaluate(instrument);
          if(view==='classic')assert(await page.locator(list+' table.rt-classic').count());
          await reset(45,80);await drag('y',-105,-164);
          await reset(0,90);await drag('x',-163,102);
          console.log('PASS',width,view,'pitchers');
        }
        await page.evaluate(()=>{rosterClassic(false);UI.rlayout='table';});
      }
    }
    // 12-19: another club's page (구단 자료 › 선수단) folds its head while the table is pushed up. Same gestures, same rules, plus the fold.
    await page.setViewportSize({width:390,height:844});await settle(460);
    await page.evaluate(()=>{closeSheets();UI.publicRosters={1:{scope:'all'}};A.teamInspect('1');A.teamInspectTab('roster');});await settle(420);
    const pub='#app .club-profile [data-public-roster] :is(.tw,.ws-scroll):has(> table.rt,> .tw > table.rt)';
    await page.locator(pub).first().evaluate(instrument);
    { const e=await state(); assert(e.maxX>31&&e.maxY>120,'club page table '+JSON.stringify(e)); const x=Math.min(160,Math.floor(e.maxX/2)), fold=()=>page.evaluate(()=>document.querySelector('#app main.content').classList.contains('cp-fold'));
      await reset(x,0);await drag('y',-94,-167); assert(await fold(),'club head folds after pushing the table up');
      await reset(x,120);await drag('x',-146,-175,{first:[-86,-29]});
      await reset(0,120);await drag('x',-170,-96);
      await reset(0,145);await drag('x',150,-96,{edge:true});
      await reset(x,0); assert(!(await fold()),'club head unfolds at the top'); await drag('y',-96,156,{edge:true});
      console.log('PASS 390 club page fold'); }
    await page.evaluate(()=>{UI.publicRosters={};});
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}

(async()=>{
  const file=path.resolve(process.argv[2]||'index.html');
  const B=await reviewBrowser(file,{site:fs.statSync(file).isDirectory()});
  try{await test(B);}finally{await B.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
