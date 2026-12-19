/* ===== 12-19 unified ids, stage d: 기록실 → 은퇴 인물·옛 구단 (cafe 1168; data from 22w_roster_past, roster files only) =====
   Read-only. People who retired before the game started and clubs that no longer exist, as the roster file supplied them.
   A person's card follows the record level: season table (full), one career line (summary), a single notice (name only).
   The tab exists only when the roster file had these sheets (27_history). No RNG, nothing is written besides the UI selection. */
const RS_PAST_PAGE=60;
const RS_PAST_LVN=['이름만','요약','시즌 기록'];
function rsPastUi(){ const z=rsPast(G), s=UI.rsPast=UI.rsPast||{k:'p',page:0,sel:null,f:''}; if(s.k==='c'&&!z.clubs.length||s.k==='p'&&!z.people.length)s.k=z.people.length?'p':'c'; return s; }
function rsPastYears(a,b){ return a==null&&b==null?'':a!=null&&b!=null?(a===b?a+'년':a+'~'+b+'년'):a!=null?a+'년~':'~'+b+'년'; }
function rsPastPos(p){ return !p.pos?'':p.isP?'투수':POSK[p.pos]||p.pos; }
/* one line of totals: batting and/or pitching, whatever the file gave */
function rsPastLine(t){ if(!t)return ''; const b=[], n=v=>Number(v).toLocaleString('ko-KR');
  if(t.g!=null)b.push(n(t.g)+'경기'); if(t.h!=null)b.push(n(t.h)+'안타'); if(t.hr!=null)b.push(n(t.hr)+'홈런'); if(t.rbi!=null)b.push(n(t.rbi)+'타점'); if(t.sb!=null)b.push(n(t.sb)+'도루');
  if(t.ab&&t.h!=null)b.push('타율 '+fmt3(t.h/t.ab));
  if(t.pg!=null)b.push(n(t.pg)+'등판'); if(t.w!=null||t.l!=null)b.push((t.w||0)+'승 '+(t.l||0)+'패'); if(t.sv)b.push(t.sv+'세이브'); if(t.hld)b.push(t.hld+'홀드');
  if(t.o!=null)b.push(rsPastIp(t.o)+'이닝'); if(t.so!=null)b.push(n(t.so)+'탈삼진'); if(t.o&&t.er!=null)b.push('ERA '+(t.er*27/t.o).toFixed(2));
  if(t.war!=null)b.push('WAR '+Number(t.war).toFixed(1)); return b.join(' · '); }
function rsPastSeasonTable(p){ const L=p.L||[], bat=L.some(l=>l.pa!=null||l.ab!=null||l.h!=null), pit=L.some(l=>l.pg!=null||l.o!=null||l.w!=null), c=v=>v==null?'':v;
  const head=['연도','구단',...(bat?['경기','타석','타수','안타','홈런','타점','도루','볼넷','타율']:[]),...(pit?['등판','승','패','세','홀','이닝','탈삼진','ERA']:[]),'WAR'];
  const row=l=>[l.y,esc(rsPastLineClub(l)),...(bat?[c(l.g),c(l.pa),c(l.ab),c(l.h),c(l.hr),c(l.rbi),c(l.sb),c(l.bb),l.ab&&l.h!=null?fmt3(l.h/l.ab):'']:[]),...(pit?[c(l.pg),c(l.w),c(l.l),c(l.sv),c(l.hld),rsPastIp(l.o),c(l.so),l.o&&l.er!=null?(l.er*27/l.o).toFixed(2):'']:[]),l.war!=null?Number(l.war).toFixed(1):''];
  return `<div class="ui-scroll" role="region" aria-label="${esc(p.name)} 시즌 기록" tabindex="0"><table class="tbl"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${L.map(l=>`<tr>${row(l).map((v,i)=>`<td${i>1?' class="num"':''}>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
function rsPastPersonCard(p){ const lv=rsPastLv(p), t=rsPastTotals(p), facts=[rsPastPos(p),p.nat,p.birth?p.birth.slice(0,4)+'년생':'',p.school,rsPastYears(p.y0,p.y1)].filter(Boolean).map(esc).join(' · ');
  const body=lv===0?'<p class="small muted">이름만 남은 인물입니다. 로스터 파일에 통산 기록이나 시즌 기록이 없습니다.</p>':
    `<p><b>통산</b> ${esc(rsPastLine(t))||'<span class="muted">기록 없음</span>'}</p>${lv===2?rsPastSeasonTable(p):'<p class="small muted">통산 기록만 있는 인물입니다. 시즌별 기록은 로스터 파일에 없습니다.</p>'}`;
  return `<section class="card rs-past-card" aria-label="${esc(p.name)}"><div class="row between"><h2 class="sec">${esc(p.name)} <span class="pill">${RS_PAST_LVN[lv]}</span></h2><button class="btn small" data-a="rsPastSel" data-v="">목록으로</button></div>
    ${facts?`<p class="small">${facts}</p>`:''}${p.clubs?`<p class="small"><b>소속</b> ${esc(p.clubs)}</p>`:''}${p.aw?`<p class="small"><b>수상</b> ${esc(p.aw)}</p>`:''}${p.bio?`<p class="small">${esc(p.bio)}</p>`:''}${body}</section>`; }
function rsPastClubCard(c){ const succ=c.succ!=null&&G.teams[c.succ]?`<button class="lnk" data-a="teamInspect" data-v="${c.succ}">${esc(tfull(G.teams[c.succ]))}</button>`:'', S=c.S||[], v=x=>x==null?'':x;
  const facts=[c.city,rsPastYears(c.y0,c.y1),c.parent?'모기업 '+c.parent:'',c.stad].filter(Boolean).map(esc).join(' · ');
  const who=rsPast(G).people.filter(p=>(p.L||[]).some(l=>l.cno===c.no)).slice(0,24);
  return `<section class="card rs-past-card" aria-label="${esc(c.name)}"><div class="row between"><h2 class="sec">${esc(c.name)} <span class="pill">옛 구단</span></h2><button class="btn small" data-a="rsPastSel" data-v="">목록으로</button></div>
    ${facts?`<p class="small">${facts}</p>`:''}${succ?`<p class="small"><b>후신 구단</b> ${succ}</p>`:''}${c.bio?`<p class="small">${esc(c.bio)}</p>`:''}
    <p class="small muted">열람 전용입니다. 일정·선수단·재정은 없습니다.</p>
    ${S.length?`<div class="ui-scroll" role="region" aria-label="${esc(c.name)} 시즌 성적" tabindex="0"><table class="tbl"><thead><tr><th>연도</th><th>순위</th><th>승</th><th>패</th><th>무</th><th>승률</th><th>결과</th></tr></thead><tbody>${S.map(s=>`<tr><td>${s.y}</td><td class="num">${v(s.rk)}</td><td class="num">${v(s.w)}</td><td class="num">${v(s.l)}</td><td class="num">${v(s.t)}</td><td class="num">${s.w!=null&&s.l!=null&&s.w+s.l?fmt3(s.w/(s.w+s.l)):''}</td><td>${esc(s.res||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">시즌 성적이 없습니다.</p>'}
    ${who.length?`<p class="small"><b>이 구단에서 뛴 인물</b> ${who.map(p=>`<button class="lnk" data-a="rsPastSel" data-v="p:${esc(p.no)}">${esc(p.name)}</button>`).join(' · ')}</p>`:''}</section>`; }
function rsPastRoom(){ const z=rsPast(G); if(!z||!rsPastHas(G))return csec('은퇴 인물·옛 구단','<p class="small muted">로스터 파일에 은퇴인물·옛구단 시트가 없습니다.</p>');
  const s=rsPastUi(), sel=s.sel&&(s.sel.startsWith('p:')?rsPastPerson(s.sel.slice(2)):rsPastClub(s.sel.slice(2)));
  if(sel)return `<div class="rs-past ws-own">${s.sel.startsWith('p:')?rsPastPersonCard(sel):rsPastClubCard(sel)}</div>`;
  const seg=`<div class="seg" role="group" aria-label="보기">${[['p',`인물 ${z.people.length.toLocaleString('ko-KR')}`],['c',`옛 구단 ${z.clubs.length}`]].filter(([k])=>k==='p'?z.people.length:z.clubs.length).map(([k,l])=>`<button type="button" class="${s.k===k?'on':''}" data-a="rsPastK" data-v="${k}" aria-pressed="${s.k===k}">${l}</button>`).join('')}</div>`;
  let body;
  if(s.k==='c')body=`<div class="ui-scroll" role="region" aria-label="옛 구단 목록" tabindex="0"><table class="tbl"><thead><tr><th>구단</th><th>도시</th><th>기간</th><th>모기업</th><th>후신 구단</th></tr></thead><tbody>${z.clubs.map(c=>`<tr><td><button class="lnk" data-a="rsPastSel" data-v="c:${esc(c.no)}">${esc(c.name)}</button></td><td>${esc(c.city||'')}</td><td>${rsPastYears(c.y0,c.y1)}</td><td>${esc(c.parent||'')}</td><td>${c.succ!=null&&G.teams[c.succ]?esc(tshort(c.succ)):''}</td></tr>`).join('')}</tbody></table></div>`;
  else { const F=[['','전체'],['b','타자'],['p','투수'],['2','시즌 기록'],['1','요약'],['0','이름만']], L=z.people.filter(p=>!s.f||(s.f==='b'?p.pos&&!p.isP:s.f==='p'?!!p.isP:rsPastLv(p)===+s.f)), pages=Math.max(1,Math.ceil(L.length/RS_PAST_PAGE)), page=clamp(s.page||0,0,pages-1);
    body=`<div class="seg" role="group" aria-label="인물 구분">${F.map(([k,l])=>`<button type="button" class="${s.f===k?'on':''}" data-a="rsPastF" data-v="${k}" aria-pressed="${s.f===k}">${l}</button>`).join('')}</div>
      <div class="ui-scroll" role="region" aria-label="은퇴 인물 목록" tabindex="0"><table class="tbl"><thead><tr><th>이름</th><th>포지션</th><th>활동</th><th>통산</th><th>기록</th></tr></thead><tbody>${L.slice(page*RS_PAST_PAGE,(page+1)*RS_PAST_PAGE).map(p=>`<tr><td><button class="lnk" data-a="rsPastSel" data-v="p:${esc(p.no)}">${esc(p.name)}</button></td><td>${esc(rsPastPos(p))}</td><td>${rsPastYears(p.y0,p.y1)}</td><td>${esc(rsPastLine(rsPastTotals(p)))}</td><td>${RS_PAST_LVN[rsPastLv(p)]}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">조건에 맞는 인물이 없습니다.</td></tr>'}</tbody></table></div>
      ${pages>1?`<div class="row"><button class="btn small" data-a="rsPastPage" data-v="${page-1}" ${page?'':'disabled'}>이전</button><span class="small">${page+1} / ${pages} · ${L.length.toLocaleString('ko-KR')}명</span><button class="btn small" data-a="rsPastPage" data-v="${page+1}" ${page+1<pages?'':'disabled'}>다음</button></div>`:''}`; }
  return `<div class="rs-past ws-own"><section class="card"><div class="row between"><h2 class="sec">은퇴 인물·옛 구단</h2>${seg}</div><p class="small muted">로스터 파일에 담긴 게임 시작 전 기록입니다. 열람 전용입니다.</p>${body}</section></div>`; }
Object.assign(A,{
  rsPastK(v){ const s=rsPastUi(); s.k=v==='c'?'c':'p'; s.page=0; s.sel=null; render(); },
  rsPastF(v){ const s=rsPastUi(); s.f=String(v||''); s.page=0; render(); },
  rsPastPage(v){ const s=rsPastUi(); s.page=Math.max(0,+v||0); render(); },
  rsPastSel(v){ const s=rsPastUi(); s.sel=v?String(v):null; if(s.sel)s.k=s.sel[0]==='c'?'c':'p'; if(UI.it)UI.it.histv='past'; render(); }
});
