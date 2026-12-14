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
      score.push(value+bonus-pen+(typeof posAskB==='function'?posAskB(tid,p,pos):0));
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
