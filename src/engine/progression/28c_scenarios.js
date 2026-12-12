/* ===== 시나리오로 시작 (owner roadmap 11-29, scenarios 12-12) =====
   A scenario is a 단장 취임 winter start (worldWinter) where the club is fixed by the scenario and only that club's starting conditions change,
   through deterministic edits after claimTeam (no main R(), no new randomness). AI clubs keep their normal rules.
   G.scn = {id, tid, y0: first season, dl: last judged season, st: 'run'|'ok'|'fail', ry: season of the result, ...per-scenario fields}.
   Judging runs inside the season settlement (settlementCore -> scnSettle) with the club's real results: success = owner trust bonus + news,
   failure = dismissal through the normal firedFlow (G.unemp). The star scenario can also fail in the winter when the star signs elsewhere.
   scnDaily: milestone mails (July 1 progress, star FA status, crisis parent-company cut for the second season). The default new game never sets G.scn. */
const SCN_IDS=['rebuild','crisis','dynasty','expansion','star'];
const SCN={
  rebuild:{t:'꼴찌 재건',n:3,lv:2,tag:'재건',goal:'3시즌 안에 가을야구(정규시즌 5위 안)',sum:'지난 시즌 꼴찌 구단입니다. 예산은 적지만 구단주가 기다려 줍니다.'},
  crisis:{t:'모기업 위기',n:3,lv:3,tag:'재정',goal:'두 시즌 연속 현금 흑자(시즌 손익에서 빚 상환을 뺀 금액), 그동안 정규시즌 7위 안 유지',sum:'모기업이 구조조정에 들어가 지원을 크게 줄였고, 구단에는 은행 빚이 있습니다.'},
  dynasty:{t:'왕조 지키기',n:2,lv:3,tag:'우승',goal:'2시즌 안에 한국시리즈 우승, 해마다 연봉 총액은 구단주 상한 아래',sum:'지난 시즌 우승 구단입니다. 주축은 나이가 들고 계약이 끝나 가는데, 구단주는 연봉 총액을 더 늘리지 않겠다고 합니다.'},
  expansion:{t:'신생 구단',n:2,lv:1,tag:'창단 지원',goal:'2년 차 시즌 승률 .450 이상',sum:'예상 전력이 하위권인 구단에 창단 지원 패키지(두 시즌 모기업 지원 증액, 추가 자금)를 줍니다.'},
  star:{t:'스타 잔류',n:2,lv:2,tag:'간판',goal:'첫 시즌 뒤 FA가 되는 간판 선수를 붙잡고 2년 차 시즌 5위 안',sum:'구단 간판 선수가 첫 시즌을 마치면 FA 자격을 얻습니다.'}
};
const SCN_TRUST_OK=12, SCN_CRISIS_LOAN=6000, SCN_REB_D=-.12, SCN_EXP_D=.2, SCN_EXP_CASH=3000, SCN_DYN_LIM=1.05;
function scnY0(){ return G.winS&&G.winS.y===G.year+1?G.winS.y:G.year; }
function scnOn(){ const S=G&&G.scn; return !!(S&&S.tid===G.user&&!G.unemp); }
/* star candidates: domestic, not under an FA or multi-year deal, FA after the first season (two service seasons short now: this winter's credit
   for last season, then the first season), with enough playing time last season for the credit, aged 24-33 */
function scnStarCands(){ const Y1=scnY0()-1; return Object.values(G.players).filter(p=>p.team!=null&&!p.foreign&&!p.faC&&!p.ext&&!p.extNext&&p.lastFA==null&&p.age>=24&&p.age<=33&&faSvc(p)-(p.svc||0)===2&&(()=>{ try{ return G.year===Y1?faSvcOk(p):true; }catch(e){ return false; } })()&&team(p.team)&&!team(p.team).indie).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id); }
/* the club of each scenario in this world (pure, no RNG). Called on the take-mode world after the real-standings rebalance */
function scnPicks(){ const out={}; try{ const Y0=scnY0(), H=[...(G.history||[])].reverse().find(h=>h.y===Y0-1&&h.order)||null;
  const ord=H?H.order.map(o=>o.tid):(G.proj||G.teams.map(t=>t.id)), par=id=>team(id)&&!team(id).indie, N=ord.length, rkOf=id=>ord.indexOf(id)+1;
  const champ=H&&H.champ!=null?H.champ:ord[0], last=ord[N-1], runner=H&&H.runner!=null?H.runner:null;
  /* scenario-first picker (12-12): each scenario lists every club that fits (first entry = the original single pick), with the reason it fits */
  const set=(id,L)=>{ if(L.length)out[id]=Object.assign({},L[0],{list:L}); };
  set('rebuild',[...ord].reverse().slice(0,3).filter(id=>id!==champ&&team(id)).map((id,i)=>({tid:id,rk:rkOf(id),why:`지난 시즌 ${rkOf(id)}위${i===0?' · 꼴찌':' · 최하위권'}`})));
  set('dynasty',[champ,runner].filter((id,i,a)=>id!=null&&team(id)&&a.indexOf(id)===i).map(id=>({tid:id,why:id===champ?'지난 시즌 한국시리즈 우승':'지난 시즌 한국시리즈 준우승'})));
  const pay=id=>{ try{ return capInfo0(id).pay; }catch(e){ return 0; } }, payRk=[...ord].sort((a,b)=>pay(b)-pay(a)||a-b);
  const crL=ord.filter(id=>par(id)&&id!==champ&&id!==last).sort((a,b)=>pay(b)-pay(a)||a-b).slice(0,3); set('crisis',crL.map(id=>({tid:id,why:`연봉 총액 ${payRk.indexOf(id)+1}위(${money(pay(id))}) · 모기업 지원 의존`})));
  const born=G.teams.filter(t=>t.born!=null&&!t.indie&&Y0-t.born<=3).sort((a,b)=>b.born-a.born||a.id-b.id), proj=G.proj||ord, pjRk=id=>proj.indexOf(id)+1;
  const exL=born.length?born.map(t=>({tid:t.id,born:true,why:`창단 ${Math.max(1,Y0-t.born)}년 차 구단`})):[...proj].reverse().filter(id=>par(id)&&id!==last&&id!==champ&&id!==crL[0]).slice(0,3).map(id=>({tid:id,born:false,why:`예상 전력 ${pjRk(id)}위 · 하위권`}));
  set('expansion',exL);
  const seen=new Set(), stL=[]; for(const p of scnStarCands()){ if(seen.has(p.team))continue; seen.add(p.team); stL.push({tid:p.team,pid:p.id,name:p.name,pos:p.pos,age:p.age,why:`간판 ${p.name}(${p.pos}, ${p.age}세) 첫 시즌 뒤 FA`}); if(stL.length>=3)break; }
  set('star',stL);
  }catch(e){ console.error(e); } return out; }
/* the clubs a scenario offers (scenario-first picker), and whether a club fits */
function scnClubs(id,P){ const k=(P||scnPicks())[id]; return k&&k.list||[]; }
function scnFit(id,tid,P){ return scnClubs(id,P).find(c=>c.tid===tid)||null; }
/* facts for the picker card and the intro mail (read only) */
function scnFacts(id,tid){ const L=[]; try{ const Y1=scnY0()-1, H=G.history.find(h=>h.y===Y1), rk=H&&H.order?H.order.findIndex(o=>o.tid===tid)+1:0, ci=capInfo0(tid), dom=domestic(tid);
  if(rk)L.push(`지난 시즌 ${rk}위${H.champ===tid?' · 한국시리즈 우승':H.runner===tid?' · 준우승':''}`);
  L.push(`연봉 총액 ${money(ci.pay)} / 캡 ${money(ci.cap)}`);
  if(id==='dynasty'){ const reg=dom.filter(p=>ovr(p)>=50); const old=reg.filter(p=>p.age>=31).length, exp=reg.filter(p=>{ try{ return ctrlYears(p)<=2; }catch(e){ return false; } }).length; L.push(`주전급 중 31세 이상 ${old}명 · 두 시즌 안에 계약이 끝나는 선수 ${exp}명`); }
  }catch(e){} return L; }
/* after claimTeam: the chosen club's conditions, the scenario record and the owner's scenario letter */
function scnStart(id,tid,fit){ const D=SCN[id]; fit=fit||scnFit(id,tid); if(!D||tid==null||!team(tid)||!fit||fit.tid!==tid)return null; /* only a club the scenario offers (fit: its picker entry, computed on the preview world) */ const t=team(tid), Y0=scnY0(), pk=fit, S={id,tid,y0:Y0,dl:Y0+D.n-1,st:'run',d:G.day,log:[]};
  const own=(()=>{ try{ return bossOf(tid).own.name; }catch(e){ return '구단주'; } })(); let cond=[];
  if(id==='rebuild'){ if(!t.indie){ t.aust={k:0,d:SCN_REB_D,strict:false,y0:Y0,y1:Y0+2,scn:1}; cond.push(`세 시즌 동안 모기업 지원 한도 ${Math.round(-SCN_REB_D*100)}% 감액`); }
    t.cash=Math.round(t.cash*.75/10)*10; cond.push(`시작 자금 ${money(t.cash)}`); t.trust=Math.max(t.trust,70); S.patient=1; cond.push('구단주 신뢰 70에서 시작, 마지막 시즌 전에는 성적만으로 경질하지 않음');
    try{ prInit(); G.pr.fan=Math.min(G.pr.fan,45); }catch(e){} cond.push('팬 여론이 차갑습니다'); }
  if(id==='crisis'){ t.pcEv={y:Y0,k:'freeze',d:G.day}; try{ b3PcEv(t,PC_EV.freeze.m,PC_EV.freeze.cap); }catch(e){} S.pcNext=1; cond.push(`첫 시즌 모기업 지원 한도 ${Math.round((1-PC_EV.freeze.m)*100)}% 감액(그룹 구조조정), 둘째 시즌도 ${Math.round((1-PC_EV.cut.m)*100)}% 감액`);
    const L=t.loans=t.loans||[]; G.loanSeq=(G.loanSeq||0)+1; let rate=.06; try{ rate=Math.max(.05,PC_STR[pcStrOf(t).g].rate+.01); }catch(e){}
    L.push({id:G.loanSeq,src:'bank',amt:SCN_CRISIS_LOAN,bal:SCN_CRISIS_LOAN,rate,n:3,y1:Y0,from:G.day,d:G.day,y:G.year,accI:0,scn:1}); cond.push(`은행 빚 ${money(SCN_CRISIS_LOAN)}(연 ${Math.round(rate*1000)/10}%, 세 시즌 분할 상환)`);
    t.cash=Math.min(t.cash,1500); cond.push(`시작 자금 ${money(t.cash)}`); t.trust=Math.min(t.trust,50); }
  if(id==='dynasty'){ t.trust=Math.min(t.trust,55); cond.push('구단주 신뢰 55: 우승 구단이라 기대가 높습니다'); const base=capPay(tid), cap=capOf(Y0); S.lim=Math.max(MIN_SAL*60,Math.min(cap,Math.round(base*SCN_DYN_LIM/100)*100)); cond.push(`연봉 총액 상한 ${money(S.lim)}(지난 시즌 ${money(base)}의 ${Math.round(SCN_DYN_LIM*100)}%, 리그 샐러리캡 ${money(cap)})`); }
  if(id==='expansion'){ if(!t.indie){ t.aust={k:0,d:SCN_EXP_D,strict:false,y0:Y0,y1:Y0+1,scn:1}; cond.push(`두 시즌 동안 모기업 지원 한도 ${Math.round(SCN_EXP_D*100)}% 증액`); } t.cash+=SCN_EXP_CASH; cond.push(`창단 지원 자금 ${money(SCN_EXP_CASH)} 추가(시작 자금 ${money(t.cash)})`); S.born=!!pk.born; }
  if(id==='star'){ const p=G.players[pk.pid]; if(!p||p.team!==tid)return null; S.pid=p.id; S.name=p.name; cond.push(`간판 ${p.name}(${p.pos}, ${p.age}세): 첫 시즌을 마치면 FA`); cond.push('포스팅(해외 진출) 요청을 허락하거나 트레이드로 내보내도 과제 실패'); }
  S.cond=cond; G.scn=S;
  const facts=scnFacts(id,tid);
  mail('구단주실',`시나리오 「${D.t}」: 구단주의 주문`,[`${own}입니다. ${D.sum}`,`목표: ${scnGoalTxt(S)}\n기한: ${S.dl}시즌 결산까지(${D.n}시즌)`,`출발 조건\n· ${cond.join('\n· ')}${facts.length?'\n· '+facts.join('\n· '):''}`,
    `목표를 이루면 그 시즌 결산 때 구단주 신뢰가 크게 오르고 언론이 다룹니다. 기한 안에 이루지 못하면${id==='crisis'?', 또는 그사이 7위 밖으로 떨어지면':id==='dynasty'?', 또는 시즌을 마칠 때 연봉 총액이 상한을 넘으면':id==='star'?', 또는 간판 선수가 다른 구단과 계약하면':''} 단장을 교체하겠습니다.`,
    '진행 상황은 홈 위쪽 목표 줄과 구단 › 구단주 화면에서 볼 수 있습니다.'].join('\n\n'),{kind:'구단주',imp:true,acts:[{l:'구단주 보기',a:'go',v:'club:owner'}]});
  try{ news('구단',`${tshort(tid)}, 새 단장에게 「${D.t}」 과제`,`${tname(tid)}이(가) 새 단장에게 ${D.n}시즌 기한의 과제를 맡겼습니다. ${D.sum} 목표는 ${scnGoalTxt(S)}입니다.`,0,{tid}); }catch(e){}
  return S; }
/* crisis: the season's cash result = settlement profit minus the loan principal repaid that season */
function scnCash(fin){ return fin?Math.round((fin.net||0)-(fin.loanRep||0)):0; }
function scnGoalTxt(S){ return S.id==='star'?`첫 시즌 뒤 FA가 되는 ${S.name||'간판 선수'}을(를) 붙잡고 ${S.y0+1}시즌 정규시즌 5위 안`:SCN[S.id].goal; }
/* settlement (settlementCore): returns {d, line, fail, msg} for this season or null. No RNG */
function scnSettle(y,rk,ps,fin,uo){ const S=G.scn; if(!S||S.st!=='run'||S.tid!==G.user||G.unemp||y<S.y0)return null; const D=SCN[S.id], last=y>=S.dl, left=S.dl-y; let res=null, why='', prog='';
  const wp=uo&&uo.w+uo.l>0?uo.w/(uo.w+uo.l):0;
  if(S.id==='rebuild'){ if(rk<=5){ res='ok'; why=`정규시즌 ${rk}위로 가을야구에 나갔습니다.`; } else if(last){ res='fail'; why=`${D.n}시즌 안에 가을야구에 나가지 못했습니다(마지막 시즌 ${rk}위).`; } else prog=`${rk}위. 남은 시즌 ${left}.`; }
  if(S.id==='crisis'){ const cf=scnCash(fin), pos=cf>0; S.streak=pos?(S.streak||0)+1:0; (S.nets=S.nets||[]).push([y,cf]);
    if(rk>7){ res='fail'; why=`정규시즌 ${rk}위로 7위 밖으로 떨어졌습니다.`; } else if(S.streak>=2){ res='ok'; why=`두 시즌 연속 현금 흑자(${S.nets.slice(-2).map(x=>money(x[1])).join(', ')})를 내며 ${rk}위를 지켰습니다.`; }
    else if(S.streak+left<2){ res='fail'; why=`기한 안에 두 시즌 연속 현금 흑자를 낼 수 없게 됐습니다(올해 ${money(cf)}).`; } else prog=`올해 현금 흐름 ${money(cf)}(손익 ${money(fin?fin.net:0)}, 빚 상환 ${money(fin&&fin.loanRep||0)}), 연속 흑자 ${S.streak}시즌. ${rk}위.`; }
  if(S.id==='dynasty'){ const pay=capPay(G.user); if(fin&&fin.tax>0){ res='fail'; why=`연봉 총액이 샐러리캡을 넘어 경쟁균형세 ${money(fin.tax)}를 냈습니다.`; } else if(S.lim&&pay>S.lim){ res='fail'; why=`연봉 총액 ${money(pay)}이(가) 구단주 상한 ${money(S.lim)}을(를) 넘었습니다.`; } else if(ps&&ps.champ===G.user){ res='ok'; why='한국시리즈 우승을 지켰습니다.'; }
    else if(last){ res='fail'; why=`${D.n}시즌 안에 한국시리즈 정상에 다시 서지 못했습니다.`; } else prog=`${rk}위로 우승하지 못했습니다. 남은 시즌 ${left}.`; }
  if(S.id==='expansion'){ const yr=y-S.y0+1; if(yr>=2){ if(wp>=.45){ res='ok'; why=`2년 차 승률 ${fmt3(wp)}로 기준(.450)을 넘었습니다.`; } else { res='fail'; why=`2년 차 승률 ${fmt3(wp)}로 기준(.450)에 못 미쳤습니다.`; } } else prog=`1년 차 승률 ${fmt3(wp)}. 내년 기준은 .450입니다.`; }
  if(S.id==='star'){ const p=G.players[S.pid], here=!!(p&&p.team===G.user); if(y>S.y0){ if(!here){ res='fail'; why=`${S.name}이(가) 구단에 남지 않았습니다.`; } else if(rk<=5){ res='ok'; why=`${S.name}을(를) 지키고 ${rk}위로 5위 안에 들었습니다.`; } else { res='fail'; why=`${S.name}은(는) 남았지만 ${rk}위로 5위 안에 들지 못했습니다.`; } }
    else if(!here){ res='fail'; why=`${S.name}이(가) 구단을 떠났습니다.`; } else prog=`${rk}위. 이제 ${S.name}의 FA 협상입니다.`; }
  S.log.push({y,rk,res:res||'run',txt:res?why:prog});
  if(res==='ok'){ S.st='ok'; S.ry=y; const own=(()=>{ try{ return bossOf(G.user).own.name; }catch(e){ return '구단주'; } })();
    mail('구단주실',`시나리오 「${D.t}」 목표 달성`,`${own}입니다. ${why}\n\n약속을 지켜 주셨습니다. 구단주 신뢰에 큰 폭으로 반영하겠습니다. 앞으로는 보통 시즌처럼 평가합니다.`,{kind:'구단주',imp:true});
    try{ news('구단',`${tshort(G.user)} ${meName()?meName()+' ':''}단장, 「${D.t}」 과제 완수`,`${tname(G.user)} 단장이 취임 때 받은 과제를 ${y}시즌에 이뤘습니다. ${why}`,2,{tid:G.user}); }catch(e){}
    try{ chron('join',`시나리오 「${D.t}」 목표 달성 · ${why}`,null,G.user); }catch(e){}
    return {d:SCN_TRUST_OK,line:[`시나리오 「${D.t}」 목표 달성`,SCN_TRUST_OK]}; }
  if(res==='fail'){ S.st='fail'; S.ry=y; return {fail:true,msg:`시나리오 「${D.t}」 목표를 이루지 못해 ${y}시즌을 끝으로 경질되었습니다. ${why}`,line:[`시나리오 「${D.t}」 실패`,0]}; }
  mail('구단주실',`시나리오 「${D.t}」 중간 점검: ${y}시즌`,`${prog}\n\n목표: ${scnGoalTxt(S)}\n기한: ${S.dl}시즌 결산까지 ${left}시즌 남았습니다.${S.patient&&!last?'\n\n재건 기간이라 성적만으로 단장을 바꾸지는 않겠습니다. 다만 마지막 시즌은 결과로 보겠습니다.':''}`,{kind:'구단주'});
  return {d:0,patient:!!(S.patient&&!last)}; }
/* the star scenario fails as soon as the star signs with another club (or leaves the league): dismissal through the normal path */
function scnFail(msg){ const S=G.scn; if(!S||S.st!=='run')return; S.st='fail'; S.ry=G.year; S.log.push({y:G.year,res:'fail',txt:msg}); withRng(rngHash('scnFire',G.year,G.day,S.tid),()=>firedFlow(G.year,`시나리오 「${SCN[S.id].t}」 목표를 이루지 못해 경질되었습니다. ${msg}`)); }
function scnDaily(o){ const S=G.scn; if(!S||S.st!=='run'||S.tid!==G.user||G.unemp)return; const D=SCN[S.id]; o=o||dobj(G.day);
  if(S.id==='crisis'&&S.pcNext&&G.year===S.y0&&o.m===11&&o.d<=11&&G.day>=G.cal.end){ const t=team(S.tid); const on=pcEvApply(t,S.y0+1,'cut'); t.pcEv.sc=1; if(on)t.pcEv.b3=1; S.pcNext=0; /* review9 12-12: the second-year budget takes the cut like any parent-company event (19_budget pcEvApply) */
    mail('구단주실',`${PC_EV.cut.t}: ${S.y0+1}시즌 지원 축소`,`그룹 사정이 아직 나아지지 않았습니다. ${S.y0+1}시즌 모기업 지원 한도도 약 ${Math.round((1-PC_EV.cut.m)*100)}% 줄입니다. 흑자 목표는 그대로입니다.`,{kind:'재정',imp:true}); }
  if(S.id==='star'){ const p=G.players[S.pid];
    if(!p||(p.team!=null&&p.team!==G.user)){ const where=p&&p.team!=null?`${tname(p.team)}와(과) 계약했습니다`:(G.abroad||[]).some(a=>a.id===S.pid)?'해외 리그로 떠났습니다':'리그를 떠났습니다'; try{ news('구단',`${tshort(S.tid)} 간판 ${S.name}, 결국 이적`,`${S.name}이(가) ${where}. 구단은 간판을 지키지 못했습니다.`,-2,{tid:S.tid}); }catch(e){} return scnFail(`${S.name}이(가) ${where}.`); }
    if(p.team==null&&!S.fa){ S.fa=1; mail('구단주실',`${S.name} FA 시장에`,`${S.name}이(가) FA 시장에 나갔습니다. 다른 구단과 계약하면 이번 과제는 실패입니다. FA 화면에서 먼저 조건을 제시해 주세요.`,{kind:'구단주',imp:true,acts:[{l:'FA 보기',a:'go',v:'market:fa'}]}); }
    if(p.team===G.user&&!S.kept&&(S.fa||p.ext||p.extNext||(p.faC&&p.lastFA!=null&&p.lastFA>=S.y0))){ S.kept=1; mail('구단주실',`${S.name} 잔류`,`${S.name}을(를) 붙잡았습니다. 이제 ${S.y0+1}시즌 5위 안이 남았습니다.`,{kind:'구단주'}); try{ news('구단',`${tshort(S.tid)}, 간판 ${S.name} 잔류`,`${tname(S.tid)}이(가) ${S.name}을(를) 붙잡았습니다.`,1,{tid:S.tid}); }catch(e){} } }
  if(o.m===7&&o.d===1&&period()==='season'&&S.mid!==G.year){ S.mid=G.year; const rk=rankOf(G.user), r=G.sea&&G.sea.rec&&G.sea.rec[G.user]||{w:0,l:0}, wp=r.w+r.l?r.w/(r.w+r.l):0;
    const line=S.id==='rebuild'?`지금 ${rk}위입니다. 5위 안이 목표입니다.`:S.id==='crisis'?`지금 ${rk}위입니다(7위 안 유지). 시즌 손익 전망은 재정 화면에서 보세요. 연속 흑자 ${S.streak||0}시즌.`:S.id==='dynasty'?(()=>{ const ci=capInfo(G.user); const lim=S.lim||ci.cap; return `지금 ${rk}위입니다. 연봉 총액 ${money(ci.pay)} / 상한 ${money(lim)}${ci.pay>lim?`, ${money(ci.pay-lim)} 초과: 시즌 끝까지 줄이지 않으면 실패입니다`:''}.`; })()
      :S.id==='expansion'?`승률 ${fmt3(wp)}입니다${G.year>S.y0?'. 올해 .450이 기준입니다':'. 내년 .450이 기준입니다'}.`:`지금 ${rk}위입니다. ${S.name}은(는) ${(G.players[S.pid]||{}).team===G.user?'구단에 있습니다':'구단에 없습니다'}.`;
    mail('구단주실',`시나리오 「${D.t}」 7월 점검`,`${line}\n\n목표: ${scnGoalTxt(S)} · 기한 ${S.dl}시즌.`,{kind:'구단주'}); } }
/* home strip and owner screen text (read only) */
function scnStatus(){ const S=G.scn; if(!S)return null; const D=SCN[S.id]; let now='';
  try{ const rk=period()==='season'||period()==='post'?rankOf(G.user):null;
    if(S.id==='rebuild')now=rk?`지금 ${rk}위 · 5위 안 필요`:'5위 안 필요';
    else if(S.id==='crisis')now=`연속 흑자 ${S.streak||0}/2시즌${rk?` · 지금 ${rk}위(7위 안)`:''}`;
    else if(S.id==='dynasty'){ const ci=capInfo(G.user), lim=S.lim||ci.cap; now=ci.pay>lim?`연봉 상한 ${money(ci.pay-lim)} 초과`:`연봉 상한까지 ${money(lim-ci.pay)}`; if(rk)now+=` · 지금 ${rk}위`; }
    else if(S.id==='expansion'){ const r=G.sea&&G.sea.rec&&G.sea.rec[G.user]; now=r&&r.w+r.l?`승률 ${fmt3(r.w/(r.w+r.l))} · 기준 .450(${S.y0+1}시즌)`:`기준 .450(${S.y0+1}시즌)`; }
    else if(S.id==='star'){ const p=G.players[S.pid]; now=!p||p.team!==G.user&&p.team!=null?`${S.name} 이적`:p.team==null?`${S.name} FA 협상 중`:S.kept?`${S.name} 잔류 · ${rk?`지금 ${rk}위 · `:''}5위 안 필요`:`${S.name} 계약 ${ctrlYears(p)}년 남음`; }
  }catch(e){}
  const yr=Math.max(1,Math.min(D.n,(G.year>=S.y0?G.year:S.y0-1)-S.y0+1));
  return {t:D.t,goal:scnGoalTxt(S),dl:S.dl,yr:G.year<S.y0?0:yr,n:D.n,now,st:S.st,ry:S.ry,cond:S.cond||[],log:S.log||[]}; }
