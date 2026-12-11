/* 해외 에이전시 화면(owner 12-01, 엔진 35j_agencies): 에이전시 카드(주력 지역·규모·관계·고객) + 고른 에이전시의 고객 목록(소개받은 선수·스카우트가 아는 선수, 나머지는 미공개 수) */
function agcView(){ if(G.unemp)return csec('해외 에이전시','<p class="small muted">구단이 없습니다.</p>');
  const sel=UI.agcSel&&agcDef(UI.agcSel)?UI.agcSel:AGC[0].k, by={}; for(const e of rfRowsAll()){ const k=agcOf(e); (by[k]=by[k]||[]).push(e); }
  const cards=AGC.map(a=>{ const st=agcState(a.k), L=by[a.k]||[], intro=L.filter(e=>st.intro[e.i]!=null).length, why=agcMeetWhy(a.k);
    return `<div class="agc-c${a.k===sel?' on':''}" data-a="agcSel" data-v="${a.k}" role="button" tabindex="0"><div class="agc-h"><b>${esc(a.n)}</b><span class="small agc-st">${'★'.repeat(a.tier)}</span></div><small class="muted agc-d" title="${esc(a.d)}">${esc(IREG[a.reg]?IREG[a.reg].l:a.reg)} · ${esc(a.d)}</small>
      <div class="agc-r"><div class="agc-rel"><span>관계 ${st.rel} · 고객 ${L.length} · 소개 ${intro}</span><i style="width:${st.rel}%"></i></div><button class="btn small" data-a="agcMeet" data-v="${a.k}"${why?` disabled title="${esc(why)}"`:''}>미팅 ${money(AGC_COST[a.tier])}</button></div></div>`; }).join('');
  const a=agcDef(sel), st=agcState(sel), L=by[sel]||[], D0=depth(G.user);
  const shown=L.filter(e=>st.intro[e.i]!=null||rfFound(e)).map(e=>{ const q=ovClubRosterPerson({id:e.i,name:e.n,pos:wpsPos(e),isP:!!e.P,age:e.a},G.year); return {e,q,G:rfGrade(e,q.S,D0),sty:rfStyS(q.S,e),intro:st.intro[e.i]!=null}; })
    .sort((x,y)=>Number(y.intro)-Number(x.intro)||(y.q.S?.overall?.hi??0)-(x.q.S?.overall?.hi??0));
  const row=r=>`<tr data-ov-player="${esc(String(r.e.i))}"><td>${r.intro?'<span class="pill acc">소개</span>':'<span class="pill">스카우트</span>'}</td><td><span class="rf-g ${r.G.c}" title="${esc(r.G.why||'')}">${r.G.g}</span></td><td><button type="button" class="ov-public-player rf-nm" data-a="ovlPlayer" data-v="${esc(String(r.e.i))}"><span><b>${esc(r.e.n)}</b><small>${esc(r.intro?agcWhy(r.e.i):r.q.e?.na||'')}</small></span></button></td><td>${ovqTeamBtn(r.e.lg,r.e.c,ovlNm(r.e.lg,r.e.c))} <span class="small muted">${esc(OVL_LBL[r.e.lg]||'')}</span></td><td><span class="pp">${esc(r.q.pos||'—')}</span></td><td class="small">${r.sty?esc(RF_STY_L[r.sty]||''):'<span class="muted">?</span>'}</td><td>${r.e.a??'—'}</td><td>${r.q.S?.overall?`<span class="ov-public-rating">${r.q.S.overall.lo}~${r.q.S.overall.hi}</span>`:'<span class="muted">미조사</span>'}</td><td>${r.q.W?`<span class="pill ${r.q.W.cls}">${esc(r.q.W.l)} ${r.q.W.v}</span>`:'<span class="muted">—</span>'}</td></tr>`;
  /* cafe 12-12 (마스터쉐프): filter known clients by estimated overall, age, position group and interest in coming to Korea */
  const F=Object.assign({ov:'0',age:'0',pos:'all',kw:'all'},UI.agcF||{}), PG={P:['선발','불펜'],C:['포수'],IF:['1루수','2루수','3루수','유격수'],OF:['좌익수','중견수','우익수'],DH:['지명타자']};
  const fit=r=>{ const hi=r.q.S?.overall?.hi; if(+F.ov&&!(hi>=+F.ov))return false; if(+F.age&&!(r.e.a!=null&&r.e.a<=+F.age))return false;
    if(F.pos!=='all'&&!(PG[F.pos]||[]).includes(r.q.pos))return false; if(F.kw==='yes'&&!(r.q.W&&r.q.W.l!=='관심 없음'))return false; if(F.kw==='good'&&!(r.q.W&&r.q.W.v>=50))return false; return true; };
  const fSel=(k,O)=>`<select data-a="agcF" data-k="${k}" aria-label="고객 거르기">${O.map(([v,l])=>`<option value="${v}"${String(F[k])===v?' selected':''}>${l}</option>`).join('')}</select>`;
  const filt=`<div class="row agc-filter" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${fSel('ov',[['0','종합 전체'],['60','추정 최고 60+'],['70','70+'],['80','80+'],['90','90+']])}${fSel('age',[['0','나이 전체'],['25','25세 이하'],['28','28세 이하'],['31','31세 이하'],['34','34세 이하']])}${fSel('pos',[['all','포지션 전체'],['P','투수'],['C','포수'],['IF','내야수'],['OF','외야수'],['DH','지명타자']])}${fSel('kw',[['all','한국행 전체'],['yes','관심 있음'],['good','긍정적 이상']])}</div>`;
  const all=shown.length, shown2=shown.filter(fit);
  const hidden=L.length-shown.length, N=60;
  const list=shown.length?filt+(shown2.length?'':'<p class="small muted">조건에 맞는 고객이 없습니다.</p>')+`<div class="ovav"><div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="에이전시 고객 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th></th><th>추천</th><th>선수</th><th>소속</th><th>포지션</th><th>유형</th><th>나이</th><th>종합 추정</th><th>한국행</th></tr></thead><tbody>${shown2.slice(0,N).map(row).join('')}</tbody></table></div></div>`:'<p class="small muted">아직 아는 고객이 없습니다.</p>';
  /* 12-03 owner (위 칸이 표를 밀어냄): PC = agency list beside the chosen agency's clients; the help lines live in the (i) tips */
  return `<div class="rf-grid agc-md">${tfBox('tf-agc','해외 에이전시'+hiI("에이전시는 예산과 외국인 공석에 맞고 한국행 가능성이 있는 고객 가운데, 리그 외국인 선수 중간 수준 근처 이상으로 보는 선수를 소개합니다. 대형 에이전시일수록 고객을 정확히 봅니다. 마이너 계약이나 작은 보장 계약에 묶인 고객은 에이전시가 원 구단의 이적 동의를 주선해 21일 동안 문의할 수 있게 합니다. 관계 50부터 월중 소식을 받으며, 관계가 좋으면 협상 조건을 맞추기 쉬워집니다. 유료 미팅은 30일에 한 번 가능합니다. 소개받은 선수와 계약하면 관계가 크게 오릅니다. 소개받은 선수는 스카우트 > 영입 집중에도 '에이전시 소개'로 나옵니다."),'매달 1일 고객 소개',`<div class="agc-grid">${cards}</div>`)}
    ${tfBox('tf-agcl',`${esc(a.n)} 고객`+hiI('미공개 고객은 소개를 받거나 그 리그에 스카우트를 보내 찾으면 보입니다.'),`아는 고객 ${all}명${shown2.length<all?` · 조건 맞음 ${shown2.length}명`:''}${hidden>0?` · 미공개 ${hidden}명`:''}`,list)}</div>`; }
Object.assign(A,{
  agcSel(k){ UI.agcSel=k; render(); },
  agcMeet(k){ const r=agcMeet(k); toast(r.msg); save(); render(); },
  agcOpen(){ UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='agc'; render(); }
});
