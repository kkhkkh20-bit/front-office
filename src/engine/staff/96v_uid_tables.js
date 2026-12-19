/* ===== 12-19 unified ids, stage e: numbers for what stages a-d left out, a catalog and an audit (docs/claude/UNIFIED-ID-PLAN.md) =====
   Nation  N  ISO code from the fixed table UID_NAT (Korean name -> code). A name the table lacks gets 'X<n>' from the registry (G.uid.n).
   City    Y  1~ fixed table UID_CITY (frozen copy of the 47 POP_CITY names; never reorder, append only). Other city names: registry G.uid.y, 1000~.
   Stadium S  a domestic club's first home = the club number (two clubs sharing one park share the lowest number); a park the club moved
              into later (t.stad.built) = registry G.uid.s, 100~. Overseas and former clubs: the club number (no separate store).
   Nothing here changes how the game stores nations, cities or stadiums: the tables only give the existing strings a number.
   uidCatalog() lists every numbered thing as sheets; uidAudit() lists what does not add up. Both are read-only.
   No main RNG, G.nextId untouched. Called from uidSync (96u). */
const UID_NAT={'한국':'KR','대한민국':'KR','일본':'JP','미국':'US','대만':'TW','중화 타이베이':'TW','호주':'AU','오스트레일리아':'AU','도미니카공화국':'DO','도미니카 공화국':'DO','도미니카':'DO',
  '베네수엘라':'VE','푸에르토리코':'PR','멕시코':'MX','쿠바':'CU','네덜란드':'NL','파나마':'PA','캐나다':'CA','콜롬비아':'CO','이탈리아':'IT','이스라엘':'IL','영국':'GB',
  '니카라과':'NI','체코':'CZ','중국':'CN','홍콩':'HK','태국':'TH','필리핀':'PH','라오스':'LA','파키스탄':'PK','스리랑카':'LK','브라질':'BR','독일':'DE','프랑스':'FR',
  '스페인':'ES','퀴라소':'CW','뉴질랜드':'NZ','남아프리카공화국':'ZA','아루바':'AW','바하마':'BS','온두라스':'HN','아르헨티나':'AR','페루':'PE','러시아':'RU','스웨덴':'SE','오스트리아':'AT'};
const UID_NAT_MAIN={KR:'한국',TW:'대만',AU:'호주',DO:'도미니카공화국'}; /* the display name of a code that has several spellings */
const UID_CITY=['서울','인천','수원','고양','성남','용인','화성','부천','안산','평택','원주','춘천','강릉','대전','청주','천안','세종','광주','전주','순천','목포','부산','대구','울산','창원','포항','김해','제주','의정부','남양주','김포','파주','시흥','안양','아산','충주','서산','익산','여수','군산','구미','경주','진주','양산','거제','안동','서귀포'];
const UID_CITY0=1000, UID_STAD0=100;
const uidNatName=v=>{ const s=v==null?'':String(v).trim(); return s||'한국'; }; /* an empty nationality is a domestic player */
/* ---- registry parts (added lazily to an older registry) ---- */
function uidRegTables(U){ if(!U.y||typeof U.y!=='object')U.y={}; if(!(U.yn>=UID_CITY0))U.yn=UID_CITY0; if(!U.n||typeof U.n!=='object')U.n={}; if(!(U.nn>=1))U.nn=1; if(!U.s||typeof U.s!=='object')U.s={}; if(!(U.sn>=UID_STAD0))U.sn=UID_STAD0; return U; }
function uidCityNames(){ const S=new Set(), add=c=>{ const s=c==null?'':String(c).trim(); if(s)S.add(s); };
  for(const t of G.teams||[])add(t.city);
  for(const k in G.tnames||{})for(const x of G.tnames[k]||[])add(x&&x.city);
  const Z=typeof rsPast==='function'?rsPast(G):null; if(Z)for(const c of Z.clubs)add(c.city);
  return S; }
function uidNatNames(){ const S=new Set(), add=x=>{ if(x&&x.nat!=null&&String(x.nat).trim())S.add(String(x.nat).trim()); };
  for(const id in G.players||{})add(G.players[id]); for(const id in G.arch||{})add(G.arch[id]); for(const a of G.abroad||[])add(a);
  const Z=typeof rsPast==='function'?rsPast(G):null; if(Z)for(const p of Z.people)add(p);
  return S; }
const uidStadKey=(tid,built)=>'k:'+tid+':'+built;
function uidSyncTables(U){ uidRegTables(U); let n=0;
  for(const c of [...uidCityNames()].filter(c=>!UID_CITY.includes(c)&&!Object.hasOwn(U.y,c)).sort()){ U.y[c]=U.yn++; n++; }
  for(const c of [...uidNatNames()].filter(c=>!Object.hasOwn(UID_NAT,c)&&!Object.hasOwn(U.n,c)).sort()){ U.n[c]='X'+U.nn++; n++; }
  for(const t of G.teams||[]){ const b=t.stad&&t.stad.built; if(Number.isInteger(b)){ const k=uidStadKey(t.id,b); if(!Object.hasOwn(U.s,k)){ U.s[k]=U.sn++; n++; } } }
  return n; }
/* ---- lookups ---- */
function uidNatCode(v){ const s=uidNatName(v); if(Object.hasOwn(UID_NAT,s))return UID_NAT[s]; const N=G.uid&&G.uid.n; return N&&Object.hasOwn(N,s)?N[s]:null; }
function natOf(x){ if(x==null)return null; let code=String(x), name=null; if(/^N(?:[A-Z]{2}|X\d+)$/.test(code))code=code.slice(1);
  if(!/^(?:[A-Z]{2}|X\d+)$/.test(code)){ code=uidNatCode(x); if(!code)return null; }
  if(/^X\d+$/.test(code)){ const N=(G.uid&&G.uid.n)||{}; name=Object.keys(N).find(k=>N[k]===code)||null; if(!name)return null; }
  else { name=UID_NAT_MAIN[code]||Object.keys(UID_NAT).find(k=>UID_NAT[k]===code)||null; if(!name)return null; }
  return {uid:'N'+code,code,name,names:/^X/.test(code)?[name]:Object.keys(UID_NAT).filter(k=>UID_NAT[k]===code)}; }
function uidCityN(v){ if(v==null)return null; const s=String(v).trim(); if(!s)return null; const i=UID_CITY.indexOf(s); if(i>=0)return i+1; const Y=G.uid&&G.uid.y; return Y&&Object.hasOwn(Y,s)?Y[s]:null; }
function cityOf(x){ if(x==null)return null; let n=typeof x==='number'?x:/^Y?\d+$/.test(String(x))?+String(x).replace(/^Y/,''):uidCityN(x); if(n==null)return null;
  const Y=(G.uid&&G.uid.y)||{}, name=n>=1&&n<=UID_CITY.length?UID_CITY[n-1]:Object.keys(Y).find(k=>Y[k]===n); if(!name)return null;
  const row=typeof POP_CITY!=='undefined'?POP_CITY.find(r=>r[0]===name):null;
  return {uid:'Y'+n,n,name,region:row?row[1]:null,fixed:n<UID_CITY0,clubs:(G.teams||[]).filter(t=>t.city===name).map(t=>t.id)}; }
/* the club's first home: two clubs that start in one park share the lower club number */
function uidStadFirst(tid){ const nm=typeof STAD_NM!=='undefined'?STAD_NM[tid]:null; if(nm)for(let i=0;i<tid;i++)if(STAD_NM[i]===nm)return i; return tid; }
/* Stadium number of a club. x: tid, 'S12', a club number (overseas / former clubs use it as is). y: a season before the move gives the first home. */
function uidStadN(x,y){ if(x==null||x==='')return null; if(typeof x==='string'&&/^S\d+$/.test(x))return +x.slice(1);
  const c=typeof x==='number'?x:uidClubN(x); if(c==null)return null; if(c>=1000)return c;
  const t=G.teams&&G.teams[c]; if(!t)return null; const b=t.stad&&t.stad.built;
  if(Number.isInteger(b)&&!(y!=null&&y<b)){ const S=G.uid&&G.uid.s, k=uidStadKey(c,b); if(S&&Object.hasOwn(S,k))return S[k]; }
  return uidStadFirst(c); }
/* reads t.stad without stadOf (stadOf creates the object on read) */
function stadiumOf(x,y){ const n=uidStadN(x,y); if(n==null)return null; const base={uid:'S'+n,n};
  if(n>=1000){ const c=clubOf(n); if(!c)return null; return {...base,kind:c.kind,name:c.kind==='old'?(c.ref.stad||null):null,clubs:[c.uid],built:null,cap:null}; }
  if(n>=UID_STAD0){ const S=(G.uid&&G.uid.s)||{}, key=Object.keys(S).find(k=>S[k]===n), m=key&&/^k:(\d+):(\d+)$/.exec(key); if(!m)return null;
    const tid=+m[1], t=G.teams[tid], cur=t&&t.stad&&t.stad.built===+m[2];
    return {...base,kind:'kr',name:cur?(t.stad.name||null):null,clubs:cur?['C'+tid]:[],built:+m[2],cap:cur?(t.stad.cap||null):null,past:!cur}; }
  const tenants=(G.teams||[]).filter(t=>uidStadFirst(t.id)===n&&!(t.stad&&Number.isInteger(t.stad.built))).map(t=>'C'+t.id);
  if(!G.teams||!G.teams[n])return null; const t=G.teams[n], own=!(t.stad&&Number.isInteger(t.stad.built));
  return {...base,kind:'kr',name:(own&&t.stad&&t.stad.name)||(typeof STAD_NM!=='undefined'&&STAD_NM[n])||(t.city+' 야구장'),clubs:tenants,built:null,cap:(own&&t.stad&&t.stad.cap)||(typeof STAD_CAP!=='undefined'&&STAD_CAP[n])||null,past:!tenants.length}; }
/* ---- catalog: every numbered thing, as sheets (first row = header) ---- */
const UID_ROLE_KO={pre:'은퇴 인물(파일)',lore:'역사 인물',player:'선수',abroad:'해외 진출',mgr:'감독',coach:'코치',gm:'단장',scout:'스카우트',analyst:'분석원',med:'의무',owner:'구단주',ceo:'사장',front:'프런트 직원',ovsStaff:'해외 구단 직원',school:'고교 감독',college:'대학 감독',reporter:'기자',agent:'에이전트',ob:'OB',ovr:'해외 리그 선수',retired:'은퇴 기록'};
function uidCatalog(){
  const U=uidReg(); uidRegTables(U); const idx=uidPeopleIndex(), birth=p=>{ try{ return typeof exlBirth==='function'&&p&&(p.age??p.a)!=null?exlBirth(p):(p&&p.birth)||''; }catch(e){ return ''; } };
  const nat=x=>uidNatCode(x&&x.nat)||'', club=tid=>tid==null||!G.teams[tid]?'':'C'+tid;
  const P=[['번호','이름','구분','다른 역할','구단번호','구단','국적','생년월일','저장 키']], seen=new Set();
  const row=(n,key)=>{ if(seen.has(n))return; seen.add(n); const o=personOf(key??n,null,idx); if(!o)return; const r=o.roles[0], tid=r.tid??(o.roles.find(z=>z.tid!=null)||{}).tid;
    P.push(['P'+n,o.name||'',UID_ROLE_KO[o.kind]||o.kind,o.roles.slice(1).map(z=>UID_ROLE_KO[z.kind]||z.kind).join(' · '),club(tid),tid!=null&&G.teams[tid]?tshort(tid):'',r.ref&&r.kind!=='pre'&&r.kind!=='lore'?nat(r.ref):r.ref&&r.ref.nat?uidNatCode(r.ref.nat)||'':'',birth(r.ref),key!=null?String(key):'']); };
  for(const id of Object.keys(G.players||{}).map(Number).sort((a,b)=>a-b))row(id);
  for(const id of Object.keys(G.arch||{}).map(Number).sort((a,b)=>a-b))row(id);
  for(const a of G.abroad||[])if(a&&Number.isInteger(a.id))row(a.id);
  for(const [k,n] of Object.entries(U.p).sort((a,b)=>a[1]-b[1]))row(n,k);
  const C=[['번호','이름','구분','리그','도시번호','도시','구장번호','저장 키']];
  for(const t of G.teams||[])C.push(['C'+t.id,tfull(t),'국내','L1',t.city&&uidCityN(t.city)?'Y'+uidCityN(t.city):'',t.city||'','S'+uidStadN(t.id),String(t.id)]);
  if(typeof OVL_C!=='undefined')for(const lg of Object.keys(UID_LG_BASE)){ const src=lg==='AA'?'MLB':lg; (OVL_C[src]||[]).forEach((r,i)=>{ const c=clubOf(UID_LG_BASE[lg]+i); if(c)C.push([c.uid,c.name,'해외',uidOf('L',lg)||lg,'','','S'+c.n,c.key]); }); }
  for(const [k,n] of Object.entries(U.c).sort((a,b)=>a[1]-b[1])){ const c=clubOf(n); if(c)C.push([c.uid,c.name,c.kind==='hs'?'고교':c.kind==='uni'?'대학':'옛 구단',c.kind==='hs'?'L50':c.kind==='uni'?'L51':'',c.kind==='old'&&c.ref.city&&uidCityN(c.ref.city)?'Y'+uidCityN(c.ref.city):'',c.kind==='old'?c.ref.city||'':'',c.kind==='old'&&c.ref.stad?'S'+n:'',k]); else C.push(['C'+n,'','(지금은 없음)','','','','',k]); }
  const S=[['번호','이름','쓰는 구단','개장 연도','좌석','상태']], sn=new Set();
  const srow=n=>{ if(sn.has(n))return; sn.add(n); const s=stadiumOf('S'+n); if(s)S.push([s.uid,s.name||'',s.clubs.join(' · '),s.built??'',s.cap??'',s.past?'지금은 안 씀':'']); };
  for(const t of G.teams||[]){ srow(uidStadFirst(t.id)); srow(uidStadN(t.id)); } for(const n of Object.values(U.s).sort((a,b)=>a-b))srow(n);
  const Y=[['번호','이름','권역','구분','구단']], yrow=n=>{ const c=cityOf(n); if(c)Y.push([c.uid,c.name,c.region||'',c.fixed?'기본 표':'추가',c.clubs.map(i=>'C'+i).join(' · ')]); };
  UID_CITY.forEach((_,i)=>yrow(i+1)); for(const n of Object.values(U.y).sort((a,b)=>a-b))yrow(n);
  const cnt={}; for(const s of uidNatNames()){ const c=uidNatCode(s); if(c)cnt[c]=(cnt[c]||0); }
  for(const id in G.players||{}){ const c=uidNatCode(G.players[id].nat); if(c)cnt[c]=(cnt[c]||0)+1; }
  const N=[['번호','이름','다른 표기','구분','현역 선수 수']];
  for(const code of [...new Set(Object.values(UID_NAT))])N.push(['N'+code,natOf(code).name,natOf(code).names.slice(1).join(' · '),'기본 표',cnt[code]||0]);
  for(const [k,code] of Object.entries(U.n).sort((a,b)=>+a[1].slice(1)-+b[1].slice(1)))N.push(['N'+code,k,'','추가(표에 없는 이름)',cnt[code]||0]);
  const one=(T,pre)=>{ const M=new Map(); for(const [k,n] of Object.entries(T)){ if(!M.has(n))M.set(n,[]); M.get(n).push(k); } return [...M].sort((a,b)=>a[0]-b[0]).map(([n,ks])=>[pre+n,ks.join(' · ')]); };
  return {'인물':P,'구단':C,'구장':S,'도시':Y,'국적':N,'리그':[['번호','저장 키'],...one(UID_L,'L')],'대회':[['번호','저장 키'],...one(UID_T,'T')],'점검':[['정도','종류','번호','내용'],...uidAudit().map(x=>[x.sev==='err'?'오류':x.sev==='warn'?'확인':'참고',x.kind,x.uid||'',x.msg])]};
}
/* ---- audit: what does not add up. [{sev:'err'|'warn'|'info',kind,uid,msg}] — read-only, never repairs ---- */
function uidAudit(){
  const out=[], add=(sev,kind,uid,msg)=>out.push({sev,kind,uid:uid==null?'':String(uid),msg}), U=uidReg(); uidRegTables(U);
  const dup=(T,pre,what)=>{ const M=new Map(); for(const [k,n] of Object.entries(T)){ if(M.has(n))add('err',what,pre+n,`번호 하나에 저장 키가 둘입니다: ${M.get(n)} / ${k}`); else M.set(n,k); } };
  dup(U.p,'P','인물'); dup(U.c,'C','구단'); dup(U.s,'S','구장'); dup(U.y,'Y','도시'); dup(U.n,'N','국적');
  let max=0;
  for(const k in G.players||{}){ const p=G.players[k], id=+k; if(id>max&&id<UID_MAIN_HOLE[0])max=id;
    if(!p||p.id!==id){ add('err','인물','P'+k,'선수 표의 자리 번호와 선수 번호가 다릅니다.'); continue; }
    if(p.team!=null&&!G.teams[p.team])add('err','인물','P'+id,`${p.name}: 없는 구단(${p.team})에 소속돼 있습니다.`);
    if(G.arch&&G.arch[id])add('warn','인물','P'+id,`${p.name}: 현역 선수와 은퇴 기록에 같은 번호가 함께 있습니다.`);
    if(!p.name||!String(p.name).trim())add('warn','인물','P'+id,'이름이 비어 있습니다.');
    if(p.nat&&String(p.nat).trim()&&!Object.hasOwn(UID_NAT,String(p.nat).trim()))add('info','국적','P'+id,`${p.name}: 국적 "${p.nat}"은(는) 기본 표에 없는 이름입니다.`); }
  if(Number.isFinite(G.nextId)&&max>=G.nextId&&G.nextId<UID_MAIN_HOLE[0])add('err','인물','',`다음 선수 번호(${G.nextId})가 이미 쓰인 번호(${max})보다 작거나 같습니다.`);
  const same=new Map(); for(const k in G.players||{}){ const p=G.players[k]; if(!p||!p.name)continue; let b=''; try{ b=exlBirth(p); }catch(e){} if(!b)continue; const key=p.name+'|'+b; if(same.has(key))add('warn','인물','P'+p.id,`${p.name}(${b}): 이름과 생년월일이 P${same.get(key)}와 같습니다. 같은 사람이 두 번 들어갔는지 확인해 주세요.`); else same.set(key,p.id); }
  for(const o of G.ob||[])if(o&&typeof o.fid==='number'&&!(G.players&&G.players[o.fid])&&!(G.arch&&G.arch[o.fid]))add('info','인물','P'+o.fid,`OB ${o.name||o.id}: 선수 시절 기록(현역·은퇴)이 저장에 없습니다.`);
  const M=G.rosterSet&&G.rosterSet.pmap; if(M&&typeof M==='object')for(const k in M)if(!(G.players&&G.players[M[k]])&&!(G.arch&&G.arch[M[k]]))add('info','인물','P'+M[k],`로스터 파일 인물번호 ${k}이(가) 가리키는 선수가 지금은 없습니다.`);
  (G.teams||[]).forEach((t,i)=>{ if(!t||t.id!==i)add('err','구단','C'+i,'구단 표의 자리 번호와 구단 번호가 다릅니다.'); else { if(!t.city)add('warn','구단','C'+i,`${tfull(t)}: 도시가 비어 있습니다.`); else if(uidCityN(t.city)==null)add('warn','도시','C'+i,`${tfull(t)}: 도시 "${t.city}"에 번호가 없습니다.`); } });
  for(const k in G.tnames||{}){ if(!G.teams[k])add('warn','구단','C'+k,'없는 구단의 이름 이력이 남아 있습니다.'); for(const x of G.tnames[k]||[])if(x&&x.y1!=null&&Number.isFinite(x.y0)&&x.y1<x.y0)add('err','구단','C'+k,`이름 이력의 끝 연도(${x.y1})가 시작 연도(${x.y0})보다 앞입니다.`); }
  const Z=typeof rsPast==='function'?rsPast(G):null;
  if(Z){ for(const c of Z.clubs)if(c.succ!=null&&!G.teams[c.succ])add('err','구단','C'+(uidClubN('old:'+c.no)??''),`${c.name}: 후신 구단(${c.succ})이 없습니다.`);
    for(const p of Z.people)for(const l of p.L||[])if(l.cno&&!Z.clubs.some(c=>c.no===l.cno))add('err','인물','P'+(uidPersonN('pre:'+p.no)??''),`${p.name} ${l.y}년: 옛 구단 번호 ${l.cno}이(가) 없습니다.`); }
  let gone=0; for(const k in U.c)if(!clubOf(U.c[k]))gone++; if(gone)add('info','구단','',`지금은 없는 학교·옛 구단의 번호 ${gone}개가 등록부에 남아 있습니다(번호는 다시 쓰지 않습니다).`);
  for(const k in U.y)add('info','도시','Y'+U.y[k],`도시 "${k}"은(는) 기본 표에 없어 추가 번호를 받았습니다.`);
  return out.sort((a,b)=>'err warn info'.indexOf(a.sev)-'err warn info'.indexOf(b.sev));
}
