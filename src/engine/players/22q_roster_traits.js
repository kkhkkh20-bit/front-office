/* Explicit roster play styles. Legacy rows keep their hash-based axes. Exact
   rows store plate approach and use the normal spray rating. No random draws. */
const RS_STYLE_MODE=['styleMode','특성 적용','직접은 고른 특성만 적용합니다. 추천은 빈 특성 칸을 최근 3년 기록으로 채웁니다. 비워 두면 기존 방식으로 정합니다.'];
const RS_STYLE_AXES=['first','cut','pull','oppo'];
const RS_STYLE_PAIRS=[['first','cut'],['first','eye'],['first','take'],['pull','oppo'],['pull','spray'],['oppo','spray'],
  ['upper','level'],['contact','free'],['gbp','fbp'],['nibble','attack']];
const rsTraitConflict=keys=>RS_STYLE_PAIRS.find(([a,b])=>keys.includes(a)&&keys.includes(b));
function rsStyleExact(p,value){
  // Explicit mode also validates the pairs that were previously only derived.
  const {keys,err}=edrStyParse({...p,rsStyle:{ap:0}},value);
  if(err)return {err};
  const axis=(a,b)=>keys.includes(a)?-1:keys.includes(b)?1:0;
  const ap=axis('first','cut'), dir=axis('oppo','pull'), list=keys.filter(k=>!RS_STYLE_AXES.includes(k));
  // Use the same numeric field as shifts, the player card and the in-game
  // editor. A compatible hand-entered grade survives export and reimport.
  const reset=!p.isP&&(!Object.hasOwn(p.rx||{},'pull')||batterSprayPreference(pullOf(p))!==dir);
  if(!reset&&p.rsStyle?.ap===ap&&p.sty?.join()===list.join())return {};
  if(reset){ rt2Set(p,'pull',50+dir*12.5); (p.rx??={}).pull??=0; }
  p.rsStyle={ap}; p.sty=list;
  return {ch:true};
}
const rsTraitText=keys=>keys.map(k=>PLAY_STYLE[k].l).join(', ')||'없음';
function rsTraitChoices(suggestions){
  const chosen=[];
  for(const item of suggestions.slice().sort((a,b)=>b.weight-a.weight)){
    if(chosen.some(x=>x.key===item.key)||rsTraitConflict([...chosen.map(x=>x.key),item.key]))continue;
    chosen.push(item);
    if(chosen.length===PLAY_STYLE_MAX)break;
  }
  return chosen;
}
/* A missing date is usable only for a unique name in that club. Exclude
   career totals, future seasons, and repeated rows for the same year/level. */
function rsTraitBirthOK(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const [y,m,d]=date.split('-').map(Number);
  return m>0&&m<=12&&d>0&&d<=new Date(Date.UTC(y,m,0)).getUTCDate();
}
function rsTraitIndex(play,stats,year){
  const sh=(Array.isArray(stats?.[0])?stats[0]:[]).map(exlText), level=sh.indexOf('리그'), role=sh.indexOf('역할');
  const valid=Array.isArray(stats)?stats.filter((r,i)=>!i||Array.isArray(r)&&
    ['','1군','2군','퓨처스'].includes(exlText(r[level]))&&['타자','투수'].includes(exlText(r[role]))):[];
  const all=rsStatLines(valid,year), h=(play?.[0]||[]).map(exlText);
  const at=k=>h.indexOf(k), identity=r=>[cosmNameClean(exlText(r[at('이름')])),exlText(r[at('구단')]),exlDate(exlText(r[at('생년월일')]))];
  const count=new Map();
  for(const row of (play||[]).slice(1)){
    if(!Array.isArray(row))continue;
    const [name,club,date]=identity(row);
    for(const id of [JSON.stringify([name,club,date]),JSON.stringify([name,club])])count.set(id,(count.get(id)||0)+1);
  }
  return row=>{
    const [name,club,date]=identity(row), id=JSON.stringify([name,club,date]), short=JSON.stringify([name,club]);
    const pos=rsInPos(exlText(row[at('포지션')]));
    const isP=['P','SP','RP'].includes(pos);
    const info={name,club,date,pos,isP,year,ambiguous:count.get(id)!==1,lines:[]};
    if(!name||!club||!pos||(date&&!rsTraitBirthOK(date))||count.get(id)!==1||(!date&&count.get(short)!==1))return info;
    const source=all.get(id)||(count.get(short)===1&&all.get(JSON.stringify([name,club,''])))||[];
    const recent=source.filter(l=>l.isP===isP&&Number.isInteger(l.y)&&year>l.y&&year-l.y<=3);
    const key=l=>l.y+'-'+l.lvl;
    const used=new Set(), duplicate=new Set();
    for(const l of recent){ if(used.has(key(l)))duplicate.add(key(l)); used.add(key(l)); }
    info.lines=recent.filter(l=>!duplicate.has(key(l))&&Number.isInteger(l.g)&&l.g>0&&l.g<=200&&[l.h,l.bb,l.so,l.hr].every(Number.isInteger)&&
      (isP?l.outs>0&&l.outs<=l.g*36&&Number.isInteger(l.gs)&&l.gs<=l.g&&l.so<=l.outs+l.bb+2:
        [l.pa,l.ab,l.tr,l.sb,l.cs].every(Number.isInteger)&&l.pa>0&&l.pa<=l.g*12&&l.ab<=l.pa&&l.h+l.so<=l.ab&&l.bb+l.ab<=l.pa&&l.sb+l.cs<=l.pa*2)
    ).sort((a,b)=>b.y-a.y);
    return info;
  };
}
/* Use one level at a time. No awards from minor-league lines. Require an
   actual value for every rate and shrink noisy K/BB rates toward a prior. */
function rsTraitRecords(info){
  const {lines,isP,year}=info;
  const decay=l=>[0,1,.65,.38][year-l.y];
  const volume=l=>isP?l.outs:l.pa, weighted=L=>L.reduce((s,l)=>s+volume(l)*decay(l),0);
  const main=lines.filter(l=>l.lvl==='1군'), farm=lines.filter(l=>l.lvl==='퓨처스');
  const minor=weighted(main)<(isP?81:120);
  const sample=minor?farm:main;
  const min=minor?(isP?135:200):(isP?81:120);
  if(!sample.length||weighted(sample)<min||sample[0].y<year-2)return [];
  const total=(key,rows=sample)=>rows.reduce((n,l)=>n+l[key]*decay(l),0);
  const sum=(key,rows=sample)=>rows.reduce((n,l)=>n+l[key],0);
  const tag=rows=>(rows.length===1?String(rows[0].y):rows[rows.length-1].y+'~'+rows[0].y)+' '+(minor?'2군':'1군');
  const usable=k=>sample.filter(l=>!l.skip[k]);
  const out=[], add=(key,weight,why,rows=sample)=>out.push({key,weight,why:tag(rows)+' · '+why});
  if(!isP){
    const strike=usable('k'), walk=usable('bb');
    const rate=(key,prior,L)=>(total(key,L)+prior*70)/(total('pa',L)+70);
    const k=rate('so',.19,strike), bb=rate('bb',.09,walk);
    if(weighted(strike)>=min&&k<=(minor?.105:.133))add('contact',82,sum('pa',strike)+'타석 · 삼진 '+sum('so',strike)+'개',strike);
    if(weighted(walk)>=min&&bb>=(minor?.155:.125))add('eye',83,sum('pa',walk)+'타석 · 볼넷 '+sum('bb',walk)+'개',walk);
    const both=sample.filter(l=>!l.skip.k&&!l.skip.bb);
    if(weighted(both)>=min&&rate('bb',.09,both)<=.055&&rate('so',.19,both)>=.205)
      add('free',63,sum('pa',both)+'타석 · 볼넷 '+sum('bb',both)+'개 · 삼진 '+sum('so',both)+'개',both);
    const attempts=total('sb')+total('cs');
    if(attempts>=(minor?13:8)&&attempts/(total('pa')+40)>=(minor?.072:.049))
      add('steal',86,sum('pa')+'타석 · 도루 시도 '+(sum('sb')+sum('cs'))+'회 이상');
    if(!minor&&total('tr')>=5&&total('tr')/(total('pa')+90)>=.009&&total('sb')>=5)
      add('run',66,'3루타 '+sum('tr')+'개 · 도루 '+sum('sb')+'개');
    const full=main.filter(l=>l.y>=year-2&&l.g>=130&&l.pa>=440);
    if(!minor&&full.length===2)add('iron',78,'두 시즌 연속 130경기 이상 · '+sum('g',full)+'경기',full);
  }else{
    const rate=(key,prior,L)=>27*(total(key,L)+prior*2)/(total('outs',L)+54);
    const ip=rows=>{ const n=sum('outs',rows); return Math.floor(n/3)+(n%3?'.'+n%3:'')+'이닝'; };
    const control=usable('bb'), strike=usable('k');
    if(weighted(control)>=min&&rate('bb',3.4,control)<=(minor?1.7:2.05))add('attack',77,ip(control)+' 볼넷 '+sum('bb',control)+'개',control);
    if(!minor&&weighted(strike)>=min&&rate('so',7.5,strike)>=10.15)
      add('kArtist',79,ip(strike)+' 탈삼진 '+sum('so',strike)+'개',strike);
    const long=main.find(l=>l.y>=year-2&&l.gs>=24&&l.outs>=435&&l.gs>=l.g*.85&&l.outs>=l.g*16);
    if(!minor&&long)add('workhorse',87,'선발 '+long.gs+'경기 · '+ip([long]),[long]);
    const mix=sample.find(l=>l.mix&&l.outs>=min&&l.y>=year-2);
    if(mix){
      const fast=mix.mix.find(([k])=>k==='직구')?.[1]||0;
      const n=mix.mix.filter(([,pct])=>pct>=10).length;
      if(fast>=60)add('fbPref',90,'직구 '+fast+'%',[mix]);
      else if(n>=4&&Math.max(...mix.mix.map(x=>x[1]))<=50)add('mix',88,'구사율 10% 이상 '+n+'개 구종',[mix]);
    }
  }
  return rsTraitChoices(out).slice(0,minor?1:PLAY_STYLE_MAX);
}

/* Local Korean scouting cues. Prefer a missed suggestion to reading negation,
   wishes, third-party gossip or a personality claim as a fact about a player.
   Keep notes in the temporary tool only. Only the confirmed labels are saved. */
const RS_TRAIT_HINTS=[
  ['first',/(?:초구|첫공)(?:부터|에|을|를|에도)?(?:적극|공략|승부|스윙|노리|노린|강공|킬러|잘치|자주친|잘건드)/],
  ['cut',/커트(?:가좋|를잘|에능|로버티|능력|장인|왕)|커팅(?:능력|장인)|컷트(?:능력|장인)|파울(?:로|을)?(?:끈질|버티|걷어|커트)|끈질긴(?:승부|타석)|투구수(?:를)?늘리/],
  ['oppo',/밀어(?:치|친|때)|밀어서(?:치|친)|밀어치는타격/],['pull',/당겨(?:치|친|때)|당겨서(?:치|친)|잡아당기/],
  ['spray',/전방향|부채꼴타격|좌우로고르게|스프레이히터/],
  ['bunt',/번트(?:장인|달인|고수|에능|가뛰|를잘|성공률이높)/],['buntPref',/번트(?:선호|를자주|시도가많)/],
  ['steal',/도루(?:선호|왕|를?자주|를즐기|를즐긴|시도가많|를?많이|를?노리)|뛰는야구/],
  ['run',/적극(?:적인)?주루|공격적인주루|한베이스더|한루더|과감한주루/],
  ['tagup',/적극태그업|태그업(?:을자주|에적극)/],['headfirst',/1루(?:로|에)?헤드퍼스트/],
  ['dive',/다이빙(?:캐치|수비)|몸(?:을)?날리(?:는|며)|몸(?:을)?던지는수비/],
  ['arm',/강견|레이저송구|어깨가강|강한송구/],['homeThrow',/홈보살|홈송구를(?:선호|자주)/],
  ['cthrow',/저격포수|도루저지(?:율이높|가뛰어|에능)|강견포수/],
  ['block',/블로킹(?:장인|이좋|이뛰|을잘)|뛰어난블로킹/],
  ['iron',/철인|강철체력|전경기(?:출장|출전)/],['upper',/어퍼(?:컷|스윙)|퍼올리는스윙/],
  ['level',/레벨스윙|수평스윙/],['contact',/컨[택텍](?:우선|형|이좋|에강|능력)|삼진이적/],
  ['free',/적극스윙|공격적인스윙|프리스윙/],['eye',/선구안(?:이?좋|이뛰|이탁월)|뛰어난선구안|볼을?잘골|볼넷을?잘(?:골|얻)/],
  ['take',/공을(?:많이보|지켜보)|초구(?:를)?지켜보/],['guess',/게스히팅|노림수타격/],
  ['gbp',/땅볼(?:형|투수|을?유도|비율이높)|그라운드볼러/],['fbp',/뜬공(?:형|투수|유도)|플라이볼피처/],
  ['nibble',/코너(?:워크|를?공략)|구석(?:구석)?을(?:노리|공략)/],['attack',/정면승부|공격적인투구|존에과감|스트라이크존을?적극공략/],
  ['workhorse',/이닝이터|긴이닝(?:을)?(?:소화|책임)|많은이닝(?:을)?소화/],
  ['pickoff',/견제(?:가좋|가뛰|장인|로유명)|빠른퀵모션/],['mix',/다양한(?:볼배합|구종)|구종을고르게|팔색조/],
  ['kArtist',/결정구(?:로|인|는|가|보유)|(?:포크|체인지업|슬라이더|커브|스위퍼|스플리터)(?:볼)?(?:가|를|이)?(?:주무기|결정구)|탈삼진왕|삼진을잘잡/],
  ['fbPref',/직구(?:선호|위주|비중이높)|포심(?:선호|위주|비중이높)|패스트볼위주/]
];
function rsTraitMemo(text,info){
  const pieces=String(text||'').normalize('NFC').split(/[.!。\n;]/).filter(v=>v.trim());
  const list=[];
  for(const phrase of pieces){
    if(/[?？]|아니|아닌|아님|틀린|가짜|못|않|없|아닐|아냐|(?:^|[^구])안\s*(?:하|해|치|뛰|던|노|보|쓴|쓰|된|좋)|부족|약점|약했|드물|그만|줄였|포기|바뀌|줄이|의문|보완|필요|소문|카더라|추정|루머|사생활|폭행|사건|논란|불화|인성|듯|해당없음|상대(?:팀|의|가)|처럼|보다는|예전|과거|희망|원하|불확실|단점|반대|불가능|하지마|보이지|지양|아직|대신|고쳐|하지만|아쉬|취약/.test(phrase))continue;
    const cue=phrase.replace(/[\s·_-]+/g,'').replace(/커트(?:볼|패스트볼)/g,'');
    if(!cue||cue.length>120)continue;
    for(const [key,re] of RS_TRAIT_HINTS){
      if(!!PS_PIT[key]!==info.isP)continue;
      if(['arm','homeThrow'].includes(key)&&!['LF','CF','RF'].includes(info.pos))continue;
      if(['cthrow','block'].includes(key)&&info.pos!=='C')continue;
      if(key==='dive'&&info.pos==='DH')continue;
      if(!re.test(cue)&&cue!==PLAY_STYLE[key].l.replace(/\s/g,''))continue;
      if(!list.includes(key))list.push(key);
    }
  }
  // A conflicting note cannot override a statistical suggestion by word order.
  const blocked=new Set(RS_STYLE_PAIRS.filter(pair=>pair.every(k=>list.includes(k))).flat());
  return list.filter(k=>!blocked.has(k)).map(key=>({key,weight:120,why:'메모 · '+PLAY_STYLE[key].l}));
}
function rsTraitMemoTable(text,rows){
  const data=String(text||'').replace(/\r\n?/g,'\n').split('\n').filter(s=>s.trim());
  const notes=new Map(), issues=[], used=new Set();
  if(!data.length)return {notes,issues};
  const head=data[0].replace(/^\ufeff/,'').trim().split('\t').map(s=>s.trim());
  if(text.length>500000||data.length>2001||head.length!==new Set(head).size||!['이름','구단','생년월일','플레이 메모'].every(k=>head.filter(h=>h===k).length===1))
    return {notes,issues:['이름, 구단, 생년월일, 플레이 메모 열이 있는 탭 구분 표를 2,000행 이내로 붙여넣어 주세요.']};
  const lookup=new Map();
  for(const {info,i} of rows){
    const id=rsInKey(info.name,info.club,info.date);
    lookup.set(id,info.ambiguous||lookup.has(id)?null:i);
  }
  for(let j=1;j<data.length;j++){
    const fields=data[j].split('\t'), get=k=>(fields[head.indexOf(k)]||'').trim();
    const name=get('이름'), club=get('구단'), date=rsInDate(get('생년월일')), memo=get('플레이 메모'), ref=get('출처');
    if(!memo)continue;
    const id=rsInKey(name,club,date), i=lookup.get(id);
    if(!name||!club||!rsTraitBirthOK(date)||!i||fields.length>head.length||memo.length>300||ref.length>350||used.has(id)){
      if(used.has(id))notes.delete(i);
      used.add(id);
      issues.push((j+1)+'행 · '+(name||'이름 없음')+'의 구단과 생년월일, 중복 여부, 메모 길이를 확인해 주세요.');
      continue;
    }
    used.add(id); notes.set(i,{memo,ref});
  }
  return {notes,issues};
}
