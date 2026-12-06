/* ===== 12-06i body map (FM-style): front/back silhouette, current injury deep red, past injuries light red, chronic parts outlined orange.
   Hover (PC) or tap a part to read its history and recurrence risk. Used by the player injury tab and the medical centre (squad view). ===== */
const IBM_SPOTS={머리:[['f',0,17,9]],어깨:[['f',-19,38,6],['f',19,38,6]],팔꿈치:[['f',-27,74,5],['f',27,74,5]],손목:[['f',-31,98,4.5],['f',31,98,4.5]],손바닥:[['f',-33,107,4],['f',33,107,4]],손가락:[['f',-34,116,4],['f',34,116,4]],
  목:[['f',0,30,4]],몸:[['f',0,62,8]],옆구리:[['f',-13,88,5],['f',13,88,5]],사타구니:[['f',0,114,5.5]],허벅지:[['f',-10,134,6],['f',10,134,6]],무릎:[['f',-10,158,6],['f',10,158,6]],발목:[['f',-11,198,4.5],['f',11,198,4.5]],발등:[['f',-12,209,4],['f',12,209,4]],
  등:[['b',0,56,9]],허리:[['b',0,97,8]],햄스트링:[['b',-10,138,6],['b',10,138,6]],종아리:[['b',-10,178,6],['b',10,178,6]],갈비뼈:[['b',-14,72,5],['b',14,72,5]],손등:[['b',-33,107,4],['b',33,107,4]],발바닥:[['b',-12,209,4],['b',12,209,4]]};
function ibmFigure(cx){ const L=(x1,y1,x2,y2,w)=>`<line x1="${cx+x1}" y1="${y1}" x2="${cx+x2}" y2="${y2}" stroke-width="${w}"/>`;
  return `<g class="bmap-body"><circle cx="${cx}" cy="17" r="11"/>${L(0,27,0,33,7)}<rect x="${cx-17}" y="32" width="34" height="82" rx="10"/>${L(-19,38,-27,74,9)}${L(-27,74,-33,108,7)}${L(19,38,27,74,9)}${L(27,74,33,108,7)}${L(-9,112,-10,158,12)}${L(-10,158,-11,204,9)}${L(9,112,10,158,12)}${L(10,158,11,204,9)}</g>`; }
/* S: part -> {cur,past,chr,tip} */
function ibmSvg(S){ const spots=Object.entries(IBM_SPOTS).map(([pt,L])=>{ const s=S[pt]||{}, c=s.cur?'cur':s.past?'past':'none';
    return `<g class="bmap-p ${c}${s.chr?' chr':''}" data-a="ibmPart" data-v="${pt}" tabindex="0"><title>${esc(s.tip||pt)}</title>${L.map(([v,dx,y,r])=>`<circle cx="${(v==='f'?50:150)+dx}" cy="${y}" r="${r+1.5}"/>`).join('')}</g>`; }).join('');
  return `<svg class="bmap-svg" viewBox="0 0 200 222" role="img" aria-label="부상 부위 신체도">${ibmFigure(50)}${ibmFigure(150)}<text x="50" y="221" class="bmap-cap">앞</text><text x="150" y="221" class="bmap-cap">뒤</text>${spots}</svg>`; }
function ibmLegend(){ return `<div class="bmap-lg"><span><i class="cur"></i>현재 부상</span><span><i class="past"></i>과거 부상</span><span><i class="chr"></i>만성 부위</span></div>`; }
function ibmWrap(S,info,def){ return `<div class="bmap">${ibmSvg(S)}<div class="bmap-side">${ibmLegend()}<div class="bmap-info" aria-live="polite">${def}</div>${Object.entries(info).map(([pt,h])=>`<div class="bmap-d" data-part="${pt}" hidden>${h}</div>`).join('')}</div></div>`; }
/* one player: history per part, recurrence risk and chronic mark */
function injBodyMap(p){ const S={}, info={}, act=p.injOut>0?injEpisode(p):null, date=h=>{ if(h.d==null)return `${h.y}년`; const o=dobj(h.d); return `${o.y}.${o.m}.${o.d}`; };
  for(const pt of Object.keys(IBM_SPOTS)){ const E=(p.injHist||[]).filter(h=>h&&injPartOf(h,p)===pt), cur=!!(act&&injPartOf(act,p)===pt&&act.bk==null), chr=injChronic(p,pt), rk=injPartRisk(p,pt);
    const onlyEst=E.length>0&&E.every(injPartInferred); /* records without a diagnosis: part is estimated (추정) and not used for recurrence */
    S[pt]={cur,past:E.length>0,chr,est:onlyEst,tip:`${pt}${E.length?` · 부상 ${E.length}회`:''}${onlyEst?' · 부위 추정':''}${chr?' · 만성':''}`};
    info[pt]=`<b>${esc(pt)}</b>${chr?' <span class="pill warn">만성</span>':''}${cur?' <span class="pill bad">재활 중</span>':''}<div class="small">재발 위험 <b class="${rk>=1.5?'bad':rk>=1.15?'warn':''}">${injRiskWord(rk)}</b>${rk>1.005?` · 이 부위를 다친 적 없을 때보다 약 ${rk.toFixed(1)}배`:''}</div>${E.length?`<div class="bmap-h">${[...E].reverse().slice(0,5).map(h=>`<div>${date(h)} ${esc(h.k?injName(h.k):'훈련 중 부상')}${injPartInferred(h)?' <span class="small muted">(부위 추정 · 재발 계산 제외)</span>':''} · ${h.days||0}일 · ${INJ_SEV_L[h.sev||injSevOf(h)]}${h.rush?' · 조기 복귀':''}</div>`).join('')}</div>`:'<div class="small muted">이 부위 부상 기록이 없습니다.</div>'}`; }
  const chs=injChronicParts(p), def=`<div class="small">${act?`현재 <b class="bad">${esc(injPartOf(act,p))}</b> 재활 중. `:''}${chs.length?`만성 부위: <b class="warn">${chs.map(esc).join(', ')}</b>. `:''}부위를 누르면 기록과 재발 위험을 봅니다.</div><div class="small muted">같은 부위를 최근·크게·여러 번 다칠수록 재발 위험이 큽니다. 부상 방지 프로그램과 재활·컨디셔닝 코치, 재활 시설이 낮춰 주고, 조기 복귀는 높입니다.</div>`;
  return ibmWrap(S,info,def); }
/* squad: currently injured, injured within a year, chronic parts across the roster */
function injSquadMap(tid){ const S={}, who={}, ps=ownedOf(tid);
  for(const p of ps){ const act=p.injOut>0?injEpisode(p):null, chs=new Set(injChronicParts(p));
    for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const pt=injPartOf(h,p), W=who[pt]=who[pt]||{cur:[],past:[],chr:[]}, s=S[pt]=S[pt]||{};
      if(act===h&&h.bk==null){ s.cur=(s.cur||0)+1; if(!W.cur.includes(p))W.cur.push(p); } else if(G.day-h.d<=365){ s.past=(s.past||0)+1; if(!W.past.includes(p))W.past.push(p); } }
    for(const pt of chs){ const W=who[pt]=who[pt]||{cur:[],past:[],chr:[]}; (S[pt]=S[pt]||{}).chr=(S[pt].chr||0)+1; if(!W.chr.includes(p))W.chr.push(p); } }
  const nm=L=>L.slice(0,6).map(p=>`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>`).join(', ')+(L.length>6?` 외 ${L.length-6}명`:'');
  const info={}; for(const pt of Object.keys(IBM_SPOTS)){ const W=who[pt], s=S[pt]||{}; s.tip=`${pt}${s.cur?` · 재활 ${s.cur}명`:''}${s.chr?` · 만성 ${s.chr}명`:''}`; S[pt]=s;
    info[pt]=`<b>${esc(pt)}</b>${W?`${W.cur.length?`<div class="small">재활 중: ${nm(W.cur)}</div>`:''}${W.chr.length?`<div class="small">만성: ${nm(W.chr)}</div>`:''}${W.past.length?`<div class="small muted">최근 1년 부상: ${nm(W.past)}</div>`:''}`:'<div class="small muted">우리 선수 중 이 부위 기록이 없습니다.</div>'}`; }
  const n=k=>Object.values(S).reduce((a,s)=>a+(s[k]||0),0);
  return ibmWrap(S,info,`<div class="small">재활 중 부위 ${n('cur')}곳 · 만성 ${n('chr')}건. 부위를 누르면 선수를 봅니다.</div>`); }
function ibmShow(g){ const box=g&&g.closest&&g.closest('.bmap'); if(!box)return; const pt=g.getAttribute('data-v'), d=[...box.querySelectorAll('.bmap-d')].find(x=>x.getAttribute('data-part')===pt), info=box.querySelector('.bmap-info'); if(!d||!info)return;
  info.innerHTML=d.innerHTML; for(const x of box.querySelectorAll('.bmap-p.on'))x.classList.remove('on'); g.classList.add('on'); }
A.ibmPart=function(v,el){ ibmShow(el&&el.closest?el.closest('.bmap-p')||el:null); };
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('mouseover',e=>{ const g=e.target&&e.target.closest&&e.target.closest('.bmap-p'); if(g)ibmShow(g); });
/* keyboard: focusable part groups open their info on Enter/Space (click delegation does not fire for SVG <g>) */
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' '&&e.key!=='Spacebar')return; const g=e.target&&e.target.closest&&e.target.closest('.bmap-p'); if(g){ e.preventDefault(); ibmShow(g); } });
