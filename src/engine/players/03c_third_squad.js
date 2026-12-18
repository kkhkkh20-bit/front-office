/* ---------- 3군(잔류군) tag: 육성 · 재활 (구단주 결정 11-25, lightweight) ----------
 Design: docs/plans/2026-11-25-third-squad.md. Club-internal group (KBO official tiers are only 1군 and 퓨처스). DERIVED only: nothing persisted, no migration, RNG-free.
 Same rule for every club (user and AI), in the regular season with the entry on, for organization players not on the 1군 entry:
 - 재활: injury with SQ3_REHAB_D+ days left, or a foreign player on the rehab list (frehab). Recovery uses coachRehabV (재활군 코치 first) as before.
 - 육성: little or no 퓨처스 playing share in the window since the player last joined the farm (his last 1군 removal, else the season start):
   futures games / club futures games in that window < SQ3_SHARE_B (hitters) or SQ3_SHARE_P (pitchers), once the club has played SQ3_MIN_G games in the window.
 - Development (coachDevMult / coachToolV): the season's 육성 share sq3DevShare() makes the 잔류군 coach of the player's field (rs pitchers, rb hitters, rd fielding)
   the primary farm coach, only when that coach is active at the club. No 잔류군 coach = the 2군 coaches exactly as before. World build: always 0. */
const SQ3_REHAB_D=14, SQ3_SHARE_B=.25, SQ3_SHARE_P=.1, SQ3_MIN_G=10;
const SQ3_TAG={dev:'육성',rehab:'재활'};
function sq3Live(){ return !(WORLD_BUILD>0)&&entryOn()&&period()==='season'; }
/* club futures games played on or after day d (this season) */
let _sq3G=null; /* per-day memo of club futures game days (screens call this per player). QC 12-18: keyed on the save's own objects too (G, G.fl, its games array), so another save or replaced data with the same year/day/count is not served the old count; worldReset clears it on load/new game */
function sq3Memo(){ const F=G.fl, key=G.year+':'+G.day+':'+(F&&Array.isArray(F.games)?F.games.length:-1)+':'+(G.moves||[]).length+':'+(G.mvN||0);
  if(!_sq3G||_sq3G.k!==key||_sq3G.G!==G||_sq3G.F!==F||_sq3G.L!==(F&&F.games)||_sq3G.M!==G.moves)_sq3G={k:key,G,F,L:F&&F.games,M:G.moves,t:{},j:null}; return _sq3G; }
function sq3ClubG(tid,d){ const F=G.fl; if(!F||F.y!==G.year||!Array.isArray(F.games))return 0; const M=sq3Memo();
  let L=M.t[tid]; if(!L){ L=M.t[tid]=[]; for(const g of F.games)if((g.h===tid||g.a===tid)&&g.d<=G.day)L.push(g.d); }
  let n=0; for(const x of L)if(x>=d)n++; return n; }
/* Day the player last joined club t: the join-day field p.mvD (mvLog), else the move records (same sources as futEligibleDay: acquisition, own move log, league move log, this season's move story); -Infinity when unknown. RNG-free. */
function sq3JoinDay(p,t){ if(t===p.team&&Number.isFinite(p.mvD))return p.mvD; let j=-Infinity; if(p.acq&&p.acq.tid===t&&p.acq.d!=null)j=p.acq.d;
  for(const m of p.tLog||[])if(m.t===t&&m.f!==t&&m.d!=null)j=Math.max(j,m.d);
  const M=sq3Memo(); if(!M.j){ M.j=new Map(); for(const m of G.moves||[])if(m&&m.to!=null&&m.from!==m.to&&m.d!=null){ const k=m.pid+':'+m.to; if(!(M.j.get(k)>=m.d))M.j.set(k,m.d); } }
  const mv=M.j.get(p.id+':'+t); if(mv!=null)j=Math.max(j,mv);
  if(j===-Infinity){ const m=(p.story||[]).filter(x=>x.k==='move'&&x.y===G.year&&/이적|입단|복귀/.test(x.t)).pop(); if(m&&m.d!=null)j=m.d; } return j; }
/* futures playing share in the window: {u, n (club games), since} or null when the window is too short to judge */
function sq3FutShare(p,tid=p.team){ const open=G.cal&&G.cal.open||0, down=p.downDay!=null&&p.downDay>=open?p.downDay:open, join=sq3JoinDay(p,tid);
  /* QC 12-18: the window starts at the later of the latest 1군 removal and the day he joined this club, so a player traded in today is not judged on games the club played before he arrived */
  const since=Math.max(open,down,join>open?join:open), n=sq3ClubG(tid,since); if(n<SQ3_MIN_G)return null;
  const r=p.fdn, cur=r&&r.y===G.year&&r.t===tid; let g; if(since>open&&cur)g=r.d===(p.downDay??-1)?r.g:0; /* the stint record restarts when he plays for a new club (applyFarm), so its count is this club's only */ /* count only this stint: appearances before a call-up are not credited to the stint after the next demotion (season review 12-02) */ else { const f=seasonTotalT(p,G.year,'퓨처스',tid); g=f&&f.g||0; } /* whole season when he never left the farm; old saves with no stint record yet keep the season total */
  return {u:Math.min(1,g/n),n,since}; }
/* {k:'rehab'|'dev', why} or null */
function sq3Tag(p){ if(!p||p.team==null||!sq3Live()||p.prospect||p.e1||p.joinY>G.year||milServing(p)||isAway(p))return null;
  if(p.injOut>=SQ3_REHAB_D)return {k:'rehab',why:`부상 ${p.injOut}일`}; if(p.frehab)return {k:'rehab',why:'재활 명단'};
  if(p.injOut>0||p.susp>G.day)return null; const s=sq3FutShare(p); if(!s)return null; const thr=p.isP?SQ3_SHARE_P:SQ3_SHARE_B;
  return s.u<thr?{k:'dev',why:`2군 ${s.n}경기 중 ${Math.round(s.u*s.n)}경기 출전`}:null; }
const sq3Label=t=>t?`3군 · ${SQ3_TAG[t.k]}`:'';
/* Coverage per 3군 coach role (staff screen). run: the club has an active 잔류군 coach. */
function sq3Cover(tid){ const C=coachesWork(tid), o={rs:0,rb:0,rd:0,rh:0,dev:0,run:['rs','rb','rd'].some(k=>coachActiveNow(C[k]))};
  for(const p of playersOf(tid)){ const t=sq3Tag(p); if(!t)continue; if(t.k==='rehab'){ o.rh++; continue; } o.dev++; if(p.isP)o.rs++; else { o.rb++; if(p.pos!=='C')o.rd++; } } return o; }
/* Season share of farm time as 육성 (0..1), from season totals: 1 with no futures play, 0 at the tag threshold or above. 0 in world build or when the club has no matching 잔류군 coach. */
function sq3DevShare(p,role){ if(WORLD_BUILD>0||!p||p.team==null||!G.coach)return 0; const C=coachesWork(p.team); if(!coachActiveNow(C[role||(p.isP?'rs':'rb')]))return 0;
  const t=sq3Tag(p); if(t&&t.k==='rehab')return 0; /* QC 12-18: a 재활 player is not counted as the 잔류군 coach's player (sq3Cover), so he gets no 잔류군 growth share either */
  const s=sq3FutShare(p); if(!s)return 0; const thr=p.isP?SQ3_SHARE_P:SQ3_SHARE_B; return s.u>=thr?0:1-s.u/thr; }
/* Staff screen text: players a 잔류군/재활군 coach covers now. '' for other roles */
function sq3CoachTxt(k,tid=G.user){ if(!['rs','rb','rd','rh'].includes(k))return ''; let o; try{ if(!sq3Live())return ' · 3군 담당은 정규시즌에 정해짐'; o=sq3Cover(tid); }catch(e){ return ''; } const n=o[k], c=coachesWork(tid)[k];
  if(!c)return k==='rh'?(n?` · 재활 선수 ${n}명은 컨디셔닝코치가 돌봄`:''):o.run?'':` · 3군 미운영${n?` · 3군 선수 ${n}명은 2군 코치가 지도`:''}`;
  return n?` · 맡은 선수 ${n}명`:k==='rh'?' · 맡은 선수 없음':' · 맡은 선수 없음(3군 선수 없음)'; }
