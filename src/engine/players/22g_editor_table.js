/* ===== Editor table (owner 12-12 roster-easy: path 1 "게임 안에서 바로 고치기") =====
 - One club, batters or pitchers, edited like a spreadsheet. Cells hold display text: ratings and potential on the display scale (dv),
   everything else in the bulk-sheet units (22g_editor_excel EXL_BULK).
 - Edits stay pending ({id:{key:text}}, UI.edr.tb.pend) until 적용. 적용 builds an ID-only sheet of the changed cells and runs the bulk
   transaction (exlBulkPreview -> exlBulkApply): same validation, row errors, whole-file reject, edited flag and ladder block. No new write path.
 - Pure helpers (no DOM, no RNG, G untouched until edtApply) so rule tests can check paste mapping, cell checks and undo. */
const EDT_RK={B:['con','pow','eye','spd','def'],P:['stf','ctl','sta']};
function edtCols(g){ g=g==='P'?'P':'B';
  return [['name','이름'],['age','나이'],['no','등번호'],...(g==='B'?[['pos','포지션']]:[]),['hand','투타'],['school','출신 학교'],['edu','학력'],
    ...EDT_RK[g].map(k=>['r.'+k,EDR_RL[k]]),['pot','잠재력'],['sal','연봉'],['yrs','계약 남은 연수']]; }
const edtIsR=k=>k==='pot'||k.startsWith('r.');
/* display value -> internal 20-80 (same as the editor form's edrUnDv) */
function edtUnDv(v){ v=+v; if(!Number.isFinite(v))return NaN; if(dv20())return clamp(v-50+DV_K,20,80); let lo=20,hi=80; if(v<=dvRaw(lo))return lo; if(v>=dvRaw(hi))return hi;
  for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(dvRaw(m)<v)lo=m; else hi=m; } return Math.round((lo+hi)/2*10)/10; }
/* players of the club in table order (OVR high first) */
function edtRows(tid,g){ return exlBulkRoster(tid).filter(p=>p.r&&!!p.isP===(g==='P')).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id); }
function edtCell(p,k){ if(edtIsR(k)){ const v=k==='pot'?p.pot:p.r?.[k.slice(2)]; return v==null?'':String(dv(v)); } return exlText(exlBulkCells(p)[k]); }
/* cells the table shows as read-only (the bulk rules would refuse them) */
function edtLocked(p,k){ if(!p)return true; if(k.startsWith('r.')&&p.r?.[k.slice(2)]==null)return true; if((k==='school'||k==='edu')&&p.foreign)return true;
  if(k==='yrs'&&(p.foreign||!p.faC))return true; if(k==='pos'&&p.isP)return true; return false; }
const EDT_LOCK_WHY={yrs:'다년 계약 선수만 고칠 수 있습니다.',school:'국내 선수만 넣습니다.',edu:'국내 선수만 넣습니다.',pos:'투수의 포지션은 바꿀 수 없습니다.'};
/* '' or the reason a typed cell is not accepted */
function edtErr(p,k,v){ if(!p)return '선수를 찾을 수 없습니다.'; const s=String(v??'').trim(); if(!s)return '빈칸으로 둘 수 없습니다.';
  if(edtLocked(p,k))return EDT_LOCK_WHY[k]||'이 선수에게는 고칠 수 없는 칸입니다.';
  if(edtIsR(k)){ const n=edrNum(s), lo=dv(20), hi=dv(80); if(!Number.isFinite(n)||n<lo||n>hi)return `${lo}~${hi} 사이 숫자로 넣어 주세요.`; return ''; }
  return exlBulkValueErr(p,k,s); }
/* pend: {id:{key:text}}. Setting a cell back to its current value drops the change. Returns true if a change is pending. */
function edtSet(pend,id,k,v){ const p=G.players[id]; if(!p||edtLocked(p,k))return false; const s=String(v??'').trim();
  if(s===edtCell(p,k)){ if(pend[id]){ delete pend[id][k]; if(!Object.keys(pend[id]).length)delete pend[id]; } return false; }
  (pend[id]??={})[k]=s; return true; }
function edtUndo(pend,id,k){ if(!pend[id])return false; const had=Object.hasOwn(pend[id],k); delete pend[id][k]; if(!Object.keys(pend[id]).length)delete pend[id]; return had; }
const edtCount=pend=>Object.values(pend||{}).reduce((n,o)=>n+Object.keys(o).length,0);
/* TSV block copied from Excel/Sheets -> rows of cells (a trailing line break is not a row) */
function edtParse(text){ const t=String(text??'').replace(/\r\n?/g,'\n').replace(/\n$/,''); if(!t)return []; return t.split('\n').map(l=>l.split('\t').map(x=>x.trim())); }
/* Paste a block starting at cell (id,k) of the view {ids, cols}. Cells past the table edge and read-only cells are skipped. Returns {set, skip}. */
function edtPaste(pend,view,id,k,text){ const B=edtParse(text), r0=view.ids.indexOf(id), c0=view.cols.indexOf(k), out={set:[],skip:0}; if(r0<0||c0<0)return out;
  B.forEach((row,i)=>row.forEach((v,j)=>{ const rid=view.ids[r0+i], key=view.cols[c0+j], p=rid!=null&&G.players[rid];
    if(!p||key==null||edtLocked(p,key)){ out.skip++; return; } edtSet(pend,rid,key,v); out.set.push({id:rid,k:key,v}); }));
  return out; }
/* pending changes as a list for the diff panel */
function edtDiff(pend){ const L=new Map(EXL_BULK.map(([k,l])=>[k,l])), out=[];
  for(const id in pend){ const p=G.players[id]; if(!p)continue; for(const k in pend[id])out.push({id:+id,k,name:p.name,label:L.get(k)||k,from:edtCell(p,k),to:pend[id][k],err:edtErr(p,k,pend[id][k])}); }
  return out; }
/* ID-only bulk sheet of the changed cells (ratings back to internal units) */
function edtSheet(pend){ const L=new Map(EXL_BULK.map(([k,l])=>[k,l])), ids=Object.keys(pend||{}).map(Number).filter(id=>Object.keys(pend[id]).length), keys=[];
  for(const id of ids)for(const k in pend[id])if(!keys.includes(k))keys.push(k);
  const val=(k,v)=>edtIsR(k)?String(edtUnDv(v)):v;
  return {ids,keys,sheets:{선수:[['id',...keys.map(k=>L.get(k))],...ids.map(id=>[id,...keys.map(k=>pend[id][k]==null?'':val(k,pend[id][k]))])]}}; }
/* Check without writing: cell checks, then the bulk preview (a draft copy). cell/row: {'id|key': reason}, {id: reason} */
function edtCheck(tid,pend){ const why=edrWhy(); if(why)return {err:why,cell:{},row:{},errors:[]};
  const cell={}, row={}, errors=[];
  for(const d of edtDiff(pend))if(d.err){ cell[d.id+'|'+d.k]=d.err; errors.push(`${d.name} · ${d.label}: ${d.err}`); }
  if(errors.length)return {cell,row,errors,pv:null};
  const {ids,sheets}=edtSheet(pend); if(!ids.length)return {err:'바꾼 칸이 없습니다.',cell,row,errors};
  const pv=exlBulkPreview(sheets,tid); if(pv.err)return {err:pv.err,cell,row,errors};
  const K=new Map(EXL_BULK.map(([k,l])=>[l,k]));
  for(const e of pv.errors){ const m=/^선수 (\d+)행(?: · ([^:]+))?: (.*)$/.exec(e), id=m?ids[+m[1]-2]:null, p=id!=null&&G.players[id];
    if(!p){ errors.push(e); continue; } const own=Object.keys(pend[id]||{});
    const k=m[2]?K.get(m[2]):/번이 .*겹칩니다/.test(m[3])&&own.includes('no')?'no':own.length===1?own[0]:null; /* row-level errors land on the cell when it is clear which one */
    if(k&&pend[id]?.[k]!=null)cell[id+'|'+k]=m[3]; else row[id]=m[3]; errors.push(`${p.name}${m[2]?' · '+m[2]:''}: ${m[3]}`); }
  return {cell,row,errors,pv}; }
/* 적용: all or nothing. Returns {err, n, cell, row, errors} */
function edtApply(tid,pend){ const c=edtCheck(tid,pend); if(c.err)return c;
  if(c.errors.length)return {...c,err:`고칠 칸 ${c.errors.length}개가 있어 아무것도 적용하지 않았습니다. 빨간 칸을 고쳐 주세요.`};
  const r=exlBulkApply(c.pv); if(r.err)return {...c,err:r.err}; return {...c,n:r.n||0}; }
/* Wizard "빈 양식에서 시작": the full player sheet with the club's players as id/name/club rows only (blank = keep). New players go in
   rows with a blank id; 삭제 Y releases. Read through exlPreview (league path), which registers new players. */
function exlClubTemplate(tid){ const why=edrWhy(); if(why)throw Error(why); if(!Number.isInteger(tid)||!G.teams[tid])throw Error('구단을 선택해 주세요.');
  const club=exlTeamName(tid);
  return {'선수':[exlHead(EXL_PLAY),...exlBulkRoster(tid).map(p=>exlRow(EXL_PLAY,{id:p.id,name:p.name,team:club}))],
    '설명':[['열','설명'],...EXL_PLAY.map(([,l,h])=>[l,h]),
      ['새 선수','id를 비우고 이름·구단('+club+')·포지션·생년월일을 넣으면 새 선수로 등록합니다. 빈 능력치·잠재력은 게임이 채웁니다.'],
      ['빼는 선수','지금 선수 행의 삭제 칸에 Y를 넣으면 방출해 자유계약으로 보냅니다.'],['빈칸','기존 값을 유지합니다.']]}; }
