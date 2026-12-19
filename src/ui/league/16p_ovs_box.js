/* 12-19 overseas box scores and in-game injuries (engine 35zq): the shared sheet with the same box tables as a
   domestic game (26_results batBox/pitBox shape), a club's stored games, and who is out hurt. */
function ovzqTeamNm(lg,c){ return esc(ovlNm(lg,c)); }
function ovzqBatTbl(rows){
  if(!rows.length)return '<p class="small muted">기록이 없습니다.</p>';
  const t=[3,4,5,6,7,8,9,10,11,12].map(i=>rows.reduce((n,r)=>n+(r[i]||0),0));
  return `<div class="tw"><table class="box"><thead><tr><th class="stk">타자</th><th>타수</th><th>득점</th><th class="key">안타</th><th>홈런</th><th class="key">타점</th><th>볼넷</th><th>삼진</th><th class="opt">2루타</th><th class="opt">3루타</th><th class="opt">도루</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r[5]>=3||r[6]?'hot':r[3]>=3&&!r[5]?'cold':''}"><td class="stk"><button class="lnk" data-a="ovlPlayer" data-v="${esc(String(r[0]))}">${esc(r[1])}</button> <span class="muted">${esc(r[2]||'')}</span></td><td>${r[3]}</td><td>${r[4]}</td><td class="key">${r[5]}</td><td class="${r[6]?'bhl':''}">${r[6]}</td><td class="key${r[7]?' bhl':''}">${r[7]}</td><td>${r[8]}</td><td>${r[9]}</td><td class="opt">${r[10]||0}</td><td class="opt">${r[11]||0}</td><td class="opt">${r[12]||0}</td></tr>`).join('')}
    <tr class="tot"><td class="stk">합계</td>${t.slice(0,7).map((v,i)=>`<td class="${i===2||i===4?'key':''}">${v}</td>`).join('')}${t.slice(7).map(v=>`<td class="opt">${v}</td>`).join('')}</tr></tbody></table></div>`;
}
function ovzqPitTbl(rows){
  if(!rows.length)return '<p class="small muted">기록이 없습니다.</p>';
  return `<div class="tw"><table class="box"><thead><tr><th class="stk">투수</th><th></th><th class="key">이닝</th><th>피안타</th><th>실점</th><th class="key">자책</th><th>볼넷</th><th>삼진</th><th class="opt">피홈런</th><th class="opt">상대 타자</th></tr></thead><tbody>
    ${rows.map(q=>`<tr><td class="stk"><button class="lnk" data-a="ovlPlayer" data-v="${esc(String(q[0]))}">${esc(q[1])}</button></td><td>${q[9]?`<span class="pill ${q[9]==='승'?'good':q[9]==='패'?'bad':'acc'}">${q[9]}</span>`:''}</td><td class="key">${ipStr(q[2])}</td><td>${q[3]}</td><td>${q[4]}</td><td class="key">${q[5]}</td><td>${q[6]}</td><td>${q[7]}</td><td class="opt">${q[8]||0}</td><td class="opt">${q[10]||0}</td></tr>`).join('')}</tbody></table></div>`;
}
function ovzqBoxSheet(){
  const o=UI.ovBox||{},b=ovzqBox(o.lg,o.d,o.h,o.a);
  if(!b){ UI.ovBox=null; return ''; }
  const lg=o.lg,hl=[];
  for(const s of ['a','h']){
    const star=[...b.b[s]].sort((x,y)=>(y[5]*2+y[6]*3+y[7]*1.5)-(x[5]*2+x[6]*3+x[7]*1.5))[0];
    if(star&&star[5])hl.push(`${ovzqTeamNm(lg,b[s])} ${esc(star[1])} ${star[3]}타수 ${star[5]}안타${star[6]?` ${star[6]}홈런`:''}${star[7]?` ${star[7]}타점`:''}`);
  }
  for(const s of ['a','h']){ const sp=b.p[s][0]; if(sp)hl.push(`${ovzqTeamNm(lg,b[s])} 선발 ${esc(sp[1])} ${ipStr(sp[2])}이닝 ${sp[5]}자책 ${sp[7]}탈삼진${sp[9]?` (${sp[9]})`:''}`); }
  const ij=b.ij.map(r=>`${ovzqTeamNm(lg,b[r[0]])} ${esc(r[2])}(${esc(r[3])} · ${ovzqSpanWord(r[4])} 결장)`);
  const side=s=>`<div class="eyebrow">${ovzqTeamNm(lg,b[s])} 타자</div>${ovzqBatTbl(b.b[s])}<div class="eyebrow">${ovzqTeamNm(lg,b[s])} 투수</div>${ovzqPitTbl(b.p[s])}`;
  return `<div class="scrim" data-a="closeSheet"><div class="sheet gut ovzq-sheet" data-stop="1" role="dialog" aria-label="경기 기록">
    <div class="sheet-head"><div><div class="eyebrow">${dstr(b.d)} · ${esc(OVL_LBL[lg]||lg)}${b.inn>9?` · 연장 ${b.inn}회`:''}${b.rh===b.ra?' · 무승부':''}</div><h2 class="sec">${ovzqTeamNm(lg,b.a)} ${b.ra} : ${b.rh} ${ovzqTeamNm(lg,b.h)}</h2></div><button class="x" data-a="closeSheet" aria-label="닫기">×</button></div>
    ${hl.length?`<div class="hl">${hl.map(x=>`<span>${x}</span>`).join('')}</div>`:''}
    <p class="small ${ij.length?'bad':'muted'}">부상: ${ij.length?ij.join(', '):'없음'}</p>
    ${side('a')}${side('h')}
    <p class="small muted">원정 : 홈 순서입니다. 경기 중 부상은 구단 의료진이 좋을수록 덜 생기고 빨리 낫습니다.</p>
  </div></div>`;
}
/* a club's stored games (its own desk keeps the last 25) and who is out hurt from a game */
function ovzqBoxList(lg,c){
  const B=ovzqClubBoxes(lg,c),H=ovzqHurtList(lg,c);
  const rows=B.map(b=>{ const home=b.h===c,me=home?b.rh:b.ra,op=home?b.ra:b.rh;
    return `<tr><td>${dmd(b.d)}</td><td>${home?'홈':'원정'}</td><td>${ovzqTeamNm(lg,home?b.a:b.h)}</td><td class="${me>op?'good':me<op?'bad':'muted'}"><button class="lnk" data-a="ovzqBoxOpen" data-v="${lg}:${b.d}:${b.h}:${b.a}"><b>${me>op?'승':me<op?'패':'무'}</b> ${me}-${op}</button></td><td class="small">${b.ij.filter(r=>b[r[0]]===c).map(r=>esc(r[2])).join(', ')||'—'}</td></tr>`; }).join('');
  const hurt=H.length?`<div class="tw"><table class="tbl"><thead><tr><th>선수</th><th>부위</th><th>복귀까지</th></tr></thead><tbody>${H.map(r=>`<tr><td><button class="lnk" data-a="ovlPlayer" data-v="${esc(String(r.id))}">${esc(r.n)}</button></td><td>${esc(r.w)}</td><td>${r.left}일</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">경기 중 다쳐 빠진 선수가 없습니다.</p>';
  return `<section class="card ovzq-list"><h3>박스스코어 ${hiI(`결과를 누르면 그 경기 박스스코어를 봅니다. 내가 맡은 구단은 최근 ${OVZQ.mine}경기, 다른 경기는 최근 ${OVZQ.days}경기일만 보관합니다. 경기 중 부상은 의료진이 좋을수록 덜 생기고 빨리 낫습니다.`)}</h3>
    ${rows?`<div class="tw"><table class="tbl"><thead><tr><th>날짜</th><th>장소</th><th>상대</th><th>결과</th><th>부상</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">보관된 경기가 없습니다.</p>'}
    <h4 class="sec">경기 중 부상</h4>${hurt}</section>`;
}
Object.assign(A,{
  ovzqBoxOpen(v){ const [lg,d,h,a]=String(v).split(':'); if(!ovzqBox(lg,+d,+h,+a))return toast('보관 기간이 지난 경기입니다.'); UI.ovBox={lg,d:+d,h:+h,a:+a}; render(); }
});
