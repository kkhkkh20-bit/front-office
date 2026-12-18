/* ===== Player info table + club table (owner 12-13 roster-edit: edit a whole club's profiles in the app, no Excel) =====
 - '선수 정보 표' (UI 72j_editor_profile): one club (or free agents) per view, one row per player. Pending cells ({id:{key:text}}) are
   written only by 적용 (prfApply), all or nothing: every cell is checked first, then the whole batch is written.
 - Profile keys (name, no, bd, ht, wt, area, school) go through the same setters as the player sheet '고치기' box (22c_cosmetic,
   22_club_history setPlayerNo rules): allowed on every difficulty, never markEdited (ladder stays open). Face/photo stays in the
   per-player photo dialog (71b_photo_edit), the table only links to it.
 - Editor keys (hand, pos, team) go through edrPlayer / edrMove: easy/normal only, they keep the editor's edited flag.
 - Undo: the editor's session stack (edrWithUndo / edrUndoLast). A profile-only batch is marked cosm so it can be undone on hard too.
 - '구단 표': every club's name / nickname / short name / colours in one table, same rules as 구단 이름 설정 (applyTeamNames, checks the
   whole league at once) and the logo colours (setTeamLogo). Cosmetic, every difficulty.
 - No RNG, no DOM. Rule tests call these directly. */
const PRF_COLS=[['name','이름'],['no','등번호'],['bd','생일'],['ht','키'],['wt','몸무게'],['area','고향'],['school','출신 학교'],['hand','투타'],['pos','포지션'],['team','소속']];
const PRF_COSM=new Set(['name','no','bd','ht','wt','area','school']);
const PRF_EDR=new Set(['hand','pos','team']);
const PRF_NOPASTE=new Set(['team']);
const PRF_HANDS=['우투우타','좌투좌타','우투좌타','좌투우타','우투양타','좌투양타'];
const PRF_UNDO='선수 정보 표', CLB_UNDO='구단 표';
const prfLabel=k=>(PRF_COLS.find(c=>c[0]===k)||[])[1]||k;
/* rows: batters by position, then starters, relievers; number inside a group */
function prfRows(tid){ const L=tid===EDT_FA?Object.values(G.players).filter(p=>isFree(p)):exlBulkRoster(tid);
  const g=p=>p.isP?(p.role==='SP'?20:21):Math.max(0,EDR_POS.indexOf(p.pos));
  return L.filter(p=>p&&!p.persona).sort((a,b)=>g(a)-g(b)||(a.team!=null&&b.team!=null?jno(a)-jno(b):0)||String(a.name).localeCompare(String(b.name),'ko')||a.id-b.id); }
const prfPad=n=>String(n).padStart(2,'0');
/* 생일 text -> {m,d} or null: 3-15, 03/15, 3.15, 3월 15일, 0315, 2001-03-15, 2001.3.15, 20010315 (the year is ignored: it follows age) */
function prfBdParse(v){ const s=String(v??'').trim().replace(/\s+/g,' '); let m;
  if((m=/^(\d{4})\s*[-./년 ]\s*(\d{1,2})\s*[-./월 ]\s*(\d{1,2})\s*일?\.?$/.exec(s)))return {m:+m[2],d:+m[3]};
  if((m=/^(\d{4})(\d{2})(\d{2})$/.exec(s)))return {m:+m[2],d:+m[3]};
  if((m=/^(\d{1,2})\s*[-./월 ]\s*(\d{1,2})\s*일?\.?$/.exec(s)))return {m:+m[1],d:+m[2]};
  if((m=/^(\d{2})(\d{2})$/.exec(s)))return {m:+m[1],d:+m[2]};
  return null; }
/* 고향 text -> AREA key: exact, one half of a joined key (인천 -> 인천·경기), or a listed city */
function prfAreaKey(v){ const s=String(v??'').trim().replace(/\s+/g,''); if(!s)return null; const a=AREA.find(x=>x.k===s)||AREA.find(x=>x.k.replace(/·/g,'')===s.replace(/[·.,/]/g,''))||AREA.find(x=>x.k.split('·').includes(s))||AREA.find(x=>x.city.includes(s));
  return a?a.k:null; }
const prfPosKey=v=>{ const s=String(v??'').trim(); return EDR_POS.find(z=>z===s.toUpperCase()||POSK[z]===s)||null; };
/* current value as cell text */
function prfCell(p,k){ if(!p)return '';
  if(k==='name')return String(p.name??'');
  if(k==='no')return p.team!=null?String(jno(p)):'';
  if(k==='bd'){ const b=bdOf(p); return b?prfPad(b.m)+'-'+prfPad(b.d):''; }
  if(k==='ht'||k==='wt'){ if(!G.players[p.id])return ''; const b=bodyOf(p); return String(b[k]); }
  if(k==='area')return p.foreign?'':String(areaOf(p)??'');
  if(k==='school')return p.foreign?'':String(homeSchool(p)??'');
  if(k==='hand')return p.th&&p.bt?p.th+'투'+p.bt+'타':'';
  if(k==='pos')return p.isP?(p.role==='SP'?'선발':p.role==='RP'?'구원':'투수'):String(POSK[p.pos]||p.pos||'');
  if(k==='team')return p.team==null?EDT_FA:String(p.team);
  return ''; }
/* '' or why the cell is read-only for this player */
function prfLocked(p,k){ if(!p||!G.players[p.id])return '선수를 찾을 수 없습니다.';
  if(PRF_EDR.has(k)){ if(edrWhy())return '투타·포지션·소속은 쉬움·보통 난이도의 에디터에서만 고칠 수 있습니다(편집 표시가 붙습니다).';
    if(!(G.cfg&&G.cfg.edrAck))return '투타·포지션·소속은 에디터 첫 안내(편집한 저장은 래더에서 빠짐)를 확인한 뒤 고칠 수 있습니다.'; }
  if(k==='no'&&p.team==null)return '소속 구단이 있는 선수만 등번호를 정할 수 있습니다.';
  if(k==='bd'&&!bdOf(p))return '생일 정보가 없는 선수입니다.';
  if(k==='area'||k==='school'){ const w=cosmHomeWhy(p); if(w)return w; }
  if(k==='pos'&&p.isP)return '투수의 포지션은 바꿀 수 없습니다.';
  if(k==='team'&&(p.foreign||p.prospect||p.fdPool))return '외국인·드래프트 대상 선수는 표에서 옮길 수 없습니다.';
  return ''; }
/* typed text -> stored pending text (same value written two ways compares equal) */
function prfNorm(k,v){ let s=String(v??'').replace(/[\u0000-\u001f]/g,' ').trim(); if(!s)return s;
  if(k==='bd'){ const b=prfBdParse(s); return b?prfPad(b.m)+'-'+prfPad(b.d):s; }
  if(k==='no'){ s=s.replace(/번$/,'').trim(); return /^\d{1,3}$/.test(s)?String(+s):s; }
  if(k==='ht'||k==='wt'){ s=s.replace(/\s*(cm|kg|센티|킬로)$/i,'').trim(); return /^\d+(\.0+)?$/.test(s)?String(Math.round(+s)):s; }
  if(k==='area')return prfAreaKey(s)||s;
  if(k==='pos'){ const x=prfPosKey(s); return x?POSK[x]:s; }
  if(k==='hand')return s.replace(/\s+/g,'');
  if(k==='name')return cosmNameClean(s);
  if(k==='school')return cosmNameClean(s);
  return s; }
/* final value (pending, else current) */
const prfFinal=(pend,p,k)=>pend&&pend[p.id]&&Object.hasOwn(pend[p.id],k)?pend[p.id][k]:prfCell(p,k);
/* '' or why the typed value is not accepted (one cell; duplicate numbers are prfNoDup) */
function prfErr(p,k,v,pend){ const lock=prfLocked(p,k); if(lock)return lock; const s=String(v??'').trim(); if(!s)return '빈칸으로 둘 수 없습니다.';
  if(k==='name')return cosmNameErr(s);
  if(k==='no'){ const e=playerNoValueErr(p,s); if(e)return e; if(pend&&pend[p.id]&&Object.hasOwn(pend[p.id],'team'))return '소속을 옮기는 선수의 등번호는 옮긴 뒤 따로 고쳐 주세요.'; return ''; }
  if(k==='bd'){ const b=prfBdParse(s); if(!b)return '생일은 3-15, 03/15, 3월 15일처럼 월·일로 넣어 주세요.'; return cosmBdErr(p,b.m,b.d); }
  if(k==='ht')return cosmBodyErr(s,100);
  if(k==='wt')return cosmBodyErr(170,s);
  if(k==='area')return prfAreaKey(s)?'':`고향은 ${AREA_K.join(', ')} 중 하나로 넣어 주세요.`;
  if(k==='school'){ const c=cosmNameClean(s); if(!c)return '출신 학교를 입력하세요.'; if([...c].length>14)return '출신 학교는 14자까지 쓸 수 있습니다.'; if(cosmBadWord(c))return '쓸 수 없는 낱말이 들어 있습니다.';
    if(!prfAreaKey(prfFinal(pend,p,'area')))return '고향(권역)을 먼저 넣어 주세요.'; return ''; }
  if(k==='hand')return /^[우좌]투[우좌양]타$/.test(s.replace(/\s+/g,''))?'':'투타는 우투우타·좌투좌타·우투좌타처럼 넣어 주세요.';
  if(k==='pos')return prfPosKey(s)?'':`포지션은 ${EDR_POS.map(x=>POSK[x]).join('·')} 중 하나로 넣어 주세요.`;
  if(k==='team'){ const to=s===EDT_FA?null:/^\d+$/.test(s)&&G.teams[+s]?+s:undefined; if(to===undefined)return '옮길 구단을 다시 골라 주세요.'; return edrMoveWhy(p,to); }
  return '알 수 없는 칸입니다.'; }
/* pending set; back to the current value drops the change. true if a change is pending */
function prfSet(pend,id,k,v){ const p=G.players[id]; if(!p||prfLocked(p,k)||!PRF_COLS.some(c=>c[0]===k))return false; const s=prfNorm(k,v);
  if(s===prfCell(p,k)){ if(pend[id]){ delete pend[id][k]; if(!Object.keys(pend[id]).length)delete pend[id]; } return false; }
  (pend[id]??={})[k]=s; return true; }
/* duplicate numbers after the batch: {id: reason} for changed number cells that clash in their club (swaps are fine) */
function prfNoDup(pend){ const out={}, clubs=new Set();
  for(const id in pend){ const p=G.players[id]; if(p&&p.team!=null&&Object.hasOwn(pend[id],'no'))clubs.add(p.team); }
  for(const tid of clubs){ const by=new Map();
    for(const q of Object.values(G.players)){ if(!q||q.team!==tid)continue; if(pend[q.id]&&Object.hasOwn(pend[q.id],'team'))continue; const s=prfFinal(pend,q,'no'); if(!/^\d{1,2}$/.test(s))continue; const n=+s; if(!by.has(n))by.set(n,[]); by.get(n).push(q); }
    for(const [n,L] of by){ if(L.length<2)continue; for(const q of L)if(pend[q.id]&&Object.hasOwn(pend[q.id],'no'))out[q.id]=`${n}번이 ${L.filter(x=>x!==q).map(x=>x.name).join(', ')} 선수와 겹칩니다.`; } }
  return out; }
const prfShow=(k,v)=>k==='team'?(v===EDT_FA?'자유계약':G.teams[+v]?tfull(+v):v):v;
/* every pending cell with its check (cell error, then duplicate number) */
function prfDiff(pend){ const out=[], dup=prfNoDup(pend);
  for(const id in pend){ const p=G.players[id]; if(!p)continue; for(const k in pend[id]){ const v=pend[id][k];
    out.push({id:+id,k,name:p.name,label:prfLabel(k),from:prfShow(k,prfCell(p,k)),to:prfShow(k,v),err:prfErr(p,k,v,pend)||(k==='no'?dup[id]||'':'')}); } }
  return out; }
/* paste a TSV block at (id,k) of the view {ids, cols}: cells past the edge, read-only and choice cells are skipped */
function prfPaste(pend,view,id,k,text){ const B=edtParse(text), r0=view.ids.indexOf(id), c0=view.cols.indexOf(k), out={set:[],skip:0}; if(r0<0||c0<0)return out;
  B.forEach((row,i)=>row.forEach((v,j)=>{ const rid=view.ids[r0+i], key=view.cols[c0+j], p=rid!=null&&G.players[rid];
    if(!p||key==null||PRF_NOPASTE.has(key)||prfLocked(p,key)){ out.skip++; return; } prfSet(pend,rid,key,v); out.set.push({id:rid,k:key,v}); }));
  return out; }
/* editor part of a batch (hand, pos, team). Returns [{id,k,err}] */
function prfEdr(pend){ const errs=[], moves=[];
  for(const id in pend){ const P={}; let k1=null; for(const [k,v] of Object.entries(pend[id])){ if(k==='team'){ moves.push([+id,v]); continue; }
      if(k==='hand'){ const h=/^([우좌])투([우좌양])타$/.exec(v); if(h){ P.th=h[1]; P.bt=h[2]; k1??=k; } }
      else if(k==='pos'){ P.pos=prfPosKey(v)||v; k1??=k; } }
    if(k1){ const r=edrPlayer(+id,P); if(r.err)errs.push({id:+id,k:Object.keys(P).length===1||k1==='pos'?k1:null,err:r.err}); } }
  for(const [id,v] of moves){ const r=edrMove(id,v===EDT_FA?null:+v); if(r.err)errs.push({id,k:'team',err:r.err}); }
  return errs; }
const prfHasEdr=pend=>Object.values(pend||{}).some(o=>Object.keys(o).some(k=>PRF_EDR.has(k)));
/* check without writing. cell: {'id|key': reason}; errors: lines for the message */
function prfCheck(pend){ const cell={}, errors=[];
  if(!edtCount(pend))return {err:'바꾼 칸이 없습니다.',cell,errors};
  for(const d of prfDiff(pend))if(d.err){ cell[d.id+'|'+d.k]=d.err; errors.push(`${d.name} · ${d.label}: ${d.err}`); }
  if(!errors.length&&prfHasEdr(pend)){ const w=edrWhy(); if(w)return {err:w,cell,errors};
    for(const e of exlDraft(()=>prfEdr(pend))){ const p=G.players[e.id], key=e.k||Object.keys(pend[e.id]||{}).find(k=>PRF_EDR.has(k)); if(key)cell[e.id+'|'+key]=e.err; errors.push(`${p?p.name:e.id}${e.k?' · '+prfLabel(e.k):''}: ${e.err}`); } }
  return {cell,errors}; }
/* profile writes, in setter order. Values are already checked. Returns the renamed list [[id,from,to]] */
function prfCosm(pend){ const names=[], nm=[];
  for(const id in pend){ const p=G.players[id], v=pend[id]; if(!p)continue; if(Object.hasOwn(v,'name')&&v.name!==p.name){ nm.push({id:+id,name:v.name}); names.push([+id,p.name,cosmNameClean(v.name)]); } }
  if(nm.length)cosmRenameMany(nm);
  /* numbers: record each player's old club number first (jno), then write the checked final numbers (swaps included) */
  const nos=Object.keys(pend).filter(id=>G.players[id]&&Object.hasOwn(pend[id],'no'));
  for(const id of nos)jno(G.players[id]);
  for(const id of nos)playerNoWrite(G.players[id],+pend[id].no,true);
  for(const id in pend){ const p=G.players[id], v=pend[id]; if(!p)continue;
    if(Object.hasOwn(v,'bd')){ const b=prfBdParse(v.bd); cosmSetBd(+id,b.m,b.d); }
    if(Object.hasOwn(v,'ht')||Object.hasOwn(v,'wt'))cosmSetBody(+id,prfFinal(pend,p,'ht'),prfFinal(pend,p,'wt'));
    if(Object.hasOwn(v,'area')||Object.hasOwn(v,'school'))cosmSetHome(+id,prfAreaKey(prfFinal(pend,p,'area')),prfFinal(pend,p,'school')); }
  return names; }
/* 적용: all or nothing, one undo step. Returns {err, n, cell, errors, cosm} */
function prfApply(pend,tid){ const c=prfCheck(pend); if(c.err)return c;
  if(c.errors.length)return {...c,err:`고칠 칸 ${c.errors.length}개가 있어 아무것도 적용하지 않았습니다. 빨간 칸을 고쳐 주세요.`};
  const ids=Object.keys(pend).map(Number).filter(id=>G.players[id]), edr=prfHasEdr(pend);
  const tids=[...new Set([tid,...ids.map(id=>G.players[id].team),...ids.map(id=>pend[id].team).filter(v=>v!=null&&v!==EDT_FA).map(Number)])].filter(t=>Number.isInteger(t)&&G.teams[t]);
  const kinds=[...new Set(ids.flatMap(id=>Object.keys(pend[id]).map(prfLabel)))];
  const club=tid===EDT_FA?'자유계약':G.teams[tid]?tnick(tid):'';
  const opt={cosm:!edr,keys:['patchEdits']}; let late=[];
  edrWithUndo(`${PRF_UNDO} ${club} ${ids.length}명`,ids,tids,()=>{ opt.names=prfCosm(pend); if(edr)late=prfEdr(pend); },opt);
  const txt=`${PRF_UNDO}: ${club} ${ids.length}명 (${kinds.join('·')})`; edrLog('cosm',txt);
  return {...c,n:ids.length,cosm:!edr,txt,err:late.length?'일부 변경을 적용하지 못했습니다: '+late.map(e=>e.err).join(' / '):''}; }
/* 되돌리기 of the last table apply only (other editor steps keep their own buttons) */
const prfUndoLabel=pre=>{ const s=edrStack()[0]; return s&&String(s.label).startsWith(pre)?s.label:''; };
function prfUndoLast(pre){ pre=pre||PRF_UNDO; if(!prfUndoLabel(pre))return {err:'되돌릴 적용이 없습니다.'}; return edrUndoLast(); }

/* ---------- 구단 표 ---------- */
const CLB_COLS=[['disp','구단 이름'],['nick','별칭'],['abbr','약칭'],['c1','주색'],['c2','보조색'],['capText','모자 글자']]; /* capText: cafe 12-18 */
const clbLabel=k=>(CLB_COLS.find(c=>c[0]===k)||[])[1]||k;
function clbCell(t,k){ if(!t)return ''; if(k==='disp')return tfull(t); if(k==='nick')return String(t.nick||''); if(k==='abbr')return tnick(t);
  if(k==='c1'||k==='c2')return String(tpal(t)[k==='c1'?0:1]||'').toLowerCase(); if(k==='capText')return t.capText||''; return ''; }
function clbNorm(k,v){ let s=String(v??'').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim(); if((k==='c1'||k==='c2')&&/^#?[0-9a-f]{6}$/i.test(s))s=('#'+s.replace('#','')).toLowerCase(); if(k==='capText'&&capTextClean(s)!=null)s=capTextClean(s); return s; }
function clbErr(t,k,v){ if(!t)return '구단을 찾을 수 없습니다.'; const s=String(v??'').trim(), bad=/[<>&"'`]/.test(s);
  if(k==='disp'){ if([...s].length>14)return '구단 이름은 14자까지입니다.'; return bad?'이름에 쓸 수 없는 기호가 있습니다.':''; }
  if(k==='nick'){ if(!s)return '별칭을 적어 주세요.'; if(s.length>10)return '별칭은 10자까지입니다.'; return bad?'이름에 쓸 수 없는 기호가 있습니다.':''; }
  if(k==='abbr'){ if(s.length>6)return '약칭은 6자까지입니다.'; if(/\s/.test(s))return '약칭에는 띄어쓰기를 쓸 수 없습니다.'; return bad?'이름에 쓸 수 없는 기호가 있습니다.':''; }
  if(k==='c1'||k==='c2')return /^#[0-9a-f]{6}$/i.test(s)?'':'색은 #RRGGBB 형식이어야 합니다.';
  if(k==='capText')return capTextClean(s)==null?CAP_TEXT_ERR:'';
  return '알 수 없는 칸입니다.'; }
function clbSet(pend,tid,k,v){ const t=G.teams[tid]; if(!t||!CLB_COLS.some(c=>c[0]===k))return false; const s=clbNorm(k,v);
  if(s===clbCell(t,k)){ if(pend[tid]){ delete pend[tid][k]; if(!Object.keys(pend[tid]).length)delete pend[tid]; } return false; }
  (pend[tid]??={})[k]=s; return true; }
function clbPaste(pend,view,tid,k,text){ const B=edtParse(text), r0=view.ids.indexOf(tid), c0=view.cols.indexOf(k), out={set:[],skip:0}; if(r0<0||c0<0)return out;
  B.forEach((row,i)=>row.forEach((v,j)=>{ const t=view.ids[r0+i], key=view.cols[c0+j]; if(t==null||key==null||!G.teams[t]){ out.skip++; return; } clbSet(pend,t,key,v); out.set.push({id:t,k:key,v}); }));
  return out; }
/* names as applyTeamNames reads them (the whole league is checked at once: duplicates and swaps) */
function clbNames(pend){ const L=[]; for(const tid in pend){ const t=G.teams[tid], v=pend[tid]; if(!t||!['disp','nick','abbr'].some(k=>Object.hasOwn(v,k)))continue;
    const x={id:+tid,city:t.city,nick:Object.hasOwn(v,'nick')?v.nick:t.nick}; if(Object.hasOwn(v,'disp'))x.disp=v.disp===((t.patchIdentity?.displayCity||t.city)+' '+x.nick)?'':v.disp; if(Object.hasOwn(v,'abbr'))x.abbr=v.abbr; L.push(x); }
  return L; }
function clbDiff(pend){ const out=[]; for(const tid in pend){ const t=G.teams[tid]; if(!t)continue; for(const k in pend[tid])out.push({id:+tid,k,name:tfull(t),label:clbLabel(k),from:clbCell(t,k),to:pend[tid][k],err:clbErr(t,k,pend[tid][k])}); } return out; }
function clbCheck(pend){ const cell={}, errors=[]; if(!edtCount(pend))return {err:'바꾼 칸이 없습니다.',cell,errors};
  for(const d of clbDiff(pend))if(d.err){ cell[d.id+'|'+d.k]=d.err; errors.push(`${d.name} · ${d.label}: ${d.err}`); }
  if(!errors.length){ const L=clbNames(pend); if(L.length){ const e=exlDraft(()=>applyTeamNames(L)); if(e)errors.push(e); } }
  return {cell,errors}; }
function clbApply(pend){ const c=clbCheck(pend); if(c.err)return c; if(c.errors.length)return {...c,err:'아무것도 적용하지 않았습니다. '+c.errors.join(' / ')};
  const tids=Object.keys(pend).map(Number).filter(t=>G.teams[t]); let err='';
  edrWithUndo(`${CLB_UNDO} ${tids.length}개 구단`,[],tids,()=>{ const L=clbNames(pend); if(L.length)err=applyTeamNames(L);
    if(!err)for(const tid of tids){ const v=pend[tid], col={}; for(const k of ['c1','c2'])if(Object.hasOwn(v,k))col[k]=v[k]; if(Object.keys(col).length){ const e=setTeamLogo(tid,col); if(e){ err=e; break; } } if(Object.hasOwn(v,'capText')){ const e=setTeamCap(tid,v.capText); if(e){ err=e; break; } } } },{cosm:true,keys:['tnOld']});
  if(err)return {...c,err}; edrLog('cosm',`${CLB_UNDO}: ${tids.map(t=>tnick(t)).join(', ')}`); return {...c,n:tids.length}; }
