/* Pre-game biographies use separate fields. In particular a historical selection
   is not a new signing, a draft right, a season of service or a rookie exemption. */
// Leave the factory draws in place for replay compatibility. Unspecified
// personality in a newly imported row is not evidence about the player.
const RS_NEUTRAL_MIND={pro:10,amb:11,loy:10,temp:10};
function rsImportMind(p,specified){
  for(const [k,neutral] of Object.entries(RS_NEUTRAL_MIND)){
    if(specified?.[k]!=null)continue;
    (p.pers??={})[k]=neutral;
    (p.rsMind??={})[k]=neutral;
  }
}
function rsMindCells(p){
  const out={};
  for(const k of Object.keys(RS_NEUTRAL_MIND))if(p.rsMind?.[k]===p.pers?.[k]&&p.pers?.[k]!=null)out['pers.'+k]='';
  return out;
}
const RS_CAREER_COLS=[
  ['pickYear','지명 연도','입단 기준 연도입니다. 신인 지명이나 육성 입단이 확실할 때만 적습니다.'],
  ['pickTeam','지명 구단','당시 구단 이름을 그대로 적습니다. 현재 소속은 바뀌지 않습니다.'],
  ['pickKind','지명 방식','1차 지명, 2차 지명, 신인 드래프트, 육성선수 등 실제 입단 경로를 적습니다.'],
  ['pickRound','지명 라운드','1~100. 1차 지명은 1라운드와 다릅니다. 라운드가 없으면 비웁니다.'],
  ['pickNo','전체 순번','해당 드래프트의 전체 지명 순번입니다. 모르면 비웁니다.'],
  ['mlbInterest','메이저 선호도','국내 선수만 0~100. 빈칸이면 성격을 따릅니다. 해외 FA와 포스팅, AI의 트레이드 제안에 반영됩니다.']
];
function rsCareerGuide(){
  return [
    ['선수·해외선수','성격','신규 선수는 비워 둔 성격만 보통으로 시작합니다. 프로의식 10, 야망 11, 충성심 10, 다혈질 10입니다. 3~20을 직접 입력할 수 있습니다.'],
    ['선수','지명과 잠재력','신규 국내 선수의 잠재력이 빈칸이면 나이와 최근 기록, 지명 후 경과 연수, 라운드·전체 순번으로 추정합니다. 직접 적은 잠재력과 현재 능력은 지명 순번으로 바뀌지 않습니다.'],
    ['구단연혁','구단 번호 · 연도 · 내용','시작 전 구단 역사를 구단별로 교체합니다. 당시 구단은 전신 이름으로 적어도 됩니다. 번호는 구단 시트의 id입니다.'],
    ['구단연혁','우승 구분','한국시리즈 또는 전·후기 통합. 구단 시트의 우승 연도와 합쳐 한 번만 셉니다. 계승 구단이 없는 우승은 당시 구단만 채우고 번호를 비우세요.'],
    ['구단인물','구단 번호 · 이름 · 등번호 · 영구결번','구분은 레전드, 상징, 인기 선수. 영구결번에 예를 적은 등번호만 배정에서 제외합니다. 해당 구단의 기존 가상 인물과 결번은 사용하지 않습니다.'],
    ['구단인물','교류','비우면 기록으로만 남습니다. 예를 입력하면 레전드·상징 인물이 게임 속 인터뷰·행사에 참여할 수 있습니다.'],
    ['구단인물',RS_ICON_ID,'게임에 처음부터 있는 구단 인물입니다. 이 행은 이름·포지션·활동 기간·소개만 바꾸며, 행을 지워도 인물은 남습니다. 인물을 더하거나 빼거나 등번호·영구결번을 바꾸려면 그 구단 행들의 인물 id를 모두 지우세요. 그 구단의 인물과 연혁을 파일 내용으로 새로 정합니다.'],
    [RS_PAST_P,RS_NO+' · 이름','게임 시작 전에 은퇴한 사람입니다. 인물번호는 이 시트 안에서 사람마다 달라야 합니다. 통산 기록만 적으면 요약으로, 은퇴기록 시트에 같은 인물번호의 시즌 줄을 적으면 시즌 기록까지, 둘 다 비우면 이름만 남습니다. 선수나 스태프가 생기지는 않습니다.'],
    [RS_PAST_L,RS_NO+' · 연도','은퇴인물의 시즌 기록입니다. 당시 구단은 글로 적거나 옛구단 시트의 구단번호를 적습니다. 이닝의 한 이닝과 두 아웃은 1.2로 적습니다.'],
    [RS_PAST_C,RS_CNO+' · 이름','지금은 없는 구단입니다. 구단번호는 이 시트 안에서 구단마다 달라야 합니다. 후신 구단에는 구단 시트의 id를 적습니다. 일정·선수단·재정은 생기지 않고 열람만 합니다.'],
    [RS_PAST_S,RS_CNO+' · 연도','옛구단의 시즌 성적입니다.'],
    ['지명이력','명단 밖의 과거 지명','선수·해외선수에 없는 지명자도 드래프트 이력에 남깁니다. 선수가 생기거나 지명권이 바뀌지는 않습니다.'],
    ['수비기록','이름 · 생년월일 · 연도 · 포지션 · 경기','시작 전 1군 정규시즌 수비입니다. 한 해 구단·포지션별 한 줄씩, 한 이닝과 두 아웃은 1.2로 적습니다. 모르는 수치는 비웁니다.'],
    ['수비기록','선발 · 이닝 · 수비 숙련','최근 3년의 경기·선발·이닝을 반영합니다. 선수 시트의 위치별 경험(0~100)을 직접 적으면 그 값이 우선합니다.'],
    ['수상','연도 · 수상 · 부문','시작 전 시즌의 MVP, 골든글러브, '+RS_MEDAL_MORE.map(x=>x[1]).join(', ')+'. 골든글러브만 부문에 '+RS_MEDAL_POS.join(', ')+' 중 하나를 적고 나머지는 비웁니다.'],
    ['수상','이름 · 수상 구단 · 생년월일','당시 구단명을 기록하세요. 선수 이름과 생일이 모두 일치할 때만 개인 수상 이력에 연결됩니다.'],
    ...RS_YEARS_HELP,
    ...rsOvHelp(),
    ['구단','구장 전경','가로로 찍은 홈구장 사진의 파일명을 적습니다. 구단을 눌러 선수단을 보거나 단장 소개로 넘어가면 배경으로 나옵니다.'],
    ['구단','워드마크','선택입니다. 가로로 긴 구단 글자 로고의 파일명을 적습니다(zip이면 로고/구단명_워드마크.png). 유니폼 가슴에 쓰고, 비우면 지금처럼 가슴에 구단 이름이나 로고가 들어갑니다.'],
    ['구단','심볼','선택입니다. 모자에 넣을 작은 상징의 파일명을 적습니다(zip이면 로고/구단명_심볼.png). 모자 로고 방식이 등록 로고·자동 선택일 때 쓰고, 비우면 로고를 씁니다.'],
    ['구단','구단주 사진','구단주 이름과 함께 photos/ 안의 사진 파일명을 씁니다. 나이는 선택입니다.'],
    ['스태프','감독 경력','감독과 감독 후보의 이력을 96자 이내로 적습니다.'],
    ['스태프','감독 후보','구단은 무소속, 보직은 감독 후보, 보직 코드는 candidate. 새 게임 감독 선임 명단에 최대 40명을 추가합니다. 현직 스태프와 동명이인이면 스태프 나이에 각자의 나이를 적으세요.']
  ];
}
function rsCareerCells(p){
  const d=p.rsDraft;
  return {pickYear:d?.y,pickTeam:d?.club,pickKind:d?.kind,pickRound:d?.round,pickNo:d?.no,mlbInterest:p.rsMlb!=null&&!p.foreign?p.mlb:''};
}
function rsCareerRows(sheet,idMode){
  const keys=new Map(sheet[0].map((h,i)=>[exlText(h),i]));
  const cols=RS_CAREER_COLS.map(([k,h])=>[k,keys.get(h)??keys.get(k)]).filter(([,i])=>i!=null);
  const out=[];
  if(cols.length)sheet.slice(1).forEach((r,i)=>{
    if(!r||!cols.some(([,j])=>exlText(r[j])))return;
    const val=h=>exlText(r[keys.get(h)]);
    out.push({line:i+2,id:idMode&&val('id')?+val('id'):null,name:val('이름'),birth:rsInDate(val('생년월일')),club:val('구단'),
      emptyPot:!val('잠재력')&&!val('pot'),
      v:Object.fromEntries(cols.map(([k,j])=>[k,exlText(r[j])]))});
  });
  return out;
}
function rsReadCareer(v,p,year){
  const y=rsWorldNum(v.pickYear,1850,year), round=rsWorldNum(v.pickRound,1,100), no=rsWorldNum(v.pickNo,1,9999);
  const kind=v.pickKind||'', club=v.pickTeam||'', mlb=rsWorldNum(v.mlbInterest,0,100);
  if(Number.isNaN(mlb)||mlb!=null&&p.foreign)return {err:'메이저 선호도는 국내 선수에게만 0~100 사이 정수로 입력해 주세요.'};
  if([y,round,no].some(Number.isNaN))return {err:'지명 연도는 시작 시즌까지, 라운드는 1~100, 전체 순번은 1~9999 사이 정수로 입력해 주세요.'};
  if(y&&y<=year-p.age)return {err:'지명 연도와 생년월일을 확인해 주세요.'};
  if(club&&!rsWorldText(club)||kind&&!rsWorldText(kind,32))return {err:'지명 구단이나 지명 방식의 길이와 특수문자를 확인해 주세요.'};
  const draft=!!(y||club||kind||round||no);
  if(draft&&!y&&!kind)return {err:'지명 연도나 지명 방식을 함께 입력해 주세요.'};
  return {draft:draft?{y,club,kind,round,no}:null,mlb};
}
function rsApplyCareer(rows,find,res,baseIds){
  const seen=new Set();
  for(const o of rows){
    const p=find(o), info=p&&!seen.has(p.id)?rsReadCareer(o.v,p,G.year):{err:'지명 이력 또는 메이저 선호도를 넣을 선수를 한 명만 지정해 주세요.'};
    if(info.err){ res.errors.push('선수 '+o.line+'행('+o.name+'): '+info.err); continue; }
    seen.add(p.id);
    if(info.draft){
      p.rsDraft=info.draft; res.picks=(res.picks||0)+1;
      if(o.id==null&&o.emptyPot&&!baseIds?.has(p.id)){
        const projection=rsDraftPotential(p,info.draft,G.year);
        if(projection){ p.pot=projection.pot; p.potS=1; res.pickPot=(res.pickPot||0)+1; }
      }
    }
    if(info.mlb!=null){ p.mlb=p.rsMlb=info.mlb; res.mlbCount=(res.mlbCount||0)+1; }
    if(o.id!=null)res.edited.add('선수 '+o.line+'행');
  }
}
// The order is a prior for remaining upside only. An old territorial
// selection is not an overall pick. Never give it an invented pick number.
// The second phase followed the territorial selections. A late draft
// number carries very little weight and never caps an established star.
function rsPickSignal(d){
  if(!d||/육성|신고|미지명|지명 외|자유계약|특별|외국인|테스트/.test(d.kind))return 0;
  if(/1차|일차/.test(d.kind))return .88;
  if(/우선/.test(d.kind))return .82;
  if(!d.no&&!d.round)return 0;
  const order=d.no||((d.round-1)*10+5);
  return (/(2차|이차)/.test(d.kind)?.8:1)/(1+((order-1)/19)**1.35);
}
function rsDraftPotential(p,d,year){
  if(!d?.y||p.foreign||d.y>year||p.age<16)return null;
  const cur=ovr(p), ageLeft=rrClamp(27-p.age,0,8), elapsed=year-d.y;
  const signal=rsPickSignal(d);
  // Let the player's actual performance dominate as the draft recedes.
  // A late pick can still develop, and an early selection can fall short.
  const weight=rrClamp(1-elapsed/8,0,1)*rsUnit(ageLeft/5);
  const base=Math.max(cur+.7*ageLeft,potShV(cur+2.10*ageLeft));
  const scouting=54+16*signal;
  const lift=signal===0?0:weight*(Math.max(0,scouting-base)*(.38+.59*signal)+1.2*signal);
  const initial=exlAutoPot(cur,base+lift);
  // Reuse the existing trend on a scratch copy. No name, birthday, team,
  // or random draw enters the projection. Ignore tiny year-to-year swings.
  const hist=(p.hist||[]).filter(h=>h.src==='import'&&!h.y2&&h.y<year&&h.y>=year-3);
  const q={...p,hist,pot:initial}, volumes=new Map();
  const lvl=hist.some(h=>h.lvl==='1군')?'1군':'퓨처스';
  for(const h of hist)if(h.lvl===lvl){
    const n=(p.isP?h.outs:h.pa)||0;
    volumes.set(h.y,(volumes.get(h.y)||0)+n);
  }
  const depth=[...volumes.values()].sort((a,b)=>b-a)[1]||0;
  const trust=rsUnit(depth/(p.isP?135:250))*(lvl==='1군'?1:RS_FARM_WEIGHT);
  const trend=ageLeft?exlPotTrend(q)*trust:0;
  const pot=exlAutoPot(cur,initial+trend);
  return {pot,base:edrR1(base),lift:edrR1(lift),trend:edrR1(trend)};
}
function rsDraftText(p){
  const d=p?.rsDraft;
  return d?[d.y&&d.y+'년',d.club,d.kind||(!d.round&&!d.no?'지명':''),d.round&&d.round+'라운드',d.no&&'전체 '+d.no+'순위'].filter(Boolean).join(' '):'';
}
function rsOwnerCells(tid){
  const owner=rsOwnerExport(tid);
  if(!owner)return ['','',''];
  const o=bossPeek(tid).own;
  return [owner,G.rosterSet?.ownerAges?.includes(tid)?o.age:'',exlImageName(patchPhotoPath(o.id))];
}
function rsCandidateCells(m){
  return {name:m.name,role:'감독 후보',club:'무소속',slot:'candidate',face:m.patchFace,career:m.rsCareer||'',
    photo:exlImageName(patchPhotoPath(m.id)),...Object.fromEntries(Object.keys(PATCH_STAFF.mgr).map(k=>[k,k==='yrs'?0:m[k]]))};
}
function rsCandidates(candidates,images,res){
  if(candidates.length>40){res.errors.push('감독 후보는 최대 40명입니다.');return;}
  const jobs=patchStaffRows(), pool=G.mmarket??=[];
  const names=new Set(pool.map(m=>m.name)), ids=new Set([...jobs.map(x=>x.p.id),...pool.map(m=>m.id)]);
  for(const {v,line} of candidates){
    const fail=m=>res.errors.push('스태프 '+line+'행: '+m);
    if(v.club!=='무소속'||v.role!=='감독 후보'){fail('감독 후보는 구단을 무소속, 보직을 감독 후보로 입력해 주세요.');continue;}
    if(!v.name||rsOwnerErr(v.name)){ fail('감독 후보 이름을 확인해 주세요.');continue; }
    const name=cosmNameClean(v.name);
    if(names.has(name)){fail('같은 이름의 감독 후보가 이미 있습니다.');continue;}
    if(v.career&&!rsWorldText(v.career,96)){ fail('감독 경력은 96자 이내로 길이와 특수문자를 확인해 주세요.');continue; }
    const m={name,rsCandidate:1,rel:60,career:v.career||'감독 후보'};
    if(v.career)m.rsCareer=v.career;
    let invalid=false;
    for(const [k,label] of Object.entries(PATCH_STAFF.mgr)){
      const [lo,hi,fallback]=k==='age'?[25,80,50]:k==='sal'?[30,3000,300]:k==='yrs'?[0,0,0]:[0,100,50];
      m[k]=rsWorldNum(v[k],lo,hi,fallback);
      if(Number.isNaN(m[k])){ fail(k==='yrs'?'감독 후보의 남은 계약은 0입니다.':label+'은 '+lo+'~'+hi+' 사이 정수입니다.'); invalid=true; }
    }
    if(v.face){
      m.patchFace=rsWorldNum(v.face,0,PATCH_FACE_COUNT-1);
      if(Number.isNaN(m.patchFace)){fail('얼굴 번호를 확인해 주세요.');invalid=true;}
    }
    if(Object.entries(v).some(([k,x])=>x&&!['name','slot','role','club','career','photo','face'].includes(k)&&!Object.hasOwn(PATCH_STAFF.mgr,k))){fail('감독 후보에게는 감독 능력만 넣을 수 있습니다.');invalid=true;}
    if(invalid)continue;
    // Appointment may generate a coach who shares the name of a saved free manager.
    // Only disambiguate when an explicit age is available. The default of 50 is not evidence.
    const matches=jobs.filter(row=>row.p.name===name);
    if(matches.length&&(!exlText(v.age)||matches.some(row=>!Number.isInteger(row.p.age)||row.p.age===m.age))){
      fail('현직 스태프와 이름이 같습니다. 동명이인이면 스태프 나이를 확인해 주세요.');
      continue;
    }
    let n=0;
    do{ m.id='g'+(rngHash('rsManager',G.year,name,n++)>>>0); }while(ids.has(m.id));
    if(v.photo){
      const err=exlImagePut(patchPhotoPath(m.id),v.photo,images);
      if(err){fail(err);continue;}
    }
    names.add(name);ids.add(m.id);pool.push(m);res.candidates=(res.candidates||0)+1;
  }
}

/* A results archive has neither a ceremony nor votes nor a payment trigger.
   Date-less award rows still belong to league history, never to a namesake. */
const RS_MEDAL_HEADERS=['연도','수상','부문','이름','수상 구단','생년월일'];
const RS_MEDAL_POS=['투수','포수','1루수','2루수','3루수','유격수','외야수','지명타자'];
// cafe 12-17: more award kinds (o.k). Rows without k stay MVP (no 부문) or 골든글러브 as before. Only 신인왕 joins the player's award list.
const RS_MEDAL_MORE=[['roy','신인왕'],['ksmvp','한국시리즈 MVP'],['asmvp','올스타전 MVP']];
const rsMedalLabel=o=>o.k?(RS_MEDAL_MORE.find(x=>x[0]===o.k)||[,''])[1]:o.pos?'골든글러브':'MVP';
const rsAwardRows=g=>g?.rosterSet?.medals||g?.rsPastAwards||[];
function rsAwardBook(g,empty=false){
  const rows=rsAwardRows(g);
  if(!empty&&!rows.length)return {};
  const noOf=g&&g===G&&typeof rsNoOfAll==='function'?rsNoOfAll(g):()=>'';
  return {'수상':[[...RS_MEDAL_HEADERS,RS_NO],...rows.map(o=>[o.y,rsMedalLabel(o),o.pos,o.name,o.club,o.birth,o.id!=null&&g.players?.[o.id]?noOf(g.players[o.id]):''])]};
}
/* nk: name key. A live import uses the shared person key (owner QC 12-18); a roster start keeps exact names. */
function rsAwardPool(nk=String){
  const pool=new Map();
  const add=(p,birth,a)=>{
    if(!p||!birth)return;
    const k=nk(a?.name||p.name)+'|'+birth;
    pool.set(k,pool.has(k)?null:{p,a});
  };
  for(const p of Object.values(G.players))if(p.team!=null)add(p,exlBirth(p));
  for(const a of G.abroad||[])if(a.rsSource&&!a.back&&!G.players[a.id]&&a.end==null){
    let p=a.fr;
    if(a.pj)try{ p=JSON.parse(a.pj); }catch(_){ continue; }
    if(p)add(p,a.rsSource.birth||exlBirth(p),a);
  }
  return pool;
}
function rsAddAward(p,o){
  if(o.k&&o.k!=='roy')return false;
  const text=o.y+' '+(o.k?'신인왕':o.pos?'골든글러브('+o.pos+')':'MVP');
  if((p.aw||[]).includes(text))return false;
  const a=p.aw??=[];
  const i=a.findIndex(v=>+String(v).slice(0,4)>o.y);
  if(i===-1)a.push(text);else a.splice(i,0,text);
  return true;
}
function rsApplyAwards(sheet,res,live=false){
  if(!sheet?.length||sheet.length===1)return;
  if(!Array.isArray(sheet[0])||sheet.length>2001){res.errors.push('수상 시트의 제목 행과 행 수를 확인해 주세요. 최대 2,000건입니다.');return;}
  const h=sheet[0].map(exlText), rows=[], start=G.rosterSet?.y||G.startY||G.year;
  const prior=live?rsAwardRows(G):[];
  const key=o=>[o.y,o.k||'',o.pos,o.name,o.club].join('|');
  const seen=new Set(prior.map(key)), once=new Set();
  for(const k of ['연도','수상','이름'])if(!h.includes(k)||h.indexOf(k)!==h.lastIndexOf(k)){
    res.errors.push('수상 시트의 '+k+' 열을 확인해 주세요.');return;
  }
  for(const [i,r] of sheet.entries()){
    if(!i||!Array.isArray(r)||!r.some(v=>exlText(v)))continue;
    const get=k=>exlText(r[h.indexOf(k)]);
    const y=rsWorldNum(get('연도'),1850,start-1), club=get('수상 구단'),name=get('이름'),birth=rsWorldBirth(get('생년월일'));
    const gg=get('수상')==='골든글러브',pos=get('부문'), fail=m=>res.errors.push('수상 '+(i+1)+'행: '+m), more=RS_MEDAL_MORE.find(x=>x[1]===get('수상').replace(/\s+/g,' '));
    if(!y){fail('시작 시즌 전까지의 연도만 기록해 주세요.');continue;}
    if(gg?!RS_MEDAL_POS.includes(pos):!more&&!['MVP','리그 MVP','정규시즌 MVP'].includes(get('수상'))||pos){fail('수상은 MVP, 골든글러브, '+RS_MEDAL_MORE.map(x=>x[1]).join(', ')+' 중 하나입니다. 골든글러브에만 수상 포지션을 적어 주세요.');continue;}
    if(!rsWorldText(name,32)||club&&!rsWorldText(club,48)){fail('수상자 이름이나 구단명을 확인해 주세요.');continue;}
    if(get('생년월일')&&(!birth||+birth.slice(0,4)>=y)){fail('수상자의 생년월일을 확인해 주세요.');continue;}
    const o={y,club,name,pos,birth,...(more?{k:more[0]}:{})};
    if(once.has(key(o))){fail('같은 수상 기록이 두 번 있습니다.');continue;}
    once.add(key(o));
    if(!seen.has(key(o)))rows.push(o);
  }
  if(res.errors.length||!rows.length)return;
  const nk=live?rsPersonKey:String, pool=rsAwardPool(nk), modified=new Set();
  for(const o of rows.sort((a,b)=>a.y-b.y)){
    if(!o.birth)continue;
    const match=pool.get(nk(o.name)+'|'+o.birth);
    if(!match){ res.medalUnlinked=(res.medalUnlinked||0)+1; continue; }
    o.id=match.p.id;
    if(rsAddAward(match.p,o))modified.add(match);
  }
  for(const {a,p} of modified)if(a?.pj)a.pj=JSON.stringify(p);
  // Adding an archive to a normal career must not turn it into a roster start.
  if(G.rosterSet)G.rosterSet.medals=[...prior,...rows];
  else G.rsPastAwards=[...prior,...rows];
  res.medalN=rows.length;
  res.medalPlayers=modified.size;
  if(res.medalUnlinked&&res.notes)res.notes.push('수상자 중 이름과 생일이 명단과 일치하지 않는 '+res.medalUnlinked+'건은 리그 이력에만 표시합니다.');
}
function rsAwardHistory(){
  const years=new Map();
  for(const o of rsAwardRows(G)){
    if(!years.has(o.y))years.set(o.y,{y:o.y,rs:true,gg:[],mvps:[],more:[]});
    const row=years.get(o.y), x={name:o.name,id:o.id,club:o.club,pos:o.pos,l:rsMedalLabel(o)};
    if(o.k)row.more.push(x);else if(o.pos)row.gg.push(x);else row.mvps.push(x);
  }
  return [...years.values()].sort((a,b)=>b.y-a.y);
}
