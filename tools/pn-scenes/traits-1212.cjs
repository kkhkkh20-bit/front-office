'use strict';
/* Scene for the 12-12 trait patch note: a fresh world (seed 1212, user club 6), real game screens.
   Staged only through the game's own functions: traitChange (one mentoring gain, for the history line)
   and traitObserve (scout/game reports on a rival, for the discovery box). */
/* open a player sheet on the ability tab with the first trait line (optional) and the report/history lists expanded */
async function openSheet(page,id,firstOpen){
  await page.evaluate(({id,firstOpen})=>{ closeSheets(); const p=G.players[id]; const k=traitVisibility(p,ME()).styles[0];
    if(firstOpen&&k)UI.open['play-style:'+id+':'+k]=true; UI.open['trait-reports:'+id]=true; A.player(id); A.ptab('abil'); },{id,firstOpen});
  await page.locator('#sheet .traits-player:visible').waitFor();
  await page.evaluate(()=>{ const box=[...document.querySelectorAll('#sheet .traits-player')].find(x=>x.offsetParent); box.querySelectorAll('details.trait-log').forEach(d=>d.open=true); box.scrollIntoView({block:'center'}); });
}
module.exports={
  dir:'pn-traits',
  viewport:[1366,1500], /* tall so the player sheet's trait box is not cut by its scroll panel */
  async setup(page){
    const pick=await page.evaluate(()=>{
      DEMO.on=false;
      withRng(1212,()=>{ buildWorld({lite:true}); claimTeam(6); });
      G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[]; G.day=KD(5,10);
      UI.title=false; UI.trimHidden=true; UI.patchClosed=true;
      if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
      const d=gpShowDepth(G.user);
      /* a regular with two traits who learns a third from a veteran: three traits plus a history line */
      const star=d.start.filter(p=>playStyles(p).length===2&&traitCandidates(p).length).sort((a,b)=>scoutReport(b).cur-scoutReport(a).cur)[0];
      const k=traitCandidates(star)[0];
      traitChange(star,G.user,G.year,k,true,'mentor');
      /* a rival regular with three traits: scouting and head-to-head games reveal some of them */
      const rival=Object.values(G.players).filter(p=>p.team!=null&&p.team>=0&&p.team!==G.user&&!p.prospect&&playStyles(p).length>=3).sort((a,b)=>playStyles(b).length-playStyles(a).length||scoutReport(b).cur-scoutReport(a).cur)[0];
      for(let day=G.day-40;day<G.day&&traitVisibility(rival,G.user).styles.length<2;day+=3)traitObserve(rival,G.user,day%2?'scout':'game',day);
      A.go('roster'); render();
      return {star:star.id,starName:star.name,k,rival:rival.id,rivalName:rival.name,rivalTeam:team(rival.team).name,view:traitVisibility(rival,G.user)};
    });
    console.log(JSON.stringify(pick));
    this.pick=pick;
  },
  shots:[
    {name:'trait-sheet',
      async prepare(page){ await openSheet(page,module.exports.pick.star,true); },
      target:page=>page.locator('#sheet .traits-player:visible')},
    {name:'trait-roster',
      async prepare(page){ await page.evaluate(()=>{ closeSheets(); A.go('roster'); A.itab('roster:list'); }); await page.locator('.roster-list th.rtc-traits').first().waitFor(); },
      target:page=>page.locator('.roster-list table.rt').first(),
      /* player name to trait columns, the nine starters */
      box:()=>{ const t=document.querySelector('.roster-list table.rt'), r=t.getBoundingClientRect(), tr=t.querySelector('th.rtc-traits').getBoundingClientRect();
        const rows=[...t.querySelectorAll('tbody tr')], last=rows[Math.min(rows.length-1,9)].getBoundingClientRect();
        return {x:r.left,y:r.top,width:tr.right+70-r.left,height:last.bottom-r.top}; }},
    {name:'trait-book',
      async prepare(page){ await page.evaluate(()=>{ closeSheets(); A.go('roster'); A.itab('roster:traits'); }); await page.locator('.trait-book-body').waitFor(); },
      target:page=>page.locator('.trait-book-card').first(),
      /* the note line and the first two columns of the first two rows, so the text stays readable at 720px */
      box:()=>{ const c=[...document.querySelectorAll('.trait-book-card')], r=c.map(e=>e.getBoundingClientRect()), cols=[...new Set(r.map(x=>Math.round(x.left)))].sort((a,b)=>a-b), rows=[...new Set(r.map(x=>Math.round(x.top)))].sort((a,b)=>a-b);
        const pick=r.filter(x=>Math.round(x.left)<=cols[1]&&Math.round(x.top)<=rows[1]), note=document.querySelector('.trait-book-heading').getBoundingClientRect();
        const y=Math.min(note.bottom-28,...pick.map(x=>x.top)); return {x:pick[0].left,y,width:Math.max(...pick.map(x=>x.right))-pick[0].left,height:Math.max(...pick.map(x=>x.bottom))-y}; }},
    {name:'trait-scout',
      async prepare(page){ await openSheet(page,module.exports.pick.rival,false); },
      target:page=>page.locator('#sheet .traits-player:visible')}
  ]
};
