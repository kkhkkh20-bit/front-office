/* ===== Editor home, table and roster wizard (owner 12-12 roster-easy) =====
 - Home (UI.edr.v 'home'): three paths as big cards: 'tbl' in-game table, Excel ('bulk' one club / 'excel' whole league, one flow with a
   scope select), 'patch' file from someone else. Advanced screens (능력 표 'grid', 구단 'team', 스태프, 리그·구단 'identity', 편집 기록 'log',
   player form 'p') live under 더 보기 ('more').
 - Table ('tbl'): engine 22g_editor_table holds the rules; this file only draws cells and routes keys. Pending edits live in UI.edr.tb.pend
   and are written only by 적용 (edtApply: bulk transaction, edited flag, ladder block). Typing never re-renders the sheet: the cell's own
   classes and the change panel (#edt-diff, outside the table) update in place, and nothing runs while an IME is composing.
 - Wizard ('wiz'): 구단 -> 시작점 -> 고치기 -> 미리보기 -> 적용, one guidance line per step. Starting empty uses the club template and the
   league import (exlPreview, new players / 삭제 Y), but any row error blocks the apply (whole-file reject, like the club sheet).
 - Shortcuts: edrPen(p) on the player sheet and roster table opens 'tbl:<id>' scrolled to that row. */
const EDR_MORE=[['db','번호 목록·점검','인물·구단·구장·도시·국적 번호를 한 파일로 내려받고, 겹치거나 끊긴 곳을 찾습니다. 모든 난이도.'],['grid','선수 능력 표','구단 선수의 능력치·잠재력을 한 표에서 고칩니다.'],['prof','선수 정보 표','이름·등번호·생일·키·몸무게·고향·학교를 구단 단위로 고칩니다. 모든 난이도.'],['team','구단 재정','자금·예산·구단주 신뢰·티켓 가격과 구단 이름·색을 고칩니다.'],
  ['staff','스태프','감독·코치·스카우트를 고칩니다.'],['identity','리그·구단 이름','리그 이름과 구단 이름·약칭·로고를 바꿉니다.'],['clubs','구단 표','모든 구단 이름·약칭·색을 한 표에서 고칩니다. 모든 난이도.'],['sch','학교 이름·로고','고교·대학 이름과 로고를 바꿉니다. 화면에 보이는 이름·로고만 바뀝니다.'],['ovl','해외 구단 이름·로고','해외 리그 구단의 이름·약칭·구장명과 로고를 바꿉니다. 화면에 보이는 이름과 로고만 바뀝니다.'],['log','편집 기록','지금까지 바꾼 내용과 편집 표시 상태를 봅니다.']];
const EDR_GROUP=v=>v==='home'||v==='wiz'?'home':v==='tbl'?'tbl':v==='trade'?'trade':v==='excel'||v==='bulk'||v==='photo'||v==='rs'?'xl':v==='patch'?'patch':'more';
function edrNav(S){ const g=EDR_GROUP(S.v);
  const top=[['home','처음'],['tbl','게임 안에서 고치기'],['xl','엑셀로 고치기'],['patch','파일 받기'],['trade','트레이드'],['more','더 보기']]; /* trade: editor forced trade (72x, owner 12-16) */
  /* 12-13: 엑셀로 고치기 holds the data files and the bulk photos (72j) */
  const sub=g==='xl'?`<div class="chips edr-more-row" role="group" aria-label="엑셀로 고치기">${[['xl','선수 정보 파일',S.v==='bulk'||S.v==='excel'],['photo','사진 여러 장',S.v==='photo'],...(G.rosterSet?[['rs','새 게임용 로스터',S.v==='rs']]:[])].map(([v,l,on])=>`<button data-a="edrOpen" data-v="${v}" class="${on?'on':''}"${on?' aria-current="true"':''}>${l}</button>`).join('')}</div>`:g==='more'?`<div class="chips edr-more-row" role="group" aria-label="더 보기">${EDR_MORE.map(([v,l])=>`<button data-a="edrOpen" data-v="${v}" class="${S.v===v?'on':''}">${l}</button>`).join('')}${S.v==='p'?'<button class="on">선수</button>':''}</div>`:'';
  return `<nav class="subtabs edr-nav" aria-label="에디터">${top.map(([v,l])=>`<button data-a="edrOpen" data-v="${v}" class="${g===v?'on':''}"${g===v?' aria-current="page"':''}>${l}</button>`).join('')}</nav>${sub}`; }
function edrHomeView(){
  const card=(v,n,t,d,b)=>`<button class="card edr-path" data-a="edrOpen" data-v="${v}"><span class="edr-pn">${n}</span><b>${t}</b><span class="edr-pd">${d}</span><span class="btn edr-pb">${b}</span></button>`;
  const T=edtSt(UI.edr);
  return `<div class="edr-home">${G.rosterSet?rsRestartView(UI.edr):''}<div class="row edr-home-club">${edtClubSel('homeT',T.tid,'고칠 구단')}<span class="edt-g">표·엑셀이 이 구단으로 열립니다. 자유계약 선수도 고를 수 있습니다.</span></div><div class="edr-paths">${card('tbl','1','게임 안에서 바로 고치기','구단을 고르고 이름·나이·등번호·포지션·학교·능력치·연봉을 표에서 바로 고칩니다. 엑셀에서 복사한 칸을 붙여 넣을 수 있습니다.','표 열기')}
    ${card('xl','2','엑셀로 한꺼번에 고치기','고른 구단의 선수단이 채워진 엑셀 파일을 받아 고친 뒤 올리면, 바뀌는 내용을 미리 보고 적용합니다.','엑셀 열기')}
    ${card('patch','3','다른 사람이 만든 파일 받기','카페 등에서 받은 패치 파일(.fopatch)을 불러와 선수·구단·스태프를 한 번에 바꿉니다.','파일 열기')}</div>
    <div class="card edr-wz-cta"><div><b>처음이라면: 우리 팀 선수단 만들기</b><div class="edt-g">구단 고르기부터 적용까지 다섯 단계로 안내합니다.</div></div><button class="btn primary" data-a="edrOpen" data-v="wiz">시작하기</button></div>
    ${typeof edrRevealBox==='function'?edrRevealBox():''}${edrStatus()}</div>`; }
function edrMoreView(S){ return `<div class="edr-more">${EDR_MORE.map(([v,l,d])=>`<button class="card edr-mi" data-a="edrOpen" data-v="${v}"><b>${l}</b><span class="edt-g">${d}</span></button>`).join('')}</div>${edrStatus()}`; }
/* Excel hub: one scope select over the club sheet ('bulk') and the whole-league workbook ('excel') */
function edrXlHead(S){ const cur=S.v==='excel'?'all':String(exlBulkTeamOf(S));
  return `<div class="edr-xlh"><ol class="edr-steps-s"><li>범위 고르기</li><li>파일 받기</li><li>엑셀에서 고치기</li><li>올려서 미리보기</li><li>적용</li></ol>
    <label class="edr-xls">고칠 범위 <select data-edr="xls" aria-label="고칠 범위">${G.teams.map(t=>`<option value="${t.id}"${String(t.id)===cur?' selected':''}>${esc(tfull(t))} 선수단</option>`).join('')}<option value="all"${cur==='all'?' selected':''}>리그 전체(새 선수·기록·구단·스태프 포함)</option></select></label>
    <div class="edt-g">${S.v==='excel'?'리그 전체 파일은 id를 비운 행으로 새 선수를 등록하고, 삭제 열에 Y를 넣으면 방출합니다.':'받은 파일에서 id는 그대로 두고 값만 고치세요. 빈칸은 원래 값을 유지합니다. 한 칸이라도 틀리면 파일 전체를 적용하지 않고 몇 행이 틀렸는지 알려 줍니다.'}</div></div>`; }

/* ---------- table ---------- */
function edtSt(S){ const T=S.tb??={tid:S.tid??G.user,g:'B',grp:'basic',pend:{},cell:{},row:{}}; T.grp??='basic'; if(T.tid!==EDT_FA&&!G.teams[T.tid])T.tid=G.user; return T; }
/* club picker shared by home and table (owner addition 12-12): user's club first by default, 자유계약 last */
const edtClubSel=(attr,cur,label)=>`<label class="edt-club">${label} <select data-edr="${attr}" aria-label="${label}">${G.teams.map(t=>`<option value="${t.id}"${String(t.id)===String(cur)?' selected':''}>${esc(tfull(t))}${t.id===G.user?' (우리 구단)':''}</option>`).join('')}<option value="${EDT_FA}"${cur===EDT_FA?' selected':''}>자유계약 선수</option></select></label>`;
const EDT_NUMK=['age','no','sal','yrs','mor','fat','inj','injDays','copt','svc','rsy','fEnd','milY','joinYr'];
const edtNarrow=()=>typeof matchMedia==='function'&&matchMedia('(max-width:560px)').matches;
const EDT_LISTS={multi:['Y','N'],icon:['Y','N','자동'],mil:RS_MIL,hand:['우투우타','좌투좌타','우투좌타','좌투우타','우투양타','좌투양타'],edu:['고졸','대졸'],pos:EDR_POS,dl:Object.values(DELIVERY_LABEL)};
const edtActiveGroups=tid=>G?.rosterSet?.y&&tid!==EDT_FA?[...EDT_GROUPS,['fran','구단 경력']]:EDT_GROUPS;
function edtInput(T,p,k,label){ const lock=edtLocked(p,k), id=p.id, key=id+'|'+k, has=T.pend[id]&&Object.hasOwn(T.pend[id],k), v=has?T.pend[id][k]:edtCell(p,k);
  if(k==='rsTenure'&&lock){
    const why=edrFranWhy(p);
    return `<span class="edt-ro" title="${esc(why)}">${v?esc(v==='자동'?'자동 '+edrFranObserved(p)+'시즌':v+'시즌'):'—'}</span>`;
  }
  if(lock)return `<span class="edt-ro${k==='injNow'&&edtHurt(p)?' bad':''}"${k==='injNow'?'':` title="${esc(EDT_LOCK_WHY[k]||'고칠 수 없는 칸')}"`}>${esc(edtCell(p,k)||'-')}</span>`;
  const err=T.cell[key]||(has?edtErr(p,k,v):'');
  if(k==='clrStats')return `<label class="edt-ck${has?' chg':''}${err?' bad':''}"><input type="checkbox" data-tc="${key}"${has?' checked':''} aria-label="${esc(p.name)} 올해 기록 지우기">지우기</label>`;
  if(k==='injClear')return `<label class="edt-ck${has?' chg':''}${err?' bad':''}"><input type="checkbox" data-tc="${key}"${has?' checked':''} aria-label="${esc(p.name)} 부상 회복"${err?` title="${esc(err)}"`:''}>회복</label>`;
  if(k==='rsTenure'){
    const choices=[['자동','자동 · '+edrFranObserved(p)+'시즌'],...Array.from({length:edrFranMax(p)+1},(_,i)=>[String(i),i+'시즌'])];
    if(!choices.some(([n])=>n===v))choices.push([v,v]);
    return `<select class="edt-c edt-sel edt-tenure${has?' chg':''}${err?' bad':''}" data-tc="${key}" aria-label="${esc(p.name+' '+label)}" title="${esc(err||edtHint(k))}"${err?' aria-invalid="true"':''}>${choices.map(([n,s])=>`<option value="${esc(n)}"${v===n?' selected':''}>${esc(s)}</option>`).join('')}</select>`;
  }
  if(k==='dl')return `<select class="edt-c edt-sel edt-dl${has?' chg':''}${err?' bad':''}" data-tc="${key}" aria-label="${esc(p.name+' '+label)}"${err?` aria-invalid="true" title="${esc(err)}"`:''}>${Object.values(DELIVERY_LABEL).map(n=>`<option value="${n}"${v===n?' selected':''}>${n}</option>`).join('')}</select>`; /* cafe 12-17: pitcher delivery as a dropdown */
  if(k==='home')return `<select class="edt-c edt-sel${has?' chg':''}${err?' bad':''}" data-tc="${key}" aria-label="${esc(p.name+' '+label)}"${err?` aria-invalid="true" title="${esc(err)}"`:''}>${(AREA_K.includes(v)?AREA_K:[v,...AREA_K]).map(n=>`<option value="${esc(n)}"${v===n?' selected':''}>${esc(n)}</option>`).join('')}</select>`; /* cafe 12-18: hometown 권역 as a dropdown */
  if(k==='team')return `<select class="edt-c edt-sel${has?' chg':''}${err?' bad':''}" data-tc="${key}" aria-label="${esc(p.name)} 소속"${err?` aria-invalid="true" title="${esc(err)}"`:''}>${G.teams.map(t=>`<option value="${t.id}"${String(t.id)===v?' selected':''}>${esc(tnick(t))}</option>`).join('')}<option value="${EDT_FA}"${v===EDT_FA?' selected':''}>자유계약</option></select>`;
  const cls='edt-c'+(has?' chg':'')+(err?' bad':'')+(edtIsR(k)||EDT_NUMK.includes(k)||k.startsWith('pers.')?' num':'')+(k==='sty'?' wide':'');
  return `<input class="${cls}" data-tc="${key}" value="${esc(v)}"${EDT_LISTS[k]?` list="edt-l-${k}"`:''}${EDT_NUMK.includes(k)||k.startsWith('pers.')||edtIsR(k)?' inputmode="decimal"':''} aria-label="${esc(p.name+' '+label)}"${err?` aria-invalid="true" title="${esc(err)}"`:''} autocomplete="off" spellcheck="false">`; }
function edtDiffHtml(S,T){ const D=edtDiff(T.pend), n=D.length;
  const rows=D.map(d=>{ const e=T.cell[d.id+'|'+d.k]||d.err; return `<li class="${e?'bad':''}"><span><b>${esc(d.name)}</b> ${esc(d.label)} ${esc(d.from||'빈칸')} → ${esc(d.to||'빈칸')}${e?` <em>${esc(e)}</em>`:''}</span><button class="btn small" data-a="edtUndo" data-v="${d.id}|${esc(d.k)}" aria-label="${esc(d.name+' '+d.label)} 되돌리기">되돌리기</button></li>`; }).join('');
  const rowE=Object.entries(T.row).filter(([id])=>G.players[id]).map(([id,m])=>`<li class="bad"><span><b>${esc(G.players[id].name)}</b> <em>${esc(m)}</em></span></li>`).join('');
  return `<div class="edt-dh"><b>바뀐 칸 ${n}개</b>${n?`<button class="btn small" data-a="edtUndoAll">모두 되돌리기</button>`:''}</div>${n||rowE?`<ul class="edt-dl">${rowE}${rows}</ul>`:'<div class="edt-g">칸을 고치면 여기에 바뀐 내용이 쌓입니다. ‘적용’을 눌러야 게임에 들어갑니다.</div>'}`; }
/* owner 12-12: group chips switch the columns; each column header carries the shared (i) with what the value changes in the game */
const EDT_GRP_DESC={basic:'이름·나이·등번호·포지션·투타·학교·학력·국적과 소속 구단(옮기기)을 고칩니다.',abil:'보이는 능력치와 잠재력(성장 한계)을 고칩니다.',
  pers:'사기와 성격(프로의식·야망·충성심·다혈질)입니다. 성장 속도, 계약 협상, 불만, 감정 기복에 영향을 줍니다.',body:'부상(남은 일·회복)과 부상 체질, 피로를 고칩니다.',
  sty:'선수 특성을 쉼표로 넣습니다. 고정 특성은 숨은 타격 성향에서 정해집니다.',ct:'연봉·계약 기간·다년 계약·구단 옵션·FA 연수·레전드 지정·외국인 계약과 병역을 고칩니다.',rec:'올해 기록을 보고, 필요하면 지웁니다. 통산과 지난 시즌은 그대로입니다.'};
const edtTip=(k,l)=>{ const h=k==='name'?'':edtHint(k); return h?` <button type="button" class="hi-i" data-tip="${esc(l+': '+h)}" aria-label="${esc(l)} 설명">i</button>`:''; };
/* ---------- bulk (owner 12-13): filters, multi-select, one change for all, copy; preview = 바뀐 칸 list, undo = 마지막 적용 되돌리기 ---------- */
const EDT_MODES={set:'값으로 바꾸기',add:'더하기·빼기',pct:'퍼센트(%) 올리기·내리기',styAdd:'특성 넣기',styDel:'특성 빼기'};
function edtFilterBar(T,g){ const F=T.f??={}, num=(k,ph)=>`<input class="edt-fn" type="number" inputmode="numeric" data-edr="tf.${k}" value="${esc(F[k]??'')}" placeholder="${ph}" aria-label="${ph}">`;
  return `<div class="row edt-fb" role="group" aria-label="선수 거르기"><label>포지션 <select data-edr="tf.pos"><option value="">전체</option>${EDT_FPOS[g].map(x=>`<option value="${x}"${F.pos===x?' selected':''}>${esc(g==='P'?(x==='SP'?'선발':'구원'):(POSK[x]||x))}</option>`).join('')}</select></label>
    <span class="edt-fr">나이 ${num('age0','최소')}~${num('age1','최대')}</span><span class="edt-fr">OVR ${num('ovr0','최소')}~${num('ovr1','최대')}</span>
    <label>국적 <select data-edr="tf.fr"><option value="">전체</option><option value="d"${F.fr==='d'?' selected':''}>국내</option><option value="f"${F.fr==='f'?' selected':''}>외국인</option></select></label>
    ${Object.values(F).some(v=>v!==''&&v!=null)?'<button class="btn small" data-a="edtFClr">거르기 지우기</button>':''}</div>`; }
function edtBulkPanel(T,g,tid,L){ const sel=L.filter(p=>T.sel?.[p.id]).length, all=edtCols(g,tid,null).filter(([k])=>!EDT_BULK_SKIP.has(k)), B=T.bk??={k:'',mode:'set',v:''};
  if(!all.some(([k])=>k===B.k))B.k=(all.find(([k])=>k.startsWith('r.'))||all[0]||[''])[0];
  const modes=B.k==='sty'?['styAdd','styDel','set']:edtIsNum(B.k)?['set','add','pct']:['set']; if(!modes.includes(B.mode))B.mode=modes[0];
  const opts=EDT_GROUPS.map(([gk,gl])=>{ const ks=edtCols(g,tid,gk).filter(([k])=>!EDT_BULK_SKIP.has(k)); return ks.length?`<optgroup label="${esc(gl)}">${ks.map(([k,l])=>`<option value="${esc(k)}"${B.k===k?' selected':''}>${esc(l)}</option>`).join('')}</optgroup>`:''; }).join('');
  const sv=(a,lab)=>`<select data-edr="bk.v" aria-label="값">${a.map(([v,l])=>`<option value="${esc(v)}"${String(B.v)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const val=B.mode==='styAdd'||B.mode==='styDel'?sv(Object.keys(PLAY_STYLE).filter(k=>!!PS_PIT[k]===(g==='P')).map(k=>[PLAY_STYLE[k].l,PLAY_STYLE[k].l]))
    :B.k==='team'?sv([...G.teams.map(t=>[String(t.id),tnick(t)]),[EDT_FA,'자유계약']]):B.k==='injClear'||B.k==='clrStats'?sv([['1','켜기']])
    :B.mode==='set'&&EDT_LISTS[B.k]?sv(EDT_LISTS[B.k].map(x=>[x,B.k==='pos'?(POSK[x]||x):x]))
    :`<input class="edt-fn edt-bv" data-edr="bk.v" value="${esc(B.v??'')}" ${B.mode==='set'&&!edtIsNum(B.k)?'':'inputmode="decimal" '}placeholder="${B.mode==='add'?'예: 3 또는 -1':B.mode==='pct'?'예: 10 또는 -5':'값'}" aria-label="값">`;
  const C=T.cp??={src:'',grp:'abil'}; if(!L.some(p=>String(p.id)===String(C.src)))C.src=L[0]?String(L[0].id):'';
  const label=edrStack()[0]?.label||'', undo=/^표 편집/.test(label)?label:'', dis=sel?'':' disabled';
  return `<details class="edt-bk"${sel||T.bkOpen?' open':''} data-edt-bk><summary><b>여러 선수 한꺼번에 고치기</b> · 선택 <span data-edt-n>${sel}</span>명</summary><div class="row edt-bkh"><button class="btn small" data-a="edtSelAll" data-v="all">보이는 ${L.length}명 모두 선택</button><button class="btn small" data-a="edtSelAll" data-v="none">선택 해제</button><span class="edt-g">Shift를 누르고 누르면 사이 선수를 한꺼번에 고릅니다.</span></div>
    <div class="row edt-bkr"><label>항목 <select data-edr="bk.k">${opts}</select></label><label>방법 <select data-edr="bk.mode">${modes.map(m=>`<option value="${m}"${B.mode===m?' selected':''}>${EDT_MODES[m]}</option>`).join('')}</select></label>${val}${(B.mode==='add'||B.mode==='pct')&&edtIsR(B.k)?edrAgeBtn():''}<button class="btn small" data-a="edtBulkGo" data-edt-need${dis}>선택한 선수에 넣기</button></div>
    <div class="row edt-bkr"><label>기준 선수 <select data-edr="cp.src">${L.map(p=>`<option value="${p.id}"${String(C.src)===String(p.id)?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>복사할 값 <select data-edr="cp.grp">${Object.entries(EDT_COPY).map(([k,l])=>`<option value="${k}"${C.grp===k?' selected':''}>${l}</option>`).join('')}</select></label><button class="btn small" data-a="edtCopyGo" data-edt-need${dis}>선택한 선수에 복사</button></div>
    <p class="edt-g">넣거나 복사한 값은 아래 ‘바뀐 칸’에 바뀌기 전 → 후로 쌓입니다. 확인하고 적용을 누르세요.${undo?` <button class="btn small" data-a="edtUndoLast">마지막 적용 되돌리기 · ${esc(undo)}</button>`:''}</p></details>`; }
function edtView(S,o){ o=o||{}; const T=edtSt(S); if(o.tid!=null)T.tid=o.tid;
  if(T.grp==='fran'&&(!G.rosterSet?.y||T.tid===EDT_FA))T.grp='ct';
  const tid=T.tid, g=T.g, cols=edtCols(g,tid,T.grp), L0=edtRows(tid,g), L=edtFilter(L0,T.f); T.ids=L.map(p=>p.id); T.cols=cols.map(c=>c[0]); T.sel??={};
  const scale=dv20()?'20-80':'100점';
  const bar=`<div class="row edr-bar edt-bar">${o.lockClub?`<b>${esc(tfull(tid))}</b>`:edtClubSel('tbt',tid,'구단')}
    <div class="chips" role="group" aria-label="타자·투수">${[['B','타자'],['P','투수']].map(([v,l])=>`<button data-a="edtG" data-v="${v}" class="${g===v?'on':''}" aria-pressed="${g===v}">${l}</button>`).join('')}</div>
    <span class="edt-g">${L.length}${L.length!==L0.length?'/'+L0.length:''}명 · 능력치 ${scale} 표기 · Enter 아래 칸, Tab 옆 칸 · 엑셀에서 복사한 칸 붙여 넣기 가능</span>${!o.lockClub&&typeof edrNoFireBtn==='function'?edrNoFireBtn():''}</div>
    <div class="chips edt-grp" role="group" aria-label="고칠 항목">${edtActiveGroups(tid).map(([v,l])=>`<button data-a="edtGrp" data-v="${v}" class="${T.grp===v?'on':''}" aria-pressed="${T.grp===v}">${l}</button>`).join('')}</div>
    <div class="edt-g edt-gd">${esc(T.grp==='fran'?edtHint('rsTenure')+(preSeason(sponSeason())?' 현재 인정은 적용 후 바뀝니다.':' 경력 수정은 결산 뒤부터 개막 전까지 가능합니다.'):EDT_GRP_DESC[T.grp]||'')}${T.grp==='sty'?` 최대 ${PLAY_STYLE_MAX}개(고정 특성 포함), 없음이면 모두 지웁니다.<details class="edt-styl"><summary>넣을 수 있는 ${g==='P'?'투수':'타자'} 특성 보기</summary>${esc(Object.keys(PLAY_STYLE).filter(k=>!!PS_PIT[k]===(g==='P')).map(k=>PLAY_STYLE[k].l).join(', '))}</details>`:''}</div>`;
  const lists=Object.entries(EDT_LISTS).map(([k,a])=>`<datalist id="edt-l-${k}">${a.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`).join('');
  const detail=p=>`<button class="lnk edt-more" data-a="edrOpen" data-v="p:${p.id}" title="부상·계약 조건·소속 이동 등 자세히 고치기">자세히</button>`;
  const meta=p=>`${esc(p.isP?(p.role||'투수'):(POSK[p.pos]||p.pos))} · OVR ${dv(ovr(p))}${T.row[p.id]?` · <em class="bad">${esc(T.row[p.id])}</em>`:''}`;
  const body=edtNarrow()
    ?`<div class="edt-cards">${L.map(p=>`<article class="edt-card${T.row[p.id]?' bad':''}${T.hit===p.id?' edt-hit':''}" data-row="${p.id}"><header><input type="checkbox" class="edt-ck1" data-edt-sel="${p.id}"${T.sel[p.id]?' checked':''} aria-label="${esc(p.name)} 선택">${avImg(p)}<div><b>${esc(p.name)}</b><span class="edt-g">${meta(p)}</span></div>${detail(p)}</header><div class="edt-cg">${cols.map(([k,l])=>{ const w=k==='injClear'||k==='clrStats'?'div':'label'; return `<${w} class="edt-cf"><span>${esc(l)}</span>${edtInput(T,p,k,l)}</${w}>`; }).join('')}</div></article>`).join('')}</div>`
    :`<div class="tw edt-tw" data-tw-scroll><table class="tbl edt-t"><thead><tr><th class="edt-ck1"><input type="checkbox" data-edt-all${L.length&&L.every(p=>T.sel[p.id])?' checked':''} aria-label="보이는 선수 모두 선택"></th>${cols.map(([k,l])=>`<th class="${k==='name'?'edt-pin':''}">${esc(l)}${edtTip(k,l)}</th>`).join('')}<th>정보</th></tr></thead><tbody>${L.map(p=>`<tr data-row="${p.id}" class="${T.row[p.id]?'bad':''}${T.hit===p.id?' edt-hit':''}${T.sel[p.id]?' edt-on':''}"><td class="edt-ck1"><input type="checkbox" data-edt-sel="${p.id}"${T.sel[p.id]?' checked':''} aria-label="${esc(p.name)} 선택"></td>${cols.map(([k,l])=>`<td class="${k==='name'?'edt-pin':''}">${edtInput(T,p,k,l)}</td>`).join('')}<td class="edt-meta">${meta(p)} ${detail(p)}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="edt">${bar}${edtFilterBar(T,g)}${edtBulkPanel(T,g,tid,L)}${lists}${L.length?body:`<div class="edt-g">${L0.length?'조건에 맞는 선수가 없습니다.':'이 구단에 선수가 없습니다.'}</div>`}<section class="edt-diff" id="edt-diff" aria-live="polite">${edtDiffHtml(S,T)}</section></div>`; }
const edtFoot=S=>{ const T=edtSt(S), n=edtCount(T.pend); return `<div class="row edr-foot edt-foot"><button class="btn primary" data-a="edtApply"${n?'':' disabled'}>적용(${n}칸)</button><span class="edt-g">바뀐 칸을 한 번에 적용합니다. 틀린 칸이 하나라도 있으면 아무것도 바꾸지 않습니다.</span></div>`; };
function edtRefresh(S){ const T=edtSt(S), d=document.getElementById('edt-diff'); if(d)d.innerHTML=edtDiffHtml(S,T); const b=edrQ('[data-a="edtApply"]'); if(b){ const n=edtCount(T.pend); b.disabled=!n; b.textContent=`적용(${n}칸)`; } const wb=edrQ('[data-a="wzNext"][data-v="4"]'); if(wb)wb.disabled=!edtCount(T.pend); }
/* typed cell -> pending (no sheet re-render) */
function edtTyped(el){ if(el.closest&&el.closest('#edr-pp')){ if(typeof ppTyped==='function')ppTyped(el); return; } /* player popup (72i) keeps its own pending set */
  const S=UI.edr; if(!S||!el.dataset.tc)return; const T=edtSt(S), [id,k]=el.dataset.tc.split('|'), p=G.players[+id]; if(!p)return;
  edtSet(T.pend,+id,k,el.type==='checkbox'?(el.checked?'1':''):el.value); delete T.cell[el.dataset.tc]; delete T.row[+id];
  const has=!!(T.pend[+id]&&Object.hasOwn(T.pend[+id],k)), e=has?edtErr(p,k,el.value):'';
  const box=el.type==='checkbox'?el.parentElement:el; box.classList.toggle('chg',has); box.classList.toggle('bad',!!e); if(e){ el.title=e; el.setAttribute('aria-invalid','true'); } else { el.removeAttribute('title'); el.removeAttribute('aria-invalid'); }
  edtRefresh(S); }
function edtSelUi(T){ const n=(T.ids||[]).filter(id=>T.sel?.[id]).length, t=edrQ('[data-edt-n]'); if(t)t.textContent=n; const d=edrQ('[data-edt-bk]'); if(d&&n&&!d.open){ d.open=true; T.bkOpen=true; } document.querySelectorAll('#sheet [data-edt-need]').forEach(b=>{ b.disabled=!n; }); const a=edrQ('[data-edt-all]'); if(a)a.checked=!!n&&n===(T.ids||[]).length; }
function edtFocus(key,sel){ const el=edrQ(`[data-tc="${CSS.escape(key)}"]`); if(!el)return false; el.focus({preventScroll:true}); try{ el.scrollIntoView({block:'nearest',inline:'nearest'}); }catch(e){} if(sel)try{ el.select(); }catch(e){} return true; }
/* Enter: same column next row (Shift: up). Tab: next cell (Shift: back). Cards: next input in order. Read-only cells are skipped. */
function edtMove(el,dir,down){ const S=UI.edr, T=edtSt(S), [id,k]=el.dataset.tc.split('|');
  if(down&&!edtNarrow()){ let i=T.ids.indexOf(+id); for(;;){ i+=dir; if(i<0||i>=T.ids.length)return false; if(edtFocus(T.ids[i]+'|'+k,true))return true; } }
  const all=[...document.querySelectorAll('#sheet [data-tc]')], i=all.indexOf(el), n=all[i+dir]; if(!n)return false; n.focus({preventScroll:true}); try{ n.scrollIntoView({block:'nearest',inline:'nearest'}); n.select(); }catch(e){} return true; }

/* ---------- wizard ---------- */
const WZ_STEPS=['구단 고르기','시작점 고르기','고치기','미리보기','적용'];
const WZ_GUIDE=['선수단을 만들 구단을 고르세요. 우리 구단이 아니어도 됩니다.','지금 선수들에서 고칠지, 빈 양식에 선수를 새로 적을지 고르세요.','표나 엑셀에서 선수 정보를 고치세요. 아직 게임에는 들어가지 않습니다.','바뀌는 내용을 확인하세요. 틀린 칸이 있으면 적용할 수 없습니다.','적용했습니다. 이 저장에는 편집 표시가 붙어 래더에 등록할 수 없습니다.'];
function wzSt(S){ return S.wz??={step:1,tid:G.user,start:'cur',how:'tbl'}; }
function wzView(S){ const W=wzSt(S), st=W.step;
  const steps=`<ol class="edr-steps">${WZ_STEPS.map((l,i)=>`<li class="${i+1===st?'on':i+1<st?'done':''}"${i+1===st?' aria-current="step"':''}><span>${i+1}</span>${l}</li>`).join('')}</ol><div class="edr-wz-g">${WZ_GUIDE[st-1]}</div>`;
  const nav=(back,next,nextL,dis)=>`<div class="row edr-foot">${back?`<button class="btn" data-a="wzGo" data-v="${back}">이전</button>`:''}${next?`<button class="btn primary" data-a="wzNext" data-v="${next}"${dis?' disabled':''}>${nextL}</button>`:''}</div>`;
  let body='';
  if(st===1)body=`<label class="edr-xls">구단 <select data-edr="wzt" aria-label="구단">${G.teams.map(t=>`<option value="${t.id}"${t.id===W.tid?' selected':''}>${esc(tfull(t))}${t.id===G.user?' (우리 구단)':''}</option>`).join('')}</select></label>${nav(0,2,'다음')}`;
  else if(st===2){ const opt=(v,t,d)=>`<button class="card edr-path${W.start===v?' on':''}" data-a="wzStart" data-v="${v}" aria-pressed="${W.start===v}"><b>${t}</b><span class="edr-pd">${d}</span></button>`;
    body=`<div class="edr-paths two">${opt('cur','지금 선수단에서 시작',`${esc(tfull(W.tid))} 선수 ${exlBulkRoster(W.tid).length}명의 값을 보면서 고칩니다. 표나 엑셀 중 편한 쪽을 씁니다.`)}${opt('empty','빈 양식에서 시작','새 선수를 엑셀에 직접 적어 등록하고, 빼는 선수는 삭제 칸에 Y를 씁니다. 엑셀로만 할 수 있습니다.')}</div>${nav(1,3,'다음')}`; }
  else if(st===3){ const how=W.start==='empty'?'xl':W.how;
    const pick=W.start==='empty'?'':`<div class="chips" role="group" aria-label="고치는 방법">${[['tbl','표에서 고치기'],['xl','엑셀로 고치기']].map(([v,l])=>`<button data-a="wzHow" data-v="${v}" class="${how===v?'on':''}" aria-pressed="${how===v}">${l}</button>`).join('')}</div>`;
    if(how==='tbl')body=pick+edtView(S,{tid:W.tid,lockClub:true})+nav(2,4,'다음: 미리보기',!edtCount(edtSt(S).pend));
    else body=`${pick}<div class="edr-wz-xl"><div class="row edr-foot"><button class="btn" data-a="wzDl" data-v="xlsx">엑셀 파일 받기</button><button class="btn" data-a="wzDl" data-v="csv">CSV 받기</button></div>
      <div class="edt-g">${W.start==='empty'?'받은 파일에는 지금 선수의 id·이름만 있습니다. 아래 빈 행에 새 선수(이름·구단·포지션·생년월일)를 적고, 뺄 선수는 삭제 칸에 Y를 넣으세요.':'받은 파일에 지금 선수단이 채워져 있습니다. id는 그대로 두고 값을 고치세요.'}</div>
      <label class="exl-file">고친 파일 올리기 <input type="file" data-wz-file accept=".xlsx,.csv${W.start==='empty'?',.zip':''}" aria-label="고친 파일 올리기"></label></div>${nav(2,0)}`; }
  else if(st===4)body=wzPreview(S,W);
  else body=`<div class="edr-wz-done"><b>${esc(tfull(W.tid))} 선수 ${W.n||0}명을 바꿨습니다.</b></div><div class="row edr-foot"><button class="btn" data-a="edrOpen" data-v="home">에디터 처음으로</button><button class="btn" data-a="wzMore">표에서 더 고치기</button><button class="btn primary" data-a="edrClose">닫기</button></div>`;
  return `<div class="edr-wz">${steps}${body}</div>`; }
function wzPreview(S,W){ const pv=W.pv, list=a=>`<ul class="edr-wz-pl">${a.map(t=>`<li>${t}</li>`).join('')}</ul>`;
  if(!pv)return '<div class="edt-g">미리볼 내용이 없습니다.</div><div class="row edr-foot"><button class="btn" data-a="wzGo" data-v="3">이전</button></div>';
  const errs=pv.errors||[], rows=pv.rows||[];
  return `<div class="exl-preview"><h3 class="edr-h">${esc(tfull(W.tid))} 변경 미리보기 · ${errs.length?`<span class="bad">오류 ${errs.length}건</span>`:`변경 ${rows.length}명`}</h3>
    ${errs.length?list(errs.map(e=>`<span class="bad">${esc(e)}</span>`)):''}
    ${rows.length?list(rows.map(r=>`<b>${esc(r.name)}</b> ${esc([...(r.changes||[]),...(r.clamped||[]).map(t=>'보정 '+t)].join(' · '))}`)):errs.length?'':'<div class="edt-g">바뀐 값이 없습니다.</div>'}</div>
    <div class="row edr-foot"><button class="btn" data-a="wzGo" data-v="3">이전: 고치기</button><button class="btn primary" data-a="wzApply"${errs.length||!rows.length?' disabled':''}>적용</button></div>`; }
async function wzDownload(S,fmt){ const W=wzSt(S), g=G;
  try{ const book=W.start==='empty'?exlClubTemplate(W.tid):exlBulkWorkbook(W.tid), base='프런트야구-'+(W.start==='empty'?'새선수단-':'선수단-')+W.tid;
    if(fmt==='csv'){ exlDownload(exlCsv(book.선수),base+'.csv','text/csv;charset=utf-8'); return; }
    const codec=await exlLoad(); if(G!==g||UI.edr!==S)return; if(!codec){ S.msg=EXL_FALLBACK; S.bad=true; edrRedraw(); return; }
    exlDownload(codec.write(book),base+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
  catch(e){ S.msg=e.message||'파일을 만들지 못했습니다.'; S.bad=true; edrRedraw(); } }

Object.assign(A,{
  edtG(v){ const S=UI.edr; if(!S)return; edtSt(S).g=v==='P'?'P':'B'; edrRedraw(); },
  edtFran(){
    if(!G?.rosterSet?.y||G.unemp||edrLockWhy()||!preSeason(sponSeason())||franLockWhy(G.user))return;
    A.edrMenuGo('tbl');
    const S=UI.edr;
    if(!S||S.v!=='tbl')return;
    const T=edtSt(S);
    if(edtCount(T.pend))return;
    T.tid=G.user; T.g=edtRows(T.tid,'B').some(p=>!p.foreign)?'B':'P'; T.grp='fran'; T.f={};
    edrRedraw();
  },
  edtGrp(v){ const S=UI.edr; if(!S)return; if(edtActiveGroups(edtSt(S).tid).some(([k])=>k===v))edtSt(S).grp=v; edrRedraw(); },
  edtUndo(v){ const S=UI.edr; if(!S)return; const T=edtSt(S), i=String(v).indexOf('|'), id=+String(v).slice(0,i), k=String(v).slice(i+1); edtUndo(T.pend,id,k); delete T.cell[id+'|'+k]; delete T.row[id]; edrRedraw(); },
  edtUndoAll(){ const S=UI.edr; if(!S)return; const T=edtSt(S); T.pend={}; T.cell={}; T.row={}; S.msg='바꾼 칸을 모두 되돌렸습니다.'; S.bad=false; edrRedraw(); },
  edtApply(){ const S=UI.edr; if(!S)return; const T=edtSt(S), ids=Object.keys(T.pend).map(Number).filter(id=>G.players[id]);
    const tids=[...new Set([T.tid,...ids.map(id=>G.players[id].team),...ids.map(id=>T.pend[id].team).filter(v=>v!=null&&v!==EDT_FA).map(Number)])].filter(t=>Number.isInteger(t)&&G.teams[t]);
    const r=edrWithUndo(`표 편집 ${ids.length}명`,ids,tids,()=>edtApply(T.tid,T.pend)); T.cell=r.cell||{}; T.row=r.row||{};
    if(r.err&&!r.n){ S.msg=r.err; S.bad=true; edrRedraw(); return; } if(r.err){ S.msg=r.err; S.bad=true; edrRedraw(); return; } T.pend={}; S.msg=`선수 ${r.n}명의 변경을 적용했습니다.`; S.bad=false; save(); render(); edrRedraw(); },
  edtSelAll(v){ const S=UI.edr; if(!S)return; const T=edtSt(S); T.sel??={}; if(v==='none')T.sel={}; else for(const id of T.ids||[])T.sel[id]=true; edrRedraw(); },
  edtFClr(){ const S=UI.edr; if(!S)return; edtSt(S).f={}; edrRedraw(); },
  edtBulkGo(){ const S=UI.edr; if(!S)return; const T=edtSt(S), ids=(T.ids||[]).filter(id=>T.sel?.[id]), B=T.bk||{}; if(!ids.length){ S.msg='먼저 선수를 고르세요.'; S.bad=true; edrRedraw(); return; }
    if(String(B.v??'').trim()===''){ S.msg='넣을 값을 적어 주세요.'; S.bad=true; edrRedraw(); return; }
    const r=edtBulk(T.pend,ids,{...B,age:!UI.edrAgeOff}); for(const id of ids){ delete T.row[id]; delete T.cell[id+'|'+B.k]; }
    S.msg=`${edtLabel(B.k)}: ${r.n}명에게 넣었습니다.${r.skip.length?` ${r.skip.length}명은 건너뛰었습니다(${r.skip.slice(0,3).map(x=>x.name+' · '+x.why).join(', ')}${r.skip.length>3?' 등':''}).`:''} 아래 바뀐 칸을 확인하고 적용을 누르세요.`; S.bad=!r.n; edrRedraw(); },
  edtCopyGo(){ const S=UI.edr; if(!S)return; const T=edtSt(S), ids=(T.ids||[]).filter(id=>T.sel?.[id]), C=T.cp||{}; if(!ids.length){ S.msg='먼저 선수를 고르세요.'; S.bad=true; edrRedraw(); return; }
    const src=G.players[+C.src]; if(!src){ S.msg='기준 선수를 고르세요.'; S.bad=true; edrRedraw(); return; } const r=edtCopy(T.pend,+C.src,ids,C.grp);
    S.msg=`${src.name}의 ${EDT_COPY[C.grp]||''} 값을 ${r.n}명에게 복사했습니다.${r.skip.length?` ${r.skip.length}명은 건너뛰었습니다.`:''} 아래 바뀐 칸을 확인하고 적용을 누르세요.`; S.bad=!r.n; edrRedraw(); },
  edtUndoLast(){ const S=UI.edr; if(!S)return; if(!/^표 편집/.test(edrStack()[0]?.label||'')){ S.msg='되돌릴 표 적용이 없습니다.'; S.bad=true; edrRedraw(); return; } const r=edrUndoLast(); S.msg=r.err||`되돌렸습니다: ${r.label}`; S.bad=!!r.err; if(!r.err){ save(); render(); } edrRedraw(); },
  wzGo(v){ const S=UI.edr; if(!S)return; const W=wzSt(S); W.step=clamp(+v||1,1,5); if(W.step<4)W.pv=null; S.msg=''; edrRedraw(); },
  wzStart(v){ const S=UI.edr; if(!S)return; wzSt(S).start=v==='empty'?'empty':'cur'; edrRedraw(); },
  wzHow(v){ const S=UI.edr; if(!S)return; wzSt(S).how=v==='xl'?'xl':'tbl'; edrRedraw(); },
  wzNext(v){ const S=UI.edr; if(!S)return; const W=wzSt(S), n=+v; S.msg='';
    if(n===3){ const T=edtSt(S); if(T.tid!==W.tid){ T.tid=W.tid; T.pend={}; T.cell={}; T.row={}; } }
    if(n===4){ const T=edtSt(S), c=edtCheck(W.tid,T.pend); T.cell=c.cell||{}; T.row=c.row||{}; if(c.err){ S.msg=c.err; S.bad=true; edrRedraw(); return; }
      const by=new Map(); for(const d of edtDiff(T.pend)){ if(!by.has(d.id))by.set(d.id,{name:d.name,changes:[]}); by.get(d.id).changes.push(`${d.label} ${d.from||'빈칸'} → ${d.to||'빈칸'}`); }
      W.pv={errors:c.errors,rows:[...by.values()]}; W.kind='tbl'; }
    W.step=n; edrRedraw(); },
  wzDl(v){ const S=UI.edr; if(S)wzDownload(S,v==='csv'?'csv':'xlsx'); },
  wzApply(){ const S=UI.edr; if(!S)return; const W=wzSt(S); let r;
    if(W.kind==='tbl'){ const T=edtSt(S); r=edtApply(W.tid,T.pend); T.cell=r.cell||{}; T.row=r.row||{}; if(!r.err)T.pend={}; }
    else if(W.kind==='bulk')r=exlBulkApply(W.pv);
    else if(W.kind==='league')r=W.pv.errors.length?{err:'오류가 있는 파일은 적용하지 않습니다. 고친 뒤 다시 올려 주세요.'}:exlApply(W.pv);
    else return;
    if(r.err){ S.msg=r.err; S.bad=true; if(W.kind==='tbl'){ W.step=3; } edrRedraw(); return; }
    W.n=r.n||0; W.step=5; W.pv=null; S.msg=''; S.bad=false; save(); render(); edrRedraw(); },
  wzMore(){ const S=UI.edr; if(!S)return; const W=wzSt(S); edtSt(S).tid=W.tid; S.wz=null; A.edrOpen('tbl'); }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{ const el=e.target; if(!el||!el.dataset||!el.dataset.tc||!(UI.edr||UI.edrPP))return; if(e.isComposing)return; edtTyped(el); });
  document.addEventListener('compositionend',e=>{ const el=e.target; if(el&&el.dataset&&el.dataset.tc&&(UI.edr||UI.edrPP))edtTyped(el); });
  document.addEventListener('keydown',e=>{ const el=e.target; if(!el||!el.dataset||!el.dataset.tc||!(UI.edr||UI.edrPP))return; if(e.isComposing||e.keyCode===229)return; /* IME: Enter commits the syllable */
    if(el.closest('#edr-pp')){ if(e.key==='Enter'){ e.preventDefault(); edtTyped(el); } return; }
    if(e.key==='Enter'){ e.preventDefault(); edtTyped(el); edtMove(el,e.shiftKey?-1:1,true); }
    else if(e.key==='Tab'){ if(edtMove(el,e.shiftKey?-1:1,false))e.preventDefault(); } });
  document.addEventListener('paste',e=>{ const el=e.target; if(!el||!el.dataset||!el.dataset.tc||!UI.edr||el.closest('#edr-pp'))return; const t=e.clipboardData&&e.clipboardData.getData('text/plain'); if(!t||!/[\t\n]/.test(t.replace(/\r?\n$/,'')))return;
    e.preventDefault(); const S=UI.edr, T=edtSt(S), [id,k]=el.dataset.tc.split('|'), r=edtPaste(T.pend,{ids:T.ids,cols:T.cols},+id,k,t); for(const c of r.set){ delete T.cell[c.id+'|'+c.k]; delete T.row[c.id]; }
    S.msg=`${r.set.length}칸을 붙여 넣었습니다.${r.skip?` 표 밖이거나 고칠 수 없는 ${r.skip}칸은 건너뛰었습니다.`:''}`; S.bad=false; edrRedraw(); edtFocus(el.dataset.tc); });
  /* selection: checkbox click (Shift = range in table order), header box = all visible; no re-render so scroll stays */
  document.addEventListener('click',e=>{ const el=e.target; if(!el||!el.matches||!UI.edr)return; const S=UI.edr;
    if(el.matches('[data-edt-sel]')){ const T=edtSt(S); T.sel??={}; const id=+el.dataset.edtSel, on=el.checked;
      const ids=e.shiftKey&&T.lastSel!=null&&T.ids.includes(T.lastSel)?(()=>{ const a=T.ids.indexOf(T.lastSel), b=T.ids.indexOf(id); return T.ids.slice(Math.min(a,b),Math.max(a,b)+1); })():[id];
      for(const x of ids){ if(on)T.sel[x]=true; else delete T.sel[x]; const c=edrQ(`[data-edt-sel="${x}"]`); if(c)c.checked=on; const tr=c&&c.closest('tr'); if(tr)tr.classList.toggle('edt-on',on); }
      T.lastSel=id; edtSelUi(T); }
    else if(el.matches('[data-edt-all]')){ const T=edtSt(S); T.sel??={}; for(const x of T.ids||[]){ if(el.checked)T.sel[x]=true; else delete T.sel[x]; } edrRedraw(); } });
  document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.edr)return; const k=el.dataset.edr, S=UI.edr;
    if(k==='tbt'){ const T=edtSt(S); if(edtCount(T.pend)){ el.value=String(T.tid); S.msg='바꾼 칸을 적용하거나 되돌린 뒤 구단을 바꿔 주세요.'; S.bad=true; edrRedraw(); return; } T.tid=el.value===EDT_FA?EDT_FA:+el.value; T.cell={}; T.row={}; S.msg=''; edrRedraw(); }
    else if(k==='homeT'){ const T=edtSt(S), v=el.value===EDT_FA?EDT_FA:+el.value; if(edtCount(T.pend)&&T.tid!==v){ S.msg='표에 적용하지 않은 칸이 있습니다. 표에서 적용하거나 되돌린 뒤 구단을 바꿔 주세요.'; S.bad=true; edrRedraw(); return; } T.tid=v; if(v!==EDT_FA){ S.tid=v; S.bulkTid=v; } S.msg=''; edrRedraw(); }
    else if(k==='xls'){ S.msg=''; S.bad=false; if(el.value==='all'){ S.v='excel'; edrRedraw(); if(G.cfg?.edrAck)exlLoad(); } else { S.v='bulk'; S.bulkTid=+el.value; S.bulkPreview=null; S.bulkRequest=null; edrRedraw(); } }
    else if(k&&/^(tf|bk|cp)\./.test(k)){ const T=edtSt(S), [o,f]=k.split('.'); (T[o]??={})[f]=el.value; if(o==='bk'&&f!=='v'){ if(f==='k')T.bk.v=''; } if(o!=='bk'||f!=='v')edrRedraw(); }
    else if(k==='wzt'){ wzSt(S).tid=+el.value; }
    else if(el.matches('[data-wz-file]')&&el.files&&el.files[0])wzUpload(S,el.files[0]); });
}
async function wzUpload(S,file){ const W=wzSt(S), g=G, req=W.req={};
  S.msg='파일을 확인하고 있습니다.'; S.bad=false; edrRedraw();
  const cur=()=>G===g&&UI.edr===S&&S.wz===W&&W.req===req&&!edrWhy();
  try{ if(file.size>24*1024*1024)throw Error('파일은 24MB까지 불러올 수 있습니다.');
    const {sheets,images,imageErrors}=await exlReadBundle(file); if(!cur())return;
    if(!Object.hasOwn(sheets,'선수'))throw Error('선수 시트가 필요합니다.');
    let pv;
    if(W.start==='empty'){ pv=exlPreview({선수:sheets.선수},images); if(pv.err)throw Error(pv.err); pv.errors.push(...(imageErrors||[])); W.kind='league'; }
    else { pv=exlBulkPreview({선수:sheets.선수},W.tid); if(pv.err)throw Error(pv.err); W.kind='bulk'; }
    W.pv=pv; W.step=4; S.msg=''; edrRedraw(); }
  catch(e){ if(cur()){ S.msg=e.message||'파일을 읽을 수 없습니다.'; S.bad=true; edrRedraw(); } } }
/* pencil shortcut: player sheet and roster table -> that player in the editor table */
function edrPen(p){ if(!p||!G||!G.players[p.id]||(p.team==null&&!isFree(p))||edrWhy())return ''; return `<button class="edr-pen" data-a="edrOpen" data-v="tbl:${p.id}" title="에디터 표에서 고치기" aria-label="${esc(p.name)} 에디터 표에서 고치기">✎</button>`; }
