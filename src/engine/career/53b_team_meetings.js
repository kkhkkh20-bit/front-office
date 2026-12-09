/* Meetings are scoped to the club and the relevant market or draft year. */
const TEAM_MEETING_NAMES={review:'시즌 결산 회의',fa:'FA 영입 회의',foreign:'외국인 영입 회의',draft:'신인 드래프트 회의'};
const TEAM_MARKET_DIRECTIONS={power:'장타 보강',pitch:'투수층 보강',defense:'수비 보강',youth:'젊은 선수 확보'};
const TEAM_DRAFT_DIRECTIONS={need:'부족한 포지션 우선',bal:'필요와 평가 균형',best:'스카우트 평가 우선'};
const TEAM_MEETING_SLOTS={SP:'선발',RP:'불펜',C:'포수','1B':'1루','2B':'2루','3B':'3루',SS:'유격',LF:'좌익',CF:'중견',RF:'우익',DH:'지명타자'};

function teamMeetingDepth(tid){
  const roster=playersOf(tid).filter(p=>!p.prospect&&!isAway(p)&&(p.joinY??0)<=sponSeason());
  return Object.keys(TEAM_MEETING_SLOTS).map(slot=>{
    const players=roster.filter(p=>pSlot(p)===slot);
    return {slot,count:players.length,active:players.filter(p=>p.e1!==false).length,players};
  });
}
function teamMeetingProjection(){
  if(WORLD_BUILD||G.unemp)return;
  const tid=G.user,y=G.year, rows={};
  for(const p of playersOf(tid)){
    if(p.prospect||p.joinY>y)continue;
    let w=0, weight=0;
    for(let i=1;i<=3;i++){
      const h=seasonTotal(p,y-i,'1군');
      if(!h)continue;
      const k=4-i;
      w+=k*warOf(h,p); weight+=k;
    }
    if(weight)rows[p.id]=w/weight;
  }
  G.teamPreseason={tid,y,rank:G.proj.indexOf(tid)+1,rows};
}
function teamMeetingFind(kind,y,tid=G.user){
  return G.teamMeetings?.[tid+':'+y+':'+kind]||null;
}
function teamMeetingCreate(kind,y,extra={}){
  if(WORLD_BUILD||G.unemp||teamMeetingFind(kind,y))return null;
  const tid=G.user, id=tid+':'+y+':'+kind, m=G.mgr?.[tid];
  const M={id,kind,y,tid,day:G.day,mgr:m?.id??m?.name,manager:m?.name||'감독실',...extra};
  const all=G.teamMeetings=G.teamMeetings||{};
  for(const key of Object.keys(all))if(all[key].y<y-2)delete all[key];
  all[id]=M;
  mail('운영팀',TEAM_MEETING_NAMES[kind],'감독실·코치진·전력분석팀·스카우트팀이 참석합니다. 회의를 열지 않으면 참모진 기본안대로 진행합니다.',{
    kind:'회의',imp:true,acts:[{l:'회의 열기',a:'teamMeetingOpen',v:id}]
  });
  return M;
}
/* Season review (owner 12-07): each staff member presents one good and one bad point from real season stats, the staff
   recommends two priorities, and the user may change them and the club's 육성 방침. Priorities (pri, else staff rec) feed:
   own FA list order and meeting targets, trade suggestions (tradeSuggest0 slot order), the user's weekly training proposal
   (tpPropose fallback focus) and, when the user picked 유망주 육성 explicitly, next season's owner youth goal (setGoals).
   Display/ordering only for the user club; AI clubs keep their own plan-based needs (parity). Deterministic, no RNG. */
const TEAM_PRIORITIES={
  pen:{l:'불펜 보강',focus:'pit',fx:'FA 목록·추천 트레이드에서 구원 투수를 먼저 찾고, 주간 훈련 기본안이 투구 중점이 됩니다.'},
  rot:{l:'선발 보강',focus:'pit',fx:'FA 목록·추천 트레이드에서 선발 투수를 먼저 찾고, 주간 훈련 기본안이 투구 중점이 됩니다.'},
  power:{l:'장타력 보강',focus:'bat',fx:'FA 목록·추천 트레이드에서 장타자를 먼저 찾고, 주간 훈련 기본안이 타격 중점이 됩니다.'},
  def:{l:'수비 강화',focus:'def',fx:'FA 목록·추천 트레이드에서 수비가 좋은 야수를 먼저 찾고, 주간 훈련 기본안이 수비·주루 중점이 됩니다.'},
  youth:{l:'유망주 육성',focus:null,fx:'FA 목록에서 젊은 선수를 먼저 보고, 직접 고르면 다음 시즌 구단주 목표에 육성 목표(24세 이하 주전급 1명)가 들어갑니다.'}
};
const TEAM_PRI_FA={pen:'pitch',rot:'pitch',power:'power',def:'defense',youth:'youth'};
function teamMeetingLeague(y){
  const N=G.teams.length, T=G.teams.map(()=>({sp:{...ZP},rp:{...ZP},young:0}));
  for(const p of Object.values(G.players)){
    let pa=0,outs=0;
    for(const h of p.hist||[]){
      if(h.src==='import'||h.y!==y||h.lvl!=='1군'||h.y2||h.t==null||!T[h.t])continue;
      if(p.isP){ const X=(h.gs||0)*2>=(h.g||0)?T[h.t].sp:T[h.t].rp; for(const k in X)X[k]+=h[k]||0; }
      if(h.t===p.team){ pa+=h.pa||0; outs+=h.outs||0; }
    }
    if(p.team!=null&&T[p.team]&&p.age<=24&&(pa>=150||outs>=150))T[p.team].young++;
  }
  const A=G.tsArch?.[y];
  return T.map((x,i)=>{
    const b=A?.[i]?.b, pt=A?.[i]?.p, era=o=>o.outs>0?o.er*27/o.outs:null;
    return {tid:i,era:pt&&pt.outs?pt.er*27/pt.outs:era({outs:x.sp.outs+x.rp.outs,er:x.sp.er+x.rp.er}),sera:era(x.sp),rera:era(x.rp),
      ops:b&&b.ab?bRate(b).ops:null,hr:b?b.hr:null,e:b?b.e:null,sb:b?b.sb:null,young:x.young,n:N};
  });
}
/* rank 1 = best. lower:true when a smaller value is better (ERA, errors) */
function teamMeetingRank(L,tid,k,lower){
  const v=L[tid]?.[k]; if(v==null)return null;
  return 1+L.filter(x=>x.tid!==tid&&x[k]!=null&&(lower?x[k]<v:x[k]>v)).length;
}
function teamMeetingStaff(tid){
  const C=coachesOf(tid), m=G.mgr?.[tid], out={};
  if(m)out.mgr={p:'mgr',pid:m.id,name:m.name,age:m.age,role:'감독'};
  for(const k of ['pc','bc','hc']){ const c=C[k]||(k==='pc'?C.bp:k==='bc'?C.ab:null); if(c)out[k]={p:'coach',pid:c.id,name:c.name,age:c.age,role:(CROLE[C[k]?k:k==='pc'?'bp':'ab']||{}).l||'코치'}; }
  const sc=tid===G.user?scoutChief():null; if(sc)out.sc={p:'staff',r:'scout',pid:sc.id,name:sc.name,age:sc.age,role:'스카우트 팀장'};
  const an=tid===G.user?[...(G.analysts||[])].filter(Boolean).sort((a,b)=>(b.skill||0)-(a.skill||0)||String(a.id).localeCompare(String(b.id)))[0]:null;
  if(an)out.an={p:'staff',r:'ana',pid:an.id,name:an.name,age:an.age,role:'전력분석원'};
  return out;
}
function teamMeetingRec(L,tid){
  const r={pen:teamMeetingRank(L,tid,'rera',true),rot:teamMeetingRank(L,tid,'sera',true),power:teamMeetingRank(L,tid,'hr'),def:teamMeetingRank(L,tid,'e',true),youth:teamMeetingRank(L,tid,'young')};
  return Object.keys(TEAM_PRIORITIES).map((k,i)=>({k,v:r[k]??0,i})).sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,2).map(x=>x.k);
}
function teamMeetingReview(y,order){
  if(WORLD_BUILD||G.unemp)return;
  const tid=G.user, pre=G.teamPreseason, has=pre?.y===y&&pre.tid===tid;
  const rows=[];
  if(has)for(const [id,expected] of Object.entries(pre.rows)){
    const p=G.players[id]||(G.arch?.[id]&&archP(G.arch[id]));
    if(!p)continue;
    const h=seasonTotal(p,y,'1군');
    if(!h||(h.pa||0)+(h.outs||0)===0)continue;
    const war=warOf(h,p);
    rows.push({id:p.id,name:p.name,war,expected,delta:war-expected});
  }
  rows.sort((a,b)=>b.delta-a.delta||a.id-b.id);
  const depth=teamMeetingDepth(tid).map(({slot,count,active})=>({slot,count,active}));
  const dev=playersOf(tid).filter(p=>p.age<=24&&!p.prospect&&(p.joinY??0)<=y).flatMap(p=>{
    const h=seasonTotal(p,y,'2군');
    return h?[{id:p.id,name:p.name,slot:pSlot(p),war:warOf(h,p)}]:[];
  }).sort((a,b)=>b.war-a.war||a.id-b.id).slice(0,4);
  const rank=order.findIndex(x=>x.tid===tid)+1;
  const forecast=has?pre.rank:(G.proj||[]).indexOf(tid)+1;
  const L=teamMeetingLeague(y), me=L[tid]||{}, rk=(k,lo)=>teamMeetingRank(L,tid,k,lo), N=G.teams.length;
  const rec=G.sea?.rec?.[tid], best=isP=>{
    const c=playersOf(tid).map(p=>({p,h:seasonTotal(p,y,'1군')})).filter(x=>x.h&&x.p.isP===isP&&(isP?x.h.outs>=60:x.h.pa>=150));
    return c.map(x=>({name:x.p.name,war:warOf(x.h,x.p)})).sort((a,b)=>b.war-a.war||a.name.localeCompare(b.name))[0]||null;
  };
  const S=teamMeetingStaff(tid), f2=v=>v==null?null:v.toFixed(2), f3=v=>v==null?null:v.toFixed(3).replace(/^0/,''), n=(v,u)=>v==null?null:v+u;
  const ranked=(label,v,r)=>v==null?'':label+' '+v+(r?' · 리그 '+r+'위':'')+'.';
  const top=r=>r!=null&&r<=Math.ceil(N/3), low=r=>r!=null&&r>N-Math.ceil(N/3);
  const say=[], line=(...a)=>a.filter(Boolean).join(' ');
  const thin=[...depth].filter(x=>x.slot!=='DH').sort((a,b)=>a.active/(a.slot==='SP'?5:a.slot==='RP'?7:1)-b.active/(b.slot==='SP'?5:b.slot==='RP'?7:1)||a.count-b.count)[0];
  if(S.mgr){
    const res=rank+'위'+(rec&&G.sea?.y===y&&rec.w+rec.l>0?'('+rec.w+'승 '+rec.l+'패'+(rec.t?' '+rec.t+'무':'')+')':'');
    const g=forecast&&rank<forecast?'정규시즌 '+res+' · 개막 예상 '+forecast+'위보다 '+(forecast-rank)+'계단 위입니다.':'정규시즌 '+res+'로 마쳤습니다.';
    const b=forecast&&rank>forecast?'개막 예상 '+forecast+'위에 못 미쳤습니다.':thin?TEAM_MEETING_SLOTS[thin.slot]+' 자리가 얇습니다(1군 '+thin.active+'명 · 전체 '+thin.count+'명).':'';
    say.push({...S.mgr,good:g,bad:b});
  }
  if(S.pc){
    const rs=rk('sera',true), rr=rk('rera',true), bp=best(true), penWorse=(rr??0)>=(rs??0);
    const g=line(top(rs)?ranked('선발 평균자책',f2(me.sera),rs):'',bp?bp.name+' 1군 WAR '+bp.war.toFixed(2)+'로 마운드를 이끌었습니다.':ranked('팀 평균자책',f2(me.era),rk('era',true)));
    const b=penWorse?ranked('불펜 평균자책',f2(me.rera),rr):ranked('선발 평균자책',f2(me.sera),rs);
    say.push({...S.pc,good:g,bad:b&&line(b,penWorse?'경기 후반이 흔들렸습니다.':'선발이 일찍 무너진 경기가 많았습니다.')});
  }
  if(S.bc){
    const ro=rk('ops'), rh=rk('hr'), bh=best(false);
    const g=line(top(ro)?ranked('팀 OPS',f3(me.ops),ro):'',bh?bh.name+' 1군 WAR '+bh.war.toFixed(2)+'로 타선의 중심이었습니다.':'');
    const b=(rh??0)>=(ro??0)?line(ranked('홈런',n(me.hr,'개'),rh),me.hr!=null?'한 방이 부족했습니다.':''):line(ranked('팀 OPS',f3(me.ops),ro),'출루와 연결이 아쉬웠습니다.');
    say.push({...S.bc,good:g,bad:b});
  }
  if(S.hc&&me.e!=null){
    const re=rk('e',true), rsb=rk('sb');
    const g=top(re)?line(ranked('실책',n(me.e,'개'),re),'수비가 안정적이었습니다.'):ranked('도루',n(me.sb,'개'),rsb);
    const b=!top(re)?line(ranked('실책',n(me.e,'개'),re),'내야 기본기부터 다시 잡아야 합니다.'):low(rsb)?line(ranked('도루',n(me.sb,'개'),rsb),'주루가 소극적이었습니다.'):'';
    say.push({...S.hc,good:g,bad:b});
  }
  if(S.sc){
    const need=draftNeed(tid), G0={C:'포수',IF:'내야',OF:'외야',SP:'선발',RP:'불펜'}, gap=Object.entries(need).sort((a,b)=>b[1]-a[1])[0];
    const g=dev.length?dev.slice(0,2).map(x=>x.name+'('+(TEAM_MEETING_SLOTS[x.slot]||x.slot)+', 2군 WAR '+x.war.toFixed(2)+')').join(' · ')+'가 2군에서 자랐습니다.':'2군에서 눈에 띄게 자란 24세 이하 선수는 없었습니다.';
    const b=gap&&gap[1]>=1?'26세 이하 '+G0[gap[0]]+' 자원이 모자랍니다. 다음 드래프트에서 챙겨야 합니다.':'1군 주전급으로 자란 24세 이하 선수가 '+(me.young??0)+'명입니다.';
    say.push({...S.sc,good:g,bad:b});
  }
  if(S.an){
    const o=rows.filter(x=>x.delta>0)[0], u=rows.filter(x=>x.delta<0).slice(-1)[0];
    const g=o?o.name+' 예상 WAR '+o.expected.toFixed(2)+' → 실제 '+o.war.toFixed(2)+'로 기대를 넘었습니다.':'개막 전 예측과 비교할 선수가 없습니다.';
    const b=u?u.name+' 예상 '+u.expected.toFixed(2)+' → 실제 '+u.war.toFixed(2)+'로 기대에 못 미쳤습니다.':'';
    say.push({...S.an,good:g,bad:b});
  }
  teamMeetingCreate('review',y,{rank,forecast,depth,dev,over:rows.filter(x=>x.delta>0).slice(0,3),
    under:rows.filter(x=>x.delta<0).reverse().slice(0,3),say,rec:teamMeetingRec(L,tid),lg:{era:me.era,sera:me.sera,rera:me.rera,ops:me.ops,hr:me.hr,e:me.e}});
}
/* review in force: this season's (after it ends) or last season's, user club only */
function teamMeetingReviewNow(tid=G.user){
  if(G.unemp||tid!==G.user)return null;
  return teamMeetingFind('review',G.year,tid)||teamMeetingFind('review',G.year-1,tid);
}
function teamMeetingPriorities(tid=G.user){
  const M=teamMeetingReviewNow(tid);
  if(!M||!Array.isArray(M.rec))return [];
  return (M.pri||M.rec).filter(k=>TEAM_PRIORITIES[k]);
}
function teamMeetingPriorityFit(p,k){
  if(k==='pen')return p.isP&&!isSPr(p)?6:0;
  if(k==='rot')return p.isP&&isSPr(p)?6:0;
  return TEAM_PRI_FA[k]?teamMeetingMarketFit(p,TEAM_PRI_FA[k]):0;
}
/* trade suggestion slots for the priorities (power: weakest corner/outfield bat, def: weakest up-the-middle glove) */
function teamMeetingTradeSlots(){
  const P=teamMeetingPriorities(); if(!P.length)return [];
  const rk=slotRanks(G.user), worst=L=>[...L].sort((a,b)=>rk[b].rank-rk[a].rank)[0];
  return [...new Set(P.map(k=>k==='pen'?'RP':k==='rot'?'SP':k==='power'?worst(['1B','3B','LF','RF']):k==='def'?worst(['C','SS','2B','CF']):null).filter(Boolean))];
}
/* weekly training proposal fallback focus for the user's club (76b tpPropose) */
function teamMeetingTrainFocus(tid){
  if(WORLD_BUILD||G.unemp||tid!==G.user)return null;
  const k=teamMeetingPriorities(tid).find(x=>TEAM_PRIORITIES[x].focus);
  return k?{f:TEAM_PRIORITIES[k].focus,w:'시즌 결산 회의 우선순위('+TEAM_PRIORITIES[k].l+')에 맞춥니다'}:null;
}
/* owner youth goal: only when the user picked 유망주 육성 in last season's review */
function teamMeetingYouthGoal(){
  if(G.unemp)return false;
  const M=teamMeetingFind('review',G.year-1);
  return !!(M&&Array.isArray(M.pri)&&M.pri.includes('youth'));
}
function teamMeetingMarket(kind,y){
  if(WORLD_BUILD||G.unemp||teamMeetingFind(kind,y))return;
  const D=teamMeetingDepth(G.user), m=G.mgr?.[G.user];
  const ratio=x=>x.active/(x.slot==='SP'?5:x.slot==='RP'?7:1);
  const eligible=D.filter(x=>x.slot!=='DH');
  const slots=(m?.pen??50)>=63?eligible.filter(x=>x.slot==='SP'||x.slot==='RP'):eligible;
  const wish=slots.sort((a,b)=>ratio(a)-ratio(b)||a.count-b.count)[0].slot;
  const end=kind==='fa'?dnum(y+1,1,25):null;
  teamMeetingCreate(kind,y,{wish,end});
}
function teamMeetingActive(M){
  if(!M||M.tid!==ME())return false;
  if(M.kind==='review')return G.year===M.y||G.year===M.y+1&&G.day<G.cal.open;
  if(M.kind==='draft')return M.y===G.year&&G.day<G.cal.draft;
  if(M.kind==='fa')return M.y===G.fa?.y0&&!G.fa.closed&&G.day<M.end;
  if(M.kind==='foreign')return M.y===sponSeason()-1&&G.day<teamMeetingForeignEnd(M.y);
  return false;
}
function teamMeetingForeignEnd(y){
  return G.cal?.y===y+1?G.cal.open:dnum(y+1,3,25);
}
const TEAM_DRAFT_PROFILES={HS:'고졸 원석 우선',COL:'대졸·즉시 전력 우선',any:'유형 무관'};
const TEAM_FA_SHORT_MAX=5, TEAM_FA_MAX_LV=[0,10,20];
/* value forms: review 'p1:pen' / 'p2:def' / 'pol:grow'; fa/foreign '<direction>' / 'sl:<pid>' / 'max:<pid>:<lv>'; draft '<need|bal|best>' / 'prof:<HS|COL|any>' */
function teamMeetingChoose(id,value){
  const M=G.teamMeetings?.[id];
  if(!teamMeetingActive(M)||typeof value!=='string')return false;
  if(M.kind==='review'){
    const [k,v]=value.split(':');
    if(!Array.isArray(M.rec))return false;
    if(k==='pol'){ if(!TRNPOL[v])return false; trnPolSet(v); M.pol=v; return true; }
    if(k!=='p1'&&k!=='p2'||!TEAM_PRIORITIES[v])return false;
    const P=(M.pri||M.rec||[]).slice(0,2), i=k==='p1'?0:1;
    if(P[1-i]===v)P[1-i]=P[i];
    P[i]=v; M.pri=P.filter(Boolean);
    return true;
  }
  if(M.kind==='fa'&&value.startsWith('sl:'))return teamMeetingShortToggle(M,+value.slice(3));
  if(M.kind==='fa'&&value.startsWith('max:')){ const [,pid,lv]=value.split(':'); return teamMeetingShortMax(M,+pid,+lv); }
  if(M.kind==='draft'&&value.startsWith('prof:')){ const v=value.slice(5); if(!TEAM_DRAFT_PROFILES[v])return false; M.prof=v==='any'?null:v; return true; }
  const choices=M.kind==='draft'?TEAM_DRAFT_DIRECTIONS:TEAM_MARKET_DIRECTIONS;
  if(!Object.hasOwn(choices,value))return false;
  M.choice=value;
  return true;
}
/* FA shortlist (pre-FA meeting): approving registers the club's interest the same way 관심 등록 does (faRzInt, also used by AI interest),
   and the per-target max is a self-limit on the user's own offers (faUserBlock). Never below a live offer already made. */
function teamMeetingShortBase(p){ return p?.ask?.annual||p?.sal||MIN_SAL; }
function teamMeetingShortMax(M,pid,lv){
  const S=M.short?.[pid], p=G.players[pid];
  if(!S||!p||!TEAM_FA_MAX_LV.includes(lv))return false;
  const live=faOfferLive(pid)?G.fa.offers[pid].annual:0;
  S.lv=lv; S.max=Math.max(round5(S.base*(1+lv/100)),live);
  return true;
}
function teamMeetingShortToggle(M,pid){
  const p=G.players[pid];
  if(!p||p.team!=null||!G.fa?.pool?.includes(pid))return false;
  const S=M.short=M.short||{};
  if(S[pid]){ delete S[pid]; return true; }
  if(Object.keys(S).length>=TEAM_FA_SHORT_MAX)return false;
  S[pid]={base:teamMeetingShortBase(p),lv:10,max:0};
  teamMeetingShortMax(M,pid,10);
  if(!G.fa.rz?.it?.[pid]?.[G.user])faRzInt(pid);
  return true;
}
function teamMeetingFaShort(){
  const M=teamMeetingFind('fa',G.fa?.y0);
  return M&&M.short&&teamMeetingActive(M)?M:null;
}
function teamMeetingFaMax(pid){
  const M=teamMeetingFaShort();
  return M&&M.short[pid]?M.short[pid].max:null;
}
function teamMeetingFaBlock(p,o){
  const mx=teamMeetingFaMax(p?.id);
  return mx!=null&&o&&(o.annual||0)>mx?'FA 영입 회의에서 정한 상한(연 '+money(mx)+')을 넘습니다. 회의에서 상한을 올리면 제시할 수 있습니다.':'';
}
function teamMeetingMarketPlan(kind){
  if(G.unemp)return null;
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y);
  return M?.choice&&teamMeetingActive(M)?M:null;
}
function teamMeetingMarketFit(p,choice){
  if(choice==='pitch')return p.isP?6:0;
  if(choice==='youth')return clamp((30-p.age)*1.3,0,6);
  if(p.isP)return 0;
  const v=choice==='power'?p.r.pow:choice==='defense'?fieldV(p,p.pos):40;
  return clamp(((v??50)-40)*.17,0,6);
}
/* own FA list order: approved shortlist first, then the meeting direction, else the season-review priorities. No meeting data: unchanged */
function teamMeetingFaIds(ids){
  const M=teamMeetingMarketPlan('fa'), SL=teamMeetingFaShort()?.short||{}, P=M?[]:teamMeetingPriorities();
  if(!M&&!P.length&&!Object.keys(SL).length)return ids;
  const fit=p=>!p?0:M?teamMeetingMarketFit(p,M.choice):P.reduce((s,k,i)=>s+teamMeetingPriorityFit(p,k)*(i?.5:1),0);
  return ids.map((id,i)=>({id,i,s:SL[id]?1:0,fit:fit(G.players[id])}))
    .sort((a,b)=>b.s-a.s||(b.fit-b.i*.12)-(a.fit-a.i*.12)||a.i-b.i).map(x=>x.id);
}
function teamMeetingScoutMarket(M){
  const isFA=M.kind==='fa';
  const ids=isFA&&G.fa?.y0===M.y?G.fa.pool:isFA?[]:G.fmarket||[];
  const roster=teamMeetingDepth(M.tid);
  const choice=M.choice, P=isFA?teamMeetingPriorities(M.tid):[];
  const candidates=ids.map(id=>G.players[id]).filter(p=>p&&p.team==null&&(isFA||fKnows(M.tid,p))&&
    (!choice||teamMeetingMarketFit(p,choice)>0));
  return candidates.map(p=>{
    const slot=pSlot(p), players=roster.find(x=>x.slot===slot)?.players||[];
    const current=players.map(q=>{ const h=seasonTotal(q,M.y,'1군'); return {q,has:!!h,war:h?warOf(h,q):0}; })
      .sort((a,b)=>Number(b.has)-Number(a.has)||b.war-a.war)[0];
    const rec=seasonTotal(p,M.y,'1군'), prior=p.prev;
    const comp=isFA&&p.faFrom!=null&&p.faFrom!==M.tid?Math.round((p.faPrevSal??p.sal??0)*((COMP[p.faGrade]||{}).cash||0)):0;
    return {id:p.id,name:p.name,slot,current,war:rec?warOf(rec,p):null,
      foreignLine:prior&&(p.isP&&prior.outs?('평균자책 '+((prior.er||0)*27/prior.outs).toFixed(2)):
        !p.isP&&prior.ab?('OPS '+bRate(prior).ops.toFixed(3)):''),
      ask:isFA&&p.ask?{years:p.ask.years,annual:p.ask.annual}:null,comp,grade:p.faGrade||null,age:p.age,
      score:(scoutReport(p).cur??0)+teamMeetingMarketFit(p,choice)+(slot===M.wish?3:0)+P.reduce((s,k,i)=>s+teamMeetingPriorityFit(p,k)*(i?.25:.5),0)};
  }).sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,8);
}
/* budget lines for the FA meeting: same numbers as the FA screen (19d three budgets) and the cap (capInfo) */
function teamMeetingFaBudget(tid=G.user){
  const ci=capInfo(tid), s=b3Left(tid,'s'), pl=b3Left(tid,'p');
  return {sign:s==null?spendable(tid):s,pay:pl,cap:ci.cap-ci.pay,used:G.fa?.outN?.[tid]||0,lim:G.fa?.cap??null};
}
function teamMeetingSigning(kind,p,tid){
  if(WORLD_BUILD||tid!==ME())return;
  const y=kind==='fa'?G.fa?.y0:sponSeason()-1, M=teamMeetingFind(kind,y,tid);
  if(M&&!M.resolved&&pSlot(p)===M.wish)M.fulfilled=true;
}
function teamMeetingMarketFinish(M){
  if(!M||M.resolved||M.tid!==ME())return;
  M.resolved=true;
  const m=G.mgr?.[M.tid];
  if(!M.choice||M.fulfilled||!m||(m.id??m.name)!==M.mgr)return;
  m.rel=clamp((m.rel??65)-2,0,100);
  mail('감독실',TEAM_MEETING_NAMES[M.kind]+' 후속 보고',
    TEAM_MEETING_SLOTS[M.wish]+' 보강 없이 시장 일정을 마쳤습니다. 감독이 아쉬움을 전했습니다.',{kind:'회의'});
}
function teamMeetingDaily(day){
  if(WORLD_BUILD||G.unemp)return;
  const y=G.year, w=sponSeason()-1;
  if(day===G.cal.draft-7)teamMeetingCreate('draft',y);
  if(G.last?.y===w&&day>=dnum(w,11,28)&&day<teamMeetingForeignEnd(w))teamMeetingMarket('foreign',w);
  if(G.fa?.closed||day>=dnum(w+1,1,25))teamMeetingMarketFinish(teamMeetingFind('fa',w));
  if(day===G.cal.open)teamMeetingMarketFinish(teamMeetingFind('foreign',y-1));
}
/* user draft philosophy (pre-draft meeting): need weight (need full, bal half, best none) + player profile. null = no meeting decision:
   the old board (draftVal) and auto pick (draftUserScore) stay as they were */
function teamMeetingDraftNeed(tid){
  if(WORLD_BUILD||tid!==ME())return null;
  const M=teamMeetingFind('draft',G.draft&&!G.draft.done?G.draft.y:G.year,tid);
  if(!M||!M.choice&&!M.prof)return null;
  const w=M.choice==='need'?draftNeed(tid):M.choice==='bal'?Object.fromEntries(Object.entries(draftNeed(tid)).map(([k,v])=>[k,v*.5])):{};
  return {w,prof:M.prof||null};
}
function teamMeetingDraftScore(p,rp,need){
  const w=need?.w||need||{};
  return draftVal(rp,p)+(w[dGrp(p)]||0)+(need?.prof&&draftFit(p,need.prof)?2.5:0);
}
/* scouting director's two boards: best available vs need-weighted (same draftVal as the board) */
function teamMeetingDraftBoards(tid=G.user){
  const need=draftNeed(tid), L=draftBoardPool().map(p=>({p,rp:scoutReport(p)})).map(x=>({...x,v:draftVal(x.rp,x.p),n:need[dGrp(x.p)]||0}));
  const by=(A,f)=>[...A].sort((a,b)=>f(b)-f(a)||a.p.id-b.p.id);
  const gaps=Object.entries(need).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const short=by(L.filter(x=>gaps.includes(dGrp(x.p))),x=>x.v+x.n).slice(0,5); /* need board: short groups first, then need-weighted */
  return {best:by(L,x=>x.v).slice(0,5),need:[...short,...by(L,x=>x.v+x.n).filter(x=>!short.includes(x))].slice(0,5),gaps};
}
