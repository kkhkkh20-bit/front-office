/* ===== League calendar news (owner 12-02 "리그도 뉴스 거리나 이벤트 찾고 적용"): recurring real-season items the game lacked =====
   Existing coverage was checked first and is not duplicated: retirement ceremonies / retired numbers (33_ob, 22b lore, 22d legends),
   all-star fan-vote interim results (93b), themed days / 시구 / retro uniforms (56_fan_ops, 38_promotions), rain-outs and doubleheaders (93_rain),
   trade-deadline talk (95_kbo_news, 26_trade_ai), salary arbitration (41_salary_talks), spring camp games (97_spring_camp), tryouts (94_tryout).
   New here, all in the league feed (kbnAdd) and read from real state:
   - 개막·어린이날 관중: league attendance of the opening day and of May 5 (G.sea.att day deltas), sellouts that day.
   - 시즌 관중 기록: league milestones (300만~1000만) and each club's first 100만 of the season.
   - 주간 1군 엔트리 변동 (Mondays in season): every club's 등록·말소 of the last 7 days (p.upDay / p.downDay set by entry moves).
   - 현충일 호국보훈 경기 (Jun 6): every club decides the same way. Ours by mail (May 25, buttons); AI clubs by hash (85%).
     Taking part: special uniform + auction for charity, cost 2천만 (ledger 'fan'), fan mood +1 on Jun 6. Same numbers for every club.
   - 퓨처스 올스타전 (day before the all-star game): 북부 vs 남부, 8 hitters (OPS) + 4 pitchers (ERA) from this season's futures stats per side,
     hashed score weighted by side quality, MVP from the winning side. Selected players mood +1, MVP +3 (every club the same).
   No main R() calls (kbnH / rngHash only). Off during WORLD_BUILD. State: G.lcal {y, at, so, first, ms, cm, hb, fa}, made lazily; no migration. */
const LCAL_MS=[300,500,700,800,900,1000], LCAL_HB_C=20, LCAL_HB_AI=.85;
function lcalStore(){ const y=G.year; if(!G.lcal||G.lcal.y!==y)G.lcal={y,at:null,so:null,first:0,ms:{},cm:{},hb:null,fa:null}; return G.lcal; }
function lcalAttSum(){ const A=(G.sea&&G.sea.att)||{}; let n=0,so=0; for(const t of G.teams){ const x=A[t.id]; if(x){ n+=x.sum||0; so+=x.so||0; } } return {n,so}; }
const lcalMan=n=>{ const m=Math.round(n/1000)/10; return m>=1?`${m.toLocaleString('ko-KR')}만`:n.toLocaleString('ko-KR'); };
/* attendance: day delta after the day's games */
function lcalAtt(day){ const c=G.cal; if(!c||day<c.open||day>c.end||!G.sea||G.sea.y!==G.year)return; const K=lcalStore(), T=lcalAttSum(), o=dobj(day), hosts=lcalHosts(K,day);
  if(K.at==null){ K.at=T.n; K.so=T.so; if(T.n>0)return; } /* first look (old save mid-season): no day story */
  const dn=T.n-K.at, ds=T.so-(K.so||0); K.at=T.n; K.so=T.so; if(dn<=0)return;
  if(!K.first){ K.first=day; kbnAdd('lg',`${G.year} 시즌 개막… 첫날 ${lcalMan(dn)} 관중${ds>0?`, ${ds}개 구장 매진`:''}`,{b:`개막일 전국 구장에 ${dn.toLocaleString('ko-KR')}명이 찾았습니다.${ds>0?` ${ds}경기 표가 모두 팔렸습니다.`:''} 개막 행사로 구장마다 선수단 소개와 축하 공연이 열렸습니다.`}); }
  else if(o.m===5&&o.d===5)kbnAdd('lg',`어린이날 ${lcalMan(dn)} 관중${ds>0?` · ${ds}개 구장 매진`:''}`,{b:`어린이날 경기에 ${dn.toLocaleString('ko-KR')}명이 들었습니다. 구장마다 어린이 시구·사인회·선물 행사를 열었습니다.`});
  if(K.first&&K.first!==day)lcalHoliday(day,o,dn,ds,hosts); /* 12-11 holidays */
  for(const m of LCAL_MS)if(T.n>=m*10000&&!K.ms[m]){ K.ms[m]=day; const g=Object.values(G.sea.att||{}).reduce((s,x)=>s+(x.n||0),0); kbnAdd('rec',`${G.year} 시즌 관중 ${m}만 돌파`,{b:`${g}경기 만에 누적 관중 ${m}만 명을 넘었습니다. 경기당 평균 ${Math.round(T.n/Math.max(1,g)).toLocaleString('ko-KR')}명.`}); }
  for(const t of G.teams){ const x=(G.sea.att||{})[t.id]; if(x&&x.sum>=1e6&&!K.cm[t.id]){ K.cm[t.id]=day; kbnAdd('club',`${tshort(t.id)}, 시즌 홈 관중 100만 돌파`,{tid:t.id,b:`홈 ${x.n}경기 만에 100만 관중을 넘었습니다${x.so?`(매진 ${x.so}경기)`:''}.`}); } } }
/* weekly 1군 entry moves */
function lcalEntryWeek(day){ const c=G.cal, o=dobj(day); if(!c||o.w!==1||day<c.open+6||day>c.end+1)return; const K=lcalStore(); if(K.ew===day)return; K.ew=day; const d0=day-7, M={};
  for(const p of Object.values(G.players)){ if(p.team==null||p.retired)continue; const up=p.upDay>=d0&&p.upDay<day, dn=p.downDay>=d0&&p.downDay<day; if(!up&&!dn)continue; const R0=M[p.team]||(M[p.team]={u:[],d:[]}); if(up&&(!dn||p.upDay>=p.downDay))R0.u.push(p); else R0.d.push(p); }
  const ids=Object.keys(M).map(Number).sort((a,b)=>a-b); if(!ids.length)return; const nu=ids.reduce((s,t)=>s+M[t].u.length,0), nd=ids.reduce((s,t)=>s+M[t].d.length,0);
  const nm=L=>L.slice().sort((a,b)=>(b.sal||0)-(a.sal||0)||a.id-b.id).slice(0,4).map(p=>p.name).join(', ')+(L.length>4?` 외 ${L.length-4}명`:'');
  kbnAdd('mv',`주간 1군 엔트리 변동 ${dmd(d0)}~${dmd(day-1)}: 등록 ${nu}·말소 ${nd}`,{b:ids.map(t=>`${tshort(t)}: ${M[t].u.length?'등록 '+nm(M[t].u):''}${M[t].u.length&&M[t].d.length?' / ':''}${M[t].d.length?'말소 '+nm(M[t].d):''}`).join('\n')}); }
/* 현충일 호국보훈 경기 */
function lcalHbAi(tid){ return kbnH('hb',G.year,tid)<LCAL_HB_AI; }
function lcalHbAns(v){ const K=lcalStore(), H=K.hb; if(G.unemp)return '지금은 구단 단장이 아닙니다.'; if(!H||H.tid!==G.user||H.c!=null)return '이미 정했거나 지난 일입니다.'; if(G.day>=KD(6,6))return '현충일이 지났습니다.';
  if(String(v)==='1'){ const why=typeof fanCashWhy==='function'?fanCashWhy(LCAL_HB_C):''; if(why)return why; ledgerMe('fan',LCAL_HB_C); H.c=1; return ''; } H.c=0; return ''; }
function lcalHb(day){ if(day===KD(5,25)){ const K=lcalStore(); if(!K.hb&&!G.unemp&&G.user!=null){ K.hb={tid:G.user,c:null};
      try{ mail('홍보팀','현충일 호국보훈 경기 준비',`6월 6일 현충일 경기에 호국보훈 특별 유니폼을 입고, 경기 뒤 실착 유니폼 경매 수익을 기부하는 안입니다. 제작비 ${money(LCAL_HB_C)}, 그날 팬 여론이 조금 오릅니다. 다른 구단도 대부분 참여합니다. 답하지 않으면 평소 유니폼으로 치릅니다.`,{kind:'구단',acts:[{l:'참여',a:'lcalHb',v:'1'},{l:'불참',a:'lcalHb',v:'0'}]}); }catch(e){} } return; }
  if(day!==KD(6,6))return; const K=lcalStore(); if(K.hbDone)return; K.hbDone=1; const H=K.hb, on=[];
  for(const t of G.teams){ const mine=H&&H.tid===t.id; const yes=mine?H.c===1:(t.id===G.user&&!G.unemp?false:lcalHbAi(t.id)); if(!yes)continue; on.push(t.id);
    if(!mine)ledger(t.id,'fan',LCAL_HB_C); const P=prOf(t.id); if(P)P.fan=clamp((P.fan??55)+1,0,100); }
  kbnAdd('lg',`현충일 호국보훈 경기… ${on.length}개 구단 특별 유니폼`,{b:`${on.length?on.map(t=>tshort(t)).join(', ')+' 선수단이 호국보훈 특별 유니폼을 입었습니다. 실착 유니폼 경매 수익은 보훈 단체에 기부합니다.':'올해는 특별 유니폼을 입은 구단이 없습니다.'} 경기 전 묵념과 국가유공자 시구가 있었습니다.`}); }
/* 퓨처스 올스타전 */
function lcalFaSide(div,y){ const F=G.fl; const T=new Set((F&&F.div&&F.div[div])||[]); const H=[], P=[];
  for(const p of Object.values(G.players)){ if(p.team==null||p.retired||!T.has(p.team))continue; const h=seasonTotal(p,y,'퓨처스'); if(!h)continue;
    if(p.isP){ if((h.outs||0)>=60)P.push({p,s:-pRate(h).era}); } else if((h.ab||0)+(h.bb||0)>=60)H.push({p,s:bRate(h).ops}); }
  const by=(a,b)=>b.s-a.s||a.p.id-b.p.id; H.sort(by); P.sort(by); return {H:H.slice(0,8),P:P.slice(0,4)}; }
function lcalFa(day){ const c=G.cal; if(!c||!c.asg||day!==c.asg-1||!G.fl||G.fl.y!==G.year)return; const K=lcalStore(); if(K.fa)return; const y=G.year;
  const N=lcalFaSide('N',y), S=lcalFaSide('S',y); if(N.H.length<4||S.H.length<4)return;
  const q=X=>X.H.reduce((s,x)=>s+x.s,0)/X.H.length*10-X.P.reduce((s,x)=>s+x.s,0)/Math.max(1,X.P.length)*.5; const pn=1/(1+Math.exp(-(q(N)-q(S))*.8));
  const nW=kbnH('fa',y)<pn, a=3+Math.floor(kbnH('faA',y)*6), b=Math.max(0,a-1-Math.floor(kbnH('faB',y)*4)), W=nW?N:S;
  const wt=W.H.map(x=>Math.max(.1,x.s)), sw=wt.reduce((s,v)=>s+v,0); let u=kbnH('faM',y)*sw, mvp=W.H[0].p; for(let i=0;i<W.H.length;i++){ u-=wt[i]; if(u<=0){ mvp=W.H[i].p; break; } }
  const all=[...N.H,...N.P,...S.H,...S.P].map(x=>x.p); for(const p of all)p.mor=clamp((p.mor??60)+(p===mvp?3:1),0,100);
  K.fa={N:[...N.H,...N.P].map(x=>x.p.id),S:[...S.H,...S.P].map(x=>x.p.id),w:nW?'N':'S',sc:nW?[a,b]:[b,a],mvp:mvp.id};
  const ln=X=>X.H.concat(X.P).map(x=>`${x.p.name}(${tshort(x.p.team)})`).join(', ');
  kbnAdd('pl',`퓨처스 올스타전 북부 ${K.fa.sc[0]}:${K.fa.sc[1]} 남부… MVP ${mvp.name}`,{tid:mvp.team,ref:mvp.id,b:`올스타 전날 퓨처스 올스타전이 열렸습니다. MVP는 ${tshort(mvp.team)} ${mvp.name}.\n북부: ${ln(N)}\n남부: ${ln(S)}\n명단은 올 시즌 퓨처스 기록(타자 OPS, 투수 평균자책점)으로 뽑았습니다.`});
  if(!G.unemp){ const mine=all.filter(p=>p.team===G.user); if(mine.length)try{ mail('운영팀',`퓨처스 올스타전 출전 ${mine.length}명`,`${mine.map(p=>p.name+(p===mvp?'(MVP)':'')).join(', ')}. 뽑힌 선수 기분 +1${mine.includes(mvp)?', MVP +3':''}.`,{kind:'기록'}); }catch(e){} } }
function lcalDaily(day){ if(kbnOff()||!G.teams)return; try{ lcalEvents(day); }catch(e){ console.error(e); } try{ lcalAtt(day); }catch(e){ console.error(e); } try{ lcalEntryWeek(day); }catch(e){ console.error(e); } try{ lcalHb(day); }catch(e){ console.error(e); } try{ lcalFa(day); }catch(e){ console.error(e); }
  try{ const K=G.lcal; if(K&&K.y===G.year&&K.chu&&!K.chu.done&&day>lcalChuseok(G.year)+1)lcalChuEnd(); lcalSeasonAtt(day); }catch(e){ console.error(e); } }
/* ===== 12-11 additions (owner 12-02 approval, branch league-events-1211). Checked first: everything listed in the header above already exists.
   New, all from real state, same rule for every club, no main R() calls, off during WORLD_BUILD (lcalDaily -> kbnOff):
   - 어버이날(May 8) 효도 경기: day attendance story; each club that hosted that day fan +0.5.
   - 광복절(Aug 15) 기념 경기: day attendance story; each host club fan +1.
   - 추석 연휴 시리즈 (day before, day of, day after 한가위; mean-lunation estimate, see lcalChuseok): each home game in the holiday fan +0.5;
     on the holiday itself every club's 1군 players mood +1 (명절 선물). Summary story + our mail on the last holiday day.
   - 시즌 관중 결산 (day after the regular season): league total, games, average, top average club, sellouts.
   - lcalCalEv(d): these days plus 어린이날·현충일·퓨처스 올스타전·올스타 팬 투표 중간 발표 shown in the calendar.
   Host clubs = clubs whose G.sea.att[tid].n rose that day (K.tn snapshot taken only on a holiday eve; no snapshot (old save, first look) = no hosts). */
const LCAL_PA_F=.5, LCAL_LIB_F=1, LCAL_CHU_F=.5, LCAL_CHU_MOR=1;
/* 한가위 = day 15 of the lunar month that holds the autumn equinox (taken as Sep 23, KST). New moons: Meeus ch.49 with the main periodic terms (minutes off), KST days.
   Matches 2024-2035 except 2033 (leap-month edge year: gives Oct 7, real Sep 8); tests check 2025-2028. */
function lcalNewMoon(k){ const T=k/1236.85, r=Math.PI/180, E=1-.002516*T, M=(2.5534+29.1053567*k)*r, Mp=(201.5643+385.81693528*k+.0107582*T*T)*r, F=(160.7108+390.67050284*k)*r, Om=(124.7746-1.56375588*k)*r, S=Math.sin;
  const jde=2451550.09766+29.530588861*k+.00015437*T*T-.4072*S(Mp)+.17241*E*S(M)+.01608*S(2*Mp)+.01039*S(2*F)+.00739*E*S(Mp-M)-.00514*E*S(Mp+M)+.00208*E*E*S(2*M)-.00111*S(Mp-2*F)-.00057*S(Mp+2*F)+.00056*E*S(2*Mp+M)-.00042*S(3*Mp)+.00042*E*S(M+2*F)+.00038*E*S(M-2*F)-.00024*E*S(2*Mp-M)-.00017*S(Om);
  return jde-2440587.5+9/24; }
function lcalChuseok(y){ const eq=Date.UTC(y,8,23)/864e5; let k=Math.floor((eq-10962.76)/29.530588861)+1; while(Math.floor(lcalNewMoon(k))>eq)k--; while(Math.floor(lcalNewMoon(k+1))<=eq)k++;
  const t=new Date((Math.floor(lcalNewMoon(k))+14)*864e5); return dnum(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate()); }
function lcalChuDays(y){ const c=lcalChuseok(y); return [c-1,c,c+1]; }
function lcalFanAdd(tid,v){ const P=fanAwayPr(tid,(G.clubT||{})[tid]); P.fan=clamp((P.fan??55)+v,0,100); } /* 12-11 post-review parity: AI clubs get their per-club pr (56_fan_ops fanAwayPr) so the bonus applies to every host */
function lcalHolDay(d){ const o=dobj(d); return o.m===5&&o.d===8||o.m===8&&o.d===15||lcalChuDays(o.y).includes(d); }
/* snapshot of home-game counts only while a holiday is next (state stays as before on other days) */
function lcalHosts(K,day){ const A=(G.sea&&G.sea.att)||{}, tn=K.tn, h=tn&&lcalHolDay(day)?G.teams.filter(t=>((A[t.id]||{}).n||0)>(tn[t.id]||0)).map(t=>t.id):[];
  h.g={}; if(tn)for(const t of h)h.g[t]=((A[t]||{}).n||0)-(tn[t]||0); /* 12-11 post-review: home games that day per host (a doubleheader counts 2) */
  if(lcalHolDay(day+1))K.tn=Object.fromEntries(G.teams.map(t=>[t.id,(A[t.id]||{}).n||0])); else delete K.tn; return h; }
function lcalHoliday(day,o,dn,ds,hosts){ const K=lcalStore(); K.hd=K.hd||{}; if(K.hd[day])return; const y=G.year, num=dn.toLocaleString('ko-KR'), sel=ds>0?` · ${ds}개 구장 매진`:'';
  const hn=hosts.map(t=>tshort(t)).join(', ');
  if(o.m===5&&o.d===8){ K.hd[day]='pa'; for(const t of hosts)lcalFanAdd(t,LCAL_PA_F);
    kbnAdd('lg',`어버이날 ${lcalMan(dn)} 관중${sel}`,{b:`어버이날 경기에 ${num}명이 들었습니다. ${hn?hn+' 홈 구장이 부모님 동반 관중에게 카네이션을 나눠 주고 가족 시구를 열었습니다.':''}`}); return; }
  if(o.m===8&&o.d===15){ K.hd[day]='lib'; for(const t of hosts)lcalFanAdd(t,LCAL_LIB_F);
    kbnAdd('lg',`광복절 기념 경기 ${lcalMan(dn)} 관중${sel}`,{b:`광복절 경기에 ${num}명이 찾았습니다. ${hn?hn+' 홈 구장에서 경기 전 애국가 제창과 독립유공자 후손 시구가 있었고, 선수단은 태극 문양 기념 모자를 썼습니다.':''}`});
    if(!G.unemp&&hosts.includes(G.user))try{ mail('홍보팀','광복절 기념 경기를 치렀습니다',`홈 관중이 함께한 광복절 기념 행사를 마쳤습니다. 팬 여론 +${LCAL_LIB_F}. 오늘 홈 경기를 연 구단은 모두 같습니다.`,{kind:'구단'}); }catch(e){}
    return; }
  const CD=lcalChuDays(y), i=CD.indexOf(day); if(i<0)return; K.hd[day]='chu'; const C=K.chu=K.chu||{n:0,so:0,g:0,h:{}};
  for(const t of hosts){ const g=Math.max(1,(hosts.g&&hosts.g[t])|0); C.g+=g; C.h[t]=(C.h[t]||0)+g; lcalFanAdd(t,LCAL_CHU_F*g); } C.n+=dn; C.so+=Math.max(0,ds); /* each home game fan +0.5 (doubleheader = 2 games) */
  if(i===1&&!C.gift){ C.gift=1; for(const p of Object.values(G.players))if(p.team!=null&&!p.retired&&p.e1)p.mor=clamp((p.mor??60)+LCAL_CHU_MOR,0,100); }
  if(i===2||day>=G.cal.end)lcalChuEnd(); }
function lcalChuEnd(){ const K=lcalStore(), C=K.chu; if(!C||C.done)return; C.done=1; const ids=Object.keys(C.h).map(Number).sort((a,b)=>C.h[b]-C.h[a]||a-b);
  kbnAdd('lg',`추석 연휴 시리즈 ${lcalMan(C.n)} 관중${C.so?` · 매진 ${C.so}경기`:''}`,{b:`한가위 연휴 사흘 동안 ${C.g}경기에 ${C.n.toLocaleString('ko-KR')}명이 찾았습니다(경기당 ${Math.round(C.n/Math.max(1,C.g)).toLocaleString('ko-KR')}명). 구장마다 한복 입장 할인과 송편 나눔 행사가 열렸${C.gift?'고, 구단들은 선수단에 명절 선물을 돌렸습니다.':'습니다. 한가위 당일 경기가 모두 취소돼 명절 선물 행사는 열리지 않았습니다.'}${ids.length?`\n연휴 홈 경기: ${ids.map(t=>`${tshort(t)} ${C.h[t]}`).join(', ')}`:''}`});
  if(!G.unemp&&G.user!=null)try{ const h=C.h[G.user]||0; mail('운영팀','추석 연휴 시리즈를 마쳤습니다',`연휴 홈 경기 ${h}경기${h?`, 팬 여론 +${(h*LCAL_CHU_F).toFixed(1)}`:''}. ${C.gift?`명절 선물로 1군 선수 기분 +${LCAL_CHU_MOR}.`:'한가위 당일 경기가 모두 취소돼 명절 선물(1군 선수 기분)은 없었습니다.'} 모든 구단이 같은 기준입니다.`,{kind:'구단'}); }catch(e){} }
function lcalSeasonAtt(day){ const c=G.cal; if(!c||day!==c.end+1||!G.sea||G.sea.y!==G.year)return; const K=lcalStore(); if(K.fin)return; K.fin=day;
  const A=G.sea.att||{}, R=G.teams.map(t=>({tid:t.id,...(A[t.id]||{n:0,sum:0,so:0})})).filter(x=>x.n>0); if(!R.length)return;
  const n=R.reduce((s,x)=>s+x.sum,0), g=R.reduce((s,x)=>s+x.n,0), so=R.reduce((s,x)=>s+(x.so||0),0); R.sort((a,b)=>b.sum/b.n-a.sum/a.n||a.tid-b.tid);
  kbnAdd('rec',`${G.year} 정규시즌 관중 결산 ${lcalMan(n)}`,{b:`정규시즌 ${g}경기에 ${n.toLocaleString('ko-KR')}명(경기당 ${Math.round(n/g).toLocaleString('ko-KR')}명)이 들었습니다. 매진 ${so}경기.\n구단별 경기당 관중: ${R.map(x=>`${tshort(x.tid)} ${Math.round(x.sum/x.n).toLocaleString('ko-KR')}`).join(', ')}`}); }
/* calendar marks (27_calendar calEvents) */
function lcalCalEv(d){ const c=G.cal, o=dobj(d); if(!c||c.y!==o.y||d<c.open||d>c.end+1)return []; const out=[], at=(m,dd)=>o.m===m&&o.d===dd;
  if(at(5,5))out.push({k:'lg',t:'어린이날 경기'}); if(at(5,8))out.push({k:'lg',t:'어버이날 효도 경기'}); if(at(6,6))out.push({k:'lg',t:'현충일 호국보훈 경기'}); if(at(8,15))out.push({k:'lg',t:'광복절 기념 경기'});
  const CD=lcalChuDays(o.y); if(CD.includes(d)){ const gm=CD.some(x=>c.sched&&c.sched[x]); if(gm||d===CD[1])out.push({k:'lg',span:d!==CD[0]&&gm,t:!gm?'추석':d===CD[1]?'추석 · 연휴 시리즈':'추석 연휴 시리즈'}); } /* no games in the holiday (e.g. national-team break): just 추석 */
  if(c.asg){ if(d===c.asg-1)out.push({k:'lg',t:'퓨처스 올스타전'}); if(d===c.asg-28||d===c.asg-21)out.push({k:'lg',t:`올스타 팬 투표 ${d===c.asg-28?1:2}차 중간 발표`}); }
  if(d===c.end+1)out.push({k:'lg',t:'정규시즌 관중 결산'}); return out; }

/* Supplemental calendar coverage; lazy, RNG-free state also supports old saves. */
function lcalEventNews(key,title,body,pids){
  if(kbnOff())return; const K=lcalStore(), E=K.events||(K.events={}); if(E[key])return;
  kbnAdd('lg',title,{b:body});
  if(!G.unemp){
    const m=mail('리그 사무국',title,body,{kind:'기록'});
    if(pids)m.pids=pids;
  }
  E[key]=G.day;
}
function lcalEventAtt(day){
  if(kbnOff()||!G.cal||G.day<G.cal.open||_stY!=null||day<G.cal.open||day>G.cal.end)return 1; /* Initial preseason budget locks and next-season projections retain main's values. */
  const o=dobj(day); if(day===G.cal.open)return 1.02;
  if(o.m===5&&o.d>=3&&o.d<=5)return 1.04;
  if(o.m===6&&o.d===6||o.m===8&&o.d===15)return 1.02;
  return 1;
}
function lcalEvents(day){
  if(kbnOff()||!G.cal)return; const c=G.cal, o=dobj(day);
  if(day===c.open-1){ const lines=G.teams.map(t=>tshort(t.id)+': '+playersOf(t.id).filter(p=>p.e1&&!p.retired).map(p=>p.name).join(', '));
    lcalEventNews('entry','개막 엔트리 발표',lines.join(' / ')); }
  if(day===c.open)lcalEventNews('ceremony','개막전 시구 행사','전국 개막전에서 연고 지역을 대표하는 초청 인사의 시구와 선수단 소개가 열립니다. 개막일 관중 수요가 조금 늘어납니다.');
  if(o.m===5&&o.d===3)lcalEventNews('children','어린이날 시리즈 특별 유니폼','5월 3~5일 모든 구단이 어린이날 특별 유니폼과 가족 행사를 준비합니다. 실제 열리는 경기의 관중 수요가 조금 늘어납니다.');
  if(day===c.asg-35)lcalEventNews('vote','올스타 팬 투표 시작',dmd(c.asg-14)+' 명단 발표까지 팬·선수 평가를 모읍니다. 중간 집계는 행사 28일·21일 전에 발표합니다.');
  for(const n of [1,2]){
    const V=G.asVote?.[G.year]?.[n]; if(!V||V.d!==day)continue;
    const sides=Object.entries(V.top);
    lcalEventNews('interim:'+n,'올스타 팬 투표 '+n+'차 중간 집계',sides.map(([side,L])=>side+': '+L.map(x=>x[3]+' '+x[2]+'표').join(', ')).join(' / '),sides.flatMap(([,L])=>L.map(x=>x[1])));
  }
  if(day===c.asg-14&&G.allStars?.[G.year]){
    const L=Object.values(G.allStars[G.year].teams).flat(), starters=L.filter(x=>x.starter), reserves=L.filter(x=>!x.starter);
    const names=rows=>rows.map(x=>x.name+'('+tshort(x.t)+')').join(', ');
    lcalEventNews('players','올스타 선수단 투표·감독 추천 결과', '베스트12는 팬 평가 70%와 선수 평가 30%를 합산합니다. '+names(starters)+' / 감독 추천: '+names(reserves),[...starters,...reserves].map(x=>x.id));
  }
  const A=(G.allStars||{})[G.year]; if(A&&A.hrd){const H=A.hrd,w=H.L.find(x=>x[0]===H.w);if(w)lcalEventNews('derby',G.year+' 홈런 더비 결과: '+w[1]+' 우승',hrdNewsBody(H));}
  if(day===tradeDL())lcalEventNews('deadline','오늘 트레이드 마감','오늘을 끝으로 포스트시즌 종료까지 모든 구단의 트레이드가 제한됩니다.');
  if(day===c.end-14){const L=standingsNow(),row=(x,i)=>(i+1)+'위 '+tshort(x.id??x.tid)+': '+(x.w??0)+'승 '+(x.l??0)+'패';lcalEventNews('race','시즌 막판 순위 경쟁 특집',raceOn()?raceGroups(L).filter(g=>g.div==null||g.div===0).map(g=>{ const R=L.filter(o=>lg2Of(o.tid)===g.lg); return (g.lg==null?'':'['+lg2Name(g.lg)+'] ')+R.map(row).join(' / '); }).join(' / '):L.map(row).join(' / '));} /* plan stage 7: one line per league, league ranks */
  const P=G.ps; for(const s of P?.cur?[P.cur]:[])if(PS_MD_R.includes(s.round)&&s.days?.[0]===day+1)
    lcalEventNews('ps:'+s.round+':'+s.hi+':'+s.lo,ROUNDK[s.round]+' 미디어데이',tshort(s.hi)+' · '+tshort(s.lo)+' 감독과 선수들이 첫 경기를 앞두고 출사표를 밝혔습니다.');
}
