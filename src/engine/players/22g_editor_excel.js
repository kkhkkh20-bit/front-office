/* Spreadsheet columns use the editor's stored units, independently of the display scale. */
const EXL_PLAY=[
  ['id','id','선수 식별 번호. 유지하면 이름과 소속을 바꿀 수 있습니다. 빈칸이면 새 선수로 등록합니다.'],
  ['name','이름','12자 이내. 글자 포함.'],
  ['photo','사진','얼굴 사진 파일 이름(예: 김하늘.jpg). 엑셀과 사진 파일을 zip 하나로 묶어 올리면 그 사진을 씁니다. 없음이면 게임 얼굴로 되돌립니다. 빈칸은 그대로.'],
  ['team','구단','구단명 또는 약칭. 자유계약 풀로 보내려면 소속 없음.'],
  ['pos','포지션','C, 1B, 2B, 3B, SS, LF, CF, RF, DH. 투수는 P(투수·SP·RP도 가능). 기존 투수는 현재 보직만 유지.'],
  ['hand','투타','우투우타, 좌투좌타 등. 투는 우·좌, 타는 우·좌·양.'],
  ['dl','투구 유형','투수만. 오버핸드, 스리쿼터, 사이드암, 언더핸드. 표시용(능력치·경기 결과에는 영향 없음).'],
  ['birth','생년월일','YYYY-MM-DD. 기존 선수는 월·일만 편집할 수 있습니다. 새 선수는 태어난 해로 나이를 정합니다(16~45세).'],
  ['ht','키','cm 정수 150~215. 표시용(능력치에는 영향 없음).'],
  ['wt','몸무게','kg 정수 50~150. 표시용(능력치에는 영향 없음).'],
  ['no','등번호','구단 내에서 사용 중이거나 영구결번이 아닌 0~99.'],
  ['foreign','외국인','용병·아시아·빈칸. 기존 선수는 확인용. 새 선수는 소속 구단과 함께 넣으면 외국인 선수로 등록합니다.'],
  ['nat','국적','외국인 선수만. 미국, 도미니카공화국, 일본처럼 12자 이내. 비우면 게임이 정합니다.'],
  ['school','출신 학교','국내 선수만. 20자 이내(예: 별마루고, 은하대). 비우면 그대로, 없음이면 지웁니다.'],
  ['home','고향',EDR_HOME_HELP], /* cafe 12-18 (김응삼): next to 출신 학교; applied apart from the row (exlPreview), a bad value only leaves a note */
  ['edu','학력','국내 선수만. 고졸 또는 대졸. 비우면 그대로(새 선수는 고졸).'],
  ...Object.entries(EDR_RL).map(([k,l])=>['r.'+k,l,'능력치 원값 20~80. 소수 첫째 자리까지.']),
  ['pot','잠재력','20~80. 넣기를 권장합니다. 비우면 나이·능력치·최근 성적으로 추정합니다(선수마다 조금씩 다름).'],
  ...Object.entries(EDR_RL).map(([k,l])=>['twr.'+k,'겸업 '+l,'겸업 반대 역할의 능력치 원값 20~80.']),
  ['twpot','겸업 잠재력','20~80. 투타겸업 선수만.'],
  ['sal','연봉','백만원 단위 정수. 해당 시즌 최저 연봉~'+EDR_SAL_MAX+'. 소속 구단이 있는 선수만.'],
  ['yrs','계약 남은 연수','국내 다년 계약은 1~8. 다년 계약 전환 시 2~8.'],
  ['multi','다년 계약','Y 또는 N. 소속 구단이 있는 국내 선수만.'],
  ['svc','FA 연수','국내 선수의 FA 등록 연수 0~20.'],
  ['rsy','외국인 재계약 연차','소속 구단이 있는 외국인 선수의 재계약 연차 0~20.'],
  ['fEnd','외국인 계약 마지막 시즌','현재 계약 기준 시즌부터 최대 2시즌 추가.'],
  ['del','삭제','Y면 그 선수를 방출해 자유계약 풀로 보냅니다. 선수와 기록은 지우지 않습니다.']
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
  ['parent','모기업','모기업(독립 구단은 투자사) 이름 2~20자. 빈칸은 그대로.'],
  ['logo','로고','로고 그림 파일 이름(예: 여우.png). 엑셀과 그림 파일을 zip 하나로 묶어 올리면 그 로고를 씁니다. 없음이면 기본 로고로 되돌립니다. 빈칸은 그대로.'],
  // cafe 12-16: the club editor's identity and ownership fields. New columns go last so older files keep their layout.
  ['nick','별칭','10자 이내(예: 코메츠). 구단명을 따로 적지 않았으면 화면에는 연고지와 별칭을 함께 씁니다. 빈칸은 그대로.'],
  ['c3','바탕색','#RRGGBB'],
  ['pHealth','모기업 재무 건전성','20~95 정수. 낮으면(60 이하) 매각·경영 위기 사건이, 높으면(50 이상) 다른 구단 인수 사건이 생길 수 있습니다.'],
  ['owner','구단주 성향',Object.values(OWNER).map(o=>o.label).join('·')+' 중 하나.']
];
const exlOwnerKey=v=>Object.hasOwn(OWNER,v)?v:Object.keys(OWNER).find(k=>OWNER[k].label===v);
const EXL_STAT=['이름','구단','연도','리그','역할','경기','타석','아웃','안타','홈런','타점','실점','자책점','삼진'];
function exlStaffColumns(){
  const labels={...PATCH_STAFF.mgr,...PATCH_STAFF.scout,
    ...Object.fromEntries(Object.entries(CAB).map(([key,label])=>['coach.'+key,label]))};
  return [
    ['id','id','스태프 식별 번호. 유지하세요.'],
    ['name','이름','12자 이내.'],
    ['photo','사진','그림 파일 이름. 엑셀과 그림을 zip 하나로 묶어 올립니다. 없음이면 게임 얼굴로 되돌립니다.'],
    ['club','구단','구단명 또는 약칭. 확인용.'],
    ['role','보직','감독·코치·스카우트 등의 보직. 확인용.'],
    ['face','얼굴 번호','0~39. 빈칸이면 기존 얼굴을 유지합니다.'],
    ...Object.entries(labels).map(([k,v])=>[k,v,'해당 보직의 값만 고칩니다. 나이 25~80, 연봉 30~3000(백만 원), 남은 계약 0~5년, 스카우트 등급 1~5·평가 보정 -20~20, 그 외 0~100.'])
  ];
}
function exlStaffCells(row){
  const {p,kind,role,club}=row;
  const cells={id:p.id,name:p.name,photo:exlImageName(patchPhotoPath(p.id)),club:tfull(club),role,face:p.patchFace};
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
const EXL_STAT_ID=[
  ['id','id','선수 식별 번호. 있으면 이 번호로 선수를 찾습니다.'],
  ['name','이름','선수 이름.'],
  ['team','구단','구단명이나 약칭. 무적 선수는 소속 없음.'],
  ['birth','생년월일','YYYY-MM-DD. 생략하면 이름과 구단이 일치하는 선수가 한 명이어야 합니다.'],
  ['kind','구분','올해, 통산 또는 시즌 연도(1982년부터). 올해는 첫 시즌 직전 해입니다. 통산은 1군 통산이며 적은 1군 시즌을 포함합니다. 둘 다 적으면 통산이 기준이고, 시즌으로 적지 않은 나머지는 이전 합계 한 줄이 됩니다.'],
  ['role','역할','타자 또는 투수. 선수의 주 역할과 일치해야 합니다.'],
  ['lvl','리그','1군 또는 퓨처스. 비우면 1군. 통산은 1군만.'],
  ['club','그해 구단','그 시즌 소속 구단. 비우면 지금 구단. 리그에 없는 구단 이름도 적을 수 있습니다. 한 해에 두 구단에서 뛰었으면 구단마다 한 줄.']
];
const EXL_STAT_Y0=1982;
const EXL_STAT_B=[['pa','타석'],['ab','타수'],['h','안타'],['d','2루타'],['tr','3루타'],['hr','홈런'],['rbi','타점'],['r','득점'],['sb','도루'],['hbp','사구'],['sf','희생플라이']]; // 사구·희생플라이 (owner 12-11): optional, blank = 0; OBP counts both
const EXL_STAT_P=[['gs','선발'],['w','승'],['l','패'],['sv','세이브'],['hld','홀드'],['outs','이닝'],['ph','피안타'],['phr','피홈런'],['pr','실점'],['er','자책점']];
const EXL_STAT_COMMON=[['g','경기'],['bb','볼넷'],['so','삼진']];
const EXL_STAT_KEYS={ph:'h',phr:'hr',pr:'r'};
const exlStatKey=k=>EXL_STAT_KEYS[k]||k;
/* cafe 12-12: career WAR as a pre-start legacy figure (h.impWar on import rows). Shown in career totals (careerOf(p,true)) only, never in season stats, awards, salary or HOF. 1군 only, optional. */
const EXL_STAT_WAR=[['war','WAR','1군만. 소수 첫째 자리까지, 음수 가능. 비우면 WAR 없이 기록만 넣습니다. 시작 전 통산 WAR로만 보이며 연봉·시상·명예의 전당 심사에는 쓰지 않습니다.']];
// Keep the last column in the same position as the original roster template.
const EXL_STAT_CS=['cs','도루실패','타자의 도루실패 수입니다. 비우면 0입니다.'];
/* Optional per-season observations. Store them inside the import line, separate
   from simulated splits. No inferred sacrifice flies, plate appearances or AB
   are written back. An empty count and an explicit zero are different. */
const EXL_VS_LABEL={L:'좌',R:'우',U:'언더'};
const EXL_VS_KEYS={ab:'타수',h:'안타',d:'2루타',tr:'3루타',hr:'홈런',bb:'볼넷',hbp:'사구',so:'삼진'};
const EXL_VS_HELP='시즌 기록만 사용합니다. 좌·우는 상대 투수나 타자의 손입니다. 타수와 안타를 함께 넣고 모르는 값은 비워 두세요. 이적 시즌 합계는 그해 첫 행 한 곳에 넣습니다.';
const EXL_VS_INPUT=[
  ['bfTotal','상대 타자 수','투수가 이 시즌에 상대한 타자 수입니다. 비우면 투구 아웃 수와 피안타·볼넷 등으로 추정합니다.'],
  ['pitHbp','투수 사구','투수가 허용한 몸에 맞는 공입니다.'],
  ...Object.entries(EXL_VS_LABEL).flatMap(([side,label])=>[
    ...Object.entries(EXL_VS_KEYS).map(([k,l])=>['v'+side+k,label+' 상대 '+l,EXL_VS_HELP]),
    ...(side==='U'?[]:[['v'+side+'avg',label+' 상대 피타율','투수가 상대한 타수 대신 피타율만 알면 피안타와 함께 0~1 사이로 적습니다.']])
  ])
];
/* The optional season mix is human-readable in one spreadsheet cell.
   Source precision stays in history. Only the game copy uses integer shares
   and the editor's limit of six secondary pitches. */
const EXL_SEASON_MIX=['mix','시즌 구종','투수의 한 시즌 구종명과 구사율, 평균 구속을 쉼표로 나눕니다. 예) 직구 60% 147.3, 슬라이더 40% 133.5. 구속은 생략할 수 있습니다.'];
function exlSeasonMix(v,isP,total,error){
  const s=exlText(v);
  if(!s)return null;
  if(!isP||total){error('시즌 구종은 투수의 시즌별 기록에만 적습니다.');return null;}
  const aliases={'포심':'직구','포심패스트볼':'직구','투심패스트볼':'투심','포크볼':'포크','컷패스트볼':'커터'};
  const seen=new Set(), list=[];
  if(s.length>480){error('시즌 구종이 너무 깁니다. 한 시즌의 구종만 입력하세요.');return null;}
  for(const part of s.split(/[,，·\n]/)){
    const m=/^([가-힣]+)\s+(\d{1,3}(?:\.\d{1,3})?)\s*%?(?:\s+(\d{2,3}(?:\.\d{1,2})?)\s*(?:km\/?h|㎞\/h)?)?$/i.exec(part.trim());
    const k=m&&(aliases[m[1]]||m[1]), speed=m?.[3]==null?null:+m[3];
    if(!m||!['직구','슬러브',...PITCHES_ALL].includes(k)||+m[2]>100||speed!=null&&(speed<50||speed>180)){
      error('시즌 구종은 직구 60% 147.3, 슬라이더 40% 133.5처럼 적습니다.');return null;
    }
    if(seen.has(k)){error('시즌 구종에 '+k+'이 두 번 들어 있습니다.');return null;}
    seen.add(k);list.push([k,+m[2],speed]);
  }
  const n=list.reduce((a,x)=>a+x[1],0);
  if(Math.abs(n-100)>1){error('시즌 구종의 구사율 합계가 '+Number(n.toFixed(3))+'%입니다. 약 100%로 맞춰 주세요.');return null;}
  return list;
}
const exlMixText=list=>list.map(([k,u,v])=>k+' '+u+'%'+(v==null?'':' '+v)).join(', ');
const EXL_STAT_INPUT=[...EXL_STAT_ID,...EXL_STAT_COMMON,...EXL_STAT_B,...EXL_STAT_P,...EXL_STAT_WAR,EXL_STAT_CS,...EXL_VS_INPUT,EXL_SEASON_MIX];
// Keep missing AB blank. Rounded averages can represent several integer counts.
const EXL_AVG_EPS=.000501;
function exlMatchMinAB(m,side){
  const k='v'+side, h=m[k+'h']??0, avg=m[k+'avg'];
  return m[k+'ab']??Math.max(h+(m[k+'so']||0),avg>0?Math.ceil(h/(avg+EXL_AVG_EPS)):0);
}
function exlMatchData(v,isP,total,error){
  let data=null;
  for(const [k,label] of EXL_VS_INPUT){
    const s=exlText(v[k]); if(s==='')continue;
    const rate=k.endsWith('avg'), n=+s;
    if(total){ error('좌우 상대 기록과 상대 타자 수, 투수 사구는 통산 대신 시즌별로 넣어 주세요.'); return null; }
    if((rate||k==='bfTotal'||k==='pitHbp')&&!isP){ error(label+'은 투수에게만 넣습니다.'); return null; }
    if(k.startsWith('vU')&&isP){ error('언더투수 상대 기록은 타자에게만 넣습니다.'); return null; }
    if(rate?!/^(?:0?\.\d+|[01](?:\.0+)?)$/.test(s)||n>1:!/^\d{1,6}$/.test(s)){
      error(label+(rate?'은 0~1 사이의 비율로 적습니다.':'은 0 이상의 정수로 적습니다.')); return null;
    }
    (data??={})[k]=n;
  }
  if(!data)return null;
  for(const [side,label] of Object.entries(EXL_VS_LABEL)){
    const get=k=>data['v'+side+k], ab=get('ab'), h=get('h'), av=get('avg');
    if(!Object.keys(data).some(k=>k.startsWith('v'+side)))continue;
    if(h==null||ab==null&&av==null){ error(label+' 상대 '+(isP?'피안타와 타수 또는 피타율':'타수와 안타')+'을 함께 입력하세요.'); return null; }
    const n=exlMatchMinAB(data,side);
    if(h+(get('so')||0)>n||(get('d')||0)+(get('tr')||0)+(get('hr')||0)>h||
       av!=null&&(av===0&&h>0||av>0&&h===0||ab===0||n>0&&Math.abs(h/n-av)>EXL_AVG_EPS)){
      error(label+' 상대 타수·안타·장타·삼진과 타율이 맞는지 확인해 주세요.'); return null;
    }
  }
  return data;
}
/* Validate against the whole season, never a club stint or a first-team career.
   One aggregate entry per season/level avoids duplicating a traded player's line. */
function exlCheckMatches(seasons,isP){
  const by=new Map();
  for(const s of seasons){
    const {h,label}=s, m=h.impMatch;
    // Per-stint totals are checked even when neither side was supplied.
    // A preview may combine new cells with a partial existing season.
    if(m?.bfTotal!=null&&m.bfTotal<(h.h||0)+(h.bb||0)+(m.pitHbp||0)+(h.so||0))
      return label+'의 상대 타자 수가 피안타·볼넷·사구·삼진 합보다 작습니다.';
    // QC 12-17: every out needs a batter (or a runner who was one); allow double plays and inherited runners
    if(m?.bfTotal!=null&&(h.outs||0)>m.bfTotal*2+3)
      return label+'의 상대 타자 수가 이닝(아웃 수)에 비해 너무 적습니다.';
    const key=s.h.y+'|'+s.h.lvl;
    if(!by.has(key))by.set(key,[]);
    by.get(key).push(s);
  }
  for(const list of by.values()){
    const mixes=list.filter(s=>s.h.impMix);
    if(mixes.length>1)return mixes[1].label+'의 시즌 구종이 중복됩니다. 한 시즌과 리그에 한 번만 입력해 주세요.';
    const lines=list.filter(s=>s.h.impMatch&&Object.keys(s.h.impMatch).some(k=>k.startsWith('v')));
    if(!lines.length)continue;
    if(lines.length>1)return lines[1].label+'의 좌우 상대 기록이 중복됩니다. 시즌 합계를 한 행에만 넣어 주세요.';
    const {h,label}=lines[0], m=h.impMatch;
    const sum=key=>['L','R','U'].reduce((n,c)=>n+(m['v'+c+key]||0),0);
    const total=k=>list.reduce((n,s)=>n+(s.h[k]||0),0);
    const hitBy=isP?list.reduce((n,s)=>n+(s.h.impMatch?.pitHbp||0),0):total('hbp');
    if(!isP||list.every(s=>s.h.impMatch?.bfTotal!=null)){
      // Splits can omit a side or a category. Unassigned hits need their own
      // AB, but walks and hit batters reported in both views count only once.
      const splitAB=isP?exlMatchMinAB(m,'L')+exlMatchMinAB(m,'R'):sum('ab');
      const hits=Math.max(total('h'),sum('h'));
      const ab=Math.max(isP?0:total('ab'),splitAB+hits-sum('h'),hits+Math.max(total('so'),sum('so')));
      const faced=ab+Math.max(sum('bb'),total('bb'))+Math.max(sum('hbp'),hitBy)+(isP?0:total('sf'));
      const limit=isP?list.reduce((n,s)=>n+s.h.impMatch.bfTotal,0):total('pa');
      if(faced>limit)return label+(isP?'의 상대별 타수·볼넷·사구 합계가 시즌 상대 타자 수보다 큽니다.':
        '의 상대 기록에 필요한 타수와 볼넷·사구·희생플라이의 합이 시즌 타석보다 큽니다.');
    }
    if(isP&&list.every(s=>s.h.impMatch?.pitHbp!=null)&&sum('hbp')>hitBy)
      return label+'의 좌우 상대 사구 합계가 시즌 투수 사구보다 큽니다.';
    for(const [k,title] of Object.entries(EXL_VS_KEYS)){
      if(isP&&['ab','d','tr','hbp'].includes(k))continue;
      const key=isP&&k==='h'?'ph':isP&&k==='hr'?'phr':k;
      if(list.some(s=>s.v[key]==null))continue;
      const n=sum(k);
      if(n>total(k))return label+'의 좌우·언더 상대 '+title+' 합계가 시즌 기록보다 큽니다.';
    }
  }
  return '';
}
const EXL_STAFF=['이름','구단','보직'];
const exlHead=cols=>cols.map(c=>c[1]);
const exlText=v=>String(v??'').trim();
/* Image cells (owner 12-11): a cell names an image file of the zip uploaded with the sheet. Files match by name without
   folder or extension, case ignored. Exported cells name the image the game holds (p12.webp, club-3.png). */
const exlImageKey=v=>exlText(v).split(/[\\/]/).pop().replace(/\.(png|jpe?g|webp|svg|gif)$/i,'').normalize('NFC').toLowerCase();
const EXL_IMAGE_OFF=['없음','지우기','기본'];
/* a cell's full reference (folder and extension kept) */
const exlImageRef=v=>exlText(v).replace(/\\/g,'/').replace(/^(\.\/|\/)+/,'').normalize('NFC').toLowerCase();
/* Which zip file each picture cell means (review 12-11): an exact path or path+extension match first; then the .fopatch's own
   names (alias: p<id> -> photos/player-<id>.webp, club-<id> -> logos/<nick>.png); then the bare name; several
   files with that name -> an error instead of a guess. cells: [{v}]; names: zip paths. Returns {pick: Map(ref -> path), errors}. */
function exlImagePick(cells,names,alias={}){
  const pick=new Map(), errors=[], N=names.filter(n=>/\.(png|jpe?g|webp|svg|gif)$/i.test(n)).map(n=>[n,exlImageRef(n)]);
  for(const {v} of cells){
    const ref=exlImageRef(v), key=exlImageKey(v);
    if(!ref||pick.has(ref))continue;
    /* the full path first: logos/a.png must not clash with backup/logos/a.png (review 12-11); suffixes only without it */
    const full=N.filter(([,r])=>r===ref), exact=full.length?full:N.filter(([,r])=>r.endsWith('/'+ref));
    if(exact.length>1){ errors.push(`그림 ‘${exlText(v)}’과 맞는 파일이 여러 개입니다(${exact.map(x=>x[0]).join(', ')}). 폴더까지 적어 주세요.`); continue; }
    if(exact.length){ pick.set(ref,exact[0][0]); continue; }
    const a=alias[key]&&N.find(([,r])=>r===exlImageRef(alias[key]));
    if(a){ pick.set(ref,a[0]); continue; }
    const same=N.filter(([n])=>exlImageKey(n)===key);
    if(same.length===1)pick.set(ref,same[0][0]);
    else if(same.length>1)errors.push(`그림 ‘${exlText(v)}’과 이름이 같은 파일이 여러 개입니다(${same.map(x=>x[0]).join(', ')}). 확장자나 폴더까지 적어 주세요.`);
  }
  return {pick,errors};
}
/* Bulk photos (owner 12-11): pictures dropped in a zip attach themselves without filling the 사진 column.
   A picture named by a 선수 row's 번호 (12.jpg) goes to that row; a picture named by a player's name goes to the only player of that
   name, or the only one of that name in the club its folder names (사진/구단명/김하늘.jpg); 로고/구단명.png is that club's logo.
   An explicit 사진·로고 cell always wins. Ambiguous or unmatched pictures are reported, never guessed. Pure: no G writes. */
const EXL_LOGO_DIR=/^(로고|logos?)$/i, EXL_STAFF_DIR=/^(스태프\s*사진|스태프|staff)$/i;
/* Logo parts (cafe 12-18 김응삼): beside the emblem (club:<tid>) a club may carry an optional wordmark (uniform chest) and symbol (cap).
   Same storage as a zip logo (patchImages, PNG/WebP, 64KB each). Zip names: 로고/구단명_워드마크.png, 로고/구단명_심볼.png. Workbook columns on 구단. */
const LOGO_PARTS=[['word','워드마크','clubWord:','word-'],['sym','심볼','clubSym:','sym-']];
const LOGO_PART_RE=/^(.+?)[\s_-]+(워드마크|심볼|wordmark|symbol)$/i;
const logoPartOf=part=>LOGO_PARTS.find(x=>x[0]===part||x[1]===part);
const logoPartKey=(part,tid)=>{ const x=logoPartOf(part); return x?x[2]+tid:''; };
/* 로고/구단명_워드마크.png -> {name:'구단명', part:'word'}; a plain 로고/구단명.png -> {name, part:''} */
function exlLogoFile(base){ const m=LOGO_PART_RE.exec(String(base||'').normalize('NFC').trim()); if(!m)return {name:base,part:''}; return {name:m[1].trim(),part:/^(워드마크|wordmark)$/i.test(m[2])?'word':'sym'}; }
/* Overseas logo parts (owner QC 12-18): G.ovLogoPart['lg:i']={word,sym}, kept apart from G.ovLogo so a club with only a
   wordmark or symbol keeps its built-in badge. Image keys ovlWord:lg:i / ovlSym:lg:i; same PNG/WebP and 64KB rule as club parts. */
const OVL_PART_PRE={word:'ovlWord:',sym:'ovlSym:'};
const ovlPartKey=(part,key)=>(OVL_PART_PRE[part]||'')+key;
const ovlPartOf=(g,key,part)=>{ const v=g?.ovLogoPart?.[key]?.[part]; return typeof v==='string'?v:''; };
function ovlPartErr(src){ return src!=null&&(typeof src!=='string'||src.length>PATCH_IMAGE_MAX||!/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))?'PNG 또는 WebP 이미지 용량을 확인해 주세요.':''; }
function ovlPartSet(key,part,src){
  if(!OVL_PART_PRE[part])return '로고 종류를 확인해 주세요.';
  const err=ovlPartErr(src||null); if(err)return err;
  const S={...(G.ovLogoPart&&typeof G.ovLogoPart==='object'?G.ovLogoPart:{})}, e={...(S[key]||{})};
  if(src)e[part]=src; else delete e[part];
  if(Object.keys(e).length)S[key]=e; else delete S[key];
  if(Object.keys(S).length)G.ovLogoPart=S; else delete G.ovLogoPart;
  return '';
}
/* the overseas club a picture name means: its current or built-in name, short name or nickname. Unique only:
   null = none, false = several clubs. */
function ovlClubByName(g,name){
  const k=exlNameKey(name), hit=new Set();
  if(!k||typeof OVL_LGS==='undefined')return null;
  for(const lg of OVL_LGS)OVL_C[lg].forEach((c,i)=>{ const e=ovlExtOf(g,lg,i)||{};
    if([ovlNmOf(g,lg,i),c[0]+' '+c[1],c[1],e.abbr,e.nick].some(v=>v&&exlNameKey(v)===k))hit.add(lg+':'+i); });
  return hit.size===1?[...hit][0]:hit.size?false:null;
}
const exlNameKey=v=>exlText(v).normalize('NFC').replace(/\s+/g,' ').toLowerCase();
/* One person-name key for every sheet and picture of a live roster import (owner QC 12-18):
   full/half width (NFKC), case and spaces never decide a match. Birthday and club are compared separately. */
function rsPersonKey(v){ return exlText(v).normalize('NFKC').replace(/\s+/g,'').toLowerCase(); }
/* Names by source: the file's 구단 sheet, then the current clubs, then the defaults; an earlier source wins.
   A name two clubs share inside one source maps to null and m.dup lists the clubs (owner QC 12-18): never guessed. */
function exlClubKeys(sheets){
  const m=new Map(), dup=new Map();
  const tier=fill=>{ const own=new Map(); fill((k,t)=>{ k=exlNameKey(k); if(!k)return; if(!own.has(k))own.set(k,new Set()); own.get(k).add(t); });
    for(const [k,s] of own){ if(m.has(k))continue; if(s.size===1)m.set(k,[...s][0]); else{ m.set(k,null); dup.set(k,[...s]); } } };
  const rows=sheets&&sheets['구단'];
  if(Array.isArray(rows)&&rows.length>1)tier(add=>{ const h=rows[0].map(exlText), id=h.indexOf('id'), d=h.indexOf('구단명'), a=h.indexOf('약칭');
    for(const r of rows.slice(1)){ const t=exlText(r?.[id]); if(!/^\d+$/.test(t))continue; if(d>=0)add(r[d],+t); if(a>=0)add(r[a],+t); } });
  if(typeof G!=='undefined'&&G&&Array.isArray(G.teams))tier(add=>{ for(const t of G.teams){ add(tfull(t),t.id); add(t.nick,t.id); add(t.logo?.code,t.id); } });
  tier(add=>TEAM_DEF.forEach((d,i)=>{ add(d.city+' '+d.nick,i); add(d.nick,i); add(d.code,i); }));
  m.dup=dup;
  return m;
}
/* The club a logo file names: a unique name or a club number. A shared short name -> {tid:null, amb:[tids]}. */
function exlLogoClub(clubs,name){
  const k=exlNameKey(name);
  if(/^\d+$/.test(k)&&[...clubs.values()].includes(+k))return {tid:+k,amb:null};
  const tid=clubs.get(k);
  return {tid:tid??null,amb:tid==null&&clubs.dup?.get(k)||null};
}
const exlFileParts=f=>{ const parts=exlText(f).replace(/\\/g,'/').split('/').filter(Boolean), file=parts.pop()||''; return {dirs:parts.map(exlNameKey),base:file.replace(/\.[^.]+$/,'').normalize('NFC').trim()}; };
/* Birth dates disambiguate names across seasons and transfers. Never fall
   back to a plausible name after a specific birthday failed to match. */
function exlPhotoBirth(base){
  if(base.length>80)return null;
  const last=/^(.+?)[ _-](\d{4})[.-]?(\d\d)[.-]?(\d\d)$/.exec(base);
  if(last)return {name:last[1].trim(),birth:last.slice(2).join('-')};
  const first=/^(\d{4})[.-]?(\d\d)[.-]?(\d\d)[ _-](.+)$/.exec(base);
  return first?{name:first[4].trim(),birth:first.slice(1,4).join('-')}:null;
}
/* A folder under 스태프사진 names a club. An unrecognized club must not silently
   broaden a lookup to a same-name coach elsewhere in the league. */
function exlStaffClubMissing(dirs,tid){
  if(tid!=null)return false;
  const i=dirs.findIndex(d=>EXL_STAFF_DIR.test(d));
  return i!==-1&&i+1<dirs.length;
}
/* rows: [{num, name, birth, tid, label, has}] ; files: picture paths not named by any cell. Returns {assign: Map(row -> path), ambiguous, unknown, dupes, kept} */
function exlPhotoMatch(rows,files,clubs){
  const out={ambiguous:[],unknown:[],dupes:[],kept:[]}, best=new Map(), byNum=new Map(), byName=new Map(), byNo=new Map();
  const push=(m,k,r)=>{ if(!m.has(k))m.set(k,[]); m.get(k).push(r); };
  for(const r of rows){ if(r.num)push(byNum,String(r.num),r); if(r.name)push(byName,exlNameKey(r.name),r); if(r.pno)push(byNo,rsNoKey(r.pno),r); }
  /* 12-19: a file named after the 인물번호 (P123.jpg, or p + number: p123.jpg) is that person's picture */
  const noCand=base=>{ const k=rsNoKey(base), m=/^P[-_]?(.+)$/.exec(k); return byNo.get(k)||(m&&byNo.get(m[1]))||null; };
  for(const f of files){
    const {dirs,base}=exlFileParts(f), tid=dirs.map(d=>clubs.get(d)).find(t=>t!=null);
    if(exlStaffClubMissing(dirs,tid)){ out.unknown.push(f); continue; }
    let cand, pri;
    if(/^\d+$/.test(base)&&(byNum.has(String(+base))||!noCand(base))){ cand=byNum.get(String(+base))||[]; pri=0; }
    else if(noCand(base)){ cand=noCand(base); pri=0; }
    else{
      const dated=exlPhotoBirth(base);
      cand=byName.get(exlNameKey(dated?.name||base))||[];
      if(dated)cand=cand.filter(r=>exlDate(exlText(r.birth))===dated.birth);
      if(tid!=null)cand=cand.filter(r=>r.tid===tid);
      pri=dated?1:tid!=null?2:3;
    }
    /* the target is decided by number / club folder / name alone, whether or not a row already has a picture: two same-name players
       stay ambiguous even when one of them has a 사진 cell (review 12-11, owner: same-name players are never guessed) */
    if(cand.length===1){ const r=cand[0];
      if(r.has)out.kept.push(f);
      else{ const o=best.get(r); if(!o||pri<o.pri){ if(o)out.dupes.push({f:o.f,name:r.label}); best.set(r,{f,pri}); } else out.dupes.push({f,name:r.label}); } }
    else if(cand.length>1)out.ambiguous.push({f,names:cand.map(r=>r.label)});
    else out.unknown.push(f);
  }
  out.assign=new Map([...best].map(([r,o])=>[r,o.f]));
  return out;
}
const exlPicFile=n=>/\.(png|jpe?g|webp|gif|svg)$/i.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n);
/* 로고/해외구단명(_워드마크|_심볼).png fills that club's 해외구단 row (owner QC 12-18). A name must mean one club
   (built-in name or nickname, or the row's 구단명·약칭·별칭). Returns false when it does not. */
function exlOvlLogoCell(out,n,lf,rep){
  if(typeof OVL_LGS==='undefined'||typeof RS_INTL_KEYS==='undefined')return false;
  const src=out.해외구단, O=Array.isArray(src)&&src.length?src.map(r=>Array.isArray(r)?r.slice():r):[RS_INTL_KEYS.해외구단.slice()];
  let h=O[0].map(exlText);
  const li=h.indexOf('리그'), ni=h.indexOf('구단 번호'), k=exlNameKey(lf.name), hit=new Set();
  if(li<0||ni<0||!k)return false;
  for(const lg of OVL_LGS)OVL_C[lg].forEach((c,i)=>{ if([c[0]+' '+c[1],c[1]].some(v=>exlNameKey(v)===k))hit.add(lg+'#'+(i+1)); });
  for(const r of O.slice(1))if(['구단명','약칭','별칭'].some(c=>{ const j=h.indexOf(c); return j>=0&&exlText(r?.[j])&&exlNameKey(r[j])===k; }))hit.add(exlText(r[li]).toUpperCase()+'#'+exlText(r[ni]));
  if(hit.size!==1)return false;
  const [lg,no]=[...hit][0].split('#');
  const col=c=>{ let j=h.indexOf(c); if(j<0){ j=O[0].length; O[0]=[...O[0],c]; h=O[0].map(exlText); } return j; };
  const ci=col(lf.part?logoPartOf(lf.part)[1]:'로고');
  let row=O.find((r,j)=>j&&exlText(r?.[li]).toUpperCase()===lg&&exlText(r?.[ni])===no);
  if(!row){ row=Array(O[0].length).fill(''); row[li]=lg; row[ni]=+no; O.push(row); }
  out.해외구단=O;
  if(exlText(row[ci])){ rep.kept.push(n); return true; }
  while(row.length<=ci)row.push(''); row[ci]=n;
  if(lf.part)rep.parts=(rep.parts||0)+1; else rep.logos++;
  return true;
}
/* Fill the empty 사진·로고 cells of a workbook from the pictures in its zip. Returns {sheets, rep}. */
function exlAutoPhotos(sheets,names){
  const rep={linked:0,logos:0,staffLinked:0,ambiguous:[],unknown:[],dupes:[],kept:[],staff:[],noPhoto:0,rows:0};
  const pics=(names||[]).filter(exlPicFile);
  if(!sheets||!pics.length)return {sheets,rep};
  const out={...sheets}, clubs=exlClubKeys(sheets), named=new Set();
  const logo=exlText(rsLeagueLogo(sheets)?.[1]);
  const cells=logo?[{v:logo}]:[];
  for(const [sheet,label] of [['선수','사진'],['구단','로고'],...LOGO_PARTS.map(x=>['구단',x[1]]),['구단','구단주 사진'],['구단','구장 전경'],['스태프','사진'],['해외선수','사진'],['해외구단','로고'],...LOGO_PARTS.map(x=>['해외구단',x[1]])]){ const R=sheets[sheet]; if(!Array.isArray(R)||!R.length)continue; const i=R[0].map(exlText).indexOf(label); if(i<0)continue; for(const r of R.slice(1)){ const v=exlText(r?.[i]); if(v&&!EXL_IMAGE_OFF.includes(v))cells.push({v}); } }
  for(const p of exlImagePick(cells,pics).pick.values())named.add(p);
  const free=pics.filter(n=>!named.has(n)), logoF=[], staffF=[], playerF=[];
  for(const n of free){ const {dirs}=exlFileParts(n); if(dirs.some(d=>EXL_LOGO_DIR.test(d)))logoF.push(n); else if(dirs.some(d=>EXL_STAFF_DIR.test(d)))staffF.push(n); else playerF.push(n); }
  /* 스태프사진/구단명/이름.jpg: with a 스태프 sheet the 사진 cells are filled here; without one roster mode matches the world's staff (rsStaffPhotos) */
  const S=sheets['스태프'], sh=Array.isArray(S)&&S.length?S[0].map(exlText):[];
  if(staffF.length&&sh.includes('이름')){
    const R=S.map(r=>Array.isArray(r)?r.slice():r); let pi=sh.indexOf('사진'); if(pi<0){ pi=sh.length; R[0]=[...R[0],'사진']; }
    const ni=sh.indexOf('이름'), ti=sh.indexOf('구단'), rows=[];
    R.forEach((r,j)=>{ if(!j||!Array.isArray(r))return; const name=exlText(r[ni]); if(!name)return; const club=ti>=0?exlText(r[ti]):'';
      rows.push({j,num:'',name,tid:clubs.get(exlNameKey(club))??null,label:name+(club?'('+club+')':''),has:!!exlText(r[pi])}); });
    const m=exlPhotoMatch(rows,staffF,clubs);
    for(const [r,f] of m.assign){ const row=R[r.j]; while(row.length<=pi)row.push(''); row[pi]=f; rep.staffLinked++; }
    rep.ambiguous.push(...m.ambiguous); rep.unknown.push(...m.unknown); rep.dupes.push(...m.dupes); rep.kept.push(...m.kept);
    out['스태프']=R;
  }else rep.staff=staffF;
  const P=sheets['선수'];
  if(Array.isArray(P)&&P.length){
    const R=P.map(r=>Array.isArray(r)?r.slice():r), head=R[0].map(exlText);
    let pi=head.indexOf('사진'); if(pi<0){ pi=head.length; R[0]=[...R[0],'사진']; }
    const ni=head.indexOf('이름'), ti=head.indexOf('구단'), bi=head.indexOf('번호'), dob=head.indexOf('생년월일'), pno=head.indexOf(RS_NO);
    const rows=[];
    R.forEach((r,j)=>{ if(!j||!Array.isArray(r))return; const name=exlText(r[ni]); if(!name)return; const club=ti>=0?exlText(r[ti]):'';
      rows.push({j,num:bi>=0?(/^\d+$/.test(exlText(r[bi]))?String(+exlText(r[bi])):''):String(j),name,birth:r[dob],tid:clubs.get(exlNameKey(club))??null,label:name+(club?'('+club+')':''),has:!!exlText(r[pi]),pno:pno>=0?exlText(r[pno]):''}); });
    const m=exlPhotoMatch(rows,playerF,clubs);
    for(const [r,f] of m.assign){ const row=R[r.j]; while(row.length<=pi)row.push(''); row[pi]=f; rep.linked++; }
    Object.assign(rep,{ambiguous:m.ambiguous,unknown:m.unknown,dupes:m.dupes,kept:m.kept});
    rep.rows=rows.length; rep.noPhoto=rows.filter(r=>!r.has&&!m.assign.has(r)).length;
    out['선수']=R;
  }else rep.unknown.push(...playerF);
  if(logoF.length){
    let C=Array.isArray(sheets['구단'])&&sheets['구단'].length?sheets['구단'].map(r=>Array.isArray(r)?r.slice():r):[['id','로고']];
    let h=C[0].map(exlText), id=h.indexOf('id'); if(id<0){ rep.unknown.push(...logoF); }
    else{
      const col=label=>{ let i=h.indexOf(label); if(i<0){ i=C[0].length; C[0]=[...C[0],label]; h=C[0].map(exlText); } return i; };
      const seen=new Set();
      for(const n of logoF){ const lf=exlLogoFile(exlFileParts(n).base), {tid,amb}=exlLogoClub(clubs,lf.name);
        if(amb){ rep.ambiguous.push({f:n,names:amb.map(tfullDef)}); continue; }
        if(tid==null){ if(!exlOvlLogoCell(out,n,lf,rep))rep.unknown.push(n); continue; }
        if(seen.has(tid+lf.part)){ rep.dupes.push({f:n,name:tfullDef(tid)}); continue; } seen.add(tid+lf.part);
        const li=col(lf.part?logoPartOf(lf.part)[1]:'로고');
        let row=C.find((r,j)=>j&&exlText(r?.[id])===String(tid)); if(!row){ row=Array(C[0].length).fill(''); row[id]=tid; C.push(row); }
        if(exlText(row[li])){ rep.kept.push(n); continue; }
        while(row.length<=li)row.push(''); row[li]=n; if(lf.part)rep.parts=(rep.parts||0)+1; else rep.logos++; }
      out['구단']=C;
    }
  }
  return {sheets:out,rep};
}
const tfullDef=tid=>{ try{ return typeof G!=='undefined'&&G&&G.teams&&G.teams[tid]?tfull(tid):TEAM_DEF[tid]?TEAM_DEF[tid].city+' '+TEAM_DEF[tid].nick:String(tid); }catch(e){ return String(tid); } };
/* .fopatch save (review 12-11): the workbook's 사진·로고 cells name the files actually written in the patch zip */
function exlImageRename(book,ren){
  if(!book)return book;
  const out={...book};
  const logo=rsLeagueLogo(book);
  if(logo&&ren.league&&exlText(logo[1]))out[RS_SHEET]=book[RS_SHEET].map(r=>r===logo?[r[0],ren.league]:r);
  for(const [sheet,label] of [['선수','사진'],['구단','로고'],...LOGO_PARTS.map(x=>['구단',x[1]]),['구단','구단주 사진'],['구단','구장 전경'],['스태프','사진'],['해외선수','사진'],['해외구단','로고'],...LOGO_PARTS.map(x=>['해외구단',x[1]]),['학교','로고']]){
    const rows=out[sheet]; if(!Array.isArray(rows)||!rows.length)continue; /* out: a sheet with several picture columns keeps every rename (cafe 12-18) */
    const i=rows[0].map(exlText).indexOf(label); if(i<0)continue;
    out[sheet]=rows.map((r,j)=>{ if(!j||!Array.isArray(r))return r; const to=ren[exlImageKey(r[i])]; if(!to)return r; const c=r.slice(); c[i]=to; return c; });
  }
  return out;
}
const exlImageGet=(cell,images)=>images?.[exlImageRef(cell)]??images?.[exlImageKey(cell)];
// A hand-cropped portrait is a reversible override of the roster photo.
// Office changes create a new ID. Keep that ID in the save and use a ZIP-safe filename.
const exlStaffImageId=id=>typeof id==='string'?id.replace(/^(own\d+):(\d+)$/,'$1-$2'):id;
function exlImageSrc(key,g=G){
  if(key.startsWith('staff:own')){
    const k='P:own:'+key.slice(6), manual=g.cimg?.[k]||patchImage(k,g);
    if(manual)return manual;
  }
  if(key.startsWith('club:'))return patchImage(key,g)||g.teams[+key.slice(5)]?.logo?.img||'';
  if(key.startsWith('ovl:'))return g.ovLogo?.[key.slice(4)]?.img||'';
  if(key.startsWith('sch:')){ const S=g.schLogo, n=key.slice(4); return S&&typeof S==='object'&&Object.hasOwn(S,n)&&typeof S[n]?.img==='string'?S[n].img:''; } /* school logo (G.schLogo, cafe 12-18) */
  for(const [part,pre] of Object.entries(OVL_PART_PRE))if(key.startsWith(pre))return ovlPartOf(g,key.slice(pre.length),part); /* overseas club logo image (G.ovLogo 'lg:n', cafe 12-17) */
  return patchImage(key,g)||g.cimg?.[key]||'';
}
function exlImageName(key,g=G){
  const src=exlImageSrc(key,g), ext=/^data:image\/(png|webp|jpeg|gif)/.exec(src)?.[1];
  if(!ext)return '';
  return (key==='league'?'league':key.startsWith('sch:')?rsSchFile(key.slice(4)):key.startsWith('ovl:')?'ovl-'+key.slice(4).replace(':','-'):key.startsWith('ovlWord:')?'ovl-word-'+key.slice(8).replace(':','-'):key.startsWith('ovlSym:')?'ovl-sym-'+key.slice(7).replace(':','-'):key.startsWith('club:')?'club-'+key.slice(5):key.startsWith('park:')?'park-'+key.slice(5):LOGO_PARTS.some(x=>key.startsWith(x[2]))?(x=>x[3]+key.slice(x[2].length))(LOGO_PARTS.find(x=>key.startsWith(x[2]))):key.startsWith('staff:')?'staff-'+exlStaffImageId(key.slice(6)):'p'+key.slice(2))+'.'+(ext==='jpeg'?'jpg':ext);
}
/* every image a workbook names, by its file path inside an image zip */
function exlImageFiles(g=G){
  const out={};
  const league=exlImageName('league',g); if(league)out['logos/'+league]=patchImage('league',g);
  for(const t of g.teams){ const key='park:'+t.id,n=exlImageName(key,g); if(n)out['photos/'+n]=patchImage(key,g); }
  for(const t of g.teams){ const n=exlImageName('club:'+t.id,g); if(n)out['logos/'+n]=exlImageSrc('club:'+t.id,g); }
  for(const t of g.teams)for(const x of LOGO_PARTS){ const k=x[2]+t.id,n=exlImageName(k,g); if(n)out['logos/'+n]=patchImage(k,g); }
  for(const k of Object.keys(g.ovLogo||{})){ const n=exlImageName('ovl:'+k,g); if(n)out['logos/'+n]=exlImageSrc('ovl:'+k,g); }
  for(const k of Object.keys(g.ovLogoPart||{}))for(const part of Object.keys(OVL_PART_PRE)){ const key=ovlPartKey(part,k),n=exlImageName(key,g); if(n)out['logos/'+n]=exlImageSrc(key,g); }
  for(const k of Object.keys(g.schLogo&&typeof g.schLogo==='object'?g.schLogo:{})){ const n=exlImageName('sch:'+k,g); if(n)out['logos/'+n]=exlImageSrc('sch:'+k,g); }
  for(const p of Object.values(g.players)){ const n=exlImageName('p:'+p.id,g); if(n)out['photos/'+n]=exlImageSrc('p:'+p.id,g); }
  for(const a of g.abroad||[])if(a.rsSource&&!g.players[a.id]){
    const n=exlImageName('p:'+a.id,g); if(n)out['photos/'+n]=exlImageSrc('p:'+a.id,g);
  }
  const staff=new Set(Object.keys(g.patchImageOwners||{}).filter(k=>k.startsWith('staff:')&&!k.startsWith('staff:own')));
  for(const t of g.teams)staff.add(patchPhotoPath(g.boss?.[t.id]?.own?.id||'own'+t.id));
  for(const k of staff){ const n=exlImageName(k,g); if(n)out['photos/'+n]=exlImageSrc(k,g); }
  return out;
}
/* Cosmetic only: never marks the save as edited. */
function exlImagePut(key,cell,images){
  const off=EXL_IMAGE_OFF.includes(exlText(cell));
  const src=off?null:exlImageGet(cell,images);
  if(!off&&!src)return `그림 파일 ‘${exlText(cell)}’을 찾을 수 없습니다. 엑셀과 그림 파일을 zip 하나로 묶어 올려 주세요.`;
  const err=patchImageSet(key,src,images?.[exlImageRef(cell)+':small']);
  if(err)return err;
  if(key.startsWith('club:')){ const t=G.teams[+key.slice(5)]; if(t?.logo?.img){delete t.logo.img; delete t.logo.imgSmall;} }
  else if(G.cimg){ delete G.cimg[key]; if(G.cimgO)delete G.cimgO[key]; }
  edrCommit('cosm',(key==='league'?'리그 로고':key.startsWith('staff:')?'스태프 사진':key.startsWith('club:')?tfull(+key.slice(5))+' 로고':key.startsWith('park:')?tfull(+key.slice(5))+' 구장 전경':LOGO_PARTS.some(x=>key.startsWith(x[2]))?(x=>tfull(+key.slice(x[2].length))+' '+x[1])(LOGO_PARTS.find(x=>key.startsWith(x[2]))):(G.players[+key.slice(2)]?.name||'')+' 사진')+(off?' 되돌림':' 변경'),false);
  return '';
}
const exlTeamName=id=>id==null?'소속 없음':tfull(id);
const exlBirth=(p,year)=>bdText(p,year).replace(/\./g,'-');
function exlPlayerCells(p){
  const signed=p.team!=null, foreign=!!p.foreign;
  return {...exlDetailCells(p),id:p.id,name:p.name,team:exlTeamName(p.team),pos:p.pos,hand:p.th&&p.bt?p.th+'투'+p.bt+'타':'',dl:p.isP?DELIVERY_LABEL[pitchDelivery(p)]||'':'',
    birth:exlBirth(p),photo:exlImageName('p:'+p.id),ht:bodyOf(p).ht,wt:bodyOf(p).wt,no:p.noT===p.team||p.team==null?p.no:'',foreign:p.foreign||'',nat:p.foreign?p.nat||'':'',school:p.foreign?'':p.school||'',home:p.foreign?'':areaOf(p)||'',edu:p.foreign||p.prospect?'':p.college?'대졸':'고졸',pot:p.pot,twpot:p.tw?.pot,
    sal:signed?p.sal:'',yrs:signed&&!foreign?(p.yrs??0):'',multi:signed&&!foreign?(p.faC?'Y':'N'):'',
    svc:foreign?'':p.svc??0,rsy:signed&&foreign?p.rsy??0:'',fEnd:signed&&foreign?edrFEnd(p):'',
    ...Object.fromEntries(Object.keys(EDR_RL).flatMap(k=>[['r.'+k,p.r?.[k]],['twr.'+k,p.tw?.r?.[k]]]))};
}
function exlClubCells(t){
  const [c1,c2,c3]=tpal(t), stadium=t.stad;
  // Stadium helpers can initialize legacy fields even in a read.
  t.stad=stadium&&{...stadium};
  try{
    // 모기업 shows the name the club editor edits (ownershipView), not a stale preset field.
    const own=G.ownership?.clubs?.[t.id]?.parent, par=own||ownershipParent(t);
    return {id:t.id,disp:tfull(t),abbr:tnick(t),city:t.city,stad:stadName(t.id),cap:stadCap(t.id),c1,c2,
      parent:par.name,logo:exlImageName('club:'+t.id),nick:t.nick,c3:t.logo?.c3||c3,pHealth:Math.round(par.health),owner:OWNER[t.owner]?.label||''};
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
    // Both sample rows leave id blank: that is how a new player is registered.
    const sample={name:'하별솔',team:'은하 여우',pos:'CF',hand:'우투좌타',birth:'2002-05-17',ht:181,wt:80,no:42,'r.con':52,pot:61,sal:80,yrs:1,multi:'N',svc:2};
    const pitcher={...sample,name:'온새결',pos:'P',hand:'좌투좌타',birth:'2001-10-21',no:37};
    const sampleStats=[
      {...sample,kind:'올해',role:'타자',g:75,pa:250,ab:220,h:67,d:15,tr:2,hr:7,rbi:36,r:42,bb:30,so:41,sb:8},
      {...sample,kind:'통산',role:'타자',g:175,pa:590,ab:520,h:153,d:32,tr:4,hr:18,rbi:84,r:98,bb:70,so:101,sb:19},
      {...pitcher,kind:'올해',role:'투수',g:27,gs:27,w:10,l:8,outs:'152.1',ph:141,phr:12,bb:48,so:139,pr:65,er:58},
      {...pitcher,kind:'통산',role:'투수',g:56,gs:53,w:20,l:17,outs:'303.2',ph:287,phr:26,bb:95,so:270,pr:139,er:121}
    ];
    const playCols=exlPlayerCols();
    const sheets={'선수':[exlHead(playCols),...(template?[sample,pitcher].map(p=>exlRow(playCols,p)):players.map(p=>exlRow(playCols,exlPlayerCells(p))))]};
    if(playersOnly)return sheets;
    const clubs=template?[{disp:'은하 여우',abbr:'은하',city:'별마루',stad:'별마루 구장',cap:18000,c1:'#215381',c2:'#EFCA72',parent:'은하정밀'}]:G.teams.map(exlClubCells);
    const stats=[], staff=[];
    if(!template){
      const roster=[...players,...Object.values(G.arch||{}).filter(a=>a&&!G.players[a.id]).map(a=>archP(a))]; /* season-sweep 12-13: a player who left and came back (foreign returnee) keeps his archive entry; the live record already has those seasons, like every other G.arch reader */
      for(const p of roster){
        for(const [h,q] of twRowsBoth(p)){
          if(!['1군','퓨처스'].includes(h.lvl))continue;
          stats.push([p.name,exlTeamName(h.t),h.y2?h.y+'~'+h.y2:h.y,h.src==='import'?'1군 · 시작 전 기록':h.lvl,q.isP?'투수':'타자',h.g,h.pa,h.outs,h.h,h.hr,h.rbi,q.isP?h.r:'',h.er,h.so]);
        }
      }
      staff.push(...patchStaffRows().map(exlStaffCells));
    }
    const staffCols=exlStaffColumns();
    return {'구단':[exlHead(EXL_CLUB),...clubs.map(t=>exlRow(EXL_CLUB,t))],'선수':sheets['선수'],
      '기록':template?[exlHead(EXL_STAT_INPUT),...sampleStats.map(h=>exlRow(EXL_STAT_INPUT,h))]:[EXL_STAT,...stats],
      '스태프':[exlHead(staffCols),...(template?[exlRow(staffCols,{name:'유새봄',club:sample.team,role:'감독',age:49,tac:57})]:staff.map(p=>exlRow(staffCols,p)))],
      '설명':[['시트','열','설명'],
        ...EXL_CLUB.map(([,label,help])=>['구단',label,help]),
        ...playCols.map(([,label,help])=>['선수',label,help]),
        ['선수','새 선수 등록','id를 비우고 이름·구단·포지션·생년월일을 넣으면 새 선수로 등록합니다. 자유계약 선수는 구단에 소속 없음. 빈 능력치는 같은 포지션 선수 평균, 빈 잠재력은 나이·능력치·최근 성적으로 추정하고(넣기 권장), 빈 연봉·키·몸무게는 기본값으로 채우고 능력치는 20~80으로 보정합니다.'],
        ['선수','방출','기존 선수 행의 삭제 열에 Y를 넣으면 방출해 자유계약 풀로 보냅니다. 외국인 선수와 드래프트 대상은 방출할 수 없습니다.'],
        ...(template?EXL_STAT_INPUT.map(([k,label,help])=>['기록',label,help||
          (k==='outs'?'투수 필수. 152.1은 152이닝 1아웃, .2는 2아웃입니다.':
          k==='g'?'공통 필수. 출장 경기 수. 0 이상의 정수.':
          k==='pa'?'타자 필수. 타석 수. 0 이상의 정수.':
          (EXL_STAT_B.some(([key])=>key===k)?'타자':EXL_STAT_P.some(([key])=>key===k)?'투수':'공통')+' '+label+' 수. 0 이상의 정수이며 빈칸은 0입니다.')]):
          EXL_STAT.map(label=>['기록',label,'연도별 1군·퓨처스 기록. 확인용. 가져오려면 양식의 기록 시트를 사용하세요.'])),
        ['기록','올해·통산','선수마다 구분별 한 행을 넣으세요. 타율·평균자책점 등 비율은 입력한 기록으로 계산합니다.'],
        ...staffCols.map(([,label,help])=>['스태프',label,help]),
        ['공통','빈칸','기존 값을 유지합니다. 양식의 예시 행은 가상 구단(은하 여우) 소속이라 그대로 불러오면 건너뜁니다. 구단을 실제 구단으로 바꾸면 새 선수로 등록됩니다.'],
        ['공통','식별','id 열이 없으면 선수는 이름·구단·생년월일이 모두 일치해야 하고, 일치하는 선수가 없으면 새 선수로 등록합니다.']]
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
/* Imported lines are profile data. Match against the roster before workbook edits. */
function exlApplyStats(game, rows, roster=game, clubIds, seasonOnly){
  const result={rows:[],errors:[],notes:[]};
  if(!rows?.length)return result;
  const why=edrWhy(game);
  if(why)return {...result,err:why};
  const head=rows[0].map(v=>exlText(v).replace(/^\uFEFF/,''));
  if(!head.some(v=>v==='구분'||v.toLowerCase()==='kind')&&head.includes('연도')&&head.includes('리그')){
    result.notes.push('연도별 ‘기록’ 시트는 확인용입니다.');
    return result;
  }
  clubIds??=exlLookup(roster.teams,t=>[tfull(t),tnick(t)]);
  // Registration has finished. Resolve thousands of imported seasons
  // against two stable lists without rescanning the league on every row.
  const groups=new Map();
  const catalog=(source,additions)=>{
    const map=new Map();
    for(const p of Object.values(source.players)){
      if(additions&&roster.players[p.id])continue;
      const key=JSON.stringify([p.name,p.team??null]);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(p);
    }
    return map;
  };
  const byName=catalog(roster,false);
  let added;
  const y=(game.startY??game.rosterSet?.y??NEW_GAME_YEAR)-1;
  // kind: 올해 (= y), any earlier season year (owner 12-11: year-by-year history, 1982 on), or 통산 (1군 career, includes the listed 1군 seasons)
  const kindOf=k=>k==='올해'?String(y):k==='통산'?k:/^\d{4}$/.test(k)&&+k>=EXL_STAT_Y0&&+k<=y?k:null;
  for(const {line,values:v} of exlReadRows(rows,EXL_STAT_INPUT,'기록',result)){
    const label='기록 '+line+'행';
    const error=msg=>result.errors.push(label+': '+msg);
    const tid=v.team==='소속 없음'?null:clubIds.get(v.team);
    let matches=v.id!=null?(/^\d+$/.test(v.id)&&roster.players[+v.id]?[roster.players[+v.id]]:[]):
      (tid==null&&v.team!=='소속 없음'?[]:byName.get(JSON.stringify([v.name,tid]))||[])
        .filter(p=>!v.birth||exlDate(v.birth)===exlBirth(p,roster.year));
    // Players registered by the same workbook are not in the roster snapshot yet.
    if(!matches.length&&v.id==null&&roster!==game&&(tid!=null||v.team==='소속 없음'))
      matches=((added??=catalog(game,true)).get(JSON.stringify([v.name,tid]))||[])
        .filter(q=>q.name===v.name&&(q.team??null)===tid&&(!v.birth||exlDate(v.birth)===exlBirth(q,game.year)));
    const p=matches.length===1?game.players[matches[0].id]:null;
    if(!p){error('일치하는 선수를 한 명으로 확인할 수 없습니다.');continue;}
    if(!groups.has(p.id))groups.set(p.id,{});
    const pair=groups.get(p.id);
    const kind=kindOf(v.kind);
    if(!kind){error('구분은 올해, 통산 또는 '+EXL_STAT_Y0+'~'+y+' 시즌이어야 합니다.');pair.invalid=true;continue;}
    const lvl=!v.lvl||v.lvl==='1군'?'1군':v.lvl==='퓨처스'||v.lvl==='2군'?'퓨처스':null;
    if(!lvl){error('리그는 1군 또는 퓨처스로 입력해 주세요.');pair.invalid=true;continue;}
    if(kind==='통산'&&lvl!=='1군'){error('통산은 1군 기록만 넣습니다.');pair.invalid=true;continue;}
    // 그해 구단: a club of this league -> its id; another name -> kept as text (shown as that club, no league club)
    const sc=v.club?(v.club==='소속 없음'?{t:null}:clubIds.has(v.club)?{t:clubIds.get(v.club)}:{t:null,tn:v.club.replace(/[<>&"'`]/g,'').slice(0,20)}):{t:p.team??null};
    const slot=kind==='통산'?kind:[kind,lvl,sc.t??'',sc.tn||''].join('|');
    if(pair[slot]){error('앞 행과 선수·구분·리그·구단이 같습니다.');pair.invalid=true;continue;}
    if(v.role!==(p.isP?'투수':'타자')){error('역할이 선수의 주 역할과 일치해야 합니다.');pair.invalid=true;continue;}
    // QC 12-17: a pitcher row's plain 사구 is the hits-by-pitch he allowed; never drop it silently
    if(p.isP&&exlText(v.hbp)!==''){ const a=exlText(v.hbp), b=exlText(v.pitHbp); if(b!==''&&b!==a){error('투수 기록의 사구와 투수 사구가 다릅니다. 한쪽만 넣어 주세요.');pair.invalid=true;continue;} v.pitHbp=a; delete v.hbp; }
    const h=Object.assign({y:kind==='통산'?y:+kind,...sc,lvl,src:'import'},p.isP?ZP:ZB);
    const fields=[...EXL_STAT_COMMON,...(p.isP?EXL_STAT_P:[...EXL_STAT_B,EXL_STAT_CS])];
    let invalid=false;
    for(const [k,name] of fields){
      const val=v[k]??(['g','pa','outs'].includes(k)?'':'0');
      const innings=k==='outs'&&/^(\d+)(?:\.([012]))?$/.exec(val);
      const n=k==='outs'?(innings?+innings[1]*3+ +(innings[2]||0):NaN):/^\d+$/.test(val)?+val:NaN;
      if(!Number.isSafeInteger(n)){error(name+(k==='outs'?'은(는) 152.1과 같은 이닝 표기로 입력해 주세요.':'은(는) 0 이상의 정수로 입력해 주세요.'));invalid=true;break;}
      h[exlStatKey(k)]=n;
    }
    if(invalid){pair.invalid=true;continue;}
    if(v.war!=null&&v.war!==''){ if(lvl!=='1군'){error('WAR은 1군 기록에만 넣습니다.');pair.invalid=true;continue;}
      if(!/^-?\d{1,3}(\.\d)?$/.test(v.war)||Math.abs(+v.war)>300){error('WAR은 -300~300, 소수 첫째 자리까지 입력해 주세요.');pair.invalid=true;continue;} h.impWar=+v.war; }
    // In a creator's partial career table an empty optional counter is
    // unknown, not an instruction to erase the recorded seasons.
    const blanks=seasonOnly&&kind==='통산'?new Set(fields.filter(([k])=>v[k]==null).map(([k])=>k)):null;
    if(kind!=='통산'){
      const keys=fields.filter(([k])=>v[k]==null).map(([k])=>k);
      if(keys.length)h.impBlank=keys;
    }
    const mix=exlSeasonMix(v.mix,p.isP,kind==='통산',msg=>{ error(msg); pair.invalid=true; });
    if(mix)h.impMix=mix;
    const match=exlMatchData(v,p.isP,kind==='통산',msg=>{ error(msg); pair.invalid=true; });
    if(match)h.impMatch=match;
    pair[slot]={h,label,fields,blanks,v};
  }
  const retained=new Set(), coveredNames=new Set();
  for(const [id,pair] of groups){
    if(pair.invalid)continue;
    const p=game.players[id], career=pair['통산'], seasons=Object.keys(pair).filter(k=>k!=='통산').sort().map(k=>pair[k]);
    const invalidMatch=exlCheckMatches(seasons,p.isP);
    if(invalidMatch){ result.errors.push(invalidMatch); continue; }
    const old=(p.hist||[]).filter(h=>h.src==='import'), next=[];
    // a season the file gives is shown instead of the game's own line for that season and level (never counted twice); the game's
    // rows stay, since salary, FA and awards read only them (review 12-11)
    const given=new Set(seasons.map(s=>s.h.y+'|'+s.h.lvl));
    const kept=(p.hist||[]).filter(h=>h.src!=='import');
    if(career){
      // 통산 wins for the 1군 career: what the listed 1군 seasons (and the game's own pre-start 1군 lines) do not cover becomes one earlier-total line
      const first=seasons.filter(s=>s.h.lvl==='1군');
      const y0=first.length?Math.min(...first.map(s=>s.h.y)):y, total={...career.h,y:Math.min(y0-1,p.joinY||y0-1),y2:y0-1};
      for(const [k,title] of career.fields){
        const key=exlStatKey(k);
        for(const s of first)total[key]-=s.h[key]??0;
        // the game's own pre-start 1군 seasons the file does not list are part of the career too
        for(const h of kept)if(h.lvl==='1군'&&h.y<=y&&!h.y2&&!h.agg&&!given.has(h.y+'|1군')&&(key!=='outs'||p.isP))total[key]-=h[key]||0;
        if(total[key]<0&&career.blanks?.has(k)){
          total[key]=0; retained.add(id); coveredNames.add(title);
        }
        if((key==='hbp'||key==='sf'||key==='cs')&&total[key]<0&&exlText(career.v[k]??'')==='')total[key]=0; // optional columns: only a blank career cell does not block the row (an explicit 0 is checked, QC 12-17)
      }
      if(career.h.impWar!=null){ let w=career.h.impWar; for(const x of first)w-=x.h.impWar??0; for(const h of kept)if(h.lvl==='1군'&&h.y<=y&&!h.y2&&!h.agg&&!given.has(h.y+'|1군'))w-=warOf(h,p); total.impWar=Math.round(w*10)/10; } /* WAR may be negative: no 'below the season sum' check */
      // seasons above the entered career: an error, nothing changes (review 12-11: never show the larger season sum as the career)
      const bad=career.fields.find(([k])=>total[exlStatKey(k)]<0);
      if(bad){result.errors.push(career.label+': '+p.name+'의 '+bad[1]+' 통산 기록이 시즌 기록 합보다 작습니다. 통산을 늘리거나 시즌 줄을 고쳐 주세요.');continue;}
      if(career.fields.some(([k])=>total[exlStatKey(k)]>0)||total.impWar)next.push(total);
    }
    // Report a missing career line to the roster preview only. The user's
    // intent cannot be recovered from the sum (a true career may equal it).
    if(seasonOnly&&!career&&seasons.some(s=>s.h.lvl==='1군')&&!kept.some(h=>h.lvl==='1군'))seasonOnly.add(p.id);
    next.push(...seasons.map(s=>s.h).sort((a,b)=>a.y-b.y||(a.lvl==='1군'?-1:1)));
    if(JSON.stringify(old)===JSON.stringify(next))continue;
    p.hist=[...next,...kept];
    const describe=h=>(h.y2?'이전 합계 ':h.y===y?'올해 ':h.y+' ')+h.g+'경기 · '+(p.isP?ipStr(h.outs)+'이닝':' '+h.pa+'타석')+(h.impWar!=null?' · WAR '+h.impWar.toFixed(1):'');
    const before=old.length?old.map(describe).join(', '):'기록 없음';
    const after=next.map(describe).join(', ');
    result.rows.push({label:[...seasons.map(s=>s.label),career?.label].filter(Boolean).join(' · '),name:p.name,
      changes:['시작 전 기록 '+before+' → '+after],clamped:[]});
  }
  if(retained.size)result.notes.push('통산에 비어 있는 항목('+[...coveredNames].join('·')+')은 입력된 1군 기록만 합했습니다. 이전 기록이 있으면 통산을 채워 주세요. 해당 선수 '+retained.size+'명');
  return result;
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
    if(['city','cap'].includes(k))return `${EXL_CLUB.find(c=>c[0]===k)[1]}은(는) 확인용입니다.`;
    // Files saved before 12-16 wrote 독립 구단 for an independent club whose ownership record did not exist yet.
    if(k==='parent'){ if(!(v==='독립 구단'&&G.teams[id]?.indie))patch.pName=v; }
    else if(k==='owner'){ const key=exlOwnerKey(v); if(!key)return '구단주 성향은 '+Object.values(OWNER).map(o=>o.label).join('·')+' 중 하나로 적어 주세요.'; patch.owner=key; }
    else if(k!=='stad')patch[k]=v;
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
// The normal career editor calls jno on every teammate. That allocates previously
// unassigned numbers during validation. A pre-game roster can reserve hundreds of
// explicit numbers, so only check actual owners here and leave the rest unnumbered.
function exlNoErr(id,value,roster){
  if(!roster)return playerNoErr(id,value);
  const p=G.players[id], err=playerNoValueErr(p,value);
  if(err)return err;
  const other=Object.values(G.players).find(q=>q!==p&&q.team===p.team&&q.noT===p.team&&q.no===+value);
  return other?value+'번은 '+other.name+' 선수가 쓰고 있습니다.':'';
}
const exlRosterPos=p=>p.isP&&['SP','RP'].includes(p.role)?p.role:p.pos;
function exlPlayerEdit(id,input,old,clubs,roster=false){
  const p=G.players[id], P={};
  if(input.del!=null){
    if(!/^[YN]$/i.test(input.del))return '삭제는 Y 또는 N으로 넣어 주세요.';
    if(/^y$/i.test(input.del)){
      // Release only: other cells on this row are ignored.
      if(p.team==null)return '이미 소속 구단이 없는 선수입니다.';
      return edrMove(id,null).err||'';
    }
  }
  if(input.team!=null&&input.team!==old.team&&clubs.get(input.team)!==p.team){
    const to=input.team==='소속 없음'?null:clubs.get(input.team);
    if(to==null&&input.team!=='소속 없음')return `구단 ‘${input.team}’을 찾을 수 없습니다.`;
    const r=edrMove(id,to);
    if(r.err)return r.err;
  }
  if(input.foreign!=null&&input.foreign!==old.foreign)return '외국인 구분은 확인용입니다.';
  const pitch=exlPitchPlan(p,input,old);
  if(pitch?.err)return pitch.err;
  let birth,body;
  for(const [k,v] of Object.entries(input)){
    if(k.startsWith('ars.')||exlText(old[k])===v||['id','team','foreign','no','del'].includes(k))continue;
    if(k==='ht'||k==='wt'){ body=1; continue; }
    if(k==='hand'){
      const h=/^([우좌])투([우좌양])타$/.exec(v);
      if(!h)return `투타 ‘${v}’ 값을 확인해 주세요.`;
      P.th=h[1]; P.bt=h[2];
    }else if(k==='birth'){
      const date=exlDate(v);
      if(date===old.birth)continue;
      const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
      if(!d)return '생년월일은 YYYY-MM-DD 형식으로 넣어 주세요.';
      if(+d[1]!==bdYear(p)){
        if(!roster)return '생년월일에서 태어난 해는 바꿀 수 없습니다.';
        P.age=G.year-+d[1];
        if(P.age<16||P.age>45)return '생년월일로 계산한 나이는 16~45세여야 합니다.';
      }
      const err=cosmBdErr(P.age?{age:P.age}:p,d[2],d[3]);
      if(err)return err;
      birth=d;
    }else if(k==='multi'){
      if(!/^[YN]$/i.test(v))return '다년 계약은 Y 또는 N으로 넣어 주세요.';
      P.multi=v.toUpperCase()==='Y';
    }else if(k==='leg'){
      if(!/^[YN]$/i.test(v))return '레전드는 Y 또는 N으로 넣어 주세요.';
      P.leg=v.toUpperCase()==='Y';
    }else if(k.includes('.')){
      const [group,key]=k.split('.');
      (P[group]??={})[key]=v;
    }else P[k]=v;
  }
  let role;
  if(roster&&p.isP&&P.pos!=null&&Object.hasOwn(EXL_PIT_POS,P.pos.toUpperCase())){
    role=EXL_PIT_POS[P.pos.toUpperCase()]||null;
    delete P.pos;
  }
  if(P.pos!=null){
    const pos=EDR_POS.find(k=>k===P.pos.toUpperCase()||POSK[k]===P.pos);
    if(!pos&&P.pos!==p.pos)return `포지션 ‘${P.pos}’을 알 수 없습니다.`;
    P.pos=pos||p.pos;
  }
  const number=input.no!=null&&input.no!==exlText(old.no);
  if(number){
    const e=exlNoErr(id,input.no,roster);
    if(e)return e;
  }
  let ht,wt;
  if(body){
    ht=input.ht??exlText(old.ht); wt=input.wt??exlText(old.wt);
    const e=cosmBodyErr(ht,wt);
    if(e)return e;
  }
  const later=exlLatePlan(p,P);
  if(later?.err)return later.err;
  const r=edrPlayer(id,P);
  if(r.err)return r.err;
  exlPitchApply(p,pitch);
  exlLateApply(p,later);
  if(body){
    cosmSetBody(id,ht,wt);
    edrCommit('cosm',`${p.name} 키·몸무게 ${old.ht}cm·${old.wt}kg → ${ht}cm·${wt}kg`,false);
  }
  if(number){
    if(roster)playerNoWrite(p,+input.no); else setPlayerNo(id,input.no);
    edrCommit('cosm',`${p.name} 등번호 ${old.no??'없음'} → ${p.no}`,false);
  }
  if(role!==undefined&&role!==(p.role||null)){
    if(role)p.role=role; else delete p.role;
    edrCommit('roster',p.name+' 투수 보직 '+(role||'자동'),true);
  }
  if(birth){
    cosmSetBd(id,birth[2],birth[3]);
    edrCommit('cosm',`${p.name} 생년월일 ${old.birth} → ${exlBirth(p)}`,false);
  }
  return '';
}

/* New players from blank-id rows (owner 12-09: users build their own league rosters).
   The game's own factories make the player (newPlayer, newForeign for imports) so every field real players have exists;
   missing ratings are the mean of rostered players of the same kind and position. All randomness runs on a hashed side stream. */
const EXL_NEW_NEED=['name','team','pos','birth'];
const EXL_PIT_POS={P:'','투수':'',SP:'SP',RP:'RP','선발':'SP','선발투수':'SP','불펜':'RP','구원':'RP','구원투수':'RP'};
function exlNewDefaults(isP,pos,role,foreign){
  const all=Object.values(G.players).filter(q=>q.team!=null&&q.r&&!q.prospect&&!!q.isP===isP&&!!q.foreign===!!foreign);
  const same=all.filter(q=>isP?!role||isSPr(q)===(role==='SP'):q.pos===pos);
  const pool=same.length>=5?same:all;
  const D={};
  for(const k of isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit']){
    const xs=pool.map(q=>q.r[k]).filter(Number.isFinite);
    D[k]=xs.length?edrR1(avg(xs)):45;
  }
  return D;
}
/* Blank 잠재력 on a new player (owner 12-12: a typed value always wins; blank must not give every same-age, same-ovr player one number).
   Headroom by age as a draft class has it (10_draft makeDraftClass: cur = T - (27-age)*k, k 2.2~3.4), the potShape ceiling taper above
   POT_SH_K for domestic players (a STAR_P share keeps its raw ceiling, like starTail), spread per player from a hash of name+birth:
   never main R(), so the same file gives the same values. exlPotTrend then nudges it by the imported seasons (exlPreview). */
const EXL_POT_K=[2.8,.6,1.2,4.4];
// A weighted OVR can fall between editor tenths. Keep the first tenth at or above it.
// Ignore floating point noise at exact tenths without relaxing the raw OVR floor.
function exlAutoPot(cur,estimate){
  const floor=Math.ceil(cur*10-1e-9)/10;
  return clamp(Math.max(cur,floor,edrR1(estimate)),20,80);
}
function exlDefPot(p,name,birth){
  const o=ovr(p), yrs=Math.max(0,27-p.age);
  const [z,u]=withRng(rngHash('xlpot',name,birth),()=>{ const a=R()||1e-9, b=R(), c=R(); return [Math.sqrt(-2*Math.log(a))*Math.cos(2*Math.PI*b),c]; });
  const k=clamp(EXL_POT_K[0]+z*EXL_POT_K[1],EXL_POT_K[2],EXL_POT_K[3]), raw=o+yrs*k;
  const star=!p.foreign&&raw>=STAR_MIN&&u<STAR_P;
  const v=p.foreign||star?raw:potShV(raw);
  if(!p.foreign)p.potS=1; // shaped here: the first-winter potShape must not taper it again
  return exlAutoPot(o,v);
}
/* Recent-season trend from the imported 기록 rows (1군 first): improving -> a little higher, flat or declining -> a little lower (owner 12-12).
   Needs two seasons with a real sample; capped at +-EXL_POT_TR; never below the current ovr. */
const EXL_POT_TR=2;
function exlPotTrend(p){
  const rows=(p.hist||[]).filter(h=>h.src==='import'&&!h.y2&&(p.isP?h.outs>=30:h.pa>=30));
  const L=rows.some(h=>h.lvl==='1군')?rows.filter(h=>h.lvl==='1군'):rows;
  const by=new Map(); for(const h of L){ const a=by.get(h.y)||{}; for(const k in h)if(typeof h[k]==='number')a[k]=(a[k]||0)+h[k]; by.set(h.y,a); }
  const ys=[...by.keys()].sort((a,b)=>b-a).slice(0,3); if(ys.length<2)return 0;
  // batters: OPS; pitchers: FIP-like runs per 9 innings (lower is better), scaled to the same size (1 run ~ .1 OPS)
  const q=a=>p.isP?-(13*(a.hr||0)+3*((a.bb||0)+(a.hbp||0))-2*(a.so||0))/Math.max(1,a.outs/3)/10:
    ((a.h||0)+(a.bb||0)+(a.hbp||0))/Math.max(1,a.pa)+((a.h||0)+(a.d||0)+2*(a.tr||0)+3*(a.hr||0))/Math.max(1,a.ab);
  const now=q(by.get(ys[0])), before=ys.slice(1).reduce((s,y)=>s+q(by.get(y)),0)/(ys.length-1);
  const d=clamp((now-before-.02)*25,-EXL_POT_TR,EXL_POT_TR);
  const v=exlAutoPot(ovr(p),p.pot+d), ch=v-p.pot; p.pot=v; return ch;
}
let exlPotAuto=new Set();
/* 등번호 (cafe 12-12): numbers typed in the sheet win. A new player with a blank number takes a free number of his club now,
   skipping every number another row of the same sheet claims for that club (exlNoClaim, read before the 선수 rows run), so a later
   row's typed number is never taken. Hash start like jno(); no RNG. */
let exlNoClaim=new Map();
function exlNoClaims(rows,clubs){
  const out=new Map(); if(!Array.isArray(rows)||rows.length<2)return out;
  const head=rows[0].map(x=>exlText(x).replace(/^\uFEFF/,'')), ti=head.indexOf('구단'), ni=head.indexOf('등번호');
  if(ti<0||ni<0)return out;
  for(const r of rows.slice(1)){ const t=clubs.get(exlText(r?.[ti])), n=exlText(r?.[ni]); if(t==null||!/^\d{1,2}$/.test(n))continue; if(!out.has(t))out.set(t,new Set()); out.get(t).add(+n); }
  return out;
}
function exlFreeNo(p,tid){
  const used=teamNos(tid,p), claim=exlNoClaim.get(tid)||new Set();
  let n=1+Math.floor(u01('jno',p.id)*99);
  for(let g=0;g<100&&(used.has(n)||claim.has(n));g++)n=(n+1)%100;
  if(used.has(n)||claim.has(n))return false;
  p.no=n; p.noT=tid; return true;
}
// In a new roster, registration only appends one player. No existing
// player or picture is edited before the last validation that can fail.
// Keep their entries, but snapshot the player table and all market state.
// In a running save keep the full checkpoint as before.
function exlNewCheckpoint(roster){
  if(!roster)return structuredClone(G);
  const copy={...G,players:null};
  if(G.patchImages)copy.patchImages=null;
  const state=structuredClone(copy);
  state.players=Array.isArray(G.players)?G.players.slice():{...G.players};
  if(G.patchImages)state.patchImages=G.patchImages;
  return state;
}
function exlPlayerNew(v,clubs,roster=false){
  const miss=EXL_NEW_NEED.filter(k=>v[k]==null);
  if(miss.length)return {err:'새 선수 등록에는 '+miss.map(k=>EXL_PLAY.find(c=>c[0]===k)[1]).join('·')+' 열이 필요합니다.'};
  if(v.del!=null&&/^y$/i.test(v.del))return {err:'삭제할 선수를 찾을 수 없습니다.'};
  if(Object.keys(v).some(k=>k.startsWith('twr.')||k==='twpot'))return {err:'새 선수에게는 겸업 능력치를 넣을 수 없습니다.'};
  const nameErr=cosmNameErr(v.name);
  if(nameErr)return {err:nameErr};
  const name=cosmNameClean(v.name);
  const tid=v.team==='소속 없음'?null:clubs.get(v.team);
  if(tid==null&&v.team!=='소속 없음')return {err:`구단 ‘${v.team}’을 찾을 수 없습니다.`};
  const up=v.pos.toUpperCase(), pk=[up,v.pos].find(k=>Object.hasOwn(EXL_PIT_POS,k)), role=pk!=null?EXL_PIT_POS[pk]:null, isP=role!=null;
  const pos=isP?'P':EDR_POS.find(k=>k===up||POSK[k]===v.pos);
  if(!pos)return {err:`포지션 ‘${v.pos}’을 알 수 없습니다.`};
  const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(exlDate(v.birth));
  if(!d)return {err:'생년월일은 YYYY-MM-DD 형식으로 넣어 주세요.'};
  const age=G.year-+d[1];
  if(!(age>=16&&age<=45))return {err:`생년월일로 계산한 나이 ${age}세가 16~45세 범위를 벗어납니다.`};
  const P={};
  if(v.hand!=null){
    const h=/^([우좌])투([우좌양])타$/.exec(v.hand);
    if(!h)return {err:`투타 ‘${v.hand}’ 값을 확인해 주세요.`};
    P.th=h[1]; P.bt=h[2];
  }
  const foreign=v.foreign??null;
  if(foreign!=null&&!['용병','아시아'].includes(foreign))return {err:'외국인은 용병, 아시아 또는 빈칸으로 넣어 주세요.'};
  if(foreign&&tid==null)return {err:'새 외국인 선수는 소속 구단을 함께 넣어 주세요.'};
  const pending=!foreign&&tid!=null&&RS_PENDING?rsPendKey(v.name,v.team,v.birth):null;
  const outside=pending&&RS_PENDING.keys.has(pending);
  const youth=outside&&RS_PENDING.youth.has(pending);
  if(tid!=null){
    if(!outside&&rsPendingCount(tid)>=ROSTER_MAX)return {err:`${tnick(tid)} 정식 명단이 가득 찼습니다(${ROSTER_MAX}명).`};
    const fs=foreign?fStayOf(tid):[];
    if(foreign==='아시아'&&fs.filter(x=>x.foreign==='아시아').length>=asiaMax())return {err:`아시아쿼터는 구단당 ${asiaMax()}명까지입니다.`};
    if(foreign==='용병'&&fs.filter(x=>x.foreign==='용병').length>=fMaxYB(tid))return {err:`외국인 선수(아시아쿼터 제외)는 ${fMaxYB(tid)}명까지입니다.`};
  }
  for(const [k,x] of Object.entries(v)){
    if(k.startsWith('r.'))(P.r??={})[k.slice(2)]=x;
    else if(['pot','sal','yrs','svc','rsy','fEnd','mor','pop','inj','dl'].includes(k))P[k]=x;
    else if(k.startsWith('pers.')||k.startsWith('rx.')||k.startsWith('px.')){
      const [group,key]=k.split('.');
      (P[group]??={})[key]=x;
    }
    else if(k==='multi'){
      if(!/^[YN]$/i.test(x))return {err:'다년 계약은 Y 또는 N으로 넣어 주세요.'};
      P.multi=x.toUpperCase()==='Y';
    }
  }
  // A new domestic deal of 0~1 years is the default one-year contract; 2+ years means a multi-year deal.
  if(!foreign&&P.yrs!=null&&Number.isFinite(+P.yrs)){
    if(+P.yrs<=1&&!P.multi)delete P.yrs;
    else P.multi??=true;
  }
  if(P.r)for(const k of Object.keys(P.r))if(!(k in (isP?{stf:1,ctl:1,sta:1}:{con:1,pow:1,eye:1,spd:1,def:1,vit:1})))delete P.r[k];
  const D=exlNewDefaults(isP,pos,role,foreign);
  const id=G.nextId, nextId=G.nextId;
  // Imports run through newForeign, which also touches league-wide bookkeeping; those rows roll back from a copy.
  const checkpoint=foreign?exlNewCheckpoint(roster):null;
  const undo=()=>{
    if(checkpoint){G=checkpoint;return;}
    delete G.players[id]; apDirty();
    G.nextId=nextId;
  };
  const p=withRng(rngHash('xlnew',G.year,G.day,id,name,v.birth,v.team),()=>{
    // 국적 (cafe 12-12): a known country also picks the import's home region (its league and level); other text is shown as given
    const reg=foreign&&v.nat?EDR_NAT_ORIG[String(v.nat).trim()]:null, regOk=reg&&(foreign==='아시아'?['jp','tw','au']:['us','la']).includes(reg);
    const q=foreign?newForeign(foreign,{isP,pos:isP?undefined:pos,age,...(regOk?{reg}:{})}):
      newPlayer({name,age,isP,pos,base:ovr({isP,r:D}),team:null});
    q.name=name; q.age=age;
    if(roster)rsImportMind(q,P.pers);
    if(q.flaw==='age')delete q.flaw;
    for(const k of Object.keys(q.r))if(D[k]!=null)q.r[k]=D[k];
    q.pot=clamp(edrR1(ovr(q)),20,80); // placeholder until the final ratings (exlDefPot below)
    if(tid==null){q.freeSince=G.year;q.freeDay=G.day;}
    else if(foreign){
      q.team=tid; q.sal=q.ask; q.yrs=1; q.fjD=G.day; q.rsy=0;
      q.fy=dobj(G.day).m>=10?G.year+1:G.year;
      G.fmarket=(G.fmarket||[]).filter(x=>x!==q.id);
    }else{
      q.team=tid;
      q.sal=youth?MIN_SAL:clamp(round5(marketSal(ovr(q))*.45),MIN_SAL,EDR_SAL_MAX);
    }
    return q;
  });
  if(p.id!==id){undo();return {err:'선수를 만들지 못했습니다.'};}
  const fail=err=>{undo();return {err};};
  if(v.nat!=null){ const e=edrNatErr(p,v.nat); if(e)return fail(e); p.nat=String(v.nat).trim(); if(EDR_NAT_ORIG[p.nat])p.orig=EDR_NAT_ORIG[p.nat]; }
  for(const k of ['school','edu'])if(v[k]!=null){ const e=edrSchoolErr(p,v[k],k); if(e)return fail(e); }
  if(v.school!=null){ const s=String(v.school).trim(); if(s==='없음')delete p.school; else p.school=s; }
  if(v.edu!=null)p.college=EDR_EDU[String(v.edu).trim()];
  const e1=cosmBdErr(p,d[2],d[3]);
  if(e1)return fail(e1);
  let ht,wt;
  if(v.ht!=null||v.wt!=null){
    ht=v.ht??bodyOf(p).ht; wt=v.wt??bodyOf(p).wt;
    const e=cosmBodyErr(ht,wt);
    if(e)return fail(e);
  }
  if(v.no!=null){
    const e=exlNoErr(id,v.no,roster);
    if(e)return fail(e);
  }
  const pitch=exlPitchPlan(p,v);
  if(pitch?.err)return fail(pitch.err);
  const later=exlLatePlan(p,P);
  if(later?.err)return fail(later.err);
  // The first edit captures this new player's identity for future patch matching.
  p.bd=+d[2]*100+ +d[3];
  const r=Object.keys(P).length?edrPlayer(id,P):{err:''};
  if(r.err)return fail(r.err);
  exlPitchApply(p,pitch);
  exlLateApply(p,later);
  // Default potential follows the final ratings: a young player keeps some headroom.
  if(P.pot==null){ p.pot=exlDefPot(p,name,v.birth); exlPotAuto.add(id); }
  else if(roster&&!p.foreign)p.potS=1; // A creator's supplied ceiling is already a final grade, including on workbook round trips.
  if(ht!=null)cosmSetBody(id,ht,wt);
  if(roster&&role)p.role=role;
  if(v.no!=null){ if(roster)playerNoWrite(p,+v.no); else setPlayerNo(id,v.no); }
  else if(tid!=null)exlFreeNo(p,tid);
  const club=tid==null?'소속 없음(자유계약)':tfull(tid);
  story(p,tid==null?'에디터로 자유계약 선수 등록':`에디터로 ${tname(tid)} 입단`,'move');
  if(tid!=null)mvLog('에디터 등록',p,null,tid,'에디터');
  edrCommit('roster',`${p.name}: 신규 등록 → ${club}`,true);
  const clamped=[];
  const chk=(label,input,now)=>{if(input!=null&&Number.isFinite(+input)&&+input!==now)clamped.push(`${label} ${input} → ${now}`);};
  for(const [k,x] of Object.entries(P.r||{}))chk(EDR_RL[k],x,p.r[k]);
  chk('잠재력',P.pot,p.pot);
  chk('연봉',P.sal,p.sal);
  if(outside)RS_PENDING.outIds.add(p.id);
  return {p,changes:[`신규 등록 · ${club} · ${posLabel(p)} · ${p.age}세 · 종합 ${dv(ovr(p))}`],clamped};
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
  apDirty();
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
function exlPreview(sheets,images=null,options={}){
  const why=edrWhy();
  if(why)return {err:why};
  return exlDraft(base=>{
    const result={rows:[],errors:[],notes:[],state:exlStateKey(),base};
    exlPotAuto=new Set();
    const clubNames=()=>exlLookup(G.teams,t=>[tfull(t),tnick(t)]);
    const clubIds=clubNames(), originalTeams=G.teams.map(t=>exlClubCells(t));
    const originalPayroll=exlPayroll();
    const players=Object.values(G.players), playerIds=exlLookup(players,p=>
      [JSON.stringify([p.name,p.team??null,exlBirth(p)])]);
    // pick: undefined = no such row target; create (선수 only) then registers a new one.
    const run=(sheet,cols,pick,read,edit,rollback,create,img)=>{
      const seen=new Set();
      for(const row of exlReadRows(sheets[sheet],cols,sheet,result)){
        const id=pick(row), {line}=row;
        let {values}=row, pic=null;
        const label=`${sheet} ${line}행`;
        // the image cell is cosmetic: it is applied apart from the row edit and never blocks it
        if(img&&Object.hasOwn(values,img.col)){ pic=values[img.col]; values=Object.fromEntries(Object.entries(values).filter(([k])=>k!==img.col)); }
        // 고향 (cafe 12-18): like the image cell, applied after the row and never blocks it. A value the game does not know leaves a note and keeps today's hometown.
        let home=null;
        if(sheet==='선수'&&Object.hasOwn(values,'home')){ home=values.home; values=Object.fromEntries(Object.entries(values).filter(([k])=>k!=='home')); }
        const putHome=(id,old)=>{
          const p=G.players[id];
          if(home==null||!p||home===exlText(old))return [];
          const e=edrHomeErr(p,home), from=areaOf(p);
          if(e){ result.notes.push(`${label}(${p.name}): 고향 ‘${home}’ — ${e}${p.foreign?'':' 지금 고향('+(from||'없음')+')을 그대로 씁니다.'}`); return []; }
          const k=prfAreaKey(home);
          if(!edrHomeSet(p,k))return [];
          edrCommit('player',`${p.name}(${p.team!=null?tnick(p.team):'소속 없음'}): 고향 ${from||'없음'}→${k}`,true);
          return ['고향 '+k];
        };
        const putPic=(tid,old)=>{
          // same file name: a change only when the attached file differs from the stored picture (review 12-11)
          if(pic==null)return [];
          if(exlText(old)===pic){ const src=EXL_IMAGE_OFF.includes(pic)?null:exlImageGet(pic,images); if(!src||src===exlImageSrc(img.key(tid)))return []; }
          const e=exlImagePut(img.key(tid),pic,images);
          if(e){result.errors.push(`${label}: ${e}`);return [];}
          return [img.label+' '+(EXL_IMAGE_OFF.includes(pic)?'되돌림':pic)];
        };
        if(id===undefined&&create){
          const key=JSON.stringify([values.name,values.team,exlDate(values.birth??'')]);
          if(seen.has(key)){result.errors.push(`${label}: 앞 행과 같은 새 선수입니다.`);continue;}
          seen.add(key);
          const r=create(values);
          if(r.err)result.errors.push(`${label}: ${r.err}`);
          else result.rows.push({label,name:r.p.name,isNew:true,changes:[...r.changes,...putHome(r.p.id,''),...putPic(r.p.id,'')],clamped:r.clamped});
          continue;
        }
        if(id==null||!read(id)){result.errors.push(`${label}: 일치하는 대상을 찾을 수 없습니다.`);continue;}
        if(seen.has(id)){result.errors.push(`${label}: 앞 행과 같은 대상입니다.`);continue;}
        seen.add(id);
        const old=read(id);
        const rowChanged=Object.entries(values).some(([k,v])=>exlText(old[k])!==v);
        const picSame=pic==null||(exlText(old[img.col])===pic&&(EXL_IMAGE_OFF.includes(pic)||!exlImageGet(pic,images)||exlImageGet(pic,images)===exlImageSrc(img.key(id))));
        if(!rowChanged&&picSame&&(home==null||home===exlText(old.home)))continue;
        if(rowChanged){
          const checkpoint=rollback(values,old)?structuredClone(G):null;
          const err=edit(id,values,old);
          if(err){
            if(checkpoint)G=checkpoint;
            result.errors.push(`${label}: ${err}`);
            continue;
          }
        }
        putHome(id,old.home);
        const picChanges=putPic(id,old[img?.col]);
        const diff=exlChanges(cols,old,read(id),values);
        // a new picture under the same exported file name is still a change
        if(picChanges.length&&!diff.changes.some(c=>c.startsWith(img.label+' ')))diff.changes.push(...picChanges);
        if(diff.changes.length||diff.clamped.length)result.rows.push({label,name:old.name??old.disp,...diff});
      }
    };
    run('구단',EXL_CLUB,({values:v,hasId})=>hasId?(v.id!=null&&/^\d+$/.test(v.id)?+v.id:null):clubIds.get(v.disp??v.abbr),
      id=>G.teams[id]&&exlClubCells(G.teams[id]),exlClubEdit,()=>true,null,{col:'logo',label:'로고',key:id=>'club:'+id});
    const clubs=clubNames();
    for(const [name,id] of clubIds)if(!clubs.has(name))clubs.set(name,id);
    exlNoClaim=exlNoClaims(sheets['선수'],clubs);
    run('선수',exlPlayerCols(),({values:v,hasId})=>{
      if(hasId&&v.id!=null)return /^\d+$/.test(v.id)?+v.id:null;
      const tid=v.team==='소속 없음'?null:clubIds.get(v.team);
      if(tid==null&&v.team!=='소속 없음')return undefined;
      // null = several players share the key; undefined = nobody, so the row registers a new player.
      return playerIds.get(JSON.stringify([v.name??'',tid,exlDate(v.birth??'')]));
    },
      id=>{
        const p=G.players[id];
        if(!p)return null;
        const cells=exlPlayerCells(p);
        // Old sheets wrote P for every pitcher, even if he was a starter.
        // Only a role-aware export can mean "switch to automatic" by writing P.
        if(options.roster&&options.roles)cells.pos=exlRosterPos(p);
        // A simultaneous club rename must not turn the old exported club name into a transfer.
        if(p.team!=null&&p.team===base.players[id]?.team)cells.team=originalTeams[p.team].disp;
        return cells;
      },(id,v,old)=>exlPlayerEdit(id,v,old,clubs,options.roster),(v,old)=>
        (v.team!=null&&v.team!==old.team&&(!options.roster||clubs.get(v.team)!==clubIds.get(old.team)))||(!options.roster&&v.no!=null&&v.no!==exlText(old.no))||/^y$/i.test(v.del??''),
      v=>exlPlayerNew(v,clubs,options.roster),{col:'photo',label:'사진',key:id=>'p:'+id});
    const staffById=new Map(patchStaffRows().map(row=>[row.p.id,row]));
    // staff rows without an id: name + club + role, else the only staff member of that club and role (roster files, owner 12-11)
    const staffPick=v=>{ const R=patchStaffRows(), c=clubs.get(v.club); const a=R.find(row=>row.p.name===v.name&&row.club===c&&row.role===v.role); if(a)return a.p.id; const L=R.filter(row=>row.club===c&&row.role===v.role); return L.length===1?L[0].p.id:undefined; };
    run('스태프',exlStaffColumns(),({values:v,hasId})=>hasId?v.id:staffPick(v),
      id=>staffById.has(id)?exlStaffCells(staffById.get(id)):null,
      (id,v,old)=>exlStaffEdit(staffById.get(id),v,old,clubs),()=>false,null,{col:'photo',label:'사진',key:id=>patchPhotoPath(id)});
    const stats=exlApplyStats(G,sheets['기록'],base,clubs,options.seasonOnly);
    for(const id of exlPotAuto)if(G.players[id])exlPotTrend(G.players[id]);
    exlPotAuto=new Set();
    result.rows.push(...stats.rows);
    result.errors.push(...stats.errors);
    result.notes.push(...stats.notes);
    if(stats.rows.length)edrCommit('cosm','엑셀 시작 전 기록 '+stats.rows.length+'명',false);
    for(const name of Object.keys(sheets)){
      if(!['구단','선수','기록','스태프','설명'].includes(name))result.notes.push(`‘${name}’ 시트는 건너뜁니다.`);
    }
    result.payroll=exlPayroll().map((t,i)=>({...t,before:originalPayroll[i].all}));
    result.delta=result.rows.some(row=>row.changes.length)?exlDelta(base,G):[];
    return result;
  });
}
function exlApply(preview,{undo=true}={}){
  const why=edrWhy();
  if(why)return {err:why};
  if(!preview?.delta?.length)return {err:'적용할 변경이 없습니다.'};
  if(G.live)return {err:'경기가 진행 중입니다. 경기를 마친 뒤 다시 불러와 주세요.'};
  if(preview.base!==G||preview.state!==exlStateKey()||!exlDeltaCheck(preview.delta,1))
    return {err:'저장 상태가 바뀌었습니다. 파일을 다시 불러와 주세요.'};
  const delta=undo?structuredClone(preview.delta):null;
  exlDeltaWrite(preview.delta,2);
  if(undo)G.excelUndo={state:exlStateKey(),delta};
  else delete G.excelUndo;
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

/* Current-save edits have an ID-only workbook and an all-or-nothing transaction. */
const EXL_BULK=[
  ...EXL_PLAY.filter(([k])=>['id','name','team','pos','hand','dl','no'].includes(k)),
  ['age','나이','16~45세 정수.'],
  ['nat','국적','국적 이름. 외국인 등록 구분은 유지합니다.'],
  ['school','출신 학교','14자 이내.'],
  ['edu','학력','국내 선수만. 고졸 또는 대졸.'], /* roster-easy 12-12: hand and edu join the club sheet (editor table path) */
  ...EXL_PLAY.filter(([k])=>k.startsWith('r.')||k.startsWith('twr.')||
    ['pot','twpot','sal','yrs','multi','fEnd'].includes(k)),
  /* owner 12-12: personality, body, traits and the rest of the contract (edrPlayer validates them; hints say what each changes) */
  ['mor','사기','0~100. 높을수록 경기력·계약 협상이 좋아지고 불만이 줄어듭니다.'],
  ...Object.entries(EDR_PERS).map(([k,[l,h,lo,hi]])=>['pers.'+k,l,`${lo}~${hi} 정수. ${h}.`]),
  ['fat','피로','0~100 정수. 높을수록 경기력이 떨어지고 부상 위험이 오릅니다.'],
  ['inj','부상 체질',`${EDR_INJ_MIN}~${EDR_INJ_MAX} 정수. 낮을수록 튼튼합니다(보통 14 안팎).`],
  ['sty','특성','특성 이름을 쉼표로 구분(예: 어퍼스윙, 도루 선호). 없음이면 모두 지웁니다. 숨은 값으로 정해지는 고정 특성은 빼고 적습니다.'],
  ['copt','구단 옵션','0~3년. 다년 계약 중인 국내 선수만.'],
  ['svc','FA 연수','국내 선수의 FA 등록 연수 0~20.'],
  ['leg','레전드','Y 또는 N. 구단 소속 국내 선수만. Y면 지금 구단의 레전드(구단 상징 선수: 트레이드·방출 대상 아님, FA 때 잔류 선호), N이면 레전드에서 뺍니다.'],
  ['joinYr','현 구단 입단 연도','지금 구단에 들어온 해. 구단 소속 국내 선수만. 자동이면 기록으로 셉니다. 구단 상징 판정의 현 구단 연수에 쓰입니다.'],
  ['icon','구단 상징','Y, N 또는 자동. 구단 소속 국내 선수만. Y면 지금 구단의 상징(간판) 선수, N이면 기록·순위로 판정하지 않습니다. 레전드와 달리 트레이드 금지는 아닙니다.'],
  ['rsy','외국인 재계약 연차','구단에 있는 외국인 선수 0~20.'],
  ['mil','병역','군필, 미필, 면제, 상무 복무 중, 현역 복무 중, 사회복무 중에서 선택. 국내 선수만.'], /* RS_MIL loads later (22i) */
  ['milY','전역 연도','복무 중일 때 올해 또는 다음 해.']
];
// File-only fields stay out of the direct table adapter (edtBulkKey). The club
// sheet shows full birthdays so its edits can also be matched to a draft.
const exlBulkCols=()=>[...EXL_BULK,...EXL_PITCH_COLS,...exlRxCols(),...exlPxCols(),EXL_PERSON_COLS.find(c=>c[0]==='pop')];
const exlBulkRoster=tid=>Object.values(G.players).filter(p=>p.team===tid);
function exlBulkCells(p){
  const pe=edrPersOf(p), m=rsMilCells(p), dom=p.team!=null&&!p.foreign, sty=edrStyValues(p);
  return {...exlPlayerCells(p),age:p.age,nat:p.nat||(p.foreign?'':'한국'),school:p.school||(!p.foreign?homeSchool(p):''),
    mor:Math.round(p.mor??62),...Object.fromEntries(Object.keys(EDR_PERS).map(k=>['pers.'+k,pe[k]])),fat:Math.round(p.fat||0),inj:edrInjV(p),
    sty:sty.filter(k=>PLAY_STYLE[k]).map(k=>PLAY_STYLE[k].l).join(', ')||'없음',copt:dom?(p.cOpt&&!p.cOpt.used?p.cOpt.y:0):'',leg:legCell(p),joinYr:dom?(iconJoinCell(p)||'자동'):'',icon:dom?(iconCell(p)||'자동'):'',mil:m.mil,milY:m.milY};
}
function exlBulkWorkbook(tid){
  const why=edrWhy();
  if(why)throw Error(why);
  if(!Number.isInteger(tid)||!G.teams[tid])throw Error('구단을 선택해 주세요.');
  const cols=[...exlBulkCols(),['birth','생년월일','확인용. 다른 로스터에서 동명이인을 구분할 때 씁니다.']];
  return {'선수':[exlHead(cols),...exlBulkRoster(tid).map(p=>exlRow(cols,exlBulkCells(p)))],
    '설명':[['열','설명'],...cols.map(([k,label,help])=>[label,
      k==='id'?'현재 저장의 선수 ID를 유지합니다.':k==='team'?'확인용. 소속 구단은 유지합니다.':help]),
      ['빈칸','빈칸은 기존 값을 유지합니다. 선수 ID는 필수입니다.']]};
}
function exlBulkValueErr(p,k,v){
  let low,high,decimal=false;
  if(k.startsWith('r.')||k.startsWith('twr.')||k==='pot'||k==='twpot'){ low=20; high=80; decimal=true; }
  else if(k==='age'){ low=16; high=45; }
  else if(k==='sal'){ low=MIN_SAL; high=EDR_SAL_MAX; }
  else if(k==='yrs'){ low=1; high=8; }
  else if(k==='fEnd'){ low=edrFBase(p); high=low+2; }
  if(low!==undefined){
    const n=edrNum(v);
    if(!(n>=low&&n<=high&&(decimal?edrR1(n)===n:Number.isInteger(n))))
      return `${low}~${high}${decimal?'(소수 첫째 자리까지)':' 정수'}로 넣어 주세요.`;
  }
  if(k==='mor'||k==='fat'||k==='inj'||k==='sty'||k==='copt'||k==='svc'||k==='rsy'||k==='mil'||k==='milY'||k.startsWith('pers.'))return edrFieldErr(p,k,v);
  if(k==='no')return playerNoValueErr(p,v);
  if(k==='leg')return p.team==null||p.foreign?'레전드는 구단 소속 국내 선수만 정할 수 있습니다.':/^[YN]$/i.test(v)?'':'Y 또는 N으로 넣어 주세요.';
  if(k==='icon')return p.team==null||p.foreign?'구단 상징은 구단 소속 국내 선수만 정할 수 있습니다.':/^([YN]|자동)$/i.test(v)?'':'Y, N 또는 자동으로 넣어 주세요.';
  if(k==='joinYr')return v==='자동'?(p.team==null||p.foreign?'현 구단 입단 연도는 구단 소속 국내 선수만 적어 주세요.':''):iconJoinErr(p,v);
  if(k==='hand'&&!/^[우좌]투[우좌양]타$/.test(v))return '우투우타, 좌투좌타처럼 넣어 주세요(투: 우·좌, 타: 우·좌·양).';
  if(k==='edu'&&!Object.hasOwn(EDR_EDU,v))return '고졸 또는 대졸로 넣어 주세요.';
  if(k==='home')return edrHomeErr(p,v);
  if(k==='pos'&&!p.isP&&!EDR_POS.some(x=>x===v.toUpperCase()||POSK[x]===v))return 'C, 1B, 2B, 3B, SS, LF, CF, RF, DH 중 하나로 넣어 주세요.';
  if(k==='name')return cosmNameClean(v)===v?cosmNameErr(v):'이름에 쓸 수 없는 기호가 있습니다.';
  if(k==='nat'||k==='school'){
    const max=k==='nat'?24:14;
    if([...v].length>max||!/\p{L}/u.test(v)||!/^[\p{L}\p{M}\p{N} .·\-()]+$/u.test(v)||cosmBadWord(v))
      return `${max}자 이내의 ${k==='nat'?'국적 이름':'학교 이름'}을 입력해 주세요.`;
  }
  return '';
}
function exlBulkNoErrors(roster,changes,result){
  const by=new Map();
  for(const p of roster){
    const ch=changes.get(p.id), value=ch?.values.no;
    const no=value==null?(p.noT===p.team?p.no:null):Number(value);
    if(no==null)continue;
    if(!by.has(no))by.set(no,[]);
    by.get(no).push(p);
  }
  for(const [no,players] of by){
    if(players.length<2)continue;
    for(const p of players){
      const row=changes.get(p.id);
      if(row?.values.no!=null)result.errors.push(`${row.label}: ${no}번이 ${players.filter(q=>q!==p).map(q=>q.name).join(', ')} 선수와 겹칩니다.`);
    }
  }
}
function exlBulkPreview(sheets,tid){
  const why=edrWhy();
  if(why)return {err:why};
  if(!Number.isInteger(tid)||!G.teams[tid])return {err:'구단을 선택해 주세요.'};
  if(!Array.isArray(sheets?.선수)||!Array.isArray(sheets.선수[0]))return {err:'선수 시트의 머리글이 필요합니다.'};
  const state=exlStateKey();
  return exlDraft(base=>{
    const result={rows:[],errors:[],notes:[],delta:[],base,state,tid,club:exlTeamName(tid),targets:[]};
    const cols=exlBulkCols(), writable=new Set(cols.map(c=>c[0])), readable=[...cols,...EXL_PLAY.filter(([k])=>!writable.has(k))];
    const input=exlReadRows(sheets.선수,readable,'선수',result);
    result.errors.push(...result.notes.map(t=>'선수 1행: '+t));
    if(!sheets.선수[0].some(v=>exlText(v).replace(/^\uFEFF/,'').toLowerCase()==='id'))result.errors.push('선수 1행: id 열이 필요합니다.');
    const roster=exlBulkRoster(tid), byId=new Map(roster.map(p=>[p.id,p])), seen=new Set(), changes=new Map();
    const labels=new Map(readable.map(([k,label])=>[k,label]));
    for(const {line,values} of input){
      const label=`선수 ${line}행`, id=/^\d+$/.test(values.id??'')?+values.id:null;
      const p=byId.get(id);
      if(!p){ result.errors.push(`${label}: 선택한 구단에 있는 선수 ID를 입력해 주세요.`); continue; }
      if(seen.has(id)){ result.errors.push(`${label}: 앞 행과 선수 ID가 같습니다.`); continue; }
      seen.add(id);
      const old=exlBulkCells(p);
      const changed=Object.fromEntries(Object.entries(values).filter(([k,v])=>k!=='id'&&v!==exlText(old[k])&&
        (k!=='no'||!/^\d{1,2}$/.test(v)||+v!==old.no)));
      for(const [k,v] of Object.entries(changed)){
        if(k==='team'||!writable.has(k)){
          result.errors.push(`${label}: ${labels.get(k)} 열은 확인용입니다.`);
          delete changed[k]; continue;
        }
        const err=exlBulkValueErr(p,k,v);
        if(err)result.errors.push(`${label} · ${labels.get(k)}: ${err}`);
      }
      if(Object.keys(changed).length)changes.set(id,{label,p,old,values:changed});
    }
    exlBulkNoErrors(roster,changes,result);
    if(result.errors.length)return result;
    const rename=[];
    for(const [id,{label,p,old,values}] of changes){
      const {name,no,nat,school,...fields}=values;
      const err=exlPlayerEdit(id,fields,old,new Map());
      if(err){ result.errors.push(label+': '+err); continue; }
      const {clamped}=exlChanges(cols,old,exlBulkCells(p),fields);
      if(clamped.length){ result.errors.push(label+': '+clamped.join(' · ')+' (계약 조건을 확인해 주세요.)'); continue; }
      if(name!=null)rename.push({id,name});
      if(nat!=null)p.nat=nat;
      if(school!=null)p.school=school;
    }
    if(result.errors.length)return result;
    for(const {p,values} of changes.values())if(values.no!=null)playerNoWrite(p,+values.no);
    if(rename.length)cosmRenameMany(rename);
    for(const {p,old,label,values} of changes.values()){
      const {changes:diff}=exlChanges(cols,old,exlBulkCells(p),values);
      if(diff.length){ result.rows.push({label,id:p.id,name:old.name,changes:diff}); result.targets.push(p.id); }
    }
    if(result.rows.length){
      edrCommit('roster',`${result.club} 선수단 일괄 수정 ${result.rows.length}명`,true);
      result.delta=exlDelta(base,G);
    }
    return result;
  });
}
function exlBulkApply(preview){
  if(preview?.errors?.length)return {err:'행별 오류를 고친 뒤 파일을 다시 불러와 주세요.'};
  if(preview?.targets?.some(id=>G.players[id]?.team!==preview.tid))
    return {err:'선수 소속이 바뀌었습니다. 파일을 다시 불러와 주세요.'};
  return exlApply(preview,{undo:false}); // An applied bulk edit retains its ladder exclusion.
}
