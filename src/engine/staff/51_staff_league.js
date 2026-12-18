/* ===== 리그 공용 스태프 시장: 스카우트·전력분석원 =====
   10개 구단이 같은 후보 풀을 두고 경쟁한다. 다른 구단도 실제 스카우트·분석원을 두고, 그 실력이 그 구단의 드래프트·외국인 판단과 전력분석에 반영된다.
   후보는 연봉, 구단 위상(시장 규모·인기·최근 성적·단장 평판), 연고 지역, 야망을 보고 행선지를 고른다.
   비시즌(11~1월)에는 다른 구단 스태프를 데려올 수 있고, 다른 구단도 우리 스태프에게 손을 뻗는다.
   스태프는 해마다 경험이 쌓여 성장하고(젊을수록), 오래 일하면 충성도가 올라 잘 떠나지 않는다 */
/* 실제 인사 완료 시점에 구단 기록으로 남긴다. 제안·후보 조회에는 호출하지 않는다. */
function staffHistory(kind,s,action,tid,detail){ if(!s||tid==null)return; if(kind==='coach')cpProHistory(s,action,tid); if(kind==='coach'&&(action==='영입'||action==='재계약'||action==='잔류 계약'))s.sgD=G.day; /* sgD: 계약한 날. 코치 영입·재계약은 모두 이 기록을 지난다. 올해 계약한 코치는 그해 계약 정리 기간에도 다른 구단이 접촉하지 않는다(89d staffSignedThisYear) */ relMgrTenure(kind,s,action,tid); personNetworkTrace(kind,s,action,tid,detail); try{ relCareer(kind,s,action,tid,detail); }catch(e){} /* 인물 관계(84b_person_rels) */ const role=kind==='mgr'?'감독':kind==='coach'?(CROLE[s.role]?.l||'코치'):kind==='scout'?'스카우트':'전력분석원'; chron(kind,`${s.name} ${role} ${action}${detail?` (${detail})`:''}`,null,tid); }
const ST_SC_N=[4,7], ST_AN_N=[2,ANA_MAX];
function stAttr(s){ if(s.amb==null)s.amb=Math.round(clamp(50+hn('stamb',s.id)*20,5,95)); if(s.loy==null)s.loy=20; if(s.age==null)s.age=Math.round(clamp(44+hn('stage',s.id)*7,30,58)); return s; } /* 후보 카드를 볼 때도 불리므로 난수를 쓰지 않는다(검수 11-09zw #28) */
function stInit(){ if(G.lgStaff)return G.lgStaff; const L=G.lgStaff={}; for(const t of G.teams){ if(t.id===ME())continue; L[t.id]=stMakeTeam(t); stSync(t.id); }
  for(const s of G.scouts||[]){ stAttr(s); s.loy=Math.max(s.loy,ri(30,55)); } for(const a of anaList()){ stAttr(a); a.loy=Math.max(a.loy,ri(30,55)); } return L; }
/* AI 구단 스태프 목록(없으면 만든다). 우리 구단은 G.scouts/G.analysts를 쓰므로 null */
function stTeamL(tid){ if(tid===ME())return null; const L=stInit(); return L[tid]=L[tid]||stMakeTeam(team(tid)); }
/* 창단 리그라 모든 구단이 우리와 같은 조건(스카우트 5명: 능력 2~3·2·2·2·1, 분석원 3명: 능력 2)에서 시작한다.
   그 뒤 해마다 비시즌에 구단 재정·시장 규모에 따라 스태프를 늘리고 바꾼다(stAiHire) */
function stMakeTeam(t){ const sc=[], an=[];
  [ri(2,3),2,2,2,1].forEach(k=>{ const s=stAttr(mkScout(k)); s.loy=ri(20,70); sc.push(s); });
  ['opp','trk','vid'].forEach(r=>{ const a=stAttr(mkAnalyst(2,r)); a.loy=ri(20,70); an.push(a); });
  return {sc,an}; }
/* AI 구단의 스카우트 오차(scoutSd)를 실제 스카우트 실력에서 계산 */
function stSync(tid){ const L=G.lgStaff&&G.lgStaff[tid]; if(!L)return; const sk=L.sc.map(s=>s.skill).sort((a,b)=>b-a); const v=(sk[0]||1)*.55+(sk[1]||1)*.3+(sk[2]||1)*.15; const i=Math.floor(v), f=v-i;
  const staff=[...L.sc].sort((a,b)=>b.skill-a.skill).slice(0,3),weights=[.55,.3,.15],w=sum(staff.map((s,i)=>weights[i])),quality=w?sum(staff.map((s,i)=>weights[i]*(staffScoutFactor(s,{isP:true,prospect:true},tid)+staffScoutFactor(s,{isP:false,prospect:true},tid))/2))/w:1;
  team(tid).scoutSd=Math.round((SCOUT_SD[clamp(i,0,5)]*(1-f)+SCOUT_SD[clamp(i+1,0,5)]*f)*quality*10)/10; }
function stAnaPow(tid,role){ const L=G.lgStaff&&G.lgStaff[tid]; if(!L)return null; const v=L.an.filter(a=>a.role===role).map(anaNow).sort((a,b)=>b-a); return (v[0]||0)+(v[1]||0)*.6+(v[2]||0)*.3; }
/* 구단 위상: 큰 시장·인기·최근 성적·단장 평판 */
/* 구단 명성(FM의 평판): 시장·인기·최근 성적·최근 10년 우승·시설·단장 평판. FA·외국인·스태프가 행선지를 고를 때 본다 */
function clubPrestigeParts(tid){ const t=team(tid); const P=[]; P.push(['기본',50]); P.push(['시장 규모',(t.market-1)*45]); P.push(['구단 인기',(clamp(t.pop,0,1.6)-1)*25]); if(t.indie)P.push(['모기업 없음',-8]);
  const since=finClubEra(tid)?.fromYear;
  const history=since==null?G.history||[]:(G.history||[]).filter(h=>h.y>=since);
  let rs=0; const H=history.slice(-2); H.forEach((h,j)=>{ const i0=h.order.findIndex(o=>o.tid===tid), i=i0<0?i0:seasonEq(h,tid,i0+1)-1; /* two leagues: league place on the 10-club scale (plan stage 2) */ if(i>=0)rs+=(4.5-i)*(j===H.length-1?2.2:1.2); if(h.champ===tid)rs+=j===H.length-1?12:6; }); P.push(['최근 2년 성적',rs]);
  const old=history.filter(h=>h.champ===tid&&h.y>=G.year-10&&!H.includes(h)).length; if(old)P.push([`최근 10년 우승 ${old}회`,old*3]); const anc=history.filter(h=>h.champ===tid&&h.y<G.year-10).length; if(anc)P.push([`명문 구단(통산 우승 ${anc}회 더)`,Math.min(6,anc*1.5)]);
  { const lg=(G.legends||[]).filter(x=>x.tid===tid).length; if(lg)P.push([`구단 레전드 ${lg}명`,Math.min(8,lg*1.2)]); const fx=(G.feats||[]).filter(x=>x.tid===tid&&x.maj&&x.y>=G.year-9).length; if(fx)P.push([`최근 10년 대기록 ${fx}건`,Math.min(5,fx*.5)]); } /* 레전드와 대기록이 구단 명성으로 남는다(사용자 11-08) */
  if(tid===G.user&&!G.unemp)P.push(['단장 평판',((G.rep??50)-50)*.3]); P.push(['시설',((t.fac||3)-3)*3]); return P.map(([k,v])=>[k,v*10]); }
function clubPrestige(tid){ const v=sum(clubPrestigeParts(tid).map(x=>x[1])); return Math.round(clamp(v,100,FAME_MAX)); }
const prestigeStars=v=>v>=800?5:v>=670?4:v>=540?3:v>=400?2:1;
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(5-n);
/* 후보가 제안을 비교하는 점수 */
function stScore(s,tid,sal,cur,loyalty){ if(!s||typeof s!=='object'||!Number.isFinite(s.sal)||!Number.isFinite(sal)||s.sal<0||sal<0)return -Infinity; const pr=clubPrestige(tid)/10, amb=Number.isFinite(s.amb)?s.amb:50, loy=Number.isFinite(loyalty)?loyalty:Number.isFinite(s.loy)?s.loy:20; let v=(sal/Math.max(1,s.sal)-1)*120+pr*(.35+amb/200);
  if(s.region&&team(tid).region===s.region)v+=10; if(cur)v+=clamp(loy,0,100)*.45+8; return v+hn('stc'+G.year+':'+tid,s.id)*6; } /* 코치만 공통 지원 원장으로 계산한 충성도를 5번째 인자로 전달. 다른 직원은 기존 충성도 그대로. */
/* 후보 관심 구단: 매달 정한다(능력이 높을수록 여러 구단이 노린다) */
/* 달마다 고정된 해시로 정해 조회가 시뮬레이션 난수와 저장 상태를 건드리지 않는다(검수 11-09zw #28). 스태프 예산이 남은 구단만 */
function stInterest(s){ const h=k=>hn('sti'+(G.year*100+dobj(G.day).m)+':'+k,s.id), x=h('n'); const n=s.skill>=5?(x>0?3:2):s.skill>=4?(x>0?2:1):s.skill>=3?(x>0?1:0):0;
  return G.teams.filter(t=>t.id!==G.user&&stAiFits(t.id,s.sal||0)).sort((a,b)=>h(a.id)-h(b.id)).slice(0,n).map(t=>t.id); }
/* 우리 제안: 관심 구단과 경쟁. raise=연봉 인상률 */
/* 우리 구단 스카우트·분석원 명단과 정원. 모든 영입 경로(제안·재제안·빼 오기·직접 채용)가 같은 검사를 쓴다 */
function stOwnList(kind){ return kind==='sc'?(G.scouts=G.scouts||[]):anaList(); }
function stCnt(kind){ return kind==='sc'?scCount():anaList().length; } /* 현지 스카우트(35h)는 정원 밖 */
function stOwnCap(kind){ return kind==='sc'?scoutMax():ANA_MAX; }
/* 정원(사용자 결정 11-15): 꽉 차 있어도 제안은 보낼 수 있다. 후보가 수락하면 그 자리에서 누구 대신 데려올지 고르고(G.stAcc),
   영입과 계약 종료가 한 번에 일어난다. 정원을 넘는 날은 하루도 없다. 철회하면 아무도 내보내지 않고 후보는 시장에 남는다 */
const stKindNm=kind=>kind==='sc'?'스카우트':'전력분석원';
function stFullMsg(kind){ const n=stCnt(kind), cap=stOwnCap(kind); return n>=cap?`${stKindNm(kind)} 정원이 찼습니다(${n}/${cap}명). 누구 대신 데려올지 골라야 영입할 수 있습니다.`:''; }
/* 제안 화면 안내 */
function stCapNote(kind){ const n=stCnt(kind), cap=stOwnCap(kind); return n>=cap?`정원이 찼습니다(${n}/${cap}명). 제안은 그대로 보낼 수 있고, 후보가 수락하면 그 자리에서 누구 대신 데려올지 고릅니다.`:''; }
/* 내보낼 사람 추천 순서: 능력 낮은 순, 같으면 연봉 높은 순 */
function stOutOrder(kind){ return [...stOwnList(kind)].filter(x=>!x.nat).sort((a,b)=>(a.skill||0)-(b.skill||0)||(b.sal||0)-(a.sal||0)); }
function stRelease(kind,x){ return kind==='sc'?scoutFire(x.id):fireAna(x.id); }
/* 수락한 후보를 찾는다: 시장 후보거나(빼 오기면) 그 구단 명단 */
function stAccCand(P){ if(!P)return null; if(P.tid!=null){ const L=G.lgStaff&&G.lgStaff[P.tid]; return L?(P.k==='sc'?L.sc:L.an).find(x=>x.id===P.id)||null:null; } return ((P.k==='sc'?G.scoutMarket:G.amarket)||[]).find(x=>x.id===P.id)||null; }
function stAccClear(){ const s=stAccCand(G.stAcc); if(s)delete s.acc; G.stAcc=null; }
function stAccBlock(){ const P=G.stAcc; if(!P||G.unemp)return ''; if(!stAccCand(P)){ G.stAcc=null; return ''; } return `${P.name}이(가) 오기로 했습니다. 누구 대신 데려올지(또는 철회) 먼저 정하세요.`; }
/* 수락 결정: outId=내보낼 사람, 없으면 철회 */
function stAccDecide(outId){ const P=G.stAcc; if(!P)return '정할 영입 결정이 없습니다.'; const s=stAccCand(P); if(!s||G.unemp){ stAccClear(); return '그 후보와의 영입 건은 이미 끝났습니다.'; }
  if(!outId){ stAccClear(); return `${s.name} 영입을 철회했습니다. 아무도 내보내지 않았습니다.`; }
  const out=stOwnList(P.k).find(x=>x.id===outId); if(!out)return '내보낼 사람을 다시 고르세요.';
  delete s.acc; G.stAcc=null; stRelease(P.k,out);
  if(P.tid!=null){ const L=G.lgStaff[P.tid]; const l=P.k==='sc'?L.sc:L.an; l.splice(l.indexOf(s),1); if(P.k==='sc')stSync(P.tid); stPoachDone(P.k,P.tid,s,P.sal); return `${out.name}와(과) 계약을 끝내고 ${s.name}을(를) 데려왔습니다. 연 ${money(P.sal)}.`; }
  stSignOwn(P.k,s,P.sal,P.rv); return `${out.name}와(과) 계약을 끝내고 ${s.name}이(가) 연 ${money(P.sal)}에 합류합니다.`; }
function stAccHold(kind,s,sal,rv,tid){ s.acc=1; G.stAcc={k:kind,id:s.id,name:s.name,sal,rv:rv??null,tid:tid??null,day:G.day}; }
/* 우리 구단 계약 마무리(시장 후보) */
function stSignOwn(kind,s,sal,rv){ s.sal=sal; s.since=G.day; s.loy=20; delete s.acc; delete s.gmFol; if(kind==='sc')G.scoutMarket=(G.scoutMarket||[]).filter(x=>x.id!==s.id); else G.amarket=(G.amarket||[]).filter(x=>x.id!==s.id); stPlaceOwn(kind,s);
  if(typeof schStaffJoined==='function')schStaffJoined(s,G.user); try{ obTaken(s.ob,s); }catch(e){} /* 고교 감독·은퇴 선수 출신이면 다른 자리를 비운다(검수 11-09e #15) */
  staffHistory(kind==='sc'?'scout':'analyst',s,'영입',G.user,`연 ${money(sal)}`); stResMail(kind,s,true,G.user,sal,true,rv||null);
  try{ if(kind==='sc')obHireBonus(s.ob,'스카우트'); }catch(e){} addLog(kind==='sc'?`스카우트 ${s.name}(${s.region}·능력 ${s.skill})을 영입했습니다.`:`${AROLE[s.role].l} 분석원 ${s.name}(능력 ${s.skill})을(를) 연 ${money(sal)}에 채용했습니다.`); }
/* 영입이 성사된 사람을 우리 명단에 넣는다. 스카우트는 이미 사람이 있는 자리면 같은 지역의 빈 업무, 없으면 다른 지역 빈자리로 보낸다 */
function stPlaceOwn(kind,s){ const L=stOwnList(kind); if(L.some(x=>x.id===s.id))return; s.since=G.day; if(kind==='sc'){ s.role=s.role||'am'; const ld=scoutLoad(), fam=g=>{ try{ return scFam(s,g); }catch(e){ return 0; } }; if(s.role!=='intl'){ const byF=REG.slice().sort((a,b)=>fam(b)-fam(a)); if(!ld[s.role+':'+byF[0]])s.region=byF[0]; } if(ld[s.role+':'+s.region]){ const fr=['am','pro'].flatMap(r=>REG.slice().sort((a,b)=>fam(b)-fam(a)).map(g=>r+':'+g)).find(k=>!ld[k]); if(fr){ const [r,g]=fr.split(':'); s.role=r; s.region=g; } } } /* 빈 업무 중 그 스카우트가 가장 익숙한 지역부터(owner 12-01) */
  L.push(s); }
function stOffer(kind,id,raise){ stInit(); if(stOwnList(kind).some(x=>x.id===id))return {ok:false,msg:'이미 우리 구단에서 일하고 있습니다.'}; if(G.stAcc&&stAccBlock())return {ok:false,pend:true,msg:G.stAcc.id===id?`${G.stAcc.name}은(는) 이미 오기로 했습니다. 누구 대신 데려올지 고르세요.`:stAccBlock()}; /* 두 번 눌러도 같은 결과(이미 합류) */ const mkt=kind==='sc'?scoutMkt():anaMarket(); const s=mkt.find(x=>x.id===id); if(!s)return {ok:false,msg:'후보가 없습니다.'}; if(typeof schMarketWhy==='function'){ const why=schMarketWhy(s); if(why)return {ok:false,msg:why}; } stAttr(s);
  const sal=round5(s.sal*(1+raise)); const me=stScore(s,G.user,sal,false);
  /* 경쟁 제안이 이미 걸려 있으면(우리가 한 번 밀린 뒤) 그 조건과 다시 겨룬다. 두 번째에도 밀리면 그쪽으로 간다 */
  const B=s.bid&&s.bid.exp>=G.day&&s.bid.t!==G.user?s.bid:null; if(s.bid&&s.bid.t===G.user)delete s.bid;
  if(B){ if(me>B.v){ delete s.bid; } else { delete s.bid; if(!stJoin(kind,s,B.t,B.sal))return {ok:false,msg:`${s.name}은(는) 결정을 미뤘습니다. 다시 제안할 수 있습니다.`}; stResMail(kind,s,false,B.t,B.sal,true); return {ok:false,msg:`${s.name}은(는) 고민 끝에 ${tname(B.t)}을(를) 택했습니다(상대 연 ${money(B.sal)}). ${clubPrestige(B.t)>clubPrestige(G.user)?'구단 위상 차이를 조건으로 메우지 못했습니다.':'조건이 조금 모자랐습니다.'}`}; } }
  const rivals=B?[]:stInterest(s).map(t=>{ const rs=round5(s.sal*rnd(1,1.15)); return {t,sal:rs,v:stScore(s,t,rs,false)}; }).filter(r=>stAiFits(r.t,r.sal)).sort((a,b)=>b.v-a.v); /* 예산을 넘는 경쟁 제안은 내지 않는다(검수 11-09zw #26) */
  if(rivals.length&&rivals[0].v>me){ const r=rivals[0]; /* 바로 뺏기지 않는다: 상대 조건을 알려 주고 3일 안에 다시 제안할 기회를 준다 */
    s.bid={t:r.t,sal:r.sal,v:r.v,k:kind,exp:G.day+3};
    const need=stNeed(s,raise);
    const head=`${tname(r.t)}이(가) ${s.name}에게 연 ${money(r.sal)}을 제시해 그쪽으로 기울었습니다. ${clubPrestige(r.t)>clubPrestige(G.user)?'구단 위상도 그쪽이 높습니다.':''}`;
    const tail=need?`${dmd(s.bid.exp)}까지 연 ${money(need.sal)} 이상으로 다시 제안하면 우리 쪽으로 돌릴 수 있습니다.`:'연봉을 두 배로 올려도 마음을 돌리기 어렵습니다. 구단 위상 차이가 큽니다.';
    /* 상대 조건은 제안한 자리에서 바로 보이고, 후보 카드에 '다시 제안·포기' 버튼이 생긴다. 소식함에는 결과(영입 완료·무산)만 남긴다 */
    return {ok:false,bid:true,msg:head+' '+tail+' 후보 카드에서 다시 제안하거나 포기할 수 있습니다.'}; }
  const tail=rivals.length?` ${rivals.map(r=>tshort(r.t)).join('·')}도 노렸지만 우리를 택했습니다.`:'';
  if(stCnt(kind)>=stOwnCap(kind)){ stAccHold(kind,s,sal,B?B.t:null); return {ok:true,pend:true,s,msg:`${s.name}이(가) 연 ${money(sal)}에 오기로 했습니다.${tail} 정원이 차 있어 누구 대신 데려올지 고르세요.`}; } /* 수락 순간에 정한다(사용자 결정 11-15) */
  stSignOwn(kind,s,sal,B?B.t:null); return {ok:true,s,msg:`${s.name}이(가) 연 ${money(sal)}에 합류합니다.${tail}`}; }
/* 돌려주는 값: 후보가 그 구단 명단에 실제로 남았는가(계약 완료 메일은 이때만 보낸다). 우리 구단(이직해 온 구단)이면 AI 명단이 없으니 처리하지 않는다 */
function stJoin(kind,s,tid,sal,quiet,from){ const own=kind==='sc'?G.scouts:anaList(), moving=from===ME()&&own.includes(s); if(s.acc&&!moving)return false; /* 우리 구단에 오기로 한 후보(누구 대신 데려올지 고르는 중) */ if(!moving&&typeof schMarketWhy==='function'&&schMarketWhy(s))return false; const L=stTeamL(tid); if(!L||!team(tid))return false; { const l=kind==='sc'?L.sc:L.an, ev=l.length>=(kind==='sc'?ST_SC_N[1]+1:ANA_MAX)?[...l].sort((a,b)=>a.skill-b.skill)[0]:null; if(!stAiFits(tid,sal||s.sal||0,ev?ev.sal:0))return false; } /* AI 스태프 예산 한도는 모든 영입 경로에 적용(검수 11-09zw #25·#26) */ if(sal)s.sal=sal; /* 경쟁 구단이 제시한 연봉으로 계약 */ if(!WORLD_BUILD&&kind==='sc'&&moving)scFamBank(s); s.since=G.day; s.loy=20; delete s.gmFol; const sc=kind==='sc', mk=sc?'scoutMarket':'amarket', list=sc?L.sc:L.an, cap=sc?ST_SC_N[1]+1:ANA_MAX;
  G[mk]=(G[mk]||[]).filter(x=>x.id!==s.id); list.push(s); if(typeof schStaffJoined==='function')schStaffJoined(s,tid); try{ obTaken(s.ob,s); }catch(e){} /* 한 사람은 한 곳에만(검수 11-09e #15) */
  if(list.length>cap){ const out=list.filter(x=>x!==s).sort((a,b)=>a.skill-b.skill)[0]; list.splice(list.indexOf(out),1); G[mk].push(out); staffHistory(sc?'scout':'analyst',out,'계약 종료',tid,'인원 조정'); } /* 인원을 줄일 때 방금 데려온 사람은 빼지 않고, 밀려난 사람은 시장으로 나간다(검수 11-06) */
  if(sc)stSync(tid); staffHistory(sc?'scout':'analyst',s,'영입',tid,`연 ${money(s.sal)}`);
  if(s.skill>=4&&!quiet)wire('스태프',`${tshort(tid)}, ${kind==='sc'?'스카우트':'전력분석원'} ${s.name}(능력 ${s.skill}) 영입`,{tid}); return list.includes(s); }
/* 매달 1일: AI 구단이 시장에서 사람을 데려간다(좋은 후보부터 사라진다) */
/* 재제안 기한이 지난 후보는 경쟁 제안을 낸 구단이 그 조건으로 데려간다(검수 11-06: 기한·경쟁 금액이 무시되고 다른 AI가 기본 연봉에 먼저 데려갔다) */
function stBidSettle(){ for(const [kind,mk] of [['sc',G.scoutMarket||[]],['an',G.amarket||[]]])for(const s of [...mk]){ const B=s.bid; if(!B||B.exp>=G.day)continue; delete s.bid; if(team(B.t)&&B.t!==G.user){ stAttr(s); if(stJoin(kind,s,B.t,B.sal))stResMail(kind,s,false,B.t,B.sal,false); } } } /* 월초에 확정돼도 무산 메일을 남긴다(검수 11-09zw #27) */
function stAiMonthly(){ stInit(); try{ stBidSettle(); }catch(e){} const off=period()!=='season'; for(const t of G.teams){ if(t.id===ME())continue; /* 야인이면 전 구단도 후임 단장이 채용(검수 11-08) */ if(R()>(off?.35:.12)*clamp(t.market,.7,1.3))continue; const L=G.lgStaff[t.id];
    for(const [kind,list,mkt] of [['sc',L.sc,scoutMkt()],['an',L.an,anaMarket()]]){ const worst=[...list].sort((a,b)=>a.skill-b.skill)[0]; const room=list.length<(kind==='sc'?ST_SC_N[1]:ST_AN_N[1]);
      const c=mkt.filter(s=>!s.ob&&!s.acc&&stAiTopOk(s)&&!(typeof schMarketWhy==='function'&&schMarketWhy(s))&&stAiFits(t.id,s.sal||0,!room&&worst?worst.sal||0:0)&&!(s.bid&&s.bid.exp>=G.day)&&(room||(worst&&s.skill>=worst.skill+2))&&(s.skill<5||t.market>=1.05||R()<.4||aiRecruitOn(t.id)&&t.cash>=1500&&planOf(t)!=='tight')&&(room||stAiCanReplace(t,kind,list,worst,s))&&(!aiRecruitOn(t.id)||s.res==null||s.res===t.id)).sort((a,b)=>stScore(b,t.id,b.sal,false)-stScore(a,t.id,a.sal,false)+(b.skill-a.skill)*20)[0];
      if(c&&R()<.6){ stAttr(c); if(!room&&worst){ const i=list.indexOf(worst); list.splice(i,1); (kind==='sc'?G.scoutMarket:G.amarket).push(worst); staffHistory(kind==='sc'?'scout':'analyst',worst,'계약 종료',t.id,'전력 보강을 위한 교체'); } if(stJoin(kind,c,t.id))stAiTopTake(c); break; } } } }
/* 비시즌: 다른 구단 스태프 빼오기(연봉 인상 필요). 구단당 한 번, 비시즌 3번까지 */
/* 겨울 회차(11~1월) 기준: 결산을 지나도 같은 겨울이면 이어서 센다 */
function stPoNow(){ const o=dobj(G.day), w=o.m>=11?o.y:o.y-1; return G.stPo&&G.stPo.w===w?G.stPo:{w,n:0,t:[]}; }
function stPoachOpen(){ return staffMoveOpen(); } /* 코치와 같은 계약 정리 기간(89d): 포스트시즌 뒤~12월 31일. 예전 11~1월 */
function stPoach(kind,tid,id,raise){ stInit(); if(!stPoachOpen())return STAFF_MOVE_WHY_ST; const P=G.stPo=stPoNow();
  if(P.n>=3)return '이번 비시즌에는 더 이상 영입 시도를 할 수 없습니다(3번).'; if(P.t.includes(tid))return `${tshort(tid)} 스태프에게는 이미 한 번 접촉했습니다.`;
  const L=G.lgStaff[tid]; const list=kind==='sc'?L.sc:L.an; const s=list.find(x=>x.id===id); if(!s)return '대상이 없습니다.'; if(staffSignedThisYear(s))return STAFF_NEW_WHY(s);
  if(G.stAcc&&stAccBlock())return stAccBlock();
  P.n++; P.t.push(tid); const sal=round5(s.sal*(1+raise)); const go=stScore(s,G.user,sal,false), stay=stScore(s,tid,s.sal*1.05,true);
  const t=team(tid); t.rel=clamp((t.rel??50)-3,0,100);
  if(go<=stay)return `${s.name}: "제안은 감사하지만 ${tshort(tid)}에 남겠습니다." ${s.loy>=60?'오래 몸담은 구단이라 마음이 쉽게 움직이지 않습니다.':'조건이나 구단 위상이 부족했습니다.'} (${tshort(tid)} 관계 악화)`;
  if(stCnt(kind)>=stOwnCap(kind)){ stAccHold(kind,s,sal,null,tid); return `${s.name}이(가) 연 ${money(sal)}에 오기로 했습니다. 정원이 차 있어 누구 대신 데려올지 고르세요. (${tshort(tid)} 관계 악화)`; }
  list.splice(list.indexOf(s),1); if(kind==='sc')stSync(tid); stPoachDone(kind,tid,s,sal);
  return `${s.name}이(가) 우리 구단으로 옵니다. 연 ${money(sal)}. (${tshort(tid)} 관계 악화)`; }
function stPoachDone(kind,tid,s,sal){ if(!WORLD_BUILD&&kind==='sc')scFamBank(s); s.sal=sal; s.since=G.day; s.loy=15; delete s.acc; stPlaceOwn(kind,s);
  staffHistory(kind==='sc'?'scout':'analyst',s,'이적',tid,`${tshort(G.user)} 영입`); staffHistory(kind==='sc'?'scout':'analyst',s,'영입',G.user,`${tshort(tid)}에서 이적 · 연 ${money(sal)}`); wire('스태프',`${tshort(G.user)}, ${tshort(tid)} ${kind==='sc'?'스카우트':'전력분석원'} ${s.name} 영입`,{tid:G.user}); addLog(`${tshort(tid)}의 ${kind==='sc'?'스카우트':'분석원'} ${s.name}(능력 ${s.skill})을(를) 연 ${money(sal)}에 데려왔습니다.`); }
/* 다른 구단이 우리 스태프를 노린다: 11월 15일·12월 15일 */
function stRaid(){ stInit(); if(!staffMoveOpen())return; /* 계약 정리 기간에만, 올해 합류한 사람은 빼고(89d) */ const mine=[...G.scouts.map(s=>['sc',s]),...anaList().map(a=>['an',a])].map(([k,s])=>[k,stAttr(s)]).filter(([,s])=>s.skill>=3&&!staffSignedThisYear(s)&&R()<(s.skill-2)*.09*(s.amb/60)*(1-s.loy/150));
  for(const [k,s] of mine.slice(0,2)){ const offer=round5(s.sal*rnd(1.15,1.4)), ok=t=>t.id!==G.user&&stAiFits(t.id,offer); /* 예산이 남는 구단만 제안한다(검수 11-09zw #26) */ const cands=G.teams.filter(t=>ok(t)&&clubPrestige(t.id)>=clubPrestige(G.user)-50); const t=pick(cands.length?cands:G.teams.filter(ok)); if(!t)continue; (G.stRaid=G.stRaid||[]).push({k,id:s.id,tid:t.id,sal:offer,exp:G.day+7});
    if(!autoOn('raid'))mail('운영팀',`${tshort(t.id)}, 우리 ${k==='sc'?'스카우트':'분석원'} ${s.name}에게 영입 제안`,`${tname(t.id)}이(가) ${s.name}(능력 ${s.skill})에게 연 ${money(offer)}을 제시했습니다(현재 ${money(s.sal)}). 구단 위상: 우리 ${clubPrestige(G.user)} · ${tshort(t.id)} ${clubPrestige(t.id)}. ${staffLoyWord(s.loy)}.\n\n7일 안에 답하지 않으면 본인이 결정합니다.`,{imp:true,kind:'스태프',acts:[{l:`맞춰서 붙잡기(연 ${money(offer)})`,a:'stKeep',v:s.id+':1'},{l:'조금 올려 설득(+10%)',a:'stKeep',v:s.id+':0'},{l:'보내 주기',a:'stLet',v:s.id}]}); if(!autoOn('raid')&&G.mail[0])G.mail[0].auto=['raid']; } }
/* 단장이 떠나기 전에 걸린 다른 구단의 영입 제안은 그 자리에서 결론 낸다(떠나면 제안이 사라져 원구단에 남던 문제, 검수 11-08) */
function stRaidSettle(){ for(const r of [...(G.stRaid||[])]){ const s=(r.k==='sc'?G.scouts:anaList()).find(x=>x.id===r.id); if(s&&stScore(s,G.user,s.sal,true)<stScore(s,r.tid,r.sal,false))stLeave(r); } G.stRaid=[]; }
function stRaidAuto(){ try{ autoRaid(); }catch(e){} }
function stRaidFind(id){ return (G.stRaid||[]).find(r=>r.id===id); }
function stLeave(r){ const s=(r.k==='sc'?G.scouts:anaList()).find(x=>x.id===r.id); G.stRaid=(G.stRaid||[]).filter(x=>x!==r); if(!s)return '';
  /* 실제 계약이 가능한지 먼저 확인한다. 무산된 제안 때문에 원 소속 계약까지 끝내지 않는다. */
  if(!stJoin(r.k,s,r.tid,r.sal,1,G.user)){ const msg=`${tshort(r.tid)}의 영입 조건을 충족하지 못해 ${s.name}은(는) 우리 구단에 남습니다.`; addLog(msg); return msg; }
  if(r.k==='sc')G.scouts=G.scouts.filter(x=>x!==s); else G.analysts=G.analysts.filter(x=>x!==s); s.loy=15;
  staffHistory(r.k==='sc'?'scout':'analyst',s,'이적',G.user,`${tshort(r.tid)} 영입`); wire('스태프',`${tshort(r.tid)}, ${tshort(G.user)} ${r.k==='sc'?'스카우트':'분석원'} ${s.name} 영입`,{tid:r.tid}); addLog(`${s.name}이(가) ${tname(r.tid)}로 떠났습니다.`); return `${s.name}이(가) ${tshort(r.tid)}로 떠났습니다.`; }
function stKeep(id,full){ const r=stRaidFind(id); if(!r||G.unemp)return '이미 끝난 일입니다.'; const s=(r.k==='sc'?G.scouts:anaList()).find(x=>x.id===id); if(!s){ G.stRaid=G.stRaid.filter(x=>x!==r); return ''; }
  const sal=full?r.sal:round5(s.sal*1.1); const stay=stScore(s,G.user,sal,true), go=stScore(s,r.tid,r.sal,false);
  if(full||stay>=go){ s.sal=sal; staffHistory(r.k==='sc'?'scout':'analyst',s,'잔류 계약',G.user,`타 구단 영입 제안 대응 · 연 ${money(sal)}`); s.loy=clamp(s.loy+10,0,100); G.stRaid=G.stRaid.filter(x=>x!==r); addLog(`${s.name}을(를) 연 ${money(sal)}에 붙잡았습니다.`); return `${s.name}: "믿어 주셔서 감사합니다. 남겠습니다." 연 ${money(sal)}.`; }
  return stLeave(r); }
/* 경쟁 구단 제안을 이기려면 필요한 최소 인상률(5% 단위, 두 배까지). 이길 수 없으면 null */
function stNeed(s,from){ const B=s&&s.bid; if(!B)return null; for(let x=Math.max(from||0,0)+.05;x<=1.0001;x+=.05){ const ns=round5(s.sal*(1+x)); if(stScore(s,G.user,ns,false)>B.v)return {x:+x.toFixed(2),sal:ns}; } return null; }
/* 영입 결과만 소식함에: 완료·무산. 내가 바로 본 결과(seen)는 읽은 상태로 기록만 남긴다 */
function stResMail(kind,s,won,tid,sal,seen,rival){ const role=kind==='sc'?'스카우트':'전력분석원';
  const m=won?mail('운영팀',`${role} ${s.name} 영입 완료`,`${s.name}(능력 ${s.skill})이(가) 연 ${money(sal)}에 합류했습니다.${rival!=null?` ${tshort(rival)}과(와)의 영입 경쟁에서 이겼습니다.`:''}`,{kind:'스태프'})
    :mail('운영팀',`${role} ${s.name} 영입 무산: ${tshort(tid)}과(와) 계약`,`${s.name}(능력 ${s.skill})이(가) ${tname(tid)}과(와) 연 ${money(sal)}에 계약했습니다.`,{kind:'스태프'});
  if(seen&&m)m.read=true; stBidMailsDone(s); }
/* 예전 '영입 경쟁' 메일(저장 파일에 남은 것): 경쟁이 끝났으면 읽음 처리하고 버튼을 없앤다 */
function stBidMailsDone(s){ for(const m of (G.mail||[]).slice(0,300)){ if(!m.subj||!m.subj.includes(' 영입 경쟁: '))continue; if(s&&!m.subj.startsWith(s.name+' 영입 경쟁'))continue;
    if(!s){ const nm=m.subj.split(' 영입 경쟁')[0]; const live=[...(G.scoutMarket||[]),...(G.amarket||[])].some(x=>x.name===nm&&x.bid&&x.bid.exp>=G.day); if(live)continue; }
    m.read=true; m.acts=[]; m.imp=false; } }
/* 영입 경쟁: 기한이 지나면 경쟁 구단으로 간다 */
function stBidExpire(){ for(const [kind,mkt] of [['sc',G.scoutMarket||[]],['an',G.amarket||[]]]){ for(const s of [...mkt]){ if(!s.bid||s.bid.exp>=G.day)continue; const t=s.bid.t, bs=s.bid.sal; delete s.bid; if(stJoin(kind,s,t,bs))stResMail(kind,s,false,t,bs,false); } } }
function stBidDrop(id){ for(const [kind,mkt] of [['sc',G.scoutMarket||[]],['an',G.amarket||[]]]){ const s=mkt.find(x=>x.id===id); if(s&&s.bid){ const t=s.bid.t, bs=s.bid.sal; delete s.bid; const j=stJoin(kind,s,t,bs); stBidMailsDone(s); return `${s.name} 영입을 포기했습니다.${j?` ${tshort(t)}로 갑니다.`:''}`; } } return '이미 끝난 일입니다.'; }
function stDaily(){ try{ stBidExpire(); }catch(e){} try{ stBidMailsDone(null); }catch(e){} try{ scVacWarn(); }catch(e){} const o=dobj(G.day); if(o.d===1)try{ stAiMonthly(); }catch(e){} if((o.m===11||o.m===12)&&o.d===15){ try{ stRaid(); }catch(e){} stRaidAuto(); }
  for(const r of (G.stRaid||[]).filter(r=>r.exp<G.day)){ const s=(r.k==='sc'?G.scouts:anaList()).find(x=>x.id===r.id); if(s&&stScore(s,G.user,s.sal,true)>=stScore(s,r.tid,r.sal,false)){ G.stRaid=G.stRaid.filter(x=>x!==r); note('스태프',`${s.name}은(는) 고민 끝에 남기로 했습니다.`); } else note('스태프',stLeave(r)); } }
/* 새해: 경험이 쌓여 성장(젊을수록), 노장은 감각이 떨어지고 은퇴, 충성도 상승, 연봉은 실력에 맞춰 재계약 */
/* owner 11-29: unemployed staff on the market age and change too (same chances as staff in a club), so a long-time market name is not frozen. Hashed draws only (no main R() calls), never during world build */
function stMarketYear(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)return 0; let n=0; for(const [key,k] of [['scoutMarket','sc'],['amarket','an']]){ const L=G[key]; if(!Array.isArray(L))continue; G[key]=L.filter(s=>{ if(!s||s.mky===G.year)return true; s.mky=G.year; stAttr(s); s.age++; n++; const x=withRng(rngHash('stMkY',G.year,String(s.id)),()=>[R(),R(),R()]); const up=(s.age<=40?.2:s.age<=50?.1:.03)*(s.skill>=4?.5:1); if(s.skill<5&&x[0]<up)s.skill++; if(s.skill>1&&x[1]<(s.age>=58?.25:s.age>=52?.1:0))s.skill--; s.sal=Math.max(s.sal||0,(k==='sc'?SCOUT_SAL:ANA_SAL)[s.skill]); return !(s.age>=66||(s.age>=60&&x[2]<.15)); }); } return n; }
function stYear(){ stInit(); const all=[...G.scouts.map(s=>['sc',s,G.user]),...anaList().map(a=>['an',a,G.user])]; for(const tid in G.lgStaff){ for(const s of G.lgStaff[tid].sc)all.push(['sc',s,+tid]); for(const a of G.lgStaff[tid].an)all.push(['an',a,+tid]); }
  const grew=[], gone=[], out=new Set(); let fell=[];
  for(const [k,s,tid] of all){ stAttr(s); s.age++; s.loy=clamp(s.loy+12,0,100); const sk0=s.skill; const up=(s.age<=40?.2:s.age<=50?.1:.03)*(s.skill>=4?.5:1); if(s.skill<5&&R()<up)s.skill++; /* 4·5단계로 올라가기는 더 어렵다 */
    if(s.skill>1&&R()<(s.age>=58?.25:s.age>=52?.1:0))s.skill--; /* 감이 떨어지거나 현장과 멀어진다. 52세 미만은 떨어지지 않는다(카페 11-29: 37세 4성이 갑자기 3성). R() call kept so the main RNG stream is unchanged */
    if(tid===ME()){ if(s.skill>sk0)grew.push(s.name); else if(s.skill<sk0)fell.push([s,`${s.name}(${k==='sc'?'스카우트':'전력분석원'} · ${s.age}세 · 별 ${s.skill}개)`]); } /* 떨어진 사람도 메일에 알린다(제보 11-17) */ s.sal=Math.max(s.sal,(k==='sc'?SCOUT_SAL:ANA_SAL)[s.skill]);
    if(s.age>=66||(s.age>=60&&R()<.15)){ out.add(s); staffHistory(k==='sc'?'scout':'analyst',s,'은퇴',tid,`${s.age}세`); if(tid===ME()){ /* 무직이면 전 구단 명단은 lgStaff에 있다(검수 11-09zv #5) */ if(k==='sc')G.scouts=G.scouts.filter(x=>x!==s); else G.analysts=G.analysts.filter(x=>x!==s); gone.push(s.name); } else { const L=G.lgStaff[tid]; if(k==='sc')L.sc=L.sc.filter(x=>x!==s); else L.an=L.an.filter(x=>x!==s); } } }
  for(const tid in G.lgStaff)stSync(+tid);
  try{ stMarketYear(); }catch(e){}
  fell=fell.filter(([s])=>!out.has(s)).map(x=>x[1]); /* 같은 해 은퇴한 사람은 은퇴 줄에만 */
  if(grew.length||gone.length||fell.length){ const m=mail('운영팀','스태프 연간 변동',`${[grew.length?`경험이 쌓여 실력이 오른 스태프: ${grew.join(', ')}`:'',fell.length?`나이·감각 저하로 실력이 내려간 스태프: ${fell.join(', ')}`:'',gone.length?`은퇴한 스태프: ${gone.join(', ')}${(()=>{ const gap=G.unemp?[]:REG.filter(r=>!G.scouts.some(x=>(x.role||'am')==='am'&&x.region===r)); return gap.length?`\n아마추어 담당이 없는 지역: ${gap.join(', ')}. 이 지역 고교·대학 후보는 관찰이 쌓이지 않아 잠재력을 판단하지 못합니다(드래프트 보드 '잠재력 ?'). 스태프 화면에서 스카우트를 영입하세요.`:''; })()}`:''].filter(Boolean).join('\n')}${fell.length?'\n스태프는 52세부터 실력이 떨어질 수 있습니다(58세부터 더 자주).':''}\n\n오래 함께한 스태프일수록 충성도가 올라 다른 구단 제안에 잘 흔들리지 않습니다.`,{kind:'스태프'}); if(gone.length&&!G.unemp&&scVacNeed()>0)scVacMail(m); } /* 스카우트가 빠져 정한 인원보다 적으면 '위임하기 · 스카우트 빈자리 보강' 버튼 */ }

/* AI 구단 스태프 운영(매달 1일): 우리와 같은 시장(스카우트·분석원 영입 후보)에서 뽑는다. 좋은 후보를 먼저 데려가면 우리 몫이 줄어든다.
   목표 인원·수준은 구단 재정(보유 현금)·시장 규모·전략으로 정한다. 빈자리는 아무 달에나 채우고, 사람 바꾸기(약한 사람 내보내고 더 나은 사람)는 11~2월에.
   비시즌(11~1월)에는 다른 AI 구단 스태프를 연봉을 올려 빼 오기도 한다. 들어간 연봉은 시즌 결산 지출(스카우트 운영)에 실제로 잡힌다 */
function stAiPlan(t){ const cash=t.cash||0; const rich=(t.market-1)*2+(t.indie?-.6:0)+clamp(cash/4000,-1,1.2);
  return {rich,tSc:clamp(5+Math.round(rich+(t.mode==='rebuild'?.6:0)),4,8),tAn:clamp(3+Math.round(rich*.8+(t.mode==='contend'?.6:0)),ST_AN_N[0],ANA_MAX),payMax:Math.round(clamp(700+rich*250,500,1700))+(t.stBoost||0)}; } /* stBoost: 남는 돈을 스태프에 돌린 몫(57_club_econ aiSpend) */
function stAiPay(S){ return sum(S.sc.map(x=>x.sal||0))+sum(S.an.map(x=>x.sal||0)); }
/* AI 구단이 연봉 sal인 사람을 더 둘 수 있는가(out: 함께 내보내는 사람 연봉) */
function stAiFits(tid,sal,out){ const L=G.lgStaff&&G.lgStaff[tid], t=team(tid); return !L||!t||stAiPay(L)-(out||0)+sal<=stAiPlan(t).payMax; }
/* 두 월간 자동 채용 루틴과 AI 간 빼 오기가 같은 달의 고급 인력 영입 한도를 공유한다.
   사용자가 경쟁하던 확정 제안(stBidSettle)이나 직접 보내 준 이적은 자동 채용 한도에 포함하지 않는다. */
function stAiTopMonth(){ const o=dobj(G.day),m=o.y*100+o.m; if(!G.stAiTop||G.stAiTop.m!==m)G.stAiTop={m,n:0}; return G.stAiTop; }
function stAiTopOk(s){ return s.skill<4||stAiTopMonth().n<1; }
function stAiTopTake(s){ if(s.skill>=4)stAiTopMonth().n++; }
/* 스태프 빈자리 후보(AI 월간 보강 stAiStaff와 맡긴 우리 구단 scVacUser가 같이 쓴다): 오기로 한 사람·경쟁 중·이달 상위 인력 한도·학교 재직은 빼고 능력 높은 순(같으면 연봉 낮은 순).
   fillC는 그 가운데 연봉 여력(room) 안. 난수를 쓰지 않는다 */
function stFillCands(mk,room){ const pickC=mk.filter(c=>!c.acc&&!(c.bid&&c.bid.exp>=G.day)&&stAiTopOk(c)&&!(typeof schMarketWhy==='function'&&schMarketWhy(c))).sort((a,b)=>b.skill-a.skill||(a.sal||0)-(b.sal||0));
  return {pickC,fillC:pickC.filter(c=>(c.sal||0)<=room)}; }
/* 스카우트 빈자리 보강(맡긴 우리 구단, 카페 11-19 '20시즌 넘으면 고교 황폐화'): 처음 받은 스카우트가 늙어 은퇴해도 우리 구단은 자동으로 다시 뽑히지 않아 그 지역 후보가 관찰 0회·잠재력 ?로 남았다.
   AI 월간 보강(stAiStaff fill)과 같은 기준: 구단 형편으로 정한 인원(stAiPlan tSc, 우리 정원 scoutMax 안)보다 적으면, 같은 후보 목록(stFillCands)에서 스태프 연봉 여력(payMax) 안의 맨 앞(능력 높은 순·같으면 연봉 낮은 순)을 데려온다.
   AI의 '이달 움직일지'(R()<.35/.75)·'둘째 후보 30%'는 운에 맡긴 AI의 머뭇거림이라 맡긴 우리 구단은 늘 맨 앞을 빈자리가 생긴 다음 날 채운다(코치 빈자리 위임과 같게).
   계약은 단장이 직접 영입할 때와 같은 stSignOwn, 배치는 담당이 빈 아마추어 지역 → 해외 → 프로 순. 분석원은 범위 밖.
   시장 새로고침(scoutMkt)은 본 난수를 쓰므로 여기서 하지 않고 지금 시장을 그대로 본다. 그 밖의 처리도 따로 씨앗을 둔 난수(withRng)라 본 난수 흐름을 바꾸지 않는다 */
function scVacPost(){ const ld=scoutLoad(); for(const [r,keys] of [['am',REG],['intl',Object.keys(IREG)],['pro',REG]])for(const g of keys)if(!ld[r+':'+g])return [r,g]; return null; }
/* 빈자리: 정한 인원(AI 기준)보다 적음, 또는 아마추어 담당이 없는 지역이 있음(제보 원인, 코디네이터 결정 11-19). 뒤의 경우는 우리 정원(scoutMax) 안에서만 */
function scVacGap(){ return REG.filter(r=>!(G.scouts||[]).some(x=>(x.role||'am')==='am'&&x.region===r)); }
function scVacNeed(){ const t=team(G.user); if(!t||G.unemp)return 0; const n=scCount(), cap=scoutMax(); return Math.max(0,Math.min(stAiPlan(t).tSc,cap)-n,Math.min(scVacGap().length,cap-n)); }
/* 담당 없는 지역이 있는데 정원이 가득: 뽑지 않고 알림만(같은 상황은 한 번만) */
function scVacFullNote(){ const gap=scVacGap(), n=scCount(), cap=scoutMax(); if(!gap.length||n<cap||G.unemp){ if(!gap.length)delete G.svacFull; return; } const key=G.year+':'+gap.join(','); if(G.svacFull===key)return; G.svacFull=key;
  autoLogAdd('스카우트 빈자리 보강(운영팀)','정원 가득 · 영입 안 함',`담당 없는 지역: ${gap.join(', ')}`);
  mail('운영팀','스카우트 빈자리: 담당 없는 지역 + 정원 가득',`아마추어 담당이 없는 지역: ${gap.join(', ')}. 이 지역 고교·대학 후보는 관찰이 쌓이지 않아 잠재력을 판단하지 못합니다(드래프트 보드 '잠재력 ?').\n스카우트 정원(${n}/${cap}명)이 가득 차 운영팀이 새로 뽑지 않았습니다. 다른 담당 스카우트를 이 지역으로 옮기거나 한 명을 내보내면 다음 날 채웁니다.`,{kind:'스태프',imp:true,acts:[{l:'스카우트 보기',a:'goWork',v:'스카우트팀'}]}); }
function scVacUser(){ if(G.unemp)return []; if(!scVacNeed()){ scVacFullNote(); return []; } if(G.stAcc&&stAccBlock())return []; const got=[];
  withRng(rngHash('svac',G.year,G.day,G.user,(G.scouts||[]).length),()=>{ const P=stAiPlan(team(G.user));
    while(scVacNeed()>0){ const {fillC}=stFillCands(G.scoutMarket||[],P.payMax-stAiPay({sc:G.scouts||[],an:anaList()})); const c=fillC[0]; if(!c)break; stAttr(c);
      const post=scVacPost(); if(post){ c.role=post[0]; c.region=post[1]; } else c.role=c.role||'am'; stSignOwn('sc',c,c.sal||SCOUT_SAL[c.skill]); if(!(G.scouts||[]).includes(c))break; got.push(c); } });
  if(!got.length)return got; const ln=got.map(c=>`${SROLE[c.role||'am']} ${c.role==='intl'?IREG[c.region].l:c.region} 담당 ${c.name}(능력 ${c.skill} · ${c.age}세 · 연 ${money(c.sal)})`);
  autoLogAdd('스카우트 빈자리 보강(운영팀)',`${got.length}명 영입`,ln.join(', '));
  mail('운영팀',`스카우트 빈자리 보강: ${got.length}명 영입`,`맡기신 대로 스카우트 빈자리를 스카우트 시장에서 채웠습니다.\n${ln.join('\n')}\n\nAI 구단과 같은 기준입니다. 구단 형편에 맞는 인원보다 적을 때, 연봉 여력 안에서 능력이 가장 높은 후보를 데려와 담당이 빈 아마추어 지역부터 맡겼습니다. 설정 › 업무 권한 또는 스태프 화면에서 되돌릴 수 있습니다.`,{kind:'스태프',acts:[{l:'스카우트 보기',a:'goWork',v:'스카우트팀'}]});
  return got; }
/* 스카우트 빈자리 소식: 받은편지함 '위임하기' 버튼(mailDelegOpts)이 이 업무로 이어지게 */
/* 스카우트 공석 알림(카페 11-20 쌉싸코 '20시즌 넘으면 지명 선수가 미확인'): 22시즌 측정에서 우리 구단만 아마추어 스카우트가 3→1명으로 줄고(AI 평균 5~6명) 다시 채워지지 않아
   지명 선수 능력 확인률이 92%→52%까지 떨어졌다. 빈자리 보강을 맡기지 않은 구단에 담당 없는 아마추어 지역이 생기면(은퇴·이적·해고 어느 쪽이든) 그 지역 묶음이 바뀔 때마다 한 번 알린다.
   메일에는 '위임하기 · 스카우트 빈자리 보강' 버튼이 붙는다(scVacMail). 난수를 쓰지 않는다 */
function scVacWarn(){ if(G.unemp||!G.scouts||autoOn('svac')||!G.cal)return; const gap=scVacGap(); if(!gap.length){ delete G.svacWarn; return; } const key=gap.join(','); if(G.svacWarn===key)return; G.svacWarn=key;
  const n=(G.scouts||[]).filter(x=>(x.role||'am')==='am').length, full=scCount()>=scoutMax();
  scVacMail(mail('운영팀',`아마추어 스카우트 공석: ${gap.join(', ')}`,`${gap.join(', ')} 지역을 맡은 아마추어 스카우트가 없습니다(지금 아마추어 스카우트 ${n}명). 이 지역 고교·대학 선수는 관찰이 쌓이지 않아 드래프트 보드에서 능력·잠재력이 '미확인'으로 남습니다.\n\n${full?'스카우트 정원이 찼습니다. 프로·해외 담당을 아마추어로 돌리거나 한 명을 정리한 뒤 영입하세요.':'스카우트 화면에서 영입하거나, 아래 위임하기로 운영팀에 맡기면 AI 구단과 같은 기준으로 빈자리를 바로 채웁니다.'}`,{imp:true,kind:'스태프',acts:[{l:'스카우트 보기',a:'goWork',v:'스카우트팀'}]})); }
function scVacMail(m){ if(m&&typeof m==='object'&&m.id)m.auto=[...new Set([...(m.auto||[]),'svac'])]; return m; }
// Allow a one-grade upgrade for a top hire. Preserve assignments, role
// coverage and staff signed this year during discretionary replacements.
function stAiCanReplace(t,kind,list,x,c){
  if(!aiRecruitOn(t.id))return true;
  if(x.skill>=c.skill||staffSignedThisYear(x)||x.acc||x.bid?.exp>=G.day)return false;
  if(kind==='an')return c.role===x.role||list.some(a=>a!==x&&a.role===x.role);
  if(x.nat||scMoveWhy(x)||tripValid(x,G.day,t.id)&&(x.trip.man||!['sch','camp'].includes(x.trip.k)))return false;
  const covers=s=>(s.role||'am')===(x.role||'am')&&s.region===x.region;
  return covers(c)||list.some(a=>a!==x&&covers(a)&&a.skill>=x.skill);
}
function stAiUpgrade(t,kind,list,shortlist,roll){
  const active=aiRecruitOn(t.id);
  if(!active){
    if(roll>=.2)return null;
    const w=[...list].sort((a,b)=>a.skill-b.skill)[0];
    const up=shortlist.find(c=>c.skill>=w.skill+2&&stAiFits(t.id,c.sal||0,w.sal||0));
    return up?{w,up}:null;
  }
  const invest=planOf(t)!=='tight'&&spendable(t.id)>=1000;
  for(const c of shortlist){
    const top=invest&&c.skill>=4;
    if(roll>=(top?.7:.2))continue;
    const w=list.filter(x=>c.skill>=x.skill+(top?1:2)&&stAiFits(t.id,c.sal||0,x.sal||0)&&
      stAiCanReplace(t,kind,list,x,c)).sort((a,b)=>a.skill-b.skill)[0];
    if(w)return {w,up:c};
  }
  return null;
}
function stAiStaff(){ if(G.unemp&&G.user==null)return; const L=stInit(); try{ stBidSettle(); }catch(e){} const m=dobj(G.day).m, off=m>=11||m<=2; const ids=legacyDrawOrder(Object.keys(L).map(Number)); const moved=[]; /* 능력 4 이상은 리그 전체에서 한 달에 한 명만 AI가 데려간다(우리에게도 기회가 남게) */
  for(const tid of ids){ const t=team(tid); if(!t||tid===G.user)continue; const S=L[tid]; const P=stAiPlan(t);
    const fill=(kind)=>{ const list=kind==='sc'?S.sc:S.an, tgt=kind==='sc'?P.tSc:P.tAn; const mk=kind==='sc'?scoutMkt():anaMarket(); if(!mk.length)return;
      const market=aiRecruitOn(tid)?mk.filter(c=>c.res==null||c.res===tid):mk;
      const {pickC,fillC}=stFillCands(market,P.payMax-stAiPay(S)); if(list.length<tgt&&fillC.length&&R()<(off?.75:.35)){ const c=fillC[R()<.7||aiRecruitOn(tid)?0:Math.min(1,fillC.length-1)]; mk.splice(mk.indexOf(c),1); stAiTopTake(c); stAttr(c); c.loy=ri(20,45); c.since=G.day; list.push(c); if(typeof schStaffJoined==='function')schStaffJoined(c,tid); try{ obTaken(c.ob,c); }catch(e){} staffHistory(kind==='sc'?'scout':'analyst',c,'영입',tid,'구단 인력 보강'); moved.push(`${tshort(tid)} ${kind==='sc'?'스카우트':'분석원'} ${c.name}(능력 ${c.skill}) 영입`); if(c.skill>=4)try{ wire('스태프',`${tshort(tid)}, ${kind==='sc'?'스카우트':'전력분석원'} ${c.name}(능력 ${c.skill}) 영입`,{tid}); }catch(e){} return; }
      if(off&&list.length){
        const {w,up}=stAiUpgrade(t,kind,list,pickC,R())||{};
        if(up){ list.splice(list.indexOf(w),1); mk.splice(mk.indexOf(up),1); mk.push(w); /* 밀려난 직원은 시장으로(검수 11-07) */ stAiTopTake(up); stAttr(up); up.loy=ri(20,45); up.since=G.day; list.push(up); if(typeof schStaffJoined==='function')schStaffJoined(up,tid); try{ obTaken(up.ob,up); }catch(e){} staffHistory(kind==='sc'?'scout':'analyst',w,'계약 종료',tid,'전력 보강을 위한 교체'); staffHistory(kind==='sc'?'scout':'analyst',up,'영입',tid,'전력 보강을 위한 교체'); moved.push(`${tshort(tid)} ${kind==='sc'?'스카우트':'분석원'} 교체: ${w.name} → ${up.name}(능력 ${up.skill})`); } } };
    fill('sc'); fill('an');
    /* 비시즌 빼 오기: 부유한 구단이 다른 AI 구단의 능력 4 이상을 노린다 */
    if((m>=11||m<=1)&&P.rich>.4&&R()<.12){ const pool=[]; if(staffMoveOpen())for(const o in L){ if(+o===tid)continue; for(const x of L[o].sc)if(x.skill>=4&&!x.acc&&!staffSignedThisYear(x)&&stAiTopOk(x))pool.push([+o,x]); } /* 계약 정리 기간에만, 올해 합류한 사람은 빼고(89d). 기간 밖(1월 1일)에는 후보가 비어 아무도 움직이지 않는다 */ const tg=pick(pool);
      if(tg&&S.sc.length<8){ const [o,x]=tg; const sal=round5(x.sal*1.3); if(stAiPay(S)+sal<=P.payMax&&stScore(x,tid,sal,false)>stScore(x,o,x.sal*1.05,true)){ L[o].sc.splice(L[o].sc.indexOf(x),1); if(!WORLD_BUILD)scFamBank(x); x.sal=sal; x.loy=15; x.since=G.day; S.sc.push(x); stAiTopTake(x); staffHistory('scout',x,'이적',o,`${tshort(tid)} 영입`); staffHistory('scout',x,'영입',tid,`${tshort(o)}에서 이적 · 연 ${money(sal)}`); stSync(o); moved.push(`${tshort(tid)}, ${tshort(o)} 스카우트 ${x.name} 영입`); try{ wire('스태프',`${tshort(tid)}, ${tshort(o)} 스카우트 ${x.name} 영입`,{tid}); }catch(e){} } } }
    stSync(tid); }
  return moved; }
