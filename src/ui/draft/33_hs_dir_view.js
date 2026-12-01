/* ===== 고교 야구부 운영 이사 화면 (아마추어 야구 › 운영 이사 / 내 학교, 13c_hs_dir) ===== */
const HSD_STY_D={'엄격형':'규율·기본기. 투수를 길게 끌고 큰 경기에 강합니다.','자율형':'타자 장타력이 오르고 정확도가 조금 줄어듭니다.','데이터형':'타자 선구안이 오릅니다.','육성형':'겨울 성장이 가장 큽니다.'};
function hsDirView(){ const J=hsDir();
  if(!J){ const hist=(G.hsdHist||[]).slice().reverse();
    const past=hist.length?csec('운영 이사 이력',`<div class="list">${hist.map(h=>`<div class="item row between"><span><b>${esc(h.n)}</b> <span class="small muted">${h.y0}~${h.y1}</span></span><span class="small">${esc((h.log||[]).filter(x=>!/부임$/.test(x.t)).map(x=>x.y+' '+x.t).slice(-3).join(' · ')||'-')}</span></div>`).join('')}</div>`):'';
    if(!G.unemp)return csec('고교 야구부 운영 이사',`<p class="small">프로 구단을 떠나 야인이 되면 고교 야구부 운영 이사를 맡을 수 있습니다. ${hiI('감독 선임, 예산(장학금·실내연습장·동계 전지훈련), 신입생 모집을 맡습니다. 경기와 기용은 감독이 합니다. 대회 성적과 제자 프로 지명이 명성을 올리고, 운영 이사를 하면서도 프로 단장 제의를 받을 수 있습니다.')}</p>`)+past;
    const L=hsDirOpenings(), SL=schList(); let why0=''; /* engine can refuse every school (e.g. quit this year): show the reason once above the table */
    const rows=L.map(n=>{ const S=SL[n], r=G.amL&&G.amL.y===G.year?hsDirRec(G.amL,n):null, why=hsDirWhy(n)||''; if(why&&!why0)why0=why;
      return `<tr><td style="text-align:left"><button class="lnk" data-a="amSch" data-v="${esc(n)}">${esc(n)}</button></td><td>${esc(S.area)}</td><td class="num">${S.lv}</td><td>${esc(S.coach?S.coach.name:'-')} <span class="small muted">${esc(S.coach?S.coach.sty:'')}</span></td><td class="num">${r?`${r[0]}-${r[1]}`:'-'}</td><td class="num" title="${esc(`부임한 해는 남은 기간만큼만 받습니다. 한 해 예산 ${money(hsDirBudget(S,false))}`)}">${money(hsDirBudget(S,true))}</td><td><button class="btn small primary" data-a="hsdTake" data-v="${esc(n)}"${why?` disabled title="${esc(why)}"`:''}>부임</button></td></tr>`; }).join(''); /* first year is prorated (hsDirBudget(S,true)); button disabled with the engine's reason */
    return csec(`운영 이사를 구하는 고교 <small class="muted">${dobj(G.day).m}월</small> ${hiI('매달 1일 바뀝니다. 명성이 높을수록 전력이 강한 학교도 연락해 옵니다(지금 명성 '+Math.round(G.rep??40)+'). 연 예산은 명성·학교 전력·지난해 성과로 정해집니다. 부임한 해는 남은 기간만큼만 받습니다(표의 올해 예산).')}`,
      (why0?`<p class="small warn">${esc(why0)}</p>`:'')+(rows?`<div class="tblwrap"><table class="tbl"><thead><tr><th style="text-align:left">학교</th><th>권역</th><th>전력</th><th>감독</th><th>올해</th><th>올해 예산</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">이번 달은 운영 이사를 구하는 학교가 없습니다.</p>'))+past; }
  const S=hsDirSchool(); if(!S)return ''; const n=J.n, L=G.amL&&G.amL.y===G.year?G.amL:null, rec=L?hsDirRec(L,n):null, tours=L?hsDirTours(L,n):[], res=L&&L.res&&L.res[n]?L.res[n].slice().reverse():[], c=S.coach, o=dobj(G.day);
  const tn=k=>((AM_TOURS().find(t=>t.k===k)||{}).n)||'주말리그';
  const head=`<section class="card hsj-h"><div class="row between"><h2 class="sec">${esc(n)} 야구부 <small class="muted">${esc(S.area)} · 전력 ${S.lv} · 운영 이사</small></h2><span class="row gap"><button class="btn small" data-a="amSch" data-v="${esc(n)}">학교 전체</button><button class="btn small" data-a="hsdQuit">사임</button></span></div>
    <div class="hsj-kpi"><div><span>남은 예산</span><b>${money(J.bud)}</b></div><div><span>올해 주말리그</span><b>${rec?`${rec[0]}승 ${rec[1]}패${rec[2]?` ${rec[2]}무`:''}`:'개막 전'}</b></div><div><span>전국대회</span><b>${tours.length?tours.map(t=>`${esc(t.n)} ${t.res}`).join(' · '):'-'}</b></div><div><span>명성</span><b>${Math.round(G.rep??40)}</b></div></div></section>`;
  const cands=hsDirCands(), canHire=J.hired!==G.year;
  const coach=`<section class="card"><h2 class="sec">감독 ${hiI(HS_STY.map(k=>k+': '+HSD_STY_D[k]).join('\n')+'\n감독은 1년에 한 번 바꿀 수 있고, 연봉은 선임할 때와 매년 1월 1일 예산에서 나갑니다.')}</h2>
    ${c?`<div class="hsd-coach"><b>${esc(c.name)}</b> <span class="small muted">${c.age}세 · ${esc(c.car||'')}</span> <span class="pill acc">${esc(c.sty)}</span> <span class="small">명성 ${c.rep}${c.sal?` · 연봉 ${money(c.sal)}`:''}</span></div>`:''}
    <h4 class="hsd-sub">이번 달 후보${canHire?'':' <span class="small muted">· 올해는 이미 바꿈</span>'}</h4><div class="list">${cands.map(x=>`<div class="item hsd-c"><span><b>${esc(x.name)}</b> <span class="small muted">${x.age}세 · ${esc(x.car)}</span></span><span class="pill">${esc(x.sty)}</span><span class="small">명성 ${x.rep}</span><span class="num">${money(x.sal)}</span><button class="btn small" data-a="hsdHire" data-v="${esc(x.id)}"${canHire&&J.bud>=x.sal?'':' disabled'}>선임</button></div>`).join('')||'<p class="small muted">후보 없음</p>'}</div></section>`;
  const fac=S.fac||0, campOk=o.m>=9&&J.camp!==G.year;
  const inv=`<section class="card"><h2 class="sec">투자 ${hiI('장학금: 1월 1일 새 고1이 들어올 때 같은 권역 유망주(잠재력 높은 순 12명)가 우리 학교를 고를 가능성. 비용도 그때 나갑니다.\n실내연습장: 학교에 남는 시설. 겨울마다 모든 선수 성장 +'+HSD_FACG.slice(1).join('/')+'.\n동계 전지훈련: 9월부터 신청, 그해 겨울 성장 +'+HSD_CAMPG+'.\n(참고: 학교 후원 효과는 +0.12)')}</h2>
    <div class="hsd-row"><span>장학금</span><div class="seg" role="group">${HSD_SCH.map((v,i)=>`<button data-a="hsdSch" data-v="${i}" class="${(J.sch||0)===i?'on':''}">${i?money(v):'없음'}</button>`).join('')}</div></div>
    <div class="hsd-row"><span>실내연습장 ${fac}단계</span><button class="btn small" data-a="hsdFac"${fac<HSD_FAC.length-1&&J.bud>=HSD_FAC[fac+1]?'':' disabled'}>${fac<HSD_FAC.length-1?`${fac+1}단계로 · ${money(HSD_FAC[fac+1])}`:'최고 단계'}</button></div>
    <div class="hsd-row"><span>동계 전지훈련</span><button class="btn small" data-a="hsdCamp"${campOk&&J.bud>=HSD_CAMP?'':' disabled'}>${J.camp===G.year?'올겨울 신청함':o.m<9?'9월부터 신청':`신청 · ${money(HSD_CAMP)}`}</button></div></section>`;
  const recent=`<section class="card"><h2 class="sec">최근 경기</h2>${res.length?`<div class="list">${res.slice(0,8).map(([d,op,rs,ra,tag,inn])=>`<div class="hsj-g"><span class="small muted">${dsh(d)} ${esc(tn(tag))}</span><span>${esc(op)}</span><b class="${rs>ra?'good':rs<ra?'bad':''}">${rs>ra?'승':rs<ra?'패':'무'} ${rs}:${ra}${inn&&inn<9?` <i class="small muted">${inn}회</i>`:''}</b></div>`).join('')}</div>`:'<p class="small muted">아직 경기가 없습니다. 주말리그는 3월 둘째 주말에 열립니다.</p>'}<h4 class="hsd-sub">이력</h4><p class="small">${esc((J.log||[]).slice(-6).map(x=>x.y+' '+x.t).join(' · '))}</p></section>`;
  return `<div class="hsj">${head}<div class="hsd-grid">${coach}${inv}${recent}</div></div>`; }
Object.assign(A,{
  hsdTake(v){ const e=hsDirTake(v); toast(e||`${v} 야구부 운영 이사가 되었습니다.`); UI.it=UI.it||{}; UI.it.amhub='dir'; save(); render(); },
  hsdQuit(){ const e=hsDirQuit(); toast(e||'운영 이사에서 물러났습니다.'); save(); render(); },
  hsdHire(v){ const e=hsDirHire(v); toast(e||'감독을 선임했습니다.'); save(); render(); },
  hsdSch(v){ const e=hsDirSch(v); if(e)toast(e); save(); render(); },
  hsdFac(){ const e=hsDirFac(); toast(e||'실내연습장을 넓혔습니다.'); save(); render(); },
  hsdCamp(){ const e=hsDirCamp(); toast(e||'동계 전지훈련을 신청했습니다.'); save(); render(); }
});
Object.assign(GUARD,{
  hsdTake(v){ if(hsDirWhy(v))return null; const S=schList()[v]; return {head:'고교 운영 이사',kind:'경력',noMail:true,subj:`${v} 야구부 운영 이사를 맡을까요?`,ok:'부임',no:'취소',lines:[`전력 ${S.lv} · 감독 ${S.coach?S.coach.name:'-'} · 올해 예산 ${money(hsDirBudget(S,true))} (한 해 ${money(hsDirBudget(S,false))})`,'부임한 해는 남은 기간만큼만 예산을 받습니다.','프로 단장 제의는 계속 받습니다. 프로로 가면 학교를 떠나고, 감독·시설은 학교에 남습니다.']}; },
  hsdQuit(){ const J=hsDir(); if(!J)return null; return {head:'고교 운영 이사',kind:'경력',noMail:true,subj:`${J.n} 운영 이사에서 물러날까요?`,ok:'사임',no:'취소',lines:['남은 예산은 학교에 두고 떠납니다. 다시 맡으려면 운영 이사를 구하는 학교 목록을 기다려야 합니다.']}; }
});
