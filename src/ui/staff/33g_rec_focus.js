/* 영입 집중 · 스카우트 추천 화면(owner 12-01, FM 스카우트 센터 참고, 엔진 35i_rec_focus)
   위: 영입 집중 조건(리그·포지션·나이·연봉·지금 문의 가능) 추가·삭제. 아래: 그 조건에 맞는 선수를 우리 선수단과 비교한 추천 등급(A~D)과 함께 */
/* cafe 12-02 리아네트: a regular on the injured list (back within 60 days) still sets the bar, not his stand-in */
/* lineup as if those regulars were healthy: injOut is zeroed only while depth() reads it, then restored (pure view, no RNG) */
function rfHealthyDepth(back){ const keep=back.map(p=>[p,p.injOut]); for(const [p] of keep)p.injOut=0; try{ return depth(G.user); }finally{ for(const [p,v] of keep)p.injOut=v; } }
const rfBackSoon=()=>Object.values(G.players).filter(p=>p.team===G.user&&p.injOut>0&&p.injOut<=60&&!p.ys&&!milServing(p));
function rfOurLine(e,d0){ const d=d0||depth(G.user), v=p=>p?dv(ovr(p)):null, srt=L=>L.map(v).filter(x=>x!=null).sort((a,b)=>b-a); const back=rfBackSoon();
  if(e.P){ if(e.ro==='SP'){ const S=srt([...d.sp,...back.filter(p=>p.isP&&isSPr(p))]); return {A:S[0]!=null?S[0]+3:null,B:S[1],C:S[3],who:`선발진 1선발 ${S[0]??'?'}`,ref:S}; } const P=srt([...d.pen,...back.filter(p=>p.isP&&!isSPr(p))]); return {A:P[0]!=null?P[0]+2:null,B:P[1],C:P[4],who:`불펜 마무리 ${P[0]??'?'}`,ref:P}; }
  const k=e.ps==='DH'?'DH':e.ps, s0=d.ln[k]||d.ln.DH, dh=back.some(p=>!p.isP)?rfHealthyDepth(back):null, s1=dh?(dh.ln[k]||dh.ln.DH):null, hurt=s1&&back.includes(s1)?s1:null, s=hurt&&(!s0||ovr(hurt)>ovr(s0))?hurt:s0, bv=srt(d.bench.filter(p=>p.pos===e.ps)); const sv=v(s);
  return {A:sv!=null?sv+3:null,B:sv!=null?sv-2:null,C:bv[0]??(sv!=null?sv-6:null),who:`${POSK[k]||k} ${s?s.name:'없음'}(${sv??'?'})${s&&s===hurt?' · 부상 복귀 예정':''}`}; }
function rfGrade(e,S,D){ if(!S||!S.overall)return {g:'?',t:'능력 미확인',c:'muted'}; const mid=(S.overall.lo+S.overall.hi)/2, L=rfOurLine(e,D);
  const g=L.A!=null&&mid>=L.A?'A':L.B!=null&&mid>=L.B?'B':L.C!=null&&mid>=L.C?'C':'D';
  const t={A:'주전 이상',B:'주전 경쟁',C:'백업 보강',D:'지금 전력보다 낮음'}[g];
  return {g,t,c:{A:'good',B:'acc',C:'warn',D:'muted'}[g],why:`추정 ${S.overall.lo}~${S.overall.hi} · 우리 ${L.who}`}; }
function rfSel(k,opts,cur){ return `<select data-a="rfF" data-v="${k}" aria-label="영입 집중 ${k}">${opts.map(([v,l])=>`<option value="${esc(String(v))}"${String(v)===String(cur)?' selected':''}>${esc(l)}</option>`).join('')}</select>`; }
/* 한 목록(owner 12-01 "에이전트가 제시한 선수, 스카우트가 발견한 선수, 유저가 직접 찔러보는 선수를 한눈에"): 출처 칸과 출처 필터.
   유형(거포·제구형…)은 스카우트 추정 능력으로(능력 미확인이면 ?). 위에 리그별 조사 현황(자료가 부족한 리그에 스카우트 보내기)과 스카우트 직접 요청 */
const RF_SRC=[['all','전체 출처'],['agent','에이전트 제시'],['scout','스카우트 발견'],['req','요청 발견'],['agency','에이전시 소개'],['watch','직접 관찰']];
/* cafe 12-09: Asian-quota eligibility on the row, and the club of a candidate-pool player (his last overseas line) */
const rfAqPill=e=>{ let k=''; try{ k=rfKind(e); }catch(x){} return k==='아시아'?' <span class="pill acc" title="아시아쿼터로 계약할 수 있는 선수">아시아쿼터</span>':''; };
function rfTeamCell(r){ const e=r.e, c=e.c??r.q.d?.c, lv=e.pool?e.l:e.lg; return ovqTeamBtn(lv,c,ovlNm(e.lg,c)||(e.pool?e.l:'')); }
const rfLastLv=p=>{ const h=p.now&&p.now.y===G.year?p.now:p.prev; return (h&&h.lvl)||p.prevLvl||''; };
const rfStyS=(S,e)=>{ if(!S||!S.known||!S.tools||!S.tools.length)return null; const r={}; for(const t of S.tools)r[t.k]=t.cur; return rfStyleOf(r,!!e.P,e.ro); };
function rfAgentMatch(f,p){ const e={P:!!p.isP,ro:p.isP?(isSPr(p)?'SP':'RP'):null,ps:p.pos}; if(!rfPosOk(e,f.pos))return false; if(f.age&&f.age<99&&!(p.age<=f.age))return false; if(f.pay>0&&!(p.ask<=f.pay*USD))return false;
  if(f.aq&&p.foreign!=='아시아')return false; if(f.open&&rfAgentClosed(p))return false;
  if(f.lg&&f.lg!=='all'){ let k=''; try{ k=ovlKey(rfLastLv(p)); }catch(x){} if(k!==f.lg)return false; } return true; }
function rfAgentRows(f,D0){ return (G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&(typeof fKnows!=='function'||fKnows(G.user,p))&&rfAgentMatch(f,p)).map(p=>{ let fsc={}; try{ fsc=fScout(p,scoutReport(p)); }catch(x){}
  const e={P:!!p.isP,ro:p.isP?(isSPr(p)?'SP':'RP'):null,ps:p.pos}, S=fsc.mid!=null?{overall:{lo:fsc.lo,hi:fsc.hi}}:null; return {src:'agent',p,fs:fsc,G:rfGrade(e,S,D0),hi:fsc.hi??0,sty:rfStyleOf(p.r,!!p.isP,e.ro)}; }); }
const RF_SRC_PILL={agent:'<span class="pill acc">에이전트</span>',scout:'<span class="pill">스카우트</span>',req:'<span class="pill warn" title="스카우트에게 요청해 찾은 선수">요청 발견</span>',agency:'<span class="pill acc" title="해외 에이전시가 소개한 선수">에이전시 소개</span>',watch:'<span class="pill good">직접 관찰</span>'};
const rfStyO=[['all','모든 유형'],...RF_STY_B.map(([k,l])=>[k,'타자 · '+l]),...RF_STY_P.map(([k,l])=>['p'+k,'투수 · '+l])];
/* 리그별 조사 현황: 지식 %, 발견/전체, 담당 스카우트. 자료가 부족하면 스카우트 보내기 */
function rfCoverage(){ const all=rfRowsAll(), by={}; for(const e of all){ const o=by[e.lg]=by[e.lg]||{n:0,f:0}; o.n++; if(rfFound(e))o.f++; }
  return `<div class="rf-cov">${Object.keys(WK.reg).map(lg=>{ const o=by[lg]||{n:0,f:0}, K=wkKnow(G.user,lg), b=sbLgScout(lg), low=K<WK.rough||o.f<o.n*.7;
    return `<div class="rf-cv${low?' low':''}"><b>${esc(OVL_LBL[lg])}</b><span>지식 ${WK_HALF[lg]?`동 ${wkKnow(G.user,lg,'E')}% · 서 ${wkKnow(G.user,lg,'W')}%`:K+'%'}</span><span>발견 ${o.f}/${o.n}</span><small>${b?esc(b.s.name)+(b.own?'':' (절반)'):'스카우트 없음'}</small>${low?`<button class="btn small" data-a="rfBoard" data-v="${lg}">${b?'조사 더 하기':'스카우트 보내기'}</button>`:''}</div>`; }).join('')}</div>`; }
/* 스카우트 직접 요청 상자 */
function rfReqBox(){ const q=G.rfReq, Q=UI.rfQ=UI.rfQ||{pos:'RF',sty:'pow',lg:'all'}, isP=['SP','RP'].includes(Q.pos);
  const sty=(isP?RF_STY_P.map(([k,l])=>['p'+k,l]):RF_STY_B); if(!sty.some(x=>x[0]===Q.sty))Q.sty=sty[0][0];
  const sel=(k,o,c)=>`<select data-a="rfQ" data-v="${k}">${o.map(([v,l])=>`<option value="${v}"${String(v)===String(c)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const lgO=[['all','스카우트가 나가 있는 모든 리그'],...Object.keys(WK.reg).map(lg=>[lg,OVL_LBL[lg]])];
  const cur=q?(()=>{ const n=Object.keys(G.rfReqSeen||{}).length, live=rfRowsAll().filter(e=>rfReqHit(e)).length; return `<div class="rf-req-cur"><b>요청 중</b> ${esc(rfReqLabel(q))} · ${G.day-q.d}일째 · 지금까지 ${Math.max(n,live)}명 찾음 <button class="btn small" data-a="rfReqStop">요청 끝내기</button></div>`; })():'';
  return `${cur}<div class="rf-add row wrap gap">${sel('pos',RF_POS.filter(x=>x[0]!=='all'),Q.pos)}${sel('sty',sty,Q.sty)}${sel('lg',lgO,Q.lg)}<button class="btn small primary" data-a="rfReq">${q?'요청 바꾸기':'스카우트에게 요청'}</button></div><p class="small muted tipme">예: 우익수 · 거포. 스카우트가 나가 있는 리그에서 아직 못 찾은 선수 중 맞는 선수를 매주 조금씩 찾아 소식으로 알려 줍니다(스카우트 능력이 높을수록 빨리). 요청은 한 번에 하나입니다.</p>`; }
function rfView(){ if(G.unemp)return csec('영입 집중','<p class="small muted">구단이 없습니다.</p>');
  const N=rfCur(), src=UI.rfSrc||'all', lgO=[['all','전체 리그'],...Object.keys(WK.reg).map(lg=>[lg,`${OVL_LBL[lg]}${rfCovered(lg)?'':' (스카우트 없음)'}`])];
  const srcSel=`<select data-a="rfSrc" aria-label="출처">${RF_SRC.map(([v,l])=>`<option value="${v}"${v===src?' selected':''}>${l}</option>`).join('')}</select>`;
  const bar=`<div class="rf-add row wrap gap">${srcSel}${rfSel('lg',lgO,N.lg)}${rfSel('pos',RF_POS,N.pos)}${rfSel('sty',rfStyO,N.sty||'all')}${rfSel('age',RF_AGE,N.age)}${rfSel('pay',RF_PAY,N.pay)}<label class="small"><input type="checkbox" data-a="rfF" data-v="open"${N.open?' checked':''}> 지금 문의 가능만</label><label class="small"><input type="checkbox" data-a="rfF" data-v="aq"${N.aq?' checked':''}> 아시아쿼터 대상만</label>${rfIsDef(N)&&src==='all'?'':'<button class="btn small" data-a="rfReset">필터 초기화</button>'}</div>`;
  const D0=depth(G.user), all=src==='agent'?Object.assign([],{hid:0}):rfRows(true), R0=all.filter(r=>src==='all'||r.src===src);
  const sty=N.sty&&N.sty!=='all'?N.sty:null;
  const pri0={watch:0,req:1,agency:2,scout:3}; R0.sort((a,b)=>pri0[a.src]-pri0[b.src]||Number(!!b.cov)-Number(!!a.cov)); const CAP=sty?R0.length:400; /* 평소엔 앞쪽 400명만 추정 계산(속도), 유형 필터는 전부 */
  let W=R0.slice(0,CAP).map(r=>{ const q=ovClubRosterPerson({id:r.e.i,name:r.e.n,pos:wpsPos(r.e),isP:!!r.e.P,age:r.e.a},G.year); return {...r,q,G:rfGrade(r.e,q.S,D0),hi:q.S?.overall?.hi??0,sty:rfStyS(q.S,r.e)}; });
  let AG=src==='all'||src==='agent'?rfAgentRows(N,D0):[]; if(sty){ W=W.filter(r=>r.sty===sty); AG=AG.filter(r=>r.sty===sty); }
  const ord={A:0,B:1,C:2,D:3,'?':4}, pri={watch:0,req:1,agency:2,agent:3,scout:4}; const rows=[...AG,...W].sort((a,b)=>pri[a.src]-pri[b.src]||Number(!!b.cov)-Number(!!a.cov)||ord[a.G.g]-ord[b.G.g]||b.hi-a.hi);
  const fa=e=>!!(e.fa||(e.ct&&e.ct.y<=0)); const why0=e=>{ try{ return rfWhy(e); }catch(x){ return '확인할 수 없음'; } };
  const st=e=>{ const w=why0(e); return fa(e)?'<span class="pill acc">FA</span>':!w&&!e.pool&&ovrOpportunityActive(e)?tpill('방출 동의',dmd(ovrWinEnd(e.kop))+'까지','good'):w?`<span class="pill warn" title="${esc(w)}">불가</span>`:'<span class="pill">문의 가능</span>'; };
  const gC=r=>`<td><span class="rf-g ${r.G.c}" title="${esc(r.G.why||'')}">${r.G.g}</span></td>`, sC=r=>`<td class="small">${r.sty?esc(RF_STY_L[r.sty]||''):'<span class="muted" title="능력을 더 조사하면 보입니다">?</span>'}</td>`;
  const rowW=r=>`<tr data-ov-player="${esc(String(r.e.i))}"><td>${RF_SRC_PILL[r.src]}</td>${gC(r)}<td><button type="button" class="ov-public-player rf-nm" data-a="ovlPlayer" data-v="${esc(String(r.e.i))}">${ovPortrait(r.e,false)}<span><b>${esc(r.e.n)}</b><small>${esc(r.q.e?.na||'')}${rfAqPill(r.e)}</small></span></button></td><td>${rfTeamCell(r)} <span class="small muted">${esc(OVL_LBL[r.e.lg]||'')}</span></td><td><span class="pp">${esc(r.q.pos||'—')}</span></td>${sC(r)}<td>${r.e.a??'—'}</td><td>${r.q.S?.overall?`<span class="ov-public-rating">${r.q.S.overall.lo}~${r.q.S.overall.hi}</span>`:'<span class="muted">미조사</span>'}</td><td class="small" title="${esc(r.G.why||'')}">${esc(r.G.t)}</td><td>${r.q.W?`<span class="pill ${r.q.W.cls}" title="${esc(kboWillTxt(r.q.W))}">${esc(r.q.W.l)} ${r.q.W.v}</span>`:'<span class="muted">—</span>'}</td><td>${st(r.e)}</td><td class="small">정보력 ${r.e.c!=null?wkKnowE(G.user,r.e):wkKnow(G.user,r.e.lg)}%</td></tr>`; /* per-player East/West side when the club index is known */
  const rowA=r=>{ const p=r.p; let err=''; try{ err=foListErr(p); }catch(x){} const rk=err?foRefuseKind(err):'', dis=err&&!rk; return `<tr><td>${RF_SRC_PILL.agent}</td>${gC(r)}<td><button type="button" class="ov-public-player" data-a="player" data-v="${p.id}">${avImg(p)}<span><b>${esc(p.name)}</b><small>${esc(p.nat||'')} · ${esc(posLabel(p))}${p.foreign==='아시아'?' <span class="pill acc" title="아시아쿼터 후보">아시아쿼터</span>':''}</small></span></button></td><td class="small">${esc(ovlCandLvl(p,rfLastLv(p),1))}</td><td><span class="pp">${esc(posLabel(p))}</span></td>${sC(r)}<td>${p.age}</td><td>${r.fs.mid!=null?`<span class="ov-public-rating">${r.fs.lo}~${r.fs.hi}</span>`:'<span class="muted">조사 전</span>'}</td><td class="small" title="${esc(r.G.why||'')}">${esc(r.G.t)}</td><td>${rk?`<span class="pill warn" title="${esc(err)}">${rk==='win'?'검토 기간 아님':'문의 불가'}</span>`:'<span class="pill good">시장에 나옴</span>'}</td><td>${Math.round(mvAdj(p.ask)/USD)}만 달러</td><td><button class="btn small" data-a="negOpen" data-v="fm:${p.id}"${dis?` disabled title="${esc(err)}"`:''}>${rk?'사유 확인':'협상'}</button></td></tr>`; };
  const N2=50, cnt={agent:AG.length,scout:(sty?W:R0).filter(r=>r.src==='scout').length,req:(sty?W:R0).filter(r=>r.src==='req').length,watch:(sty?W:R0).filter(r=>r.src==='watch').length};
  const body=rows.length?`<div class="ovav"><div class="ov-roster-scroll ov-public-scroll" role="region" tabindex="0" aria-label="스카우트 추천 표"><table class="tbl rt ov-roster-table ov-public-table"><thead><tr><th>출처</th><th>추천</th><th>선수</th><th>소속</th><th>포지션</th><th>유형</th><th>나이</th><th>종합 추정</th><th>우리 팀 기준</th><th>한국행</th><th>상태·요구</th><th></th></tr></thead><tbody>${rows.slice(0,Math.max(N2,UI.rfN||0)).map(r=>r.src==='agent'?rowA(r):rowW(r)).join('')}</tbody></table></div>${rows.length>Math.max(N2,UI.rfN||0)?`<p class="small keep rf-more">${rows.length}명 중 ${Math.max(N2,UI.rfN||0)}명 표시 <button class="btn small" data-a="rfMore">더 보기 (${rows.length-Math.max(N2,UI.rfN||0)}명)</button></p>`:''}</div><p class="small muted">추천 A 주전 이상 · B 경쟁 · C 백업 · D 전력 이하 · ? 미확인 ${hiI('추천 등급은 추정 능력을 우리 선수단(같은 포지션 주전·선발진·불펜)과 비교합니다.\n직접 관찰 '+cnt.watch+'명 · 요청 발견 '+cnt.req+'명 · 에이전트 제시 '+cnt.agent+'명 · 스카우트 발견 '+cnt.scout+'명'+(all.hid?' · 아직 못 찾은 선수 '+all.hid+'명':'')+(rows.length>N2?'\n'+N2+'명 표시(직접 관찰 → 요청 발견 → 에이전트 → 스카우트, 추천 등급 순)':''))}</p>`:'<p class="small muted">필터에 맞는 선수가 없습니다. 필터를 넓혀 보세요.</p>';
  return `<section class="card rf-main"><div class="rf-top"><h2 class="sec">후보 <em>${rows.length}명</em> ${hiI('에이전트가 시장에 내놓은 외국인, 스카우트가 해외 리그에서 발견한 선수, 요청해서 찾은 선수, 해외 리그 구단 선수단에서 직접 관찰 명단에 올린 선수를 한 표에서 봅니다. 리그별 조사 현황과 스카우트 요청은 스카우트 배치 탭에 있습니다.')}</h2><button class="btn small" data-a="rfBoard">조사·요청 ›</button></div>${bar}${body}</section>`; }

Object.assign(A,{
  rfReset(){ rfReset(); UI.rfSrc='all'; save(); render(); },
  rfReq(){ const e=rfReqSet(UI.rfQ||{}); toast(e||'스카우트에게 요청했습니다. 매주 찾은 선수를 알려 드립니다.'); save(); render(); },
  rfReqStop(){ delete G.rfReq; delete G.rfReqSeen; save(); render(); },
  rfBoard(){ UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='board'; render(); },
  rfOpen(){ UI.tab='staff'; UI.sub=UI.sub||{}; UI.sub.staff='scouts'; UI.it=UI.it||{}; UI.it.scoutpg='focus'; render(); }
});

Object.assign(A,{ rfMore(){ UI.rfN=Math.max(50,UI.rfN||0)+50; render(); } }); /* Codex review 12-02: recommendations beyond the first 50 were unreachable */
