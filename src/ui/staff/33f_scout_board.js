/* 스카우트 배치판 화면(owner 11-30, 엔진 35h_scout_board): 스카우트마다 임무·대상을 한 표에서 정하고, 리그·권역별로 누가 보고 있는지와 조사 수준을 한눈에 */
const SB_ROLE=[['am','아마추어(고교·대학)'],['pro','타구단(트레이드·FA)'],['intl','해외(외국인 후보)']];
function sbWhereOpts(s){ const r=s.role||'am';
  if(r==='intl'){ const o=[]; for(const [k,L] of Object.entries(SB_LG)){ if(L.length)for(const lg of L)o.push([lg,`${OVL_LBL[lg]} · ${IREG[k].l}`]); else o.push([k,`${IREG[k].l} · 후보 발굴만`]); } return {o,cur:sbLg(s)||s.region}; }
  if(r==='pro')return {o:REG.map(x=>[x,`${x} 구단 전체`]).concat(G.teams.filter(t=>t.id!==G.user).map(t=>['c:'+t.id,`${tname(t.id)} 전담`])),cur:s.club!=null?'c:'+s.club:s.region};
  return {o:REG.map(x=>[x,`${x} 고교·대학`]),cur:s.region}; }
function sbFamBar(v){ return `<span class="sb-fam" title="현지 이해도 ${v}"><i style="width:${v}%"></i></span><b class="sb-famv">${v}</b>`; }
function sbBoard(){ if(G.unemp)return csec('스카우트 배치','<p class="small muted">구단이 없습니다.</p>');
  const S=(G.scouts||[]).slice(), sel=(a,s,opts,cur,l)=>`<select data-a="${a}" data-v="${s.id}" aria-label="${esc(s.name)} ${l}">${opts.map(([v,t])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const rows=S.map(s=>{ const W=sbWhereOpts(s), r=s.role||'am', d=scStint(s), adapt=G.day-(s.since??-999)<30;
    const st=r==='intl'?`${sbFamBar(scFam(s,s.region))}`:`<span class="small muted">${s.nat?`${FN[s.nat].nat} 출신 · 국내 임무 능력 -1`:'국내'}</span>`;
    return `<tr><td><button class="lnk" data-a="person" data-v="sc:${s.id}">${esc(s.name)}</button> <span class="small">${'★'.repeat(s.skill||1)}</span>${s.spec?` <span class="pill">${s.spec==='P'?'투수 눈':'타자 눈'}</span>`:''}${s.nat?` <span class="pill">현지인 · ${esc(FN[s.nat].nat)}</span>`:''}</td><td>${sel('sbRole',s,SB_ROLE,r,'임무')}</td><td>${sel('sbWhere',s,W.o,W.cur,'대상')}</td><td>${st}</td><td class="small ${adapt?'warn':'muted'}">${adapt?`적응 ${Math.max(0,30-(G.day-s.since))}일`:`${d}일째`}</td></tr>`; });
  const board=tfBox('tf-sb','스카우트 배치',`${S.length}/${scoutMax()}명`,tfT(['스카우트','임무','대상','현지 이해도','배치'],rows,'스카우트가 없습니다. 스카우트 팀에서 고용하세요.')+'<p class="small muted tipme">해외 담당은 리그 단위로 봅니다. 같은 나라 다른 리그는 절반만 봅니다. 현지 이해도는 그 나라에 머물수록 오르고(3일에 1), 해외 조사의 스카우트 몫에 0.55~1배로 곱합니다. 배치를 바꾸면 30일 동안 적응 기간(능력 -1)입니다.</p>');
  /* 해외 리그별 조사 현황 */
  const lgRows=Object.entries(SB_LG).flatMap(([r,L])=>L.map(lg=>{ const K=wkKnow(G.user,lg), b=sbLgScout(lg), lv=K>=WK.tight?['good','좁은 범위']:K>=WK.rough?['acc','대략']:['warn','기록만'];
    return `<tr><td><b>${esc(OVL_LBL[lg])}</b> <span class="small muted">${IREG[r].l}</span></td><td>${b?`${esc(b.s.name)}${b.own?'':' <span class="small muted" title="같은 나라 다른 리그 담당이라 절반만 봅니다">(절반)</span>'}`:'<span class="muted">없음</span>'}</td><td><b class="${lv[0]}">${K}%</b></td><td class="small">${lv[1]}</td></tr>`; }));
  const ovs=tfBox('tf-sbl','해외 리그 조사','리그마다 따로',tfT(['리그','담당','지식','능력 추정'],lgRows,'')+'<p class="small muted tipme">지식 45%부터 넓은 범위, 70%부터 좁은 범위로 능력을 추정합니다. 해외망 단계는 영입·계약 > 외국인 시장에서 정합니다.</p>');
  /* 국내 권역별 담당 */
  const nm=L=>L.length?L.map(s=>esc(s.name)+(s.club!=null?`<span class="small muted">(${esc(tshort(s.club))})</span>`:'')).join(', '):'<span class="muted">없음</span>';
  const dRows=REG.map(g=>`<tr><td><b>${g}</b></td><td>${nm(S.filter(s=>(s.role||'am')==='am'&&s.region===g))}</td><td>${nm(S.filter(s=>s.role==='pro'&&s.region===g))}</td></tr>`);
  const dom=tfBox('tf-sbd','국내 담당','권역별',tfT(['권역','아마추어','타구단'],dRows,''));
  /* 현지인 스카우트 */
  const full=S.length>=scoutMax(), loc=Object.keys(SB_LG).filter(r=>FN[r]).map(r=>{ const n=S.filter(s=>s.nat===r).length; return `<button class="btn" data-a="sbLocal" data-v="${r}"${full||n>=2?' disabled':''}>${esc(FN[r].nat)} 현지 스카우트 · 연봉 ${money(sbLocalCost(r))}${n?` (${n}명)`:''}</button>`; }).join(' ');
  const hire=tfBox('tf-sbh','현지인 스카우트','나라별 두 명까지',`<div class="row wrap gap">${loc}</div><p class="small muted tipme">그 나라 출신 스카우트입니다. 현지 이해도 85에서 시작해 바로 그 나라 리그를 맡습니다. 국내 임무에서는 능력이 1 낮습니다.${full?' 지금은 스카우트 정원이 찼습니다.':''}</p>`);
  return `<div class="sb-grid">${board}${ovs}${dom}${hire}</div>`; }
Object.assign(A,{
  sbRole(id,v){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return; const key=v==='intl'?((SB_LG[s.region]||[])[0]||'MLB'):(REG.includes(s.region)?s.region:REG[0]); const e=sbAssign(id,v,key); if(e)toast(e); save(); render(); },
  sbWhere(id,v){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return; const e=sbAssign(id,s.role||'am',v); if(e)toast(e); save(); render(); },
  sbLocal(r){ const e=sbLocalHire(r); toast(e||'현지 스카우트를 고용했습니다.'); save(); render(); }
});
