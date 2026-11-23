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
function ovPortraitSheet(){if(ovPortraitSheet.src)return ovPortraitSheet.src;let src=FACE17.s256;if(src.startsWith('data:')&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'&&typeof atob==='function')try{const data=src.split(',')[1],bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));src=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));}catch(x){}return ovPortraitSheet.src=src;}
function ovPortrait(e,big){
  const name=e.n||e.name||'선수',a=(G.abroad||[]).find(a=>String(a.id)===String(e.i));let p=G.players[e.i]||a?.fr;if(!p&&a?.pj)try{p=JSON.parse(a.pj);}catch(x){}
  let src=p?.img||G.cimg?.['p:'+e.i],address=null;
  if(!src&&!G.f6off&&typeof faceCut==='function'){
    const am=G.fam?.[e.i],c=G.f6?.[e.i],tid=p?.team??a?.from??(p?.hist||[]).filter(h=>h.t!=null).slice(-1)[0]?.t;
    if(G.f17?.[e.i]!=null)address={s:'f17',c:G.f17[e.i]};
    else if(am?.k==='21'&&p&&typeof amVar==='function'){const t=amVar(p);if(t)address={s:'am',t,c:am.c};}
    else if(c!=null&&tid!=null&&typeof f6T==='function'&&f6T(tid)!=null)address={s:'p',t:f6T(tid),c};
    if(address)src=faceCut(address,!!big)||faceCut(address,false);
  }
  if(src)return `<span class="ov-player-portrait${big?' big':''}" role="img" aria-label="${esc(name)} 사진"><img class="av ov-portrait-native" src="${src}" alt="" decoding="async"></span>`;
  if(G.f6off||typeof FACE17==='undefined')return `<span class="av ini${big?' big':''}">${esc(name.slice(0,1))}</span>`;
  const asia=['jp','tw','kr'].includes(e.o)||/일본|대만|대한민국|한국/.test(e.na||''),nations=typeof F17N!=='undefined'?F17N[e.na]||[]:[],all=FACE17.ids.map((x,i)=>i).filter(i=>!!FACE17.ids[i].q===asia),match=all.filter(i=>nations.includes(FACE17.ids[i].n)),pool=match.length?match:all;
  const stored=G.f17?.[e.i],c=stored!=null&&FACE17.ids[stored]?stored:pool.slice().sort((a,b)=>Math.abs(FACE17.ids[a].a-(e.a||28))-Math.abs(FACE17.ids[b].a-(e.a||28))||hn('ovPortrait'+a,e.i)-hn('ovPortrait'+b,e.i))[0];
  if(c==null)return `<span class="av ini">${esc(name.slice(0,1))}</span>`;const pitch=typeof FACE6!=='undefined'&&FACE6.pitch?.[256]||256,off=typeof FACE6!=='undefined'&&FACE6.off||0,crop=228,x=c%10*pitch+off+14,y=Math.floor(c/10)*pitch+off+14;
  return `<span class="ov-player-portrait${big?' big':''}" role="img" aria-label="${esc(name)} 사진"><img class="av ov-portrait-sheet" src="${ovPortraitSheet()}" alt="" style="width:${pitch*10/crop*100}%;left:${-x/crop*100}%;top:${-y/crop*100}%" decoding="async"></span>`;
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
function ovPlayerSheet(id){
  const d=ovPlayerData(id);if(!d)return ovCardShell('해외 선수','선수 정보',emptyState('선수 기록을 찾을 수 없습니다.'));
  const {t,e,lines,isP}=d,S=ovScoutData(d),last=lines[lines.length-1],club=OVL_C[d.lg]&&Number.isInteger(d.c)?ovqTeamBtn(d.lg,d.c,ovlNm(d.lg,d.c)):esc(ovsLvlL(last?.lvl||e.l||d.lg));
  const overall=S.overall?`${S.overall.lo}~${S.overall.hi}`:'미확인',contract=e.ret||e.out?'이전 소속 당시 계약 기록':e.ct?wpsCtTxt(e,Number.isFinite(e.ct.amt)?(d.K??55):Math.min(d.K??0,54)):t.k==='mkt'?'외국인 시장 협상 가능':'계약 정보 없음';
  const hero=`<section class="ov-player-hero" data-player-id="${esc(String(e.i))}">${ovPortrait(e,true)}<div><span class="eyebrow">${esc(OVL_LBL[d.lg]||'해외 리그')} · ${esc(d.pos)}${e.ret?' · 은퇴':e.out?' · 이전 소속':''}</span><h3>${esc(e.n)}</h3><p>${Number.isFinite(e.a)?e.a+'세':''}${e.na?' · '+esc(e.na):''}</p><p>${club}</p><div class="ov-player-overall"><span>종합 추정</span><b>${overall}</b><small>잠재력 미확인</small></div></div></section>`;
  const report=`<section class="ov-card-section"><h3>계약·관찰</h3><div class="ov-card-report">${d.v?wpsEstH(d.v):''}<span>${esc(contract)}</span></div><p class="small muted">${e.ret||e.out?'이전 소속의 보관 기록입니다. ':''}${S.known?'능력과 종합 평가는 스카우트 추정 범위입니다.':'이름·소속·시즌 기록은 공개 정보입니다. 능력 평가는 관찰 자료가 더 필요합니다.'}</p>${t.k==='wps'?`<div class="ov-card-flags">${wpsFlagH(e)}</div>${wpsDeepH(e,d.v)}`:''}</section>`;
  const records=`<section class="ov-card-section"><h3>시즌 기록</h3>${wpsHistT({P:isP,lg:d.lg},lines)}</section>`;
  const back=OVL_C[d.lg]&&Number.isInteger(d.c)?`<button class="btn" data-a="ovlClub" data-v="${d.lg}:${d.c}">구단 선수단</button>`:'',actions=t.k==='wps'&&!e.ret&&!e.out?ovqBtns(e.i):t.k!=='wps'?ovqRowActs(e.i):'';
  return ovCardShell(e.n,'해외 선수',hero+ovAbilityCard(d,S)+report+records+`<div class="ov-card-actions">${back}${ovReturnActions(d)}${actions}${t.k==='wps'&&!e.ret&&!e.out?'<p class="small muted">해외 구단 소속 선수는 관찰 명단에 등록할 수 있습니다.</p>':''}</div>`,'ov-player-card');
}
function ovClubPlayers(lg,c,y){
  const rows=new Map(),current=y===G.year,match=h=>h&&h.y===y&&h.lvl!=='NPB 2군'&&ovlKey(h.lvl)===lg&&h.c===c;
  const add=(base,lines,active)=>{if(current){if(active){const h=lines.find(match)||null;rows.set(String(base.id),{...base,lvl:lg,h});}}else for(const h of lines)if(match(h))rows.set(String(base.id),{...base,lvl:h.lvl,h});};
  /* A current roster follows affiliation, not an earlier stint in the same year's statistics. */
  for(const a of G.abroad||[]){const d=ovPlayerData(a.id),lines=[...(a.lines||[])],cur=!a.back&&a.end==null?ovqLine(a):null;if(cur?.live&&!lines.includes(cur))lines.push(cur);const parts=lines.flatMap(l=>ovsParts(l).map(h=>({...h,y:l.y})));add({id:a.id,abr:1,name:a.name,pos:a.pos||d?.pos,posKey:d?.e.P?d.e.ro:d?.e.ps,isP:!!a.isP,age:d?.e.a??a.age},parts,!a.back&&a.end==null&&ovlKey(a.lg)===lg&&a.ci===c);}
  for(const id of new Set([...(G.fmarket||[]),...(G.fwatch||[]).map(w=>w.id)])){const p=G.players[id];if(!p||p.team!=null||!p.foreign)continue;const d=ovPlayerData(id);if(!d)continue;add({id:p.id,name:p.name,pos:posLabel(p),posKey:p.isP?p.role:p.pos,isP:!!p.isP,age:p.age},d.lines,d.lines.some(match));}
  for(const e of G.ovp?.L||[]){const d=ovPlayerData(e.i);if(!d)continue;add({id:e.i,pool:1,name:e.n,pos:d.pos,posKey:e.P?e.ro:e.ps,isP:d.isP,age:e.a},d.lines,d.lg===lg&&d.c===c);}
  const W=ovPublicRows(),extras=typeof ovrRoster==='function'?ovrRoster(lg,c,y):[];for(const e of [...W,...extras])add({id:e.i,wps:1,name:e.n,pos:wpsPos(e),posKey:e.P?e.ro:e.ps,isP:!!e.P,age:e.a},wpsLines(e),!e.ret&&!e.out&&e.lg===lg&&e.c===c);
  return [...rows.values()].sort((a,b)=>Number(a.isP)-Number(b.isP)||a.name.localeCompare(b.name,'ko'));
}
function ovReturnActions(d){if(d.t.k!=='abr')return '';const a=d.t.a,p=G.players[a.id];let buttons=typeof pgRecBtn==='function'?pgRecBtn(a.id,p?'국내 선수 정보':'국내 시절 기록'):'';if(!a.back||a.foreign||a.cand||!p||p.team!=null)return buttons;if(p.retAsk&&p.retFrom===G.user){const e=(G.evs||[]).find(e=>e.k==='ovsback'&&!e.done&&e.data?.pid===p.id);if(e?.mid!=null)buttons+=`<button class="btn" data-a="openMail" data-v="${e.mid}">복귀 협상</button>`;}else if(!p.retAsk&&p.freeSince!=null)buttons+='<button class="btn" data-a="go" data-v="transfer:free">영입 협상</button>';return buttons;}
function ovClubSheet(value){
  const [lg,rawC,rawY]=String(value).split(':'),c=Number(rawC),years=OVL_C[lg]&&G.ovl?.[lg]?ovlYears(lg):[];
  if(!OVL_C[lg]||!Number.isInteger(c)||c<0||c>=OVL_C[lg].length)return ovCardShell('해외 구단','구단 정보',emptyState('구단을 찾을 수 없습니다.'));
  const requested=Number(rawY),y=Number.isInteger(requested)&&requested>0&&requested<=G.year?requested:(years[0]??G.year),r=ovlTeamRec(lg,c,y),players=ovClubPlayers(lg,c,y),f=UI.ovClubFilter?.key===lg+':'+c?UI.ovClubFilter:{kind:'all',pos:'all'};
  const shown=players.filter(p=>(f.kind==='all'||p.isP===(f.kind==='P'))&&(f.pos==='all'||p.posKey===f.pos||p.isP&&p.pos===f.pos));
  const facts=r?`<dl class="ov-card-facts"><div><dt>시즌</dt><dd>${y}${r.live?' · 진행 중':''}</dd></div><div><dt>소속</dt><dd>${esc(r.dn)}</dd></div><div><dt>순위</dt><dd>${r.rk}위</dd></div><div><dt>성적</dt><dd>${r.w}승 ${r.l}패</dd></div></dl>`:emptyState(`${y}년 구단 성적은 보관되어 있지 않습니다.`);
  const titles=(G.ovl?.[lg]?.h||[]).filter(h=>h.ch===c).map(h=>h.y),affiliates=lg==='AAA'?`<p class="small">MLB ${ovqTeamBtn('MLB',c,ovlNm('MLB',c))} 산하</p>`:lg==='MLB'?`<p class="small">트리플A ${ovqTeamBtn('AAA',c,ovlNm('AAA',c))}</p>`:'';
  const select=(label,action,opts,current)=>`<label><span>${label}</span><select data-list-action="${action}">${opts.map(([v,l])=>`<option value="${v}"${String(v)===String(current)?' selected':''}>${l}</option>`).join('')}</select></label>`;
  const filters=`<div class="ov-roster-filters">${select('선수','ovClubKind',[['all','전체'],['B','타자'],['P','투수']],f.kind)}${select('포지션','ovClubPos',[['all','전체'],...['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'].map(p=>[p,POSK[p]||(p==='SP'?'선발':'불펜')])],f.pos)}${select('시즌','ovClubYear',[...new Set([G.year,...years,y])].sort((a,b)=>b-a).map(y=>[y,y]),y)}</div>`;
  const cells=p=>{const h=p.h;if(!h)return ['—','—','—','—'];if(p.isP){const z=pRate(h);return [h.g||0,ipStr(h.outs||0),h.outs?z.era.toFixed(2):'—',h.so||0];}const z=bRate(h);return [h.g||0,fmt3(z.avg),h.hr||0,fmt3(z.ops)];};
  const list=`<div class="ov-roster-scroll"><table class="tbl ov-roster-table"><thead><tr><th>선수</th><th>포지션</th><th>나이</th><th>종합 추정</th><th>경기</th><th>타율 / 이닝</th><th>홈런 / ERA</th><th>OPS / 삼진</th></tr></thead><tbody>${shown.map(p=>{const d=ovPlayerData(p.id),S=d?ovScoutData(d):null;return `<tr data-ov-player="${esc(String(p.id))}"><td><button class="lnk" data-a="ovlPlayer" data-v="${esc(String(p.id))}">${esc(p.name)}</button></td><td>${esc(p.pos||'선수')}</td><td>${p.age??d?.e.a??'—'}</td><td>${S?.overall?S.overall.lo+'~'+S.overall.hi:'<span class="muted">미확인</span>'}</td>${cells(p).map(v=>`<td>${v}</td>`).join('')}</tr>`;}).join('')||'<tr><td colspan="8" class="muted">조건에 맞는 선수가 없습니다.</td></tr>'}</tbody></table></div>`;
  const body=facts+affiliates+`<p class="small muted">${titles.length?'우승 · '+titles.join(', '):'보관된 우승 기록이 없습니다.'}</p><section class="ov-card-section"><h3>${y} 선수단 ${players.length}명 <span class="small muted">표시 ${shown.length}명</span></h3>${filters}${list}</section><div class="ov-card-actions"><button class="btn" data-a="ovlTeam" data-v="${lg}:${c}:${y}">리그 순위 보기</button></div>`;
  return ovCardShell(ovlNm(lg,c),`${OVL_LBL[lg]} · 구단 정보`,body,'ov-club-card');
}
Object.assign(A,{
  ovlPlayer(v){if(!ovPlayerData(v))return toast('선수를 찾을 수 없습니다.');ovCardOpen('ovp:'+String(v));},
  ovlClub(v){ovCardOpen('ovc:'+String(v));},
  ovlPerson(v){String(v).startsWith('abr:')?A.ovlPlayer(String(v).slice(4)):ovCardOpen(String(v));},
  ovClubKind(v){const key=String(UI.person||'').slice(4).split(':').slice(0,2).join(':');UI.ovClubFilter={...(UI.ovClubFilter?.key===key?UI.ovClubFilter:{}),key,kind:['all','B','P'].includes(v)?v:'all',pos:'all'};renderSheet();},
  ovClubPos(v){const key=String(UI.person||'').slice(4).split(':').slice(0,2).join(':');UI.ovClubFilter={kind:'all',...(UI.ovClubFilter?.key===key?UI.ovClubFilter:{}),key,pos:v};renderSheet();},
  ovClubYear(v){const key=String(UI.person||'').slice(4).split(':').slice(0,2).join(':');UI.person='ovc:'+key+':'+v;if(UI.ovCardTrail)UI.ovCardTrail.current=UI.person;renderSheet();}
});
