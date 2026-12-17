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
let _sq3G=null; /* per-day memo of club futures game days (screens call this per player) */
function sq3ClubG(tid,d){ const F=G.fl; if(!F||F.y!==G.year||!Array.isArray(F.games))return 0; const key=G.year+':'+G.day+':'+F.games.length;
  if(!_sq3G||_sq3G.k!==key)_sq3G={k:key}; let L=_sq3G[tid]; if(!L){ L=_sq3G[tid]=[]; for(const g of F.games)if((g.h===tid||g.a===tid)&&g.d<=G.day)L.push(g.d); }
  let n=0; for(const x of L)if(x>=d)n++; return n; }
/* futures playing share in the window: {u, n (club games), since} or null when the window is too short to judge */
function sq3FutShare(p,tid=p.team){ const open=G.cal&&G.cal.open||0, since=Math.max(open,p.downDay!=null&&p.downDay>=open?p.downDay:open), n=sq3ClubG(tid,since); if(n<SQ3_MIN_G)return null;
  const r=p.fdn, cur=r&&r.y===G.year&&r.t===tid; let g; if(since>open&&cur)g=r.d===p.downDay?r.g:0; /* count only this stint: appearances before a call-up are not credited to the stint after the next demotion (season review 12-02) */ else { const f=seasonTotalT(p,G.year,'퓨처스',tid); g=f&&f.g||0; } /* whole season when he never left the farm; old saves with no stint record yet keep the season total */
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
  const s=sq3FutShare(p); if(!s)return 0; const thr=p.isP?SQ3_SHARE_P:SQ3_SHARE_B; return s.u>=thr?0:1-s.u/thr; }
/* Staff screen text: players a 잔류군/재활군 coach covers now. '' for other roles */
function sq3CoachTxt(k,tid=G.user){ if(!['rs','rb','rd','rh'].includes(k))return ''; let o; try{ if(!sq3Live())return ' · 3군 담당은 정규시즌에 정해짐'; o=sq3Cover(tid); }catch(e){ return ''; } const n=o[k], c=coachesWork(tid)[k];
  if(!c)return k==='rh'?(n?` · 재활 선수 ${n}명은 컨디셔닝코치가 돌봄`:''):o.run?'':` · 3군 미운영${n?` · 3군 선수 ${n}명은 2군 코치가 지도`:''}`;
  return n?` · 맡은 선수 ${n}명`:k==='rh'?' · 맡은 선수 없음':' · 맡은 선수 없음(3군 선수 없음)'; }
