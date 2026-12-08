/* Spreadsheet columns use the editor's stored units, independently of the display scale. */
const EXL_PLAY=[
  ['id','id','선수 식별 번호. 유지하면 이름과 소속을 바꿀 수 있습니다.'],
  ['name','이름','12자 이내. 글자 포함.'],
  ['team','구단','구단명 또는 약칭. 자유계약 풀로 보내려면 소속 없음.'],
  ['pos','포지션','C, 1B, 2B, 3B, SS, LF, CF, RF, DH. 투수는 현재 보직만 유지.'],
  ['hand','투타','우투우타, 좌투좌타 등. 투는 우·좌, 타는 우·좌·양.'],
  ['birth','생년월일','YYYY-MM-DD. 월·일만 편집할 수 있습니다.'],
  ['no','등번호','구단 내에서 사용 중이거나 영구결번이 아닌 0~99.'],
  ['foreign','외국인','용병·아시아·빈칸. 확인용.'],
  ...Object.entries(EDR_RL).map(([k,l])=>['r.'+k,l,'능력치 원값 20~80. 소수 첫째 자리까지.']),
  ['pot','잠재력','20~80'],
  ...Object.entries(EDR_RL).map(([k,l])=>['twr.'+k,'겸업 '+l,'겸업 반대 역할의 능력치 원값 20~80.']),
  ['twpot','겸업 잠재력','20~80. 투타겸업 선수만.'],
  ['sal','연봉','백만원 단위 정수. 해당 시즌 최저 연봉~'+EDR_SAL_MAX+'. 소속 구단이 있는 선수만.'],
  ['yrs','계약 남은 연수','국내 다년 계약은 1~8. 다년 계약 전환 시 2~8.'],
  ['multi','다년 계약','Y 또는 N. 소속 구단이 있는 국내 선수만.'],
  ['svc','FA 연수','국내 선수의 FA 등록 연수 0~20.'],
  ['rsy','외국인 재계약 연차','소속 구단이 있는 외국인 선수의 재계약 연차 0~20.'],
  ['fEnd','외국인 계약 마지막 시즌','현재 계약 기준 시즌부터 최대 2시즌 추가.']
];
const EXL_CLUB=[
  ['id','id','구단 식별 번호. 구단명을 바꿀 때 유지하세요.'],
  ['disp','구단명','표시 이름 14자 이내.'],
  ['abbr','약칭','공백 없이 6자 이내.'],
  ['city','연고지','확인용.'],
  ['stad','구장명','16자 이내.'],
  ['cap','수용 인원','현재 좌석 수. 확인용.'],
  ['c1','주색','#RRGGBB'],
  ['c2','보조색','#RRGGBB'],
  ['parent','모기업','확인용.']
];
const EXL_STAT=['이름','구단','연도','리그','역할','경기','타석','아웃','안타','홈런','타점','실점','자책점','삼진'];
function exlStaffColumns(){
  const labels={...PATCH_STAFF.mgr,...PATCH_STAFF.scout,
    ...Object.fromEntries(Object.entries(CAB).map(([key,label])=>['coach.'+key,label]))};
  return [
    ['id','id','스태프 식별 번호. 유지하세요.'],
    ['name','이름','12자 이내.'],
    ['club','구단','구단명 또는 약칭. 확인용.'],
    ['role','보직','감독·코치·스카우트 등의 보직. 확인용.'],
    ['face','얼굴 번호','0~39. 빈칸이면 기존 얼굴을 유지합니다.'],
    ...Object.entries(labels).map(([k,v])=>[k,v,'해당 보직의 값만 고칩니다. 나이 25~80, 스카우트 등급 1~5·평가 보정 -20~20, 그 외 0~100.'])
  ];
}
function exlStaffCells(row){
  const {p,kind,role,club}=row;
  const cells={id:p.id,name:p.name,club:tfull(club),role,face:p.patchFace};
  for(const k of Object.keys(PATCH_STAFF[kind]))cells[k]=patchStaffValue(row,k);
  if(kind==='coach')for(const [k,v] of Object.entries(cAb(p)))cells['coach.'+k]=v;
  return cells;
}
function exlStaffEdit(row,values,old,clubs){
  if(values.role!=null&&values.role!==old.role)return '보직은 확인용입니다.';
  if(values.club!=null&&values.club!==old.club&&clubs.get(values.club)!==row.club)return '구단은 확인용입니다.';
  const v={abilities:{}};
  if(values.name!=null)v.name=values.name;
  if(values.face!=null&&values.face!==exlText(old.face))v.face=+values.face;
  for(const [k,n] of Object.entries(values)){
    if(['id','name','club','role','face'].includes(k)||n===exlText(old[k]))continue;
    const key=k.startsWith('coach.')?k.slice(6):k;
    if(k.startsWith('coach.')?row.kind!=='coach':!Object.hasOwn(PATCH_STAFF[row.kind],key))
      return '해당 보직의 능력이 아닙니다.';
    v.abilities[key]=n;
  }
  return patchStaffEdit(row,v).err||'';
}
const exlHead=cols=>cols.map(c=>c[1]);
const exlText=v=>String(v??'').trim();
const exlTeamName=id=>id==null?'소속 없음':tfull(id);
const exlBirth=p=>bdText(p).replace(/\./g,'-');
function exlPlayerCells(p){
  const signed=p.team!=null, foreign=!!p.foreign;
  return {id:p.id,name:p.name,team:exlTeamName(p.team),pos:p.pos,hand:p.th&&p.bt?p.th+'투'+p.bt+'타':'',
    birth:exlBirth(p),no:p.noT===p.team||p.team==null?p.no:'',foreign:p.foreign||'',pot:p.pot,twpot:p.tw?.pot,
    sal:signed?p.sal:'',yrs:signed&&!foreign?(p.yrs??0):'',multi:signed&&!foreign?(p.faC?'Y':'N'):'',
    svc:foreign?'':p.svc??0,rsy:signed&&foreign?p.rsy??0:'',fEnd:signed&&foreign?edrFEnd(p):'',
    ...Object.fromEntries(Object.keys(EDR_RL).flatMap(k=>[['r.'+k,p.r?.[k]],['twr.'+k,p.tw?.r?.[k]]]))};
}
function exlClubCells(t){
  const [c1,c2]=tpal(t), stadium=t.stad;
  // Stadium helpers can initialize legacy fields even in a read.
  t.stad=stadium&&{...stadium};
  try{
    return {id:t.id,disp:tfull(t),abbr:tnick(t),city:t.city,stad:stadName(t.id),cap:stadCap(t.id),c1,c2,
      parent:G.ownership?.clubs?.[t.id]?.parent?.name??t.parent??(t.indie?'독립 구단':'')};
  }finally{
    if(stadium===undefined)delete t.stad;
    else t.stad=stadium;
  }
}
const exlRow=(cols,o)=>cols.map(([k])=>o[k]??'');
function exlDraft(fn){
  const base=G;
  return viewMemoHold(()=>{
    G=structuredClone(base);
    try{return fn(base);}finally{G=base;}
  });
}
function exlWorkbook(template=false,playersOnly=false){
  const why=edrWhy();
  if(why)throw Error(why);
  return exlDraft(()=>{
    const players=Object.values(G.players);
    const sample={name:'하별솔',team:'은하 여우',pos:'CF',hand:'우투좌타',birth:'2002-05-17',no:42,'r.con':52,pot:61,sal:80,yrs:1,multi:'N',svc:2};
    const sheets={'선수':[exlHead(EXL_PLAY),...(template?[exlRow(EXL_PLAY,sample)]:players.map(p=>exlRow(EXL_PLAY,exlPlayerCells(p))))]};
    if(playersOnly)return sheets;
    const clubs=template?[{disp:'은하 여우',abbr:'은하',city:'별마루',stad:'별마루 구장',cap:18000,c1:'#215381',c2:'#EFCA72',parent:'은하정밀'}]:G.teams.map(exlClubCells);
    const stats=[], staff=[];
    if(!template){
      const roster=[...players,...Object.values(G.arch||{}).map(a=>archP(a))];
      for(const p of roster){
        for(const [h,q] of twRowsBoth(p)){
          if(!['1군','퓨처스'].includes(h.lvl))continue;
          stats.push([p.name,exlTeamName(h.t),h.y2?h.y+'~'+h.y2:h.y,h.lvl,q.isP?'투수':'타자',h.g,h.pa,h.outs,h.h,h.hr,h.rbi,q.isP?h.r:'',h.er,h.so]);
        }
      }
      staff.push(...patchStaffRows().map(exlStaffCells));
    }
    const staffCols=exlStaffColumns();
    return {'구단':[exlHead(EXL_CLUB),...clubs.map(t=>exlRow(EXL_CLUB,t))],'선수':sheets['선수'],
      '기록':[EXL_STAT,...(template?[[sample.name,sample.team,2025,'1군','타자',75,250,'',67,7,36,'','',41]]:stats)],
      '스태프':[exlHead(staffCols),...(template?[exlRow(staffCols,{name:'유새봄',club:sample.team,role:'감독',age:49,tac:57})]:staff.map(p=>exlRow(staffCols,p)))],
      '설명':[['시트','열','설명'],
        ...EXL_CLUB.map(([,label,help])=>['구단',label,help]),
        ...EXL_PLAY.map(([,label,help])=>['선수',label,help]),
        ...EXL_STAT.map(label=>['기록',label,'연도별 1군·퓨처스 기록. 확인용.']),
        ...staffCols.map(([,label,help])=>['스태프',label,help]),
        ['공통','빈칸','기존 값을 유지합니다. 양식의 가상 예시 행은 기존 선수나 구단을 추가하지 않습니다.'],
        ['공통','식별','id 열이 없으면 선수는 이름·구단·생년월일이 모두 일치해야 합니다.']]
    };
  });
}

function exlReadRows(rows,cols,sheet,result){
  if(!Array.isArray(rows)||!rows.length)return [];
  const keys=new Map(cols.flatMap(([key,label])=>[[label,key],[key.toLowerCase(),key]]));
  const used=new Set();
  const head=rows[0].map(v=>{
    const label=exlText(v).replace(/^\uFEFF/,'');
    if(!label)return null;
    const key=keys.get(label)||keys.get(label.toLowerCase());
    if(!key)result.notes.push(`${sheet}의 ‘${label}’ 열은 건너뜁니다.`);
    else if(used.has(key))result.notes.push(`${sheet}의 중복 열 ‘${label}’은 건너뜁니다.`);
    else {used.add(key);return key;}
    return null;
  });
  return rows.slice(1).flatMap((cells,i)=>{
    const values=Object.fromEntries(head.flatMap((k,j)=>k&&exlText(cells[j])!==''?[[k,exlText(cells[j])]]:[]));
    return Object.keys(values).length?[{line:i+2,values,hasId:used.has('id')}]:[];
  });
}
function exlDate(v){
  const m=/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(v);
  return m?[m[1],m[2].padStart(2,'0'),m[3].padStart(2,'0')].join('-'):v;
}
function exlLookup(values,key){
  const lookup=new Map();
  for(const o of values)for(const k of new Set(key(o))){
    if(k!=='')lookup.set(k,lookup.has(k)?null:o.id);
  }
  return lookup;
}
function exlChanges(cols,old,next,input){
  const changes=[],clamped=[];
  for(const [k,label] of cols){
    if(exlText(old[k])!==exlText(next[k]))changes.push(`${label} ${old[k]??'빈칸'} → ${next[k]??'빈칸'}`);
    if((k.startsWith('r.')||k.startsWith('twr.')||['pot','twpot','sal','yrs','svc','rsy','fEnd'].includes(k))&&
        Object.hasOwn(input,k)&&Number.isFinite(+input[k])&&+input[k]!==next[k])
      clamped.push(`${label} ${input[k]} → ${next[k]??'빈칸'}`);
  }
  return {changes,clamped};
}
function exlClubEdit(id,input,old){
  const patch={};
  for(const [k,v] of Object.entries(input)){
    if(exlText(old[k])===v||k==='id')continue;
    if(['city','cap','parent'].includes(k))return `${EXL_CLUB.find(c=>c[0]===k)[1]}은(는) 확인용입니다.`;
    if(k!=='stad')patch[k]=v;
  }
  const r=edrTeam(id,patch);
  if(r.err)return r.err;
  if(input.stad!=null&&input.stad!==old.stad){
    const e=stadRenameSet(id,input.stad);
    if(e)return e;
    if(stadName(id)!==old.stad)edrCommit('cosm',`구장명 ${old.stad} → ${stadName(id)}`,false);
  }
  return '';
}
function exlPlayerEdit(id,input,old,clubs){
  const p=G.players[id], P={};
  if(input.team!=null&&input.team!==old.team&&clubs.get(input.team)!==p.team){
    const to=input.team==='소속 없음'?null:clubs.get(input.team);
    if(to==null&&input.team!=='소속 없음')return `구단 ‘${input.team}’을 찾을 수 없습니다.`;
    const r=edrMove(id,to);
    if(r.err)return r.err;
  }
  if(input.foreign!=null&&input.foreign!==old.foreign)return '외국인 구분은 확인용입니다.';
  let birth;
  for(const [k,v] of Object.entries(input)){
    if(exlText(old[k])===v||['id','team','foreign','no'].includes(k))continue;
    if(k==='hand'){
      const h=/^([우좌])투([우좌양])타$/.exec(v);
      if(!h)return `투타 ‘${v}’ 값을 확인해 주세요.`;
      P.th=h[1]; P.bt=h[2];
    }else if(k==='birth'){
      const date=exlDate(v);
      if(date===old.birth)continue;
      const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
      if(!d)return '생년월일은 YYYY-MM-DD 형식으로 넣어 주세요.';
      if(+d[1]!==bdYear(p))return '생년월일에서 태어난 해는 바꿀 수 없습니다.';
      const err=cosmBdErr(p,d[2],d[3]);
      if(err)return err;
      birth=d;
    }else if(k==='multi'){
      if(!/^[YN]$/i.test(v))return '다년 계약은 Y 또는 N으로 넣어 주세요.';
      P.multi=v.toUpperCase()==='Y';
    }else if(k.includes('.')){
      const [group,key]=k.split('.');
      (P[group]??={})[key]=v;
    }else P[k]=v;
  }
  if(P.pos!=null){
    const pos=EDR_POS.find(k=>k===P.pos.toUpperCase()||POSK[k]===P.pos);
    if(!pos&&P.pos!==p.pos)return `포지션 ‘${P.pos}’을 알 수 없습니다.`;
    P.pos=pos||p.pos;
  }
  const number=input.no!=null&&input.no!==exlText(old.no);
  if(number){
    const e=playerNoErr(id,input.no);
    if(e)return e;
  }
  const r=edrPlayer(id,P);
  if(r.err)return r.err;
  if(number){
    setPlayerNo(id,input.no);
    edrCommit('cosm',`${p.name} 등번호 ${old.no??'없음'} → ${p.no}`,false);
  }
  if(birth){
    cosmSetBd(id,birth[2],birth[3]);
    edrCommit('cosm',`${p.name} 생년월일 ${old.birth} → ${exlBirth(p)}`,false);
  }
  return '';
}

/* Record only changed paths. Both sides are needed to detect writes after a preview/import. */
function exlDelta(before,after,path=[],out=[]){
  if(Object.is(before,after))return out;
  if(before&&after&&typeof before==='object'&&typeof after==='object'&&
      Array.isArray(before)===Array.isArray(after)&&(!Array.isArray(before)||before.length===after.length)){
    for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
      if(!path.length&&k==='excelUndo')continue;
      exlDelta(before[k],after[k],[...path,k],out);
    }
  }else out.push([path,before??null,after??null,(before===undefined?1:0)|(after===undefined?2:0)]);
  return out;
}
function exlDeltaCheck(delta,side){
  return Array.isArray(delta)&&delta.every(entry=>{
    if(!Array.isArray(entry)||entry.length!==4)return false;
    const [path,before,after,missing]=entry;
    if(!Array.isArray(path)||!path.length||!path.every(k=>typeof k==='string'&&
      !['__proto__','prototype','constructor'].includes(k))||path[0]==='excelUndo')return false;
    const target=path.slice(0,-1).reduce((o,k)=>o&&Object.hasOwn(o,k)?o[k]:null,G);
    if(!target||typeof target!=='object')return false;
    const key=path.at(-1);
    const v=Object.hasOwn(target,key)?target[key]:undefined;
    const expected=side===1?before:after;
    return missing&side?v===undefined:JSON.stringify(v)===JSON.stringify(expected);
  });
}
function exlDeltaWrite(delta,side){
  for(const [path,before,after,missing] of delta){
    const target=path.slice(0,-1).reduce((o,k)=>o[k],G), key=path.at(-1);
    if(missing&side)delete target[key];
    else target[key]=structuredClone(side===1?before:after);
  }
  viewMemoReset();
}
function exlPayroll(){
  const all=G.teams.map(()=>0);
  for(const p of Object.values(G.players))if(p.team!=null&&G.teams[p.team])all[p.team]+=p.sal||0;
  return G.teams.map(t=>{
    const {pay,cap}=capInfo0(t.id);
    const warnings=[...new Set(foreignOf(t.id).flatMap(edrCapWarn))];
    if(pay>cap)warnings.unshift(`샐러리캡 ${money(cap)} 초과 ${money(pay-cap)}`);
    return {name:tfull(t),all:all[t.id],cap,pay,warnings};
  });
}
// A same-day result or a different club appointment also makes the transaction stale.
function exlStateKey(){
  return [G.year,G.day,G.mvN,G.user,+!!G.unemp,G.sea?.ulog?.length||0,
    G.games?.[0]?.day,G.games?.[0]?.gid,G.games?.[0]?.kind].join(':');
}
function exlPreview(sheets){
  const why=edrWhy();
  if(why)return {err:why};
  return exlDraft(base=>{
    const result={rows:[],errors:[],notes:[],state:exlStateKey(),base};
    const clubNames=()=>exlLookup(G.teams,t=>[tfull(t),tnick(t)]);
    const clubIds=clubNames(), originalTeams=G.teams.map(t=>exlClubCells(t));
    const originalPayroll=exlPayroll();
    const players=Object.values(G.players), playerIds=exlLookup(players,p=>
      [JSON.stringify([p.name,p.team??null,exlBirth(p)])]);
    const run=(sheet,cols,pick,read,edit,rollback)=>{
      const seen=new Set();
      for(const row of exlReadRows(sheets[sheet],cols,sheet,result)){
        const id=pick(row), {line,values}=row;
        const label=`${sheet} ${line}행`;
        if(id==null||!read(id)){result.errors.push(`${label}: 일치하는 대상을 찾을 수 없습니다.`);continue;}
        if(seen.has(id)){result.errors.push(`${label}: 앞 행과 같은 대상입니다.`);continue;}
        seen.add(id);
        const old=read(id);
        if(!Object.entries(values).some(([k,v])=>exlText(old[k])!==v))continue;
        const checkpoint=rollback(values,old)?structuredClone(G):null;
        const err=edit(id,values,old);
        if(err){
          if(checkpoint)G=checkpoint;
          result.errors.push(`${label}: ${err}`);
          continue;
        }
        const diff=exlChanges(cols,old,read(id),values);
        if(diff.changes.length||diff.clamped.length)result.rows.push({label,name:old.name??old.disp,...diff});
      }
    };
    run('구단',EXL_CLUB,({values:v,hasId})=>hasId?(v.id!=null&&/^\d+$/.test(v.id)?+v.id:null):clubIds.get(v.disp??v.abbr),
      id=>G.teams[id]&&exlClubCells(G.teams[id]),exlClubEdit,()=>true);
    const clubs=clubNames();
    for(const [name,id] of clubIds)if(!clubs.has(name))clubs.set(name,id);
    run('선수',EXL_PLAY,({values:v,hasId})=>{
      if(hasId)return v.id!=null&&/^\d+$/.test(v.id)?+v.id:null;
      const tid=v.team==='소속 없음'?null:clubIds.get(v.team);
      if(tid==null&&v.team!=='소속 없음')return null;
      return playerIds.get(JSON.stringify([v.name??'',tid,exlDate(v.birth??'')]));
    },
      id=>{
        const p=G.players[id];
        if(!p)return null;
        const cells=exlPlayerCells(p);
        // A simultaneous club rename must not turn the old exported club name into a transfer.
        if(p.team!=null&&p.team===base.players[id]?.team)cells.team=originalTeams[p.team].disp;
        return cells;
      },(id,v,old)=>exlPlayerEdit(id,v,old,clubs),(v,old)=>
        (v.team!=null&&v.team!==old.team)||(v.no!=null&&v.no!==exlText(old.no)));
    const staffById=new Map(patchStaffRows().map(row=>[row.p.id,row]));
    run('스태프',exlStaffColumns(),({values:v,hasId})=>hasId?v.id:patchStaffRows().find(row=>row.p.name===v.name&&row.club===clubIds.get(v.club)&&row.role===v.role)?.p.id,
      id=>staffById.has(id)?exlStaffCells(staffById.get(id)):null,
      (id,v,old)=>exlStaffEdit(staffById.get(id),v,old,clubs),()=>false);
    for(const name of Object.keys(sheets)){
      if(name==='기록')result.notes.push(`‘${name}’ 시트는 확인용입니다.`);
      else if(!['구단','선수','스태프','설명'].includes(name))result.notes.push(`‘${name}’ 시트는 건너뜁니다.`);
    }
    result.payroll=exlPayroll().map((t,i)=>({...t,before:originalPayroll[i].all}));
    result.delta=result.rows.some(row=>row.changes.length)?exlDelta(base,G):[];
    return result;
  });
}
function exlApply(preview){
  const why=edrWhy();
  if(why)return {err:why};
  if(!preview?.delta?.length)return {err:'적용할 변경이 없습니다.'};
  if(G.live)return {err:'경기가 진행 중입니다. 경기를 마친 뒤 다시 불러와 주세요.'};
  if(preview.base!==G||preview.state!==exlStateKey()||!exlDeltaCheck(preview.delta,1))
    return {err:'저장 상태가 바뀌었습니다. 파일을 다시 불러와 주세요.'};
  const delta=structuredClone(preview.delta);
  exlDeltaWrite(preview.delta,2);
  G.excelUndo={state:exlStateKey(),delta};
  return {n:preview.rows.filter(r=>r.changes.length).length};
}
function exlUndo(){
  const why=edrWhy();
  if(why)return {err:why};
  const u=G.excelUndo;
  if(!u)return {err:'되돌릴 엑셀 가져오기가 없습니다.'};
  if(G.live||u.state!==exlStateKey()||!exlDeltaCheck(u.delta,2))
    return {err:'가져온 뒤 저장 상태가 달라져 되돌릴 수 없습니다.'};
  exlDeltaWrite(u.delta,1);
  delete G.excelUndo;
  // Undo restores the saved revision number. Drop caches from its subsequent reuse.
  G={...G};
  _faCtx=null;
  return {n:1};
}
