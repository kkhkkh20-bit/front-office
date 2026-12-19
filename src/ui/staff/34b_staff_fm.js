/* The job list is the primary workspace. Put the three league comparisons
   and supporting rosters in a separate, independently scrollable column. */
const sfStars=k=>`<span class="sf-st">${'★'.repeat(k)}<i>${'★'.repeat(Math.max(0,5-k))}</i></span>`;
/* 리그 비교: 항목마다 한 줄. 막대 길이는 리그 10개 구단 중 순위(1위가 가장 김), 오른쪽에 우리 값과 순위. low=true면 낮을수록 좋음 */
/* 행마다 r.low(낮을수록 좋음)·r.f(값 표시)를 따로 줄 수 있다(데이터 허브: 득점·실점이 한 칸에) */
const sfRk=(r,low)=>[...r.all].sort((a,b)=>low?a-b:b-a).indexOf(r.v)+1;
function sfChart(title,rows,lo,hi,fmt,low,detail){
  const values=r=>r.all.filter(Number.isFinite), counts=[...new Set(rows.map(r=>values(r).length))];
  const legend=counts.length===1&&counts[0]>0?`리그 ${counts[0]}개 구단 중 순위`:'항목별 기록이 있는 구단 중 순위';
  return `<section class="sf-cmp"><h3>${title}</h3><div class="sf-rows">${rows.map(r=>{
    const lw=r.low??low,f=r.f||fmt||(v=>Math.round(v)),all=values(r),n=all.length,known=Number.isFinite(r.v),rk=known?sfRk({all,v:r.v},lw):0;
    const own=known?f(r.v):'—',top=Math.min(3,Math.floor(n/2));
    const peers=rk?all.filter(v=>v===r.v).length:0, cls=rk&&n>1&&peers<n?(rk<=top?'good':rk>=n+1-top?'bad':''):'';
    const rank=rk?`${peers>1?'공동 ':''}${rk}위`:known&&n?'비교 대상 외':'순위 미확인';
    const hint=`${r.l}: 우리 ${known?own:'기록 없음'}${n?` · 리그 ${lw?'최소':'최고'} ${f(lw?Math.min(...all):Math.max(...all))} · 평균 ${f(avg(all))}`:''}`;
    return `<div class="sf-r" title="${esc(hint)}"><span>${esc(r.l)}</span><div class="sf-trk"><i class="${cls}" style="width:${rk?Math.round((n+1-rk)/n*100):0}%"></i></div><b>${own}</b><em class="${cls}">${rank}</em></div>`;
  }).join('')}</div><p class="sf-leg">막대는 ${legend}${low?' · 낮을수록 좋음':rows.some(r=>r.low)?' · 실점류는 적을수록 높은 순위':''}</p>${detail||''}</section>`;
}
function sfSummary(title,entries,actions,body){
  return `<section class="sf-summary"><header class="ui-bar"><h3>${title}</h3><div class="ui-tools">${actions}</div></header>
    <dl class="sf-counts">${entries.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>${body}</section>`;
}
function coachGradeHelp(){ const C=coachesOf(G.user), grade=coachGrade(G.user); const value=(c,k)=>`<span title="${c?'개인 기본 '+dv(c[k])+' · 합류 후 '+dv(effC(c,G.user,k,1)):'빈자리 기준'}">${dv(effC(c,G.user,k))}</span>`;
  return `<details class="coach-grade-help"><summary>비교 수치 계산 기준·보직별 현재 값</summary><div class="coach-grade-explanation">위 그래프와 명단은 같은 척도를 씁니다. 분야마다 코치 전원이 아니라 그 분야를 맡은 보직만 평균 냈습니다. 화면 숫자를 그대로 평균한 값과는 조금 다를 수 있습니다. 막대 길이는 능력치가 아니라 리그 순위입니다.</div><div class="tw"><table><thead><tr><th>분야</th><th>현재 값</th><th>평균에 포함한 보직·현재 수치</th></tr></thead><tbody>${Object.entries(COACH_GRADE).map(([key,{l,ks,k}])=>`<tr><th>${l}</th><td>${dv(grade[key].v)}</td><td>${ks.map(r=>`${CROLE[r].l} ${value(C[r],k)}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div><div class="coach-grade-explanation">지도는 경기력을, 육성은 성장 속도를 돕습니다. 감독 사단이면 +6, 고집 센 감독일 때 사단 밖 코치는 -2가 화면 숫자로 바꾸기 전에 붙습니다. 빈자리·해외 연수 중·다음 시즌 합류 전 보직은 ${dv(45)}로 칩니다. 명단의 현재 값도 같은 기준이고, 합류 후 값은 숫자 설명에서 볼 수 있습니다. 선수별 실제 성장은 담당 분야와 1·2군 출전 비율에 따라 달라서 이 평균과 같지 않습니다.</div></details>`; }
/* owner 12-08: a post name selects the post (UI.sfPost); the row below shows every coaching ability, the ones the post uses highlighted
   (CDOM: 지도 = 그 능력 평균 80% + 데이터 분석 20%, 육성 = 그 능력 평균 50% + 유망주 육성 50%, coachSync). A vacant post lists the abilities it looks for */
function sfPostBtn(k){ return `<button class="sf-post" data-a="sfPost" data-v="${k}" aria-pressed="${UI.sfPost===k}" title="이 보직이 쓰는 능력 보기">${CROLE[k].l}</button>`; }
function sfPostAb(k,c){ const D=CDOM[k]||[], sub=['ana','yng'].filter(x=>!D.includes(x)), a=c?coachUiAb(c):null, ks=[...new Set([...(coachMedRole(k)?COACH_MED_KEYS:[]),...D,...sub,...(a?Object.keys(a).filter(coachAbLabel):[])])];
  return `<tr class="sf-abx"><td colspan="6"><div class="sf-ab"><b class="small">${CROLE[k].l}${c?'':' · 공석'}</b>${ks.map(x=>`<span class="${D.includes(x)?'dom':sub.includes(x)?'sub':''}"><i>${esc(coachAbLabel(x)||x)}</i>${a?coachAbChip(x,a[x]):''}</span>`).join('')}</div><p class="small muted" style="margin:4px 0 0">강조한 능력이 이 보직의 지도·육성을 정합니다: 지도 = 강조 능력 평균 80% + 데이터 분석 20%, 육성 = 강조 능력 평균 50% + 유망주 육성 50%(사단·궁합 보정 전).</p></td></tr>`; }
/* owner 12-08: 2군 코치진 구성을 퓨처스 감독에게 위임 (89c cvac2Set). Off by default */
function cvac2Row(){ const on=cvac2On(), all=autoOn('cvac'), fm=cvac2Mgr(), n=CKEYS.filter(k=>CROLE[k].g===2&&k!=='fm'&&!coachesOf(G.user)[k]).length;
  const tip=`켜면 2군 감독이 2군·잔류군 공석(2군 감독 자리 제외)을 AI 구단과 같은 기준으로 채웁니다: 코치 시장 후보 가운데 연봉 여력 안에서 지도+육성이 가장 높은 코치와 1~3년 계약. 2군 감독이 공석이거나 연수 중·합류 전이면 멈춥니다.`;
  return `<div class="cv2" title="${esc(tip)}"><label><input type="checkbox" data-a="cvac2" ${on?'checked':''}> 2군 코치진 구성을 퓨처스 감독에게 위임</label><span class="small muted">${all?'운영팀이 코치 빈자리 전체를 맡는 중':!fm?`${esc(cvac2Wait())}: 위임 멈춤`:`${esc(fm.name)} 2군 감독${n?` · 2군 공석 ${n}곳`:''}`}</span></div>`; }
function staffFM(){ const tids=G.teams.map(t=>t.id), C=coachesOf(G.user), m=G.mgr[G.user];
  /* 코치진 */
  const CG=tids.map(t=>coachGrade(t)), me=CG[tids.indexOf(G.user)], K=[['bat','타격'],['pit','투수'],['run','주루'],['def','수비'],['dev1','1군 육성'],['dev2','2군 육성']];
  const cRows=K.map(([k,l])=>({l,v:me[k].v,all:CG.map(g=>g[k].v)}));
  const nC=CKEYS.filter(k=>C[k]).length;
  const counts=[1,2].map(g=>{
    const group=CKEYS.filter(k=>CROLE[k].g===g);
    return `${g===1?'1군':'2군·잔류'} ${group.filter(k=>C[k]).length}/${group.length}명`;
  }).join(' · ');
  const roles=CKEYS.filter(k=>!C[k]).concat(CKEYS.filter(k=>C[k]));
  const jobRow=k=>{
    const c=C[k], label=sfPostBtn(k), sel=UI.sfPost===k;
    const details=sel?sfPostAb(k,c):'';
    if(!c)return `<tr class="miss${sel?' sel':''}"><td><b class="vac">공석</b></td><td>${label}</td><td colspan="3">${esc(CROLE[k].d)}${sq3CoachTxt(k)}</td><td><button class="btn" data-a="coachFind" data-v="${k}">채용</button></td></tr>${details}`;
    const tag=c.sisAway>G.day?tpill('연수 중','','warn'):coachDuty(c)==='pending'?tpill((c.jy||c.cs)+' 합류 전',coachJoinNote(c),'acc'):m&&c.clan===m.id?'<span class="pill good">사단</span>':'';
    const score=key=>`<td title="개인 기본 ${dv(c[key])} · 합류 후 ${dv(effC(c,G.user,key,1))}${staffPending(c)?' · '+esc(coachJoinNote(c)):''}">${rchip(coachShowV(c,G.user,key))}</td>`;
    return `<tr class="${sel?'sel':''}">
      <td><button class="ui-person-hit" data-a="sfCoach" data-v="${k}">${staffIdentity(c,{tag,meta:ageT(c)})}</button></td>
      <td>${label}${sq3CoachTxt(k)?`<div class="small muted sq3-cov">${sq3CoachTxt(k).slice(3)}</div>`:''}${coachStudySummary(c)}</td>
      ${score('sk')}${score('dv')}
      <td class="sf-salary"><div class="sf-contract-line"><div>${money(c.sal)}<small>${c.yrs!=null?ctLeftTxt(c):'-'}</small></div>${stRenewCell('c:'+k+':'+c.id,c)}</div></td>
      <td><div class="st-abs"${coachMedRole(k)?` data-coach-med="${k}"`:''}>${coachSpecialties(c)}</div></td>
    </tr>${details}`;
  };
  const boss=m?`<tr><td><button class="ui-person-hit" data-a="go" data-v="staff:mgr">${staffIdentity(m,{face:{persona:'mgr',pid:m.id,name:m.name,age:m.age,team:G.user},meta:m.age?ageT(m):'감독'})}</button></td>
    <td>감독</td><td colspan="2">${esc(mgrType(m).n)}</td><td class="sf-salary"><div class="sf-contract-line"><div>${money(m.sal||0)}<small>${m.yrs!=null&&!m.interim?ctLeftTxt(m):'-'}</small></div>${m.interim?'':stRenewCell('m:'+m.id,m)}</div></td><td><div class="st-abs">${MGR_AB.map(([l,k])=>`<span class="st-ab"><i>${l}</i>${rchip(m[k])}</span>`).join('')}</div></td></tr>`:'';
  const players=pcOf(G.user).map(({p,r})=>`<tr><td><button class="ui-person-hit" data-a="player" data-v="${p.id}">${staffIdentity(p,{face:p,meta:ageT(p)})}</button></td><td>보조 ${r.isP?'투수':'타격'}코치</td><td>${rchip(r.sk)}</td><td>${rchip(r.dv)}</td><td>${money(r.sal)}</td><td>플레잉코치</td></tr>`).join('');
  const clan=m?Object.values(C).filter(c=>c&&c.clan===m.id).length:0;
  const coachT=`<section class="sf-c sf-primary">
    <header class="ui-bar"><h2>코치진 ${nC}/${CKEYS.length}명</h2><span class="sf-meta">${counts} · 연봉 ${money(coachSal(G.user))}</span>
      ${hiI('이름을 누르면 보직 관리, 보직을 누르면 직무에 필요한 능력이 열립니다. '+ratingKey())}
      <div class="ui-tools">${ratingGuide()}<button class="btn" data-a="sfCards">보직 관리</button></div></header>
    <div class="sf-admin">
      <div>${sq3Line()}<span class="sf-meta">${m?'감독 사단 '+clan+'명':'감독 공석'}${nC<CKEYS.length?' · 코치 공석 '+(CKEYS.length-nC)+'곳':''}</span></div>
      <div>${cvac2Row()}</div>
    </div>
    ${stRenewAllBar()}
    <div class="sf-tw ui-scroll"><table class="sf-t sf-coaches" aria-label="보직별 코치진">
      <thead><tr><th>이름</th><th>보직</th><th>지도</th><th>육성</th><th>연봉·계약</th><th>보직 핵심 능력</th></tr></thead>
      <tbody>${boss}${roles.map(jobRow).join('')}${players}</tbody>
    </table></div></section>`;
  const comparison=sfChart('코치진 비교',cRows,40,80,dv,false,coachGradeHelp());
  /* 스카우트·전력분석 */
  const L=stInit(), scOf=t=>t===G.user?G.scouts:((L[t]||{}).sc||[]), anOf=t=>t===G.user?anaList():((L[t]||{}).an||[]);
  const sk=a=>a.length?avg(a.map(s=>s.skill||0)):0;
  const sRows=[{l:'스카우트 수',v:G.scouts.length,all:tids.map(t=>scOf(t).length)},{l:'스카우트 실력',v:sk(G.scouts),all:tids.map(t=>sk(scOf(t)))},...['opp','trk','vid'].map(r=>({l:AROLE[r].l.replace(' 데이터',''),v:anaPow(r,G.user),all:tids.map(t=>anaPow(r,t))}))];
  const A=anaList(), reg=[...new Set(G.scouts.map(s=>s.role==='intl'?'해외':s.region||'국내'))];
  const staffLine=(s,sc)=>{
    const role=sc?staffJob(s,'scout'):AROLE[s.role].l;
    const face={persona:'staff',pid:s.id,role:sc?'scout':'ana',name:s.name,age:s.age,team:G.user};
    return `<div class="sf-support-row"><button class="ui-person-hit" data-a="person" data-v="${sc?'sc':'an'}:${s.id}">${staffIdentity(s,{face,role})}</button>
       <span>${sfStars(s.skill||0)}<small>${money(s.sal)}</small></span>${sc?`<small>고향 ${esc(scHomeTxt(s))}</small>`:''}</div>`;
  };
  const scouts=sfSummary('스카우트·전력분석',[
    ['스카우트',scCount()+'/'+scoutMax()+'명'],['분석원',A.length+'/'+ANA_MAX+'명'],
    ...[['am','아마추어'],['pro','프로'],['intl','해외']].map(([k,l])=>[l,G.scouts.filter(s=>(s.role||'am')===k).length+'명']),
    ...['opp','trk','vid'].map(k=>[AROLE[k].l,A.filter(a=>a.role===k).length+'명'])
  ],`${hiI(anaRuleTxt())}${scCount()<scoutMax()?'<button class="btn" data-a="smkGo" data-v="sc">채용</button>':''}`,
    `<p class="small muted">담당 지역 ${reg.length?esc(reg.join(', ')):'없음'}</p>${G.scouts.map(s=>staffLine(s,true)).join('')}${A.map(s=>staffLine(s,false)).join('')}`);
  const scoutChart=sfChart('스카우트·전력분석 비교',sRows,0,Math.max(6,...sRows.flatMap(r=>r.all)),v=>(Math.round(v*10)/10).toString());
  /* 의무·부상 */
  const injN=t=>Object.values(G.players).filter(p=>p.team===t&&!(p.joinY>G.year)&&p.injOut>0).length /* 상무 복무 부상자도(검수 11-09zy) */, hyOf=t=>Object.values(G.players).flatMap(p=>(p.injHist||[]).filter(x=>x.y===G.year&&injTm(p,x)===t)), injY=t=>hyOf(t).length, injD=t=>sum(hyOf(t).map(x=>x.days||0)); /* 차출 중 재활 선수 포함, 부상은 다친 때 구단으로(검수 11-09t) */
  const iRows=[{l:'지금 부상자',v:injN(G.user),all:tids.map(injN)},{l:'올해 부상 건수',v:injY(G.user),all:tids.map(injY)},{l:'올해 이탈 일수',v:injD(G.user),all:tids.map(injD)}];
  const IL=injNowList(), H=HOSP[G.med.hosp]||HOSP.none;
  const inT=`<div class="sf-tw"><table class="sf-t"><thead><tr><th>선수</th><th>포지션</th><th>상태</th></tr></thead><tbody>${IL.length?IL.map(x=>`<tr><td><button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button>${x.p.e1?'':' <span class="small muted">2군</span>'}</td><td>${esc(posLabel(x.p))}</td><td class="wrap ${x.st==='out'?'bad':''}">${esc(x.t)}</td></tr>`).join(''):'<tr><td colspan="3" class="muted">지금 부상자가 없습니다.</td></tr>'}</tbody></table></div>`;
  const HY=Object.values(G.players).flatMap(p=>(p.injHist||[]).filter(x=>x.y===G.year&&injTm(p,x)===G.user).map(x=>({p,x}))).slice(-12).reverse();
  const hyT=HY.length?`<h3 class="sf-sub">올해 부상 이력 <em>${HY.length}건</em></h3><table class="sf-t"><tbody>${HY.map(({p,x})=>`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button></td><td>${esc(posLabel(p))}</td><td>${x.k?esc(injName(x.k)):'부상'}</td><td>${x.days}일</td></tr>`).join('')}</tbody></table>`:'';
  const medical=sfSummary('의무·부상',[
    ['부상 방지',esc(PREV[G.med.prev].l)+' '+G.med.prev+'/'+(PREV.length-1)],['제휴 병원',esc(H.name)],
    ['지금 부상자',IL.filter(x=>x.st==='out').length+'/'+playersOf(G.user).length+'명'],['실전 회복 중',IL.filter(x=>x.st==='rec').length+'명']
  ],`${hiI(H.d+' 부상 방지 단계가 높을수록 부상이 덜 납니다.')}<button class="btn" data-a="go" data-v="staff:med">부상 관리</button>`,
    `<div class="sf-tw">${inT.replace(/^<div class="sf-tw">|<\/div>$/g,'')}${hyT}</div>`);
  const injuryChart=sfChart('부상 비교',iRows,0,Math.max(4,...iRows.flatMap(r=>r.all)),null,true);
  return `<div class="sf ws-own sf-station">${coachT}<aside class="sf-support ui-scroll" aria-label="리그 비교와 지원 인력">
    ${comparison}${scoutChart}${injuryChart}${scouts}${medical}</aside></div>`; }
/* PC 의료 센터(FM '의료 센터 기본 정보'처럼): 위 요약 문장, 가운데 위험 평가 표(경기 중 부상 확률 계산과 같은 요인), 아래 지금 부상·최근 복귀, 오른쪽 부상 방지·병원 */
function medRisk(p){ return injRiskOf(p); } /* 12-11 stage 2: pregame relative index (46e_inj_risk) */
/* 12-11 stage 2, phone medical page: first-team players at 높음+ with the rest button (the PC page has the full 위험 평가 table) */
function injRiskCard(){ let L=[]; try{ L=injRiskList(G.user,2).slice(0,6); }catch(e){ console.error(e); return ''; } if(!L.length)return '';
  const TL=['낮음','보통','높음','매우 높음'];
  return csec(`${INJR_LABEL} <em>${L.length}명</em>`,`<div class="ir-list">${L.map(x=>`<div class="ir-r"><div class="ir-m"><button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button> <span class="small muted">${esc(posLabel(x.p))}</span><div class="small"><b class="${x.t>=3?'bad':'warn'}">위험 ${TL[x.t]}</b> · ${esc(injRiskWhy(x).slice(0,2).join(' · ')||'기본 위험이 큼')}</div></div><button type="button" class="btn sm" data-a="medRest" data-v="${x.p.id}">이번 주 휴식</button></div>`).join('')}</div>`,`<span class="small muted">${INJR_SCOPE}</span>`); }
function medRecentBack(){ const bkD=x=>x.bk??(x.d+x.days);return ownedOf(G.user).flatMap(p=>(p.injHist||[]).filter(x=>medReturnRecorded(p,x)&&bkD(x)<=G.day&&G.day-bkD(x)<=30&&!(p.injOut>0)).map(x=>({p,x}))).sort((a,b)=>bkD(b.x)-bkD(a.x)); }
function medArtSummary(){ const n=injNowList().filter(x=>x.st==='out').length, back=new Set(medRecentBack().map(x=>x.p.id)).size;
  return `<div class="med-art-summary">${[['med_screening','상태 평가','피로·투수 부하 점검'],['med_rehab','치료·재활',`부상 ${n}명`],['med_return_bullpen','최근 복귀',`30일 내 ${back}명`]].map(([id,t,d])=>`<figure>${opsPhoto(id,'',true)}<figcaption><b>${t}</b><span>${d}</span></figcaption></figure>`).join('')}</div>`; }
function medFM(){ const ps=playersOf(G.user).filter(p=>!p.ys&&!(p.injOut>0)), R=ps.map(medRisk), act1=new Set(actOf(G.user));
  const tier=injRiskTier, TL=['낮음','보통','높음','매우 높음'], TC=['good','','warn','bad'];
  const why=x=>injRiskWhy(x).slice(0,2).join(' · ')||(tier(x.v)>=2?'나이·포지션 기본 위험이 리그 평균보다 큼 · 휴식일을 늘리세요':'특이 요인 없음'); /* Codex review 12-02: high risk with no listed factor read as a contradiction */
  const hi=R.filter(x=>tier(x.v)>=2), top=R.filter(x=>x.p.e1||tier(x.v)>=2).sort((a,b)=>b.v-a.v).slice(0,Math.max(14,hi.length)); /* 위험 높은 선수는 모두 표에(플레이 테스트 3차: 의사 소견 17명 · 표 14명) */
  const word=(v,a,b)=>v>=b?'높음':v>=a?'보통':'낮음';
  const rows=top.map(x=>{ const t=tier(x.v), h=seasonTotal(x.p,G.year,'1군'); return `<tr><td><div class="md-p">${avImg(x.p,true)}<div><button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button><span>${esc(posLabel(x.p))} · ${x.p.age}세${x.p.e1?'':' · 2군'}</span></div></div></td>
    <td>${h?h.g:0}경기</td><td><b class="${(x.p.fat||0)>=60?'warn':''}">${word(x.p.fat||0,35,60)}</b><i class="md-bar"><u style="width:${Math.round(clamp(x.p.fat||0,0,100))}%"></u></i></td>
    <td class="${x.f.inj>=1.6?'warn':x.f.inj<=.6?'good':''}">${x.f.inj>=2?'매우 잦음':x.f.inj>=1.6?'잦은 편':x.f.inj<=.6?'튼튼함':'보통'}</td>
    <td>${x.p.isP?`팔 부하 ${Math.round((x.arm||0)*100)}%${x.cd?` · ${x.cd}연투`:''}`:'-'}</td>
    <td><div class="md-risk r${t}"><b>부상 위험 ${TL[t]}</b><span>${esc(why(x))}</span>${act1.has(x.p)&&t>=1?(fatigueWeekRest(x.p,G.day+1)?'<span class="small muted">이번 주 휴식 중</span>':`<button type="button" class="btn sm" data-a="medRest" data-v="${x.p.id}">이번 주 휴식</button>`):''}</div></td></tr>`; }).join('');
  const ML=injNowList(), IL=ML.filter(x=>x.st==='out').map(x=>x.p), RC=ML.filter(x=>x.st==='rec') /* 공통 의무 명단과 같은 대상(육성·상무·대표팀 차출 재활 선수, 검수 11-09zy) */, sev=d=>d>=60?3:d>=21?2:d>=8?1:0, SN=['경미','가벼움','보통','심각'], SC=['','','warn','bad'];
  const cnt=[0,1,2,3].map(i=>IL.filter(p=>sev(p.injOut)===i).length);
  const bkD=x=>x.bk??(x.d+x.days); /* 실제 복귀일·해를 넘긴 부상도 같은 기준으로 */ const back=medRecentBack(), returned=new Set(back.map(x=>x.p.id)).size;
  const tids=G.teams.map(t=>t.id), yc=t=>sum(Object.values(G.players).map(p=>(p.injHist||[]).filter(x=>x.y===G.year&&injTm(p,x)===t).length)) /* 다친 때 구단으로 센다: 트레이드로 보내도 빠지지 않게(검수 11-09t) */, lg=avg(tids.map(yc)), me=yc(G.user);
  const head=`<section class="card md-sum">${opsPhoto('med_screening','ops-med-photo',true)}<button class="md-doc lnk" data-a="person" data-v="doc">${avImg({persona:'staff',pid:teamDoc().id||'doc'+G.user,team:G.user,age:teamDoc().age,name:teamDoc().name})}<div><b>${esc(teamDoc().name)}</b><span>팀 닥터 · 의무팀장</span></div></button><div class="md-txt"><p>${hi.length?`지금 부상 위험이 높은 선수는 ${hi.slice(0,6).map(x=>esc(x.p.name)).join(', ')}${hi.length>6?` 등 ${hi.length}명`:''}입니다. 피로와 투수 부하를 보고 휴식을 검토해 주십시오.`:'지금 부상 위험이 특별히 높은 선수는 없습니다.'}</p><p>올해 우리 부상 ${me}건, 리그 구단 평균 ${lg.toFixed(1)}건${lg>0?` · 평균보다 ${Math.abs(Math.round((me/lg-1)*100))}% ${me<=lg?'적습니다':'많습니다'}`:''}.</p></div></section>`;
  const risk=`<section class="card md-rk"><div class="row between"><h3>${INJR_LABEL} <em>위험 높음 ${hi.length}명 · 표 ${top.length}명</em></h3><span class="small muted">${INJR_SCOPE} 기준은 피로 30인 리그 보통 선수입니다.</span></div><div class="sf-tw"><table class="sf-t md-t"><thead><tr><th>선수</th><th>올해 1군</th><th>피로</th><th>부상 체질</th><th>투수 부하</th><th>종합 위험</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  const now=`<section class="card md-in"><div class="ops-med-heading">${opsPhoto('med_rehab','ops-med-photo',true)}<h3>부상 <em>${IL.length}명</em>${RC.length?` · 실전 회복 <em>${RC.length}명</em>`:''} ${SN.map((l,i)=>`<span class="md-sv ${SC[i]}">${l} ${cnt[i]}명</span>`).reverse().join('')}</h3></div><div class="sf-tw"><table class="sf-t"><thead><tr><th>정도</th><th>선수</th><th>부상</th><th>남은 기간</th></tr></thead><tbody>${IL.length||RC.length?IL.map(p=>`<tr><td><span class="md-tag s${sev(p.injOut)}">${SN[sev(p.injOut)]}</span></td><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>${p.e1?'':' <span class="small muted">2군</span>'}</td><td>${esc(injNow(p))}</td><td>${p.injOut}일 · ${dmd(G.day+p.injOut)}</td></tr>`).join('')+RC.map(x=>`<tr><td><span class="pill warn">회복 중</span></td><td><button class="lnk" data-a="player" data-v="${x.p.id}">${esc(x.p.name)}</button>${x.p.e1?'':' <span class="small muted">2군</span>'}</td><td colspan="2">${esc(x.t)}</td></tr>`).join(''):'<tr><td colspan="4" class="muted">지금 부상자가 없습니다.</td></tr>'}</tbody></table></div></section>`;
  const ret=`<section class="card md-in"><div class="ops-med-heading">${opsPhoto('med_return_bullpen','ops-med-photo',true)}<h3>최근 부상에서 복귀 <em>${returned}명</em> <span class="small muted">30일 내 ${back.length}건</span></h3></div><div class="sf-tw"><table class="sf-t"><thead><tr><th>선수</th><th>지난 부상</th><th>복귀</th><th>피로</th></tr></thead><tbody>${back.length?back.map(({p,x})=>`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button></td><td>${x.k?esc(injName(x.k)):'부상'} · ${x.days}일</td><td>${dmd(bkD(x))}</td><td>${word(p.fat||0,35,60)}</td></tr>`).join(''):'<tr><td colspan="4" class="muted">최근 30일 안에 복귀한 선수가 없습니다.</td></tr>'}</tbody></table></div></section>`;
  const ctl=medBody().replace(/^<div class="eyebrow">지금 부상[\s\S]*?(?=<div class="eyebrow">부상 방지 프로그램)/,'');
  const map=`<section class="card md-in md-map"><h3>부상 부위 <span class="small muted">재활·만성·최근 1년</span></h3>${(()=>{ try{ return injSquadMap(G.user); }catch(e){ console.error(e); return ''; } })()}</section>`; /* 12-06i squad body map */
  const tb=['ov','inj','staff','dept'].includes(UI.mdTab)?UI.mdTab:'ov'; /* owner 12-10: one page held everything and the body map shrank to 92px; split into 현황 / 부상·신체도 / 의무 파트·병원 */
  // Treatment can overlap recovery. Count each player on the tab once.
  const cases=new Set(ML.map(x=>x.p));
  if(typeof injSquadNow==='function')for(const p of injSquadNow(G.user))cases.add(p);
  const bar=`<div class="seg md-tabs" role="tablist" aria-label="의료 화면">${[['ov',`현황 · 위험 ${hi.length}명`],['inj',`부상·신체도 · ${cases.size}명`],['staff','의무실 · 의료진'],['dept','부상 방지·병원']].map(([k,l])=>`<button type="button" role="tab" data-a="mdTab" data-v="${k}" class="${tb===k?'on':''}" aria-selected="${tb===k}">${l}</button>`).join('')}</div>`;
  if(typeof injMedTable==='function'){ const body=tb==='inj'?`<div class="md-bt imt-on md-inj">${injMedTable(G.user,false,ML)}${map}</div>`:tb==='staff'?`<section class="card md-staff">${medDeptHtml()||'<p class="muted">의무·트레이닝 파트가 아직 없습니다.</p>'}</section>`:tb==='dept'?`<section class="card md-ctl md-dept"><h3>부상 방지 · 병원 · 최근 복귀</h3><div class="md-ctl-b"><div class="md-col">${ctl}</div><div class="md-col">${ret.replace('<section class="card md-in">','<section class="md-in md-ret">')}</div></div></section>`:`${head}${medOvStrip(2)}${risk}`;
    return `<div class="md md1 md-${tb} ws-own">${bar}${body}</div>`; }
  return `<div class="md ws-own">${head}${medOvStrip(2)}${risk}${false?``:`<div class="md-bt">${now}${ret}${map}</div><section class="card md-ctl"><h3>의무 파트 · 부상 방지 · 병원</h3><div class="md-ctl-b">${medDeptHtml()}${ctl}</div></section>`}</div>`; } /* 12-06i: FM current-injury table takes the wide slot; recent returns move under the medical controls */
/* PC 데이터 허브(FM '데이터 허브'처럼): 왼쪽 리그 팀 지표 표와 주요 발견·승패 추이, 가운데 전반·공격·수비 리그 비교, 오른쪽 전력분석팀·분석 보고.
   시즌 중에는 올해, 비시즌에는 지난 시즌 기록(standOrder와 같은 기준) */
function dhTeams(){ const so=standOrder(), y=so.y, O=so.order||[], cur=y===G.year&&!!(G.sea&&G.sea.y===y);
  const T=teamStats(y).map(t=>{ const i=O.findIndex(o=>(o.tid??o)===t.tid), r=O[i]||{}, w=r.w||0, l=r.l||0, d=r.t||0, g=w+l+d, rs=t.rs||0, ra=t.ra??t.p.er??0;
    const p=t.p, hits=(p.h||0)-(p.hr||0), bip=(p.bf||0)-(p.bb||0)-(p.hbp||0)-(p.so||0)-(p.hr||0), oldOuts=p.outs-(p.so||0), oldBip=oldOuts+hits; const der=bip>0?1-(hits+(p.roe||0))/bip:oldBip>0?oldOuts/oldBip:0; const px=rs+ra>0?Math.pow(rs,1.83)/(Math.pow(rs,1.83)+Math.pow(ra,1.83)):.5; /* 피타고리안 기대 승률(지수 1.83, 감독 평가와 같은 식) */
    return {...t,w,l,d,g,rk:y===G.year&&typeof tieRank==='function'?tieRank(O,t.tid)||i+1:i+1,wp:w+l?w/(w+l):0,rpg:g?rs/g:0,rapg:g?ra/g:0,rd:rs-ra,px,xw:px*(w+l),der}; });
  return {y,cur,T}; }
function dataFM(){ const {y,cur,T}=dhTeams(), me=T.find(t=>t.tid===G.user), has=!!(me&&me.g), all=k=>T.map(t=>t[k]), R=(l,k,f,low)=>({l,v:me[k],all:all(k),f,low}), rk=(k,low)=>sfRk({v:me[k],all:all(k)},low);
  const sg=v=>(v>0?'+':'')+v, f2=v=>v.toFixed(2), f3=v=>fmt3(v), pc=v=>fmt3(v);
  /* 리그 팀 지표 표는 홈으로 옮김(homeStandingPanel) */
  /* 가운데: 전반·공격·수비 리그 비교(항목당 한 줄 순위 막대) + 한 줄 요약 */
  const say=(nm,rows)=>{ const K=rows.map(r=>({l:r.l,k:sfRk(r,r.low)})).sort((a,b)=>a.k-b.k), a=avg(K.map(x=>x.k));
    return `우리는 ${nm} 지표에서 평균 ${a.toFixed(1)}위로 ${a<=3?'리그 상위권':a<=5.5?'평균보다 좋은 편':a<8?'평균보다 처지는 편':'리그 하위권'}입니다. 가장 좋은 항목은 ${esc(K[0].l)}(${K[0].k}위), 가장 약한 항목은 ${esc(K[K.length-1].l)}(${K[K.length-1].k}위)입니다.`; };
  const sec=(cls,nm,title,rows)=>`<div class="card dh-cmp ${cls}">${has?sfChart(`${title} · ${y} 리그 ${G.teams.length}개 구단`,rows)+`<p class="dh-sum">${say(nm,rows)}</p>`:`<h3>${title}</h3><p class="small muted">${y} 시즌 경기 기록이 아직 없습니다.</p>`}</div>`;
  const mid=has?[sec('','전반','전반적인 기록',[R('승률','wp',pc),R('경기당 득점','rpg',f2),R('경기당 실점','rapg',f2,1),R('득실차','rd',sg),R('기대 승률','px',pc)]),
    sec('','공격','팀 공격',[R('타율','avg',f3),R('출루율','obp',f3),R('장타율','slg',f3),R('OPS','ops',f3),R('홈런','hr'),R('도루','sb')]),
    sec('','수비','팀 수비',[R('평균자책점','era',f2,1),R('WHIP','whip',f2,1),R('탈삼진','so'),R('피홈런','hra',null,1),R('타구 처리율','der',f3)])].join(''):['전반적인 기록','팀 공격','팀 수비'].map(t=>sec('','',t,[])).join('');
  /* 왼쪽 아래: 주요 발견(월간 분석 보고와 같은 근거) */
  const lv=dataLv(G.user), F=[];
  if(has){ const dw=me.w-me.xw;
    F.push(['전반적인 기록',`${me.w}승 ${me.l}패${me.d?` ${me.d}무`:''}, ${cur?uiRaceTxt(G.user,me.rk+'위'):me.rk+'위'}입니다. 득실차 ${sg(me.rd)}(${rk('rd')}위). 득점·실점으로 본 기대 승수는 ${me.xw.toFixed(1)}승으로 ${Math.abs(dw)<1.5?'실제 승수와 비슷합니다':`실제보다 ${Math.abs(dw).toFixed(1)}승 ${dw>0?'적습니다. 접전에서 많이 이겼습니다':'많습니다. 접전에서 많이 졌습니다'}`}.`]);
    F.push(['팀 공격',`팀 OPS ${f3(me.ops)}(${rk('ops')}위) · 경기당 득점 ${f2(me.rpg)}(${rk('rpg')}위) · 홈런 ${me.hr}개(${rk('hr')}위) · 도루 ${me.sb}개(${rk('sb')}위).`]);
    F.push(['팀 수비',`평균자책점 ${f2(me.era)}(${rk('era',1)}위) · WHIP ${f2(me.whip)}(${rk('whip',1)}위) · 수비 타구 처리율 ${f3(me.der)}(${rk('der')}위).`]); }
  try{ const SR=slotRanks(G.user), ks=PSLOTS.filter(k=>k!=='DH'), w=[...ks].sort((a,b)=>SR[b].rank-SR[a].rank).slice(0,2), s=[...ks].sort((a,b)=>SR[a].rank-SR[b].rank)[0];
    F.push(['자리별 전력',`지금 선수 구성으로 가장 약한 자리는 ${w.map(k=>`${SLOTK[k]}(리그 ${SR[k].rank}위)`).join(', ')}, 가장 강한 자리는 ${SLOTK[s]}(${SR[s].rank}위)입니다.`]); }catch(e){}
  if(cur&&lv>=2){ const ps=domestic(G.user).concat(foreignOf(G.user)).filter(p=>!p.isP||twIs(p)).map(p=>p.isP?twBatFace(p):p).map(p=>({p,h:seasonTotalT(p,G.year,'1군',G.user)})).filter(x=>x.h&&x.h.pa>=60).map(x=>({p:x.p,o:bRate(x.h).ops,d:bRate(x.h).ops-(.62+(ovr(x.p)-40)*.006)})).sort((a,b)=>a.d-b.d);
    { const a=ps[0]&&ps[0].d<-.03?ps[0]:null, b=ps.length&&ps[ps.length-1].d>.03?ps[ps.length-1]:null; const t=[a?`능력에 비해 기록이 낮은 타자는 ${esc(a.p.name)}(OPS ${f3(a.o)})`:'',b&&b!==a?`능력 이상으로 잘하는 타자는 ${esc(b.p.name)}(OPS ${f3(b.o)})`:''].filter(Boolean); if(t.length)F.push(['능력 대비 기록',t.join(', ')+'입니다.']); } }
  if(cur&&lv>=3){ try{ const q=(playoffOdds()||[]).find(x=>x.tid===G.user); if(q)F.push(['가을야구 전망',`데이터 랩 시뮬레이션으로 본 가을야구(${(()=>{ const r=uiRace(G.user); return r?(r.dv?'리그 시드 4팀':'리그 3위 안'):'5위 안'; })()}) 진출 확률은 ${Math.round(q.ps*100)}%입니다.`]); }catch(e){} }
  if(lv<3)F.push(['분석 수준',`전력분석 보고 수준 ${lv}/3단계 ${hiI(`${lv<2?'2단계부터 능력 대비 기록이 엇갈린 타자를, ':''}3단계부터 가을야구 진출 확률을 함께 보고합니다. 분석원 능력이 높을수록 단계가 오릅니다.`)}`]);
  const find=`<section class="card dh-find"><h3>주요 발견 <em>${F.length}건</em></h3><ol class="dh-fl">${F.map(([h,t],i)=>`<li><b>${i+1}</b><div><strong>${h}</strong><p>${t}</p></div></li>`).join('')}</ol></section>`;
  /* 왼쪽 아래 오른쪽: 승패 마진 추이(점 찍힌 선), 5위 팀과 비교 */
  const st=standingsNow(), RI=typeof lg2Split==='function'&&lg2Split()?raceInfo(G.user,st):null /* two-league plan stage 1: the club on the other side of our league's line */, cut=RI?(st.find(x=>x.tid===RI.cutTid)||{}):(st[4]&&st[4].tid===G.user?st[5]:st[4])||{}, cutL=RI?(RI.cutTid!=null?raceInfo(RI.cutTid,st).short:''):(st[4]&&st[4].tid===G.user?'6위':'5위'), A=tlOf(G.user), B=cut.tid!=null?tlOf(cut.tid):[], compare=B.length>=2&&A.length>=2, n=cur?(compare?Math.min(A.length,B.length):A.length):0;
  const cum=L=>{ let m=0; return L.map(x=>m+=x[0]>0?1:x[0]<0?-1:0); }, CA=cum(A), CB=cum(B), step=Math.max(1,Math.ceil(n/9)), ix=[]; for(let i=n;i>0;i-=step)ix.unshift(i);
  const trend=`<section class="card dh-trend"><h3>승패 마진 추이 <em>${cur&&n?`지금 우리 ${sg(CA[A.length-1])}${compare?` · ${esc(tshort(cut.tid))}(${esc(cutL)}) ${sg(CB[B.length-1])}`:''}`:''}</em></h3>${cur&&n>=2?fmArea(ix.map(i=>({l:String(i),v:CA[i-1]})),'var(--team-hi,#4fa3ff)',v=>sg(Math.round(v)),compare?ix.map(i=>({l:'',v:CB[i-1]})):null,'var(--muted)')+`<p class="sf-leg"><span><u style="background:var(--team-hi,#4fa3ff)"></u>우리</span>${compare?`<span><u style="background:var(--muted)"></u>${esc(cutL)} 팀(가을야구 경계)</span>`:''}<span>세로 승 - 패 · 가로 치른 경기 수</span></p>`:'<p class="small muted">정규시즌 2경기 이상 치르면 추이가 나옵니다.</p>'}</section>`;
  /* 오른쪽: 전력분석팀(역할은 버튼) · 분석 보고 */
  const L=anaList(), E=anaEff(G.user), pw=r=>anaPow(r)*anaRoleQuality(G.user,r), ef={opp:'실점 억제',trk:`평가 오차 ${effWord(1-E.sdm,.2,.1)} 줄임`,vid:'타격 공략'};
  const an=`<section class="card dh-an"><div class="row between"><h3>전력분석팀 <em>${L.length}/${ANA_MAX}명 · 연 ${money(anaSal())}</em></h3><span class="row" style="gap:8px"><button class="btn small" data-a="traitBookGo" data-v="">특성 도감</button><button class="btn small primary" data-a="go" data-v="staff:anl">채용·해지</button></span></div>
    <div class="dh-eff">${Object.keys(AROLE).map(r=>`<div><span>${AROLE[r].l}</span><b>${pw(r).toFixed(1)}</b><i>${ef[r]}</i></div>`).join('')}</div>
    <div class="dh-al">${L.map(a=>{ const ad=G.day-(a.since??-999)<30; return `<div class="dh-a"><div class="row between"><span><button class="lnk" data-a="person" data-v="an:${a.id}">${esc(a.name)}</button> <span class="small muted">${a.age}세 · 연 ${money(a.sal)}</span></span>${sfStars(a.skill)}</div><div class="row between"><div class="chips">${Object.entries(AROLE).map(([k,v])=>`<button class="${a.role===k?'on':''}" data-a="anaRoleB" data-v="${a.id}:${k}">${v.l.replace(' 데이터','')}</button>`).join('')}</div><button class="btn small" data-a="anaFire" data-v="${a.id}">해지</button></div>${ad?tpill('적응 중',`${dmd(a.since+30)}까지 절반만 일함`,'warn'):''}</div>`; }).join('')||'<p class="small muted">분석원이 없습니다.</p>'}</div>
    <p class="small muted">역할마다 가장 뛰어난 분석원이 가장 크게, 두 번째는 60%, 세 번째는 30%만 반영됩니다. 역할을 바꾸면 30일 적응 기간이 있습니다.</p></section>`;
  const Lg=stInit(), anOf=t=>t===G.user?L:((Lg[t]||{}).an||[]), tids=G.teams.map(t=>t.id), f1=v=>(Math.round(v*10)/10).toString();
  const cmp=`<section class="card dh-acmp">${sfChart(`분석 인력 비교 · 리그 ${G.teams.length}개 구단`,[{l:'분석원 수',v:L.length,all:tids.map(t=>anOf(t).length)},...Object.keys(AROLE).map(r=>({l:AROLE[r].l.replace(' 데이터',''),v:anaPow(r,G.user),all:tids.map(t=>anaPow(r,t))}))],0,6,f1)}</section>`;
  const RM=(G.mail||[]).filter(m=>m.from==='전력분석팀').slice(0,10);
  const rep=`<section class="card dh-rep"><h3>분석 보고 <em>${RM.length}건</em></h3><div class="dh-rl">${RM[0]?`<div class="dh-last"><div class="row between"><b>${esc(RM[0].subj)}</b><span class="small muted">${dsh(RM[0].day)}</span></div><p>${esc(RM[0].body)}</p><button class="btn small" data-a="openMail" data-v="${RM[0].id}">소식함에서 열기</button></div>`:'<p class="small muted">매달 말 보고가 옵니다.</p>'}${RM.slice(1).map(m=>`<button class="dh-ri" data-a="openMail" data-v="${m.id}"><b>${esc(m.subj)}</b><span>${dsh(m.day)}</span></button>`).join('')}</div></section>`;
  return `<div class="dh ws-own"><div class="dh-l">${an}<div class="dh-lb">${find}${trend}</div></div><div class="dh-m">${mid}</div><div class="dh-r">${cmp}${rep}</div></div>`; } /* 리그 팀 지표 표는 홈 리그 순위로 옮기고, 왼쪽 위는 전력분석팀(사용자 11-06) */
/* PC 스카우팅 센터(FM 스카우팅 센터 구성): 스카우트 배정 · 진행 중인 과제 | 지식 범위(담당 지역) · 관심 명단 | 예산·리그 비교 · 팀장 · 스카우트 보고.
   배치는 '배치 바꾸기'를 누른 뒤 지식 범위 칸을 누른다(선택 상자 없음) */
function scoutFM(){ const S=G.scouts||[], ch=scoutChief(), sel=UI.scSel&&S.find(s=>s.id===UI.scSel)||null, slot=s=>scoutSlotTxt(s.role||'am',s.region);
  const draft=(G.draftClass||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect), fm=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null);
  const proT=r=>G.teams.filter(t=>t.id!==G.user&&teamScoutReg(t.id)===r), dDone=!!(G.draft&&G.draft.done&&(G.draft.y||G.year)===G.year), dd=G.cal&&G.cal.draft;
  /* 스카우트 배정 */
  const lock=sel?scMoveWhy(sel):'';
  const status=sel&&scAdapting(sel)?`적응 완료 ${dmd(sel.moveD+SC_ADAPT_DAYS)}`:'';
  const asg=`<section class="card scn-asg"><div class="row between"><h3>스카우트 배정 <em>${scCount()}/${scoutMax()}명</em></h3>${sel?`<span class="small warn">${esc(sel.name)}:  ${esc(lock||"옆 '지식 범위'에서 새 담당 칸을 누르세요")}${status?' · '+esc(status):''}</span>`:'<button class="btn small" data-a="smkGo" data-v="sc">채용</button>'}</div><div class="sf-tw"><table class="sf-t scn-t"><thead><tr><th>이름</th><th>능력</th><th>담당</th><th>연봉</th><th></th></tr></thead><tbody>${S.map(s=>{ const ad=s.moveD==null?G.day-(s.since??-999)<30:scAdapting(s), until=s.moveD==null?s.since+30:s.moveD+SC_ADAPT_DAYS, why=scMoveWhy(s);
    return `<tr class="${sel&&sel.id===s.id?'sel':''}"><td><button class="lnk" data-a="person" data-v="sc:${s.id}">${esc(s.name)}</button>${ch&&ch.id===s.id?' <span class="pill acc">팀장</span>':''}<span class="scn-s">${s.age?s.age+'세 · ':''}${s.spec?SC_SPEC[s.spec]:'특기 없음'}${s.car?' '+hiI(s.car):''}</span></td><td>${sfStars(s.skill||0)}</td><td>${esc(slot(s))}<span class="scn-s ${ad?'warn':''}">${ad?`적응 완료 ${dmd(until)}까지 낮은 정확도`:''}</span>${why?`<span class="scn-s warn">${esc(why)}</span>`:''}</td><td>${money(s.sal||0)}</td><td><button class="btn small${sel&&sel.id===s.id?' primary':''}" data-a="scSel" data-v="${s.id}"${why?' disabled':''}>${sel&&sel.id===s.id?'취소':'배치 바꾸기'}</button> <button class="btn small" data-a="fireScout" data-v="${s.id}">해지</button></td></tr>`; }).join('')}${S.length<scoutMax()?`<tr class="miss"><td colspan="4">빈자리 ${scoutMax()-S.length}명</td><td><button class="btn small" data-a="smkGo" data-v="sc">채용</button></td></tr>`:''}</tbody></table></div></section>`;
  /* 진행 중인 과제: 배치된 자리마다 지금 하는 일, 아마추어 공백 */
  const K=[...new Set(S.map(s=>(s.role||'am')+':'+s.region))], ord={am:0,pro:1,intl:2}; K.sort((a,b)=>ord[a.split(':')[0]]-ord[b.split(':')[0]]);
  const job=(role,key)=>{ const who=S.filter(s=>(s.role||'am')===role&&s.region===key).map(s=>esc(s.name)).join(', ');
    if(role==='am'){ const n=draft.filter(p=>p.region===key).length, gm=draft.filter(p=>p.region===key&&p.gmSeen===G.year).length; return [who,`${key} 고교·대학 드래프트 후보 ${n}명 관찰${gm?` · 단장 직접 관찰 ${gm}명`:''}`,dDone||!dd?'올해 드래프트 끝 · 내년 후보 미리 관찰':`신인 드래프트 ${dmd(dd)}${dd>=G.day?` · ${dd-G.day}일 남음`:''}`]; }
    if(role==='pro'){ const T=proT(key); return [who,`${T.map(t=>esc(tshort(t.id))).join(', ')||'다른 구단 없음'} 선수 평가`,`${T.reduce((a,t)=>a+playersOf(t.id).length,0)}명 · 잠재력 추정 가능`]; }
    const lv=intlLv(key); return [who,`${IREG[key].l}(${IREG[key].lg}) ${IREG[key].asia?'아시아쿼터':'외국인'} 시장`,`정보 수준 ${INET[lv].l} · 후보 ${fm.filter(p=>origOf(p)===key).length}명`]; };
  const gaps=REG.filter(r=>!S.some(s=>(s.role||'am')==='am'&&s.region===r)).map(r=>`<tr class="miss"><td>${esc(scoutSlotTxt('am',r))}</td><td colspan="2">담당 없음 ${hiI('이 지역 드래프트 후보는 잠재력을 판단하지 못합니다.')}</td></tr>`).join('');
  const tasks=`<section class="card scn-job"><h3>출장 일정·과제 <em>${K.length}곳</em></h3>${tripBox()}${scoutChiefBox()}<div class="sf-tw"><table class="sf-t scn-t"><thead><tr><th>담당</th><th>하는 일</th><th>현황</th></tr></thead><tbody>${K.map(k=>{ const [r,key]=k.split(':'), [who,what,now]=job(r,key); return `<tr><td>${esc(scoutSlotTxt(r,key))}<span class="scn-s">${who}</span></td><td class="wrap">${what}</td><td>${now}</td></tr>`; }).join('')}${gaps}</tbody></table></div>${ch?`<div class="scn-chief"><div class="row between"><b>스카우트팀장 ${esc(ch.name)} ${'★'.repeat(effSkill(ch))}</b><span class="row"><button class="btn small${G.scoutAuto?' primary':''}" data-a="scoutAuto">${G.scoutAuto?'팀장 배치 중 · 끄기':'팀장에게 맡기기'}</button>${!G.scoutAuto&&scoutPlan().some(x=>x.move)?`<button class="btn small" data-a="scoutPlanGo">제안대로 배치 ${scoutPlan().filter(x=>x.move).length}명</button>`:''}</span></div><p class="scn-cp">${scoutDraftSea()?'드래프트 시즌 · 아마추어 우선':'외국인·FA 시즌 · 해외·프로 우선'} ${G.scoutAuto?'· 팀장 배치':scoutPlan().filter(x=>x.move).map(x=>`${esc(x.s.name)} → ${esc(scoutSlotTxt(x.role,x.key))}`).join(', ')||'지금 배치가 팀장 생각과 같습니다.'}</p></div>`:''}</section>`;
  /* 지식 범위: 아마추어·프로 지역, 해외 나라별 정보 수준. 배치 중이면 칸이 버튼 */
  const cell=(role,key,label,sub)=>{ const sc=role==='intl'?S.find(s=>s.role==='intl'&&s.region===key):scoutOf(role,key), lv=role==='intl'?intlLv(key):0, v=role==='intl'?lv/3:sc?sc.skill/5:0;
    const here=sel&&(sel.role||'am')===role&&sel.region===key, pick=sel&&!here&&!scMoveWhy(sel), tag=pick?'button':'div';
    const tip=`${label}: ${role==='intl'?INET[lv].l+(sc?` · ${sc.name} 파견`:''):sc?`${sc.name} ★${sc.skill}`:'빈자리'} · ${sub.replace(/<[^>]+>/g,'')}`;
    return `<${tag} title="${esc(tip)}" class="scn-c${v?' on':''}${here?' here':''}${pick?' pick':''}"${pick?` data-a="scMove" data-v="${sel.id}:${role}:${key}"`:''}><span>${label}</span><b>${role==='intl'?INET[lv].l+(sc?` · ${esc(sc.name)} 파견`:''):sc?`${esc(sc.name)} ${'★'.repeat(sc.skill)}${role==='am'?`<small class="scn-home${scHomeReg(sc)===key?' on':''}">고향 ${esc(scHome(sc))}${scHomeReg(sc)===key?' · 연줄':''}</small>`:''}`:'빈자리'}</b><i class="scn-k"><u style="width:${Math.round(v*100)}%"></u></i><em>${sub}</em></${tag}>`; };
  const know=`<section class="card scn-know"><div class="row between"><h3>지식 범위 <em>담당 지역</em></h3><span class="row"><button class="btn small" data-a="scHomeAuto" title="아마추어 스카우트를 고향(연줄) 권역이 든 지역으로 옮깁니다">고향 우선 자동 배치</button><button class="btn small" data-a="go" data-v="scout:intl">해외 정보망</button></span></div>
    <div class="scn-g"><i>아마추어</i>${REG.map(r=>cell('am',r,r,`드래프트 후보 ${draft.filter(p=>p.region===r).length}명`)).join('')}</div>
    <div class="scn-g"><i>프로</i>${REG.map(r=>cell('pro',r,r+' 구단',`다른 구단 ${proT(r).length}곳`)).join('')}</div>
    <div class="scn-g scn-g5"><i>해외</i>${Object.keys(IREG).map(r=>cell('intl',r,IREG[r].l,`후보 ${fm.filter(p=>origOf(p)===r).length}명`)).join('')}</div>
    <p class="sf-leg">막대 ${hiI('국내: 담당 스카우트 능력 5단계(적응 중 -1). 해외: 정보망 3단계(스카우트 파견 +1)')}</p></section>`;
  /* 관심 명단: 드래프트 관심 선수(별표) + 외국인 관찰 명단(매주 보고 누적) */
  const SL=(G.shortlist||[]).map(id=>G.players[id]).filter(p=>p&&p.prospect), FW=(G.fwatch||[]).map(w=>({w,p:G.players[w.id]})).filter(x=>x.p);
  const watch=`<section class="card scn-watch"><h3>관심 명단 <em>드래프트 ${SL.length}명 · 외국인 ${FW.length}/8명</em></h3><div class="sf-tw"><table class="sf-t scn-t"><thead><tr><th>드래프트 관심 선수</th><th>지역</th><th>현재 / 잠재</th><th>신뢰도</th><th></th></tr></thead><tbody>${SL.map(p=>{ const r=scoutReport(p); return `<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button><span class="scn-s">${esc(posLabel(p))} · ${p.age}세${p.school?` · ${esc(schNm(p.school))}`:''}</span></td><td>${esc(p.region||'-')}</td><td>${r.cur!=null?rchipG(r.cur,r.exact):'-'} / ${r.ofp!=null?rchipG(r.ofp):'?'}</td><td>${esc(r.conf||'-')}</td><td><button class="btn small" data-a="star" data-v="${p.id}">빼기</button></td></tr>`; }).join('')||'<tr><td colspan="5" class="muted">관심 후보가 없습니다.</td></tr>'}</tbody></table>
    <table class="sf-t scn-t"><thead><tr><th>외국인 관찰 명단</th><th>나라</th><th>관찰 보고 누적</th><th></th></tr></thead><tbody>${FW.map(({w,p})=>`<tr><td><button class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>${w.auto?' <span class="pill">스카우트 추천</span>':''}<span class="scn-s">${esc(posLabel(p))} · ${p.age}세${p.prevLvl?` · ${esc(p.prevLvl)}`:''}</span></td><td>${esc(IREG[origOf(p)].l)}</td><td><span class="scn-pg"><i class="scn-k"><u style="width:${w.k}%"></u></i>${w.k}%</span></td><td><button class="btn small" data-a="fwatch" data-v="${p.id}">빼기</button></td></tr>`).join('')||'<tr><td colspan="4" class="muted">관찰 중인 후보가 없습니다.</td></tr>'}</tbody></table></div></section>`; /* 타 구단 관심 선수는 같은 관심 명단 칸 안에서 스크롤(카페 11-11 알중식: 별도 칸이 붙어 3×2 배치가 깨지고 스카우트 보고 칸이 커졌다) */
  /* 예산 + 리그 비교 */
  const Lg=stInit(), tids=G.teams.map(t=>t.id), scOf=t=>t===G.user?S:((Lg[t]||{}).sc||[]), sk=a=>a.length?avg(a.map(s=>s.skill||0)):0;
  const sal=sum(S.map(s=>s.sal||0)), net=intlCost();
  const bud=`<section class="card scn-bud"><h3>스카우팅 예산</h3><div class="scn-st"><div><span>스카우트 연봉</span><b>${money(sal)}</b></div><div><span>해외 정보망</span><b>${money(net)}</b></div><div><span>연간 합계</span><b>${money(sal+net)}</b></div><div><span>지난 결산 이후 지출</span><b>${money(scoutSpent()+((G.spend&&G.spend.intl)||0))}</b></div></div>
    ${sfChart(`스카우트 비교 · 리그 ${G.teams.length}개 구단`,[{l:'스카우트 수',v:S.length,all:tids.map(t=>scOf(t).length)},{l:'평균 능력',v:sk(S),all:tids.map(t=>sk(scOf(t)))}],0,6,v=>(Math.round(v*10)/10).toString())}</section>`;
  /* 스카우트 보고(소식함의 스카우트 소식) */
  const RM=(G.mail||[]).filter(m=>m.kind==='스카우트'||/스카우트/.test(m.from)).slice(0,12);
  const rep=`<section class="card scn-rep"><h3>스카우트 보고 <em>${RM.length}건</em></h3><div class="dh-rl">${RM.map(m=>`<button class="dh-ri${m.read?'':' new'}" data-a="openMail" data-v="${m.id}"><b>${esc(m.subj)}</b><span>${esc(m.from)} · ${dsh(m.day)}</span></button>`).join('')||'<p class="small muted">아직 스카우트 보고가 없습니다.</p>'}</div></section>`;
  return `<div class="scn ws-own">${asg}${know}${bud}${tasks}${watch}${rep}</div>`; }
