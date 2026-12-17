/* Optional roster data only. Keep a two-way player on one domestic contract,
   and use the same alternate ratings and registration as a signed prospect. */
const RS_TW_COLS=[
  ['twPath','겸업 진로','이도류는 선발·구원 투수로 등록하고 등판하지 않는 날 지명타자로 나옵니다. 투수 또는 타자는 반대쪽 능력도 갖춘 단일 보직입니다.'],
  ['twField','겸업 수비 위치','투수가 야수로 전향하면 맡는 위치입니다. 1B, CF 등. 비우면 1B.']
];
function rsTwoCells(p){
  return p.tw?.r?{twPath:twIs(p)?'이도류':p.isP?'투수':'타자',twField:p.isP?p.tw.pos||'1B':''}:{};
}
function rsTwoRows(sheet){
  if(!sheet?.length)return [];
  const head=sheet[0].map(exlText), keys=new Map(head.map((h,i)=>[h,i])), rows=[];
  const cols=[...RS_TW_COLS,...EXL_PLAY.filter(([k])=>k.startsWith('twr.')||k==='twpot')]
    .map(([k,h])=>[k,keys.get(h)??keys.get(k)]).filter(([,i])=>i!=null);
  if(!cols.length)return rows;
  for(let i=1;i<sheet.length;i++){
    const r=sheet[i];
    if(!r||!cols.some(([,j])=>exlText(r[j])))continue;
    const path=keys.get('겸업 진로')??keys.get('twPath');
    if(path!=null&&!exlText(r[path]))continue;
    const read=h=>exlText(r[keys.get(h)]);
    rows.push({line:i+1,name:read('이름'),birth:rsInDate(read('생년월일')),club:read('구단'),idText:read('id'),
      values:Object.fromEntries(cols.map(([k,j])=>[k,exlText(r[j])]))});
  }
  return rows;
}
function rsTwoAttach(p,o,live=false){
  const v=o.values, path=v.twPath||(p?.isP?'이도류':'타자');
  if(!p)return {err:'구단·이름·생년월일을 확인해 주세요.'};
  if(live&&p.tw)return {skip:'이미 진로가 정해진 선수입니다.'};
  if(!['이도류','투수','타자'].includes(path))return {err:'겸업 진로에 이도류, 투수 또는 타자를 적어 주세요.'};
  if((path==='타자')!==!p.isP)return {err:path==='이도류'?'이도류의 포지션은 SP 또는 RP로 등록하고 타격 능력은 겸업 칸에 적어 주세요.':'겸업 진로와 주 포지션이 다릅니다.'};
  const pos=p.isP?rsInPos(v.twField||'1B'):null;
  if(p.isP&&!EDR_POS.includes(pos))return {err:'겸업 수비 위치는 1B, 2B, 3B, SS, LF, CF, RF, C, DH 중 하나입니다.'};
  if(!p.isP&&v.twField)return {err:'타자가 투수로 뛸 때는 겸업 수비 위치를 비워 주세요.'};
  const keys=p.isP?RS_AUTO_B:RS_AUTO_P, r={};
  for(const [k,h]of Object.entries(EDR_RL)){
    const cell=v['twr.'+k];
    if(!keys.includes(k)){ if(cell)return {err:'주 포지션의 '+h+' 값은 겸업 칸에서 빼 주세요.'}; continue; }
    if(!cell)continue;
    const n=edrNum(cell);
    if(!Number.isFinite(n)||n<20||n>80)return {err:'겸업 '+h+'은 20~80 사이로 적어 주세요.'};
    r[k]=edrR1(n);
  }
  if(!Object.keys(r).length&&!v.twPath&&v.twField)return {err:'겸업 진로를 먼저 골라 주세요.'};
  // A creator can start by choosing only a role. Materialize all suggested
  // defaults on export so the next edit is independent of the player's age.
  const prior=clamp(edrR1(ovr(p)-5),26,45);
  for(const k of keys)r[k]??=prior;
  const raw=ovr({isP:!p.isP,r}), potB=edrR1(raw);
  const pot=v.twpot?edrNum(v.twpot):Math.max(potB,edrR1((p.pot||ovr(p))-3));
  if(!Number.isFinite(pot)||pot<20||pot>80||edrR1(pot)<potB)return {err:'겸업 잠재력은 반대쪽 종합 '+potB+' 이상, 80 이하로 적어 주세요.'};
  const two=path==='이도류';
  p.tw={m:two?'two':'one',r,pot:edrR1(pot),potB,pos,y0:G.year,hist:[],
    ch:{y:G.year,d:G.day,c:two?'two':p.isP?'P':'B',by:'roster'}};
  twReg(p);
  return {label:p.name+' · '+path+(two?' (투수·지명타자)':' 전념')};
}
function rsTwoApply(rows,find,res){
  const seen=new Set();
  for(const o of rows){
    const p=find(o);
    const result=p&&seen.has(p.id)?{err:'같은 선수가 두 번 들어 있습니다.'}:rsTwoAttach(p,o);
    if(result.err){res.errors.push('선수 '+o.line+'행('+o.name+'): '+result.err);continue;}
    seen.add(p.id);
    if(o.id!=null)res.edited.add('선수 '+o.line+'행');
    if(p.tw.m==='two')res.twoWay=(res.twoWay||0)+1;
  }
}

/* The workbook stores 1-based club slots. A major league club and its AAA
   affiliate have the same slot. Never modify the shared simulation tables. */
const RS_INTL_KEYS={
  해외구단:['리그','구단 번호','구단명','기본 이름','지구','MLB 모구단','약칭','구장명','주색','보조색','바탕색','로고 상징','로고 글자','로고'],
  해외선수:['이름','생년월일','리그','구단 번호','시작 등급','산하 구단','포지션','투타','이전 구단','진출 구분','진출 시즌','계약 종료','연봉(만 달러)','국내 1군 시즌','출신 학교','신장','체중','병역','현재 능력','잠재력','국적','사진','지명 연도','지명 구단','지명 방식','지명 라운드','전체 순번',...Object.values(EDR_RL),...Object.values(EDR_PERS).map(([label])=>label)],
  해외기록:['이름','생년월일','시즌','등급','구단 번호','소속','경기','타석','타수','안타','2루타','3루타','홈런','타점','득점','도루','도루실패','볼넷','사구','삼진','희생플라이','아웃 수','선발','자책','승','패','세이브','홀드','상대 타자','역할']
};
const RS_INTL_H={경기:'g',타석:'pa',타수:'ab',안타:'h','2루타':'d','3루타':'tr',홈런:'hr',타점:'rbi',득점:'r',도루:'sb',도루실패:'cs',볼넷:'bb',사구:'hbp',삼진:'so',희생플라이:'sf','아웃 수':'outs',선발:'gs',자책:'er',승:'w',패:'l',세이브:'sv',홀드:'hld','상대 타자':'bf'};
const RS_INTL_LEVELS={MLB:['MLB','AAA','AA','A+','A','루키','DSL','FCL','ACL'],NPB:['NPB','NPB 2군'],CPBL:['CPBL'],LMB:['LMB']};
const RS_INTL_INFO=['호주','일본 독립','미국 독립','국제대회','기타'];
const RS_INTL_WAYS=['포스팅','해외 FA','고교 직행','대졸 직행','KBO 퇴단','해외 선수'];
/* cafe 12-17 (esens11, 김응삼): overseas club identity. Text goes to G.rsIntl.{clubs,nick,stad}[lg][i] (ovlNm, ovlNick,
   ovlStad); logo cells to G.ovLogo (logoMerge, same as the editor). Display only. A blank cell keeps the current value; 기본/없음
   puts that field back to the built-in one. G.rsIntl is otherwise read only for roster-file players/stats (ovsWorldStart checks
   rsIntl.players, rsWorldOpening uses a.rsSource), so holding names there changes nothing else. */
const RS_OVL_OFF=['기본','없음'];
const RS_OVL_TXT={구단명:['clubs',48],약칭:['nick',10],구장명:['stad',24]};
const RS_OVL_LOGO={주색:'c1',보조색:'c2',바탕색:'c3','로고 상징':'emb','로고 글자':'code'};
const RS_OVL_EDIT=[...Object.keys(RS_OVL_TXT),...Object.keys(RS_OVL_LOGO),'로고'];
const OVL_ID_F=['clubs','nick','stad'];
function ovlIdText(f,v){
  const h=Object.keys(RS_OVL_TXT).find(x=>RS_OVL_TXT[x][0]===f)||'구단명', label=h, len=RS_OVL_TXT[h][1];
  if(!rsWorldText(v,len)||f==='nick'&&/\s/.test(v))return label+'은(는) '+len+'자 이내의 글자·숫자로 적어 주세요'+(f==='nick'?'(띄어쓰기 없이).':'.');
  if(typeof cosmBadWord==='function'&&cosmBadWord(v))return label+'에 쓸 수 없는 말이 들어 있습니다.';
  return '';
}
/* Clashes inside one league (same rule for the editor and the sheet): a club name may not equal another club's name, custom or
   built-in (ovlIdx still resolves old built-in names); an explicit short name may not equal another club's shown short name.
   names/nicks: custom values by slot (holes = built-in). Returns [{i,j,f}] with i the later slot. */
function ovlIdClash(lg,names,nicks){
  const out=[], index=new Map(), C=OVL_C[lg]||[];
  C.forEach(([city,n],i)=>index.set(exlNameKey(city+' '+n),i));
  (names||[]).forEach((name,i)=>{
    if(!name)return;
    const key=exlNameKey(name);
    if(index.has(key)&&index.get(key)!==i)out.push({i,j:index.get(key),f:'clubs'});
    index.set(key,i);
  });
  const eff=C.map(([,n],i)=>exlNameKey(nicks?.[i]||(names?.[i]?String(names[i]).trim().split(/\s+/).pop():n)));
  C.forEach((x,i)=>{ if(!nicks?.[i])return; const j=eff.findIndex((k,j)=>j!==i&&k===eff[i]); if(j>=0)out.push({i,j,f:'nick'}); });
  return out;
}
function ovlIdPrune(z){
  for(const f of OVL_ID_F){
    if(!z[f])continue;
    for(const lg of Object.keys(z[f]))if(!Array.isArray(z[f][lg])||!z[f][lg].some(Boolean))delete z[f][lg];
    if(f!=='clubs'&&!Object.keys(z[f]).length)delete z[f];
  }
  return z;
}
const ovlIdEmpty=z=>!z||!(z.players||[]).length&&!(z.stats||[]).length&&OVL_ID_F.every(f=>!z[f]||!Object.keys(z[f]).length)&&Object.keys(z).every(k=>['clubs','players','stats',...OVL_ID_F].includes(k));
/* active overseas players at that club (read before a rename: ovlIdx resolves the current name) */
function ovlIdHits(lg,i){
  return (G.abroad||[]).filter(a=>!a.back&&a.end==null&&ovlKey(a.lg)===lg&&(a.ci??ovlIdx(lg,a.club))===i);
}
const rsOvlImgName=(k,L)=>{ const ext=/^data:image\/(png|webp|jpeg|gif)/.exec(L?.img||'')?.[1]; return ext?'ovl-'+String(k).replace(':','-')+'.'+(ext==='jpeg'?'jpg':ext):''; };
function rsWorldTargets(lg,base){
  return G?.rsIntl?.clubs?.[lg]?base.map((n,i)=>ovlNm(lg,i)):base;
}
function rsWorldGuide(){
  return [
    ['해외구단','구단명','같은 번호의 MLB와 AAA가 모구단과 산하 구단입니다. 리그와 구단 번호는 그대로 두고 바꿀 칸만 적습니다. 빈칸은 지금 값을 유지하고, 기본이라고 적으면 원래 값으로 돌아갑니다. 구단명은 48자 이내이고 같은 리그의 다른 구단 이름(원래 이름 포함)과 겹칠 수 없습니다.'],
    ['해외구단','약칭','띄어쓰기 없이 10자 이내(예: 팔콘스). 일정·드래프트처럼 좁은 자리에 씁니다. 빈칸이면 구단명의 마지막 낱말입니다.'],
    ['해외구단','구장명','24자 이내. 해외 구단 화면의 연고·리그 칸에 나옵니다.'],
    ['해외구단','주색·보조색·바탕색','#RRGGBB. 해외 구단 로고 색입니다. 로고 칸을 하나라도 적으면 기본 배지 대신 고른 로고를 씁니다.'],
    ['해외구단','로고 상징',LOGO_EMB.join('·')+' 중 하나.'],
    ['해외구단','로고 글자','한글·영문 대문자·숫자 3자까지. 빈칸이면 약칭 앞 두 글자입니다.'],
    ['해외구단','로고','로고 그림 파일 이름(예: 매.png). 엑셀과 그림을 zip 하나로 묶어 올립니다. 없음이면 그림을 지웁니다.'],
    ['해외선수','등록','이름·생년월일·리그·구단 번호·포지션·투타·현재 능력이 필요합니다. 국내 선수와 중복 등록하지 마세요.'],
    ['해외선수','국내 복귀','포스팅은 원소속 보류권을 유지합니다. 해외 FA는 원소속 구단이 먼저 협상하고 결렬되면 자유계약 선수가 됩니다. 직행 선수는 귀국 후 드래프트 절차를 따릅니다.'],
    ['해외선수','진출 구분',RS_INTL_WAYS.join(', ')+'. 포스팅·해외 FA·KBO 퇴단은 이전 구단을 함께 적습니다. 계약 종료는 마지막 시즌, 연봉은 만 달러입니다.'],
    ['해외선수','시작 등급','미국은 리그에 MLB, 시작 등급에 MLB·AAA·AA·A+·A·루키·DSL·FCL·ACL 중 하나를 적습니다. AA 이하는 시작 시 소속을 표시하며 별도 경기는 없습니다.'],
    ['해외기록','기록','이름과 생년월일이 같은 해외선수 또는 국내 복귀 선수의 시작 시즌 이전 기록입니다. 구단·등급·시즌별 한 줄씩 적습니다. 국내 기록은 1군과 소속 구단명, 해외 기록은 등급과 구단 번호를 씁니다. 투수는 1이닝을 아웃 수 3으로 적습니다.']
  ];
}
function rsWorldBook(g,empty=false){
  const z=g?.rsIntl;
  if(!g&&!empty)return {};
  const book=Object.fromEntries(Object.entries(RS_INTL_KEYS).map(([key,h])=>[key,[h.slice()]]));
  for(const lg of OVL_LGS)OVL_C[lg].forEach(([city,nick,d],i)=>{
    const m=OVL_C.MLB[i], L=g?.ovLogo?.[lg+':'+i]||{};
    book.해외구단.push([lg,i+1,z?.clubs?.[lg]?.[i]||'',city+' '+nick,OVL_D[lg][d],
      lg==='AAA'?(z?.clubs?.MLB?.[i]||m[0]+' '+m[1]):'',z?.nick?.[lg]?.[i]||'',z?.stad?.[lg]?.[i]||'',
      L.c1||'',L.c2||'',L.c3||'',L.emb||'',L.code||'',rsOvlImgName(lg+':'+i,L)]);
  });
  if(!z)return book;
  const row=(k,o)=>book[k].push(RS_INTL_KEYS[k].map(h=>o[h]??''));
  const ids=new Map((g.abroad||[]).map(a=>[a.id,a]));
  const people=new Map();
  for(const p of z.players||[]){
    const a=ids.get(p.id);
    if(!a||a.back||a.end!=null)continue;
    let player=a.fr;
    if(a.pj)try{ player=JSON.parse(a.pj); }catch(_){}
    const o={...p,이름:a.name,사진:exlImageName('p:'+p.id,g),리그:a.lg,'구단 번호':a.ci+1};
    if(a.from!=null)o['이전 구단']=tfull(a.from);
    if(RS_INTL_WAYS.includes(a.how))o['진출 구분']=a.how;
    if(!rsWorldOpening(a,g)){
      o['시작 등급']=a.lg; o['산하 구단']='';
      o['계약 종료']=Math.max(g.year,(a.y1||g.year)+(a.yrs||1)-1);
      o['연봉(만 달러)']=a.amt;
    }
    if(player?.r){
      for(const [k,label] of Object.entries(EDR_RL))if(player.r[k]!=null)o[label]=edrR1(player.r[k]);
      if(player.pers)for(const [k,[label]] of Object.entries(EDR_PERS))o[label]=player.rsMind?.[k]===player.pers[k]?'':player.pers[k];
      o['현재 능력']=edrR1(ovr(player));
      o.잠재력=Math.max(o['현재 능력'],edrR1(player.pot||+p.잠재력||o['현재 능력']));
    }
    row('해외선수',o);
    people.set(p.id,o);
  }
  for(const h of z.stats||[]){
    const p=people.get(h.id), q=g.players?.[h.id];
    if(!p&&q?.team==null)continue;
    row('해외기록',{...h,이름:p?.이름||q.name,생년월일:p?.생년월일||exlBirth(q)});
  }
  return book;
}
function rsWorldOpening(a,g=G){
  return a?.rsSource&&a.rsSource.y===g.year&&!a.back&&a.end==null&&a.lg===a.rsSource.lg&&a.ci===a.rsSource.ci;
}
function rsWorldClub(a,lg,i){
  const key=rsWorldOpening(a)&&a.rsSource.level==='AAA'?'AAA':ovlKey(a.lg);
  return !a.back&&a.end==null&&key===lg&&a.ci===i;
}
const rsWorldText=(v,len=48)=>!!v&&v.length<=len&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .·()\/-]*$/u.test(v);
const rsWorldNum=(v,lo,hi,fallback=null,decimal=false)=>{
  if(!v)return fallback;
  const x=Number(v);
  return /^\d+(\.\d+)?$/.test(v)&&x>=lo&&x<=hi&&(decimal||Number.isInteger(x))?x:NaN;
};
function rsWorldBirth(cell){
  const b=rsInDate(cell);
  if(!/^\d{4}-\d\d-\d\d$/.test(b))return '';
  const dt=new Date(b+'T00:00:00Z');
  return Number.isFinite(+dt)&&dt.toISOString().slice(0,10)===b?b:'';
}
function rsWorldRows(sheets,key,res){
  const sheet=sheets[key]; if(!Array.isArray(sheet)||sheet.length<2)return [];
  const cap={해외구단:128,해외선수:500,해외기록:10000}[key];
  if(sheet.length>cap+1||!Array.isArray(sheet[0])){res.errors.push(key+' 시트의 제목 행과 행 수를 확인해 주세요. 최대 '+cap+'행입니다.');return [];}
  const h=sheet[0].map(exlText), ix=RS_INTL_KEYS[key].map(k=>[k,h.indexOf(k)]);
  const rows=[];
  for(let i=1;i<sheet.length;i++){
    const r=sheet[i];
    if(!Array.isArray(r))continue;
    const o=Object.fromEntries(ix.map(([k,j])=>[k,j<0?'':exlText(r[j])]));
    if(key==='해외구단'?!RS_OVL_EDIT.some(h=>o[h]):!Object.values(o).some(Boolean))continue;
    rows.push({o,line:key+' '+(i+1)+'행'});
  }
  return rows;
}
function rsWorldClubs(entries,res,z,images){
  const taken=new Set(), F={}, from=new Map(), named=new Set(), logos=new Map(), touched=new Set(), off=v=>RS_OVL_OFF.includes(v);
  for(const f of OVL_ID_F){F[f]={};for(const lg of OVL_LGS)if(z[f]?.[lg])F[f][lg]=z[f][lg].slice();}
  for(const {o,line} of entries){
    const lg=ovlKey(String(o.리그||'').toUpperCase()), no=rsWorldNum(o['구단 번호'],1,OVL_LGS.includes(lg)?OVL_C[lg].length:0);
    if(!OVL_LGS.includes(lg)||!no||o.구단명&&!off(o.구단명)&&!rsWorldText(o.구단명)){
      res.errors.push(line+' · 리그, 구단 번호, 구단명을 확인해 주세요.');continue;
    }
    const k=lg+'#'+no, i=no-1, key=lg+':'+i;
    if(taken.has(k)){res.errors.push(line+' · 같은 리그에 같은 구단 번호가 두 번 있습니다.');continue;}
    taken.add(k);
    let bad='';
    for(const [h,[f]] of Object.entries(RS_OVL_TXT)){
      const v=o[h]; if(!v)continue;
      const to=off(v)?'':v.replace(/\s+/g,' ');
      if(to&&(bad=ovlIdText(f,to)))break;
      from.set(lg+'#'+f+'#'+i,line);
      if((F[f][lg]?.[i]||'')===to)continue;
      (F[f][lg]??=[])[i]=to||null;
      touched.add(k); if(f==='clubs')named.add(lg+'#'+i);
    }
    if(bad){res.errors.push(line+' · '+bad);continue;}
    const P={};
    for(const [h,f] of Object.entries(RS_OVL_LOGO)){
      const v=o[h]; if(!v)continue;
      if(off(v)){P[f]=null;continue;}
      if(['c1','c2','c3'].includes(f)&&!/^#?[0-9a-f]{6}$/i.test(v)){bad=h+' ‘'+v+'’은(는) #RRGGBB 형식(예: #1D3557)으로 적어 주세요.';break;}
      if(f==='emb'&&!LOGO_EMB.includes(v)){bad='로고 상징은 '+LOGO_EMB.join('·')+' 중 하나로 적어 주세요.';break;}
      P[f]=['c1','c2','c3'].includes(f)&&v[0]!=='#'?'#'+v:v;
    }
    if(bad){res.errors.push(line+' · '+bad);continue;}
    const cur=logos.has(key)?logos.get(key):g0Logo(key), pic=o.로고;
    if(pic){
      if(EXL_IMAGE_OFF.includes(pic))P.img=null;
      else{
        const src=exlImageGet(pic,images);
        if(src){ if(src!==cur?.img){P.img=src;P.imgSmall=images?.[exlImageRef(pic)+':small']??null;} }
        else if(pic!==rsOvlImgName(key,cur)){res.errors.push(line+' · 로고 그림 ‘'+pic+'’을 찾을 수 없습니다. 엑셀과 그림 파일을 zip 하나로 묶어 올려 주세요.');continue;}
      }
    }
    if(!Object.keys(P).length)continue;
    const L=logoMerge(cur,P,{sch:1});
    if(typeof L==='string'){res.errors.push(line+' · '+(L.startsWith('글자')?'로고 '+L:L));continue;}
    if(JSON.stringify(L)===JSON.stringify(cur||null))continue;
    logos.set(key,L); touched.add(k);
  }
  for(const lg of OVL_LGS)for(const {i,f} of ovlIdClash(lg,F.clubs[lg],F.nick[lg])){
    const at=from.get(lg+'#'+f+'#'+i);
    res.errors.push((at||'해외구단')+' · '+lg+' '+(i+1)+'번의 '+(f==='nick'?'약칭':'구단명')+'이 다른 구단과 겹칩니다.');
  }
  if(!res.errors.length&&touched.size){
    for(const a of G.abroad||[]){
      if(a.back||a.end!=null)continue;
      const lg=ovlKey(a.lg);
      if(!OVL_LGS.includes(lg))continue;
      const i=a.ci??ovlIdx(lg,a.club), C=OVL_C[lg][i];
      if(C&&(F.clubs[lg]?.[i]||named.has(lg+'#'+i))){a.ci=i;a.club=F.clubs[lg]?.[i]||C[0]+' '+C[1];}
    }
    for(const f of OVL_ID_F)z[f]=F[f];
    ovlIdPrune(z);
    if(logos.size){
      const S=G.ovLogo&&typeof G.ovLogo==='object'?G.ovLogo:{};
      for(const [key,L] of logos){ if(L)S[key]=L; else delete S[key]; }
      if(Object.keys(S).length)G.ovLogo=S; else delete G.ovLogo;
    }
    res.aliasN=(res.aliasN||0)+touched.size;
  }
}
/* a logo-only change or a full revert leaves no empty G.rsIntl behind */
function rsIntlKeep(z){ if(!ovlIdEmpty(z))G.rsIntl=z; else if(G.rsIntl===z||ovlIdEmpty(G.rsIntl))delete G.rsIntl; }
const g0Logo=k=>{ const S=G?.ovLogo; return S&&typeof S==='object'&&Object.hasOwn(S,k)?S[k]:null; };

function rsWorldPerson(o,names){
  const name=o.이름,birth=rsWorldBirth(o.생년월일),age=G.year-Number(birth.slice(0,4));
  if(cosmNameErr(name)||!rsWorldText(name,12)||!birth||age<15||age>55)return {err:'선수 이름과 생년월일을 확인해 주세요. 시작 시즌 기준 15~55세만 가능합니다.'};
  const lg=o.리그.toUpperCase(), no=rsWorldNum(o['구단 번호'],1,OVL_LGS.includes(lg)?OVL_C[lg].length:0);
  const level=(o['시작 등급']||lg).toUpperCase().replace('트리플A','AAA'), affiliate=o['산하 구단'];
  if(!Object.hasOwn(RS_INTL_LEVELS,lg)||!no||!RS_INTL_LEVELS[lg].includes(level))return {err:'리그·구단 번호·시작 등급이 맞지 않습니다. AAA도 리그는 MLB입니다.'};
  if(affiliate&&!rsWorldText(affiliate))return {err:'산하 구단명을 확인해 주세요.'};
  const pos=rsInPos(o.포지션),isP=pos==='SP'||pos==='RP',hand=rsInHand(o);
  if((!isP&&!EDR_POS.includes(pos))||!/^[우좌]투[우좌양]타$/.test(hand))return {err:'포지션과 투타를 확인해 주세요. 투수는 SP 또는 RP, 투타는 우투좌타처럼 적습니다.'};
  const prev=o['이전 구단'],from=prev?names.get(prev):null;
  if(prev&&!o['진출 구분'])return {err:'이전 구단이 있습니다. 국내 복귀 권리를 정할 진출 구분(포스팅, 해외 FA, KBO 퇴단)을 선택해 주세요.'};
  const how=/^(해외\s*)?FA$/i.test(o['진출 구분'])?'해외 FA':o['진출 구분']||'고교 직행';
  const foreign=how==='KBO 퇴단'||how==='해외 선수';
  if(!RS_INTL_WAYS.includes(how)||(prev&&from==null)||(['포스팅','해외 FA','KBO 퇴단'].includes(how)!==(from!=null)))return {err:'진출 구분과 국내 이전 구단을 함께 확인해 주세요.'};
  const y1=rsWorldNum(o['진출 시즌'],G.year-age+15,G.year,G.year), end=rsWorldNum(o['계약 종료'],G.year,G.year+20,G.year);
  const amt=rsWorldNum(o['연봉(만 달러)'],0,15000,0,true),svc=rsWorldNum(o['국내 1군 시즌'],0,Math.min(32,age-14),0);
  if(![y1,end,amt,svc].every(Number.isFinite)||svc>y1-(G.year-age)-14)return {err:'진출 시즌, 계약 종료, 연봉, 국내 1군 시즌을 확인해 주세요.'};
  const base=rsWorldNum(o['현재 능력'],20,80,null,true),pot=rsWorldNum(o.잠재력,20,80,base,true);
  if(!Number.isFinite(base)||!Number.isFinite(pot)||pot<base)return {err:'현재 능력은 20~80, 잠재력은 현재 능력 이상 80 이하입니다.'};
  const ratings={};
  for(const [k,h] of Object.entries(EDR_RL)){
    if(!o[h])continue;
    const n=rsWorldNum(o[h],20,80,null,true);
    if(!Number.isFinite(n)||!(isP?RS_AUTO_P:RS_AUTO_B).includes(k))return {err:h+' 값이나 포지션을 확인해 주세요. 능력은 20~80입니다.'};
    ratings[k]=edrR1(n);
  }
  if(o['출신 학교']&&!rsWorldText(o['출신 학교'],20)||o.국적&&!rsWorldText(o.국적,20))return {err:'출신 학교 또는 국적을 확인해 주세요.'};
  if(o.병역&&(foreign||!['군필','면제','미필'].includes(o.병역)))return {err:'국내 선수만 병역에 군필·면제·미필을 적습니다.'};
  const ht=rsWorldNum(o.신장,140,230),wt=rsWorldNum(o.체중,45,180);
  if(Number.isNaN(ht)||Number.isNaN(wt))return {err:'신장은 cm, 체중은 kg으로 적어 주세요.'};
  if(o.사진&&(o.사진.length>160||cosmNameClean(o.사진)!==o.사진||o.사진.includes('..')))return {err:'사진은 파일 이름만 적어 주세요.'};
  const pers={};
  for(const [k,[label,,lo,hi]] of Object.entries(EDR_PERS))if(o[label]){
    const v=rsWorldNum(o[label],lo,hi);
    if(!Number.isFinite(v))return {err:label+' 항목은 '+lo+'~'+hi+' 사이의 정수입니다.'};
    pers[k]=v;
  }
  const info=rsReadCareer(Object.fromEntries(RS_CAREER_COLS.slice(0,5).map(([k,h])=>[k,o[h]])),{age,foreign},G.year);
  if(info.err)return info;
  return {name,birth,age,lg,pers,draft:info.draft,ci:no-1,level,affiliate,pos,isP,hand,from,how,y1,end,amt,svc,base,pot,ratings,foreign,ht,wt};
}
function rsWorldMake(o,p){
  const next=G.nextId;
  try{
    return withRng(rngHash('rs-overseas',p.name,p.birth,p.pos),()=>{
      const foreign=p.foreign?'용병':null,nat=o.국적||(foreign?'미국':null);
      const q=ovsDetach(newPlayer({name:p.name,age:p.age,base:p.base,pot:p.pot,isP:p.isP,pos:p.pos,team:p.from,svc:p.svc,foreign,nat}));
      rsImportMind(q,p.pers);
      Object.assign(q.pers,p.pers);
      if(p.draft)q.rsDraft=p.draft;
      q.bd=Number(p.birth.slice(5).replace('-',''));
      q.th=p.hand[0]; q.bt=p.hand[2];
      if(p.ht)q.ht=p.ht;
      if(p.wt)q.wtE=p.wt;
      if(p.isP)q.role=p.pos;
      if(o['출신 학교'])q.school=o['출신 학교'];
      if(p.how==='대졸 직행')q.college=true;
      if(o.병역)rsMilSet(q,o.병역);
      setOvr(q,p.base);
      Object.assign(q.r,p.ratings);
      q.pot=Math.max(ovr(q),p.pot);
      q.ovsY=p.y1-1;
      if(p.from!=null)q.joinY=p.y1-p.svc;
      const a={id:q.id,name:q.name,isP:p.isP,pos:posLabel(q),foreign,from:p.from,lg:p.lg,club:ovlNm(p.lg,p.ci),ci:p.ci,
        how:p.how,yrs:p.end-p.y1+1,amt:p.amt,y:p.y1-1,y1:p.y1,age:p.age,lines:[],fee:0,back:false,d:dnum(p.y1-1,12,10),
        rsSource:{y:G.year,lg:p.lg,ci:p.ci,level:p.level,affiliate:p.affiliate,birth:p.birth}};
      if(foreign){
        a.fr={...ovsSlim(q,p.from),bd:q.bd,pot:q.pot,pers:q.pers,rsMind:q.rsMind,rsDraft:q.rsDraft};
        if(p.from==null)a.cand=1;
        a.nat=nat;
      }else a.pj=ovsPj(q);
      (G.abroad??=[]).push(a);
      return {p:q,a};
    });
  }finally{G.nextId=next;}
}
function rsWorldStat(o,ref,names){
  const y=rsWorldNum(o.시즌,1870,G.year-1), s=o.등급.toUpperCase().replace('트리플A','AAA');
  const info=RS_INTL_INFO.includes(s);
  const domestic=s==='1군', lg=ovlKey(s), minor=RS_INTL_LEVELS.MLB.includes(s)&&!['AAA','MLB'].includes(s);
  const isP=o.역할?o.역할==='투수':ref.p.isP;
  if(!y||o.역할&&!['타자','투수'].includes(o.역할)||!domestic&&!minor&&!info&&!OVL_LGS.includes(lg))return {err:'시작 시즌보다 앞선 연도와 지원하는 등급·역할을 적어 주세요.'};
  if((info||o.소속)&&!rsWorldText(o.소속))return {err:'소속 구단명을 확인해 주세요.'};
  const team=domestic?names.get(o.소속):null;
  if(domestic&&(!ref.a||team==null))return {err:'국내 1군 기록은 해외선수의 국내 소속을 적습니다. 국내 선수 기록은 기록 시트에 적어 주세요.'};
  const c=domestic||info?null:rsWorldNum(o['구단 번호'],1,OVL_C[minor?'MLB':lg].length);
  if(!domestic&&!info&&!c)return {err:'해당 리그의 구단 번호를 확인해 주세요.'};
  const L={...(isP?ZP:ZB),y,lvl:s==='AAA'?'트리플A':s,src:'import'};
  if(domestic)L.t=team;
  else if(!info)L.c=c-1;
  for(const [h,k] of Object.entries(RS_INTL_H)){
    if(!o[h])continue;
    const n=rsWorldNum(o[h],0,k==='g'?300:2500);
    if(!Number.isFinite(n)||!(k in L)&&n)return {err:h+' 항목과 타자·투수 구분을 확인해 주세요.'};
    if(k in L)L[k]=n;
  }
  if(!L.g||isP&&(L.gs>L.g||L.hr>L.h)||!isP&&(L.ab>L.pa||L.h>L.ab||L.d+L.tr+L.hr>L.h))return {err:'경기 수와 타격·투구 기록의 합계를 확인해 주세요.'};
  if(isP&&!L.gs)L.rp=1;
  return {L,domestic,minor:minor||info,isP};
}
function rsWorldApply(sheets,names,res,images,live=false){
  const [clubs,players,stats]=Object.keys(RS_INTL_KEYS).map(k=>rsWorldRows(sheets,k,res));
  if(!clubs.length&&!players.length&&!stats.length)return;
  const z=G.rsIntl||{clubs:{},players:[],stats:[]};
  rsWorldClubs(clubs,res,z,images);
  if(res.errors.length)return;
  if(res.aliasN)rsIntlKeep(z);
  const byId=new Map(), byName=new Set(), ignored=new Set(), key=(n,d)=>exlNameKey(n)+'|'+d;
  const fail=(line,msg)=>res.errors.push(line+' · '+msg);
  const skip=(line,msg)=>res.skip?.push(line+' · '+msg);
  for(const p of Object.values(G.players)){
    const k=key(p.name,exlBirth(p));
    byId.set(k,byId.has(k)?null:{p});byName.add(k);
  }
  const existing=new Set();
  for(const a of G.abroad||[]){
    let date=a.rsSource?.birth;
    if(!date&&a.pj)try{date=exlBirth(JSON.parse(a.pj));}catch(_){}
    if(date)existing.add(key(a.name,date));
    else if(a.fr?.bd)existing.add(key(a.name,exlBirth(a.fr)));
    else existing.add(key(a.name,''));
  }
  const seen=new Set(),created=[];
  for(const {o,line} of players){
    const p=rsWorldPerson(o,names);
    if(p.err){fail(line,p.err);continue;}
    const k=key(p.name,p.birth);
    if(seen.has(k)){fail(line,p.name+' 선수가 두 번 있습니다.');continue;}
    seen.add(k);
    if(byName.has(k)||existing.has(k)||existing.has(key(p.name,''))){
      if(live){ignored.add(k);skip(line,p.name+' · 이미 있는 선수와 경력을 유지합니다.');continue;}
      fail(line,p.name+' 선수가 국내 또는 해외 명단에 이미 있습니다.');continue;
    }
    const ref=rsWorldMake(o,p);
    if(o.사진&&!EXL_IMAGE_OFF.includes(o.사진)){
      const err=exlImagePut('p:'+ref.p.id,o.사진,images);
      if(err)fail(line,err);
    }
    byId.set(k,ref);created.push(ref);
    z.players.push({...o,생년월일:p.birth,'진출 구분':p.how,id:ref.p.id});
    res.abroadN=(res.abroadN||0)+1;
  }
  const statKey=(id,y,level,role,o)=>JSON.stringify([id,y,level,role,o['구단 번호']?Number(o['구단 번호']):o.소속]);
  const prior=new Set(z.stats.map(r=>statKey(r.id,r.시즌,r.등급,r.역할,r)));
  for(const {o,line} of stats){
    const k=key(o.이름,rsWorldBirth(o.생년월일));
    if(ignored.has(k))continue;
    const ref=byId.get(k);
    if(!ref){
      if(live){skip(line,'이름과 생년월일이 같은 한 명을 찾지 못했습니다.');continue;}
      fail(line,'선수 또는 해외선수의 이름과 생년월일을 확인해 주세요.');continue;
    }
    const {L,domestic,minor,isP,err}=rsWorldStat(o,ref,names);
    if(err){fail(line,err);continue;}
    const role=isP?'투수':'타자',item=statKey(ref.p.id,L.y,L.lvl,role,o);
    if(prior.has(item)){
      if(live)continue;
      fail(line,'같은 선수·시즌·구단·등급·역할의 기록이 두 번 있습니다.');continue;
    }
    prior.add(item);
    z.stats.push({...o,id:ref.p.id,시즌:L.y,등급:L.lvl,역할:role});
    res.abroadStats=(res.abroadStats||0)+1;
    if(isP!==ref.p.isP||minor||!ref.a)continue;
    if(domestic){ref.p.hist.push(L);continue;}
    ref.a.lines.push(L);
  }
  for(const {a,p} of created){
    p.hist.sort((x,y)=>x.y-y.y);
    if(!a.foreign)a.pj=ovsPj(p);
    const lines=[], counts=new Map();
    for(const L of a.lines)counts.set(L.y,(counts.get(L.y)||0)+1);
    for(const L of a.lines.sort((x,y)=>x.y-y.y)){
      const last=lines.at(-1);
      if(counts.get(L.y)===2&&last?.y===L.y&&!last.x&&['MLB','트리플A'].includes(last.lvl)&&['MLB','트리플A'].includes(L.lvl)){
        if(L.lvl==='MLB'){delete last.y;L.x=last;lines[lines.length-1]=L;}
        else{delete L.y;last.x=L;}
      }else lines.push(L);
    }
    a.lines=lines;
  }
  if(res.aliasN||res.abroadN||res.abroadStats)rsIntlKeep(z);
}
