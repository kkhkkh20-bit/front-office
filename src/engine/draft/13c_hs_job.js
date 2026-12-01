/* ===== 고교 감독 커리어 (owner 12-01 "고교리그 활성화, 내가 거기 감독이나 단장 될 수 있게") =====
   - 야인(G.unemp)일 때 고교 야구부 감독을 맡을 수 있다. 매달 감독을 구하는 학교 4곳이 나온다(명성이 높을수록 강한 학교도).
     고교 야구부에는 단장 자리가 없어 감독으로 부임한다.
   - 맡으면 그 학교 감독(S.coach)이 나다. 지도 성향(HS_STY 4가지)은 AI 감독과 같은 규칙으로 성장·기용에 들어간다(1년에 한 번 바꿈).
     에이스와 4번 타자를 지정할 수 있다. 그 밖의 기용·투구 수 규정은 AI 학교와 같다(13_amateur_league amSide → hsjPlan).
   - 성적은 실제 경기 그대로. 전국대회 우승·준우승과 제자의 프로 지명이 명성(G.rep)을 올린다. 명성은 프로 구단 단장 제의(야인 흐름)에 그대로 쓰인다.
   - 프로 단장으로 부임하면(G.unemp가 풀리면) 다음 날 학교를 떠나고 학교는 새 감독을 맞는다. 직접 사임할 수도 있다.
   난수: 주 R() 흐름은 바꾸지 않는다(자리 목록·새 감독은 withRng 고정 씨앗). 세계 생성 중에는 아무것도 하지 않는다 */
const HSJ_N=4;
function hsJob(){ return (typeof G!=='undefined'&&G&&G.hsJob)||null; }
function hsJobSchool(){ const J=hsJob(); return J?(schList()[J.n]||null):null; }
/* 감독을 구하는 학교: 그달 고정. 명성 40이면 전력 60까지, 80이면 80까지 */
function hsJobOpenings(){ if(WORLD_BUILD>0||!G.unemp||G.hsJob)return []; const o=dobj(G.day), key=G.year*12+o.m, C=G.hsOpen; if(C&&C.k===key)return C.L.filter(n=>schList()[n]);
  const rep=G.rep??40, cap=40+rep*.5, pool=Object.values(schList()).filter(S=>S.coach&&!S.coach.user&&S.lv<=cap).map(S=>S.n).sort();
  const L=withRng(rngHash('hsOpen',G.year,o.m),()=>{ const P=[...pool], out=[]; while(out.length<HSJ_N&&P.length)out.push(P.splice(Math.floor(R()*P.length),1)[0]); return out; });
  G.hsOpen={k:key,L}; return L; }
function hsJobWhy(n){ if(!G.unemp)return '프로 구단을 맡고 있을 때는 고교 감독을 할 수 없습니다. 구단을 떠나 야인이 되면 맡을 수 있습니다.'; if(G.hsJob)return '이미 고교 야구부를 맡고 있습니다.'; if(!hsJobOpenings().includes(n))return '이번 달 감독을 구하는 학교가 아닙니다.'; return ''; }
function hsJobTake(n){ const w=hsJobWhy(n); if(w)return w; const S=schList()[n], old=S.coach;
  const me={id:'user',name:meName()||'감독',age:(G.gmP&&G.gmP.age)||50,sty:(old&&old.sty)||'육성형',rep:Math.round(G.rep??40),ob:null,from:null,car:'프로 단장 출신',alma:false,y0:G.year,user:true};
  schSetCoach(S,me,'user'); G.hsJob={n,y0:G.year,d0:G.day,ace:null,cl:null,styY:null,cr:{},log:[{y:G.year,t:'감독 부임'}]}; G.hsOpen=null;
  try{ wire('아마',`프로 단장 출신 ${me.name}, ${n} 야구부 감독 부임${old?` · 전임 ${old.name} 감독 후임`:''}`); }catch(e){}
  try{ mail(n,`${n} 야구부 감독 부임`,`${n} 야구부를 맡았습니다. 아마추어 야구 › 내 학교에서 지도 성향·에이스·4번 타자를 정하고 경기 결과를 봅니다. 전국대회 성적과 제자의 프로 지명이 명성을 올리고, 프로 구단 제의도 계속 받을 수 있습니다.`,{kind:'경력'}); }catch(e){}
  return ''; }
/* 지도 성향: 1년에 한 번 */
function hsJobSty(sty){ const J=hsJob(), S=hsJobSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(!HS_STY.includes(sty))return '없는 성향입니다.'; if(S.coach.sty===sty)return ''; if(J.styY===G.year)return '지도 성향은 1년에 한 번만 바꿀 수 있습니다.'; S.coach.sty=sty; J.styY=G.year; return ''; }
/* 에이스(ace)·4번 타자(cl) 지정. 빈 값이면 해제 */
function hsJobRoster(){ const J=hsJob(); if(!J)return null; try{ return amRosters(G.year)[J.n]||null; }catch(e){ return null; } }
function hsJobPick(k,id){ const J=hsJob(); if(!J)return '맡은 학교가 없습니다.'; if(k!=='ace'&&k!=='cl')return ''; if(!id){ J[k]=null; return ''; }
  const T=hsJobRoster(), L=T?(k==='ace'?T.P:T.B):[]; if(!L.some(u=>String(u.id)===String(id)))return '우리 학교 선수가 아닙니다.'; J[k]=L.find(u=>String(u.id)===String(id)).id; return ''; }
/* 경기 기용(amSide에서): 지정한 4번 타자를 4번에(벤치면 9번째 타자 대신), 에이스는 던질 수 있으면 먼저. 규정(투구 수·휴식)은 그대로 */
function hsjPlan(sch,lvl,T,ok,lineup,P){ const J=hsJob(); if(!J||J.n!==sch||lvl!=='hs')return;
  if(J.cl!=null){ let i=lineup.findIndex(u=>u.id===J.cl); if(i<0){ const u=T.B.find(x=>x.id===J.cl&&ok(x)); if(u&&lineup.length){ lineup.pop(); lineup.push(u); i=lineup.length-1; } } if(i>=0&&lineup.length>3&&i!==3){ const [u]=lineup.splice(i,1); lineup.splice(3,0,u); } }
  if(J.ace!=null){ const i=P.findIndex(u=>u.id===J.ace); if(i>0){ const [u]=P.splice(i,1); P.unshift(u); } } }
/* 시즌 성적(주말리그): [승,패,무,득,실] */
function hsJobRec(S,n){ S=S||G.amL; if(!S||!S.rec)return null; for(const g in S.rec)if(S.rec[g]&&S.rec[g][n])return S.rec[g][n]; return null; }
function hsJobTours(S,n){ S=S||G.amL; const out=[]; if(!S||!S.tour)return out; for(const k in S.tour){ const T=S.tour[k]; if(!T||T.k==='ct')continue; const alive=T.cur&&T.cur.includes(n); const inIt=alive||T.rd.some(r=>r.some(x=>x[0]===n||x[1]===n));
    if(!inIt&&!(T.cur||[]).includes(n))continue; out.push({k,n:T.n,res:T.ch===n?'우승':T.ru===n?'준우승':T.ch?'탈락':alive?'진행 중':'탈락'}); } return out; }
/* 매일(amDaily 끝): 프로 부임하면 떠나기, 전국대회·지명 성과를 명성으로 */
function hsJobDaily(o){ const J=hsJob(); if(!J||WORLD_BUILD>0)return; const S=hsJobSchool(); if(!S){ G.hsJob=null; return; }
  if(!G.unemp){ hsJobLeave('pro'); return; }
  const L=G.amL; if(L&&L.y===G.year&&L.tour)for(const k in L.tour){ const T=L.tour[k]; if(!T||!T.ch||k==='ct')continue; const key=G.year+':'+k; if(J.cr[key])continue; const w=T.ch===J.n?2:T.ru===J.n?1:0; if(!w)continue; J.cr[key]=w;
    const add=w===2?5:2; G.rep=clamp((G.rep??40)+add,0,100); J.log.push({y:G.year,t:`${T.n} ${w===2?'우승':'준우승'}`});
    try{ wire('아마',`${J.n}, ${T.n} ${w===2?'우승':'준우승'}`); }catch(e){}
    try{ mail(J.n,`${T.n} ${w===2?'우승':'준우승'}`,`${T.n}에서 ${w===2?'우승':'준우승'}했습니다. 명성이 ${add} 올랐습니다(지금 ${Math.round(G.rep)}).`,{kind:'경력'}); }catch(e){} }
  const D=G.draft; if(D&&D.done&&D.y===G.year&&!J.cr['d'+G.year]){ const P=Object.values(G.players).filter(p=>p.school===J.n&&p.draft&&p.draft.y===G.year&&p.draft.tid!=null); J.cr['d'+G.year]=P.length||-1;
    if(P.length){ const add=Math.min(6,Math.round(P.length*1.5)); G.rep=clamp((G.rep??40)+add,0,100); J.log.push({y:G.year,t:`제자 ${P.length}명 프로 지명`});
      try{ mail(J.n,`제자 ${P.length}명 프로 지명`,`${P.map(p=>`${p.name}(${tshort(p.draft.tid)} ${dpkTxt(p.draft)})`).join(', ')}. 명성이 ${add} 올랐습니다.`,{kind:'경력'}); }catch(e){} } }
  if(o&&o.m===9&&o.d===2&&L&&L.y===G.year&&!J.cr['s'+G.year]){ J.cr['s'+G.year]=1; const r=hsJobRec(L,J.n), tr=hsJobTours(L,J.n).filter(x=>x.res!=='탈락');
    try{ mail(J.n,`${G.year} 시즌 정리`,`주말리그 ${r?`${r[0]}승 ${r[1]}패${r[2]?` ${r[2]}무`:''}`:'기록 없음'}${tr.length?` · ${tr.map(x=>x.n+' '+x.res).join(', ')}`:''}. 겨울 동안 선수들이 자라고, 1월에 새 시즌 명단이 꾸려집니다.`,{kind:'경력'}); }catch(e){} } }
/* 떠나기: 학교는 새 감독(고정 씨앗). 이력은 G.hsHist */
function hsJobLeave(why){ const J=hsJob(); if(!J)return '맡은 학교가 없습니다.'; const S=schList()[J.n];
  if(S){ const c=withRng(rngHash('hsLeave',J.n,G.year,G.day),()=>schNewCoach(S,false)); schSetCoach(S,c); }
  (G.hsHist=G.hsHist||[]).push({n:J.n,y0:J.y0,y1:G.year,why,log:J.log.slice(-12)}); G.hsJob=null;
  try{ wire('아마',`${meName()||'감독'} 감독, ${J.n} 떠나${why==='pro'?' 프로 구단 단장으로':''}`); }catch(e){}
  return ''; }
function hsJobQuit(){ return hsJobLeave('quit'); }
