// Scratch mockup 11: postseason hub (never shipped). Seeds/records/series from bkData (real); MVP/GG/leaders marked 예시 when the save has no data.
(function(){
const BD=(t,sz)=>{try{return badge(t,sz);}catch(e){return '';}};
const NK=t=>G.teams[t].nick,TN=t=>G.teams[t].city+' '+G.teams[t].nick;
const RK={wc:'와일드카드',spo:'준플레이오프',po:'플레이오프',ks:'한국시리즈'};
MK3={};
MK3.ps=()=>{const ys=bkYears();const y=ys[ys.length-1];const D=bkData(y);const S=D.seeds,R=D.res||{};
  const recOf=t=>(D.order||[]).find(o=>o.tid===t)||{w:0,l:0,t:0};
  const enter=['한국시리즈 직행','플레이오프 직행','준플레이오프부터','와일드카드(1승 안고)','와일드카드'];
  const champ=R.ks?R.ks[0]:null;
  const seeds=S.map((t,i)=>{const r=recOf(t);return `<div class="m2-seed ${t===G.user?'me':''}"><span class="sd">${i+1}</span>${BD(t,32)}<div><b>${NK(t)}</b><span>${r.w}승 ${r.t||0}무 ${r.l}패</span><span>${enter[i]}</span></div></div>`;}).join('');
  const ser=k=>{const r=R[k];if(!r)return `<div class="m2-ser"><h4>${RK[k]}</h4><span class="mu">예정</span></div>`;
    return `<div class="m2-ser"><h4>${RK[k]}</h4><div class="win">${BD(r[0],20)} ${NK(r[0])} <em>${r[2]}</em></div><div class="lose">${BD(r[1],20)} ${NK(r[1])} <em>${r[3]}</em></div><span class="mu" style="font-size:11px">${NK(r[0])} ${k==='ks'?'우승':'진출'}</span></div>`;};
  // sample block (data not stored today)
  const ours=Object.values(G.players).filter(p=>p.team===champ&&!p.isP).sort((a,b)=>(b.pot||0)-(a.pot||0));
  const mv=ours[0];
  const A=G.awards&&G.awards[y];
  const ggPos=['포수','1루','2루','3루','유격','좌익','중견','우익','지명','투수'];
  const gg=ggPos.map((l,i)=>{const w=A&&A.gg&&(Array.isArray(A.gg)?A.gg[i]:null);return `<div><span>${l}</span><b>${w&&w.name?w.name:'—'}</b></div>`;}).join('');
  const html=`<div class="m2-psb"><b>${y} 포스트시즌</b><span>${champ!=null?`${TN(champ)} 우승 · 모든 시리즈 종료`:'진행 중'}</span></div>
  <section class="m2-c"><h3>진출 구단 <small>정규시즌 순위 · 시작 라운드</small></h3><div class="m2-seeds">${seeds}</div></section>
  <section class="m2-c"><h3>대진 <small>지금 화면의 계단식 대진표를 그대로 쓰고, 시리즈 점수와 진출 줄만 한눈에</small></h3><div class="m2-lad">${['wc','spo','po','ks'].map(ser).join('')}</div></section>
  <div class="m2-g2"><section class="m2-c m2-mvp">${(()=>{let f='';try{f=avImg(mv);}catch(e){}return `<span class="m2-face" style="--s:72px">${typeof f==='string'&&f.includes('<')?f:f?`<img src="${f}">`:''}</span>`;})()}<div><small>포스트시즌 MVP <span class="m2-ex">예시</span></small><b>${mv?mv.name:'-'}</b><span>${champ!=null?NK(champ):''}</span><em>타율 .385 · 3홈런 · 9타점 · OPS 1.142</em></div></section>
  <section class="m2-c"><h3>가을야구 기록 순위 <span class="m2-ex">예시</span></h3><div class="m2-g2" style="gap:8px"><table class="m2-t sm"><thead><tr><th class="l">타율</th><th></th></tr></thead><tbody>${ours.slice(0,3).map((p,i)=>`<tr><td class="l">${i+1}. ${p.name}</td><td>.${400-i*37}</td></tr>`).join('')}</tbody></table><table class="m2-t sm"><thead><tr><th class="l">평균자책</th><th></th></tr></thead><tbody>${Object.values(G.players).filter(p=>p.team===champ&&p.isP).slice(0,3).map((p,i)=>`<tr><td class="l">${i+1}. ${p.name}</td><td>${(0.9+i*0.8).toFixed(2)}</td></tr>`).join('')}</tbody></table></div></section></div>
  <section class="m2-c"><h3>골든글러브 <small>${A&&A.gg?'':'시상식(겨울) 뒤에 채워짐'}</small></h3><div class="m2-gg">${gg}</div></section>
  <p class="m2-note">예시 표시는 지금 저장 데이터에 없는 값입니다. 포스트시즌 MVP와 가을야구 기록 순위를 실제로 보여 주려면, 포스트시즌 경기 기록을 선수별로 따로 남기는 엔진 작업이 먼저 필요합니다(지금은 정규시즌·퓨처스 기록만 따로 남음).</p>`;
  const m=document.querySelector('#app main.content')||document.querySelector('#app main');m.innerHTML=`<div class="m2">${html}</div>`;return 1;};
})();
