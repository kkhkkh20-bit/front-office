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
/* 12-05 review #65: rest rules, streaks and the rest log belong to the club that set them (G.rrT). After the GM changes clubs the old club's set is
   parked in G.rrBy[tid] and the new club's own set (if he managed it before) comes back. Lazy, idempotent, no RNG; old saves have no tag and keep theirs. */
function rrSync(){ if(!G||G.unemp)return; const t=G.rrT; if(t==null||t===G.user)return; const B=G.rrBy=G.rrBy&&typeof G.rrBy==='object'?G.rrBy:{}, o={};
  if(G.restRules)o.rules=G.restRules; if(G.rrSt)o.st=G.rrSt; if(Array.isArray(G.restLog)&&G.restLog.length)o.log=G.restLog; if(Object.keys(o).length)B[t]=o; else delete B[t];
  delete G.restRules; delete G.rrSt; delete G.restLog; const s=B[G.user]; if(s){ if(s.rules)G.restRules=s.rules; if(s.st)G.rrSt=s.st; if(s.log)G.restLog=s.log; delete B[G.user]; }
  G.rrT=G.user; if(!Object.keys(B).length)delete G.rrBy; }
const rrMine=()=>{ if(G&&!G.unemp)G.rrT=G.user; };
/* 12-06x review: an untagged (pre-12-05) set belongs to the club the GM held when it was saved. Tag it before G.user changes (switchTeam) and on load. Idempotent, no RNG. */
function rrTagLegacy(owner){ if(!G||G.rrT!=null||owner==null)return false; if(!G.restRules&&!G.rrSt&&!(Array.isArray(G.restLog)&&G.restLog.length))return false; G.rrT=owner; return true; }
// The club may still be active, awaiting rrSync, or parked after a GM change.
function rrDeparture(tid,id){
  const active=(G.rrT??G.user)===tid, club=active?G:G.rrBy?.[tid];
  if(!club||id==null)return;
  const rules=active?'restRules':'rules', streak=active?'rrSt':'st';
  delete club[streak]?.[id];
  const A=club[rules]; if(!A)return;
  for(const [pos,r] of Object.entries(A)){
    if(r?.b==null||String(r.b)!==String(id))continue;
    delete r.b;
    if(!r.k)delete A[pos];
  }
  if(!Object.keys(A).length){ delete club[rules]; delete club[streak]; }
}
function rrAll(){ rrSync(); const A=G&&G.restRules; return A&&typeof A==='object'?A:null; }
function rrOf(pos){ const A=rrAll(), r=A&&A[pos]; return r&&typeof r==='object'?r:null; }
function rrOn(tid,ps){ return !ps&&!WORLD_BUILD&&tid===G.user&&!G.unemp&&!!rrAll(); }
/* stamina % the UI shows (fatigue 0-100 is p.fat) */
const rrStaOf=fat=>Math.round(100-clamp(fat||0,0,100)), rrSta=p=>rrStaOf(p&&p.fat); /* QC 12-18 #5: the 'fat' rule compares this shown integer % (69.6% shows 70% and passes a 70% rule) */
function rrStreak(p,day){ const x=G.rrSt&&G.rrSt[p.id]; if(!Array.isArray(x))return 0; return day-x[0]>RR_GAP?0:x[1]|0; }
/* the manager keeps his own call now and then: stubborn (ego) managers more, close relations less. 2%~25%, fixed per day and slot */
function rrOverCh(m){ if(!m||m.interim)return .02; return clamp(.04+((m.ego??50)-50)/250-((m.rel??60)-60)/400,.02,.25); }
function rrOver(tid,day,pos){ const ch=rrOverCh(mgrFx(tid)); return withRng(rngHash('rr1202',tid,day,pos),R)<ch; }
/* c0: the manager's own decision (already drawn). Returns whether the starter rests today. */
function rrRest(tid,day,ps,pos,p,c0,fat){ if(!rrOn(tid,ps))return c0; const r=rrOf(pos); if(!r||!r.k||!p)return c0;
  if(r.k==='never'){ if(!c0)return false; return (fat||0)>=RR_HARD||rrOver(tid,day,pos); }
  if(c0)return true;
  const want=r.k==='fat'?rrStaOf(fat)<r.v:r.k==='n'?rrStreak(p,day)>=r.v:false;
  return want&&!rrOver(tid,day,pos); }
/* cafe 12-12 (뤼롱): with an agreed game-plan lineup (47d) the slot's starter is the plan's player there, as 포지션 배치도 (gpShowDepth) and the game
   (gpLnApply) use, not the manager's depth pick. gameSide applies a slot rule/backup to the manager's starter only when every agreed line puts that same
   player in that slot; gpLnApply checks the plan's starters. True when no agreed lineup applies. Read-only, no RNG. */
function rrKey(tid,ps,pos,p){ if(!p||!rrOn(tid,ps))return true; const g=typeof gpCur==='function'&&gpOn()?gpCur(tid):null; if(!g||!g.L)return true;
  for(const k of ['lnR','lnL']){ const a=g.L[k]; if(Array.isArray(a)&&a.length===9&&!a.some(x=>Array.isArray(x)&&x[0]===p.id&&x[1]===pos))return false; } return true; }
/* QC 12-18 #2: a GM rest rule that could not be followed (no substitute) is reported after the game (an unread repeat is not sent again, 28 mail); the starter's streak keeps counting. No RNG, nothing stored */
function rrFail(tid,day,ps,pos,p,defer){ if(!p||!rrOn(tid,ps)||!rrRest(tid,day,ps,pos,p,false,p.fat||0))return; /* only when the GM's rule asked for the rest (rrOver: withRng, same answer as the game's own check) */
  if(typeof note==='function'){ const msg=`대체 선수가 없어 ${p.name}이(가) 그대로 나갔습니다(${POSS[pos]||pos} 휴식 지시).`; const write=()=>note('엔트리',msg,p.id); if(defer)defer.push(write); else write(); } }
function rrBack(tid,ps,pos){ if(!rrOn(tid,ps))return null; const r=rrOf(pos); const q=r&&r.b!=null?G.players[r.b]:null; return q&&q.team===tid&&!q.isP&&healthy(q)?q:null; }
/* QC 12-18 #2: streaks follow the actual starting lineup. ln: each slot's starter (the manager's, or the plan's); returns the ids among them who did not start */
function rrSat(ln,order){ const on=new Set((order||[]).map(p=>p&&p.id)), S=new Set(); for(const k in ln){ const p=ln[k]; if(p&&!on.has(p.id))S.add(p.id); } return S; }
/* streaks only for slots with an 'n' rule (keeps the save small); the starter the manager picked counts a start unless he rested */
/* 12-05 review #66: a doubleheader is two starts. The streak row keeps the day's game number ([day,n,gi]); a repeat of the same game (retry,
   re-prepared lineup) still counts once */
const rrGi=(tid,day)=>typeof RAIN_GI==='object'&&RAIN_GI&&RAIN_GI.day===day&&(RAIN_GI.h===tid||RAIN_GI.a===tid)?RAIN_GI.i||1:1;
function rrTrack(tid,day,ps,ln,rest,starters){ if(!rrOn(tid,ps))return; const A=rrAll(),gi=rrGi(tid,day);
  let S=G.rrSt; const on=new Set((starters||Object.values(ln||{}).filter(p=>p&&!rest.has(p.id))).filter(Boolean).map(p=>String(p.id)));
  const ids=new Set(Object.keys(S||{})); for(const pos in A){ const p=ln?.[pos]; if(p&&A[pos]?.k==='n')ids.add(String(p.id)); }
  for(const id of ids){ const x=S?.[id], p=G.players[id]; if(!p||p.team!==tid||Array.isArray(x)&&day-x[0]>30&&!on.has(id)){if(S)delete S[id];continue;}
    if(Array.isArray(x)&&x[0]===day&&(x[2]||1)>=gi)continue;
    const n=on.has(id)?rrStreak(p,day)+1:0; if(!n&&x?.[1]===0)continue;
    S=S||(G.rrSt={}); S[id]=gi>1?[day,n,gi]:[day,n];
  } rrMine(); }
/* GM sets one slot. k '' clears the rule (the backup stays if set), b null/'' clears the backup. Returns a short message. */
function setRestRule(pos,k,v,b){ if(G.unemp)return '맡은 구단이 없습니다.'; if(!ORDER.includes(pos))return '자리를 골라 주세요.';
  rrSync(); rrMine(); const A=G.restRules&&typeof G.restRules==='object'?G.restRules:{}; const r=Object.assign({},A[pos]||{});
  if(k!==undefined){ if(!(k in RR_KIND))return '규칙을 골라 주세요.'; if(k){ r.k=k; const L=k==='fat'?RR_FAT:k==='n'?RR_N:null; if(L){ v=+v; r.v=L.includes(v)?v:(L.includes(r.v)?r.v:L[2]); } else delete r.v; } else { delete r.k; delete r.v; } }
  if(b!==undefined){ const q=b===''||b==null?null:G.players[b]; if(b!==''&&b!=null&&!q)return '선수를 찾을 수 없습니다.'; if(q&&(q.team!==G.user||q.isP))return '우리 구단 야수만 백업으로 정할 수 있습니다.'; if(q)r.b=q.id; else delete r.b; }
  if(r.k||r.b!=null)A[pos]=r; else delete A[pos];
  if(Object.keys(A).length)G.restRules=A; else { delete G.restRules; delete G.rrSt; }
  return '휴식 규칙을 저장했습니다.'; }
/* what the rule means for today's starter (UI chip): 'rest' (rule says rest next game), 'ok', or '' (no rule) */
function rrToday(pos,p){ const r=rrOf(pos); if(!r||!r.k||!p)return ''; if(r.k==='never')return 'keep';
  const day=G.day; const want=r.k==='fat'?rrSta(p)<r.v:rrStreak(p,day)>=r.v; return want?'rest':'ok'; }
/* ===== 12-04 rest days and rest replacements (cafe 12-04: a healthy, fresh regular sat for no reason; a LF played 2B with 0 experience) =====
 restFatW: the manager's random day off (06_game gameSide, same main R() draw) now scales with fatigue: fresh (fat <= 14) 10%, full at fat 50.
 restDhMove: when a fielder rests, the manager may move today's DH into that spot (if he can play it) and give the DH to the best bench bat,
   when that beats putting the bench player in the field (cafe ksh4089: "지타를 3루에 넣고 백업을 지타로"). Familiarity counts (posFitPen).
 restLog: the user club's last 12 rest days with the reason, shown under 선수단 > 전력 구성 > 휴식 규칙 (information only). All clubs same rules; no main R(); off in the world build. */
/* 12-04 lineup changes apply in the regular season and postseason only (not the world build, not spring games), so new worlds match main */
function lnNewOn(){ return !WORLD_BUILD&&!!G&&!!G.cal&&(period()==='season'||period()==='post'); }
/* 12-05 cafe: batting order and position familiarity are the manager's judgment in every game he runs, spring games included (a big-ball leadoff hole,
   a small-ball #5 hole and defense-first managers moving gloves to positions they never played came from the old spring-game rules). Off only while the world is built */
function lnMgrOn(){ return !WORLD_BUILD&&!!G&&!!G.cal; }
function restFatW(fat){ return clamp(((fat||0)-10)/40,.1,1); }
function restDhMove(tid,day,ln,bench,rest,pos,p,best,report=restLog){ if(pos==='DH'||pos==='C')return false; const dh=ln.DH; if(!dh||dh===p||rest.has(dh.id)||dh.pos==='C'||posFitPen(dh,pos)>1)return false; /* only to a position he has played (natural or 50+ experience) */
  const fp=(q,k)=>posFitPen(q,k)/1.25; let q=null, qs=-1e9; for(const b of bench){ if(!b||b.isP||rest.has(b.id)||!healthy(b)||b===p)continue; if(isC(b)&&bench.filter(isC).length<=1)continue; const v=offV(b); if(v>qs){ qs=v; q=b; } }
  if(!q)return false; const a=posScore(best,pos)-fp(best,pos)+offV(dh), b=posScore(dh,pos)-fp(dh,pos)+offV(q); if(b<=a+.5)return false;
  ln[pos]=dh; ln.DH=q; bench.splice(bench.indexOf(q),1,p); report(tid,day,p,q,pos,p.fat||0,dh); return true; }
function restLog(tid,day,p,b,pos,fat,dh){ if(tid!==G.user||G.unemp||WORLD_BUILD||!p)return; rrSync(); rrMine(); const L=G.restLog=Array.isArray(G.restLog)?G.restLog:[]; if(L.some(x=>x.d===day&&x.p===p.id))return;
  L.unshift({d:day,p:p.id,b:b?b.id:null,pos,st:Math.round(100-clamp(fat||0,0,100)),...(dh?{dh:dh.id}:{})}); if(L.length>12)L.length=12; }
/* Batting order sanity (cafe 12-04: weak hitters batted 1st, 2nd and 5th). The five best hitters (OPS, ratings blended with this season's line) bat 1-5,
   the manager's style only decides who of those five bats where; 6-9 follow OPS. Off in the world build (orderList keeps the old order there). */
function orderCore(s,tid,f){ const {obp,ops,lead,two,slug,sm,tac,h}=f; const by=(arr,g)=>arr.sort((a,b)=>g(b)-g(a)); const take=(arr,g)=>{ by(arr,g); return arr.shift(); };
  const all=by([...s],ops), core=all.slice(0,5), low=all.slice(5);
  /* 12-05 cafe: a big-ball leadoff could be the 6th-best on-base man (lead/speed scores outweighed OBP). Every style's leadoff comes from the top-three
     on-base hitters among the five (when one is there); the style only picks which of them */
  const big=[...core].sort((a,b)=>slug(b)-slug(a))[0], pick=(c,g)=>{ by(c,g); core.splice(core.indexOf(c[0]),1); return c[0]; }, nb=c=>{ const x=c.filter(p=>p!==big); return x.length?x:c; }; /* the best slugger bats 3-5 in every style */
  const ob3=new Set(by([...s],obp).slice(0,3).map(p=>p.id)), takeLead=g=>{ const c=nb(core).filter(p=>ob3.has(p.id)); return pick(c.length?c:nb(core),g); }, take2=g=>pick(nb(core),g);
  let top;
  if(sm>=62){ const a=takeLead(p=>obp(p)*80+p.r.spd*.6-p.r.pow*.2), b=take2(p=>p.r.con*1.3+p.r.eye*.3+p.r.spd*.3-p.r.pow*.5); by(core,slug); top=[a,b,...core]; }
  else if(sm<=38){ const a=takeLead(lead), b=take2(two); by(core,slug); top=[a,b,...core]; } /* 12-05: #2 is the contact bat (was the best OPS), so the three best sluggers bat 3-5 */
  else if(tac>=64&&h<50){ const one=takeLead(obp), four=take(core,slug), two_=take(core,ops); by(core,slug); top=[one,two_,core[0],four,core[1]].filter(Boolean); } /* 12-05: leadoff by the on-base rule; still the best remaining bat 2nd and the top slugger 4th */
  else if(h>=82){ const a=takeLead(obp), b=take2(ops); by(core,ops); top=[a,b,...core]; } /* 12-05: was plain OPS order (best bat leading off, the on-base rule above) */
  else { const a=takeLead(lead), four=take(core,slug), three=take(core,ops), b=take(core,two); top=[a,b,three,four,...core]; } /* 12-05: leadoff is chosen first (on-base rule), then cleanup, #3, #2 */
  return [...top,...low]; }
