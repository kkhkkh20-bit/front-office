/* Roster and full-league Excel files share the same player fields. The game uses
   raw 20–80 grades even when its UI is on a different display scale. Generated
   pitches and detail offsets stay automatic until explicitly customized. */
const EXL_PERSON_COLS=[
  ...Object.entries(EDR_PERS).map(([k,[label,hint,lo,hi]])=>['pers.'+k,label,lo+'~'+hi+' 정수. '+hint+'.']),
  ['mor','사기','0~100 정수.'],
  // Keep the legacy column name in existing roster workbooks.
  ['pop','인기(명성)','팬 인기 0~100 정수. 리그·글로벌 명성은 경기 기록으로 계산합니다.'],
  ['inj','부상 체질',EDR_INJ_MIN+'~'+EDR_INJ_MAX+' 정수. 낮을수록 튼튼합니다.']
];
const EXL_PITCH_COLS=[
  ['ars.velo','평균 구속','직구 평균 구속. '+EDR_VELO[0]+'~'+EDR_VELO[1]+'km/h.'],
  ['ars.fb','직구 비율','0~100. 구종별 비율의 합은 100으로 맞춥니다.'],
  ...Array.from({length:EDR_ARS_MAX},(_,i)=>[
    ['ars.k'+i,'구종 '+(i+1),'직구 외 구종을 우선순위대로 넣습니다. 중복 불가. ‘없음’으로 지웁니다.'+(i?'':' ‘자동’으로 게임이 정한 구종으로 되돌립니다.')],
    ['ars.g'+i,'구종 '+(i+1)+' 완성도','구위에서 ±'+EDR_ARS_Q+' 이내, 소수 첫째 자리까지. 비우면 구위와 같습니다.'],
    ['ars.u'+i,'구종 '+(i+1)+' 비율','0~100. 직구와 다른 구종을 합쳐 100이 되도록 조정합니다.']
  ]).flat()
];
const EXL_PITCH_HEADERS=new Set(EXL_PITCH_COLS.map(c=>c[1]));
const exlRxLabel=(k,label)=>'세부 '+(k==='vl'?'좌타·좌투 상대':k==='vr'?'우타·우투 상대':label);
const exlRxCols=()=>RT2_FIELDS.map(([k,label])=>['rx.'+k,exlRxLabel(k,label),'20~80. '+(RT2_HINT[k]||'')+' 빈칸은 게임 기본값을 유지합니다.']);
const exlPxCols=()=>FIELDK.map(k=>['px.'+k,POSK[k]+' 경험','주 포지션 외 수비 경험. 0~100 정수.']);
const exlPlayerCols=()=>[...EXL_PLAY,...EXL_PERSON_COLS,...EXL_PITCH_COLS,...exlRxCols(),...exlPxCols()];
function exlDetailRules(lists,rg){
  rg('평균 구속',...EDR_VELO); rg('직구 비율',0,100,1); rg('인기(명성)',0,100);
  for(let i=1;i<=EDR_ARS_MAX;i++){
    const label='구종 '+i;
    lists[label]=[...PITCHES_ALL,'없음',...(i===1?['자동']:[])];
    rg(label+' 완성도',0,100,1); rg(label+' 비율',0,100,1);
  }
  for(const [,name] of exlRxCols())rg(name,20,80,1);
  for(const [,name] of exlPxCols())rg(name,0,100);
}
function exlDetailCells(p){
  const pe=edrPersOf(p), out={mor:Math.round(p.mor??62),pop:Math.round(p.pop||0),inj:edrInjV(p)};
  for(const k of Object.keys(EDR_PERS))out['pers.'+k]=pe[k];
  if(p.isP){
    const v=veloOf(p);
    if(Number.isFinite(v)&&v>=EDR_VELO[0])out['ars.velo']=v;
    if(Array.isArray(p.ars)){
      out['ars.fb']=pitchUseOf(p,'직구');
      p.ars.forEach((x,i)=>{
        out['ars.k'+i]=x.k;
        out['ars.g'+i]=edrR1(p.r.stf+(+x.q||0));
        out['ars.u'+i]=pitchUseOf(p,x.k);
      });
    }
  }else if(p.pexp){
    for(const k of FIELDK)if(p.pos!==k)out['px.'+k]=Math.round(p.pexp[k]||0);
  }
  if(p.rx||p.foreign&&p.adapt!=null)for(const [k] of RT2_FIELDS){
    if(!(p.rx&&Object.hasOwn(p.rx,k))&&!(k==='adp'&&p.foreign&&p.adapt!=null))continue;
    if(rt2Applies(p,k))out['rx.'+k]=clamp(edrR1(rt2Val(p,k)),20,80);
  }
  return out;
}
/* Validate against the final stuff grade before any row writes. A velocity alone
   must not freeze the default pitch mix. A missing column is never a deletion. */
function exlPitchPlan(p,values,old={}){
  const keys=Object.keys(values).filter(k=>k.startsWith('ars.')&&exlText(values[k])!==exlText(old[k]));
  if(!keys.length)return null;
  if(!p.isP)return {err:'투수만 구속과 구종을 입력할 수 있습니다.'};
  const merged={...old,...values}, at=k=>exlText(merged['ars.'+k]);
  const velo=at('velo')||null;
  if(velo!=null&&(!Number.isFinite(+velo)||+velo<EDR_VELO[0]||+velo>EDR_VELO[1]))return {err:'평균 구속은 '+EDR_VELO[0]+'~'+EDR_VELO[1]+'km/h로 넣어 주세요.'};
  if(keys.every(k=>k==='ars.velo'))return {velo};
  if(at('k0')==='자동'){
    if(keys.some(k=>k!=='ars.velo'&&k!=='ars.k0'&&exlText(values[k])))return {err:'구종 1이 자동이면 나머지 구종과 완성도·비율을 비워 주세요.'};
    return {reset:true,velo};
  }
  const stf=values['r.stf']!=null?clamp(edrR1(+values['r.stf']),20,80):p.r.stf;
  const list=[];
  for(let i=0;i<EDR_ARS_MAX;i++){
    const k=at('k'+i), g=at('g'+i), u=at('u'+i);
    if(k==='없음')continue;
    if(!k){
      if(g||u)return {err:'구종 '+(i+1)+'의 이름을 넣어 주세요.'};
      continue;
    }
    list.push({k,q:g===''?0:edrR1(+g-stf),u:u===''?null:+u});
  }
  const shares=[at('fb')===''?null:+at('fb'),...list.map(x=>x.u)];
  const missing=shares.filter(v=>v==null).length, total=shares.reduce((a,b)=>a+(b??0),0);
  const def=missing?Math.max(0,100-total)/missing:0;
  list.forEach(x=>{ x.u??=def; });
  const arsenal={velo,fbU:shares[0]??def,list};
  const err=edrArsenalErr(p,arsenal);
  return err?{err}:{arsenal};
}
function exlPitchApply(p,plan){
  if(!plan)return;
  if(plan.arsenal){
    const r=edrArsenal(p.id,plan.arsenal);
    if(r.err)throw Error(r.err);
    return;
  }
  let changed=false;
  if(plan.reset&&Array.isArray(p.ars)){ delete p.ars; delete p.fbU; changed=true; }
  if(plan.velo!=null&&Math.round(+plan.velo)!==veloOf(p)){
    p.velo=edrVeloOffset(p,+plan.velo); changed=true;
  }
  if(changed)edrCommit('rating',p.name+' 구종·평균 구속 변경',true);
}
/* A number of advanced ratings depend on the player's base ratings, handedness
   and personality. Validate up front, but set them only after those fields. */
function exlLatePlan(p,edit){
  if(!edit.rx&&!edit.px)return null;
  const after=edit.pos?{...p,pos:edit.pos}:p, later={};
  if(edit.rx){
    for(const [k,v] of Object.entries(edit.rx)){
      if(!rt2Applies(after,k))return {err:rt2Label(k,after)+'은 이 선수에게 없는 세부 능력입니다.'};
      if(!Number.isFinite(+v)||+v<20||+v>80)return {err:rt2Label(k,after)+' 값은 20~80으로 넣어 주세요.'};
    }
    later.rx=edit.rx; delete edit.rx;
  }
  if(edit.px){
    for(const [k,v] of Object.entries(edit.px)){
      const err=edrFieldErr(after,'px.'+k,v);
      if(err)return {err};
    }
    later.px=edit.px; delete edit.px;
  }
  return {later};
}
function exlLateApply(p,plan){
  if(!plan)return;
  const r=edrPlayer(p.id,plan.later);
  if(r.err)throw Error(r.err);
  // Set explicit values even if the generated grade rounded to the same
  // tenth. Process dependent grades after range/arm, in canonical order.
  if(!plan.later.rx)return;
  for(const [k] of RT2_FIELDS){
    if(plan.later.rx[k]==null)continue;
    const v=edrR1(+plan.later.rx[k]);
    if((p.rx?.[k]==null||['rea','acc','dp','cs'].includes(k))&&rt2Val(p,k)!==v)rt2Set(p,k,v);
    // Preserve explicit matches to the generated grade on the next export.
    if(k!=='adp'||!p.foreign||p.adapt==null)(p.rx??={})[k]??=0;
  }
}
