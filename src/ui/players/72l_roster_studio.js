/* Roster editor helpers. The in-memory workbook is the only mutable draft. A linked
   edit and its dependent rows form one undo step, even across different sheets. */
const RSE_GROUPS={
  a:[['base','수상 이력']],
  x:[['base','소속·보직'],['contract','진출·계약'],['bio','신상·병역'],['ratings','능력'],['mind','성격'],['pick','지명'],['all','전체']],
  z:[['base','기본'],['bat','타격'],['pitch','투구'],['all','전체']],
  p:[['base','기본'],['ability','능력·특성'],['pitch','구종'],['dual','이도류'],['mind','성격'],['extra','세부'],['contract','계약·병역'],['tenure','구단 경력'],['pick','지명·해외'],['bio','신상'],['all','전체']],
  c:[['base','구단·구장'],['look','색·유니폼'],['history','지난 시즌'],['all','전체']],
  f:[['base','기본'],['mgr','감독'],['coach','코치'],['scout','스카우트'],['all','전체']],
  s:[['base','공통'],['bat','타격'],['pitch','투구'],['match','좌우 상대'],['all','전체']]
};
const rseColorField=h=>['주색','보조색','바탕색','홈 유니폼','원정 유니폼'].includes(h);
const rseRole=slot=>slot==='mgr'||slot==='candidate'?'mgr':String(slot).startsWith('scout:')?'scout':'coach';
const rseGroup=s=>s.groups?.[s.tab]||'base';
function rseColumns(s,h){
  const g=rseGroup(s);
  let fields=null;
  if(s.tab==='x'||s.tab==='z')fields=rseWorldFields(s.tab,g,h);
  if(s.tab==='p'){
    const base=['이름','사진','구단','포지션','등번호','생년월일','투타','키','몸무게','번호'];
    fields={
      base,ability:['이름','포지션','특성',RS_STYLE_MODE[1],...Object.values(EDR_RL),'잠재력'],
      pitch:['이름','포지션','구위',...EXL_PITCH_COLS.map(c=>c[1])],
      dual:['이름','구단','포지션',...RS_TW_COLS.map(c=>c[1]),...h.filter(k=>k.startsWith('겸업 '))],
      mind:['이름',...EXL_PERSON_COLS.map(c=>c[1])],
      extra:['이름','포지션',...exlRxCols().map(c=>c[1]),...exlPxCols().map(c=>c[1])],
      contract:['이름','구단','등록','연봉','계약 남은 연수','다년 계약','FA 연수','현 구단 1군 시즌','병역','전역 연도','전역 월','외국인','외국인 재계약 연차','외국인 계약 마지막 시즌'],
      pick:['이름',...RS_CAREER_COLS.map(c=>c[1])],
      tenure:['이름',RS_FRAN_COL[1],'구단','생년월일','포지션'],
      bio:['이름','사진',RS_PICTURE_KEY,'생년월일','외국인','국적','출신 학교','고향','학력','키','몸무게','투타'],
      all:['이름','사진',...h]
    }[g];
  }else if(s.tab==='c'){
    fields={base:['구단명','로고','별칭','약칭','구단주','구단주 사진','구단주 나이','구단주 성향','모기업','모기업 재무 건전성','표시 연고지','구장명','구장 전경','연고지','수용 인원'],
      look:['구단명','로고','주색','보조색','바탕색','홈 유니폼','원정 유니폼','모자 글자'],
      history:['구단명','지난 시즌 순위','지난 시즌 승','지난 시즌 패','지난 시즌 무','우승 연도']}[g];
  }else if(s.tab==='f'){
    const basic=['이름','사진','구단','보직','스태프 나이'];
    fields=g==='base'?[...basic,'연봉(백만 원)','남은 계약(년)','얼굴 번호']:g==='all'?h:
      [...basic,...(g==='mgr'?['감독 경력']:[]),...rsStaffCols().filter(([key])=>key.startsWith('coach.')?g==='coach':Object.hasOwn(PATCH_STAFF[g],key)).map(c=>c[1])];
  }else if(s.tab==='s'){
    fields={base:[...h.slice(0,10),'WAR'],pitch:['이름','구분','그해 구단','경기',...EXL_STAT_P.map(c=>c[1]),'볼넷','삼진','상대 타자 수','투수 사구','시즌 구종','WAR'],
      match:['이름','구분','역할','리그','그해 구단',...EXL_VS_INPUT.slice(2).map(c=>c[1])],
      bat:['이름','구분','그해 구단','경기',...EXL_STAT_B.map(c=>c[1]),'볼넷','삼진','도루실패','WAR']}[g];
  }
  return [...new Set((fields||h).map(k=>h.indexOf(k)).filter(c=>c!==-1))];
}
const RSE_VS_FIELD=new Map([...EXL_VS_INPUT,EXL_SEASON_MIX].map(([k,h])=>[h,k]));
const RSE_RX_FIELD=new Map(exlRxCols().map(([k,h])=>[h,k.slice(3)]));
const RSE_PX_FIELD=new Map(exlPxCols().map(([k,h])=>[h,k.slice(3)]));
function rseLocked(s,h,c,row,head){
  if(s.tab==='w')return !['구단명','약칭','별칭','구장명','주색','보조색','바탕색','로고','로고 상징','로고 글자'].includes(h); /* cafe 12-17: club identity columns */
  if(s.tab==='p'){
    const pos=rsInPos(row[head.indexOf('포지션')]), isP=['P','SP','RP'].includes(pos);
    if(pos){
      if(h==='메이저 선호도')return !!exlText(row[head.indexOf('외국인')]);
      if(h==='겸업 수비 위치')return !isP;
      if(h.startsWith('겸업 ')&&Object.values(EDR_RL).includes(h.slice(3)))return isP===['구위','제구','스태미나'].includes(h.slice(3));
      if(EXL_PITCH_HEADERS.has(h))return !isP;
      if(RSE_RX_FIELD.has(h))return !rt2Applies({pos,isP},RSE_RX_FIELD.get(h));
      if(RSE_PX_FIELD.has(h))return isP||pos===RSE_PX_FIELD.get(h);
      if(Object.values(EDR_RL).includes(h))return isP!==['구위','제구','스태미나'].includes(h);
    }
  }
  if(s.tab==='s'&&RSE_VS_FIELD.has(h)){
    const pit=exlText(row[head.indexOf('역할')])==='투수', k=RSE_VS_FIELD.get(h);
    return exlText(row[head.indexOf('구분')])==='통산'||(pit?k.startsWith('vU'):!k.startsWith('v')||k.endsWith('avg'));
  }
  if(s.tab==='f'){
    if(['구단','보직',RS_SLOT].includes(h))return true;
    const role=rseRole(row[head.indexOf(RS_SLOT)]), key=RSE_STAFF_FIELD.get(h);
    if(key==='career')return role!=='mgr';
    if(key==='yrs'&&row[head.indexOf(RS_SLOT)]==='candidate')return true;
    return !['name','photo','face'].includes(key)&&!(key?.startsWith('coach.')?role==='coach':Object.hasOwn(PATCH_STAFF[role],key));
  }
  return s.tab==='m'?c===0||[RS_KEYS.base,RS_KEYS.made,RS_KEYS.origin].includes(exlText(row[0])):
    s.tab==='c'?RSE_CLUB_LOCK.includes(h):s.tab==='p'&&h==='id';
}
const RSE_STAFF_FIELD=new Map(rsStaffCols().map(([key,h])=>[h,key]));
function rseSnapMany(s,keys){
  const book=Object.fromEntries(keys.filter(k=>s.sheets[k]).map(k=>[k,s.sheets[k].map(r=>r.slice())]));
  s.undo.push({book,t:s.tab,club:s.club,move:s.move});
  if(s.undo.length>RSE_UNDO)s.undo.shift();
}
function rseNextNo(sh){
  const c=sh[0].indexOf('번호');
  return sh.slice(1).reduce((n,r)=>/^\d{1,8}$/.test(exlText(r[c]))?Math.max(n,+r[c]):n,0)+1;
}
function rseMemberStats(s,players,change){
  const h=rseHead(s.sheets.선수), sh=s.sheets.기록, head=rseHead(sh);
  const keys=new Set(players.map(p=>rsRowKey(h,p)));
  // QC 12-17 #2: rsRatingSource also gives a unique name+club player the stat rows with no birthday.
  // Those rows follow him too, or a club/name change silently drops his seasons.
  const short=r=>JSON.stringify([exlNameKey(r[h.indexOf('이름')]),exlNameKey(r[h.indexOf('구단')])]), count=new Map();
  for(const r of s.sheets.선수.slice(1))if(Array.isArray(r))count.set(short(r),(count.get(short(r))||0)+1);
  for(const p of players)if(count.get(short(p))===1)keys.add(rsInKey(p[h.indexOf('이름')],p[h.indexOf('구단')],''));
  const moving=Object.hasOwn(change||{},'구단'), oldTeam=head.indexOf('구단'), seasonTeam=head.indexOf('그해 구단');
  if(moving&&h.includes(RS_FRAN_COL[1]))for(const r of players){
    if(exlText(r[h.indexOf('구단')])!==change.구단)r[h.indexOf(RS_FRAN_COL[1])]='';
  }
  for(let i=sh.length-1;i>0;i--)if(keys.has(rsRowKey(head,sh[i]))){
    if(!change)sh.splice(i,1);
    else{
      if(moving&&seasonTeam>=0&&oldTeam>=0&&!exlText(sh[i][seasonTeam])&&exlText(sh[i][head.indexOf('구분')])!=='통산')sh[i][seasonTeam]=sh[i][oldTeam];
      for(const [name,v] of Object.entries(change))sh[i][head.indexOf(name)]=v;
    }
  }
}
function rseSetCell(s,i,c,v){
  const k=rseKey(s.tab), sh=s.sheets[k], h=rseHead(sh), field=h[c], row=sh[i];
  if(!row||rseLocked(s,field,c,row,h)||String(row[c]??'')===String(v))return;
  const old=exlText(row[c]);
  if(s.tab==='x'&&['이름','생년월일'].includes(field)){
    rseSnapMany(s,['해외선수','해외기록','수상']);
    rseWorldLink(s,row,{[field]:v});
  }else if(s.tab==='p'&&field==='병역'&&(!v||RS_MIL.includes(v))&&!v.endsWith('복무 중')&&['전역 연도','전역 월'].some(k=>exlText(row[h.indexOf(k)]))){
    rseSnapMany(s,['선수']);
    for(const label of ['전역 연도','전역 월']){
      const j=h.indexOf(label);
      if(j<0)continue;
      row[j]='';
      const edit=document.querySelector('[data-rse="'+i+':'+j+'"]');
      if(edit)edit.value='';
    }
  }else if(s.tab==='p'&&/^구종 [1-6]$/.test(field)&&['자동','없음',''].includes(v)){
    rseSnapMany(s,['선수']);
    for(const [,label] of EXL_PITCH_COLS){
      if(v==='자동'?label==='평균 구속':!label.startsWith(field+' '))continue;
      const j=h.indexOf(label);
      if(j<0||j===c)continue;
      row[j]='';
      const edit=document.querySelector('[data-rse="'+i+':'+j+'"]');
      if(edit)edit.value='';
    }
  }else if(s.tab==='p'&&v&&field!=='구종 1'&&field!=='평균 구속'&&EXL_PITCH_HEADERS.has(field)&&row[h.indexOf('구종 1')]==='자동'){
    rseSnapMany(s,['선수']);
    const j=h.indexOf('구종 1');
    row[j]='';
    const edit=document.querySelector('[data-rse="'+i+':'+j+'"]');
    if(edit)edit.value='';
  }else if(s.tab==='c'&&field==='구단명'&&old&&v){
    rseSnapMany(s,['구단','선수','스태프','기록','해외선수','해외기록',RS_SHEET]);
    rseWorldRenameClub(s,old,v);
    for(const name of ['선수','스태프','기록']){
      const rows=s.sheets[name], labels=rseHead(rows);
      for(const label of ['구단','그해 구단']){
        const j=labels.indexOf(label);
        if(j>=0)for(const r of rows.slice(1))if(exlText(r[j])===old)r[j]=v;
      }
    }
    for(const r of s.sheets[RS_SHEET].slice(1))if(exlText(r[1])===old&&([RS_KEYS.champ,RS_KEYS.runner].includes(r[0])||/^지명 \d+순위$/.test(r[0])))r[1]=v;
    if(s.club===old)s.club=v;
    if(s.move===old)s.move=v;
  }else if(s.tab==='p'&&['이름','구단','생년월일'].includes(field)){
    rseSnapMany(s,['선수','기록','해외기록','수상','수비기록']);
    if(field!=='구단')rseWorldLink(s,row,{[field]:v});
    rseMemberStats(s,[row],{[field]:v});
  }else{
    s.undo.push({k,t:s.tab,i,c,v:row[c]??''});
    if(s.undo.length>RSE_UNDO)s.undo.shift();
  }
  row[c]=v;
  rseTouched(s);
}
function rseMatchPosition(s){
  const group=rseGroup(s);
  if(s.tab==='p'&&group==='pitch'&&s.pos!=='P')s.groups.p='base';
  if(s.tab==='s'&&(group==='pitch'||group==='bat'))s.groups.s=s.pos==='P'?'pitch':s.pos==='B'?'bat':'base';
}
function rseFieldGroups(s){
  const groups=RSE_GROUPS[s.tab];
  return groups?`<div class="rse-groups"><div class="seg itabs" aria-label="표시할 항목">${groups.map(([id,l])=>`<button data-a="rseGroup" data-v="${id}" class="${rseGroup(s)===id?'on':''}" aria-pressed="${rseGroup(s)===id}">${l}</button>`).join('')}</div>
    ${s.tab==='p'?'<button class="btn small" data-a="rseTraitList">특성 추천</button>':''}
    ${['p','f'].includes(s.tab)?`<label class="rse-missing small"><input type="checkbox" data-rse-f="missing"${s.missing?' checked':''}> 사진 없는 사람만</label>`:''}</div>`:'';
}
const RSE_PITCH_HINT='직구 외에 최대 6개까지 넣습니다. 완성도는 구위에서 ±20 이내입니다. 비율 합계는 100으로 맞춥니다. 빈 구종은 게임이 정합니다.';
const RSE_MIND_HINT='프로의식·야망·충성심·다혈질은 3~20입니다. 새 선수는 비워 둔 성격만 보통(10·11·10·10)이 됩니다. 사기·인기는 0~100, 부상 체질은 3~45입니다.';
const RSE_EXTRA_HINT='세부 능력은 20~80, 보조 수비 위치 경험은 0~100으로 입력하세요. 빈칸은 자동으로 정합니다.';
function rseFieldHint(s){
  return ({
    p:{dual:'SP 또는 RP로 등록한 뒤 겸업 진로에 이도류를 고르세요. 한 명이 등판하지 않는 날 지명타자로도 나올 수 있습니다. 겸업 능력은 20~80이고 빈칸은 자동으로 채웁니다.',tenure:`국내 선수만 표시합니다. ${(rsSettings(s.sheets).y||s.y)-1}년까지 이 구단 1군에서 7시즌을 보냈다면 7을 적으세요. 비워 두면 연도별 1군 출전 기록을 셉니다.`,bio:'사진 파일명에 원본 이름이나 사진 번호를 입력하면 사진 한꺼번에에서 연결합니다.',pitch:RSE_PITCH_HINT,mind:RSE_MIND_HINT,extra:RSE_EXTRA_HINT,base:'번호는 사진을 연결할 때 씁니다. 등번호와 구분해 주세요.',ability:s.make==='rate'?'20~80으로 입력합니다. 적은 값이 그대로 들어가고, 빈칸은 나이와 포지션으로 정합니다.':'20~80으로 입력합니다. 빈칸은 1군과 2군의 출전량·성적, 나이, 포지션으로 계산합니다. 기록의 좌우 상대 탭에서 상대별 성적도 넣을 수 있습니다.',contract:'연봉 1억 원은 100입니다. 현 구단 1군 시즌은 작년까지의 합계입니다. 비우면 연도별 기록을 셉니다. 7시즌부터 프랜차이즈 지정이 가능합니다.'},
    f:{base:'이름과 사진은 보직별로 적용됩니다. 감독·코치·스카우트 탭에서 능력치를 고칩니다.',mgr:'감독 능력은 0~100, 나이는 25~80입니다.',coach:'지도 능력은 0~100입니다.',scout:'등급은 1~5, 평가 보정은 −20~20입니다.'},
    s:{base:'구분에 시즌 연도 또는 통산을 입력합니다. 선수 표에서 이름을 바꾸면 기록도 함께 바뀝니다.',pitch:'이닝은 6, 6.1, 6.2처럼 씁니다. 시즌별로 경기와 이닝이 필요합니다. '+EXL_SEASON_MIX[2],bat:'시즌별로 경기와 타석이 필요합니다. 144경기 기준 규정타석은 446타석입니다.',match:EXL_VS_HELP+' 투수는 피안타를 안타 칸에 적습니다.'},
    c:{base:'구단명을 바꾸면 선수·스태프·기록도 함께 바뀝니다. 표시 연고지를 바꿔도 구단의 시장 규모와 일정은 유지됩니다.',look:'색을 눌러 고르거나 #RRGGBB를 적습니다. 유니폼을 비우면 기본 색을 씁니다.',history:'우승 연도는 쉼표로 나눕니다. 정보 탭에서 지난 시즌 우승팀과 지명 순서를 정합니다.'}
  })[s.tab]?.[rseGroup(s)]||'';
}
function rseScrollTo(i,focus=false){
  requestAnimationFrame(()=>{
    const tr=document.querySelector('[data-rse-row="'+i+'"]');
    if(!tr)return;
    tr.scrollIntoView({block:'center',inline:'nearest'}); tr.classList.add('rse-target');
    if(focus){ const el=tr.querySelector('input[data-rse]'); el?.focus(); el?.select(); }
  });
}
function rseShowRow(s,t,i){
  s.tab=t; s.club=''; s.q=''; s.pos=''; s.missing=false; s.sort=null; s.sel={}; s.page=Math.floor((i-1)/RSE_PAGE);
  (s.groups??={})[t]='base'; render(); rseScrollTo(i);
}
function rseCount(s){
  const count=(sheet,col)=>{ const rows=s.sheets[sheet], j=rows[0].indexOf(col);
    return [rows.length-1,rows.slice(1).filter(r=>r[j]&&rseImg(s,r[j])).length]; };
  return [['구단주',...count('구단','구단주 사진')],['선수',...count('선수','사진')],['스태프',...count('스태프','사진')],['구단',...count('구단','로고')],['구장',...count('구단','구장 전경')]];
}
function rseSideStatus(s){
  return rseCount(s).map(([label,total,n])=>`<div class="rse-coverage"><span>${label} ${label==='구단'?'로고':'사진'}</span><b>${n} <small>/ ${total}</small></b><progress max="${total||1}" value="${n}"></progress></div>`).join('');
}
function rseErrors(list,jump=false){
  return `<ul class="rse-errors">${list.slice(0,100).map(msg=>{
    const m=jump&&/^(선수|스태프|구단|기록) (\d+)행/.exec(msg);
    const t=m&&RSE_TABS.find(x=>x[2]===m[1])?.[0];
    return `<li>${t?`<button class="lnk" data-a="rseJump" data-v="${t}:${+m[2]-1}">${esc(m[0])} ↗</button>${esc(msg.slice(m[0].length))}`:esc(msg)}</li>`;
  }).join('')}${list.length>100?`<li>외 ${list.length-100}건</li>`:''}</ul>`;
}
Object.assign(A,{
  rseGroup(v){
    const s=UI.rse;
    if(s.tab==='p'){
      if(v==='pitch'&&rseGroup(s)!=='pitch'){ s.prevPos=s.pos; s.pos='P'; }
      else if(v!=='pitch'&&rseGroup(s)==='pitch'&&s.pos==='P')s.pos=s.prevPos||'';
    }
    (s.groups??={})[s.tab]=v; s.page=0; s.sel={}; s.sort=null;
    if(s.tab==='s')s.pos=v==='pitch'?'P':v==='bat'?'B':'';
    render();
  },
  rseJump(v){ const [t,i]=String(v).split(':'); rseShowRow(UI.rse,t,+i); },
  rseBack(v){
    const s=UI.rse;
    if(s?.tool){ rseToolClose(s); render(); return; }
    if(s?.detail){ A.rseDetail('0'); return; }
    if(s?.work)return A.rseWork();
    if(s?.dirty&&!confirm('저장하지 않은 변경이 있습니다. 변경을 버리고 나갈까요?'))return;
    UI.rse=null; UI.rsGuide=false; A.tsGo(v);
  }
});
/* QC 12-17 #5: the auto marker is per cell. A typed rating of a player who got other cells computed stays plain. */
function rseAutoMark(s,head,row,h,v){
  if(s.tab!=='p'||!s.auto||String(v)===''||!Object.values(EDR_RL).includes(h))return false;
  const key=JSON.stringify([exlText(row[head.indexOf('이름')]),exlDate(exlText(row[head.indexOf('생년월일')]))])+'|'+h;
  return !!s.auto[key]&&!s.autoOff?.[key];
}
/* The same controls work in a spreadsheet and a narrow, keyboard-friendly form.
   Editing a value must not replace the grid on blur (it would swallow the next tap). */
function rseInput(s,head,row,i,c){
  const h=head[c]||'', v=row[c]??'', l=rseListOf(s,h,row);
  const name=exlText(row[head.indexOf('이름')]??row[head.indexOf('구단명')]??row[0]);
  const label=esc(name+' '+h), key=i+':'+c, img=rseImgCol(s,h,row);
  if(img){
    const src=rseImg(s,v), title=esc((s.tab==='m'?'리그 로고':h)+(src?' 바꾸기':' 올리기'));
    const badgeId=exlText(row[head.indexOf('id')]);
    const empty=String(v)?'<span>?</span>':s.tab==='c'&&h==='로고'&&/^\d+$/.test(badgeId)?`<span class="rse-def">${badge(+badgeId,24,null)}</span>`:'<span>+</span>';
    return `<label class="rse-ph${h==='구장 전경'?' rse-park':''}" title="${title}">${src?`<img src="${esc(src)}" alt="">`:empty}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-rse-img="${key}" aria-label="${label} 올리기"></label>${String(v)?`<button class="lnk small rse-imgx" data-a="rseImgDel" data-v="${key}" aria-label="${label} 지우기">×</button>`:''}${s.tab==='m'?`<span class="small muted"> ${title}</span>`:''}`;
  }
  if(s.tab==='m'&&c===1&&row[0]===RS_KEYS.y)return rsYearPicker('data-rse-season',v,'시작 시즌 변경');
  if(s.tab==='m'&&c===1&&[RS_KEYS.champ,RS_KEYS.runner].includes(row[0])){
    const clubs=rseClubs(s);
    if(v&&!clubs.includes(v))clubs.unshift(v);
    return rsxSelect('data-rse="'+key+'"',[['','지정 안 함'],...clubs],v,(rsSettings(s.sheets).y-1)+'년 '+row[0]);
  }
  if(s.tab==='a'&&(h==='수상'||h==='부문'))return rsxSelect('data-rse="'+key+'"',h==='수상'?['MVP','골든글러브',...RS_MEDAL_MORE.map(x=>x[1])]:[['','해당 없음'],...RS_MEDAL_POS],v,h);
  if(rseLocked(s,h,c,row,head))return `<span class="rse-k">${esc(String(v))||'—'}</span>`;
  if(s.tab==='p'&&/^구종 [1-6]$/.test(h)){
    const options=[['','선택'],...PITCHES_ALL,'없음',...(h==='구종 1'?['자동']:[])];
    if(v&&!options.includes(v))options.push(v);
    return rsxSelect('data-rse="'+key+'"',options,v,name+' '+h);
  }
  if(s.tab==='p'&&h==='겸업 진로'){
    const pitch=['P','SP','RP'].includes(rsInPos(row[head.indexOf('포지션')]));
    return rseWorldChoice(key,[['','사용 안 함'],...(pitch?['이도류','투수']:['타자'])],v,name+' '+h);
  }
  if(s.tab==='p'&&h==='겸업 수비 위치')return rseWorldChoice(key,[['','기본 1B'],...RSE_POS],v,name+' '+h);
  if(rseWorldTab(s.tab)){
    const select=rseWorldInput(s,head,row,h,key,v,name);
    if(select)return select;
  }
  if(s.tab==='p'&&h===RS_STYLE_MODE[1]){
    const modes=[['','기존 방식'],['직접','직접'],['추천','기록 추천']];
    if(v&&!modes.some(([k])=>k===v))modes.push([v,v]);
    return rsxSelect('data-rse="'+key+'"',modes,v,name+' '+h);
  }
  if(s.tab==='p'&&h==='특성')return `<button type="button" class="btn small rse-sty" data-a="rseSty" data-v="${key}" aria-label="${label} 고르기">${esc(String(v))||'고르기'}</button>`;
  /* owner 12-16: fixed-choice fields are dropdowns (a datalist shows nothing on iPhone Safari). An off-list value stays as its own option. */
  if(s.tab!=='m'&&(Object.hasOwn(RSE_LISTS,h)||l==='rse-l-club')){
    const list=l==='rse-l-club'?[...rseClubs(s),...(s.tab==='p'?['소속 없음']:[])]:RSE_LISTS[h], raw=String(v), hit=list.find(x=>String(x).toUpperCase()===raw.toUpperCase()), cur=hit??raw;
    const options=[['','선택'],...list.map(String)]; if(cur&&!hit)options.push(cur);
    return rsxSelect('data-rse="'+key+'"',options,cur,name+' '+h);
  }
  const width=({'사진 파일명':12,'이름':6,'구단':8,'구단명':9,'그해 구단':8,'구장명':12,'값':22,'생년월일':7.6,'투타':4.8,'약칭':5,'항목':10,'우승 연도':16,'출신 학교':9})[h]||(rseColorField(h)?6.8:h.length>3?5:3.8);
  const au=rseAutoMark(s,head,row,h,v);
  const color=rseColorField(h)?`<input type="color" value="${/^#[\da-f]{6}$/i.test(String(v))?v:'#202c3c'}" data-rse-color="${key}" aria-label="${label} 고르기">`:'';
  // The native placeholder must still be there when a filled input is cleared without a redraw.
  const auto=s.tab==='p'&&(h===RS_FRAN_COL[1]||h===exlRxLabel('vl')||h===exlRxLabel('vr')||[...RS_AUTO_B,...RS_AUTO_P].some(k=>h===EDR_RL[k]));
  const attr=`data-rse="${key}" aria-label="${label}" autocomplete="off" spellcheck="false"${auto?' placeholder="자동"':''}`;
  // Preserve line breaks in a pasted repertoire, including after further edits.
  if(s.tab==='s'&&h===EXL_SEASON_MIX[1])return `<textarea ${attr} rows="${s.detail?3:2}" class="rse-mix" placeholder="직구 60% 147.3, 슬라이더 40% 133.5" title="${esc(EXL_SEASON_MIX[2])}">${esc(String(v))}</textarea>`;
  if(s.tab==='m'&&row[0]===RS_KEYS.desc)return `<textarea ${attr} maxlength="300" rows="2">${esc(String(v))}</textarea>`;
  const decimal=EXL_PITCH_HEADERS.has(h)||RSE_RX_FIELD.has(h)||Object.values(EDR_RL).includes(h)||['잠재력','WAR','이닝'].includes(h);
  const mode=decimal?'decimal':typeof v==='number'||['등번호','키','몸무게','연봉','전역 연도','전역 월','현 구단 1군 시즌'].includes(h)?'numeric':'';
  return `${color}<input ${attr}${au?' class="rse-auto" title="기록으로 정한 능력치"':''} value="${esc(String(v))}" style="width:${width+(l?1.8:0)}em"${l?` list="${l}"`:''}${mode?` inputmode="${mode}"`:''}>`;
}
function rseUpdateTitle(s,sh,row){
  const title=document.querySelector('[data-rse-title]'), hint=document.querySelector('[data-rse-who]');
  if(title)title.textContent=exlText(row[sh[0].indexOf(s.tab==='c'?'구단명':'이름')])||'상세 편집';
  if(hint)hint.textContent=[row[sh[0].indexOf('구단')],row[sh[0].indexOf('보직')],(s.detail+1)+'행'].filter(Boolean).join(' · ');
}
function rseDetailView(s){
  const i=s.detail,{sh,head,idx}=rseRows(s),row=sh[i], at=idx.indexOf(i);
  const name=exlText(row[head.indexOf(s.tab==='c'?'구단명':'이름')]), done=new Set();
  const groups=RSE_GROUPS[s.tab].filter(([g])=>s.tab!=='f'||['base',rseRole(row[head.indexOf(RS_SLOT)])].includes(g));
  const fieldsets=groups.map(([g,l])=>{
    const cols=rseColumns({...s,groups:{[s.tab]:g}},head).filter(c=>!done.has(c)&&!rseLocked(s,head[c],c,row,head));
    for(const c of cols)done.add(c);
    if(!cols.length)return '';
    const fields=`<div class="rse-fields">${cols.map(c=>`<div class="rse-field${s.tab==='s'&&head[c]===EXL_SEASON_MIX[1]?' rse-mix-field':''}"><span>${esc(head[c])}${head[c]==='연봉'?' (백만 원)':''}</span><div>${rseInput(s,head,row,i,c)}</div></div>`).join('')}</div>`;
    if(s.tab==='p'&&g==='ability')return `<fieldset><legend>${l}</legend>${rseRecentBox()}${fields}</fieldset>`;
    if(s.tab==='p'&&['pitch','dual','mind','extra','pick'].includes(g)){
      const help={pick:'지명 당시 구단과 순번을 기록합니다. 등록일과 FA 자격은 바뀌지 않습니다. 메이저 선호도는 0~100이며 비우면 성격을 따릅니다. 의향이 높고 해외 진출이 가까운 선수는 AI가 먼저 트레이드를 제안하지 않습니다.',pitch:RSE_PITCH_HINT,dual:'이도류는 주 포지션을 SP 또는 RP로 정하고 반대쪽 타격 능력을 넣습니다. 투수 전념이나 타자 전념도 반대쪽 능력을 보관합니다.',mind:RSE_MIND_HINT,extra:RSE_EXTRA_HINT}[g];
      return `<details class="rse-special" data-rse-special="${g}"${rseGroup(s)===g||g==='dual'&&row[head.indexOf('겸업 진로')]?' open':''}><summary>${l}</summary><p class="small muted">${help}</p>${fields}</details>`;
    }
    return `<fieldset><legend>${g==='all'?'그 외':l}</legend>${fields}</fieldset>`;
  }).join('');
  let history=s.tab==='c'?Object.keys(RS_HERITAGE).map(k=>rseHeritageView(s,k)).join(''):'';
  if(s.tab==='p'){
    const stats=s.sheets.기록, H=rseHead(stats), key=rsRowKey(head,row), items=stats.map((r,n)=>n&&rsRowKey(H,r)===key?`<button class="btn small" data-a="rseHistory" data-v="${n}">${esc(r[H.indexOf('구분')])} ${esc(r[H.indexOf('리그')])} · ${esc(r[H.indexOf('그해 구단')]||name)}</button>`:'').join('');
    const awards=s.sheets.수상||[], cols=rseHead(awards), data=k=>exlText(row[head.indexOf(k)]);
    const medals=awards.slice(1).filter(r=>!!data('생년월일')&&['이름','생년월일'].every(k=>data(k)===exlText(r[cols.indexOf(k)]))).map(r=>['연도','수상','부문','수상 구단'].map(k=>esc(exlText(r[cols.indexOf(k)]))).filter(Boolean).join(' '));
    history=`<fieldset><legend>시작 전 수상</legend><div class="row">${medals.map(l=>`<span class="small">${l}</span>`).join('')}<button class="btn small" data-a="rseAwardAdd" data-v="mvp">+ 리그 MVP</button><button class="btn small" data-a="rseAwardAdd" data-v="gg">+ 골든글러브</button></div></fieldset>
      <fieldset><legend>시즌 기록</legend><div class="row">${items}<button class="btn small" data-a="rseHistory" data-v="new">+ 기록 추가</button></div></fieldset>`;
  }
  return `<div class="row rse-head"><h2 class="ts-h" data-rse-title>${esc(name||'상세 편집')}</h2><span class="small muted" data-rse-who>${esc(row[head.indexOf('구단')]||'')} ${esc(row[head.indexOf('보직')]||'')} · ${i+1}행</span>
    <div class="rse-acts">${s.tab==='a'?'<button class="btn small" data-a="rseAwardDrop">수상 삭제</button>':''}${s.tab==='f'&&row[head.indexOf(RS_SLOT)]==='candidate'?'<button class="btn small" data-a="rseDropCandidate">후보 삭제</button>':''}${s.tab==='p'?'<button class="btn small" data-a="rsePasteHistory">기록 붙여넣기</button>':''}<button class="btn small" data-a="rseDetail" data-v="${idx[at-1]}"${at<=0?' disabled':''}>이전</button><button class="btn small" data-a="rseDetail" data-v="${idx[at+1]}"${at<0||at>=idx.length-1?' disabled':''}>다음</button>
    <button class="btn small primary" data-a="rseDetail" data-v="0">${s.fromPlayer?'선수로 돌아가기':s.simple?'수정 완료':'표로 돌아가기'}</button></div></div>
    <div class="rse-form ui-scroll">${s.msg?`<p role="status" class="rse-msg small${s.bad?' bad':''}">${esc(s.msg)}</p>`:''}${fieldsets}${history}</div>${rseLists(s)}${rseStyView(s)}`;
}
Object.assign(A,{
  rseDetail(v){
    const s=UI.rse, last=s.detail;
    s.detail=+v||null;
    s.msg='';
    if(!s.detail){
      if(s.fromPlayer){ s.tab='p'; s.detail=s.fromPlayer; s.fromPlayer=null; }
      const at=rseRows(s).idx.indexOf(last);
      if(at>=0)s.page=Math.floor(at/RSE_PAGE);
    }
    render();
    if(!s.detail&&s.work&&s.workReturn){
      const {key,top}=s.workReturn; s.workReturn=null;
      const gap=[...document.querySelectorAll('.rsw-gap')].find(el=>el.dataset.gap===key);
      if(gap){
        gap.open=!!gap.querySelector('button');
        gap.querySelector('.ui-scroll').scrollTop=top;
        gap.scrollIntoView({block:'nearest'});
      }
    }else if(!s.detail)rseScrollTo(last); else window.scrollTo(0,0);
  },
  rseAwardDrop(){
    const s=UI.rse;
    if(s?.tab!=='a'||!s.detail||s.saving)return;
    rseSnap(s);
    rseSheet(s).splice(s.detail,1);s.sel={};rseTouched(s);
    A.rseDetail('0');
  },
  rseHistory(v){
    const s=UI.rse,P=s.sheets.선수,row=P[s.detail], S=s.sheets.기록;
    if(v==='new'){
      rseSnapMany(s,['기록']);
      const get=h=>exlText(row[P[0].indexOf(h)]), prev=rsSettings(s.sheets).y-1;
      const o={'이름':get('이름'),'생년월일':get('생년월일'),'구단':get('구단'),'역할':['P','SP','RP'].includes(get('포지션'))?'투수':'타자','구분':prev,'리그':'1군','그해 구단':get('구단')};
      const used=new Set(S.slice(1).filter(r=>rsRowKey(S[0],r)===rsRowKey(P[0],row)).map(r=>exlText(r[S[0].indexOf('구분')])));
      while(used.has(String(o.구분))&&o.구분>EXL_STAT_Y0)o.구분--;
      S.push(S[0].map(h=>o[h]??'')); v=S.length-1; rseTouched(s);
    }
    s.fromPlayer=s.detail; s.tab='s'; s.detail=+v; s.msg=''; render(); window.scrollTo(0,0);
  }
});
