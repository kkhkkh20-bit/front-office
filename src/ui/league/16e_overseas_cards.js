/* Overseas cards use public records and the same scouting limits as the lists. */
function ovCardOpen(k){
  if(String(k).startsWith('ovc:')){A.ovlClub(String(k).slice(4));return;} /* owner 12-03: clubs open the full club page (16h_club_page.js), not a card */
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
function ovCardShell(title,sub,body,kind,mark=''){
  return `<div class="scrim" data-a="closeSheet"><section class="sheet gut ov-card ${kind||''}" aria-label="${esc(title)}"><header class="sheet-head"><div><span class="eyebrow">${esc(sub)}</span><h2 class="sec">${mark}${esc(title)}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></header>${body}</section></div>`;
}
/* Public compact records share one profile; no player is expanded or registered while rendering. */
/* Fame chip (명성, 35m_fame): label + value + help. Same for domestic, overseas and abroad players. */
function fameChipH(F,label,scope){
  const c=fameCls(F);
  return `<span class="fame-chip${c?' '+c:''}" data-fame="${F}" data-scope="${scope}" title="${label} 명성 · ${fameLbl(F)}">${label} ${F}</span>`;
}
function famePairH(x,lg){
  const f=fameProfile(x,lg);
  const label=f.lg==='KBO'?'국내':OVL_LBL[f.lg]||'현재 리그';
  const leagues=['KBO',...OVGM_LEAGUES].map(k=>OVC_LABEL[k]+' '+fameIn(x,k,f.world)+'점').join(' · ');
  const help=label+' '+f.local+'점 · '+fameLbl(f.local)+' / 글로벌 '+f.world+'점 · '+fameLbl(f.world)+'\n'+
    leagues+'\n각 1,000점 만점입니다. 리그 명성은 그 리그에서 쌓은 성적과 수상 기록으로 계산합니다. 새 리그에서도 글로벌 명성의 35%를 인정합니다. 글로벌 명성에는 모든 리그의 기록과 리그 수준이 반영됩니다.';
  return `<span class="fame-pair">${fameChipH(f.world,'글로벌','world')}${fameChipH(f.local,'리그','local')}${hiI(help)}</span>`;
}
function clubFameH(lg,local){
  return `<span class="fame-pair"><span>리그 ${local}</span><span>글로벌 ${clubWorldFame(lg,local)}</span></span>`;
}
const OV_CLUB_FAME_HELP='구단 명성은 1,000점 만점입니다. 리그 내 명성은 리그 위상의 75%에 최근 2~3년 승률과 우승, 최근 10년 우승 횟수를 반영합니다. 글로벌 명성은 리그 위상에 따라 달라집니다.';
function ovPlayerData(id){
  let t=ovqTarget(id);if(!t){const a=(G.abroad||[]).find(a=>String(a.id)===String(id));if(a)t={k:'abr',a,id:a.id,name:a.name,kind:a.foreign||'용병'};}
  if(!t){const w=wpsGet(id);if(w)t={k:'wps',w,id:w.i,name:w.n,kind:w.o==='jp'||w.o==='tw'?'아시아':'용병'};} /* 보관 선수도 읽기 전용 카드는 열 수 있다. */
  if(!t)return null;
  if(t.k==='wps'){const raw=t.w,e=Array.isArray(raw.L)?raw:{...raw,L:[]},v=ovPublicView(e),K=v.og?v.K:wkKnowE(G.user,e);return {t,e,isP:!!e.P,K,v,lines:ovjfMerge(wpsLines(e),e),lg:e.lg,c:e.c,pos:wpsPos(e)};}
  if(t.k==='abr'){const a=t.a;let p=G.players[a.id]||a.fr||null;if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(x){}p=p||{};const lg=ovlKey(a.lg),e={i:a.id,n:a.name,P:a.isP?1:0,a:p.age??a.age,r:p.r||{},ps:p.pos,ro:p.role,na:p.nat||a.nat||(!a.foreign&&!a.cand?'대한민국':undefined),o:p.orig||(!a.foreign&&!a.cand?'kr':'us'),th:p.th,bt:p.bt,bd:p.bd,lg,c:a.ci,L:[],ct:{y:Math.max(0,(a.yrs||0)-Math.max(0,G.year-(a.y1??a.y+1))),amt:a.amt}};if(a.end!=null)e.ret=a.end;else if(a.back)e.out=a.backY||G.year;const lines=[...(a.lines||[])];const cur=!a.back&&a.end==null?ovqLine(a):null;if(cur&&cur.live&&!lines.some(l=>l.y===cur.y))lines.push(cur);const K=ovgmJob()?ovgmScoutView(e).K:OVL_C[lg]?(a.ci!=null?wkKnowE(G.user,e):wkKnow(G.user,lg)):0; /* per-player East/West side (club index known) instead of the league average */ return {t,e,isP:!!e.P,K,v:ovPublicView(e,K),lines,lg,c:a.ci,pos:a.pos||wpsPos(e)};}
  const p=t.k==='mkt'?t.p:null,raw=p?{i:p.id,n:p.name,P:p.isP?1:0,a:p.age,r:p.r,ps:p.pos,ro:p.role,na:p.nat,o:origOf(p),th:p.th,bt:p.bt,L:[],l:p.now?.y===G.year?p.now.lvl:p.prevLvl,sx:p.sx,m:p.mlbG}:t.e;
  if(!raw)return null;const e=Array.isArray(raw.L)?raw:{...raw,L:[]},isP=!!e.P,lines=p?[fCandPitLine(p,p.prev2),fCandPitLine(p,p.prev),ovsPlatePublicNow(p)].filter(Boolean).map((h,i)=>({...h,y:h.y??G.year-(p.prev2?2:1)+i,lvl:h.lvl||p.prevLvl})):(e.L||[]).map(l=>wpsH(l,isP)),fr=ovlFrac(G.year);
  if(!p&&e.cur&&e.cur.y===G.year&&fr>0){const l=wpsH(ovpCurrent(e,fr),isP);l.live=fr<1?1:0;lines.push(l);}
  const lg=ovlKey(e.l),last=lines.filter(l=>ovlKey(l.lvl)===lg).slice(-1)[0];const member={...e,lg,c:e.c??last?.c},report=ovgmScoutView(member);return {t,e:member,...(report?{v:report,K:report.K}:{}),isP,lines,lg,c:e.c??last?.c,pos:isP?(e.ro==='SP'?'선발':'불펜'):POSK[e.ps]||'타자'};
}
function ovPortraitChoice(e){if(typeof FACE17==='undefined'||!e)return null;const s=G.f17?.[e.i];if(s!=null&&FACE17.ids[s])return s;const asia=['jp','tw','kr','au','ph'].includes(e.o)||/일본|대만|대한민국|한국|호주|필리핀/.test(e.na||'');return face17Choice({id:e.i,foreign:asia?'아시아':'용병',nat:e.na,orig:e.o});}
function ovPortrait(e,big){
  const name=e.n||e.name||'선수',src=portraitOverseas(e,big);
  if(!src)return `<span class="av ini${big?' big':''}">${esc(name.slice(0,1))}</span>`;
  return `<span class="ov-player-portrait${big?' big':''}" role="img" aria-label="${esc(name)} 사진"><img class="av ov-portrait-native" src="${src}" alt="" decoding="async"></span>`;
}
function ovScoutData(d){
  const {e,t,isP}=d,keys=isP?[['stf','구위'],['ctl','제구'],['sta','스태미나']]:[['con','컨택'],['pow','파워'],['eye','선구안'],['spd','주루'],['def','수비']],known=keys.every(([k])=>Number.isFinite(e.r?.[k]))&&(!d.v||!['stat','hide'].includes(d.v.s));
  if(!known)return {known:false,keys,tools:[],overall:null};
  const p={...wpsFr(e),foreign:t.kind||'용병',orig:e.o,nat:e.na,sx:e.sx||0,mlbG:e.m||0},I=d.v?.og?null:d.v?wkInfo(G.user,e,d.K):fInfo(G.user,p);
  const model=d.v?.model||wkSaved(G.user,e)?.tools||wkToolModel(e,p,I), sd=model.sd;
  const tools=keys.map(([k,l])=>{const cur=model.cur[k],mid=dv(cur),band=Math.max(2,dvSd(cur,sd*1.3));return {k,l,cur,lo:Math.max(dv(20),mid-band),hi:Math.min(dv(80),mid+band)};});
  const estimate=d.v||(()=>{const x=fCandMix(p,I,sd,fCandCur(p,I,sd)),mid=dv(x.m),band=dvSd(x.m,x.ms*1.3);return {lo:Math.max(dv(20),mid-band),hi:Math.min(dv(80),mid+band)};})();return {known:true,keys,tools,overall:estimate,sd};
}
function ovAbilityCard(d,report){
  const S=report||ovScoutData(d),rows=S.keys.map(([k,l])=>{const v=S.tools.find(t=>t.k===k);return v?`<div class="ov-ability" data-tool="${k}"><span>${l}${hiI(attrHelp(l))}</span><b>${v.lo}~${v.hi}</b><span class="ov-ability-bar"><i style="width:${clamp((v.cur-20)/60*100,0,100).toFixed(1)}%"></i></span></div>`:`<div class="ov-ability unknown" data-tool="${k}"><span>${l}</span><b class="muted">미확인</b><span class="ov-ability-bar"></span></div>`;}).join('');
  const radar=S.known?radarSVG(S.tools.map(v=>[v.l,v.cur,v.cur,`${v.lo}~${v.hi}`]),false,true,()=>'',false):`<div class="ov-radar-unknown"><b>능력 미확인</b><span>${d.v?.og?'이 선수는 공개 기록만 확인할 수 있습니다.':'공개 기록을 확인하고 관찰을 이어가세요.'}</span></div>`;
  return `<section class="ov-abilities"><div class="ov-ability-head"><h3>능력·스카우트 보고</h3><span class="small muted">${S.known?'스카우트 추정 · '+(dv20()?'20–80':'100점'):'공개 기록만 확인'}</span></div><div class="ov-ability-body"><div class="ov-player-radar">${radar}</div><div class="ov-ability-grid${d.isP?' pitcher':''}">${rows}</div></div></section>`;
}
/* KBO willingness (owner 11-25): public situation only, same value for every club; drives inquiry, ask and package floor. */
function ovWillH(e){ let W=null; try{ W=kboWillOf(e); }catch(x){} if(!W)return ''; const inj=e.ij&&e.ij.y>=G.year-1&&ovInjPub(e)?`${e.ij.y}년 부상 약 ${e.ij.d||0}일 결장`:'최근 큰 부상 없음'; /* future injuries of the pre-made season stay hidden (owner 11-26) */
  return `<section class="ov-card-section ov-will" data-kbo-will="${W.v}"><h3>한국행 의향${hiI('나이·소속 수준·강등·승격 경쟁·부상·부진·계약 상태·명성처럼 공개된 상황으로 본 한국행 관심입니다. 모든 구단에 같은 값이고, 관심이 낮으면 요구액이 오르고 협상 기준도 높아집니다. 관심 없음이면 문의할 수 없습니다.')}</h3><div class="ov-will-head"><span class="pill ${W.cls}">${esc(W.l)}</span><span class="ov-will-bar" aria-hidden="true"><i style="width:${W.v}%"></i></span><b>${W.v}</b><span class="small muted">${esc(inj)}</span></div><ul class="ov-will-why">${W.why.slice(0,6).map(([t,d])=>`<li class="${d>0?'up':'down'}"><b>${d>0?'+':'−'}${Math.abs(d)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>`; }
/* Overseas full profile (owner 11-26): overseas players open the same full-screen player page (pf-screen, tabs 능력·기록·분석·경력·수상)
   as domestic players. Everything comes from public records and the overseas scout view (ovScoutData/wkView): unscouted tools stay 미확인,
   observed tools are ranges, potential stays 미확인. The read-only expanded person (ovViewPlayer, never in G) only lends seeded flavour
   (pitch mix, defence shape) to the detail rows; their numbers are recomputed from the scout estimates, never from true ratings. */
/* Injury news is public only once it happened (same rule as wpsFlags: this year's pre-rolled injury waits for its date). */
const ovInjPub=e=>!!(e&&e.ij&&Number.isFinite(e.ij.y)&&(e.ij.y<G.year||e.ij.y===G.year&&ovlFrac(G.year)>0&&ovlFrac(G.year)>=(e.ij.f??0)));
function ovViewBase(d){
  try{ const k=d.t.k; if(k==='wps'||k==='pool')return ovViewPlayer(k,d.e); if(k==='mkt')return d.t.p;
    if(k==='abr'){ const a=d.t.a; let p=G.players[a.id]||a.fr||null; if(!p&&a.pj)p=JSON.parse(a.pj); return p&&p.r?p:null; } }catch(x){}
  return null; }
const ovRg=S=>v=>{ if(!Number.isFinite(v))return '미확인'; const mid=dv(v),b=Math.max(2,dvSd(v,(S.sd||0)*1.3)); return `${Math.max(dv(20),mid-b)}~${Math.min(dv(80),mid+b)}`; };
function ovDetailH(d,S,base){
  if(!S.known&&d.v?.og)return '<p class="small muted keep ov-detail-none">공개 기록만 있는 선수입니다. 세부 능력을 확인할 수 없습니다.</p>';
  if(!S.known)return '<p class="small muted keep ov-detail-none">능력 미확인 · 스카우트 지식이 쌓이면 세부 능력을 추정 범위로 보여 줍니다.</p>';
  if(!base)return '<p class="small muted keep ov-detail-none">세부 능력 자료가 없습니다. 핵심 능력 추정 범위만 확인할 수 있습니다.</p>';
  const est={}; for(const t of S.tools)est[t.k]=t.cur;
  /* shallow copy with the scout estimates as ratings: detailOf reads only these (true ratings never reach the screen) */
  const vp=Object.assign({},base,{r:est,isP:!!d.isP}); if(!d.isP&&d.e.ps)vp.pos=d.e.ps; if(d.e.th)vp.th=d.e.th; if(d.e.bt)vp.bt=d.e.bt;
  let D=null; try{ D=detailOf(vp,{tools:S.tools.map(t=>({k:t.k,cur:t.cur,fut:t.cur})),exact:false}); }catch(x){ D=null; }
  if(!D)return '<p class="small muted keep ov-detail-none">세부 능력 자료가 없습니다.</p>';
  const rg=ovRg(S), cols=d.isP?[['투구','체력·몸'],['구종','투구 정보']]:[['타격','주루'],['수비','체력·몸']];
  /* 내구성 is a hidden body trait (not public for overseas players); a batter's 체력 has no overseas scout tool */
  const row=([label,v,type])=>{ if(label==='내구성'||label==='회복력')return ''; const num=!type; if(num&&!Number.isFinite(v))return ''; return profileMetric(label,num?rg(v):v,{text:!num,range:num,help:attrHelp(label)}); };
  return cols.map(col=>`<div class="pf-attribute-column">${col.map(name=>{ const g=D.groups.find(g=>g[0]===name), rows=g?g[1].map(row).join(''):''; return rows?`<section class="pf-attribute-group" data-group="${name}"><h3>${name}</h3>${rows}</section>`:''; }).join('')}</div>`).join(''); }
/* Season lines in the domestic season-table columns; a mid-season move (l.x) is one row with both clubs. */
const OV_SUMK=['g','gs','pa','ab','h','d','tr','hr','r','rbi','sb','cs','bb','hbp','sf','sh','so','outs','er','w','l','sv','hld'];
function ovLineSum(l,isP,id){ const P=ovsParts(l).map(h=>{ const q=ovpFill({...h,y:l.y,lvl:h.lvl??h.l??l.lvl??l.l},isP); return id!=null?lineFill(q,isP,lineKey(id,q)):q; }); /* stat-lines 12-16: starts, decisions, runs/RBI a summary line lacks (lineFill) */ if(P.length<2)return P[0]||l; const h={...P[0]}; delete h.x; for(const k of OV_SUMK){ if(P.every(x=>Number.isFinite(x[k])))h[k]=P.reduce((n,x)=>n+x[k],0); else delete h[k]; } return h; }
function ovLineClub(l){ return ovsParts(l).map(x=>{ const lv=x.lvl??x.l??l.lvl??l.l, lg=ovlKey(lv), nm=x.c!=null&&OVL_C[lg]?ovlNm(lg,x.c):''; return `${esc(ovsLvlL(lv))}${nm?` <span class="small muted">${ovqTeamBtn(lv||lg,x.c,nm,l.y)}</span>`:''}`; }).join(' / '); }
/* 12-17 one career (cafe 단장님입니다): our-league seasons (club, 1군/2군) and overseas seasons in one table, oldest at the bottom, with a league column. */
function ovCareerOf(d){ const k=d?.t?.k; if(k!=='abr'&&!(k==='wps'&&d.e?.toKbo!=null))return null; /* market candidates keep their own scouting lines */ try{ return ovsCareerRows(k==='abr'?d.t.a.id:d.e.i); }catch(x){ return null; } }
function ovLineLg(l){ return ovsParts(l).map(x=>esc(ovsLvlL(x.lvl??x.l??l.lvl??l.l))).join(' / '); }
function ovLineTeams(l){ return ovsParts(l).map(x=>{ const lv=x.lvl??x.l??l.lvl??l.l, lg=ovlKey(lv), nm=x.c!=null&&OVL_C[lg]?ovlNm(lg,x.c):''; return nm?ovqTeamBtn(lv||lg,x.c,nm,l.y):'<span class="muted">-</span>'; }).join(' / '); }
function ovSeasonRows(d){ const C=ovCareerOf(d), isP=d.isP;
  if(C&&C.dom)return C.rows.map(r=>r.dom?{y:r.y,dom:1,lg:'국내 '+r.lvl,club:`${badge(r.t,14)} ${esc(tshort(r.t,r.y))}`,h:r.h}:{y:r.y,live:r.live?1:0,lg:ovLineLg(r.l),club:ovLineTeams(r.l),h:ovLineSum(r.l,isP,d.e.i)});
  return (d.lines||[]).map(l=>({y:l.y,live:l.live?1:0,lg:ovLineLg(l),club:ovLineTeams(l),h:ovLineSum(l,isP,d.e.i)})); }
/* cafe 12-20 (기록 표 통일): the shared record table with the domestic season table's column order (ST_COLS_*), lead 시즌·리그·구단.
   Column keys per table: 국내+해외 career 'ovd-b'/'ovd-p', overseas only 'ovs-b'/'ovs-p'; defaults = the columns shown before */
const ovN=(h,k,f)=>Number.isFinite(h[k])?(f?f(h[k]):h[k]):'-';
const OVS_LG=['lg','리그',R=>R.lg]; /* cafe 12-20: a column, on by default only in the 국내+해외 table (one league for a pure overseas player) */
const OVS_B=[OVS_LG,['ops','OPS',R=>R.h.ab>0?fmt3(bRate(R.h).ops):'-',{key:1}],['g','경기',R=>ovN(R.h,'g')],['pa','타석',R=>ovN(R.h,'pa')],['ab','타수',R=>ovN(R.h,'ab')],['avg','타율',R=>R.h.ab>0?fmt3(bRate(R.h).avg):'-'],['obp','출루율',R=>R.h.ab>0?fmt3(bRate(R.h).obp):'-'],['slg','장타율',R=>R.h.ab>0?fmt3(bRate(R.h).slg):'-'],['h','안타',R=>ovN(R.h,'h')],['d','2루타',R=>ovN(R.h,'d')],['tr','3루타',R=>ovN(R.h,'tr')],['hr','홈런',R=>ovN(R.h,'hr')],['rbi','타점',R=>ovN(R.h,'rbi')],['r','득점',R=>ovN(R.h,'r')],['sb','도루',R=>ovN(R.h,'sb')],['cs','도루 실패',R=>ovN(R.h,'cs')],['sh','희생번트',R=>ovN(R.h,'sh')],['bb','볼넷',R=>ovN(R.h,'bb')],['so','삼진',R=>ovN(R.h,'so')],['bbk','볼삼비',R=>Number.isFinite(R.h.bb)&&R.h.so>0?(R.h.bb/R.h.so).toFixed(2):'-']], OVS_DEF_B=['ops','g','pa','avg','obp','slg','h','d','tr','hr','rbi','r','sb','cs','sh','bb','so'];
const ovPR=h=>pRate({outs:h.outs||0,er:h.er||0,h:h.h||0,bb:h.bb||0,so:h.so||0});
const OVS_P=[OVS_LG,['era','ERA',R=>R.h.outs>0?ovPR(R.h).era.toFixed(2):'-',{key:1,tip:'평균자책점: 9이닝당 자책점'}],['g','경기',R=>ovN(R.h,'g')],['gs','선발',R=>ovN(R.h,'gs')],['ip','이닝',R=>ovN(R.h,'outs',ipStr)],['er','자책',R=>ovN(R.h,'er')],['w','승',R=>ovN(R.h,'w')],['l','패',R=>ovN(R.h,'l')],['sv','세',R=>ovN(R.h,'sv')],['hld','홀',R=>ovN(R.h,'hld')],['so','탈삼진',R=>ovN(R.h,'so')],['bb','볼넷',R=>ovN(R.h,'bb')],['h','피안타',R=>ovN(R.h,'h')],['hr','피홈런',R=>ovN(R.h,'hr')],['whip','WHIP',R=>R.h.outs>0?ovPR(R.h).whip.toFixed(2):'-'],['k9','K/9',R=>R.h.outs>0?ovPR(R.h).k9.toFixed(1):'-'],['bb9','BB/9',R=>R.h.outs>0?ovPR(R.h).bb9.toFixed(1):'-']], OVS_DEF_P=['era','g','gs','ip','w','l','sv','hld','so','bb','h','hr','whip','k9','bb9'];
const ovSeasonKey=d=>(ovCareerOf(d)?.dom?'ovd-':'ovs-')+(d.isP?'p':'b');
/* the column button for the section head ('' when there is no table) */
function ovSeasonBtn(d){ return ovSeasonRows(d).length&&typeof colEditBtn==='function'?colEditBtn(ovSeasonKey(d)):''; }
function ovSeasonT(d){
  const isP=d.isP, L=ovSeasonRows(d); if(!L.length)return '<p class="small muted keep">공개된 시즌 기록이 없습니다.</p>';
  const key=ovSeasonKey(d), dom=key[2]==='d', who=isP?'투수':'타자';
  const html=colTable(key,isP?OVS_P:OVS_B,L.slice().reverse(),{lead:[['시즌',R=>`${R.y}${R.live?' <span class="small muted">진행 중</span>':''}`],['구단',R=>`<span class="wps-lc">${R.club}</span>`]],def:(dom?['lg']:[]).concat(isP?OVS_DEF_P:OVS_DEF_B),title:`${dom?'국내·해외 ':'해외 '}시즌별 기록 열 설정 · ${who}`,cls:'ov-st',tr:R=>{ const c=[R.live?'live':'',R.dom?'ov-dom':''].filter(Boolean).join(' '); return c?` class="${c}"`:''; }});
  return colTableWrap(html,'st-colw'); }
/* 분석: rate trends from the same public lines (no hidden value). */
function ovAnalysisH(d){
  const isP=d.isP, L=(d.lines||[]).map(l=>({l,h:ovLineSum(l,isP,d.e.i)})).filter(x=>isP?x.h.outs>0:x.h.pa>0).reverse();
  if(!L.length)return emptyState('분석할 공개 시즌 기록이 없습니다.');
  const pc=(a,b)=>b>0?(a/b*100).toFixed(1)+'%':'-';
  const head=isP?['시즌','리그','이닝','K%','BB%','K-BB%','HR/9','WHIP']:['시즌','리그','타석','K%','BB%','순수 장타율','BABIP','도루 시도'];
  const rows=L.map(({l,h})=>{ const lv=esc(ovsLvlL(l.lvl||l.l)), y=`<td>${l.y}${l.live?' <span class="small muted">진행 중</span>':''}</td><td>${lv}</td>`;
    if(isP){ const bf=(h.outs||0)+(h.h||0)+(h.bb||0)+(h.hbp||0); return `<tr>${y}<td>${ipStr(h.outs)}</td><td>${pc(h.so||0,bf)}</td><td>${pc(h.bb||0,bf)}</td><td>${pc((h.so||0)-(h.bb||0),bf)}</td><td>${((h.hr||0)*27/h.outs).toFixed(2)}</td><td>${pRate(h).whip.toFixed(2)}</td></tr>`; }
    const r=bRate(h), bip=(h.ab||0)-(h.so||0)-(h.hr||0)+(h.sf||0); return `<tr>${y}<td>${h.pa}</td><td>${pc(h.so||0,h.pa)}</td><td>${pc(h.bb||0,h.pa)}</td><td>${h.ab?fmt3(r.slg-r.avg):'-'}</td><td>${bip>0?fmt3(((h.h||0)-(h.hr||0))/bip):'-'}</td><td>${Number.isFinite(h.sb)?h.sb+(Number.isFinite(h.cs)?'/'+(h.sb+h.cs):''):'-'}</td></tr>`; }).join('');
  const lv=[...new Set(L.map(x=>x.l.lvl||x.l.l))].filter(v=>LG_LV[v]).map(v=>`<p class="small keep"><b>${esc(v)}</b> ${esc(LG_LV[v][0])}. ${esc(LG_LV[v][1])}</p>`).join('');
  return `<section class="card ov-analysis"><h3>공개 기록 분석</h3><div class="tw"><table class="tbl ov-an"><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="small muted keep">해외 리그 공개 기록으로 낸 비율입니다. 리그 수준과 구장 환경이 달라 국내 기록과 바로 비교하기 어렵습니다.</p>${lv}</section>`; }
/* 경력·수상: league/club path from public lines, public moves and injury news. */
function ovStoryH(d){
  const e=d.e, C=ovCareerOf(d), L=C&&C.dom?C.rows:(d.lines||[]).map(l=>({y:l.y,l})), seg=[]; /* 12-17: our-league clubs and overseas clubs in one path */
  for(const r of L){ const l=r.l, k=r.dom?'k:'+r.t:ovsParts(l).map(x=>(x.lvl??x.l??l.lvl??l.l)+':'+(x.c??'')).join('/'), last=seg[seg.length-1]; if(last&&last.k===k&&last.y2>=r.y-1){ last.y2=r.y; if(r.dom&&r.lvl==='1군')last.one=1; } else seg.push({k,y1:r.y,y2:r.y,l,t:r.t,dom:r.dom,one:r.dom&&r.lvl==='1군'?1:0}); }
  const path=seg.length?seg.reverse().map(s=>`<div class="pf-st"><span>${s.y1===s.y2?s.y1:s.y1+'~'+String(s.y2).slice(2)}</span><p>${s.dom?`${badge(s.t,20)} ${esc(tshort(s.t,s.y2))} <span class="small muted">국내 리그${s.one?'':' 2군'}</span>`:ovLineClub(s.l)}</p></div>`).join(''):'<p class="small muted keep">공개된 소속 기록이 없습니다.</p>';
  const kp=C&&C.dom?(G.players[C.kid]||G.arch?.[C.kid]):null, kaw=(kp?.aw||[]).map(String).filter(x=>/^\d{4} /.test(x));
  const mv=(e.moves||[]).slice().reverse().map(m=>`<div class="pf-st"><span>${m.y}</span><p>${ovBadge(m.from,m.fc,20)}${esc(ovlNm(m.from,m.fc)||m.from||'')} → ${ovBadge(m.to,m.tc,20)}${esc(ovlNm(m.to,m.tc)||m.to||'')}${m.why?' · '+esc(m.why):''}</p></div>`).join('');
  const inj=ovInjPub(e)?`<p class="small keep">${e.ij.y}년 부상 · 약 ${e.ij.d||0}일 결장</p>`:'<p class="small muted keep">공개된 큰 부상 기록이 없습니다.</p>';
  const mlb=e.m?`<p class="small keep">빅리그 통산 ${e.m}경기</p>`:'', back=ovReturnActions(d);
  return `<section class="card ov-story"><h3>소속 이력</h3>${path}</section>${mv?`<section class="card ov-story"><h3>이적·승격</h3>${mv}</section>`:''}<section class="card ov-story"><h3>부상·경력</h3>${inj}${mlb}${back?`<div class="row">${back}</div>`:''}</section><section class="card ov-story"><h3>수상</h3>${kaw.length?`<p class="small keep"><b>국내 리그</b> ${kaw.map(esc).join(' · ')}</p>`:''}<p class="small muted keep">해외 리그 수상 기록은 집계하지 않습니다.</p></section>`; }
function ovPlayerSheet(id){
  const d=ovPlayerData(id);if(!d)return ovCardShell('해외 선수','선수 정보',emptyState('선수 기록을 찾을 수 없습니다.'));
  const {t,e,lines,isP}=d,job=ovgmJob(),S=ovScoutData(d),last=lines[lines.length-1],club=rsWorldOpening(t.a)?rsIntlTeam(t.a):OVL_C[d.lg]&&Number.isInteger(d.c)?ovqTeamBtn(d.lg,d.c,ovlNm(d.lg,d.c)):esc(ovsLvlL(last?.lvl||e.l||d.lg));
  const clubTxt=OVL_C[d.lg]&&Number.isInteger(d.c)?ovlNm(d.lg,d.c):ovsLvlL(last?.lvl||e.l||d.lg)||'해외 리그';
  const overall=S.overall?`${S.overall.lo}~${S.overall.hi}`:'미확인',contract=e.ret||e.out?'이전 소속 당시 계약 기록':e.ct?wpsCtTxt(e,Number.isFinite(e.ct.amt)?(d.K??55):Math.min(d.K??0,54)):t.k==='mkt'?'외국인 시장 협상 가능':'계약 정보 없음';
  const active=t.k==='wps'?!e.ret&&!e.out:true, lgL=OVL_LBL[d.lg]||'해외 리그', state=e.ret?'은퇴':e.out?'이전 소속':'';
  const handT=e.th&&(isP||e.bt)?(isP?`${e.th}투`:`${e.th}투${e.bt}타`):'투타 미확인', ageT=Number.isFinite(e.a)?e.a+'세':'', bd=Number.isFinite(e.a)?bdText(e):'';
  const fr=(l,v)=>`<div class="pf-fact"><span>${l}</span><b>${v}</b></div>`;
  /* tabs: 육성·성격·관계 are club-internal (like any other club's player at home) and stay hidden */
  const tabs=[['abil','능력'],['rec','기록'],['analysis','분석'],['story','역사']]; /* cafe 12-20: same tab name as the domestic card */
  let T=UI.ptab||'abil'; if(!tabs.some(x=>x[0]===T))T='abil'; UI.ptab=T;
  const tabBar=`<div class="seg ptabs">${tabs.map(([k,l])=>`<button data-a="ptab" data-v="${k}" class="${T===k?'on':''}">${l}</button>`).join('')}</div>`;
  // The compact layout keeps the masthead above every tab. On desktop the
  // shell's pencil stays visible and the masthead is hidden.
  const edit=active&&typeof edrInline==='function'?edrInline(edrWorld.playerRef(e.i)):'', wide=edit&&fmOn();
  const name=`<h2 class="sec">${esc(e.n)}</h2>`;
  const title=edit&&!wide?`<div class="row wrap">${name}${edit}</div>`:name;
  const head=`<header class="sheet-head pf-masthead"><div class="pf-name"><div><div class="eyebrow">${esc(lgL)} · 해외 선수${state?' · '+state:''}</div>${title}<p class="pinfo keep">${esc(d.pos||'')}${ageT?' · '+ageT:''}${e.na?' · '+esc(e.na):''} · ${esc(handT)}${bd?` · 생년월일 ${bd}`:''}</p></div></div><div class="pf-contract-head"><span>종합 추정 <b>${overall}</b><small>스카우트 추정</small></span><span>잠재력 <b>미확인</b></span><span>소속 <b>${esc(clubTxt)}</b><small>해외 구단 계약</small></span></div><div class="pf-window-actions"><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div></header>`;
  const tl=last?(isP?[['ERA',last.outs?pRate(ovLineSum(last,isP)).era.toFixed(2):'-'],['이닝',ipStr(ovLineSum(last,isP).outs||0)],['탈삼진',ovLineSum(last,isP).so??'-']]:(h=>[['OPS',h.ab?fmt3(bRate(h).ops):'-'],['홈런',h.hr??'-'],['타석',h.pa??'-']])(ovLineSum(last,isP))):[];
  const hero=`<section class="card pf-fmcard ph ov-player-hero" data-player-id="${esc(String(e.i))}"><div class="pf-fm-face">${ovPortrait(e,true)}</div><div class="pf-fm-name"><b>${esc(e.n)}</b><span>${esc(d.pos||'')}${ageT?' · '+ageT:''}${e.na?' · '+esc(e.na):''}${state?' · '+state:''}</span><span class="ov-hero-club">${club}</span></div><div class="pf-fm-key"><div><span>현재 능력 추정</span><b class="pf-current-score ov-player-overall-v" style="color:${S.overall?'var(--ink)':'var(--muted)'}">${overall}</b><small>${S.known?'스카우트 추정':'공개 기록만'}</small></div><div><span>잠재력</span><b class="pf-fm-pot">미확인</b></div></div><div class="pf-fm-stats">${tl.length?tl.map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join(''):'<div><span>시즌 기록</span><b>-</b></div>'}</div><div class="pf-fm-role"><b>${esc(lgL)}</b><span>${last?`${last.y}${last.live?' 진행 중':''} 기록`:'기록 없음'}</span>${(()=>{ try{ return `<span class="pf-fame">명성 ${famePairH(t.k==='abr'?t.a:t.k==='mkt'?t.p:t.k==='wps'?t.w:e,d.lg)}</span>`; }catch(x){ return ''; } })()}</div></section>`;
  const r40=active?r40StH(e):'', leg=active&&t.k==='wps'?ovlegTag(e):null, ctc=`<section class="card pf-fm-info pf-ctc ov-ctc"><h3>계약</h3>${fr('소속',esc(clubTxt))}${leg?fr('보호',`<span class="pill warn ov-leg">${esc(leg.l)}</span>`+hiI(leg.t)):''}${ovsReturnRight(t.a)?fr('진출',esc(t.a.how))+fr('국내 복귀',esc(ovsReturnRight(t.a))):''}${r40?fr('명단',r40+hiI(R40_HELP)):''}${fr('형태',state?esc(state):'해외 구단 계약')}${fr('계약',esc(contract))}${e.ogDraft?fr('신인 지명',esc(e.ogDraft.y+'년 '+ovlNm(e.ogDraft.lg,e.ogDraft.c)+' '+e.ogDraft.r+'순위')):''}${!job&&t.k==='wps'&&active&&!ovqRosterWhy(e)?fr('요구 총액','약 '+usdT(ovqRosterQuote(e))):''}</section>`;
  const inquiryNote=!job&&t.k==='wps'&&active?`<p class="small muted keep">${!ovqRosterWhy(e)?`요구 총액 약 ${usdT(ovqRosterQuote(e))} · ${e.fa||e.ct.y<=0?'FA':`원 구단 무상 방출 동의 · ${dmd(ovrWinEnd(e))}까지`} · 이적료 없음. `:''}FA와 원 구단의 해외 이적 검토 기간이 열린 트리플A 마이너 계약 선수를 직접 문의할 수 있습니다. 관찰 중인 선수의 기회가 열리면 소식으로 알려 드립니다. 보장 계약의 유료 바이아웃은 지원하지 않습니다.</p>`:'';
  const back=OVL_C[d.lg]&&Number.isInteger(d.c)?`<button class="btn" data-a="ovlClub" data-v="${d.lg}:${d.c}">구단 선수단</button>`:'',acts=active&&!job?ovqRowActs(e.i):'';
  const scout=job?ovgmCardControls(job,d,active,back,wide?edit:''):`<section class="card pr-readout pf-state ov-scout"><h3>스카우트 조사</h3><div class="ov-card-report">${d.v?wpsEstH(d.v):''}<span>${esc(contract)}</span></div>${t.k==='wps'?`<div class="pf-status ov-card-flags">${wpsFlagH(e)}</div>${wpsDeepH(e,d.v)}`:''}${d.v?fr('스카우트 지식',d.K+'%'):''}<p class="small muted keep">${e.ret||e.out?'이전 소속의 보관 기록입니다. ':''}${S.known?'능력과 종합 평가는 스카우트 추정 범위입니다. 잠재력은 해외 관찰로 알 수 없습니다.':'이름·소속·시즌 기록은 공개 정보입니다. 능력 평가는 관찰 자료가 더 필요합니다.'}</p><div class="ov-card-actions">${wide?edit:''}${back}${ovReturnActions(d)}${acts}</div>${t.k==='mkt'?foreignCareerLine(t.p):''}${inquiryNote}</section>`;
  const ident=`<section class="card pf-fm-info pf-ident"><h3>신분</h3>${fr('국적',uiCountry(e.na||'-'))}${ageT?fr('나이',ageT):''}${bd?fr('생년월일',bd):''}${fr('투타',esc(handT))}${fr('포지션',esc(d.pos||'-'))}${e.m?fr('빅리그 경력',e.m+'경기'):''}</section>`;
  const career=`<section class="card pf-fm-info pf-career"><h3>경력 <button class="tc-i" data-a="ptab" data-v="story">역사 전체</button></h3>${(()=>{ try{ return fr('명성',famePairH(t.k==='abr'?t.a:t.k==='mkt'?t.p:t.k==='wps'?t.w:e,d.lg)); }catch(x){ return ''; } })()}${(()=>{ const C=ovCareerOf(d); return C&&C.dom?fr('시즌 기록',`국내 ${new Set(C.rows.filter(r=>r.dom).map(r=>r.y)).size} · 해외 ${lines.length}시즌`):fr('시즌 기록',lines.length?lines.length+'시즌':'없음'); })()}${fr('부상',ovInjPub(e)?e.ij.y+'년 약 '+(e.ij.d||0)+'일':'없음')}${fr('이적·승격',(e.moves||[]).length?(e.moves||[]).length+'회':'없음')}</section>`;
  const will=!job&&t.k==='wps'&&active?ovWillH(e):'';
  const report=`<section class="card pf-report ov-report"><h3>보고서</h3>${(()=>{ const lv=ovsCandLvlOf(last?.lvl||WPS_LV[d.lg]||''); return LG_LV[lv]?`<p class="pf-rp-why">${esc(lv)}: ${esc(LG_LV[lv][0])}. ${esc(LG_LV[lv][1])}</p>`:''; })()}${S.known?S.tools.filter(x=>x.cur>=60).sort((a,b)=>b.cur-a.cur).slice(0,2).map(x=>`<p class="pf-rp-why">강점 추정: ${esc(x.l)} ${x.lo}~${x.hi}</p>`).join('')+S.tools.filter(x=>x.cur<45).slice(0,1).map(x=>`<p class="pf-rp-why">약점 추정: ${esc(x.l)} ${x.lo}~${x.hi}</p>`).join(''):job?'<p class="pf-rp-why">담당 리그와 연계 구단 외에는 공개 기록만 볼 수 있습니다.</p>':'<p class="pf-rp-why">능력 평가 전입니다. 관찰 명단에 올리면 매주 파악도가 오릅니다.</p>'}</section>`;
  let body='';
  if(T==='abil')body=`<div class="pf-overview ov-overview"><aside class="pf-sidebar">${hero}${ctc}${scout}</aside><main class="pf-main"><div class="pf-main-top"><section class="card pf-attributes"><div class="pf-section-title"><h3>세부 능력</h3></div><div class="pf-attribute-grid">${ovDetailH(d,S,S.known?ovViewBase(d):null)}</div></section>${report}</div><section class="card pf-season-table ov-season"><div class="st-head"><h3>시즌별 기록</h3>${ovSeasonBtn(d)}</div>${ovSeasonT(d)}${rsIntlHistory(e.i,true)}</section></main><aside class="pf-insights"><section class="card pf-radar ov-radar-card">${ovAbilityCard(d,S)}</section>${will}</aside><aside class="pf-extra">${ident}${career}</aside></div>`;
  else if(T==='rec')body=`<section class="card ov-rec">${colCardHead('시즌별 기록',ovSeasonRows(d).length?ovSeasonKey(d):null,ovCareerOf(d)?.dom?'국내 리그와 해외 리그 시즌을 한 표로 봅니다(리그·구단별).':'해외 리그 공개 기록입니다(리그·구단별).')}${ovSeasonT(d)}${rsIntlHistory(e.i,true)}</section>${ovInjPub(e)?`<p class="small"><b>부상 이력</b> ${e.ij.y}년 약 ${e.ij.d||0}일</p>`:''}`;
  else if(T==='analysis')body=ovAnalysisH(d)+will;
  else body=ovStoryH(d);
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut psh pf-screen${T==='abil'?' psh2':''} ov-player-card ov-full" role="dialog" aria-modal="true" aria-label="${esc(e.n)} 선수 정보" data-stop="1" data-ov-title="${esc(e.n)}" data-ov-sub="${esc((d.pos||'')+' - '+clubTxt)}"><div class="pf-topnav">${head}${tabBar}</div>${body}</div></div>`;
}
function ovClubPlayers(lg,c,y){
  const rows=new Map(),current=y===G.year,match=h=>h&&h.y===y&&h.lvl!=='NPB 2군'&&ovlKey(h.lvl)===lg&&h.c===c;
  const add=(base,lines,active)=>{if(current&&!active)return;const parts=lines.flatMap(l=>ovsParts(l).map(h=>ovpFill({...h,y:l.y,lvl:h.lvl??h.l??l.lvl??l.l},!!base.isP))).filter(match);if(!current&&!parts.length)return;
    let h=parts[0]||null;if(parts.length>1){h={...h};for(const k of ['g','pa','ab','h','d','tr','hr','r','rbi','sb','cs','bb','hbp','sf','sh','so','outs','er','w','l','sv','hld']){if(parts.every(x=>Number.isFinite(x[k])))h[k]=parts.reduce((n,x)=>n+x[k],0);else delete h[k];}}
    rows.set(String(base.id),{...base,lvl:lg,h});};
  /* A current roster follows affiliation, not an earlier stint in the same year's statistics. */
  for(const a of G.abroad||[]){const d=ovPlayerData(a.id),lines=[...(a.lines||[])],cur=!a.back&&a.end==null?ovqLine(a):null;if(cur?.live&&!lines.includes(cur))lines.push(cur);add({id:a.id,abr:1,name:a.name,pos:a.pos||d?.pos,posKey:d?.e.P?d.e.ro:d?.e.ps,isP:!!a.isP,age:d?.e.a??a.age},lines,rsWorldClub(a,lg,c));}
  for(const id of new Set([...(G.fmarket||[]),...(G.fwatch||[]).map(w=>w.id)])){const p=G.players[id];if(!p||p.team!=null||!p.foreign)continue;const d=ovPlayerData(id);if(!d)continue;add({id:p.id,name:p.name,pos:posLabel(p),posKey:p.isP?p.role:p.pos,isP:!!p.isP,age:p.age},d.lines,d.lines.some(match));}
  for(const e of G.ovp?.L||[]){const d=ovPlayerData(e.i);if(!d)continue;add({id:e.i,pool:1,name:e.n,pos:d.pos,posKey:e.P?e.ro:e.ps,isP:d.isP,age:e.a},d.lines,d.lg===lg&&d.c===c);}
  const W=ovPublicRows(),extras=typeof ovrRoster==='function'?ovrRoster(lg,c,y):[],archive=current?[]:(G.ovr?.A||[]);for(const e of [...W,...extras,...archive])add({id:e.i,wps:1,name:e.n,pos:wpsPos(e),posKey:e.P?e.ro:e.ps,isP:!!e.P,age:e.a},ovClubPublicLines(e),!e.ret&&!e.out&&e.lg===lg&&e.c===c);
  return [...rows.values()].sort((a,b)=>Number(a.isP)-Number(b.isP)||a.name.localeCompare(b.name,'ko'));
}
/* Preserve missing public fields as missing; the player-card normalizer pads them with zero. */
function ovClubPublicLines(e){const out=(e.L||[]).map(l=>({...l,lvl:l.lvl??l.l})),f=ovlFrac(G.year);if(e.cu&&e.cu.y===G.year&&f>0){const h=ovrObserved(e,f);if(h&&(!h.sim||ovsPlatePlayed(h)))out.push({...h,y:e.cu.y,lvl:h.lvl??h.l});}return out;}
function ovReturnActions(d){if(d.t.k==='wps'&&d.e.toKbo!=null&&G.players[d.e.i])return `<button class="btn" data-a="player" data-v="${d.e.i}">국내 리그 선수 정보</button>`;if(d.t.k!=='abr')return '';const a=d.t.a,kid=a.kid??a.id,p=G.players[kid];let buttons=typeof pgRecBtn==='function'?pgRecBtn(kid,p?'국내 선수 정보':'국내 시절 기록'):''; /* 12-17: a.kid = our-league id of an old save's linked record */if(!a.back||a.foreign||a.cand||!p||p.team!=null)return buttons;if(p.retAsk&&p.retFrom===G.user){const e=(G.evs||[]).find(e=>e.k==='ovsback'&&!e.done&&e.data?.pid===p.id);if(e?.mid!=null)buttons+=`<button class="btn" data-a="openMail" data-v="${e.mid}">복귀 협상</button>`;}else if(!p.retAsk&&p.freeSince!=null)buttons+='<button class="btn" data-a="go" data-v="transfer:free">영입 협상</button>';return buttons;}
/* Public coach roles never reveal hidden fitness, morale or potential. */
function ovClubRosterPerson(p,y){
  const d=ovPlayerData(p.id),e=d?.e||{i:p.id,n:p.name},S=y===G.year&&d?ovScoutData(d):null;
  if(ovgmJob()){
    const visible=y===G.year&&d?.t?.k==='wps'&&S?.known&&!e.ret&&!e.out;
    const deal=visible&&e.ct,contract=deal?e.fa||deal.y<1?'FA':deal.y+'년':'—';
    const eligible=visible&&ovgmJob().lg===e.lg&&ovgmWindow(e.lg)&&ovgmTradeReady(e,e.lg);
    return {...p,d,e,S,contract,eligible,expiring:deal?.y===1,displayAge:y===G.year?(p.age??e.a):null};
  }
  /* cafe 11-30 응애박·fmkorea: KBO willingness on the roster row (same public kboWillOf as the player card), so users stop opening every player */
  let W=null; if(y===G.year&&d?.t?.k==='wps'&&!e.ret&&!e.out)try{ W=kboWillOf(e); }catch(x){}
  let kop=null; if(y===G.year&&d?.t?.k==='wps'&&!e.ret&&!e.out)try{ if(ovrOpportunityActive(e))kop=ovrWinEnd(e); }catch(x){}
  return {...p,d,e,S,W,kop,free:!!W&&!!(e.fa||e.ct&&e.ct.y<=0),displayAge:y===G.year?(p.age??e.a):null};
}
Object.assign(A,{ ovAv(v){ const i=String(v).indexOf(':'), k=String(v).slice(0,i), x=String(v).slice(i+1), f=ovAvF(); f[k]=['will','sc'].includes(k)?+x:x; render(); } });
function ovClubRosterName(p,compact=false){
  return `<button type="button" class="ov-public-player${compact?' compact':''}" data-a="ovlPlayer" data-v="${esc(String(p.id))}" aria-label="${esc(p.name)} 선수 정보">${ovPortrait(p.e,false)}<span><b>${esc(p.name)}</b>${compact?'':`<small>${esc(p.e.na||'국적 —')} · ${esc(p.pos||'포지션 —')}${p.displayAge!=null?r40StH(p.e):''}</small>`}</span></button>`;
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
  const value=(p,k)=>{if(k==='nationality')return uiCountry(p.e.na||'—');if(k==='hands')return esc((p.e.th||'—')+'투 '+(p.e.bt||'—')+'타');if(view==='tools'){const t=p.S?.tools.find(t=>t.k===k);return t?`<span class="ov-public-rating">${t.lo}~${t.hi}</span>`:'<span class="muted">—</span>';}
    const keys={mixedWork:p.isP?'ip':'avg',mixedPower:p.isP?'era':'hr',mixedLast:p.isP?'so':'ops'};return ovClubRosterStat(p,keys[k]||k);};
  const external=!!ovgmJob();
  const status=p=>external?esc(p.contract||'—'):p.W?`<span class="pill ${p.W.cls}" title="${esc(kboWillTxt(p.W))}">${esc(p.W.l)} ${p.W.v}</span>${p.free?' <span class="pill acc">FA</span>':''}`:'<span class="muted">—</span>';
  return `<div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="${y}년 공개 선수단 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th scope="col">선수</th><th scope="col">${external?'잔여 계약':'한국행'}</th><th scope="col">포지션</th><th scope="col">나이</th><th scope="col">종합 추정</th>${extra.map(([,l])=>`<th scope="col">${l}</th>`).join('')}</tr></thead>${(()=>{const row=p=>`<tr data-ov-player="${esc(String(p.id))}"><td>${ovClubRosterName(p)}</td><td class="ov-will-cell">${status(p)}</td><td><span class="pp">${esc(p.pos||'—')}</span></td><td>${Number.isFinite(p.displayAge)?p.displayAge:'—'}</td><td>${p.S?.overall?`<span class="ov-public-rating">${p.S.overall.lo}~${p.S.overall.hi}</span>`:'<span class="muted">—</span>'}</td>${extra.map(([k])=>`<td>${value(p,k)}</td>`).join('')}</tr>`,empty=`<tbody><tr><td colspan="${extra.length+5}" class="muted">조건에 맞는 선수가 없습니다.</td></tr></tbody>`;
    if(!players.length)return empty;if(!tierOf)return `<tbody>${players.map(row).join('')}</tbody>`;
    return [['주전','선발 타순 · 선발 로테이션 · 주요 불펜 4명'],['백업·불펜','벤치·불펜 뎁스'],['유망주','23세 이하']].map(([t,sub],k)=>{const L=players.filter(p=>tierOf(p)===k);return L.length?`<tbody class="ov-tier" data-ov-tier="${k}"><tr class="ov-tier-row"><th colspan="${extra.length+5}" scope="rowgroup">${t} <span>${L.length}명 · ${sub}</span></th></tr>${L.map(row).join('')}</tbody>`:'';}).join('');})()}</table></div>`;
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
  return `<p class="small muted">${ovgmRosterMode(lg)?'다음 경기의 예상 타순과 투수 보직입니다.':'구단이 매주 정하는 기본 선발 타순·투수 보직입니다.'} 능력은 관찰한 범위만 표시하며, 승격·강등·트레이드도 같은 선수 번호로 이어집니다.</p><div class="ov-public-depth" data-overseas-lineup="${lg}:${c}">${kind!=='P'?group('선발 타순',L.batting):''}${kind!=='B'?group('선발 로테이션',L.rotation)+group('불펜 보직',L.bullpen):''}</div>`;
}
/* owner 12-03 (FM other-club 전술 tab): the club's current lineup on our lineup field (58_lineup_field.js) + the same order/rotation/bullpen lists as the roster's 기본 선발·보직 view */
function ovClubLineupPage(lg,c,y,players){ const V=`data-ov-club="${lg}:${c}" data-ov-club-tab="lineup"`;
  if(y!==G.year)return `<section class="club-page-body ws-own ov-club-card ov-lineup-page" ${V}>${emptyState('라인업은 현재 시즌만 공개됩니다. 지난 시즌은 선수단·역사 탭에서 확인하세요.')}</section>`;
  let L=null; try{ L=ovrClubLineup(lg,c); }catch(e){} if(!L)return `<section class="club-page-body ws-own ov-club-card ov-lineup-page" ${V}>${emptyState('공개된 라인업이 없습니다.')}</section>`;
  const pm=new Map(players.map(p=>[String(p.id),p])), card=(x,pos,no)=>{ const p=pm.get(String(x.id)); if(!p)return null; return {p:null,name:p.name,pos,no,btn:`data-a="ovlPlayer" data-v="${esc(String(p.id))}"`,av:ovPortrait((ovPlayerData(p.id)||{}).e||{i:p.id,n:p.name},true),ovH:''}; };
  const used=new Set(), rows=[]; for(const x of L.batting){ const pos=LF_SPOT[x.pos]&&x.pos!=='P'&&!used.has(x.pos)?x.pos:null; if(!pos)continue; const r=card(x,pos,x.order); if(r){ used.add(pos); rows.push(r); } }
  const next=L.rotation.find(p=>p.id===L.sp)||L.rotation[0],sp=next?card(next,'P',L.batting.find(x=>x.pos==='P')?.order||0):null;
  const field=lineupField({tid:null,name:ovlNm(lg,c),badge:ovBadge(lg,c,30),col:'#2b5b8a',sub:L.sp!=null?(L.batting.some(p=>p.pos==='P')?'다음 선발 · 투수 타격':'다음 선발 · 지명타자'):'기본 선발 타순 · 1선발',rows,sp});
  return `<section class="club-page-body ws-own ov-club-card ov-lineup-page" ${V}><div class="ov-club-scroll"><div class="ov-lineup-grid"><section class="card"><h3 class="sec">포지션 배치도</h3>${field}<p class="small muted">선수를 누르면 선수 정보를 봅니다.</p></section><section class="card ov-public-roster">${ovClubRosterLineup(players.map(p=>ovClubRosterPerson(p,y)),'all',lg,c,y)}</section></div></div></section>`; }
/* New seasons have a complete calendar. Legacy saves keep recent scoreboards. */
function ovClubSchedPage(lg,c,y){ const V=`data-ov-club="${lg}:${c}" data-ov-club-tab="sched"`, L=G.ovl&&G.ovl[lg], gm=L&&L.cur&&L.cur.y===G.year?L.cur.gm:null, r=ovlTeamRec(lg,c,G.year), F=clubProfileFact;
  const nm=id=>esc(ovgmStarterName(id)||'—'),tm=k=>`<button class="lnk" data-a="ovlClub" data-v="${lg}:${k}">${ovBadge(lg,k,16)} ${esc(ovlNm(lg,k))}</button>`;
  const games=gm?gm.last.flatMap(D=>D.g.map(g0=>{ const x=Array.isArray(g0)?{h:g0[0],a:g0[1],rh:g0[2],ra:g0[3],sh:g0[4],sa:g0[5]}:g0; if(x.h!==c&&x.a!==c)return ''; const home=x.h===c, me=home?x.rh:x.ra, op=home?x.ra:x.rh;
    return `<tr><td>${dmd(D.d)}</td><td>${home?'홈':'원정'}</td><td><span class="ch-op">${tm(home?x.a:x.h)}</span></td><td class="${me>op?'good':me<op?'bad':'muted'}">${ovzqBox(lg,D.d,x.h,x.a)?`<button class="lnk" data-a="ovzqBoxOpen" data-v="${lg}:${D.d}:${x.h}:${x.a}"><b>${me>op?'승':me<op?'패':'무'}</b> ${me}-${op}</button>`:`<b>${me>op?'승':me<op?'패':'무'}</b> ${me}-${op}`}</td><td class="small">${nm(home?x.sh:x.sa)}</td></tr>`; })).join(''):'';
  const gp=gm?ovgmGP(gm,c):r&&!r.live?OVL_G[lg]:null, tot=OVL_G[lg]||null;
  const sum=`<section class="card"><h3>올해 성적 <span class="small muted">${G.year}년</span></h3><dl class="club-profile-facts">${F('성적',r?`${ovgmRecord(r)}`:null)}${F('순위',r?`${esc(r.dn)} ${r.rk}위${r.live?' · 진행 중':''}`:null)}${F('치른 경기',gp!=null?`${gp}${tot?' / '+tot:''}경기`:null)}${F('남은 경기',gp!=null&&tot?Math.max(0,tot-gp)+'경기':null)}${F('득점',gm?String(gm.RS[c]):null)}${F('실점',gm?String(gm.RA[c]):null)}</dl><p class="small muted">정규시즌은 3월 27일~9월 28일입니다.</p>${y!==G.year?`<p class="small muted">${y}년 시즌 성적은 역사 탭에 있습니다.</p>`:''}</section>`;
  const res=`<section class="card"><h3>최근 경기</h3>${games?`<div class="ch-tw"><table class="tbl"><thead><tr><th>날짜</th><th>장소</th><th>상대</th><th>결과</th><th>선발</th></tr></thead><tbody>${games}</tbody></table></div><p class="small muted">최근 경기일 결과만 보관됩니다. 결과를 누르면 박스스코어를 봅니다.</p>`:chNone(gm?'최근 경기 기록이 없습니다.':'이번 시즌 경기 기록이 없습니다.')}</section>`;
  return `<section class="club-page-body ws-own ov-club-card" ${V}><div class="ov-club-scroll"><div class="ch-sched panel-flow">${sum}${res}${ovgmOwn(lg,c)&&y===G.year?ovzqBoxList(lg,c):''}${ovgmLeague(lg)?ovgmCalendar(lg,c,y,true):''}</div></div></section>`; }
function ovClubPageBody(value,tab){
  const [lg,rawC,rawY]=String(value).split(':'),c=Number(rawC),years=OVL_C[lg]&&G.ovl?.[lg]?ovlYears(lg):[];
  if(!OVL_C[lg]||!Number.isInteger(c)||c<0||c>=OVL_C[lg].length)return emptyState('구단을 찾을 수 없습니다.');
  if(tab==='gm'&&ovgmLeague(lg)&&(!rawY||Number(rawY)===G.year))return `<section class="club-page-body ws-own ov-club-card" data-ov-club="${lg}:${c}" data-ov-club-tab="gm"><div class="ov-club-scroll">${ovgmDesk(lg,c)}</div></section>`;
  /* 12-18 league parity: the same staff view as a domestic club page (96 clubDepts + 35 clubDeptView) */
  if(tab==='staff'&&ovgmLeague(lg)&&(!rawY||Number(rawY)===G.year))return `<section class="club-page-body ws-own ov-club-card" data-ov-club="${lg}:${c}" data-ov-club-tab="staff"><div class="ov-club-scroll">${clubDeptView(clubDepts(lg,c))}</div></section>`;
  const requested=Number(rawY),y=Number.isInteger(requested)&&requested>0&&requested<=G.year?requested:(years[0]??G.year),r=ovlTeamRec(lg,c,y),players=ovClubPlayers(lg,c,y),saved=UI.ovClubFilter?.key===lg+':'+c?UI.ovClubFilter:{},f={kind:'B',pos:'all',view:'record',layout:'list',will:'all',...saved};
  const job=ovgmJob(),canTrade=job?.lg===lg&&ovgmWindow(lg);
  if(job)f.will='all';
  const dealFilter=job&&y===G.year&&(job.lg===lg||ovgmDraftLeague(job.lg)===ovgmDraftLeague(lg));
  const choices=[['all','전체'],['expiring','올해 만료'],...(canTrade?[['eligible','거래 가능']]:[])];
  const selected=dealFilter&&choices.some(([v])=>v===f.deal)?f.deal:'all';
  const shown=players.filter(p=>(f.kind==='all'||p.isP===(f.kind==='P'))&&(f.pos==='all'||p.posKey===f.pos||p.isP&&p.pos===f.pos)).map(p=>ovClubRosterPerson(p,y)).filter(p=>selected==='all'||p[selected]).filter(p=>f.will==='all'||y!==G.year||(f.will==='free'?p.free:f.will==='kop'?p.kop!=null:!!p.W&&p.W.v>=(f.will==='50'?50:30)));
  const facts=r?`<dl class="ov-card-facts"><div><dt>시즌</dt><dd>${y}${r.live?' · 진행 중':''}</dd></div><div><dt>소속</dt><dd>${esc(r.dn)}</dd></div><div><dt>순위</dt><dd>${r.rk}위</dd></div><div><dt>성적</dt><dd>${ovgmRecord(r)}</dd></div><div><dt>구단 명성</dt><dd>${clubFameH(lg,ovClubFame(lg,c))}${hiI(OV_CLUB_FAME_HELP)}</dd></div></dl>`:`<dl class="ov-card-facts"><div><dt>구단 명성</dt><dd>${clubFameH(lg,ovClubFame(lg,c))}${hiI(OV_CLUB_FAME_HELP)}</dd></div></dl>`+emptyState(`${y}년 구단 성적은 보관되어 있지 않습니다.`);
  const titles=[...(typeof ovlClubFile==='function'?ovlClubFile(lg,c).titles:[]),...(G.ovl?.[lg]?.h||[]).filter(h=>h.ch===c).map(h=>h.y).sort((a,b)=>a-b)],affiliates=lg==='AAA'?`<p class="small">미국 프로야구 ${ovqTeamBtn('MLB',c,ovlNm('MLB',c))} 산하</p>`:lg==='MLB'?`<p class="small">트리플A ${ovqTeamBtn('AAA',c,ovlNm('AAA',c))}</p>`:'';
  const select=(label,action,opts,current)=>`<label><span>${label}</span><select data-list-action="${action}" aria-label="${label}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(current)?' selected':''}>${esc(String(l))}</option>`).join('')}</select></label>`;
  const seg=`<div class="seg ov-public-kind" role="group" aria-label="타자·투수">${[['B','타자'],['P','투수'],['all','전체']].map(([k,l])=>`<button type="button" data-a="ovClubKind" data-v="${k}" class="${f.kind===k?'on':''}" aria-pressed="${f.kind===k}">${l} <span>${players.filter(p=>k==='all'||p.isP===(k==='P')).length}</span></button>`).join('')}</div>`;
  const opts=(f.kind==='P'?['SP','RP']:f.kind==='B'?['C','1B','2B','3B','SS','LF','CF','RF','DH']:['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP']).map(p=>[p,POSK[p]||(p==='SP'?'선발':'불펜')]);
  const mob=typeof matchMedia==='function'&&matchMedia('(max-width:700px)').matches, fsum=[f.pos==='all'?'전체 포지션':(POSK[f.pos]||(f.pos==='SP'?'선발':'불펜')),y+'년',{record:'공개 기록',tools:'스카우트 추정',bio:'선수 정보'}[f.view],{list:'명단',lineup:'선발·보직',composition:'포지션 구성'}[f.layout],selected!=='all'&&choices.find(([v])=>v===selected)[1],f.will!=='all'&&{30:'한국행 반반 이상',50:'한국행 긍정적 이상',free:'FA·방출만',kop:'이적 검토 중'}[f.will]].filter(Boolean).join(' · '); /* cafe 11-28 리넬: on phones the four selects pushed the roster off screen and could not be folded */
  const filters=`<div class="ov-roster-filters ov-public-filters">${seg}<details class="ov-filt-det"${mob&&!UI.ovFiltOpen?'':' open'}><summary data-a="ovFiltFold"><b>검색 옵션</b> <span class="small muted">${esc(fsum)}</span></summary><div class="ov-public-selects">${select('포지션','ovClubPos',[['all','전체 포지션'],...opts],f.pos)}${select('시즌','ovClubYear',[...new Set([G.year,...years,y])].sort((a,b)=>b-a).map(y=>[y,y+'년']),y)}${dealFilter?select('계약','ovClubDeal',choices,selected):!job&&y===G.year?select('한국행','ovClubWill',[['all','전체'],['30','반반 이상'],['50','긍정적 이상'],['free','FA·방출만'],['kop','이적 검토 중']],f.will):''}${select('열 구성','ovClubView',[['record','공개 시즌 기록'],['tools','스카우트 추정'],['bio','선수 정보']],f.view)}${select('보기','ovClubLayout',[['list','선수 명단'],['lineup','기본 선발·보직'],['composition','포지션 구성']],f.layout)}</div></details></div>`;
  const list=f.layout==='lineup'?ovClubRosterLineup(players.map(p=>ovClubRosterPerson(p,y)),f.kind,lg,c,y):f.layout==='composition'?ovClubRosterComposition(shown,f.kind):ovClubRosterList(shown,f.kind,f.view,y,y===G.year?ovClubTiers(lg,c):null),note=`<p class="small muted ov-public-note">${y===G.year?'현재 소속 기준 · 기록은 선택한 시즌·구단 몫입니다.':'해당 시즌·구단의 보관 기록 · 당시 나이·능력 자료는 —로 표시합니다.'} 공개되지 않은 정보는 —입니다.${y===G.year?' 능력은 스카우트 추정 범위입니다.':''}</p>`;
  const kopL=!job&&y===G.year?players.map(p=>ovClubRosterPerson(p,y)).filter(p=>p.kop!=null).sort((a,b)=>a.kop-b.kop):[], kopN=kopL.length?`<p class="small ov-kop-note"><span class="pill good">이적 검토</span> 원 구단이 기한까지 무상 방출에 동의한 선수: ${kopL.map(p=>`<button class="lnk" data-a="ovlPlayer" data-v="${esc(String(p.id))}">${esc(p.name)}</button> ${dmd(p.kop)}까지`).join(' · ')}</p>`:''; /* cafe 12-03 다다고 */
  const rosterSec=`<section class="ov-card-section ov-public-roster"><h3>${y} 선수단 <span class="small muted">전체 ${players.length}명 · 표시 ${shown.length}명</span></h3>${kopN}${filters}${note}${list}</section>`+(lg==='AAA'&&y===G.year?ovClubAAH(c):'')+(lg==='NPB'?ovClubJFH(c,y):'');
  /* owner 12-03: 구단 정보 · 선수단 · 역사 are the page's top tabs (shell second row); this returns one tab's body */
  if(tab==='home')return ovClubFm(lg,c,y,players);
  if(tab==='lineup')return ovClubLineupPage(lg,c,y,players);
  if(tab==='sched')return ovClubSchedPage(lg,c,y);
  return `<section class="club-page-body ws-own ov-club-card" data-ov-club="${lg}:${c}" data-ov-club-tab="${tab}">${tab==='rec'?`<div class="ov-club-scroll"><div class="ov-public-club-summary">${facts}<p class="small muted">${titles.length?'우승 · '+titles.join(', '):'보관된 우승 기록이 없습니다.'}</p></div>${ovClubRecords(lg,c)}<div class="ov-card-actions"><button class="btn" data-a="ovlTeam" data-v="${lg}:${c}:${y}">리그 순위 보기</button></div></div>`:`${affiliates?`<div class="ov-club-aff">${affiliates}${y===G.year?r40ClubH(lg,c):''}</div>`:''}${rosterSec}`}</section>`;
}
/* 12-19 Japan farm (35zo): a person's 'NPB 2군' lines (finished seasons and the one in progress) after his other lines of the same year */
const ovjfMerge=(lines,e)=>typeof ovjfLines!=='function'?lines:[...lines,...ovjfLines(e).map(l=>ovpFill({...l},!!e.P))].sort((a,b)=>a.y-b.y);
const OV_JF_HELP='같은 구단의 2군입니다. 이스턴리그 7구단·웨스턴리그 5구단이 1군 정규시즌 동안 월·목요일을 빼고 경기를 치릅니다. 1군 선수가 10일 넘게 다치거나 같은 포지션 2군 선수보다 부진하면 맞바꾸고, 1군에서 말소된 선수는 10일 뒤에 다시 등록할 수 있습니다. 육성 선수는 지배하 정원(70명) 밖이며 7월 31일까지 지배하로 등록할 수 있습니다. 10월에 육성 지명, 12월에 현역 드래프트가 열립니다.';
function ovClubJFH(c,y=G.year){
  if(typeof ovjfOn!=='function'||!ovjfOn())return '';
  const k=ovjfDiv(c),T=ovjfTable(k,y),J=G.ovr.jf,current=y===G.year,live=current&&J.y===y&&J.end!==y;
  if(!T)return '';
  const L=(current?ovjfClub(c):[]).slice().sort((a,b)=>!!a.ik-!!b.ik||!!a.P-!!b.P||(a.ps||'').localeCompare(b.ps||'')||a.a-b.a||a.i-b.i);
  const line=e=>{const l=ovjfLines(e).slice(-1)[0];return l?`${l.y}${l.live?' 진행 중':''} · ${lineTxt(ovpFill({...l},!!e.P),!!e.P)}`:'—';};
  const row=e=>`<tr><td><button class="lnk" data-a="ovlPlayer" data-v="${esc(String(e.i))}">${esc(e.n)}</button>${e.ik?' <span class="pill">육성</span>':''}</td><td class="num">${e.a}</td><td>${esc(e.P?(e.ro==='SP'?'선발':'불펜'):(POSK[e.ps]||e.ps||'—'))}</td><td class="wps-ln">${line(e)}</td></tr>`;
  const std=T.map((r,i)=>`<tr${r.c===c?' class="me"':''}><td class="num">${i+1}</td><td>${ovqTeamBtn('NPB',r.c,ovlNm('NPB',r.c))}</td><td class="num">${r.w}</td><td class="num">${r.l}</td><td class="num">${r.t}</td><td class="num">${fmt3(r.pct)}</td></tr>`).join('');
  if(!current)return `<section class="ov-card-section ov-aa-roster ov-jf-roster"><h3>${y} 2군 · ${ovjfDivName(k)}</h3><div class="tw"><table class="tbl"><thead><tr><th>순위</th><th>구단</th><th>승</th><th>패</th><th>무</th><th>승률</th></tr></thead><tbody>${std}</tbody></table></div></section>`;
  const held=ovjfUpper(c).length+ovjpAbroad(c);
  return `<section class="ov-card-section ov-aa-roster ov-jf-roster"><h3>2군 · ${ovjfDivName(k)} <span class="small muted">${L.length}명</span>${hiI(OV_JF_HELP)}</h3><p class="small">지배하 ${held}/${OVJP_ORG}명 · 육성 ${ovjfIkN(c)}명${live?` · 올해 1군 등록 ${J.reg[c]}회 · 말소 ${J.off[c]}회 · 2군 맞교대 ${J.sw[c]}회`:''}</p><div class="tw"><table class="tbl"><thead><tr><th>순위</th><th>구단</th><th>승</th><th>패</th><th>무</th><th>승률</th></tr></thead><tbody>${std}</tbody></table></div><div class="tw"><table class="tbl"><thead><tr><th>이름</th><th>나이</th><th>포지션</th><th>2군 기록</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div></section>`;
}
/* 4b (12-19): the organization's Double-A club under its Triple-A page; public facts and the last Double-A line only */
function ovClubAAH(c){
  if(typeof ovusAAClub!=='function')return '';
  const L=ovusAAClub(c).slice().sort((a,b)=>!!a.P-!!b.P||(a.ps||'').localeCompare(b.ps||'')||a.a-b.a||a.i-b.i);if(!L.length)return '';
  const last=e=>(e.L||[]).filter(l=>l.lvl===OVUS_AA.lv).slice(-1)[0];
  const row=e=>{const l=last(e);return `<tr><td>${esc(e.n)}</td><td class="num">${e.a}</td><td>${esc(e.P?(e.ro==='SP'?'선발':'불펜'):(POSK[e.ps]||e.ps||'—'))}</td><td class="wps-ln">${l?`${l.y} · ${lineTxt(l,!!e.P)}`:'—'}</td></tr>`;};
  return `<section class="ov-card-section ov-aa-roster"><h3>더블A 선수단 <span class="small muted">${L.length}명</span>${hiI('같은 조직의 더블A 구단입니다. 트리플A 인원이 28명보다 적으면 더블A에서 승격하고, 30명을 넘으면 40인 명단 밖 27세 이하 선수를 더블A로 내립니다. 기록은 더블A에서 시즌을 마친 선수의 지난 시즌 기록입니다.')}</h3><div class="tw"><table class="tbl"><thead><tr><th>이름</th><th>나이</th><th>포지션</th><th>최근 더블A 기록</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div></section>`;
}
Object.assign(A,{
  ovlPlayer(v){if(!ovPlayerData(v))return toast('선수를 찾을 수 없습니다.');ovCardOpen('ovp:'+String(v));},
  ovlPerson(v){String(v).startsWith('abr:')?A.ovlPlayer(String(v).slice(4)):ovCardOpen(String(v));},
  ovClubKind(v){ovClubRosterFilter('kind',['all','B','P'].includes(v)?v:'B',true);},
  ovClubPos(v){ovClubRosterFilter('pos',['all','C','1B','2B','3B','SS','LF','CF','RF','DH','SP','RP'].includes(v)?v:'all');},
  ovClubView(v){ovClubRosterFilter('view',['record','tools','bio'].includes(v)?v:'record');},
  ovClubDeal(v){ovClubRosterFilter('deal',['expiring','eligible'].includes(v)?v:'all');},
  ovClubWill(v){ovClubRosterFilter('will',['30','50','free','kop'].includes(String(v))?String(v):'all');},
ovClubLayout(v){ovClubRosterFilter('layout',['composition','lineup'].includes(v)?v:'list');},
  ovClubYear(v){const k=ovClubPageKey();if(!k)return;if(UI.clubExtTab!=='roster')UI.clubExtTab='roster';const y=Number(v);if(!Number.isInteger(y)||y<1||y>G.year)return;UI.clubExt='ovs:'+k+':'+y;render();document.querySelector('.ov-club-card [data-list-action="ovClubYear"]')?.focus({preventScroll:true});}
});
function ovClubRosterFilter(k,v,resetPos=false){
  const key=ovClubPageKey();if(!key)return; /* owner 12-03: the overseas club is a page (UI.clubExt), not a card */
  UI.ovClubFilter={kind:'B',pos:'all',view:'record',layout:'list',will:'all',...(UI.ovClubFilter?.key===key?UI.ovClubFilter:{}),key,[k]:v,...(resetPos?{pos:'all'}:{})};render();
  const a={kind:'ovClubKind',pos:'ovClubPos',view:'ovClubView',layout:'ovClubLayout',deal:'ovClubDeal',will:'ovClubWill'}[k];document.querySelector(`.ov-club-card ${k==='kind'?`[data-a="${a}"][data-v="${v}"]`:`[data-list-action="${a}"]`}`)?.focus({preventScroll:true});
}
