/* Tactical instructions are club decisions. A blank setting delegates to
   the current manager, whose preferences also guide computer-run clubs. */
const OVGM_STRATEGY={
  hitting:['타격 접근',{normal:'균형',contact:'맞혀 치기',patient:'끈질긴 승부',power:'장타 노림'}],
  steal:['도루',{never:'금지',normal:'선별',often:'적극'}],
  bunt:['희생번트',{never:'금지',late:'후반',often:'적극'}],
  run:['추가 진루',{hold:'안전',normal:'균형',go:'적극'}],
  defense:['수비 위치',{normal:'기본',deep:'장타 방지',in:'전진 수비'}],
  hook:['선발 교체',{quick:'빠르게',normal:'표준',deep:'길게'}],
  rotation:['선발 로테이션',{'5':'5선발','6':'6선발'}],
  rest:['야수 휴식',{play:'주전 고정',normal:'순환',rotate:'휴식 보장'}]
};
const OVGM_PRESETS={
  auto:['감독 위임',{}],
  power:['장타 중심',{hitting:'power',bunt:'never',steal:'never',rest:'play',hook:'quick'}],
  small:['한 점 승부',{hitting:'contact',bunt:'often',steal:'often',run:'go',defense:'in'}],
  care:['체력 관리',{hitting:'patient',rotation:'6',rest:'rotate',hook:'quick',run:'hold'}],
  patient:['출루 중심',{hitting:'patient',bunt:'never',steal:'normal',run:'normal',defense:'deep'}]
};
const OVGM_DEPTH={bat:'타순',sp:'선발',cl:'마무리'};
function ovgmTac(lg,c,mgr=ovgmCoach(lg,c,'mgr')){
  const o=ovgmSlot(lg,c),s=mgr.style;
  const base={
    hitting:s==='power'?'power':s==='small'?'contact':s==='care'?'patient':'normal',
    steal:s==='small'?'often':s==='power'?'never':'normal',
    bunt:s==='small'?'often':s==='power'?'never':'late',
    run:s==='small'?'go':s==='care'?'hold':'normal',
    defense:s==='care'?'deep':s==='small'?'in':'normal',
    hook:s==='care'||o?.policy==='win'?'quick':s==='youth'?'deep':'normal',
    rotation:lg==='NPB'||s==='care'?'6':'5',
    rest:s==='care'||o?.policy==='youth'?'rotate':o?.policy==='win'?'play':'normal'
  };
  return {...base,...o?.plan};
}
function ovgmSetTac(lg,c,k,v,ai=false){
  if(!ovgmAllowed(lg,c,ai))return '담당 구단의 전술만 변경할 수 있습니다.';
  const o=ovgmSlot(lg,c);
  let label;
  if(k==='preset'){
    if(!Object.hasOwn(OVGM_PRESETS,v))return '전술을 다시 골라 주세요.';
    o.plan={...OVGM_PRESETS[v][1]};label=OVGM_PRESETS[v][0];
  }else{
    if(!Object.hasOwn(OVGM_STRATEGY,k))return '전술 항목을 확인해 주세요.';
    const [title,options]=OVGM_STRATEGY[k];
    if(v!=='auto'&&!Object.hasOwn(options,v))return '전술 지시를 다시 확인해 주세요.';
    if(v==='auto'){if(o.plan)delete o.plan[k];}else (o.plan??={})[k]=v;
    label=title+' · '+(options[v]||'감독 위임');
  }
  ovgmLog(o,'전술 변경 · '+label);
  ovgmInvalidate();return '';
}
function ovgmDepthCandidates(lg,c,kind,people=ovsPlateGroups(lg,G.year,c)[c]){
  const o=ovgmSlot(lg,c);
  return people.filter(p=>p.id!=null&&o?.reserve?.[ovgmPersonKey(p)]!==p.id&&
    (kind==='bat'?!p.p:kind==='sp'?p.p&&p.role==='SP':p.p&&p.role!=='SP'));
}
function ovgmSetDepth(lg,c,kind,slot,id){
  if(!ovgmAllowed(lg,c,false))return '담당 구단의 기용 순서만 바꿀 수 있습니다.';
  const o=ovgmSlot(lg,c);
  if(kind==='reset'){
    delete o.depth;ovgmInvalidate();ovgmLog(o,'타순과 투수 보직을 감독에게 위임');return '';
  }
  if(!Object.hasOwn(OVGM_DEPTH,kind)||!Number.isInteger(slot)||slot<0||
    slot>=(kind==='bat'?9:kind==='sp'?+ovgmTac(lg,c).rotation:1))return '기용 순번을 확인해 주세요.';
  const people=ovsPlateGroups(lg,G.year,c)[c];
  const p=ovgmDepthCandidates(lg,c,kind,people).find(p=>p.id===id);
  if(id!==0&&!p)return '출전 자격이나 선수의 보직이 바뀌었습니다.';
  const row=[...(o.depth?.[kind]||[])],other=row.indexOf(id);
  if(id&&other>=0)row[other]=row[slot]||0;
  row[slot]=id;
  const next={...o.depth,[kind]:row};
  const trial=ovgmSelect(lg,c,people,G.day,G.year,{...o,depth:next});
  const targets=new Set(ovgmPinned(next,+ovgmTac(lg,c).rotation));
  if(id)for(const q of people)if(targets.has(q.id)&&!trial.active.includes(q))return '현재 등록 한도와 기용 지시를 함께 지킬 수 없습니다.';
  if(id&&trial.active.filter(q=>!q.p).length<9)return '타순을 채울 수 있는 야수가 부족합니다.';
  o.depth=next;ovgmInvalidate();
  ovgmLog(o,OVGM_DEPTH[kind]+(kind==='cl'?'':' '+(slot+1))+' · '+(p?ovgmName(p):'위임'));return '';
}
function ovgmPinned(d,rotation){
  return [...(d?.bat||[]),...(d?.sp||[]).slice(0,rotation),...(d?.cl||[])].filter(Boolean);
}
function ovgmArrange(list,slots,n){
  const result=Array(n).fill(null),pool=list.slice();
  for(let i=0;i<n;i++){
    if(!slots?.[i])continue;
    const k=pool.findIndex(p=>p.id===slots[i]);if(k<0)continue;
    result[i]=pool.splice(k,1)[0];
  }
  return result.map(p=>p||pool.shift()).filter(Boolean);
}
function ovgmMatchPlan(lg,c){
  const staff=ovgmStaff(lg,c),t=ovgmTac(lg,c,staff.mgr);
  const grade=r=>(staff[r].skill-50)/20;
  const lead=(grade('mgr')+grade('hc'))*.5+ovdPrep(lg,c); /* 35zn: hired analysts */
  return {t,bat:grade('bc')+.4*lead,sp:grade('pc')+.4*lead,bp:grade('bp')+.4*lead,
    field:grade('dc'),catcher:grade('cc'),run:grade('rc')};
}
function ovgmFactors(attack,defense,relief){
  const t=attack.t,def=defense.t;
  const arm=relief?defense.bp:defense.sp;
  const edge=attack.bat-arm;
  return {
    bb:(t.hitting==='patient'?.018:t.hitting==='contact'?-.011:0)+edge*.002-defense.catcher*.002,
    k:(t.hitting==='contact'?-.037:t.hitting==='power'?.035:t.hitting==='patient'?.013:0)-edge*.004,
    hr:(t.hitting==='power'?.009:t.hitting==='contact'?-.006:t.hitting==='patient'?-.002:0)+edge*.001,
    hit:(t.hitting==='contact'?.011:t.hitting==='power'?-.009:t.hitting==='patient'?-.007:0)+
      edge*.003-defense.field*.003+(def.defense==='deep'?.006:def.defense==='in'?-.004:0),
    xb:def.defense==='deep'?-.033:def.defense==='in'?.029:0
  };
}
function ovgmGameTactics(home,away,inning){
  const t=home.t,def=away.t;
  return {
    steal:t.steal==='never'?0:t.steal==='often'?.21:.075,
    safe:clamp(.75+(home.run-away.catcher)*.045-(t.steal==='often'?.035:0),.55,.9),
    bunt:t.bunt==='never'?0:t.bunt==='often'?.23:inning>=7?.12:0,
    advance:(t.run==='hold'?-.16:t.run==='go'?.13:0)+home.run*.035-away.field*.03,
    risk:t.run==='go'?.14:t.run==='hold'?0:.04,
    sac:def.defense==='in'?.13:def.defense==='deep'?.30:.22
  };
}
