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
/* ===== 12-04 선발 라인업 요청 (cafe 12-04: the GM wants to pin a player's position, batting slot, regular role, or no rest for a while) =====
 G.lnReq = {pid:{t:tid, pos?:'2B', bat?:1..9, reg?:1, nr?:untilDay}}, stored per club (t): the same engine rule serves any club that has requests
 (AI GMs set none, so AI lineups are untouched). The manager follows unless the player is hurt, off the active roster or exhausted (fat >= RR_HARD);
 a stubborn manager keeps his own call now and then (lnOver: half of rrOverCh, withRng(rngHash('ln1204',...)), never main R()); the user club
 gets one mail line per override day in gameSide (views never write). Regular season and world build: requests apply only outside the world build.
 Old saves: no G.lnReq = no requests; nothing to migrate. */
const LN_NR_DAYS=[3,7,14];
function lnReqOf(tid,p){ const A=G&&G.lnReq, x=A&&p&&A[p.id]; return x&&typeof x==='object'&&x.t===tid&&p.team===tid?x:null; }
function lnOver(tid,day,pid,k){ return withRng(rngHash('ln1204',tid,day,pid,k),R)<rrOverCh(mgrOf(tid))/2; }
/* request value k for today, or null (none / expired / the manager overrides today) */
function lnLive(tid,p,k,day=G.day){ if(WORLD_BUILD)return null; const x=lnReqOf(tid,p); if(!x||x[k]==null)return null; if(k==='nr'&&!(x.nr>=day))return null; return lnOver(tid,day,p.id,k)?null:x[k]; }
function lnPosLocks(tid,bats){ const ov={}; if(!G.lnReq)return ov; for(const p of bats){ const pos=lnLive(tid,p,'pos'); if(pos&&ORDER.includes(pos)&&!ov[pos]&&!(pos==='C'&&p.pos!=='C'))ov[pos]=p.id; } return ov; }
function lnRegB(tid,p){ return G.lnReq&&lnLive(tid,p,'reg')?60:0; }
/* rest: a regular-lock or no-rest request keeps him in unless exhausted */
function lnNoRest(tid,p,day,fat){ if(!G.lnReq||(fat||0)>=RR_HARD)return false; return !!(lnLive(tid,p,'reg',day)||lnLive(tid,p,'nr',day)); }
/* batting slot locks applied after the manager's order */
function lnOrder(tid,order,day=G.day){ if(!G.lnReq)return order; const o=[...order]; const L=o.map(p=>[p,lnLive(tid,p,'bat',day)]).filter(x=>x[1]>=1&&x[1]<=o.length).sort((a,b)=>a[1]-b[1]);
  for(const [p,b] of L){ const i=o.indexOf(p); if(i<0||i===b-1)continue; o.splice(i,1); o.splice(b-1,0,p); } return o; }
/* user club: mail once a day when the manager set a request aside */
function lnOverNote(tid,day,ln){ if(tid!==G.user||G.unemp||WORLD_BUILD||!G.lnReq)return; const m=mgrOf(tid); const L=[];
  for(const id in G.lnReq){ const p=G.players[id], x=lnReqOf(tid,p); if(!x||!healthy(p))continue; for(const k of ['pos','bat','reg','nr']){ if(x[k]==null||(k==='nr'&&!(x.nr>=day)))continue; if(lnOver(tid,day,p.id,k))L.push(`${p.name}(${k==='pos'?(POSS[x.pos]||x.pos)+' 고정':k==='bat'?x.bat+'번 타순':k==='reg'?'주전 고정':'휴식 금지'})`); } }
  if(!L.length||(G.lnOvD===day))return; G.lnOvD=day; note('감독',`${m&&!m.interim?m.name+' 감독':'코치진'}: 오늘은 ${L.join(', ')} 요청 대신 제 판단대로 라인업을 짰습니다.`); }
/* GM sets a request. k: 'pos'|'bat'|'reg'|'nr', v: value or ''/null to clear */
function setLnReq(pid,k,v){ if(G.unemp)return '맡은 구단이 없습니다.'; const p=G.players[pid]; if(!p||p.team!==G.user||p.isP)return '우리 구단 야수만 정할 수 있습니다.';
  if(!['pos','bat','reg','nr'].includes(k))return ''; const A=G.lnReq&&typeof G.lnReq==='object'?G.lnReq:{}; const x=Object.assign({},A[pid]&&A[pid].t===G.user?A[pid]:{}); x.t=G.user;
  const clear=v===''||v==null||v===false||v==='0';
  if(k==='pos'){ if(clear)delete x.pos; else { if(!ORDER.includes(v))return '자리를 골라 주세요.'; if(v==='C'&&p.pos!=='C')return '포수는 포수만 맡을 수 있습니다.'; for(const id in A)if(+id!==pid&&A[id].t===G.user&&A[id].pos===v)delete A[id].pos; x.pos=v; } }
  if(k==='bat'){ if(clear)delete x.bat; else { const b=+v; if(!(b>=1&&b<=9))return '타순을 골라 주세요.'; for(const id in A)if(+id!==pid&&A[id].t===G.user&&A[id].bat===b)delete A[id].bat; x.bat=b; } }
  if(k==='reg'){ if(clear)delete x.reg; else x.reg=1; }
  if(k==='nr'){ if(clear)delete x.nr; else { const n=+v; if(!LN_NR_DAYS.includes(n))return '기간을 골라 주세요.'; x.nr=G.day+n; } }
  if(x.pos||x.bat||x.reg||x.nr!=null)A[pid]=x; else delete A[pid];
  for(const id in A){ const a=A[id]; if(!a||!(a.pos||a.bat||a.reg||a.nr!=null))delete A[id]; }
  if(Object.keys(A).length)G.lnReq=A; else delete G.lnReq;
  const m=G.mgr[G.user]; return `${p.name}: ${k==='pos'?(clear?'자리 감독에게 맡김':(POSS[v]||v)+' 고정'):k==='bat'?(clear?'타순 감독에게 맡김':v+'번 타순 고정'):k==='reg'?(clear?'주전 고정 해제':'주전 고정'):(clear?'휴식 금지 해제':v+'일 휴식 금지')}. ${m&&!m.interim?m.name+' 감독이 따르되, 부상·체력 바닥이면 빼고 고집에 따라 가끔 자기 판단대로 합니다.':''}`; }
/* ===== 12-04 rest days and rest replacements (cafe 12-04: a healthy, fresh regular sat for no reason; a LF played 2B with 0 experience) =====
 restFatW: the manager's random day off (06_game gameSide, same main R() draw) now scales with fatigue: fresh (fat <= 14) 10%, full at fat 50.
 restDhMove: when a fielder rests, the manager may move today's DH into that spot (if he can play it) and give the DH to the best bench bat,
   when that beats putting the bench player in the field (cafe ksh4089: "지타를 3루에 넣고 백업을 지타로"). Familiarity counts (posFitPen).
 restLog: the user club's last 12 rest days with the reason, shown in 선수단 > 전력 구성 > 라인업 요청. All clubs same rules; no main R(); off in the world build. */
function restFatW(fat){ return clamp(((fat||0)-10)/40,.1,1); }
function restDhMove(tid,day,ln,bench,rest,pos,p,best){ if(pos==='DH'||pos==='C')return false; const dh=ln.DH; if(!dh||dh===p||rest.has(dh.id)||dh.pos==='C'||posFitPen(dh,pos)>1)return false; /* only to a position he has played (natural or 50+ experience) */
  const fp=(q,k)=>posFitPen(q,k)/1.25; let q=null, qs=-1e9; for(const b of bench){ if(!b||b.isP||rest.has(b.id)||!healthy(b)||b===p)continue; if(isC(b)&&bench.filter(isC).length<=1)continue; const v=offV(b); if(v>qs){ qs=v; q=b; } }
  if(!q)return false; const a=posScore(best,pos)-fp(best,pos)+offV(dh), b=posScore(dh,pos)-fp(dh,pos)+offV(q); if(b<=a+.5)return false;
  ln[pos]=dh; ln.DH=q; bench.splice(bench.indexOf(q),1,p); restLog(tid,day,p,q,pos,p.fat||0,dh); return true; }
function restLog(tid,day,p,b,pos,fat,dh){ if(tid!==G.user||G.unemp||WORLD_BUILD||!p)return; const L=G.restLog=Array.isArray(G.restLog)?G.restLog:[]; if(L.some(x=>x.d===day&&x.p===p.id))return;
  L.unshift({d:day,p:p.id,b:b?b.id:null,pos,st:Math.round(100-clamp(fat||0,0,100)),...(dh?{dh:dh.id}:{})}); if(L.length>12)L.length=12; }
/* Batting order sanity (cafe 12-04: weak hitters batted 1st, 2nd and 5th). The five best hitters (OPS, ratings blended with this season's line) bat 1-5,
   the manager's style only decides who of those five bats where; 6-9 follow OPS. Off in the world build (orderList keeps the old order there). */
function orderCore(s,tid,f){ const {obp,ops,lead,two,slug,sm,tac,h}=f; const by=(arr,g)=>arr.sort((a,b)=>g(b)-g(a)); const take=(arr,g)=>{ by(arr,g); return arr.shift(); };
  const all=by([...s],ops), core=all.slice(0,5), low=all.slice(5);
  let top;
  if(sm>=62){ const a=take(core,p=>obp(p)*80+p.r.spd*.6-p.r.pow*.2), b=take(core,p=>p.r.con*1.3+p.r.eye*.3+p.r.spd*.3-p.r.pow*.5); by(core,slug); top=[a,b,...core]; }
  else if(sm<=38){ const a=take(core,lead), b=take(core,ops); by(core,slug); top=[a,b,...core]; }
  else if(tac>=64&&h<50){ const t3=core.slice(0,3), r2=core.slice(3); const one=take(t3,obp), four=take(t3,slug), two_=t3[0]; by(r2,slug); top=[one,two_,r2[0],four,r2[1]].filter(Boolean); }
  else if(h>=82){ top=core; }
  else { const four=take(core,slug), three=take(core,ops), a=take(core,lead), b=take(core,two); top=[a,b,three,four,...core]; }
  return [...top,...low]; }
