/* ---------- 인물 카드 공통 틀(감독·코치) ----------
   선수 상황판과 같은 틀을 쓴다: 큰 사진 카드(pf-fmcard), 능력 차트(radarSVG 큰 차트), 세부 능력 표(pf-attribute-*).
   화면에 숫자로 보이던 값만 숫자로, 말로 보이던 값(고집·인지도·성격)은 그대로 말로 보인다. 새로 드러내는 값은 없다. */
/* 사진 카드. o: {av, tid, eyebrow, name, sub, pills, keys:[[이름, 값 HTML, 작은 글]], sum:{t,d}} */
/* 사람 카드 나이: 말풍선에 생년월일(구단주 11-19, 저장 없이 번호로 정한 월일 · 04b_birth bdText) */
function ageT(o){ const t=o&&typeof bdText==='function'?bdText(o):''; return t?`<span title="생년월일 ${t}">${o.age}세</span>`:`${o&&o.age}세`; }
/* Keep a readable name beside every decorative mark. Only a known and exact
   nationality gets a flag. Regions, unknowns and edited text stay verbatim. */
const FO_NATIONS=new Map([
  ['한국','kr'],['대한민국','kr'],['일본','jp'],['미국','us'],['대만','tw'],['중화 타이베이','tw'],
  ['호주','au'],['오스트레일리아','au'],['도미니카공화국','do'],['도미니카 공화국','do'],['도미니카','do'],
  ['베네수엘라','ve'],['푸에르토리코','pr'],['멕시코','mx'],['쿠바','cu'],['네덜란드','nl'],
  ['파나마','pa'],['캐나다','ca'],['콜롬비아','co'],['이탈리아','it'],['이스라엘','il'],['영국','gb'],
  ['니카라과','ni'],['체코','cz'],['중국','cn'],['홍콩','hk'],['태국','th'],['필리핀','ph'],
  ['라오스','la'],['파키스탄','pk'],['스리랑카','lk'],['브라질','br'],['독일','de'],['프랑스','fr'],
  ['스페인','es'],['퀴라소','cw'],['뉴질랜드','nz']
]);
function uiCountry(country){
  const name=String(country||'미상'), code=FO_NATIONS.get(name.trim());
  return code?`<span class="ui-country"><span class="ui-flag" data-iso="${code}" aria-hidden="true"></span>${esc(name)}</span>`:esc(name);
}
function uiClubSeason(id,year){
  if(id==null||!G.teams[id])return '';
  const name=tshort(id,year), show=year==null||(finCurrentSeason(id,year)&&name===tshort(id));
  return `<span class="ui-club-season">${show?badge(id,16):''}<span>${esc(name)}</span></span>`;
}
/* cafe 12-18: a service team (상무) has no club id or emblem: a round letter mark of the badge size beside its name */
function svcBadge(sv){ return `<span class="svc-mark" aria-hidden="true">${esc(String(sv||'').slice(0,1))}</span>`; }
function uiSvcSeason(sv){ return `<span class="ui-club-season">${svcBadge(sv)}<span>${esc(sv)}</span></span>`; }
/* the club of a season line (engine histSvc): the service team, or both for an old line that holds service and parent-club games */
function uiHistClub(p,h){ const S=typeof histSvc==='function'?histSvc(p,h):null, c=uiClubSeason(h.t,h.y); if(!S)return c; if(!S.mix)return uiSvcSeason(S.sv);
  return `<span class="ui-club-season" title="${esc(SVC_MIX_TIP)}">${svcBadge(S.sv)}<span>${esc(S.sv)}·</span></span>${c}`; }
const SVC_MIX_TIP='복무 전후의 2군 경기가 한 줄로 저장된 예전 기록이라 나눌 수 없습니다. 지금은 상무 경기를 따로 적습니다.';
function reportMark(key){
  const icon=({스카우트:'search',코치:'clip',트레이너:'med',운영팀:'brief',감독:'users'})[key];
  return icon?`<i class="pf-source-mark" aria-hidden="true">${navIco(icon)}</i>`:'';
}
/* Use the values the player actually sees, including public estimate ranges.
   Rank at most two strengths and two areas below the first-team reference.
   No hidden attributes or new scouting information enter the board. */
function profileHighlights(d,range){
  if(!d)return '';
  const rows=d.radar.map(axis=>radarField(axis,range,d.exact)).filter(x=>x.score!=null);
  const ref=radarReference();
  const group=(title,icon,positive)=>{
    const list=rows.filter(x=>positive?x.score>ref:x.score<ref).sort((a,b)=>positive?b.score-a.score:a.score-b.score).slice(0,2);
    if(!list.length)return '';
    return `<div class="pf-signal ${positive?'strong':'train'}"><span class="pf-signal-title"><i aria-hidden="true">${navIco(icon)}</i>${title}</span>${list.map(x=>`<span>${esc(x.label)} <b class="num" style="color:${ratingInk(x.score)}">${esc(String(x.shown))}</b></span>`).join('')}</div>`;
  };
  const pairs=group('강점','star',true)+group('보완','target',false);
  return pairs?`<div class="pf-signals" title="능력 차트 6개 항목 중 1군 기준 ${ref}점보다 높거나 낮은 분야입니다.${rows.some(x=>x.label==='구속(km/h)')?' 구속은 표시된 평균 구속을 점수로 환산해 비교합니다.':''}${range?' 추정 범위는 중간값으로 비교합니다.':''}">${pairs}</div>`:'';
}

/* Keep the identity independent of the action. A row may open a person,
   an applicant, or a job. Never put a second button inside that action. */
function staffIdentity(s,o={}){
  const face=o.face||{persona:'coach',pid:s.id,name:s.name,age:s.age,team:o.tid===undefined?G.user:o.tid};
  const role=o.role??CROLE[s.role]?.l??'';
  const meta=o.meta??[esc(role),s.age!=null?ageT(s):''].filter(Boolean).join(' · ');
  return `<span class="ui-person" data-person-id="${esc(s.id)}">${avImg(face)}
    <span class="ui-person-copy"><span class="ui-person-name"><b>${esc(s.name)}</b>${o.tag||''}</span>
    ${meta?`<span class="ui-person-meta">${meta}</span>`:''}</span></span>`;
}
/* One identity row and one set of three summary cells. The player and
   staff renderers supply only their own visible labels and controls. */
function personMasthead({portrait,identity,facts,actions='',staff=false}){
  return `<header class="sheet-head pf-masthead${staff?' pc-hero nolink':''}">
    <div class="pf-name">${portrait}<div>${identity}</div></div>
    <div class="pf-contract-head">${facts}</div>
    <div class="pf-window-actions">${actions}<button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
  </header>`;
}
/* Inline market cards and the PC board retain the side column. On phones
   and tablets the same public data feeds the header above every person tab. */
function staffProfilePanels(o,person,radar,attrs,career=''){
  if(!o.stacked)return personGrid(personHero(person),radar,attrs)+career;
  const {av,tid,name,eyebrow,sub,pills}=person;
  const team=tid!=null&&G.teams[tid]?G.teams[tid]:null;
  const club=team?tname(tid):'';
  const role=club&&eyebrow?.startsWith(club+' ')?eyebrow.slice(club.length+1):eyebrow;
  const label=[team?badge(tid,16)+' '+esc(club):'',esc(role)].filter(Boolean).join(' · ');
  const bio=[sub,person.note].filter(Boolean).join(' · ');
  const facts=person.metrics.map(([label,value,note])=>`<span>${esc(label)} <b>${value}</b>${note?`<small>${esc(note)}</small>`:''}</span>`).join('');
  const identity=`<div class="eyebrow">${label}</div><h2 class="sec nolink"><span class="ps-name">${esc(name)}</span>${pills||''}</h2><p class="pinfo keep">${bio}</p>`;
  const portrait=`<span class="ph-w pf-fm-face">${avImg(av,true)}${cimgBtns(cimgKey(av))}</span>`;
  return {header:personMasthead({portrait,identity,facts,staff:true}),html:personGrid('',radar,attrs)+career};
}
function personHero(o){
  const t=o.tid!=null&&G&&G.teams&&G.teams[o.tid]?G.teams[o.tid]:null;
  const pk=o.btns!=null?null:cimgKey(o.av); /* btns: 사진 버튼을 따로 줄 때(우리 단장은 단장 정보 사진) */
  return `<section class="card pf-fmcard ph pc-hero"><div class="pf-fm-face">${avImg(o.av,true)}${t?`<span class="pf-fm-team">${badge(o.tid,32)}</span>`:''}${o.btns!=null?o.btns:pk?cimgBtns(pk):''}</div>
    <div class="pf-fm-name">${o.eyebrow?`<span class="pc-eb">${esc(o.eyebrow)}</span>`:''}<b class="nolink">${esc(o.name)}</b>${o.sub?`<span>${o.sub}</span>`:''}${o.pills?`<span class="pc-pills">${o.pills}</span>`:''}</div>
    ${o.keys&&o.keys.length?`<div class="pf-fm-key pc-keys">${o.keys.map(([l,v,s])=>`<div><span>${esc(l)}</span><b class="pc-kv">${v}</b>${s?`<small>${s}</small>`:''}</div>`).join('')}</div>`:''}
    ${o.sum?`<div class="pf-fm-role pc-sum"><b>${esc(o.sum.t)}</b>${o.sum.d?`<span>${esc(o.sum.d)}</span>`:''}</div>`:''}</section>`; }
/* 능력 차트: 축 [이름, 내부 값, 내부 값, 보일 말(없으면 화면 숫자)] */
function personRadar(ax,cap,title){ return ''; /* 능력 차트는 선수만(사용자 11-16). 인물 카드는 사진 카드 + 세부 표 */ }
/* 세부 능력 표: cols = [[{h, rows:[[이름, 값, 'n'(숫자)|'w'(말), 설명]], html}]] */
/* Render only the score, range or word actually shown to this user.
   Inferring the band from the midpoint of a public range avoids disclosing hidden ratings. */
function profileMetric(label,value,o={}){
  const shown=String(value??'—'), range=shown.includes('~'), score=ratingMid(shown);
  const small=!o.absolute&&dv20(), n=o.lower?100-score:score;
  const band=score==null||o.text||o.plain?null:ratingBand(n,small);
  const data=band?` data-grade="${band[0]}" style="--c:${ratingUsePrevious?ratingInk(n,small):band[2]}"`:'';
  const tip=[o.help,band&&(range?'추정 범위 중심 · ':'')+band[3]].filter(Boolean).join(' · ');
  return `<div class="pf-attribute-row ui-metric${o.text?' text':''}${o.focus?' dom':''}${o.cls?' '+o.cls:''}"${o.key?` data-cab="${esc(o.key)}"`:''}${tip?` title="${esc(tip)}"`:''}><span>${o.focus?'<i class="coach-dom-dot" aria-hidden="true">●</i> ':''}${esc(label)}</span>${o.delta||''}<b class="pf-score${range||o.range?' pf-rg':''}"${data}>${esc(shown)}</b></div>`;
}
function ratingRanges(small=dv20()){
  const i=small?1:0, bands=ratingPalette();
  return bands.map((band,j)=>{
    const lo=band[i], hi=j?bands[j-1][i]-1:small?80:100;
    return {label:band[3],ink:band[2],range:lo?(lo+'~'+hi):hi+' 이하'};
  });
}
function ratingKey(){
  return (dv20()?'20–80':'100점')+' 기준 · '+ratingRanges().map(g=>g.label+' '+g.range).join(' · ');
}
function ratingGuide(){
  return `<button type="button" class="rating-guide" aria-label="능력치 색상 기준" data-tip="${esc(ratingKey())}">색상 기준</button>`;
}
function ratingPanel(){
  return `<div class="grade-panel"><strong>능력치 · ${dv20()?'20–80':'100점'} 기준</strong>${ratingRanges().map(g=>`<span>${g.label}</span><b style="color:${g.ink}">${g.range}</b>`).join('')}</div>`;
}
function personAttrs(title,cols,foot){
  const scores=cols.some(col=>col.some(g=>g.rows?.some(([,v,k])=>v!=null&&(k==='r'||k==='n'))));
  const row=([l,v,k,d])=>profileMetric(l,k==='r'?Math.round(v):k==='n'?dv(v):v,{absolute:k==='r',text:k!=='r'&&k!=='n',help:d});
  return `<section class="card pf-attributes pc-attrs"><div class="ui-bar pf-section-title"><h3>${navIco('list')}${esc(title)}</h3>${scores?ratingGuide():''}</div><div class="pf-attribute-grid pc-grid${cols.length}">${cols.map(col=>`<div class="pf-attribute-column">${col.map(g=>`<section class="pf-attribute-group"><h3>${esc(g.h)}</h3>${(g.rows||[]).map(row).join('')}${g.html||''}</section>`).join('')}</div>`).join('')}</div>${foot||''}</section>`; }
function personGrid(hero,radar,attrs){ return `<div class="pcx${radar?'':' pcx2'}">${hero}${radar}${attrs}</div>`; } /* 차트가 없으면(실제 축 3개 미만) 사진 카드 | 세부 표 두 칸 */
/* 100점으로 보이던 값을 차트 안쪽 척도로(radarSVG는 dvRaw로 그린다) */
function pcInv(v){ let lo=0, hi=120; for(let i=0;i<28;i++){ const m=(lo+hi)/2; if(dvRaw(m)<v)lo=m; else hi=m; } return (lo+hi)/2; }
const rawAx=(l,v)=>{ const x=pcInv(clamp(v,0,100)); return [l,x,x,String(Math.round(v))]; }; /* 숫자는 화면에 보이던 그대로 */
const wordAx=(l,p,w)=>{ const x=pcInv(p); return [l,x,x,w]; }; /* 말 구간: 대표 위치에만 찍고 말로 보인다 */
const pcStars=n=>`<span class="pc-star">${'★'.repeat(n||0)}<i>${'★'.repeat(Math.max(0,5-(n||0)))}</i></span>`;

/* Ratings S2 (12-15): staff 1~100 in 기술·정신·안목 (52s_staff_rt). Same engine values as the rest of the card; mental numbers only for our own staff, the word for others. */
const SRT_TIP='숫자는 100점 척도의 엔진 값입니다. 옆 단어는 평균적인 사람과 비교한 효과 크기(약간·조금·꽤·크게, ↑ 도움 · ↓ 손해)입니다. 다른 구단·후보의 정신 능력은 말로만 보입니다.';
function staffRtBlock(s,kind,tid){ if(typeof staffRtRows!=='function')return ''; let R=[]; try{ R=staffRtRows(s,kind,tid); }catch(e){ console.error(e); return ''; } if(!R.length)return '';
  const fx=r=>r.w?`<i class="srt-fx ${r.x>0?'up':'dn'}" aria-label="효과 ${r.w} ${r.x>0?'도움':'손해'}">${r.w}${r.x>0?'↑':'↓'}</i>`:'';
  const G2=SRT_G.map(([g,l])=>[l,R.filter(r=>r.g===g)]).filter(([,L])=>L.length);
  return `<div class="srt" data-srt="${esc(kind)}"><div class="srt-h"><b>능력 1~100 · ${G2.map(([l])=>l).join('·')}</b>${hiI(SRT_TIP)}</div><div class="pf-attribute-grid srt-g">${G2.map(([l,L])=>`<section class="pf-attribute-group"><h3>${esc(l)}</h3>${L.map(r=>profileMetric(r.l,r.v==null?r.word:dv(r.v),{key:'srt-'+r.k,text:r.v==null,help:r.help,focus:r.focus,delta:fx(r)})).join('')}</section>`).join('')}</div></div>`; }
/* 감독: 화면에 이미 숫자로 보이는 능력 4개 + 말로만 보이는 고집·인지도(구간 말 그대로) */
const MGR_AB=[['장악력','disc','선수단 기강·불만 관리'],['운영','tac','경기 중 판단(작전·교체 타이밍)'],['안목','eye','유망주·선수 평가 정확도'],['휴식 관리','rest','주전 피로·부상 관리']];
const mgrEgoW=m=>m.ego>=70?'고집 셈':m.ego<=35?'유연함':'고집 보통', mgrFameW=m=>m.fame>=70?'스타 감독':m.fame<=35?'인지도 낮음':'인지도 보통';
function mgrRadarAx(m){ mgrAttr(m); const eg=m.ego>=70?35:m.ego<=35?68:51, fm=m.fame>=70?68:m.fame<=35?35:51; /* 말 구간의 대표 위치만 찍는다 */
  return [...MGR_AB.map(([l,k])=>[l,m[k],m[k]]),['유연성',eg,eg,mgrEgoW(m).replace('고집 보통','보통')],['인지도',fm,fm,mgrFameW(m).replace('인지도 ','').replace(' 감독','')]]; }
/* o: {tid, own, eyebrow, contract(HTML), rel(관계 줄 [[이름,말]])} */
function mgrProfileView(m,o){ o=o||{}; mgrFix(m); const ty=mgrType(m), v=MV[mgrVoice(m)];
  const pills=`${m.fame>=70?'<span class="pill warn">스타 감독</span>':''}${m.ego>=70?'<span class="pill bad">고집</span>':''}${m.interim?'<span class="pill">감독대행</span>':''}${obTag(m.ob)}`;
  const keys=o.own?[['연봉',money(m.sal||0),m.interim?'감독대행':'1년'],...(m.interim?[]:[['계약',`${Math.max(0,m.yrs||0)}년`,'남은 기간']])]:o.cand?[['요구 연봉',money(m.sal||0),'1년'],['계약 시작',`${ctStartS()}`,'시즌']]:[]; /* 다른 구단 감독 연봉은 원래 보이지 않는다 */
  const person={av:{persona:'mgr',pid:m.id,name:m.name,age:m.age,team:o.tid??G.user},tid:o.tid,eyebrow:o.eyebrow||'감독',name:m.name,sub:`${ageT(m)} · ${esc(m.career||'')}`,pills,keys,sum:{t:ty.n,d:ty.d}};
  if(o.stacked){
    person.note=esc(ty.n)+' · '+esc(ty.d);
    const salary=keys[0];
    person.metrics=[['장악력',rchip(m.disc)],['운영',rchip(m.tac)],salary?[salary[0],salary[1],keys[1]?'계약 '+keys[1][1]+' 남음':salary[2]]:['안목',rchip(m.eye)]];
  }
  const radar=personRadar(mgrRadarAx(m),'유연성·인지도는 말로만 봅니다.');
  const cols=[[{h:'능력',rows:MGR_AB.map(([l,k,d])=>[l,m[k],'n',d])},{h:'성격',rows:[['고집',mgrEgoW(m),'w','높을수록 단장 지시를 덜 받아들입니다'],['인지도',mgrFameW(m),'w','팬·언론 관심'],['말투',v?v.l:'-','w',v?v.d:''],...(o.rel||[]).map(([l,w])=>[l,w,'w'])]}],
    [{h:'운영 성향',html:mgrStyleBox(m)+`<p class="small muted keep pc-note">${esc(mgrYouthWord(m.youth))}</p>`}]];
  return staffProfilePanels(o,person,radar,personAttrs('세부 능력',cols,staffRtBlock(m,'mgr',o.tid)),staffCareerBlock(m,'mgr'));
}

/* 코치: 기본 지도·육성과 세부 지도 능력(모두 화면 숫자) */
function coachProfileView(c,o){ /* o.more: 성격·관계 말 줄, o.avTeam: 사진 유니폼 구단(후보) */ o=o||{}; const a=coachUiAb(c), D=CDOM[c.role]||[];
  const role=(c.ax?'보조 ':'')+(CROLE[c.role]?.l||'코치'), S=cStrong(c), W=cWeak(c);
  const person={av:{persona:'coach',pid:c.id,name:c.name,age:c.age,team:o.avTeam!==undefined?o.avTeam:o.tid??G.user},tid:o.tid,eyebrow:o.eyebrow||role,name:c.name,sub:`${ageT(c)}${c.car?' · '+esc(c.car):''}${(()=>{ const o=c.ob&&typeof obOf==='function'?obOf(c.ob):null, l=o&&typeof lifeLine==='function'?lifeLine(o.fid):''; return l?' · '+esc(l):''; })()}`,pills:(typeof coachTag==='function'?coachTag(c):'')+(c.ob?obTag(c.ob):''),
    keys:(F=>[['기본 지도',rchip(c.sk),F?`${esc(CROLE[F.r].l)} ${dv(F.sk)}`:''],['기본 육성',rchip(c.dv),F?`${esc(CROLE[F.r].l)} ${dv(F.dv)}`:'']])(o.from&&CROLE[o.from.r]&&o.from.r!==c.role?o.from:null), /* o.from: offered in another role (89e), big = that role's value, small = home role's */sum:{t:`연 ${money(c.sal||0)}${c.ce?` · ${c.ce}년까지`:''}`,d:c.ax?'선수 육성을 돕는 보조 코치입니다.':(CROLE[c.role]?.d||'')}};
  if(o.stacked){
    person.note=esc(person.sum.d);
    person.metrics=[...person.keys,['연봉',money(c.sal||0),c.ce?c.ce+'년까지':'']];
  }
  const groups=coachAbGroups();
  const hint=k=>`${D.includes(k)?'보직 중점 능력 · ':''}${typeof COACH_AB_HELP!=='undefined'?COACH_AB_HELP[k]||'':''}`;
  const sections=groups.map(([label,keys],i)=>({h:label,html:`<div class="coach-attribute-group" data-cab-group="${i}">${keys.map(k=>profileMetric(coachAbLabel(k),coachAbValue(k,a[k]),{key:k,help:hint(k),focus:D.includes(k),absolute:COACH_MED_KEYS.includes(k)})).join('')}</div>`}));
  const cols=[[...sections.slice(0,2),...(o.more&&o.more.length?[{h:'성격·관계',rows:o.more.map(([l,w,d])=>[l,w,'w',d])}]:[])],[...sections.slice(2),{h:'계산 기준',html:'<p class="pc-note">기본 지도·육성은 세부 능력을 종합한 값입니다. 현재 근무 값에는 감독 사단·궁합이 반영됩니다.</p>'}]];
  if(c.aw?.length)cols[1].push({h:'수상 이력',rows:c.aw.map(x=>[x.slice(0,4),x.slice(5),'w'])});
  if(c.ch?.length)cols[1].push({h:'거쳐 온 자리',rows:cpHistTxt(c.ch).slice(0,4).map(t=>{ const m=/^(.*) \((.*)\)$/.exec(t); return m?[m[2],m[1],'w']:['',t,'w']; })}); /* shared coach pool history (91d_coach_pool) */
  const tags=`${S.map(k=>`<span class="pill good" title="${esc(hint(k))}">${CAB[k]} 강점</span>`).join('')}${W.map(k=>`<span class="pill warn">${CAB[k]} 약함</span>`).join('')}`;
  const foot=staffRtBlock(c,'coach',o.tid)+`<p class="pc-note coach-attribute-legend">● ${esc(role)}의 중점 능력 · 숫자는 보정 전 기본 능력입니다.${dv20()?' 근력 강화·체력 관리·재활 지도는 100점 기준입니다.':''} 집중 항목과 선수 연령에 맞는 지도·육성 능력이 훈련에 반영됩니다.</p>${tags?`<div class="pc-tags">${tags}</div>`:''}`;
  return staffProfilePanels(o,person,'',personAttrs(`세부 기본 능력 ${Object.keys(CAB).length+1}개 · ${dv20()?'20–80 / 100점':'100점'} 척도`,cols,foot).replace('pc-attrs','pc-attrs coach-attributes'),staffCareerBlock(c,'coach'));
}

/* 인물 창(personSheet)에서 쓰는 큰 카드. 없으면 null(옛 카드 그대로). rest: 카드 아래에 이어 붙일 면담·관계 상자 */
function personProfileOf(k,stacked=false){
  const profile=(view,bio,network='')=>stacked
    ?{...view,bio,rest:(bio?.details||'')+network}
    :{html:view,rest:(bio||'')+network};
  const [kind,a]=String(k).split(':');
  if(kind==='mgr'||kind==='omgr'||kind==='xmgr'){ const m=kind==='mgr'?G.mgr[G.user]:kind==='xmgr'?exMgrOf(a):G.mgr[+a]; if(!m)return null; const tid=kind==='mgr'?G.user:kind==='omgr'?+a:null, rel=[];
    if(kind==='mgr'&&G.coach){ const C=coachesOf(G.user), cl=CKEYS.filter(r=>C[r]&&C[r].clan===m.id).map(r=>C[r].name); if(cl.length)rel.push(['감독 사단',cl.join(', ')]); }
    if(G.coach)try{ rel.push(...clanMgrRows(m,tid)); }catch(e){} /* 사단 규모·가까워진 코치·따라 나온 코치(89b_staff_loyalty) */
    if(kind==='mgr'){ const fav=playersOf(G.user).filter(p=>p.promise&&p.promise.until>=G.day).map(p=>p.name); if(fav.length)rel.push(['출전 약속',fav.join(', ')]); }
    return profile(mgrProfileView(m,{stacked,own:kind==='mgr',tid,eyebrow:kind==='mgr'?(m.interim?'감독대행':'1군 감독'):kind==='omgr'?`${tname(tid)} 감독`:'전 감독',rel}),null,networkPersonBlock(m,'mgr')); }
  if(kind==='c'){ const st=staffPerson(k); if(!st)return null; const cw=(()=>{ try{ return clanCoachWord(st.s,st.tid); }catch(e){ return null; } })(); return profile(coachProfileView(st.s,{stacked,tid:st.tid,more:cw?[['감독과의 사이',cw[0],cw[1]]]:[]}),staffBioBox(st.s,'coach',st.tid,true,false,stacked),networkPersonBlock(st.s,'coach')); }
  if(kind==='sc'||kind==='an'||kind==='ost'){ const st=staffPerson(k); if(!st)return null; const J=st.kind==='scout'?'스카우트':'전력분석원';
    return profile(staffProfileView(st.s,st.kind,{stacked,tid:st.tid,eyebrow:st.tid==null?`무소속 ${J} 후보`:st.tid!==G.user?`${tname(st.tid)} ${J}`:J}),staffBioBox(st.s,st.kind,st.tid,true,true,stacked),networkPersonBlock(st.s,st.kind)); } /* 분야 능력 숫자는 카드 안 차트·표로, 아래 상자는 희망 보직·멘탈·관계·면담 */
  if(kind==='oc'){ const tid=+a, role=String(k).split(':')[2], c=G.coach&&coachesOf(tid)[role]; if(!c)return null; const h=u01('cpers',c.id), m=G.mgr[tid];
    const more=[['성격',h<.33?'원칙형':h<.66?'소통형':'열정형',h<.33?'규율을 중시합니다':h<.66?'선수와 대화를 많이 합니다':'훈련량이 많고 목소리가 큽니다'],['감독',m?m.name:'-'],...((cw=>cw?[['감독과의 사이',cw[0],cw[1]]]:[])((()=>{ try{ return clanCoachWord(c,tid); }catch(e){ return null; } })()))];
    return profile(coachProfileView(c,{stacked,tid,eyebrow:`${tname(tid)} ${CROLE[role]?.l||'코치'}`,more}),staffBioBox(c,'coach',tid,true,false,stacked)); }
  if(kind==='gm'){ const tid=+a, g=team(tid)&&gmOf(tid); if(!g)return null; return {html:ogmProfileView(g,tid),rest:''}; }
  if(kind==='own'||kind==='ceo')return {html:bossProfileView(kind,G.user),rest:''};
  if(kind==='oown'||kind==='oceo'){ const tid=+a; if(!team(tid)||tid===G.user)return null; return {html:bossProfileView(kind,tid),rest:''}; }
  if(kind==='rep'){ const r=repById(a); return r?{html:repProfileView(r),rest:''}:null; }
  if(kind==='agt'){ const ag=agById(+a); return ag?{html:agtProfileView(ag),rest:''}:null; }
  return null; }

/* 스카우트·전력분석원(우리·다른 구단): 화면에 숫자로 보이던 분야 능력 3개 + 말로만 보이던 멘탈 3개(구간 대표 위치) */
const STAFF_OF={scout:[['pitch','투수 평가','투수'],['bat','타자 평가','타자'],['potential','잠재력 판별','잠재력']],analyst:[['opp','상대 전력분석','상대 분석'],['trk','트래킹 해석','트래킹'],['vid','영상 분석','영상']]};
const traitPos=v=>v>=78?86:v>=62?70:v>=42?52:v>=28?35:22; /* staffTraitWord 구간의 가운데 */
function staffJob(s,kind){ if(kind!=='scout')return AROLE[s.role]?.l||''; return s.role==='intl'?`해외 ${IREG[s.region]?IREG[s.region].l:s.region||''}`:`${SROLE[s.role||'am']}${s.region?' · '+s.region:''}`; }
function staffProfileView(s,kind,o){ o=o||{}; stAttr(s); const P=staffProfile(s,kind), F=STAFF_OF[kind], sc=kind==='scout', tid=o.tid===undefined?G.user:o.tid;
  const sumD=sc?(s.role==='intl'?'해외 리그 선수를 봅니다.':s.role==='pro'?'다른 구단 선수를 봅니다.':'아마추어 선수를 봅니다.'):(AROLE[s.role]?.d||'');
  const person={av:{persona:'staff',role:sc?'scout':'ana',pid:s.id,team:tid,age:s.age,name:s.name},tid,eyebrow:o.eyebrow,name:s.name,sub:`${ageT(s)}${s.car?' · '+esc(s.car):''}${(()=>{ const o=s.ob&&typeof obOf==='function'?obOf(s.ob):null, l=o&&typeof lifeLine==='function'?lifeLine(o.fid):''; return l?' · '+esc(l):''; })()}`,pills:sc&&s.spec?`<span class="pill acc">${esc(SC_SPEC[s.spec])}</span>`:'',
    keys:[['능력',pcStars(s.skill),''],[tid==null?'요구 연봉':'연봉',money(s.sal||0),'1년']],sum:{t:staffJob(s,kind),d:sumD}};
  if(o.stacked){
    person.pills+=staffAgePill(s,kind);
    const focus=F.find(([k])=>k===s.role);
    person.metrics=[person.keys[0],focus?[focus[2],rchip(staffOfficeV(s,kind,focus[0]))]:['담당',esc(person.sum.t||'미배정')],person.keys[1]];
    person.note=esc(focus?person.sum.t:sumD);
  }
  const radar=personRadar([...F.map(([k,,l])=>{ const v=staffOfficeV(s,kind,k); return [l,v,v]; }),...Object.entries(STAFF_MENTAL).map(([k,l])=>wordAx(l,traitPos(P.mental[k]),staffTraitWord(P.mental[k])))],'프로의식·인내심·적응력은 말로만 봅니다.');
  const duty=[['보직',staffJob(s,kind),'w'],...(sc&&s.spec?[['특기',SC_SPEC[s.spec],'w',(s.skill||0)<5?`${s.spec==='P'?'투수':'타자'}를 볼 때 한 단계 정확합니다(${s.spec==='P'?'투수':'타자'} 평가에 반영)`:'능력이 이미 최고 단계라 특기로 더 정확해지지는 않습니다']]:[]),...(sc&&typeof scHomeTxt==='function'?[['고향',scHomeTxt(s),'w']]:[]),...(sc&&typeof scFam==='function'?(()=>{ const R=[...Object.keys(typeof IREG==='object'?IREG:{}),...(typeof REG!=='undefined'?REG:[])], L=R.map(r=>[r,scFam(s,r)]).filter(x=>x[1]>=30).sort((a,b)=>b[1]-a[1]).slice(0,4); return [['현지 이해도',L.length?L.map(([r,v])=>`${IREG&&IREG[r]?IREG[r].l:r} ${v}`).join(' · '):'익숙한 지역 없음','w']]; })():[]), /* cafe 12-05 (다다고): show which regions (incl. overseas) a scout knows */['소속',tid==null?'무소속 · 채용 후보':tname(tid),'w']];
  const cols=[[{h:'업무 능력',rows:F.map(([k,l])=>[l,staffOfficeV(s,kind,k),'n'])}],[{h:'담당',rows:duty}]];
  const view=staffProfilePanels(o,person,radar,personAttrs('세부 능력',cols));
  return o.stacked?view:view.replace('pc-hero','pc-hero nolink');
}

/* 다른 구단 단장: 화면에 100점으로 보이던 능력 4개(선수 보는 눈·협상력·구단 설계·재정 운영) */
const GM_AB=[['선수 보는 눈','eye','성적 운에 덜 속습니다'],['협상력','neg','트레이드에서 부르는 조건'],['구단 설계','plan','감독 야구에 맞는 선수를 찾는 일관성'],['재정 운영','money','노장 FA에 돈을 덜 씁니다']];
function ogmProfileView(g,tid){ const A=gmAbil(g), rc=gmRecord(tid), gc=gmCon(g,tid), v=gmVoice(g), T=GMT[g.trait]||{l:'단장대행',d:''};
  const tags=(typeof aiGmTags==='function'?aiGmTags(tid):[]).map(x=>`<span class="pill" title="${esc(x.d)}">${esc(x.l)}</span>`).join('');
  const hero=personHero({av:{persona:'gm',pid:g.id,team:tid,age:g.age,female:g.f,name:g.name},tid,eyebrow:`${tname(tid)} 단장`,name:g.name,sub:`${g.age?g.age+'세':''}${g.car?' · '+esc(g.car):''}`,pills:(g.ob?obTag(g.ob):'')+tags,
    keys:[...(gc?[['연봉',money(gc.sal),`${gc.y1}년까지`]]:[]),['재임',rc&&rc.n?`${rc.n}시즌`:`${g.since}년~`,rc&&rc.n?`평균 ${rc.avg.toFixed(1)}위${rc.ch?` · 우승 ${rc.ch}회`:''}`:'취임']],sum:{t:T.l,d:T.d}});
  const radar=A?personRadar(GM_AB.map(([l,k])=>rawAx(l,A[k]))):'';
  const rel=[['성향',T.l,'w',T.d],...(v&&GMV[v]?[['말투',GMV[v].l,'w',GMV[v].d]]:[]),['우리와 친분',relLabel(team(tid).rel),'w']];
  const cols=A?[[{h:'능력 · 100점',rows:GM_AB.map(([l,k,d])=>[l,A[k],'r',d])}],[{h:'성향·관계',rows:rel}]]:[[{h:'성향·관계',rows:rel}]];
  return personGrid(hero,radar,personAttrs('세부 능력',cols))+aiPersonalView(g);
}

/* 우리 단장: 능력 수치가 따로 없다. 이미 화면에 보이는 실적(트레이드 WAR 차·다른 단장 친분·평균 순위·결산 손익)을 같은 네 축의 말로 */
function meAxes(){ const T=meTradeStats(), seas=((G.myC&&G.myC.seas)||[]).filter(x=>!x.part&&x.rank), N=G.teams.length;
  const ys=new Set(seas.map(x=>x.y)), nets=(G.history||[]).filter(h=>ys.has(h.y)&&h.user&&h.user.net!=null).map(h=>h.user.net);
  const gr=G.unemp?[]:G.teams.filter(t=>t.id!==G.user&&t.rel!=null).map(t=>t.rel), R=[];
  R.push(T.n?{l:'선수 보는 눈',p:clamp(50+T.net*4,20,95),w:`${T.net>=0?'+':''}${T.net.toFixed(1)} WAR`,t:`트레이드 ${T.n}건 · 거래 뒤 WAR 차 합계`}:{l:'선수 보는 눈',t:'트레이드를 하면 거래 뒤 WAR 차로 봅니다'});
  if(gr.length){ const r=avg(gr); R.push({l:'협상력',p:r>=80?85:r>=65?72:r>=45?55:r>=30?38:25,w:r>=80?'막역':r>=65?'친함':r>=45?'무난':r>=30?'서먹':'껄끄러움',wl:relLabel(r),t:'다른 구단 단장들과의 평균 친분. 친할수록 같은 선수를 싸게 받습니다'}); } else R.push({l:'협상력',t:'구단을 맡으면 다른 단장과의 친분으로 봅니다'});
  if(seas.length){ const a=avg(seas.map(x=>x.rank)); R.push({l:'구단 설계',p:clamp(95-(a-1)/Math.max(1,N-1)*70,20,95),w:`평균 ${a.toFixed(1)}위`,t:`마친 ${seas.length}시즌 순위 평균`}); } else R.push({l:'구단 설계',t:'시즌을 마치면 순위로 봅니다'});
  if(nets.length){ const n=avg(nets); R.push({l:'재정 운영',p:clamp(50+n/100*1.5,20,92),w:`${n>=0?'흑자':'적자'} ${money(Math.abs(n))}`,t:`마친 ${nets.length}시즌 결산 손익 평균`}); } else R.push({l:'재정 운영',t:'시즌 결산이 나오면 손익으로 봅니다'});
  return R; }
function meProfileView(){ const P=G.gmP, C=G.unemp?null:(()=>{ try{ return myCInit(); }catch(e){ return null; } })(), age=meAge(), nick=meNick(), rep=gmFame(), R=meAxes(), real=R.filter(x=>x.p!=null);
  const btns=`<span class="cimg-b"><label class="btn small" title="갤러리 사진으로 바꾸기">사진<input type="file" accept="image/*" data-meimg hidden></label>${P.img?'<button class="btn small" data-a="meImgDel">원래대로</button>':''}<button class="btn small" data-a="gpEdit">고치기</button></span>`;
  const hero=personHero({av:meAv(),tid:G.unemp?null:G.user,btns,eyebrow:ovgmJob()?ovgmClubTitle(ovgmJob())+' 단장':G.unemp?'야인':`${tname(G.user)} 단장${C&&C.y0?` · ${C.y0}년부터`:''}`,name:P.name,sub:`${age}세 · ${esc(GM_BG[P.bg]||'')}`,
    pills:`${nick?`<span class="pill acc">별명: ${esc(nick)}</span>`:''}${GMV[P.voice]?`<span class="pill">말투 · ${esc(GMV[P.voice].l)}</span>`:''}`,
    keys:[['명성',String(rep),esc(repLabel(rep))],...(G.unemp?[]:[['구단주 신뢰',String(Math.round(team(G.user).trust)),'']])],sum:{t:GM_BG[P.bg]||'',d:GM_BGD[P.bg]?GM_BGD[P.bg]+'.':''}});
  const radar=real.length>=3?personRadar(R.map(x=>x.p!=null?wordAx(x.l,x.p,x.w):wordAx(x.l,50,'기록 없음')),'실적으로 봅니다. 기록이 쌓일수록 정확해집니다.','실적 차트'):'';
  const cols=[[{h:'실적',rows:R.map(x=>[x.l,x.p!=null?(x.wl||x.w):'기록 없음','w',x.t])}],[{h:'단장 정보',rows:[['출신',GM_BG[P.bg]||'-','w',GM_BGD[P.bg]||''],['말투',GMV[P.voice]?GMV[P.voice].l:'담백','w'],...meTags().slice(0,3).map(x=>['스타일',x.l,'w',x.d])]}]];
  return personGrid(hero,radar,personAttrs('세부 정보',cols,radar?'':`<p class="small muted keep pc-note">시즌을 마치고 트레이드가 쌓이면 실적 차트가 나옵니다.</p>`));
}

/* 구단주·사장(우리·다른 구단): 수치 축이 적다. 구단주는 평가 비중 3축, 사장은 차트 없이 말로만 */
const OW_AX=[['순위',0,'순위 성적'],['재정',2,'재정'],['여론',3,'팬 여론']], owW=w=>w>=1.3?'가장 중시':w>=.8?'중시':'덜 봄';
function bossProfileView(kind,tid){ const mine=tid===G.user, t=team(tid), B=bossOf(tid), isOwn=kind==='own'||kind==='oown', x=isOwn?B.own:B.ceo, ow=OWNER[t.owner];
  if(!isOwn&&x.self){ const P=G.gmLeg&&G.gmLeg.pres; /* 단장 겸 사장(cafe 12-09) */ const hero=personHero({av:Object.assign(meAv(),{team:tid}),tid,eyebrow:'대표이사 사장 (겸 단장)',name:x.name,sub:`${ageT(x)} · ${esc(x.car||'')}`,keys:mine?[['예산 여유',money(budget().roomGoal),'올해']]:[],sum:{t:'단장 겸 사장',d:'구단주가 맡긴 대표이사(사장) 자리를 단장이 겸하고 있습니다. 사장 지시·동석 초대는 없습니다.'}});
    return personGrid(hero,'',personAttrs('세부 정보',[[{h:'관계',rows:[['구단주',B.own.name,'w','구단주에게 직접 보고합니다'],['취임',P&&P.took!=null?P.took+'년':'-','w'],['전임 사장',P&&P.prevCeo?P.prevCeo.name:'-','w']]}]])); }
  const c=u01('ceoP',B.ceo.id), bud=40+c*40, fld=30+u01('ceoQ',B.ceo.id)*50;
  const keys=isOwn?(mine?[['신뢰',String(Math.round(t.trust)),t.trust>=60?'두터운 신임':t.trust>=40?'지켜보는 중':t.trust>=25?'불신':'경질 검토']]:[['올해 목표',`${goalRankOf(tid)}위 이내`,'']]):(mine?[['예산 여유',money(budget().roomGoal),'올해']]:[]);
  const hero=personHero({av:isOwn?{persona:'own',pid:x.id,team:tid,age:x.age,name:x.name}:{persona:'staff',pid:x.id,team:tid,age:x.age,name:x.name},tid,eyebrow:mine?(isOwn?'구단주':'대표이사 사장'):`${tname(tid)} ${isOwn?'구단주':'사장'}`,name:x.name,sub:`${ageT(x)}${!isOwn&&x.car?' · '+esc(x.car):''}`,
    keys,sum:isOwn?{t:ow.label,d:OWNTRAIT[t.owner]||ow.msg}:{t:c>.5?'진취적':'보수적',d:c>.5?'투자에 비교적 열려 있습니다.':'지출 하나하나를 따집니다.'}});
  if(isOwn){ const radar=personRadar(OW_AX.map(([l,i])=>wordAx(l,clamp(25+ow.w[i]*40,20,95),owW(ow.w[i]))),'단장을 평가할 때 보는 비중입니다.','평가 비중');
    const cols=[[{h:'평가 비중',rows:OW_AX.map(([,i,l])=>[l,owW(ow.w[i]),'w'])}],[{h:'구단',rows:[['야구장',CW_ATT_S[cwAtt('own',tid)],'w'],['사장',B.ceo.name,'w'],['단장',mine?(G.gmP?.name||'-'):(gmOf(tid)?gmOf(tid).name:'-'),'w'],...(mine?[['친밀도',cwRapLbl(cwRap('own')),'w','홈경기 동석으로 오릅니다']]:[['운영',modeLabel(t),'w']]),['구단 형태',t.indie?'독립구단(투자사)':'모기업 구단','w']]}]];
    return personGrid(hero,radar,personAttrs('세부 정보',cols)); }
  const cols=[[{h:'성향',rows:[['투자',c>.5?'진취적':'보수적','w'],['야구장',CW_ATT_S[cwAtt('ceo',tid)],'w'],['예산 재량',bud>=65?'넓음':bud>=52?'보통':'좁음','w'],['현장 이해',fld>=62?'깊음':fld>=46?'보통':'얕음','w']]}],[{h:'관계',rows:[['구단주',B.own.name,'w','구단주의 뜻을 단장에게 전합니다'],...(mine?[['친밀도',cwRapLbl(cwRap('ceo')),'w','홈경기를 함께 보면 오릅니다']]:[])]}]];
  return personGrid(hero,'',personAttrs('세부 정보',cols)); }

/* 기자: 영향력(별) 하나뿐이라 차트 없이 */
function repProfileView(r){ const O=(typeof OUTLET_DEF!=='undefined'&&OUTLET_DEF[r.outlet])||{}, S=PR_STYLE[r.style]||{l:'',d:''};
  const hero=personHero({av:{persona:'agent',pid:r.id+r.name,age:r.age,female:r.female,expr:relEx(r.rel),name:r.name},eyebrow:`${r.outlet} 기자`,name:r.name,sub:`${r.age?r.age+'세 · ':''}${esc(r.field||'')}`,
    keys:[['영향력',`<span class="pc-star">${'★'.repeat(r.inf||0)}</span>`,''],['관계',esc(relLabel(r.rel)),'']],sum:{t:S.l,d:S.d}});
  const cols=[[{h:'기자',rows:[['매체',r.outlet,'w'],['매체 논조',OUTLET_LEAN[O.lean]||'-','w'],['분야',r.field||'-','w'],['성향',S.l,'w']]}],[{h:'관계',rows:[['단장과 관계',relLabel(r.rel),'w'],...(r.last?[['최근 변화',`${dsh(r.last.d)} ${r.last.why} · ${r.last.dv>0?'가까워짐':r.last.dv<0?'멀어짐':'그대로'}`,'w']]:[]),['귀띔','아주 가까우면 다른 구단 동향을 알려 줍니다','w']]}]];
  return personGrid(hero,'',personAttrs('세부 정보',cols)); }

/* 에이전트: 협상력·시장 정보는 회사 규모에서 나온 말 */
function agtProfileView(ag){ const st=AG_STYLE[ag.style]||AG_STYLE.rel, cl=faLive()?agClients(ag):[], r=agRel(ag), dl=(ag.deals&&ag.deals[G.user])||0, all=agClientsAll(ag), F0=agFirm(ag);
  const hero=personHero({av:{persona:'agent',pid:'agt'+ag.id+ag.name,age:agAge(ag),female:!!ag.female,expr:relEx(r),name:ag.name},eyebrow:ag.firm,name:ag.name,sub:esc(`${AG_SIZE[ag.size]||''} · 경력 ${ag.exp||1}년${ag.act===false?' · 은퇴':''}`),
    keys:[['고객',`${all.length}/${AG_MAX_CL}명`,''],['우리 선수',`${all.filter(p=>p.team===G.user).length}/${AG_MAX_CLUB}명`,''],['우리와 계약',`${dl}건`,''],['FA 고객',`${cl.length}명`,'이번 겨울']],sum:{t:st.l,d:st.d}});
  const cols=[[{h:'에이전트',rows:[['소속',ag.firm,'w'],['규모',AG_SIZE[ag.size]||'-','w'],['회사 평판',String(agRepOf(ag)),'w'],['전문 분야',F0&&F0.spec?AG_SPEC[F0.spec]:'두루','w'],['수수료',`${agFee(ag)}%`,'w'],['협상력',ag.size==='big'?'강함':ag.size==='mid'?'보통':'약함','w'],['시장 정보',ag.size==='big'?'넓음':'보통','w']]}],[{h:'관계',rows:[['친분',agRelLab(r),'w'],...(all.length?[['고객',all.slice(0,8).map(p=>p.name).join(', ')+(all.length>8?' 등':''),'w']]:[]),...(cl.length?[['FA 고객',cl.map(p=>p.name).join(', '),'w']]:[])]}]];
  return personGrid(hero,'',personAttrs('세부 정보',cols)); }


function aiPersonalView(g){const S=g.personal;if(!S)return '<p class="small muted">개인 활동 기록이 아직 없습니다.</p>';const level=S.cash<10?'빠듯함':S.cash<100?'생활 여유':S.cash<1000?'여유 있음':'넉넉함';return `<section class="card"><h3>${esc(g.name)} 단장 · 개인 생활 · 자금 ${level}</h3><p class="small muted">자기 연봉에서 모아 쓰는 개인 자금입니다.</p>${S.history.filter(x=>x.amount<0).slice(0,5).map(x=>`<p class="small">${dmd(x.day)} · ${esc(x.text)} (${pmoney(-x.amount)})</p>`).join('')||'<p class="small muted">최근 개인 지출 없음</p>'}</section>`;}
