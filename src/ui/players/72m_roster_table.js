/* Import external player tables without treating the file as a trusted workbook.
   The draft stays untouched through mapping, validation and the sandbox preview. */
const RS_TABLE_BYTES=16*1024*1024;
function rseToolClose(s){
  const t=s.tool;
  if(t?.urls)for(const url of t.urls)URL.revokeObjectURL(url);
  s.tool=null;
  window.scrollTo(0,0);
}
function rseToolView(s){
  const t=s.tool;
  if(t.type==='traits')return rseTraitsView(s,t);
  const steps=t.ai?['AI 요청·답변','열·구단 연결','변경 확인']:t.who?['표 붙여넣기','열 연결','기록 확인']:t.type==='teams'?['로스터 선택','구단 선택','변경 확인']:t.type==='table'?['표 입력','열·구단 연결','변경 확인']:['사진 선택','연결 확인','사진 적용'];
  return `<div class="row rse-head"><h2 class="ts-h">${t.ai?'AI로 만들기':t.who?esc(t.who.name)+' 기록':t.type==='teams'?'구단 주고받기':t.type==='table'?'선수 표 가져오기':'사진 한꺼번에 넣기'}</h2>
    <ol class="fdsteps">${steps.map((k,i)=>`<li class="${i<t.step?'done':i===t.step?'on':''}">${k}</li>`).join('')}</ol></div>
    ${t.error?`<p role="alert" class="bad rsx-error">${esc(t.error)}</p>`:''}
    ${t.type==='teams'?rseTeamsView(s,t):t.type==='table'?rseTableView(s,t):rsePictureView(s,t)}`;
}
function rsExampleTable(y,club){
  return [['Name','Team','DOB','Position','Throws','Bats','Season','G','PA','H','HR','IP','SO','ER'],
      ['예시준',club,(y-23)+'-08-03','유격수','R','L',y-1,82,268,73,8,'',52,''],
      ['예민호',club,(y-25)+'-05-16','SP','R','R',y-1,24,'','','','128.2',118,51]];
}
function rsxSelect(attr,values,selected,label){
  const options=values.map(v=>{
    const [key,text]=Array.isArray(v)?v:[v,v];
    return `<option value="${esc(key)}"${key===selected?' selected':''}>${esc(text)}</option>`;
  });
  return `<select ${attr} aria-label="${esc(label)}">${options.join('')}</select>`;
}
const rsxBack=label=>`<button class="btn" data-a="rseToolBack">${label||'취소'}</button>`;
function rsxFile(label,attr){
  return `<label class="btn rsx-file">${label}<input type="file" ${attr} aria-label="${label}"></label>`;
}
const RS_TASKS_ALL='*';
function rseSheetPicker(t){
  if(!t.work||t.work.names.length<2)return '';
  const names=t.work.names.map(n=>[n,n]);
  if(t.work.batch)names.unshift([RS_TASKS_ALL,'작업한 시트 모두']);
  return `<label class="rsx-sheet"><span>엑셀 시트</span>${rsxSelect('data-rsx-sheet',names,t.sheet,'엑셀 시트')}</label>`;
}
function rseTableLibrary(s,t){
  const notice=rsLibNotice(t,'rseTableRetry');
  const list=(t.lib||[]).filter(r=>r.id!==s.libId&&r.players&&r.y===s.y);
  if(!list.length)return notice;
  const options=list.map(r=>[r.id,[r.title,r.ver&&'v'+r.ver,r.author,hubDay(r.added)].filter(Boolean).join(' · ')]);
  return `${notice}<label class="rsx-sheet"><span>내 로스터</span>${rsxSelect('data-rsx-lib',[['','저장한 명단에서 가져오기'],...options],'','저장한 명단에서 가져오기')}</label>`;
}
async function rseTableList(s,t){
  if(t.libLoading)return;
  t.libLoading=true;
  const token={};
  const rows=await rsLibRows(t.lib,token);
  if(UI.rse!==s||s.tool!==t)return;
  t.libLoading=false; t.libFailed=!!token.failed; t.lib=rows;
  // Replace only the picker. A retry must leave pasted data and focus alone.
  const el=document.querySelector('[data-rsx-library]');
  if(el)el.innerHTML=rseTableLibrary(s,t);
}
function rseHistoryInput(s,t){
  const w=t.who, example=w.pitch?['경기','이닝','자책점','삼진','WAR']:['경기','타석','안타','홈런','WAR'];
  const sample=w.pitch?[26,'145.1',52,117,3.4]:[102,390,110,12,2.7];
  const year=rsSettings(s.sheets).y-1;
  return `<div class="rsx-columns ui-scroll">
    <section class="card rsx-entry"><h3 class="sec">${esc(w.club)} · ${esc(w.name)} · ${esc(w.birth)}</h3>
    <p>이 선수의 기록만 첫 줄의 열 이름과 함께 복사해 주세요. 선수 이름과 생년월일은 생략할 수 있습니다.</p>
    <textarea data-rsx-text rows="10" aria-label="선수 기록 붙여넣기" spellcheck="false" placeholder="${['시즌',...example].join('&#9;')}&#10;${[year,...sample].join('&#9;')}">${esc(t.text)}</textarea></section>
    <aside class="card rsx-info ui-scroll"><h3 class="sec">${w.pitch?'투수':'타자'} 기록 입력</h3>
      <p>경기와 ${w.pitch?'이닝':'타석'}이 필요합니다. 구단은 그 시즌의 소속으로 읽습니다.${w.pitch?' 이닝은 145.1 또는 145 1/3처럼 적습니다.':''}</p>
      <b>연도별로 붙여넣기</b><p>시즌 열에 ${year}처럼 연도를 적습니다. 모든 시즌을 입력했다면 통산은 자동으로 합산됩니다.</p>
      <b>통산만 넣거나 최근 시즌을 함께 넣기</b><p>통산 행의 시즌 칸은 비우거나 통산으로 적습니다. 통산에는 별도로 적은 1군 시즌도 포함해 주세요.</p>
      <p class="small muted">새 기록을 확인한 뒤 적용할 수 있습니다. 연봉과 구종, 다른 선수의 기록은 유지됩니다.</p></aside></div>
    <div class="rsx-foot">${rsxBack()}<button class="btn primary" data-a="rseParse">열 연결하기</button></div>`;
}
function rseHistoryPreview(t){
  const [head,...rows]=t.plan.history, fixed=['구분','리그','그해 구단','경기',t.who.pitch?'이닝':'타석'];
  const keys=[...fixed,...head.slice(3).filter((k,i)=>k!=='역할'&&!fixed.includes(k)&&rows.some(r=>exlText(r[i+3])))];
  const cell=(r,i,k)=>{
    const c=head.indexOf(k), old=t.plan.previous[i], before=exlText(old?.[c]), after=exlText(r[c]);
    const changed=before&&before!==after&&!['구분','그해 구단','리그'].includes(k);
    const value=after||(k==='그해 구단'&&r[head.indexOf('구분')]!=='통산'?t.who.club:'—');
    return changed?`<td><span class="muted small">${esc(before)} → </span><b>${esc(value)}</b></td>`:`<td>${esc(value)}</td>`;
  };
  return `<div class="rsx-maps ui-scroll"><table class="tbl rsx-history"><thead><tr>${keys.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>
    ${rows.map((r,i)=>`<tr>${keys.map(k=>cell(r,i,k)).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}
// claimTeam randomizes morale on appointment. When merging traits from
// a complete save snapshot, avoid hundreds of incidental changes by default.
// Editable worksheets and full-roster starts keep their original behavior.
const rseMoraleChoice=t=>t.work?.snapshot&&t.sheet==='선수'&&['mind','details'].includes(t.mode)&&t.map.includes('사기');
const rseTableMap=t=>rseMoraleChoice(t)&&!t.morale?t.map.map(k=>k==='사기'?'':k):t.map;
function rseTableView(s,t){
  if(!t.step&&t.ai)return rseAiInput(s,t);
  if(!t.step&&t.who)return rseHistoryInput(s,t);
  if(!t.step)return `<div class="rsx-columns ui-scroll">
    <div class="card rsx-entry"><h3 class="sec">첫 줄에 열 이름을 넣어 주세요</h3>
      <p class="small muted">스프레드시트의 표를 복사해 붙여넣거나 다른 야구 게임에서 내보낸 CSV·TSV·엑셀을 엽니다.</p>
      ${rseSheetPicker(t)}<textarea data-rsx-text aria-label="선수 표 붙여넣기" rows="10" spellcheck="false" placeholder="이름&#9;생년월일&#9;포지션&#9;구단&#10;예시준&#9;2001-08-03&#9;유격수&#9;가상 구단">${esc(t.text)}</textarea>
      <div class="row">${rsxFile('표 파일 열기','data-rsx-file accept=".xlsx,.csv,.tsv,.txt,.zip,.fopatch"')}<button class="btn" data-a="rseExample">가상 예시 넣기</button><button class="btn" data-a="rseAi">AI로 만들기</button></div>
      <div data-rsx-library>${rseTableLibrary(s,t)}</div></div>
    <aside class="card rsx-info ui-scroll"><h3 class="sec">명단을 이미 만들었다면</h3>
      <p>${esc(s.club||'전체 구단')}의 이름·구단·생년월일을 미리 적은 엑셀입니다. 타자·투수 기록, 등록·병역, 구종·성격, 사진 연결, 선수 추가 중 필요한 칸만 채워 다시 여세요.</p>
      <div class="row"><button class="btn primary" data-a="rseWorkBook">작업용 엑셀 받기</button><button class="btn small" data-a="rseCsv">선수 CSV 받기</button></div>
      <b>새 선수 추가</b><p>이름·생년월일·포지션은 필수입니다. 구단은 다음 단계에서 고를 수도 있습니다. 새 선수의 빈 능력치는 게임이 정합니다.</p>
      <b>기록만 붙여넣기</b><p>이름·경기와 타자의 타석 또는 투수의 이닝을 적습니다. 동명이인은 구단이나 생년월일을 더 적어 구분하세요.</p>
      <p class="muted small">엑셀과 로스터 ZIP은 읽을 시트를 고릅니다. 게임 안에서 고친 내용은 저장한 사본의 선수 시트에서 가져오세요. 한 번에 표 10,000행, 16MB까지 읽습니다.</p></aside></div>
    <div class="rsx-foot">${rsxBack()}<button class="btn primary" data-a="rseParse">열 연결하기</button></div>`;
  if(t.step===2)return rsePlanView(t);
  if(t.mode==='work')return `<div class="rsx-columns ui-scroll"><div class="card rsx-info">
    <h3 class="sec">${esc(t.file)}</h3>${rseSheetPicker(t)}
    <p>선수를 먼저 추가한 뒤 작성한 내용만 반영합니다. 이름·구단·생년월일만 남은 줄은 건너뜁니다.</p>
    <div class="rsx-maps ui-scroll"><table class="tbl"><thead><tr><th>시트</th><th>입력할 항목</th></tr></thead><tbody>
      ${RS_IN_TASKS.map(([k],i)=>`<tr><td>${k}</td><td>${['이름·구단·생년월일·포지션','경기·타석과 타격 기록','경기·이닝과 투구 기록','정식·육성, 병역과 전역 연도','성격, 평균 구속과 구종별 완성도·비율','사진 파일명 또는 원본 사진 번호'][i]}</td></tr>`).join('')}
    </tbody></table></div></div>
    <aside class="card rsx-info"><h3 class="sec">기록의 기준</h3><p>구분을 비우면 1군 통산으로 읽습니다. 시즌별 기록은 구분에 연도를 적습니다. 같은 선수의 시즌 기록을 통산에서도 포함해 주세요.</p>
      <p class="small muted">시트 하나만 골라 열을 직접 연결할 수도 있습니다. 기존 명단과 사진은 유지합니다.</p></aside></div>
    <div class="rsx-foot">${rsxBack('표 다시 입력')}<button class="btn primary" data-a="rsePlan">변경 확인</button></div>`;
  const partial=rsInPartialFields(t.mode), year=rsSettings(s.sheets).y;
  const {clubs,byName}=rsInClubs(s.sheets), ci=t.map.indexOf('구단'), teamNames=new Map();
  if(ci>=0&&!t.club)for(const row of t.rows.slice(1)){
    if(!row?.some(exlText))continue;
    const v=exlText(row[ci]); if(partial&&!v)continue; teamNames.set(exlNameKey(v),v);
  }
  t.teamNames=[...teamNames].filter(([k])=>!t.sourceClub||t.sourceClub===k);
  if(t.ai&&t.mode==='league'){
    for(const [key,club] of rsAiClubHints(s.sheets,t.rows,t.map))if(!t.teams.has(key))t.teams.set(key,club);
  }
  const teams=ci>=0&&!t.club?`<div class="rsx-teams">${t.teamNames.slice(0,100).map(([k,v],i)=>`<label><span>${esc(v||'빈 구단')}</span>${rsxSelect('data-rsx-team="'+i+'"',[['','연결할 구단'],...clubs],t.teams.get(k)??byName.get(k),v+' 연결')}</label>`).join('')}</div>${teamNames.size>100?'<p class="bad">원본 구단명이 100개를 넘습니다. 구단 열을 확인하세요.</p>':''}`:'';
  const opt=(k,a,l)=>`<label><span>${l}</span>${rsxSelect('data-rsx-opt="'+k+'"',a,t[k],l)}</label>`;
  const morale=rseMoraleChoice(t), skip=morale&&!t.morale;
  const fields=t.ai?rsAiFields(t.mode,t.ai.rosterOnly):partial?[...RS_IN_IDENTITY,...partial.filter(k=>!skip||k!=='사기')]:rsInColumns();
  const linked=t.map.filter(k=>k&&fields.includes(k)).length, compact=t.work?.snapshot&&partial&&linked&&linked<t.header.length;
  const clubOptions=t.ai?rseAiClubChoices(s,t,clubs,byName,teams):t.work?.snapshot&&ci>=0
    ?(teamNames.size>1?opt('sourceClub',[['','전체 구단'],...[...teamNames].filter(([k])=>k)],'원본에서 가져올 구단'):'')
      +`<details${t.teamNames.some(([k,v])=>!v||!(t.teams.get(k)??byName.get(k)))?' open':''}><summary>구단 이름 연결 · ${t.teamNames.length}개 구단</summary>${teams}</details>`
    :opt('club',[['',partial?'표의 구단 또는 전체':'표에 적힌 구단별로'],...clubs],'소속 구단')+teams;
  const help={
    league:'같은 구단명·약칭을 찾고 연고지가 한 곳으로 정해지면 연결을 제안합니다. 같은 연고지에 여러 구단이 있으면 직접 골라 주세요.',
    replace:'연결한 구단의 선수와 기록을 모두 지운 뒤 표의 명단만 넣습니다. 다른 구단은 유지합니다.',
    merge:'구단·이름·생년월일이 모두 같으면 채운 칸만 갱신합니다. 같은 시즌·리그·구단의 기록은 그 줄 전체를 교체합니다.',
    records:'경기와 타석 또는 이닝을 넣으세요. 구분에 적힌 연도·통산을 우선합니다. 통산은 입력한 1군 시즌을 포함한 전체 기록입니다. 통산에 비워 둔 항목은 확인된 시즌 기록만 합합니다. 기존에 채운 값은 빈칸으로 지워지지 않습니다.',
    tenure:RS_FRAN_COL[2],
    status:'등록은 정식 또는 육성입니다. 복무 중이면 전역 연도를 '+year+' 또는 '+(year+1)+'로 적습니다. 월은 1~12입니다. 현 구단 1군 시즌은 지난 시즌까지의 합계입니다.',
    photos:'폴더 없이 파일 이름 또는 사진 번호만 넣으세요. 표 적용 후 사진 한꺼번에에서 사진을 선택하면 파일명으로 연결합니다.',
    pitch:'투수의 구속과 구종별 완성도·비율만 옮깁니다. 완성도는 현재 구위에서 ±20 이내로 적습니다.',
    mind:'선수의 성격·사기·인기·부상 체질만 옮깁니다.',
    details:'성격·사기·인기·부상 체질, 구속과 구종, 세부 능력과 수비 경험 중 채운 칸만 변경합니다. 완성도는 현재 구위에서 ±20 이내로 적습니다.'
  }[t.mode];
  return `<div class="rsx-columns rsx-map ui-scroll${t.ai?' rsa-map':''}"><div class="card">
    <div class="row between"><h3 class="sec">열 연결</h3><span class="small muted">${esc(t.file||'붙여넣은 표')} · ${t.rows.length-1}행</span></div>
    ${t.ai?`<b>${rseAiTaskLabel(t.mode)} · ${linked}개 열 연결</b>${rseSheetPicker(t)}`:t.who?`<b>${esc(t.who.club)} · ${esc(t.who.name)} · ${esc(t.who.birth)}</b>`:`<div class="rsx-scope">${rseSheetPicker(t)}${opt('mode',[['merge','추가·갱신'],['records','기록만'],['tenure','현 구단 1군 시즌만'],['status','등록·병역만'],['details','구종·성격·세부만'],['pitch','구속·구종만'],['mind','성격·멘탈만'],['photos','사진 파일명만'],['replace','해당 구단 교체']],'반영 방법')}</div>`}
    <p class="small muted">${t.mode==='league'?'구단과 시즌을 확인하세요.':t.ai?'이름·생년월일과 구단을 확인하세요. 선택한 작업에 필요한 열만 반영합니다.':t.who?'다른 구단에서 뛰었던 기록은 그해 구단으로 연결하세요.':partial?'기존 선수만 갱신합니다. 동명이인은 구단이나 생년월일이 필요합니다.':'이름·생년월일·포지션은 필수입니다.'} 연결하지 않은 열과 외부 ID는 건너뜁니다.</p>
    ${compact?`<label class="small rsx-shown"><input type="checkbox" data-rsx-all${t.showAll?' checked':''}> 모든 열 표시 · ${t.header.length}개 중 ${linked}개 연결</label>`:''}
    <div class="rsx-maps ui-scroll"><table class="tbl"><thead><tr><th>원본 열</th><th>첫 값</th><th>가져올 항목</th></tr></thead><tbody>
    ${t.header.map((h,j)=>{
      if(compact&&!t.showAll&&!fields.includes(t.map[j]))return '';
      const sample=exlText(t.rows[1]?.[j]);
      return `<tr><td>${esc(h||'열 '+(j+1))}</td><td class="muted">${esc(sample.slice(0,40)||'—')}</td><td>${rsxSelect('data-rsx-map="'+j+'"',[['','건너뛰기'],...fields],t.map[j],h+' 열 연결')}</td></tr>`;
    }).join('')}</tbody></table></div></div>
    <aside class="card rsx-info ui-scroll"><h3 class="sec">가져올 내용</h3>
    <p class="small ${t.mode==='replace'?'bad':'muted'}">${esc(t.ai&&t.mode==='merge'?'같은 구단·이름·생년월일의 선수는 기본 정보와 등록·병역 중 채운 값만 갱신합니다.':skip?help.replace('사기·',''):help)}</p>
    ${morale?`<div><label class="rsx-shown"><input type="checkbox" data-rsx-morale${t.morale?' checked':''}> 선수 사기도 가져오기</label>
      <div class="small muted">사기는 구단 취임 때 자동으로 달라질 수 있어 기본으로 제외합니다.</div></div>`:''}
    ${t.work?.snapshot?`<p class="small">${t.work.y}시즌의 표만 읽습니다. 사진과 로고는 옮기지 않습니다.${['pitch','details','merge'].includes(t.mode)?' 직접 지정한 투수의 구종은 목록 전체를 옮깁니다.':''}</p>`:''}
    ${t.work?.patch?'<p class="small warn">.fopatch에서 가져온 내용이 있으면 래더·프런트컵에 참여할 수 없습니다.</p>':''}
    ${!t.ai&&t.mode==='records'?opt('period',['통산',...Array.from({length:Math.max(0,year-EXL_STAT_Y0)},(_,j)=>String(year-j-1))],'구분이 없을 때'):''}
    ${!t.ai&&partial&&!t.who?opt('matching',[['all','모든 행 확인'],['skip','없는 선수 건너뛰기']],'명단에 없을 때'):''}
    ${t.who?'':clubOptions}
    ${!partial&&t.mode!=='league'?opt('salary',[['million','백만 원'],['man','만 원'],['eok','억 원'],['won','원']],'연봉 단위'):''}
    ${!t.ai&&(!partial||t.mode==='details')?opt('scale',[['80','20~80'],['100','0~100 → 20~80']],'능력치 범위'):''}
    </aside></div><div class="rsx-foot">${rsxBack('표 다시 입력')}<button class="btn primary" data-a="rsePlan">변경 확인</button></div>`;
}
function rsePlanChanges(row){
  if(!row.changes?.length)return '';
  const list=row.changes.map(c=>esc(c.field)+' '+(c.before===undefined?'':esc(c.before||'빈칸')+' → ')+esc(c.after||'빈칸'));
  const label=list.length<=2?list.join(' · '):`<details><summary>${list[0]} 외 ${list.length-1}개</summary>${list.slice(1).join('<br>')}</details>`;
  return `<tr class="rsx-diff"><td colspan="6">${label}</td></tr>`;
}
function rsePlanTotals(p,who){
  if(who){
    const old=p.previous?.filter(Boolean).length||0;
    return `<h3 class="sec">${esc(who.name)} · 기록 ${p.records}행</h3><p>${esc(who.club)} · ${esc(who.birth)}</p>
      ${p.errors.length?'':`<p>새 기록 ${p.records-old}행 · 기존 기록 ${old}행</p>${old?'<p class="small">기존 값이 바뀌는 칸은 화살표 뒤의 값으로 저장합니다. 비워 둔 칸은 이전 기록을 유지합니다.</p>':''}`}`;
  }
  const selected=p.picks?[...p.picks].map(i=>p.items[i]):null;
  const clubs=selected?[...new Set(selected.map(o=>o.club))]:p.clubs;
  const edits=selected?selected.length:p.edit, records=selected?selected.reduce((n,o)=>n+o.n,0):p.records;
  return `<h3 class="sec">${clubs.length}개 구단 · ${p.add+edits}명</h3>
    <p>${esc(clubs.join(' · '))}</p>
    <p>선수 추가 <b>${p.add}</b>명 · 갱신 <b>${edits}</b>명<br>시즌·통산 기록 <b>${records}</b>행</p>`;
}
function rsePickedLabel(p){
  return p.picks&&(p.shown||p.picks.size!==p.items.length)?'선택한 '+p.picks.size+'명 확인':p.removed?'구단 교체':'선수 표에 적용';
}
// Searching narrows the list, never the current selection. A filtered list
// always gets a second, unfiltered review of the actual target players.
function rsePlanFind(p,query){
  const groups=query.split(/[,，]/).map(x=>x.split(/\s+/).map(rsInNorm).filter(Boolean)).filter(g=>g.length);
  p.query=query; p.shown=null;
  if(groups.length){
    p.lookup??=p.items.map(o=>[o.name,o.birth,o.club,o.pos,...(o.changes||[]).map(c=>c.field)].map(rsInNorm).join('|'));
    p.shown=new Set();
    p.lookup.forEach((v,i)=>{ if(groups.some(g=>g.every(k=>v.includes(k))))p.shown.add(i); });
  }
  document.querySelectorAll('[data-rsx-person]').forEach(group=>{ group.hidden=!!p.shown&&!p.shown.has(+group.dataset.rsxPerson); });
  const table=document.querySelector('[data-rsx-every]')?.closest('.rsx-maps');
  if(table)table.scrollTop=0;
  rsePlanRefresh(p);
}
function rsePlanHint(p){
  const n=p.picks.size;
  const outside=p.shown?[...p.picks].filter(i=>!p.shown.has(i)).length:0;
  return `${p.items.length}명 중 <b data-rsx-count>${n}</b>명 선택${p.shown?' · 검색 '+p.shown.size+'명':' · 여러 이름은 쉼표로 구분하세요.'}
    ${outside?`<span class="warn">검색 결과 밖의 ${outside}명도 선택돼 있습니다.</span>`:''}`;
}
function rsePlanRefresh(p){
  const n=p.picks.size, all=document.querySelector('[data-rsx-every]'), button=document.querySelector('[data-a="rsePlanApply"]');
  const shown=p.shown?.size??p.items.length, marked=p.shown?[...p.shown].filter(i=>p.picks.has(i)).length:n;
  all.disabled=!shown; all.checked=!!shown&&marked===shown; all.indeterminate=marked>0&&!all.checked;
  button.textContent=rsePickedLabel(p); button.disabled=!n||!shown;
  document.querySelector('[data-rsx-hint]').innerHTML=rsePlanHint(p);
  document.querySelector('[data-a="rsePickFound"]').disabled=!p.shown?.size;
  document.querySelector('[data-rsx-totals]').innerHTML=rsePlanTotals(p);
}
function rsePlanPick(p,el){
  if(!p?.picks)return;
  if(el.matches('[data-rsx-every]')){
    document.querySelectorAll('[data-rsx-player]').forEach(box=>{
      const i=+box.dataset.rsxPlayer;
      if(p.shown&&!p.shown.has(i))return;
      box.checked=el.checked;
      if(box.checked)p.picks.add(i);else p.picks.delete(i);
    });
  }else{
    const i=+el.dataset.rsxPlayer;
    if(el.checked)p.picks.add(i);else p.picks.delete(i);
  }
  rsePlanRefresh(p);
}
function rsePlanView(t){
  const p=t.plan;
  if(p.league)return rseAiLeagueReview(t);
  const choose=!!rsInPartialFields(t.mode)&&!p.errors.length&&p.items.length>1&&p.items.length<=1200;
  const limit=choose||t.ai?1200:200;
  if(choose)p.picks??=new Set(p.items.map((_,i)=>i));
  const checkbox=(o,i)=>`<input type="checkbox" data-rsx-player="${i}" aria-label="${esc(o.club+' '+o.name+' '+o.birth+' 선택')}"${p.picks.has(i)?' checked':''}>`;
  return `<div class="rsx-columns ui-scroll"><div class="card">
    <h3 class="sec">${p.errors.length?'가져오기 전 확인':t.who?'시즌·통산 기록 미리보기':'명단 변경 미리보기'}</h3>
    ${choose?`<div class="rsx-find"><input type="search" data-rsx-find value="${esc(p.query||'')}" aria-label="변경할 선수 찾기" placeholder="이름·구단·생일·바뀐 항목" maxlength="240">
      <button class="btn small" data-a="rsePickFound"${p.shown?.size?'':' disabled'}>검색 결과만 선택</button></div>
      <div class="small" data-rsx-hint role="status">${rsePlanHint(p)}</div>`:''}
    ${p.errors.length?`<div class="bad rsx-problems ui-scroll"><b>오류 ${p.errors.length}건</b>${rseErrors(p.errors)}</div>`:t.who?rseHistoryPreview(t):`<div class="rsx-maps ui-scroll"><table class="tbl rsx-choices"><thead><tr><th>${choose?`<input type="checkbox" data-rsx-every aria-label="표시된 선수 모두 선택"${p.shown?.size===0?' disabled':(p.shown?[...p.shown].every(i=>p.picks.has(i)):p.picks.size===p.items.length)?' checked':''}>`:'처리'}</th><th>이름</th><th>구단</th><th>위치</th><th>생년월일</th><th>기록</th></tr></thead>
    ${p.items.slice(0,limit).map((o,i)=>`<tbody data-rsx-person="${i}"${p.shown&&!p.shown.has(i)?' hidden':''}><tr><td class="${o.update?'':'good'}">${choose?checkbox(o,i):o.update?'갱신':'추가'}</td><td>${esc(o.name)}</td><td>${esc(o.club)}</td><td>${esc(o.pos)}</td><td>${esc(o.birth)}</td><td>${o.n||'—'}</td></tr>${rsePlanChanges(o)}</tbody>`).join('')}</table>${p.items.length>limit?'<p class="small">처음 '+limit+'명만 표시합니다.</p>':''}</div>`}</div>
    <aside class="card rsx-info ui-scroll"><div data-rsx-totals>${rsePlanTotals(p,t.who)}</div>
    ${t.ai?rseAiReview(t):''}
    ${p.parts?.length?`<p>${esc(p.parts.join(' · '))}</p>`:''}
    ${p.unchanged?`<p class="small muted">기존 명단과 같은 ${p.unchanged}명은 그대로 둡니다.</p>`:''}
    ${p.empty?`<p class="small muted">값을 쓰지 않은 ${p.empty}행은 건너뜁니다.</p>`:''}
    ${p.skipped?`<p class="warn">일치하지 않는 ${p.skipped}행을 건너뜁니다.</p>`:''}
    ${p.removed?`<p class="bad">기존 선수 ${p.removed}명과 연결된 기록이 삭제됩니다.</p>`:''}
    ${p.warnings.length?`<details open><summary>확인할 점 ${p.warnings.length}건</summary>${rseErrors(p.warnings)}</details>`:''}
    <p class="small muted">${p.errors.length?'내용을 고친 뒤 다시 확인하세요. 편집 중인 표는 그대로입니다.':'적용하면 편집 표에 반영됩니다. 저장하기 전에도 한 번에 되돌릴 수 있습니다.'}</p></aside></div>
    <div class="rsx-foot">${rsxBack('연결 수정')}<button class="btn primary" data-a="rsePlanApply"${p.errors.length||p.picks?.size===0||p.shown?.size===0?' disabled':''}>${rsePickedLabel(p)}</button></div>`;
}
function rseTableRows(t,rows){
  while(rows.length&&!rows[0]?.some(exlText))rows.shift();
  while(rows.length&&!rows[rows.length-1]?.some(exlText))rows.pop();
  if(rows.length<2||rows.length>10001)throw Error('열 이름과 선수 정보 1~10,000행을 넣어 주세요.');
  const head=Array.from(rows[0],exlText);
  if(head.length>160||head.length<2)throw Error('2~160개 열이 필요합니다. 쉼표나 탭으로 열을 나누고 첫 줄에 열 이름을 적어 주세요.');
  t.sourceClub=''; t.showAll=false; t.morale=false;
  t.rows=rows; t.header=head; t.map=t.who?rsHistoryMap(head):rsInMap(head); t.teams=new Map(); t.step=1; t.error='';
  t.salary=rsInSalaryUnit(head[t.map.indexOf('연봉')])||'million';
  t.mode=t.who?'records':rsInSuggestedMode(t.map); t.period='통산'; t.matching='all';
  if(t.ai){
    t.mode=t.ai.task;
    t.map=rsAiMap(t.mode,head,t.ai.rosterOnly);
    t.ai.names.clear();
  }
  t.club=t.map.includes('구단')?'':rsInPartialFields(t.mode)?t.ai?.scope||'':t.initial;
}
function rseParseTable(t){
  if(!t.text.trim())throw Error('파일을 열거나 첫 줄에 열 이름을 포함한 표를 붙여넣어 주세요.');
  if(t.text.length>RS_TABLE_BYTES)throw Error('입력한 표가 너무 큽니다. 구단별로 나눠 주세요.');
  const chat=t.ai||/^\s*(?:`{3,}|~{3,}|\|)/m.test(t.text);
  rseTableRows(t,chat?rseAiRows(t.text):rseDelimitedRows(t.text));
}
function rseRosterTable(t,data){
  const sheets=exlStyJoin(data.sheets), set=rsSettings(sheets||{});
  if(set.errors.length)throw Error(set.errors[0]);
  const names=['선수','기록'].filter(n=>sheets?.[n]?.length>1);
  if(!names.length)throw Error('선수나 기록 시트가 있는 로스터를 선택하세요.');
  t.work={sheets,names,snapshot:true,patch:!!(data.patch||set.origin),y:set.y};
  rsePickSheet(t,names[0]);
}
function rsePickSheet(t,sheet){
  t.sheet=sheet; t.text=''; t.error=''; t.step=0; t.plan=null;
  const {codec,data,batch}=t.work;
  if(batch&&sheet===RS_TASKS_ALL){ t.mode='work'; t.step=1; return; }
  if(t.work.snapshot){
    rseTableRows(t,t.work.sheets[sheet].slice());
    if(sheet==='선수'&&rsInPartialFields('details').some(k=>t.map.includes(k)))t.mode='details';
    return;
  }
  const rows=codec.read(data,{table:true,sheets:[sheet]})[sheet]||[];
  rseTableRows(t,rows); t.text=exlCsv(rows).slice(1);
}
async function rseLoadTableFile(s,t,file,id){
  const token={};
  t.read=token;
  const current=()=>s===UI.rse&&s.tool===t&&t.read===token&&t.step===0;
  try{
    if(id){
      const rec=await rsLibGet(id);
      if(!current())return;
      if(!rec)throw Error('저장한 사본을 찾을 수 없습니다.');
      file=new File([rec.bytes],rec.name);
    }
    t.work=null; t.file=file.name; t.text='';
    if(t.ai&&!/\.(csv|tsv|txt|md|xlsx)$/i.test(file.name))throw Error('AI 결과는 표 파일 또는 표 복사로 가져와 주세요.');
    if(/\.(zip|fopatch)$/i.test(file.name)){
      const data=await rsReadFile(file);
      if(!current())return;
      rseRosterTable(t,data); render(); window.scrollTo(0,0); return;
    }
    if(file.size>RS_TABLE_BYTES)throw Error('16MB 이하의 표를 열어 주세요.');
    const data=new Uint8Array(await file.arrayBuffer());
    if(!current())return;
    if(/\.xlsx$/i.test(file.name)){
      const codec=await exlLoad(); if(!current())return;
      if(!codec)throw Error('엑셀을 읽지 못했습니다. 표를 복사해 붙여넣어 주세요.');
      const names=codec.read(data,{table:true,names:true});
      if(!names.length)throw Error('보이는 엑셀 시트가 없습니다.');
      if(!t.ai&&names.includes(RS_SHEET)&&names.includes('선수')){
        rseRosterTable(t,{sheets:codec.read(data,{table:true,sheets:[RS_SHEET,'선수','기록']})});
        render(); window.scrollTo(0,0); return;
      }
      const batch=!t.ai&&RS_IN_TASKS.every(([n])=>names.includes(n));
      t.work={codec,data,names,batch};
      const prefer=t.ai?.task==='league'?'구단':t.ai?.task==='records'?'기록':t.ai?.task==='tenure'?'프랜차이즈':t.ai?.task==='status'&&names.includes('등록·병역')?'등록·병역':'선수';
      rsePickSheet(t,batch?RS_TASKS_ALL:names.includes(prefer)?prefer:names[0]);
    }else{
      try{ t.text=new TextDecoder('utf-8',{fatal:true}).decode(data); }
      catch(e){ t.text=new TextDecoder('euc-kr').decode(data); }
      rseParseTable(t);
    }
  }catch(err){ if(!current())return; t.error=err.message||'표 파일을 읽을 수 없습니다.'; }
  if(s===UI.rse&&s.tool===t&&t.read===token){ render(); window.scrollTo(0,0); }
}
function rseNewTool(type){
  const s=UI.rse;
  if(!s?.sheets||s.saving)return;
  const ai=type==='ai';
  if(ai)type='table';
  s.msg=''; s.tool={type,step:0,error:'',initial:rsInClubs(s.sheets).clubs.includes(s.club)?s.club:'',text:'',scale:'80',salary:'million',mode:'merge'};
  if(ai)rseAiStart(s,s.tool,s.fresh&&s.firstTool==='ai');
  else if(type==='table'){
    const t=s.tool;
    t.lib=UI.rs?.lib||[];
    if(!UI.rs?.lib||UI.rs.libFailed)rseTableList(s,t);
  }
  render(); window.scrollTo(0,0);
}
Object.assign(A,{
  rseTable(){ rseNewTool('table'); },
  rseTableRetry(){
    const s=UI.rse,t=s?.tool;
    if(t?.type==='table'&&!t.step)return rseTableList(s,t);
  },
  rsePasteHistory(){
    const s=UI.rse;
    if(!s||s.tab!=='p'||!s.detail||s.saving)return;
    const who=rsHistorySubject(s.sheets,s.detail);
    if(!who){ s.msg='이름·구단·생년월일·포지션을 먼저 채워 주세요.'; s.bad=true; render(); return; }
    s.msg=''; s.tool={type:'table',step:0,who,text:'',mode:'records',error:''};
    render(); window.scrollTo(0,0); document.querySelector('[data-rsx-text]')?.focus();
  },
  rseToolBack(){
    const s=UI.rse,t=s.tool;
    if(t.type==='teams'&&t.step){ t.plan=null; if(t.step===1){ rseToolClose(s); rseTeamsOpen(); return; } }
    if(t.step&&!t.busy){ t.step--; t.error=''; if(!t.step&&t.work?.snapshot){ t.work=null; t.file=''; } if(t.step===0&&t.type==='pictures'){ rseToolClose(s); rseNewTool('pictures'); return; } }
    else rseToolClose(s);
    render(); window.scrollTo(0,0);
  },
  rseExample(){
    const s=UI.rse,t=s.tool, y=rsSettings(s.sheets).y, club=t.initial||rsInClubs(s.sheets).clubs[0];
    t.read=null; t.file=''; t.work=null; t.error=''; t.text=rsExampleTable(y,club).map(r=>r.join('\t')).join('\n'); render();
  },
  async rseWorkBook(){
    const s=UI.rse,t=s.tool,codec=await exlLoad();
    if(s!==UI.rse||t!==s.tool)return;
    try{
      if(!codec)throw Error('엑셀 도구를 불러오지 못했습니다.');
      const rules=exlXlsxRules(), {clubs}=rsInClubs(s.sheets);
      rules.lists.구단=clubs; rules.lists['그해 구단']=clubs;
      const bytes=codec.write(rsInWorkBook(s.sheets,s.club),{...rules,roster:true});
      exlDownload(bytes,'로스터-작업용-'+rsSettings(s.sheets).y+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }catch(e){ t.error=e.message||'작업용 엑셀을 만들지 못했습니다.'; render(); }
  },
  rseCsv(){
    const s=UI.rse,P=s.sheets.선수, h=P[0], ti=h.indexOf('구단'), indices=h.map((k,i)=>rsInColumns().includes(k)?i:-1).filter(i=>i>=0);
    const rows=P.filter((r,i)=>!i||!s.club||r[ti]===s.club).map(r=>indices.map(i=>r[i]??''));
    exlDownload(exlCsv(rows),'선수-명단.csv','text/csv;charset=utf-8');
  },
  rseParse(){ const t=UI.rse.tool; try{ if(t.work&&t.sheet===RS_TASKS_ALL)rsePickSheet(t,t.sheet); else rseParseTable(t); }catch(e){ t.error=e.message; } render(); window.scrollTo(0,0); },
  rsePlan(v){
    const s=UI.rse,t=s.tool;
    const onlyKeys=v==='selected'&&t.plan?.picks?new Set([...t.plan.picks].map(i=>{
      const o=t.plan.items[i];
      return rsInKey(o.name,o.club,o.birth);
    })):null;
    try{
      const plan=t.ai?rseAiPlan(s,t,onlyKeys):t.who?rsHistoryPlan(s.sheets,t.who.index,t.rows,t):t.mode==='work'
        ?rsInWorkPlan(s.sheets,t.work.codec.read(t.work.data,{table:true,sheets:RS_IN_TASKS.map(([key])=>key)}))
        :rsInPlan(s.sheets,t.rows,{...t,map:rseTableMap(t),onlyKeys,snapshot:t.work?.snapshot,patch:t.work?.patch,onlyMatched:t.matching==='skip',replace:t.mode==='replace'});
      if(plan.sheets){
        const y=rsSettings(plan.sheets).y||RS_Y0, w=rsWorld(y);
        if(!w.j){ t.wait=y; t.error=y+'시즌 리그를 준비하고 있습니다.'; render(); return; }
        const p=rsApplyData({sheets:plan.sheets,images:rseImageMap(s)},w);
        plan.errors.push(...p.errors); plan.warnings.push(...p.warnings); plan.check=rseCheckOf(p);
      }
      t.step=2; t.plan=plan; t.error='';
    }catch(e){ t.error=e.message||'표를 확인할 수 없습니다.'; }
    render(); window.scrollTo(0,0);
  },
  rsePickFound(){
    const p=UI.rse?.tool?.plan;
    if(!p?.picks||!p.shown?.size)return;
    p.picks=new Set(p.shown);
    document.querySelectorAll('[data-rsx-player]').forEach(box=>{ box.checked=p.picks.has(+box.dataset.rsxPlayer); });
    rsePlanRefresh(p);
  },
  rsePlanApply(){
    const s=UI.rse,t=s.tool,p=t?.plan;
    if(!p?.sheets||p.errors.length||t.step!==2||p.picks?.size===0||p.shown?.size===0)return;
    if(p.picks&&(p.shown||p.picks.size<p.items.length))return A.rsePlan('selected');
    if(p.removed&&!confirm(p.clubs.join(', ')+'의 기존 선수 '+p.removed+'명과 기록을 지우고 새 명단으로 교체할까요?'))return;
    if(t.ai)rseAiRemember(s,t.ai,p);
    if(p.league)return rseAiLeagueApply(s,p);
    if(t.who){
      rseSnapMany(s,['기록']); s.sheets.기록=p.sheets.기록;
      rseTouched(s); s.check=p.check; s.stale=false; s.bad=false;
      s.msg=t.who.name+' 선수의 기록 '+p.records+'행을 반영했습니다. 표로 돌아가면 되돌릴 수 있습니다.';
      rseToolClose(s); render(); return;
    }
    rseSnapMany(s,['선수','기록',...(p.renamed?.length?['구단','스태프',RS_SHEET]:t.work?.patch?[RS_SHEET]:[])]);
    s.sheets=p.sheets; s.tab=t.mode==='records'?'s':'p';
    s.groups[s.tab]=({status:'contract',tenure:'contract',details:'mind',pitch:'pitch',mind:'mind',photos:'bio'})[t.mode]||'base';
    s.sort=null; s.sel={}; s.prevPos=''; s.pos=t.mode==='pitch'?'P':''; s.q=''; s.missing=false;
    if(p.renamed?.length)s.move='';
    s.club=p.clubs.length===1?p.clubs[0]:'';
    rseTouched(s); s.check=p.check; s.stale=false;
    s.msg='선수 '+p.add+'명 추가 · '+p.edit+'명 갱신 · 기록 '+p.records+'행 반영'; s.bad=false;
    const key=rsInKey(p.items[0].name,p.items[0].club,p.items[0].birth), {sh,head,idx}=rseRows(s);
    const n=idx.findIndex(i=>rsRowKey(head,sh[i])===key);
    s.page=Math.max(0,Math.floor(n/RSE_PAGE)); rseToolClose(s); render(); if(n>=0)rseScrollTo(idx[n]);
  }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    const t=UI.rse?.tool;
    if(!UI.title||UI.sstep!=='rsedit'||t?.type!=='table')return;
    if(e.target.matches?.('[data-rsx-find]')&&t.plan?.picks)return rsePlanFind(t.plan,e.target.value);
    if(e.target.matches?.('[data-rsx-text]')){
      t.text=e.target.value; t.file=''; t.work=null; t.read=null;
    }
  });
  document.addEventListener('change',async e=>{
    const s=UI.rse,t=s?.tool,el=e.target;
    if(!UI.title||UI.sstep!=='rsedit'||t?.type!=='table'||!el.matches)return;
    if(el.matches('[data-rsx-player],[data-rsx-every]'))return rsePlanPick(t.plan,el);
    if(el.matches('[data-rsx-lib]')&&el.value)return rseLoadTableFile(s,t,null,el.value);
    if(el.matches('[data-rsx-file]')){
      const file=el.files?.[0]; if(!file)return;
      el.value=''; return rseLoadTableFile(s,t,file);
    }
    if(el.matches('[data-rsx-sheet]')&&t.work){
      try{ rsePickSheet(t,el.value); }catch(err){ t.error=err.message||'시트를 읽을 수 없습니다.'; }
      render(); window.scrollTo(0,0); return;
    }
    if(el.matches('[data-rsx-morale]')){ t.morale=el.checked; render(); return; }
    if(el.matches('[data-rsx-all]')){ t.showAll=el.checked; render(); return; }
    if(el.matches('[data-rsx-team]')){ t.teams.set(t.teamNames[+el.dataset.rsxTeam][0],el.value); return; }
    if(el.matches('[data-rsx-opt]')){
      t[el.dataset.rsxOpt]=el.value;
      if(['club','mode','sourceClub'].includes(el.dataset.rsxOpt))render();
    }
    if(el.matches('[data-rsx-map]')){
      const j=+el.dataset.rsxMap, before=t.map[j]; t.map[j]=el.value;
      if(el.value==='구단'||before==='구단'||t.ai&&[el.value,before].includes('표시 연고지')){ t.sourceClub=''; t.teams.clear(); if(t.ai){ t.club=''; t.ai.names.clear(); } render(); }
      else if(t.ai)render();
      else if(t.work?.snapshot&&rsInPartialFields(t.mode))render();
    }
  });
}
