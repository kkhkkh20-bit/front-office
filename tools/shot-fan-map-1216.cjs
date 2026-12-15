/* 12-16 지역별 팬 capture: our club after a few seasons of titles (fan shares moved), 1366x768 and 390. Usage: OUT=<dir> node tools/shot-fan-map-1216.cjs */
const path=require('node:path'),fs=require('node:fs');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const out=process.env.OUT||path.join(__dirname,'..','shots');
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const app=await reviewBrowser(path.resolve(__dirname,'../index.html'));
  try{
    for(const [w,h] of [[1366,768],[390,844]]){
      const {page,errors,settle}=await app.prepare(w,h);
      await page.evaluate(()=>{
        popInit(); const X=G.user, R=G.teams.find(t=>t.id!==X).id;
        for(let k=0;k<4;k++){ const y=G.year; const ids=[X,...G.teams.map(t=>t.id).filter(i=>i!==X)]; G.history.push({y,order:ids.map(tid=>({tid,w:72,l:72,t:0})),champ:X,runner:R}); G.year++; popYear(y); }
        UI.fanLeague='map'; A.go('league:fanrank');
      });
      await settle(400);
      const m=await page.evaluate(()=>({dx:document.scrollingElement.scrollWidth-innerWidth,dy:document.scrollingElement.scrollHeight-innerHeight,tiles:document.querySelectorAll('#app .fm-tile[data-a]').length,
        over:[...document.querySelectorAll('#app .fan-league .fm-grid *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.tw')).length}));
      console.log(w,JSON.stringify(m));
      await page.screenshot({path:path.join(out,'fan-map-'+w+'.png')});
      /* other club + a 시·도 click */
      await page.evaluate(()=>{ const o=G.teams.find(t=>t.id!==G.user&&popClubs(t.city).length===1); UI.fanMapT=o.id; UI.fanMapR=null; render(); });
      await settle(200);
      const tile=page.locator('#app .fm-tile[data-a="fanMapR"]').nth(0); if(w<700)await tile.tap(); else await tile.click();
      await settle(250);
      await page.screenshot({path:path.join(out,'fan-map-'+w+'-other.png')});
      if(w<700){ await page.evaluate(()=>{ document.querySelector('#app .fm-city')?.scrollIntoView({block:'end'}); }); await settle(200); await page.screenshot({path:path.join(out,'fan-map-'+w+'-bottom.png')}); }
      const m2=await page.evaluate(()=>({dx:document.scrollingElement.scrollWidth-innerWidth,dy:document.scrollingElement.scrollHeight-innerHeight,sel:document.querySelector('#app .fm-tile.on')?.textContent}));
      console.log(w,'other',JSON.stringify(m2));
      if(errors.length)throw new Error(errors.join('\n'));
      await page.close();
    }
  }finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
