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
/* Resolve pre-ID entries for the form and validation only. Apply the
   original keys to the saved rows only after every field has validated. */
function edrInjHistory(p){
  const active=p.injOut>0?injEpisode(p,true):null;
  return (p.injHist||[]).map((h,i)=>{
    const id=injHistoryKey(p,h,i);
    const open=p.injOut>0&&h.bk==null&&(h===active||h.ret>G.day);
    return {...h,id,edrActive:open||!!(p.pain&&p.pain.id===id)};
  });
}
function edrInjState(p){ return p.injOut>0?p.injOut+'일':p.pain?'진통제 치료 중':''; }
function edrWhy(g){ g=g===undefined?G:g; if(!g||!g.players)return '게임을 불러온 뒤 쓸 수 있습니다.'; if(g.cfg&&g.cfg.hard)return '에디터는 쉬움·보통 난이도에서만 쓸 수 있습니다. 어려움으로 올린 게임에서는 쓸 수 없습니다.'; if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return '세계를 만드는 중입니다.'; return ''; }
const edrAllowed=g=>!edrWhy(g);
const editorOn=()=>edrAllowed();
function edrLog(kind,txt,g){ g=g||G; const L=g.editLog=Array.isArray(g.editLog)?g.editLog:[]; L.unshift({y:g.year|0,d:g.day|0,k:String(kind||''),t:String(txt||'').slice(0,240)}); if(L.length>EDR_LOG_MAX)L.length=EDR_LOG_MAX; }
/* taint=true: ability/contract/roster/money edit (sticky flag + count). false: cosmetic, log only */
function edrCommit(kind,txt,taint){ if(taint)markEdited(kind); edrLog(taint?kind:'cosm',txt); G.mvN=(G.mvN||0)+1; }
const edrR1=x=>Math.round(x*10)/10;
const edrNum=v=>{ if(v===''||v==null)return NaN; const x=+v; return Number.isFinite(x)?x:NaN; };
const EDR_CT=/^(연봉|남은 계약|다년 계약|구단 옵션|옵트아웃|등록 연수|재계약 연차|현 구단 1군 시즌|계약 마지막)/;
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
/* 고향 (cafe 김응삼 12-18): a domestic player's hometown 권역 (AREA key) from roster files, the Excel sheet and the editor. p.area/p.region are
   what every hometown effect reads (homeTie: FA lean, contract terms, champion and affinity lines, talk; 19c 연고 출신; storylines), so this is
   a real edit. A player whose display hometown was changed by the cosmetic edit keeps the original in p.home0 for outcomes; a real edit moves
   home0.a too, so outcomes follow the set value. Blank keeps today's value (areaOf). No RNG; the same rule for every club's players. */
const EDR_HOME_VALS=()=>AREA_K.join(', ');
const EDR_HOME_HELP='국내 선수만. 권역 이름 '+AREA_K.join(', ')+' 중 하나. 인천, 경남, 수원, 창원처럼 권역에 속한 지역·도시 이름도 됩니다. 비우면 지금 고향을 그대로 씁니다(게임이 정한 값). 맞지 않는 값은 알림만 남기고 지금 고향을 씁니다.';
function edrHomeErr(p,v){ if(p.foreign)return '고향은 국내 선수만 넣습니다.'; if(p.prospect)return '드래프트 후보의 고향은 바꿀 수 없습니다.'; return prfAreaKey(v)?'':'고향은 '+EDR_HOME_VALS()+' 중 하나로 넣어 주세요.'; }
const edrHomeSame=(p,k)=>p.area===k&&p.region===areaDef(k)?.reg&&(!p.home0||p.home0.a===k);
function edrHomeSet(p,k){ const a=areaDef(k); if(!p||p.foreign||!a||edrHomeSame(p,a.k))return false; p.area=a.k; p.region=a.reg; if(p.home0)p.home0.a=a.k; return true; }
/* Owner 12-12: fields beyond ratings/contracts. [label, hint (what it changes in the game), min, max] */
/* 숨은 값 보기 (owner 12-12): editor-only view of the true values. Turning it on marks the save edited (ladder block); off by default; hard mode never shows it. */
const edrRevealOn=g=>{ g=g===undefined?G:g; return !!(g&&g.cfg&&g.cfg.reveal)&&!edrWhy(g); };
/* owner 12-18 (cafe): '단장 해임 없음'. G.edNoFire keeps the user GM in the job when the owner would end it (trust floor, scenario failure,
   contract not renewed, raise refused, forced out by the owner). Trust, warnings and reasons stay; a one-line mail says the editor kept the GM.
   Off (missing in old saves) = unchanged. Turning it on marks the save edited (ladder/cup/server records refuse it). AI GMs are never covered.
   Callers keep every main R() draw they made before; only the dismissal itself is skipped. Hard games: editor off, so the flag is inert. */
const edrNoFireOn=g=>{ g=g===undefined?G:g; return !!(g&&g.edNoFire)&&!edrWhy(g); };
function edrNoFireSet(on){ if(!on){ if(G&&G.edNoFire){ delete G.edNoFire; edrLog('cosm','단장 해임 없음을 껐습니다.'); } return {ok:true}; }
  const why=edrWhy(); if(why)return {err:why}; if(G.edNoFire)return {ok:true};
  G.edNoFire=1; edrCommit('contract','단장 해임 없음을 켰습니다(구단주가 단장을 내보내지 않음).',true); return {ok:true}; }
function edrNoFireNote(why,extra){ try{ mail('구단주실','에디터 설정으로 해임되지 않았습니다',`에디터의 '단장 해임 없음' 설정으로 단장직을 유지합니다.${extra?' '+extra:''}\n해임 사유: ${why}`,{kind:'구단주',imp:true}); }catch(e){} }
function edrRevealSet(on){ if(!on){ if(G&&G.cfg&&G.cfg.reveal){ delete G.cfg.reveal; edrLog('cosm','숨은 값 보기를 껐습니다.'); } return {ok:true}; }
  const why=edrWhy(); if(why)return {err:why}; if(G.cfg&&G.cfg.reveal)return {ok:true};
  (G.cfg??={}).reveal=true; edrCommit('player','숨은 값 보기를 켰습니다(실제 능력·잠재력·성격·부상 체질·특성 공개).',true); return {ok:true}; }
function edrRevealRep(p,r){ const cur=Math.round(ovr(p)), ofp=Math.max(cur,Math.round(p.pot??cur));
  const tools=Object.keys(p.r||{}).map(k=>{ const c=Math.round(p.r[k]); return {k,cur:c,fut:p.age<=26?clamp(Math.round(c+(ofp-cur)*.9),c,80):c}; });
  return {...r,cur,ofp,tools,sd:0,conf:'숨은 값',exact:true,unseen:false,reveal:true,who:'에디터 · 숨은 값 보기'}; }
/* every hidden value of a player, for the editor card (display only) */
function edrHidden(p){ const pe=edrPersOf(p), fixed=edrStyFixed(p), all=playStyles(p);
  return {ovr:Math.round(ovr(p)),pot:Math.round(p.pot??0),r:{...p.r},pers:pe,mor:Math.round(p.mor??62),inj:edrInjV(p),fat:Math.round(p.fat||0),
    sty:all.filter(k=>PLAY_STYLE[k]).map(k=>({k,l:PLAY_STYLE[k].l,fixed:fixed.includes(k)})),adapt:p.foreign&&p.adapt!=null?Math.round(p.adapt):null}; }
const EDR_PERS={pro:['프로의식','훈련 성장 속도·자율 훈련, 기복과 승부처 집중, 사고(지각·논란) 위험',3,20],amb:['야망','큰 계약·주전 욕심, 불만과 이적 요구, 성장 의지',3,20],
  loy:['충성심','재계약·잔류 의지, 팀 분위기(케미)',3,20],temp:['다혈질','불화·논란·항의, 승부처 집중(높을수록 흔들림)',3,20]};
/* trait picker groups (owner 12-13: all traits on one screen; Excel dropdown order). Every PLAY_STYLE key is in exactly one group. */
const EDR_STY_GROUPS=[['타격',['first','cut','pull','oppo','upper','level','contact','free','eye','spray','guess','take']],['작전·주루',['bunt','buntPref','run','slide','steal','headfirst','tagup','rattle']],
  ['수비',['dive','arm','homeThrow']],['포수',['block','cthrow','hiball','outside','weakspot','chatter']],['투수',['gbp','fbp','nibble','attack','workhorse','pickoff','mix','kArtist','fbPref']],['체력·성격',['iron','argue']]];
const EDR_STY_NOTE={'포수':'포수로 나설 때 효과가 납니다.','투수':'투수만 가질 수 있습니다.'};
/* all trait names in picker order (Excel lists) */
const edrStyLabels=()=>EDR_STY_GROUPS.flatMap(([,L])=>L).filter(k=>typeof PLAY_STYLE!=='undefined'&&PLAY_STYLE[k]).map(k=>PLAY_STYLE[k].l);
/* Excel (owner 12-13): one 특성 cell in the game, four dropdown cells 특성1~4 in downloaded workbooks. Split on write, join on read; old files with one comma-separated 특성 column still read. */
const EXL_STY_N=4;
function exlStySplit(sheets){ const out={}; for(const [n,rows] of Object.entries(sheets||{})){ const h=n!=='설명'&&Array.isArray(rows)&&Array.isArray(rows[0])?rows[0]:null, c=h?h.findIndex(x=>String(x??'').trim()==='특성'):-1;
    if(c<0){ out[n]=rows; continue; }
    out[n]=rows.map((r,i)=>{ const row=Array.isArray(r)?r.slice():[]; while(row.length<=c)row.push('');
      if(!i){ row.splice(c,1,...Array.from({length:EXL_STY_N},(_,k)=>'특성'+(k+1))); return row; }
      const t=String(row[c]??'').trim(), P=t==='없음'?['없음']:t?t.split(/[,·\/;]/).map(x=>x.trim()).filter(Boolean):[];
      row.splice(c,1,...Array.from({length:EXL_STY_N},(_,k)=>k<EXL_STY_N-1?P[k]??'':P.slice(k).join(', '))); return row; }); }
  return out; }
function exlStyJoin(sheets){ if(!sheets||typeof sheets!=='object')return sheets; const out={...sheets};
  for(const [n,rows] of Object.entries(sheets)){ if(!Array.isArray(rows)||!Array.isArray(rows[0]))continue; const h=rows[0].map(x=>String(x??'').trim()), idx=h.map((x,i)=>/^특성\d$/.test(x)?i:-1).filter(i=>i>=0); if(!idx.length)continue;
    const base=h.indexOf('특성');
    out[n]=rows.map((r,i)=>{ const row=Array.isArray(r)?r:[], v=idx.map(j=>String(row[j]??'').trim()).filter(Boolean), keep=Array.from(row).filter((x,j)=>!idx.includes(j)); // Preserve empty XLSX cells skipped by filter on sparse arrays.
      if(base>=0){ const b=base-idx.filter(j=>j<base).length; if(i){ const all=[String(keep[b]??'').trim(),...v].filter(Boolean); keep[b]=all.length>1?all.filter(x=>x!=='없음').join(', '):all[0]||''; } return keep; }
      keep.splice(idx[0],0,i?(v.length>1?v.filter(x=>x!=='없음').join(', '):v[0]||''):'특성'); return keep; }); }
  return typeof rsNoPrep==='function'?rsNoPrep(out):out; } /* 12-19: 인물번호·구단번호 (22ia) */
/* Excel helpers (owner 12-13 bulk): dropdown lists, number ranges and one-line notes keyed by the column header, for every xlsx download */
function exlXlsxRules(){ const L={}, R={}, team=(()=>{ try{ return typeof G!=='undefined'&&G&&G.teams?G.teams.map(t=>exlTeamName(t.id)):TEAM_DEF.filter(d=>!d.exp).map(d=>tfull(d)); }catch(e){ return []; } })();
  L['특성']=edrStyLabels(); L['특성 적용']=['직접','추천']; if(team.length){ L['구단']=[...team,'소속 없음']; L['그해 구단']=team; }
  Object.assign(L,{'포지션':['SP','RP','C','1B','2B','3B','SS','LF','CF','RF','DH'],'투타':['우투우타','좌투좌타','우투좌타','좌투우타','우투양타','좌투양타'],'외국인':['용병','아시아'],
    '국적':['미국','도미니카공화국','베네수엘라','쿠바','멕시코','푸에르토리코','콜롬비아','파나마','니카라과','캐나다','일본','대만','호주'],'학력':['고졸','대졸'],'투구 유형':Object.values(DELIVERY_LABEL),
    '병역':['군필','미필','면제','상무 복무 중','현역 복무 중','사회복무 중'],'등록':['정식','육성'],'다년 계약':['Y','N'],'역할':['타자','투수'],'리그':['1군','퓨처스'],'삭제':['Y']});
  const rg=(l,min,max,dec)=>{ (R[l]??={}).min=min; R[l].max=max; R[l].dec=!!dec; };
  try{ for(const l of Object.values(EDR_RL)){ rg(l,20,80,1); rg('겸업 '+l,20,80,1); } }catch(e){}
  rg('잠재력',20,80,1); rg('겸업 잠재력',20,80,1); rg('키',150,215); rg('몸무게',50,150); rg('등번호',0,99); rg('나이',16,45); rg('사기',0,100); rg('피로',0,100);
  rg('전역 월',1,12); rg('현 구단 1군 시즌',0,46); rg('FA 연수',0,20); rg('외국인 재계약 연차',0,20); rg('계약 남은 연수',1,8); rg('구단 옵션',0,3); rg('지난 시즌 순위',1,20);
  try{ rg('부상 체질',EDR_INJ_MIN,EDR_INJ_MAX); for(const [l,,lo,hi] of Object.values(EDR_PERS))rg(l,lo,hi); }catch(e){}
  exlDetailRules(L,rg);
  const help=[]; try{ help.push(...EXL_BULK,...exlPlayerCols(),...RS_MIL_COLS,RS_MONTH_COL,RS_FRAN_COL,RS_STY_COL,RS_STYLE_MODE,...EXL_CLUB); }catch(e){}
  for(const c of help){ const [,l,h]=c||[]; if(l&&h&&!(R[l]&&R[l].note))(R[l]??={}).note=h; }
  (R['특성']??={}).note='특성1~특성4에 하나씩 고릅니다. 로스터의 특성 적용을 직접으로 두면 고른 특성만 적용합니다. 기존 방식에서는 고정 특성을 포함해 4개까지입니다.';
  return {lists:L,rules:R}; }
const EDR_STY_MAX=()=>typeof PLAY_STYLE_MAX!=='undefined'?PLAY_STYLE_MAX:4;
/* personality without writing it (initPers fills a missing one from a hash; same values) */
const edrPersOf=p=>{ if(p.pers)return p.pers; const q={id:p.id,mor:0}; initPers(q); return q.pers; };
const edrMilLabel=p=>{ try{ return rsMilCells(p).mil; }catch(e){ return ''; } };
function edrMilSet(p,label,y){
  const previous=p.mil, span=milPeriod(p), r=rsMilSet(p,label,y);
  if(!r.ch||label!=='군필'&&label!=='면제')return r;
  // End service today. Retain elapsed days for payFrac, futures stats and FA credit.
  if(span&&span.from<G.day)Object.assign(p.mil,{unit:span.unit,pf:span.from,pu:Math.min(G.day,span.until)});
  // Only reopen a negotiation that is still live. Do not replay a settled offseason.
  if(!G.contract?.done&&G.contract?.neg?.[p.id]?.mil)milNegBack(p,previous);
  return r;
}
/* Imported explicit axes remain editable. Players on the original path still
   have the same immutable, derived tendencies in all editor surfaces. */
const edrStyFixed=p=>p.isP||p.rsStyle?[]:playStyleFixed(p);
const edrStyValues=p=>p.rsStyle?playStyles(p):Array.isArray(p.sty)?p.sty:playStyles(p).filter(k=>!edrStyFixed(p).includes(k));
/* trait text: labels or keys split by , · / ; '없음' or blank = none. Returns {keys, err} */
/* cafe 12-15: a two-way player's other-side traits live in the same p.sty list (playStyles keeps only the side being viewed: twView/twFlat).
   Parsed against that side (twFlat) so its own fixed traits and role apply. */
function edrTwSide(p){ return p&&p.tw&&p.tw.r?twFlat(p):null; }
function edrTwStyKeys(p){ const q=edrTwSide(p); if(!q)return []; const fx=q.isP?[]:playStyleFixed(q); return playStyles(q).filter(k=>!fx.includes(k)); }
function edrTwStyText(p){ const L=edrTwStyKeys(p); return L.length?L.map(k=>PLAY_STYLE[k].l).join(', '):'없음'; }
function edrTwStyParse(p,v){ const q=edrTwSide(p); if(!q)return {keys:[],err:'투타겸업 선수가 아닙니다.'}; return edrStyParse(q,v); }
function edrStyParse(p,v){ const raw=Array.isArray(v)?v:String(v??'').split(/[,·\/;]/); const keys=[];
  for(let t of raw){ t=String(t).trim(); if(!t||t==='없음')continue; const k=Object.keys(PLAY_STYLE).find(x=>x===t||PLAY_STYLE[x].l===t); if(!k)return {keys,err:`‘${t}’ 특성을 찾을 수 없습니다.`};
    if(!!PS_PIT[k]!==!!p.isP)return {keys,err:`${PLAY_STYLE[k].l}은(는) ${PS_PIT[k]?'투수':'타자'} 특성입니다.`}; if(!keys.includes(k))keys.push(k); }
  const fixed=edrStyFixed(p), dup=keys.filter(k=>fixed.includes(k)); if(dup.length)return {keys,err:`${dup.map(k=>PLAY_STYLE[k].l).join('·')}은(는) 숨은 값으로 정해지는 고정 특성입니다.`};
  const cl=keys.find(k=>playStyleClash(fixed,k)); if(cl)return {keys,err:`${PLAY_STYLE[cl].l}은(는) 고정 특성과 맞지 않습니다.`};
  for(const [a,b] of p.rsStyle?RS_STYLE_PAIRS:[['upper','level'],['contact','free'],['gbp','fbp'],['nibble','attack']])if(keys.includes(a)&&keys.includes(b))return {keys,err:`${PLAY_STYLE[a].l}과(와) ${PLAY_STYLE[b].l}은(는) 함께 가질 수 없습니다.`};
  const room=EDR_STY_MAX()-fixed.length; if(keys.length>room)return {keys,err:`특성은 고정 특성 포함 ${EDR_STY_MAX()}개까지입니다(넣을 수 있는 수 ${room}개).`};
  return {keys,err:''}; }
/* range / format check of the fields above (also used by the club sheet and the editor table) */
function edrFieldErr(p,k,v,y){ const s=String(v??'').trim(), n=edrNum(s), int=(lo,hi,l)=>Number.isInteger(n)&&n>=lo&&n<=hi?'':`${l}은(는) ${lo}~${hi} 정수로 넣어 주세요.`;
  if(k.startsWith('pers.')){ const d=EDR_PERS[k.slice(5)]; return d?int(d[2],d[3],d[0]):'없는 성격 항목입니다.'; }
  if(k==='mlbInterest')return p.foreign?'국내 선수만 설정할 수 있습니다.':s==='자동'?'':int(0,100,'메이저 선호도');
  if(k==='mor')return int(0,100,'사기'); if(k==='fat')return int(0,100,'피로'); if(k==='inj')return int(EDR_INJ_MIN,EDR_INJ_MAX,'부상 체질');
  if(k==='sty')return edrStyParse(p,s).err;
  if(k==='pop')return int(0,100,'인기'); if(k.startsWith('px.')){ const q=k.slice(3); if(p.isP||!FIELDK.includes(q))return '타자의 수비 위치만 고칠 수 있습니다.'; if(q===p.pos)return '주 포지션은 포지션 칸에서 바꿉니다.'; return int(0,100,POSK[q]+' 경험'); }
  if(k==='svc')return p.foreign?'외국인 선수는 FA 연수가 없습니다.':int(0,20,'FA 연수');
  if(k==='rsy')return !p.foreign||p.team==null?'구단에 있는 외국인 선수만 넣습니다.':int(0,20,'재계약 연차');
  if(k==='copt')return p.foreign||p.team==null?'국내 소속 선수만 넣습니다.':int(0,3,'구단 옵션');
  if(k==='mil'){ if(p.foreign)return '외국인 선수는 병역이 없습니다.'; if(!RS_MIL.includes(s))return '병역은 '+RS_MIL.join(', ')+' 중 하나입니다.';
    if(s.endsWith('복무 중')&&y!==undefined){ const Y=String(y??'').trim(); if(!/^\d{4}$/.test(Y)||+Y<G.year||+Y>G.year+1)return `${s}이면 전역 연도를 ${G.year} 또는 ${G.year+1}로 넣어 주세요.`; } return ''; }
  if(k==='milY')return /^\d{4}$/.test(s)&&+s>=G.year&&+s<=G.year+1?'':`전역 연도는 ${G.year} 또는 ${G.year+1}입니다.`;
  return ''; }
// Edits correct the pre-roster baseline. Never rewrite a simulated season,
// the previous club's manual value, or a locked cap designation.
function edrFranWhy(p){
  if(!Number.isInteger(G?.rosterSet?.y))return '제작 로스터로 시작한 게임에서만 고칠 수 있습니다.';
  if(!p||p.team==null||p.foreign||p.prospect||p.fdPool)return '구단 소속 국내 선수만 고칠 수 있습니다.';
  if(p.rsFran&&p.rsFran.t!==p.team)return '이전 구단에 입력한 시즌 수를 유지합니다.';
  if(!preSeason(sponSeason()))return '결산 뒤부터 다음 시즌 개막 전까지 고칠 수 있습니다.';
  return franLockWhy(p.team);
}
const edrFranMax=p=>Math.max(0,Math.min(G.rosterSet.y-EXL_STAT_Y0,p.age-(G.year-G.rosterSet.y)));
const edrFranBase=p=>p.rsFran?.t===p.team?String(p.rsFran.n):'자동';
const edrFranObserved=p=>franYrs({...p,rsFran:null},p.team,G.rosterSet.y);
function edrFranError(p,v){
  const why=edrFranWhy(p);
  if(why)return why;
  const s=String(v).trim(), max=edrFranMax(p);
  return s==='자동'||/^\d+$/.test(s)&&+s<=max?'':`현 구단 1군 시즌은 자동 또는 0~${max} 사이 정수로 넣어 주세요.`;
}
function edrPlayer(id,P){ const why=edrWhy(); if(why)return {err:why,n:0,txt:''}; const p=G.players&&G.players[id]; if(!p)return {err:'선수를 찾을 수 없습니다.',n:0,txt:''}; P=P||{};
  const key=patchPlayerKey(p);
  const ch=[], cos=[], A=[]; const bad=m=>({err:m,n:0,txt:''});
  /* validate everything first */
  if(P.nat!=null&&String(P.nat).trim()!==(p.nat||'')){ const e=edrNatErr(p,P.nat); if(e)return bad(e); const v=String(P.nat).trim(); A.push(()=>{ cos.push(`국적 ${p.nat||'없음'}→${v}`); p.nat=v; }); }
  if(P.school!=null&&(String(P.school).trim()==='없음'?'':String(P.school).trim())!==(p.school||'')){ const e=edrSchoolErr(p,P.school,'school'); if(e)return bad(e); const v=String(P.school).trim(); A.push(()=>{ ch.push(`출신 학교 ${p.school||'없음'}→${v}`); if(v==='없음')delete p.school; else p.school=v; }); }
  if(P.home!=null&&String(P.home).trim()!==''){ const e=edrHomeErr(p,P.home); if(e)return bad(e); const k=prfAreaKey(P.home); if(!edrHomeSame(p,k)){ const o=areaOf(p); A.push(()=>{ if(edrHomeSet(p,k))ch.push(`고향 ${o||'없음'}→${k}`); }); } }
  if(P.edu!=null&&EDR_EDU[String(P.edu).trim()]!==!!p.college){ const e=edrSchoolErr(p,P.edu,'edu'); if(e)return bad(e); const v=String(P.edu).trim(); A.push(()=>{ ch.push(`학력 ${p.college?'대졸':'고졸'}→${v}`); p.college=EDR_EDU[v]; }); }
  /* cafe 12-17: pitcher delivery (display and windup only, so a cosmetic edit) */
  if(P.dl!=null&&String(P.dl).trim()!==""){ const s=String(P.dl).trim(), k=DELIVERY_KEY[s]||(DELIVERY_LABEL[s]?s:null); if(!p.isP)return bad("투구 유형은 투수만 정할 수 있습니다."); if(!k)return bad("투구 유형은 오버핸드·스리쿼터·사이드암·언더핸드 중 하나입니다."); const o=pitchDelivery(p); if(k!==o)A.push(()=>{ p.delivery=k; cos.push(`투구 유형 ${DELIVERY_LABEL[o]}→${DELIVERY_LABEL[k]}`); }); }
  if(P.name!=null&&String(P.name).trim()!==p.name){ const e=typeof cosmNameErr==='function'?cosmNameErr(P.name):''; if(e)return bad(e); const nm=String(P.name).trim(); A.push(()=>{ const old=p.name; const e2=setPlayerName(p.id,nm); if(!e2)cos.push(`이름 ${old}→${p.name}`); }); }
  if(P.r&&typeof P.r==='object')for(const k in P.r){ if(!p.r||!(k in p.r))return bad('이 선수에게 없는 능력치입니다.'); const x=edrNum(P.r[k]); if(isNaN(x))return bad('능력치에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80); if(v!==p.r[k]){ const o=p.r[k]; A.push(()=>{ p.r[k]=v; if(p.prospect&&p.amR&&Object.hasOwn(p.amR,k)){ p.amR[k]=v; _amRos=_hsqMem=null; } ch.push(`${EDR_RL[k]||k} ${o}→${v}`); }); } }
  if(P.rx&&typeof P.rx==='object')for(const k in P.rx){ if(!rt2Applies(p,k))return bad('이 선수에게 없는 세부 능력입니다.'); const x=edrNum(P.rx[k]); if(isNaN(x))return bad('세부 능력에 숫자를 넣어 주세요.'); const v=clamp(edrR1(x),20,80), o=rt2Val(p,k); /* ratings-1213 (48r): offsets on the derived value */
    if(k==='pull'&&p.rsStyle&&P.sty==null&&Math.abs(v-50)>=11.5){
      const others=playStyles(p).filter(key=>key!=='pull'&&key!=='oppo');
      if(others.length>=EDR_STY_MAX()||others.includes('spray'))return bad('타구 방향을 바꾸려면 특성에 자리를 비우고 전방향 타격을 해제해 주세요.');
    }
    if(edrR1(o)!==v)A.push(()=>{ const n=rt2Set(p,k,v); ch.push(`${rt2Label(k,p)} ${dv(o)}→${dv(n)}`); }); }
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
  if(P.mlbInterest!=null){
    const e=edrFieldErr(p,'mlbInterest',P.mlbInterest);
    if(e)return bad(e);
    const v=String(P.mlbInterest).trim()==='자동'?null:+P.mlbInterest;
    if(v!==(p.rsMlb!=null?p.mlb:null))A.push(()=>{
      ch.push('메이저 선호도 '+(p.rsMlb!=null?p.mlb:'자동')+'→'+(v??'자동'));
      if(v==null){delete p.rsMlb;delete p.mlb;}else p.mlb=p.rsMlb=v;
    });
  }
  if(P.mor!=null){ const x=edrNum(P.mor); if(isNaN(x))return bad('사기에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),0,100); if(v!==Math.round(p.mor??50)){ const o=p.mor; A.push(()=>{ p.mor=v; ch.push(`사기 ${Math.round(o??50)}→${v}`); }); } }
  if(P.injClear&&(p.injOut>0||p.pain)){ A.push(()=>{
    const nm=p.injOut>0?injNow(p):edrInjState(p);
    if(p.injOut>0){ injSetRemaining(p,0); p.injOut=0; delete p.injK; for(const h of injRecords(p))if(h.bk==null&&h.ret!=null&&h.ret>=G.day){ h.ret=G.day; h.bk=G.day; } } /* Also close overlapping open records. */
    delete p.pain; ch.push(`부상 회복(${nm})`);
  }); }
  /* 12-10 injury edits (owner 12-10): days left of the current injury, injury proneness (p.inj shown x100), history records, chronic flag per body part (45b p.injChrE) */
  if(P.injDays!=null&&!P.injClear){ if(!((p.injOut||0)>0))return bad('지금 다친 선수가 아닙니다.'); const x=edrNum(P.injDays); if(isNaN(x))return bad('남은 부상 기간에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),1,EDR_INJ_DAYS);
    if(v!==p.injOut){ const o=p.injOut; A.push(()=>{ for(const h of injRecords(p))if(h.bk==null&&h.ret>G.day+v)h.ret=G.day+v; injSetRemaining(p,v); ch.push(`부상 남은 기간 ${o}일→${p.injOut}일`); }); } }
  if(P.inj!=null){ const x=edrNum(P.inj); if(isNaN(x))return bad('부상 체질에 숫자를 넣어 주세요.'); const v=clamp(Math.round(x),EDR_INJ_MIN,EDR_INJ_MAX), o=edrInjV(p); if(v!==o)A.push(()=>{ p.inj=v/100; ch.push(`부상 체질 ${o}→${v}`); }); }
  if(Array.isArray(P.injDel)&&P.injDel.length){ const ids=new Set(P.injDel.map(String)), D=edrInjHistory(p).filter(h=>ids.has(String(h.id))); if(D.length!==ids.size||new Set(D.map(h=>String(h.id))).size!==ids.size)return bad('지울 부상 기록을 찾을 수 없습니다.');
    if(!P.injClear&&D.some(h=>h.edrActive))return bad('지금 치료 중인 부상 기록은 부상 회복을 함께 골라야 지울 수 있습니다.');
    A.push(()=>{ p.injHist=injRecords(p).filter(h=>!ids.has(String(h.id))); if(p.injId!=null&&ids.has(String(p.injId)))delete p.injId; ch.push(`부상 기록 ${D.length}건 삭제(${D.map(h=>`${h.y??''}년 ${h.k?injName(h.k):'부상'}`).join(', ')})`); }); }
  if(P.injChr&&typeof P.injChr==='object'){ const PT=edrInjParts(); for(const pt in P.injChr){ if(!PT.includes(pt))return bad('고를 수 없는 부위입니다.'); const want=!!P.injChr[pt]; if(want===injChronic(p,pt))continue;
      A.push(()=>{ const E=p.injChrE=p.injChrE||{}; E[pt]=want?{on:1}:{off:G.day}; ch.push(`${pt} 만성 부위 ${want?'지정':'해제'}`); }); } }
  /* Owner 12-12 (roster-easy, "almost every player value"): personality, morale already above, fatigue, traits, military status, clearing this season's lines.
     Out-of-range values are refused (not clamped) so the table and the club sheet can point at the cell. */
  for(const k of ['pers','fat','sty','mil','milY','clrStats'])if(P[k]!=null){ const e=k==='pers'?Object.entries(P.pers||{}).map(([q,v])=>edrFieldErr(p,'pers.'+q,v)).find(Boolean):k==='clrStats'?'':k==='milY'?(P.mil==null?(edrMilLabel(p).endsWith('복무 중')?edrFieldErr(p,'milY',P.milY):'상무·현역 복무 중일 때만 전역 연도를 바꿀 수 있습니다.'):''):edrFieldErr(p,k,P[k],k==='mil'?(P.milY??''):undefined); if(e)return bad(e); }
  if((P.mil!=null||P.milY!=null)&&String(P.mil??edrMilLabel(p)).endsWith('복무 중')&&sangmuFrom('dec',+P.milY-2)+MIL_DAYS<=G.day)return bad('해당 연도 전역일이 지났습니다. 다음 해로 바꾸거나 군필을 선택해 주세요.');
  if(P.mil!=null&&String(P.mil).endsWith('복무 중')&&!milServing(p)){ const e=edrKeepWhy(p); if(e)return bad(e.replace('옮겨 주세요','입대시켜 주세요')); } /* editor-safe 12-13 */
  /* owner 12-12 (FM-style popup): reputation and position experience */ if(P.pop!=null){ const e=edrFieldErr(p,'pop',P.pop); if(e)return bad(e); } if(P.px){ for(const [q,v] of Object.entries(P.px)){ const e=edrFieldErr(p,'px.'+q,v); if(e)return bad(e); } }
  if(P.pers){ const cur=edrPersOf(p); for(const [q,v] of Object.entries(P.pers)){ const n=Math.round(+v); if(n!==cur[q]){ const o=cur[q]; A.push(()=>{ initPers(p); p.pers[q]=n; if(p.rsMind)delete p.rsMind[q]; ch.push(`${EDR_PERS[q][0]} ${o}→${n}`); }); } } }
  if(P.fat!=null){ const n=Math.round(+P.fat); if(n!==Math.round(p.fat||0)){ const o=Math.round(p.fat||0); A.push(()=>{ p.fat=n; ch.push(`피로 ${o}→${n}`); }); } }
  if(P.pop!=null){ const n=Math.round(+P.pop), o=Math.round(p.pop||0); if(n!==o)A.push(()=>{ p.pop=n; ch.push(`인기 ${o}→${n}`); }); }
  if(P.px){ const E={...pexpOf(p)}; let d=false; for(const [q,v] of Object.entries(P.px)){ const n=Math.round(+v); if(n!==(E[q]||0)){ d=true; if(n)E[q]=n; else delete E[q]; } } if(d)A.push(()=>{ p.pexp=E; ch.push('포지션 경험 '+Object.entries(E).map(([q,v])=>POSK[q]+' '+v).join(', ')); }); }
  if(P.twsty!=null){ const r=edrTwStyParse(p,P.twsty); if(r.err)return bad(r.err); const want=r.keys, cur=edrTwStyKeys(p); if(want.join()!==cur.join()){ const side=!p.isP; A.push(()=>{ const keep=(Array.isArray(p.sty)?p.sty:playStyles(p)).filter(k=>PLAY_STYLE[k]&&!!PS_PIT[k]!==side); p.sty=[...keep,...want]; ch.push(`${p.isP?'타자':'투수'} 특성 ${want.map(k=>PLAY_STYLE[k].l).join('·')||'없음'}`); }); } }
  if(P.sty!=null){ const tw=!!(p.tw&&p.tw.r), mine=k=>!tw||!!PS_PIT[k]===!!p.isP; /* two-way: the other side's traits in p.sty stay (cafe 12-15) */ const want=edrStyParse(p,P.sty).keys, cur=edrStyValues(p).filter(mine); if(want.join()!==cur.join()||p.rsStyle&&P.rx?.pull!=null&&Math.abs(edrNum(P.rx.pull)-rt2Val(p,'pull'))>=.05){ A.push(()=>{ const other=tw&&Array.isArray(p.sty)?p.sty.filter(k=>!mine(k)):[]; if(p.rsStyle)rsStyleExact(p,want); else p.sty=want; if(other.length)p.sty=[...p.sty,...other]; ch.push(`특성 ${want.map(k=>PLAY_STYLE[k].l).join('·')||'없음'}`); }); } }
  if(P.mil!=null||P.milY!=null){ const lab=P.mil??edrMilLabel(p), y=P.milY??''; const c=rsMilCells(p); if(lab!==c.mil||(lab.endsWith('복무 중')&&String(y)!==String(c.milY))){ A.push(()=>{ const r=edrMilSet(p,lab,y); if(r.ch)ch.push(`병역 ${c.mil||'없음'}→${lab}${lab.endsWith('복무 중')?`(${y}년 전역)`:''}`); }); } }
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
  if(P.rsTenure!=null){
    const err=edrFranError(p,P.rsTenure); if(err)return bad(err);
    const s=String(P.rsTenure).trim(), val=s==='자동'?s:String(+s), prev=edrFranBase(p);
    if(P.age!=null&&val!=='자동'&&+val>edrFranMax({...p,age:+P.age}))return bad('로스터 시작 시점의 나이를 넘어서는 경력입니다.');
    if(prev!==val)A.push(()=>{
      if(val==='자동')delete p.rsFran;
      else p.rsFran={t:p.team,y:G.rosterSet.y,n:+val};
      ch.push(`현 구단 1군 시즌(${G.rosterSet.y-1}년까지) ${prev}→${val}`);
    });
  }
  /* club legend (12-16, 29f): Y names him a legend of his club, N takes the status away (also the automatic one) */
  if(P.leg!=null){ if(p.team==null||p.foreign)return bad('레전드는 구단 소속 국내 선수만 정할 수 있습니다.'); const on=typeof P.leg==='string'?/^y$/i.test(P.leg.trim()):!!P.leg, was=clubLegend(p);
    if(on!==was)A.push(()=>{ legSet(p,on); ch.push(`레전드 ${was?'Y':'N'}→${on?'Y':'N'}`); }); }
  /* club icon (12-18, 29g): Y/N names him a symbol of his club or switches the automatic judgement off, 자동 clears; 입단 연도 feeds his tenure */
  if(P.icon!=null&&String(P.icon).trim()!==''){ if(p.team==null||p.foreign)return bad('구단 상징은 구단 소속 국내 선수만 정할 수 있습니다.'); const s=String(P.icon).trim(), on=s==='자동'?null:iconVal(s), was=iconCell(p)||'자동';
    if(on===null&&s!=='자동')return bad('구단 상징은 Y, N 또는 자동으로 넣어 주세요.'); const now=on==null?'자동':on?'Y':'N';
    if(now!==was)A.push(()=>{ iconSet(p,on); ch.push(`구단 상징 ${was}→${now}`); }); }
  if(P.joinYr!=null&&String(P.joinYr).trim()!==''){ const s=String(P.joinYr).replace(/년$/,'').trim(), err=s==='자동'?(p.team==null||p.foreign?'현 구단 입단 연도는 구단 소속 국내 선수만 적어 주세요.':''):iconJoinErr(p,s); if(err)return bad(err);
    const was=String(iconJoinCell(p)||'자동'), now=s==='자동'?'자동':String(+s); if(now!==was)A.push(()=>{ iconJoinSet(p,now); ch.push(`현 구단 입단 연도 ${was}→${now}`); }); }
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
/* 구종 tab (owner 12-12 cafe): edit the pitch list. A = {list:[{k,q,u}], fbU, velo}. q = grade offset vs 구위 (raw scale), u/fbU = usage shares, auto-normalized to 100.
   Order = priority (relievers throw the first 1-2). Writes p.ars / p.fbU / p.velo (48_sim_traits reads them; absent = hash arsenal). */
const EDR_ARS_MAX=6, EDR_ARS_Q=20, EDR_VELO=[120,161];
function edrArsNorm(us){ const t=us.reduce((a,b)=>a+b,0); if(!(t>0))return null; const raw=us.map(u=>u*100/t), out=raw.map(Math.floor); let left=100-out.reduce((a,b)=>a+b,0);
  raw.map((v,i)=>[v-Math.floor(v),i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{ if(left>0){ out[i]++; left--; } }); return out; }
function edrArsenalErr(p,A){ if(!p||!p.isP)return '투수만 구종을 고칠 수 있습니다.'; const L=A&&Array.isArray(A.list)?A.list:null; if(!L)return '구종 목록이 없습니다.';
  // Older camps could leave a pitcher above the cap. Allow keeping or trimming
  // that set, with all other validations intact. Never allow adding to it.
  if(L.length>EDR_ARS_MAX&&!(Array.isArray(p.ars)&&L.length<=p.ars.length&&L.every(x=>p.ars.some(y=>y.k===x.k))))return `변화구는 최대 ${EDR_ARS_MAX}개입니다(직구 별도).`; const seen=new Set();
  for(const x of L){ if(!PITCHES_ALL.includes(x.k))return `없는 구종입니다: ${x.k}`; if(seen.has(x.k))return `${x.k}이(가) 두 번 들어 있습니다.`; seen.add(x.k);
    const q=+x.q, u=+x.u; if(!Number.isFinite(q)||Math.abs(q)>EDR_ARS_Q)return `${x.k} 완성도는 구위 기준 ±${EDR_ARS_Q} 안이어야 합니다.`; if(!Number.isFinite(u)||u<0||u>100)return `${x.k} 비율은 0~100입니다.`; }
  const fb=+A.fbU; if(!Number.isFinite(fb)||fb<0||fb>100)return '직구 비율은 0~100입니다.'; if(fb+L.reduce((a,x)=>a+(+x.u),0)<=0)return '비율 합이 0입니다. 한 구종 이상은 비율을 넣어 주세요.';
  if(A.velo!=null&&A.velo!==''){ const v=+A.velo; if(!Number.isFinite(v)||v<EDR_VELO[0]||v>EDR_VELO[1])return `평균 구속은 ${EDR_VELO[0]}~${EDR_VELO[1]}km/h입니다.`; } return ''; }
const edrVeloOffset=(p,v)=>Math.round((Math.round(v)-(146+(p.r.stf-41.5)*VELO_K))*100)/100;
function edrArsenal(id,A){ const why=edrWhy(); if(why)return {err:why}; const p=G.players[id], e=edrArsenalErr(p,A); if(e)return {err:e};
  const sh=edrArsNorm([+A.fbU,...A.list.map(x=>+x.u)]), ars=A.list.map((x,i)=>({k:x.k,q:Math.round(+x.q*10)/10,u:sh[i+1]}));
  const v=A.velo!=null&&A.velo!==''?Math.round(+A.velo):null, vNow=veloOf(p);
  edrRun('ars'+id,()=>{ p.ars=ars; p.fbU=sh[0]; if(v!=null&&v!==vNow)p.velo=edrVeloOffset(p,v); });
  const txt=`${p.name} 구종: 직구 ${sh[0]}%${ars.map(x=>`, ${x.k} ${x.u}%`).join('')}${v!=null&&v!==vNow?` · 구속 ${vNow}→${veloOf(p)}km/h`:''}`; edrCommit('rating',txt,true); return {ok:true,txt}; }
/* 영구결번 (cafe 12-12): add or lift a club's retired number from the club popup, any club. Rows go in the same books as retireNumberDisc (user: G.retNos, others: G.orgT[tid].retNos),
   tagged ed:true and never disc (so the 10-year discretionary cap is untouched). Club-history (lore) numbers are view-only. A current player wearing an added number gets a new one (same path as retireNumberDisc). */
function edrRetNoList(tid){ return retNosOf(tid).map(r=>({no:r.no,name:r.name,y:r.y,ed:!!r.ed})).concat(clubLoreReservedNos(tid).map(r=>({no:r.no,name:r.name,y:r.y,lore:true}))).sort((a,b)=>a.no-b.no); }
function edrRetNo(tid,o){ const why=edrWhy(); if(why)return {err:why}; const t=G.teams[tid]; if(!t)return {err:'구단을 찾을 수 없습니다.'}; o=o||{};
  if(o.del!=null){ const no=+o.del; if(clubLoreReservedNos(tid).some(r=>r.no===no))return {err:`${no}번은 구단 역사 기록이라 여기서 풀 수 없습니다.`};
    const L=retNosOf(tid), i=L.findIndex(r=>r.no===no); if(i<0)return {err:`${no}번은 영구결번이 아닙니다.`}; const row=L[i];
    edrRun('rn'+tid+':'+no,()=>{ L.splice(i,1); for(const r of [...(G.legends||[]),...(G.hof||[])])if(row.pid!=null&&(r.pid??r.id)===row.pid&&r.retNo){ r.retNos=(r.retNos||[]).filter(x=>!(x.tid===tid&&x.no===no)); if(!r.retNos.length){ r.retNo=false; delete r.retDisc; } }
      const ob=(G.ob||[]).find(x=>row.ob!=null?x.id===row.ob:row.pid!=null&&x.fid===row.pid); if(ob&&ob.retNo&&ob.no===no)ob.retNo=false; });
    const txt=`${tshort(tid)} ${no}번 영구결번 해제(${row.name||''})`; edrCommit('legacy',txt,true); return {ok:true,txt}; }
  const no=edrNum(o.no), name=String(o.name||'').trim();
  if(!Number.isInteger(no)||no<0||no>99)return {err:'등번호는 0~99 정수입니다.'}; if(name.length<1||name.length>14||/[<>]/.test(name))return {err:'선수 이름은 1~14자입니다.'};
  if(playerReservedNos(tid).some(r=>r.no===no))return {err:`${no}번은 이미 영구결번입니다.`};
  const mv=[]; edrRun('rn'+tid+':'+no,()=>{ const O=G.orgT=G.orgT||{}, st=O[tid]=O[tid]||{}, L=tid===G.user?(G.retNos=G.retNos||[]):(st.retNos=st.retNos||[]); if(tid===G.user)st.retNos=L;
    L.push({name,no,y:G.year,d:G.day,ed:true}); for(const q of Object.values(G.players))if(q.team===tid&&q.no===no){ q.noT=null; jno(q); mv.push(`${q.name} ${q.no}번`); } });
  const txt=`${tshort(tid)} ${no}번 영구결번 지정(${name})${mv.length?' · 번호 바꿈: '+mv.join(', '):''}`; edrCommit('legacy',txt,true); return {ok:true,txt,mv}; }
/* current list in editor shape (display only) */
function edrArsenalOf(p){ const prof=pitchProfile(p), stf=p.r.stf;
  const all=prof.pitches.filter(x=>x.name!=='직구'), d=Math.round(100/(all.length+1));
  return {velo:veloOf(p),fbU:Math.round(prof.pitches[0].use??d),list:all.map(x=>({k:x.name,q:Math.round((x.value-stf-pitchDnOf(p,x.name))*10)/10,u:Math.round(x.use??d),active:x.active}))}; }
const EDR_SPONX=[50,200];
const edrDebt=tid=>sum((G.teams[tid].loans||[]).map(l=>(l.bal||0)+(l.accI||0)));
const edrFacOf=tid=>{ const S=tid===G.user&&!G.unemp?G.fac:G.teams[tid]&&G.teams[tid].fi; return S&&S.it?S:null; };
/* read-only club money summary for the editor (cap room = this season's cap minus domestic payroll) */
function edrClubMoney(tid){ const t=G.teams[tid], y=sponSeason(); let spon=null; try{ spon=Math.round(sponPay(tid,y,{}).tot); }catch(e){}
  return {tpop:Math.round((t.pop||0)*100),cash:Math.round(t.cash||0),debt:Math.round(edrDebt(tid)),cap:capOf(G.year),pay:Math.round(payroll(tid)),room:Math.round(capOf(G.year)-payroll(tid)),spon,sponX:Math.round(t.sponX??100),owner:t.owner,fac:edrFacOf(tid)}; }
/* Session-only: a loaded game owns its stack. Never retain the game or put undo data in a save. */
const EDR_UNDO=new WeakMap(), EDR_UNDO_MAX=20;
function edrStack(){
  const slot=typeof curSlot==='function'?curSlot():null;
  let state=EDR_UNDO.get(G);
  if(!state||state.slot!==slot){
    state={slot,items:[]};
    if(G)EDR_UNDO.set(G,state);
  }
  return state.items;
}
/* opt (owner 12-13 roster-edit, 22g_editor_profile): cosm = profile-only step (no edited flag), so it can be undone on 어려움 too;
   keys = extra top-level G keys to restore (patchEdits, tnOld); names = [[id,from,to]] renamed by the step (records get the old name back). */
function edrWithUndo(label,pids,tids,apply,opt){
  const pick=(group,ids)=>Object.fromEntries((ids||[]).filter(id=>group[id]).map(id=>[id,group[id]]));
  const read=()=>({players:pick(G.players,pids),teams:pick(G.teams,tids),goals:G.goals,fac:G.fac,
    contract:{neg:pick(G.contract?.neg||{},pids)},...Object.fromEntries(((opt&&opt.keys)||[]).map(k=>[k,G[k]]))});
  const before=structuredClone(read());
  // A mail item, event or world player may move in a large list. Track just that row,
  // and resolve its current index by stable ID before writing an undo.
  const tracked=(opt?.track||[]).map(t=>({...t,before:structuredClone(t.read?t.read():t.row)}));
  const result=apply();
  const delta=exlDelta(before,read()), anchors=[];
  for(const {row,path,by,before:old,read:current} of tracked){
    const start=delta.length;
    exlDelta(old,current?current():row,path,delta);
    if(delta.length>start&&by)anchors.push({start,end:delta.length,path,by,id:old[by]});
  }
  if(delta.length){
    const list=edrStack();
    list.unshift({label,delta:structuredClone(delta),anchors,refresh:opt?.refresh,identity:opt?.identity,cosm:!!(opt&&opt.cosm),names:(opt&&opt.names)||null});
    if(list.length>EDR_UNDO_MAX)list.pop();
  }
  return result;
}
const edrUndoList=()=>edrStack().map((s,i)=>({i,label:s.label}));
function edrUndoLast(){
  const top=edrStack()[0], why=edrWhy(); if(why&&!(top&&top.cosm))return {err:why};
  const s=edrStack().shift(); if(!s)return {err:'되돌릴 편집이 없습니다.'};
  // A replacement in the same staff slot can have the same numeric values.
  if(s.identity&&!exlDeltaCheck([s.identity],2))return {err:'스태프가 이동하거나 바뀌어 해당 편집을 되돌릴 수 없습니다.'};
  // The game lazily moves the pre-season school entries into the school register.
  for(const [path] of s.delta)if(path[0]==='amHsLv'&&!G.amHsLv&&G.schools?.[path[1]])path[0]='schools';
  for(const a of s.anchors||[]){
    const path=a.path.slice(0,-1), list=path.reduce((o,k)=>o?.[k],G);
    const key=list?.[a.path.at(-1)]?.[a.by]===a.id?a.path.at(-1):!path.length?null:Object.keys(list||{}).find(k=>list[k]?.[a.by]===a.id);
    if(key==null)return {err:'편집한 대상이 사라져 되돌릴 수 없습니다.'};
    for(let i=a.start;i<a.end;i++)s.delta[i][0][path.length]=key;
  }
  // Skip removed players and paths subsequently changed by play. Preserve later sibling fields.
  const undo=s.delta.filter(change=>exlDeltaCheck([change],2));
  if(!undo.length)return {err:'편집한 값이 이미 바뀌어 되돌릴 수 없습니다.'};
  exlDeltaWrite(undo,1);
  if(s.refresh)s.refresh();
  if(undo.some(([path])=>path[0]==='players'&&path[2]==='amR'))_amRos=_hsqMem=null;
  if(s.names&&s.names.length&&typeof cosmSync==='function'){ const M=new Map(s.names.filter(([id,from])=>G.players[id]&&G.players[id].name===from).map(([id,from,to])=>[String(id),{from:to,to:from}])); if(M.size)cosmSync(M); }
  edrLog('cosm',`되돌리기: ${s.label}`); G.mvN=(G.mvN||0)+1; return {ok:true,label:s.label};
}
/* Player presets (owner 12-12). All go through edrPlayer (validation, log, edited flag). */
const EDR_PRESETS={prime:'전성기로',young:'유망주로',heal:'부상 회복',vet:'베테랑으로'};
function edrPresetP(p,k){ const o=Math.round(ovr(p)), pot=Math.round(p.pot??o), r={};
  if(k==='prime'){ const d=Math.max(0,pot-o); for(const x of EDT_RK[p.isP?'P':'B'])if(p.r[x]!=null)r[x]=clamp(Math.round((p.r[x]+d)*10)/10,20,80); return {r,fat:0}; }
  if(k==='young')return {age:Math.min(p.age,21),pot:clamp(Math.max(pot,o+15),20,80)};
  if(k==='heal')return {...(edtHurt(p)?{injClear:true}:{}),fat:0};
  if(k==='vet')return {age:Math.max(p.age,34),pot:Math.min(pot,o),pers:{pro:Math.max(edrPersOf(p).pro,15)}};
  return null; }
function edrPreset(id,k){ const why=edrWhy(); if(why)return {err:why}; const p=G.players[id]; if(!p)return {err:'선수를 찾을 수 없습니다.'}; const P=edrPresetP(p,k); if(!P)return {err:'알 수 없는 설정입니다.'};
  for(const x of Object.keys(P))if(P[x]===undefined)delete P[x]; if(!Object.keys(P).length)return {err:'바꿀 값이 없습니다.'};
  const label=`${p.name} ${EDR_PRESETS[k]}`; const r=edrWithUndo(label,[id],[],()=>edrPlayer(id,P),{keys:['patchEdits']}); if(r.err||!r.n){ return {err:r.err||'바꿀 값이 없습니다.'}; } return {ok:true,txt:r.txt,label}; }
/* Club presets: 전력 평준화 (every club's ratings move half way toward the league average club) and 약팀 보강 (one club +3 on every rating). */
const EDR_CPRESETS={even:'전력 평준화',boost:'약팀 보강',cut:'전력 감소'}; /* cut (cafe 12-15): one club -3 on every rating, the reverse of boost */
/* cafe 12-15 '나이별 차등' (bulk raise/lower without piling everyone on one value). Step weight per player: age stage (raising: growth years most,
   prime half, veterans least; lowering: the reverse) x room to potential x a fixed per-player spread (rngHash, never an RNG draw), then scaled so
   the group's mean weight is 1 (the typed step stays the average step). edrAgeStep eases a step toward the edge of the scale (never reaching it), so
   players near the ceiling or floor keep their order instead of meeting there. Pure; same players and step = same result. */
const EDR_AGE_UP=[[23,1.6],[26,1.25],[30,.8],[33,.55],[99,.35]], EDR_AGE_DN=[[23,.4],[26,.6],[30,.9],[33,1.25],[99,1.6]];
function edrAgeW(p,d,salt){ const up=!(d<0), st=(up?EDR_AGE_UP:EDR_AGE_DN).find(([a])=>(p.age||27)<=a)[1], o=ovr(p), room=Math.max(0,Math.min(15,(p.pot??o)-o));
  const head=up?.85+room/50:1.1-room/75, spread=.85+(rngHash('edAge',p.id,salt||'')%1000)/1000*.3; return st*head*spread; }
function edrAgeWs(list,d,salt){ const W=new Map(list.map(p=>[p.id,edrAgeW(p,d,salt)])), m=W.size?[...W.values()].reduce((a,b)=>a+b,0)/W.size:1; for(const [id,w] of W)W.set(id,m>0?w/m:1); return W; }
function edrAgeStep(n,x,lo,hi){ const room=x>0?hi-n:n-lo; if(!(room>0)||!x)return 0; const a=Math.abs(x); return Math.sign(x)*a*room/(room+a); } /* approaches the edge, never reaches it; a higher start stays higher for the same step */
function edrClubPreset(k,tid,o){ const why=edrWhy(); if(why)return {err:why}; const age=!!(o&&o.age); const L=t=>Object.values(G.players).filter(p=>p.team===t&&!p.prospect);
  const str=t=>{ const a=L(t).map(p=>ovr(p)).sort((x,y)=>y-x).slice(0,26); return a.length?sum(a)/a.length:0; };
  let moves=[]; if(k==='even'){ const S=G.teams.map(t=>[t.id,str(t.id)]), avg=sum(S.map(x=>x[1]))/S.length; moves=S.map(([t,v])=>[t,Math.round((avg-v)/2*10)/10]).filter(x=>Math.abs(x[1])>=.1); }
  else if(k==='boost'||k==='cut'){ if(!G.teams[tid])return {err:'구단을 골라 주세요.'}; moves=[[tid,k==='cut'?-3:3]]; } else return {err:'알 수 없는 설정입니다.'};
  if(!moves.length)return {err:'이미 전력이 고릅니다.'};
  const ids=moves.flatMap(([t])=>L(t).map(p=>p.id)); return edrWithUndo(k==='even'?EDR_CPRESETS.even:`${tnick(tid)} ${EDR_CPRESETS[k]}`,ids,[],()=>{
  edrRun('cp'+k,()=>{ for(const [t,d] of moves){ const W=age?edrAgeWs(L(t),d,'cp'+t):null; for(const p of L(t)){ const w=W?W.get(p.id)??1:1;
    for(const x in p.r)p.r[x]=clamp(Math.round((p.r[x]+(W?edrAgeStep(p.r[x],d*w,20,80):d))*10)/10,20,80); if(p.pot!=null)p.pot=clamp(Math.round((p.pot+d*w)*10)/10,20,80); } } });
  let txt=k==='even'?`전력 평준화:${moves.map(([t,d])=>`${tnick(t)} ${d>0?'+':''}${d}`).join(', ')}`:`${tfull(tid)} ${EDR_CPRESETS[k]}: 모든 능력 ${age?'평균 ':''}${k==='cut'?'−3':'+3'}`; if(age)txt+=' (나이별 차등)'; edrCommit('rating',txt,true); return {ok:true,txt,n:ids.length}; }); }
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
  /* owner 12-12: the rest of the club money for ANY club (debt, sponsor rate, owner type and this season's goals, facility levels) */
  let debt=null; if(P.debt!=null){ const x=edrNum(P.debt), cur=Math.round(edrDebt(tid)); if(isNaN(x)||x<0)return bad('빚에 0 이상 숫자를 넣어 주세요.'); if(Math.round(x)>cur)return bad(`빚은 줄이거나 갚아 없앨 수만 있습니다(지금 ${money(cur)}).`); if(Math.round(x)!==cur)debt=Math.round(x); }
  let tpop=null; if(P.tpop!=null){ const x=edrNum(P.tpop); if(!Number.isInteger(x)||x<0||x>160)return bad('구단 인기는 0~160 정수입니다(100이 보통).'); if(x!==Math.round((t.pop||0)*100))tpop=x; }
  let sponX=null; if(P.sponX!=null){ const x=edrNum(P.sponX); if(!Number.isInteger(x)||x<EDR_SPONX[0]||x>EDR_SPONX[1])return bad(`스폰서 수입 배율은 ${EDR_SPONX[0]}~${EDR_SPONX[1]}% 정수입니다.`); if(x!==Math.round(t.sponX??100))sponX=x; }
  /* 모기업 (cafe 12-12): parent-company name and financial health (G.ownership.clubs[tid].parent; health drives crisis/acquisition eligibility, 20-95 like the yearly drift) */
  let pName=null; if(P.pName!=null){ const v=String(P.pName).trim(); if(v.length<2||v.length>20||/[<>]/.test(v))return bad('모기업 이름은 2~20자입니다.'); if(v!==ownershipView(tid).parent)pName=v; }
  let pHealth=null; if(P.pHealth!=null){ const x=edrNum(P.pHealth); if(!Number.isInteger(x)||x<20||x>95)return bad('모기업 재무 건전성은 20~95 정수입니다.'); const s0=G.ownership&&G.ownership.clubs[tid]; if(x!==Math.round(s0?s0.parent.health:ownershipParent(t).health))pHealth=x; }
  /* cafe 12-16: owner and CEO name (cosmetic) and age (G.boss; age keeps bornY/ageY in step like 08_season_events) */
  const B0=bossPeek(tid), bName={}, bAge={};
  for(const [k,r,lo,hi,l] of [['own','o',35,95,'구단주'],['ceo','c',35,85,'대표이사']]){ const cur=B0[k]; if(!cur||cur.self)continue;
    if(P[r+'Name']!=null){ const v=String(P[r+'Name']).trim(); if(v.length<2||v.length>10||/[<>]/.test(v))return bad(l+' 이름은 2~10자입니다.'); if(v!==cur.name)bName[k]=v; }
    if(P[r+'Age']!=null){ const x=edrNum(P[r+'Age']); if(!Number.isInteger(x)||x<lo||x>hi)return bad(`${l} 나이는 ${lo}~${hi}세입니다.`); if(x!==cur.age)bAge[k]=x; } }
  let owner=null; if(P.owner!=null&&P.owner!==''){ if(!OWNER[P.owner])return bad('구단주 성향을 다시 골라 주세요.'); if(P.owner!==t.owner)owner=P.owner; }
  const gl=G.goals&&G.goals.y===G.year&&tid===G.user&&!G.unemp?G.goals:null; let gRank=null,gFan=null;
  if(P.gRank!=null){ const x=edrNum(P.gRank); if(!gl)return bad('올해 구단 목표가 아직 없습니다.'); if(!Number.isInteger(x)||x<1||x>G.teams.length)return bad(`순위 목표는 1~${G.teams.length}위입니다.`); if(x!==gl.rank)gRank=x; }
  if(P.gFan!=null){ const x=edrNum(P.gFan); if(!gl)return bad('올해 구단 목표가 아직 없습니다.'); if(!Number.isInteger(x)||x<0||x>100)return bad('팬 여론 목표는 0~100입니다.'); if(x!==gl.fan)gFan=x; }
  const FS=edrFacOf(tid), fac={}; for(const k of FACK)if(P['fac.'+k]!=null){ const x=edrNum(P['fac.'+k]); if(!FS)return bad('이 구단의 시설 정보가 아직 없습니다.'); if(!Number.isInteger(x)||x<0||x>facMax(k))return bad(`${FACI[k].l} 단계는 0~${facMax(k)}입니다.`); if(x!==facLvN(FS.it[k],k))fac[k]=x; }
  let price=null; if(P.price!=null){ const x=edrNum(P.price); if(isNaN(x)||!PRICE[Math.round(x)])return bad('티켓 가격을 다시 골라 주세요.'); const v=Math.round(x); if(v!==(t.stad?t.stad.price:stadOf(tid).price))price=v; }
  if(Object.keys(nm).length){ const e=applyTeamNames([{id:tid,city:t.city,nick:nm.nick??t.nick,...('disp' in nm?{disp:nm.disp}:{}),...('abbr' in nm?{abbr:nm.abbr}:{})}]); if(e)return bad(e); cos.push('이름 '+tfull(t)); }
  if(Object.keys(col).length){ const e=setTeamLogo(tid,col); if(e)return bad(e); cos.push('구단 색'); }
  edrRun('t'+tid,()=>{ if(cash!=null){ const o=t.cash||0; t.cash=cash; ch.push(`자금 ${money(o)}→${money(cash)}`); }
    if(dS){ b3.gS=Math.round((b3.gS||0)+dS); ch.push(`영입 예산 ${dS>0?'+':''}${money(dS)}`); } if(dP){ b3.gP=Math.round((b3.gP||0)+dP); ch.push(`연봉 예산 ${dP>0?'+':''}${money(dP)}`); } if(dO){ b3.gO=Math.round((b3.gO||0)+dO); ch.push(`운영비 ${dO>0?'+':''}${money(dO)}`); }
    if(trust!=null){ const o=Math.round(t.trust??50); t.trust=trust; ch.push(`구단주 신뢰 ${o}→${trust}`); }
    if(sup!=null){ const o=ownershipSupportPct(t,sponSeason()); if(!(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]))ownershipInit(); /* the ownership record starts with the first annual review; an edit before it opens the record (same init, idempotent) */ ownershipSetSupport(tid,sup,sponSeason()); ch.push(`모기업 지원 수준 ${o}%→${sup}%`); }
    if(debt!=null){
      // Distribute the requested total over principal and accrued interest. Round cumulative
      // shares so individual loans cannot leave an unreported remainder.
      const o=edrDebt(tid); let weighed=0, paid=0;
      for(const l of t.loans||[])for(const k of ['bal','accI']){
        if(!l[k])continue;
        weighed+=l[k]; const next=Math.round(weighed*debt/o); l[k]=next-paid; paid=next;
      }
      t.loans=(t.loans||[]).filter(l=>l.bal>0||l.accI>0); if(!t.loans.length)delete t.loans; ch.push(`빚 ${money(o)}→${money(debt)}`); }
    if(tpop!=null){ const o=Math.round((t.pop||0)*100); t.pop=tpop/100; ch.push(`구단 인기 ${o}→${tpop}`); }
    if(sponX!=null){ const o=Math.round(t.sponX??100); if(sponX===100)delete t.sponX; else t.sponX=sponX; ch.push(`스폰서 수입 ${o}%→${sponX}%`); }
    if(pName!=null||pHealth!=null){ if(!(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]))ownershipInit(); const par=G.ownership.clubs[tid].parent;
      if(pName!=null){ ch.push(`모기업 ${par.name}→${pName}`); par.name=pName; par.ed=1; } /* cafe 12-14: an edited name is kept (expParentSync no longer resets a new club's parent to its founding news name) */ if(pHealth!=null){ ch.push(`모기업 재무 ${par.health}→${pHealth}`); par.health=pHealth; } }
    if(Object.keys(bName).length||Object.keys(bAge).length){ const B=bossOf(tid), L={own:'구단주',ceo:'대표이사'};
      for(const k in bName){ cos.push(`${L[k]} ${B[k].name}→${bName[k]}`); B[k].name=bName[k]; }
      for(const k in bAge){ ch.push(`${L[k]} 나이 ${B[k].age}→${bAge[k]}세`); B[k].age=bAge[k]; B[k].ageY=G.year; B[k].bornY=G.year-bAge[k]; } }
    if(owner!=null){ const o=t.owner; t.owner=owner; ch.push(`구단주 성향 ${(OWNER[o]||{}).label||o}→${OWNER[owner].label}`); }
    if(gRank!=null){ const o=gl.rank; gl.rank=gRank; ch.push(`순위 목표 ${o}위→${gRank}위`); } if(gFan!=null){ const o=gl.fan; gl.fan=gFan; ch.push(`팬 여론 목표 ${o}→${gFan}`); }
    for(const k in fac){ const o=facLvN(FS.it[k],k); FS.it[k]=fac[k]; ch.push(`${FACI[k].l} ${o}→${fac[k]}단계`); } if(Object.keys(fac).length){ FS.lv=facCalcLv(FS.it); t.fac=FS.lv; }
    if(price!=null){ const S=stadOf(tid), o=S.price; S.price=price; (tid===G.user&&!G.unemp?cos:ch).push(`티켓 가격 ${(PRICE[o]||{}).l||o}→${PRICE[price].l}`); } });
  if(!ch.length&&!cos.length)return {err:'',n:0,txt:''};
  const txt=`${tfull(t)}: ${[...cos,...ch].join(', ')}`; if(ch.length)edrCommit('funds',txt,true); else edrCommit('cosm',txt,false); return {err:'',n:ch.length+cos.length,txt}; }

/* School names (cafe 12-16 단장님): display alias only (schNm, 12_scout_area). Cosmetic like the owner name: no edited flag, no RNG.
   Blank or the original name reverts. 2-12 characters, same check as player names (cosmNameErr, banned words); no clash with another
   school's name or alias, and no other school name inside it as a word (keeps the text rewrite idempotent). */
function edrSchList(){ const A=(G&&G.schAlias)||{}, B=(G&&G.schLogo)||{}, L=[]; for(const a of AREA){ for(const n of a.hs)L.push({n,c:0,area:a.k,to:A[n]||'',lg:!!B[n]}); for(const n of a.un)L.push({n,c:1,area:a.k,to:A[n]||'',lg:!!B[n]}); } return L; }
function edrSchName(n,v){ const why=edrWhy(); if(why&&!(G.cfg&&G.cfg.hard))return {err:why,n:0,txt:''}; /* display-only: allowed on 어려움 too (cafe 12-17) */ const bad=m=>({err:m,n:0,txt:''}); n=String(n??'');
  const all=schAllNames(); if(!n||!all.has(n))return bad('학교를 찾을 수 없습니다.'); const A=G.schAlias||{}, cur=A[n]||n, nm=cosmNameClean(v);
  if(!nm||nm===n){ if(!A[n])return {err:'',n:0,txt:''}; delete A[n]; if(!Object.keys(A).length)delete G.schAlias; const txt=`학교 이름 ${cur}→${n}(원래 이름)`; edrCommit('cosm',txt,false); return {err:'',n:1,txt}; }
  if(nm===cur)return {err:'',n:0,txt:''}; if([...nm].length<2)return bad('학교 이름은 2~12자입니다.'); const e=cosmNameErr(nm); if(e)return bad(e.replace(/^이름/,'학교 이름'));
  if(all.has(nm)||Object.keys(A).some(k=>k!==n&&A[k]===nm))return bad('다른 학교 이름과 겹칩니다.');
  const re=schWordRe(all); if(re){ re.lastIndex=0; if(re.test(nm))return bad('새 이름 안에 학교 이름(원래 이름 포함)이 그대로 들어갈 수 없습니다.'); }
  G.schAlias=A; A[n]=nm; const txt=`학교 이름 ${cur}→${nm}`; edrCommit('cosm',txt,false); return {err:'',n:1,txt}; }
/* School logos (cafe 12-17 단장님): G.schLogo={original name:{emb,c1,c2,c3,code,img,imgSmall}}, the same fields and checks as a club
   logo (logoMerge). Keyed by the original name like schAlias, display only: no edited flag, no RNG. patch null (or clearing every
   field) reverts; a missing entry (old saves, untouched schools) draws the built-in badge. */
function edrSchLogo(n,patch){ const why=edrWhy(); if(why&&!(G.cfg&&G.cfg.hard))return {err:why,n:0,txt:''}; n=String(n??'');
  if(!n||!schAllNames().has(n))return {err:'학교를 찾을 수 없습니다.',n:0,txt:''}; const S=G.schLogo&&typeof G.schLogo==='object'?G.schLogo:{}, old=S[n]||null;
  const L=patch===null?null:logoMerge(old,patch,{sch:1}); if(typeof L==='string')return {err:L,n:0,txt:''};
  if(JSON.stringify(L)===JSON.stringify(old))return {err:'',n:0,txt:''};
  if(L)S[n]=L; else delete S[n]; if(Object.keys(S).length)G.schLogo=S; else delete G.schLogo;
  const txt=`학교 로고 ${schNm(n)}${L?'':'(원래 로고)'}`; edrCommit('cosm',txt,false); return {err:'',n:1,txt}; }
/* Overseas club logos (cafe 12-17 김응삼): G.ovLogo={'NPB:7':{emb,c1,c2,c3,code,img,imgSmall}} keyed by league and club number in OVL_C,
   the same fields and checks as a school logo (logoMerge, letters may be Hangul). Display only: no edited flag, no RNG. patch null (or
   clearing every field) reverts; a missing entry (old saves, untouched clubs) draws the built-in badge. */
function edrOvlList(){ const B=(G&&G.ovLogo)||{}, L=[]; for(const lg of Object.keys(OVL_C))OVL_C[lg].forEach((x,c)=>{ const e=ovlExtOf(G,lg,c); L.push({k:lg+':'+c,lg,c,n:ovlNm(lg,c),n0:x[0]+' '+x[1],lg0:OVL_LBL[lg]||lg,lgo:!!B[lg+':'+c],ren:!!(G.rsIntl?.clubs?.[lg]?.[c]||e)}); }); return L; }
function edrOvlLogo(k,patch){ const why=edrWhy(); if(why&&!(G.cfg&&G.cfg.hard))return {err:why,n:0,txt:''}; k=String(k??''); const [lg,c0]=k.split(':'), c=+c0;
  if(!OVL_C[lg]||!Number.isInteger(c)||!OVL_C[lg][c]||k!==lg+':'+c)return {err:'해외 구단을 찾을 수 없습니다.',n:0,txt:''};
  const S=G.ovLogo&&typeof G.ovLogo==='object'?G.ovLogo:{}, old=S[k]||null;
  const L=patch===null?null:logoMerge(old,patch,{sch:1}); if(typeof L==='string')return {err:L,n:0,txt:''};
  if(JSON.stringify(L)===JSON.stringify(old))return {err:'',n:0,txt:''};
  if(L)S[k]=L; else delete S[k]; if(Object.keys(S).length)G.ovLogo=S; else delete G.ovLogo;
  const txt=`해외 구단 로고 ${ovlNm(lg,c)}${L?'':'(원래 로고)'}`; edrCommit('cosm',txt,false); return {err:'',n:1,txt}; }
/* Overseas club names (cafe 12-17 김응삼): 구단명·별칭·약칭·구장명 of one club, the same fields and checks as the 해외구단 sheet
   (ovcErr, ovcDupErr: no duplicate name or short name in its league). Display only like the domestic 구단 표: every difficulty, no edited flag,
   no RNG. patch fields: undefined keeps, '' returns to the built-in value; patch null reverts all four. */
function edrOvlName(k,patch){ const why=edrWhy(); if(why&&!(G.cfg&&G.cfg.hard))return {err:why,n:0,txt:''}; k=String(k??''); const [lg,c0]=k.split(':'), c=+c0;
  if(!OVL_C[lg]||!Number.isInteger(c)||!OVL_C[lg][c]||k!==lg+':'+c)return {err:'해외 구단을 찾을 수 없습니다.',n:0,txt:''};
  const P={}, src=patch===null?{disp:'',nick:'',abbr:'',stad:''}:patch&&typeof patch==='object'?patch:{};
  for(const f of ['disp','nick','abbr','stad'])if(src[f]!==undefined){ const v=String(src[f]??'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim(); const e=v&&ovcErr(f,v); if(e)return {err:e,n:0,txt:''}; P[f]=v; }
  const was=ovlNm(lg,c), z=G.rsIntl&&typeof G.rsIntl==='object'?G.rsIntl:{clubs:{},players:[],stats:[]}, st=ovcStage(z);
  if(!ovcPut(st,lg,c,P))return {err:'',n:0,txt:''};
  const dup=ovcDupErr(st,lg); if(dup.length)return {err:dup.some(x=>x.includes('약칭'))?'같은 리그에 같은 약칭을 쓰는 구단이 있습니다.':'같은 리그에 같은 이름의 구단이 있습니다.',n:0,txt:''};
  z.clubs??={}; z.players??=[]; z.stats??=[]; ovcCommit(st,z,new Set([k])); G.rsIntl=z;
  const now=ovlNm(lg,c), txt=`해외 구단 이름 ${was}${now!==was?' → '+now:''}`; edrCommit('cosm',txt,false); return {err:'',n:1,txt}; }

/* Move a player to another club or to the free pool (to=null) without trade logic. Same bookkeeping as a trade/release (mvLog, contract terms, lineup sweep). */
function edrMoveWhy(p,to){ if(!p)return '선수를 찾을 수 없습니다.'; if(p.prospect||p.fdPool)return '드래프트 대상 선수는 옮길 수 없습니다.'; if(p.foreign)return '외국인 선수는 아직 옮길 수 없습니다(보유 한도 규칙).';
  if(p.ovsWait||p.retAsk||p.wv)return '지금 상태(해외 진출·은퇴 의사·웨이버)에서는 옮길 수 없습니다.'; if(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id))return 'FA 시장에 나온 선수는 시장이 끝난 뒤 옮길 수 있습니다.';
  if(to!=null&&!G.teams[to])return '구단을 찾을 수 없습니다.'; if((p.team??null)===(to??null))return '이미 그 구단 소속입니다.'; if(p.team==null&&!isFree(p))return '이 선수는 지금 옮길 수 없습니다.';
  if(to!=null&&rosterN(to)>=ROSTER_MAX)return `${tnick(to)} 정식 명단이 가득 찼습니다(${ROSTER_MAX}명).`; return edrKeepWhy(p); }
/* editor-safe 12-13 (cafe: editor super team, the drained clubs could not play and the last game was postponed for weeks): a move or a
   military-service edit may not leave the player's club with fewer than EDR_KEEP_B position players or EDR_KEEP_P pitchers who can play
   (futures incl.; away and developmental players do not count). A player who does not count now is never blocked. */
const EDR_KEEP_B=12, EDR_KEEP_P=10;
function edrKeepWhy(p){ const t=p&&p.team; if(t==null||!G.teams[t]||p.ys)return ''; const L=playersOf(t).filter(q=>!q.ys); if(!L.includes(p))return '';
  const n=L.filter(q=>q!==p&&!!q.isP===!!p.isP).length, k=p.isP?EDR_KEEP_P:EDR_KEEP_B; if(n>=k)return '';
  return `${tnick(t)}에 ${p.isP?'투수':'야수'}가 ${n}명만 남게 됩니다. 경기를 치르려면 구단마다 야수 ${EDR_KEEP_B}명·투수 ${EDR_KEEP_P}명 이상(2군 포함, 군 복무·육성 선수 제외)이 있어야 합니다. 다른 선수를 먼저 채운 뒤 옮겨 주세요.`; }
function edrMove(id,to){ const why=edrWhy(); if(why)return {err:why}; const p=G.players&&G.players[id]; to=to===''||to==null||to==='fa'?null:+to; const e=edrMoveWhy(p,to); if(e)return {err:e};
  const from=p.team??null;
  edrRun(id,()=>{ if(to==null){ toFree(p,'에디터로 소속 해제',0,true); }
    else { if(from==null){ delete p.freeSince; delete p.freeDay; delete p.relT; delete p.relD; delete p.faLeft; p.sal=Math.max(p.sal||0,MIN_SAL); p.yrs=p.yrs||0; }
      tradeTerms(p,to); p.team=to; story(p,`에디터로 ${tname(to)} 이동`,'move'); mvLog('에디터 이동',p,from,to,'에디터'); }
    try{ leaveSweep(); }catch(x){} });
  const txt=`${p.name}: ${from!=null?tnick(from):'소속 없음'} → ${to!=null?tnick(to):'소속 없음(자유계약)'}`; edrCommit('roster',txt,true); return {err:'',txt}; }
