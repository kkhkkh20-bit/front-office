/* 단장의 압박: 예상보다 성적이 나쁘거나 승부사 기질이면 트레이드로 살길을 찾는다 (0~1) */
function gmHeat(tid){ const t=team(tid); let h=gmTrait(tid)==='gambler'?.25:0; const per=period();
  if(per==='season'&&G.cal&&G.day>G.cal.open+20&&G.proj){ const st=standingsNow(); const rk0=st.findIndex(x=>x.tid===tid)+1, pr0=G.proj.indexOf(tid)+1, rk=raceEq(tid,rk0), pr=pr0>0?raceEq(tid,pr0,G.proj):0; /* two leagues (plan stage 4): league place now and in the preseason projection, both on the 10-club scale */ if(pr>0)h+=clamp((rk-pr)/5,0,.6); if(rk>=8)h+=.15; }
  const g=t.gm; if(g&&G.year-g.since>=3)h+=.1; return clamp(h,0,1); }
function aiTradeReason(A,B,give,get,cash=0,pk=null){
  if(WORLD_BUILD>0)return '';
  if(!give.length||!get.length)return '전력 보강';
  const oldPay=sum(give.map(p=>p.sal||0)), newPay=sum(get.map(p=>p.sal||0));
  const save=oldPay-newPay;
  if(save>=Math.max(500,oldPay*.25)&&(planOf(A)==='tight'||aiStrapped(A)))return '연봉 부담 절감';
  const lateral=give.length===1&&get.length===1&&pSlot(give[0])===pSlot(get[0])&&Math.abs(ovr(give[0])-ovr(get[0]))<=3&&Math.abs(give[0].age-get[0].age)<=2;
  if(lateral)return null;
  if(aiRecruitOn(A.id)){
    const board=aiTradeBoard(A.id);
    if(get.some(p=>aiRecruitReady(p,G.day+projBack(),A.id)&&aiRecruitFit(board,p,seenDelta(A,p)).gain>=2))return '약한 포지션 보강';
  }else if(get.some(p=>needScore(A.id,p)>0&&slotGain(pSlot(p),p)>=slotBase(A.id,pSlot(p))+2))return '약한 포지션 보강';
  if(get.some(p=>p.listed||p.aiListed||(!startersOf(B.id).has(p.id)&&needScore(B.id,p)<=0)))return '상대 구단의 여유 자원 영입';
  const out=sum(give.map(p=>tval(A,p,'out')))+cashVal(A,cash)+sum((pk?.give||[]).map(k=>pkVal(A,k)));
  const inc=stackIn(get.map(p=>tval(A,p,'in')))+sum((pk?.get||[]).map(k=>pkVal(A,k)));
  return inc>=Math.max(out+1,out*1.12)?'선수단 자산 가치 개선':null;
}
function incomingOfferFair(receive,give){const U=team(G.user),a=receive.map(id=>G.players[id]).filter(Boolean),b=give.map(id=>G.players[id]).filter(Boolean);if(!a.length||!b.length)return false;const incoming=a.map(p=>tval(U,p,'in')),outgoing=b.map(p=>tval(U,p,'out')),total=sum(outgoing),value=stackIn(incoming),top=Math.max(...outgoing),core=startersOf(G.user);if(value<Math.max(0,total)*.97)return false;if(a.length>b.length&&Math.max(...incoming)<top*(b.some(p=>core.has(p.id))?.9:.8))return false;return true;}
function offerContactOk(tid,pid){const c=G.offerContact||{},pending=G.offers||[];if(pending.length>=2||pending.some(o=>o.from===tid))return false;const last=Object.values(c).filter(Number.isFinite);if(last.length&&G.day-Math.max(...last)<10)return false;if(c[tid+':*']!=null&&G.day-c[tid+':*']<21)return false;if(pid!=null&&c['p:'+pid]!=null&&G.day-c['p:'+pid]<45)return false;return true;}
/* 현금을 얹을 만큼 넉넉한 구단: 우승 도전·스타 영입 구단이 현금 여유가 크면(AI끼리·우리에게 같은 기준) */
const AI_CASH_BUF=5000;
const aiCashRich=t=>!!t&&!t.indie&&(t.cash||0)>=AI_CASH_BUF+500&&['win','star','next'].includes(planOf(t));
// Offers store terms from the user's perspective. The shared AI deal uses the sender's.
function outgoingOfferAccepted(off){
  if(WORLD_BUILD)return true;
  if(offerBlockMsg(off,true))return false;
  const pk=pkNorm(off.pk);
  const A=team(off.from), give=off.give, get=off.get, cash=-(off.cash||0), k={y:pk.y,give:pk.get,get:pk.give};
  if(aiTradeReason(A,team(G.user),give.map(id=>G.players[id]),get.map(id=>G.players[id]),cash,k)===null)return false;
  return tradeLegal({from:A.id,to:G.user,give,get,cash,pk:k},{path:'aiOffer',ntcAsk:true}).ok; /* 12-16: AI-AI gates, our side judged for fairness (16b TRADE_RULES.aiOffer) */
}
function aiOffer(){ return slotsHold(aiOfferRun); } /* 리그 자리표 열쇠는 한 번만(26_trade_ai slotsHold) */
function aiOfferRun(){ const ts=G.teams.filter(x=>x.id!==G.user&&!tradeCool(x.id)) /* 막 거래한 구단은 30일 동안 새 제안을 하지 않는다 */.map(t=>({t,w:gmHeat(t.id)+R()*.8})).sort((a,b)=>b.w-a.w).slice(0,3);
  for(const x of ts){ if(aiOfferFrom(x.t))return true; } return false; }
function aiOfferFrom(t){if(!offerContactOk(t.id))return false; const U=team(G.user);
  const mine=domestic(G.user).filter(p=>tradeEligible(p,{foreign:false,ys:false,recent:false})&&!p.noTrade&&postOpenToTrade(p)&&offerContactOk(t.id,p.id)) /* 단장이 '트레이드 불가'로 정한 선수는 다른 구단이 묻지 않는다(커뮤니티 11-12) */.map(p=>({p,v:tval(t,p,'in')})).filter(x=>x.v>(x.p.listed?1.5:3)).sort((a,b)=>b.v-a.v).slice(0,8);
  if(!mine.length)return false; const listed=mine.filter(x=>x.p.listed); const tg=listed.length&&R()<.7?pick(listed):pick(mine);
  const tgU=tval(U,tg.p,'out'); // 우리가 그 선수를 내줄 때 느끼는 가치
  const core=new Set(domestic(t.id).map(p=>({p,v:tval(t,p,'out')})).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>x.p.id));
  let pool=domestic(t.id).filter(p=>!core.has(p.id)&&postOpenToTrade(p)&&tradeEligible(p,{foreign:false,joinY:false,faLock:false,recent:false})).map(p=>({p,v:tval(t,p,'out'),u:tval(U,p,'in')})).filter(x=>x.v>0&&x.u>.3).sort((a,b)=>a.v-b.v);
  /* 운영 전략: 유망주 수집·긴축 구단은 스물일곱 넘은 선수를 내놓고(어린 선수는 지킨다), 우승 도전 구단은 주전 대신 어린 선수를 내놓는다 */
  const pl=planOf(t); { const f=pl==='build'||pl==='tight'?pool.filter(x=>x.p.age>=27):pl==='win'?pool.filter(x=>x.p.age<=26||!startersOf(t.id).has(x.p.id)):pool; if(f.length)pool=f; }
  { const D=domTradeTax(t,G.user,true); if(D.refuse)pool=pool.filter(x=>!startersOf(t.id).has(x.p.id)); } /* 독주 견제: 우리가 독주하면 우승 경쟁 구단은 주전을 제안하지 않는다(86b_dynasty) */
  const need=tradeNeed(t,0); const cap=tg.v-need,topRatio=startersOf(G.user).has(tg.p.id)?.9:.8; let best=null,bu=Infinity;
  /* 실제 단장처럼 상대(우리)가 받아들일 만한 가장 아까운 쪽 조합을 내민다: 우리 평가로 내주는 가치의 .97배 이상 중 가장 작은 것. 예전에는 조건 안에서 우리에게 가장 이득인 조합을 골라 받은 제안이 늘 후했다.
     성적 압박이 큰 단장(gmHeat)만 조금 더 얹을 수 있다. 우리 쪽 이득이 그 한도를 넘는 조합은 만들지 않는다 */
  const hi=tgU*(1.08+Math.min(.12,Math.max(0,gmHeat(t.id))*.2))+.3;
  /* 12-16 (GA: offer answers 37%->15% after 12-13): the delivery gate (outgoingOfferAccepted: both clubs accept, as in AI-AI deals) ran only on the one
     stingiest package, after its contacts were recorded, so a failed pick sent nothing and still blocked every club for 10 days. Search only packages that
     pass the same gate (same standard, RNG-free check) */
  const sendOk=(g,c)=>outgoingOfferAccepted({from:t.id,give:g,get:[tg.p.id],...(c?{cash:-c}:{})});
  for(let i=0;i<pool.length;i++){ const a=pool[i]; if(a.v<=cap&&a.u>=tgU*.97&&a.u<=hi&&a.u<bu&&aiTradeReason(t,U,[a.p],[tg.p])!==null&&!offerBlockMsg({from:t.id,give:[a.p.id],get:[tg.p.id]},true,true)&&sendOk([a.p.id])){ best=[a]; bu=a.u; }
    for(let j=i+1;j<pool.length;j++){ const b=pool[j]; const tv=a.v+b.v; const uv=stackIn([a.u,b.u]); if(tv<=cap&&uv>=tgU*.97&&uv<=hi&&Math.max(a.u,b.u)>=tgU*topRatio&&uv<bu&&aiTradeReason(t,U,[a.p,b.p],[tg.p])!==null&&!offerBlockMsg({from:t.id,give:[a.p.id,b.p.id],get:[tg.p.id]},true,true)&&sendOk([a.p.id,b.p.id])){ best=[a,b]; bu=uv; } } }
  let oc=0; /* 돈 많은 구단은 모자란 만큼 현금을 얹는다(공략 방지: AI도 현금을 쓴다). 우리 쪽 평가로 모자란 몫만, 한 거래 10억까지 */
  if(!best&&aiCashRich(t)){ const U0=team(G.user); for(const a of pool){ if(a.v>cap||a.u>=tgU*.97||a.u<tgU*.75)continue; const c=Math.min(CASH_FULL,cashFor(U0,tgU*.97-a.u)); if(!c||cashVal(U0,c)<tgU*.97-a.u-1e-9||c>(t.cash||0)-AI_CASH_BUF||aiTradeReason(t,U,[a.p],[tg.p],c)===null)continue; if(offerBlockMsg({from:t.id,give:[a.p.id],get:[tg.p.id],cash:-c},true,true)||!sendOk([a.p.id],c))continue; if(!best||a.u+cashVal(U0,c)<bu){ best=[a]; bu=a.u+cashVal(U0,c); oc=c; } } if(best)best.cashOk=true; }
  if(!best||!(best.cashOk||incomingOfferFair(best.map(x=>x.p.id),[tg.p.id])))return false;
  const reason=aiTradeReason(t,U,best.map(x=>x.p),[tg.p],oc);
  if(reason===null)return false;
  const off={reason,id:'o'+Math.floor(R()*1e9),from:t.id,give:best.map(x=>x.p.id),get:[tg.p.id],...(oc?{cash:-oc}:{}),exp:period()==='season'?Math.min(G.day+3,tradeDL()):G.day+3,day:G.day};
  { const key=off.from+':'+[...off.give].sort().join(',')+':'+off.get.join(','); G.offSeen=G.offSeen||{}; if(G.offSeen[key]!=null&&G.day-G.offSeen[key]<40||offRejSeen(off))return false; G.offSeen[key]=G.day; } /* 같은 제안을 한 달 안에 되풀이하지 않는다 */
  G.offerContact=G.offerContact||{};G.offerContact[t.id+':*']=G.day;G.offerContact['p:'+tg.p.id]=G.day;
  // Filter delivery after the existing target, offer-ID draw and contact scheduling.
  if(!outgoingOfferAccepted(off))return true;
  try{ off.pot=offScoutNote(off); }catch(e){} try{ off.why=mgrFitWhy(t.id,tg.p); }catch(e){}
  G.offers=(G.offers||[]).concat(offerStamp(off));
  traitObserve(tg.p,t.id,'trade');
  for(const id of off.give)traitObserve(G.players[id],G.user,'trade');
  if(autoTradeOffer(off))return true; /* 업무 맡기기: 부단장이 거절. 맡기지 않았으면 진행을 멈추지 않는 소식으로 보낸다(할 일 목록·만료 임박 알림에 뜬다) */
  const offerMsg=mail(FROM['트레이드']||'프런트',`${tshort(t.id)} 트레이드 제안: ${best.map(x=>x.p.name).join('·')} ↔ ${tg.p.name}`,`${off.asst?off.asst+'\n':''}${off.why?`${off.why}을(를) 찾는다는 감독 요청을 받고 움직인 제안입니다.\n`:''}${tname(t.id)} 단장이 ${best.map(x=>x.p.name).join(', ')}을(를) 주고 ${tg.p.name}을(를) 원한다는 트레이드를 제안했습니다.${oc?` 현금 ${money(oc)}도 함께 보냅니다.`:''}${reason?` ${reason}을(를) 위한 제안입니다.`:''} ${off.exp<G.day+3?'트레이드 마감일까지':'3일 안에'} 답해야 합니다.${gmHeat(t.id)>=.4?' 성적 압박을 받는 단장이라 적극적입니다.':''}${pl==='build'&&tg.p.age<=25?' 몇 년 뒤를 보고 어린 선수를 모으는 구단입니다.':pl==='tight'?' 연봉을 줄이려는 구단입니다.':pl==='win'&&tg.p.age>=27?' 올해 우승을 노려 당장 뛸 선수를 찾는 구단입니다.':''}${(()=>{ const x=aiSay(t.id,'pitch'); return x?`\n${gmOf(t.id).name} 단장: "${x}"`:''; })()}${off.pot?`\n\n[잠재력 추정 보고]\n${off.pot}`:''}`,{kind:'트레이드',acts:kindActs('트레이드')}); /* 제목은 거래 요약(플레이 테스트 11-13: 설명 문장이 제목) */ if(offerMsg){ offerMsg.oid=off.id; offerMsg.auto=['tro']; offerMsg.pids=[...off.give,...off.get]; } return true;
}
/* 받은 제안이 지금 성사될 수 있는지(거부권·소속·상대 정원·샐러리캡). 막히면 사유, 되면 null.
   수락할 때와 AI가 제안을 만들 때 같은 판정을 쓴다: 예전에는 만들 때 이 검사를 안 해 수락하면 샐러리캡으로 취소되는 제안이 잦았다 */
/* 카페 11-20(리아네트): AI가 보낸 제안을 다음 날 '다시 따져 보니'로 거둬 갔다. 매일 다시 매기는 값에는 그날 기분(hn)과 주전·백업·빈자리 판정처럼 하루 새 바뀌는 몫이 있어,
   제안 때 겨우 넘은 값이 이튿날 15% 여유 밖으로 밀렸다(시뮬 3시드: 철회 3건 모두 선수 능력·부상 변화 없음). 보낼 때 오가는 선수의 능력·부상을 남겨 두고(난수 없음),
   그게 실제로 바뀐 때만 값으로 다시 따진다. 정원·샐러리캡·거부권·소속 같은 성사 조건은 그대로 매일 본다. 옛 저장의 제안(기록 없음)은 예전처럼 */
function offerStamp(o){ const v={}; for(const id of [...(o.give||[]),...(o.get||[])]){ const p=G.players[id]; if(p)v[id]=[+ovr(p).toFixed(1),p.injOut||0]; } o.v0=v; return o; }
/* 우리가 보낼 선수의 능력이 1 넘게 떨어졌거나 새로 다쳤을 때, 상대가 줄 선수의 능력이 1.5 넘게 올랐을 때 */
function offerMoved(o){ const v=o.v0||{}; for(const id of o.get||[]){ const p=G.players[id], a=v[id]; if(!p||!a)return true; if(ovr(p)<a[0]-1||(p.injOut||0)>a[1]+3)return true; } for(const id of o.give||[]){ const p=G.players[id], a=v[id]; if(!p||!a)return true; if(ovr(p)>a[0]+1.5)return true; } return false; }
function offerBlockMsg(o,strict,search=false){ const r=tradeLegal({from:G.user,to:o.from,give:o.get,get:o.give,cash:o.cash,pk:o.pk},{path:'offer',strict,search,keep:!strict&&!!o.v0&&!offerMoved(o)}); return r.ok?null:r.msg; } /* 우리는 o.get을 보내고 o.give를 받는다. 검사 목록·문구는 16b_trade_rules(TRADE_RULES.offer). strict: 제안을 만들 때는 evalTrade가 받아들이는 조건만, 수락할 때는 역제안과 같은 여유(.15) */
function answerOffer(id,yes){
  const o=(G.offers||[]).find(x=>x.id===id); if(!o)return {ok:false,msg:'제안이 없습니다.'};
  G.offers=G.offers.filter(x=>x.id!==id); offerMailDone(o.id);
  if(!yes){ try{ offRejNote(o); if(o.blk)blkRejNote(o); }catch(e){} addLog(`${tname(o.from)}의 트레이드 제안을 거절했습니다.`); return {ok:true,msg:'거절했습니다.'}; }
  if(!tradeOpen())return {ok:false,msg:'트레이드 기간이 아닙니다.'};
  if(o.exp<G.day){ offerMailDone(o.id); return {ok:false,msg:'기한이 지난 제안입니다.'}; } /* 일일 정리 전이라도 만료 제안은 받지 않는다(검수 11-06) */
  /* 성사 여부(거부권·소속)를 먼저 보고, 구단주 승인(신뢰 비용)은 실제로 성사될 때만 반영한다 */
  { const why=offerBlockMsg(o); if(why)return {ok:false,msg:why}; }
  { const cd=tradeCool(o.from,o.give,o.cash||0,o.pk); if(cd){ offerMailDone(o.id); /* 거래 한도·간격에 걸린 제안은 다시 받을 수 없으니 목록에 되돌리지 않는다(카페 11-09) */ return {ok:false,msg:cd.cap?`올해 ${tshort(o.from)}와(과)는 이미 ${cd.n}번 거래해 더 거래할 수 없습니다.`:`${tshort(o.from)}와(과)는 ${dmd(cd.until)}까지 다시 거래할 수 없습니다(거래 뒤 ${TRADE_COOL}일).`}; } } /* 받아 둔 제안도 수락할 때 거래 간격을 다시 본다 */
  const cc=tradeCapCheck(o.get,o.give); if(cc&&!cc.ok){ G.offers.unshift(o); return {ok:false,owner:true,msg:cc.msg}; } /* 상한 결재(13_roster capOwnerCheck) */
  { const oc=tradeOwnerCheck(o.get,o.give,+(o.cash||0)); if(oc&&!oc.ok){ G.offers.unshift(o); return {ok:false,owner:true,msg:oc.msg}; } if(oc&&oc.ok)tradeOwnerOk(oc); }
  if(cc&&cc.ok)capOwnerOk(cc,`${tname(o.from)} 트레이드 제안 수락`); /* AI 제안은 우리가 o.get을 보내고 o.give를 받는다 */
  const t=team(o.from); const mv=mgrTradeView(o.from,o.get,o.give); const snap=tradeSnap([...o.give,...o.get]); const cash=+(o.cash||0),pk=pkNorm(o.pk); const grade=tradeGrade(o.from,o.get,o.give,cash,pk);
  { const yr=ysRoomPlan(o.from,o.give,o.get); if(yr.need&&yr.ok){ addLog(ysRoomTxt(yr)); ysRoomApply(yr); } } /* 받는 AI 구단의 육성선수 자리(카페 11-25, 16b ysRoomPlan): 우리 제안과 같게 받아들이면서 정리 */
  o.give.forEach(id=>{ tradeTerms(G.players[id],G.user); G.players[id].team=G.user; story(G.players[id],`트레이드로 ${tname(G.user)} 이적`,'move'); }); o.get.forEach(id=>{tradeTerms(G.players[id],o.from); G.players[id].team=o.from; delete G.players[id].listed; /* 트레이드는 계약 양도: 계약 조항은 새 구단이 잇고 구두 약속만 끝난다(tradeTerms) */ story(G.players[id],`트레이드로 ${tname(o.from)} 이적`,'move');});
  for(const k in G.lineup) if(o.get.includes(G.lineup[k]))delete G.lineup[k];
  const diff=sum(o.give.map(id=>trueVal(G.players[id])))-sum(o.get.map(id=>trueVal(G.players[id])))-cashVal(t,cash)+cashCost(t,cash);
  try{ frBacklash(o.get); }catch(e){}
  G.trades.push({me:G.user,y:G.year,d:G.day,with:o.from,gw:(team(o.from).gm||{}).id,give:o.get.map(id=>G.players[id].name),get:o.give.map(id=>G.players[id].name),diff,revealed:false,gi:[...o.give],go:[...o.get],snap,grade,...(cash?{cash}:{})});
  if(cash>0)tradeCashPay(G.user,o.from,cash);else if(cash<0)tradeCashPay(o.from,G.user,-cash);
  if(pk.give.length||pk.get.length){pkMove(pk,o.from);const T=G.trades[G.trades.length-1];T.pk={give:pk.give.map(pkName),get:pk.get.map(pkName)};T.pkk={y:pk.y,give:[...pk.give],get:[...pk.get]};}
  t.rel=clamp(t.rel+3,0,100); prTrade(o.get,o.give,o.from); const tr=mvTr(),trNote=mvTradeNote(G.user,o.from,cash,pk); o.give.forEach(id=>mvLog('트레이드',G.players[id],o.from,G.user,trNote,0,tr)); try{ if(o.get.some(id=>ovr(G.players[id])>=55))ivRequest('trade',{}); }catch(e){} o.get.forEach(id=>mvLog('트레이드',G.players[id],G.user,o.from,trNote,0,tr)); offerDropMoved([...o.get,...o.give]);
  mgrTradeApply(mv); churnCheck(); mpickTraded(o.get); addLog(`${tname(o.from)}의 제안을 받아들였습니다: ${o.get.map(id=>G.players[id].name).join(', ')} ↔ ${o.give.map(id=>G.players[id].name).join(', ')}`);
  offerDropCool(); return {ok:true,grade,msg:'트레이드가 성사되었습니다.'};
}

