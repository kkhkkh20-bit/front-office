/* 단장 능력(20~95): 선수 보는 눈(성적 운에 덜 속음), 협상력(트레이드 요구 수준), 구단 설계(감독 야구에 맞는 역할을 얼마나 일관되게 찾나), 재정 운영(노장 FA에 덜 씀).
   성향(GMT)과 따로 정해지고, 성향이 한쪽을 조금 끌어올린다. 예전 저장은 단장 id로 같은 값을 만든다 */
function gmAbil(g){ if(!g||g.interim)return null; if(!g.ab){ const u=k=>u01('gma'+k,g.id); const v=x=>Math.round(clamp(30+x*60,25,92)); g.ab={eye:v(u('e')),neg:v(u('n')),plan:v(u('p')),money:v(u('m'))};
    const up=(k,d)=>{ g.ab[k]=Math.min(95,g.ab[k]+d); }; if(g.trait==='data')up('eye',10); if(g.trait==='hard')up('neg',12); if(g.trait==='miser')up('money',12); if(g.trait==='prospect')up('plan',6); if(g.trait==='gambler')g.ab.money=Math.max(25,g.ab.money-8); } return g.ab; }
const gmAbOf=tid=>{ if(tid==null||tid===ME())return null; const t=team(tid),g=t&&t.gm; return g?gmAbil(g.ab?g:{...g}):null; };
/* 재임 성적: 이 단장이 맡은 뒤 시즌별 순위(지난 시즌까지) */
function gmRecord(tid){ const g=team(tid).gm; if(!g||g.interim)return null; const H=(G.history||[]).filter(h=>h.y>=(g.recordY??g.since)&&h.order); const HH=H.filter(h=>h.order.some(o=>raceId(o)===tid)), rk=HH.map(h=>goalPlace(tid,1,h.order.findIndex(o=>raceId(o)===tid)+1,h)); /* stage 6: league rank in split seasons */ return {n:rk.length,avg:rk.length?rk.reduce((a,x)=>a+x,0)/rk.length:null,best:rk.length?Math.min(...rk):null,ch:H.filter(h=>h.champ===tid).length,ps:HH.filter(h=>psQualified(h,tid)).length}; }
function gmOf(tid){ if(tid===ME())return null; /* 야인이면 전 구단도 그 구단 단장(검수 11-07) */ const t=team(tid); if(!t.gm)t.gm=mkGM(tid); return t.gm; }
function gmTrait(tid){ const g=tid===ME()?null:team(tid).gm; return g&&!g.interim?g.trait:null; }
function gmInit(){ for(const t of G.teams){ if(t.id!==G.user&&!t.gm)t.gm=mkGM(t.id); } if(G.rep==null)G.rep=50; G.gmc=G.gmc||{}; G.jobs=G.jobs||[]; G.lgTrades=G.lgTrades||[]; try{ aiPlanEnsure(); }catch(e){} }
function relLabel(r){ return r>=80?'막역한 사이':r>=65?'친한 편':r>=45?'무난한 사이':r>=30?'서먹한 사이':'껄끄러운 사이'; }
function teamNeeds(tid){ return viewMemo('tn'+tid,()=>teamNeeds0(tid)); } /* perf: once per team per screen draw (01_rules viewMemo) */
function teamNeeds0(tid){ const rk=slotRanks(tid); const weak=PSLOTS.filter(k=>k!=='DH').map(k=>({k,r:rk[k].rank})).sort((a,b)=>b.r-a.r).filter(x=>slotQ(x.r)>=6).slice(0,2).map(x=>x.k);
  const t=team(tid); const c=teamCtx(t); const ci=capInfo(tid); const money=t.indie||ci.over>0||t.owner==='profit'?'tight':ci.cap-ci.pay>2500?'rich':'normal';
  return {weak,contend:c.contend,money,rk}; }
function needText(tid){ const n=teamNeeds(tid); const pt=planTalk(team(tid)); return `${pt||(n.contend?'우승 경쟁':'리빌딩')} · ${n.weak.length?n.weak.map(k=>SLOTK[k]).join('·')+' 보강 원함':'급한 자리 없음'} · 연봉 ${n.money==='tight'?'여유 없음':n.money==='rich'?'여유 많음':'보통'}`; }
/* 친분은 높을수록 더 쌓기 어렵고(60 넘으면 줄어듦), 해마다 50 쪽으로 조금씩 돌아간다(gmRelYear) */
function gmRelDim(t){ return t.rel>60?Math.max(.25,1-(t.rel-60)/40):1; }
/* 연락·식사로는 친분이 60 언저리까지만 오른다(공략 방지: 공짜 일괄 연락으로 85를 유지). 그 위는 성사된 거래·오래 함께한 세월로 */
const GM_TALK_CAP=60;
function gmTalkRel(r0,d){ return d<=0?clamp(r0+d,0,100):r0>=GM_TALK_CAP?r0:Math.min(GM_TALK_CAP,r0+d); }
/* 해마다 되돌림은 마지막 교류가 얼마나 지났는지에 따른다(커뮤니티 11-17): 두 달 안에 만났으면 5%만, 여덟 달 넘게 안 봤으면 예전처럼 25%. 스프링캠프·출장 기간은 세지 않는다. AI 단장끼리(relsYear)도 같은 식 */
function relYearK(idle){ return .75+.2*clamp(1-(idle-60)/180,0,1); }
/* 연락 간격은 구단의 협상 횟수와 달리 두 단장 개인의 기록이다. 구형 구단 키는 인물이 일치할 때만 읽는다. */
function gmContactOwner(c){if(c.contactOwner!=null)return c.contactOwner;const n=(G.gmLine||[]).length;if(!n)return 'u0';const start=G.gmP&&G.gmP.d0,last=Math.max(c.call??-Infinity,c.meal??-Infinity);return Number.isFinite(start)&&last>start?'u'+n:null;}
function gmContactView(tid){ const g=tid===ME()?null:team(tid)?.gm; if(!g)return {}; const k='u'+(G.gmLine||[]).length, c=G.gmc?.[tid]||{}, p=G.gmcPeople?.[k]?.[g.id]||{}, pc=G.personal?.contacts?.['gm:'+tid], same=gmContactOwner(c)===k&&(c.person??pc?.person)===g.id, out={}; for(const a of ['call','meal']){ const d=Math.max(p[a]??-Infinity,same?(c[a]??-Infinity):-Infinity); if(Number.isFinite(d))out[a]=d; } return out; }
function gmContactStamp(tid,kind){ const g=gmOf(tid), k='u'+(G.gmLine||[]).length, prev=gmContactView(tid); G.gmcPeople=G.gmcPeople||{}; const P=G.gmcPeople[k]=G.gmcPeople[k]||{}; P[g.id]={...prev,[kind]:G.day}; G.gmc=G.gmc||{}; const c=G.gmc[tid]=G.gmc[tid]||{}; delete c.call;delete c.meal;Object.assign(c,P[g.id],{person:g.id,contactOwner:k}); }
function gmContactMigrate(){if(!G?.gmc)return;for(const [tid,c] of Object.entries(G.gmc)){if(!c||c.call==null&&c.meal==null)continue;const id=c.person??G.personal?.contacts?.['gm:'+tid]?.person;if(id==null)continue;const owner=gmContactOwner(c);if(owner==null)continue;G.gmcPeople=G.gmcPeople||{};const P=G.gmcPeople[owner]=G.gmcPeople[owner]||{},p=P[id]=P[id]||{};for(const a of ['call','meal'])if(c[a]!=null)p[a]=Math.max(p[a]??-Infinity,c[a]);c.person=id;c.contactOwner=owner;}}
function gmLastContact(t){ const c=gmContactView(t.id); let d=Math.max(c.call??-1e9,c.meal??-1e9); const pc=G.personal&&G.personal.contacts&&G.personal.contacts['gm:'+t.id]; if(pc&&t.gm&&pc.person===t.gm.id)d=Math.max(d,plContactLast(pc)); return d; }
function gmRelYear(){ const uLong=G.gmSinceD!=null&&G.day-G.gmSinceD>=3*365; for(const t of G.teams){ if(t.id===G.user||t.rel==null)continue; t.rel=Math.round(50+(t.rel-50)*relYearK(plIdle(gmLastContact(t)))); const g=t.gm; if(uLong&&g&&!g.interim&&G.year-(g.since??G.year)>=3&&t.rel>=45)t.rel=Math.max(t.rel,Math.min(80,t.rel+3)); } } /* 세 해 넘게 마주한 두 단장은 조금씩 가까워진다 */
/* 연락 자격 조회는 인물·개인 지갑·예산을 생성하지 않는다. */
/* 식사비(1천만 원)를 낼 수 있는 돈. AI 구단은 현금. 우리 구단은 다른 구단 운영 지출과 같은 기준(spendable: 보유 현금 + 구단주 지원 예산 여유).
   모기업 구단의 단장 결정 지출(etc)은 결산 때 구단주 지원이 메우므로 현금에서 빼지 않는다(카페 11-19 국사왕: 예산 여유 191억인데 '식사 운영비 부족'. 현금−etc가 10 미만이면 막히던 문제, 검수 11-18 #921에서 생김).
   독립구단은 모기업이 없어 현금에서 아직 정산 안 된 etc를 뺀다(예전 식 그대로). 조회는 저장·난수를 바꾸지 않는다 */
function gmMealFunds(tid){const t=team(tid);if(!t)return 0;if(b3Of(tid))return opsFunds(tid);if(tid!==ME())return t.cash||0;if(t.indie)return (t.cash||0)-(G.spend?.etc||0);return spendable(tid);}
function gmContactWhy(tid,kind){const t=team(tid),g=t&&t.gm;if(G.unemp)return '구단을 맡고 있지 않습니다.';if(!t||tid===G.user||!g||g.interim||!relKeyOf(g,'gm'))return '다른 구단의 현재 정식 단장을 선택하세요.';if(kind!=='call'&&kind!=='meal')return '연락 방법을 다시 선택하세요.';const away=personalAway();if(away)return away;const c=gmContactView(tid);if(kind==='call'&&c.call!=null&&c.call>G.day-14)return `${g.name} 단장과는 ${dmd(c.call+14)}부터 다시 연락할 수 있습니다.`;if(kind==='meal'&&c.meal!=null&&c.meal>G.day-30)return `식사 자리는 한 달에 한 번입니다(${dmd(c.meal+30)}부터).`;if(kind==='meal'&&gmMealFunds(G.user)<10)return '식사 운영비 1천만 원이 부족합니다.';return '';}
function gmContact(tid,kind){const why=gmContactWhy(tid,kind);if(why)return {ok:false,msg:why};const t=team(tid),g=t.gm,r0=t.rel??50,c=gmContactView(tid);
  if(kind==='call'){ if(c.call!=null&&c.call>G.day-14)return {msg:`${g.name} 단장과는 ${dmd(c.call+14)}부터 다시 연락할 수 있습니다.`};
    gmContactStamp(tid,'call'); const d=Math.round(Math.max(0,(g.trait==='loyal'?2:1)*ri(1,2)-(g.trait==='hard'?1:0))*gmRelDim(t)); t.rel=gmTalkRel(t.rel,d);
    return {msg:`${g.name} 단장: "${aiSay(tid,'hello')||pick(GMTALK)}" ${t.rel>r0?'친분 상승':'친분 변화 없음'}. 들어 보니 ${needText(tid)}입니다.`,ok:true}; }
  if(kind==='meal'){ if(c.meal!=null&&c.meal>G.day-30)return {msg:`식사 자리는 한 달에 한 번입니다(${dmd(c.meal+30)}부터).`};
    gmContactStamp(tid,'meal'); ledgerMe('etc',10); const d=Math.round(ri(3,5)*(g.trait==='loyal'?1.5:g.trait==='hard'?.6:1)*gmRelDim(t)); t.rel=gmTalkRel(t.rel,d);
    return {msg:`${g.name} 단장과 저녁 식사를 했습니다(1천만 원). ${t.rel>r0?'친분 상승':'친분 변화 없음'}. ${g.trait==='hard'?'식사는 즐겁게 했지만 협상은 별개라고 선을 긋습니다.':'다음 거래 때 잘 봐 달라는 말이 오갔습니다.'}${(()=>{ /* 식사 자리에서 속내를 조금 듣는다: 우리 선수 중 누구를 탐내는지 */ try{ const L=aiInterest(tid).map(x=>typeof x==='object'?x:G.players[x]).filter(Boolean); return L.length?` 술잔이 돌자 ${pidName(L[0])}(${posLabel(L[0])}) 이야기를 슬쩍 꺼냈습니다.`:' 지금은 우리 선수에게 특별히 눈독 들이는 사람은 없어 보입니다.'; }catch(e){ return ''; } })()}`,ok:true}; }
  return {msg:''}; }
