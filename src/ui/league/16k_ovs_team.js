/* The same club keys and confirmation guard as the rest of the GM office.
   Selects carry a separate focus key so keyboard changes stay in their row. */
function ovgmChoice(label,action,items,current,prefix=''){
  const options=items.map(([v,l])=>`<option value="${esc(prefix+v)}"${String(v)===String(current)?' selected':''}>${esc(String(l))}</option>`).join('');
  return `<select aria-label="${esc(label)}" data-list-action="${action}" data-list-x="${esc(prefix+label)}">${options}</select>`;
}
function ovgmSelector(label,action,items,current){
  return `<label class="ovgm-choice">${esc(label)} ${ovgmChoice(label,action,items,current)}</label>`;
}
function ovgmStaffPanel(lg,c){
  const staff=ovgmStaff(lg,c),fin=ovgmCrewFinance(lg,c,staff),key=ovgmClubKey(lg,c);
  const r=Object.hasOwn(OVGM_ROLES,UI.ovgmRole)?UI.ovgmRole:'mgr',title=OVGM_ROLES[r][0],now=staff[r];
  const duration=Number(UI.ovgmYears)||2,years=ovgmSelector('계약 기간','ovgmYears',[[1,'1년'],[2,'2년'],[3,'3년']],duration);
  const tag=(k,p)=>k==='mgr'?' · '+OVGM_MANAGER_STYLE[p.style]+'형':'';
  const face=(k,p)=>avImg(portraitForeignStaff(lg,c,k,p,(G.fob||[]).find(f=>f.i===p.fo)),k==='mgr');
  const describe=(k,p)=>`<div class="ovgm-emblem">${face(k,p)}
    <div><b>${esc(p.n)}</b> ${p.a}세${p.acting?' · 대행':''}
    <small>${k==='sc'?'평가':'지도'} ${ratingChip(dv(p.skill))} · 육성 ${ratingChip(dv(p.grow))}${tag(k,p)}</small></div></div>`;
  const call=(id,txt,cls)=>ovgmLink('ovgmCoachContract',[key,r,id,duration,now.id].join(':'),txt,cls);
  const row=(k,p)=>`<div class="ovgm-dir${k===r?' me':''}">
    ${describe(k,p)}<span>${OVGM_ROLES[k][0]}<small>${p.end}년까지 · ${ovgmDollars(p.sal)}</small></span>
    ${ovgmLink('ovgmRole',k,k===r?'선택 중':'후보 보기',k===r?'btn primary':'btn')}
  </div>`;
  const team=ovgmPanel('현직 지도자',`<dl class="ovgm-facts">${[
    ['인건비 예산',fin.budget],['연봉 총액',fin.pay],['지급한 위약금',fin.fees],['남은 예산',fin.free]
  ].map(([l,x])=>`<div><dt>${l}</dt><dd class="num">${ovgmDollars(x)}</dd></div>`).join('')}</dl>
  <p class="muted">지도자 인건비는 선수 연봉과 따로 관리합니다.</p>
  ${OVGM_ROLE_KEYS.map(k=>row(k,staff[k])).join('')}`);
  const quote=id=>ovgmCoachQuote(lg,c,r,id,duration,staff),ext=quote(now.id),fire=quote('release');
  const market=ovgmCoachMarket(lg,c,r).sort((a,b)=>b.skill-a.skill||b.grow-a.grow);
  const vacancy=ovgmPanel(title+' 인사',`<p>${OVGM_ROLES[r][1]}에 영향을 줍니다.</p>
    <div class="ovgm-detail">${describe(r,now)}
      ${ext?.ok?call(now.id,'재계약'):''}${fire?.ok?call('release','해임'):''}</div>
    <small>${now.acting?'대행 중입니다. 후임을 선임하면 즉시 교체됩니다.':
      '계약 마지막 해에 재계약할 수 있습니다. 중도 교체 위약금은 남은 연봉의 25%입니다.'}</small>`,
    ovgmSelector('보직','ovgmRole',OVGM_ROLE_KEYS.map(k=>[k,OVGM_ROLES[k][0]]),r));
  const candidates=ovgmPanel(title+' 후보',`<p class="muted">선임하면 현직과 교체됩니다. 남는 예산은 위약금을 포함한 금액입니다.</p>
    ${market.map(p=>{
      const q=quote(p.id);
      return `<div class="ovgm-dir">${describe(r,{...p,sy:G.year})}
        <span>연 ${ovgmDollars(p.sal)}<small>잔여 ${ovgmDollars(q.left)}</small></span>
        ${q.ok?call(p.id,'선임'):'<small class="warn">예산 부족</small>'}</div>`;
    }).join('')}`,years);
  /* 12-18 league parity: the other departments of the club in the domestic structure (96 clubDepts); stage 3 (12-19): hired through ovgmDeptPanel */
  const depts=clubDeptView(clubDepts(lg,c),{skip:['coach']});
  return `<div class="ovgm-grid ovgm-crew">${team}<div class="ovgm-stack ovgm-candidates">${vacancy}${candidates}</div></div>${ovgmDeptPanel(lg,c,duration,years)}${depts?`<section class="ovgm-depts" aria-label="의무·프런트·스카우트·전력분석">${depts}</section>`:''}`;
}
/* stage 3 (12-19): department hiring (35zn), the same quote/sign as AI clubs; one seat at a time like the coach panel */
const OVD_HELP='의무 인력이 기본 인선보다 나으면 미국 리그 부상 기간이 줄고, 전력분석원은 경기 준비, 스카우트는 선수 평가 정확도에 반영됩니다. 프런트 팀장은 인건비에만 반영됩니다. 부서 인건비 예산은 지도자 예산과 따로 관리하고, 계약 마지막 해에 재계약할 수 있으며 중도 교체 위약금은 남은 연봉의 25%입니다.';
function ovgmDeptPanel(lg,c,duration,years){
  const seats=ovdSeats(lg);if(!seats.length)return '';
  const s=seats.find(x=>x.k===UI.ovgmDept)||seats[0],now=ovdPerson(lg,c,s.k),fin=ovdFinance(lg,c);
  const val=p=>ratingChip(dv(ovdValue(s,p)));
  const call=(id,txt)=>ovgmLink('ovgmDeptContract',[lg,c,s.k,id,duration,now.id].join('|'),txt);
  const quote=id=>ovdQuote(lg,c,s.k,id,duration),ext=quote(now.id),fire=quote('release');
  const who=p=>`<div><b>${esc(p.name)}</b> ${p.age}세${p.def?' · 기본 인선':''}<small>${esc(OVD_KIND[s.kind])} ${val(p)}${p.car?' · '+esc(p.car):''}</small></div>`;
  const facts=`<dl class="ovgm-facts">${[['부서 예산',fin.budget],['연봉 총액',fin.pay],['지급한 위약금',fin.fees],['남은 예산',fin.free]].map(([l,x])=>`<div><dt>${l}</dt><dd class="num">${ovgmDollars(x)}</dd></div>`).join('')}</dl>`;
  const cur=`<div class="ovgm-detail">${who(now)}<span>${s.l}<small>${now.end}년까지 · ${ovgmDollars(now.sal)}</small></span>${ext?.ok?call(now.id,'재계약'):''}${fire?.ok?call('release','해임'):''}</div>`;
  const market=ovdMarket(lg,c,s.k).sort((a,b)=>ovdValue(s,b)-ovdValue(s,a)||a.sal-b.sal).map(p=>{const q=quote(p.id);
    return `<div class="ovgm-dir">${who(p)}<span>연 ${ovgmDollars(p.sal)}<small>잔여 ${ovgmDollars(q?.left??0)}</small></span>${q?.ok?call(p.id,'선임'):'<small class="warn">예산 부족</small>'}</div>`;}).join('');
  const pick=ovgmSelector('자리','ovgmDept',seats.map(x=>[x.k,OVD_KIND[x.kind]+' · '+x.l]),s.k);
  return `<div class="ovgm-grid ovgm-dept-hire">${ovgmPanel('부서 인사 '+hiI(OVD_HELP),facts+cur,pick)}${ovgmPanel(s.l+' 후보',`<p class="muted">선임하면 현직과 교체됩니다. 남는 예산은 위약금을 포함한 금액입니다.</p>${market}`,years)}</div>`;
}
Object.assign(A,{
  ovgmRole(v,el){
    if(!Object.hasOwn(OVGM_ROLES,v))return;
    UI.ovgmRole=v;render();
    if(el?.tagName==='BUTTON'&&innerWidth<=960)document.querySelector('.ovgm-candidates')?.scrollIntoView({block:'start'});
  },
  ovgmYears(v){if([1,2,3].includes(+v)){UI.ovgmYears=+v;render();}},
  ovgmDept(v){if(typeof v==='string'&&/^(med|front|scout|ana):/.test(v)){UI.ovgmDept=v;render();}},
  ovgmDeptContract(v){
    const [lg,cs,k,pid,len,expected]=String(v).split('|'),c=Number(cs);
    if(!ovgmOwn(lg,c)||!ovdSeat(lg,k))return;
    const who=ovdPerson(lg,c,k),id=pid===String(who.id)?who.id:pid,q=ovdQuote(lg,c,k,id,+len);
    if(!q?.ok||expected!==String(who.id))return toast('후보와 예산을 다시 확인해 주세요.',{error:true});
    const verb=q.fire?'해임':q.extend?'재계약':'선임',to=q.next||q.back;
    ovgmConfirm(q.s.l+' '+verb,[
      q.extend?who.name+' · 계약 '+len+'년 연장':q.fire?who.name+' 해임 · 기본 인선 '+to.name+' 복귀':who.name+' 퇴임 · '+to.name+' 선임',
      to.end+'년까지 · 연봉 '+ovgmDollars(to.sal),
      '위약금 '+ovgmDollars(q.fee)+' · 남은 부서 예산 '+ovgmDollars(q.left)
    ],'새 계약은 즉시 적용됩니다.',verb+' 확정',
      ()=>ovgmChange(ovdSign(lg,c,k,id,+len,false,who.id),'부서 인사를 반영했습니다.'));
  },
  ovgmCoachContract(v){
    const [lg,c,r,pid,len,expected]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c)||!Object.hasOwn(OVGM_ROLES,r))return;
    const who=ovgmCoach(lg,c,r),id=pid===String(who.id)?who.id:pid;
    const q=ovgmCoachQuote(lg,c,r,id,+len);
    if(!q?.ok||expected!==String(who.id))return toast('후보와 예산을 다시 확인해 주세요.',{error:true});
    const verb=q.fire?'해임':q.extend?'재계약':'선임';
    ovgmConfirm(OVGM_ROLES[r][0]+' '+verb,[
      q.extend?who.n+' · 계약 '+len+'년 연장':who.n+' 퇴임 · '+q.next.n+(q.fire?' 대행':' 선임'),
      q.next.end+'년까지 · 연봉 '+ovgmDollars(q.next.sal),
      '위약금 '+ovgmDollars(q.fee)+' · 남은 인건비 '+ovgmDollars(q.left)
    ],q.fire?'후임을 선임하기 전까지 대행이 맡습니다.':'새 계약은 즉시 적용됩니다.',verb+' 확정',
      ()=>ovgmChange(ovgmCoachSign(lg,c,r,id,+len,false,who.id),'지도자 인사를 반영했습니다.'));
  }
});
function ovgmTacticPanel(lg,c,o){
  const key=ovgmClubKey(lg,c),coach=ovgmCoach(lg,c,'mgr'),tac=ovgmTac(lg,c,coach);
  const presets=Object.entries(OVGM_PRESETS).map(([k,[l]])=>ovgmLink('ovgmTactic',key+':preset:'+k,l)).join('');
  const select=Object.entries(OVGM_STRATEGY).map(([k,[label,options]])=>{
    const items=[['auto','감독 위임'],...Object.entries(options)];
    return `<label>${label}${ovgmChoice(label,'ovgmTactic',items,o.plan?.[k]||'auto',key+':'+k+':')}
      <small>적용 · ${options[tac[k]]}</small></label>`;
  }).join('');
  const data=G.ovl[lg],gm=data.cur?.gm||data.h[0],s=gm?.tactics?.[c];
  const stats=s?.games?`<dl class="ovgm-facts">${[
    ['도루 / 실패',s.sb+' / '+s.cs],['희생번트',s.sh+'회'],['추가 진루 / 주루사',s.advance+' / '+s.thrown],
    ['선발 평균 이닝',(s.spOut/3/s.games).toFixed(2)]
  ].map(([l,x])=>`<div><dt>${l}</dt><dd class="num">${x}</dd></div>`).join('')}</dl>`:emptyState('시즌을 시작하면 경기에서 나온 작전을 집계합니다.');
  return `<div class="ovgm-grid">${ovgmPanel('팀 전술',`<div class="ovgm-detail">${presets}</div>
    <p>유형을 고르면 기존 전술을 바꿉니다. 항목별로 다시 조정할 수 있습니다.</p>
    <div class="ovgm-tactics">${select}</div>`,ovgmLink('ovgmTab','lineup','타순·투수진'))}
    <div class="ovgm-stack">${ovgmPanel('감독의 경기 운영',`<p><b>${esc(coach.n)} 감독 · ${OVGM_MANAGER_STYLE[coach.style]}형</b></p>
      <p>위임한 항목은 감독 성향과 단장 방침을 따릅니다. 직접 정한 지시는 다음 경기부터 적용됩니다.</p>
      <p class="muted">맞혀 치면 삼진과 홈런이 줄고, 끈질긴 승부는 볼넷과 삼진을 늘립니다. 적극적인 주루는 추가 진루와 주루사 확률을 함께 높입니다.</p>
      <p class="muted">전진 수비는 단타와 희생플라이를 줄이는 대신 장타를 허용할 위험이 있습니다. 빠른 교체와 긴 등판은 선발의 기준 투구 이닝을 한 이닝씩 조정합니다.</p>`,ovgmLink('ovgmTab','staff','감독·코치'))}
      ${ovgmPanel((!data.cur&&gm?.y?gm.y+'년 ':'')+'정규시즌 작전'+(s?.games?' · '+s.games+'경기':''),stats)}
    </div></div>`;
}
function ovgmLineupPanel(lg,c,o){
  const key=ovgmClubKey(lg,c),people=ovsPlateGroups(lg,G.year,c)[c];
  const team=ovgmExpectedField(lg,c,people),tac=team.roster.tac;
  const line=(kind,slot,p)=>{
    const title=kind==='cl'?'마무리':(slot+1)+(kind==='sp'?'선발':'번 타자');
    const pool=ovgmDepthCandidates(lg,c,kind,people);
    const options=pool.map(x=>[x.id,(x.p?x.role||'투수':x.pos||'야수')+' · '+ovgmName(x)]);
    const current=o.depth?.[kind]?.[slot],missing=current&&!pool.some(x=>x.id===current);
    if(missing)options.unshift([current,'출전 불가 · 지정 유지']);
    const name=p?.id!=null?ovgmName(p.k===-2?p.arm:p):'미정';
    const expected=kind==='bat'?(team.spots.get(p?.id)||'')+' · '+name:kind==='sp'&&team.sp===p?name+' · 다음 선발':name;
    return `<div class="ovgm-depth">
      <b>${title}</b>${ovgmChoice(title,'ovgmDepth',[['0','감독 위임'],...options],current||0,key+':'+kind+':'+slot+':')}
      <span>${esc(expected)}${missing?'<small class="warn">지정 선수 출전 불가</small>':''}</span>
    </div>`;
  };
  const bats=ovgmSeq(9).map(i=>line('bat',i,team.bat[i])).join('');
  const pitching=ovgmSeq(+tac.rotation).map(i=>line('sp',i,team.rotation[i])).join('')+line('cl',0,team.bullpen[0]);
  const note=team.pinch?'이번 경기장은 지명타자가 없습니다. 타순을 지정하면 9번은 선발 투수가 맡고 7회부터 대타로 교체합니다.':'수비 위치는 본래 포지션과 남는 자리에 맞춰 배치합니다.';
  return `${ovgmPanel('다음 경기 예상 명단',`<p>지정한 선수는 가능한 날 우선 출전합니다. 같은 선수를 다른 순번에 지정하면 두 자리가 바뀝니다. ${note}</p>`,
    ovgmLink('ovgmTab','players','기용 명단')+ovgmLink('ovgmTab','tactics','전술')+ovgmLink('ovgmDepthReset',key,'전체 위임'))}
    <div class="ovgm-grid">${ovgmPanel('타순',bats)}${ovgmPanel('투수진 · '+tac.rotation+'선발',pitching+'<p class="muted">선발이 부족하면 있는 인원으로 순번을 돌립니다. 마무리는 구원 투수 중에서 정합니다.</p>')}</div>`;
}
Object.assign(A,{
  ovgmTactic(v){
    const [lg,c,k,val]=ovgmParseKey(v);
    const err=ovgmSetTac(lg,c,k,val);
    if(err)render();
    ovgmChange(err,'팀 전술을 변경했습니다.');
  },
  ovgmDepth(v){
    const [lg,c,kind,slot,id]=ovgmParseKey(v);
    const err=ovgmSetDepth(lg,c,kind,+slot,+id);
    if(err)render();
    ovgmChange(err,'기용 순서를 반영했습니다.');
  },
  ovgmDepthReset(v){
    const [lg,c]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c))return;
    ovgmConfirm('타순·투수진 위임',['지정한 타순, 선발 순번, 마무리를 모두 해제합니다.'],'기용 명단의 우선 기용과 제외는 유지됩니다.','감독에게 위임',
      ()=>ovgmChange(ovgmSetDepth(lg,c,'reset'),'감독에게 기용 순서를 맡겼습니다.'));
  }
});
