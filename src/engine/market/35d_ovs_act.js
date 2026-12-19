/* ===== 해외 활성화 5차(사용자 11-18 "해외 리그 활성화도 시도해 보자"): 해외 리그 화면에서 직접 움직인다 =====
   - 해외 관찰(G.ovw): 해외 리그 화면의 KBO 출신 외국인·관찰했던 후보·해외 후보군 선수를 관찰 명단에 올린다. 외국인 시장에 나오면 시장 관찰 명단(G.fwatch)으로 옮긴다.
     관찰 날짜는 옮긴 날부터 센다(해외 관찰로 '다른 구단 관심' 소문이 앞당겨지지 않게). 몸값·AI 판단에는 쓰지 않고 소식 우선순위에만 쓴다.
   - 영입 문의(ovsInquire): 트리플A·NPB·CPBL·멕시코리그 등에서 뛰는 KBO 출신 외국인·관찰했던 후보·해외 후보군 선수를 외국인 시장으로 불러낸다.
     같은 사람(같은 번호)으로 나오고 KBO 기록·해외 기록이 공개 기록이 된다. 계약은 기존 외국인 영입 협상(정원·구성·총액 한도·보류권·교체 횟수)을 그대로 거친다.
     우리 구단과 AI 구단이 같은 함수·같은 조건(기간·횟수·대상)이다. AI는 영입이 필요한 자리(fNeed)에 공개 기록(KBO WAR·해외 기록 가치)이 좋은 옛 외국인을 가끔 문의한다.
   - 본게임 난수(R)는 쓰지 않는다: 문의로 만드는 사람은 사람·날짜로 씨앗을 둔 난수(withRng), AI 판단은 해시(rngHash). 선수 번호 흐름(G.nextId)도 그대로 둔다. */
const OVQ={per:3,ageMax:35,aiP:.22,aiMin:1.8,keep:30,wMax:20}; /* wMax: 해외 관찰 명단 한도(세계척도 P2 11-19: 해외 구단 주목 선수까지 관찰하게 10 → 20) */
const OVQ_LV=new Set(['트리플A','더블A','NPB','NPB 1군','NPB 2군','CPBL','멕시코리그','ABL']); /* 문의할 수 있는 리그(빅리그 MLB만 뺀다) */
const ovqH=(...a)=>rngHash(...a)/4294967296;
/* Direct recruiting uses the actual compact roster. Contract release consent is
   fixed per person/contract/year (shared by every club), never rerolled on view.
   Paid buyouts are deliberately unavailable; eligible releases/FA cost zero. */
/* Asian quota also requires an Asian-league stint in the current/prior year.
   Asian nationals in US-only careers may use a normal foreign-player slot. */
function ovqRosterKind(e){const asian=['jp','tw','au'].includes(e.o),league=e.lg==='NPB'||e.lg==='CPBL'||(e.L||[]).some(h=>h.y>=G.year-1&&['NPB','NPB 1군','NPB 2군','CPBL','ABL'].includes(h.l||h.lvl));return asian&&league?'아시아':'용병';}
function ovqRosterContractWhy(e){
  if(!e||e.ret||e.out)return '해외 소속이 바뀌어 지금은 영입할 수 없습니다.';
  if(e.lg==='MLB'&&!e.fa)return 'MLB 계약 선수는 한국행을 생각하지 않습니다. 트리플A 강등·방출 뒤 다시 확인하세요.';
  if(e.a>OVQ.ageMax&&!ovrOpportunityActive(e))return `${e.n}은(는) ${e.a}세라 한국행을 생각하지 않습니다.`;
  const ct=e.ct,free=!!e.fa||ct&&ct.y<=0;
  if(!ct)return '원 소속구단 계약 상태를 확인할 수 없어 영입할 수 없습니다.';
  /* Old MLB-to-AAA moves overwrote the remaining guarantee with mi:1. That
     flag is not proof of release; require explicit expiry/FA for such careers. */
  if(!free&&ct.mi&&!ovrMlbReleased(e)&&((e.mlbPast||e.m||e.mlbG||0)>0||(e.L||[]).some(h=>(h.l||h.lvl)==='MLB')))return 'MLB 경력 선수의 기존 계약 해제를 확인할 수 없습니다. 보장 계약이 끝나 FA가 된 뒤 문의할 수 있습니다.';
  if(!free&&!(e.lg==='AAA'&&ct.mi)&&!(ovrOpportunityActive(e)&&e.kop.agc))return '원 소속구단의 보장 계약이 남아 있습니다. 이적료를 내는 바이아웃은 지원하지 않으며, FA·방출 뒤 문의할 수 있습니다.'; /* 12-12: an agency-brokered window (35j agcBroker) also frees a small guaranteed LMB/CPBL/NPB deal; the pay checks below still apply */
  if(kwMlbCalibre(e))return `${e.n}은(는) 빅리그 주전급 실력이라 빅리그 계약을 먼저 노립니다. 한국행을 생각하지 않습니다.`;
  if(!ovrOpportunityActive(e)&&((e.a<=24&&(e.pt||wpsOvr(e))>=58)||(wpsOvr(e)>=64&&e.a<=30)))return '빅리그 진입을 우선하는 유망주라 한국행을 생각하지 않습니다.';
  const cap=(ovqRosterKind(e)==='아시아'?asiaCap():fNewCap())/USD;
  if(!ct.mi&&!free&&ct.amt>cap)return '해외 계약 요구액이 KBO 신규 계약 상한보다 높아 한국행을 생각하지 않습니다.';
  if(ovqRosterKind(e)==='아시아'&&aqCapOn()&&((e.ctN||ct).amt||0)>cap*AQ_PAY_X)return `지금 받는 연봉이 아시아쿼터 상한(${cap}만 달러)보다 훨씬 많아 한국행을 생각하지 않습니다.`; /* cafe 11-27: an NPB/CPBL regular (even as a free agent) does not take an Asian-quota deal; public contract only, same for every club */
  if(!free&&!ovrOpportunityActive(e)&&ovqH('ovq-release',e.i,G.year,ct.y,ct.amt)>=(e.a>=27?.72:.45))return '원 소속구단이 마이너 계약 선수의 무상 방출에 동의하지 않았습니다. 다음 시즌 계약 상태를 다시 확인하세요.';
  return '';
}
/* A minor contract is approachable only during its persisted club-approved
   opportunity. Views and failed inquiries never roll or extend that window. */
function ovqRosterWhy(e){const why=ovqRosterContractWhy(e);if(why)return why;if(e.fa||e.ct.y<=0)return '';if(ovrOpportunityActive(e))return '';return e.kop&&G.day>ovrWinEnd(e)?`원 구단의 해외 이적 검토 기한(${dmd(ovrWinEnd(e))})이 지났습니다. ${ovqNextTxt(e)}`:'지금은 원 구단의 해외 이적 검토 기간이 아닙니다. 구단은 승격 경쟁과 계약 상태를 매주 검토합니다.';}
/* 12-19: when the club can next reconsider (kop.next), in words a player understands. Pure, no RNG. */
function ovqNextTxt(e){const n=e?.kop?.next;if(n==null)return '같은 선수를 계속 관찰하며 다음 기회를 기다리세요.';const d=Math.max(n,G.day+1);
  if(period()==='season'&&d>foreignDL())return '이번 시즌 등록 마감(8월 15일) 안에는 다시 검토하지 않습니다. 겨울 시장(12월 1일)부터 원 구단이 다시 검토할 수 있습니다.';
  return `원 구단은 ${dmdA(d)}부터 다시 검토할 수 있습니다(승격 경쟁·계약 상태에 따라 매주 판단). 관찰을 이어 가면 소식을 받습니다.`;}
/* A compact history limit must not erase the only real MLB-contract warning.
   Keep actual career evidence, never infer a missing guarantee/release date. */
function ovqKeepMlbProof(e,kept){if(WORLD_BUILD||e.lg!=='AAA'||!e.ct?.mi||e.ct.y<=0||e.fa)return;const mlb=l=>(l.l||l.lvl)==='MLB';if(e.L.some(mlb)&&!kept.some(mlb))e.mlbPast=1;}
/* Unsigned foreign market snapshots skip domestic winter development. Their
   actual overseas source still ages in January; keep the same person at the
   same age before a later trim/re-inquiry. Signed players use normal aging. */
function ovqRosterAgeSync(e){if(WORLD_BUILD||!e||!Number.isFinite(e.a))return 0;const p=G.players?.[e.i];if(!p?.ovRecruit||p.ovRecruit.joined||p.team!=null||p.age===e.a)return 0;p.age=e.a;return 1;}
function ovqRosterQuote(e){const L=e.L||[],last=L.slice(-1)[0],prev=L.slice(-2,-1)[0],p={...wpsFr(e),foreign:ovqRosterKind(e),mlbG:e.m||0,prevLvl:ovsCandLvlOf(last?.l||WPS_LV[e.lg]),prev:last?wpsH(last,!!e.P):null,prev2:prev&&prev.l===last?.l?wpsH(prev,!!e.P):null};if(e.ij&&e.ij.y>=G.year-1){p.flaw='inj';p.inj=.3;}const base=fAsk(p);if(WORLD_BUILD)return base;const cap=p.foreign==='아시아'?asiaCap():fNewCap();return Math.max(p.foreign==='아시아'&&aqCapOn()?(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))):0,Math.min(cap,Math.round(base*kboWillAsk(kboWillOf(e).v)/USD)*USD));} /* owner 11-25: reluctant players ask more, eager ones a little less (same for every club) */
/* Public-record fields of an expanded roster person (shared by the real inquiry and the read-only full profile view). Pure: copies only. */
function ovqRosterFill(p,e){
  p.foreign=ovqRosterKind(e);
  if(e.race)p.race=e.race;
  p.th=e.th||p.th;p.bt=e.bt||p.bt;p.adapt=50;p.sx=e.sx||0;p.mlbG=e.m||0;
  if(e.ij&&e.ij.y>=G.year-1){p.flaw='inj';p.inj=Math.max(p.inj||0,.3);}
  const L=JSON.parse(JSON.stringify(e.L||[])),last=L.slice(-1)[0],prev=L.slice(-2,-1)[0];
  const line=l=>{const h=wpsH(l,!!e.P);h.lvl=ovsCandLvlOf(h.lvl);return h;};
  if(last){p.prev=line(last);p.prevLvl=p.prev.lvl;p.ovpY=last.y;if(prev&&prev.l===last.l)p.prev2=line(prev);}
  fameImport(p,e);p.ovpL=L;if(e.cu?.y===G.year){p.ovpCur=JSON.parse(JSON.stringify(e.cu));const f=ovlFrac(G.year);if(f>0){p.now=line(ovrObserved(e,f));p.ovpSeen=JSON.parse(JSON.stringify(p.now));p.ovpNowD=G.day;}}
  if(!p.prevLvl)p.prevLvl=ovsCandLvlOf(WPS_LV[e.lg]);
  return p;
}
function ovqRosterPlayer(e){
  const p=wpsExpand(e);if(!p)return null;ovqRosterFill(p,e);rateFix(p); /* 12-17 scout NaN */
  p.ovRecruit={lg:e.lg,c:e.c,a:e.a,d:G.day,mode:e.fa||e.ct.y<=0?'fa':'release',ct:JSON.stringify(e.ct),fee:0,window:e.kop?.id,will:kboWillOf(e).v};
  p.ask=ovqRosterQuote(e);p.sal=p.ask;if(p.foreign==='용병')p.fprice=1;p.fpkg=1;p.fsrc='agent';G.players[p.id]=p; apDirty();return p;
}
/* cafe 12-09 (용병 영입창): an unsigned market recruit keeps his inquiry snapshot (ovRecruit) while the real overseas person keeps
   living. Season end ages or renews his club deal (wpsSeasonEnd/ovrSeasonEnd ct.y--, ovrRenewContract), a new club review window
   (kop) replaces the old one, a held FA deal lands. The snapshot used to be compared forever, and a market recruit cannot be asked
   again (ovqTarget answers 'mkt'), so every watched recruit was stuck after one winter.
   Kinds: '' current, 'terms' same club/league but contract or review window changed, 'move' club/league changed, 'gone' left the
   overseas rosters (retired/released) or missing. Pure, no RNG. */
function ovqRecruitStale(p){const q=p?.ovRecruit;if(!q||q.joined||p.team!=null)return '';const e=wpsGet(p.id);if(!e||e.ret||e.out)return 'gone';
  if(e.lg!==q.lg||e.c!==q.c)return 'move';return JSON.stringify(e.ct)!==q.ct||(q.window&&q.window!==e.kop?.id)?'terms':'';}
/* Same club/league: the club's current contract and review window replace the snapshot; the live rules (ovqRosterWhy) then decide
   as for a new inquiry. The player's quoted demand (ask, will at inquiry) stays. A club/league move needs a new inquiry (ovqReask).
   Lazy from foreignCheck, so old saves heal on first look. Idempotent, RNG-free, off in world build, same for every club. */
function ovqRecruitSync(p){if(WORLD_BUILD||ovqRecruitStale(p)!=='terms')return 0;const e=wpsGet(p.id),q=p.ovRecruit;
  q.a=e.a;q.mode=e.fa||!e.ct||e.ct.y<=0?'fa':'release';q.ct=JSON.stringify(e.ct);if(e.kop?.id!=null)q.window=e.kop.id;else delete q.window;q.rf=G.day;return 1;}
/* 새 조건으로 다시 문의 (cafe 12-09): a recruit whose overseas club/league changed after the inquiry leaves the market and is asked
   again through the normal inquiry (window, inquiry count, contract, age, will rules). A refusal leaves everything as it was. */
function ovqReaskWhy(tid,id){const p=G.players[id];if(ovqRecruitStale(p)!=='move')return '새 소속으로 다시 문의할 선수가 아닙니다.';const M=G.fmarket||[],at=M.indexOf(p.id);if(at<0)return '외국인 시장에 있는 선수가 아닙니다.';
  M.splice(at,1);try{return ovqWhy(tid,id);}finally{M.splice(at,0,p.id);}}
function ovqReask(tid,id){const why=ovqReaskWhy(tid,id);if(why)return {why};const p=G.players[id],M=G.fmarket,at=M.indexOf(p.id);M.splice(at,1);
  const r=ovsInquire(tid,id);if(!r.p&&!(G.fmarket||[]).includes(p.id)){(G.fmarket=G.fmarket||[]).splice(Math.min(at,G.fmarket.length),0,p.id);}return r;}
/* Overseas full profile (owner 11-26): read-only expanded person for the detail screen. Seeded by id (withRng), so the same
   person as a later inquiry; never put in G.players, never saved, no main R() and no G.nextId use. Cached per world/day/record
   state outside G (a later read in the same day reuses it; day/year/club/record changes rebuild it). */
let _ovView=null;
function ovViewKey(e){return [e.i,e.race||'',G.year,G.day,e.lg??e.l??'',e.c??'',e.a,(e.L||[]).length,JSON.stringify(e.r||{})].join('|');}
function ovViewPlayer(kind,e){
  if(!G||!e||!e.r)return null;if(!_ovView||_ovView.g!==G)_ovView={g:G,m:new Map()};
  const M=_ovView.m,k=kind+':'+ovViewKey(e);if(M.has(k))return M.get(k);
  let p=null;
  if(kind==='wps'){p=wpsExpand(e);if(p)ovqRosterFill(p,e);}
  else if(kind==='pool'){const n0=G.nextId,keep=G.players[n0];
    try{p=withRng(rngHash('ovpX',e.i),()=>{const q=newPlayer({age:e.a,isP:!!e.P,base:50,pos:e.ps,foreign:e.k?'아시아':'용병',nat:e.na||null,name:e.n});if(G.players[q.id]===q)delete G.players[q.id]; apDirty();
      if(e.race)q.race=e.race;
      q.id=e.i;q.r=Object.assign({},e.r);q.th=e.th||q.th;q.bt=e.bt||q.bt;if(e.ro)q.role=e.ro;if(e.v!=null)q.velo=e.v;if(e.in!=null)q.inj=e.in;if(e.ap)q.addP=e.ap.slice();q.team=null;q.orig=e.o;q.adapt=e.ad??50;q.sx=e.sx||0;q.mlbG=e.m||0;return q;});}
    finally{G.nextId=n0;if(keep)G.players[n0]=keep; apDirty();}}
  if(M.size>=40)M.clear();M.set(k,p);return p;
}
/* Keep the overseas roster until an actual signing. A failed or expired market
   approach leaves the same person playing there, with all subsequent records. */
function ovqRosterJoin(p,tid){const q=p?.ovRecruit;if(!q||q.joined)return;const e=wpsGet(p.id);if(!e)return;try{agcSigned(p.id,tid);}catch(x){} /* 에이전시 소개 선수와 계약하면 관계 +10(35j) */
  const L=JSON.parse(JSON.stringify(e.L||[])),f=ovlFrac(G.year);if(e.cu?.y===G.year&&f>0){const h=ovrObserved(e,f);if(h&&((h.pa||0)+(h.outs||0))&&!L.some(l=>ovrLineKey(l)===ovrLineKey(h)))L.push({...h,y:G.year});}
  e.L=L;delete e.cu;e.out=G.year;e.toKbo=tid;q.joined=G.year;
  fameImport(p,e);p.ovpL=L.map(l=>({...l}));
  if(G.wps)G.wps.L=G.wps.L.filter(x=>x.i!==e.i);if(G.ovr){G.ovr.L=G.ovr.L.filter(x=>x.i!==e.i);if(!G.ovr.A.some(x=>x.i===e.i))G.ovr.A.push(e);}
  story(p,`${ovlNm(q.lg,q.c)}에서 ${q.mode==='fa'?'FA':'원 구단 무상 방출 동의'}로 한국행 · 이적료 없음`,'move');
  if(G.ovr)withRng(rngHash('ovq-roster-fill',p.id,G.year,G.day),()=>ovrFill(G.year-1));
}
/* 해외 관찰 명단. 시장에 나왔어도 정원·야인 사유로 이전을 못 하면 개인 추적은 남긴다. */
/* watch-list size follows overseas network investment (owner 12-02): 15 + 5 per invested level across regions, max 40 */
function ovwMax(){ let n=0; try{ n=sum(Object.keys(IREG).map(r=>intlNet(r))); }catch(e){} return Math.min(40,15+5*n); }
function ovwOn(id){ return (G.ovw||[]).some(w=>String(w.id)===String(id)); }
function ovwForget(id){ if(G.ovw)G.ovw=G.ovw.filter(w=>String(w.id)!==String(id)); }
function ovwToggle(id){ const t=ovqTarget(id); if(fwatchIntent(id))return fwatchToggle(t&&t.k==='mkt'?t.p.id:id);
  if(t&&t.k==='mkt')return fwatchToggle(t.p.id);
  if(!t)return '지금 해외에서 뛰는 선수가 아니라 관찰할 수 없습니다.'; { const full=ovwFullWhy(); if(full)return full; } /* 12-06y: counts the same live entries the 관찰 명단 tab lists */
  G.fwNo=(G.fwNo||[]).filter(x=>String(x)!==String(id)); const w={id:t.id,since:G.day}; if(t.k==='wps'){ w.y0=G.year; w.h=[]; w.nm=t.name; if(!scNewForeignInfo(G.user,WK.reg[t.w.lg]))w.scPause=G.day; } (G.ovw=G.ovw||[]).push(w); if(t.k==='wps'){ for(const l of t.w.L)wpsWatchLog(t.w,l); return '해외 관찰 명단에 올렸습니다. 해마다 기록을 따로 남기고, 관찰한 주만큼 능력 범위가 좁아집니다.'; } return '해외 관찰 명단에 올렸습니다. 해외 소식에 먼저 오르고, 외국인 시장에 나오면 시장 관찰 명단으로 옮깁니다.'; }
/* 직접 문의·다른 구단 문의 뒤 주간 처리의 이전 규칙. 알려 준 대기 사유는 저장해 재처리 때 같은 등장 메일을 반복하지 않는다. */
function ovwMarket(p){ const w=(G.ovw||[]).find(w=>String(w.id)===String(p.id)); if(!w)return 0;
  if((G.fwNo||[]).some(id=>String(id)===String(p.id))){ ovwForget(p.id); return 1; }
  if(fwatchOn(p.id)){ ovwForget(p.id); return 1; }
  const wait=G.unemp?'personal':(G.fwatch||[]).length>=8?'full':'';
  if(wait){ if(!w.marketNotice){ const body=`${p.name}이(가) 외국인 시장에 나왔습니다. ${wait==='personal'?'지금은 맡은 구단이 없어 해외 관찰을 개인 추적으로 유지합니다. 다시 취임하면 시장 관찰 명단으로 옮깁니다.':'시장 관찰 명단 8명이 가득 차 해외 관찰을 유지합니다. 자리가 생기면 시장 관찰 명단으로 옮깁니다.'}`;
      mail(wait==='personal'?'야인':'스카우트팀장','해외 관찰 선수 시장 등장',body,{kind:wait==='personal'?'경력':'외국인',ref:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]}); w.marketNotice=G.day; return 1; } return 0; }
  const knowledge=p.ovRecruit&&w.y0!=null?wkWatchK(w):0; (G.fwatch=G.fwatch||[]).push({id:p.id,since:G.day,k:knowledge}); ovwForget(p.id);
  mail('스카우트팀장','해외 관찰 선수 시장 이전',`${p.name}이(가) 외국인 시장에 나와 관찰 명단으로 옮겼습니다. 시장 관찰 날짜는 오늘부터 세고, 쌓인 해외 관찰 파악도 ${knowledge}%는 유지합니다.`,{kind:'외국인',ref:p.id,acts:[{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); return 1; }
/* 시장 후보를 찾을 수 없을 때만 끝난 추적을 정리한다. 본게임 난수 없음. */
function ovwSync(){ if(!G.ovw||!G.ovw.length)return 0; let n=0; for(const w of [...G.ovw]){ const t=ovqTarget(w.id); if(t&&t.k==='mkt')n+=ovwMarket(t.p); else if(!t){ if(w.h&&w.h.length){ if(w.gone==null){ w.gone=G.day; n++; } continue; } ovwForget(w.id); n++; } } return n; } /* 세계 주목 선수: 은퇴·명단에서 빠져도 관찰 기록(h)은 남긴다(관찰 해제로 지운다) */
/* 12-06y 관찰명단 (cafe): one source of truth for the overseas watch list (G.ovw). A live entry (no w.gone) counts toward ovwMax;
   an archived entry (player retired or left the overseas league, observation history kept) is listed but does not count.
   ovwRows() is exactly what 스카우트 › 관찰 명단 › 해외 리그 shows, so the cap count always equals the live rows there. No RNG. */
const ovwLiveW=w=>!!w&&w.gone==null;
function ovwCount(){ return (G.ovw||[]).filter(ovwLiveW).length; }
function ovwNetN(){ let n=0; try{ n=sum(Object.keys(IREG).map(r=>intlNet(r))); }catch(e){} return n; }
function ovwFullWhy(){ const n=ovwCount(), m=ovwMax(); if(n<m)return ''; return `해외 관찰 명단 ${n}/${m}명이 찼습니다${m>=40?'(최대 40명)':'(외국인 › 스카우트망 투자 단계마다 +5명, 최대 40명)'}. 스카우트 › 관찰 명단 › 해외 리그에서 한 명을 빼고 다시 등록하세요.`; }
function ovwInfo(w){ const t=ovqTarget(w.id), live=ovwLiveW(w); let name=(t&&t.name)||w.nm||'', lv='', club='', st='';
  if(t&&t.k==='wps'){ lv=WPS_LV[t.w.lg]||t.w.lg||''; club=ovlNm(t.w.lg,t.w.c); }
  else if(t&&t.k==='abr'){ lv=ovqLvl(t)||''; club=t.a.ci!=null?ovlNm(t.a.lg,t.a.ci):''; }
  else if(t&&t.k==='pool'){ lv=t.e.l||''; st='해외 후보군'; }
  else if(t&&t.k==='mkt'){ lv='외국인 시장'; st=w.marketNotice?'시장 관찰 명단 자리 대기':''; }
  else { const e=typeof wpsGet==='function'?wpsGet(w.id):null, a=(G.abroad||[]).find(x=>String(x.id)===String(w.id));
    if(e){ name=name||e.n; lv=WPS_LV[e.lg]||e.lg||''; club=e.c!=null?ovlNm(e.lg,e.c):''; st=e.ret?'은퇴':e.out?'국내 리그 이적':'명단 제외'; }
    else if(a){ name=name||a.name; lv=lgName(a.lg); st=a.back?'귀국':'은퇴'; } else st='기록 보관'; }
  return {id:w.id,name:name||'이름 미상',k:t?t.k:'',lv,club,st,live,since:w.since,h:(w.h||[]).length,w}; }
function ovwRows(){ return (G.ovw||[]).map(ovwInfo); }
/* Prune stale entries: duplicates, players now on a domestic club roster, finished targets without history (history ones are archived).
   Idempotent, RNG-free; runs on load (migrateDraft) and every day. Market entries stay for ovwSync (it moves them with a mail). */
function ovwPrune(){ if(!G||!Array.isArray(G.ovw)||!G.ovw.length)return 0; let n=0; const seen=new Set(), out=[];
  for(const w of G.ovw){ const s=String(w&&w.id); if(!w||w.id==null||seen.has(s)){ n++; continue; } seen.add(s);
    const p=G.players&&G.players[w.id]; if(p&&p.team!=null&&!(G.fmarket||[]).includes(p.id)){ n++; continue; }
    const t=ovqTarget(w.id); if(!t){ if(!(w.h&&w.h.length)){ n++; continue; } if(w.gone==null){ w.gone=G.day; n++; } }
    else if(w.gone!=null){ delete w.gone; n++; }
    out.push(w); }
  if(out.length!==G.ovw.length)G.ovw=out; return n; }
/* The toast button for a full-list answer: only when the message is the current full reason of that list (so it never shows while a slot is free) */
function watchFullAct(msg){ if(!msg)return null; const o=ovwFullWhy(); if(o&&msg===o)return {l:`해외 리그 ${ovwCount()}명 보기`,a:'obsOpen',v:'ow'}; const f=typeof fwatchFullWhy==='function'?fwatchFullWhy():''; if(f&&msg===f)return {l:`외국인 ${(G.fwatch||[]).length}명 보기`,a:'obsOpen',v:'fo'}; return null; }
/* All watch lists, stale ids out. full: also amateur members (load only; daily skips that heavier pass). No RNG, idempotent. */
function watchListPrune(full){ let n=0; for(const f of [ovwPrune,()=>typeof fwatchPrune==='function'?fwatchPrune():0,()=>typeof pwatchPrune==='function'?pwatchPrune():0,()=>full&&typeof amFollowPrune==='function'?amFollowPrune():0,()=>typeof shortlistPrune==='function'?shortlistPrune():0])try{ n+=f()||0; }catch(e){} return n; }
/* 대상 찾기: 시장 후보(mkt) · 해외파 기록(abr: KBO 출신 외국인·관찰했던 후보) · 해외 후보군(pool) */
function ovqTarget(id){ const s=String(id); const p=G.players[id]; if(p&&p.foreign&&p.team==null&&(G.fmarket||[]).includes(p.id))return {k:'mkt',p,id:p.id,name:p.name,kind:p.foreign};
  const a=(G.abroad||[]).find(x=>String(x.id)===s&&(x.foreign||x.cand)&&!x.back&&x.end==null&&x.fr); if(a)return {k:'abr',a,id:a.id,name:a.name,kind:a.foreign||'용병'};
  const e=((G.ovp&&G.ovp.L)||[]).find(x=>String(x.i)===s); if(e)return {k:'pool',e,id:e.i,name:e.n,kind:e.k?'아시아':'용병'};
  const w=typeof wpsGet==='function'?wpsGet(id):null; if(w&&!w.ret&&!w.out)return {k:'wps',w,id:w.i,name:w.n,kind:ovqRosterKind(w)}; /* 보관 기록은 카드에서 찾을 수 있지만 현역 관찰·문의 대상은 아니다. */ return null; }
/* 지금 뛰는 수준(시즌 중이면 진행 중 기록, 아니면 지난 시즌 줄) */
function ovqLine(a){ const f=ovlFrac(G.year); if(a.cur&&a.cur.y===G.year&&f>0)return ovsCurPart(a,f); return (a.lines||[]).slice(-1)[0]||null; }
function ovqLvl(t){ if(!t)return ''; if(t.k==='pool')return t.e.l||''; if(t.k==='mkt')return t.p.prevLvl||''; if(t.k==='wps')return WPS_LV[t.w.lg]||t.w.lg; const l=ovqLine(t.a); return l?l.lvl:t.a.lg==='NPB'?'NPB':t.a.lg; }
const ovqKey=()=>`${ovpWk()}${period()==='season'?'s':'w'}`; /* 문의 횟수: 겨울 시장·시즌 중 교체 기간마다 따로 센다 */
function ovqUsed(tid){ const Q=G.ovsInq; return Q&&Q.k===ovqKey()?(Q.n[tid]||0):0; }
/* 영입 기간: 겨울 시장(12월 1일~) 또는 시즌 중 교체(8월 15일까지, 교체 횟수가 남았을 때). 우리와 AI 구단이 같은 식 */
function ovqWindowWhy(tid,kind){ const per=period();
  if(per==='season'){ if(G.day>foreignDL())return '8월 15일 외국인 등록 마감이 지났습니다. 12월 1일 겨울 시장이 열리면 다시 문의할 수 있습니다.'; if(fReplLeft(tid,kind)<=0)return `이번 시즌 ${kind==='아시아'?'아시아쿼터':'일반 외국인'} 교체 ${fReplMax(kind)}회를 다 썼습니다. 12월 1일 겨울 시장이 열리면 다시 문의할 수 있습니다.`; return ''; }
  if(!foreignOpen())return per==='post'?'포스트시즌 중에는 외국인 영입 기간이 아닙니다. 12월 1일 겨울 시장이 열리면 문의할 수 있습니다.':'지금은 외국인 영입 기간이 아닙니다. 12월 1일 겨울 시장이 열리면 문의할 수 있습니다.'; return ''; }
/* 문의할 수 있는가: '' 이면 가능, 아니면 까닭(언제 열리는지 포함) */
function ovqWhy(tid,id){ const t=ovqTarget(id); if(!t)return '지금 해외에서 뛰는 문의 대상 선수가 아닙니다.'; if(tid==null||!G.teams[tid])return '구단 단장만 문의할 수 있습니다.'; if(tid===G.user&&G.unemp)return '구단 단장만 문의할 수 있습니다.';
  const w=ovqWindowWhy(tid,t.kind); if(w)return w; if(t.k==='mkt')return '';
  if(t.k==='abr'&&G.players[t.id]&&!ovsInquiryOrphan(t.a,G.players[t.id]))return '같은 선수 번호의 국내 선수 기록이 있어 지금은 시장에 부를 수 없습니다.';
  const lv=ovqLvl(t),mlbFa=t.k==='wps'&&lv==='MLB'&&!!t.w.fa; /* owner 11-25: an unsigned MLB free agent may consider Korea */ if(lv==='MLB'&&!mlbFa)return `${t.name}은(는) 지금 MLB에서 뛰고 있어 한국행을 생각하지 않습니다. 트리플A로 내려가거나 다른 리그로 옮기면 문의할 수 있습니다.`; if(!OVQ_LV.has(lv)&&!mlbFa)return `${t.name}이(가) 뛰는 리그(${lv||'미정'})는 문의 대상이 아닙니다.`;
  if(t.k==='abr'){ const a=t.a, y1=a.y1??a.y+1, age=a.fr.age;
    if(G.year<y1||!(a.lines||[]).length&&!(a.cur&&a.cur.y===G.year&&ovlFrac(G.year)>0))return `${t.name}은(는) 해외 구단과 막 계약해 아직 해외 시즌을 치르지 않았습니다. ${Math.max(y1,G.year)} 시즌을 마친 뒤 겨울(12월 1일)부터 문의할 수 있습니다.`;
    if(a.rv!=null&&G.year-a.rv<2)return `${t.name}은(는) 지난겨울 한국행을 알아봤다가 계약하지 못해 올해는 해외에 남습니다. ${a.rv+2}년부터 다시 문의할 수 있습니다.`;
    if(age>OVQ.ageMax)return `${t.name}은(는) ${age}세라 한국행을 생각하지 않습니다.`;
    if(ovsMlbRegular(a.lines))return `${t.name}은(는) 지난 시즌 MLB 주전으로 뛰어 한국행을 생각하지 않습니다.`;
    const h=foResFor({id:a.id,name:a.name,nat:a.fr.nat}); if(h&&h.tid!==tid)return `${tname(h.tid)}의 보류권이 ${h.until}년까지 남아 다른 구단은 계약할 수 없습니다.`; }
  else if(t.k==='wps'){const e=t.w,why=ovqRosterWhy(e);if(why)return why;const W=kboWillOf(e);if(agcWill(e,tid)<KW.no)return `${t.name}은(는) 지금 한국행에 관심이 없습니다(${W.why.filter(x=>x[1]<0).slice(0,2).map(x=>x[0]).join(' · ')||'현 소속에 만족'}). 상황이 바뀌면 다시 확인하세요.`;if(e.qw===ovqKey())return '이번 영입 기간에 이미 한국행을 알아봤던 선수입니다. 다음 영입 기간에 다시 문의할 수 있습니다.';}
  else { const e=t.e; if(e.a>OVQ.ageMax)return `${t.name}은(는) ${e.a}세라 한국행을 생각하지 않습니다.`; if(e.cy===ovpWk())return `${t.name}은(는) 이번 겨울 한국행을 알아봤다가 계약하지 못했습니다. 다음 겨울(12월 1일)에 다시 문의할 수 있습니다.`; }
  if(ovqUsed(tid)>=OVQ.per)return `이번 ${period()==='season'?'시즌 교체 기간':'겨울 시장'}에는 해외 영입 문의를 ${OVQ.per}번 모두 했습니다. ${period()==='season'?'12월 1일 겨울 시장':'시즌 중 교체 기간(개막 뒤)'}에 다시 문의할 수 있습니다.`;
  return ''; }
/* 현재까지 공개된 성적의 고정 사본. 미리 계산한 시즌 전체(cur)를 그대로 기록으로 옮기지 않는다. */
function ovqCurrent(a){ if(!a||ovlFrac(G.year)<=0||a.cur?.y!==G.year&&!a.plate)return null;
  const clean=L=>{ const {o,aw0,live,x,...r}=L; if(x)r.x=clean(x); return r; }; const seen=ovsCurPart(a,ovlFrac(G.year));return !seen||seen.sim&&!ovsPlatePlayed(seen)?null:clean(JSON.parse(JSON.stringify(seen))); }
/* 첫 해외 시즌 문의가 l.lvl에서 중단된 옛 저장만 식별한다. 계약·시장·새 KBO 기록이 있는 같은 번호의 선수는 건드리지 않는다. */
function ovsInquiryOrphan(a,p){ const fr=a&&a.fr; if(!fr||!a.foreign||a.back||a.end!=null||(a.lines||[]).length||!p||p.team!=null||(G.fmarket||[]).some(id=>String(id)===String(p.id)))return false;
  if(p.name!==a.name||p.foreign!==a.foreign||!!p.isP!==!!fr.isP||p.age!==fr.age||JSON.stringify(p.r)!==JSON.stringify(fr.r)||p.yrs!==0||p.sal!==MIN_SAL||p.svc||p.faC||p.ext||p.draft||p.lastFA!=null)return false;
  if(['prev','prev2','prevLvl','now','fkbo','inq','fsrc','fday','fpub','ask','retAsk','retFrom','ctB','capB','newSal','joinY','psY'].some(k=>p[k]!=null)||(p.story||[]).length||(p.injHist||[]).length)return false;
  const A=G.arch&&G.arch[a.id], H=A&&A.rows?archP(A).hist.filter(h=>h.lvl==='1군').map(h=>{const {war,wn,up,...o}=h;return o;}):[];
  return JSON.stringify(p.hist||[])===JSON.stringify(H); }
/* 불러오기: 명백한 미완료 생성 사본만 치운다. 과거 nextId의 빈 번호는 증명할 수 없으므로 되감지 않는다. */
function ovsInquiryFix(){ let n=0; for(const a of G.abroad||[]){const p=G.players?.[a.id];if(ovsInquiryOrphan(a,p)){delete G.players[a.id]; apDirty();n++;continue;}
    if(!p||!p.inq||!a.back)continue; const now=p.now; if(now&&Number.isFinite(now.y)&&a.backY===now.y){const h={...now,lvl:now.lvl==='NPB 1군'?'NPB':now.lvl};if(h.c==null&&ovlKey(a.lg)===ovlKey(h.lvl)&&a.ci!=null)h.c=a.ci;n+=ovsArchiveCurrent(a,h);if(p.now.c==null&&h.c!=null){p.now.c=h.c;n++;}}
    const prior=(a.lines||[]).filter(l=>l.y<(a.backY??G.year)).slice(-1)[0];if(p.prev&&prior&&ovsCandLvlOf(prior.lvl)===p.prevLvl){if(p.prev.c==null&&prior.c!=null){p.prev.c=prior.c;n++;}if(p.ovpY==null){p.ovpY=prior.y;n++;}}
  } return n; }
/* 문의가 만지는 작은 상태만 되돌린다. 배열·기존 선수·해외 기록의 참조도 그대로 복원한다(전체 세계 복사 없음). */
function ovqTransaction(t){ const value=v=>{if(!v||typeof v!=='object')return ()=>v;const keys=Object.keys(v), children=keys.map(k=>[k,value(v[k])]), len=Array.isArray(v)?v.length:null;return ()=>{for(const k of Object.keys(v))delete v[k];for(const [k,restore]of children)v[k]=restore();if(len!=null)v.length=len;return v;};}, undo=[];
  const field=(o,k)=>{const has=Object.hasOwn(o,k),restore=value(o[k]);undo.push(()=>{if(has)o[k]=restore();else delete o[k];});};
  for(const k of ['fmarket','ovsInq','wire','ovsFeed','ovw','fwatch','fwNo','mail','mailSeq','stops'])field(G,k);
  field(G.players,G.nextId);field(G.players,t.id);if(t.k==='wps'){const restore=value(t.w);undo.push(restore);}else if(t.k==='abr'){const restore=value(t.a);undo.push(restore);}else if(G.ovp)field(G.ovp,'L');
  return ()=>{for(const restore of undo)restore();apDirty();}; }
/* 문의: 대상을 외국인 시장 후보로 불러낸다. 반환 {p, why}. p가 있으면 기존 외국인 영입 협상으로 이어진다 */
/* owner 11-28: every overseas player can be asked. Only league/office rules block the inquiry itself (not a GM, closed import window, inquiries used up);
   any other reason from ovqWhy is the player's or his club's answer (league level, age, contract, no interest) and does not use an inquiry. Pure, no RNG */
function ovqSysWhy(tid,id){ const t=ovqTarget(id); if(!t)return '지금 해외에서 뛰는 문의 대상 선수가 아닙니다.'; if(tid==null||!G.teams[tid]||(tid===G.user&&G.unemp))return '구단 단장만 문의할 수 있습니다.'; const w=ovqWindowWhy(tid,t.kind); if(w)return w; if(t.k==='mkt')return ''; const why=ovqWhy(tid,id); return why&&why.startsWith(`이번 ${period()==='season'?'시즌 교체 기간':'겨울 시장'}에는 해외 영입 문의를`)?why:''; }
function ovqReplyTxt(t,why){ return `${t.name}에게 한국행 의사를 물었습니다. 답변: ${why}`; }
function ovsInquire(tid,id){ const t=ovqTarget(id), why=ovqWhy(tid,id); if(!t)return {why}; if(t.k==='mkt')return {p:t.p,why};
  if(why)return {why}; const lv=ovqLvl(t), sea=period()==='season', n0=G.nextId, undo=ovqTransaction(t);
  try{ const cur=t.k==='abr'?ovqCurrent(t.a):null;
  if(t.k==='abr'&&ovsInquiryOrphan(t.a,G.players[t.id]))delete G.players[t.id]; apDirty();
  const p=withRng(rngHash('ovsInq',String(t.id),G.year,G.day),()=>t.k==='wps'?ovqRosterPlayer(t.w):t.k==='abr'?ovsRevive(t.a,{cur}):ovpP(t.e)); G.nextId=n0; /* 누가 문의해도 같은 사람·같은 요구액(씨앗에 구단을 넣지 않는다) */
  if(!p)throw Error('inquiry_candidate');
  if(!(G.fmarket||[]).includes(p.id))(G.fmarket=G.fmarket||[]).push(p.id);
  if(t.k==='abr'&&t.a.cand)delete p.fkbo; /* 관찰했던 후보는 KBO 경력이 없다 */
  if(cur){ const {y,o,live,x,aw,lvl,...h}=cur; h.g=ovsGamesPlayed(cur,p.isP); p.now=ovpFill(Object.assign({y:G.year,lvl:ovsCandLvlOf(cur.lvl)},h),p.isP); } /* 시즌 중 문의: 올해 해외 기록이 공개 기록(우리·AI 추정이 같은 값) */
  if(p.story&&p.story.length){ const s=p.story[p.story.length-1]; if(s&&s.y===G.year&&/KBO 복귀 추진/.test(s.t||''))s.t=`${G.year} ${sea?'시즌 중':'겨울'} ${t.a&&t.a.cand?'한국행':'KBO 복귀'} 추진(${ovsLvlL(lv)} · ${tshort(tid)} 영입 문의)`; }
  if(t.k==='wps'){t.w.qw=ovqKey();story(p,`${G.year} ${sea?'시즌 중':'겨울'} 한국행 추진(${ovlNm(t.w.lg,t.w.c)} · ${p.ovRecruit.mode==='fa'?'FA':'원 구단 무상 방출 동의'} · ${tshort(tid)} 영입 문의)`,'move');}
  if(t.k==='pool')story(p,`${G.year} ${sea?'시즌 중':'겨울'} 한국행 추진(${ovsLvlL(lv)} · ${tshort(tid)} 영입 문의)`,'move');
  p.fday=G.day; p.fpub=G.day; p.inq={tid,d:G.day};
  const Q=G.ovsInq=G.ovsInq&&G.ovsInq.k===ovqKey()?G.ovsInq:{k:ovqKey(),n:{},L:(G.ovsInq&&G.ovsInq.L)||[]}; Q.n[tid]=(Q.n[tid]||0)+1; Q.L.unshift({y:G.year,d:G.day,tid,id:p.id,nm:p.name,lv}); if(Q.L.length>OVQ.keep)Q.L.length=OVQ.keep;
  const tag=p.fkbo?'KBO 출신 ':t.a&&t.a.cand?'관찰했던 후보 ':'';
  wire('외국인',`${tshort(tid)}, ${tag}${p.name}(${ovsLvlL(lv)}) 영입 문의 · 외국인 시장에 나와`,{tid,ref:p.id});
  try{ ovfPush({id:p.id,from:p.fkbo?p.fkbo.from:null},`${tag}${p.name}, ${ovsLvlL(lv)}에서 한국행 추진 · ${tshort(tid)} 영입 문의`,5); }catch(e){}
  if(ovwOn(t.id))ovwMarket(p);
  if(t.k==='wps')ovrHoldFor(t.w,OVQ_HOLD,p.ovRecruit?.window); /* 12-19: an inquiry keeps the club's consent for talks (every club) */
  return {p,why:''};
  }catch(e){ undo(); return {why:'선수를 시장에 부르는 처리를 마치지 못했습니다. 기록은 바꾸지 않았습니다. 다시 문의해 주세요.'}; }
  finally{ G.nextId=n0; } }
/* AI 구단: 영입이 필요한 자리에 공개 기록이 좋은 KBO 출신 옛 외국인을 가끔 문의한다(해시, 주 1회). 계약은 시장에서 다른 후보와 같은 점수(fScoreBy)로 고른다 */
function ovqAiScore(a){ const l=(a.lines||[]).slice(-1)[0]; return ovsKboWar(a.id)+(l?Math.max(0,ovsVal(l,!!a.isP))*.5:0); } /* 모두가 보는 공개 기록: KBO 시즌당 WAR + 지난 해외 시즌 가치 */
function ovqAiWeek(){ return kwBatch(ovqAiWeek0); }
// The inquiry takes place after weekly reports. Register the lead now so
// next week can produce a first report if the club remains interested.
function aiImportAsk(tid,id){
  const result=ovsInquire(tid,id), p=result.p;
  if(!result.why&&p?.inq?.tid===tid&&p.inq.d===G.day)aiImportTrack(tid,p);
  return result;
}
// A filled roster can still use the same international inquiry process as
// the user. Keep one inquiry for an injury and space new searches out.
function aiImportInquiry(t){
  if(!aiRecruitOn(t.id)||ovqUsed(t.id)>=OVQ.per-1)return null;
  const plan=aiImportPlan(t.id);
  if(!plan||G.ovsInq?.L?.some(r=>r.tid===t.id&&G.day-r.d<28))return null;
  const w=aiImportWeak(plan);
  return w?{kind:'용병',isP:w.isP}:null;
}
function ovqAiWeek0(){ if(WORLD_BUILD)return 0; const me=ME(); let n=0; for(const t of G.teams){
    if(t.id===me||ovqH('ovqAi',t.id,G.day)>=OVQ.aiP||ovqUsed(t.id)>=OVQ.per)continue;
    const need=fNeed(t.id), nd=need&&!need.up?need:aiImportInquiry(t);
    if(!nd||ovqWindowWhy(t.id,nd.kind))continue;
    const C=(G.abroad||[]).filter(a=>a.foreign===nd.kind&&!a.cand&&!a.back&&a.end==null&&a.fr&&(nd.isP==null||!!a.isP===nd.isP)&&!ovqWhy(t.id,a.id)).map(a=>({a,s:ovqAiScore(a)})).filter(x=>x.s>=OVQ.aiMin).sort((x,y)=>y.s-x.s||String(x.a.id).localeCompare(String(y.a.id)));
    const intro=Object.values(agcBook(t.id)).flatMap(st=>Object.keys(st.intro||{}))
      .map(wpsGet).filter(Boolean).map(e=>agcFit(e,t.id,nd,agcLink(e.i,t.id))).filter(Boolean)
      .sort((a,b)=>b.score-a.score||String(a.e.i).localeCompare(String(b.e.i)));
    if(intro.length){const r=aiImportAsk(t.id,intro[0].e.i);if(r.p&&!r.why){n++;continue;}}
    if(!C.length){const W=[...(G.wps?.L||[]),...ovrAll()].filter(e=>{const q=ovqTarget(e.i);return q&&q.k==='wps'&&q.kind===nd.kind&&(nd.isP==null||!!e.P===nd.isP)&&!ovqWhy(t.id,e.i);}).map(e=>({e,s:Math.max(0,...wpsLines(e).map(h=>ovsVal(h,!!e.P))),w:kboWillOf(e).v})).filter(x=>x.s>=OVQ.aiMin||ovqRosterQuote(x.e)>=(ovqRosterKind(x.e)==='아시아'?asiaCap():fNewCap())*.85).sort((a,b)=>b.s*(.7+b.w/200)-a.s*(.7+a.w/200)||a.e.i-b.e.i); /* owner 11-25: AI also prefers players willing to come (same willingness the user sees) */if(W.length){const r=aiImportAsk(t.id,W[0].e.i);if(r.p&&!r.why)n++;}continue;} const r=aiImportAsk(t.id,C[0].a.id); if(r.p&&!r.why)n++; } return n; }
function ovqWeek(){ try{ wpsKboFaSign(); }catch(e){} try{ ovrLifecycleWeek(); }catch(e){} try{ r40Week(); }catch(e){} /* 40-man rules (35l) */ try{ ovwSync(); }catch(e){} try{ ovqAiWeek(); }catch(e){} try{ wkDigestWeek(); }catch(e){} }
/* ===== 저장 정리(해외 활성화 8-7): G.abroad가 시즌마다 커진다. 난수 없이 몇 번 불러도 같은 결과 =====
   - 돌아오거나(back) 은퇴한(end) 기록의 보관본(pj)·능력 사본(fr)·진행 중 줄(cur)은 다시 쓰지 않는다(돌아온 선수는 G.players에 있다).
   - 끝난 외국인·후보 기록은 최근 3시즌 줄만 남긴다(주목 선수·인물 카드는 최근 시즌만 본다). 국내 선수 기록 줄은 모두 남긴다(선수 기록 표).
   - 해외 보관본(pj): 국내 경기 단위 기록과 아마추어 관찰 사본(obsView·obsBy, 직행 선수 한 명 약 12KB)을 빼고, 이야기 기록은 첫 줄과 최근 29개만 남긴다. */
function ovsSlimFix(){ if(!G||!Array.isArray(G.abroad))return 0; let n=0;
  for(const a of G.abroad){ if(!a)continue; const done=a.back||a.end!=null;
    if(done){ if(a.pj!=null){ a.pj=null; n++; } if(a.cur){ delete a.cur; n++; } if(a.fr&&a.end!=null){ delete a.fr; n++; } }
    if(done&&(a.foreign||a.cand)){const L=ovsKeepSeasons(a.lines||[],3);if(L.length!==(a.lines||[]).length){a.lines=fameArchive(a,a.lines,L,false);n++;}}
    if(!done&&a.pj&&!a.foreign){ let p=null; try{ p=JSON.parse(a.pj); }catch(e){} if(p){ let ch=0; if(Array.isArray(p.story)&&p.story.length>30){ p.story.splice(1,p.story.length-30); ch=1; } for(const k of OVS_PJ_DROP)if(k in p){ delete p[k]; ch=1; } if(ch){ a.pj=JSON.stringify(p); n++; } } } }
  if(G.ovsInq&&Array.isArray(G.ovsInq.L)&&G.ovsInq.L.length>OVQ.keep){ G.ovsInq.L.length=OVQ.keep; n++; }
  for(const p of Object.values(G.players||{}))if(p.postRetry!=null&&p.postRetry<G.year-1){ delete p.postRetry; n++; }
  return n; }

/* 증명되는 옛 해외 연도·경기 수만 복원한다. 사라진 시즌/원본 표본을 새로 만들지 않는다. */
function ovsSeasonRecordFix(){let n=0;const games=(q,isP,sp)=>{if(!q)return;const count=isP?q.outs||0:q.pa||0;if((q.g==null||q.g===0&&count>0)&&count>0){q.g=Math.max(1,Math.round(count/(isP?(q.rp?3.5:sp===false?3.5:17):4.1)));n++;}};
  for(const a of G.abroad||[])for(const l of [...(a.lines||[]),...(a.cur?[a.cur]:[])])for(const q of ovsParts(l))games(q,a.isP??a.fr?.isP,!(q.rp));
  for(const e of G.ovp?.L||[])for(const l of [...(e.L||[]),...(e.cur?[e.cur]:[])])games(l,!!e.P,e.ro!=='RP');
  for(const p of Object.values(G.players||{})){if(!p.foreign)continue;for(const q of [p.prev,p.prev2,p.now,p.ovpCur,...(p.ovpL||[])])games(q,!!p.isP,isSPr(p));
    const a=(G.abroad||[]).find(a=>String(a.id)===String(p.id)),counts=['pa','ab','h','d','tr','hr','bb','hbp','sf','so','r','rbi','sb','cs','outs','er','w','l','sv','hd','bf','gs','cg','sho'],sample=p.isP?'outs':'pa',proof=new Map(),conflict=(x,z)=>counts.some(k=>Number.isFinite(x[k])&&Number.isFinite(z[k])&&x[k]!==z[k]);
    for(const l of [...(a?.lines||[]),...(p.ovpL||[])])for(const q of ovsParts(l)){const z={...q,y:l.y,lvl:q.lvl||q.l,...(q.stint==null&&l.stint!=null?{stint:l.stint}:{})},key=[z.y,ovsCandLvlOf(z.lvl),z.c??'',z.stint??l.stint??''].join(':'),old=proof.get(key);if(!old||(z[sample]||0)>(old[sample]||0))proof.set(key,z);else if((z[sample]||0)===(old[sample]||0)){if(conflict(old,z))proof.set(key,{...old,ambiguous:1});else proof.set(key,{...old,...z});}}
    const match=q=>{if(!q||!(q[sample]>0))return null;const L=[...proof.values()].filter(z=>!z.ambiguous&&ovsCandLvlOf(z.lvl)===ovsCandLvlOf(q.lvl||p.prevLvl)&&(q.c==null||z.c===q.c)&&(q.stint==null||z.stint===q.stint)&&(q.y==null||z.y===q.y)&&q[sample]===z[sample]&&!conflict(q,z));return new Set(L.map(l=>l.y)).size===1?L[L.length-1]:null;};
    const first=match(p.prev),second=match(p.prev2);if(first&&p.prev.y==null){p.prev.y=first.y;n++;}if(first&&p.ovpY==null){p.ovpY=first.y;n++;}
    if(second&&first&&second.y===first.y){delete p.prev2;n++;}else if(second&&p.prev2.y==null){p.prev2.y=second.y;n++;}
  }return n;}
