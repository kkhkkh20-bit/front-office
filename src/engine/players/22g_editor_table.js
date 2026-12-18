/* ===== Editor table (owner 12-12 roster-easy: path 1 "게임 안에서 바로 고치기") =====
 - One club, batters or pitchers, edited like a spreadsheet. Cells hold display text: ratings and potential on the display scale (dv),
   everything else in the bulk-sheet units (22g_editor_excel EXL_BULK).
 - Edits stay pending ({id:{key:text}}, UI.edr.tb.pend) until 적용. 적용 builds an ID-only sheet of the changed cells and runs the bulk
   transaction (exlBulkPreview -> exlBulkApply): same validation, row errors, whole-file reject, edited flag and ladder block. No new write path.
 - Pure helpers (no DOM, no RNG, G untouched until edtApply) so rule tests can check paste mapping, cell checks and undo. */
const EDT_RK={B:['con','pow','eye','spd','def','vit'],P:['stf','ctl','sta']};
/* Owner additions 12-12: injury and 소속 columns for every club and free agents; then "almost every player value" in groups (table chips). */
const EDT_X={home:'고향',mlbInterest:'메이저 선호도',twsty:'겸업 특성',rsTenure:'현 구단 1군 시즌',rsCount:'현재 인정',rsState:'경력 기준',pop:'팬 인기',...Object.fromEntries(EDR_POS.map(k=>['px.'+k,POSK[k]+' 경험'])),team:'소속',injNow:'부상',injDays:'부상 남은 일',injClear:'회복',subPos:'서브 포지션',styFix:'고정 특성',recNow:'올해 기록',clrStats:'기록 지우기'};
const EDT_FA='fa';
const EDT_GROUPS=[['basic','기본'],['abil','능력'],['det','세부'],['pers','성격'],['body','몸'],['sty','특성'],['ct','계약'],['rec','기록']];
function edtCols(g,tid,grp){ g=g==='P'?'P':'B'; const fa=tid===EDT_FA, L=k=>[k,edtLabel(k)];
  const G0={basic:['team','age',...(fa?[]:['no']),...(g==='B'?['pos','subPos']:[]),'hand',...(g==='P'?['dl']:[]),'school','home','edu','nat'],abil:[...EDT_RK[g].map(k=>'r.'+k),'pot'],det:rt2EdKeys(g==='P'),
    pers:['mor','mlbInterest',...Object.keys(EDR_PERS).map(k=>'pers.'+k)],body:['injNow','injDays','injClear','inj','fat'],sty:['styFix','sty'],
    ct:[...(fa?[]:['sal','yrs','multi','copt']),'svc',...(fa?[]:['leg','joinYr','icon']),...(fa?[]:['rsy','fEnd']),'mil','milY'],rec:['recNow','clrStats']};
  if(grp==='fran'&&!fa&&G?.rosterSet?.y)return ['name','rsTenure','rsCount','rsState'].map(L);
  const keys=grp&&G0[grp]?G0[grp]:EDT_GROUPS.flatMap(([k])=>G0[k]);
  return [L('name'),...keys.map(L)]; }
const edtIsR=k=>k==='pot'||k==='twpot'||k.startsWith('r.')||k.startsWith('rx.')||k.startsWith('twr.'); /* twr./twpot: a two-way player's other side (cafe 12-15), display scale like r. */ /* rx.<field>: detailed ratings (48r), shown and typed on the display scale */
const edtLabel=k=>k.startsWith('rx.')?rt2Label(k.slice(3)):EDT_X[k]||(EXL_BULK.find(c=>c[0]===k)||[])[1]||k;
/* one line per field: what it changes in the game */
const EDT_HINT={pop:'0~100. 팬 투표·스타 대우·계약 기대치에 영향을 줍니다. 리그·글로벌 명성은 경력으로 계산합니다.',team:'다른 구단이나 자유계약으로 옮깁니다(명단·이동 기록·라인업 정리).',injDays:'다 나을 때까지 남은 날. 0으로 하려면 회복을 켭니다.',injClear:'켜고 적용하면 지금 부상이 바로 낫습니다.',
  styFix:'숨은 타격 성향으로 정해져 바꿀 수 없습니다.',sty:'경기 확률(타구 방향·볼넷·삼진·도루 등)을 바꿉니다. 쉼표로 구분.',recNow:'올해 1군·퓨처스 출장 경기 수.',clrStats:'켜고 적용하면 올해 기록 줄을 지웁니다(통산·과거 시즌은 그대로).',
  name:'이름만 바뀌고 편집 표시는 붙지 않습니다.',age:'성장·노쇠·은퇴 시기에 영향.',pot:'성장할 수 있는 한계.',nat:'외국인 선수 소개 문구에 쓰입니다.'};
const edtHint=k=>k==='home'?'국내 선수의 고향 권역. 고향 팀 선호(FA 계약), 연고 출신 인기, 선수 대화에 반영됩니다.':k==='mlbInterest'?'국내 선수의 메이저 도전 의향. 0~100 또는 자동. 포스팅·해외 FA와 트레이드 제안에 반영됩니다.':k==='rsTenure'&&G?.rosterSet?.y?`${G.rosterSet.y-1}년까지 현 구단 1군 총 시즌입니다. 자동은 연도별 출전 기록을 셉니다. 시작 후 기록과 FA 연수는 유지합니다.`:k.startsWith('rx.')?RT2_HINT[k.slice(3)]||'':k.startsWith('px.')?'0~100. 50 이상이면 그 위치를 맡을 수 있고, 높을수록 수비 손해가 적습니다. 0이면 경험 없음.':EDT_HINT[k]||(k.startsWith('r.')?'경기 시뮬레이션의 해당 능력.':(EXL_BULK.find(c=>c[0]===k)||[])[2]||'');
/* display value -> internal 20-80 (same as the editor form's edrUnDv) */
function edtUnDv(v){ v=+v; if(!Number.isFinite(v))return NaN; if(dv20())return clamp(v-50+DV_K,20,80); let lo=20,hi=80; if(v<=dvRaw(lo))return lo; if(v>=dvRaw(hi))return hi;
  for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(dvRaw(m)<v)lo=m; else hi=m; } return Math.round((lo+hi)/2*10)/10; }
/* players in table order (OVR high first). tid 'fa' = free agents */
function edtRoster(tid){ return tid===EDT_FA?Object.values(G.players).filter(p=>isFree(p)):exlBulkRoster(tid); }
function edtRows(tid,g){ return edtRoster(tid).filter(p=>p.r&&!!p.isP===(g==='P')).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id); }
const edtHurt=p=>p.injOut>0||!!p.pain;
/* secondary positions = fielding positions with experience 50+ (78_positions: 50 = can play there) */
const edtSubPos=p=>p.isP?'':Object.entries(pexpOf(p)).filter(([k,v])=>k!==p.pos&&POS_F.includes(k)&&v>=50).sort((a,b)=>b[1]-a[1]).map(([k])=>POSK[k]).join('·');
function edtCell(p,k){ if(k==='mlbInterest')return p.foreign?'':p.rsMlb!=null?String(p.mlb):'자동'; if(k.startsWith('rx.')){ const v=rt2Applies(p,k.slice(3))?rt2Val(p,k.slice(3)):null; return v==null?'':String(dv(v)); } if(edtIsR(k)){ const v=k==='pot'?p.pot:k==='twpot'?p.tw?.pot:k.startsWith('twr.')?p.tw?.r?.[k.slice(4)]:p.r?.[k.slice(2)]; return v==null?'':String(dv(v)); }
  if(k==='twsty')return edrTwStyText(p);
  if(k==='rsTenure'||k==='rsCount'||k==='rsState'){
    if(!G?.rosterSet?.y||p.team==null||p.foreign||p.prospect||p.fdPool)return '';
    if(k==='rsTenure')return edrFranBase(p);
    const n=franYrs(p,p.team);
    return k==='rsCount'?n+'시즌':n>=FRAN_YRS?FRAN_YRS+'시즌 충족':(FRAN_YRS-n)+'시즌 부족';
  }
  if(k==='team')return p.team==null?EDT_FA:String(p.team); if(k==='inj')return String(edrInjV(p)); if(k==='injDays')return p.injOut>0?String(p.injOut):'';
  if(k==='pop')return String(Math.round(p.pop||0)); if(k.startsWith('px.'))return p.isP?'':String(pexpOf(p)[k.slice(3)]||0);
  if(k==='subPos')return edtSubPos(p); /* 12-13: read-only list; edited per position in the player window (px.*) */
  if(k==='injClear'||k==='clrStats')return ''; if(k==='injNow')return p.injOut>0?injNow(p):edrInjState(p);
  if(k==='styFix')return (edrStyFixed(p)).map(x=>PLAY_STYLE[x].l).join(', ');
  if(k==='recNow'){ const n=(p.hist||[]).filter(h=>h.y===G.year&&h.src!=='import').reduce((a,h)=>a+(h.g||0),0); return n?n+'경기':''; }
  return exlText(exlBulkCells(p)[k]); }
/* cells the table shows as read-only */
function edtLocked(p,k){ if(!p)return true;
  if(k==='mlbInterest')return !!p.foreign;
  if(k==='rsTenure')return !!edrFranWhy(p);
  if(k==='rsCount'||k==='rsState')return true; if(k==='twpot'||k==='twsty')return !p.tw?.r; if(k.startsWith('twr.'))return p.tw?.r?.[k.slice(4)]==null; if(k.startsWith('rx.'))return !rt2Applies(p,k.slice(3)); if(k==='subPos'||k==='injNow'||k==='styFix'||k==='recNow')return true; if(k.startsWith('px.')&&(p.isP||k.slice(3)===p.pos))return true;
  if(k==='clrStats')return !(p.hist||[]).some(h=>h.y===G.year&&h.src!=='import'); if((k==='mil'||k==='milY'||k==='svc')&&p.foreign)return true;
  if((k==='rsy'||k==='fEnd')&&(!p.foreign||p.team==null))return true; if((k==='multi'||k==='copt'||k==='leg'||k==='icon'||k==='joinYr')&&(p.foreign||p.team==null))return true; if(k==='nat'&&!p.foreign)return true; if(k.startsWith('r.')&&p.r?.[k.slice(2)]==null)return true; if((k==='school'||k==='edu')&&p.foreign)return true; if(k==='home'&&(p.foreign||p.prospect))return true;
  if((k==='injDays'&&!(p.injOut>0))||(k==='injClear'&&!edtHurt(p)))return true; if(p.team==null&&['no','sal','yrs'].includes(k))return true;
  if(k==='yrs'&&(p.foreign||!p.faC))return true; if(k==='pos'&&p.isP)return true; if(k==='team'&&(p.foreign||p.prospect||p.fdPool))return true; return false; }
const EDT_LOCK_WHY={yrs:'다년 계약 선수만 고칠 수 있습니다.',school:'국내 선수만 넣습니다.',home:'국내 선수만 넣습니다(드래프트 후보 제외).',edu:'국내 선수만 넣습니다.',pos:'투수의 포지션은 바꿀 수 없습니다.',
  injDays:'지금 다친 선수만 고칠 수 있습니다.',clrStats:'올해 기록이 없습니다.',mil:'외국인 선수는 병역이 없습니다.',milY:'외국인 선수는 병역이 없습니다.',svc:'외국인 선수는 FA 연수가 없습니다.',
  rsy:'구단에 있는 외국인 선수만 고칠 수 있습니다.',fEnd:'구단에 있는 외국인 선수만 고칠 수 있습니다.',multi:'국내 소속 선수만 고칠 수 있습니다.',leg:'구단 소속 국내 선수만 정할 수 있습니다.',copt:'국내 소속 선수만 고칠 수 있습니다.',nat:'국적은 외국인 선수만 고칩니다.',injClear:'지금 다친 선수만 회복할 수 있습니다.',team:'외국인·드래프트 대상 선수는 표에서 옮길 수 없습니다.'};
/* cells that a pasted block does not fill (choices, not text) */
const EDT_NOPASTE=new Set(['rsCount','rsState','subPos','team','injClear','injNow','clrStats','styFix','recNow']);
/* '' or the reason a typed cell is not accepted */
function edtErr(p,k,v){ if(!p)return '선수를 찾을 수 없습니다.'; const s=String(v??'').trim(); if(!s)return '빈칸으로 둘 수 없습니다.';
  if(k==='rsTenure')return edrFranError(p,s);
  if(edtLocked(p,k))return EDT_LOCK_WHY[k]||'이 선수에게는 고칠 수 없는 칸입니다.';
  if(edtIsR(k)){ const n=edrNum(s), lo=dv(20), hi=dv(80); if(!Number.isFinite(n)||n<lo||n>hi)return `${lo}~${hi} 사이 숫자로 넣어 주세요.`; return ''; }
  if(k==='clrStats')return s==='1'?'':'기록 지우기는 켜기만 할 수 있습니다.'; if(k==='twsty')return edrTwStyParse(p,s).err;
  if((k==='multi'||k==='leg')&&!/^[YN]$/i.test(s))return 'Y 또는 N으로 넣어 주세요.';
  if(k==='dl'&&!DELIVERY_KEY[s])return '오버핸드·스리쿼터·사이드암·언더핸드 중 하나입니다.';
  if(['inj','fat','mor','mlbInterest','sty','copt','svc','rsy','mil','milY','pop'].includes(k)||k.startsWith('pers.')||k.startsWith('px.'))return edrFieldErr(p,k,s);
  if(k==='injDays'){ const n=edrNum(s); return Number.isInteger(n)&&n>=1&&n<=EDR_INJ_DAYS?'':`1~${EDR_INJ_DAYS}일 정수로 넣어 주세요. 다 나으려면 회복을 고르세요.`; }
  if(k==='injClear')return s==='1'?'':'회복은 켜기만 할 수 있습니다.';
  if(k==='team'){ const to=s===EDT_FA?null:/^\d+$/.test(s)&&G.teams[+s]?+s:undefined; if(to===undefined)return '옮길 구단을 다시 골라 주세요.'; return edrMoveWhy(p,to); }
  if(p.team==null&&k==='name')return typeof cosmNameErr==='function'?cosmNameErr(s):'';
  return exlBulkValueErr(p,k,s); }
/* pend: {id:{key:text}}. Setting a cell back to its current value drops the change. Returns true if a change is pending. */
function edtSet(pend,id,k,v){ const p=G.players[id]; if(!p||edtLocked(p,k))return false; const s=String(v??'').trim();
  if(s===edtCell(p,k)){ if(pend[id]){ delete pend[id][k]; if(!Object.keys(pend[id]).length)delete pend[id]; } return false; }
  (pend[id]??={})[k]=s; return true; }
function edtUndo(pend,id,k){ if(!pend[id])return false; const had=Object.hasOwn(pend[id],k); delete pend[id][k]; if(!Object.keys(pend[id]).length)delete pend[id]; return had; }
const edtCount=pend=>Object.values(pend||{}).reduce((n,o)=>n+Object.keys(o).length,0);
/* TSV block copied from Excel/Sheets -> rows of cells (a trailing line break is not a row) */
function edtParse(text){ const t=String(text??'').replace(/\r\n?/g,'\n').replace(/\n$/,''); if(!t)return []; return t.split('\n').map(l=>l.split('\t').map(x=>x.trim())); }
/* Paste a block starting at cell (id,k) of the view {ids, cols}. Cells past the table edge, read-only and choice cells are skipped. Returns {set, skip}. */
function edtPaste(pend,view,id,k,text){ const B=edtParse(text), r0=view.ids.indexOf(id), c0=view.cols.indexOf(k), out={set:[],skip:0}; if(r0<0||c0<0)return out;
  B.forEach((row,i)=>row.forEach((v,j)=>{ const rid=view.ids[r0+i], key=view.cols[c0+j], p=rid!=null&&G.players[rid];
    if(!p||key==null||EDT_NOPASTE.has(key)||edtLocked(p,key)){ out.skip++; return; } edtSet(pend,rid,key,v); out.set.push({id:rid,k:key,v}); }));
  return out; }
const edtShow=(k,v)=>k==='team'?(v===EDT_FA?'자유계약':G.teams[+v]?tfull(+v):v):k==='injClear'?(v==='1'?'회복':'-'):k==='clrStats'?(v==='1'?'지움':'-'):v;
/* pending changes as a list for the diff panel */
function edtDiff(pend){ const out=[];
  for(const id in pend){ const p=G.players[id]; if(!p)continue; for(const k in pend[id])out.push({id:+id,k,name:p.name,label:edtLabel(k),from:edtShow(k,edtCell(p,k)),to:edtShow(k,pend[id][k]),err:edtErr(p,k,pend[id][k])}); }
  return out; }
/* which keys go through the bulk sheet: club players only; free agents and the injury/소속 keys use edrPlayer / edrMove */
const edtBulkKey=(p,k)=>p.team!=null&&k!=='team'&&EXL_BULK.some(c=>c[0]===k);
/* ID-only bulk sheet of the changed bulk cells (ratings back to internal units) */
function edtSheet(pend){ const L=new Map(EXL_BULK.map(([k,l])=>[k,l])), keys=[], ids=[];
  for(const id in pend){ const p=G.players[id]; if(!p)continue; const ks=Object.keys(pend[id]).filter(k=>edtBulkKey(p,k)); if(!ks.length)continue; ids.push(+id); for(const k of ks)if(!keys.includes(k))keys.push(k); }
  const val=(k,v)=>edtIsR(k)?String(edtUnDv(v)):v;
  return {ids,keys,sheets:{선수:[['id',...keys.map(k=>L.get(k))],...ids.map(id=>[id,...keys.map(k=>pend[id][k]==null?'':val(k,pend[id][k]))])]}}; }
/* direct edits: edrPlayer fields per player (+ edrMove last). Returns [{id,k,err}] of the first failure per player */
function edtDirect(pend){ const errs=[], moves=[];
  for(const id in pend){ const p=G.players[id]; if(!p)continue; const P={}; let first=null;
    for(const [k,v] of Object.entries(pend[id])){ if(k==='team'){ moves.push([+id,v]); continue; } if(edtBulkKey(p,k))continue; first??=k;
      if(k==='hand'){ const h=/^([우좌])투([우좌양])타$/.exec(v); if(h){ P.th=h[1]; P.bt=h[2]; } }
      else if(k.startsWith('rx.'))(P.rx??={})[k.slice(3)]=edtUnDv(v);
      else if(k.startsWith('twr.'))(P.twr??={})[k.slice(4)]=edtUnDv(v); else if(k==='twpot')P.twpot=edtUnDv(v);
      else if(edtIsR(k)){ if(k==='pot')P.pot=edtUnDv(v); else (P.r??={})[k.slice(2)]=edtUnDv(v); }
      else if(k.startsWith('px.'))(P.px??={})[k.slice(3)]=v;
      else if(k.startsWith('pers.'))(P.pers??={})[k.slice(5)]=v; else if(k==='multi')P.multi=/^y$/i.test(v);
      else if(k==='injClear')P.injClear=true; else if(k==='clrStats')P.clrStats=true; else if(k==='pos'){ const x=EDR_POS.find(z=>z===v.toUpperCase()||POSK[z]===v); P.pos=x||v; } else P[k]=v; }
    if(first){ const r=edrPlayer(+id,P); if(r.err)errs.push({id:+id,k:Object.keys(P).length===1?first:null,err:r.err}); } }
  for(const [id,v] of moves){ const r=edrMove(id,v===EDT_FA?null:+v); if(r.err)errs.push({id,k:'team',err:r.err}); }
  return errs; }
/* Check without writing: cell checks, the bulk preview (a draft copy), then the direct edits on a draft copy. cell/row: {'id|key': reason}, {id: reason} */
function edtCheck(tid,pend){ const why=edrWhy(); if(why)return {err:why,cell:{},row:{},errors:[]};
  const cell={}, row={}, errors=[];
  for(const d of edtDiff(pend))if(d.err){ cell[d.id+'|'+d.k]=d.err; errors.push(`${d.name} · ${d.label}: ${d.err}`); }
  if(errors.length)return {cell,row,errors,pv:null};
  for(const id in pend){
    const r=pend[id]; if(r.rsTenure==null)continue;
    if(r.team!=null)return {err:'소속 구단과 현 구단 1군 시즌은 한 번에 바꿀 수 없습니다. 구단을 먼저 확인하세요.',cell,row,errors};
    if(r.age!=null&&r.rsTenure!=='자동'&&+r.rsTenure>edrFranMax({...G.players[id],age:+r.age}))return {err:'로스터 시작 시점의 나이를 넘어서는 경력입니다.',cell,row,errors};
  }
  if(!edtCount(pend))return {err:'바꾼 칸이 없습니다.',cell,row,errors};
  const {ids,sheets}=edtSheet(pend); let pv=null;
  if(ids.length){ const club=G.players[ids[0]].team; if(ids.some(id=>G.players[id].team!==club))return {err:'한 번에 한 구단의 선수만 적용할 수 있습니다.',cell,row,errors};
    pv=exlBulkPreview(sheets,club); if(pv.err)return {err:pv.err,cell,row,errors};
    const K=new Map(EXL_BULK.map(([k,l])=>[l,k]));
    for(const e of pv.errors){ const m=/^선수 (\d+)행(?: · ([^:]+))?: (.*)$/.exec(e), id=m?ids[+m[1]-2]:null, p=id!=null&&G.players[id];
      if(!p){ errors.push(e); continue; } const own=Object.keys(pend[id]||{}).filter(k=>edtBulkKey(p,k));
      const k=m[2]?K.get(m[2]):/번이 .*겹칩니다/.test(m[3])&&own.includes('no')?'no':own.length===1?own[0]:null; /* row-level errors land on the cell when it is clear which one */
      if(k&&pend[id]?.[k]!=null)cell[id+'|'+k]=m[3]; else row[id]=m[3]; errors.push(`${p.name}${m[2]?' · '+m[2]:''}: ${m[3]}`); } }
  if(!errors.length)for(const e of exlDraft(()=>edtDirect(pend))){ const p=G.players[e.id]; if(e.k)cell[e.id+'|'+e.k]=e.err; else row[e.id]=e.err; errors.push(`${p?p.name:e.id}${e.k?' · '+edtLabel(e.k):''}: ${e.err}`); }
  return {cell,row,errors,pv}; }
/* 적용: all or nothing (every check runs on draft copies first). Returns {err, n, cell, row, errors} */
function edtApply(tid,pend){ const c=edtCheck(tid,pend); if(c.err)return c;
  if(c.errors.length)return {...c,err:`고칠 칸 ${c.errors.length}개가 있어 아무것도 적용하지 않았습니다. 빨간 칸을 고쳐 주세요.`};
  if(c.pv){ const r=exlBulkApply(c.pv); if(r.err)return {...c,err:r.err}; }
  const late=edtDirect(pend); /* passed on the draft; a failure here would only come from a rule that reads state the bulk edit changed */
  const n=Object.keys(pend).filter(id=>G.players[id]).length;
  return {...c,n,err:late.length?'일부 변경을 적용하지 못했습니다: '+late.map(e=>e.err).join(' / '):''}; }
/* ===== Bulk edits (owner 12-13): filters, multi-select ops and copy write into the same pending set, so the diff panel is the
   before -> after preview, 적용 runs the same all-or-nothing transaction and edrWithUndo (A.edtApply) undoes the last apply. No RNG. */
const EDT_FPOS={B:EDR_POS,P:['SP','RP']};
const edtNum=v=>{ const s=String(v??'').trim(); if(s==='')return null; const n=+s; return Number.isFinite(n)?n:null; };
/* F {pos, age0, age1, ovr0, ovr1, fr:'f'|'d'|''}: OVR on the display scale */
function edtFilter(L,F){ if(!F)return L; const a0=edtNum(F.age0), a1=edtNum(F.age1), o0=edtNum(F.ovr0), o1=edtNum(F.ovr1);
  return L.filter(p=>{ if(F.pos){ if(p.isP){ if((F.pos==='SP')!==(p.role==='SP'))return false; } else if(p.pos!==F.pos)return false; }
    const age=+p.age, o=dv(ovr(p)); if(a0!=null&&age<a0)return false; if(a1!=null&&age>a1)return false; if(o0!=null&&o<o0)return false; if(o1!=null&&o>o1)return false;
    if(F.fr==='f'&&!p.foreign)return false; if(F.fr==='d'&&p.foreign)return false; return true; }); }
/* numeric fields: add/subtract and percent apply to these */
const edtIsNum=k=>edtIsR(k)||k.startsWith('pers.')||k.startsWith('px.')||['age','no','sal','yrs','mor','fat','inj','injDays','copt','svc','rsy','fEnd','milY','pop'].includes(k);
const EDT_BULK_SKIP=new Set(['mlbInterest','rsTenure','rsCount','rsState','subPos','name','injNow','styFix','recNow']);
const edtStyKeysOf=v=>{ const t=String(v??'').trim(); if(!t||t==='없음')return []; return t.split(/[,·\/;]/).map(x=>x.trim()).map(x=>Object.keys(PLAY_STYLE).find(k=>k===x||PLAY_STYLE[k].l===x)).filter(Boolean); };
const edtStyText=L=>L.length?L.map(k=>PLAY_STYLE[k].l).join(', '):'없음';
/* op {k, mode:'set'|'add'|'pct'|'styAdd'|'styDel', v}. Returns {n, skip:[{name,why}]}; the cells still pass edtErr/edtCheck before 적용. */
/* cafe 12-15 (일괄 상향하면 야수가 한 값으로 뭉친다): add/pct on a rating column moved every selected player by the same step, so the best ones
   stopped together at the ceiling. op.age ('나이별 차등', on by default in the screen) scales each player's step by age stage and room to
   potential (edrAgeWs, mean step = the typed step) and shrinks it near the edge of the scale. Pure (rngHash, no RNG draw). Without op.age the
   old uniform step is unchanged. */
function edtBulk(pend,ids,op){ const out={n:0,skip:[]}, k=op&&op.k, mode=op&&op.mode; if(!k||EDT_BULK_SKIP.has(k))return out;
  const ageW=op.age&&(mode==='add'||mode==='pct')&&edtIsR(k)?edrAgeWs(ids.map(id=>G.players[id]).filter(Boolean),edtNum(op.v)||0,k):null;
  for(const id of ids){ const p=G.players[id]; if(!p)continue; const no=why=>out.skip.push({name:p.name,why});
    if(edtLocked(p,k)){ no(EDT_LOCK_WHY[k]||'고칠 수 없는 칸입니다.'); continue; }
    const cur=pend[id]&&Object.hasOwn(pend[id],k)?pend[id][k]:edtCell(p,k); let v;
    if(mode==='set')v=String(op.v??'').trim();
    else if(mode==='add'||mode==='pct'){ if(!edtIsNum(k)){ no('숫자 칸이 아닙니다.'); continue; } const n=edtNum(cur), d=edtNum(op.v); if(n==null||d==null){ no('숫자가 아닙니다.'); continue; }
      let x=mode==='add'?n+d:n*(1+d/100); if(ageW)x=n+edrAgeStep(n,(x-n)*(ageW.get(p.id)??1),dv(20),dv(80)); x=edtIsR(k)?Math.round(x*10)/10:Math.round(x);
      if(edtIsR(k))x=clamp(x,dv(20),dv(80)); else if(k==='age')x=clamp(x,16,45); else if(['mor','fat','pop'].includes(k)||k.startsWith('px.'))x=clamp(x,0,100); else if(k.startsWith('pers.')){ const R=EDR_PERS[k.slice(5)]; if(R)x=clamp(x,R[2],R[3]); } else x=Math.max(0,x);
      v=String(x); }
    else if(mode==='styAdd'||mode==='styDel'){ if(k!=='sty'){ no('특성 칸이 아닙니다.'); continue; } const t=edtStyKeysOf(op.v)[0]; if(!t){ no('특성을 골라 주세요.'); continue; }
      if(!!PS_PIT[t]!==!!p.isP){ no(PS_PIT[t]?'투수 특성입니다.':'타자 특성입니다.'); continue; }
      const fixed=edrStyFixed(p), L=edtStyKeysOf(cur).filter(x=>!fixed.includes(x));
      if(mode==='styDel'){ if(!L.includes(t))continue; v=edtStyText(L.filter(x=>x!==t)); }
      else { if(L.includes(t)||fixed.includes(t))continue; if(L.length+fixed.length>=PLAY_STYLE_MAX){ no(`특성이 ${PLAY_STYLE_MAX}개라 더 넣을 수 없습니다.`); continue; } v=edtStyText([...L,t]); } }
    else return out;
    if(edtSet(pend,id,k,v))out.n++; }
  return out; }
/* copy one player's values (groups abil / sty / pers) onto the targets; fixed traits stay each player's own */
const EDT_COPY={abil:'능력',sty:'특성',pers:'성격'};
function edtCopy(pend,srcId,ids,grp){ const src=G.players[srcId], out={n:0,skip:[]}; if(!src||!EDT_COPY[grp])return out;
  const keys=edtCols(src.isP?'P':'B',src.team==null?EDT_FA:src.team,grp).map(c=>c[0]).filter(k=>!EDT_BULK_SKIP.has(k));
  for(const id of ids){ const p=G.players[id]; if(!p||id===srcId)continue; if(!!p.isP!==!!src.isP){ out.skip.push({name:p.name,why:src.isP?'투수 값은 투수에게만 복사합니다.':'타자 값은 타자에게만 복사합니다.'}); continue; }
    let n=0; for(const k of keys){ if(edtLocked(p,k)||edtLocked(src,k))continue; let v=edtCell(src,k);
      if(k==='sty'){ const fx=edrStyFixed(p); v=edtStyText(edtStyKeysOf(v).filter(x=>!fx.includes(x)&&!playStyleClash(fx,x)).slice(0,Math.max(0,PLAY_STYLE_MAX-fx.length))); }
      if(edtSet(pend,id,k,v))n++; }
    if(n)out.n++; }
  return out; }
/* Wizard "빈 양식에서 시작": the full player sheet with the club's players as id/name/club rows only (blank = keep). New players go in
   rows with a blank id; 삭제 Y releases. Read through exlPreview (league path), which registers new players. */
function exlClubTemplate(tid){ const why=edrWhy(); if(why)throw Error(why); if(!Number.isInteger(tid)||!G.teams[tid])throw Error('구단을 선택해 주세요.');
  const club=exlTeamName(tid);
  return {'선수':[exlHead(EXL_PLAY),...exlBulkRoster(tid).map(p=>exlRow(EXL_PLAY,{id:p.id,name:p.name,team:club}))],
    '설명':[['열','설명'],...EXL_PLAY.map(([,l,h])=>[l,h]),
      ['새 선수','id를 비우고 이름·구단('+club+')·포지션·생년월일을 넣으면 새 선수로 등록합니다. 빈 능력치·잠재력은 게임이 채웁니다.'],
      ['빼는 선수','지금 선수 행의 삭제 칸에 Y를 넣으면 방출해 자유계약으로 보냅니다.'],['빈칸','기존 값을 유지합니다.']]}; }
