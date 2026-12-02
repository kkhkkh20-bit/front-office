/* ===== OOTP2 12-02 주전 휴식 규칙 (depth chart rest rules, user club only) =====
 Per lineup slot (the manager's starter at C/1B/.../DH) the GM may name a 1st-team backup and one rule:
   fat  : rest the starter when his stamina (100 - p.fat) is below v% (v in RR_FAT)
   n    : one day off after v straight starts (v in RR_N); the streak is G.rrSt[pid]=[last game day, starts]
   never: no rest days (the manager still rests a starter at fatigue >= RR_HARD, or when he overrides)
 The rule is an instruction the manager follows: after the manager's own rest draws (06_game gameSide, unchanged main R() calls) the user
 rule decides; a stubborn manager (ego, relation) sometimes keeps his own call (rrOver: withRng(rngHash('rr1202',...)), never main R()).
 The named backup takes the slot whenever the starter rests (any reason), if he is on the 1st-team bench, healthy and not resting.
 AI clubs, the world build and postseason games are untouched (rrOn). Stored only when the user sets something: G.restRules = {pos:{k,v,b}}.
 Old saves have no G.restRules (= no rules); nothing to migrate. */
const RR_KIND={'':'감독에게 맡김',fat:'체력 기준',n:'연속 출장',never:'휴식 없음'};
const RR_FAT=[80,70,60,50], RR_N=[3,4,5,6,8,10], RR_HARD=85, RR_GAP=3;
function rrAll(){ const A=G&&G.restRules; return A&&typeof A==='object'?A:null; }
function rrOf(pos){ const A=rrAll(), r=A&&A[pos]; return r&&typeof r==='object'?r:null; }
function rrOn(tid,ps){ return !ps&&!WORLD_BUILD&&tid===G.user&&!G.unemp&&!!rrAll(); }
/* stamina % the UI shows (fatigue 0-100 is p.fat) */
const rrSta=p=>Math.round(100-clamp(p&&p.fat||0,0,100));
function rrStreak(p,day){ const x=G.rrSt&&G.rrSt[p.id]; if(!Array.isArray(x))return 0; return day-x[0]>RR_GAP?0:x[1]|0; }
/* the manager keeps his own call now and then: stubborn (ego) managers more, close relations less. 2%~25%, fixed per day and slot */
function rrOverCh(m){ if(!m||m.interim)return .02; return clamp(.04+((m.ego??50)-50)/250-((m.rel??60)-60)/400,.02,.25); }
function rrOver(tid,day,pos){ const ch=rrOverCh(mgrOf(tid)); return withRng(rngHash('rr1202',tid,day,pos),R)<ch; }
/* c0: the manager's own decision (already drawn). Returns whether the starter rests today. */
function rrRest(tid,day,ps,pos,p,c0,fat){ if(!rrOn(tid,ps))return c0; const r=rrOf(pos); if(!r||!r.k||!p)return c0;
  if(r.k==='never'){ if(!c0)return false; return (fat||0)>=RR_HARD||rrOver(tid,day,pos); }
  if(c0)return true;
  const want=r.k==='fat'?100-(fat||0)<r.v:r.k==='n'?rrStreak(p,day)>=r.v:false;
  return want&&!rrOver(tid,day,pos); }
function rrBack(tid,ps,pos){ if(!rrOn(tid,ps))return null; const r=rrOf(pos); const q=r&&r.b!=null?G.players[r.b]:null; return q&&q.team===tid&&!q.isP&&healthy(q)?q:null; }
/* streaks only for slots with an 'n' rule (keeps the save small); the starter the manager picked counts a start unless he rested */
function rrTrack(tid,day,ps,ln,rest){ if(!rrOn(tid,ps))return; const A=rrAll(); let S=G.rrSt;
  for(const pos in A){ const r=A[pos], p=ln&&ln[pos]; if(!r||r.k!=='n'||!p)continue; S=S||(G.rrSt={});
    const x=S[p.id]; if(rest.has(p.id)){ S[p.id]=[day,0]; continue; } if(Array.isArray(x)&&x[0]===day)continue; S[p.id]=[day,rrStreak(p,day)+1]; }
  if(S)for(const id in S)if(!Array.isArray(S[id])||day-S[id][0]>30)delete S[id]; }
/* GM sets one slot. k '' clears the rule (the backup stays if set), b null/'' clears the backup. Returns a short message. */
function setRestRule(pos,k,v,b){ if(G.unemp)return '맡은 구단이 없습니다.'; if(!ORDER.includes(pos))return '자리를 골라 주세요.';
  const A=G.restRules&&typeof G.restRules==='object'?G.restRules:{}; const r=Object.assign({},A[pos]||{});
  if(k!==undefined){ if(!(k in RR_KIND))return '규칙을 골라 주세요.'; if(k){ r.k=k; const L=k==='fat'?RR_FAT:k==='n'?RR_N:null; if(L){ v=+v; r.v=L.includes(v)?v:(L.includes(r.v)?r.v:L[2]); } else delete r.v; } else { delete r.k; delete r.v; } }
  if(b!==undefined){ const q=b===''||b==null?null:G.players[b]; if(b!==''&&b!=null&&!q)return '선수를 찾을 수 없습니다.'; if(q&&(q.team!==G.user||q.isP))return '우리 구단 야수만 백업으로 정할 수 있습니다.'; if(q)r.b=q.id; else delete r.b; }
  if(r.k||r.b!=null)A[pos]=r; else delete A[pos];
  if(Object.keys(A).length)G.restRules=A; else { delete G.restRules; delete G.rrSt; }
  return '휴식 규칙을 저장했습니다.'; }
/* what the rule means for today's starter (UI chip): 'rest' (rule says rest next game), 'ok', or '' (no rule) */
function rrToday(pos,p){ const r=rrOf(pos); if(!r||!r.k||!p)return ''; if(r.k==='never')return 'keep';
  const day=G.day; const want=r.k==='fat'?rrSta(p)<r.v:rrStreak(p,day)>=r.v; return want?'rest':'ok'; }
