/* ===== HS program director screen (아마추어 야구 › 운영 이사 / 내 학교; engine 13c_hs_dir, 13e_hs_recruit, 91b_school_rules) ===== */
function hsMode(){ return !!(typeof G!=="undefined"&&G&&G.unemp&&typeof hsDir==="function"&&hsDir()); } /* cafe 12-06h3: the user runs a high-school program (month advance, 우리 학교 shortcut) */
const HSD_STY_D={'엄격형':'규율·기본기. 투수를 길게 끌고 큰 경기에 강합니다.','자율형':'타자 장타력이 오르고 정확도가 조금 줄어듭니다.','데이터형':'타자 선구안이 오릅니다.','육성형':'겨울 성장이 가장 큽니다.'};
const hsdM=v=>money(Math.round(v||0));
function hsdOpenView(){ const hist=(G.hsdHist||[]).slice().reverse();
  const past=hist.length?csec('운영 이사 이력',`<div class="list">${hist.map(h=>`<div class="item row between"><span><b>${esc(h.n)}</b> <span class="small muted">${h.y0}~${h.y1}</span></span><span class="small">${esc((h.log||[]).filter(x=>!/부임$/.test(x.t)).map(x=>x.y+' '+x.t).slice(-3).join(' · ')||'-')}</span></div>`).join('')}</div>`):'';
  if(!G.unemp)return csec('고교 야구부 운영 이사',`<p class="small">프로 구단을 떠나 야인이 되면 고교 야구부 운영 이사를 맡을 수 있습니다. ${hiI('학부모 회비로 꾸리는 학교 계좌, 감독·코치 계약, 시설 사업(교육청·지자체 지원, 동문 모금), 동계 전지훈련, 중학생 영입을 맡습니다. 경기와 기용은 감독이 합니다. 대회 성적과 제자 프로 지명이 명성을 올리고, 운영 이사를 하면서도 프로 단장 제의를 받을 수 있습니다.')}</p>`)+past;
  const SL=schList(), fresh=hsdVacancies();
  const L=hsDirOpenings().filter(n=>!fresh.some(s=>s.n===n)); let why0='';
  const founding=csec('신생 야구부 운영 이사',`<p class="small">창단·재창단 후 첫 3시즌은 학교 명성과 관계없이 바로 부임할 수 있습니다. 이전 구단과 친분을 쌓은 단장에게 선수를 추천할 수 있습니다.</p>`+
    (fresh.length?fresh.map(s=>{
      const why=hsDirWhy(s.n), home=amHomeClub(s);
      return `<div class="row between wrap"><span><b>${esc(s.n)}</b> · ${hsdFounding(s)}<br><small>${esc(s.area)} · 전력 ${s.lv} · 계좌 ${hsdM(hsdSeed(s))} · ${home?esc(tshort(home.id)):'연고 구단 없음'}</small></span>
        <button class="btn small primary" data-a="hsdTake" data-v="${esc(s.n)}"${why?' disabled':''}>부임</button>${why?`<small>${esc(why)}</small>`:''}</div>`;
    }).join(''):'<p class="small muted">현재 부임 가능한 신생 야구부가 없습니다.</p>'));
  const rows=L.map(n=>{ const S=SL[n], r=G.amL&&G.amL.y===G.year?hsDirRec(G.amL,n):null, why=hsDirWhy(n)||''; if(why&&!why0)why0=why;
    return `<tr><td style="text-align:left"><button class="lnk" data-a="amSch" data-v="${esc(n)}">${esc(n)}</button></td><td>${esc(S.area)}</td><td class="num">${S.lv}</td><td>${esc(S.coach?S.coach.name:'-')}</td><td class="num">${r?`${r[0]}-${r[1]}`:'-'}</td><td class="num">${hsdM(hsdSeed(S))}</td><td class="num">${schFeeOf(S)}만</td><td><button class="btn small primary" data-a="hsdTake" data-v="${esc(n)}"${why?` disabled title="${esc(why)}"`:''}>부임</button></td></tr>`; }).join('');
  return founding+csec(`운영 이사를 구하는 고교 <small class="muted">${dobj(G.day).m}월</small> ${hiI('매달 1일 바뀝니다. 명성이 높을수록 전력이 강한 학교도 연락해 옵니다(지금 명성 '+gmFame(400)+'). 계좌: 지금 학교 야구부 계좌 잔액. 회비: 학부모 월 회비(1인).')}`,
    (why0?`<p class="small warn">${esc(why0)}</p>`:'')+(rows?`<div class="tblwrap"><table class="tbl hsd-open"><thead><tr><th style="text-align:left">학교</th><th>권역</th><th>전력</th><th>감독</th><th>올해</th><th>계좌</th><th>회비</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">이번 달은 운영 이사를 구하는 학교가 없습니다.</p>'))+hsdAllView()+hsNoProCard()+past; }
/* cafe 12-06h: every high school with filters; apply directly (odds shown first, refusal = HSD_COOL-day cooldown for that school) */
const HSD_F0={a:'all',lv:'all',fc:'all',bd:'all'};
function hsdAllView(){ const f=Object.assign({},HSD_F0,UI.hsdF||{}), SL=schList(), base=hsDirBase();
  const areas=[...new Set(Object.values(SL).map(S=>S.area))].sort((a,b)=>String(a).localeCompare(String(b),'ko'));
  const sel=(k,opts,l)=>`<select class="am-fsel" data-a="hsdF" aria-label="${l}">${opts.map(([v,t])=>`<option value="${k}:${v}"${f[k]===v?' selected':''}>${t}</option>`).join('')}</select>`;
  const lvOk=S=>f.lv==='all'||(f.lv==='top'?S.lv>=65:f.lv==='mid'?S.lv>=50&&S.lv<65:S.lv<50), fcN=S=>schFacTxt(S).length, fcOk=S=>f.fc==='all'||(f.fc==='0'?fcN(S)===0:f.fc==='1'?fcN(S)>=1&&fcN(S)<=2:fcN(S)>=3), bd=S=>hsdSeed(S), bdOk=S=>f.bd==='all'||(f.bd==='hi'?bd(S)>=70:f.bd==='mid'?bd(S)>=50&&bd(S)<70:bd(S)<50);
  const L=Object.values(SL).filter(S=>(f.a==='all'||S.area===f.a)&&lvOk(S)&&fcOk(S)&&bdOk(S)).map(S=>({S,p:hsDirOdds(S.n)})).sort((a,b)=>b.p-a.p||b.S.lv-a.S.lv||a.S.n.localeCompare(b.S.n,'ko'));
  const open=new Set([...hsDirOpenings(),...hsdVacancies().map(s=>s.n)]);
  const rows=L.map(({S,p})=>{ const n=S.n, w=hsDirAppWhy(n), c=hsDirCool(n), pc=Math.round(p*100);
    return `<tr><td style="text-align:left"><button class="lnk" data-a="amSch" data-v="${esc(n)}">${esc(n)}</button></td><td>${esc(S.area)}</td><td class="num">${S.lv}</td><td class="num" title="${esc(schFacTxt(S).join(', ')||'시설 없음')}">${fcN(S)}</td><td class="num">${hsdM(bd(S))}</td><td class="num ${pc>=60?'good':pc<25?'bad':''}">${open.has(n)?'구인 중':pc+'%'}</td><td>${c?`<span class="small muted">${c}일 뒤</span>`:`<button class="btn small${open.has(n)?' primary':''}" data-a="${open.has(n)?'hsdTake':'hsdApp'}" data-v="${esc(n)}"${w?` disabled title="${esc(w)}"`:''}>${open.has(n)?'부임':'지원'}</button>`}</td></tr>`; }).join('');
  const fl=`<div class="row gap wrap hsd-f">${sel('a',[['all','모든 권역'],...areas.map(a=>[a,a])],'권역')}${sel('lv',[['all','모든 전력'],['top','전력 65+'],['mid','전력 50~64'],['low','전력 50 미만']],'전력')}${sel('fc',[['all','모든 시설'],['0','시설 없음'],['1','시설 1~2'],['3','시설 3+']],'시설')}${sel('bd',[['all','모든 계좌'],['hi','계좌 7천만+'],['mid','계좌 5~7천만'],['lo','계좌 5천만 미만']],'계좌')}</div>`;
  return csec(`모든 고교에 지원 <small class="muted">${L.length}개교</small> ${hiI(`구인 중이 아닌 학교에도 직접 지원할 수 있습니다. 합격 가능성은 내 명성(지금 ${gmFame(400)})과 학교 전력·명성으로 정해지며, 명문일수록 낮습니다. 거절되면 그 학교에는 ${HSD_COOL}일 동안 다시 지원할 수 없습니다. 구인 중인 학교는 바로 부임합니다. 시설: 갖춘 시설 수.`)}`,
    (base?`<p class="small warn">${esc(base)}</p>`:'')+fl+(rows?`<div class="tblwrap"><table class="tbl hsd-all"><thead><tr><th style="text-align:left">학교</th><th>권역</th><th>전력</th><th>시설</th><th>계좌</th><th>가능성</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">조건에 맞는 학교가 없습니다.</p>')); }
/* director setting: no pro GM offers while on (13c hsNoPro) */
function hsNoProLine(){ const on=!!G.hsNoPro; return `<label class="chk small hsd-nopro"><input type="checkbox" data-a="hsNoPro"${on?' checked':''}> 프로 구단 단장 제의 받지 않기 ${hiI('켜 두면 야인인 동안 프로 구단의 단장직 제의(창단 구단 포함)가 오지 않습니다. 구단들은 다른 단장을 뽑습니다. 이미 받은 제의는 그대로 답할 수 있습니다.')}</label>`; }
function hsNoProCard(){ return G.unemp?csec('설정',hsNoProLine()):''; }
/* ---------- finance tab ---------- */
function hsdFinView(J,S){ const m=dobj(G.day).m, lg=J.lg&&J.lg.y===G.year?J.lg:{m:{}}, cur=lg.m[m]||{i:{},o:{}}, yr=hsdLgSum(lg), P=J.lgP&&J.lgP.y===G.year-1?J.lgP:null;
  const sq=hsSquadN(S.n), sqB=hsdSquad(S.n), aluN=hsdAlumN(S), feeY=Math.round(J.fee*(sqB-hsdWaived()*.5)*12)/100; /* audit 12-13: shown count = hsSquadN; fee billing keeps hsdSquad */
  const seg=(act,vals,cur,lab)=>`<div class="seg hsd-seg" role="group">${vals.map(v=>`<button data-a="${act}" data-v="${v}" class="${cur===v?'on':''}">${lab(v)}</button>`).join('')}</div>`;
  const pol=`<section class="card"><div class="row between">${amLocalLink(S.n)}${hsoLink('aid','학부모·후원')}</div><h2 class="sec">회비·코치 ${hiI(`학부모 회비: 부원 1인 월 회비. 높을수록 수입이 늘지만 학부모 불만이 오르고 중학생이 덜 옵니다(낮은 학교로 몰림).\n코치: 1년 계약, 1인 연 ${hsdM(J.astSal)}. 1명마다 겨울 성장 +${HSD_AST_G}.\n교육청 지원 연 ${hsdM(HSD_EDU)}(코치 1명 인건비 일부). 동문회 정기 후원: 회원 1인 월 1만 원.\n식비·대회·숙소: 부원 1인 월 ${HSD_OPS*100}만 원(버스가 있으면 15% 적게).`)}</h2>
    <div class="hsd-row"><span>회비 <b>월 ${J.fee}만</b> <span class="small muted">· 부원 ${sq}명${sqB!==sq?`(회비 ${sqB}명분)`:''} · 연 ${hsdM(feeY)}</span></span>${seg('hsdFee',HSD_FEES,J.fee,v=>v)}</div>
    <div class="hsd-row"><span>코치 <b>${J.ast}명</b> <span class="small muted">· 1인 ${hsdM(J.astSal)}</span></span>${seg('hsdAst',[0,1,2,3],J.ast,v=>v)}</div>${hsoCountPrompt(S)}
    <div class="hsd-row">${hsoLink('coach','코치·연수')}${hsoLink('man','학생 매니저 '+hsoManagers(S).length+'명')}${hsoLink('games','연습리그')}</div>
    <div class="hsd-row"><span>동문회 ${aluN}명 <span class="small muted">· 연 ${hsdM(hsdAlumY(S))}</span></span><span class="small">장비 지원 잔액 ${hsdM(S.eqc||0)}${schLsBan(S)?` · <span class="bad">리그 지원 중단 ~${S.lsb.until-1}</span>`:''}</span></div></section>`;
  const wc=J.wc&&J.wc.y===G.year?J.wc:null, open=m>=9&&!wc;
  const camp=`<section class="card"><h2 class="sec">동계 전지훈련 ${hiI('9~12월에 정하면 1월 1일 겨울 성장에 더합니다. 비용은 부원 수만큼.\n학교 부담: 계좌에서. 학부모 분담: 계좌는 그대로지만 학부모 불만이 오릅니다.\n'+Object.values(HSD_CAMPS).map(c=>`${c.t}: 1인 ${c.c*100}만 원, 성장 +${c.g}, 분담 불만 +${c.dis}`).join('\n'))}</h2>
    ${wc?`<p class="small">올겨울 <b>${HSD_CAMPS[wc.k].t}</b> · ${wc.pay==='bud'?'학교 부담':'학부모 분담'}</p>`:m<9?'<p class="small muted">9월부터 정합니다.</p>':''}
    <div class="hsd-camps">${Object.entries(HSD_CAMPS).map(([k,c])=>{ const cost=hsdCampCost(k); return `<div class="hsd-camp"><b>${c.n}</b><span class="small muted">${hsdM(cost)} · +${c.g}</span><span class="row gap"><button class="btn small" data-a="hsdCampB" data-v="${k}"${open&&J.bud>=cost?'':' disabled'}>학교 부담</button><button class="btn small" data-a="hsdCampL" data-v="${k}"${open?'':' disabled'}>분담</button></span></div>`; }).join('')}</div></section>`;
  const K=[...new Set([...Object.keys(HSD_LG_IN)])], KO=Object.keys(HSD_LG_OUT); const v=(T,k)=>T&&T[k]?hsdM(T[k]):'-';
  const row=(lab,a,b,c,cls)=>`<tr${cls?` class="${cls}"`:''}><td>${lab}</td><td class="num">${a}</td><td class="num">${b}</td><td class="num">${c}</td></tr>`;
  const used=(d,k)=>[cur[d],yr[d],P&&P[d]].some(T=>T&&T[k]);
  const sumT=T=>T?Object.values(T).reduce((a,b)=>a+b,0):0;
  const book=`<section class="card hsd-book"><h2 class="sec">장부 <small class="muted">잔액 <b class="${J.bud<0?'bad':''}">${hsdM(J.bud)}</b></small> ${hiI('매달 1일에 회비·지원금이 들어오고 연봉·운영비가 나갑니다. 일회성 수입·지출(기부, 전지훈련, 시설 분담금)은 그날 적습니다. 적자가 이어지면 학교운영위원회 경고, 코치·감독 이탈.')}</h2>
    <div class="tblwrap"><table class="tbl hsd-lg"><thead><tr><th style="text-align:left"></th><th>${m}월</th><th>올해</th><th>${G.year-1}</th></tr></thead><tbody>
    ${row('<b>수입</b>',hsdM(sumT(cur.i)),hsdM(sumT(yr.i)),P?hsdM(sumT(P.i)):'-','hsd-tot')}${K.filter(k=>used('i',k)).map(k=>row(HSD_LG_IN[k],v(cur.i,k),v(yr.i,k),v(P&&P.i,k))).join('')}
    ${row('<b>지출</b>',hsdM(sumT(cur.o)),hsdM(sumT(yr.o)),P?hsdM(sumT(P.o)):'-','hsd-tot')}${KO.filter(k=>used('o',k)).map(k=>row(HSD_LG_OUT[k],v(cur.o,k),v(yr.o,k),v(P&&P.o,k))).join('')}
    </tbody></table></div></section>`;
  const offs=(J.offs||[]).length?`<section class="card"><h2 class="sec">후원 제안</h2>${J.offs.map(o=>`<div class="hsd-row"><span class="small">${o.t==='corp'?`기업 훈련 지원금 ${hsdM(o.amt)} <span class="muted">(행사 참가, 불만 +3)</span>`:o.t==='city'?`지자체 육성 지원 월 ${hsdM(o.mo)} · 1년`:'기업 선수단 버스 기증'}</span><span class="row gap"><button class="btn small primary" data-a="hsdOff" data-v="${o.id}:1">수락</button><button class="btn small" data-a="hsdOff" data-v="${o.id}:0">거절</button></span></div>`).join('')}</section>`:'';
  return `<div class="hsd-grid2"><div class="hsd-col">${pol}${camp}${offs}</div><div class="hsd-col">${hsoOutlook(S)}${book}</div></div>`; }
/* ---------- staff tab ---------- */
function hsdStaffView(J,S){ const c=S.coach, cands=hsDirCands(), canHire=J.hired!==G.year, rn=J.rn&&J.rn.y===G.year&&J.rn.st===0?J.rn:null;
  return `<div class="hsd-grid2"><section class="card"><h2 class="sec">감독 ${hiI(HS_STY.map(k=>k+': '+HSD_STY_D[k]).join('\n')+'\n1년 계약. 12월에 재계약을 정합니다(우승·지명이 많을수록 요구액이 오릅니다). 연봉은 매달 계좌에서 나갑니다. 감독은 1년에 한 번 바꿀 수 있습니다.')}</h2>
    ${c?`<div class="hsd-coach"><b>${esc(c.name)}</b>${c.tmp?' <span class="pill">대행</span>':''} <span class="small muted">${c.age}세 · ${esc(c.car||'')}</span> <span class="pill acc">${esc(c.sty)}</span> <span class="small">명성 ${c.rep} · 연봉 ${hsdM(c.sal||0)} · ${c.cy||G.year}년 계약</span></div>`:''}
    ${rn?`<div class="hsd-row"><span class="small">재계약 요구 <b>${hsdM(rn.dem)}</b></span><span class="row gap"><button class="btn small primary" data-a="hsdRenew" data-v="1">재계약</button><button class="btn small" data-a="hsdRenew" data-v="0">결별</button></span></div>`:J.rn&&J.rn.y===G.year&&J.rn.st===1?`<p class="small">재계약 합의 · 1월 1일 ${hsdM(J.rn.dem)}</p>`:''}
    <h4 class="hsd-sub">이번 달 후보${canHire?'':' <span class="small muted">· 올해는 이미 바꿈</span>'}</h4><div class="list">${cands.map(x=>`<div class="item hsd-c"><span><b>${esc(x.name)}</b> <span class="small muted">${x.age}세 · ${esc(x.car)}</span></span><span class="pill">${esc(x.sty)}</span><span class="small">명성 ${x.rep}</span><span class="num">${hsdM(x.sal)}</span><button class="btn small" data-a="hsdHire" data-v="${esc(x.id)}"${canHire&&J.bud>=Math.round(x.sal/4)?'':' disabled'}>선임</button></div>`).join('')||'<p class="small muted">후보 없음</p>'}</div></section>
    <div class="hsd-col">${csec('전담 코치',hsoMini(S),hsoLink('coach','선임·국내 연수'))}${hspView(J,S)}<section class="card"><h2 class="sec">이력</h2><p class="small">${esc((J.log||[]).slice(-10).reverse().map(x=>x.y+' '+x.t).join(' · '))}</p></section></div></div>`; }
/* ---------- stage 2: operating policy agreed with the coach (13j_hs_policy) ---------- */
const HSP_D={ace:'선발 투수가 기준에 도달하면 타석이 끝난 뒤 교체합니다. 진행 중인 타석에서는 90구 또는 105구를 넘길 수 있습니다. 시즌 중 90구 방침으로 250구 이상 던진 투수는 겨울에 부상 경향이 조금 줄어듭니다.',fr:'1학년을 라인업과 투수진에 얼마나 앞세울지 정합니다.',pri:'주말리그: 주말리그에서도 선발을 길게 끕니다. 전국대회: 에이스는 주말리그 선발로 나서지 않고 전국대회에 아껴 둡니다(구원은 가능). 단판 대회는 언제나 길게 끕니다.',bal:'승리 우선: 상급생을 앞세웁니다. 육성 우선: 저학년을 앞세우고, 이 방침으로 30타석 또는 10이닝 이상 뛴 1·2학년이 겨울에 조금 더 자랍니다.'};
function hspView(J,S){ const c=S.coach; if(!c)return ''; const cur=amPol(J.n), sty=hspSty(S), ask=Object.assign({},cur,UI.hspAsk&&UI.hspAsk.n===J.n?UI.hspAsk.v:{}), why=hspWhy(), P=J.pol&&J.pol.cid===c.id?J.pol:null;
  const row=k=>`<div class="hsp-row"><span class="small"><b>${HSP_N[k]}</b> ${hiI(HSP_D[k])}</span><div class="seg hsd-seg" role="group">${HSP_OPT[k].map(v=>{ const no=sty&&hspRefuses(sty,k,v); return `<button data-a="hspSel" data-v="${k}:${v}" class="${ask[k]===v?'on':''}${no?' hsp-no':''}"${no?` title="${esc(c.sty)} 감독은 받아들이지 않습니다"`:''}>${HSP_V[k][v]}${no?' ✕':''}</button>`; }).join('')}</div></div>`;
  const diff=HSP_K.some(k=>ask[k]!==cur[k]);
  const area=hspArea(), cnt=(k,v)=>area.filter(x=>x.P[k]===v).length;
  return `<section class="card hsp"><h2 class="sec">운영 방침 <small class="muted">${esc(c.name)} 감독(${esc(c.sty)})과 합의</small> ${hiI('경기와 라인업은 감독이 맡습니다. 운영 이사는 방침을 제안하고 감독이 받아들인 것만 바뀝니다. 한 달에 한 번 협의할 수 있고, 감독이 바뀌면 새 감독의 방침으로 돌아갑니다.\n다른 학교도 감독 성향에 따라 같은 항목을 정합니다(엄격형 105개·1학년 적게·주말리그·승리 우선, 육성형 90개·1학년 많이·균형·육성 우선, 데이터형 90개·보통·전국대회·균형, 자율형 105개·보통·균형·균형).')}</h2>
    ${HSP_K.map(row).join('')}
    <div class="row between wrap gap"><span class="small muted">${sty?esc(HSP_STY[sty].why):''}</span><button class="btn small primary" data-a="hspGo"${why||!diff?` disabled${why?` title="${esc(why)}"`:''}`:''}>감독과 협의</button></div>
    ${why&&P?`<p class="small muted">${esc(why)}</p>`:''}${P&&P.ref&&P.ref.length?`<p class="small warn">지난 협의에서 거절: ${P.ref.map(k=>`${HSP_N[k]} ${HSP_V[k][P.ask[k]]}`).join(' · ')}</p>`:''}
    <p class="small">지금 방침: <b>${esc(hspTxt(cur))}</b></p>
    ${area.length?`<p class="small">같은 권역 다른 학교 ${area.length}곳: 에이스 90개 ${cnt('ace',90)}곳 · 전국대회 우선 ${cnt('pri','nat')}곳 · 주말리그 우선 ${cnt('pri','lg')}곳 · 육성 우선 ${cnt('bal','dev')}곳 · 승리 우선 ${cnt('bal','win')}곳</p>`:''}</section>`; }
/* ---------- facility tab ---------- */
function hsdFacView(J,S){ const fc=schFac(S), P=J.prj||{bld:[]};
  const st=k=>{ const b=(P.bld||[]).find(x=>x.k===k); if(b)return `<span class="pill acc">공사 중 ~${dmd(b.dd)}</span>`; const f=fc[k]; if(!f)return '<span class="muted">없음</span>'; return schFacOld(S,k)?`<span class="bad">노후</span> <span class="small muted">${f.b}</span>`:`<span class="good">있음</span> <span class="small muted">${f.b}</span>`; };
  const eff=F=>[F.g?`성장 +${F.g}`:'',F.inj?'부상 ↓':'',F===SCH_FAC.bus?'교통비 -15%':'',F.pf>=.4?'신입생 선호 ↑':''].filter(Boolean).join(' · ');
  const rows=SCH_FAC_K.map(k=>{ const F=SCH_FAC[k], wa=hsdFacWhy(k,'app'), wf=hsdFacWhy(k,'fund'), sh=Math.round(F.c*F.sh);
    return `<div class="hsd-fac"><div><b>${F.n}</b> ${st(k)}<div class="small muted">${eff(F)} · 유지 연 ${hsdM(F.up)} · 수명 ${F.life}년</div></div><div class="hsd-fac-b">${F.pub?`<button class="btn small" data-a="hsdApply" data-v="${k}"${wa?` disabled title="${esc(wa)}"`:''}>공공 지원 ${Math.round(hsdOdds(k)*100)}% · 분담 ${hsdM(sh)}</button>`:''}<button class="btn small" data-a="hsdFund" data-v="${k}"${wf?` disabled title="${esc(wf)}"`:''}>동문 모금 ${hsdM(F.c)}</button></div></div>`; }).join('');
  const ap=P.app?`<p class="small">심사 중: <b>${SCH_FAC[P.app.k].n}</b> · 결과 ${dmd(P.app.dd)} 무렵</p>`:'', fu=P.fund?`<p class="small">모금 중: <b>${SCH_FAC[P.fund.k].n}</b> ${hsdM(P.fund.got)} / ${hsdM(P.fund.tgt)} · ${P.fund.n}/12개월</p>`:'';
  return `<section class="card"><h2 class="sec">시설 ${hiI('시설은 예산으로 바로 사지 않습니다.\n공공 지원: 교육청·지자체에 신청(분담금을 먼저 내고 탈락하면 돌려받음). 심사 3~5개월, 확률은 학교 전력·명성·최근 우승, 노후 교체면 높고 최근 승인이 많으면 낮습니다. 인조잔디는 교육청·지자체가 전액(9:1).\n동문 모금: 12개월, 동문 수·우승·프로 졸업생이 많을수록 빨리 모입니다. 못 채우면 모은 돈은 계좌로.\n성장 효과는 전국 학교 평균과 견준 만큼(평균보다 좋으면 +).')} ${typeof schoolParkButton==='function'?schoolParkButton(J.n):''}</h2>${ap}${fu}<div class="hsd-facs">${rows}</div></section>`; }
/* ---------- recruiting tab ---------- */
function hsdRecView(J,S){ const M=hsdMs(), m=dobj(G.day).m;
  let top=''; if(!M)top=`<p class="small muted keep">9월 1일부터 ${esc(S.area)} 중학교 3학년 유망주를 만납니다. 12월 31일에 학교를 정하고 1월 1일 입학합니다.${J.msH?` 지난 영입: ${J.msH.y} ${J.msH.n}명.`:''}</p>`;
  else { const vl=hsdVisLeft(); const rows=M.L.slice().sort((a,b)=>hsdMsEst(b).v-hsdMsEst(a).v).map(e=>{ const est=hsdMsEst(e), T={t:amTierOf(est.v),lo:amTierOf(est.v-est.sd*.8),hi:amTierOf(est.v+est.sd*.8)}, O=M.dec?null:hsdMsOdds(e), pu=O&&O[J.n]!=null?Math.round(O[J.n]*100):null;
      return `<div class="hsd-ms${e.dec===J.n?' on':''}"><div class="hsd-ms-n">${amAv({id:e.id,n:e.n,P:e.P})}<span><b>${esc(e.n)}</b> <span class="small muted">${e.P?'투수':POSK[e.pos]||e.pos} · ${e.ht}cm</span><br><span class="small">${T.lo===T.hi?T.t:T.lo+'~'+T.hi}</span> ${hsStars(e)}</span></div>
        <div class="small hsd-ms-i">연고 ${esc(e.nat)}${e.rv?` · 경쟁 ${esc(e.rv)}`:''}${e.v?` · 중시: <b>${HSD_MSW[e.w]}</b>`:''}<br>같은 포지션 선배 ${hsdDepth(J.n,e,M.y)}명 · 방문 ${'●'.repeat(e.v)}${'○'.repeat(3-e.v)}${e.off?' · <span class="pill acc">감면</span>':''}</div>
        <div class="hsd-ms-b">${M.dec?`<b class="${e.dec===J.n?'good':''}">${esc(e.dec||'-')}</b>`:`<b class="num">${pu==null?'-':pu+'%'}</b><button class="btn small" data-a="hsdVisit" data-v="${e.id}"${e.v<3&&vl?'':' disabled'}>방문</button><button class="btn small" data-a="hsdWaive" data-v="${e.id}"${e.off||M.off<3?'':' disabled'}>${e.off?'감면 취소':'감면'}</button>`}</div></div>`; }).join('');
    top=`<p class="small keep">이번 달 방문 <b>${vl}</b>/${HSD_VIS} · 회비 감면 ${M.off}/3 ${M.dec?'· <b>영입 끝(1월 1일 입학)</b>':'· 12월 31일 결정'} · 내년 입부 티오 <b>${HSI_Q}명</b>${hiI(`해마다 1학년 ${HSI_Q}명을 받습니다. 오겠다는 학생이 티오보다 많으면 1월에 골라야 하고, 모자라면 입부 테스트와 일반 입부생으로 채웁니다.`)}</p><div class="hsd-mss">${rows}</div>`; }
  const TL=hsdTrList(), T=J.trY&&J.trY.y===G.year?J.trY.n:0;
  const tr=`<section class="card"><h2 class="sec">전학 영입 <small class="muted">${T}/2</small> ${hiI('같은 권역에서 자기 학교 같은 포지션에 선배·동기가 많아 출전이 어려운 1·2학년. 설득 한 번에 방문 1번. 전학이 승인되면 6개월 동안 경기에 나갈 수 없습니다(창단 1년 안의 팀은 예외).')}</h2>${TL.length?TL.map(({e,est})=>`<div class="hsd-row"><span class="small"><button class="lnk" data-a="amP" data-v="${e.id}">${esc(e.n)}</button> <span class="muted">${esc(e.s)} ${amGrade(e,G.year)}학년 · ${e.P?'투수':POSK[e.pos]||e.pos}</span> · ${amTierOf(est.v)}</span><span class="row gap"><span class="small">${Math.round(hsdTrOdds(e)*100)}%</span><button class="btn small" data-a="hsdTr" data-v="${e.id}"${e.trA===G.year||T>=2||!hsdVisLeft()?' disabled':''}>설득</button></span></div>`).join(''):'<p class="small muted">대상 없음</p>'}</section>`;
  return `<div class="hsd-grid2 hsd-rec"><section class="card"><h2 class="sec">신입생 영입 ${hiI('중학교 3학년(같은 권역). 확률은 연고 학교·경쟁 학교와 견준 우리 학교 몫입니다. 학교 명성은 연고 학교를 정할 때 반영하며 최종 진학 확률에 다시 더하지 않습니다.\n출전 기회(같은 포지션 선배 수), 시설, 감독 명성, 3년 지명 실적, 학교 전력, 회비(9~12월 받은 회비 평균), 학부모 불만이 들어갑니다. 방문(선수당 3번, 한 달 '+HSD_VIS+'번)하면 오르고 그 선수가 중시하는 것을 알게 됩니다.\n회비 감면: 2학년까지 회비 절반, 한 해 3명. 금품 제공은 없습니다.')}</h2>${top}</section>${hsfWoView(J,S)}${tr}</div>`; }
function hsdOfficialSeason(){ return G.amL?.y===G.year?G.amL:null; }
function hsdGameSummary(box){
  if(!box)return '';
  const {burst,hitter,starter}=box, lines=[];
  if(burst)lines.push(`${burst[1]}회${burst[3]==='h'?'말':'초'} ${esc(burst[0])} ${burst[2]}득점`);
  if(hitter)lines.push(`${esc(hitter[0])} ${hitter[1]}타점${hitter[2]?` · ${hitter[2]}홈런`:''}`);
  if(starter)lines.push(`선발 ${esc(starter[0])} ${ipStr(starter[1])}이닝 ${starter[2]}실점 · ${starter[3]}탈삼진 · ${starter[4]}구`);
  return lines.length?`<details><summary>박스스코어 요약</summary><ul class="small">${lines.map(s=>`<li>${s}</li>`).join('')}</ul></details>`:'';
}
function hsdGameView(J){
  const L=hsdOfficialSeason(), res=(L?.res?.[J.n]||[]).slice().reverse();
  const rv=hsdRvCard(J);
  const results=res.slice(0,10).map(([d,op,rs,ra,tag,inn,box])=>{
    const name=AM_TOURS().find(t=>t.k===tag)?.n||'주말리그';
    const result=box?.winner?box.winner===J.n?'승':'패':rs>ra?'승':rs<ra?'패':'무';
    return `<div><div class="hsj-g"><span class="small muted">${dsh(d)} ${esc(name)}</span><span>${esc(op)}</span><b class="${result==='승'?'good':result==='패'?'bad':''}">${result} ${rs}:${ra}${inn!==9?` <i class="small muted">${inn}회</i>`:''}</b></div>${hsdGameSummary(box)}</div>`;
  });
  const recent=`<section class="card"><h2 class="sec">최근 경기 ${typeof schoolParkButton==='function'?schoolParkButton(J.n):''}</h2>${results.length?`<div class="list">${results.join('')}</div>`:'<p class="small muted">아직 경기가 없습니다.</p>'}</section>`;
  return `<div class="hsd-grid2"><div class="hsd-col">${recent}${rv||''}</div>${hsdPitchView(J,L)}</div>`;
}
function hs3TaskView(name,edit){
  const D=hs3View(name), title=D.phase?'여름':'겨울';
  const body=D.rows.map(x=>`<label class="hs3-task"><span><b>${esc(x.name)}</b> <small class="muted">${x.gr}학년</small></span>${edit&&D.open?
    `<select class="am-fsel" data-a="hs3Task" data-v="${esc(x.id)}" aria-label="${esc(x.name)} 육성 과제">${x.options.map(k=>`<option value="${k}"${k===x.k?' selected':''}>${HS3_TASK[k]}</option>`).join('')}</select>`:
    `<span>${HS3_TASK[x.k]}</span>`}</label>`).join('');
  return `<section class="card hs3-tasks"><h2 class="sec">육성 과제 <small class="muted">${title}</small></h2>
    <p class="small muted">${D.open&&edit?`감독 기본안을 ${dsh(hs3Due(G.year,D.phase)-1)}까지 바꿀 수 있습니다.`:'감독이 정한 개인 과제입니다.'} 집중 능력의 성장 폭이 커지고 다른 능력의 성장 폭은 조금 줄어듭니다.</p>
    ${body||'<p class="small muted">이번 계절에 등록된 과제가 없습니다.</p>'}</section>`;
}
function hsdPitchView(J,L){
  const rows=hsdPitchBoard(J.n,G.year,L,G.day), stage=hs3On()||!!L?.hsLoad;
  if(stage)rows.sort((a,b)=>b.fatigue-a.fatigue||(b.last?.[0]||0)-(a.last?.[0]||0));
  return `<section class="card"><h2 class="sec">투수 상태판</h2><p class="small muted">공식 경기 기준${stage?' · 쉬는 날에는 피로가 줄어듭니다.':''}</p>
    <table class="tbl small hs3-pitch"><thead><tr><th>투수</th><th>최근 투구</th><th>등판 가능</th><th>누적 이닝</th>${stage?'<th>투수 피로</th>':''}</tr></thead><tbody>${rows.map(p=>`<tr><td>${esc(p.name)} <small class="muted">${p.gr}학년</small></td><td>${p.last?`${dsh(p.last[0])} · ${p.last[1]}구`:'—'}</td><td class="${p.ready>G.day?'bad':'good'}">${p.ready>G.day?dsh(p.ready):'오늘'}${p.injured>G.day?' <small>부상</small>':''}</td><td>${ipStr(p.outs)}</td>${stage?`<td class="${p.fatigue>=45?'bad':''}">${p.fatigue}/100${p.work?' <small class="bad">혹사 우려</small>':''}</td>`:''}</tr>`).join('')}</tbody></table></section>`;
}
function hs4CareersView(name){
  const rows=hs4Rows(name);
  const summary=['pro','college','indie','mil','retire','overseas'].map(k=>[k,rows?.filter(r=>r[2]===k).length||0])
    .filter(([k,n])=>n||k==='pro'||k==='college').map(([k,n])=>`${HS4_PATH[k]} ${n}명`).join(' · ');
  return `<section class="card hs4-careers"><h2 class="sec">${G.year}년 졸업생 진로</h2>${hsalLink(name)}
    ${rows?.length?`<div class="small muted hs4-summary">${summary}</div><table class="tbl small"><thead><tr><th>선수</th><th>진로</th><th>소속 · 이력</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r[1])}</td><td>${HS4_PATH[r[2]]}</td><td>${esc(r[3]||'—')}${r[5]?` <small>${r[5]==='team'?'야구부':'일반 진학'}</small>`:''}${r[4]?` <small>${r[4]}년 지명</small>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="small muted hs4-summary">기록 없음</div>'}</section>`;
}
function hsdCompView(J){
  const C=hsdCompetition(J.n,G.year,hsdOfficialSeason(),G.day);
  const match=m=>`${dsh(m.d)} · ${esc(m.op)}`;
  const league=[1,2].map(h=>{
    const games=C.league.filter(m=>m.half===h);
    return `<details><summary>주말리그 ${h===1?'전반기':'후반기'} ${games.length?`· ${dsh(games[0].d)}~${dsh(games[games.length-1].d)}`:''}</summary><ul class="small">${games.map(m=>`<li>${match(m)}</li>`).join('')}</ul></details>`;
  });
  const standings=C.standings.map((rows,i)=>`<details${i===0||rows.some(r=>r.w+r.l+r.d)?' open':''}><summary>${i===0?'전반기':'후반기'}</summary><table class="tbl small" style="width:100%"><thead><tr><th>순위</th><th>학교</th><th>승</th><th>패</th><th>무</th><th>승률</th></tr></thead><tbody>${rows.map((r,j)=>`<tr class="${r.n===J.n?'good':''}"><td>${r.w+r.l+r.d?j+1:'—'}</td><td>${esc(r.n)}</td><td>${r.w}</td><td>${r.l}</td><td>${r.d}</td><td>${r.w+r.l?r.p.toFixed(3):'—'}</td></tr>`).join('')}</tbody></table></details>`);
  const brackets=C.tours.map(t=>`<details${t.active?' open':''}><summary class="${t.active?'good':''}">${esc(t.n)} · ${t.ch?`우승 ${esc(t.ch)}`:t.active?'진행 중':G.day>t.b?'기간 종료':'대진 발표 전'}</summary>${t.rounds.map((r,i)=>`<details${r.pending||i===t.rounds.length-1?' open':''}><summary>${dsh(r.d)} · ${r.size===2?'결승':r.size===4?'준결승':r.size+'강'}${r.pending?' · 다음 라운드':''}</summary><div class="list small">${r.games.map(([a,b,x,y])=>`<div class="hsj-g ${a===J.n||b===J.n?'good':''}"><span>${esc(a||b||'')}</span><span>${a&&b?esc(b):'부전승'}</span><b>${x!=null?`${x}:${y}`:''}</b></div>`).join('')}</div></details>`).join('')}</details>`);
  return `<div class="hsd-grid2"><div class="hsd-col"><section class="card"><h2 class="sec">시즌 달력</h2><p>우리 학교 다음 확정 경기 <b>${C.next?`${match(C.next)} · ${esc(C.next.n)}`:'없음'}</b></p>${league.join('')}${C.tours.map(t=>`<div class="hsj-g"><span>${dsh(t.a)}~${dsh(t.b)}</span><span>${esc(t.n)}</span></div>`).join('')}</section><section class="card"><h2 class="sec">권역 순위표 <small class="muted">${esc(C.group||'')}</small></h2>${standings.join('')}</section></div><section class="card"><h2 class="sec">전국대회 대진표</h2>${brackets.join('')}</section></div>`;
}
/* ---------- training / season events tab (13f_hs_season) ---------- */
function hsfTrainView(J,S){ const P=hsfPlan(), k=hsfMk(), locked=!!(J.tp&&J.tp.mk===k), Y=G.year;
  const btn=(f,h)=>`<button data-a="hsfPlan" data-v="${f}:${h}" class="${P.f===f&&P.h===h?'on':''}"${locked&&!(P.f===f&&P.h===h)?' disabled':''}>${HSF_TP[f].n}${h?' 고강도':''}</button>`;
  const T=hsfTiltMap(Y), tl=Object.entries(T||{}).filter(([x,v])=>v).map(([x,v])=>`${TOOLK[x]||x} ${v>0?'+':''}${v}`).join(' · ');
  const cur=hsfYearRec(Y), mons=cur?Object.keys(cur.m).map(Number).sort((a,b)=>a-b).map(m=>`${m}월 ${HSF_TP[cur.m[m][0]].n}${cur.m[m][1]?'↑':''}`).join(' · '):'';
  const hurt=hsfMembers().filter(x=>hsfOut(x)>G.day).map(x=>`${esc(x.n)} ~${dmd(hsfOut(x))}`);
  const plan=`<section class="card"><h2 class="sec">훈련 계획 ${hiI('한 달에 한 번 바꿀 수 있고 달마다 기록됩니다. 1월 1일 겨울 성장에 지난해 열두 달이 들어갑니다(한 달에 집중 능력 +'+HSF_G+', 나머지 -'+Math.round(HSF_G*HSF_X*1000)/1000+', 고강도 ×'+HSF_HARD+', 최대 ±'+HSF_TILT_MAX+').\n실전: 3~8월 경기력 +'+HSF_GAME_E+'(고강도 ×1.5), 겨울 성장 한 달 -'+HSF_GAME_G+'.\n고강도: 다음 달 1일 선수마다 '+Math.round(HSF_INJ*100)+'%(기초체력은 '+Math.round(HSF_INJ*60*10)/10+'%) 확률로 3~8주 부상.\n균형·보통은 다른 학교 감독들과 같습니다(기울기·부상 없음).')}</h2>
    <div class="seg hsd-seg hsf-seg" role="group">${Object.keys(HSF_TP).map(f=>btn(f,0)).join('')}</div>
    <div class="seg hsd-seg hsf-seg" role="group">${['fit','tech','game'].map(f=>btn(f,1)).join('')}</div>
    <p class="small">${esc(HSF_TP[P.f].d)}${locked?' <span class="muted">· 이번 달은 이미 바꿈</span>':''}</p>
    <p class="small muted">${Y} 기록: ${mons||'-'}</p>
    <p class="small">내년 1월 겨울 성장 기울기(지금까지): ${tl||'없음'}</p>
    ${hurt.length?`<p class="small bad">출전 불가: ${hurt.join(', ')}</p>`:''}</section>`;
  const pend=hsfEvPending(), ev=`<section class="card"><h2 class="sec">행사·사건 ${hiI('학부모 총회(2월), 주말리그 개막(3월), 프로 스카우트 방문(5월), 최저학력제 기말고사(6월), 전국대회 4강 에이스 연투, 전국체전 시·도 대표(10월). 드물게 운동부 폭력 신고가 들어옵니다(코치가 많을수록 줄어듭니다). 결정은 메일 버튼이나 여기서 합니다.')}</h2>
    ${pend.map(E=>{ const D=HSF_EVT[E.k]; return `<div class="hsf-ev"><b>${esc(D.t)}</b>${D.o.map((o,i)=>`<div class="hsd-row"><span class="small">${esc(o[0])} <span class="muted">${esc(o[1])}</span></span><button class="btn small${i===0?' primary':''}" data-a="hsfAns" data-v="${esc(E.id)}:${i}">${esc(o[0])}</button></div>`).join('')}</div>`; }).join('')}
    ${(J.evL||[]).length?`<div class="list">${J.evL.slice(0,10).map(x=>`<div class="item row between"><span class="small">${esc(x.t)}</span><span class="small muted ${x.tone>0?'good':x.tone<0?'bad':''}">${dsh(x.d)}</span></div>`).join('')}</div>`:'<p class="small muted">아직 없습니다.</p>'}
    ${G.hsfCt&&G.hsfCt.y===Y?`<p class="small">전국체전 대표 ${G.hsfCt.reps.length}개교${G.hsfCt.reps.some(x=>x.n===J.n)?' · <b>우리 학교 출전</b>':''}${G.hsfCt.w?` · 금메달 ${esc(G.hsfCt.w)}`:''}</p>`:''}</section>`;
  return `<div class="hsd-grid2"><div class="hsd-col"><div class="row wrap gap">${hsoLink('lesson','프로 원포인트 레슨')}${hsoLink('coach','코치 연수')}</div>${hs3TaskView(J.n,true)}${plan}${hsfYearPlanView(J)}</div>${ev}</div>`; }
/* 12-month plan (13i hsfPlanSet): this month (change once by hand) and the next 11, applied on each 1st. '이어서' keeps the month before */
function hsfYearPlanView(J){ const L=hsfPlanMonths(), opt=[['bal',0],['fit',0],['tech',0],['game',0],['fit',1],['tech',1],['game',1]], locked=!!(J.tp&&J.tp.mk===hsfMk());
  const cell=(c,i)=>{ const sel=`<select class="am-fsel hsy-s" data-a="hsfPlanM" aria-label="${c.m}월 훈련"${i===0&&locked?' disabled':''}>${i?`<option value="${c.k}::0"${c.set?'':' selected'}>이어서</option>`:''}${opt.map(([f,h])=>`<option value="${c.k}:${f}:${h}"${c.set&&c.f===f&&c.h===h?' selected':''}>${HSF_TP[f].n}${h?' 고강도':''}</option>`).join('')}</select>`;
    return `<div class="hsy-c${i===0?' now':''}${c.h?' hard':''}"><span class="hsy-m">${c.m===1||i===0?`<small>${c.y}</small> `:''}${c.m}월${i===0?' <small>이번 달</small>':''}</span>${sel}${!c.set?`<small class="muted hsy-x">${HSF_TP[c.f].n}${c.h?' 고강도':''}</small>`:''}</div>`; };
  return `<section class="card hsy"><h2 class="sec">연간 훈련 계획 <small class="muted">12개월</small> ${hiI('앞으로 12개월 훈련을 미리 정해 두면 매달 1일에 그대로 바뀝니다. 이어서: 앞 달 계획을 그대로 씁니다.\n그달이 되어도 한 번은 손으로 바꿀 수 있습니다(위 버튼 또는 이번 달 칸). 고강도는 다음 달 1일 부상 위험이 있습니다.\n다른 학교 감독들은 지금처럼 균형 훈련을 합니다.')}</h2><div class="hsy-g">${L.map(cell).join('')}</div></section>`; }
/* ---------- stars for high-school players (cafe 12-06h FC서울): two rows, 현재 = 고교 무대 기준 (the amateur ability card's scale: 50 = HS average),
   잠재 = 프로 기준 (the game's pro star table POT_ST, scout estimate). Half-star steps rounded down; the rest is grey. Display only ---------- */
const HSST_TIP='현재(금색): 고교 무대 기준입니다. 고교 평균이 별 2개 남짓, 고교 최상위가 별 5개.\n잠재(하늘색): 프로에 가서 클 수 있는 정도를 프로 선수와 같은 별 기준으로 본 추정입니다.\n기준이 달라 고교에서 잘하는 선수도 잠재 별이 적을 수 있습니다. 반 칸이 안 되는 몫은 회색입니다.';
function hsStarRow(n,cls){ n=Math.max(0,Math.min(5,Math.floor((+n||0)*2)/2)); let h=''; for(let i=0;i<5;i++)h+=`<i class="hst-${n-i>=1?'f':n-i>=.5?'h':'e'}">★</i>`; return `<span class="hst ${cls}" aria-label="${cls==='cur'?'현재':'잠재'} 별 ${n}개">${h}</span>`; }
const hsCurSt=v=>Math.floor(clamp((v-20)/16,.5,5)*2)/2;
/* x: pipeline entry, walk-on, middle-schooler, or senior prospect (G.players) */
function hsStarN(x){ const J=hsDir(), C=AMC.hs, Y=G.year; let ovr, pot, sd=0;
  if(x&&x.id!=null&&G.players[x.id]===x){ const own=J&&x.school===J.n; ovr=amOvr(!!x.isP,amSimR(x)); let v=x.pot; try{ const E=amEstP(x,G.user); if(E&&isFinite(E.v)){ v=E.v; sd=E.sd||0; } }catch(e){} if(own)sd=Math.min(sd,3); pot=v; if(!own)ovr+=hn('hsst:'+Y,x.id)*Math.max(1,sd*.3); }
  else { const E=x.wo?hsfWoEst(x):x.nat!=null?hsdMsEst(x):(()=>{ try{ return amEstU(x,G.user); }catch(e){ return {v:x.pot,sd:6}; } })(); pot=E.v; sd=E.sd||6; ovr=amOvr(!!x.P,x.r); if(!(J&&x.s===J.n&&!x.nat)&&!x.wo)ovr+=hn('hsst:'+Y,x.id)*Math.max(1.2,sd*.5)*.6; }
  const gr=x.gy!=null&&!x.c?amGrade(x,Y):3, pen=gr<3&&C.yg?Math.pow(3-gr,C.ygp||1)*C.yg:0; /* same 'now' as the ability card (younger grades lack game experience) */
  return {cur:hsCurSt(50+(ovr-C.m)*C.s-pen),pot:potStarN(pot)}; }
function hsStars(x){ let N; try{ N=hsStarN(x); }catch(e){ return ''; } return `<span class="hsst" data-tip="${esc(HSST_TIP)}" title="${esc(HSST_TIP)}"><span class="hsst-r"><b>현재</b>${hsStarRow(N.cur,'cur')}</span><span class="hsst-r"><b>잠재</b>${hsStarRow(N.pot,'pot')}</span></span>`; }
/* 입부 (Jan~Feb, rec tab): intake quota (13i), the admission choice, 입부 테스트, this year's first-years */
function hsfWoView(J,S){ const m=dobj(G.day).m, Y=G.year; if(m>2)return ''; const W=hsfWo(), Q=hsiQI(), q=!!(Q&&Q.me===J.n);
  const pos=e=>e.P?'투수':POSK[e.pos]||e.pos;
  const est=e=>{ const x=e.wo?hsfWoEst(e):amEstU(e,G.user); const sd=x.sd||6; const lo=amTierOf(x.v-sd*.8), hi=amTierOf(x.v+sd*.8); return lo===hi?lo:lo+'~'+hi; };
  const row=(e,b)=>`<div class="hsd-row hsi-row"><span class="small hsi-nm"><b>${esc(e.n)}</b> <span class="muted">${pos(e)} · ${e.ht}cm</span><br><span class="muted">${est(e)}</span></span>${hsStars(e)}<span class="hsi-b">${b||''}</span></div>`;
  const help=hiI(`입부 티오: 해마다 1학년 ${HSI_Q}명(세 학년 ${HSI_Q*3}명). 전학은 따로 한 해 ${HSQ_IN_MAX}명까지라 부원은 대개 ${HSI_Q*3}~${HSI_Q*3+HSQ_IN_MAX*3}명입니다.\n1) 영입으로 오겠다는 신입생이 티오보다 많으면 1월 ${HSI_CH_D}일까지 받을 학생을 고릅니다(고르지 않으면 우리 평가 상위 ${HSI_Q}명). 받지 않은 학생은 같은 권역 다른 학교로 갑니다.\n2) 남은 자리 가운데 ${HSI_WO_MAX}명까지 입부 테스트(자리마다 지원자 ${HSI_WO_PER}명)로 2월 말까지 받습니다.\n3) 그래도 빈 자리는 일반 입부생으로 채웁니다.\n다른 학교도 같은 티오로 받습니다.`);
  if(q&&Q.ch){ const pk=Q.pk||[], L=hsiNamed(J.n,Y).sort((a,b)=>hsiMyV(b)-hsiMyV(a));
    return `<section class="card hsi-card"><h2 class="sec">입부 정리 <small class="muted">고른 학생 ${pk.length}/${HSI_Q}</small> ${help}</h2>
      <p class="small">우리 학교에 오겠다는 신입생이 <b>${L.length}명</b>, 입부 티오는 <b>${HSI_Q}명</b>입니다. ${HSI_D(Y)}까지 고르세요. 고르지 않은 학생은 같은 권역 다른 학교로 갑니다.</p>
      <div class="hsi-list">${L.map(e=>{ const on=pk.includes(String(e.id)); return row(e,`<button class="btn small${on?' primary':''}" data-a="hsiPick" data-v="${e.id}" aria-pressed="${on}"${!on&&pk.length>=HSI_Q?' disabled':''}>${on?'입부':'고르기'}</button>`); }).join('')}</div>
      <div class="row gap hsi-ok"><button class="btn primary" data-a="hsiOk"${pk.length?'':' disabled'}>입부 확정 (${pk.length}명)</button><span class="small muted">확정하면 남은 자리로 입부 테스트를 엽니다.</span></div></section>`; }
  const fr=hsiNamed(J.n,Y).filter(e=>!(W&&W.adm.includes(e.id))), fq=G.hsq&&G.hsq.fq&&G.hsq.fq[J.n+'#'+Y], fill=fq?fq[0]+fq[1]:null, mx=W?(W.mx??HSF_WO_MAX):q?Q.wo:HSF_WO_MAX;
  const wo=W?(W.L.length?W.L.map(e=>{ const done=W.adm.includes(e.id), w=done?'':hsfWoWhy(e.id); return row(e,done?'<span class="pill acc">입부</span>':`<button class="btn small" data-a="hsfAdmit" data-v="${e.id}"${w?` disabled title="${esc(w)}"`:''}>입부</button>`); }).join(''):'<p class="small muted">티오가 다 차서 올해는 입부 테스트를 열지 않습니다.</p>'):'<p class="small muted">1월 2일에 입부 테스트 지원자가 나옵니다.</p>';
  const reserves=fq?.length===4?fq[2]+fq[3]-fill:0;
  const head=q?`입부 티오 ${HSI_Q} · 신입생 ${fr.length} · 테스트 ${W?W.adm.length:0}/${mx} · 일반 입부 ${fill??'-'}${reserves?' · 창단 보강 '+reserves:''}`:`${W?W.adm.length:0}/${HSF_WO_MAX} · 부원 ${hsSquadN(J.n)}/${HSF_SQ_MAX}`;
  return `<section class="card hsi-card"><h2 class="sec">입부생 점검 · 입부 테스트 <small class="muted">${head}</small> ${q?help:hiI('신입생: 9~12월 영입으로 온 1학년(어림 평가). 입부 테스트: 같은 권역에서 일반 입부를 원한 학생들. 대부분 평범하지만 늦게 크는 학생이 섞여 있을 수 있습니다. 2월 말까지 한 해 '+HSF_WO_MAX+'명. 올해는 입부 티오가 적용되기 전에 신입생을 받아 예전 방식입니다. 내년부터 해마다 1학년 '+HSI_Q+'명(입부 티오)으로 받습니다.')}</h2>
    <h4 class="hsd-sub">올해 신입생 ${fr.length}명</h4><div class="hsi-list">${fr.length?fr.map(e=>row(e)).join(''):'<p class="small muted">없음</p>'}</div>
    <h4 class="hsd-sub">입부 테스트${W&&W.q&&W.mx?` <small class="muted">${W.mx}자리 · 지원 ${W.L.length}명</small>`:''}</h4><div class="hsi-list">${wo}</div>${q&&fill!=null?`<p class="small muted">빈 자리 ${fill}명은 일반 입부생(학교 부원)으로 채웁니다. 입부 테스트로 받을수록 줄어듭니다.</p>`:''}${reserves?`<p class="small">올해는 윗학년이 없어 야수 ${HSI_FOUND_B}명, 투수 ${HSI_FOUND_P}명 이상을 확보할 수 있게 일반 부원 ${reserves}명을 추가로 받습니다.</p>`:''}</section>`; }
/* ---------- squad tab (13h_hs_squad, phase 2): 학업·기분·충성, personal/group training, 면담, transfer requests ---------- */
function hsqBar(v,lo){ return `<span class="hsq-v ${v<lo?'bad':v>=70?'good':''}">${v}</span>`; }
function hsqSquadView(J,S){ const M=hsfMembers(), role=hsqRoles(J.n,M), tl=hsqTalkLeft(), tk=J.tk&&J.tk.k===hsfMk()?J.tk.ids:[];
  const foSel=(id,cur)=>`<select class="am-fsel hsq-fo" data-a="hsqFo" aria-label="개인 훈련">${Object.entries(HSQ_FO).map(([k,f])=>`<option value="${esc(String(id))}:${k}"${cur===k?' selected':''}>${f.n}</option>`).join('')}</select>`;
  const grp=`<div class="hsq-grp">${Object.entries(HSQ_GRP).map(([g,l])=>`<select class="am-fsel" data-a="hsqGF" aria-label="${l} 전원 훈련"><option value="">${l} 전원…</option>${Object.entries(HSQ_FO).map(([k,f])=>`<option value="${g}:${k}">${f.n}</option>`).join('')}</select>`).join('')}</div>`;
  const rows=M.slice().sort((a,b)=>(hsqGrp(a)<hsqGrp(b)?-1:hsqGrp(a)>hsqGrp(b)?1:0)||hsqOvr(b)-hsqOvr(a)).map(x=>{ const s=hsqPeek(x.id), out=hsfOut(x)>G.day, ban=out&&(s.ban||0)>G.day, tr=x.k==='e'&&x.o.trO&&x.o.trO>G.day;
    return `<tr><td style="text-align:left"><b>${esc(x.n)}</b> <span class="small muted">${hsqGr(x)}학년 ${hsqIsP(x)?'투수':POSK[x.o.pos]||x.o.pos}</span>${ban?' <span class="pill bad">출전 정지</span>':out?' <span class="pill bad">출전 불가</span>':tr?' <span class="pill">전학 대기</span>':''}</td><td class="hsq-st">${hsStars(x.o)}</td><td>${role[x.id]?'주전':'후보'}</td><td class="num">${hsqBar(s.ac,HSQ_AC_MIN+5)}</td><td class="num">${hsqBar(s.md,40)}</td><td class="num">${hsqBar(s.ly,40)}</td><td>${foSel(x.id,s.fo||'')}</td><td><button class="btn small" data-a="hsqTalk" data-v="${esc(String(x.id))}"${tl&&!tk.includes(String(x.id))?'':' disabled'}>면담</button></td></tr>`; }).join('');
  const req=(J.tro||[]).filter(r=>r.st===-1).map(r=>{ const s=hsqPeek(r.id); return `<div class="hsd-row"><span class="small"><b>전출 요청</b> ${esc(r.n)} → ${esc(r.to)} <span class="muted">${r.why==='fam'?'가족 이사':'출전 기회'} · 설득 ${Math.round(hsqTroP(s,r.why)*100)}% · ~${dmd(r.d+HSQ_REQ_DAYS)}</span></span><span class="row gap"><button class="btn small primary" data-a="hsqTro" data-v="${esc(r.id)}:1">면담·설득</button><button class="btn small" data-a="hsqTro" data-v="${esc(r.id)}:0">보내 주기</button></span></div>`; })
    .concat((J.tri||[]).filter(r=>r.st===-1).map(r=>`<div class="hsd-row"><span class="small"><b>전입 문의</b> ${esc(r.n)} <span class="muted">${esc(r.from)}${r.fam?' · 가족 이사':''} · ~${dmd(r.d+HSQ_REQ_DAYS)}</span></span><span class="row gap"><button class="btn small primary" data-a="hsqTri" data-v="${esc(r.id)}:1">받기</button><button class="btn small" data-a="hsqTri" data-v="${esc(r.id)}:0">거절</button></span></div>`)).join('');
  const SP=hsqSquadParts(J.n), fill=SP.fill.slice().sort((a,b)=>b.gr-a.gr||(a.isP-b.isP)||a.n.localeCompare(b.n)); /* cafe 12-13: list every counted member, not only named ones */
  const fRole=fill.length?hsqRoles(J.n,M.concat(fill.map(o=>({k:'f',id:o.id,n:o.n,o})))):{};
  const fRows=fill.map(f=>{
    const a=hsqPeek(f.id), flag=a.ban>G.day?'출전 정지':a.hOut>G.day?'출전 불가':'';
    return `<tr><td style="text-align:left">${esc(f.n)} <span class="small muted">${f.gr}학년 ${f.isP?'투수':POSK[f.pos]||f.pos}</span>
      ${flag?`<span class="pill bad">${flag}</span>`:''}</td><td>${fRole[f.id]?'주전':'후보'}</td>
      <td class="num">${hsqBar(a.ac,HSQ_AC_MIN+5)}</td><td class="num">${hsqBar(a.md,40)}</td><td class="num">${hsqBar(a.ly,40)}</td>
      <td>${foSel(f.id,a.fo||'')}</td><td><button class="btn small" data-a="hsqTalk" data-v="${esc(String(f.id))}"${tl&&!tk.includes(String(f.id))?'':' disabled'}>면담</button></td></tr>`;
  }).join(''); /* 13n: training or a talk promotes him to a named member */
  const I=HSQ_IN_MAX-hsqInLeft(J.n), done=(J.tro||[]).concat(J.tri||[]).filter(r=>r.st!==-1).slice(-4).reverse().map(r=>`${esc(r.n)} ${r.from?(r.st===1?'전입':'전입 안 함'):(r.st===1?'잔류':'전출')}`).join(' · ');
  return `<section class="card"><h2 class="sec">부원 관리 <small class="muted">면담 ${tl}/${HSQ_TALK} · 전입 ${I}/${HSQ_IN_MAX} · 부원 ${SP.tot}/${HSQ_SQ_MAX}</small> ${hiI('학업: 최저학력 '+HSQ_AC_MIN+' 아래면 학기 말(6월 30일·12월 31일) 점검에서 대회 출전이 막힙니다(1학기 8월 말까지, 2학기 3월 말까지). 휴식 훈련으로도 줄지 않습니다. 고강도 훈련·개인 강화·친선경기가 깎고 학업 병행·보충 수업이 올립니다.\n기분: 주전이면 오르고 후보면 내려갑니다. 휴식이 올리고 고강도·피로가 깎습니다.\n충성: 기분이 좋으면 오르고 나쁘면 내려갑니다. 기분·충성이 낮은 1·2학년 후보는 전학을 요청할 수 있습니다(드물게 가족 이사).\n개인 훈련은 매달 1일 반영되고 성장은 1월 1일 겨울 성장에 들어갑니다(3학년 후보 선수는 학업·기분만).\n면담: 한 달 '+HSQ_TALK+'번, 선수당 한 번(기분 +8, 충성 +3).\n전입: 같은 권역 학교에서 출전이 막힌 1·2학년이 문의합니다(다른 권역은 가족 이사만). 받으면 6개월 동안 공식 경기에 못 나가고, 한 번 전학한 선수는 다시 전학하지 않습니다. 전입은 설득 영입을 합쳐 한 해 '+HSQ_IN_MAX+'명, 정원 '+HSQ_SQ_MAX+'명까지입니다.\n다른 학교도 같은 규칙(훈련·학업·면담·친선경기·전학)으로 움직입니다.')}</h2>
    ${req?`<div class="hsq-req">${req}</div>`:''}${done?`<p class="small muted">최근: ${done}</p>`:''}
    ${grp}
    ${M.length?`<div class="tblwrap hsq-wrap"><table class="tbl hsq-t"><thead><tr><th style="text-align:left">선수</th><th>현재·잠재 ${hiI(HSST_TIP)}</th><th>역할</th><th>학업</th><th>기분</th><th>충성</th><th>개인 훈련</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">이름 있는 부원이 없습니다.</p>'}
    <h4 class="hsd-sub">일반 부원 ${fill.length}명${SP.bench?` · 벤치 ${SP.bench}명`:''} <span class="muted">(이름 있는 ${SP.named.length} + 일반 ${fill.length} + 벤치 ${SP.bench} = ${SP.tot}명)</span> ${hiI('일반 부원: 학교가 해마다 받는 기본 부원입니다. 모든 부원은 훈련과 학업 관리에 참여합니다. 한 명을 지정해 개인 훈련을 정하거나 면담하면 집중 관리 명단에 오릅니다. 부원 수는 그대로입니다.\n벤치: 경기 등록 밖 부원으로 이름 없이 인원·회비에만 잡힙니다.')}</h4>
    ${fill.length?`<div class="tblwrap hsq-wrap"><table class="tbl hsq-t hso-fill"><thead><tr><th style="text-align:left">선수</th><th>역할</th><th>학업</th><th>기분</th><th>충성</th><th>개인 훈련</th><th></th></tr></thead><tbody>${fRows}</tbody></table></div>`:''}</section>`; }
/* ---------- schedule tab: fixed official tournaments + practice games ---------- */
function hsqSchedView(J,S){ const O=hsqPgOpp(), L=hsqPgList().slice().sort((a,b)=>a.d-b.d), up=L.filter(g=>!g.res), past=L.filter(g=>g.res).reverse().slice(0,8), nx=hsqPgDay(), fat=Math.round((hsqProg(J.n).fat)||0), px=hsqPx(J.n,G.year);
  const off=`<section class="card"><h2 class="sec">공식 일정 <small class="muted">고정</small></h2><div class="list">
    <div class="hsj-g"><span class="small muted">3~9월 주말</span><span>주말리그</span><b class="small">전·후반기</b></div>
    ${AM_TOURS().map(t=>`<div class="hsj-g"><span class="small muted">${t.a[0]}/${t.a[1]}~${t.b[0]}/${t.b[1]}</span><span>${esc(t.n)}</span><b class="small">전국대회</b></div>`).join('')}
    <div class="hsj-g"><span class="small muted">10월</span><span>전국체전 고등부</span><b class="small">시·도 대표</b></div></div>
    <p class="small">피로 <b class="${fat>=50?'bad':fat<30?'good':''}">${fat}</b> · 올해 노출 <b>${px}</b> ${hiI('피로: 친선경기마다 오르고 하루 1.5씩 내려갑니다. 30 이상이면 공식 경기력이 떨어지고(30·50·70마다 -0.6), 경기마다 부상 위험이 커집니다. 50이 넘으면 부원 기분도 내려갑니다.\n고교·대학과의 교류전과 방송으로 노출이 쌓이면 중학생 영입과 스카우트 방문에 도움이 됩니다. 노출 3점마다 3단계까지 방문 후보지 평가가 오릅니다.')}</p></section>`;
  const opp=`<section class="card"><h2 class="sec">친선경기 잡기 <small class="muted">${dobj(G.day).m}월 상대</small> ${hiI('예약은 3일 뒤부터 두 학교의 일정이 비는 평일에 가능합니다. 시험 기간과 전국대회는 피하며 연습리그와 합쳐 한 달 '+HSQ_PG_MAX+'경기까지입니다. 경비는 예약할 때 학교 계좌에서 나가고 이틀 전까지 취소하면 돌려받습니다(다른 권역은 이동비 +100만 원).\n경기마다 부원 겨울 성장 +(중학교 0.01 / 고교 0.02 / 대학 0.03), 학업 -1, 피로 +(4 / 7 / 10).')}</h2>
    ${O.map(x=>{ const w=hsqPgWhy(x.i); return `<div class="hsd-row"><span class="small"><span class="pill">${HSQ_PG[x.k].n}</span> <b>${esc(x.n)}</b> <span class="muted">전력 ${x.lv}${x.far?' · 원정':''} · ${hsqWon(x.cost)}</span></span><button class="btn small" data-a="hsqPg" data-v="${x.i}"${w?` disabled title="${esc(w)}"`:''}>예약</button></div>`; }).join('')}
    <p class="small muted">다음 빈 날: ${nx!=null?dmd(nx):'없음'}</p></section>`;
  const lst=`<section class="card"><h2 class="sec">친선경기 일정</h2>${up.length?up.map(g=>`<div class="hsd-row"><span class="small">${dmd(g.d)} <b>${esc(g.n)}</b> <span class="muted">${HSQ_PG[g.k].n}</span></span><button class="btn small" data-a="hsqPgX" data-v="${esc(g.id)}"${g.d-G.day<2?' disabled':''}>취소</button></div>`).join(''):'<p class="small muted">잡힌 경기가 없습니다.</p>'}
    ${past.length?`<h4 class="hsd-sub">지난 경기</h4><div class="list">${past.map(g=>`<div class="hsj-g"><span class="small muted">${dsh(g.d)} ${HSQ_PG[g.k].n}</span><span>${esc(g.n)}</span><b class="${g.res[0]>g.res[1]?'good':'bad'}">${g.res[0]>g.res[1]?'승':'패'} ${g.res[0]}:${g.res[1]}</b></div>`).join('')}</div>`:''}</section>`;
  return `<div class="hsd-grid2"><div class="hsd-col">${csec('연습리그',hsoLeague(S.n)?hsoLeague(S.n).days.map(dmd).join(' · '):'네 학교가 세 차례 맞붙습니다.',hsoLink('games','일정과 결과'))}${off}${lst}</div>${opp}</div>`; }
/* 내 학교 결정 (13n, audit 12-13): open decisions with deadline and the default if unanswered, then the latest results */
function hsnView(){ const O=hsnOpen(), D=hsnDone().slice(0,O.length?2:3); if(!O.length&&!D.length)return '';
  const row=x=>`<div class="hsd-row hsn-row"><span><b>${esc(x.t)}</b> <span class="small">· 기한 ${x.due!=null?dmd(x.due):esc(x.dueT||'-')} · 답이 없으면 ${esc(x.def)}</span></span><span class="row gap">${x.acts.map(c=>`<button class="btn small" data-a="${c.a}" data-v="${esc(c.v)}">${esc(c.l)}</button>`).join('')}</span></div>`;
  return `<section class="card hsn"><h2 class="sec">내 학교 결정${O.length?` <small>${O.length}건</small>`:''}</h2>${O.map(row).join('')}${D.map(x=>`<p class="small hsn-done">${dmd(x.d)} ${esc(x.t)}</p>`).join('')}</section>`; }
/* cafe 12-17: Jan~Feb shortcut to the 영입 page while the intake choice or 입부 테스트 is open (the sub-page picker is a small dropdown) */
function hsdWoLink(J){ try{ if(dobj(G.day).m>2||(UI.it||{}).hsd==='rec')return ''; const Q=hsiQI(); if(Q&&Q.me===J.n&&Q.ch)return `<button class="btn small primary" data-a="hsdGo" data-v="rec">입부 정리 ›</button>`; const W=hsfWo(); if(!W||!W.L.length)return ''; const mx=W.mx??HSF_WO_MAX; return W.adm.length<mx?`<button class="btn small primary" data-a="hsdGo" data-v="rec">입부 테스트 ${W.adm.length}/${mx} ›</button>`:''; }catch(e){ return ''; } }
function hsDirView(){ const J=hsDir(); if(!J)return hsdOpenView();
  const S=hsDirSchool(); if(!S)return ''; const n=J.n, L=G.amL&&G.amL.y===G.year?G.amL:null, rec=L?hsDirRec(L,n):null, tours=L?hsDirTours(L,n):[];
  const head=`<section class="card hsj-h"><div class="row between wrap"><h2 class="sec">${esc(n)} 야구부 <small class="muted">${esc(S.area)} · 전력 ${S.lv} · 운영 이사</small></h2><span class="row gap hso-quick">${hsoLink('man','운영실')}${hsrDue(S)?hsoLink('ref','면담 요청 '+hsrDue(S)):''}${hsdWoLink(J)}${S.hso?.press?.state==='open'?hsoLink('press','촬영 제안'):''}${typeof edrInline==='function'?edrInline('hs:'+n):''}<button class="btn small" data-a="amSch" data-v="${esc(n)}">학교 전체</button><button class="btn small" data-a="hsdQuit">사임</button></span></div>
    <div class="hsj-kpi"><div><span>계좌</span><b class="${J.bud<0?'bad':''}">${hsdM(J.bud)}</b></div><div><span>학부모 불만 ${hiI('회비·분담금·적자로 오르고 우승·지명으로 내려갑니다. 75 이상이면 학교운영위원회 경고, 88 이상이 두 달 이어지면 회비를 강제로 내립니다. 영입에도 불리합니다.')}</span><b class="${J.dis>=75?'bad':J.dis<=30?'good':''}">${J.dis}</b></div><div><span>올해</span><b>${rec?`${rec[0]}승 ${rec[1]}패${rec[2]?` ${rec[2]}무`:''}`:'개막 전'}${tours.filter(t=>t.res!=='탈락').length?' · '+tours.filter(t=>t.res!=='탈락').map(t=>`${esc(t.n)} ${t.res}`).join(' · '):''}</b></div><div><span>학교 명성 ${hiI('학교 전력, 최근 5년 전국대회 우승·준우승, 프로 졸업생 수와 수준, 최근 3년 지명, 대학 진학, 스타 동문으로 정해집니다. 신입생 선호·동문회 후원·후원 제안에 들어갑니다. 내 명성(단장 개인) '+gmFame(400)+'.')}</span><b>${hsPrestige(n)} <small class="muted">${hsLineLabel(G.schools[n],hsPrestige(n))}</small></b></div></div>${hsNoProLine()}</section>`;
  const it=inTabs('hsd',[['fin','재정'],['office','운영실'],['staff','지도자'],['fac','시설'],['rec','영입'],['sq','부원'],['tr','훈련·행사'],['pg','일정'],['comp','대회'],['game','경기'],['career','진로'],['combine','컴바인']]);
  const body=it.cur==='office'?hsoOffice(J,S):it.cur==='combine'?combineView(n):it.cur==='career'?hs4CareersView(n):it.cur==='sq'?hsqSquadView(J,S):it.cur==='pg'?hsqSchedView(J,S):it.cur==='comp'?hsdCompView(J):it.cur==='staff'?hsdStaffView(J,S):it.cur==='fac'?hsdFacView(J,S):it.cur==='rec'?hsdRecView(J,S):it.cur==='game'?hsdGameView(J):it.cur==='tr'?hsfTrainView(J,S):hsdFinView(J,S);
  return `<div class="hsj${it.cur==='office'?' hso-active':''}">${head}${hsnView()}${it.bar}${body}</div>`; }
/* school screen card: facilities, league support, pro farm support, donations (every school, 91b_school_rules) */
function schSupportBody(S){ if(!S)return ''; const fc=schFac(S), tx=schFacTxt(S), L=S.ls&&S.ls.y===G.year?S.ls:null, ban=schLsBan(S);
  const farm=Object.entries(S.farm||{}).filter(([t,y])=>y===G.year).map(([t])=>tshort(+t)); const why=G.unemp?'':schFarmWhy(S,G.user);
  const btn=G.unemp||teamArea(G.user)!==S.area?'':schFarmOn(S,G.user)?' <span class="small muted">올해 팜 지원 중</span>':` <button class="btn small" data-a="schFarm" data-v="${esc(S.n)}"${why?` disabled title="${esc(why)}"`:''}>팜 지원 ${money(SCH_FARM_COST)}</button>`;
  return `<p class="small">학교 명성 <b>${hsPrestige(S.n)}</b> ${hsLineLabel(S,hsPrestige(S.n))}</p><p class="small">${tx.length?tx.map(t=>`<span class="pill">${esc(t)}</span>`).join(' '):'<span class="muted">시설 없음</span>'}</p>
    <p class="small">${ban?`<span class="bad">리그 지원 중단 ~${S.lsb.until-1}</span> <span class="muted">(${esc(S.lsb.who)} 해외 직행)</span>`:`리그 지원 ${G.year}: ${L?`${hsqWon(L.amt)} (${L.n}명)`:'-'}`}${farm.length?` · 팜 지원 ${esc(farm.join(', '))}`:''}${btn}</p>
    ${(S.don||[]).length?`<p class="small muted">${S.don.slice(0,3).map(d=>`${d.y} ${esc(d.who)} ${money(d.amt)}(${esc(d.why)})`).join(' · ')}</p>`:''}`; }
const schSupportHelp=()=>`학교 명성: 전력·최근 전국대회 성적·프로 졸업생 수와 수준·최근 지명. 신입생 선호·동문 후원·후원 제안에 들어갑니다.
시설: 겨울 성장(전국 평균과 견준 만큼)·부상·신입생 선호에 들어갑니다. 노후되면 효과 절반.\n리그는 고졸 지명자의 계약금 ${Math.round(SCH_LS_RATE*100)}%에 해당하는 장비비를 출신 고교에 지원합니다. 고교 졸업 후 해외 구단과 바로 계약하면 ${SCH_LS_BAN}년 동안 리그 지원과 프로 팜 지원을 받지 못합니다.\n${amDebutAidText()}\n프로 팜 지원: 연고 권역 학교, 구단마다 한 해 ${SCH_FARM_MAX}곳, ${money(SCH_FARM_COST)}. 장비·코치 파견으로 겨울 성장 +${SCH_FARM_G}, 친분 +12, 그 학교 후보 평가 오차가 줄어듭니다. AI 구단도 같은 규칙.`;
function schSupportCard(S){ return S?csec(`명성·시설·지원 ${hiI(schSupportHelp())}`,schSupportBody(S)):''; } /* owner 12-03: body split out for the club page cards */
/* school screen card: club ties (91c_school_ties). Our relation, closest clubs, this year's ties, alumni, clinic / practice-game buttons */
const SCH_TIE_K={c:'클리닉',p:'연습경기',v:'졸업생 방문'};
function schTieBody(S){ if(!S)return ''; const me=G.user, r=schRelPeek(S,me), A=schTieAlumni()[S.n]||{n:0,st:0,L:[]}, c=S.coach;
  const our=[schGave(S,me)?'장비 후원':'',schFarmOn(S,me)?'팜 지원':'',schTieDone(S,me,'c')?'클리닉':'',schTieDone(S,me,'p')?'연습경기':''].filter(Boolean);
  const top=schTieTop(S,3).map(x=>`${esc(tshort(x.tid))} <b>${x.r}</b>`).join(' · ');
  const btn=k=>{ const T=SCH_TIE[k], w=schTieWhy(S,me,k); return schTieDone(S,me,k)?`<span class="small muted">올해 ${T.n} 함</span>`:`<button class="btn small" data-a="${k==='c'?'schClinic':'schPrac'}" data-v="${esc(S.n)}"${w?` disabled title="${esc(w)}"`:''}>${T.n} ${money(T.cost)}</button>`; };
  const log=(S.tl||[]).slice(0,4).map(x=>`${x.y} ${esc(tshort(x.t))} ${esc(SCH_TIE_K[x.k]||'')}${x.who?' '+esc(x.who):''}`).join(' · ');
  return `<p class="small">우리 친분 <b>${r}</b> ${schRelLbl(r)}${our.length?` · 올해 ${esc(our.join(', '))}`:''}</p><div class="scm-bar"><i style="width:${r}%;background:${netCol(r)}"></i></div>
    <p class="small">가까운 구단 ${top}</p>
    <p class="small">프로 졸업생 ${A.n}명${A.st?` · 최근 수상 ${A.st}명(${A.L.slice(0,3).map(p=>`<button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>`).join(', ')})`:''}${c&&c.ob&&c.alma?` · 감독 ${esc(c.name)} 모교 출신 프로 OB`:''}</p>
    ${G.unemp?'':`<p class="row gap sct-act">${btn('c')}${btn('p')}<span class="small muted">올해 클리닉 ${schTieCnt(me,'c')}/${SCH_TIE.c.max} · 연습경기 ${schTieCnt(me,'p')}/${SCH_TIE.p.max}</span></p>`}
    ${log?`<p class="small muted">최근 교류 ${log}</p>`:''}`; }
const schTieHelp=()=>`친분은 장비 후원(+8), 팜 지원(+12), 코칭 클리닉(+${SCH_TIE.c.rel}, 모교 출신 코치면 +${SCH_TIE.c.rel+SCH_TIE.c.alum}), 2군 연습경기(+${SCH_TIE.p.rel}), 스카우트 방문·지명으로 천천히 오르고, 안 챙기면 해마다 조금씩 식습니다.\n클리닉: 11~2월, 2군 코치 한 명이 하루 지도. 한 해 ${SCH_TIE.c.max}곳. 다음 겨울 그 학교 선수 성장이 아주 조금 오릅니다.\n연습경기: 4~9월, 같은 지역 학교만. 한 해 ${SCH_TIE.p.max}곳. 그 학교 선수들을 한 번 더 봅니다.\n친분 ${SCH_TIE_CLOSE} 이상이면: 그 학교 선수 평가가 더 정확하고, 우리가 지명한 선수가 조금 더 반기고, 그 학교 출신 FA가 우리를 조금 더 좋게 보고, 해외 직행 설득에 감독이 거듭니다. 보장되는 것은 없습니다.\n모든 구단이 같은 규칙입니다.`;
function schTieCard(S){ return S?csec(`구단과의 관계 ${hiI(schTieHelp())}`,schTieBody(S)):''; } /* owner 12-03: body split out for the club page cards */
/* ===== 12-16 new game: league choice (프로 리그 default / 고교 리그) and the HS start (owner top priority). The HS start runs on the same
   take-mode (winter) world as the pro start; only the user's place differs (15_newgame claimTeam 'hs', 13c hsStartBegin). ===== */
const hsStartSchool=()=>UI.smode==='take'&&!UI.scn&&!UI.patchStart&&!UI.rsStart&&!UI.ovgmPick&&UI.hsPick&&UI.hsPick.n?UI.hsPick.n:null;
/* school rows read from the winter world (W.win) the start will use; read only, side RNG, G restored */
function hsStartRows(){ const W=UI.world&&UI.world.win; if(!W||!W.schools)return null; if(UI._hsRows&&UI._hsRows.w===W)return UI._hsRows.L;
  const G0=G; let L=null; try{ G=W; L=withRng(rngHash('hsPick',W.year),()=>hsPickRows()); }catch(e){ console.error(e); L=null; }finally{ G=G0; } UI._hsRows={w:W,L}; return L; }
const HSS_SORT={lv:'전력순',pr:'명성순',bud:'계좌순',n:'이름순'};
function startLgRow(){ const k0=UI.sLg==='hs'?'hs':'pro';
  return `<div class="slg-row"><span class="sdiff-l">리그</span><div class="sopt-seg">${[['pro','프로 리그'],['hs','고교 리그']].map(([k,l])=>`<button data-a="sLg" data-v="${k}" class="${k0===k?'on':''}" aria-pressed="${k0===k}">${l}</button>`).join('')}</div>${hiI(k0==='hs'?'고교 야구부 운영 이사로 시작합니다. 학교 계좌와 학부모 회비로 야구부를 꾸리고 감독·코치 계약, 시설, 동계 전지훈련, 중학생 영입을 정합니다. 경기와 기용은 감독이 합니다. 대회 성적과 제자들의 프로 지명으로 명성이 오르면 프로 구단의 단장 제의를 받아 옮겨 갈 수 있습니다. 리그와 선수는 프로 리그로 시작할 때와 같습니다.':'프로 구단 단장으로 시작합니다. 고교 리그를 고르면 고교 야구부 운영 이사로 시작합니다.')}</div>`; }
function hsStartList(){ if(UI.worldErr)return '<div class="note">리그를 만들지 못해 고교 리그로 시작할 수 없습니다. 처음 화면에서 다시 시도해 주세요.</div>';
  if(!UI.world){ ensureWorld(); return worldWaitView(); }
  const L=hsStartRows(); if(!L||!L.length)return '<div class="note">고교 목록을 불러오지 못했습니다.</div>';
  const f=Object.assign({a:'all',s:'lv'},UI.hsStF||{}), areas=[...new Set(L.map(x=>x.area))].sort((a,b)=>String(a).localeCompare(String(b),'ko'));
  const R0=L.filter(x=>f.a==='all'||x.area===f.a).sort((a,b)=>f.s==='n'?a.n.localeCompare(b.n,'ko'):(b[f.s]-a[f.s])||a.n.localeCompare(b.n,'ko'));
  const sel=(k,opts,l)=>`<select class="am-fsel" data-a="hsStF" aria-label="${l}">${opts.map(([v,t])=>`<option value="${k}:${esc(v)}"${f[k]===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
  const row=x=>`<button type="button" class="hss-row" data-a="hsStartPick" data-v="${esc(x.n)}"><b>${esc(x.n)}</b><span>${esc(x.area)}</span><span class="num">${x.lv}</span><span class="num">${x.pr} <small>${esc(x.pl)}</small></span><span class="num">${hsdM(x.bud)}</span><span class="hss-c">${x.coach?esc(x.coach)+(x.sty?` <small>${esc(x.sty)}</small>`:''):'-'}</span></button>`;
  return `<section class="card hss"><div class="hss-f"><span class="small muted">${R0.length}개교 ${hiI('전력: 지금 부원 전력. 명성: 대회 성적·프로 졸업생·지명으로 정해지며 신입생 영입과 후원에 들어갑니다. 계좌: 야구부 계좌 잔액(학부모 회비로 꾸립니다). 감독: 경기와 기용을 맡는 감독과 지도 성향. 전력과 계좌가 낮은 학교일수록 어렵습니다.')}</span><span class="hss-sel">${sel('a',[['all','모든 권역'],...areas.map(a=>[a,a])],'권역')}${sel('s',Object.entries(HSS_SORT),'정렬')}</span></div>
    <div class="hss-head" aria-hidden="true"><span>학교</span><span>권역</span><span>전력</span><span>명성</span><span>계좌</span><span class="hss-c">감독</span></div><div class="hss-list">${R0.map(row).join('')}</div></section>`; }
function hsProfileStart(n){ const x=(hsStartRows()||[]).find(r=>r.n===n);
  return `<div class="gut"><div class="wrap ovgm-prof">
    <button class="lnk tsback" data-a="tsGo" data-v="mode">← 학교 다시 고르기</button>
    <ol class="fdset" aria-label="고교 운영 이사 시작 순서"><li class="done"><b>① 학교</b><span>${esc(n)}</span></li><li class="on"><b>② 단장 소개</b><span>이름 정하고 시작</span></li></ol>
    <h2 class="ts-h">${esc(n)} 야구부 운영 이사${x?` <small class="muted">${esc(x.area)} · 전력 ${x.lv} · 명성 ${x.pr}</small>`:''}</h2>
    ${!UI.world&&UI.worldBusy?'<p class="small" role="status">리그를 준비하고 있습니다. 시작을 누르면 준비가 끝난 뒤 바로 부임합니다.</p>':''}
    <section class="card">${gpForm('gpStart',UI.gpWait&&!UI.world?'준비되면 바로 시작(대기 중)':'이 이사로 시작')}</section>
  </div></div>`; }
/* home: the school a HS director runs (hsMode), above the pro offers card */
function hsHomeCard(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return ''; const L=G.amL&&G.amL.y===G.year?G.amL:null, rec=L?hsDirRec(L,J.n):null, pr=hsPrestige(J.n);
  return `<section class="card hero hs-home"><div class="eyebrow">고교 운영 이사</div><div class="row between wrap"><h2 class="sec">${esc(J.n)} 야구부 <small class="muted">${esc(S.area)} · 전력 ${S.lv}</small></h2><button class="btn primary" data-a="hsdGo" data-v="fin">운영 이사 화면</button></div>
    <dl class="tsum"><div><dt>계좌</dt><dd class="num ${J.bud<0?'bad':''}">${hsdM(J.bud)}</dd></div><div><dt>학부모 불만</dt><dd class="num ${J.dis>=75?'bad':''}">${J.dis}</dd></div><div><dt>학교 명성</dt><dd class="num">${pr} <small>${esc(hsPrestigeLbl(pr))}</small></dd></div><div><dt>올해</dt><dd>${rec?`${rec[0]}승 ${rec[1]}패${rec[2]?` ${rec[2]}무`:''}`:'개막 전'}</dd></div></dl></section>`; }
Object.assign(A,{
  sLg(v){ UI.sLg=v==='hs'?'hs':null; UI.hsPick=null; render(); },
  hsStF(v){ const s=String(v), i=s.indexOf(':'), k=s.slice(0,i), x=s.slice(i+1); if(k!=='a'&&k!=='s')return; UI.hsStF=Object.assign({a:'all',s:'lv'},UI.hsStF||{},{[k]:x}); render(); },
  hsStartPick(v){ if(!UI.title||!(hsStartRows()||[]).some(x=>x.n===v))return; UI.smode='take'; UI.hsPick={n:v}; UI.ovgmPick=null; UI.ovgmLeague=''; UI.scn=null; UI.weakS=false; UI.shuffleS=false; UI.shufflePreview=null;
    UI.pickT=0; UI.gp=UI.gp||gpDefault(); UI.gpMsg=''; UI.sstep='prof'; render(); window.scrollTo(0,0); },
  hsdTake(v){ const e=hsDirTake(v); toast(e||`${v} 야구부 운영 이사가 되었습니다.`); UI.it=UI.it||{}; UI.it.amhub='dir'; save(); render(); },
  hsdApp(v){ const r=hsDirApply(v); if(r.ok){ toast(`${v} 야구부 운영 이사가 되었습니다.`); UI.it=UI.it||{}; UI.it.amhub='dir'; } else toast(r.msg||'지원할 수 없습니다.'); save(); render(); },
  hsdF(v){ const [k,x]=String(v).split(':'); UI.hsdF=Object.assign({},HSD_F0,UI.hsdF||{},{[k]:x}); render(); },
  hsdGo(v){ UI.amSch=null; UI.amP=null; A.go('league:am'); UI.it=UI.it||{}; UI.it.amhub='dir'; UI.it.hsd=v||'fin'; render(); }, /* inbox 고교 야구부 empty state -> school pages */
  hsNoPro(){ hsNoProSet(!G.hsNoPro); toast(G.hsNoPro?'프로 구단 단장 제의를 받지 않습니다.':'프로 구단 단장 제의를 다시 받습니다.'); save(); render(); },
  hsdQuit(){ const e=hsDirQuit(); toast(e||'운영 이사에서 물러났습니다.'); save(); render(); },
  hsdHire(v){ const e=hsDirHire(v); toast(e||'감독을 선임했습니다.'); save(); render(); },
  hs3Task(v,el){ const err=hs3Set(el.dataset.v,v); if(err)toast(err); else save(); render(); },
  hspSel(v){ const J=hsDir(); if(!J)return; const s=String(v), i=s.indexOf(':'), k=s.slice(0,i); let x=s.slice(i+1); if(k==='ace')x=+x; if(!HSP_OPT[k]||!HSP_OPT[k].includes(x))return; if(!UI.hspAsk||UI.hspAsk.n!==J.n)UI.hspAsk={n:J.n,v:{}}; UI.hspAsk.v[k]=x; render(); },
  hspGo(){ const J=hsDir(); if(!J)return; const r=hspPropose(Object.assign({},amPol(J.n),UI.hspAsk&&UI.hspAsk.n===J.n?UI.hspAsk.v:{})); if(r.err){ toast(r.err); return; } UI.hspAsk=null; toast(r.msg); save(); render(); },
  hsdFee(v){ const e=hsdSetFee(v); if(e)toast(e); save(); render(); },
  hsdAst(v){
    const s=hsDirSchool(), plan=hsoCountPlan(s,+v);
    UI.hsoCount=null;
    if(plan.why)toast(plan.why);
    else if(plan.list.length)UI.hsoCount={n:s.n,d:G.day,count:+v,key:plan.key};
    render();
  },
  hsdAstCancel(){ UI.hsoCount=null; render(); },
  hsdAstConfirm(){
    const p=UI.hsoCount; UI.hsoCount=null;
    if(!p||p.n!==hsDir()?.n||p.d!==G.day||UI.it?.amhub!=='dir'||(UI.it.hsd||'fin')!=='fin')return render();
    const w=hsdSetAst(p.count,p.key);
    if(w)toast(w);else save();
    render();
  },
  hsdCampB(v){ const e=hsdCamp(v,'bud'); toast(e||'전지훈련을 정했습니다(학교 부담).'); save(); render(); },
  hsdCampL(v){ const e=hsdCamp(v,'lev'); toast(e||'전지훈련을 정했습니다(학부모 분담).'); save(); render(); },
  hsdRenew(v){ const e=hsnAnswer('hsdRenew',v); toast(e||(String(v)==='1'?'재계약에 합의했습니다.':'감독과 결별했습니다. 코치가 감독 대행을 맡습니다.')); save(); render(); },
  hsdApply(v){ const e=hsdApply(v); toast(e||'교육청·지자체에 지원을 신청했습니다.'); save(); render(); },
  hsdFund(v){ const e=hsdFund(v); toast(e||'동문 모금을 시작했습니다.'); save(); render(); },
  hsdOff(v){ const y=String(v).split(':')[1]; const e=hsnAnswer('hsdOff',v); toast(e||(y==='1'?'제안을 받아들였습니다.':'제안을 거절했습니다.')); save(); render(); },
  hsdVisit(v){ const e=hsdMsVisit(v); toast(e||'선수와 부모를 만났습니다.'); save(); render(); },
  hsdWaive(v){ const e=hsdMsOffer(v); if(e)toast(e); save(); render(); },
  hsdTr(v){ const e=hsdTransfer(+v||v); toast(e||'전학이 승인됐습니다. 6개월 뒤부터 경기에 나갑니다.'); save(); render(); },
  schFarm(v){ const e=schFarm(v); toast(e||`${v} 팜 지원을 시작했습니다.`); save(); render(); },
  schClinic(v){ toast(schClinic(v)); save(); render(); },
  schPrac(v){ toast(schPractice(v)); save(); render(); },
  hsfPlan(v){ const [f,h]=String(v).split(':'); const e=hsfSetPlan(f,+h); toast(e||`훈련 계획: ${HSF_TP[f]?HSF_TP[f].n:''}${+h?' 고강도':''}`); save(); render(); },
  hsqFo(v){ const s=String(v), i=s.lastIndexOf(':'); const e=hsqSetFo(s.slice(0,i),s.slice(i+1)); if(e)toast(e); save(); render(); },
  hsqGF(v){ const [g,f]=String(v).split(':'); if(!g)return; const e=hsqSetGrpFo(g,f||''); toast(e||`${HSQ_GRP[g]} 전원: ${HSQ_FO[f||''].n}`); save(); render(); },
  hsqTalk(v){ const e=hsqTalk(v); toast(e||'면담했습니다. 기분 +8, 충성 +3.'); save(); render(); },
  hsqTro(v){ const s=String(v), i=s.lastIndexOf(':'), k=s.slice(i+1); const e=hsnAnswer('hsqTro',s); toast(e||(k==='1'?'설득했습니다. 남기로 했습니다.':'전학을 허락했습니다.')); save(); render(); },
  hsqTri(v){ const s=String(v), i=s.lastIndexOf(':'), k=s.slice(i+1); const e=hsnAnswer('hsqTri',s); toast(e||(k==='1'?'전입을 받았습니다. 6개월 뒤부터 공식 경기에 나갑니다.':'전입 문의를 거절했습니다.')); save(); render(); },
  hsqPg(v){ const e=hsqPgBook(v); toast(e||'친선경기를 잡았습니다.'); save(); render(); },
  hsqPgX(v){ const e=hsqPgCancel(String(v)); toast(e||'친선경기를 취소했습니다. 경비를 돌려받았습니다.'); save(); render(); },
  hsfAdmit(v){ const e=hsfWoAdmit(v); toast(e||'입부를 허락했습니다.'); save(); render(); },
  hsiPick(v){ const e=hsiPick(v); if(e)toast(e); save(); render(); },
  hsiOk(){ const e=hsiConfirm(), J=hsDir(), Q=hsiQI(), w=!e&&J&&Q?hsiWaitL(J.n,Q.y).length:0; toast(e||'입부할 신입생을 확정했습니다.'+(w?` ${w}명은 다른 학교 정원이 차서 미배정(다른 학교 정원 대기)입니다.`:'')); save(); render(); },
  hsfPlanM(v){ const [k,f,h]=String(v).split(':'); const e=hsfPlanSet(+k,f,+h); if(e)toast(e); save(); render(); },
  hsMon(){ if(UI.advRun){ A.advStop(); return; } if(!hsDir())return A.adv('event'); const T=hsdNextM1(), d0=G.day; return advRunStart(hsMonthSteps(T),paused=>{ const stp=!G.live&&G.stops.length>0; if(stp){ closeSheets(); stopsOpen(); } save(); render(); if(!paused&&G.day<T)toast(`${dmd(G.day)}에 멈췄습니다. 확인할 소식이 있습니다.`); else if(!paused&&G.day>d0)toast(`${dmd(G.day)}입니다.`); }); },
  hsfAns(v){ const e=hsnAnswer('hsfAns',v); toast(e||'정했습니다.'); save(); render(); },
  lcalHb(v){ const e=lcalHbAns(v); toast(e||(String(v)==='1'?'현충일 호국보훈 유니폼을 준비합니다.':'평소 유니폼으로 치릅니다.')); save(); render(); }
});
Object.assign(GUARD,{
  hsdTake(v){ if(hsDirWhy(v))return null; const S=schList()[v]; return {head:'고교 운영 이사',kind:'경력',noMail:true,subj:`${v} 야구부 운영 이사를 맡을까요?`,ok:'부임',no:'취소',lines:[`전력 ${S.lv} · 감독 ${S.coach?S.coach.name:'-'} · 계좌 ${money(hsdSeed(S))} · 회비 월 ${schFeeOf(S)}만 원`,'학부모 회비로 감독·코치 연봉과 운영비를 냅니다.',(G.hsNoPro?'프로 구단 단장 제의 받지 않기가 켜져 있어 프로 제의는 오지 않습니다(설정에서 끌 수 있습니다).':'프로 단장 제의는 계속 받습니다. 프로로 가면 학교를 떠나고, 감독·시설·계좌는 학교에 남습니다.')]}; },
  hsdApp(v){ if(hsDirAppWhy(v)||hsdInvited(v))return null; const S=schList()[v]; if(!S)return null; const p=Math.round(hsDirOdds(v)*100); return {head:'고교 운영 이사',kind:'경력',noMail:true,subj:`${v} 야구부 운영 이사에 지원할까요?`,ok:'지원',no:'취소',lines:[`합격 가능성 ${p}% · 전력 ${S.lv} · 학교 명성 ${hsPrestige(v)} · 계좌 ${money(hsdSeed(S))}`,`거절되면 ${HSD_COOL}일 동안 이 학교에 다시 지원할 수 없습니다.`]}; },
  hsdQuit(){ const J=hsDir(); if(!J)return null; return {head:'고교 운영 이사',kind:'경력',noMail:true,subj:`${J.n} 운영 이사에서 물러날까요?`,ok:'사임',no:'취소',lines:['계좌는 학교에 두고 떠납니다. 진행 중인 영입·시설 사업은 멈춥니다.']}; }
});
