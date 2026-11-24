/* Prospective staff agreements: current contracts and abilities are never repriced.
   Scarcity is already represented by market generation and actual rival offers.
   These floors price exceptional new candidates and voluntary new agreements. */
function staffMarketSal(kind,s,base=s?.sal||0){ if(WORLD_BUILD||!s)return base; let floor=0;
  if(kind==='scout')floor=s.skill>=5?500:s.skill>=4?270:0;
  else if(kind==='analyst')floor=s.skill>=5?340:s.skill>=4?180:0;
  else if(kind==='coach'){const a=s.sk||45,b=s.dv||45,q=a+b,m=Math.max(a,b);if(q>=128||m>=72)floor=180+Math.max(0,q-128)*10+Math.max(0,m-72)*5;}
  else if(kind==='mgr')floor=(s.tac||0)>=74&&(s.fame||0)>=80?950:(s.tac||0)>=74||(s.fame||0)>=80?700:0;
  return round5(Math.max(base,floor)); }
function staffPriceNew(s,kind){ if(s&&!WORLD_BUILD&&(G.gmSinceD==null||G.day>G.gmSinceD))s.sal=staffMarketSal(kind,s);return s; }
function staffRenewPrice(kind,s,base){return WORLD_BUILD?base:staffMarketSal(kind,s,Math.max((s.sal||0)+5,base));}
/* The real annual payroll, including signed future arrivals, is the operating
   reserve for NEW agreements. It is not charged here: daily/annual books remain
   the sole wage payment path. No new ledger, stipend or hidden cash is created. */
function staffWageAt(s,y=sponSeason()){return s&&(s.yrs||0)>0&&(s.cs??G.year)<=y&&(s.ce??ctEndY(s))>=y?s.sal||0:0;}
function staffPayrollAt(tid,y){if(y==null)return Math.max(staffPayrollAt(tid,sponSeason()),staffPayrollAt(tid,G.year+1));const own=tid===ME(),L=G.lgStaff?.[tid],C=Object.values(G.coach?.[tid]||{}).concat(axOf(tid)),M=G.mgr?.[tid];
  const sc=own?G.scouts||[]:L?.sc||[],an=own?G.analysts||[]:L?.an||[];
  return sum(C.map(s=>staffWageAt(s,y)))+staffWageAt(M,y)+sum(sc.map(s=>s.sal||0))+sum(an.map(s=>s.sal||0)); }
/* Development/recruitment reserves see actual staff obligations before investing.
   All actual coach contracts are reserved here, including development hires;
   their former per-hire reservation is not added again in aiDevReserve. */
function staffOperatingReserve(tid){return WORLD_BUILD?0:staffPayrollAt(tid);}
/* Quotes are pure apart from the existing budget's one-time support lock.
   Use budget0, not cached UI budget, so a bulk agreement cannot reuse old room.
   The user's unsettled cash books and AI's paid cash use their existing paths. */
function staffAvailable(tid){const t=team(tid);if(!t)return -Infinity; if(tid===ME()&&!t.indie){const b=budget0();return (t.cash||0)+Math.max(0,b.roomGoal)+Math.min(0,b.roomCap)-(t.faBDue||0)-(typeof faCompReserve==='function'?faCompReserve(tid):0)-champFundReserve(tid);}
  let v=spendable(tid);if(tid===ME()){const S=G.spend||{};v-=(S.etc||0)-(S.trC||0)+(S.dev||0)+(S.fan||0)+(S.coach||0)+(S.sev||0)-(S.devRef||0)-(S.fanIn||0);}return v; }
function staffFundsWhy(tid,sal,out=0,upfront=0){if(WORLD_BUILD)return '';if(!Number.isFinite(sal)||sal<0||!Number.isFinite(upfront)||upfront<0)return '직원 계약 조건을 다시 확인하세요.';
  const room=staffAvailable(tid),annual=Math.max(0,...[sponSeason(),G.year+1].map(y=>staffPayrollAt(tid,y)-Math.max(0,typeof out==='object'?staffWageAt(out,y):out||0)+sal)),other=tid!==ME()&&typeof aiMarketAnnual==='function'?aiMarketAnnual(team(tid))+sum((team(tid).devSalary?.players||[]).map(id=>G.players[id]?.team===tid?G.players[id].sal||0:0)):0;
  return room+1e-6<annual+upfront+other?`직원 계약 자금이 부족합니다. 스태프 연간 연봉 ${money(annual)}${upfront?` · 계약 정산·보상금 ${money(upfront)}`:''}과 이미 약속한 지출을 감당할 여유가 필요합니다.`:''; }
/* Called before the date crosses a rival-offer deadline, including direct
   processDay callers. Existing retain/release actions are the decision surface.
   Delegated scout/analyst replies keep their explicit existing authority. */
function stRaidStale(r,s){if(!s||!team(r.tid))return '이미 끝난 제안입니다.';if(!staffMoveOpen())return STAFF_MOVE_WHY_ST;if(staffSignedThisYear(s))return STAFF_NEW_WHY(s);return stAiFits(r.tid,r.sal)?'':'그 구단이 연간 연봉을 감당할 여유가 없습니다.';}
function staffRaidBlock(){if(WORLD_BUILD||G.unemp||!staffMoveOpen())return '';for(const r of G.cmRaid||[]){if(!cmOurs(r)||r.exp>G.day)continue;const c=cmMine(r);if(c&&!cmRaidStale(r,c))return `${c.name} 코치의 타 구단 영입 제안에 답할 기한입니다. 소식함에서 붙잡거나 보내 줄지 먼저 정하세요.`;}
  if(!autoOn('raid'))for(const r of G.stRaid||[]){if(r.exp>G.day)continue;const s=(r.k==='sc'?G.scouts||[]:G.analysts||[]).find(s=>s.id===r.id);if(s&&!stRaidStale(r,s))return `${s.name} ${r.k==='sc'?'스카우트':'분석원'}의 타 구단 영입 제안에 답할 기한입니다. 소식함에서 붙잡거나 보내 줄지 먼저 정하세요.`;}return ''; }
