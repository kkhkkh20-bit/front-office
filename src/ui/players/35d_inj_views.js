/* ===== 12-06i FM-style injury views: injury mail (소식함), medical current-injury table, player injury tab =====
   One visual language: body map (35c), red diagnosis, range of absence, treatment chip. Engine text helpers live in 45c_inj_treat.js. */
function injDateS(d){ if(d==null)return '-'; const o=dobj(d); return `${o.y===G.year?'':o.y+'.'}${o.m}.${o.d}`; }
/* mini front/back map with one part lit (table rows) */
function ibmMini(p,h){ const pt=injPartOf(h,p), S={[pt]:{cur:true,tip:pt+(injPartInferred(h)?' (추정)':'')}}; return `<span class="bmap-mini" title="${esc(pt)}">${ibmSvg(S,true)}</span>`; }
function injStatRow(p){ const h=seasonTotal(p,G.year,'1군'); const c=(l,v)=>`<div class="imx-st"><span>${l}</span><b>${v}</b></div>`;
  if(!h)return `<div class="imx-sts"><span class="small muted">올해 1군 기록 없음</span></div>`;
  if(p.isP){ const r=pRate(h); return `<div class="imx-sts">${c('평균자책',h.outs?r.era.toFixed(2):'-')}${c('이닝',ipStr(h.outs||0))}${c('탈삼진',h.so||0)}${c('WHIP',h.outs?r.whip.toFixed(2):'-')}</div>`; }
  const r=bRate(h); return `<div class="imx-sts">${c('타율',h.ab?r.avg.toFixed(3).replace(/^0/,''):'-')}${c('OPS',h.ab?r.ops.toFixed(3).replace(/^0/,''):'-')}${c('홈런',h.hr||0)}${c('경기',h.g||0)}</div>`; }
function injChip(st){ const c=st==='진통제 투혼'?'bad':st==='전문의'?'good':st==='재활 중'?'warn':''; return `<span class="pill ${c} imx-chip">${esc(st)}</span>`; }
/* our club's current injured list + league rank */
function injClubList(tid,lim){ const L=injSquadNow(tid).map(q=>({q,h:q.pain&&!(q.injOut>0)?(q.injHist||[]).find(x=>x.id===q.pain.id):injEpisode(q,true)})).filter(x=>x.h).sort((a,b)=>(b.h.d??0)-(a.h.d??0)), R=injLeagueRank(tid);
  const rows=L.slice(0,lim||99).map(({q,h})=>`<div class="imx-r">${injChip(injTrStatus(q,h))}<button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button><span class="bad">${esc(injName(h.k))}</span><span class="small muted">${injDateS(h.d)}</span><span class="small">${q.injOut>0?injRangeTxt(q.injOut,medRangeW(q.team)):'출전 중'}</span></div>`).join('');
  return `<div class="imx-club"><div class="imx-ch"><b>현재 부상 선수 ${R.n}명</b><span class="small muted"> · 리그에서 ${R.rank}번째로 많음</span></div>${rows||'<p class="small muted">지금 부상 선수가 없습니다.</p>'}</div>`; }
const INJ_OPT_V={doc:['팀닥터에게 맡기','팀닥터에게 맡길'],pain:['진통제를 맞고 출전을 이어가','진통제를 맞고 출전을 이어갈'],spec:['외부 전문 병원에서 재활하','외부 전문 병원에서 재활할']};
/* the injury mail body (mailCard calls this when m.injR is set) */
function injMailHTML(m){ const R=m.injR, p=G.players[R.pid]; if(!p)return ''; const h=(p.injHist||[]).find(x=>x.id===R.injId); if(!h)return '';
  const e=(G.evs||[]).find(x=>x.mid===m.id), O=(e&&e.data&&e.data.opts)||[], open=!!(e&&!e.done&&O.length), nm=injName(h.k), S=injRecState(p,h), act=S.act, pain=S.pain; /* 12-17 QC: the state of the injury the choice targets */
  const cur=e&&e.done&&e.pick!=null&&O[e.pick]?O[e.pick]:(h.tr||'doc'), when=h.d===m.day?'오늘 ':h.d!=null?dmd(h.d)+' ':'';
  const len=(act?`${injRangeTxt(S.rem,medRangeW(p.team))} 결장 예정`:pain?`${S.painLeft?S.painLeft+'일 뒤':'곧'} 재활 시작 예정${S.other?'':' · 진통제 출전 중'}`:'복귀')+(S.other&&S.other.left>S.rem?` · ${injName(S.other.h.k)}(으)로 ${injRangeTxt(S.other.left,medRangeW(p.team))} 결장`:'');
  const head=`<div class="imx-h"><div class="imx-av">${avImg(p,true)}</div><div class="imx-id"><div><b>${esc(p.name)}</b> <span class="small muted">${p.age}세 · ${esc(posLabel(p))}</span></div><div class="imx-dx">${esc(nm)}</div><div class="small"><b>${len}</b> · ${esc(injCauseTxt(p,h))}</div></div><button class="btn sm imx-med" data-a="go" data-v="staff:med">의료 보고서 ›</button></div>`;
  const opt=O.length>1?`<p>이 부상은 ${O.map((o,i)=>i<O.length-1?INJ_OPT_V[o][0]+'거나':INJ_OPT_V[o][1]+' 수 있습니다.').join(' ')}</p>`:'';
  const dec=cur==='pain'?`${p.name}은(는) 진통제를 맞고 출전을 이어${open?'갈 예정입니다':'갑니다'}.`:cur==='spec'?`${p.name}은(는) 외부 전문 병원에서 재활${open?'할 예정입니다':'합니다'}.`:`${p.name}은(는) 팀닥터의 치료를 받${open?'을 예정입니다':'습니다'}.`;
  const story=`<div class="imx-n"><div class="imx-tt"><span class="pill bad">부상</span><span class="small muted">${injDateS(h.d)}</span></div><p>안 좋은 소식입니다. ${esc(posLabel(p))} ${esc(p.name)}이(가) ${when}${esc(injSitTxt(p,h))} 중 ${esc(nm.replace(/ 부상$/,''))} 부상을 당했습니다.</p>${opt}<p>${esc(dec)}</p></div>`;
  const cards=open?`<div class="imx-cs">${O.map((o,i)=>`<div class="imx-c${o===cur?' on':''}"><b>${esc(INJ_TR_L[o])}</b><div class="imx-fx">${esc(injTreatFx(p,o,h))}</div><button class="btn${o===cur?'':' primary'}" data-a="mailAct" data-v="${m.id}:${i}">${o===cur?'기본안으로 결정':'선택'}</button></div>`).join('')}</div>`:'';
  return `<div class="imx">${open?story:''}${head}${cards}${injStatRow(p)}${injClubList(p.team===G.user?G.user:p.team,8)}</div>`; }
/* medical page: FM-style current-injury table. pub: other clubs (public info only) */
function injMedTable(tid,pub,current){
  // Phones show the full recovery list separately. A treatment with missing
  // history still needs its own private row on both layouts.
  const own=!pub&&tid===G.user, status=new Map((own&&current||[]).map(x=>[x.p,x]));
  const L=injSquadNow(tid).map(q=>{
    const h=q.pain&&!(q.injOut>0)?(q.injHist||[]).find(x=>x.id===q.pain.id):q.injHist?.length?injEpisode(q,true):null; /* 12-17 QC: another injury keeping him out comes first */
    if(own&&!h&&q.pain){
      const extra=status.get(q);
      status.set(q,{p:q,st:'pain',t:'진통제 치료 중'+(extra?' · '+extra.t:'')});
    }
    return {q,h};
  }).filter(x=>x.h), up=UI.injSort==='up';
  const shown=new Set(L.map(x=>x.q)), extra=[...status.values()].filter(x=>!shown.has(x.p));
  const info=(q,h)=>injInfoTxt(q,h)+(status.get(q)?.st==='rec'?' · '+status.get(q).t:'');
  const more=extra.length?`<div class="eyebrow">부상·회복 현황 ${extra.length}명</div>${medStatusList(extra)}`:'';
  L.sort((a,b)=>up?(a.h.d??0)-(b.h.d??0):(b.h.d??0)-(a.h.d??0)); const R=injLeagueRank(tid);
  const rows=L.map(({q,h})=>`<tbody class="imt-g"><tr><td class="num" data-l="날짜">${injDateS(h.d)}</td><td data-l="이름"><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> <span class="small muted">${esc(posLabel(q))}</span></td><td data-l="팀 내 비중">${esc(injRoleTxt(q))}</td><td data-l="부상" class="bad">${esc(injName(h.k))}</td><td data-l="신체 상태" class="imt-map">${ibmMini(q,h)}</td><td data-l="치료">${injChip(injTrStatus(q,h))}</td></tr><tr class="imt-ir"><td colspan="6" data-l="정보" class="imt-info">${esc(info(q,h))}</td></tr></tbody>`).join(''); /* info sentence on its own line so the table fits the medical grid column */
  const cards=L.map(({q,h})=>`<div class="imt-cd"><div class="imt-cd-h">${ibmMini(q,h)}<div class="imt-cd-n"><div><button class="lnk" data-a="player" data-v="${q.id}">${esc(q.name)}</button> <span class="small muted">${esc(posLabel(q))} · ${esc(injRoleTxt(q))}</span></div><div class="bad">${esc(injName(h.k))}</div></div>${injChip(injTrStatus(q,h))}</div><div class="imt-info">${esc(info(q,h))}</div></div>`).join(''); /* 390px: stacked cards */
  const archived=pub?[]:mailAllList().filter(m=>m.injArchived&&m.ctx?.tid===tid);
  const history=archived.length?`<details><summary class="small">부상·복귀 개별 소식 (${archived.length})</summary><ul>${archived.map(m=>`<li><button class="lnk" data-a="openMail" data-v="${m.id}">${esc(dmd(m.day)+' · '+m.subj)}</button></li>`).join('')} </ul></details>`:'';
  return `<section class="card imt"><div class="row between"><h3>현재 부상 <em>${R.n}명</em> <span class="small muted">리그에서 ${R.rank}번째로 많음</span></h3>${pub?'<span class="small muted">공개된 부상자 명단 기준</span>':''}</div><div class="imt-w">${L.length?`<table class="sf-t imt-t"><thead><tr><th><button class="lnk" data-a="injSort" data-v="${up?'down':'up'}">날짜 ${up?'▲':'▼'}</button></th><th>이름</th><th>팀 내 비중</th><th>부상</th><th>신체 상태</th><th>치료</th></tr></thead>${rows}</table><div class="imt-cds">${cards}</div>`:more?'':'<p class="small muted">지금 부상 선수가 없습니다.</p>'}${more}</div>${history}</section>`; }
A.injSort=function(v){ UI.injSort=v==='up'?'up':'down'; render(); };
/* player injury tab (FM layout): banner, four stat tiles, big body map + history */
function injuryTabFM(p){ const own=p.team===G.user&&!G.unemp, act=p.injOut>0?injEpisode(p,true):null, pain=p.pain?(p.injHist||[]).find(x=>x.id===p.pain.id):null, cur=act||pain;
  const doc=(()=>{ try{ return teamDoc(); }catch(e){ return null; } })(), S=injSummary(p);
  let rk=1; try{ rk=injHistMult(p)*injAgeF(p)*(p.inj||.15)/.15; }catch(e){} const rl=rk>=1.6?['높음','bad']:rk>=1.15?['평균 이상','warn']:rk>=.85?['평균','']:rk>=.6?['평균 이하','good']:['낮음','good'];
  const chr=(()=>{ try{ return injChronicParts(p); }catch(e){ return []; } })();
  const banner=`<section class="card itb"><div class="itb-who">${own&&doc?`${avImg({persona:'staff',pid:'doc'+G.user,team:G.user,age:doc.age,name:doc.name})}<div><span class="small muted">위험 평가자</span><b>${esc(doc.name)}</b><span class="small">팀닥터</span></div>`:`<div><span class="small muted">위험 평가</span><b>공개 자료</b><span class="small">부상자 명단 기준</span></div>`}</div>
    <div class="itb-mid">${cur?`${esc(injName(cur.k))}${act?`(으)로 ${injTrStatus(p,cur)==='재활 중'?'재활':'치료'} 중. ${injRangeTxt(p.injOut,medRangeW(p.team))} 결장 예상.`:' 통증을 안고 진통제를 맞으며 출전 중.'}`:'부상 없음. 정상 출전 가능.'}</div>
    <div class="itb-r">${cur?`<span class="small muted">부상</span><b class="bad">${esc(injName(cur.k))}</b><span class="small">${act?'복귀 예상 '+esc(injRetTxt(p)):'출전 중'}</span>`:`<span class="small muted">상태</span><b class="good">부상 없음</b><span class="small">위험 ${own?rl[0]:'(추정) '+rl[0]}</span>`}</div></section>`;
  const fat=p.fat||0, wl=p.isP?(fat>=60?['많음','bad']:fat>=30?['보통','']:['가벼움','good']):(fat>=55?['많음','bad']:fat>=25?['보통','']:['가벼움','good']);
  const recent=(()=>{ const L=p.l10||[]; if(p.isP){ const outs=L.reduce((a,x)=>a+(x[0]||0),0); return `최근 ${L.length}경기 ${ipStr(outs)}이닝`; } const pa=L.reduce((a,x)=>a+(x[0]||0)+(x[3]||0)+(x[7]||0),0); return `최근 ${L.length}경기 ${pa}타석`; })();
  let ti=1; try{ ti=trnI(p); }catch(e){} const TL=['회복 위주','보통','강하게','아주 강하게'];
  const form=(()=>{ const f=p.sf&&p.sf.y===G.year?p.sf.m||0:0; return f>=.8?['좋음','good']:f<=-.8?['나쁨','bad']:['보통','']; })(), sta=fat>=60?['피로 누적','bad']:fat>=30?['보통','']:['좋음','good'];
  const tile=(l,v,c,s)=>`<div class="itt"><span class="small muted">${l}</span><b class="${c}">${v}</b><span class="small">${s}</span></div>`;
  const tiles=`<section class="card itts">${tile('경기 소화량',wl[0],wl[1],recent)}${tile('훈련량',own?TL[ti]||'보통':'비공개','',own?'훈련 강도 설정':'다른 구단 정보')}${tile('부상 위험도',own?rl[0]:rl[0]+' (추정)',rl[1],chr.length?'반복되는 부상: '+chr.join(', '):'반복되는 부상 없음')}${tile('몸 상태',sta[0],sta[1],`체력 ${Math.round(100-fat)} · 경기력 ${form[0]}`)}</section>`;
  const OD=injOutDays(p,cur), outSoFar=OD.out; /* 12-17 QC: painkiller days are not 결장 */
  const left=`<section class="card itm"><h3>육체적 상태</h3>${(()=>{ try{ return injBodyMap(p); }catch(e){ return ''; } })()}${cur?`<div class="itm-c"><b class="bad">${esc(injName(cur.k))}</b><div class="small">치료 ${injChip(injTrStatus(p,cur))}</div><div class="small">회복 기간 ${act?injRangeTxt(p.injOut,medRangeW(p.team)):'-'} · 지금까지 결장 기간 ${outSoFar}일${OD.pain?` · 진통제 출전 ${OD.pain}일`:''}</div><div class="small muted">${esc(injCauseTxt(p,cur))}</div></div>`:''}</section>`;
  // Use the same return dates for the rows and both summaries. The medical
  // estimate is already public in the player report. No raw injury stat here.
  const [bodyGrade,bodyTone]=durGrade(medInj(p));
  const date=h=>{
    if(h.d==null)return h.y!=null?h.y+'년':'—';
    const o=dobj(h.d);
    return [o.y,String(o.m).padStart(2,'0'),String(o.d).padStart(2,'0')].join('.');
  };
  const fact=(label,text,cls='')=>`<div><span>${label}</span><b class="${cls}">${text}</b></div>`;
  const summary=`<div class="ith-facts">
    ${fact(own?'부상 체질':'부상 체질(추정)',esc(bodyGrade),bodyTone)}
    ${fact('최근 3년',S.n3+'회 · '+S.d3+'일 결장')}
    ${fact('통산',S.n+'회 · '+S.d+'일 결장')}
    ${(()=>{ let L=[]; try{ L=injSurgList(p); }catch(e){} if(!L.length)return ''; const re=L.filter(x=>x.re||x.fail).length; return `<div><span>큰 수술 ${hq(injSurgTxt(p).join(' · ')+' · 240일 이상 걸린 수술·부상입니다. 수술이 거듭되면 은퇴를 고민할 수 있습니다.','큰 수술 이력')}</span><b class="${L.length>=2?'warn':''}">${L.length}회${re?` · 재수술 ${re}`:''}</b></div>`; })()}
  </div>`;
  const rows=[...S.R].reverse().map(r=>`<div class="ith-r${r.act||r.h===pain?' on':''}">
      <span class="num muted">${date(r.h)}</span>
      <span>${esc(r.part)}${injPartInferred(r.h)?' <span class="muted">(추정)</span>':''}</span>
      <span>${esc(r.name)}${r.surg?' <span class="pill warn">수술</span>':''}${r.h.rs?' <span class="pill bad">재수술</span>':''}</span>
      <span class="num">${r.act?'재활 중 '+r.out+'일째':r.out+'일'}</span>
    </div>`).join('');
  const hist=`<section class="card ith">
    <h3>부상 이력 <em>${S.n}건</em></h3>${summary}
    <div class="ith-l">${rows||'<p class="small muted">기록된 부상이 없습니다.</p>'}</div>
  </section>`;
  return `<div class="itab">${banner}${tiles}<div class="itab-m">${left}${hist}</div></div>`; }
/* 12-10 glass body (45b injGlass): list tag and scout note, shown wherever a GM evaluates a player (profile, scout report, FA, trade, foreign, draft) */
function glassPill(p,g){ try{ g=g||injGlass(p); }catch(e){ return ''; } if(!g.lv)return ''; return `<span class="pill ${g.lv>=2?'bad':'warn'} glass-p" title="${esc(injGlassTxt(p,g))}">${INJ_GLASS_L[g.lv]}</span>`; }
function glassNote(p,g){ try{ g=g||injGlass(p); }catch(e){ return ''; } if(!g.lv)return ''; return `<div class="note ${g.lv>=2?'bad':'warn'} glass-n"><b>${INJ_GLASS_L[g.lv]}</b> ${esc(injGlassTxt(p,g))}</div>`; }
const glassCls=x=>x&&x.glass?(x.glass>=2?' glass-b':' glass-w'):'';
