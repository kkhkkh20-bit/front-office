/* Overseas cards use public records and the same scouting limits as the lists. */
function ovCardOpen(k){
  if(String(k).startsWith('ovc:')){const [lg,c,y]=String(k).slice(4).split(':');k='ovc:'+lg+':'+Number(c)+':'+(y||G.year);}
  if(UI.person===k&&UI.sheet==null)return;
  const old=UI.ovCardTrail;
  const trail=old&&old.g===G&&old.current===UI.person?old:{g:G,views:[]};
  trail.views.push({person:UI.person||null,sheet:UI.sheet,tab:UI.ptab,y:sheetScrollY()});
  trail.current=k;UI.ovCardTrail=trail;
  A.person(k);
}
function ovCardBack(){
  const trail=UI.ovCardTrail;
  if(!trail||trail.g!==G||trail.current!==UI.person||UI.sheet!=null||!trail.views.length)return false;
  const v=trail.views.pop();
  if(!v.person&&v.sheet==null){closeSheets();return true;}
  UI.person=v.person;UI.sheet=v.sheet;UI.ptab=v.tab;trail.current=v.person;
  renderSheet();sheetScrollTo(v.y);return true;
}
function ovCardShell(title,sub,body,kind){
  return `<div class="scrim" data-a="closeSheet"><section class="sheet gut ov-card ${kind||''}" aria-label="${esc(title)}"><header class="sheet-head"><div><span class="eyebrow">${esc(sub)}</span><h2 class="sec">${esc(title)}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></header>${body}</section></div>`;
}
/* Public compact records share one profile; no player is expanded or registered while rendering. */
function ovPlayerData(id){
  let t=ovqTarget(id);if(!t){const a=(G.abroad||[]).find(a=>String(a.id)===String(id));if(a)t={k:'abr',a,id:a.id,name:a.name,kind:a.foreign||'용병'};}
  if(!t){const w=wpsGet(id);if(w)t={k:'wps',w,id:w.i,name:w.n,kind:w.o==='jp'||w.o==='tw'?'아시아':'용병'};} /* 보관 선수도 읽기 전용 카드는 열 수 있다. */
  if(!t)return null;
  if(t.k==='wps'){const raw=t.w,e=Array.isArray(raw.L)?raw:{...raw,L:[]},K=wkKnow(G.user,e.lg),v=ovPublicView(e,K);return {t,e,isP:!!e.P,K,v,lines:wpsLines(e),lg:e.lg,c:e.c,pos:wpsPos(e)};}
  if(t.k==='abr'){const a=t.a;let p=G.players[a.id]||a.fr||null;if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(x){}p=p||{};const lg=ovlKey(a.lg),e={i:a.id,n:a.name,P:a.isP?1:0,a:p.age??a.age,r:p.r||{},ps:p.pos,ro:p.role,na:p.nat||a.nat||(!a.foreign&&!a.cand?'대한민국':undefined),o:p.orig||(!a.foreign&&!a.cand?'kr':'us'),th:p.th,bt:p.bt,bd:p.bd,lg,c:a.ci,L:[],ct:{y:Math.max(0,(a.yrs||0)-Math.max(0,G.year-(a.y1??a.y+1))),amt:a.amt}};if(a.end!=null)e.ret=a.end;else if(a.back)e.out=a.backY||G.year;const lines=[...(a.lines||[])];const cur=!a.back&&a.end==null?ovqLine(a):null;if(cur&&cur.live&&!lines.some(l=>l.y===cur.y))lines.push(cur);const K=OVL_C[lg]?wkKnow(G.user,lg):0;return {t,e,isP:!!e.P,K,v:ovPublicView(e,K),lines,lg,c:a.ci,pos:a.pos||wpsPos(e)};}
  const p=t.k==='mkt'?t.p:null,raw=p?{i:p.id,n:p.name,P:p.isP?1:0,a:p.age,r:p.r,ps:p.pos,ro:p.role,na:p.nat,o:origOf(p),th:p.th,bt:p.bt,L:[],l:p.now?.y===G.year?p.now.lvl:p.prevLvl,sx:p.sx,m:p.mlbG}:t.e;
  if(!raw)return null;const e=Array.isArray(raw.L)?raw:{...raw,L:[]},isP=!!e.P,lines=p?[p.prev2,p.prev,p.now].filter(Boolean).map((h,i)=>({...h,y:h.y??G.year-(p.prev2?2:1)+i,lvl:h.lvl||p.prevLvl})):(e.L||[]).map(l=>wpsH(l,isP)),fr=ovlFrac(G.year);
  if(!p&&e.cur&&e.cur.y===G.year&&fr>0){const l=wpsH(ovpCurrent(e,fr),isP);l.live=fr<1?1:0;lines.push(l);}
  const lg=ovlKey(e.l),last=lines.filter(l=>ovlKey(l.lvl)===lg).slice(-1)[0];return {t,e,isP,lines,lg,c:e.c??last?.c,pos:isP?(e.ro==='SP'?'선발':'불펜'):POSK[e.ps]||'타자'};
}
function ovPortraitChoice(e){if(typeof FACE17==='undefined'||!e)return null;const s=G.f17?.[e.i];if(s!=null&&FACE17.ids[s])return s;const asia=['jp','tw','kr','au','ph'].includes(e.o)||/일본|대만|대한민국|한국|호주|필리핀/.test(e.na||'');return face17Choice({id:e.i,foreign:asia?'아시아':'용병',nat:e.na,orig:e.o});}
function ovPortrait(e,big){
  const name=e.n||e.name||'선수',a=(G.abroad||[]).find(a=>String(a.id)===String(e.i));let p=G.players[e.i]||a?.fr;if(!p&&a?.pj)try{p=JSON.parse(a.pj);}catch(x){}
  let src=p?.img||G.cimg?.['p:'+e.i],address=null;
  if(!src&&!G.f6off&&typeof faceCut==='function'){
    const am=G.fam?.[e.i],c=G.f6?.[e.i],tid=p?.team??a?.from??(p?.hist||[]).filter(h=>h.t!=null).slice(-1)[0]?.t;
    if(G.f17?.[e.i]!=null||p&&face17SignedDefault(p))address=face17Address(p,G.f17?.[e.i]??face17Choice(p));
    else if(am?.k==='21'&&p&&typeof amVar==='function'){const t=amVar(p);if(t)address={s:'am',t,c:am.c};}
    else if(c!=null&&tid!=null&&typeof f6T==='function'&&f6T(tid)!=null)address={s:'p',t:f6T(tid),c};
    if(address)src=faceCut(address,!!big)||faceCut(address,false);
  }
  if(src)return `<span class="ov-player-portrait${big?' big':''}" role="img" aria-label="${esc(name)} 사진"><img class="av ov-portrait-native" src="${src}" alt="" decoding="async"></span>`;
  if(G.f6off||typeof FACE17==='undefined')return `<span class="av ini${big?' big':''}">${esc(name.slice(0,1))}</span>`;
  const c=ovPortraitChoice(e);
  if(c==null)return `<span class="av ini">${esc(name.slice(0,1))}</span>`;
  src=faceCut({s:'f17',c},!!big)||faceCut({s:'f17',c},false)||F6WAIT;
  return `<span class="ov-player-portrait${big?' big':''}" role="img" aria-label="${esc(name)} 사진"><img class="av ov-portrait-native" src="${src}" alt="" decoding="async"></span>`;
}
function ovScoutData(d){
  const {e,t,isP}=d,keys=isP?[['stf','구위'],['ctl','제구'],['sta','스태미나']]:[['con','컨택'],['pow','파워'],['eye','선구안'],['spd','주루'],['def','수비']],known=keys.every(([k])=>Number.isFinite(e.r?.[k]))&&(!d.v||!['stat','hide'].includes(d.v.s));
  if(!known)return {known:false,keys,tools:[],overall:null};
  const p={...wpsFr(e),foreign:t.kind||'용병',orig:e.o,nat:e.na,sx:e.sx||0,mlbG:e.m||0},I=d.v?wkInfo(G.user,e,d.K):fInfo(G.user,p),sd=fCandSd(p,I),bias=fCandBias(p,I),key='intl'+I.r+I.lv+(I.tag||'')+G.year+halfK();
  const tools=keys.map(([k,l])=>{const cur=clamp(r5(e.r[k]+hn('t'+k+key,e.i)*sd*.8+bias),20,80),mid=dv(cur),band=Math.max(2,dvSd(cur,sd*1.3));return {k,l,cur,lo:Math.max(dv(20),mid-band),hi:Math.min(dv(80),mid+band)};});
  const estimate=d.v||(()=>{const x=fCandMix(p,I,sd,fCandCur(p,I,sd)),mid=dv(x.m),band=dvSd(x.m,x.ms*1.3);return {lo:Math.max(dv(20),mid-band),hi:Math.min(dv(80),mid+band)};})();return {known:true,keys,tools,overall:estimate};
}
function ovAbilityCard(d,report){
  const S=report||ovScoutData(d),rows=S.keys.map(([k,l])=>{const v=S.tools.find(t=>t.k===k);return v?`<div class="ov-ability" data-tool="${k}"><span>${l}${hiI(attrHelp(l))}</span><b>${v.lo}~${v.hi}</b><span class="ov-ability-bar"><i style="width:${clamp((v.cur-20)/60*100,0,100).toFixed(1)}%"></i></span></div>`:`<div class="ov-ability unknown" data-tool="${k}"><span>${l}</span><b class="muted">미확인</b><span class="ov-ability-bar"></span></div>`;}).join('');
  const radar=S.known?radarSVG(S.tools.map(v=>[v.l,v.cur,v.cur,`${v.lo}~${v.hi}`]),false,true,()=>'',false):'<div class="ov-radar-unknown"><b>능력 미확인</b><span>공개 기록을 확인하고 관찰을 이어가세요.</span></div>';
  return `<section class="ov-abilities"><div class="ov-ability-head"><h3>능력·스카우트 보고</h3><span class="small muted">${S.known?'스카우트 추정 · '+(dv20()?'20–80':'100점'):'공개 기록만 확인'}</span></div><div class="ov-ability-body"><div class="ov-player-radar">${radar}</div><div class="ov-ability-grid${d.isP?' pitcher':''}">${rows}</div></div></section>`;
}
/* KBO willingness (owner 11-25): public situation only, same value for every club; drives inquiry, ask and package floor. */
function ovWillH(e){ let W=null; try{ W=kboWillOf(e); }catch(x){} if(!W)return ''; const inj=e.ij&&e.ij.y>=G.year-1?`${e.ij.y}년 부상 약 ${e.ij.d||0}일 결장`:'최근 큰 부상 없음';
  return `<section class="ov-card-section ov-will" data-kbo-will="${W.v}"><h3>한국행 의향${hiI('나이·소속 수준·강등·승격 경쟁·부상·부진·계약 상태·명성처럼 공개된 상황으로 본 한국행 관심입니다. 모든 구단에 같은 값이고, 관심이 낮으면 요구액이 오르고 협상 기준도 높아집니다. 관심 없음이면 문의할 수 없습니다.')}</h3><div class="ov-will-head"><span class="pill ${W.cls}">${esc(W.l)}</span><span class="ov-will-bar" aria-hidden="true"><i style="width:${W.v}%"></i></span><b>${W.v}</b><span class="small muted">${esc(inj)}</span></div><ul class="ov-will-why">${W.why.slice(0,6).map(([t,d])=>`<li class="${d>0?'up':'down'}"><b>${d>0?'+':'−'}${Math.abs(d)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>`; }
function ovPlayerSheet(id){
  const d=ovPlayerData(id);if(!d)return ovCardShell('해외 선수','선수 정보',emptyState('선수 기록을 찾을 수 없습니다.'));
  const {t,e,lines,isP}=d,S=ovScoutData(d),last=lines[lines.length-1],club=OVL_C[d.lg]&&Number.isInteger(d.c)?ovqTeamBtn(d.lg,d.c,ovlNm(d.lg,d.c)):esc(ovsLvlL(last?.lvl||e.l||d.lg));
  const overall=S.overall?`${S.overall.lo}~${S.overall.hi}`:'미확인',contract=e.ret||e.out?'이전 소속 당시 계약 기록':e.ct?wpsCtTxt(e,Number.isFinite(e.ct.amt)?(d.K??55):Math.min(d.K??0,54)):t.k==='mkt'?'외국인 시장 협상 가능':'계약 정보 없음';
  const hero=`<section class="ov-player-hero" data-player-id="${esc(String(e.i))}">${ovPortrait(e,true)}<div><span class="eyebrow">${esc(OVL_LBL[d.lg]||'해외 리그')} · ${esc(d.pos)}${e.ret?' · 은퇴':e.out?' · 이전 소속':''}</span><h3>${esc(e.n)}</h3><p>${Number.isFinite(e.a)?e.a+'세':''}${e.na?' · '+esc(e.na):''}</p><p>${club}</p><div class="ov-player-overall"><span>종합 추정</span><b>${overall}</b><small>잠재력 미확인</small></div></div></section>`;
  const report=`<section class="ov-card-section"><h3>계약·관찰</h3><div class="ov-card-report">${d.v?wpsEstH(d.v):''}<span>${esc(contract)}</span></div><p class="small muted">${e.ret||e.out?'이전 소속의 보관 기록입니다. ':''}${S.known?'능력과 종합 평가는 스카우트 추정 범위입니다.':'이름·소속·시즌 기록은 공개 정보입니다. 능력 평가는 관찰 자료가 더 필요합니다.'}</p>${t.k==='wps'?`<div class="ov-card-flags">${wpsFlagH(e)}</div>${wpsDeepH(e,d.v)}`:''}</section>`;
  const records=`<section class="ov-card-section"><h3>시즌 기록</h3>${wpsHistT({P:isP,lg:d.lg},lines)}</section>`,will=t.k==='wps'&&!e.ret&&!e.out?ovWillH(e):'';
  const back=OVL_C[d.lg]&&Number.isInteger(d.c)?`<button class="btn" data-a="ovlClub" data-v="${d.lg}:${d.c}">구단 선수단</button>`:'',actions=t.k==='wps'&&!e.ret&&!e.out?ovqRowActs(e.i):t.k!=='wps'?ovqRowActs(e.i):'';
  return ovCardShell(e.n,'해외 선수',hero+ovAbilityCard(d,S)+will+report+records+`<div class="ov-card-actions">${back}${ovReturnActions(d)}${actions}${t.k==='wps'&&!e.ret&&!e.out?`<p class="small muted keep">${!ovqRosterWhy(e)?`요구 총액 약 ${usdT(ovqRosterQuote(e))} · ${e.fa||e.ct.y<=0?'FA':`원 구단 무상 방출 동의 · ${dmd(e.kop.end)}까지`} · 이적료 없음. `:''}FA와 원 구단의 해외 이적 검토 기간이 열린 트리플A 마이너 계약 선수를 직접 문의할 수 있습니다. 관찰 중인 선수의 기회가 열리면 소식으로 알려 드립니다. 보장 계약의 유료 바이아웃은 지원하지 않습니다.</p>`:''}</div>`,'ov-player-card');
}
function ovClubPlayers(lg,c,y){
  const rows=new Map(),current=y===G.year,match=h=>h&&h.y===y&&h.lvl!=='NPB 2군'&&ovlKey(h.lvl)===lg&&h.c===c;
  const add=(base,lines,active)=>{if(current&&!active)return;const parts=lines.flatMap(l=>ovsParts(l).map(h=>ovpFill({...h,y:l.y,lvl:h.lvl??h.l??l.lvl??l.l},!!base.isP))).filter(match);if(!current&&!parts.length)return;
    let h=parts[0]||null;if(parts.length>1){h={...h};for(const k of ['g','pa','ab','h','d','tr','hr','r','rbi','sb','cs','bb','hbp','sf','so','outs','er','w','l','sv','hld']){if(parts.every(x=>Number.isFinite(x[k])))h[k]=parts.reduce((n,x)=>n+x[k],0);else delete h[k];}}
    rows.set(String(base.id),{...base,lvl:lg,h});};
  /* A current roster follows affiliation, not an earlier stint in the same year's statistics. */
  for(const a of G.abroad||[]){const d=ovPlayerData(a.id),lines=[...(a.lines||[])],cur=!a.back&&a.end==null?ovqLine(a):null;if(cur?.live&&!lines.includes(cur))lines.push(cur);add({id:a.id,abr:1,name:a.name,pos:a.pos||d?.pos,posKey:d?.e.P?d.e.ro:d?.e.ps,isP:!!a.isP,age:d?.e.a??a.age},lines,!a.back&&a.end==null&&ovlKey(a.lg)===lg&&a.ci===c);}
  for(const id of new Set([...(G.fmarket||[]),...(G.fwatch||[]).map(w=>w.id)])){const p=G.players[id];if(!p||p.team!=null||!p.foreign)continue;const d=ovPlayerData(id);if(!d)continue;add({id:p.id,name:p.name,pos:posLabel(p),posKey:p.isP?p.role:p.pos,isP:!!p.isP,age:p.age},d.lines,d.lines.some(match));}
  for(const e of G.ovp?.L||[]){const d=ovPlayerData(e.i);if(!d)continue;add({id:e.i,pool:1,name:e.n,pos:d.pos,posKey:e.P?e.ro:e.ps,isP:d.isP,age:e.a},d.lines,d.lg===lg&&d.c===c);}
  const W=ovPublicRows(),extras=typeof ovrRoster==='function'?ovrRoster(lg,c,y):[],archive=current?[]:(G.ovr?.A||[]);for(const e of [...W,...extras,...archive])add({id:e.i,wps:1,name:e.n,pos:wpsPos(e),posKey:e.P?e.ro:e.ps,isP:!!e.P,age:e.a},ovClubPublicLines(e),!e.ret&&!e.out&&e.lg===lg&&e.c===c);
  return [...rows.values()].sort((a,b)=>Number(a.isP)-Number(b.isP)||a.name.localeCompare(b.name,'ko'));
}
/* Preserve missing public fields as missing; the player-card normalizer pads them with zero. */
function ovClubPublicLines(e){const out=(e.L||[]).map(l=>({...l,lvl:l.lvl??l.l})),f=ovlFrac(G.year);if(e.cu&&e.cu.y===G.year&&f>0){const h=ovrObserved(e,f);out.push({...h,y:e.cu.y,lvl:h.lvl??h.l});}return out;}
function ovReturnActions(d){if(d.t.k==='wps'&&d.e.toKbo!=null&&G.players[d.e.i])return `<button class="btn" data-a="player" data-v="${d.e.i}">국내 리그 선수 정보</button>`;if(d.t.k!=='abr')return '';const a=d.t.a,p=G.players[a.id];let buttons=typeof pgRecBtn==='function'?pgRecBtn(a.id,p?'국내 선수 정보':'국내 시절 기록'):'';if(!a.back||a.foreign||a.cand||!p||p.team!=null)return buttons;if(p.retAsk&&p.retFrom===G.user){const e=(G.evs||[]).find(e=>e.k==='ovsback'&&!e.done&&e.data?.pid===p.id);if(e?.mid!=null)buttons+=`<button class="btn" data-a="openMail" data-v="${e.mid}">복귀 협상</button>`;}else if(!p.retAsk&&p.freeSince!=null)buttons+='<button class="btn" data-a="go" data-v="transfer:free">영입 협상</button>';return buttons;}
/* Public coach roles never reveal hidden fitness, morale or potential. */
function ovClubRosterPerson(p,y){
  const d=ovPlayerData(p.id),e=d?.e||{i:p.id,n:p.name},S=y===G.year&&d?ovScoutData(d):null;
  return {...p,d,e,S,displayAge:y===G.year?(p.age??e.a):null};
}
function ovClubRosterName(p,compact=false){
  return `<button type="button" class="ov-public-player${compact?' compact':''}" data-a="ovlPlayer" data-v="${esc(String(p.id))}" aria-label="${esc(p.name)} 선수 정보">${ovPortrait(p.e,false)}<span><b>${esc(p.name)}</b>${compact?'':`<small>${esc(p.e.na||'국적 —')} · ${esc(p.pos||'포지션 —')}</small>`}</span></button>`;
}
function ovClubRosterStat(p,key){
  const h=p.h,has=(...keys)=>!!h&&keys.every(k=>Number.isFinite(h[k])),n=k=>has(k)?h[k]:'—';
  if(key==='avg')return has('ab','h')&&h.ab>0?fmt3(h.h/h.ab):'—';
  if(key==='ops')return has('ab','h','d','tr','hr','bb','hbp','sf')&&h.ab>0?fmt3(bRate(h).ops):'—';
  if(key==='ip')return has('outs')?ipStr(h.outs):'—';
  if(key==='era')return has('outs','er')&&h.outs>0?pRate(h).era.toFixed(2):'—';
  if(key==='whip')return has('outs','h','bb')&&h.outs>0?pRate(h).whip.toFixed(2):'—';
  return n(key);
}
/* Current-season depth groups from the club's public weekly lineup: 9 batters + 5 rotation + 4 leading relievers = 주전; other age<=23 = 유망주; rest 백업·불펜. */
function ovClubTiers(lg,c){const L=ovrClubLineup(lg,c),reg=new Set([...L.batting,...L.rotation,...L.bullpen.slice(0,4)].map(r=>String(r.id)));return p=>reg.has(String(p.id))?0:Number.isFinite(p.displayAge)&&p.displayAge<=23?2:1;}
function ovClubRosterList(players,kind,view,y,tierOf){
  const mixed=kind==='all',pit=kind==='P',stats=mixed?[['g','경기'],['mixedWork','타율 / 이닝'],['mixedPower','홈런 / ERA'],['mixedLast','OPS / 삼진']]:pit?[['g','경기'],['ip','이닝'],['w','승'],['l','패'],['era','ERA'],['whip','WHIP'],['so','삼진'],['sv','세이브']]:[['g','경기'],['pa','타석'],['avg','타율'],['hr','홈런'],['rbi','타점'],['sb','도루'],['ops','OPS']];
  const tools=pit?[['stf','구위'],['ctl','제구'],['sta','스태미나']]:[['con','컨택'],['pow','파워'],['eye','선구안'],['spd','주루'],['def','수비']],extra=view==='tools'?tools:view==='bio'?[['nationality','국적'],['hands','투타']]:stats;
  const value=(p,k)=>{if(k==='nationality')return esc(p.e.na||'—');if(k==='hands')return esc((p.e.th||'—')+'투 '+(p.e.bt||'—')+'타');if(view==='tools'){const t=p.S?.tools.find(t=>t.k===k);return t?`<span class="ov-public-rating">${t.lo}~${t.hi}</span>`:'<span class="muted">—</span>';}
    const keys={mixedWork:p.isP?'ip':'avg',mixedPower:p.isP?'era':'hr',mixedLast:p.isP?'so':'ops'};return ovClubRosterStat(p,keys[k]||k);};
  return `<div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="${y}년 공개 선수단 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th scope="col">선수</th><th scope="col">포지션</th><th scope="col">나이</th><th scope="col">종합 추정</th>${extra.map(([,l])=>`<th scope="col">${l}</th>`).join('')}</tr></thead>${(()=>{const row=p=>`<tr data-ov-player="${esc(String(p.id))}"><td>${ovClubRosterName(p)}</td><td><span class="pp">${esc(p.pos||'—')}</span></td><td>${Number.isFinite(p.displayAge)?p.displayAge:'—'}</td><td>${p.S?.overall?`<span class="ov-public-rating">${p.S.overall.lo}~${p.S.overall.hi}</span>`:'<span class="muted">—</span>'}</td>${extra.map(([k])=>`<td>${value(p,k)}</td>`).join('')}</tr>`,empty=`<tbody><tr><td colspan="${extra.length+4}" class="muted">조건에 맞는 선수가 없습니다.</td></tr></tbody>`;
    if(!players.length)return empty;if(!tierOf)return `<tbody>${players.map(row).join('')}</tbody>`;
    return [['주전','선발 타순 9명 · 로테이션 5명 · 주요 불펜 4명'],['백업·불펜','벤치·불펜 뎁스'],['유망주','23세 이하']].map(([t,sub],k)=>{const L=players.filter(p=>tierOf(p)===k);return L.length?`<tbody class="ov-tier" data-ov-tier="${k}"><tr class="ov-tier-row"><th colspan="${extra.length+4}" scope="rowgroup">${t} <span>${L.length}명 · ${sub}</span></th></tr>${L.map(row).join('')}</tbody>`:'';}).join('');})()}</table></div>`;
}
function ovClubRosterComposition(players,kind){
  const known=['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'],key=p=>p.isP?(['SP','RP'].includes(p.posKey)?p.posKey:'?'):known.includes(p.posKey)?p.posKey:'?',groups=Object.fromEntries([...known,'?'].map(k=>[k,players.filter(p=>key(p)===k)]));
  const positions=kind==='P'?['SP','RP']:kind==='B'?known.slice(0,9):known,labels={SP:'선발투수',RP:'불펜투수','?':'포지션 미확인'},label=k=>labels[k]||POSK[k]||k;
  const point={CF:[50,11],LF:[17,24],RF:[83,24],SS:[34,45],'2B':[66,45],'3B':[16,65],'1B':[84,65],C:[50,88],DH:[15,88]},node=k=>{const L=groups[k];return `<div class="ov-public-field-node" style="left:${point[k][0]}%;top:${point[k][1]}%"><button type="button" class="ov-public-position" data-a="ovClubPos" data-v="${k}" aria-label="${label(k)} ${L.length}명 보기"><b>${label(k)}</b><span>${L.length}명</span></button>${L.slice(0,2).map(p=>`<button type="button" class="lnk ov-public-field-name" data-a="ovlPlayer" data-v="${esc(String(p.id))}">${esc(p.name)}</button>`).join('')||'<span class="muted">—</span>'}${L.length>2?`<small>외 ${L.length-2}명</small>`:''}</div>`;};
  const field=`<div class="ov-public-field-scroll" role="region" tabindex="0" aria-label="공개 포지션으로 추린 배치도"><div class="ov-public-field"><svg viewBox="0 0 600 440" aria-hidden="true"><path d="M300 410 35 180 A330 330 0 0 1 565 180Z" fill="var(--grass,#173b2b)"/><path d="m300 385 150-135-150-135-150 135Z" fill="var(--dirt,#73563a)"/><path d="m300 350 115-100-115-100-115 100Z" fill="var(--grass2,#28553b)"/><circle cx="300" cy="274" r="15" fill="var(--dirt,#73563a)"/></svg>${kind==='P'?`<div class="ov-public-pitch-summary"><b>투수 역할 구성</b><span>선발 ${groups.SP.length}명 · 불펜 ${groups.RP.length}명</span><small>로테이션·보직 순서 —</small></div>`:known.slice(0,9).map(node).join('')}</div></div>`;
  const depth=positions.concat(groups['?'].length?['?']:[]).map(k=>`<section class="ov-public-depth-group"><h4>${label(k)} <span>${groups[k].length}명</span></h4>${groups[k].map(p=>`<div class="ov-public-depth-row">${ovClubRosterName(p,true)}<span>${p.isP?ovClubRosterStat(p,'ip')+'이닝':ovClubRosterStat(p,'pa')+'타석'}</span></div>`).join('')||'<p class="muted">—</p>'}</section>`).join('');
  return `<p class="small muted ov-public-composition-note">공개 포지션으로 추린 구성입니다. 이름순이며 실제 선발 명단·타순·깊이 순서는 확인되지 않았습니다.</p><div class="ov-public-composition">${field}<div class="ov-public-depth" role="region" tabindex="0" aria-label="포지션별 선수 명단">${depth}</div></div>`;
}
function ovClubRosterLineup(players,kind,lg,c,y){
  if(y!==G.year)return emptyState('실제 선발 명단은 현재 시즌만 확인할 수 있습니다. 지난 시즌은 구단 기록과 포지션 구성을 확인하세요.');
  const L=ovrClubLineup(lg,c),people=new Map(players.map(p=>[String(p.id),p])),group=(title,rows)=>`<section class="ov-public-depth-group"><h4>${title}</h4>${rows.map(r=>{const p=people.get(String(r.id));return p?`<div class="ov-public-depth-row"><b>${r.order?r.order+'번':esc(r.role)}</b>${ovClubRosterName(p,true)}<span>${esc(r.pos?POSK[r.pos]||r.pos:p.pos)}</span></div>`:'';}).join('')||'<p class="muted">명단 없음</p>'}</section>`;
  return `<p class="small muted">구단이 매주 정하는 기본 선발 타순·투수 보직입니다. 능력은 관찰한 범위만 표시하며, 승격·강등·트레이드도 같은 선수 번호로 이어집니다.</p><div class="ov-public-depth" data-overseas-lineup="${lg}:${c}">${kind!=='P'?group('선발 타순',L.batting):''}${kind!=='B'?group('선발 로테이션',L.rotation)+group('불펜 보직',L.bullpen):''}</div>`;
}
function ovClubSheet(value){
  const [lg,rawC,rawY]=String(value).split(':'),c=Number(rawC),years=OVL_C[lg]&&G.ovl?.[lg]?ovlYears(lg):[];
  if(!OVL_C[lg]||!Number.isInteger(c)||c<0||c>=OVL_C[lg].length)return ovCardShell('해외 구단','구단 정보',emptyState('구단을 찾을 수 없습니다.'));
  const requested=Number(rawY),y=Number.isInteger(requested)&&requested>0&&requested<=G.year?requested:(years[0]??G.year),r=ovlTeamRec(lg,c,y),players=ovClubPlayers(lg,c,y),saved=UI.ovClubFilter?.key===lg+':'+c?UI.ovClubFilter:{},f={kind:'B',pos:'all',view:'record',layout:'list',...saved};
  const shown=players.filter(p=>(f.kind==='all'||p.isP===(f.kind==='P'))&&(f.pos==='all'||p.posKey===f.pos||p.isP&&p.pos===f.pos)).map(p=>ovClubRosterPerson(p,y));
  const facts=r?`<dl class="ov-card-facts"><div><dt>시즌</dt><dd>${y}${r.live?' · 진행 중':''}</dd></div><div><dt>소속</dt><dd>${esc(r.dn)}</dd></div><div><dt>순위</dt><dd>${r.rk}위</dd></div><div><dt>성적</dt><dd>${r.w}승 ${r.l}패</dd></div></dl>`:emptyState(`${y}년 구단 성적은 보관되어 있지 않습니다.`);
  const titles=(G.ovl?.[lg]?.h||[]).filter(h=>h.ch===c).map(h=>h.y),affiliates=lg==='AAA'?`<p class="small">미국 프로야구 ${ovqTeamBtn('MLB',c,ovlNm('MLB',c))} 산하</p>`:lg==='MLB'?`<p class="small">트리플A ${ovqTeamBtn('AAA',c,ovlNm('AAA',c))}</p>`:'';
  const select=(label,action,opts,current)=>`<label><span>${label}</span><select data-list-action="${action}" aria-label="${label}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(current)?' selected':''}>${esc(String(l))}</option>`).join('')}</select></label>`;
  const seg=`<div class="seg ov-public-kind" role="group" aria-label="타자·투수">${[['B','타자'],['P','투수'],['all','전체']].map(([k,l])=>`<button type="button" data-a="ovClubKind" data-v="${k}" class="${f.kind===k?'on':''}" aria-pressed="${f.kind===k}">${l} <span>${players.filter(p=>k==='all'||p.isP===(k==='P')).length}</span></button>`).join('')}</div>`;
  const opts=(f.kind==='P'?['SP','RP']:f.kind==='B'?['C','1B','2B','3B','SS','LF','CF','RF','DH']:['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP']).map(p=>[p,POSK[p]||(p==='SP'?'선발':'불펜')]);
  const filters=`<div class="ov-roster-filters ov-public-filters">${seg}<div class="ov-public-selects">${select('포지션','ovClubPos',[['all','전체 포지션'],...opts],f.pos)}${select('시즌','ovClubYear',[...new Set([G.year,...years,y])].sort((a,b)=>b-a).map(y=>[y,y+'년']),y)}${select('열 구성','ovClubView',[['record','공개 시즌 기록'],['tools','스카우트 추정'],['bio','선수 정보']],f.view)}${select('보기','ovClubLayout',[['list','선수 명단'],['lineup','기본 선발·보직'],['composition','포지션 구성']],f.layout)}</div></div>`;
  const list=f.layout==='lineup'?ovClubRosterLineup(players.map(p=>ovClubRosterPerson(p,y)),f.kind,lg,c,y):f.layout==='composition'?ovClubRosterComposition(shown,f.kind):ovClubRosterList(shown,f.kind,f.view,y,y===G.year?ovClubTiers(lg,c):null),note=`<p class="small muted ov-public-note">${y===G.year?'현재 소속 기준 · 기록은 선택한 시즌·구단 몫입니다.':'해당 시즌·구단의 보관 기록 · 당시 나이·능력 자료는 —로 표시합니다.'} 공개되지 않은 정보는 —입니다.${y===G.year?' 능력은 스카우트 추정 범위입니다.':''}</p>`;
  const body=`<div class="ov-public-club-summary">${facts}${affiliates}<p class="small muted">${titles.length?'우승 · '+titles.join(', '):'보관된 우승 기록이 없습니다.'}</p></div><section class="ov-card-section ov-public-roster"><h3>${y} 선수단 <span class="small muted">전체 ${players.length}명 · 표시 ${shown.length}명</span></h3>${filters}${note}${list}</section><div class="ov-card-actions"><button class="btn" data-a="ovlTeam" data-v="${lg}:${c}:${y}">리그 순위 보기</button></div>`;
  return ovCardShell(ovlNm(lg,c),`${OVL_LBL[lg]} · 구단 정보`,body,'ov-club-card');
}
Object.assign(A,{
  ovlPlayer(v){if(!ovPlayerData(v))return toast('선수를 찾을 수 없습니다.');ovCardOpen('ovp:'+String(v));},
  ovlClub(v){ovCardOpen('ovc:'+String(v));},
  ovlPerson(v){String(v).startsWith('abr:')?A.ovlPlayer(String(v).slice(4)):ovCardOpen(String(v));},
  ovClubKind(v){ovClubRosterFilter('kind',['all','B','P'].includes(v)?v:'B',true);},
  ovClubPos(v){ovClubRosterFilter('pos',['all','C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'].includes(v)?v:'all');},
  ovClubView(v){ovClubRosterFilter('view',['record','tools','bio'].includes(v)?v:'record');},
  ovClubLayout(v){ovClubRosterFilter('layout',['composition','lineup'].includes(v)?v:'list');},
  ovClubYear(v){const y=Number(v);if(!Number.isInteger(y)||y<1||y>G.year)return;const key=String(UI.person||'').slice(4).split(':').slice(0,2).join(':');UI.person='ovc:'+key+':'+y;if(UI.ovCardTrail)UI.ovCardTrail.current=UI.person;renderSheet();document.querySelector('.ov-club-card [data-list-action="ovClubYear"]')?.focus({preventScroll:true});}
});
function ovClubRosterFilter(k,v,resetPos=false){
  if(!String(UI.person||'').startsWith('ovc:'))return;const key=String(UI.person).slice(4).split(':').slice(0,2).join(':');
  UI.ovClubFilter={kind:'B',pos:'all',view:'record',layout:'list',...(UI.ovClubFilter?.key===key?UI.ovClubFilter:{}),key,[k]:v,...(resetPos?{pos:'all'}:{})};renderSheet();
  const a={kind:'ovClubKind',pos:'ovClubPos',view:'ovClubView',layout:'ovClubLayout'}[k];document.querySelector(`.ov-club-card ${k==='kind'?`[data-a="${a}"][data-v="${v}"]`:`[data-list-action="${a}"]`}`)?.focus({preventScroll:true});
}
