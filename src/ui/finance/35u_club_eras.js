/* ===== 12-19 unified ids, stage c3: screens read the common readers (cafe 1168, docs/claude/UNIFIED-ID-PLAN.md section 7) =====
   clubErasBlock(tid): the club's periods (87u_club_eras clubEras) at the top of the chronicle tab: years, that period's name, parent company,
     league side and home stadium, and what started it. Shown only for a club that changed at least once; rows reuse the chronicle row.
   uidTag(kind,x,hint): ' · P123' / ' · C3' for editor windows only (plan question 3: numbers are for people who make roster files). */
const CLUB_ERA_EV={found:'창단',rename:'이름 변경',move:'연고 이전',sale:'매각',succ:'승계 창단',league:'양대 리그',stad:'구장 이름',merge:'합병',fold:'해체'};
function clubEraYears(p,i,L){ const a=p.y0, b=p.y1; if(a==null)return b!=null?`~${b}년`:'처음부터'; return b==null?`${a}년~`:a===b?`${a}년`:`${a}~${b}년`; }
function clubErasBlock(tid){ const L=typeof clubEras==='function'?clubEras(tid):[]; if(L.length<2)return '';
  const row=(p,i)=>{ const facts=[p.parent?'모기업 '+p.parent:'',p.lgName||'',p.stad||''].filter(Boolean).join(' · ');
    return `<article class="club-archive-event" data-record-kind="era"><div><time>${clubEraYears(p,i,L)}</time>${p.evs.map(e=>`<span class="pill">${esc(CLUB_ERA_EV[e]||e)}</span>`).join('')}</div><p><b>${esc(p.name)}</b>${facts?' · '+esc(facts):''}${p.why&&p.ev!=='stad'&&p.ev!=='league'?`<br><span class="small muted">${esc(p.why)}</span>`:''}</p></article>`; };
  return `<h3 class="club-lore-played">구단 시기 ${L.length}개</h3>${L.slice().reverse().map(row).join('')}<h3 class="club-lore-played">기록</h3>`; }
function uidTag(kind,x,hint){ const u=typeof uidOf==='function'?uidOf(kind,x,hint):null; return u?' · '+u:''; }
