/* ===== In-game editor, phase 1 (owner 12-06) =====
 - Available only while the save's difficulty is 쉬움 or 보통 (G.cfg.hard off). Difficulty only goes up during a game (40a hardOn), so once 어려움 the editor stays closed.
 - Every applied edit that changes ability, contract, roster or money calls markEdited (22d_edited: sticky G.edited, never cleared; ladder/cup/server records refuse the save)
   and writes one line to G.editLog (newest first, EDR_LOG_MAX lines, shown in settings). Names, club names and colours go through the existing cosmetic paths
   (setPlayerName, applyTeamNames, setTeamLogo): owner 11-18 rule, cosmetic changes do not taint the save; they are still logged.
 - All values are validated and clamped before anything is written (ratings/potential 20-80, age 16-45, morale 0-100, salary >= MIN_SAL). A call either applies all its fields or none.
 - Derived values: OVR is computed from r on demand (01_rules ovr); the season growth cap base (p.gy) is re-based so an edit is not clawed back by the +5/year cap;
   G.mvN is bumped so the roster/payroll/strength caches keyed on it (faPC, sqAutoCalc, pick6, market caches) are rebuilt.
 - No main RNG: every mutation runs inside withRng(rngHash('edr',...)), so helper code that might draw a number cannot touch R(). Not used while the world is built. */
const EDR_LOG_MAX=300;
const EDR_POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
const EDR_RL={con:'컨택',pow:'파워',eye:'선구안',spd:'주력',def:'수비',vit:'체력',stf:'구위',ctl:'제구',sta:'스태미나'};
const EDR_TH=['우','좌'], EDR_BT=['우','좌','양'];
const EDR_SAL_MAX=20000; /* 200억(백만원 단위) */
const EDR_CASH_MAX=1000000;
function edrWhy(g){ g=g===undefined?G:g; if(!g||!g.players)return '게임을 불러온 뒤 쓸 수 있습니다.'; if(g.cfg&&g.cfg.hard)return '에디터는 쉬움·보통 난이도에서만 쓸 수 있습니다. 어려움으로 올린 게임에서는 쓸 수 없습니다.'; if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return '세계를 만드는 중입니다.'; return ''; }
const edrAllowed=g=>!edrWhy(g);
const editorOn=()=>edrAllowed();
function edrLog(kind,txt,g){ g=g||G; const L=g.editLog=Array.isArray(g.editLog)?g.editLog:[]; L.unshift({y:g.year|0,d:g.day|0,k:String(kind||''),t:String(txt||'').slice(0,240)}); if(L.length>EDR_LOG_MAX)L.length=EDR_LOG_MAX; }
/* taint=true: ability/contract/roster/money edit (sticky flag + count). false: cosmetic, log only */
function edrCommit(kind,txt,taint){ if(taint)markEdited(kind); edrLog(taint?kind:'cosm',txt); G.mvN=(G.mvN||0)+1; }
const edrR1=x=>Math.round(x*10)/10;
const edrNum=v=>{ if(v===''||v==null)return NaN; const x=+v; return Number.isFinite(x)?x:NaN; };
const edrRun=(id,fn)=>withRng(rngHash('edr',G.year,G.day,id,G.mvN||0),fn);

/* P: {name, age, th, bt, pos, subs:[pos], r:{key:v}, pot, mor, injClear, sal, yrs}. Values in internal units (ratings 20-80). Returns {err, n, txt} */
function edrPlayer(id,P){ const why=edrWhy(); if(why)return {err:why,n:0,txt:''}; const p=G.players&&G.players[id]; if(!p)return {err:'선수를 찾을 수 없습니다.',n:0,txt:''}; P=P||{};
  const ch=[], cos=[], A=[]; const bad=m=>({err:m,n:0,txt:''});
  /* validate everything first */
  if(P.name!=null&&String(P.name).trim()!==p.name){ const e=typeof cosmNameErr==='function'?cosmNameErr(P.name):''; if(e)return bad(e); const nm=String(P.name).trim(); A.push(()=>{ const old=p.name; const e2=setPlayerName(p.id,nm); if(!e2)cos.push(`이름 ${old}→${p.name}`); }); }
  if(P.r&&typeof P.r==='object')for(const k in P.r){ if(!p.r||!(k in p.r))return bad('이 선수에게 없는 능력치입니다.'); const x=edrNum(P.r[k]); if(isNaN(x))return bad('능력치에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80); if(v!==p.r[k]){ const o=p.r[k]; A.push(()=>{ p.r[k]=v; ch.push(`${EDR_RL[k]||k} ${o}→${v}`); }); } }
  if(P.pot!=null){ const x=edrNum(P.pot); if(isNaN(x))return bad('잠재력에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80); if(Math.abs(v-(p.pot||0))>=.05){ const o=p.pot; A.push(()=>{ p.pot=v; if(p.potB!=null&&p.potB>v)p.potB=v; ch.push(`잠재력 ${edrR1(o||0)}→${v}`); }); } }
  if(P.twr&&typeof P.twr==='object'){ const T=p.tw&&p.tw.r; if(!T)return bad('투타겸업 선수가 아닙니다.'); for(const k in P.twr){ if(!(k in T))return bad('이 선수에게 없는 능력치입니다.'); const x=edrNum(P.twr[k]); if(isNaN(x))return bad('능력치에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80); if(v!==T[k]){ const o=T[k]; A.push(()=>{ T[k]=v; ch.push(`${p.isP?'타자':'투수'} ${EDR_RL[k]||k} ${o}→${v}`); }); } } } /* cafe 12-07: the other side of a two-way player */
  if(P.twpot!=null){ const W=p.tw; if(!W||!W.r)return bad('투타겸업 선수가 아닙니다.'); const x=edrNum(P.twpot); if(isNaN(x))return bad('잠재력에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80); if(Math.abs(v-(W.pot||0))>=.05){ const o=W.pot; A.push(()=>{ W.pot=v; if(W.potB!=null&&W.potB>v)W.potB=v; ch.push(`${p.isP?'타자':'투수'} 잠재력 ${edrR1(o||0)}→${v}`); }); } }
  if(P.age!=null){ const x=edrNum(P.age); if(isNaN(x))return bad('나이에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),16,45); if(v!==p.age){ const o=p.age; A.push(()=>{ p.age=v; ch.push(`나이 ${o}→${v}`); }); } }
  if(P.th!=null&&P.th!==p.th){ if(!EDR_TH.includes(P.th))return bad('던지는 손은 우·좌 중 하나입니다.'); const o=p.th; A.push(()=>{ p.th=P.th; ch.push(`투 ${o}→${P.th}`); }); }
  if(P.bt!=null&&P.bt!==p.bt){ if(!EDR_BT.includes(P.bt))return bad('치는 손은 우·좌·양 중 하나입니다.'); const o=p.bt; A.push(()=>{ p.bt=P.bt; ch.push(`타 ${o}→${P.bt}`); }); }
  if(P.pos!=null&&P.pos!==p.pos){ if(p.isP)return bad('투수의 포지션은 아직 바꿀 수 없습니다.'); if(!EDR_POS.includes(P.pos))return bad('고를 수 없는 포지션입니다.'); const o=p.pos;
    A.push(()=>{ const E=pexpEnsure(p); if(POS_F.includes(o))E[o]=100; p.pos=P.pos; delete E[P.pos]; ch.push(`포지션 ${POSK[o]||o}→${POSK[P.pos]||P.pos}`); }); }
  if(Array.isArray(P.subs)&&!p.isP){ const S=[...new Set(P.subs.map(String))]; if(S.some(k=>!POS_F.includes(k)))return bad('고를 수 없는 포지션입니다.');
    A.push(()=>{ const now=subsOf(p).slice().sort().join(), want=S.filter(k=>k!==p.pos).sort(); if(now===want.join())return; const E=pexpEnsure(p);
      for(const k of POS_F){ if(k===p.pos)continue; const on=want.includes(k); if(on&&!((E[k]||0)>=50))E[k]=75; else if(!on&&(E[k]||0)>=50)E[k]=30; } ch.push(`가능 포지션 ${want.map(k=>POSK[k]||k).join('·')||'없음'}`); }); }
  if(P.mor!=null){ const x=edrNum(P.mor); if(isNaN(x))return bad('사기에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,100); if(v!==Math.round(p.mor??50)){ const o=p.mor; A.push(()=>{ p.mor=v; ch.push(`사기 ${Math.round(o??50)}→${v}`); }); } }
  if(P.injClear&&(p.injOut||0)>0){ A.push(()=>{ const nm=typeof injNow==='function'?injNow(p):'부상'; injSetRemaining(p,0); p.injOut=0; delete p.injK; ch.push(`부상 회복(${nm})`); }); }
  if(P.sal!=null){ if(p.team==null)return bad('소속 구단이 없는 선수는 연봉을 고칠 수 없습니다.'); if(p.foreign)return bad('외국인 선수 계약은 아직 고칠 수 없습니다.'); const x=edrNum(P.sal); if(isNaN(x))return bad('연봉에 숫자를 넣어 주세요.');
    const v=clamp(Math.round(x),MIN_SAL,EDR_SAL_MAX); if(v!==p.sal){ const o=p.sal; A.push(()=>{ p.sal=v; ch.push(`연봉 ${money(o||0)}→${money(v)}`); }); } }
  if(P.yrs!=null){ const x=edrNum(P.yrs); if(isNaN(x))return bad('계약 기간에 숫자를 넣어 주세요.'); const v=Math.round(x);
    if(v!==(p.yrs||0)){ if(p.team==null||p.foreign||!p.faC)return bad('남은 계약 기간은 다년(FA) 계약 선수만 고칠 수 있습니다.'); const w=clamp(v,1,8), o=p.yrs||0; if(w!==o)A.push(()=>{ p.yrs=w; p.cyrs=Math.max(p.cyrs||0,w); ch.push(`남은 계약 ${o}년→${w}년`); }); } }
  if(!A.length)return {err:'',n:0,txt:''};
  edrRun(id,()=>{ for(const f of A)f(); if(ch.length&&p.gy&&p.gy.y===G.year)p.gy={y:G.year,o:Math.floor(growProj(p)*100+1e-6)/100}; }); /* growth-cap base follows the edit */
  const kind=ch.some(t=>/^(연봉|남은 계약)/.test(t))&&!ch.some(t=>!/^(연봉|남은 계약)/.test(t))?'contract':ch.some(t=>/^(컨택|파워|선구안|주력|수비|체력|구위|제구|스태미나|잠재력)/.test(t))?'rating':'player';
  const txt=`${p.name}(${p.team!=null?tnick(p.team):'소속 없음'}): ${[...cos,...ch].join(', ')}`;
  if(ch.length)edrCommit(kind,txt,true); else if(cos.length)edrCommit('cosm',txt,false);
  return {err:'',n:ch.length+cos.length,txt}; }

/* Team grid: rows [{id, r:{k:v}, pot}] in one go; validates all rows first. Returns {err, n} */
function edrGrid(rows){ const why=edrWhy(); if(why)return {err:why,n:0}; if(!Array.isArray(rows))return {err:'바꿀 선수가 없습니다.',n:0};
  for(const x of rows){ const p=G.players[x&&x.id]; if(!p)return {err:'선수를 찾을 수 없습니다.',n:0}; for(const k in (x.r||{})){ if(!p.r||!(k in p.r)||isNaN(edrNum(x.r[k])))return {err:`${p.name}: 능력치 값을 확인해 주세요.`,n:0}; } if(x.pot!=null&&isNaN(edrNum(x.pot)))return {err:`${p.name}: 잠재력 값을 확인해 주세요.`,n:0}; }
  let n=0; for(const x of rows){ const r=edrPlayer(x.id,{r:x.r,pot:x.pot}); if(r.err)return {err:r.err,n}; if(r.n)n++; } return {err:'',n}; }

/* Club: {nick, disp, abbr, c1, c2, c3, cash, sign (영입 예산 남은 금액 목표), ops (운영비 남은 금액 목표)}. Names/colours = cosmetic paths. */
function edrTeam(tid,P){ const why=edrWhy(); if(why)return {err:why,n:0,txt:''}; const t=G.teams&&G.teams[tid]; if(!t)return {err:'구단을 찾을 수 없습니다.',n:0,txt:''}; P=P||{}; const bad=m=>({err:m,n:0,txt:''});
  const ch=[], cos=[];
  const nm={}; for(const k of ['nick','disp','abbr'])if(P[k]!=null&&String(P[k]).trim()!==String((k==='nick'?t.nick:t[k])||''))nm[k]=String(P[k]);
  const col={}; const P0=tpal(t); for(const [k,i] of [['c1',0],['c2',1],['c3',2]])if(P[k]!=null&&String(P[k]).toLowerCase()!==String((t.logo&&t.logo[k])||P0[i]).toLowerCase())col[k]=String(P[k]);
  let cash=null; if(P.cash!=null){ const x=edrNum(P.cash); if(isNaN(x))return bad('자금에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX); if(v!==Math.round(t.cash||0))cash=v; }
  const b3=(P.sign!=null||P.ops!=null)&&typeof b3Of==='function'?b3Of(tid):null; let dS=0,dO=0;
  if(P.sign!=null){ const x=edrNum(P.sign); if(isNaN(x))return bad('영입 예산에 숫자를 넣어 주세요.'); if(!b3)return bad('올해 예산이 아직 없습니다.'); dS=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX)-b3Left(tid,'s'); }
  if(P.ops!=null){ const x=edrNum(P.ops); if(isNaN(x))return bad('운영비에 숫자를 넣어 주세요.'); if(!b3)return bad('올해 예산이 아직 없습니다.'); dO=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX)-b3Left(tid,'o'); }
  if(Object.keys(nm).length){ const e=applyTeamNames([{id:tid,city:t.city,nick:nm.nick??t.nick,...('disp' in nm?{disp:nm.disp}:{}),...('abbr' in nm?{abbr:nm.abbr}:{})}]); if(e)return bad(e); cos.push('이름 '+tfull(t)); }
  if(Object.keys(col).length){ const e=setTeamLogo(tid,col); if(e)return bad(e); cos.push('구단 색'); }
  edrRun('t'+tid,()=>{ if(cash!=null){ const o=t.cash||0; t.cash=cash; ch.push(`자금 ${money(o)}→${money(cash)}`); }
    if(dS){ b3.gS=Math.round((b3.gS||0)+dS); ch.push(`영입 예산 ${dS>0?'+':''}${money(dS)}`); } if(dO){ b3.gO=Math.round((b3.gO||0)+dO); ch.push(`운영비 ${dO>0?'+':''}${money(dO)}`); } });
  if(!ch.length&&!cos.length)return {err:'',n:0,txt:''};
  const txt=`${tfull(t)}: ${[...cos,...ch].join(', ')}`; if(ch.length)edrCommit('funds',txt,true); else edrCommit('cosm',txt,false); return {err:'',n:ch.length+cos.length,txt}; }

/* Move a player to another club or to the free pool (to=null) without trade logic. Same bookkeeping as a trade/release (mvLog, contract terms, lineup sweep). */
function edrMoveWhy(p,to){ if(!p)return '선수를 찾을 수 없습니다.'; if(p.prospect||p.fdPool)return '드래프트 대상 선수는 옮길 수 없습니다.'; if(p.foreign)return '외국인 선수는 아직 옮길 수 없습니다(보유 한도 규칙).';
  if(p.ovsWait||p.retAsk||p.wv)return '지금 상태(해외 진출·은퇴 의사·웨이버)에서는 옮길 수 없습니다.'; if(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id))return 'FA 시장에 나온 선수는 시장이 끝난 뒤 옮길 수 있습니다.';
  if(to!=null&&!G.teams[to])return '구단을 찾을 수 없습니다.'; if((p.team??null)===(to??null))return '이미 그 구단 소속입니다.'; if(p.team==null&&!isFree(p))return '이 선수는 지금 옮길 수 없습니다.';
  if(to!=null&&rosterN(to)>=ROSTER_MAX)return `${tnick(to)} 정식 명단이 가득 찼습니다(${ROSTER_MAX}명).`; return ''; }
function edrMove(id,to){ const why=edrWhy(); if(why)return {err:why}; const p=G.players&&G.players[id]; to=to===''||to==null||to==='fa'?null:+to; const e=edrMoveWhy(p,to); if(e)return {err:e};
  const from=p.team??null;
  edrRun(id,()=>{ if(to==null){ toFree(p,'에디터로 소속 해제',0,true); }
    else { if(from==null){ delete p.freeSince; delete p.freeDay; delete p.relT; delete p.relD; delete p.faLeft; p.sal=Math.max(p.sal||0,MIN_SAL); p.yrs=p.yrs||0; }
      tradeTerms(p,to); p.team=to; story(p,`에디터로 ${tname(to)} 이동`,'move'); mvLog('에디터 이동',p,from,to,'에디터'); }
    try{ leaveSweep(); }catch(x){} });
  const txt=`${p.name}: ${from!=null?tnick(from):'소속 없음'} → ${to!=null?tnick(to):'소속 없음(자유계약)'}`; edrCommit('roster',txt,true); return {err:'',txt}; }
