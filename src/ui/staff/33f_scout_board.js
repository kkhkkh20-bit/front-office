/* 스카우트 배치판 화면(owner 11-30, 엔진 35h_scout_board): 스카우트마다 임무·대상을 한 표에서 정하고, 리그·권역별로 누가 보고 있는지와 조사 수준을 한눈에 */
const SB_ROLE=[['am','아마추어(고교·대학)'],['pro','타구단(트레이드·FA)'],['intl','해외(외국인 후보)']];
const sbF=(s,r)=>{ try{ return scFam(s,r); }catch(e){ return 0; } }; /* 대상마다 그 스카우트의 지역 이해도를 붙여 익숙한 사람을 고르게(owner 12-01) */
function sbWhereOpts(s){ const r=s.role||'am';
  if(r==='intl'){ const o=[]; for(const [k,L] of Object.entries(SB_LG)){ if(s.nat&&k!==s.nat)continue; const f=` · 이해도 ${sbF(s,k)}`; if(L.length)for(const lg of L)o.push([lg,`${OVL_LBL[lg]} · ${IREG[k].l}${f}`]); else o.push([k,`${IREG[k].l} · 후보 발굴만${f}`]); } return {o,cur:sbLg(s)||s.region}; }
  if(r==='pro')return {o:REG.map(x=>[x,`${x} 구단 전체 · 이해도 ${sbF(s,x)}`]).concat(G.teams.filter(t=>t.id!==G.user).map(t=>['c:'+t.id,`${tname(t.id)} 전담 · 이해도 ${sbF(s,teamScoutReg(t.id))}`])),cur:s.club!=null?'c:'+s.club:s.region};
  return {o:REG.map(x=>[x,`${x} 고교·대학 · 이해도 ${sbF(s,x)}`]),cur:s.region}; }
function sbFamBar(v){ return `<span class="sb-fam" title="현지 이해도 ${v}"><i style="width:${v}%"></i></span><b class="sb-famv">${v}</b>`; }
/* 세계 배치도(owner 12-01 "해외 지도 등 직관적으로"): 한국 3지역은 담당 스카우트의 지역 이해도, 미국·일본은 리그 지식 %로 색칠하고 담당자를 적는다. 대만·멕시코는 손으로 줄인 윤곽(SBM_MX·SBM_TW) */
const sbCol=v=>v>=70?'#2a8a3c':v>=45?'#7aa630':v>=25?'#c9a428':v>0?'#8a5a2a':'#3a4550';
function sbWho(L){ return L.length?L.map(s=>s.name+(s.nat?'(현지)':'')).join(', '):'담당 없음'; }
function sbLgLine(lg){ const K=wkKnow(G.user,lg), b=sbLgScout(lg); return {K,txt:`${OVL_LBL[lg]} ${K}%`,who:b?b.s.name+(b.s.nat?'(현지)':'')+(b.own?'':' 절반'):'담당 없음'}; }
/* 멕시코·대만 윤곽(owner 12-01 "멕시코랑 대만은 지도도 안 그려 주고"): 해안선을 손으로 줄인 점(경도,위도). 멕시코는 미국 지도와 같은 투영이라 미국 아래에 그대로 붙는다 */
const SBM_MX=[[-117.1,32.5],[-114.7,32.7],[-111,31.3],[-108.2,31.3],[-108.2,31.8],[-106.5,31.8],[-104.9,30.6],[-104.4,29.6],[-103.1,29],[-102.5,29.8],[-101.4,29.8],[-100.3,28.3],[-99.5,27.5],[-99.1,26.4],[-97.4,25.9],[-97.7,24],[-97.8,22.3],[-97.2,20.6],[-96.1,19.1],[-95,18.6],[-94.4,18.2],[-92,18.7],[-90.7,19.4],[-90.4,20.8],[-88.2,21.6],[-86.8,21.3],[-87.4,20],[-87.7,18.3],[-88.3,18.5],[-89.1,17.8],[-91,17.8],[-91.4,17.2],[-90.4,16.1],[-91.7,16.1],[-92.2,14.6],[-93.9,16],[-95,16.2],[-96.5,15.7],[-98.5,16.3],[-100,17],[-101.9,17.9],[-103.5,18.3],[-105,19.4],[-105.7,20.4],[-105.3,21.5],[-106,22.8],[-107.9,24.6],[-109.4,25.7],[-109.4,26.7],[-110.6,27.9],[-112.2,29],[-113.1,31.2],[-114.7,31.7],[-114.7,30.2],[-113.5,28.9],[-112.8,27.9],[-111.6,26.5],[-110.7,24.9],[-109.5,23.2],[-110,22.9],[-110.3,23.6],[-112.1,24.7],[-112.2,26],[-113.6,26.7],[-114.2,27.9],[-115.2,29.4],[-116,30.5],[-116.7,31.6]];
const SBM_TW=[[121.6,25.3],[122,25],[121.6,24],[121.4,23.1],[120.9,22],[120.7,22],[120.3,22.6],[120.1,23.2],[120.2,23.8],[120.6,24.4],[121,25]];
function sbmPath(P,lon0,lat0,k,c){ return 'M'+P.map(([lo,la])=>((lo-lon0)*k*c).toFixed(1)+' '+((lat0-la)*k).toFixed(1)).join('L')+'Z'; }
function sbWorldMap(){ const S=G.scouts||[], T=(x,y,t,c)=>`<text x="${x}" y="${y}" class="${c||'sbm-t'}">${esc(t)}</text>`;
  const box=(x,y,lines)=>lines.map((l,i)=>T(x,y+i*15,l[0],l[1])).join('');
  /* 미국 */ const us=OMAP.us, uL=['MLB','AAA'].map(sbLgLine), uK=Math.max(...uL.map(x=>x.K)), uS=1.45;
  const usG=`<g transform="translate(8,26) scale(${uS})"><title>미국 · ${uL.map(x=>x.txt+' '+x.who).join(' / ')}</title>${['p','fl'].filter(k=>us[k]).map(k=>`<path d="${us[k]}" fill="${sbCol(uK)}" fill-opacity=".85" stroke="#0b1014" stroke-width=".5"/>`).join('')}</g>`+box(96,112,[['미국'],...uL.map(x=>[x.txt+' · '+x.who,'sbm-s'])]);
  /* 멕시코 배지 */ const mx=sbLgLine('LMB'); const mxG=`<g transform="translate(8,26) scale(${uS})"><title>멕시코 · ${mx.txt} ${mx.who}</title><path d="${sbmPath(SBM_MX,us.lon0,us.lat0,us.k,us.c)}" fill="${sbCol(mx.K)}" fill-opacity=".85" stroke="#0b1014" stroke-width=".5" stroke-linejoin="round"/></g>`+box(268,262,[['멕시코'],[mx.txt+' · '+mx.who,'sbm-s']]);
  /* 한국 */ const kS=.95, kx=430, ky=18; const regC={}; for(const a of AREA){ const m=KMAP.a[a.k]; if(!m)continue; (regC[a.reg]=regC[a.reg]||[]).push(m.c); }
  const regF=r=>{ const L=S.filter(s=>(s.role||'am')!=='intl'&&s.region===r&&!s.nat); return {L,f:L.length?Math.max(...L.map(s=>scFam(s,r))):0}; };
  const krG=`<g transform="translate(${kx},${ky}) scale(${kS})">${AREA.map(a=>{ const m=KMAP.a[a.k]; if(!m)return ''; const R=regF(a.reg); return `<g><title>${a.reg} · ${sbWho(R.L)} · 이해도 ${R.f}</title>${m.p.map(d=>`<path d="${d}" fill-rule="evenodd" fill="${sbCol(R.f)}" fill-opacity=".85" stroke="#0b1014" stroke-width=".6"/>`).join('')}</g>`; }).join('')}</g>`
    +REG.map(r=>{ const C=regC[r]||[[0,0]], cx=kx+kS*C.reduce((s,c)=>s+c[0],0)/C.length, cy=ky+kS*C.reduce((s,c)=>s+c[1],0)/C.length, R=regF(r); return box(Math.round(cx)-30,Math.round(cy)-6,[[r],[R.L.length?`${R.L.map(s=>s.name).join(',')} ${R.f}`:'담당 없음','sbm-s']]); }).join('');
  /* 일본 */ const jp=OMAP.jp, jl=sbLgLine('NPB'), jS=.78; const jpG=`<g transform="translate(650,8) scale(${jS})"><title>일본 · ${jl.txt} ${jl.who}</title><path d="${jp.p}" fill="${sbCol(jl.K)}" fill-opacity=".85" stroke="#0b1014" stroke-width=".6"/></g>`+box(690,230,[['일본'],[jl.txt+' · '+jl.who,'sbm-s']]);
  /* 대만 배지 */ const tw=sbLgLine('CPBL'); const twG=`<g transform="translate(560,246)"><title>대만 · ${tw.txt} ${tw.who}</title><path d="${sbmPath(SBM_TW,119.9,25.5,15,.92)}" fill="${sbCol(tw.K)}" fill-opacity=".85" stroke="#0b1014" stroke-width=".6" stroke-linejoin="round"/></g>`+box(600,272,[['대만'],[tw.txt+' · '+tw.who,'sbm-s']]);
  const leg=`<g class="sbm-leg">${[[75,'촘촘함'],[50,'대략'],[30,'얕음'],[10,'기록만'],[0,'없음']].map(([v,l],i)=>`<rect x="${830}" y="${16+i*18}" width="12" height="12" rx="2" fill="${sbCol(v)}"/>${T(846,26+i*18,l,'sbm-s')}`).join('')}</g>`;
  return `<div class="sb-map"><svg viewBox="0 0 900 318" role="img" aria-label="스카우트 세계 배치도">${usG}${mxG}${krG}${twG}${jpG}${leg}</svg><p class="small muted">한국은 그 지역 담당 스카우트의 지역 이해도, 해외는 리그 지식(%)으로 색칠합니다. 지도에 마우스를 올리면 담당자를 봅니다.</p></div>`; }
function sbBoard(){ if(G.unemp)return csec('스카우트 배치','<p class="small muted">구단이 없습니다.</p>');
  const S=(G.scouts||[]).slice(), sel=(a,s,opts,cur,l)=>`<select data-a="${a}" data-v="${s.id}" aria-label="${esc(s.name)} ${l}">${opts.map(([v,t])=>`<option value="${esc(String(v))}"${String(cur)===String(v)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const rows=S.map(s=>{ const W=sbWhereOpts(s), r=s.role||'am', d=scStint(s), adapt=G.day-(s.since??-999)<30;
    const fv=sbF(s,s.region), st=`${sbFamBar(fv)}${r!=='intl'&&!s.nat&&fv>=SC_FAM_HI?' <span class="pill good" title="이 지역 이해도 75 이상: 능력 +1">+1</span>':''}`;
    return `<tr><td><button class="lnk" data-a="person" data-v="sc:${s.id}">${esc(s.name)}</button> <span class="small">${'★'.repeat(s.skill||1)}</span>${s.spec?` <span class="pill">${s.spec==='P'?'투수 눈':'타자 눈'}</span>`:''}${s.nat?` <span class="pill">현지인 · ${esc(FN[s.nat].nat)}</span>`:''}</td><td>${s.nat?'<span class="small">해외(상주)</span>':sel('sbRole',s,SB_ROLE,r,'임무')}</td><td>${sel('sbWhere',s,W.o,W.cur,'대상')}</td><td>${st}</td><td class="small ${adapt?'warn':'muted'}">${adapt?`적응 ${Math.max(0,30-(G.day-s.since))}일`:`${d}일째`}</td></tr>`; });
  const board=tfBox('tf-sb','스카우트 배치',`${scCount()}/${scoutMax()}명${S.some(s=>s.nat)?` · 현지 ${S.filter(s=>s.nat).length}/${SB_LOC_MAX}명`:""}`,tfT(['스카우트','임무','대상','지역 이해도','배치'],rows,'스카우트가 없습니다. 스카우트 팀에서 고용하세요.')+'<p class="small muted tipme">지역 이해도는 그 지역에서 일할수록 오릅니다(3일에 1). 옮겨도 쌓은 값은 남습니다. 국내는 고향 지역이 55에서 시작하고, 75 이상이면 그 지역 업무 능력이 1 오릅니다. 해외는 해외 조사의 스카우트 몫에 0.55~1배로 곱합니다. 대상 목록에 지역마다 이해도가 나오니 익숙한 사람을 보내세요. 해외 담당은 리그 단위로 보고, 같은 나라 다른 리그는 절반만 봅니다. 배치를 바꾸면 30일 동안 적응 기간(능력 -1)입니다.</p>');
  /* 해외 리그별 조사 현황 */
  const lgRows=Object.entries(SB_LG).flatMap(([r,L])=>L.map(lg=>{ const K=wkKnow(G.user,lg), b=sbLgScout(lg), lv=K>=WK.tight?['good','좁은 범위']:K>=WK.rough?['acc','대략']:['warn','기록만'];
    return `<tr><td><b>${esc(OVL_LBL[lg])}</b> <span class="small muted">${IREG[r].l}</span></td><td>${b?`${esc(b.s.name)}${b.own?'':' <span class="small muted" title="같은 나라 다른 리그 담당이라 절반만 봅니다">(절반)</span>'}`:'<span class="muted">없음</span>'}</td><td><b class="${lv[0]}">${K}%</b></td><td class="small">${lv[1]}</td></tr>`; }));
  const ovs=tfBox('tf-sbl','해외 리그 조사','리그마다 따로',tfT(['리그','담당','지식','능력 추정'],lgRows,'')+'<p class="small muted tipme">지식 45%부터 넓은 범위, 70%부터 좁은 범위로 능력을 추정합니다. 해외망 단계는 영입·계약 > 외국인 시장에서 정합니다.</p>');
  /* 국내 권역별 담당 */
  const nm=L=>L.length?L.map(s=>esc(s.name)+(s.club!=null?`<span class="small muted">(${esc(tshort(s.club))})</span>`:'')).join(', '):'<span class="muted">없음</span>';
  const dRows=REG.map(g=>`<tr><td><b>${g}</b></td><td>${nm(S.filter(s=>(s.role||'am')==='am'&&s.region===g))}</td><td>${nm(S.filter(s=>s.role==='pro'&&s.region===g))}</td></tr>`);
  const dom=tfBox('tf-sbd','국내 담당','권역별',tfT(['권역','아마추어','타구단'],dRows,''));
  /* 현지인 스카우트 */
  const nLoc=S.filter(s=>s.nat).length, full=nLoc>=SB_LOC_MAX, loc=Object.keys(SB_LG).filter(r=>FN[r]).map(r=>{ const n=S.filter(s=>s.nat===r).length; return `<button class="btn" data-a="sbLocal" data-v="${r}"${full||n>=1?' disabled':''}>${esc(FN[r].nat)} 현지 스카우트 · 연봉 ${money(sbLocalCost(r))}${n?' (고용 중)':''}</button>`; }).join(' ');
  const hire=tfBox('tf-sbh','현지 계약 스카우트',`${nLoc}/${SB_LOC_MAX}명 · 정원 밖`,`<div class="row wrap gap">${loc}</div><p class="small muted tipme">그 나라에 사는 계약 스카우트입니다. 일반 스카우트 정원과 따로 나라마다 1명, 모두 ${SB_LOC_MAX}명까지 둡니다. 이해도 85로 시작하지만 능력은 2~3이고, 그 나라 리그만 맡습니다(다른 나라·국내로 옮길 수 없음). 연봉은 일반 스카우트보다 쌉니다.</p>`);
  let map=''; try{ map=tfBox('tf-sbm','세계 배치도','지역별 담당·조사 수준',sbWorldMap()); }catch(e){ console.error(e); }
  const cov=tfBox('tf-sbl','리그별 조사 현황','자료가 부족한 리그는 더 조사',rfCoverage()+'<p class="small muted">지식 45%부터 넓은 범위, 70%부터 좁은 범위로 능력을 추정합니다. 발견은 스카우트가 찾아낸 선수 수입니다.</p>'), req=tfBox('tf-rfq','스카우트에게 요청','이런 선수를 찾아 달라',rfReqBox()); /* owner 12-01: 조사 현황·요청은 영입 집중 표와 따로, 스카우트를 운영하는 이 탭으로 */
  return `<div class="sb-grid">${map?`<div class="sb-wide">${map}</div>`:''}${board}${cov}${req}${dom}${hire}</div>`; }
Object.assign(A,{
  sbRole(id,v){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return; const key=v==='intl'?((SB_LG[s.region]||[])[0]||'MLB'):(REG.includes(s.region)?s.region:REG[0]); const e=sbAssign(id,v,key); if(e)toast(e); save(); render(); },
  sbWhere(id,v){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return; const e=sbAssign(id,s.role||'am',v); if(e)toast(e); save(); render(); },
  sbLocal(r){ const e=sbLocalHire(r); toast(e||'현지 스카우트를 고용했습니다.'); save(); render(); }
});
