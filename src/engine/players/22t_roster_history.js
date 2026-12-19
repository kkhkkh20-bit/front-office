/* Optional pre-start records. No fake players, innings, service or draft
   rights. Store defensive lines separately from batting and pitching so a
   record-only season cannot count twice toward qualification or FA. */
const RS_PICK_HEADERS=['지명 연도','지명 구단','지명 방식','지명 라운드','전체 순번','이름','생년월일','포지션','출신 학교'];
const RS_FIELD_HEADERS=['이름','생년월일','연도','당시 구단','포지션','경기','선발','이닝','PO','A','E','도루허용','도루저지','포일'];
const rsPickExtra=g=>g?.rosterSet?.pastPicks||g?.rsPastPicks||[];
function rsHistoryBook(g,empty=false){
  const out=rsHeritageBook(g,empty), picks=rsPickExtra(g), field=[], noOf=g&&g===G?rsNoOfAll(g):()=>'';
  if(picks.length||empty)out.지명이력=[RS_PICK_HEADERS.slice(),...picks.map(({d,name,birth,pos,school})=>
    [d.y,d.club,d.kind,d.round??'',d.no??'',name,birth,pos,school])];
  if(g)for(const p of rsListed())if(p.rsField?.length)for(const a of p.rsField){
    field.push([p.name,exlBirth(p),a.y,a.club,a.pos,a.g,a.gs,a.o==null?'':ipStr(a.o),a.po,a.a,a.e,a.sb,a.cs,a.pb,noOf(p)].map(v=>v??''));
  }
  if(field.length||empty)out.수비기록=[[...RS_FIELD_HEADERS,RS_NO],...field];
  return Object.assign(out,rsYearsBook(g,empty));
}
function rsExtraRows(book,k,max,required,res,visit){
  const sh=book?.[k]; if(!sh?.length||sh.length===1)return;
  if(!Array.isArray(sh)||!Array.isArray(sh[0])||sh.length>max+1){
    res.errors.push(k+' 시트의 제목 행과 행 수를 확인해 주세요. 최대 '+max.toLocaleString('ko-KR')+'건입니다.');return;
  }
  const h=sh[0].map(exlText);
  if(required.some(col=>!h.includes(col))||h.some((v,i)=>v&&h.indexOf(v)!==i)){
    res.errors.push(k+' 시트의 필수 열('+required.join(' · ')+')과 중복 제목을 확인해 주세요.');return;
  }
  for(let i=1;i<sh.length;i++){
    const r=sh[i];if(!Array.isArray(r)||!r.some(v=>exlText(v)))continue;
    visit(col=>exlText(r[h.indexOf(col)]),msg=>res.errors.push(k+' '+(i+1)+'행: '+msg),i+1);
  }
}
function rsApplyPicks(book,res,live=false){
  const prior=live?rsPickExtra(G):[], more=[], start=G.rosterSet?.y||G.startY||G.year;
  const key=({d,name,birth})=>[d.y,d.club,name,birth].join('|');
  const seen=new Set(prior.map(key)), once=new Set();
  rsExtraRows(book,'지명이력',5000,['지명 연도','지명 구단','이름'],res,(get,fail)=>{
    const name=get('이름'), birth=rsWorldBirth(get('생년월일')), pos=get('포지션'), school=get('출신 학교');
    if(!rsWorldText(name,32)||!get('지명 구단')||!get('지명 연도')||(get('생년월일')&&!birth)||
        pos&&!rsWorldText(pos,16)||school&&!rsWorldText(school,64))return fail('연도, 구단, 이름, 생년월일, 위치와 학교를 확인해 주세요.');
    const v=Object.fromEntries(RS_CAREER_COLS.slice(0,5).map(([k,h])=>[k,get(h)]));
    const info=rsReadCareer(v,{age:birth?start-Number(birth.slice(0,4)):start},start);
    if(info.err)return fail(info.err);
    const o={d:info.draft,name,birth,pos,school};
    if(once.has(key(o)))return fail(name+'의 지명 기록이 중복됩니다.');
    once.add(key(o));
    if(!seen.has(key(o)))more.push(o);
  });
  if(!more.length||res.errors.length)return;
  if(prior.length+more.length>5000){res.errors.push('지명이력 합계는 5,000건까지입니다.');return;}
  if(G.rosterSet)G.rosterSet.pastPicks=prior.concat(more);
  else G.rsPastPicks=prior.concat(more);
  res.pastN=more.length;
}
// A game played and a full start carry different evidence. 'o' is the
// number of defensive outs, not baseball notation and not decimal innings.
function rsFieldProject(rows,start){
  const value={};
  for(const r of rows||[]){
    const w=rsYearWeight(start-r.y); if(!w||!POS_F.includes(r.pos))continue;
    const innings=r.o!=null?r.o/27:r.gs!=null?r.gs+(r.g-r.gs)*.2:r.g*.5;
    const effort=.20*r.g+.25*(r.gs??innings)+.55*innings;
    value[r.pos]=(value[r.pos]||0)+w*effort;
  }
  const result={};
  for(const [k,n] of Object.entries(value))if(n>0)result[k]=Math.round(96*(1-Math.exp(-Math.sqrt(n)/3.75)));
  return result;
}
function rsApplyField(book,res,live=false){
  if(!(book?.수비기록?.length>1))return;
  const start=G.rosterSet?.y||G.startY||G.year, pool=new Map(), grouped=new Map(), manual=new Map();
  const identify=(nm,bd)=>(live?rsPersonKey(nm):nm)+'|'+bd; /* live: shared person key (owner QC 12-18) */
  for(const p of rsListed()){
    const key=identify(p.name,exlBirth(p));
    pool.set(key,pool.has(key)?null:p);
  }
  for(const p of rsListedFree()){ const key=identify(p.name,exlBirth(p)); if(!pool.has(key))pool.set(key,p); } /* free agents only fill names no club player holds */
  const players=book.선수||[],h=(players[0]||[]).map(exlText);
  for(const r of players.slice(1)){
    if(!Array.isArray(r))continue;
    const get=c=>exlText(r[h.indexOf(c)]), key=identify(get('이름'),rsWorldBirth(get('생년월일')));
    const p=pool.get(key); if(!p)continue;
    const positions=new Set(POS_F.filter(pos=>get(POSK[pos]+' 경험')||get('px.'+pos)));
    manual.set(p,positions);
  }
  const pk=r=>[r.y,r.club,r.pos].join('|'), once=new Set();
  rsExtraRows(book,'수비기록',20000,['이름','생년월일','연도','포지션','경기'],res,(get,fail)=>{
    const name=get('이름'),birth=rsWorldBirth(get('생년월일')),person=identify(name,birth);
    const p=pool.get(person);
    if(!birth||!p){
      if(live&&birth){res.fieldMiss=(res.fieldMiss||0)+1;return;}
      return fail(name+'의 이름과 생년월일이 일치하는 선수가 한 명이어야 합니다.');
    }
    const num=(k,max)=>rsWorldNum(get(k),0,max);
    const y=rsWorldNum(get('연도'),+birth.slice(0,4)+1,start-1), club=get('당시 구단');
    let pos=rsInPos(get('포지션'));
    if(['P','투수','SP','RP'].includes(get('포지션')))pos='P';
    const n=get('이닝'), m=/^(\d+)(?:\.([012]))?$/.exec(n);
    const o=!n?null:m?Number(m[1])*3+Number(m[2]||0):NaN;
    const r={y,club,pos,g:num('경기',500),gs:num('선발',500),o,po:num('PO',15000),a:num('A',15000),e:num('E',15000),
      sb:num('도루허용',3000),cs:num('도루저지',3000),pb:num('포일',3000)};
    if(!y||club&&!rsWorldText(club)||!['P',...POS_F].includes(pos))return fail(name+'의 시작 전 연도, 당시 구단, 포지션을 확인해 주세요.');
    if(!r.g||Object.values(r).some(Number.isNaN)||r.gs>r.g||o>r.g*90)return fail(name+'의 경기·선발·수비 수치를 확인해 주세요. 이닝의 소수점은 .1 또는 .2입니다.');
    const key=person+'|'+pk(r); if(once.has(key))return fail(name+'의 같은 시즌·구단·포지션이 중복됩니다.');
    once.add(key);
    if(!grouped.has(p))grouped.set(p,new Map((live?p.rsField||[]:[]).map(a=>[pk(a),a])));
    const group=grouped.get(p);
    if(live&&group.has(pk(r)))return;
    group.set(pk(r),r); res.fieldN=(res.fieldN||0)+1;
  });
  if(res.fieldMiss&&res.notes)res.notes.push('이름·생년월일이 맞는 현역 선수를 찾지 못한 수비 기록 '+res.fieldMiss+'건은 건너뜁니다.');
  if(res.errors.length||!res.fieldN)return;
  for(const [p,group] of grouped){
    if(live&&group.size===(p.rsField?.length||0))continue;
    p.rsField=[...group.values()];
    if(p.isP)continue;
    const proposed=rsFieldProject(p.rsField,start);
    if(!Object.keys(proposed).length)continue;
    // For a new row clear the generated random secondary positions. An
    // explicit number (even zero) is always the author's choice. Live
    // updates can add experience but never undo training or a conversion.
    const existing=pexpOf(p), locked=manual.get(p), next=live||!locked?{...existing}:{};
    for(const k of POS_F)if(k!==p.pos){
      if(!live&&locked?.has(k)){ if(existing[k])next[k]=existing[k]; }
      else if(proposed[k])next[k]=live?Math.max(next[k]||0,proposed[k]):proposed[k];
    }
    p.pexp=next;
  }
}
