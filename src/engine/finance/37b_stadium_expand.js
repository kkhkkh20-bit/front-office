/* ===== 관중석 증설(증축) =====
   사용자 11-15: "경기장 증축은 안 되나요? 수용 인원 늘려서 티켓값 좀 더 받고 싶은데."
   실제 KBO 구장은 시 소유라 좌석을 늘리려면 시와 합의해야 하고, 공사는 주로 비시즌에 한다. 게임에서는
   1) 명분: 지난 시즌(또는 올해 홈 36경기 이상) 좌석 점유율 85% 이상이거나 매진이 홈경기의 30% 이상이어야 시가 검토한다
   2) 시 협의 45일: 지역 관계·구단주 신뢰·연고 시장·점유율로 성사 가능성이 정해진다. 결렬되면 180일 뒤 다시
   3) 합의하면 다음 공사 기간(10월~2월) 안에 착공: 공사비의 40%는 시, 60%는 구단(보유 현금, 모기업 구단은 구단주 지원 여유)
   4) 시 인허가(지역 관계 따라 30~120일) 뒤 공사. 공사가 시즌과 겹치면 그 구역 좌석을 막는다
   5) 완공: 수용 인원이 늘고 유지비가 붙는다. 관중 수요는 원래 좌석 기준이라 늘린 자리는 원래 구장이 넘칠 때만 찬다(37_stadium attOf)
   한도: 구장당 두 번, 일반 구장 2만5천 석·돔 1만9천 석(지붕 구조)·초대형 신구장 3만 석까지. 개장 3년 안 된 구장은 설계대로 쓴다. 신구장을 지으면 새로 센다.
   AI 구단도 같은 함수·같은 조건으로 추진한다(stadXpAI). 비용·좌석 수는 게임 설정 근사치(실측 근거 없음) */
const STADX=[
  {k:'of',l:'외야 관중석 증설',seats:1500,c:7000,days:110,close:800,up:60,d:'외야 뒤편에 좌석을 놓습니다. 공사가 짧아 비시즌 안에 끝나기 쉽습니다.'},
  {k:'up',l:'내야 상단 증설',seats:3000,c:15000,days:220,close:2000,up:130,d:'내야 위에 상단 관중석을 올립니다. 공사가 길어 시즌 초반과 겹치기 쉽습니다.'}];
const STADX_K=Object.fromEntries(STADX.map(x=>[x.k,x]));
const STADX_RULE={max:25000,domeMax:19000,megaMax:30000,n:2,occ:.85,so:.3,city:.4,talk:45,retry:180,trust:40,minAge:3};
function stadXpSeats(S,d){ let x=S.xp||0; const q=S.xq, X=q&&STADX_K[q.k]; if(X&&q.stage==='build'){ if(d>=q.done)x+=X.seats; else if(d>=q.pm)x-=X.close; } return x; } /* 완공일부터 늘고, 인허가가 끝나 공사하는 동안은 그 구역을 막는다 */
function stadXpUpAt(S,d){ const q=S&&S.xq, X=q&&STADX_K[q.k]; return X&&q.stage==='build'&&d>=q.done?X.up:0; } /* 검수 170: 공사 중인 증설은 좌석을 세는 날(완공일)부터 유지비도 센다 */
function stadXpRefund(t,S){ const q=S&&S.xq; if(q&&q.esc>0&&q.stage!=='build'){ t.cash=(t.cash||0)+q.esc; q.esc=0; } } /* AI가 협의 때 떼어 둔 부담분을 돌려준다(결렬·만료·신구장) */
function stadXpReset(S){ { const t=G.teams.find(x=>x.stad===S); if(t)stadXpRefund(t,S); } S.xp=0; S.xpN=0; S.xpUp=0; S.xq=null; delete S.xpRetry; delete S.xd; } /* 신구장 개장: 옛 구장 증설 기록은 이력에만 */
function stadXpRaw(tid){ const S=stadOf(tid); return Math.round((S.cap||STAD_CAP[tid])+(S.xp||0)-(stadPower(S.lv.prem)-2)*300); } /* 12-17 QC #5: the seats the stadium really holds (stadCap without a closed construction zone), the same number the card shows; S.cap is the base before premium seats take general seats */
function stadXpMax(tid){ const S=stadOf(tid); return S.dome?STADX_RULE.domeMax:S.giga?Math.max(STADX_RULE.megaMax,S.cap||0):S.mega?STADX_RULE.megaMax:STADX_RULE.max; } /* 메가 구장은 설계(4만 석) 그대로: 증설 없음 */ /* 초대형으로 지은 구장만 3만 석까지 */
function stadXpCost(k){ const X=STADX_K[k]; const c=Math.round(X.c*ecoIdx()/10)*10, club=Math.round(c*(1-STADX_RULE.city)/10)*10; return {c,club,city:c-club}; }
/* 증설 명분: 끝난 시즌 기록(S.xd) 또는 올해 홈 36경기 이상 치른 기록 */
/* 시설 변경의 관중 경계. 팀 재정 합계는 보존하고 현 구장 실적만 분리한다.
   수리 때는 명시된 장소별 누적 자료로만 옛 구장 몫을 복원한다. 장소 구분이 없으면 새 실적을 추측하지 않는다. */
function stadAttBegin(tid,oldName,d,repair){ const S=stadOf(tid), A=G.sea&&G.sea.att&&G.sea.att[tid], y=dobj(d).y;
  if(y<G.year){ if(S.attStart&&S.attStart.y<=y)delete S.attStart; return; }
  if(y!==G.year)return;
  const keys=['n','sum','cap','so'], snap=x=>Object.fromEntries(keys.map(k=>[k,Math.max(0,Number(x&&x[k])||0)])); let B=snap(A);
  if(repair){ const prior=S.attStart, valid=prior&&prior.y===G.year&&keys.every(k=>Number.isFinite(prior[k])&&prior[k]>=0&&prior[k]<=(B[k]||0));
    if(valid&&Number.isFinite(prior.d)&&prior.d>=d)return;
    let proven=null; const V=A&&A.venues;
    if(Array.isArray(V)){ let end=-1; for(let i=0;i<V.length;i++)if(V[i].name===oldName)end=i;
      if(end>=0&&V.slice(0,end+1).every(x=>keys.every(k=>Number.isFinite(x[k])&&x[k]>=0))){ const P=Object.fromEntries(keys.map(k=>[k,sum(V.slice(0,end+1).map(x=>x[k]))])); if(keys.every(k=>P[k]<=B[k]))proven=P; } }
    if(proven)B=proven; else if(valid)B=snap(prior);
  } else if(A&&A.n&&!A.venues){ A.venues=[{name:oldName,...B}]; }
  S.attStart={y:G.year,d,...B};
}
function stadVenueAtt(tid){ const S=stadOf(tid), A=G.sea&&G.sea.att&&G.sea.att[tid], B=S.attStart; if(!A||!B||B.y!==G.year)return A; return {...A,n:Math.max(0,A.n-B.n),sum:Math.max(0,A.sum-B.sum),cap:Math.max(0,(A.cap||0)-B.cap),so:Math.max(0,(A.so||0)-B.so)}; } /* 시즌 재정 합계는 유지하고, 현 구장의 명분은 이전 뒤 실제 홈경기만 센다 */
/* QC 12-18 #3: one season record for the screen and the stored value. It counts every home game this season at the current venue, regular season and
   postseason (G.sea.att adds both). stadXpRec keeps refreshing the stored copy after the regular season until the year turns, so postseason home games stay in it */
function stadXpSeaRec(A){ return {y:G.year,occ:Math.floor(A.sum/A.cap*1000+1e-9)/1000,so:A.so||0,n:A.n}; }
function stadXpDem(tid){ const S=stadOf(tid), A=stadVenueAtt(tid), C=A&&A.n>=36&&A.cap?{...stadXpSeaRec(A),cur:true}:null, P=S.xd&&S.xd.y<G.year?S.xd:null; /* 끝난 시즌 기록(올해 시즌이 끝나 xd가 올해 것이면 C와 같은 시즌) */
  if(!C)return S.xd||null; if(!P)return C; const sc=D=>(stadXpDemOk(D)?2:0)+Math.max(D.occ,D.so/Math.max(1,D.n)); return sc(C)>=sc(P)?C:P; } /* 검수 173: 지난 시즌과 올해(홈 36경기 이상) 중 나은 기록. 안내 문구(둘 중 하나)와 같게 */
function stadXpPct(x){ return String(Math.floor(x*1000+1e-9)/10); } /* 검수 171: 점유율은 버림으로 보여 준다(84.99%가 '85%'로 보여 85% 기준과 어긋나지 않게) */
function stadXpDemOk(D){ return !!D&&(D.occ>=STADX_RULE.occ||D.so/Math.max(1,D.n)>=STADX_RULE.so); }
/* 시즌이 끝나면 모든 구단 관중 기록을 구장에 남긴다(새해에 시즌 기록이 지워져도 비시즌 내내 명분으로 쓴다) */
function stadXpRec(){ const c=G.cal; if(!c||!G.sea||!G.sea.att||G.day<=c.end)return; for(const t of G.teams){ const S=t.stad; if(!S)continue; const A=stadVenueAtt(t.id); if(!A||!A.n||A.n<20||!A.cap)continue; if(S.xd&&S.xd.y>G.year)continue; const H0=stadOccHist(S).filter(x=>x.y<G.year); S.xd=stadXpSeaRec(A); S.xdh=H0.concat(S.xd).slice(-5); } }
/* 시즌별 관중 기록(최근 5시즌, 초대형 신구장 명분). 기록이 없던 예전 저장은 지난 시즌 기록(xd) 하나에서 시작한다 */
function stadOccHist(S){ return S.xdh&&S.xdh.length?S.xdh:S.xd?[S.xd]:[]; }
/* 추진할 수 없는 이유(빈 문자열이면 가능). 사람·AI 같은 조건 */
function stadXpWhy(tid,k){ const X=STADX_K[k]; if(!X)return '없는 공사입니다.'; const S=stadOf(tid), t=team(tid);
  if(S.proj)return '신구장 사업 중에는 옛 구장을 늘리지 않습니다.'; if(S.xq)return S.xq.stage==='build'?'증설 공사가 진행 중입니다.':'이미 시와 증설을 협의하고 있습니다.';
  if((S.xpN||0)>=STADX_RULE.n)return `이 구장은 증설을 ${STADX_RULE.n}번 마쳐 더 늘릴 수 없습니다(구조 안전 한도).`;
  if(S.giga)return '메가 구장은 설계 규모 그대로 씁니다(관중석 증설 없음).';
  if((G.year-stadBuilt(tid))<STADX_RULE.minAge)return '개장 3년이 안 된 구장은 설계대로 씁니다.';
  const raw=stadXpRaw(tid), mx=stadXpMax(tid); if(raw+X.seats>mx)return `${S.dome?'돔 지붕 구조상 ':''}이 구장은 ${mx.toLocaleString('ko-KR')}석까지만 늘릴 수 있습니다(지금 ${raw.toLocaleString('ko-KR')}석).`;
  if(S.xpRetry>G.day)return `시와 다시 협의하려면 ${dmd(S.xpRetry)}까지 기다려야 합니다.`;
  const D=stadXpDem(tid); if(!D)return '증설 명분이 될 관중 기록이 아직 없습니다(홈 36경기 이상 또는 지난 시즌 기록).';
  if(!stadXpDemOk(D))return `좌석 점유율 ${stadXpPct(D.occ)}%, 매진 ${D.so}회로는 시가 증설을 검토하지 않습니다. 점유율 85% 이상이거나 매진이 잦아야 합니다.`;
  if(t.trust<STADX_RULE.trust)return `구단주 신뢰(${ownerTrustText(t.trust)})가 ${STADX_RULE.trust} 이상이어야 구단주가 증설을 허락합니다.`;
  const cc=stadXpCost(k).club; if(spendable(tid)<cc)return `구단 부담분 ${money(cc)}을(를) 낼 여력이 없어 구단주가 미룹니다(${tid===ME()?spendWhy(tid):'쓸 수 있는 돈 '+money(Math.max(0,spendable(tid)))}).`;
  return ''; }
function stadXpOdds(tid){ const t=team(tid), D=stadXpDem(tid)||{occ:.8,so:0,n:1}; return clamp(.3+(cityRel(tid)-50)/100+((t.trust??50)-50)/150+((t.market||1)-1)*.4+(D.occ-STADX_RULE.occ)*2+Math.min(.5,D.so/Math.max(1,D.n))*.3,.1,.85); }
/* 1) 시에 협의 제안 */
function stadXpTalk(tid,k){ const e=stadXpWhy(tid,k); if(e)return e; const S=stadOf(tid), X=STADX_K[k], t=team(tid), me=tid===ME();
  S.xq={k,stage:'talk',st:G.day,res:G.day+STADX_RULE.talk,p:stadXpOdds(tid)};
  if(me){ addLog(`${t.city}시와 ${stadName(tid)} ${X.l}(+${X.seats.toLocaleString('ko-KR')}석) 협의를 시작했습니다. 결과는 ${dmd(S.xq.res)}쯤 나옵니다.`); news('구단',`${tfull(t)}, 관중석 증설 추진`,`표가 모자란 ${stadName(tid)}. 구단이 ${t.city}시에 ${X.l}을(를) 제안했습니다.`,1); }
  return ''; }
/* 합의가 유효한 마지막 날: 다음 공사 기간(10월~2월)의 끝 */
function stadXpExp(){ const o=dobj(G.day); return dnum(o.m>=3?G.year+1:G.year,3,1)-1; }
/* 직접 착공과 AI 일일 처리에서 같은 기한을 먼저 확인한다. 예치금은 합의를 닫으며 한 번만 반환한다. */
function stadXpExpire(tid){ const S=stadOf(tid), q=S.xq; if(!q||q.stage!=='ok'||!(G.day>q.exp))return false; const t=team(tid),X=STADX_K[q.k]; stadXpRefund(t,S); S.xq=null;
  if(tid===ME())mail('운영팀','관중석 증설 합의 만료',`공사 기간 안에 착공하지 않아 ${X?X.l:'증설'} 합의가 끝났습니다. 다시 하려면 시와 새로 협의해야 합니다.`,{kind:'구장'}); return true; }
/* 2) 합의 뒤 착공: 구단 몫을 내고 인허가를 신청한다 */
function stadXpStart(tid){ const S=stadOf(tid), q=S.xq; if(!q||q.stage!=='ok')return '시와 합의한 증설이 없습니다.'; if(stadXpExpire(tid))return '증설 합의의 착공 기한이 지났습니다. 시와 다시 협의해야 합니다.'; if(!stadWindow())return '증설 공사는 시즌이 끝난 뒤(10월~2월)에만 시작할 수 있습니다.'; if(S.proj)return '신구장 사업 중에는 옛 구장을 늘리지 않습니다.';
  const X=STADX_K[q.k], C=stadXpCost(q.k), t=team(tid), me=tid===ME(); if((q.esc||0)<C.club&&spendable(tid)+(q.esc||0)<C.club)return `구단 부담분 ${money(C.club)}이 필요합니다(${me?spendWhy(tid):'쓸 수 있는 돈 '+money(Math.max(0,spendable(tid)))}).`;
  if(!ownerCapitalOK(tid,C.club,!me))return OWNER_CAPITAL_SHORT; const fy=ownerCapitalUse(tid,C.club); if(fy!=null)q.b3fy=fy;
  const esc=Math.min(C.club,q.esc||0), due=C.club-esc; /* AI가 협의 때 떼어 둔 몫은 이미 낸 돈 */
  let sup=0; if(me){ const k0=due>0?spendPay(due,1):0; sup=due-k0; ledgerMe('stad',k0); } else ledger(tid,'stad',due,{me:false}); if(esc<(q.esc||0))t.cash+=(q.esc-esc); q.esc=0;
  q.stage='build'; q.c=C.club; q.total=C.c; q.sup=sup; q.ep=me?G.spEp:null; q.st=G.day; q.pm=G.day+facPermitDays(tid); q.done=q.pm+X.days;
  clubFacilityHistory('stad',tid,`${stadName(tid)} ${X.l}`,'착공',{c:C.c,src:`구단 ${money(C.club)} · 지자체 ${money(C.city)}`,done:q.done});
  if(me)addLog(`${stadName(tid)} ${X.l} 공사를 시작했습니다(구단 ${money(C.club)} · ${t.city}시 ${money(C.city)}). 시 인허가 뒤 ${dmd(q.pm)}쯤 첫 삽, ${dmd(q.done)} 완공 예정.`);
  return ''; }
/* 매일: 시즌 기록 보관, 협의 결과, 합의 만료, 완공(모든 구단) */
function stadXpDaily(){ if(!G||!G.teams)return; try{ stadXpRec(); }catch(e){} for(const t of G.teams){ const S=t.stad, q=S&&S.xq; if(!q)continue; const me=t.id===ME(), X=STADX_K[q.k]; if(!X){ S.xq=null; continue; }
    if(S.proj&&q.stage!=='build'){ stadXpRefund(t,S); S.xq=null; if(me)mail('운영팀','관중석 증설 합의 취소',`${t.city}시와 신구장 사업을 진행하게 돼 ${X.l} ${q.stage==='ok'?'합의':'협의'}를 거뒀습니다. 낸 공사비는 없습니다.`,{kind:'구장'}); continue; } /* 검수 174: 예전 저장에서 신구장 협상이 먼저 열린 경우 증설을 분명히 취소한다(사람·AI 같은 규칙, 떼어 둔 부담분은 돌려준다) */
    if(q.stage==='talk'&&G.day>=q.res){ if(R()<(q.p??stadXpOdds(t.id))){ q.stage='ok'; q.exp=stadXpExp(); cityRelAdd(t.id,1);
        if(!me&&!WORLD_BUILD&&!WORLD_WINTER&&G.day===q.exp&&stadWindow())withRng(rngHash('stadLastPermit1218',G.year,t.id,G.day,q.k),()=>stadXpStart(t.id)); /* An inherited approval can arrive on the final valid day: use the same manual gate immediately. */
        if(me){ stop('구장',`${t.city}시가 ${X.l}에 합의했습니다. 공사비의 40%를 시가 냅니다. ${dmd(q.exp)}까지 구장 관리 → 구장 시설에서 착공하세요.`); news('구단',`${t.city}시-${tnick(t)}, 관중석 증설 합의`,`${stadName(t.id)}에 ${X.seats.toLocaleString('ko-KR')}석이 늘어납니다.`,2); } }
      else { stadXpRefund(t,S); S.xq=null; S.xpRetry=G.day+STADX_RULE.retry; if(me)stop('구장',`${t.city}시가 ${X.l}을(를) 올해 예산에 넣기 어렵다고 합니다. ${dmd(S.xpRetry)} 뒤 다시 협의할 수 있습니다. 지역 관계가 좋을수록 잘 됩니다.`); }
      continue; }
    if(q.stage==='ok'){ if(stadXpExpire(t.id))continue; if(!me&&stadWindow())stadXpStart(t.id); continue; }
    if(q.stage==='build'&&G.day>=q.done){ S.xp=(S.xp||0)+X.seats; S.xpN=(S.xpN||0)+1; S.xpUp=(S.xpUp||0)+X.up; (S.xh=S.xh||[]).push({k:q.k,y:G.year,d:G.day,seats:X.seats,c:q.total??q.c}); S.xq=null;
      clubFacilityHistory('stad',t.id,`${stadName(t.id)} ${X.l}`,'완공',{c:q.total??q.c,cap:stadCap(t.id)});
      if(!me){ wire('구장',`${tfull(t)}, ${stadName(t.id)} ${X.seats.toLocaleString('ko-KR')}석 증설 완공`,{tid:t.id}); continue; }
      note('구장',`${X.l} 공사가 끝났습니다. 수용 인원 ${stadCap(t.id).toLocaleString('ko-KR')}석.`); news('구단',`${stadName(t.id)}, ${X.seats.toLocaleString('ko-KR')}석 늘었다`,`${X.l}이(가) 끝나 수용 인원이 ${stadCap(t.id).toLocaleString('ko-KR')}석이 됐습니다. 표 구하기가 조금 쉬워집니다.`,2); } } }
/* 예상 효과: 다음 시즌 전망(지금 가격·시설)으로 좌석만 늘려 본 차이. 관중·표값·매점 수입·유지비·회수 기간 */
function stadXpGain(tid,k){ const S=stadOf(tid), X=STADX_K[k]; const keep={xp:S.xp,xpUp:S.xpUp,xq:S.xq}; let a,b; try{ S.xq=null; a=stadProj(tid,true); S.xp=(S.xp||0)+X.seats; S.xpUp=(S.xpUp||0)+X.up; b=stadProj(tid,true); } finally{ S.xp=keep.xp; S.xpUp=keep.xpUp; S.xq=keep.xq; if(S.xp==null)delete S.xp; if(S.xpUp==null)delete S.xpUp; if(S.xq==null)delete S.xq; }
  const att=b.att-a.att, inc=(b.ticket+b.fnb)-(a.ticket+a.fnb), up=X.up, net=inc-up, C=stadXpCost(k); return {att,inc,up,net,club:C.club,pay:net>0?C.club/net:null}; }
/* 협의·합의 중인 증설의 구단 부담분: AI 구단은 착공 때까지 이 돈을 다른 데 쓰지 않는다(aiSpend) */
function stadXpHold(tid){ const S=team(tid)&&team(tid).stad, q=S&&S.xq; return q&&(q.stage==='talk'||q.stage==='ok')?Math.max(0,stadXpCost(q.k).club-(q.esc||0)):0; }
/* AI 구단: 매진이 잦고 돈이 넉넉하면 같은 조건으로 시에 제안한다(비시즌 11월, stadAI에서) */
/* 판단: 1) 관중이 좌석에 거의 찼는가(점유율 90%+ 또는 매진 40%+, 흥행 구단주는 87%+) 2) 재정: 긴축 계획이면 미루고, 부담분의 1.3배(우승 도전 중이면 1.6배) 이상 쓸 수 있어야
   3) 구단주 목표: 수익 우선은 늘린 좌석이 유지비를 넘게 벌어 8년 안에 회수될 때만, 흥행 우선은 더 자주(75%), 성적 우선은 선수에 돈을 먼저 써 덜 자주(45%). 공사·비용·시 협의·인허가는 사람과 같은 함수(stadXpWhy·stadXpTalk·stadXpStart) */
function stadXpAIOk(t,k){ if(stadXpWhy(t.id,k))return false; const pl=planOf(t)||'next', cc=stadXpCost(k).club; if(spendable(t.id)<cc*(pl==='win'?1.6:1.3))return false;
  if(t.owner!=='profit')return true; let g=null; try{ g=stadXpGain(t.id,k); }catch(e){} return !!g&&g.net>0&&g.pay!=null&&g.pay<=8; }
function stadXpAI(t){ const S=stadOf(t.id); if(S.xq||S.proj)return; if(planOf(t)==='tight')return; /* 긴축 구단은 공사를 벌이지 않는다 */
  const D=stadXpDem(t.id), pr=t.owner==='pr'; if(!stadXpDemOk(D)||D.occ<(pr?.87:.9)&&D.so/Math.max(1,D.n)<.4)return; /* 사람보다 조금 보수적으로: 꽉 찬 구장만 */
  const k=['of','up'].find(x=>stadXpAIOk(t,x)); if(!k||R()>(pr?.75:t.owner==='win'?.45:.6))return; if(stadXpTalk(t.id,k))return; const c=stadXpCost(k).club; t.cash-=c; S.xq.esc=c; } /* AI는 제안할 때 부담분을 떼어 둔다(겨울 FA·시설 지출에 써 버려 합의가 무산되지 않게). 결렬·만료면 돌려받는다 */
