/* 영입 집중 · 스카우트 추천 화면(owner 12-01, FM 스카우트 센터 참고, 엔진 35i_rec_focus)
   위: 영입 집중 조건(리그·포지션·나이·연봉·지금 문의 가능) 추가·삭제. 아래: 그 조건에 맞는 선수를 우리 선수단과 비교한 추천 등급(A~D)과 함께 */
function rfOurLine(e,d0){ const d=d0||depth(G.user), v=p=>p?dv(ovr(p)):null, srt=L=>L.map(v).filter(x=>x!=null).sort((a,b)=>b-a);
  if(e.P){ if(e.ro==='SP'){ const S=srt(d.sp); return {A:S[0]!=null?S[0]+3:null,B:S[1],C:S[3],who:`선발진 1선발 ${S[0]??'?'}`,ref:S}; } const P=srt(d.pen); return {A:P[0]!=null?P[0]+2:null,B:P[1],C:P[4],who:`불펜 마무리 ${P[0]??'?'}`,ref:P}; }
  const k=e.ps==='DH'?'DH':e.ps, s=d.ln[k]||d.ln.DH, bv=srt(d.bench.filter(p=>p.pos===e.ps)); const sv=v(s);
  return {A:sv!=null?sv+3:null,B:sv!=null?sv-2:null,C:bv[0]??(sv!=null?sv-6:null),who:`${POSK[k]||k} ${s?s.name:'없음'}(${sv??'?'})`}; }
function rfGrade(e,S,D){ if(!S||!S.overall)return {g:'?',t:'능력 미확인',c:'muted'}; const mid=(S.overall.lo+S.overall.hi)/2, L=rfOurLine(e,D);
  const g=L.A!=null&&mid>=L.A?'A':L.B!=null&&mid>=L.B?'B':L.C!=null&&mid>=L.C?'C':'D';
  const t={A:'주전 이상',B:'주전 경쟁',C:'백업 보강',D:'지금 전력보다 낮음'}[g];
  return {g,t,c:{A:'good',B:'acc',C:'warn',D:'muted'}[g],why:`추정 ${S.overall.lo}~${S.overall.hi} · 우리 ${L.who}`}; }
function rfSel(k,opts,cur){ return `<select data-a="rfF" data-v="${k}" aria-label="영입 집중 ${k}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`).join('')}</select>`; }
function rfView(){ if(G.unemp)return csec('영입 집중','<p class="small muted">구단이 없습니다.</p>');
  const N=rfCur(), lgO=[['all','전체 리그'],...Object.keys(WK.reg).map(lg=>[lg,`${OVL_LBL[lg]}${rfCovered(lg)?'':' (스카우트 없음)'}`])];
  const bar=`<div class="rf-add row wrap gap">${rfSel('lg',lgO,N.lg)}${rfSel('pos',RF_POS,N.pos)}${rfSel('age',RF_AGE,N.age)}${rfSel('pay',RF_PAY,N.pay)}<label class="small"><input type="checkbox" data-a="rfF" data-v="open"${N.open?' checked':''}> 지금 문의 가능만</label>${rfIsDef(N)?'':'<button class="btn small" data-a="rfReset">필터 초기화</button>'}</div>`;
  const D0=depth(G.user), R0=rfRows(true).sort((a,b)=>Number(b.cov)-Number(a.cov)), CAP=220, rows=R0.slice(0,CAP).map(r=>{ const q=ovClubRosterPerson({id:r.e.i,name:r.e.n,pos:wpsPos(r.e),isP:!!r.e.P,age:r.e.a},G.year), G2=rfGrade(r.e,q.S,D0); return {...r,q,G:G2}; });
  const ord={A:0,B:1,C:2,D:3,'?':4}; rows.sort((a,b)=>Number(b.cov)-Number(a.cov)||ord[a.G.g]-ord[b.G.g]||((b.q.S?.overall?.hi??0)-(a.q.S?.overall?.hi??0)));
  const fa=e=>!!(e.fa||(e.ct&&e.ct.y<=0)); let why0=e=>{ try{ return ovqRosterWhy(e); }catch(x){ return '확인할 수 없음'; } };
  const st=e=>{ const w=why0(e); return fa(e)?'<span class="pill acc">FA</span>':!w&&ovrOpportunityActive(e)?`<span class="pill good">방출 동의 · ${dmd(e.kop.end)}까지</span>`:w?`<span class="pill warn" title="${esc(w)}">불가</span>`:'<span class="pill">문의 가능</span>'; };
  const row=r=>`<tr data-ov-player="${esc(String(r.e.i))}"><td><span class="rf-g ${r.G.c}" title="${esc(r.G.why||'')}">${r.G.g}</span></td><td>${ovClubRosterName(r.q)}</td><td>${ovqTeamBtn(r.e.lg,r.e.c,ovlNm(r.e.lg,r.e.c))} <span class="small muted">${esc(OVL_LBL[r.e.lg]||'')}</span></td><td><span class="pp">${esc(r.q.pos||'—')}</span></td><td>${r.e.a??'—'}</td><td>${r.q.S?.overall?`<span class="ov-public-rating">${r.q.S.overall.lo}~${r.q.S.overall.hi}</span>`:'<span class="muted">미조사</span>'}</td><td class="small" title="${esc(r.G.why||'')}">${esc(r.G.t)}</td><td>${r.q.W?`<span class="pill ${r.q.W.cls}" title="${esc(kboWillTxt(r.q.W))}">${esc(r.q.W.l)} ${r.q.W.v}</span>`:'<span class="muted">—</span>'}</td><td>${st(r.e)}</td><td class="small">${wkKnow(G.user,r.e.lg)}%${r.cov?'':' <span class="muted" title="이 리그를 보는 스카우트가 없습니다">·</span>'}</td></tr>`;
  const N2=80, body=rows.length?`<div class="ovav"><div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="스카우트 추천 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th>추천</th><th>선수</th><th>소속</th><th>포지션</th><th>나이</th><th>종합 추정</th><th>우리 팀 기준</th><th>한국행</th><th>상태</th><th>정보력</th></tr></thead><tbody>${rows.slice(0,N2).map(row).join('')}</tbody></table></div></div><p class="small muted">${R0.length}명${R0.length>N2?` 중 ${N2}명 표시(스카우트가 보는 리그 → 추천 등급 순)`:''}. 추천 등급은 스카우트 추정 능력을 우리 선수단(같은 포지션 주전·선발진·불펜)과 비교합니다. A 주전 이상 · B 주전 경쟁 · C 백업 보강 · D 지금 전력보다 낮음 · ? 능력 미확인. 정보력은 그 리그 지식(%)이고, 스카우트를 보낸 리그일수록 정확합니다.</p>`:'<p class="small muted">필터에 맞는 선수가 없습니다. 필터를 넓혀 보세요.</p>';
  return `<div class="rf-grid">${tfBox('tf-rff','영입 집중','필터를 바꾸면 바로 적용',bar+'<p class="small muted tipme">기본은 해외 리그 전체 선수입니다. 리그·포지션·나이·연봉으로 좁히세요. 필터를 좁혀 두면 매주 새로 맞는 선수를 스카우트가 소식으로 알려 줍니다(그 리그에 스카우트를 보낸 경우).</p>')}${tfBox('tf-rfr','스카우트 추천',`${R0.length}명`,body)}</div>`; }
Object.assign(A,{
  rfReset(){ rfReset(); save(); render(); },
  rfOpen(){ UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='focus'; render(); }
});
