/* ===== 고교 야구부 운영 이사 (owner 12-01 "고교 감독 말고 단장 같은 느낌, 1번으로") =====
   야인(G.unemp)일 때 고교 야구부 한 곳의 운영 이사를 맡는다. 경기·기용은 학교 감독 몫(AI 감독과 같은 규칙), 이사는 사람·돈·선수 수급을 정한다.
   - 감독 선임: 매달 지도자 후보 3명(쉬는 은퇴 선수 우선, 고정 씨앗). 연봉은 학교 예산에서. 감독 성향은 기존 규칙대로 성장·기용에 들어간다.
   - 예산(G.hsDir.bud, 단위 100만 원: money()): 1월 1일 들어온다(기본 + 명성 + 전력 + 지난해 성과 후원금). 감독 연봉·장학금은 1월 1일에 나간다.
   - 장학금 단계(0~3): 1월 1일 새 고1이 들어올 때 같은 권역 유망주 일부가 우리 학교를 고른다(잠재력 높은 순으로 따져, 해시 u01 → 주 R() 그대로).
   - 실내연습장(S.fac 0~3, 학교에 남음)·동계 전지훈련(그해 겨울): 겨울 성장에 더한다(amGrowAll → hsdGrow, 난수 없음). 기존 후원 효과 +0.12와 같은 척도.
   - 전국대회 우승·준우승, 제자 프로 지명 → 명성(G.rep). 프로 단장으로 부임하면(G.unemp 풀림) 다음 날 학교를 떠난다. 감독·시설은 학교에 남는다.
   세계 생성 중에는 아무것도 하지 않는다. 운영 이사를 맡지 않으면 모든 함수가 0·빈 값이라 기존 세계와 같다 */
const HSD_N=4, HSD_SCH=[0,30,60,100], HSD_SCHP=[0,.12,.22,.34], HSD_FAC=[0,50,100,200], HSD_FACG=[0,.15,.3,.45], HSD_CAMP=40, HSD_CAMPG=.25;
function hsDir(){ return (typeof G!=='undefined'&&G&&G.hsDir)||null; }
function hsDirSchool(){ const J=hsDir(); return J?(schList()[J.n]||null):null; }
/* 운영 이사를 구하는 학교: 그달 고정, 명성이 높을수록 강한 학교도 */
function hsDirOpenings(){ if(WORLD_BUILD>0||!G.unemp||G.hsDir)return []; const o=dobj(G.day), key=G.year*12+o.m, C=G.hsdOpen; if(C&&C.k===key)return C.L.filter(n=>schList()[n]);
  const rep=G.rep??40, cap=40+rep*.5, pool=Object.values(schList()).filter(S=>S.lv<=cap).map(S=>S.n).sort();
  const L=withRng(rngHash('hsdOpen',G.year,o.m),()=>{ const P=[...pool], out=[]; while(out.length<HSD_N&&P.length)out.push(P.splice(Math.floor(R()*P.length),1)[0]); return out; });
  G.hsdOpen={k:key,L}; return L; }
function hsDirWhy(n){ if(!G.unemp)return '프로 구단을 맡고 있을 때는 고교 운영 이사를 할 수 없습니다. 구단을 떠나 야인이 되면 맡을 수 있습니다.'; if(G.hsDir)return '이미 고교 야구부를 맡고 있습니다.'; { const H=G.hsdHist, h=H&&H[H.length-1]; if(h&&h.y1===G.year)return '올해 운영 이사에서 물러났습니다. 내년부터 다시 맡을 수 있습니다.'; } /* same-year retake would reset budget/hire limit/credit marks (farming) */ if(!hsDirOpenings().includes(n))return '이번 달 운영 이사를 구하는 학교가 아닙니다.'; return ''; }
function hsDirBudget(S,first){ const rep=G.rep??40, J=hsDir(); const don=J?Object.keys(J.cr||{}).filter(k=>k.startsWith(String(G.year-1)+':')).reduce((a,k)=>a+(J.cr[k]===2?30:J.cr[k]===1?15:0),0):0;
  const full=120+Math.round(rep*1.5)+Math.round((S.lv||50)*.6)+don; return first?Math.round(full*Math.max(.25,(KD(12,31)-G.day)/365)):full; }
function hsDirTake(n){ const w=hsDirWhy(n); if(w)return w; const S=schList()[n];
  G.hsDir={n,y0:G.year,d0:G.day,bud:0,sch:0,camp:null,cr:{},log:[{y:G.year,t:'운영 이사 부임'}],yIn:G.year}; G.hsDir.bud=hsDirBudget(S,true); G.hsdOpen=null; G.hsdCand=null;
  try{ const J=G.hsDir, L=G.amL; if(L&&L.y===G.year&&L.tour)for(const k in L.tour){ const T=L.tour[k]; if(T&&T.ch&&k!=='ct')J.cr[G.year+':'+k]=-1; } const D=G.draft; if((D&&D.done&&D.y===G.year)||dobj(G.day).m>=9)J.cr['d'+G.year]=-1; }catch(e){} /* results decided before taking the job are not credited (-1 = seen, no reward/donation) */
  try{ wire('아마',`프로 단장 출신 ${meName()||'단장'}, ${n} 야구부 운영 이사로`); }catch(e){}
  try{ mail(n,`${n} 야구부 운영 이사 부임`,`${n} 야구부 운영을 맡았습니다. 올해 예산 ${money(G.hsDir.bud)}. 리그 › 고교·대학 › 내 학교에서 감독 선임, 장학금(신입생 모집), 실내연습장·전지훈련(겨울 성장)을 정합니다. 경기와 기용은 감독이 합니다.`,{kind:'경력'}); }catch(e){}
  return ''; }
/* 감독 후보 3명: 그달 고정. 쉬는 은퇴 선수(연고·모교 우선) + 지도자 출신 */
function hsDirCands(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return []; const o=dobj(G.day), key=G.year*12+o.m, C=G.hsdCand; if(C&&C.k===key&&C.n===J.n)return C.L;
  const used=new Set(Object.values(schList()).map(x=>x.coach&&x.coach.ob).filter(Boolean));
  const L=withRng(rngHash('hsdCand',J.n,G.year,o.m),()=>{ let obs=[]; try{ obs=(G.ob||[]).filter(x=>x.age>=33&&x.age<=64&&x.path!=='media'&&obWhere(x).k==='free'&&!used.has(x.id)); }catch(e){}
    obs.sort((a,b)=>((b.school===S.n)*2+(b.area===S.area))-((a.school===S.n)*2+(a.area===S.area))||(a.id<b.id?-1:1)); const out=[];
    for(const ob of obs.slice(0,6)){ if(out.length>=2)break; if(R()<.75)out.push({id:'h'+ob.id,name:ob.name,age:ob.age,sty:HS_STY[Math.floor(R()*4)],rep:Math.round(clamp(40+ob.fame/3+N(0,6),30,92)),ob:ob.id,from:ob.team,car:`전 ${tshort(ob.team)} ${ob.pos} · 통산 ${ob.seasons}시즌 WAR ${ob.war}`,alma:ob.school===S.n,y0:G.year}); }
    while(out.length<3){ let from=null; try{ from=pick(G.teams).id; }catch(e){} out.push({id:'h'+Math.floor(R()*1e9),name:genName(),age:ri(38,62),sty:pick(HS_STY),rep:Math.round(clamp(N(50,12),25,85)),ob:null,from,car:`${exCareer('bc')} · 고교 지도자`,alma:false,y0:G.year}); }
    for(const c of out)c.sal=Math.round(25+c.rep*.6); return out; });
  G.hsdCand={k:key,n:J.n,L}; return L; }
function hsDirHire(id){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; const c=hsDirCands().find(x=>x.id===id); if(!c)return '이번 달 후보가 아닙니다.';
  if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; if(J.hired===G.year)return '감독은 1년에 한 번 바꿀 수 있습니다.'; if(c.ob){ let free=false; try{ const ob=(G.ob||[]).find(x=>x.id===c.ob); free=!!ob&&obWhere(ob).k==='free'&&!Object.values(schList()).some(x=>x.coach&&x.coach.ob===c.ob); }catch(e){} if(!free){ G.hsdCand.L=G.hsdCand.L.filter(x=>x.id!==id); return '그 사이 다른 자리를 맡아 선임할 수 없습니다.'; } } if(J.bud<c.sal)return `예산이 모자랍니다(연봉 ${money(c.sal)}, 남은 예산 ${money(J.bud)}).`;
  const old=S.coach; J.bud-=c.sal; J.hired=G.year; J.hireAt={y:G.year,d:G.day,m:dobj(G.day).m}; /* salary paid at hire: hsdNewYear skips the next Jan 1 charge after an Oct+ hire (no double charge within 3 months) */ const nc=Object.assign({},c); delete nc.sal; nc.sal=c.sal;
  if(nc.ob&&G.ob){ const ob=G.ob.find(x=>x.id===nc.ob); if(ob){ ob.alt={k:'hs',t:`${S.n} 감독`}; (ob.log=ob.log||[]).push({y:G.year,t:`${S.n} 감독 부임`}); } }
  schSetCoach(S,nc,'dir'); G.hsdCand.L=G.hsdCand.L.filter(x=>x.id!==id); J.log.push({y:G.year,t:`${nc.name} 감독 선임`});
  try{ wire('아마',`${S.n}, ${nc.name} 감독 선임${old?` · 전임 ${old.name}`:''}`); }catch(e){} return ''; }
/* 장학금 단계(1월 1일 신입생 모집에 쓰인다, 비용도 그때) */
function hsDirSch(k){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; k=+k; if(!(k>=0&&k<HSD_SCH.length))return ''; J.sch=k; return ''; }
function hsDirFac(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const f=S.fac||0; if(f>=HSD_FAC.length-1)return '실내연습장이 이미 최고 단계입니다.'; const c=HSD_FAC[f+1]; if(J.bud<c)return `예산이 모자랍니다(${money(c)} 필요).`;
  J.bud-=c; S.fac=f+1; J.log.push({y:G.year,t:`실내연습장 ${S.fac}단계`}); return ''; }
function hsDirCamp(){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(!G.unemp)return '프로 구단을 맡아 학교를 떠납니다.'; const o=dobj(G.day); if(o.m<9)return '동계 전지훈련은 9월부터 그해 겨울 것을 신청합니다.'; if(J.camp===G.year)return '올겨울 전지훈련은 이미 신청했습니다.'; if(J.bud<HSD_CAMP)return `예산이 모자랍니다(${money(HSD_CAMP)} 필요).`;
  J.bud-=HSD_CAMP; J.camp=G.year; J.log.push({y:G.year,t:'동계 전지훈련 신청'}); return ''; }
/* 겨울 성장 가산(amGrowAll, 1월 1일): 시설은 그 학교에 늘, 전지훈련은 신청한 겨울(지난해 신청분) */
var HSD_REPLAY=0; /* >0 while 13_amateur_league rebuilds a past cohort for old saves: history before the director existed gets no facility/camp growth */
function hsdGrow(n){ if(HSD_REPLAY>0)return 0; const S=(G.schools||{})[n]; if(!S)return 0; let v=HSD_FACG[S.fac||0]||0; const J=hsDir(); if(J&&J.n===n&&J.camp===G.year-1)v+=HSD_CAMPG; return v; }
/* 1월 1일 새 고1(amYearStart 뒤): 장학금·명성·전력으로 같은 권역 유망주 일부가 우리 학교로. 잠재력 높은 순으로 따지고 최대 3명 */
function hsdRecruit(Y){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||WORLD_BUILD>0)return []; if(!G.unemp)return []; /* took a pro job: hsDirDaily leaves the school next day, no recruiting/charge now */ if(J.rec===Y)return []; J.rec=Y; const k=J.sch||0, cost=HSD_SCH[k]||0;
  const pay=cost&&J.bud>=cost; if(cost&&!pay){ J.sch=0; } if(pay)J.bud-=cost;
  const pull=(pay?HSD_SCHP[k]:0)+clamp(((G.rep??40)-50)*.002,-.04,.06)+clamp((S.lv-55)*.002,-.04,.05); if(pull<=0)return [];
  const U=amPipe(); const L=Object.values(U.L).filter(e=>!e.c&&e.gy===Y+2&&e.a===S.area&&e.s!==S.n).sort((a,b)=>b.pot-a.pot||(a.id<b.id?-1:1)).slice(0,12); const got=[];
  const cnt={}; for(const e of Object.values(U.L))if(!e.c&&e.gy===Y+2)cnt[e.s]=(cnt[e.s]||0)+1; /* donor school must keep at least 2 freshmen of this cohort */
  for(const e of L){ if(got.length>=3)break; if((cnt[e.s]||0)-1<2)continue; if(u01('hsdr',J.n+':'+e.id+':'+Y)<pull){ cnt[e.s]--; e.s=S.n; got.push(e); } }
  if(got.length){ try{ _amRos=null; }catch(e){} J.log.push({y:Y,t:`장학생 ${got.length}명 입학`}); }
  try{ mail(S.n,`${Y} 신입생 입학`,got.length?`장학금${pay?`(${money(cost)})`:''}과 학교 평판으로 같은 권역 유망주 ${got.length}명이 우리 학교를 골랐습니다: ${got.map(e=>`${e.n}(${e.P?'투수':'야수'})`).join(', ')}.`:`올해는 우리 학교를 고른 권역 유망주가 없습니다.${cost&&!pay?' 예산이 모자라 장학금을 주지 못했습니다.':''} 장학금 단계를 올리면 가능성이 커집니다.`,{kind:'경력'}); }catch(e){}
  return got; }
/* 1월 1일 예산·감독 연봉 */
function hsdNewYear(Y){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||J.yIn===Y)return; if(!G.unemp)return; /* took a pro job: leaving next day (hsDirDaily) */ J.yIn=Y;
  const H=J.hireAt, late=!!(H&&H.y===Y-1&&H.m>=10); /* hired Oct or later last year: that salary was just paid at hire, skip this first Jan 1 charge */
  const sal=late?0:(S.coach&&S.coach.sal)||0; const inc=hsDirBudget(S,false); J.bud=Math.max(0,J.bud)+inc-sal;
  for(const k of Object.keys(J.cr||{})){ const m=/^[a-z]?([0-9]+)/.exec(k); if(m&&+m[1]<Y-1)delete J.cr[k]; } /* save size: credit marks older than last year are never read (donation reads Y-1 only; trimmed after hsDirBudget) */
  if(J.log&&J.log.length>30)J.log=J.log.slice(-30);
  try{ mail(S.n,`${Y} 야구부 예산`,`올해 예산 ${money(inc)}이 들어왔습니다${sal?`(감독 연봉 ${money(sal)} 지급)`:''}. 남은 예산 ${money(J.bud)}.`,{kind:'경력'}); }catch(e){} }
function hsDirRec(S,n){ S=S||G.amL; if(!S||!S.rec)return null; for(const g in S.rec)if(S.rec[g]&&S.rec[g][n])return S.rec[g][n]; return null; }
function hsDirTours(S,n){ S=S||G.amL; const out=[]; if(!S||!S.tour)return out; for(const k in S.tour){ const T=S.tour[k]; if(!T||k==='ct')continue; const alive=(T.cur||[]).includes(n); if(!alive&&!T.rd.some(r=>r.some(x=>x[0]===n||x[1]===n)))continue; out.push({k,n:T.n,res:T.ch===n?'우승':T.ru===n?'준우승':T.ch?'탈락':alive?'진행 중':'탈락'}); } return out; }
/* 매일(amDaily 끝) */
function hsDirDaily(o){ const J=hsDir(); if(!J||WORLD_BUILD>0)return; const S=hsDirSchool(); if(!S){ G.hsDir=null; return; }
  if(!G.unemp){ hsDirLeave('pro'); return; }
  const L=G.amL; if(L&&L.y===G.year&&L.tour)for(const k in L.tour){ const T=L.tour[k]; if(!T||!T.ch||k==='ct')continue; const key=G.year+':'+k; if(J.cr[key])continue; const w=T.ch===J.n?2:T.ru===J.n?1:0; if(!w)continue; J.cr[key]=w;
    const add=w===2?5:2; G.rep=clamp((G.rep??40)+add,0,100); J.log.push({y:G.year,t:`${T.n} ${w===2?'우승':'준우승'}`});
    try{ wire('아마',`${J.n}, ${T.n} ${w===2?'우승':'준우승'}`); }catch(e){}
    try{ mail(J.n,`${T.n} ${w===2?'우승':'준우승'}`,`${T.n}에서 ${w===2?'우승':'준우승'}했습니다. 명성 +${add}(지금 ${Math.round(G.rep)}), 내년 후원금 +${money(w===2?30:15)}.`,{kind:'경력'}); }catch(e){} }
  const D=G.draft; if(D&&D.done&&D.y===G.year&&!J.cr['d'+G.year]){ const P=Object.values(G.players).filter(p=>p.school===J.n&&p.draft&&p.draft.y===G.year&&p.draft.tid!=null); J.cr['d'+G.year]=P.length||-1;
    if(P.length){ const add=Math.min(6,Math.round(P.length*1.5)); G.rep=clamp((G.rep??40)+add,0,100); J.log.push({y:G.year,t:`제자 ${P.length}명 프로 지명`});
      try{ mail(J.n,`제자 ${P.length}명 프로 지명`,`${P.map(p=>`${p.name}(${tshort(p.draft.tid)} ${dpkTxt(p.draft)})`).join(', ')}. 명성 +${add}.`,{kind:'경력'}); }catch(e){} } }
  if(o&&o.m===9&&o.d===2&&L&&L.y===G.year&&!J.cr['s'+G.year]){ J.cr['s'+G.year]=1; const r=hsDirRec(L,J.n), tr=hsDirTours(L,J.n).filter(x=>x.res!=='탈락');
    try{ mail(J.n,`${G.year} 시즌 정리`,`주말리그 ${r?`${r[0]}승 ${r[1]}패${r[2]?` ${r[2]}무`:''}`:'기록 없음'}${tr.length?` · ${tr.map(x=>x.n+' '+x.res).join(', ')}`:''}. 9월부터 동계 전지훈련을, 12월까지 장학금 단계를 정해 두면 1월 1일에 반영됩니다.`,{kind:'경력'}); }catch(e){} } }
function hsDirLeave(why){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; (G.hsdHist=G.hsdHist||[]).push({n:J.n,y0:J.y0,y1:G.year,why,log:J.log.slice(-12)}); G.hsDir=null; G.hsdCand=null;
  try{ wire('아마',`${meName()||'운영 이사'}, ${J.n} 운영 이사 ${why==='pro'?'떠나 프로 구단 단장으로':'사임'}`); }catch(e){} return ''; }
function hsDirQuit(){ return hsDirLeave('quit'); }
