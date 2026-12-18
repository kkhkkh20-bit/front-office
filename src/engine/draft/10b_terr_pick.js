/* ===== 신인 1차 지명(연고 지명) 부활 논의 (카페 12-01 질수없뜸, owner "부활 관련 논의 시스템을 단장 협의로") =====
   기본은 폐지(전면 드래프트). 단장(우리 또는 다른 구단)이 실행위원회에 안건을 올리면 12월 10일 표결하고, 과반이면 다음 해 드래프트부터 바뀐다.
   - 시행 중: 1라운드 앞에 구단마다 '1차 지명' 1번(rd:0, terr:true, 1라운드 순서). 연고 권역(teamArea) 출신 후보만 지명할 수 있고 건너뛸 수 있다.
     같은 권역 구단이 여럿이면 1라운드 순서대로. 거래할 수 없는 지명권. 계약금은 1라운드 같은 순번 수준. 우리·AI 같은 규칙.
   - 표심: 연고 권역 유망주 몫(권역 비중 ÷ 그 권역 구단 수)이 리그 평균보다 크면 찬성 쪽. 안건을 올린 단장과 친하면 조금 기운다. 해마다 고정 해시로 조금 흔들린다.
   - 안건: 우리 단장은 12월 2일까지 협회 화면에서 상정(표결 뒤 3년은 다시 못 올린다). 다른 구단도 드물게 올린다(고정 씨앗).
   난수: 주 R() 없음(hn·u01·withRng). 세계 생성 중에는 꺼져 있다(G.terrD 없음 = 폐지) */
const TERR_GAP=3;
function terrSt(){ return G.terrD||(G.terrD={on:false,from:null,last:null,prop:null,hist:[]}); }
function terrOn(y){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return false; const S=G.terrD; return !!(S&&S.on&&(S.from??0)<=(y??G.year)); }
/* 구단의 연고 유망주 몫(리그 평균 = 1) */
/* Territory map (cafe 12-11: 강릉고 belongs to the 대구 club as in reality). Follows the real 1차 지명 assignment of the 2014~2022 drafts
   (2013 assignment, 강원 영서 reassigned Oct 2013): 서울 clubs share 서울 + 제주, 인천 = 인천 schools, 수원 and 고양 share 경기 schools (고양 is the independently owned club; the real one shared its home area), 대전 = 충청 + 강원 영서,
   광주 = 광주·전남, 대구 = 대구·경북 + 강원 영동, 부산 = 부산 schools, 창원 = 울산·경남 + 전북 (all 전북 schools in the game are in 전주·군산).
   Split areas go by the prospect's ORIGINAL school (homeSchool0; college players by their high school, terrOrigin 12-17). Only the clubs of these cities use this map.
   A club founded later in a city outside this map (expansion) shares its whole home area (the earlier rule). Same rules for every club. */
const TERR_AREA={'서울':'서울','제주':'서울','충청':'대전','광주·전남':'광주','대구·경북':'대구','전북':'창원'};
const TERR_SPLIT={'강원':[/^(강릉|설악|속초|동해|삼척|양양)/,'대구','대전','강원 영동','강원 영서'],'인천·경기':[/^(인천|동산고|제물포고|인하대)/,'인천',['수원','고양'],'인천','경기'],'부산·울산·경남':[/^(부산|경남고|개성고|부경고|동아대|경성대|동의대)/,'부산','창원','부산','울산·경남']};
const TERR_LBL={'광주·전남':'광주·전남','대구·경북':'대구·경북'};
const terrBaseCity=t=>!!t&&TEAM_DEF.some(d=>d.city===clubHomeCity(t));
const terrTeam=tid=>(typeof G!=='undefined'&&G&&G.teams&&G.teams[tid])||TEAM_DEF[tid]||null;
function terrCityOf(k,sch){ const s=TERR_SPLIT[k]; if(s)return s[0].test(sch||'')?s[1]:s[2]; return TERR_AREA[k]||null; }
const terrIn=(c,city)=>Array.isArray(c)?c.includes(city):c===city;
function terrHasAt(tid,k,sch){ const t=terrTeam(tid); if(!t||!k)return false; return terrBaseCity(t)?terrIn(terrCityOf(k,sch),clubHomeCity(t)):teamArea(tid)===k; }
/* 12-17 대졸 연고 (cafe 프로제니막): as in the real 1차 지명, a college player's territory follows the high school he graduated from
   (p.hs4School, e.g. 목포제일고 -> 광주·전남 even at 경성대), not the university. Unknown HS (older data, generated college prospects) keeps
   the current school (homeArea0/homeSchool0). Pure lookup: no RNG, no stored state; every club by the same rule. */
function terrSchArea(n){ if(!n)return null; const g=typeof G!=='undefined'?G:null; const S=g&&g.schools&&g.schools[n]; if(S&&S.area&&areaDef(S.area))return S.area;
  const a=AREA.find(x=>x.hs.includes(n)); if(a)return a.k; const x=((g&&g.amNew)||[]).find(q=>q.n===n&&!q.c); if(x&&areaDef(x.a))return x.a;
  if(typeof AM_FILL!=='undefined')for(const k in AM_FILL)if(AM_FILL[k].includes(n)&&areaDef(k))return k; return null; }
function terrOrigin(p){ const n=p&&p.hs4School, k=n?terrSchArea(n):null; return k?{a:k,s:n,hs:1}:{a:homeArea0(p),s:homeSchool0(p),hs:0}; }
function terrHas(tid,p){ if(!p||p.foreign)return false; const o=terrOrigin(p); return terrHasAt(tid,o.a,o.s); }
function terrAny(tid){ const t=terrTeam(tid); if(!t)return false; return terrBaseCity(t)?AREA.some(a=>a.hs.concat(a.un).some(n=>terrIn(terrCityOf(a.k,n),clubHomeCity(t)))):!!teamArea(tid); }
/* label: "대구·경북 · 강원 영동" */
function terrLabel(tid){ const t=terrTeam(tid); if(!t)return '-'; if(!terrBaseCity(t))return teamArea(tid)||'-'; const L=[], c=clubHomeCity(t);
  for(const a of AREA){ const s=TERR_SPLIT[a.k]; if(s){ const h=a.city.includes(c)?0:1; if(terrIn(s[1],c))L.push([h,s[3]]); if(terrIn(s[2],c))L.push([h,s[4]]); } else if(TERR_AREA[a.k]===c)L.push([a.city.includes(c)?0:1,TERR_LBL[a.k]||a.k]); } return L.sort((x,y)=>x[0]-y[0]).map(x=>x[1]).join(' · ')||'-'; } /* home area first */
/* Roster-file home city (12-17 연고 권역, cafe 매봉후추): a real-based roster renames the 고양 slot to 키움 (Seoul, 고척), but territory
   followed the slot city, so 키움 got 경기 schools. For roster-file starts only (rosterStartOf), each club's home city is decided once per save:
   the file's 표시 연고지 when it is a known city other than the slot city, else 서울 for a 키움/히어로즈/넥센 club on a non-Seoul slot.
   G.terrHome marks the decision, so later cosmetic edits never move a territory (no per-year area shopping). Every club by the same rule
   (parity); no RNG; idempotent. Default and non-roster worlds are untouched (no field, no flag). Called by the roster start (72e rsApplyCopy,
   72d patch start) and by load/save migration (10_draft migrateDraft) for older roster saves. */
const TERR_HOME_ALIAS={'고척':'서울','잠실':'서울','목동':'서울','문학':'인천'};
function terrCityKnown(c){ return !!c&&(TEAM_DEF.some(d=>d.city===c)||AREA.some(a=>a.city.includes(c))||(typeof POP_CITY!=='undefined'&&POP_CITY.some(x=>x[0]===c))); }
function terrCityNorm(v){ const w=String(v||'').trim().split(/\s+/)[0]||''; if(!w)return null; if(TERR_HOME_ALIAS[w])return TERR_HOME_ALIAS[w]; if(terrCityKnown(w))return w;
  const x=w.replace(/(특별자치시|특별자치도|특별시|광역시|시)$/,''); return x&&terrCityKnown(x)?x:null; }
function terrHomeGuess(t){ if(!t)return null; const d=terrCityNorm(t.patchIdentity&&t.patchIdentity.displayCity);
  if(d)return d!==t.city?d:null;
  const nm=[t.disp,t.abbr,t.nick].filter(Boolean).join(' ');
  return t.city!=='서울'&&/키움|히어로즈|넥센/.test(nm)?'서울':null; }
function terrHomeSet(g){ g=g||G; if(!g||!Array.isArray(g.teams)||g.terrHome||!rosterStartOf(g))return; const G0=G; G=g;
  try{ for(const t of g.teams){ const c=terrHomeGuess(t); if(c)t.homeCity=c; else delete t.homeCity; } g.terrHome=1; }finally{ G=G0; } }
/* 구단의 연고 유망주 몫(리그 평균 = 1): 권역 비중을 그 권역 고교에 고르게 나누고, 학교마다 연고 구단 수로 나눈다 */
function terrShare(tid){ const raw=t=>{ let v=0; for(const a of AREA){ if(!a.hs.length)continue; const w=a.w/a.hs.length; for(const n of a.hs){ if(!terrHasAt(t,a.k,n))continue; const c=G.teams.filter(x=>terrHasAt(x.id,a.k,n)).length||1; v+=w/c; } } return v; };
  const all=G.teams.map(t=>raw(t.id)), m=all.reduce((s,x)=>s+x,0)/Math.max(1,all.length); return m?raw(tid)/m:0; }
/* 1차 지명 제도에 대한 구단 속내(+면 제도 찬성) */
function terrLean(t,y){ return (terrShare(t.id)-1)*1.1+hn('terr'+(y??G.year),t.id)*.18; }
/* 안건 kind('on' 부활 · 'off' 폐지)에 그 구단이 찬성하나: 올린 단장과의 친분이 조금 민다 */
function terrVote(t,P){ const dir=P.kind==='on'?1:-1; let v=terrLean(t,P.y)*dir; if(P.by===G.user&&t.id!==G.user&&!G.unemp){ const r=t.rel??50; v+=r>=70?.3:r>=60?.18:r<35?-.15:0; } try{ if(typeof kpaTerrNudge==='function')v+=kpaTerrNudge(P); }catch(e){} /* players' association stance (68b_kpa, 12-11): same nudge for every club */ return v>0; }
function terrCanPropose(){ const S=terrSt(); if(!asEmp())return '구단을 맡고 있을 때만 안건을 올릴 수 있습니다.'; if(G.year+1<=2027)return '첫 시즌에는 안건을 올릴 수 없습니다.'; if(G.day>=KD(12,3))return '올해 실행위원회 안건 접수는 12월 2일에 끝났습니다.'; if(S.prop&&S.prop.y===G.year)return '올해는 이미 안건이 올라가 있습니다.'; if(S.last!=null&&G.year-S.last<TERR_GAP)return `표결한 지 ${TERR_GAP}년이 지나야 다시 올릴 수 있습니다(${S.last+TERR_GAP}년부터).`; return ''; }
function terrPropose(){ const w=terrCanPropose(); if(w)return w; const S=terrSt(); S.prop={y:G.year,by:G.user,kind:S.on?'off':'on'};
  wire('리그',`${tshort(G.user)} ${meName()||'단장'} 단장, 신인 1차 지명(연고 지명) ${S.on?'폐지':'부활'} 안건 상정`,{tid:G.user}); return ''; }
/* 12월 3일: 안건이 없으면 다른 구단이 드물게 올린다(속내가 가장 강한 구단). 있으면 소집 통지 */
function terrCall(){ if(WORLD_BUILD>0||G.year+1<=2027)return; const S=terrSt();
  if(!(S.prop&&S.prop.y===G.year)&&(S.last==null||G.year-S.last>=TERR_GAP)){ const kind=S.on?'off':'on', dir=kind==='on'?1:-1; const T=G.teams.filter(t=>t.id!==G.user||G.unemp).map(t=>({t,v:terrLean(t)*dir})).sort((a,b)=>b.v-a.v)[0];
    if(T&&T.v>.25&&withRng(rngHash('terrProp',G.year),()=>R())<.12)S.prop={y:G.year,by:T.t.id,kind}; }
  const P=S.prop; if(!P||P.y!==G.year)return;
  wire('리그',`${ASSOC.s} 실행위원회 안건: 신인 1차 지명(연고 지명) ${P.kind==='on'?'부활':'폐지'} · ${tshort(P.by)} 상정`);
  terrAsk(); }
function terrAsk(){ const S=terrSt(), P=S.prop; if(!P||P.y!==G.year||!asEmp()||P.uvT!=null||P.ask===G.user||G.day>=KD(12,10))return; P.ask=G.user;
  const me=team(G.user), sh=terrShare(G.user); const hint=G.teams.filter(t=>t.id!==G.user&&(t.rel??50)>=60).map(t=>`${tshort(t.id)} ${gmOf(t.id).name} 단장: ${terrVote(t,P)?'찬성':'반대'} 쪽`);
  const sit=`${tshort(P.by)}${P.by===G.user?'(우리)':''}이(가) 신인 1차 지명(연고 지명) ${P.kind==='on'?'부활':'폐지'} 안건을 올렸습니다. 12월 10일 실행위원회(단장 회의)에서 표결하고, 과반이면 ${G.year+1}년 드래프트부터 적용합니다.
1차 지명: 1라운드 앞에서 구단마다 연고 권역 출신 후보 1명을 먼저 지명합니다(건너뛸 수 있음). 같은 권역 구단이 여럿이면 1라운드 순서대로 고릅니다.
우리 연고는 ${terrLabel(G.user)} · 연고 유망주 몫은 리그 평균의 ${Math.round(sh*100)}%입니다. 몫이 큰 구단일수록 이 제도가 유리합니다.
${hint.length?`친분 있는 단장들에게 들은 분위기:\n${hint.join('\n')}`:'미리 속내를 들을 만큼 가까운 단장은 없습니다.'}${typeof kpaAskLine==='function'?kpaAskLine('terr',P.kind):''}`;
  evNew('terr',`실행위원회: 1차 지명 ${P.kind==='on'?'부활':'폐지'} 표결`,sit,[{l:'찬성',fx:`${P.kind==='on'?'1차 지명 부활':'1차 지명 폐지'}에 표를 던집니다.`},{l:'반대',fx:'지금 제도를 유지하는 쪽에 표를 던집니다.'},{l:'기권',fx:'표를 던지지 않습니다.'}],{from:ASSOC.s,exp:Math.max(1,KD(12,9)-G.day),def:2}); }
EVH.terr={ pick(e,i){ const P=terrSt().prop; if(!P||P.done||P.y!==G.year)return '표결이 이미 끝났습니다.'; P.uv=i===0?1:i===1?0:null; P.uvT=G.user; return P.uv==null?'이번 표결은 기권합니다.':`12월 10일 회의에서 ${P.uv?'찬성':'반대'}에 표를 던집니다.`; } };
/* 12월 10일 표결: 기권을 뺀 표의 과반(동수는 부결) */
function terrCouncil(){ if(WORLD_BUILD>0)return; const S=terrSt(), P=S.prop; if(!P||P.y!==G.year||P.done)return; let yes=0,no=0; const rows=[];
  for(const t of G.teams){ let v; if(t.id===G.user&&!G.unemp){ if(P.uvT===G.user){ if(P.uv==null)continue; v=!!P.uv; } else if(P.ask===G.user)continue; /* asked but unanswered = abstain (matches the mail's default), independent of event-expiry order */ else v=terrVote(t,P); } else v=terrVote(t,P); v?yes++:no++; rows.push([t.id,v?1:0]); }
  const pass=yes>no; P.done=true; S.last=G.year; if(pass){ S.on=P.kind==='on'; S.from=G.year+1; }
  S.hist.push({y:G.year,kind:P.kind,by:P.by,yes,no,pass,v:rows}); if(S.hist.length>12)S.hist.shift();
  const nm=`신인 1차 지명(연고 지명) ${P.kind==='on'?'부활':'폐지'}`;
  try{ if(typeof kpaAfterVote==='function')kpaAfterVote('terr',rows,P.kind,nm); }catch(e){}
  wire('리그',`${ASSOC.s} 실행위원회, ${nm} ${pass?'가결':'부결'}(찬성 ${yes} · 반대 ${no})`);
  try{ news('리그',`${nm} ${pass?'가결':'부결'}`,`${ASSOC.name} 실행위원회가 ${tshort(P.by)}이(가) 올린 ${nm} 안건을 찬성 ${yes}표, 반대 ${no}표로 ${pass?'통과시켰습니다':'부결했습니다'}. ${pass?(P.kind==='on'?`${G.year+1}년 드래프트부터 구단마다 1라운드 앞에서 연고 권역 출신 후보 1명을 먼저 지명합니다.`:`${G.year+1}년 드래프트부터 다시 전면 드래프트로 돌아갑니다.`):'지금 제도가 그대로 이어집니다.'}`,0); }catch(e){} /* tone 0: league-wide vote, no effect on our opinion (cafe 12-02: missing tone made fan/press NaN) */
  if(asEmp())try{ mail(ASSOC.s,`${nm} ${pass?'가결':'부결'}`,`찬성 ${yes} · 반대 ${no}.\n찬성: ${rows.filter(r=>r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n반대: ${rows.filter(r=>!r[1]).map(r=>tshort(r[0])).join(', ')||'-'}\n${pass?`${G.year+1}년 드래프트부터 적용됩니다.`:`다음 안건은 ${G.year+TERR_GAP}년부터 올릴 수 있습니다.`}`,{kind:'리그'}); }catch(e){} }
function terrDaily(day){ if(WORLD_BUILD>0)return; if(day===KD(12,3))terrCall(); else if(day>KD(12,3)&&day<KD(12,10))terrAsk(); if(day===KD(12,10))terrCouncil(); }
/* ---------- 드래프트 쪽 ---------- */
function draftTerrPicks(D,n0){ if(!terrOn(G.year))return []; return ((D&&D.r1)||[]).filter(tid=>terrAny(tid)).map((tid,i)=>({rd:0,no:n0+i+1,tid,pid:null,terr:true,tn:i+1})); }
function draftTerrOk(p,pk){ return !pk||!pk.terr||terrHas(pk.tid,p); }
function draftTerrNow(){ const d=G.draft, pk=d&&!d.done&&d.picks[d.cur]; return pk&&pk.terr?pk:null; }
const DRAFT_TERR_MSG='1차 지명은 연고 권역 출신 후보만 지명할 수 있습니다. 마땅한 후보가 없으면 건너뛰세요.';
/* AI 1차 지명: 연고 후보 중 평가 1위가 전체 후보 평가 상위(구단 수 × 1.5위) 안이면 지명, 아니면 건너뛴다 */
function aiTerrPick(tid,ids,pk0){ const pk=pk0||draftTerrNow(); /* pk0 preserves the pre-draft territory eligibility check used by usHsHolder. */ const col=draftColMust(tid); const home=ids.filter(id=>draftTerrOk(G.players[id],pk)&&(!col||draftIsCol(G.players[id]))); if(!home.length)return -1; const need=draftNeed(tid); const meeting=teamMeetingDraftNeed(tid), own=tid===G.user&&!G.unemp; /* same as aiDraftChoose: only our delegated pick reads our scouts' board */ const sc=id=>{const p=G.players[id];return own&&meeting?teamMeetingDraftScore(p,scoutReport(p),meeting):aiDraftScore(tid,p,meeting??need);};
  const L=ids.map(id=>({id,s:sc(id)})).sort((a,b)=>b.s-a.s), cut=L[Math.min(L.length-1,Math.round(G.teams.length*1.5)-1)].s; const best=L.find(x=>home.includes(x.id)); return best&&(col||best.s>=cut)?best.id:-1; }
