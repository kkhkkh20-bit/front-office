/* 코치·스카우트·데이터 직원이 공유하는 인물 카드. 표시값은 실제 계산에서 읽는다. */
function staffRoleLabel(kind,role){return kind==='coach'?(role==='mgr'?'1군 감독':CROLE[role]?.l||role):kind==='scout'?SROLE[role]||role:AROLE[role]?.l||role;}
function staffScore(v){return `<b class="trait-w">${staffTraitWord(v)}</b>`;}
function staffOfficeBox(s,kind){
  if(kind==='coach')return '';
  const fields=kind==='scout'?[['pitch','투수 평가'],['bat','타자 평가'],['potential','잠재력 판별']]:[['opp','상대 전력분석'],['trk','트래킹 해석'],['vid','영상 분석']];
  return `<div class="staff-primary-grid">${fields.map(([k,l])=>`<span><i>${l}</i>${rchip(staffOfficeV(s,kind,k))}</span>`).join('')}</div>`;
}
function staffAgePill(s,kind){
  return kind!=='coach'&&s.age>=52?tpill('노쇠 주의','52세부터 나이가 들수록 실력이 떨어질 수 있습니다.','warn'):'';
}
function staffBioBox(s,kind,tid,full,noOffice,stacked=false){ /* noOffice: 인물 카드 틀이 분야 능력을 차트·표로 이미 보일 때 */
  if(kind!=='coach')stAttr(s);const P=staffProfile(s,kind),own=staffOwned(kind,s.id)===s,gm=staffRel(s,tid??G.user,'gm'),mgr=staffRel(s,tid??G.user,'mgr'),m=tid!=null?G.mgr[tid]:null,key='staffBio:'+s.id;
  const loyalty=kind==='coach'&&typeof coachSupportView==='function'?coachSupportView(s,tid??G.user):null;
  const cool=own&&P.talk?.tid===G.user&&G.day-P.talk.day<14,msg=UI.staffMsgs?.[s.id];
  const styles=[P.mental.pro>=70?'성실한 준비':P.mental.pro<40?'준비 기복':'꾸준한 준비',P.mental.pat>=70?'끈기 있는 업무':P.mental.pat<40?'빠른 성과 선호':'균형 있는 업무'];
  const nextTalk=cool?`<p class="small muted">다음 면담 ${dmd(P.talk.day+14)}</p>`:'';
  const buttons=own?`<div class="row staff-talk"><button class="btn small${stacked&&!cool?' primary':''}" data-a="staffTalk" data-v="${kind}:${s.id}:listen" ${cool?'disabled':''}>업무·희망 보직 면담</button><button class="btn small" data-a="staffTalk" data-v="${kind}:${s.id}:coord" ${cool||!m?'disabled':''}>감독과 업무 조율</button><button class="tc-i" data-a="go" data-v="club:rel">관계도</button></div>`:'';
  const talkRow=buttons+nextTalk; /* 전체 화면(이전·다음으로 넘기기)에서는 면담 버튼을 맨 위에 둬 사람마다 위치가 바뀌지 않게(커뮤니티 11-12) */
  const preference=`<div class="staff-preference"><b>희망 보직</b><span>${esc(staffRoleLabel(kind,P.pref))}</span></div>`;
  const traits=`<p class="staff-traits small muted">${styles.join(' · ')}</p>`;
  const badge=stacked?'':staffAgePill(s,kind);
  const age=badge?`<p class="small muted keep staff-age-note">${s.age}세 ${badge}</p>`:'';
  const details=`<details class="staff-more" data-k="${key}" ${full||UI.open[key]?'open':''}><summary>멘탈·관계${own?'·면담':''}</summary><div class="staff-mental">${Object.entries(STAFF_MENTAL).map(([k,l])=>`<span><i>${l}</i>${staffScore(P.mental[k])}</span>`).join('')}${kind!=='coach'&&s.amb!=null?`<span><i>야망</i>${staffScore(s.amb)}</span>`:''}${loyalty?`<span><i>구단 애착</i><b class="trait-w">${staffLoyWord(loyalty.loyalty)}</b></span>`:s.loy!=null?`<span><i>구단 애착</i><b class="trait-w">${staffLoyWord(s.loy)}</b></span>`:''}</div>${loyalty&&loyalty.bonus>0?`<p class="small muted coach-study-loyalty">${esc(tshort(tid??G.user))} 연수 지원 덕에 남으려는 마음이 커졌습니다. 잔류를 보장하지는 않습니다.</p>`:''}
    ${own?`<div class="staff-network" role="img" aria-label="${esc(s.name)}의 단장·감독 관계"><span>단장</span><i style="color:${relCol(gm)}" title="${relLabel(gm)}">●</i><b class="nolink">${esc(s.name)}</b><i style="color:${relCol(m?mgr:null)}"${m?` title="${relLabel(mgr)}"`:''}>${m?'●':'—'}</i><span>${m?esc(m.name)+' 감독':'감독 미선임'}</span></div><p class="small staff-rel-words">단장과 ${relLabel(gm)}${m?` · 감독과 ${relLabel(mgr)}`:''}</p><p class="small muted keep">관계·성향 반영 ${hiI('관계는 면담과 함께 일한 시간으로 쌓입니다. 프로의식·적응력과 협업 관계는 실제 업무에 조금 반영됩니다.'+(kind==='coach'?' 인내심은 어린 선수 지도에 반영됩니다.':' 분야 능력은 평가·분석 정확도에 반영됩니다.'))}</p>${full?'':talkRow}`:'<p class="small muted">영입 후 단장·감독과 관계를 쌓습니다. 희망과 다른 보직에서는 적응력이 업무 손실을 줄입니다.</p>'}
    ${msg&&!full?`<p class="note small">${esc(msg)}</p>`:''}</details>`;
  const study=own&&kind==='coach'&&full?coachStudyPanel(s):'';
  const result=msg?`<p class="note small">${esc(msg)}</p>`:'';
  if(stacked)return {id:s.id,kind,talk:buttons,feedback:own?nextTalk+result:'',preference,traits,details,study};
  const talk=full&&own?talkRow+result:'';
  return `<div class="staff-bio" data-staff-id="${s.id}" data-staff-kind="${kind}">${talk?`<div class="staff-talk-top">${talk}</div>`:''}${noOffice?'':staffOfficeBox(s,kind)}${preference}${traits}${age}
    ${details}${study}</div>`;
}
/* 직원 이름은 종류와 실제 ID로 잇는다. 시장 조회가 후보 생성·월 갱신을 실행하지 않도록 저장된 명단만 읽는다. */
function staffNameLink(s,kind,tid){const key=kind==='scout'||kind==='sc'?'sc':'an',ref=tid!=null&&tid!==G.user?`ost:${key}:${tid}:${s.id}`:`${key}:${s.id}`;return `<button class="lnk" data-a="person" data-v="${esc(ref)}">${esc(s.name)}</button>`;}
function staffPerson(k){const a=String(k).split(':');if(a[0]==='c'){const s=coachesOf(G.user)[a[1]]||staffOwned('coach',a.slice(1).join(':'));return s?{s,kind:'coach',tid:G.user}:null;}
  if(a[0]==='sc'||a[0]==='an'){const sc=a[0]==='sc',kind=sc?'scout':'analyst',key=sc?'sc':'an',id=a[1],s=(!G.unemp&&(sc?G.scouts:G.analysts)||[]).find(s=>s.id===id);if(s)return {s,kind,tid:G.user};
    for(const [tid,L] of Object.entries(G.lgStaff||{})){const s=(L[key]||[]).find(s=>s.id===id);if(s)return {s,kind,tid:+tid};}
    const candidate=((sc?G.scoutMarket:G.amarket)||[]).find(s=>s.id===id);return candidate?{s:candidate,kind,tid:null}:null;}
  if(a[0]==='ost'){const tid=+a[2],kind=a[1]==='sc'?'scout':'analyst',s=(G.lgStaff?.[tid]?.[a[1]==='sc'?'sc':'an']||[]).find(s=>s.id===a[3]);return s?{s,kind,tid}:null;}return null;}
