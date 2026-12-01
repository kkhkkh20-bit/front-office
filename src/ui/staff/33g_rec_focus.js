/* 영입 집중 · 스카우트 추천 화면(owner 12-01, FM 스카우트 센터 참고, 엔진 35i_rec_focus)
   위: 영입 집중 조건(리그·포지션·나이·연봉·지금 문의 가능) 추가·삭제. 아래: 그 조건에 맞는 선수를 우리 선수단과 비교한 추천 등급(A~D)과 함께 */
function rfOurLine(e){ const d=depth(G.user), v=p=>p?dv(ovr(p)):null, srt=L=>L.map(v).filter(x=>x!=null).sort((a,b)=>b-a);
  if(e.P){ if(e.ro==='SP'){ const S=srt(d.sp); return {A:S[0]!=null?S[0]+3:null,B:S[1],C:S[3],who:`선발진 1선발 ${S[0]??'?'}`,ref:S}; } const P=srt(d.pen); return {A:P[0]!=null?P[0]+2:null,B:P[1],C:P[4],who:`불펜 마무리 ${P[0]??'?'}`,ref:P}; }
  const k=e.ps==='DH'?'DH':e.ps, s=d.ln[k]||d.ln.DH, bv=srt(d.bench.filter(p=>p.pos===e.ps)); const sv=v(s);
  return {A:sv!=null?sv+3:null,B:sv!=null?sv-2:null,C:bv[0]??(sv!=null?sv-6:null),who:`${POSK[k]||k} ${s?s.name:'없음'}(${sv??'?'})`}; }
function rfGrade(e,S){ if(!S||!S.overall)return {g:'?',t:'능력 미확인',c:'muted'}; const mid=(S.overall.lo+S.overall.hi)/2, L=rfOurLine(e);
  const g=L.A!=null&&mid>=L.A?'A':L.B!=null&&mid>=L.B?'B':L.C!=null&&mid>=L.C?'C':'D';
  const t={A:'주전 이상',B:'주전 경쟁',C:'백업 보강',D:'지금 전력보다 낮음'}[g];
  return {g,t,c:{A:'good',B:'acc',C:'warn',D:'muted'}[g],why:`추정 ${S.overall.lo}~${S.overall.hi} · 우리 ${L.who}`}; }
function rfSel(k,opts,cur){ return `<select data-a="rfF" data-v="${k}" aria-label="영입 집중 ${k}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`).join('')}</select>`; }
function rfView(){ if(G.unemp)return csec('영입 집중','<p class="small muted">구단이 없습니다.</p>');
  const F=rfList(), N=UI.rfNew=UI.rfNew||{lg:'all',pos:'all',age:99,pay:0,open:1};
  const lgO=[['all','전체 리그'],...Object.keys(WK.reg).map(lg=>[lg,`${OVL_LBL[lg]}${rfCovered(lg)?'':' (스카우트 없음)'}`])];
  const list=F.length?F.map(f=>`<div class="rf-f"><span class="pill">${esc(rfLabel(f))}</span>${f.lg!=='all'&&!rfCovered(f.lg)?' <span class="small warn">이 리그에 스카우트가 없어 추천이 오지 않습니다</span>':''}<button class="btn small" data-a="rfDel" data-v="${f.id}" aria-label="조건 삭제">✕</button></div>`).join(''):'<p class="small muted">영입 집중 조건이 없습니다. 아래에서 찾는 선수 조건을 추가하세요.</p>';
  const add=`<div class="rf-add row wrap gap">${rfSel('lg',lgO,N.lg)}${rfSel('pos',RF_POS,N.pos)}${rfSel('age',RF_AGE,N.age)}${rfSel('pay',RF_PAY,N.pay)}<label class="small"><input type="checkbox" data-a="rfF" data-v="open"${N.open?' checked':''}> 지금 문의 가능만</label><button class="btn small primary" data-a="rfAdd"${F.length>=RF_MAX?' disabled':''}>조건 추가</button></div>`;
  const focus=tfBox('tf-rff','영입 집중',`${F.length}/${RF_MAX}개`,list+add+'<p class="small muted tipme">조건에 맞는 선수는 그 리그를 보는 스카우트가 추천합니다(스카우트 배치에서 리그에 보내세요). 매주 새로 맞는 선수를 소식으로 알려 드립니다.</p>');
  const rows=rfRows().map(r=>{ const q=ovClubRosterPerson({id:r.e.i,name:r.e.n,pos:wpsPos(r.e),isP:!!r.e.P,age:r.e.a},G.year), G2=rfGrade(r.e,q.S); return {...r,q,G:G2}; });
  const ord={A:0,B:1,C:2,D:3,'?':4}; rows.sort((a,b)=>ord[a.G.g]-ord[b.G.g]||((b.q.S?.overall?.hi??0)-(a.q.S?.overall?.hi??0)));
  const fa=e=>!!(e.fa||(e.ct&&e.ct.y<=0)); let why0=e=>{ try{ return ovqRosterWhy(e); }catch(x){ return '확인할 수 없음'; } };
  const st=e=>{ const w=why0(e); return fa(e)?'<span class="pill acc">FA</span>':!w&&ovrOpportunityActive(e)?`<span class="pill good">방출 동의 · ${dmd(e.kop.end)}까지</span>`:w?`<span class="pill warn" title="${esc(w)}">불가</span>`:'<span class="pill">문의 가능</span>'; };
  const row=r=>`<tr data-ov-player="${esc(String(r.e.i))}"><td><span class="rf-g ${r.G.c}" title="${esc(r.G.why||'')}">${r.G.g}</span></td><td>${ovClubRosterName(r.q)}</td><td>${ovqTeamBtn(r.e.lg,r.e.c,ovlNm(r.e.lg,r.e.c))} <span class="small muted">${esc(OVL_LBL[r.e.lg]||'')}</span></td><td><span class="pp">${esc(r.q.pos||'—')}</span></td><td>${r.e.a??'—'}</td><td>${r.q.S?.overall?`<span class="ov-public-rating">${r.q.S.overall.lo}~${r.q.S.overall.hi}</span>`:'<span class="muted">미조사</span>'}</td><td class="small" title="${esc(r.G.why||'')}">${esc(r.G.t)}</td><td>${r.q.W?`<span class="pill ${r.q.W.cls}" title="${esc(kboWillTxt(r.q.W))}">${esc(r.q.W.l)} ${r.q.W.v}</span>`:'<span class="muted">—</span>'}</td><td>${st(r.e)}</td><td class="small">${wkKnow(G.user,r.e.lg)}%</td></tr>`;
  const N2=60, body=rows.length?`<div class="ovav"><div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="스카우트 추천 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th>추천</th><th>선수</th><th>소속</th><th>포지션</th><th>나이</th><th>종합 추정</th><th>우리 팀 기준</th><th>한국행</th><th>상태</th><th>정보력</th></tr></thead><tbody>${rows.slice(0,N2).map(row).join('')}</tbody></table></div></div><p class="small muted">${rows.length}명${rows.length>N2?` 중 상위 ${N2}명`:''}. 추천 등급은 스카우트 추정 능력을 우리 선수단(같은 포지션 주전·선발진·불펜)과 비교합니다. A 주전 이상 · B 주전 경쟁 · C 백업 보강 · D 지금 전력보다 낮음. 정보력은 그 리그 지식(%)이고 높을수록 추정 범위가 좁습니다. 등급에 마우스를 올리면 비교 기준을 봅니다.</p>`:`<p class="small muted">${F.length?'조건에 맞는 추천 선수가 없습니다. 조건을 넓히거나 그 리그에 스카우트를 보내세요.':'영입 집중 조건을 추가하면 추천이 나옵니다.'}</p>`;
  return `<div class="rf-grid">${focus}${tfBox('tf-rfr','스카우트 추천',`${rows.length}명`,body)}</div>`; }
Object.assign(A,{
  rfAdd(){ const e=rfAdd(UI.rfNew||{}); toast(e||'영입 집중 조건을 추가했습니다.'); save(); render(); },
  rfDel(id){ rfDel(id); save(); render(); },
  rfOpen(){ UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='focus'; render(); }
});
