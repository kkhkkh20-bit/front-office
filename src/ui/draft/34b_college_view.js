/* ===== College programs (91h, living world stage 3): 고교·대학 > 대학 tab list and the college club page cards =====
   Words only for effects (prestige step, coach teaching step); explanations in ? tooltips. */
const COL_HELP='3월부터 모든 대학 야구부에 감독과 선수단이 갖춰집니다. 고교 졸업반 일부가 대학 야구부에 진학하고, 4학년이 되면 드래프트 후보가 됩니다. 감독이 물러나면 고교·프로와 같은 지도자 풀로 가고, 빈자리는 같은 규칙으로 풀에서 채웁니다.';
const COL_DEV_HELP='감독의 지도력이 대학 선수의 해마다 성장에 주는 영향입니다. 모든 대학에 같은 규칙이 적용됩니다.';
const COL_OUT_HELP='지명받지 못한 대학 4학년은 독립리그, 지도자 연수, 은퇴로 나뉩니다. 연수를 마친 사람은 학교 코치를 거쳐 프로 2군까지 갈 수 있습니다.';
const COL_PRES_HELP='명성은 대학 전력, 최근 3시즌 성적과 왕중왕전 입상, 프로 지명, 고교 진학생 수로 정해집니다.';
function colOutLine(n){ const O=G.col?.out||{}; const ys=Object.keys(O).map(Number).sort((a,b)=>b-a); for(const y of ys){ const o=O[y][n]; if(o)return {y,o}; } return null; }
const colOutTxt=r=>r?`${r.y} 미지명 ${r.o.i+r.o.t+r.o.l}명: ${COL_FATE.indie} ${r.o.i} · ${COL_FATE.train} ${r.o.t} · ${COL_FATE.leave} ${r.o.l}`:'아직 기록이 없습니다.';
function colCoachLine(c){ if(!c)return '-'; const car=Array.isArray(c.ch)&&c.ch.length?cpCar(c.ch):c.car||''; return `${esc(c.name)} <span class="small">${c.age}세${car?` · ${esc(car)}`:''}</span>`; }
/* 대학 tab: one table of the programs */
function colListCard(){
  const S=G.col?.P?G.col:null; if(!S||!Object.keys(S.P).length)return csec(`대학 야구부 ${hiI(COL_HELP)}`,emptyState('새 시즌이 시작되면 대학 야구부 명단이 만들어집니다.'));
  const rows=Object.values(S.P).map(P=>({P,pr:colPrestige(P.n)??0,R:colRoster(P.n)})).sort((a,b)=>b.pr-a.pr||a.P.n.localeCompare(b.P.n,'ko'));
  const tr=({P,pr,R})=>{ const c=P.coach, d=colDevWord(colDevMul(P.n)), h=P.hist[0], o=colOutLine(P.n);
    return `<tr><td>${amLnkS(P.n)}</td><td class="small">${esc(P.area)}</td><td>${esc(colPresLbl(pr))}</td><td>${colCoachLine(c)}</td><td class="small">${esc(d)}</td><td class="num">${R.length}명 <span class="small">고교 진학 ${R.filter(x=>x.hs).length}</span></td><td class="small">${h?`${h.y} ${h.w}승 ${h.l}패${h.ch===2?' · 선수권 우승':h.ch===1?' · 준우승':''}${h.uc===2?' · 왕중왕전 우승':h.uc===1?' · 왕중왕전 준우승':''}${h.pk?` · 프로 ${h.pk}명`:''}`:'-'}</td><td class="small">${o?`${COL_FATE.indie} ${o.o.i} · 연수 ${o.o.t} · ${COL_FATE.leave} ${o.o.l}`:'-'}</td></tr>`; };
  return csec(`대학 야구부 ${rows.length}곳 ${hiI(COL_HELP)}`,`<div class="tw" data-tw-scroll><table class="am-lt col-prog"><thead><tr><th>대학</th><th>지역</th><th title="${esc(COL_PRES_HELP)}">명성</th><th>감독</th><th title="${esc(COL_DEV_HELP)}">지도 효과</th><th class="num">선수단</th><th>지난 시즌</th><th title="${esc(COL_OUT_HELP)}">미지명 4학년 진로</th></tr></thead><tbody>${rows.map(tr).join('')}</tbody></table></div>`); }
/* college club page: program card (coach, teaching, graduates) and the scout button */
/* Use the selected school's actual fixture, including the two distinct cups. */
function colVisit(n,g,s){
  const S=G.amL?.y===G.year?G.amL:null;
  const week=tripWk0(G.day), inWeek=d=>d>=G.day&&d<week+7&&d>(S?.last??-Infinity);
  for(const cup of [AM_CROWN,AM_COLT]){
    const T=S?.tour?.[cup.k];
    if(T?.ch||!tripAllowed(cup.k,s.region,week))continue;
    const days=T?.days||(cup===AM_CROWN?amCrownDates(G.year):[amTourSpan(G.year,cup)[0]]);
    if(days.some(inWeek)&&tripSchools(cup.k,G.year).includes(n))return {k:cup.k,n:cup.n};
  }
  const k='ul:'+g[0], days=S?.clD||amLeagueDays(G.year,true);
  const plays=amRounds(g[1]).some((r,i)=>inWeek(days[i])&&r.some(p=>p.includes(n)));
  return plays&&tripAllowed(k,s.region,week)?{k,n:g[0]}:null;
}
function colScoutBtn(n){ if(G.unemp)return ''; const a=AREA.find(x=>x.un.includes(n)), g=amColGroups().find(x=>x[1].includes(n)); if(!a||!g)return '';
  const s=clubAmScouts(G.user).find(x=>x.region===a.reg)||clubAmScouts(G.user)[0]; if(!s)return '';
  const event=colVisit(n,g,s);
  if(!event)return `<p class="small">이번 주 남은 ${esc(n)} 경기가 없습니다.</p>`;
  return `<button class="btn small" data-a="colScout" data-v="${esc(n)}">${esc(s.name)} 스카우트를 ${esc(event.n)} 경기로</button>`; }
function colPageCard(n){ const P=colProg(n); if(!P)return chNone('대학 야구부 시설 자료가 없습니다.');
  const pr=colPrestige(n), R=colRoster(n), o=colOutLine(n);
  return `<div class="fx-facts">${fxFact('명성',`${esc(colPresLbl(pr))} ${hiI(COL_PRES_HELP)}`)}${fxFact('지도 효과',`${esc(colDevWord(colDevMul(n)))} ${hiI(COL_DEV_HELP)}`)}${fxFact('선수단',`${R.length}명`)}${fxFact('고교 진학생',`${R.filter(x=>x.hs).length}명`)}</div>`
    +`<p class="small">미지명 4학년 진로 ${hiI(COL_OUT_HELP)}: ${esc(colOutTxt(o))}</p>`
    +(P.hist.length?`<p class="small">역대 감독: ${esc([...new Set(P.hist.map(h=>h.cn))].slice(0,4).join(' · '))}</p>`:'')+colScoutBtn(n); }
Object.assign(A,{ colScout(v){ const n=String(v), a=AREA.find(x=>x.un.includes(n)), g=amColGroups().find(x=>x[1].includes(n)); if(!a||!g)return toast('대학 정보가 없습니다.');
  const s=clubAmScouts(G.user).find(x=>x.region===a.reg)||clubAmScouts(G.user)[0]; if(!s)return toast('아마추어 스카우트가 없습니다.');
  const event=colVisit(n,g,s);
  if(!event)return toast('이번 주 남은 경기가 없습니다.');
  toast(tripSet(s.id,event.k)); save(); render(); } });
