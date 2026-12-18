/* Mandatory review of a club unable to meet its commitments after settlement.
   Amounts are nominal KRW millions. Use the signed closing cash, AFTER the
   loan instalment and support. A loss, a forecast or an unpaid loan balance
   by itself cannot start proceedings. The league slot is never removed. */
const FIN_REVIEW={watch:100,failure:500,acute:3000,buffer:1500};
// An insolvency buyer funds two things in one ledger entry. The portion
// applied to the predecessor's negative balance has already done its job.
// Ordinary takeover funds and the remaining working reserve stay protected.
// Derive this from the immutable transaction, even after the GM changes.
function finReviewCovered(tid,y){
  const q=G.ownership?.clubs?.[tid]?.reviewResult;
  if(WORLD_BUILD>0||!q||q.y+1!==y||!(q.amount>0))return 0;
  const c=G.ownership.capital?.find(x=>x.tid===tid&&x.fy===y&&x.id===q.id+':buyer');
  return c&&c.cashBefore<0?Math.min(c.amount,-c.cashBefore):0;
}
function finGapAtClose(cash){
  return Number.isFinite(cash)?Math.max(0,-Math.round(cash)):null;
}
function finReviewLimit(initialGap){
  return clamp(initialGap,FIN_REVIEW.failure,FIN_REVIEW.acute);
}
function finReviewResult(review,cash){
  const gap=finGapAtClose(cash);
  if(!review||gap==null)return null;
  if(gap<FIN_REVIEW.watch)return 'recovered';
  return gap>=review.limit?'replaced':'sold';
}
function finReviewRules(review){
  return `명목 기준으로 결산 후 현금 부족액이 ${money0(FIN_REVIEW.watch)} 미만이면 관리 해제, ${money0(FIN_REVIEW.watch)} 이상 ${money0(review.limit)} 미만이면 기존 구단 매각, ${money0(review.limit)} 이상이면 운영 법인 파산 후 새 구단이 참가합니다.`;
}
// A takeover talk that was already running when the review opened is its
// improvement plan. It never replaces the review or its deadline.
function finReviewPlanOn(q){
  return !!(q?.plan&&q.plan.end==null);
}
function finReviewStage(q){
  const plan=finReviewPlanOn(q)?'(인수 추진 중)':'';
  return q?.stage==='failed'?'운영 법인 파산':q?.stage==='tender'?'인수 심사·대체 구단 공모'+plan:'경영 개선 중'+plan;
}
function finReviewDetail(q){
  const plan=!q.plan?'':q.plan.end==null?' 개선 계획: 진행 중인 인수 협상(인수 추진 중). 기한 안에 인수가 성사되면 심사를 인수로 해소하고, 성사되지 않으면 원래 절차대로 판정합니다.':
    ' 개선 계획이던 인수 협상은 인수 없이 끝났습니다.';
  return `${q.opened}년 결산 때 지원과 대출 상환을 반영한 뒤에도 현금이 ${money0(q.initialGap)} 부족했습니다. ${q.due}년 결산에서 결정합니다. ${finReviewRules(q)}${plan}`;
}
/* The archived licence identifies the operator that fielded this team in
   a particular season. The stable slot identifies payroll, schedule, stats
   and obligations. A normal takeover changes only the operating company. */
/* A sale or a new nickname keeps the franchise. Bankruptcy followed by
   a re-founding starts a fresh record in the SAME league slot next season.
   Always use the season of the achievement, not the GM or the current year. */
function finClubEra(tid,y=sponSeason()){
  const list=G.ownership?.clubs?.[tid]?.successors;
  if(list)for(let i=list.length-1;i>=0;i--)if(list[i].fromYear<=y)return list[i];
  return null;
}
function finClubId(tid,y=sponSeason()){
  return finClubEra(tid,y)?.clubId??'club:'+tid;
}
function finCurrentSeason(tid,y){
  const era=finClubEra(tid);
  return !era||y>=era.fromYear;
}
function finClubReview(tid){
  const s=G.ownership?.clubs?.[tid];
  if(!s)return null;
  if(s.review)return {...s.review};
  const r=s.reviewResult;
  return r&&r.y===sponSeason()-1?{...r}:null;
}
// An ordinary annual draw cannot bypass a binding league review. The draw
// still ends when the selected club qualifies, without changing its odds.
function finReviewEntry(id,y){
  if(WORLD_BUILD>0||G.last?.y!==y||!(y>=finFirstYear()))return null;
  const gap=finGapAtClose(G.last.fins?.[id]?.cash);
  if(gap==null||gap<FIN_REVIEW.watch)return null;
  // A recapitalised predecessor's default never counts against a buyer.
  // Only an actual takeover (':buyer' funds) changes the owner. Extra funds
  // from the same parent and league bridge support keep the streak.
  const s=G.ownership?.clubs?.[id];
  const newOwner=s?.reviewResult?.y===y-1||G.ownership?.capital?.some(c=>c.tid===id&&(c.fy??c.y)===y&&/:buyer$/.test(c.id||''));
  const prev=newOwner||y===finFirstYear()?null:finGapAtClose(finSeasonBook(y-1)?.fins?.[id]?.cash);
  return gap>=FIN_REVIEW.acute||prev>=FIN_REVIEW.watch?{gap,prev}:null;
}
/* Run the ordinary ownership lottery on its existing main stream. The
   independent review is mandatory for every qualifying club, even with
   another team for sale or a takeover talk of its own (that talk becomes
   the improvement plan). Wire, mail and identity use only a keyed stream. */
function finReviewOpen(t,s,entry,y){
  const id=t.id,{gap,prev}=entry,p=s.pending;
  withRng(rngHash('fin-review-open',id,y),()=>{
    const from=ownershipSnapshot(id);
    const r=s.review={id:'review:'+id+':'+y,opened:y,due:y+1,stage:'review',initialGap:gap,previousGap:prev,
      limit:finReviewLimit(gap)};
    if(p&&(p.kind==='acquisition'||p.kind==='crisis'))r.plan={id:p.id,kind:p.kind,y:G.year,d:G.day};
    const reason=gap>=FIN_REVIEW.acute?'한 시즌에 '+money0(FIN_REVIEW.acute)+' 이상':'두 시즌 연속 '+money0(FIN_REVIEW.watch)+' 이상';
    ownershipRecord(id,'review','한 시즌 경영 개선 기간 부여',
      `${reason}의 자금이 부족해 리그가 경영 개선을 요구했습니다. ${finReviewDetail(r)} 예산을 옮겨도 현금은 늘지 않습니다.`,from);
  });
}
function finReviewAnnual(y){
  if(WORLD_BUILD>0||!G.ownership||G.last?.y!==y||!G.last.fins||y<finFirstYear())return;
  for(const t of G.teams){
    const id=t.id,s=G.ownership.clubs[id],f=G.last.fins[id];
    if(!s||s.reviewResult?.y===y||!f)continue;
    const q=s.review;
    if(q){
      // A takeover still unsigned at the deadline does not delay the decision.
      if(y<q.due||!Number.isFinite(f.cash))continue;
      withRng(rngHash('fin-review-close',id,y),()=>finReviewClose(t,s,q,f,y));
      continue;
    }
    const entry=finReviewEntry(id,y);
    if(entry)finReviewOpen(t,s,entry,y);
  }
}
/* Old saves (before 12-18) skipped the review of a club with a takeover talk
   or extra funds from its own parent. Open the missed review once, after the
   annual pass of that settlement, unless a new owner already took over. */
function finReviewMissed(){
  const O=G.ownership,y=G.last?.y;
  if(!(y>=finFirstYear())||!(O.lastAnnual>=y)||!G.last.fins)return;
  for(const t of G.teams){
    const s=O.clubs[t.id];
    if(!s||s.review||s.reviewResult?.y===y||!G.last.fins[t.id])continue;
    if(O.capital?.some(c=>c.tid===t.id&&(c.fy??c.y)>y&&/:buyer$/.test(c.id||'')))continue;
    const entry=finReviewEntry(t.id,y);
    if(entry)finReviewOpen(t,s,entry,y);
  }
}
/* The planned takeover closed before the deadline: the new owner funds the
   shortfall, so the review ends as resolved by acquisition. */
function finReviewAcquired(tid,deal,from,capital){
  const s=G.ownership?.clubs?.[tid],q=s?.review;
  if(!q)return;
  withRng(rngHash('fin-review-acquired',tid,q.id),()=>{
    const t=team(tid),name=tfull(t),debt=loanDebt(tid);
    delete s.review;
    s.reviewResult={id:q.id,y:q.opened,stage:'acquired',gap:q.initialGap,initialGap:q.initialGap,limit:q.limit,
      old:name,name,debt,amount:capital?.amount||0,balance:capital?.cashAfter,from:from.parent,to:s.parent.name,via:deal.id,closedY:G.year,closedD:G.day};
    ownershipRecord(tid,'resolved','경영 심사 종료 · 인수로 해소',
      `개선 계획이던 인수가 ${q.due}년 결산 기한 전에 성사됐습니다. 운영 주체 ${from.parent} → ${s.parent.name}.${capital?' 새 운영 주체가 '+money0(capital.amount)+'을 출자했습니다.':''} 리그는 인수 심사와 대체 구단 공모를 종료합니다. 대출 잔액 ${money0(debt)}과 유효 계약은 승계합니다.`);
  });
}
/* In July the league invites both continuity bids and a fallback operator.
   Neither the tender nor its projections authorise a change before close. */
function finReviewTender(t,s){
  const q=s.review;
  if(!q||q.stage!=='review')return;
  const from=ownershipSnapshot(t.id);
  q.stage='tender';
  ownershipRecord(t.id,'tender','구단 인수 심사와 대체 구단 공모 시작',
    `${q.due}년 결산까지 현금을 확보하면 기존 구단을 유지할 수 있습니다. ${finReviewRules(q)} 유효 계약과 대출, 제재는 승계 조건에 포함합니다.`,from);
}
function finReviewDaily(){
  if(WORLD_BUILD>0||!G.ownership?.clubs)return;
  finReviewMissed();
  for(const t of G.teams){
    const s=G.ownership.clubs[t.id],q=s?.review;
    // The planned talk ended without a takeover: the review goes on as before.
    if(finReviewPlanOn(q)&&s.pending?.id!==q.plan.id)q.plan.end=G.day;
    if(q?.stage==='review'&&G.year===q.due&&G.day>=dnum(q.due,7,1))
      withRng(rngHash('fin-review-tender',t.id,q.due),()=>finReviewTender(t,s));
  }
}
function finReviewClose(t,s,q,f,y){
  // Old saves and date jumps may reach settlement without a July daily tick.
  finReviewTender(t,s);
  const tid=t.id,gap=finGapAtClose(f.cash),before=ownershipSnapshot(tid);
  const result=finReviewResult(q,f.cash);
  if(!result)return;
  const status={id:q.id,y,stage:result,gap,initialGap:q.initialGap,limit:q.limit};
  if(result==='recovered'){
    delete s.review;s.reviewResult=status;
    const text=gap?`현금 부족액이 ${money0(gap)}으로 줄어 기준인 ${money0(FIN_REVIEW.watch)} 미만입니다.`:`기말 현금이 ${money0(f.cash)}으로 회복됐습니다.`;
    ownershipRecord(tid,'recovered','경영 개선 완료 · 기존 구단 유지',
      `${text} 인수 심사와 대체 구단 공모를 종료합니다. 운영 주체와 계약은 그대로입니다.`,before);
    return;
  }
  const replacement=result==='replaced'?finSuccessorName(t,y+1):null;
  if(replacement){
    q.stage='failed';
    ownershipRecord(tid,'bankrupt',`${tfull(t)} 운영 법인 파산 확정`,
      `${y}년 결산 후 현금 부족액 ${money0(gap)}이 기준인 ${money0(q.limit)} 이상입니다. 기존 법인 인수는 무산됐습니다. 리그는 이번 시즌 성적을 확정하고 다음 시즌 참가권을 새 구단에 넘깁니다.`,before);
  }
  ownershipReplace(tid,{id:q.id,fy:y+1,seed:q.id,decision:status,replacement},true);
}
/* Preserve reservations made by expansion clubs, other teams, historic
   names and still-open naming decisions. A long career can exhaust a list. */
const FIN_SUCCESSORS=[
  ['오로라','AU','별','#185475','#67e8d1','#0c253d'],
  ['크라운즈','CR','왕관','#61338b','#ffcb68','#321549'],
  ['알파인스','AL','산','#1b6757','#f0cf82','#0f352d'],
  ['스윙스','SW','배트','#933452','#ffd7ae','#46122e'],
  ['노바스','NV','별','#283e87','#efb750','#121e4b'],
  ['하이랜더스','HL','산','#8a431b','#ffde86','#492310']
];
function finSuccessorName(t,year){
  const E=G.exp,used=new Set();
  for(const u of G.teams){
    for(const x of [u.nick,tnick(u),tfull(u),u.ciPend?.nick])used.add(x);
    for(const x of G.tnames?.[u.id]||[])for(const k of [x.nick,x.abbr,x.disp])used.add(k);
  }
  for(const e of G.evs||[])if(!e.done&&e.k==='rebrand')for(const x of [e.data?.a,e.data?.b])used.add(x);
  for(const x of [E?.nick,E?.pair?.nick])used.add(x);
  const n=FIN_SUCCESSORS.length, start=rngHash('successor',t.id,year)>>>0;
  for(let i=0;;i++){
    const [root,code,emb,c1,c2,c3]=FIN_SUCCESSORS[(start+i)%n];
    const nick=i<n?root:root+(Math.floor(i/n)+1);
    if(used.has(nick)||used.has((t.patchIdentity?.displayCity||t.city)+' '+nick)||ciNameWhy(t.id,{nick}))continue;
    return {nick,logo:{code,emb,c1,c2,c3}};
  }
}
/* The successor assumes the same league slot. The seller's
   restricted grants, penalties, debt, roster and staff are never reset.
   Registration at settlement avoids a vacant club on a scheduled game day. */
function finReviewPayment(q){
  const balance=q.balance??(q.amount-q.gap);
  return `일회성 출자 ${money0(q.amount)} 중 이전 결손 보전 ${money0(q.gap)} · 출자 직후 현금 ${money0(balance)}`;
}
/* The predecessor's emblem, wordmark and symbol stay in its history entry.
   Uploaded images move to archive keys so the image store keeps them; the
   current club then uses the prepared successor logo (or the automatic one). */
const FIN_LOGO_KEYS=[['emb','club:','clubOld:'],['word','clubWord:','clubOldWord:'],['sym','clubSym:','clubOldSym:']];
function finArchiveLogo(t,fy){
  const id=t.id,keep={},img={};
  if(t.logo&&!t.logo.successor)Object.assign(keep,JSON.parse(JSON.stringify(t.logo)));
  else if(t.logo?.successor)for(const k of ['code','emb','c1','c2','c3'])if(t.logo[k]!=null)keep[k]=t.logo[k];
  for(const [k,cur,arc] of FIN_LOGO_KEYS){
    const src=patchImage(cur+id);
    if(!src)continue;
    const key=arc+id+':'+fy;
    if(!patchImageSet(key,src))img[k]=key;
    patchImageSet(cur+id,null);
  }
  return Object.keys(keep).length||Object.keys(img).length?{...keep,...(Object.keys(img).length?{images:img}:{})}:null;
}
function finOldLogoSrc(entry){
  const L=entry?.oldLogo;
  const u=(L?.images?.emb&&patchImage(L.images.emb))||L?.img||'';
  return typeof u==='string'&&/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';
}
function finReviewRegister(t,q,from,capital){
  const id=t.id,s=G.ownership.clubs[id],r=q.decision,y=r.y,fy=y+1,re=q.replacement;
  const old=re?tshort(id,y):tfull(t),prevId=finClubId(id,y);
  if(re){
    if(!clubRebrand(id,{nick:re.nick,successor:true},'운영 법인 파산에 따른 대체 창단'))throw Error('successor name unavailable');
    const oldLogo=finArchiveLogo(t,fy);
    t.logo=re.logo?{...re.logo,successor:1}:undefined;
    if(!t.logo)delete t.logo;
    const entry={fromYear:fy,caseId:q.id,clubId:'club:'+id+':'+fy,oldClubId:prevId,old,name:tfull(t),
      fromParent:from.parentId,parent:s.parent.id,day:G.day};
    if(oldLogo)entry.oldLogo=oldLogo;
    (s.successors=s.successors||[]).push(entry);
    chron('found',`${entry.name} 창단 · ${fy}시즌부터 ${old}의 리그 참가권 승계`,null,id,{source:'successor:'+q.id});
  }
  const name=tfull(t),debt=loanDebt(id);
  delete s.review;
  s.reviewResult={...r,old,name,debt,amount:capital?.amount||0,balance:capital?.cashAfter,from:from.parent,to:s.parent.name};
  const title=re?`${name} 창단 · ${fy}시즌 참가 승인`:`${old} 매각 완료 · 기존 구단 유지`;
  const deal=re?`${old}의 참가권을 ${name}에 배정했습니다. 연고와 선수단을 이어받고, ${y}시즌까지의 성적은 당시 구단 이름으로 남습니다. 창단 특별지명이나 상한 유예는 없습니다.`:
    `현금 부족액 ${money0(r.gap)}이 매각 구간에 해당해 기존 구단을 인수합니다. 이름과 연고, 기록은 유지합니다.`;
  const paid=capital?` ${fy}년 ${finReviewPayment(s.reviewResult)}.`:'';
  ownershipRecord(id,re?'successor':'acquired',title,
    `${deal} 운영 주체 ${from.parent} → ${s.parent.name}. 구단주 ${from.owner} → ${bossOf(id).own.name}.${paid} 유효한 단장·감독·선수 계약과 대출 잔액 ${money0(debt)}, 미결 보상 및 제재를 승계합니다.`,from,ownershipSnapshot(id),capital);
  (G.rescues=G.rescues||[]).push({y,d:G.day,tid:id,k:re?'re':'sale',old:from.owner,nw:bossOf(id).own.name,
    parentFrom:from.parent,parentTo:s.parent.name,capital:capital?.amount||0,source:q.id});
}
