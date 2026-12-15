function makeLineup(tid,pool){
  return lineupBats(tid,(pool||actOf(tid)).filter(p=>!p.isP&&healthy(p)));
}
function lineupChoices(tid,bats){
  /* 감독은 이기는 배치를 찾는다: 공격(시즌 득점) + 그 자리 수비가 막는 실점(자리별 무게 DWR, 감독 수비 성향만큼)이 가장 큰 9명 조합.
     낯선 자리는 숙련도가 낮을수록 꺼린다(fitPen). 포수는 포수·지명 말고는 거의 옮기지 않는다 */
  /* Review3 11-25: a non-catcher never catches while a healthy catcher is available (same rule both ways as fitPen's 400 for catchers elsewhere).
     Long saves: a SS/1B started 20~80 games at C because the 1군 catchers rated ~28 (bats outscored the 40 penalty), and that catching then raised his
     C experience so the penalty fell to 1. A C trainee (pconv) also waits until he is a catcher (posYear) - 10-season sims had a SS trainee catch 66 games
     while two real catchers were healthy. Off while the world is built so new worlds match. */
  const cHere=!WORLD_BUILD&&bats.some(p=>p.pos==='C');
  const lean=teamLean(tid), mf=mgrDefW(tid)/.38;
  /* 12-05 cafe: defense-first managers (mf up to 1.6) moved good gloves to positions they never played, because the glove's credit above the
     position average grew with mf while the familiarity penalty did not. Credit above average at a foreign position now needs experience there
     (full at 50, none at 0); a below-average glove still costs in full. Off while the world is built */
  const gate=lnMgrOn(), byId=new Map();
  for(const p of bats){
    const offense=(offV(p)+mgrForm(tid,p))*1.25;
    const bonus=polBonus(tid,p,lean)+rpB(tid,p,'B')+youthB(tid,p,'B');
    // One defensive profile per batter in this lineup only. No state survives
    // a substitution, a change of position, or the next training session.
    const profile={exp:pexpOf(p),vers:versF(p),sub:DEF_SPLIT?dsubOf(p):null,gate};
    const score=[];
    for(const pos of ORDER){
      let value=offense;
      if(pos!=='DH'){
        let credit=defAt(p,pos,profile)-DAVG[pos];
        if(gate&&credit>0&&p.pos!==pos)credit*=clamp((profile.exp[pos]||0)/50,0,1);
        value+=credit*DWR0[pos]*mf;
      }
      const pen=cHere&&pos==='C'&&p.pos!=='C'?400:posFitPen(p,pos,profile);
      score.push(value+bonus-pen-posOnlyPen(tid,p,pos)+(typeof posAskB==='function'?posAskB(tid,p,pos):0));
    }
    const prev=byId.get(p.id);
    if(prev)prev.score=score;
    else byId.set(p.id,{p,score});
  }
  return byId;
}
// Keep game-dependent scoring and promised playing time on this side of
// the pure assignment search. All temporary scores expire with this lineup.
function lineupBats(tid,bats){
  const byId=lineupChoices(tid,bats), rows=[...byId.values()];
  const picks=FrontOfficeCore.assignLineup(ORDER,rows.map(r=>r.score),!WORLD_BUILD);
  const ln={};
  for(const pos of Object.keys(picks))ln[pos]=rows[picks[pos]].p;
  if(bats.some(p=>p.promise)){
    const used=new Set(Object.values(ln).map(p=>p.id));
    const score=(p,pos)=>byId.get(p.id).score[ORDER.indexOf(pos)];
    promFloor(tid,ln,bats,used,score);
  }
  return ln;
}

// A batter behind the promised pace of 25 plate appearances takes the spot
// with the smallest loss. Never displace another active promise.
function promFloor(tid,ln,bats,used,score){
  if(typeof playPromBase!=='function')return;
  for(const q of bats){
    const P=q.promise;
    if(used.has(q.id)||q.isP||!P||!P.b||!(P.until>=G.day)||(P.tid??q.team)!==tid||!(P.d<=G.day))continue;
    const b=playPromBase(q,P), now=playPromNow(q,b.y,b.tid), got=(now.pa||0)-(b.pa||0);
    if(got>=25)continue;
    const span=Math.max(1,P.until-P.d), pace=25*clamp((G.day-P.d+1)/span,0,1);
    if(got>=pace)continue;
    let best=null, high=-1e9;
    for(const pos of ORDER){
      const x=ln[pos];
      if(!x||x.id===q.id||(pos==='C'&&q.pos!=='C'))continue;
      if(x.promise&&x.promise.until>=G.day&&(x.promise.tid??x.team)===tid)continue;
      const v=score(q,pos)-score(x,pos);
      if(v>high){ high=v; best=pos; }
    }
    if(!best)continue;
    used.delete(ln[best].id);
    ln[best]=q;
    used.add(q.id);
  }
}

/* ===== cafe 12-15 '주 포지션만' (user club lineup setting, like the rest policy: G.teams[tid].posOnly=1, set from the game plan screen) =====
 The manager fills each fielding spot only with a player whose main position or registered secondary position (experience 50+, subsOf) it is;
 DH is open to anyone. Done as a large score penalty in the lineup search (lineupChoices), the rest-day replacement (06_game gameSide) and the
 plan lineup's fallback (47d gpLnApply), so a spot with nobody fit still gets the best available player and the game never stops.
 posOnlyDaily reports such a spot to the GM (manager's mail, once per change). AI clubs, other managers' logic and the world build are untouched
 (posOnlyOn is false for them). No main R(): the report reads the lineup inside withRng and mails through withRng. Old saves: no flag = off. */
const POS_ONLY_PEN=300;
function posOnlyOn(tid){ return !WORLD_BUILD&&!!G&&tid!=null&&tid===G.user&&!G.unemp&&!!G.teams&&!!G.teams[tid]&&G.teams[tid].posOnly===1; }
function posOnlyOk(p,pos){ return !p||pos==='DH'||p.pos===pos||subsOf(p).includes(pos); }
function posOnlyPen(tid,p,pos){ return posOnlyOn(tid)&&!posOnlyOk(p,pos)?POS_ONLY_PEN:0; }
/* fielding spots held by a player out of position: [{pos,p}] for lineup rows [[id,pos]] */
function posOnlyGaps(rows){ const out=[]; for(const [id,pos] of rows||[]){ const p=id!=null&&G.players[id]; if(p&&!p.isP&&!posOnlyOk(p,pos))out.push({pos,p}); } return out; }
function posOnlyRows(tid){ const g=typeof gpCur==='function'&&gpOn()?gpCur(tid):null, out=[];
  if(g&&g.L)for(const k of ['lnR','lnL'])if(Array.isArray(g.L[k]))out.push(...g.L[k]);
  if(!out.length){ const d=depth(tid); for(const k in d.ln)out.push([d.ln[k].id,k]); }
  const seen=new Set(); return out.filter(([id,pos])=>{ const k=id+':'+pos; if(seen.has(k))return false; seen.add(k); return true; }); }
function posOnlyText(gaps){ return gaps.map(x=>`${POSK[x.pos]||x.pos} ${x.p.name}(${POSK[x.p.pos]||x.p.pos})`).join(', '); }
function posOnlyDaily(day){ const tid=G&&G.user; if(!posOnlyOn(tid))return; const t=G.teams[tid];
  let gaps; try{ gaps=withRng(rngHash('posOnly',G.year,day),()=>posOnlyGaps(posOnlyRows(tid))); }catch(e){ return; }
  const sig=gaps.map(x=>x.pos+':'+x.p.id).sort().join(','); if(sig===(t.posOnlyW||''))return; t.posOnlyW=sig; if(!sig)return;
  const m=G.mgr&&G.mgr[tid], who=m?`${m.name} 감독`:'감독';
  try{ withRng(rngHash('posOnlyM',G.year,day,sig),()=>mail('감독실','주 포지션 공백 보고',`${who}: "주 포지션만 쓰라는 지시를 받았지만 ${[...new Set(gaps.map(x=>POSK[x.pos]||x.pos))].join('·')} 자리를 맡을 선수가 1군에 없습니다. 경기는 미룰 수 없어 ${posOnlyText(gaps)}을(를) 그 자리에 내보내겠습니다. 엔트리를 바꾸시거나 지시를 조정해 주십시오."`,{kind:'감독',acts:[{l:'경기 운영 계획',a:'go',v:'roster:gplan'}]})); }catch(e){} }
