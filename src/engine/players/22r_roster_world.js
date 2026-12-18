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
  해외구단:['리그','구단 번호','구단명','기본 이름','지구','MLB 모구단','약칭','별칭','구장명','주색','보조색','바탕색','로고','로고 상징','로고 글자','워드마크','심볼'],
  해외선수:['이름','생년월일','리그','구단 번호','시작 등급','산하 구단','포지션','투타','이전 구단','진출 구분','진출 시즌','계약 종료','연봉(만 달러)','국내 1군 시즌','출신 학교','신장','체중','병역','현재 능력','잠재력','국적','사진','지명 연도','지명 구단','지명 방식','지명 라운드','전체 순번',...Object.values(EDR_RL),...Object.values(EDR_PERS).map(([label])=>label)],
  해외기록:['이름','생년월일','시즌','등급','구단 번호','소속','경기','타석','타수','안타','2루타','3루타','홈런','타점','득점','도루','도루실패','볼넷','사구','삼진','희생플라이','아웃 수','선발','자책','승','패','세이브','홀드','상대 타자','역할']
};
const RS_INTL_H={경기:'g',타석:'pa',타수:'ab',안타:'h','2루타':'d','3루타':'tr',홈런:'hr',타점:'rbi',득점:'r',도루:'sb',도루실패:'cs',볼넷:'bb',사구:'hbp',삼진:'so',희생플라이:'sf','아웃 수':'outs',선발:'gs',자책:'er',승:'w',패:'l',세이브:'sv',홀드:'hld','상대 타자':'bf'};
const RS_INTL_LEVELS={MLB:['MLB','AAA','AA','A+','A','루키','DSL','FCL','ACL'],NPB:['NPB','NPB 2군'],CPBL:['CPBL'],LMB:['LMB']};
const RS_INTL_INFO=['호주','일본 독립','미국 독립','국제대회','기타'];
const RS_INTL_WAYS=['포스팅','해외 FA','고교 직행','대졸 직행','KBO 퇴단','해외 선수'];
/* cafe 12-18: nationality decides foreign status. A Korean national abroad (KBO 퇴단, posting, direct) is a domestic
   player abroad: domestic return path, no foreign slot, military service applies. Non-Korean KBO 퇴단/해외 선수 stay 용병. */
const OVS_KR_NAT=['한국','대한민국','korea','south korea','republic of korea','kor','kr'];
function ovsKrNat(n){ return OVS_KR_NAT.includes(String(n??'').trim().toLowerCase()); }
function rsIntlForeign(how,nat){ return (how==='KBO 퇴단'||how==='해외 선수')&&!ovsKrNat(nat); }
const RS_INTL_MIL=['군필','미필','면제'];
function rsWorldTargets(lg,base){
  return G?.rsIntl?.clubs?.[lg]||Object.keys(G?.rsIntl?.ext||{}).some(k=>k.startsWith(lg+':'))?base.map((n,i)=>ovlNm(lg,i)):base; /* 별칭-only renames too (cafe 12-17) */
}
function rsWorldGuide(){
  return [
    ['해외구단','구단명','같은 번호의 MLB와 AAA가 모구단과 산하 구단입니다. 번호를 그대로 두고 구단명만 입력하세요. 빈칸은 기본 이름입니다.'],
    ['해외구단','약칭·별칭·구장명','약칭은 띄어쓰기 없이 6자, 별칭은 10자, 구장명은 16자 이내입니다. 구단명이 비어 있으면 도시와 별칭을 함께 씁니다. 빈칸은 지금 값 그대로입니다.'],
    ['해외구단','주색·보조색·바탕색','로고 색입니다. #RRGGBB로 적습니다. 빈칸은 지금 값 그대로이고, 색을 하나라도 넣으면 기본 배지 대신 방패 로고로 그립니다.'],
    ['해외구단','로고','로고 그림 파일 이름(예: ovl-NPB-1.png). 엑셀과 그림 파일을 zip 하나로 묶어 올리면 그 로고를 씁니다. 없음이면 기본 배지로 되돌립니다. 로고 상징('+LOGO_EMB.join('·')+')과 로고 글자(한글·영문·숫자 3자)도 적을 수 있습니다.'],
    ['해외구단','워드마크·심볼','선택입니다. 구단 글자 로고와 모자용 작은 상징의 파일 이름을 적습니다(zip이면 로고/구단명_워드마크.png, 로고/구단명_심볼.png). 심볼은 해외 선수 사진의 모자에 쓰고, 워드마크는 저장해 두었다가 함께 내보냅니다. 없음이면 지웁니다.'],
    ['해외선수','등록','이름·생년월일·리그·구단 번호·포지션·투타·현재 능력이 필요합니다. 국내 선수와 중복 등록하지 마세요.'],
    ['해외선수','국내 복귀','포스팅은 원소속 보류권을 유지합니다. 해외 FA와 한국 국적 퇴단 선수는 원소속 구단이 먼저 협상하고 결렬되면 자유계약 선수가 됩니다. 직행 선수와 한국 국적 해외 선수는 귀국 후 드래프트 절차를 따릅니다.'],
    ['해외선수','국적','한국(대한민국)이면 진출 구분과 관계없이 국내 선수로 분류해 외국인 보유 한도를 쓰지 않습니다. 진출 구분이 퇴단 또는 해외 선수인데 국적이 비어 있으면 외국인(미국)으로 등록합니다.'],
    ['해외선수','병역','한국 국적 선수만 '+RS_INTL_MIL.join('·')+' 중 하나를 적습니다. 빈칸이면 게임이 나이에 맞게 정합니다. 외국인 선수의 병역이나 그 밖의 값은 알림을 띄우고 빈칸으로 처리하며, 선수와 기록은 그대로 등록합니다.'],
    ['해외선수','진출 구분',RS_INTL_WAYS.join(', ')+'. 포스팅·해외 FA·KBO 퇴단은 이전 구단을 함께 적습니다. 계약 종료는 마지막 시즌, 연봉은 만 달러입니다.'],
    ['해외선수','시작 등급','미국은 리그에 MLB, 시작 등급에 MLB·AAA·AA·A+·A·루키·DSL·FCL·ACL 중 하나를 적습니다. AA 이하는 시작 시 소속을 표시하며 별도 경기는 없습니다.'],
    ['해외기록','기록','이름과 생년월일이 같은 해외선수 또는 국내 복귀 선수의 시작 시즌 이전 기록입니다. 구단·등급·시즌별 한 줄씩 적습니다. 국내 기록은 1군과 소속 구단명, 해외 기록은 등급과 구단 번호를 씁니다. 투수는 1이닝을 아웃 수 3으로 적습니다.']
  ];
}
function rsWorldBook(g,empty=false){
  const z=g?.rsIntl, logos=g?.ovLogo&&typeof g.ovLogo==='object'?g.ovLogo:null;
  if(!z&&!empty&&!(logos&&Object.keys(logos).length)&&!Object.keys(g?.ovLogoPart||{}).length)return {};
  const book=Object.fromEntries(Object.entries(RS_INTL_KEYS).map(([key,h])=>[key,[h.slice()]]));
  for(const lg of OVL_LGS)OVL_C[lg].forEach(([city,nick,d],i)=>{
    const e=ovlExtOf(g,lg,i)||{}, L=logos?.[lg+':'+i]||{};
    book.해외구단.push([lg,i+1,z?.clubs?.[lg]?.[i]||'',city+' '+nick,OVL_D[lg][d],
      lg==='AAA'?ovlNmOf(g,'MLB',i):'',e.abbr||'',e.nick||'',e.stad||'',L.c1||'',L.c2||'',L.c3||'',g?exlImageName('ovl:'+lg+':'+i,g):'',L.emb||'',L.code||'',...LOGO_PARTS.map(([part])=>g?exlImageName(ovlPartKey(part,lg+':'+i),g):'')]);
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
    if(key==='해외구단'?!RS_INTL_KEYS.해외구단.some(k=>!['리그','구단 번호','기본 이름','지구','MLB 모구단'].includes(k)&&o[k]):!Object.values(o).some(Boolean))continue;
    rows.push({o,line:key+' '+(i+1)+'행'});
  }
  return rows;
}
/* cafe 12-17 (김응삼): overseas club identity, shared by the 해외구단 sheet and the in-game editor (display only, no RNG).
   Names: G.rsIntl.clubs[lg][i] (구단명) and G.rsIntl.ext['lg:i']={nick,abbr,stad}; logo and colours: G.ovLogo['lg:i'] (logoMerge). */
const RS_OVC_TXT=[['nick','별칭'],['abbr','약칭'],['stad','구장명']];
const RS_OVC_LOGO=[['c1','주색'],['c2','보조색'],['c3','바탕색'],['emb','로고 상징'],['code','로고 글자']];
function ovcErr(k,v){ v=String(v??'');
  if(k==='disp')return rsWorldText(v)?'':'구단명은 48자 이내의 글자·숫자로 적어 주세요.';
  if(k==='nick')return rsWorldText(v,10)?'':'별칭은 10자 이내의 글자·숫자로 적어 주세요.';
  if(k==='abbr')return rsWorldText(v,6)&&!/\s/.test(v)?'':'약칭은 띄어쓰기 없이 6자 이내로 적어 주세요.';
  if(k==='stad')return rsWorldText(v,16)?'':'구장명은 16자 이내의 글자·숫자로 적어 주세요.';
  return '알 수 없는 칸입니다.'; }
function ovcStage(z){ const clubs={}, ext={};
  for(const lg of OVL_LGS)if(Array.isArray(z?.clubs?.[lg]))clubs[lg]=z.clubs[lg].slice();
  for(const [k,v] of Object.entries(z?.ext||{}))if(v&&typeof v==='object')ext[k]={...v};
  return {clubs,ext}; }
/* patch {disp,nick,abbr,stad}: undefined keeps a field, '' returns it to the built-in value. Returns the number of fields changed. */
function ovcPut(st,lg,i,patch){ let n=0; const key=lg+':'+i;
  if(patch.disp!==undefined){ const v=String(patch.disp||''); if((st.clubs[lg]?.[i]||'')!==v){ (st.clubs[lg]??=[])[i]=v; n++; } }
  for(const [f] of RS_OVC_TXT)if(patch[f]!==undefined){ const v=String(patch[f]||''), e=st.ext[key]||{};
    if((e[f]||'')===v)continue; n++;
    if(v)st.ext[key]={...e,[f]:v}; else{ const c={...e}; delete c[f]; if(Object.keys(c).length)st.ext[key]=c; else delete st.ext[key]; } }
  return n; }
/* one league as it would read: the same name or short name twice is refused (spacing and case ignored); swaps are fine */
function ovcDupErr(st,lg){ const g={rsIntl:st}, out=[], names=new Map(), shorts=new Map();
  OVL_C[lg].forEach((c,i)=>{ const k=exlNameKey(ovlNmOf(g,lg,i));
    if(names.has(k))out.push('해외구단 · '+lg+' '+(i+1)+'번의 구단명이 다른 구단과 겹칩니다.'); else names.set(k,i);
    const e=st.ext[lg+':'+i], n=st.clubs[lg]?.[i], sh=exlNameKey(e?.abbr||(n?String(n).trim().split(/\s+/).pop():e?.nick||c[1]));
    (shorts.get(sh)||shorts.set(sh,[]).get(sh)).push(i); });
  for(const ids of shorts.values())if(ids.length>1)for(const i of ids)if(st.ext[lg+':'+i]?.abbr)out.push('해외구단 · '+lg+' '+(i+1)+'번의 약칭이 다른 구단과 겹칩니다.');
  return out; }
/* write a checked stage: abroad players of a changed club carry its new name */
function ovcCommit(st,z,changed){
  const idx=[];
  for(const a of G.abroad||[]){ if(a.back||a.end!=null)continue; const lg=ovlKey(a.lg); if(!OVL_LGS.includes(lg))continue;
    const i=a.ci??ovlIdx(lg,a.club); if(changed.has(lg+':'+i))idx.push([a,lg,i]); }
  z.clubs=st.clubs; if(Object.keys(st.ext).length)z.ext=st.ext; else delete z.ext;
  for(const [a,lg,i] of idx){ a.ci=i; a.club=ovlNmOf({rsIntl:z},lg,i); } }
const ovcColor=v=>/^#?[0-9a-f]{6}$/i.test(v)?('#'+v.replace('#','')).toLowerCase():v;
function rsWorldClubs(entries,res,z,images,live=false){
  const taken=new Set(), st=ovcStage(z), changed=new Set(), list=[];
  /* cafe 12-18 (다다고): a live import never blocks a name change on a picture the file lacks; it keeps the current picture */
  const miss=(line,h,v)=>{ if(!live)return line+' · '+h+' · 그림 파일 ‘'+v+'’을 찾을 수 없습니다. 엑셀과 그림 파일을 zip 하나로 묶어 올려 주세요.'; (res.skip||res.notes||(res.notes=[])).push(line+' · '+h+' · 그림 파일 ‘'+v+'’이 없어 지금 그림을 유지합니다.'); return ''; };
  const logo={...(G.ovLogo&&typeof G.ovLogo==='object'?G.ovLogo:{})}; let logoN=0;
  const parts=[]; // 워드마크·심볼 (owner QC 12-18): blank or a missing column keeps the current picture
  for(const {o,line} of entries){
    const lg=ovlKey(String(o.리그||'').toUpperCase()), no=rsWorldNum(o['구단 번호'],1,OVL_LGS.includes(lg)?OVL_C[lg].length:0);
    if(!OVL_LGS.includes(lg)||!no||o.구단명&&ovcErr('disp',o.구단명)){
      res.errors.push(line+' · 리그, 구단 번호, 구단명을 확인해 주세요.');continue;
    }
    const k=lg+'#'+no;
    if(taken.has(k)){res.errors.push(line+' · 같은 리그에 같은 구단 번호가 두 번 있습니다.');continue;}
    taken.add(k);
    const i=no-1, key=lg+':'+i, patch={};
    if(o.구단명)patch.disp=o.구단명;
    const bad=RS_OVC_TXT.map(([f,h])=>{ if(!o[h])return ''; const e=ovcErr(f,o[h]); if(!e)patch[f]=o[h]; return e&&h+' · '+e; }).find(Boolean);
    if(bad){res.errors.push(line+' · '+bad);continue;}
    const lp={}; for(const [f,h] of RS_OVC_LOGO)if(o[h])lp[f]=f[0]==='c'&&f!=='code'?ovcColor(o[h]):o[h];
    let cur=logo[key]||null;
    if(o.로고){
      if(EXL_IMAGE_OFF.includes(o.로고))cur=null;
      else{
        const src=exlImageGet(o.로고,images);
        if(!src){ const e=miss(line,'로고',o.로고); if(e){res.errors.push(e);continue;} }
        else if(src!==cur?.img){ lp.img=src; const small=images?.[exlImageRef(o.로고)+':small']; if(small)lp.imgSmall=small; }
      }
    }
    const L=Object.keys(lp).length?logoMerge(cur,lp,{sch:1}):cur;
    if(typeof L==='string'){res.errors.push(line+' · '+L);continue;}
    const put=[];
    const partBad=LOGO_PARTS.map(([part,h])=>{ const v=o[h]; if(!v)return '';
      const src=EXL_IMAGE_OFF.includes(v)?'':exlImageGet(v,images);
      if(src==null||src===undefined||src===''&&!EXL_IMAGE_OFF.includes(v)){ const e=miss(line,h,v); return e&&e.slice(line.length+3); }
      const e=ovlPartErr(src||null); if(e)return h+' · '+e;
      if(src!==ovlPartOf(G,key,part))put.push([key,part,src]); return ''; }).find(Boolean);
    if(partBad){res.errors.push(line+' · '+partBad);continue;}
    parts.push(...put);
    const what=[], was=ovlNmOf(G,lg,i);
    if(ovcPut(st,lg,i,patch)){ changed.add(key); res.aliasN=(res.aliasN||0)+1; what.push('이름'); }
    if(JSON.stringify(L)!==JSON.stringify(logo[key]||null)){ if(L)logo[key]=L; else delete logo[key]; logoN++; what.push('로고'); }
    if(put.length)what.push(put.map(([,part])=>LOGO_PARTS.find(x=>x[0]===part)[1]).join('·'));
    if(what.length)list.push([lg,i,was,what]);
  }
  if(changed.size)for(const lg of OVL_LGS)res.errors.push(...ovcDupErr(st,lg));
  if(res.errors.length)return null;
  if(changed.size)ovcCommit(st,z,changed);
  for(const [key,part,src] of parts)ovlPartSet(key,part,src||null);
  /* preview list (cafe 12-18): 'NPB 1 · 도쿄 ○○ → 새 이름 · 이름, 로고' */
  res.ovClubs=list.map(([lg,i,was,what])=>{ const now=ovlNmOf({rsIntl:z},lg,i); return (OVL_LBL[lg]||lg)+' '+(i+1)+' · '+was+(now!==was?' → '+now:'')+' · '+what.join(', '); });
  if(logoN+parts.length)res.ovLogoN=logoN+parts.length;
  if(!logoN)return null;
  return logo;
}

/* 학교 sheet (cafe 12-18 다다고): school display identity only, G.schAlias (학교명) and G.schLogo (logo), keyed by the original name.
   Never touches school players, areas or relations. One row per AREA school; blank cells keep the current value,
   the original name in 학교명 reverts the name, 없음 in 로고 reverts the logo. Same checks as edrSchName / edrSchLogo. */
const RS_SCH_KEYS=['구분','지역','원래 이름','학교명','주색','보조색','바탕색','로고','로고 상징','로고 글자'];
const rsSchFile=n=>'sch-'+String(n).replace(/[^\p{L}\p{N}_-]/gu,'_');
function rsSchoolBook(g,empty=false){
  const A=g?.schAlias&&typeof g.schAlias==='object'?g.schAlias:{}, B=g?.schLogo&&typeof g.schLogo==='object'?g.schLogo:{};
  if(!empty&&!Object.keys(A).length&&!Object.keys(B).length)return {};
  const rows=[RS_SCH_KEYS.slice()];
  for(const a of AREA)for(const [c,list] of [['고교',a.hs],['대학',a.un]])for(const n of list){
    const L=Object.hasOwn(B,n)&&B[n]||{};
    rows.push([c,a.k,n,Object.hasOwn(A,n)?A[n]:'',L.c1||'',L.c2||'',L.c3||'',g?exlImageName('sch:'+n,g):'',L.emb||'',L.code||'']);
  }
  return {학교:rows};
}
function rsSchoolGuide(){
  return [
    ['학교','학교명','화면에 보이는 이름만 바뀝니다. 원래 이름 칸은 그대로 두세요. 2~12자이고 다른 학교 이름과 겹칠 수 없습니다. 빈칸은 지금 이름 그대로, 원래 이름을 적으면 원래 이름으로 돌아갑니다. 선수 출신교·1차 지명 권역·학교 인맥은 원래 학교 그대로입니다.'],
    ['학교','로고·색','로고 그림 파일 이름(예: sch-덕수고.png), 로고 상징('+LOGO_EMB.join('·')+'), 로고 글자(3자), 주색·보조색·바탕색(#RRGGBB)을 적습니다. 빈칸은 지금 값 그대로, 로고에 없음을 적으면 기본 배지로 돌아갑니다.']
  ];
}
function rsSchoolApply(sheets,res,images,live=false){
  const sheet=sheets?.학교; if(!Array.isArray(sheet)||sheet.length<2)return 0;
  if(sheet.length>301||!Array.isArray(sheet[0])){res.errors.push('학교 시트의 제목 행과 행 수를 확인해 주세요. 최대 300행입니다.');return 0;}
  const h=sheet[0].map(exlText), ix=RS_SCH_KEYS.map(k=>[k,h.indexOf(k)]), err0=res.errors.length;
  const all=schAllNames(), A={...(G.schAlias&&typeof G.schAlias==='object'?G.schAlias:{})}, B={...(G.schLogo&&typeof G.schLogo==='object'?G.schLogo:{})};
  const seen=new Set(), changed=new Map(), fail=(line,m)=>res.errors.push(line+' · '+m);
  for(let r=1;r<sheet.length;r++){
    const row=sheet[r]; if(!Array.isArray(row))continue;
    const o=Object.fromEntries(ix.map(([k,j])=>[k,j<0?'':exlText(row[j])])), line='학교 '+(r+1)+'행', n=o['원래 이름'];
    if(!RS_SCH_KEYS.slice(3).some(k=>o[k]))continue;
    if(!n||!all.has(n)){fail(line,'원래 이름 칸의 학교를 찾을 수 없습니다. 원래 이름은 고치지 마세요.');continue;}
    if(seen.has(n)){fail(line,n+' · 같은 학교가 두 번 있습니다.');continue;}
    seen.add(n);
    const what=[], was=Object.hasOwn(A,n)?A[n]:n;
    if(o.학교명){
      const nm=cosmNameClean(o.학교명);
      if(nm===n){ if(Object.hasOwn(A,n)){ delete A[n]; what.push('이름'); } }
      else if(nm!==was){
        const e=[...nm].length<2?'학교 이름은 2~12자입니다.':cosmNameErr(nm).replace(/^이름/,'학교 이름');
        if(e){fail(line,n+' · '+e);continue;}
        A[n]=nm; what.push('이름');
      }
    }
    const lp={}; for(const [f,hd] of RS_OVC_LOGO)if(o[hd])lp[f]=f[0]==='c'&&f!=='code'?ovcColor(o[hd]):o[hd];
    let cur=Object.hasOwn(B,n)?B[n]:null;
    if(o.로고){
      if(EXL_IMAGE_OFF.includes(o.로고))cur=null;
      else{
        const src=exlImageGet(o.로고,images);
        if(!src){
          if(!live){fail(line,n+' · 로고 · 그림 파일 ‘'+o.로고+'’을 찾을 수 없습니다. 엑셀과 그림 파일을 zip 하나로 묶어 올려 주세요.');continue;}
          (res.skip||res.notes||(res.notes=[])).push(line+' · '+n+' · 로고 그림 파일 ‘'+o.로고+'’이 없어 지금 로고를 유지합니다.');
        }else if(src!==cur?.img){ lp.img=src; const small=images?.[exlImageRef(o.로고)+':small']; if(small)lp.imgSmall=small; }
      }
    }
    const L=Object.keys(lp).length?logoMerge(cur,lp,{sch:1}):cur;
    if(typeof L==='string'){fail(line,n+' · '+L);continue;}
    if(JSON.stringify(L)!==JSON.stringify(Object.hasOwn(B,n)?B[n]:null)){ if(L)B[n]=L; else delete B[n]; what.push('로고'); }
    if(what.length)changed.set(n,{was,what});
  }
  /* the staged names as a whole: no clash with any school name or another new name, no school name inside a new name */
  const re=schWordRe(all);
  for(const [n,nm] of Object.entries(A)){
    if(!changed.has(n))continue;
    if(all.has(nm)||Object.keys(A).some(k=>k!==n&&A[k]===nm)){fail('학교',n+' → '+nm+' · 다른 학교 이름과 겹칩니다.');continue;}
    if(re){ re.lastIndex=0; if(re.test(nm))fail('학교',n+' → '+nm+' · 새 이름 안에 학교 이름(원래 이름 포함)이 그대로 들어갈 수 없습니다.'); }
  }
  if(res.errors.length>err0||!changed.size)return 0;
  if(Object.keys(A).length)G.schAlias=A; else delete G.schAlias;
  if(Object.keys(B).length)G.schLogo=B; else delete G.schLogo;
  res.schoolN=changed.size;
  res.schools=[...changed].map(([n,{was,what}])=>{ const now=Object.hasOwn(A,n)?A[n]:n; return n+(was!==n?'('+was+')':'')+(now!==was?' → '+now:'')+' · '+what.join(', '); });
  return changed.size;
}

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
  const foreign=rsIntlForeign(how,o.국적);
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
  // A bad 병역 cell never drops the player or his record rows: warn and treat it as blank.
  const warn=[]; let mil=null; const milV=String(o.병역??'').trim();
  if(milV){
    if(foreign)warn.push('외국인 선수라 병역('+milV+')은 넣지 않았습니다.');
    else if(RS_INTL_MIL.includes(milV))mil=milV;
    else warn.push('병역 '+milV+'은(는) 해외선수 시트에서 쓰지 않는 값이라 빈칸으로 처리했습니다('+RS_INTL_MIL.join('·')+' 가능).');
  }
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
  return {name,birth,age,lg,pers,draft:info.draft,ci:no-1,level,affiliate,pos,isP,hand,from,how,y1,end,amt,svc,base,pot,ratings,foreign,ht,wt,mil,warn};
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
      if(p.mil)rsMilSet(q,p.mil);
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
/* cafe 12-18 old saves: Korean-national overseas rows imported as 용병 (KBO 퇴단/해외 선수) become domestic players abroad.
   Real foreigners (no roster row, or a non-Korean 국적) are untouched. Idempotent; the player rebuild uses its own hash seed
   (withRng, main R() untouched) and restores G.nextId. Returned players flip p.foreign and leave the foreign market. */
function ovsKrNatFix(){
  const z=G?.rsIntl; if(!z||!Array.isArray(z.players)||!z.players.length||!Array.isArray(G.abroad))return 0;
  const rows=new Map(z.players.filter(r=>r&&r.id!=null).map(r=>[String(r.id),r])); let n=0, names=null;
  const face=id=>{ if(G.f17)delete G.f17[id]; if(G.f29?.book)delete G.f29.book[id]; if(G.f29?.looks)delete G.f29.looks[id]; };
  for(const a of G.abroad){
    const row=rows.get(String(a?.id));
    if(!row||!a.foreign||!['KBO 퇴단','해외 선수'].includes(row['진출 구분'])||!ovsKrNat(row.국적))continue;
    const live=G.players[a.id];
    if(live){ if(live.foreign){ live.foreign=null; if(Array.isArray(G.fmarket))G.fmarket=G.fmarket.filter(id=>String(id)!==String(a.id)); face(a.id); } a.foreign=null; delete a.cand; n++; continue; }
    if(!a.fr){ a.foreign=null; delete a.cand; n++; continue; } /* finished record: label only */
    const fr=a.fr, next=G.nextId, svc=Math.max(0,Number(row['국내 1군 시즌'])||0), y1=a.y1??a.y+1;
    let q;
    try{ q=withRng(rngHash('ovs-kr-fix',a.id,a.name),()=>newPlayer({name:a.name,age:fr.age??a.age,base:50,pot:fr.pot,isP:!!fr.isP,pos:fr.isP?(fr.role||'RP'):(fr.pos||'1B'),team:a.from??null,svc,nat:row.국적})); }
    finally{ G.nextId=next; }
    delete G.players[q.id]; apDirty(); q.id=a.id;
    q.r={...fr.r}; q.pot=Math.max(ovr(q),fr.pot||0);
    for(const k of ['role','velo','addP','race','orig','sx','th','bt','inj','mlbG','bd','rsMind','rsDraft'])if(fr[k]!=null)q[k]=fr[k];
    if(fr.pers)Object.assign(q.pers,fr.pers);
    if(row['출신 학교'])q.school=row['출신 학교'];
    if(Number(row.신장))q.ht=Number(row.신장);
    if(Number(row.체중))q.wtE=Number(row.체중);
    if(row['진출 구분']==='대졸 직행')q.college=true;
    if(RS_INTL_MIL.includes(String(row.병역??'').trim()))rsMilSet(q,String(row.병역).trim());
    q.ovsY=y1-1; if(a.from!=null)q.joinY=y1-svc;
    for(const o of z.stats||[]){
      if(String(o.id)!==String(a.id)||o.등급!=='1군')continue;
      names??=rsClubNames({});
      const s=rsWorldStat(o,{a,p:q},names);
      if(!s.err&&s.domestic&&s.isP===q.isP&&!q.hist.some(h=>h.y===s.L.y&&h.t===s.L.t&&h.lvl==='1군'))q.hist.push(s.L);
    }
    q.hist.sort((x,y)=>x.y-y.y);
    a.pj=ovsPj(q); a.pos=posLabel(q); a.foreign=null; delete a.fr; delete a.cand; delete a.nat; face(a.id); n++;
  }
  return n;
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
  const logos=rsWorldClubs(clubs,res,z,images,live);
  if(res.errors.length)return;
  if(res.aliasN)G.rsIntl=z;
  if(logos){ if(Object.keys(logos).length)G.ovLogo=logos; else delete G.ovLogo; }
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
    for(const w of p.warn||[])(res.notes||res.skip||(res.notes=[])).push(line+' · '+p.name+' · '+w);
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
  if(res.aliasN||res.abroadN||res.abroadStats)G.rsIntl=z;
}
