/* ===== 12-06i body map (FM-style): front/back silhouette, current injury deep red, past injuries light red, chronic parts outlined orange.
   Hover (PC) or tap a part to read its history and recurrence risk. Used by the player injury tab and the medical centre (squad view). ===== */
const IBM_SPOTS={머리:[['f',0,17,9]],어깨:[['f',-19,38,6],['f',19,38,6]],팔꿈치:[['f',-27,74,5],['f',27,74,5]],손목:[['f',-31,98,4.5],['f',31,98,4.5]],손바닥:[['f',-33,107,4],['f',33,107,4]],손가락:[['f',-34,116,4],['f',34,116,4]],
  목:[['f',0,30,4]],몸:[['f',0,62,8]],옆구리:[['f',-13,88,5],['f',13,88,5]],사타구니:[['f',0,114,5.5]],허벅지:[['f',-10,134,6],['f',10,134,6]],무릎:[['f',-10,158,6],['f',10,158,6]],발목:[['f',-11,198,4.5],['f',11,198,4.5]],발등:[['f',-12,209,4],['f',12,209,4]],
  등:[['b',0,56,9]],허리:[['b',0,97,8]],햄스트링:[['b',-10,138,6],['b',10,138,6]],종아리:[['b',-10,178,6],['b',10,178,6]],갈비뼈:[['b',-14,72,5],['b',14,72,5]],손등:[['b',-33,107,4],['b',33,107,4]],발바닥:[['b',-12,209,4],['b',12,209,4]]};
/* Shared outer contour. Paired regions below use the right half and its mirror. */
const IBM_OUTLINE='M0 5 C7 5 11 10 11 17 L10 24 Q9 29 5 32 Q5 38 11 40 L20 43 Q29 45 31 56 L35 76 Q39 84 40 95 L43 112 Q47 118 47 126 L46 136 Q44 140 42 135 L39 126 Q36 130 35 126 L36 114 Q30 101 27 88 L21 69 Q18 77 18 86 C18 98 24 106 23 119 Q23 134 17 151 Q15 158 17 165 C20 176 14 189 14 200 Q15 205 19 209 Q21 214 13 215 L6 215 Q2 214 4 207 Q6 202 5 195 L5 171 Q6 161 5 154 L2 126 Q1 121 0 120 Q-1 121 -2 126 L-5 154 Q-6 161 -5 171 L-5 195 Q-6 202 -4 207 Q-2 214 -6 215 L-13 215 Q-21 214 -19 209 Q-15 205 -14 200 C-14 189 -20 176 -17 165 Q-15 158 -17 151 Q-23 134 -23 119 C-24 106 -18 98 -18 86 Q-18 77 -21 69 L-27 88 Q-30 101 -36 114 L-35 126 Q-36 130 -39 126 L-42 135 Q-44 140 -46 136 L-47 126 Q-47 118 -43 112 L-40 95 Q-39 84 -35 76 L-31 56 Q-29 45 -20 43 L-11 40 Q-5 38 -5 32 Q-9 29 -10 24 L-11 17 C-11 10 -7 5 0 5Z';
const IBM_REGIONS={
  머리:'M0 6 C7 6 10 11 10 17 L9 24 Q7 30 0 32 Q-7 30 -9 24 L-10 17 C-10 11 -7 6 0 6Z',
  목:'M-5 33 Q0 36 5 33 Q5 39 11 41 Q5 46 0 48 Q-5 46 -11 41 Q-5 39 -5 33Z',
  어깨:'M18 44 Q28 44 30 56 L31 62 Q25 62 21 58 Q20 49 18 44Z',
  팔꿈치:'M23 73 Q28 75 34 73 L37 83 Q33 87 28 86Z',
  손목:'M33 104 L41 102 L43 112 L36 114Z',
  손바닥:'M37 115 L43 113 Q47 119 46 124 L40 126 L39 123 Q37 130 36 126Z',
  손가락:'M40 127 L46 125 L45 135 Q44 138 42 134Z',
  몸:'M0 49 Q8 46 16 45 Q21 52 19 63 Q17 70 14 74 L13 96 Q6 102 0 99 Q-6 102 -13 96 L-14 74 Q-17 70 -19 63 Q-21 52 -16 45 Q-8 46 0 49Z',
  옆구리:'M15 74 L20 70 Q16 84 20 99 L16 102 Q13 95 15 74Z',
  사타구니:'M-11 109 Q0 105 11 109 Q8 118 3 126 L0 119 L-3 126 Q-8 118 -11 109Z',
  허벅지:'M13 109 L20 103 Q26 120 18 144 L16 151 Q11 155 6 151 L3 128 Q10 121 13 109Z',
  무릎:'M6 153 Q11 156 16 153 Q14 158 16 165 Q11 169 6 165Z',
  발목:'M6 192 Q9 194 14 192 L13 201 Q10 204 6 201Z',
  발등:'M6 203 Q10 206 14 202 Q16 207 19 210 Q20 214 13 214 L6 214 Q3 213 6 203Z',
  등:'M0 40 Q7 43 17 44 L20 58 Q14 70 0 82 Q-14 70 -20 58 L-17 44 Q-7 43 0 40Z',
  허리:'M0 84 L10 75 Q10 91 15 101 Q8 107 0 107 Q-8 107 -15 101 Q-10 91 -10 75Z',
  햄스트링:'M4 123 Q11 124 22 117 Q22 134 16 152 Q12 156 6 152Z',
  종아리:'M6 165 Q11 168 16 163 Q20 174 14 188 Q9 192 6 189Z',
  갈비뼈:'M19 64 Q18 77 18 88 Q14 89 12 83 L12 74Z',
  손등:'M37 115 L43 113 Q47 119 46 125 L40 126 L39 123 Q37 130 36 126Z',
  발바닥:'M6 200 Q9 202 14 200 Q15 205 19 210 Q20 214 13 214 L6 214 Q3 213 6 200Z'
};
function ibmFigure(cx,back){
  const torso=back?'M0 42 L0 97 M3 53 Q12 46 19 53 M3 61 Q12 63 15 73 M3 110 Q12 104 20 111 M1 119 Q9 124 20 120':'M0 49 L0 95 M1 62 Q11 66 19 61 M3 73 Q9 70 14 74 M3 83 Q8 80 13 83 M3 93 Q9 90 13 92 M3 107 Q11 103 18 100';
  const lines=torso+' M22 57 Q27 62 28 74 M30 87 Q35 93 37 105 M9 130 Q13 138 11 151 M10 168 Q14 177 9 192';
  return `<g class="bmap-body" transform="translate(${cx} 0)"><path class="bmap-outline" d="${IBM_OUTLINE}"/><g class="bmap-detail"><path d="${lines}"/><path d="${lines}" transform="scale(-1 1)"/></g></g>`;
}
/* S: part -> {cur,past,chr,tip} */
function ibmSvg(S,mini=false){
  const spots=Object.entries(IBM_SPOTS).map(([pt,L])=>{
    const s=S[pt]||{}, c=s.cur?'cur':s.past?'past':'none', label=esc(s.tip||pt);
    if(mini&&c==='none'&&!s.chr)return '';
    const paths=L.map(([side,x])=>`<path d="${IBM_REGIONS[pt]}" transform="translate(${side==='f'?52:152} 0) scale(${x<0?-1:1} 1)"/>`).join('');
    const control=mini?'':` data-a="ibmPart" data-v="${pt}" tabindex="0" role="button" aria-label="${label}"`;
    return `<g class="bmap-p ${c}${s.chr?' chr':''}"${control}><title>${label}</title>${paths}</g>`;
  }).join('');
  const caps=mini?'':'<text x="52" y="232" class="bmap-cap">앞</text><text x="152" y="232" class="bmap-cap">뒤</text>';
  return `<svg class="bmap-svg bmap-art" viewBox="0 0 204 ${mini?218:238}" role="${mini?'img':'group'}" aria-label="부상 부위 신체도">${ibmFigure(52,false)}${ibmFigure(152,true)}${spots}${caps}</svg>`;
}
function ibmLegend(){ return `<div class="bmap-lg"><span><i class="cur"></i>현재 부상</span><span><i class="past"></i>과거 부상</span><span><i class="chr"></i>만성 부위</span></div>`; }
/* UI audit 12-11 #18: phones also get the parts as a text list (the figure's parts are 6-14px tall there); CSS shows it at <=699px only */
function ibmParts(S){ return `<div class="bmap-parts" role="group" aria-label="부위 목록">${Object.keys(IBM_SPOTS).map(pt=>{ const s=S[pt]||{}, c=s.cur?'cur':s.past?'past':'none'; return `<button type="button" class="bmap-pt ${c}${s.chr?' chr':''}" data-a="ibmPart" data-v="${pt}" aria-label="${esc(s.tip||pt)}">${esc(pt)}</button>`; }).join('')}</div>`; }
function ibmWrap(S,info,def){ return `<div class="bmap">${ibmSvg(S)}<div class="bmap-side">${ibmLegend()}<div class="bmap-info" aria-live="polite">${def}</div>${Object.entries(info).map(([pt,h])=>`<div class="bmap-d" data-part="${pt}" hidden>${h}</div>`).join('')}</div>${ibmParts(S)}</div>`; }
/* one player: history per part, recurrence risk and chronic mark */
function injBodyMap(p){ const S={}, info={}, act=p.injOut>0?injEpisode(p,true):null, date=h=>{ if(h.d==null)return `${h.y}년`; const o=dobj(h.d); return `${o.y}.${o.m}.${o.d}`; };
  for(const pt of Object.keys(IBM_SPOTS)){ const E=(p.injHist||[]).filter(h=>h&&injPartOf(h,p)===pt), cur=!!(act&&injPartOf(act,p)===pt&&act.bk==null), chr=injChronic(p,pt), rk=injPartRisk(p,pt);
    const onlyEst=E.length>0&&E.every(injPartInferred); /* records without a diagnosis: part is estimated (추정) and not used for recurrence */
    S[pt]={cur,past:E.length>0,chr,est:onlyEst,tip:`${pt}${E.length?` · 부상 ${E.length}회`:''}${onlyEst?' · 부위 추정':''}${chr?' · 만성':''}`};
    info[pt]=`<b>${esc(pt)}</b>${chr?' <span class="pill warn">만성</span>':''}${cur?' <span class="pill bad">재활 중</span>':''}<div class="small">재발 위험 <b class="${rk>=1.5?'bad':rk>=1.15?'warn':''}">${injRiskWord(rk)}</b>${rk>1.005?` · 이 부위를 다친 적 없을 때보다 약 ${rk.toFixed(1)}배`:''}</div>${E.length?`<div class="bmap-h">${[...E].reverse().slice(0,5).map(h=>`<div>${date(h)} ${esc(h.k?injName(h.k):'훈련 중 부상')}${injPartInferred(h)?' <span class="small muted">(부위 추정 · 재발 계산 제외)</span>':''} · ${h.days||0}일 · ${INJ_SEV_L[h.sev||injSevOf(h)]}${h.rush?' · 조기 복귀':''}</div>`).join('')}</div>`:'<div class="small muted">이 부위 부상 기록이 없습니다.</div>'}`; }
  const chs=injChronicParts(p), def=`<div class="small">${act?`현재 <b class="bad">${esc(injPartOf(act,p))}</b> 재활 중. `:''}${chs.length?`만성 부위: <b class="warn">${chs.map(esc).join(', ')}</b>. `:''}부위를 누르면 기록과 재발 위험을 봅니다.</div><div class="small muted">같은 부위를 최근·크게·여러 번 다칠수록 재발 위험이 큽니다. 부상 방지 프로그램과 재활·컨디셔닝 코치, 재활 시설이 낮춰 주고, 조기 복귀는 높입니다.</div>`;
  return ibmWrap(S,info,def); }
/* squad: currently injured, injured within a year, chronic parts across the roster */
function injSquadMap(tid){ const S={}, who={}, ps=ownedOf(tid);
  for(const p of ps){ const act=p.injOut>0?injEpisode(p,true):null, chs=new Set(injChronicParts(p));
    for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const pt=injPartOf(h,p), W=who[pt]=who[pt]||{cur:[],past:[],chr:[]}, s=S[pt]=S[pt]||{};
      if(act===h&&h.bk==null){ s.cur=(s.cur||0)+1; if(!W.cur.includes(p))W.cur.push(p); } else if(G.day-h.d<=365){ s.past=(s.past||0)+1; if(!W.past.includes(p))W.past.push(p); } }
    for(const pt of chs){ const W=who[pt]=who[pt]||{cur:[],past:[],chr:[]}; (S[pt]=S[pt]||{}).chr=(S[pt].chr||0)+1; if(!W.chr.includes(p))W.chr.push(p); } }
  const nm=L=>L.slice(0,6).map(p=>`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>`).join(', ')+(L.length>6?` 외 ${L.length-6}명`:'');
  const info={}; for(const pt of Object.keys(IBM_SPOTS)){ const W=who[pt], s=S[pt]||{}; s.tip=`${pt}${s.cur?` · 재활 ${s.cur}명`:''}${s.chr?` · 만성 ${s.chr}명`:''}`; S[pt]=s;
    info[pt]=`<b>${esc(pt)}</b>${W?`${W.cur.length?`<div class="small">재활 중: ${nm(W.cur)}</div>`:''}${W.chr.length?`<div class="small">만성: ${nm(W.chr)}</div>`:''}${W.past.length?`<div class="small muted">최근 1년 부상: ${nm(W.past)}</div>`:''}`:'<div class="small muted">우리 선수 중 이 부위 기록이 없습니다.</div>'}`; }
  const n=k=>Object.values(S).reduce((a,s)=>a+(s[k]||0),0);
  return ibmWrap(S,info,`<div class="small">재활 중 부위 ${n('cur')}곳 · 만성 ${n('chr')}건. 부위를 누르면 선수를 봅니다.</div>`); }
function ibmShow(g){ const box=g&&g.closest&&g.closest('.bmap'); if(!box)return; const pt=g.getAttribute('data-v'), d=[...box.querySelectorAll('.bmap-d')].find(x=>x.getAttribute('data-part')===pt), info=box.querySelector('.bmap-info'); if(!d||!info)return;
  info.innerHTML=d.innerHTML; for(const x of box.querySelectorAll('.bmap-p.on,.bmap-pt.on'))x.classList.remove('on'); for(const x of box.querySelectorAll('.bmap-p,.bmap-pt'))if(x.getAttribute('data-v')===pt)x.classList.add('on'); }
A.ibmPart=function(v,el){ ibmShow(el&&el.closest?el.closest('.bmap-p')||el:null); };
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('mouseover',e=>{ const g=e.target&&e.target.closest&&e.target.closest('.bmap-p'); if(g)ibmShow(g); });
/* keyboard: focusable part groups open their info on Enter/Space (click delegation does not fire for SVG <g>) */
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' '&&e.key!=='Spacebar')return; const g=e.target&&e.target.closest&&e.target.closest('.bmap-p'); if(g){ e.preventDefault(); ibmShow(g); } });
