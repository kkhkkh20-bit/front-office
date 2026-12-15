/* An edited postgame broadcast. The calendar never waits for this.
   The cut list is private to this showing, independent of the saved pace. */
function castRecapGames(gs){
  return gs.filter(({g})=>g?.box?.a&&g.box.h&&g.pbp?.some(x=>typeof x[1]==='number'));
}
function castRecapEdit(g,series){
  const L=g.pbp,last=L.length-1,final=castWinIdx(g),key=cHlSegs(g,'key');
  const pick=new Set([last]),optional=[];
  const moves=typeof meTrades==='function'?meTrades().filter(t=>t.me===G.user&&Number.isFinite(t.d)&&
    t.d<=g.day&&t.d>=g.day-30&&Array.isArray(t.gi)):[];
  const recent=new Set(moves.flatMap(t=>t.gi));
  let first=true;
  for(let k=0;k<=last;k++){
    const x=L[k],b=cBefore(g,k),pa=typeof x[1]==='number',home=!!(x[0]%2);
    if(!pa){
      if(key.keep.has(k)||x[1]==='CS'&&x[3]===3)pick.add(k);
      continue;
    }
    const after={sa:x[7],sh:x[8],half:x[0],outs:x[4],bases:x[5]};
    const scoring=castScored(x,b),tag=scoring?castScoreKind(g,k,after,home,b):'';
    const shift=castOddsChange(g,k,after,b);
    const swing=shift?Math.abs(shift.to-shift.from):0;
    const hit=['1B','2B','3B','HR'].includes(x[3]);
    const escape=!scoring&&x[4]>=3&&(b.bases[1]||b.bases[2]||x[3]==='DP');
    const own=(home?g.home:g.away)===G.user,player=own?x[1]:x[2];
    const move=castMatchup(g,k,b);
    const acquired=recent.has(player)&&(own?hit:x[3]==='K'||escape);
    const sub=move.sub&&hit||move.inherited&&escape;
    // One game includes every scoring play. Multi-game roundups retain the
    // first and decisive runs and late lead changes, plus a break in the action.
    // In a close finish, keep the inning-ending double play even when scoring
    // has filled the one-game cut. The shorter multi-game edit still ranks it.
    const lateTurn=!series&&x[0]>=16&&escape&&x[3]==='DP'&&Math.abs(b.sa-b.sh)<=1;
    if(k===final||lateTurn||scoring&&(!series||first||tag==='끝내기'||x[0]>=12&&['역전','동점','앞서 가는'].includes(tag))||
       castNotable(g,k))pick.add(k);
    else if(!x[18]?.ibb&&(key.keep.has(k)||escape||sub||acquired||scoring||swing>=5)){
      const weight=swing+(escape?12:0)+(acquired?19:0)+(sub?14:0)+(x[3]==='HR'?10:0)+
        (['역전','동점'].includes(tag)?8:0)+(x[0]>=12?4:0);
      optional.push({k,weight});
    }
    if(scoring)first=false;
  }
  const target=series?4:7;
  optional.sort((a,b)=>b.weight-a.weight||a.k-b.k);
  for(const {k} of optional.slice(0,Math.max(series?0:1,target-pick.size)))pick.add(k);
  return castSceneIndex(g,[...pick].map(k=>({kind:'play',why:'recap',s:k,j:k+1,half:L[k][0]})),true);
}
function castWeekCard(gs){
  const n=castRecapGames(gs).length;
  if(!n)return '';
  return `<button type="button" class="wk-recap" data-a="castWeek" style="${castClubStyle(G.user)}">
    <span class="wk-recap-badge">${castBadge(G.user,30)}</span>
    <b>${n>1?n+'경기 ':''}하이라이트 보기</b>
    <span class="wk-recap-time">${n>1?'경기 순서대로 연속 재생':'경기 흐름에 따라 연속 재생'}</span>
    <i aria-hidden="true"></i></button>`;
}
function castRecapState(games,index,week){
  const g=G.games[games[index]],edit=castRecapEdit(g,games.length>1);
  return {games,index,week,edit};
}
function castRecapNext(games,index){
  const recap=castRecapState(games,index,true);
  UI.cast={g:games[index],recap,k:recap.edit.scenes[0].s,play:true,pre:0,spd:UI.castSpd||castDef().spd,mode:'key'};
  render();
}
function castRecapReturn(c){
  if(!c||UI.cast!==c||!c.recap)return;
  const {week,log,mode,tactics,jump}=c.recap;
  delete c.recap;
  if(week||tactics){
    A.castClose(true);
    const chapter=tactics&&Number.isInteger(jump)&&document.querySelector(`.gpb-chapters[open] [data-v$="|${jump}"]`);
    (chapter||document.querySelector(tactics?'.gpb-replay':'.wk-recap'))?.focus({preventScroll:true});
  }else{
    c.mode=mode;c.log=log;
    castJump(G.games[c.g].pbp.length,false);
    document.querySelector('[data-a="castReplay"]')?.focus({preventScroll:true});
  }
}
function castRecapMove(c,direction){
  const rows=c.recap.edit.scenes;
  const next=direction>0?rows.find(q=>q.s>c.k):rows.slice().reverse().find(q=>q.s<c.k);
  castJump(next?.s??(direction<0?rows[0].s:G.games[c.g].pbp.length),c.play);
}
async function castRecapFinish(c,g){
  const host=document.getElementById('cs-bn'),token=CT.tok;
  const {games,index}=c.recap;
  const club=(tid,runs)=>`<span style="${castClubStyle(tid)}">${castBadge(tid,46)}<b>${esc(tshort(tid))}</b><strong>${runs}</strong></span>`;
  const more=index+1<games.length;
  if(host){
    host.innerHTML=`<section class="cs-recap-final"><header>경기 종료 · ${dmd(g.day)}</header>
      ${club(g.away,g.as)}${club(g.home,g.hs)}
      <footer>${more?'다음 경기 · '+dmd(G.games[games[index+1]].day):'하이라이트 종료'}</footer></section>`;
    host.className='cs-bn on vs recap-end';
    try{await cSleep(Math.max(cSpd()*1400,2450));}finally{if(token===CT.tok)host.className='cs-bn';}
  }
  if(UI.cast!==c||token!==CT.tok)return;
  sndCut();
  if(more)castRecapNext(games,index+1);
  else castRecapReturn(c);
}
function castRecapBar(c){
  const dash=document.querySelector('.match-dashboard');
  if(!dash||!!c.recap===dash.hasAttribute('data-recap'))return;
  dash.toggleAttribute('data-recap',!!c.recap);
  for(const b of dash.querySelectorAll('.md-replay [data-a="castStep"]')){
    b.textContent=(b.dataset.v==='1'?'다음 ':'이전 ')+(c.recap?'장면':'타석');
  }
  const restore=dash.querySelector('[data-a="castReturn"]');
  if(restore)restore.textContent=c.recap?.tactics?'복기로':c.recap?.week?'요약으로':'결과로';
}
