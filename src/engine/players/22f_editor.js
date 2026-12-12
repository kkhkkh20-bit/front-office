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
/* injury proneness p.inj (01_rules injRoll .03-.42, grows to .45 after long injuries) shown x100; days left of a current injury */
const EDR_INJ_MIN=3, EDR_INJ_MAX=45, EDR_INJ_DAYS=365;
const edrInjV=p=>Math.round((p.inj??.14)*100);
const edrInjParts=()=>[...new Set(Object.values(INJ).map(x=>x&&x.part).filter(x=>x&&x!=='몸'))];
function edrWhy(g){ g=g===undefined?G:g; if(!g||!g.players)return '게임을 불러온 뒤 쓸 수 있습니다.'; if(g.cfg&&g.cfg.hard)return '에디터는 쉬움·보통 난이도에서만 쓸 수 있습니다. 어려움으로 올린 게임에서는 쓸 수 없습니다.'; if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return '세계를 만드는 중입니다.'; return ''; }
const edrAllowed=g=>!edrWhy(g);
const editorOn=()=>edrAllowed();
function edrLog(kind,txt,g){ g=g||G; const L=g.editLog=Array.isArray(g.editLog)?g.editLog:[]; L.unshift({y:g.year|0,d:g.day|0,k:String(kind||''),t:String(txt||'').slice(0,240)}); if(L.length>EDR_LOG_MAX)L.length=EDR_LOG_MAX; }
/* taint=true: ability/contract/roster/money edit (sticky flag + count). false: cosmetic, log only */
function edrCommit(kind,txt,taint){ if(taint)markEdited(kind); edrLog(taint?kind:'cosm',txt); G.mvN=(G.mvN||0)+1; }
const edrR1=x=>Math.round(x*10)/10;
const edrNum=v=>{ if(v===''||v==null)return NaN; const x=+v; return Number.isFinite(x)?x:NaN; };
const EDR_CT=/^(연봉|남은 계약|다년 계약|구단 옵션|옵트아웃|등록 연수|재계약 연차|계약 마지막)/;
/* foreign deal: first season the editor can set as the last one (this contract season, or the next season already agreed) and the current last season */
const edrFBase=p=>Math.max(sponSeason(),p.fCtY||0,p.fy||0);
const edrFEnd=p=>Math.max(edrFBase(p),p.fMulti||0);
/* rule check after a contract edit (owner 12-08): the editor may override the caps but says so. Foreign: 3-player total vs fYBCap (re-sign years included); Asia quota: its re-sign cap; domestic: salary cap */
function edrCapWarn(p){ const W=[]; if(!p||p.team==null)return W; const tid=p.team;
  try{ if(p.foreign==='용병'){ const f=fYBInfo(tid,foreignOf(tid),sponSeason()); if(f.over>0)W.push(`외국인 선수 연봉 총액이 한도 ${money(f.cap)}(재계약 연차 가산 포함)를 ${money(f.over)} 넘습니다. 규정상 재계약·영입이 막힐 수 있습니다.`); }
    else if(p.foreign==='아시아'){ const c=asiaReCap(p); if(fCommit(p)>c)W.push(`아시아쿼터 연봉 상한 ${money(c)}을(를) 넘습니다.`); }
    else { const ci=capInfo(tid); if(ci.over>0)W.push(`구단 연봉 총액이 샐러리캡 ${money(ci.cap)}을(를) ${money(ci.over)} 넘습니다. 규정 위반 제재(구단주 신뢰 하락 등)를 받을 수 있습니다.`); } }catch(e){}
  return W; }
const edrRun=(id,fn)=>withRng(rngHash('edr',G.year,G.day,id,G.mvN||0),fn);

/* P: {name, age, th, bt, pos, subs:[pos], r:{key:v}, pot, mor, injClear, injDays, inj (proneness x100), injDel:[history record id], injChr:{part:bool}, sal, yrs, multi, copt, poutOff, svc, rsy, fEnd}. Values in internal units (ratings 20-80). Returns {err, n, txt, warn:[rule warnings after a contract edit]} */
/* Origin fields (cafe 뚜땅 12-12): 국적 (imports; display text, cosmetic), 출신 학교 and 학력 (domestic; school ties and FA lean read them, so a real edit).
   Blank keeps the current value; 없음 clears the school. Same checks for the Excel sheet, roster files and the player edit form. */
const EDR_EDU={'고졸':false,'대졸':true}, EDR_NAT_ORIG={'미국':'us','도미니카공화국':'la','도미니카':'la','베네수엘라':'la','쿠바':'la','멕시코':'la','푸에르토리코':'la','콜롬비아':'la','파나마':'la','니카라과':'la','일본':'jp','대만':'tw','호주':'au','캐나다':'us'};
const edrTxtErr=(v,max,label)=>{ const s=String(v??'').trim(); if(!s)return label+' 칸을 비울 수 없습니다.'; if(s.length>max)return `${label}은(는) ${max}자 이내로 넣어 주세요.`; if(/[<>&"'`]/.test(s))return label+'에 쓸 수 없는 문자가 있습니다.'; return ''; };
function edrNatErr(p,v){ if(!p.foreign)return '국적은 외국인 선수만 넣습니다.'; return edrTxtErr(v,12,'국적'); }
function edrSchoolErr(p,v,k){ if(p.foreign)return '출신 학교·학력은 국내 선수만 넣습니다.'; if(p.prospect)return '드래프트 후보의 출신 학교·학력은 바꿀 수 없습니다.';
  if(k==='edu')return Object.hasOwn(EDR_EDU,String(v).trim())?'':'학력은 고졸 또는 대졸로 넣어 주세요.'; return String(v).trim()==='없음'?'':edrTxtErr(v,20,'출신 학교'); }
/* Owner 12-12: fields beyond ratings/contracts. [label, hint (what it changes in the game), min, max] */
const EDR_PERS={pro:['프로의식','훈련 성장 속도·자율 훈련, 기복과 승부처 집중, 사고(지각·논란) 위험',3,20],amb:['야망','큰 계약·주전 욕심, 불만과 이적 요구, 성장 의지',3,20],
  loy:['충성심','재계약·잔류 의지, 팀 분위기(케미)',3,20],temp:['다혈질','불화·논란·항의, 승부처 집중(높을수록 흔들림)',3,20]};
const EDR_STY_MAX=()=>typeof PLAY_STYLE_MAX!=='undefined'?PLAY_STYLE_MAX:4;
/* personality without writing it (initPers fills a missing one from a hash; same values) */
const edrPersOf=p=>{ if(p.pers)return p.pers; const q={id:p.id,mor:0}; initPers(q); return q.pers; };
const edrMilLabel=p=>{ try{ return rsMilCells(p).mil; }catch(e){ return ''; } };
/* trait text: labels or keys split by , · / ; '없음' or blank = none. Returns {keys, err} */
function edrStyParse(p,v){ const raw=Array.isArray(v)?v:String(v??'').split(/[,·\/;]/); const keys=[];
  for(let t of raw){ t=String(t).trim(); if(!t||t==='없음')continue; const k=Object.keys(PLAY_STYLE).find(x=>x===t||PLAY_STYLE[x].l===t); if(!k)return {keys,err:`‘${t}’ 특성을 찾을 수 없습니다.`};
    if(!!PS_PIT[k]!==!!p.isP)return {keys,err:`${PLAY_STYLE[k].l}은(는) ${PS_PIT[k]?'투수':'타자'} 특성입니다.`}; if(!keys.includes(k))keys.push(k); }
  const fixed=p.isP?[]:playStyleFixed(p), dup=keys.filter(k=>fixed.includes(k)); if(dup.length)return {keys,err:`${dup.map(k=>PLAY_STYLE[k].l).join('·')}은(는) 숨은 값으로 정해지는 고정 특성입니다.`};
  const cl=keys.find(k=>playStyleClash(fixed,k)); if(cl)return {keys,err:`${PLAY_STYLE[cl].l}은(는) 고정 특성과 맞지 않습니다.`};
  for(const [a,b] of [['upper','level'],['contact','free'],['gbp','fbp'],['nibble','attack']])if(keys.includes(a)&&keys.includes(b))return {keys,err:`${PLAY_STYLE[a].l}과(와) ${PLAY_STYLE[b].l}은(는) 함께 가질 수 없습니다.`};
  const room=EDR_STY_MAX()-fixed.length; if(keys.length>room)return {keys,err:`특성은 고정 특성 포함 ${EDR_STY_MAX()}개까지입니다(넣을 수 있는 수 ${room}개).`};
  return {keys,err:''}; }
/* range / format check of the fields above (also used by the club sheet and the editor table) */
function edrFieldErr(p,k,v,y){ const s=String(v??'').trim(), n=edrNum(s), int=(lo,hi,l)=>Number.isInteger(n)&&n>=lo&&n<=hi?'':`${l}은(는) ${lo}~${hi} 정수로 넣어 주세요.`;
  if(k.startsWith('pers.')){ const d=EDR_PERS[k.slice(5)]; return d?int(d[2],d[3],d[0]):'없는 성격 항목입니다.'; }
  if(k==='mor')return int(0,100,'사기'); if(k==='fat')return int(0,100,'피로'); if(k==='inj')return int(EDR_INJ_MIN,EDR_INJ_MAX,'부상 체질');
  if(k==='sty')return edrStyParse(p,s).err;
  if(k==='svc')return p.foreign?'외국인 선수는 FA 연수가 없습니다.':int(0,20,'FA 연수');
  if(k==='rsy')return !p.foreign||p.team==null?'구단에 있는 외국인 선수만 넣습니다.':int(0,20,'재계약 연차');
  if(k==='copt')return p.foreign||p.team==null?'국내 소속 선수만 넣습니다.':int(0,3,'구단 옵션');
  if(k==='mil'){ if(p.foreign)return '외국인 선수는 병역이 없습니다.'; if(!RS_MIL.includes(s))return '병역은 '+RS_MIL.join(', ')+' 중 하나입니다.';
    if(s.endsWith('복무 중')&&y!==undefined){ const Y=String(y??'').trim(); if(!/^\d{4}$/.test(Y)||+Y<G.year||+Y>G.year+1)return `${s}이면 전역 연도를 ${G.year} 또는 ${G.year+1}로 넣어 주세요.`; } return ''; }
  if(k==='milY')return /^\d{4}$/.test(s)&&+s>=G.year&&+s<=G.year+1?'':`전역 연도는 ${G.year} 또는 ${G.year+1}입니다.`;
  return ''; }
function edrPlayer(id,P){ const why=edrWhy(); if(why)return {err:why,n:0,txt:''}; const p=G.players&&G.players[id]; if(!p)return {err:'선수를 찾을 수 없습니다.',n:0,txt:''}; P=P||{};
  const key=patchPlayerKey(p);
  const ch=[], cos=[], A=[]; const bad=m=>({err:m,n:0,txt:''});
  /* validate everything first */
  if(P.nat!=null&&String(P.nat).trim()!==(p.nat||'')){ const e=edrNatErr(p,P.nat); if(e)return bad(e); const v=String(P.nat).trim(); A.push(()=>{ cos.push(`국적 ${p.nat||'없음'}→${v}`); p.nat=v; }); }
  if(P.school!=null&&(String(P.school).trim()==='없음'?'':String(P.school).trim())!==(p.school||'')){ const e=edrSchoolErr(p,P.school,'school'); if(e)return bad(e); const v=String(P.school).trim(); A.push(()=>{ ch.push(`출신 학교 ${p.school||'없음'}→${v}`); if(v==='없음')delete p.school; else p.school=v; }); }
  if(P.edu!=null&&EDR_EDU[String(P.edu).trim()]!==!!p.college){ const e=edrSchoolErr(p,P.edu,'edu'); if(e)return bad(e); const v=String(P.edu).trim(); A.push(()=>{ ch.push(`학력 ${p.college?'대졸':'고졸'}→${v}`); p.college=EDR_EDU[v]; }); }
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
  if(P.injClear&&(p.injOut||0)>0){ A.push(()=>{ const nm=typeof injNow==='function'?injNow(p):'부상'; injSetRemaining(p,0); p.injOut=0; delete p.injK; for(const h of injRecords(p))if(h.bk==null&&h.ret!=null&&h.ret>=G.day){ h.ret=G.day; h.bk=G.day; } /* 12-10: overlapping open records close too */ ch.push(`부상 회복(${nm})`); }); }
  /* 12-10 injury edits (owner 12-10): days left of the current injury, injury proneness (p.inj shown x100), history records, chronic flag per body part (45b p.injChrE) */
  if(P.injDays!=null&&!P.injClear){ if(!((p.injOut||0)>0))return bad('지금 다친 선수가 아닙니다.'); const x=edrNum(P.injDays); if(isNaN(x))return bad('남은 부상 기간에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),1,EDR_INJ_DAYS);
    if(v!==p.injOut){ const o=p.injOut; A.push(()=>{ for(const h of injRecords(p))if(h.bk==null&&h.ret>G.day+v)h.ret=G.day+v; injSetRemaining(p,v); ch.push(`부상 남은 기간 ${o}일→${p.injOut}일`); }); } }
  if(P.inj!=null){ const x=edrNum(P.inj); if(isNaN(x))return bad('부상 체질에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),EDR_INJ_MIN,EDR_INJ_MAX), o=edrInjV(p); if(v!==o)A.push(()=>{ p.inj=v/100; ch.push(`부상 체질 ${o}→${v}`); }); }
  if(Array.isArray(P.injDel)&&P.injDel.length){ const ids=new Set(P.injDel.map(String)), D=injRecords(p).filter(h=>ids.has(String(h.id))); if(D.length!==ids.size)return bad('지울 부상 기록을 찾을 수 없습니다.');
    if(D.some(h=>h.bk==null&&h.ret>G.day&&(p.injOut||0)>0&&!P.injClear))return bad('지금 치료 중인 부상 기록은 부상 회복을 함께 골라야 지울 수 있습니다.');
    A.push(()=>{ p.injHist=p.injHist.filter(h=>!ids.has(String(h.id))); if(p.injId!=null&&ids.has(String(p.injId)))delete p.injId; ch.push(`부상 기록 ${D.length}건 삭제(${D.map(h=>`${h.y??''}년 ${h.k?injName(h.k):'부상'}`).join(', ')})`); }); }
  if(P.injChr&&typeof P.injChr==='object'){ const PT=edrInjParts(); for(const pt in P.injChr){ if(!PT.includes(pt))return bad('고를 수 없는 부위입니다.'); const want=!!P.injChr[pt]; if(want===injChronic(p,pt))continue;
      A.push(()=>{ const E=p.injChrE=p.injChrE||{}; E[pt]=want?{on:1}:{off:G.day}; ch.push(`${pt} 만성 부위 ${want?'지정':'해제'}`); }); } }
  /* Owner 12-12 (roster-easy, "almost every player value"): personality, morale already above, fatigue, traits, military status, clearing this season's lines.
     Out-of-range values are refused (not clamped) so the table and the club sheet can point at the cell. */
  for(const k of ['pers','fat','sty','mil','milY','clrStats'])if(P[k]!=null){ const e=k==='pers'?Object.entries(P.pers||{}).map(([q,v])=>edrFieldErr(p,'pers.'+q,v)).find(Boolean):k==='clrStats'?'':k==='milY'?(P.mil==null?(edrMilLabel(p).endsWith('복무 중')?edrFieldErr(p,'milY',P.milY):'상무·현역 복무 중일 때만 전역 연도를 바꿀 수 있습니다.'):''):edrFieldErr(p,k,P[k],k==='mil'?(P.milY??''):undefined); if(e)return bad(e); }
  if(P.pers){ const cur=edrPersOf(p); for(const [q,v] of Object.entries(P.pers)){ const n=Math.round(+v); if(n!==cur[q]){ const o=cur[q]; A.push(()=>{ initPers(p); p.pers[q]=n; ch.push(`${EDR_PERS[q][0]} ${o}→${n}`); }); } } }
  if(P.fat!=null){ const n=Math.round(+P.fat); if(n!==Math.round(p.fat||0)){ const o=Math.round(p.fat||0); A.push(()=>{ p.fat=n; ch.push(`피로 ${o}→${n}`); }); } }
  if(P.sty!=null){ const want=edrStyParse(p,P.sty).keys, cur=(Array.isArray(p.sty)?p.sty:playStyles(p).filter(k=>!playStyleFixed(p).includes(k))); if(want.join()!==cur.join()){ A.push(()=>{ p.sty=want; ch.push(`특성 ${want.map(k=>PLAY_STYLE[k].l).join('·')||'없음'}`); }); } }
  if(P.mil!=null||P.milY!=null){ const lab=P.mil??edrMilLabel(p), y=P.milY??''; const c=rsMilCells(p); if(lab!==c.mil||(lab.endsWith('복무 중')&&String(y)!==String(c.milY))){ A.push(()=>{ const r=rsMilSet(p,lab,y); if(r.ch)ch.push(`병역 ${c.mil||'없음'}→${lab}${lab.endsWith('복무 중')?`(${y}년 전역)`:''}`); }); } }
  if(P.clrStats){ const L=(p.hist||[]).filter(h=>h.y===G.year&&h.src!=='import'); if(L.length)A.push(()=>{ p.hist=p.hist.filter(h=>!(h.y===G.year&&h.src!=='import')); ch.push(`${G.year} 시즌 기록 ${L.length}줄 지움`); }); }
  /* phase 2 (owner 12-08): contracts. Salary for domestic and foreign players; the editor may break the salary cap / foreign caps (rules), the result carries a warning (edrCapWarn) */
  if(P.sal!=null){ if(p.team==null)return bad('소속 구단이 없는 선수는 연봉을 고칠 수 없습니다.'); const x=edrNum(P.sal); if(isNaN(x))return bad('연봉에 숫자를 넣어 주세요.');
    const v=clamp(Math.round(x),MIN_SAL,EDR_SAL_MAX); if(v!==p.sal){ const o=p.sal; A.push(()=>{ p.sal=v; ch.push(`연봉 ${money(o||0)}→${money(v)}`); }); } }
  /* domestic multi-year flag (faC): on = extension-style deal (faC+ext, like 13_roster's pre-FA multi-year), off = back to a one-year reserve contract (yrs 1, club option/opt-out dropped) */
  const fc0=!!p.faC, fc1=P.multi!=null?!!P.multi:fc0;
  if(P.multi!=null&&fc1!==fc0&&(p.team==null||p.foreign))return bad('다년 계약은 소속 구단이 있는 국내 선수만 바꿀 수 있습니다.');
  { let w=null; if(P.yrs!=null){ const x=edrNum(P.yrs); if(isNaN(x))return bad('계약 기간에 숫자를 넣어 주세요.'); w=Math.round(x); }
    if(fc1&&!fc0){ const n=clamp(w??2,2,8), o=p.yrs||0; A.push(()=>{ p.faC=true; p.ext=true; p.yrs=n; p.cyrs=n; ch.push(`다년 계약 전환(남은 계약 ${o}년→${n}년)`); }); }
    else if(!fc1&&fc0){ A.push(()=>{ p.faC=false; p.ext=false; p.yrs=1; delete p.cyrs; delete p.cOpt; delete p.pOut; ch.push('다년 계약 해제(1년 연봉 계약)'); }); }
    else if(w!=null&&w!==(p.yrs||0)){ if(p.team==null||p.foreign||!p.faC)return bad('남은 계약 기간은 다년(FA) 계약 선수만 고칠 수 있습니다.'); const v=clamp(w,1,8), o=p.yrs||0; if(v!==o)A.push(()=>{ p.yrs=v; p.cyrs=Math.max(p.cyrs||0,v); ch.push(`남은 계약 ${o}년→${v}년`); }); } }
  /* club option (61_contract_terms p.cOpt {y,a,at}): years 0 (none) to 3 at the (edited) salary, decided after the last guaranteed season */
  if(P.copt!=null){ const x=edrNum(P.copt); if(isNaN(x))return bad('구단 옵션 연수에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,3), cur=p.cOpt&&!p.cOpt.used?p.cOpt.y:0;
    if(v!==cur){ if(v>0&&(p.team==null||p.foreign||!fc1))return bad('구단 옵션은 다년 계약 중인 국내 선수에게만 넣을 수 있습니다.'); if(v>0&&p.ctT!=null&&p.ctT!==p.team)return bad('지금 구단과 맺은 계약이 아니라 구단 옵션을 넣을 수 없습니다.');
      A.push(()=>{ if(!v){ delete p.cOpt; ch.push('구단 옵션 삭제'); return; } if(p.ctT==null)p.ctT=p.team; p.cOpt={y:v,a:p.sal,at:ctSeason()+Math.max(1,p.yrs||1)-1}; ch.push(`구단 옵션 ${v}년(연 ${money(p.sal)})`); }); } }
  if(P.poutOff&&p.pOut&&!p.pOut.used)A.push(()=>{ delete p.pOut; ch.push('옵트아웃 조항 삭제'); });
  /* FA service years (p.svc, 등록 연수): domestic only. FA grade is decided when a player files (faGradeOf), so it is not a stored field to edit */
  if(P.svc!=null){ if(p.foreign)return bad('외국인 선수는 FA 등록 연수가 없습니다.'); const x=edrNum(P.svc); if(isNaN(x))return bad('등록 연수에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,20); if(v!==(p.svc||0)){ const o=p.svc||0; A.push(()=>{ p.svc=v; ch.push(`등록 연수 ${o}년→${v}년`); }); } }
  /* foreign: re-sign years with the club (p.rsy: +10만 달러 cap each, 01_rules fYBCap) and the last season of the deal (p.fMulti: no re-sign talk until then) */
  if(P.rsy!=null){ if(!p.foreign||p.team==null)return bad('재계약 연차는 구단에 있는 외국인 선수만 고칠 수 있습니다.'); const x=edrNum(P.rsy); if(isNaN(x))return bad('재계약 연차에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,20); if(v!==(p.rsy||0)){ const o=p.rsy||0; A.push(()=>{ p.rsy=v; ch.push(`재계약 연차 ${o}년→${v}년`); }); } }
  if(P.fEnd!=null){ if(!p.foreign||p.team==null)return bad('계약 마지막 시즌은 구단에 있는 외국인 선수만 고칠 수 있습니다.'); const x=edrNum(P.fEnd); if(isNaN(x))return bad('계약 마지막 시즌에 숫자를 넣어 주세요.'); const b=edrFBase(p), v=clamp(Math.round(x),b,b+2), o=edrFEnd(p);
    if(v!==o)A.push(()=>{ if(v>b)p.fMulti=v; else delete p.fMulti; ch.push(`계약 마지막 시즌 ${o}→${v}`); }); }
  if(!A.length)return {err:'',n:0,txt:''};
  edrRun(id,()=>{ for(const f of A)f(); if(ch.length&&p.gy&&p.gy.y===G.year)p.gy={y:G.year,o:Math.floor(growProj(p)*100+1e-6)/100}; }); /* growth-cap base follows the edit */
  const kind=ch.some(t=>EDR_CT.test(t))&&!ch.some(t=>!EDR_CT.test(t))?'contract':ch.some(t=>/^(컨택|파워|선구안|주력|수비|체력|구위|제구|스태미나|잠재력)/.test(t))?'rating':'player';
  const txt=`${p.name}(${p.team!=null?tnick(p.team):'소속 없음'}): ${[...cos,...ch].join(', ')}`;
  if(ch.length)patchEditorPlayer(key,p,P);
  if(ch.length)edrCommit(kind,txt,true); else if(cos.length)edrCommit('cosm',txt,false);
  return {err:'',n:ch.length+cos.length,txt,warn:ch.some(t=>EDR_CT.test(t))?edrCapWarn(p):[]}; }

/* Team grid: rows [{id, r:{k:v}, pot}] in one go; validates all rows first. Returns {err, n} */
function edrGrid(rows){ const why=edrWhy(); if(why)return {err:why,n:0}; if(!Array.isArray(rows))return {err:'바꿀 선수가 없습니다.',n:0};
  for(const x of rows){ const p=G.players[x&&x.id]; if(!p)return {err:'선수를 찾을 수 없습니다.',n:0}; for(const k in (x.r||{})){ if(!p.r||!(k in p.r)||isNaN(edrNum(x.r[k])))return {err:`${p.name}: 능력치 값을 확인해 주세요.`,n:0}; } if(x.pot!=null&&isNaN(edrNum(x.pot)))return {err:`${p.name}: 잠재력 값을 확인해 주세요.`,n:0}; }
  let n=0; for(const x of rows){ const r=edrPlayer(x.id,{r:x.r,pot:x.pot}); if(r.err)return {err:r.err,n}; if(r.n)n++; } return {err:'',n}; }

/* Club: {nick, disp, abbr, c1, c2, c3, cash, sign (영입 예산 남은 금액 목표), pay (연봉 예산 남은 금액 목표), ops (운영비 남은 금액 목표), trust (구단주 신뢰 0-100), sup (모기업 지원 수준 %, 08_season_events ownership support), price (티켓 가격 단계 0-3, 37_stadium PRICE)}.
   Names/colours = cosmetic paths. Budgets move the year's record by grants (b3 gS/gP/gO: 19d b3Allow). The user's own ticket price is a normal in-game choice (stadPrice): logged, no edited flag; another club's price taints. */
function edrTeam(tid,P){ const why=edrWhy(); if(why)return {err:why,n:0,txt:''}; const t=G.teams&&G.teams[tid]; if(!t)return {err:'구단을 찾을 수 없습니다.',n:0,txt:''}; P=P||{}; const bad=m=>({err:m,n:0,txt:''});
  const ch=[], cos=[];
  const nm={}; for(const k of ['nick','disp','abbr'])if(P[k]!=null&&String(P[k]).trim()!==String((k==='nick'?t.nick:t[k])||''))nm[k]=String(P[k]);
  const col={}; const P0=tpal(t); for(const [k,i] of [['c1',0],['c2',1],['c3',2]])if(P[k]!=null&&String(P[k]).toLowerCase()!==String((t.logo&&t.logo[k])||P0[i]).toLowerCase())col[k]=String(P[k]);
  let cash=null; if(P.cash!=null){ const x=edrNum(P.cash); if(isNaN(x))return bad('자금에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX); if(v!==Math.round(t.cash||0))cash=v; }
  const b3=(P.sign!=null||P.ops!=null||P.pay!=null)&&typeof b3Of==='function'?b3Of(tid):null; let dS=0,dO=0,dP=0;
  if(P.sign!=null){ const x=edrNum(P.sign); if(isNaN(x))return bad('영입 예산에 숫자를 넣어 주세요.'); if(!b3)return bad('올해 예산이 아직 없습니다.'); dS=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX)-b3Left(tid,'s'); }
  if(P.ops!=null){ const x=edrNum(P.ops); if(isNaN(x))return bad('운영비에 숫자를 넣어 주세요.'); if(!b3)return bad('올해 예산이 아직 없습니다.'); dO=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX)-b3Left(tid,'o'); }
  if(P.pay!=null){ const x=edrNum(P.pay); if(isNaN(x))return bad('연봉 예산에 숫자를 넣어 주세요.'); if(!b3)return bad('올해 예산이 아직 없습니다.'); dP=clamp(Math.round(x),-EDR_CASH_MAX,EDR_CASH_MAX)-b3Left(tid,'p'); }
  let trust=null; if(P.trust!=null){ const x=edrNum(P.trust); if(isNaN(x))return bad('구단주 신뢰에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,100); if(v!==Math.round(t.trust??50))trust=v; }
  let sup=null; if(P.sup!=null){ const x=edrNum(P.sup); if(isNaN(x))return bad('모기업 지원 수준에 숫자를 넣어 주세요.'); if(t.indie)return bad('독립 구단은 모기업 지원이 없습니다.');
    const v=clamp(Math.round(x),0,150); if(v!==ownershipSupportPct(t,sponSeason()))sup=v; }
  let price=null; if(P.price!=null){ const x=edrNum(P.price); if(isNaN(x)||!PRICE[Math.round(x)])return bad('티켓 가격을 다시 골라 주세요.'); const v=Math.round(x); if(v!==(t.stad?t.stad.price:stadOf(tid).price))price=v; }
  if(Object.keys(nm).length){ const e=applyTeamNames([{id:tid,city:t.city,nick:nm.nick??t.nick,...('disp' in nm?{disp:nm.disp}:{}),...('abbr' in nm?{abbr:nm.abbr}:{})}]); if(e)return bad(e); cos.push('이름 '+tfull(t)); }
  if(Object.keys(col).length){ const e=setTeamLogo(tid,col); if(e)return bad(e); cos.push('구단 색'); }
  edrRun('t'+tid,()=>{ if(cash!=null){ const o=t.cash||0; t.cash=cash; ch.push(`자금 ${money(o)}→${money(cash)}`); }
    if(dS){ b3.gS=Math.round((b3.gS||0)+dS); ch.push(`영입 예산 ${dS>0?'+':''}${money(dS)}`); } if(dP){ b3.gP=Math.round((b3.gP||0)+dP); ch.push(`연봉 예산 ${dP>0?'+':''}${money(dP)}`); } if(dO){ b3.gO=Math.round((b3.gO||0)+dO); ch.push(`운영비 ${dO>0?'+':''}${money(dO)}`); }
    if(trust!=null){ const o=Math.round(t.trust??50); t.trust=trust; ch.push(`구단주 신뢰 ${o}→${trust}`); }
    if(sup!=null){ const o=ownershipSupportPct(t,sponSeason()); if(!(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]))ownershipInit(); /* the ownership record starts with the first annual review; an edit before it opens the record (same init, idempotent) */ ownershipSetSupport(tid,sup,sponSeason()); ch.push(`모기업 지원 수준 ${o}%→${sup}%`); }
    if(price!=null){ const S=stadOf(tid), o=S.price; S.price=price; (tid===G.user&&!G.unemp?cos:ch).push(`티켓 가격 ${(PRICE[o]||{}).l||o}→${PRICE[price].l}`); } });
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
