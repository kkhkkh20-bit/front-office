/* ===== 감독 영입 면담: 들어올 때 약속을 받아 둔다 =====
 단장은 감독에게 건의할 수 있을 뿐 기용 권한은 없다. 그래서 영입할 때 면담으로 몇 가지를 약속받고 들어오게 할 수 있다.
 후보마다 받아들이는 정도가 다르다: 그대로 수용 / 연봉을 10% 더 주면 수용 / 거절(고집이 세고 자기 방식과 맞지 않으면).
 약속은 그 감독의 계약 기간 동안 유지된다. 지키지 않는 감독은 단장이 경질할 수 있다(기존 경질). */
const MPL={listen:{l:'단장 건의 존중',d:'콜업·보직·포지션 전환 같은 단장 건의를 거의 받아들입니다.'},
  youth:{l:'유망주 기회 보장',d:'2군에서 잘하는 24세 이하 선수를 1군에 더 빨리 올리고, 특정 유망주 기회 합의도 잘 받아들입니다.'},
  arm:{l:'투수 혹사 금지',d:'선발은 100구에 도달한 타석을 마치면 교체합니다. 체력·빌드업·경기 상황에 따라 더 일찍 바뀔 수 있고, 건강한 대체 투수가 없으면 비상 계속 투구를 기록합니다.'},
  rest:{l:'주전 휴식 보장',d:'주전도 쉬게 하면서 시즌을 치릅니다.'}};
function mplStance(m,k){ mgrAttr(m); mgrFix(m); const e=m.ego;
  const v=k==='listen'?e:k==='youth'?e-((m.youth??50)-50)*.6:k==='arm'?e+((m.arm??50)-50)*.6:e+(50-(m.rest??50))*.6;
  return v<55?'ok':v<78?'pay':'no'; }
const MPL_ST={ok:'수용',pay:'연봉 10% 더 주면 수용',no:'거절'};
function mplOn(k){ const m=G.mgr&&G.mgr[G.user]; return !!(m&&!m.interim&&m.pl&&m.pl[k]); }
/* 약속 할증을 더한 실제 연봉: 결재 문서와 계약이 같은 계산을 쓴다(검수 11-17 #251) */
function mplSal(m,ks){ ks=[...new Set(ks||[])].filter(k=>MPL[k]); const pay=ks.filter(k=>mplStance(m,k)==='pay').length; return pay?round5(m.sal*(1+.1*pay)):m.sal; }
function mplApply(m,ks){ ks=[...new Set(ks||[])].filter(k=>MPL[k]); if(!ks.length)return ''; const bad=ks.filter(k=>mplStance(m,k)==='no'); if(bad.length)return `${m.name} 감독은 '${bad.map(k=>MPL[k].l).join("', '")}' 약속을 받아들이지 않습니다.`;
  m.sal=mplSal(m,ks); m.pl={}; for(const k of ks)m.pl[k]=true;
  const d=mgrDir(); for(const k of ks)if(k==='arm'||k==='rest')d[k]={ok:true,mid:m.id,day:G.day}; G._push=null; return ''; }
/* 1군에 올려 달라는 2군 선수: 2군에서 잘 치거나 잘 던지고, 1군 같은 자리와 비교해 해볼 만하며, 욕심이 있거나 나이가 찬 선수 */
function callWish(p,rk){ if(!entryOn()||p.team!==G.user||p.prospect||p.foreign||!canUp(p))return null; if(p.isP&&rpPlanOf(G.user,p)==='sp2')return null; if(p.downDay!=null&&G.day-p.downDay<10)return null; /* 재등록 가능일 전에는 요청하지 않는다(검수 11-09) */
  const h=seasonTotal(p,G.year,'퓨처스'); if(!h)return null; initPers(p);
  const good=p.isP?(h.outs>=45&&pRate(h).era<=3.3):(h.pa>=50&&bRate(h).ops>=.82); if(!good)return null;
  if(!(p.pers.amb>=11||p.age>=26))return null; let gap=0; try{ rk=rk||slotRanks(G.user); const sl=rk[pSlot(p)]; const worst=sl&&sl.ps&&sl.ps.length?Math.min(...sl.ps.map(q=>ovr(q))):0; gap=ovr(p)-worst; }catch(e){} if(gap<-4)return null;
  const cs=callCase(p,rk); if(cs){ if(cs.m>=CALL_CASE_MIN)return null; /* cafe 12-09: the 1군 incumbents at his slot are clearly better (rating + real season line): no case to ask */ if(p.wishCd&&G.day<p.wishCd&&cs.m>0)return null; /* he accepted the GM's answer: quiet until the cooldown ends or the incumbents slump or get hurt */ }
  return {t:p.isP?`2군 ERA ${pRate(h).era.toFixed(2)}, ${ipStr(h.outs)}이닝`:`2군 OPS ${fmt3(bRate(h).ops)}, ${h.pa}타석`,gap,cs}; }
/* ===== Answering a call-up request without calling him up (cafe 12-09) =====
 The requester is compared with the weakest 1군 incumbent at his slot (the one he would replace): rating plus this season's real line.
 Line value: WAR rate against a regular's season (600 PA; 150 IP for SP, 60 IP for RP), scaled to rating points and weighted by sample size.
 His own 퓨처스 line counts at half weight. m>0 = incumbents better. Deterministic, no RNG. User club only (AI clubs have no requests). */
const CALL_CASE_MIN=4;
function callPerf(q,lvl){ const h=seasonTotal(q,G.year,lvl); if(!h)return {h:null,adj:0,war:0}; let war=0; try{ war=warOf(h,q)||0; }catch(e){} const sp=q.isP&&isSPr(q), n=q.isP?(h.outs||0):(h.pa||0); if(!n)return {h,adj:0,war}; let lg=null; try{ lg=warLeague(G.year,lvl); }catch(e){} if(!lg||!lg.rpw)return {h,adj:0,war}; /* no league baseline yet: rating only */
  const full=q.isP?(sp?450:180):600, base=q.isP&&!sp?.7:2, rate=war*full/n, w=Math.min(1,n/(q.isP?(sp?150:60):250));
  return {h,war,adj:Math.round(clamp((rate/base-1)*3,-6,6)*w*10)/10}; }
function callCase(p,rk){ let ps=[]; try{ rk=rk||slotRanks(G.user); const sl=rk[pSlot(p)]; ps=(sl&&sl.ps||[]).filter(q=>q&&q.id!==p.id); }catch(e){} if(!ps.length)return null;
  const me=callPerf(p,'퓨처스'), sc=ovr(p)+me.adj*.5; const L=ps.map(q=>{ const f=callPerf(q,'1군'); return {q,f,s:ovr(q)+f.adj}; }).sort((a,b)=>a.s-b.s);
  return {m:Math.round((L[0].s-sc)*10)/10,w:L[0].q,wf:L[0].f,me}; }
function callLine(q,f){ const h=f&&f.h; if(!h)return '올해 기록 없음'; return q.isP?`ERA ${pRate(h).era.toFixed(2)}, WAR ${(f.war||0).toFixed(1)}, ${ipStr(h.outs||0)}이닝`:`OPS ${fmt3(bRate(h).ops)}, WAR ${(f.war||0).toFixed(1)}, ${h.pa||0}타석`; }
/* k: 'explain' (지금은 자리가 없다고 설명) | 'stats' (1군 경쟁자 성적을 보여 주며 타박).
 m>=2: he accepts (no or tiny mood loss) and stops asking for 5-6 weeks. 0<=m<2: grudging, small loss, 4 weeks.
 m<0 (he is actually better): backfire, bigger mood loss, the request stays; a harsh rebuke at m<=-3 turns into a public outburst (news, chemistry).
 A justified answer resets the request count, so the youth pledge is not breached for him. */
function callWishTalk(id,k){ const p=G.players[id]; if(!p||p.team!==G.user||G.unemp||(k!=='explain'&&k!=='stats'))return '선수를 찾을 수 없습니다.';
  if(p.wishAns!=null&&G.day>=p.wishAns&&G.day-p.wishAns<7)return `${p.name}와(과)는 이미 이야기했습니다. ${dmd(p.wishAns+7)}부터 다시 이야기할 수 있습니다.`;
  const w=callWish(p); if(!w)return `${p.name}은(는) 지금 1군에 올려 달라고 하지 않습니다.`; const cs=w.cs; if(!cs)return `${posLabel(p)} 자리에 비교할 1군 선수가 없습니다.`;
  initPers(p); p.wishAns=G.day; const m=cs.m, harsh=k==='stats', q=cs.w, hot=p.pers.temp>=14?1.3:1; let d, cd=0, t;
  if(m>=2){ d=harsh?0:-.5; cd=harsh?42:35; t=harsh?'"...알겠습니다. 숫자로 보니 할 말이 없네요. 2군에서 더 만들어 오겠습니다."':'"알겠습니다. 지금은 자리가 없다는 거죠. 기다리겠습니다."'; }
  else if(m>=0){ d=(harsh?-2:-1)*hot; cd=28; t=harsh?'"차이가 그렇게 크진 않은 것 같은데요... 일단 알겠습니다."':'"자리가 없다는 건 알겠습니다. 그래도 아쉽습니다."'; }
  else { d=(harsh?-5:-2.5)*hot; t=harsh?'"제 기록이 더 낫잖아요. 이건 핑계입니다."':'"자리가 없다고요? 지금은 제가 더 잘하고 있는데요."'; }
  const m0=p.mor??60; p.mor=clamp(m0+d,0,100); try{ morLog(p,'wishTalk',p.mor-m0); }catch(e){}
  if(cd){ p.wishCd=G.day+cd; p.wishW=0; }
  let pub=''; if(harsh&&m<=-3&&typeof sqPublic==='function'&&!sqPubOn(p)){ try{ sqPublic(p,'no'); pub=' 취재진 앞에서 불만을 드러내 선수단 분위기도 흔들립니다.'; }catch(e){} }
  return `${p.name}: ${t} 비교: 1군 ${posLabel(q)} ${q.name}(종합 ${Math.round(ovr(q))}, ${callLine(q,cs.wf)}) / ${p.name}(종합 ${Math.round(ovr(p))}, 2군 ${callLine(p,cs.me)}). ${cd?`요청을 거두었습니다(${dmd(p.wishCd)}까지. 1군 경쟁자가 부진하거나 다치면 다시 요청할 수 있습니다).`:'오히려 반발을 샀습니다. 요청은 계속됩니다.'}${d<=-.05?` 기분 ${Math.round(d*10)/10}.`:' 기분 변화 없음.'}${pub}`; }
if(typeof MOR_EV!=='undefined')MOR_EV.wishTalk=['1군 경쟁 상황을 받아들였습니다','콜업 요청에 대한 답이 서운합니다'];
/* 매주: 올려 달라고 했는데 3주 넘게 2군이면 기분이 조금씩 떨어진다 */
function callWishWeek(){ if(period()!=='season'||G.unemp)return; let rk=null; try{ rk=slotRanks(G.user); }catch(e){} for(const p of playersOf(G.user)){ const w=callWish(p,rk); if(w){ p.wishW=(p.wishW||0)+1; if(p.wishW===1)note('선수',`${p.name}(${posLabel(p)})이(가) 1군에 올려 달라고 합니다. ${w.t}. 선수단 > 2군에서 감독에게 콜업을 건의하거나, 지금은 자리가 없다고 설명할 수 있습니다.`); if(p.wishW>3){ initPers(p); p.mor=clamp(p.mor-.6,0,100); } } else if(p.wishW)p.wishW=0; if(p.wishCd&&G.day>=p.wishCd)delete p.wishCd; } }
/* ===== 약속 위반: 성적이 급하면 감독도 약속을 어긴다 =====
 압박: 30경기 이상 치르고 승률 .420 미만이거나, 최근 10경기 3승 이하.
 - 단장 건의 존중: 압박 중이면 건의를 35% 확률로 거절한다.
 - 유망주 기회 보장: 압박 중인데 올려 달라는 24세 이하 선수를 4주 넘게 2군에 두면 위반.
 - 투수 혹사 금지·주전 휴식 보장: 압박 중이면 달마다 30% 확률로 그달은 본래 성향대로 운영한다(다음 달 압박이 풀리면 되돌린다).
 위반은 기록되고 단장에게 보고된다. 위반이 2번 이상이면 경질할 때 계약 위반 조항으로 잔여 연봉을 절반만 주고, 선수단도 동요하지 않는다. */
function mplPress(){ const t=G.sea&&G.sea.rec&&G.sea.rec[G.user]; if(!t||period()!=='season')return false; const n=t.w+t.l; if(n>=30&&t.w/Math.max(1,n)<.42)return true;
  const L=(G.sea.tl&&G.sea.tl[G.user]||[]).slice(-10); return L.length>=10&&L.filter(x=>x[0]>0).length<=3; }
function mplViol(k,t){ const m=G.mgr[G.user]; if(!m||m.interim)return false; if((m.plv||[]).some(x=>x.y===G.year&&x.d===G.day&&x.k===k&&(x.t===t||k==='listen')))return false; /* cafe 12-06: several requests refused on one day are one 'listen' breach, not one per player */ /* 같은 날 같은 건은 한 번만(검수 11-09m: 같은 콜업 요청 두 번 거절이 위반 2회가 되어 위약금 절반) */ (m.plv=m.plv||[]).push({y:G.year,d:G.day,k,t}); if(m.plv.length>12)m.plv.shift();
  mail('운영팀',`${m.name} 감독 약속 위반: ${MPL[k].l}`,`${t}\n\n영입 면담에서 받은 '${MPL[k].l}' 약속과 다릅니다. 지금까지 위반 ${m.plv.length}회.${m.plv.length>=2?' 위반이 2회 이상이라 경질하면 계약 위반 조항으로 잔여 연봉을 절반만 지급하고, 선수단도 동요하지 않습니다.':''}`,{kind:'감독'}); return true; }
/* 건의를 받을 때: 약속이 있어도 압박 중이면 가끔 거절 */
function mplBreakListen(what){ if(!mplOn('listen')||!mplPress())return null; const m=G.mgr[G.user]; const t=`${m.name} 감독이 성적 압박을 이유로 ${what} 건의를 거절했습니다.`;
  const dup=(m.plv||[]).some(x=>x.y===G.year&&x.d===G.day&&x.k==='listen'&&x.t===t); /* 오늘 이미 거절한 같은 건의: 같은 답, 위반은 새로 세지 않는다 */ let rec=false; if(!dup){ if(R()>=.35)return null; rec=mplViol('listen',t); }
  return `${m.name} 감독: "약속은 압니다. 그런데 지금은 성적이 급합니다. 이번만큼은 제 판단대로 하겠습니다." ${rec?'(약속 위반으로 기록)':'(오늘 건의 거절로 이미 위반 기록됨)'}`; }
function mplMonth(){ const m=G.mgr[G.user]; if(!m||m.interim||!m.pl||G.unemp||period()!=='season')return; const P=mplPress(); const d=mgrDir(); G._push=null; /* 지시 상태가 바뀌면 그날 투수 운용 값도 다시 계산 */
  for(const k of ['arm','rest']){ if(!m.pl[k])continue; const x=d[k];
    if(x&&x.brk&&!P){ x.ok=true; delete x.brk; note('감독',`${m.name} 감독이 다시 '${MPL[k].l}' 약속대로 운영합니다.`); }
    else if(P&&x&&x.ok&&R()<.3){ x.ok=false; x.brk=G.day; x.rel0=m.rel; /* 재논의 기준은 위반 시점 관계(검수 11-09m) */ mplViol(k,`${m.name} 감독이 성적 압박 속에 이번 달은 ${k==='arm'?'투수를 본래 방식대로 몰아 쓰겠다':'주전을 쉬게 하지 않겠다'}고 합니다.`); } }
  if(m.pl.youth&&P){ const L=playersOf(G.user).filter(p=>p.age<=24&&(p.wishW||0)>=4&&!p.prospect&&canUp(p)); /* 미계약·정지·등록 불가 선수도 감독 탓이 아니다(검수 11-07) */ /* 콜업할 수 있는 선수만(부상·복무·차출·육성선수는 감독 탓이 아니다, 검수 11-06) */ const ym=G.year*100+dobj(G.day).m; if(L.length&&m.plvY!==ym){ m.plvY=ym; /* 같은 달 중복만 막는다: 연도까지 비교 */ mplViol('youth',`${L.slice(0,3).map(p=>p.name).join(', ')}이(가) 2군에서 잘하며 올려 달라고 한 지 한 달이 넘었지만, ${m.name} 감독은 성적 압박 속에 경험 많은 선수를 씁니다.`); } } }
