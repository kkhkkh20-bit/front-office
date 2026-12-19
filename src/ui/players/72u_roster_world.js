/* One overseas tab reuses the workbook grid, undo and file storage. */
const rseWorldTab=t=>['w','x','z'].includes(t);
const rseTopTab=t=>rseWorldTab(t)?'w':t;
function rseWorldBar(s){
  const add=s.tab==='x'?'해외 선수 추가':'기록 추가', n=Object.values(s.sel).filter(Boolean).length;
  const hint={
    w:'구단명·약칭·별칭·구장명과 로고 색·그림을 고치면 순위표·구단 화면·해외 구단 교류에 함께 표시됩니다. 빈칸은 지금 값 그대로입니다. 미국 1부와 트리플A의 번호가 같으면 모구단과 산하 구단입니다.',
    x:s.groups?.x==='contract'?'이전 구단이 있으면 진출 구분을 선택하세요. 포스팅은 원소속 구단이 보류권을 갖습니다. 해외 FA는 원소속과 먼저 협상하고 결렬되면 다른 구단도 계약할 수 있습니다.':'리그와 구단을 고르고, 산하 팀이라면 시작 등급을 지정하세요. AA 이하는 소속만 표시합니다. 현재 능력은 능력 탭에서 조정할 수 있습니다.',
    z:'선수 이름·생년월일로 연결합니다. 시작 시즌 이전 기록을 구단·등급별로 한 줄씩 적으세요. 투수는 1이닝이 아웃 3개입니다.'
  }[s.tab];
  return `<div class="row rse-bar">
    <div class="seg itabs" aria-label="해외 편집">${[['w','구단'],['x','선수'],['z','시즌 기록']].map(([k,l])=>`<button data-a="rseTab" data-v="${k}" aria-pressed="${s.tab===k}" class="${s.tab===k?'on':''}">${l}</button>`).join('')}</div>
    <input data-rse-f="q" value="${esc(s.q)}" placeholder="구단·선수 찾기" aria-label="해외 표에서 찾기" autocomplete="off">
    ${s.tab==='w'?'':`<span class="rse-bulk"><button class="btn small" data-a="rseAdd">${add}</button><button class="btn small" data-a="rseDel"${n?'':' disabled'}>선택 삭제</button></span>`}
    </div><p class="small muted rse-hint">${hint}</p>`;
}
function rseWorldFields(tab,g,h){
  const key=['이름','생년월일'];
  return (tab==='x'?{
    base:[...key,'사진','리그','구단 번호','시작 등급','산하 구단','포지션','투타','현재 능력'],
    contract:['이름','이전 구단','진출 구분','진출 시즌','계약 종료','연봉(만 달러)','국내 1군 시즌'],
    bio:[...key,'국적','출신 학교','신장','체중','병역'],
    pick:[...key,...RS_CAREER_COLS.slice(0,5).map(([,label])=>label)],
    mind:[...key,...Object.values(EDR_PERS).map(([label])=>label)],
    ratings:['이름','포지션','현재 능력','잠재력',...Object.values(EDR_RL)]
  }:{
    base:[...key,'시즌','역할','등급','구단 번호','소속','경기'],
    bat:['이름','시즌','등급','경기',...Object.keys(RS_INTL_H).filter(k=>RS_INTL_H[k] in ZB)],
    pitch:['이름','시즌','등급','경기',...Object.keys(RS_INTL_H).filter(k=>RS_INTL_H[k] in ZP)]
  })[g]||h;
}
function rseAddWorld(s,set){
  const y=rsSettings(s.sheets).y;
  if(s.tab==='x'){
    set('리그','MLB');set('구단 번호','1');set('포지션','CF');set('투타','우투우타');
    set('진출 시즌',y);set('계약 종료',y);set('현재 능력',45);
  }else{set('시즌',y-1);set('역할','타자');set('등급','MLB');}
}
function rseWorldChoice(key,list,v,name){
  const value=String(v??'');
  if(!list.some(k=>(Array.isArray(k)?k[0]:k)===value))list=[value,...list];
  return rsxSelect('data-rse="'+key+'"',list,value,name);
}
function rseWorldInput(s,head,row,h,key,v,name){
  const get=h=>exlText(row[head.indexOf(h)]);
  const lg=get('리그')||get('등급');
  const league=OVL_LGS.includes(ovlKey(lg))?ovlKey(lg):'MLB';
  const levels=[...new Set(Object.values(RS_INTL_LEVELS).flat())];
  let list;
  if(h==='리그')list=Object.keys(RS_INTL_LEVELS);
  if(h==='시작 등급')list=[['','주 리그'],...(RS_INTL_LEVELS[league]||[])];
  if(h==='등급')list=['1군',...levels,...RS_INTL_INFO];
  if(h==='구단 번호'){
    if(lg==='1군'||RS_INTL_INFO.includes(lg))return '<span class="rse-k">소속 입력</span>';
    const clubs=s.sheets.해외구단||[], header=rseHead(clubs);
    list=[['','선택'],...clubs.slice(1).filter(r=>r[header.indexOf('리그')]===league).map(r=>{
      const number=String(r[header.indexOf('구단 번호')]), title=r[header.indexOf('구단명')]||r[header.indexOf('기본 이름')];
      return [number,number+' · '+title];
    })];
  }
  if(h==='이전 구단')list=[['','국내 경력 없음'],...rseClubs(s)];
  if(h==='진출 구분')list=[['','진출 경로 선택'],...RS_INTL_WAYS];
  if(h==='병역')list=[['','미지정'],'군필','미필','면제'];
  if(h==='역할')list=['타자','투수'];
  if(h==='포지션')list=['SP','RP',...RSE_POS];
  if(h==='투타')list=RSE_LISTS.투타;
  if(['리그','등급','시작 등급','진출 구분'].includes(h))list=list.map(k=>Array.isArray(k)?k:[k,lgName(k)]);
  return list?rseWorldChoice(key,list,v,name+' '+h):'';
}
function rseWorldRenameClub(s,old,v){
  for(const k of ['해외선수','해외기록']){
    const rows=s.sheets[k];if(!rows?.length)continue;
    const h=rseHead(rows), c=h.indexOf(k==='해외선수'?'이전 구단':'소속');
    if(c<0)continue;
    for(const row of rows.slice(1))if(row[c]===old&&(k==='해외선수'||row[h.indexOf('등급')]==='1군'))row[c]=v;
  }
}
function rseWorldLink(s,row,change){
  // Rebranding/moving a player must not change the club they won with.
  // Deleting a player leaves the historical award intact.
  if(change&&s.sheets.수상){
    const a=s.sheets.수상, c=rseHead(a), from=rseHead(rseSheet(s));
    for(const r of a.slice(1))if(['이름','생년월일'].every(k=>!!row[from.indexOf(k)]&&exlText(row[from.indexOf(k)])===exlText(r[c.indexOf(k)]))){
      for(const k of ['이름','생년월일'])if(Object.hasOwn(change,k))r[c.indexOf(k)]=change[k];
    }
  }
  for(const group of s.tab==='p'?['수비기록','해외기록']:['해외기록']){
  const rows=s.sheets[group];
  if(!rows?.length)continue;
  const h=rseHead(rseSheet(s)), cols=rseHead(rows);
  const same=r=>['이름','생년월일'].every(k=>!!row[h.indexOf(k)]&&exlText(row[h.indexOf(k)])===exlText(r[cols.indexOf(k)]));
  if(!change)s.sheets[group]=rows.filter((r,i)=>!i||!same(r));
  else for(const r of rows.slice(1))if(same(r))for(const [k,v] of Object.entries(change))r[cols.indexOf(k)]=v;
  }
}

function rsWorldSummary(p){
  const parts=[['이도류',p.twoWay,'명'],['겸업',p.two,'명'],['구장 전경',p.parkN,'곳'],['구단 연혁',p.storyN,'건'],['구단 연도 성적',p.yearN,'줄'],['포스트시즌 시리즈',p.seriesN,'건'],['해외 구단 역사',p.ovN,'줄'],['구단 인물',p.iconN,'명'],['영구결번',p.retiredN,'개'],['해외 구단',p.aliasN,'곳'],['해외 구단 로고',p.ovLogoN,'곳'],['학교',p.schoolN,'곳'],['해외 선수',p.abroadN,'명'],['해외 기록',p.abroadStats,'건'],['지명·입단',p.picks,'명'],['지명 기반 잠재력',p.pickPot,'명'],['지명이력',p.pastN,'건'],['은퇴 인물',p.pastPeopleN,'명'],['옛 구단',p.pastClubN,'곳'],['수비 기록',p.fieldN,'건'],['수상',p.medalN,'건'],['메이저 선호도',p.mlbCount,'명'],['감독 후보',p.candidates,'명'],['성격 기본값',p.mindN,'명']];
  const labels=parts.filter(([,n])=>n>0).map(([label,n,unit])=>label+' <b>'+n+'</b>'+unit);
  return labels.length?'<p class="small rs-bulk">'+labels.join(' · ')+'</p>':'';
}
function rsIntlTeam(a){
  const r=a.rsSource;
  const parent=ovqTeamBtn(a.lg,a.ci,ovlNm(a.lg,a.ci));
  if(r.level===a.lg)return parent;
  const sub=r.level==='AAA'?ovqTeamBtn('AAA',a.ci,ovlNm('AAA',a.ci)):esc(r.affiliate);
  return (sub?sub+' · ':'')+esc(r.level)+' <span class="small muted">('+parent+' 산하)</span>';
}
function rsIntlHistory(id,abroad=false){
  if(!G?.rsIntl||!id)return '';
  let intro='';
  if(abroad){
    const source=G.rsIntl.players?.find(o=>o.id===id);
    const medals=rsAwardRows(G).filter(o=>o.id===id).map(o=>o.y+' '+(o.k?rsMedalLabel(o):o.pos?'골든글러브('+o.pos+')':'MVP'));
    const draft=source&&rsDraftText({rsDraft:{y:source['지명 연도'],club:source['지명 구단'],kind:source['지명 방식'],round:source['지명 라운드'],no:source['전체 순번']}});
    if(draft||medals.length)intro='<div class="small" style="overflow-wrap:anywhere">'+esc([draft,...medals].filter(Boolean).join(' · '))+'</div>';
  }
  const rows=(G.rsIntl.stats||[]).filter(h=>h.id===id&&(abroad?true:h.등급!=='1군')).sort((a,b)=>b.시즌-a.시즌);
  if(!rows.length)return intro;
  const title=abroad?'입단 전 기록과 하위 리그':'해외 리그 기록';
  const body=rows.map(h=>{
    const l=h.등급, k=ovlKey(l), team=h.소속||(OVL_LGS.includes(k)?ovlNm(l,+h['구단 번호']-1):'');
    const line=h.역할==='투수'?
      ipStr(+h['아웃 수']||0)+'이닝 · ERA '+(+h['아웃 수']?(+h.자책*27/+h['아웃 수']).toFixed(2):'—')+' · '+(h.삼진||0)+'삼진':
      (h.타석||0)+'타석 · 타율 '+(+h.타수?fmt3(+h.안타/+h.타수):'—')+' · '+(h.홈런||0)+'홈런';
    return `<tr><td>${esc(String(h.시즌))}</td><td>${esc(l)}</td><td>${esc(team)}</td><td>${esc(h.경기)}</td><td>${esc(line)}</td></tr>`;
  }).join('');
  return intro+`<details class="small"${abroad?'':' open'}><summary>${title} · 시작 전 ${rows.length}건</summary>${(typeof colTableWrap==='function'?colTableWrap:h=>`<div class="tw">${h}</div>`)(`<table class="tbl"><thead><tr><th>시즌</th><th>등급</th><th>구단</th><th>경기</th><th>기록</th></tr></thead><tbody>${body}</tbody></table>`)}</details>`; /* cafe 12-20: sideways scroll, sticky 시즌, no pager */
}
