const assert=require('node:assert/strict');

// Observe actual calls to cAnim. Only shorten presentation holds, leaving
// order, saved scores, transition logic and the buttons themselves intact.
module.exports=async function checkRecap(page){
 await page.setViewportSize({width:1366,height:768});
 const first=await page.evaluate(()=>{
  const c=UI.cast,g=G.games[c.g];
  c.spd=3;UI.castSpd=3;
  A.castView('field');A.castEnd();
  const anim=cAnim,sleep=cSleep;
  window.reviewTest={played:[],restore(){cAnim=anim;cSleep=sleep;}};
  cAnim=async k=>{reviewTest.played.push([UI.cast.g,k]);return anim(k);};
  cSleep=t=>sleep(t*.07);
  const plays=castRecapEdit(g,false).scenes.map(q=>[c.g,q.s]);
  const scores=g.pbp.flatMap((x,k)=>typeof x[1]==='number'&&x[6]>0?[k]:[]);
  return {mode:c.mode,end:g.pbp.length,plays,scores};
 });
 assert.ok(first.scores.length>0&&first.scores.every(k=>first.plays.some(x=>x[1]===k)));
 await page.locator('.cs-endcard [data-a=castReplay]').click();
 await page.waitForFunction(()=>!UI.cast.recap&&!!document.querySelector('.cs-result[data-tab="board"]'),null,{timeout:100000});
 const single=await page.evaluate(()=>({played:reviewTest.played.splice(0),end:UI.cast.k,mode:UI.cast.mode}));
 assert.deepEqual(single,{played:first.plays,end:first.end,mode:first.mode});
 const week=await page.evaluate(()=>{
  A.castExit();
  const first=G.games[0],h=G.user,a=first.away;
  for(let d=1;d<=2;d++){
   G.day+=1;
   withRng(1203+d,()=>{
    const r=simGame(G.day,a,h,false);
    applyGame(G.day,a,h,r,false);G.games.unshift(gameRecord(G.day,a,h,r,''));
   });
  }
  UI.wkres={from:first.day,to:G.day};render();
  return {button:document.querySelector('.wk-recap')?.innerText,dates:UI.wkres,
   raw:JSON.stringify(G.games.map(g=>g.pbp)),
   plays:[2,1,0].flatMap(i=>castRecapEdit(G.games[i],true).scenes.map(q=>[i,q.s]))};
 });
 assert.match(week.button,/3경기 하이라이트 보기/);
 await page.locator('.wk-recap').click();
 await page.waitForFunction(()=>!UI.cast&&!!document.querySelector('.wk-recap'),null,{timeout:150000});
 const series=await page.evaluate(()=>{
  const played=reviewTest.played.splice(0);
  return {played,dates:UI.wkres,raw:JSON.stringify(G.games.map(g=>g.pbp))};
 });
 assert.deepEqual(series.played,week.plays);
 assert.deepEqual(series.dates,week.dates);
 assert.ok(series.raw===week.raw,'a recap must leave the original games intact');
 await page.locator('.wk-recap').click();
 await page.locator('.match-dashboard[data-recap] [data-a="castReturn"]').first().click();
 await page.waitForFunction(()=>!UI.cast&&!!document.querySelector('.wk-recap'));
 assert.ok(await page.evaluate(()=>{reviewTest.restore();return !CT.run&&!!UI.wkres;}));
 console.log('Automatic recap and return',first.plays.length,'plays and',series.played.length,'series scenes');
};
