/* 기자 성향별 가상 투표 모형.
   기자별 기록 비중과 이정표 비중이 다르다. */
/* DRS 12-12: fielding merit for a Golden Glove position from the season's tracked defense (46d dzSeason rows at that position, OF = LF+CF+RF).
   Mean of OAA and DRS (both runs-scale, league 0 per position), /12 and capped. Same for every club; no tracked line (world build, old seasons) gives 0. */
function ggDefense(h,pos){ if(!h||pos==='P'||pos==='DH')return null; const d=dzSeason(h); if(!d)return null; const R=d.rows.filter(r=>r.pos===pos||pos==='OF'&&BP_OF[r.pos]); if(!R.length)return null;
  const oaa=R.reduce((s,r)=>s+r.oaa,0), drs=R.reduce((s,r)=>s+r.drs,0); return {oaa,drs,v:clamp((oaa+drs)/2/12,-1.2,1.8)}; }
function ggCandidate(x,pos){
  const {p,h}=x,rate=p.isP?pRate(h):bRate(h);
  const record=p.isP?(h.w||0)*.045+(h.sv||0)*.025+(h.hld||0)*.008+(h.so||0)*.002+clamp(5-rate.era,-2,4)*.25:(h.hr||0)*.055+(h.rbi||0)*.008+(h.h||0)*.004+(h.sb||0)*.008+clamp(rate.avg-.25,-.1,.15)*10;
  const milestones=[];let milestone=0;
  const mark=(yes,n,v)=>{if(yes){milestones.push(n);milestone+=v;}};
  if(p.isP){mark((h.w||0)>=20,'20승',1.6);mark((h.so||0)>=200,'200탈삼진',.5);mark((h.sv||0)>=40,'40세이브',.8);}
  else{mark((h.h||0)>=200,'200안타',1.5);mark((h.hr||0)>=40,'40홈런',.8);mark((h.hr||0)>=30&&(h.sb||0)>=30,'30홈런·30도루',1.1);}
  const tt=awTeamOf(p,h); /* 성적을 낸 구단: MVP 후보(awCand)와 같은 기준(검수 11-08) */ let rank=5;try{rank=G.ps.order.findIndex(t=>t.tid===tt);}catch(e){}
  const gd=ggDefense(h,pos), merit={war:x.w,record,milestone}; if(gd)merit.def=+gd.v.toFixed(3);
  if(WORLD_BUILD)Object.assign(merit,{domestic:p.foreign?0:.25,team:rank>=0&&rank<3?.2:0});
  return {id:p.id,name:p.name,t:awClub(p,h),line:statLine(h,p),w:+x.w.toFixed(1),s:x.w*.65+record+milestone+(merit.def||0)*.9+(merit.domestic||0)+(merit.team||0),merit,milestones,pos,v:0,...(gd?{oaa:+gd.oaa.toFixed(1),drs:+gd.drs.toFixed(1)}:{})};
}
function ggReporterVote(cands,voters,seats,y){
  cands.forEach(c=>c.v=0);const ballots=[];
  for(let i=0;i<voters;i++){
    const key='ggReporter'+y+':'+i,warW=.45+u01(key,'war')*.5,recordW=.65+u01(key,'record')*.7,mileW=.7+u01(key,'mile')*.7;
    const scored=cands.map(c=>{const m=c.merit||{war:c.s,record:0,milestone:0,domestic:0,team:0};const u=clamp(u01(key,c.id),.00001,.99999),noise=-Math.log(-Math.log(u))*.85;const defW=m.def ? .5+u01(key,'def')*.8 : 0;return {c,s:m.war*warW+m.record*recordW+m.milestone*mileW+(m.def||0)*defW+(WORLD_BUILD?m.domestic*(.5+u01(key,'local'))+m.team:0)+noise};});
    scored.sort((a,b)=>b.s-a.s||a.c.id-b.c.id);const picks=scored.slice(0,Math.min(seats,cands.length)).map(x=>x.c.id);
    for(const x of scored.slice(0,picks.length))x.c.v++;ballots.push(picks);
  }
  cands.sort((a,b)=>b.v-a.v||b.s-a.s||a.id-b.id);return ballots;
}
/* 전망 기사에는 비공개 득표를 사용하지 않는다. */
function ggPublicRace(A){
  return awSets(A).flatMap(S=>Object.entries(S.cand.gg||{}).map(([pos,C])=>({pos,lg:awLgTag(A,S),candidates:[...C].sort((a,b)=>b.s-a.s||a.id-b.id).slice(0,pos==='OF'?5:2).map(c=>({id:c.id,name:c.name,t:c.t,line:c.line,milestones:c.milestones||[]}))})));
}
function ggVotingDaily(){
  for(const y of Object.keys(G.awards||{}).map(Number).sort((a,b)=>a-b)){const A=G.awards[y];if(!A||!A.pend?.gg)continue;awardScheduleFix(A,y);const V=A.ggVote;if(!V||G.day<V.start)continue;
  V.received=Math.min(V.voters,Math.max(0,Math.floor(V.voters*(G.day-V.start+1)/(V.end-V.start+1))));
  V.news=V.news||{};const stages=[];if(!V.news.start)stages.push('start');if(G.day>=V.end&&!V.news.closed)stages.push('closed');else if(G.day<V.end&&G.day>=V.start+5&&!V.news.mid)stages.push('mid');for(const stage of stages){
  V.news[stage]=G.day;const race=ggPublicRace(A);
  const text=race.map(x=>`${x.lg||''}${x.pos==='P'?'투수':x.pos==='OF'?'외야수':POSS[x.pos]||x.pos}: ${x.candidates.map(c=>`${c.name}(${tshort(c.t)})${c.milestones.length?' · '+c.milestones.join('·'):''}`).join(', ')}`).join('\n');
  const title=stage==='closed'?`${A.y} 골든글러브 기자단 투표 마감`:stage==='mid'?`${A.y} 골든글러브 기자단 투표 진행 중… 유력 후보는`: `${A.y} 골든글러브 기자단 투표 시작`;
  const publish=()=>news('분석',title,`기자 ${V.voters}명이 포지션별로 투표합니다. 외야수는 기자 한 명이 서로 다른 세 명을 고릅니다. 수상자는 ${awDateText(A.days.gg,A.y)}에 발표합니다.\n\n유력 후보 전망\n${text}\n\nWAR와 주요 타격·투구 기록, 수비 추적 기록(OAA·DRS), 200안타·20승 같은 이정표를 함께 본 전망입니다. 실제 득표와 다를 수 있습니다.`,0,{tid:G.user});if(A.days.gg>dnum(A.y,12,9))withRng(A.y*1009+({start:1,mid:2,closed:3})[stage],publish);else publish();
  }}
}
