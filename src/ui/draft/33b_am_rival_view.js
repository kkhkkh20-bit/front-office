/* ===== School rivalry views (13g_am_rival): school page 경기·대회 card, 고교·대학 요약 line, HS director rival card + season goal ===== */
const amRvTy=t=>t==='e'?'새 라이벌':'전통 라이벌';
const amRvEv=(x,col)=>x.tag?`${amRvTN(x.tag)}${amRvRd(x.left)?' '+amRvRd(x.left):''}`:col?'U-리그':'주말리그';
const amRvRecT=h=>h.n?`${h.w}승 ${h.l}패${h.t?` ${h.t}무`:''}`:'기록 없음';
const amRvHelp=()=>`전통 라이벌은 같은 도시·권역의 오랜 맞수입니다. 3시즌 안에 전국대회 결승·4강에서 두 번 만난 학교는 새 라이벌이 됩니다(학교마다 ${AMRV_E_MAX}곳까지).\n라이벌전은 두 학교 모두 그날 집중력이 조금 오르거나 흔들립니다(평균 0).\n지난 시즌 라이벌전 성적이 앞서면 학교 자부심이 올라 다음 신입생 영입이 아주 조금 유리하고, 뒤지면 조금 불리합니다. 모든 학교가 같은 규칙입니다.`;
/* school page (경기·대회 tab) */
function amRvCard(n){ let L=[]; try{ L=amRvOf(n); }catch(e){ return ''; } const col=bondSchLv(n)==='un';
  const S=G.amL&&G.amL.y===G.year?G.amL:null, soon=S?amRvSoon(S,14).filter(x=>x.a===n||x.b===n):[];
  const body=L.length?L.map(r=>{ const h=amRvH2H(n,r.n), cur=h.sy===G.year&&h.sw+h.sl+h.st>0, nx=soon.find(x=>x.a===r.n||x.b===r.n);
      const last=h.L.slice(-3).reverse().map(x=>`<span class="small">${dsh(x.d)} <b class="${x.me>x.op?'good':x.me<x.op?'bad':''}">${x.me}:${x.op}</b> <span class="muted">${esc(amRvEv(x,col))}</span></span>`).join(' · ');
      return `<div class="amrv-r"><div class="row between"><span>${amLnkS(r.n)} <span class="pill">${amRvTy(r.t)}</span></span><b class="small">통산 ${amRvRecT(h)}${cur?` · 올해 ${h.sw}승 ${h.sl}패${h.st?` ${h.st}무`:''}`:''}</b></div>${nx?`<p class="small">다음 맞대결 ${dsh(nx.d)} · ${esc(nx.ev)}</p>`:''}${last?`<p class="small">${last}</p>`:''}</div>`; }).join('')
    :emptyState('라이벌 학교가 없습니다.');
  return csec(`라이벌전 ${hiI(amRvHelp())}`,`<div class="amrv-l">${body}</div>`); }
/* 고교·대학 요약: upcoming (7 days) or just played (7 days) rival games, two at most */
function amRvSumLine(S){ try{ const soon=S&&S.y===G.year?amRvSoon(S,7):[], past=amRvRecent(7); if(!soon.length&&!past.length)return '';
  const it=[...soon.slice(0,2).map(x=>`<span class="small">${dsh(x.d)} ${amLnkS(x.a)} vs ${amLnkS(x.b)} <span class="muted">${esc(x.ev)}</span></span>`),
    ...past.slice(0,Math.max(0,2-soon.length)).map(x=>`<span class="small">${amLnkS(x.a)} <b>${x.ra}:${x.rb}</b> ${amLnkS(x.b)} <span class="muted">${esc(amRvEv(x,bondSchLv(x.a)==='un'))}</span></span>`)];
  return `<p class="small amrv-sum"><b>라이벌전</b> ${it.join(' · ')}</p>`; }catch(e){ return ''; } }
/* HS director: rival record + season goal */
function hsdRvCard(J){ let L=[]; try{ L=amRvOf(J.n); }catch(e){ return ''; } if(!L.length)return ''; const g=J.rvG&&J.rvG.y===G.year?J.rvG:null;
  const rows=L.map(r=>{ const h=amRvH2H(J.n,r.n), cur=h.sy===G.year?`${h.sw}승 ${h.sl}패${h.st?` ${h.st}무`:''}`:'-', w=amRvGoalWhy(r.n);
    return `<div class="hsj-g"><span>${amLnkS(r.n)} <span class="small muted">${amRvTy(r.t)}</span></span><span class="small">통산 ${amRvRecT(h)} · 올해 ${cur}</span>${g?(g.n===r.n?'<span class="pill acc">목표</span>':'<span></span>'):`<button class="btn small" data-a="hsdRvGoal" data-v="${esc(r.n)}"${w?` disabled title="${esc(w)}"`:''}>목표로</button>`}</div>`; }).join('');
  const st=g?`<p class="small">시즌 목표: <b>라이벌 ${esc(g.n)} 이기기</b>${g.r!=null?` · <b class="${g.r?'good':'bad'}">${g.r?'달성':'실패'}</b>`:' · 9월 1일 판정'}</p>`:`<p class="small muted">시즌 목표로 라이벌 하나를 고르면 9월 1일 올해 맞대결에서 앞섰는지 봅니다. 달성하면 학부모 불만 -${AMRV_G_OK}, 못 하면 +${AMRV_G_NO}.</p>`;
  return `<section class="card"><h2 class="sec">라이벌 ${hiI(amRvHelp())}</h2>${st}<div class="list">${rows}</div></section>`; }
Object.assign(A,{ hsdRvGoal(v){ const e=amRvGoalSet(String(v)); toast(e||`시즌 목표: 라이벌 ${v} 이기기`); save(); render(); } });
