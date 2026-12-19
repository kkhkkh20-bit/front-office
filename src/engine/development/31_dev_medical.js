/* ===== 일반 훈련과 해외 연수 =====
 일반 훈련: 모든 구단 28세 이하 국내 선수가 시즌 준비~정규시즌 동안 매주 조금씩 큰다. 속도를 정하는 것:
   1군 출장(주전은 훈련 시간이 적어 절반, 대신 겨울 성장에서 출전량으로 보상), 잠재력 여지와 성장 의지(프로의식·야망), 훈련 시설, 코치 수준, 감독의 육성 성향.
   어디에 주안점을 둘지는 감독·코치진이 정하고, 단장이 바꿔 달라고 요청할 수 있다(76_dev_plan.js).
 해외 연수(프로젝트): 돈이 들고, 모든 구단이 보내지는 않는다. 결과가 크게 갈린다(크게 늘어 오는 선수, 그대로인 선수, 다치거나 폼이 흐트러지는 선수).
   실제 운영을 따라 나눴다.
   · 가을 교육리그(구단 단위, 10월 중순~11월 중순): 일본 미야자키 피닉스 교육리그 또는 국내 울산 교육리그. 실전 위주, 결과 차이가 작다.
   · 호주리그 파견(개인, 11월 중순부터 약 10주): 코치·트레이너 동행. 실전이 많고 부상 위험이 조금 있다.
   · 미국 피칭·타격 랩 단기 연수(개인, 12월 약 한 달): 크게 느는 경우가 가장 많지만, 강한 훈련으로 다치는 경우도 가장 많다. 어린 선수일수록 효과가 크다.
   · 일본 대학·연구소 연수(개인, 12월): 투구·타격 메커니즘. 제구·컨택 쪽. */
const DEVP={bat:{l:'타격 집중',k:['con','eye'],P:false,to:'con'},pow:{l:'장타력 강화',k:['pow'],P:false,to:'pow'},run:{l:'주루·수비',k:['spd','def'],P:false,to:'def'},stf:{l:'구위 강화',k:['stf'],P:true,to:'stf'},ctl:{l:'제구 교정',k:['ctl'],P:true,to:'ctl'},sta:{l:'체력·선발 전환',k:['sta'],P:true,to:'sta'}}; /* 예전 2군 연수(저장 호환용): 훈련 방향으로 옮긴다 */
const FALL={jp:{l:'일본 미야자키 교육리그',c:300,d:'일본 프로 구단 2·3군과 한 달 실전. 상대 수준이 높아 효과가 조금 더 큽니다.',g:1.25},ul:{l:'국내 울산 교육리그',c:60,d:'국내에서 여는 가을 리그. 비용이 적고 이동 부담이 없습니다.',g:1}};
const OVS={abl:{l:'호주리그 파견',c:30,fix:100,lim:6,P:['stf','sta'],B:['con','pow'],big:.10,good:.45,inj:.06,form:.05,close:[11,10],go:[11,15],end:[2,1],d:'11월 중순부터 약 10주 호주 프로리그에서 뜁니다. 실전 경기가 많고, 코치·트레이너가 함께 갑니다.'},
  us:{l:'미국 피칭·타격 랩 연수',c:50,fix:100,lim:5,P:['stf','ctl'],B:['pow'],big:.18,good:.30,inj:.11,form:.08,close:[11,30],go:[12,1],end:[1,5],d:'12월 한 달 미국 훈련 시설에서 데이터 기반 훈련을 받습니다. 크게 느는 경우가 가장 많지만 강한 훈련으로 다치는 경우도 가장 많습니다. 어릴수록 효과가 큽니다.'},
  jpl:{l:'일본 대학·연구소 연수',c:30,fix:50,lim:4,P:['ctl'],B:['con','eye'],big:.13,good:.36,inj:.02,form:.10,close:[11,30],go:[12,1],end:[1,5],d:'12월 일본 대학·스포츠과학 연구소에서 투구·타격 메커니즘을 다듬습니다. 다치는 경우는 드물지만 폼을 바꾸다 흐트러지기도 합니다.'},
  /* 특수 아카데미(11-08e): 실제로 KBO 구단이 비시즌에 구단 비용으로 선수를 보내는 미국 컨디셔닝 센터·국내 사설 아카데미 */
  cnd:{l:'미국 컨디셔닝 센터 연수',c:40,fix:80,lim:4,P:['sta','stf'],B:['spd','pow'],big:.12,good:.40,inj:.04,form:.02,close:[11,30],go:[12,1],end:[1,5],d:'12월 4주 미국 퍼포먼스 센터에서 근력·회전 속도·체력을 끌어올립니다. 구속·장타가 느는 경우가 많고, 폼을 건드리지 않아 흐트러질 일이 적습니다.'},
  kac:{l:'국내 피칭·타격 아카데미',c:12,fix:20,lim:6,P:['ctl','stf'],B:['con','eye'],big:.07,good:.38,inj:.02,form:.05,close:[12,10],go:[12,15],end:[1,20],d:'12월 중순부터 5주 국내 사설 아카데미에서 영상·트래킹 장비로 투구·스윙을 다듬습니다. 비용이 적고 가까워 부담이 없지만 크게 느는 경우는 드뭅니다.'}};
const OVSK=Object.keys(OVS);
function ovsOpen(k){ const d=dobj(G.day); if(d.m<9)return false; if(!k)return Object.keys(OVS).some(x=>ovsOpen(x)); const c=OVS[k].close; return d.m<c[0]||(d.m===c[0]&&d.d<=c[1]); }
/* 신청 기간·알림·달력은 같은 날짜를 쓴다. 과거/미래 연도 조회도 세계와 난수를 바꾸지 않는다. */
function fallApplicationDates(y){ const close=dnum(y,10,10); return {open:dnum(y,9,1),warn:close-3,close}; }
function fallOpen(){ const D=fallApplicationDates(dobj(G.day).y); return G.day>=D.open&&G.day<=D.close; }
function ovsElig(p,k){ return !!p&&!p.foreign&&!p.prospect&&!(p.joinY>G.year)&&!p.hold&&p.age<=30&&!(p.injOut>0)&&!ovsBulkSkip(p)&&!(k&&ovsEnlBlock(p,k)); }
/* 연수 기간 안에 입대가 잡힌 선수(커뮤니티 11-13 리아네트: 신청해 놓고 출발 날 취소됐다): 신청 단계에서 막고 화면에 이유를 보인다 */
function ovsEnlBlock(p,k){ const m=p&&p.mil; return !!(m&&m.from!=null&&!m.done&&!m.exempt&&(m.until||0)>G.day&&OVS[k]&&m.from<=ovsEndD(k)); }
/* 신청한 뒤에 입대가 잡히면(상무 합격·현역 입영) 그때 바로 예약을 취소하고 참가비를 돌려받는다 */
function ovsUnused(k,x={}){ const o=OVS[k],d=dobj(G.day),y=G.year-(d.m<o.go[0]?1:0),a=x.goD??dnum(y,o.go[0],o.go[1]),b=dnum(dobj(a).y+(o.end[0]<o.go[0]?1:0),o.end[0],o.end[1]); return clamp((b-G.day)/Math.max(1,b-a),0,1); }
function ovsEnlCheck(p){ if(!p)return; const serving=milServing(p);
  if(serving&&G.ovsAi)for(const k of OVSK){ const A=G.ovsAi[k]; if(!A)continue; for(const tid in A)if(A[tid].includes(p.id)){ A[tid]=A[tid].filter(id=>id!==p.id); const t=team(+tid),gone=ovsGone(k),f=gone?ovsUnused(k):1; if(t)t.cash+=Math.round((OVS[k].c+(!A[tid].length&&gone?OVS[k].fix:0))*f*100)/100; } }
  if(p.team!==G.user)return; const b=(G.ovs||[]).find(x=>x.pid===p.id); if(!b||!ovsEnlBlock(p,b.prog)||b.go&&!serving)return; const o=OVS[b.prog];
  if(!b.go)p.mil.ovsBack={...b,tid:p.team,year:G.year}; /* 예약만 저장: 실제 귀국한 연수는 입대 예약 취소로 재출국시키지 않는다. */
  const unused=b.go?ovsUnused(b.prog,b):1; ovsRefund({...b,c:Math.round((b.c??o.c)*unused*100)/100}); G.ovs=(G.ovs||[]).filter(x=>x!==b);
  if(b.go&&!G.ovs.some(x=>x.prog===b.prog&&x.go))ovsRefund({prog:b.prog,c:Math.round(o.fix*unused*100)/100,fy:b.goFy??b.fy,inh:b.inh}); /* 진행한 날 비용은 남기고 입대일 이후 미진행분만 환급. 다른 참가자가 남으면 동행비는 유지한다. */
  try{ mail('육성팀',`${p.name} ${o.l} ${b.go?'귀국':'신청 취소'}: 입대 일정`,`${p.name}의 입대(${dmd(p.mil.from)})가 ${o.l} 기간과 겹쳐 ${b.go?'귀국했습니다. 이미 진행한 기간의 비용은 유지하고 미진행 기간의 참가비를 환급했습니다. 남은 참가자가 없으면 동행비도 같은 비율로 정산합니다':'신청을 취소하고 1인 참가비를 돌려받았습니다. 출국 전에 입대 예약을 취소하면 기존 연수 신청을 복원합니다'}.`,{kind:'육성',ref:p.id}); }catch(e){} }
/* 입대 때문에 자동 취소된 기존 신청만 출국일까지 복원한다. 출국 당일은 바로 합류하며 지난 학습일을 소급하지 않는다. */
function ovsEnlBack(p,m){ const b=m&&m.ovsBack; if(!b)return; delete m.ovsBack; const o=OVS[b.prog]; if(!p||!o||p.team!==b.tid||p.team!==G.user||b.year!==G.year||G.day>dnum(b.year,o.go[0],o.go[1])||!ovsElig(p,b.prog)||(G.ovs||[]).some(x=>x.pid===p.id))return;
  if((G.ovs||[]).filter(x=>x.prog===b.prog).length>=ovsLim(o)){ mail('육성팀',`${p.name} 기존 연수 복원 불가`,`${o.l} 인원이 이미 가득 차 기존 신청을 복원하지 못했습니다. 참가비 환급은 유지됩니다.`,{kind:'육성',ref:p.id}); return; }
  const x={...b}; delete x.tid; delete x.year; G.ovs=G.ovs||[]; const gone=G.day===dnum(b.year,o.go[0],o.go[1]),feeDone=G.ovs.some(q=>q.prog===b.prog&&(q.go||q.paid)); G.ovs.push(x); const c=x.c??o.c; G.spend=G.spend||{}; if(x.inh){const t=team(G.user);if(t)t.cash-=c;try{ b3OpsBack(G.user,-c); }catch(e){}}else if(x.fy==null||x.fy===fyNow())ledgerMe('dev',c);else G.spend.devRef=(G.spend.devRef||0)-c;
  if(gone){ if(!feeDone&&!x.paid)ledgerMe('dev',o.fix); x.go=true; x.goD=G.day; x.goFy=fyNow(); x.paid=1; p.mor=clamp((p.mor??60)+2,0,100); }
  addLog(`${p.name} 입대 예약 취소로 기존 ${o.l} 신청을 복원했습니다.`); }
/* 예전 2군 연수 배정은 훈련 방향 요청으로 바꾼다 */
function setDev(id,prog){ if(!prog)return ''; const D=DEVP[prog]; if(!D)return ''; trnSet(id,D.to); return ''; }
/* 연수 참가비 돌려받기: 예약 때 낸 회계연도가 아직 결산 전이면 예정 지출에서 빼고, 이미 결산한 비용이면 환급 수입으로 넣는다 */
function ovsRefund(x){ const o=OVS[x.prog]; if(!o)return 0; const c=x.c??o.c; G.spend=G.spend||{}; if(x.inh){ const t=team(G.user); if(t)t.cash+=c; if(!x.go||x.goFy===fyNow())try{ b3OpsBack(G.user,c); }catch(e){} return c; } /* review 12-05 #62: the 운영비 charge comes back with the cash (like the fall-league refund), once per refund */ /* 이어받은 예약은 전 단장 때 구단 현금에서 냈다: 현금으로 돌려받는다(검수 11-06) */ if(x.fy==null||x.fy===fyNow())G.spend.dev=Math.max(0,(G.spend.dev||0)-c); else ledgerMe('devRef',c); return c; }
/* 해외 연수로 나가 있는가: 출국~귀국 기간에 우리 연수 명단(출국 처리됨) 또는 그 구단 AI 연수 명단에 있으면(검수 11-08: 호주 파견 중 국내 훈련) */
function ovsAbroad(p){ if(!p)return false; if((G.ovs||[]).some(x=>x.pid===p.id&&x.go))return true; const A=G.ovsAi; if(!A||p.team==null)return false; const o=dobj(G.day), md=o.m*100+o.d;
  for(const k of OVSK){ const L=A[k]&&A[k][p.team]; if(!L||!L.includes(p.id))continue; const g=OVS[k].go[0]*100+OVS[k].go[1], e=OVS[k].end[0]*100+OVS[k].end[1]; if(g<=e?(md>=g&&md<e):(md>=g||md<e))return true; } return false; }
const ovsEndD=k=>{ const o=OVS[k]; return dnum(G.year+(o.end[0]<o.go[0]?1:0),o.end[0],o.end[1]); };
/* Reservation eligibility is shared by direct GM and AI signups. The caller
   supplies this club's paid program roster; switching excludes the same player. */
function ovsEntryWhy(p,k,tid,ids){ const o=OVS[k]; if(!o||!p)return '없는 프로그램입니다.';
  if(!ovsOpen(k))return `${o.l} 신청 기간이 아닙니다(9월 1일~${o.close[0]}월 ${o.close[1]}일).`;
  if(p.team!==tid)return '우리 구단 선수만 보낼 수 있습니다.';
  if(ovsEnlBlock(p,k))return `${p.name}은(는) 연수 기간 중 입대(${dmd(p.mil.from)})가 잡혀 있어 보낼 수 없습니다.`;
  if(!ovsElig(p,k)||isAway(p)||milServing(p))return '보낼 수 없는 선수입니다(30세 이하 국내 선수, 부상·입대 예정·차출·합류 전·연봉 미계약 제외).';
  if(new Set((ids||[]).filter(id=>id!==p.id)).size>=ovsLim(o,tid))return `${o.l}은(는) ${ovsLim(o,tid)}명까지입니다(아카데미 제휴 단계로 늘릴 수 있습니다).`;
  return ''; }
/* review 12-05 #61: a booking needs the 운영비 for the fee plus the accompaniment fees still to be paid at departure (this program if it is new, and every booked program
   whose fee is not paid yet). Switching credits the old booking it refunds. Direct, bulk and delegated requests all come through setOvs. Budgets off (old pool): no check, as before. No RNG */
function ovsFundsWhy(id,prog,prev){ const o=OVS[prog]; if(!o||G.unemp||!b3Of(G.user))return ''; const L=(G.ovs||[]).filter(x=>x.pid!==id), fx=new Set(L.filter(x=>!x.go&&!x.paid).map(x=>x.prog)); if(!L.some(x=>x.prog===prog&&(x.go||x.paid)))fx.add(prog);
  const need=o.c+sum([...fx].map(k=>OVS[k]?OVS[k].fix:0)), pend=sum([...new Set(L.filter(x=>!x.go&&!x.paid).map(x=>x.prog))].map(k=>OVS[k]?OVS[k].fix:0));
  const fee=prev&&!prev.go&&OVS[prev.prog]?(prev.c??OVS[prev.prog].c):0;
  const older=prev&&!prev.inh&&prev.fy!=null&&prev.fy!==fyNow();
  const back=prev?.inh||older?fee:Math.min(fee,Math.max(0,G.spend?.dev||0));
  const have=opsFunds(G.user,back,older?0:back);
  return have<need?'운영비가 부족합니다(쓸 수 있는 운영비 '+money(Math.max(0,have-pend))+' / 필요 '+money(need-pend)+': 1인 참가비 '+money(o.c)+(fx.has(prog)&&!L.some(x=>x.prog===prog&&!x.go&&!x.paid)?', 출발 때 동행비 '+money(o.fix):'')+'). 재정 화면에서 영입 예산 일부를 운영비로 돌릴 수 있습니다.':''; }
/* cafe 12-19 (1167): side 'P'/'B' = which side a two-way player trains abroad (stored on the booking; none = registered side). Changing only the side keeps the booking */
function setOvs(id,prog,side){ const prev=(G.ovs||[]).find(x=>x.pid===id); if(prev&&prev.go)return '이미 떠났습니다.'; const sdOf=p=>ovsSideOk(p)&&(side==='P'||side==='B')?{side}:{};
  const refund=()=>{ if(prev&&OVS[prev.prog]){ const c=ovsRefund(prev); if(!prog&&c)addLog(`${(G.players[id]||{}).name||'선수'} ${OVS[prev.prog].l} 예약을 취소했습니다. 참가비 ${money(c)}${prev.fy!=null&&prev.fy!==fyNow()?'은 지난 결산에 이미 지출로 잡혀 이번 회계연도 환급 수입으로 돌려받습니다':'은 예정 지출에서 뺐습니다'}.`); } G.ovs=(G.ovs||[]).filter(x=>x.pid!==id); }; /* 떠나기 전에 바꾸거나 취소하면 돌려받는다 */
  if(!prog){ refund(); return ''; } if(prev&&prev.prog===prog){ const sd=sdOf(G.players[id]); if(sd.side)prev.side=sd.side; return ''; }
  /* 새 신청이 되는지 먼저 확인: 안 되면 기존 예약과 비용은 그대로 둔다 */
  const keep=prev?' 기존 예약은 그대로 둡니다.':'';
  const o=OVS[prog], p=G.players[id], why=ovsEntryWhy(p,prog,G.user,(G.ovs||[]).filter(x=>x.prog===prog).map(x=>x.pid))||ovsFundsWhy(id,prog,prev); if(why)return why+keep;
  refund();
  G.ovs.push({pid:id,tid:G.user,prog,c:o.c,fy:fyNow(),...sdOf(p)}); /* 참가 보상은 실제 출국 때: 신청·취소만으로는 기분이 오르지 않는다 */ ledgerMe('dev',o.c); addLog(`${p.name}을(를) ${o.l}에 보냅니다(1인 ${money(o.c)}, 동행 코치·직원 비용 ${money(o.fix)}은 출발 때 한 번).`); return ''; }
/* 일괄 보내기(커뮤니티 11-17 랄프111112): 한 프로그램에 여러 명을 한 번에 신청한다. 비용·정원·자격은 한 명씩 보낼 때(setOvs)와 같다.
   입대가 잡혔거나(날짜와 관계없이) 상무에 지원 중인 선수는 목록에서 뺀다. 기본 선택은 25세 이하 중 더 클 여지가 큰 순으로 남은 자리만큼 */
function ovsBulkSkip(p){ const m=p&&p.mil; if(m&&m.from!=null&&!m.done&&!m.exempt&&(m.until||0)>G.day)return `입대 예정 ${dmd(m.from)}`; if(m&&m.app)return '상무 지원 중'; return ''; }
function ovsBulkView(k){ const o=OVS[k]; if(!o||G.unemp||!ovsOpen(k))return {k,ok:false,rows:[],skip:[],left:0,c:o?o.c:0,fix:0};
  const used=new Set((G.ovs||[]).map(x=>x.pid)), mine=(G.ovs||[]).filter(x=>x.prog===k), left=Math.max(0,ovsLim(o)-mine.length), rows=[], skip=[];
  for(const p of domestic(G.user).filter(p=>!used.has(p.id)&&!p.foreign&&!p.prospect&&!(p.joinY>G.year))){ const why=p.age>30?'':ovsBulkSkip(p)||(ovsEnlBlock(p,k)?`입대 예정 ${dmd(p.mil.from)}`:'')||(p.injOut>0?`부상 ${p.injOut}일`:''); if(why){ skip.push({id:p.id,name:p.name,why}); continue; } if(ovsElig(p,k))rows.push({id:p.id,name:p.name,age:p.age,pos:posLabel(p),gap:potGapEst(p),core:cpIds(G.user).includes(p.id)}); }
  rows.sort((a,b)=>(+b.core)-(+a.core)||b.gap-a.gap||a.age-b.age||a.id-b.id); const def=new Set(rows.filter(r=>r.core||r.age<=25).slice(0,left).map(r=>r.id)); for(const r of rows)r.on=def.has(r.id);
  return {k,ok:true,l:o.l,c:o.c,fix:mine.length?0:o.fix,left,rows,skip}; }
function ovsBulk(k,ids){ const V=ovsBulkView(k); if(!V.ok)return {n:0,cost:0,fail:[],msg:`${OVS[k]?OVS[k].l:'연수'} 신청 기간이 아닙니다.`}; const okId=new Set(V.rows.map(r=>r.id)), L=[...new Set((ids||[]).map(Number))].filter(id=>okId.has(id));
  if(!L.length)return {n:0,cost:0,fail:[],msg:'보낼 선수를 골라 주세요.'}; if(L.length>V.left)return {n:0,cost:0,fail:[],msg:`남은 자리는 ${V.left}명입니다.`};
  const s0=G.spend.dev||0, done=[], fail=[]; for(const id of L){ const r=setOvs(id,k); if(r)fail.push((G.players[id]||{}).name+': '+r); else done.push(G.players[id].name); }
  const cost=Math.round(((G.spend.dev||0)-s0)*10)/10; return {n:done.length,cost,fail,names:done,msg:done.length?`${OVS[k].l}에 ${done.length}명을 신청했습니다(참가비 ${money(cost)}${V.fix?`, 동행비 ${money(V.fix)}은 출발 때 한 번`:''}).${fail.length?' 신청하지 못한 선수: '+fail.join(' · '):''}`:fail.join(' · ')}; }
function setFall(k){ if(G.unemp)return '구단을 맡고 있을 때 교육리그를 신청할 수 있습니다.'; if(!fallOpen())return '가을 교육리그 참가 신청 기간이 아닙니다(9월 1일~10월 10일).';
  const prev=fallDecision(G.user); if(prev&&prev.k===(k||null))return ''; const why=fallEntryWhy(G.user,k||null,true); if(why)return why;
  /* 신청을 바꿀 때는 환급 가능한 기존 참가비까지 먼저 검사합니다. 거절하면 기존 계약과 장부를 건드리지 않습니다. */
  if(prev&&FALL[prev.k]){ if(prev.paid){ const t=team(G.user); if(t)t.cash+=FALL[prev.k].c; try{ b3OpsBack(G.user,FALL[prev.k].c); }catch(e){} } else {G.spend=G.spend||{};G.spend.dev=Math.max(0,(G.spend.dev||0)-FALL[prev.k].c);} }
  G.fall={y:G.year,tid:G.user,k:k||null}; if(!k)return ''; ledgerMe('dev',FALL[k].c); addLog(`가을 교육리그: ${FALL[k].l} 참가(${money(FALL[k].c)}).`); return ''; }
function devWeek(){ if((G.devProg||[]).length){ for(const x of G.devProg){ const p=G.players[x.pid]; if(p&&p.team===G.user&&DEVP[x.prog])try{ trnSet(p.id,DEVP[x.prog].to); }catch(e){} } G.devProg=[]; } }
/* 일반 훈련(모든 구단): 해마다 한 선수당 능력치 합 +4까지 */
/* 능력치는 0.1 단위로 반올림되므로 아주 작은 주간 성장은 확률로 0.1씩 붙인다(기댓값은 같다) */
function addR(p,k,a){ if(a>0&&p&&p.tw&&p.tw.m==='two')a*=TW_SPLIT; /* 이도류: 훈련·캠프 성장도 나눠 먹는다(난수 호출 수는 그대로) */ const t=a*10, f=Math.floor(t); const n=f+(R()<t-f?1:0); const v=clamp(Math.round(p.r[k]*10+n)/10,20,80); const d=v-p.r[k]; p.r[k]=v; return d; }
const TB_YCAP=2, TB_K=.0035; /* 시즌 중 훈련은 몸을 유지하는 정도. 크게 바뀌는 건 스프링·마무리캠프(79_camps.js) */
function tbFactors(p,regSet){ const room=Math.max(0,p.pot-ovr(p)); initPers(p); const m=p.team!=null?mgrFx(p.team):null;
  return {play:regSet&&regSet.has(p.id)?.5:1, room:room>0?clamp(room/8,.2,1):.1, will:persGrowF(p), fac:p.team!=null?facEff(p).g:1, coach:G.coach?coachDevMult(p):1, mgr:m?1+((m.youth||50)-50)/150:1, age:p.age<=23?1:p.age<=25?.8:.5}; }
function trnBase(){ if(_rosM)return trnBase0(); rosterMemoOn(); try{ return trnBase0(); } finally { rosterMemoOff(); } } /* 기본 훈련은 능력치만 바꾸고 소속·부상·나이·성격은 바꾸지 않는다: 구단 명단·리더 계산을 한 번만(성능 11-18) */
function trnBase0(){ const per=period(); if(per!=='pre'&&per!=='season')return; const regs={};
  for(const p of Object.values(G.players)){ if(p.team==null||p.foreign||p.prospect||p.joinY>G.year||p.hold||isAway(p)||p.age>28||p.injOut>0||ovsAbroad(p)|| /* 해외 연수 중에는 국내 기본 훈련도 없다(검수 11-09o) */ /* 대표팀 차출 중에는 구단 기본 훈련도 없다 */ /* 내년 합류·연봉 미계약 선수는 훈련하지 않는다(검수 11-05) */(p.mil&&p.mil.from<=G.day&&p.mil.until>G.day))continue;
    if(!regs[p.team]){ const d=depth(p.team); regs[p.team]=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(x=>x.id)); }
    if(!p.tg||p.tg.y!==G.year)p.tg={y:G.year,s:0}; if(p.tg.s>=TB_YCAP)continue;
    const f=tbFactors(p,regs[p.team]); const amt=TB_K*f.play*f.room*f.will*f.fac*f.coach*f.mgr*f.age*rnd(.6,1.4)*eliteGrowF(ovr(p),p); const ks=TRN_TOOLS[trnG(p)]; const cap=Math.max(p.pot,ovr(p))+2;
    growYearBase(p); const gr0={...p.r}; const o0=ovr(p); for(const k of ks){ if(p.r[k]>=cap)continue; p.tg.s+=addR(p,k,amt*(ks.length===3?1.6:1)); } if(ovr(p)>Math.max(p.pot,o0)+.05)setOvr(p,Math.max(p.pot,o0)); growYearCap(p,gr0); /* 한 해 육성 상한(04_growth YEAR_GROW_CAP) */ } } /* 잠재력은 넘을 수 없다 */
/* 연수 결과: 크게 늘거나, 조금 늘거나, 그대로거나, 다치거나 폼이 흐트러진다 */
const jB=w=>{ const c=w.charCodeAt(w.length-1)-0xAC00; return c>=0&&c<11172&&c%28>0; }; const jIGa=w=>w+(jB(w)?'이':'가'), jEulReul=w=>w+(jB(w)?'을':'를');
const OVS_TOOLN={stf:'구위',ctl:'제구',sta:'체력',con:'컨택',pow:'장타',eye:'선구',def:'수비',spd:'주루'};
function ovsCoachDv(k,tid=G.user){const C=G.coach&&coachesWork(tid);return effC(C&&(k==='abl'?(C.fm||C.fp):C.pc),tid,'dv');}
function ovsForecast(p,o,coachDv){const room=Math.max(0,p.pot-ovr(p)),ag=p.age<=22?1.3:p.age<=25?1:p.age<=27?.75:.5;const ac=p.team!=null?acadLv(p.team):0; /* 아카데미 제휴 단계: 크게 늘 가능성 +8%씩, 부상·폼 흔들림 -12%씩 */const inj=clamp(o.inj*clamp((p.inj||.15)/.15,.6,2)*(1-.12*ac),0,1),form=Math.min(o.form*(1-.12*ac),1-inj),big=Math.min(o.big*(1+.08*ac)*ag*trnLearn(p)*clamp(room/6,.3,1.3)*(1+((coachDv||50)-50)/150),1-inj-form),good=Math.min(o.good,Math.max(0,1-inj-form-big));return {inj,form,big,good,flat:Math.max(0,1-inj-form-big-good)};}
/* 해외 연수 전망을 말로(확률은 보이지 않는다) */
function ovsOutlookWord(F){return !F?'':F.big>=.15?'큰 성장 기대':F.big>=.07?'성장 기대':F.big+F.good>=.4?'조금 성장 기대':'변화가 적을 듯';}
function ovsRiskWord(F){const r=F?F.inj+F.form:0;return r>=.16?'높음':r>=.09?'보통':'낮음';}
/* 연수 상승폭은 화면 점수(100점 척도)로 정한다: 크게 늘어도 +2~+5, 드물게 +7(플레이 테스트 3차: 한 번에 +13). 내부 척도는 구간마다 기울기가 달라 화면 기준으로 되돌려 계산한다 */
function ovsUp(x,g){ const t=Math.min(100,dvRawL(x)+g); let lo=x,hi=80; if(dvRawL(hi)<=t)return hi; for(let i=0;i<30;i++){ const m=(lo+hi)/2; if(dvRawL(m)<t)lo=m; else hi=m; } return clamp(Math.floor(lo*10)/10,20,80); }
/* cafe 12-19 (1167): side = 'P'/'B' for a two-way player (ovsSideOf); p is then the chosen side (twSideView) for ratings, potential and the year cap.
   Same R() draws for either side; injuries and the history stay on the real player P */
function ovsRoll(P,o,coachDv,side){const sd=ovsSideOf(P,side),tw=ovsSideOk(P),p=ovsSideP(P,sd);growYearBase(p);const gr0={...p.r};const room=Math.max(0,p.pot-ovr(p)),before=Object.fromEntries(o[p.isP?'P':'B'].map(k=>[k,p.r[k]]));const {big,inj,form,good}=ovsForecast(p,o,coachDv);
  const ks=o[p.isP?'P':'B']; const k=ks[Math.floor(R()*ks.length)]; const sc=Math.min(1,room/6+.4); const v0=p.isP?veloOf(p):null; const x=R(); let r;
  if(x<inj){ const raw=ri(14,60),h=p.team!=null&&!milServing(p)?medOf(p.team).hosp:'none',days=Math.max(1,Math.round(raw*hospF(h,{injK:null})));injStart(P,{days,hosp:h,extra:{ovs:1}});r={t:'inj',k,txt:`훈련 강도를 이기지 못하고 다쳤습니다. 약 ${days}일 재활이 필요합니다.${p.injOut>days?' 기존 부상 재활은 예정대로 이어갑니다.':''}`}; }
  else if(x<inj+form){ p.r[k]=clamp(p.r[k]-rnd(1,3),20,80); r={t:'form',k,txt:`${jEulReul(OVS_TOOLN[k])} 손보다 폼이 흐트러졌습니다. 다시 잡는 데 시간이 걸립니다.`}; }
  else if(x<inj+form+big){ p.r[k]=ovsUp(p.r[k],R()<.1?rnd(5.5,7):Math.max(2,rnd(2,5)*sc)); if(!p.ovsPot){ p.pot=potRaise(p,Math.min(80,p.pot+rnd(.5,2))); p.ovsPot=G.year; } /* 연수로 잠재력이 오르는 건 선수마다 한 번(공략 방지: 해마다 보내 잠재력을 쌓던 것) */ const v1=p.isP?veloOf(p):null; r={t:'big',k,txt:k==='stf'&&v1>v0?`직구 평균 ${v0}km/h에서 ${v1}km/h로 올라 돌아왔습니다.`:`${jIGa(OVS_TOOLN[k])} 확실히 달라져 돌아왔습니다.`}; }
  else if(x<inj+form+big+good){ for(const kk of ks)p.r[kk]=ovsUp(p.r[kk],Math.max(1,rnd(1,3)*sc)*1.4/ks.length); r={t:'good',k,txt:`${ks.map(z=>OVS_TOOLN[z]).join('·')}에서 성장이 확인됐습니다.`}; }
  else r={t:'flat',k,txt:'큰 변화는 없었습니다.'};
  roundR(p);growYearCap(p,gr0); /* 한 해 육성 상한(04_growth YEAR_GROW_CAP) */ const after=Object.fromEntries(Object.keys(before).map(k=>[k,p.r[k]]));const changes=Object.keys(before).map(k=>OVS_TOOLN[k]+' '+dv(before[k])+'→'+dv(after[k])).join(' · ');r.txt+=' '+changes+'.';if(tw){ r.s=sd; r.sw=ovsSideWord(sd); }(P.ovsH=P.ovsH||[]).push({y:G.year,k:o.l,t:r.t,before,after,text:r.txt,...(tw?{s:sd}:{})});if(P.ovsH.length>20)P.ovsH.shift();return r; }
function ovsSideWord(s){ return s==='P'?'투수':'타자'; }
/* 가을 교육리그 참가 선수: 25세 이하 국내 선수 가운데 능력이 낮은 순 22명(미계약·입단 전·부상·복무 제외). 결과 계산·신청 안내·자동 신청이 같은 명단을 쓴다 */
function fallPool(tid){ return domestic(tid).filter(p=>p.age<=25&&!p.hold&&!(p.joinY>G.year)&&!(p.injOut>0) /* 미계약·입단 전 선수 제외(검수 11-07) */&&!(p.mil&&p.mil.from<=G.day&&p.mil.until>G.day)).sort((a,b)=>ovr(a)-ovr(b)).slice(0,22); }
/* 안내용: 참가 명단 가운데 효과가 큰 순(더 클 여지가 큰 순, 우리 구단은 스카우트 추정) */
function fallBest(tid,n){ const gap=p=>tid===G.user&&typeof potGapEst==='function'?potGapEst(p):(p.pot||0)-ovr(p); return fallPool(tid).map(p=>({p,g:gap(p)})).sort((a,b)=>b.g-a.g||a.p.age-b.p.age||a.p.id-b.p.id).slice(0,n||8).map(x=>x.p); }
/* 신청할 교육리그(우리 구단 자동 신청·AI 구단이 같은 함수, 국사왕 11-18): 원하는 쪽(want)을 쓸 수 있는 돈으로 맞춘다. 미야자키가 모자라면 울산, 울산도 모자라거나 참가할 25세 이하 선수가 없으면 불참.
   쓸 수 있는 돈: 우리 구단은 다른 지출과 같은 spendable, AI 구단은 구단 현금 */
function fallDecision(tid=G.user){ const f=tid===ME()?G.fall:G.fallT&&G.fallT[tid]; return f&&f.y===G.year&&(f.tid==null||f.tid===tid)?f:null; }
/* 취소 뒤 실제로 돌려받는 자금만 미리 계산합니다. 미결 참가비는 독립구단 현금에서 빠지지 않았으므로 현금 환급으로 더하지 않습니다. */
function fallRefundFunds(tid,f){
  if(b3Of(tid)){
    const fee=FALL[f?.k]?.c||0;
    const back=f?.paid||!b3MeRun(tid)?fee:Math.min(fee,Math.max(0,G.spend?.dev||0));
    return opsFunds(tid,back);
  }
  const t=team(tid),base=tid===ME()?spendable(tid):(t.cash||0);
  if(!f||!FALL[f.k])return base;
  const fee=FALL[f.k].c,cashBack=f.paid?fee:0; if(tid!==ME()||t.indie)return base+cashBack;
  const expenseBack=f.paid?0:Math.min(fee,Math.max(0,(G.spend&&G.spend.dev)||0));
  /* spendable() = cash + goal support - projected net deficit (cafe 11-27): a refund adds the returned cash and the cancelled expense one for one, whichever pool it sits in */
  return base+cashBack+expenseBack; }
/* 직접·위임·AI의 참가 자격과 자금 기준은 같습니다. 변경 신청도 실제 취소 뒤의 가용액으로 검사합니다. */
function fallEntryWhy(tid,k,credit=false){ if(!k)return ''; if(!FALL[k])return '없는 교육리그입니다.'; if(!fallPool(tid).length)return '참가할 25세 이하 국내 선수가 없습니다.';
  const t=team(tid); if(!t)return '없는 구단입니다.'; const cash=fallRefundFunds(tid,credit?fallDecision(tid):null);
  return cash<FALL[k].c?`쓸 수 있는 돈이 부족합니다(${money(cash)} / 참가비 ${money(FALL[k].c)}).`:''; }
function fallFit(tid,want){ if(!want||!FALL[want])return null; if(!fallEntryWhy(tid,want))return want; return want==='jp'&&!fallEntryWhy(tid,'ul')?'ul':null; }
/* 가을 교육리그 자동 신청(업무 권한 'fall'): 신청 기간에 그 구단이 아직 정하지 않았을 때만. */
function fallAutoApply(){ if(G.unemp||!fallOpen()||fallDecision())return ''; const k=fallFit(G.user,'jp'); if(!k)return ''; if(setFall(k))return ''; return `${FALL[k].l} 참가 신청 ${money(FALL[k].c)}`; }
function fallAutoStatus(){ if(G.unemp)return '일시 중지: 구단을 맡고 있을 때 신청합니다'; const f=fallDecision(); if(f)return f.k&&FALL[f.k]?`처리 완료: 올해 ${FALL[f.k].l} 참가 신청`:'처리 완료: 올해 불참 · 자체 마무리 훈련';
  if(!fallOpen())return dobj(G.day).m<9?'처리 예정: 9월 1일에 신청이 열립니다':'신청 마감: 10월 10일까지 정하지 않아 올해 불참합니다';
  const k=fallFit(G.user,'jp'); return k?`처리 예정: ${FALL[k].l} 신청 · 다음 월요일에 다시 확인합니다`:`대기: ${fallEntryWhy(G.user,'ul')}`; }
function fallRollLegacy(tid,k,chosen){ const F=FALL[k]; const L=[]; const ps=chosen||fallPool(tid);
  for(const p of ps){ growYearBase(p); const gr0={...p.r}; const ks=TRN_TOOLS[trnG(p)]; const g=rnd(0,.7)*F.g*Math.min(1,Math.max(0,p.pot-ovr(p))/6+.3); for(const kk of ks)p.r[kk]=clamp(p.r[kk]+g*rnd(.5,1.2),20,80);
    if(R()<.04*F.g){ const kk=ks[Math.floor(R()*ks.length)]; p.r[kk]=clamp(p.r[kk]+rnd(2,4),20,80); L.push(`${p.name}(${OVS_TOOLN[kk]})`); } roundR(p); growYearCap(p,gr0); /* 한 해 육성 상한 */ }
  return {n:ps.length,hot:L}; }
/* 교육리그 참가자는 개막 때 확정한다. 기존 종료일 명단의 난수는 그대로 소비하되 실제 참가일만 반영한다. */
function fallRoll(tid,k){campAttendanceMigrate();const P=G.campA?.y===G.year&&G.campA.league;if(!P)return fallRollLegacy(tid,k);if(P.results?.[tid])return JSON.parse(JSON.stringify(P.results[tid]));const old=fallPool(tid),seen=new Set(old.map(p=>p.id)),extra=Object.keys(P.t[tid]||{}).map(id=>G.players[id]).filter(p=>p&&p.team===tid&&!seen.has(p.id)),hot=[];let n=0,unknown=0;for(const p of [...old,...extra]){const f=campAttendanceFraction(p,tid,'league');if(f===1&&seen.has(p.id)){const x=fallRollLegacy(tid,k,[p]);n++;if(P.t[tid]?.[p.id]?.compatFull)unknown++;hot.push(...x.hot);continue;}const q=JSON.parse(JSON.stringify(p)),run=()=>fallRollLegacy(tid,k,[q]),result=seen.has(p.id)?run():withRng(rngHash('campLeagueGrow',G.year,tid,p.id),run);if(f<=0)continue;n++;if(P.t[tid]?.[p.id]?.compatFull)unknown++;for(const key in p.r)p.r[key]=clamp(Math.round((p.r[key]+(q.r[key]-p.r[key])*f)*10)/10,20,80);if(u01('campLeagueHot'+G.year,p.id)<f)hot.push(...result.hot);}P.results=P.results||{};const result={n,hot,...(unknown?{unknown}:{})};P.results[tid]=result;return result;}
/* 다른 구단: 구단마다 육성 투자 성향이 있고, 그해 형편(현금·리빌딩)에 따라 정한다. 안 보내는 구단도 있다 */
function ovsAiPlan(){ const prior=!WORLD_BUILD&&G.ovsAi?.y===G.year?G.ovsAi:null,out={fall:{...(prior?.fall||{})}}; for(const k of OVSK)out[k]=prior?Object.fromEntries(Object.entries(prior[k]||{}).map(([tid,ids])=>[tid,[...ids]])):{}; if(!WORLD_BUILD)out.y=G.year;
  for(const t of G.teams){ if(t.id===ME())continue; const lean=hn('ovsL',t.id)*.6+(t.mode==='rebuild'?.25:0)+(t.cash>3000?.15:t.cash<0?-.35:0)+N(0,.15);
    const pre=fallDecision(t.id); const fk=pre?pre.k:fallFit(t.id,lean>.15?(hn('ovsF',t.id)>0?'jp':'ul'):lean>-.25?'ul':null); /* 돈·참가 선수 기준은 우리 구단 자동 신청과 같은 함수 */ if(fk&&(WORLD_BUILD||pre)){ out.fall[t.id]=fk; if(!pre)ledger(t.id,'dev',FALL[fk].c); } /* 전 단장이 신청·결제한 교육리그는 그대로 */
    const H=G.ovsHold&&G.ovsHold.y===G.year?G.ovsHold:null; const used=new Set(OVSK.flatMap(k=>[...(H&&H[k]&&H[k][t.id]||[]),...(!WORLD_BUILD&&out[k][t.id]||[])])); /* 전 단장이 이미 예약·결제한 선수는 새 AI 계획에서 다른 연수에 중복 배정하지 않는다. */ const young=domestic(t.id).filter(p=>p.age<=25&&ovsElig(p)).sort((a,b)=>(b.pot-ovr(b))-(a.pot-ovr(a)));
    const ac=acadLv(t.id); const pickN=(k,n)=>{ if(n<=0)return; const o=OVS[k]; if(ac)n+=ri(0,ac); n=Math.min(n,Math.max(0,ovsLim(o,t.id)-new Set(((H&&H[k]&&H[k][t.id])||[]).filter(id=>G.players[id]&&G.players[id].team===t.id)).size)); /* 이미 결제한 예약도 같은 정원 안에 포함합니다. */ const L=young.filter(p=>!used.has(p.id)&&(k!=='us'||p.isP||R()<.3)).slice(0,n).map(p=>p.id); if(L.length){ if(WORLD_BUILD){ L.forEach(i=>used.add(i)); out[k][t.id]=L; ledger(t.id,'dev',o.c*L.length+o.fix); } else if(prior?.planned!==G.year)for(const id of L)if(aiDevEnroll(t,k,id,out))used.add(id); } };
    pickN('abl',lean>-.1?ri(2,6):0); pickN('us',lean>.25?ri(2,5):0); pickN('jpl',lean>.35&&R()<.5?ri(2,3):0); pickN('cnd',lean>.3&&R()<.4?ri(1,3):0); pickN('kac',lean>-.2&&R()<.5?ri(2,4):0); }
  if(!(WORLD_BUILD>0)&&!prior)try{ ovsAiTopUp(out); }catch(e){} else if(prior)for(const k of ['xr','fx','xc'])if(prior[k])out[k]=JSON.parse(JSON.stringify(prior[k])); /* keep earlier top-up picks on their hashed result rolls */ /* merge 11-25: a re-plan of this year's paid book (aiDevPrograms, #421) never tops up again */
  if(!WORLD_BUILD){out.planned=G.year;G.ovsAi=out;} return out; }
/* Smart top-up (owner 11-24: other clubs must use overseas training and fall leagues like a strong GM). Runs after the legacy plan above, so its main-RNG draws are unchanged.
   Same fees, slot limits (ovsLim incl. academy) and eligibility (ovsElig) as our club. Budget = a plan-based share of cash above the club's reserve (aiBuffer).
   Players are ranked by the same forecast our club sees on the program screen (ovsForecast: room to grow, age, learning, coach). Picks added here (out.xr) and fall-league
   entries changed here (out.fx) roll their results on a hashed stream, so the main RNG sequence does not move. No randomness. */
const OVS_AI_SHARE={build:.55,next:.4,win:.35,star:.3,tight:.12};
function ovsAiVal(p,k,tid){ const f=ovsForecast(p,OVS[k],ovsCoachDv(k,tid)); return f.big*4+f.good*1.5-f.inj*3-f.form*1.5; }
function ovsAiTopUp(out){ out.xr={}; out.fx={}; out.xc={}; /* xr: added picks by program · fx: fall entries changed here ({was}) · xc: what the top-up charged each club */ const H=G.ovsHold&&G.ovsHold.y===G.year?G.ovsHold:null;
  for(const t of G.teams){ if(t.id===ME()||t.indie&&(t.cash||0)<0)continue; const pl=planOf(t)||'next', wl=typeof aiWinLv==='function'?aiWinLv(t):0; /* owner 11-26: title-window clubs (86_ai_plan) spend more here and also send regulars up to the age limit */
    const cash=t.cash||0; let bud=Math.round(Math.max((cash-aiBuffer(t))*(wl===2?.5:wl===1?.45:OVS_AI_SHARE[pl]||.35),cash>=800&&pl!=='tight'?Math.min(450,(cash-500)*.25):0)); bud=Math.min(bud,Math.max(0,Math.round(cash-aiBuffer(t)*.6))); if(typeof aiDevReserve==='function')bud=Math.min(bud,Math.max(0,Math.round(cash-aiDevReserve(t)))); /* merge 11-25: never below the development reserve (#421) */ /* never dig below 60% of the reserve (same floor as stadium ROI spending), so AI clubs do not end seasons in debt */ if(bud<=0)continue; /* cheap, high-return programs get a small floor budget even near the reserve, as a careful GM would */
    if(fallOpen()&&!fallDecision(t.id)){ const cur=out.fall[t.id]||null, /* merge 11-25: fall entries only while registration is open (same deadline as our club) */ want=bud>=FALL.jp.c+400&&pl!=='tight'?'jp':'ul';
      if(cur!==want&&(!cur||want==='jp')){ const fk=fallFit(t.id,want); if(fk&&fk!==cur&&(!cur||FALL[fk].g>FALL[cur].g)){ const d=FALL[fk].c-(cur?FALL[cur].c:0); if(d<=bud){ ledger(t.id,'dev',d); bud-=d; out.xc[t.id]=(out.xc[t.id]||0)+d; out.fx[t.id]={was:cur}; out.fall[t.id]=fk; } } } }
    const used=new Set(OVSK.flatMap(k=>[...(out[k][t.id]||[]),...((H&&H[k]&&H[k][t.id])||[])]));
    const held=k=>new Set(((H&&H[k]&&H[k][t.id])||[]).filter(id=>G.players[id]&&G.players[id].team===t.id)).size;
    const left={}; for(const k of OVSK)left[k]=Math.max(0,ovsLim(OVS[k],t.id)-held(k)-(out[k][t.id]||[]).length);
    const C=domestic(t.id).filter(p=>p.age<=(wl?30:27)&&!used.has(p.id)&&ovsElig(p)&&(p.pot||0)-ovr(p)>=(wl&&p.age>=26?1:2));
    const reg=wl?new Set(domestic(t.id).filter(p=>!p.ys).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,12).map(p=>p.id)):null; /* title window: a regular's gain counts this season */
    const opts=[]; for(const p of C)for(const k of OVSK){ if(!left[k]||!ovsElig(p,k))continue; const v=ovsAiVal(p,k,t.id); if(v>=.3)opts.push({p,k,v,e:v/(OVS[k].c+OVS[k].fix/OVS[k].lim)*(reg&&reg.has(p.id)?1.6:1)*(cpIds(t.id).includes(p.id)?1.8:1)}); /* 핵심 유망주 우선(카페 11-28) */ }
    opts.sort((a,b)=>b.e-a.e||a.p.id-b.p.id||OVSK.indexOf(a.k)-OVSK.indexOf(b.k));
    for(const x of opts){ if(used.has(x.p.id)||!left[x.k])continue; const L=out[x.k][t.id]||[]; const c=OVS[x.k].c+(L.length?0:OVS[x.k].fix); if(c>bud)continue;
      ledger(t.id,'dev',c); bud-=c; out.xc[t.id]=(out.xc[t.id]||0)+c; L.push(x.p.id); out[x.k][t.id]=L; used.add(x.p.id); left[x.k]--; (out.xr[x.k]=out.xr[x.k]||[]).push(x.p.id); } } }
const ovsAiX=(A,k,id)=>!!(A&&A.xr&&(A.xr[k]||[]).includes(id));
const md=(d,a)=>d.m===a[0]&&d.d===a[1];
/* 이직: 이미 떠난 연수는 그 구단에서 마무리(옛 구단 AI 목록으로 넘김), 출발 전 예약은 옛 구단이 정리. 새 구단이 보낸 연수는 우리 목록으로 이어받는다 */
/* 그 연수가 이미 출국했는가(10월~2월 주기 기준) */
function ovsGone(k){ const g=OVS[k].go, o=dobj(G.day); const m=o.m<3?o.m+12:o.m, gm=g[0]<3?g[0]+12:g[0]; return m>gm||(m===gm&&o.d>=g[1]); }
function ovsHandOff(old,tid){ trainingDelegationMigrate(); const A=G.ovsAi=G.ovsAi||{y:G.year,fall:{}}; for(const k of OVSK)A[k]=A[k]||{};
  const fx=new Set(), feePaid=new Set((G.ovs||[]).filter(x=>x.paid).map(x=>x.prog)); for(const x of (G.ovs||[]))if(A[x.prog]){ (A[x.prog][old]=A[x.prog][old]||[]).push(x.pid); if(!x.go&&!feePaid.has(x.prog))fx.add(x.prog); } /* 이어받은 예약도 옛 구단에 남긴다(다시 이직해도 사라지지 않게, 검수 11-06). 동행 비용은 아직 안 낸 프로그램만 */ /* 출국 전 예약도 옛 구단이 그대로 보낸다(참가비는 이미 옛 구단이 냄) */
  G.ovsOwe=G.ovsOwe||{}; for(const k of fx)G.ovsOwe[k+':'+old]=1; /* 동행 비용은 출국일에 실제로 누가 떠날 때만 옛 구단이 낸다(검수 11-08: 아무도 안 떠나도 청구) */
  { const H=G.ovsHold=G.ovsHold&&G.ovsHold.y===G.year?G.ovsHold:{y:G.year}; for(const k of OVSK)H[k]=H[k]||{}; for(const x of (G.ovs||[]))if(H[x.prog]&&!x.go)(H[x.prog][old]=H[x.prog][old]||[]).push(x.pid); } /* 10월 11일 AI 계획이 덮어쓰지 않게 예약을 따로 둔다(검수 11-08) */
  if(G.fall&&G.fall.y===G.year&&(G.fall.tid==null||G.fall.tid===old)){ (G.fallT=G.fallT||{})[old]={y:G.year,tid:old,k:G.fall.k||null,...(G.fall.fx?{fx:1}:{})}; } delete G.fall; /* 교육리그 신청은 낸 구단이 참가 */
  if(tid==null){G.ovs=[];return;}
  const N=[]; for(const k of OVSK){ const L=A[k][tid]||[]; for(const id of L)if(G.players[id]&&G.players[id].team===tid)N.push({pid:id,prog:k,go:ovsGone(k),inh:1,paid:G.ovsOwe&&G.ovsOwe[k+':'+tid]?0:1,...(ovsAiX(A,k,id)?{xr:1}:{})}); delete A[k][tid]; if(G.ovsOwe)delete G.ovsOwe[k+':'+tid]; if(G.ovsHold&&G.ovsHold[k])delete G.ovsHold[k][tid]; } /* 같은 구단으로 돌아오면 보류 명단에 남은 같은 예약이 AI 명단으로 또 복원되지 않게, 아직 안 낸 동행비는 출국일에 우리가 낸다(검수 11-09o) */ G.ovs=N; const FT=G.fallT&&G.fallT[tid]; if(FT&&FT.y===G.year){ G.fall={y:FT.y,tid,k:FT.k||null,paid:FT.k?1:0,...(FT.fx?{fx:1}:{})}; delete G.fallT[tid]; } else if(A.fall&&A.fall[tid]&&!(G.fall&&G.fall.y===G.year)){ G.fall={y:G.year,tid,k:A.fall[tid],paid:1,...(A.fx&&A.fx[tid]?{fx:1}:{})}; } if(A.fall)delete A.fall[tid]; } /* 이 구단이 낸 교육리그 신청(옛 단장 때 포함)을 이어받는다: 한 건만 유효(검수 11-06) */ /* 새 구단 AI가 낸 예약: 출국 전이면 아직 취소할 수 있고, 비용은 이미 냈다(paid) */
/* 사임·경질도 이미 정산된 구단 예약을 같은 인계 절차로 남깁니다. */
function trainingLeave(old){ ovsHandOff(old,null); }
/* 출발일 재확인: 여전히 우리 소속이고 복무·부상으로 못 가는 상황이 아닌 선수만 떠난다. 못 가는 선수는 예약을 풀고 참가비를 돌려받으며, 남은 선수가 없으면 동행 비용도 없다 */
/* 출국 자격: 우리 구단과 AI 구단이 같은 기준(검수 11-09o: AI 후임은 미계약 선수도 보냄) */
function ovsWhy(p,k,tid){ const enl=p&&p.mil&&p.mil.from!=null&&p.mil.until>G.day&&!p.mil.done&&!p.mil.exempt&&p.mil.from<=ovsEndD(k); return !p?'리그를 떠남':p.team!==tid?`${tshort(p.team)}(으)로 이적`:isAway(p)||milServing(p)?'군 복무·대표팀':p.joinY>G.year?'합류 전 신인':p.hold?'연봉 미계약':enl?`연수 기간 중 입대(${dmd(p.mil.from)})`:(p.injOut||0)>14?'부상':null; }
function ovsGoCheck(k){ const L=(G.ovs||[]).filter(x=>x.prog===k&&!x.go); const out=[]; for(const x of L){ const p=G.players[x.pid]; const why=ovsWhy(p,k,G.user); if(why){ out.push(`${p?p.name:'선수'}: ${why}`); ovsRefund(x); G.ovs=G.ovs.filter(y=>y!==x); } } /* 프로그램 끝나는 날까지의 입대 일정도 본다 */
  if(out.length&&!G.unemp)mail('육성팀',`${OVS[k].l} 출발 전 확인: ${out.length}명 취소`,`${out.join('\n')}\n\n참가할 수 없어 예약을 취소하고 1인 참가비를 돌려받았습니다.`,{kind:'연수'}); return out; }
function ovsFin(k){ const y=G.year; const out=[]; const cd=ovsCoachDv(k,G.user);
  for(const x of (G.ovs||[]).filter(x=>x.prog===k)){ const p=G.players[x.pid]; if(!p||p.team!==G.user)continue; if(milServing(p)||isAway(p)){ out.push(`${p.name}: 연수 도중 입대·차출로 귀국해 결과 없음`); continue; } /* 결과 때도 실제로 참가 중인지 다시 본다 */ const r=x.xr?withRng(rngHash('ovsAiX',G.year,k,p.id),()=>ovsRoll(p,OVS[k],cd,x.side)):ovsRoll(p,OVS[k],cd,x.side); out.push(`${p.name}${r.sw?`(${r.sw})`:''}: ${r.txt}`); }
  const young=(G.ovs||[]).filter(x=>x.prog===k).map(x=>G.players[x.pid]).filter(p=>p&&p.team===G.user); G.ovs=(G.ovs||[]).filter(x=>x.prog!==k);
  if(k==='jpl'&&!G.unemp){ const v=vetSelfTrain(young); if(v.length)out.push('', '[베테랑 개인 훈련(자비)]', ...v); }
  if(out.length&&!G.unemp)mail('육성팀',`${OVS[k].l} 결과`,out.join('\n')+'\n\n연수 결과는 선수마다 크게 갈립니다. 어린 선수, 배우는 속도가 빠른 선수, 더 클 여지가 큰 선수일수록 크게 늘 가능성이 높고, 부상 체질이면 다칠 위험이 큽니다.',{kind:'연수'});
  const A=G.ovsAi&&(G.ovsAi.y===y||G.ovsAi.y===y-1)?G.ovsAi:null; const hot=[];
  if(A&&A[k]){ for(const t in A[k])for(const id of A[k][t]){ const p=G.players[id]; if(!p||p.team!==+t||milServing(p)||isAway(p))continue; /* AI도 복무·차출 중이면 결과 없음 */ const roll=()=>ovsRoll(p,OVS[k],ovsCoachDv(k,+t),ovsSideAuto(p)), r=ovsAiX(A,k,id)?withRng(rngHash('ovsAiX',G.year,k,id),roll):roll(); /* 그 구단 당일 지도 가능한 코치 육성력(우리 구단과 같은 식) */ if(r.t==='big')hot.push(`${tshort(+t)} ${p.name}${r.sw?`(${r.sw})`:''}: ${r.txt}`); else if(r.t==='inj')hot.push(`${tshort(+t)} ${p.name}: 연수 중 부상(약 ${p.injOut}일)`); } A[k]={}; }
  if(hot.length)news('리그',`${OVS[k].l}에서 돌아온 선수들`,hot.slice(0,5).join('\n'),0); }
/* 날짜: 10/11 교육리그 개막 · 11/15 교육리그 결과·호주 출국 · 12/1 미국·일본 연수 출발 · 1/5 미국·일본 결과 · 2/1 호주 결과 */
function tabDaily(day){ const d=dobj(day); const y=G.year;
  if(md(d,[10,11])){ G.ovsAi=ovsAiPlan(); G.ovsAi.y=y; { const H=G.ovsHold; if(H&&H.y===y){ for(const k of OVSK)for(const t in (H[k]||{})){ if(WORLD_BUILD&&(G.ovsAi[k][t]||[]).length&&G.ovsOwe)delete G.ovsOwe[k+':'+t]; /* AI 계획이 동행비를 이미 냈다 */ G.ovsAi[k][t]=[...new Set([...(G.ovsAi[k][t]||[]),...H[k][t]])]; } } G.ovsHold=null; } /* 이직 전에 결제한 예약은 그대로 */ campAttendanceStart('league');const f=G.ovsAi.fall; const jp=Object.keys(f).filter(t=>f[t]==='jp').map(t=>tshort(+t)), ul=Object.keys(f).filter(t=>f[t]==='ul').map(t=>tshort(+t));
    const me=!G.unemp&&G.fall&&G.fall.y===y&&G.fall.k; if(me==='jp')jp.push(tshort(G.user)); if(me==='ul')ul.push(tshort(G.user)); const rest=G.teams.length-jp.length-ul.length;
    news('리그','가을 교육리그 개막',[jp.length?`일본 미야자키 피닉스 교육리그: ${jp.join(', ')}.`:'',ul.length?`국내 울산 교육리그: ${ul.join(', ')}.`:'',rest>0?`나머지 ${rest}개 구단은 자체 마무리 훈련을 합니다.`:''].filter(Boolean).join(' '),0); }
  if(md(d,[11,15])){ try{ ovsGoCheck('abl'); }catch(e){} /* 출국 자격 확인 뒤 기사 */ const A=G.ovsAi&&G.ovsAi.y===y?G.ovsAi:null;
    if(A)for(const t in A.fall){ try{ if(A.fx&&A.fx[t])withRng(rngHash('fallAiX',y,t),()=>fallRoll(+t,A.fall[t])); else fallRoll(+t,A.fall[t]); }catch(e){} }
    for(const t in (G.fallT||{})){ const F=G.fallT[t]; if(F&&F.y===y&&F.k&&!(A&&A.fall&&A.fall[t]===F.k)&&(G.unemp||+t!==G.user)){ try{ if(F.fx||+t===G.user)withRng(rngHash('fallAiX',y,t),()=>fallRoll(+t,F.k)); else fallRoll(+t,F.k); }catch(e){} } } /* 교육리그를 신청하고 떠난 구단도 결과를 받는다(검수 11-08) */
    const me=!G.unemp&&G.fall&&G.fall.y===y&&G.fall.k; if(me){ const r=G.fall.fx?withRng(rngHash('fallAiX',y,G.user),()=>fallRoll(G.user,me)):fallRoll(G.user,me); mail('육성팀',`${FALL[me].l} 결과`,`${r.unknown?`기존 저장에 참가일 기록이 없는 ${r.unknown}명은 기존 성장 규칙을 이어 적용했습니다.`:`${r.n}명이 ${FALL[me].l}에 참가했습니다. 실제 참가한 날짜만 반영했습니다.`} 대부분 실전 감각을 이어 가는 정도의 작은 성장입니다.${r.hot.length?`\n눈에 띄게 좋아진 선수: ${r.hot.join(', ')}.`:''}`,{kind:'연수'}); }
    const L=A?Object.entries(A.abl).map(([t,ids])=>`${tshort(+t)} ${ids.length}명`):[]; const mine=(G.ovs||[]).filter(x=>x.prog==='abl'); if(mine.length)L.push(`${tshort(G.user)} ${mine.length}명`);
    if(L.length)news('리그','호주리그 파견 선수단 출국',`${L.join(', ')}이(가) 호주 프로리그로 떠났습니다. 약 10주 동안 실전을 치르고 돌아옵니다.`,0); }
  for(const k in OVS)if(md(d,OVS[k].go)){ try{ ovsGoCheck(k); }catch(e){} const mine=(G.ovs||[]).filter(x=>x.prog===k); const feeDone=mine.some(x=>x.paid); mine.forEach(x=>{ if(!x.go){ const p=G.players[x.pid]; if(p)p.mor=clamp((p.mor??60)+2,0,100); } x.goD=x.goD??day; x.goFy=x.goFy??fyNow(); x.go=true; }); if(mine.length&&!feeDone)ledgerMe('dev',OVS[k].fix); if(!WORLD_BUILD)for(const x of mine)x.paid=1; /* 같은 프로그램 동행 비용은 한 번만: 이어받은 예약이 이미 냈으면 새로 더한 선수가 있어도 다시 내지 않는다(검수 11-06) */ /* 이어받은 AI 예약은 동행 비용을 이미 냈다 */
    const A=G.ovsAi; if(A&&A[k])for(const t in A[k]){ const T=team(+t); A[k][t]=A[k][t].filter(id=>{ const p=G.players[id]; const ok=!ovsWhy(p,k,+t); /* 우리 구단과 같은 기준: 연수 기간 중 입대도 뺀다 */
      if(!ok&&T){
        T.cash+=OVS[k].c;
        // Refund the operating charge only when this year's book proves
        // payment. A previous fiscal year's fee returns as cash alone.
        if(aiRecruitOn(T.id)&&T.devPlan?.y===y&&T.devPlan.actions?.some(a=>
          a.k==='overseas'&&a.program===k&&a.pid===id&&a.fy===fyNow()))b3OpsBack(T.id,OVS[k].c);
      }
      return ok;
    });
    if(G.ovsOwe&&G.ovsOwe[k+':'+t]){
      if(A[k][t].length&&T){
        if(aiRecruitOn(T.id))ledger(T.id,'dev',OVS[k].fix);
        else T.cash-=OVS[k].fix;
      }
      delete G.ovsOwe[k+':'+t];
    } } } /* AI도 출국일에 부상·복무·이적 선수는 빼고 참가비를 돌려받는다 */
  for(const k of OVSK)if(md(d,OVS[k].end))ovsFin(k); }

/* ===== 부상 방지와 병원 ===== */
const PREV=[{l:'없음',c:0,m:1},{l:'기본',c:500,m:.9},{l:'강화',c:1200,m:.8},{l:'최고 수준',c:2200,m:.7}];
const HOSP={none:{name:'제휴 없음',c:0,rec:0,dx:false,d:'부상 때마다 외부 병원을 이용합니다.'},c:{name:'다온재활병원',c:400,rec:.08,dx:false,d:'재활 위주. 재활 기간이 조금 줄어듭니다.'},b:{name:'청명정형외과',c:700,rec:.12,dx:false,d:'정형외과 전문. 재활 기간이 줄어듭니다.'},a:{name:'새봄스포츠의학센터',c:1500,rec:.25,dx:true,d:'종합 스포츠의학. 재활 기간이 크게 줄고, 정밀 검진으로 선수의 부상 체질을 알려 줍니다.'}};
/* 리그 전체 부상 빈도 보정: 1군·퓨처스를 합쳐 구단당 한 해 10~12건(그중 1군 이탈 7~10건)에 맞춘다. 부상 종류·체질 차이는 그대로 둔다 */
const INJ_RATE=.55; /* .58→.55(사용자 11-13): 모든 구단이 훈련 강도·피로 대가를 같이 받게 되면서 늘어난 리그 부상 건수를 예전 수준으로 */
/* 구단 몫 부상 배수: 모든 구단이 같은 식(사용자 11-13: AI도 사람 단장과 같은 규칙). 캠프 방향 × 부상 방지 단계 × 웨이트 시설.
   리그 기본(기본 프로그램·웨이트 2단계·균형 캠프 = .9×.9×.92)을 1로 맞춰 리그 전체 부상 빈도(INJ_RATE 보정)는 그대로 둔다.
   예전에는 AI만 따로 식(2단계면 1)을 써서 같은 조건에서 우리 구단 부상이 25%쯤 적었다 */
/* 캠프 방향별 부상 배수. 기록이 없으면(캠프 시작~끝, 첫 캠프 전, 옛 저장) 균형 캠프 값: INJ_STD와 같은 기준이라 리그 기본이 1 */
const CAMP_INJ={fitness:.78,balance:.92,skill:1,game:1};
const INJ_STD=.9*.9*CAMP_INJ.balance;
function campInjOf(tid){ const v=tid===G.user&&!G.unemp?G.campInj:(G.teams&&G.teams[tid]||{}).campInj; return v>0?v:CAMP_INJ.balance; }
function teamInjM(tid){ if(tid==null)return 1; return campInjOf(tid)*PREV[medOf(tid).prev].m*(1-facImpact(facLvK(tid,'weight'))*.05)/INJ_STD; }
function injMult(p){ const sv=milServing(p), tm=sv?null:p.team; /* 상무 복무 중에는 원소속 구단 부상 방지·시설·코치·훈련 지시를 받지 않는다(검수 11-09zk) */ return INJ_RATE*(p.pain?1.5:1)*teamInjM(tm)*(tm!=null&&p.campFx?.y===G.year?p.campFx.inj/campInjOf(tm):1)*(p.rush&&G.day<=p.rush?3:1)*(p.reInj&&p.reInj.left>0?p.reInj.m:1)*(sv?1:p.trnF==='sta'?.92:p.trnF==='stf'?1.05:1)*injStam(p)*coachCondMult(tm)*(sv?1:trnIRisk(p)*tpInjF(p))*(p.tw&&p.tw.m==='two'?TW_INJ:1); } /* 이도류 부상 위험(47_two_way) */ /* 선수별 훈련 강도(76_dev_plan) */
function injStam(p){ const s=(p.isP?p.r&&p.r.sta:p.r&&p.r.vit)??50; return clamp(1-(s-50)*.012,.7,1.3); } /* 체력이 높으면 부상이 덜 난다(체력 75 기준 약 30% 적게, 사용자 11-08) */ /* 훈련 방향: 체력 집중은 부상이 조금 줄고, 구위 집중은 조금 는다 */
/* 제휴 병원 바꾸기: 새 부상의 재활 기간뿐 아니라, 지금 재활 중인 선수(남은 14일 이상)의 남은 기간에도 그날부터 새 병원 재활 효과를 적용한다(일괄 할인이 아니라 남은 재활 비율만큼). 짧은 부상(14일 미만)은 그대로 */
/* 병원 효과 기준: 병원 배수를 빼낸 '기준 재활 일수'(소수)를 선수에게 보관하고, 병원을 바꿀 때마다 그 기준에서 다시 계산한다.
   그래서 A→B→A로 돌아오면 원래 남은 기간으로 돌아온다(반올림·14일 문턱 때문에 단축이 남던 문제). 기준 이후 다른 일로 남은 기간이 바뀌었으면 지금 값에서 기준을 새로 잡는다 */
const hospF=(k,p)=>{ const f=1-HOSP[k].rec; const I=INJ[p.injK]; return I&&I.d[0]>=240?Math.sqrt(f):f; };
/* 지금 남은 재활에 우리 병원 할인이 들어 있는가: 마지막으로 재활 기간을 정한 구단(병원 변경 c, 부상 당시 injC, 옛 저장은 부상 기록 t)이 지금 구단일 때만(검수 11-09zy: 이적 전 병원 몫까지 되돌림) */
function hospOwn(p,tid=G.user){ const b=p.injB, h=injEpisode(p); const c=b&&b.c!==undefined?b.c:p.injC!==undefined?p.injC:h&&h.t!==undefined?h.t:G.user; return c===tid; }
function hospBase(p,o,tid=G.user){ if(!hospOwn(p,tid))return p.injOut; const b=p.injB,h=injEpisode(p); if(b&&b.h===o&&p.injOut===b.o-(G.day-b.d))return Math.max(0,b.n-(G.day-b.d)/hospF(o,p));return p.injOut/hospF(h&&h.hosp!=null?h.hosp:h&&(h.ovs||h.train||(!h.k&&!p.injK))?'none':o,p); }
function hospAcquire(p,tid){ if(!(p.injOut>0)||tid==null||milServing(p))return;const k=medOf(tid).hosp;if(!HOSP[k]||p.injOut<14)return;if(!injHospital(p,k,'none',true,tid)){const n0=p.injOut,n=Math.max(1,Math.round(n0*hospF(k,p)));p.injOut=n;p.injC=tid;p.injB={n:n0,h:k,o:n,d:G.day,c:tid,id:injEpisode(p)?.id};}injSync(p); }
// Recalculate ongoing treatment on the day a club changes hospitals.
// The original diagnosis is shared, including overlaps and reversals.
function hospitalRehab(tid,k,o){
  const L=[];
  for(const p of ownedOf(tid)){
    if(!(p.injOut>0)||milServing(p))continue;
    const own=hospOwn(p,tid), b=p.injB;
    const kept=own&&b&&b.changed!==false&&(b.changed||b.id==null)&&b.h===o&&p.injOut===b.o-(G.day-b.d);
    if(!kept&&p.injOut<14)continue;
    const before=p.injOut;
    if(!injHospital(p,k,o,false,tid)){
      const n0=hospBase(p,o,tid),n=Math.max(1,Math.round(n0*hospF(k,p)));
      p.injB={n:n0,h:k,o:n,d:G.day,c:tid,id:injEpisode(p)?.id};p.injOut=n;
    }
    if(before!==p.injOut){L.push(`${p.name} ${before}일 → ${p.injOut}일`);injSync(p);}
  }
  return L;
}
function setHospital(k){ if(!HOSP[k])return ''; const o=G.med.hosp||'none'; if(o===k){ G.medSet=true; return ''; }
  const L=hospitalRehab(G.user,k,o);
  G.med.hosp=k; G.medSet=true; addLog(`제휴 병원을 ${HOSP[k].name}(으)로 바꿨습니다.${L.length?` 재활 중인 선수 남은 기간: ${L.join(', ')}.`:''}`); return L; }
function recMult(p){ const tm=milServing(p)?null:p.team; /* 상무 복무 중에는 원소속 구단 병원·재활 시설을 쓰지 않는다(검수 11-09zy) */ return tm==null?1:(1-HOSP[medOf(tm).hosp].rec)*facAiRec(tm); } /* 모든 구단 같은 식: 제휴 병원 × 재활 시설 */
function facWeek(){ for(const t of G.teams){ const dl=facImpact(facLvK(t.id,'dorm')); if(!dl)continue; for(const p of domestic(t.id))if(p.age<=23&&(p.mor??60)<75)p.mor=clamp((p.mor??60)+dl*.3,0,75); } } /* 숙소 효과: 모든 구단 같은 식(사용자 11-13) */
/* 스카우트 연봉: 재직한 날만큼 쌓는다(결산 직전 해고해도 그해 일한 몫은 비용으로 남고, 막판 채용은 남은 기간만). 기록이 없는 예전 저장은 이번 회계연도 경과분을 지금 인원 기준으로 잡는다 */
function scoutSpent(){ const S=G.spend||{}; if(S.scout!=null)return S.scout; const el=clamp(G.day-(finYearEnd()-365),0,365)/365; return sum((G.scouts||[]).map(s=>s.sal||0))*el; }
function scoutFire(id){ const s=(G.scouts||[]).find(x=>x.id===id); if(!s)return ''; G.spend=G.spend||{}; G.spend.scout=scoutSpent(); if(s.role==='intl')scHoldForeign(G.user,s.region); else if(s.role==='pro')scHoldDomestic(G.user,s.region); G.scouts=G.scouts.filter(x=>x.id!==id); try{obsFocusFix(G.user);}catch(e){} staffHistory('scout',s,'계약 종료',G.user,'단장 결정'); addLog(`스카우트 ${s.name}와(과) 계약을 끝냈습니다. 올해 일한 기간 연봉(${money(Math.round(s.sal*clamp(G.day-(finYearEnd()-365),0,365)/365))} 안팎)은 그대로 비용에 남습니다.`); return s.name; }
function dailyCost(){ try{ smCheck(); }catch(e){} const sOff=staffOff(); if(sOff&&!G.unemp)G.spend.staff=(G.spend.staff||0)+staffPayFix()/365; /* 12-16 staff off (24n): one fixed average line instead of manager, coach, medical staff and front-office pay */ const m=sOff?null:G.mgr[G.user]; if(m&&!(m.cs!=null&&m.cs>G.year&&period()!=='post'))G.spend.mgr+=m.sal/365; /* 다음 시즌 계약이어도 가을야구 지휘를 맡았으면 그 기간 연봉은 낸다(검수 11-08) */ /* 다음 시즌부터인 계약은 올해 연봉이 나가지 않는다(검수 11-07) */ G.spend.scout=scoutSpent()+sum((G.scouts||[]).map(s=>s.sal||0))/365; if(G.coach&&!sOff)G.spend.coach=(G.spend.coach||0)+coachSal(G.user,true)/365; G.spend.med+=PREV[G.med.prev].c/365; try{ if(!G.unemp&&!sOff)G.spend.med+=medSal(G.user)/365; }catch(e){} try{ if(!G.unemp&&!sOff&&frtOn())G.spend.front=(G.spend.front||0)+frtSal(G.user)/365; }catch(e){} /* 12-13 front departments */ /* 12-09 team doctor and trainer salaries */ G.spend.hosp+=HOSP[G.med.hosp].c/365; if(scNetSeasonCost(G.user,sponSeason())==null)G.spend.intl=(G.spend.intl||0)+intlCost()/365; G.spend.fac=(G.spend.fac||0)+(facUpkeep()+acadFee(G.user))/365; /* 시설 유지비에 특수 아카데미 연 제휴비 */ G.spend.data=(G.spend.data||0)+anaSal()/365;
  try{ facDaily(); }catch(e){} try{ aiFacDaily(); }catch(e){} try{ aiOpsDaily(); }catch(e){}
  if(G.fac&&G.fac.build&&G.day>=G.fac.build.done){ G.fac.lv=G.fac.build.lv; G.fac.build=null; mail('육성팀','훈련 시설 완공',`훈련 시설이 ${FAC[G.fac.lv].l}(${G.fac.lv}단계)로 완공되었습니다. 다음 겨울 성장부터 반영됩니다.`,{kind:'일반'}); } }


/* 베테랑 자비 해외 개인 훈련(커뮤니티 요청 11-07): 겨울에 28~35세 주축(연봉 3억 이상)이 스스로 미국·일본에 가서 몸을 만든다. 구단 돈은 들지 않는다.
   우리 구단 연수생이 있으면 베테랑 한 명이 함께 가서 후배를 챙긴다(연수생 기분 +3, 베테랑 리더십 경험) */
function vetSelfTrain(young){ const out=[]; const V=domestic(G.user).filter(p=>p.age>=28&&p.age<=35&&p.sal>=300&&!(p.injOut>0)&&!milServing(p)&&!p.hold&&!(G.ovs||[]).some(x=>x.pid===p.id));
  for(const p of V){ initPers(p); if(R()>=.15+p.pers.pro/100)continue; /* 프로 의식이 높을수록 스스로 간다 */ const ks=p.isP?['stf','ctl','sta']:['con','pow','eye']; const k=pick(ks);
    if(R()<.04){ const raw=ri(7,21),h=medOf(p.team).hosp,days=Math.max(1,Math.round(raw*hospF(h,{injK:null})));injStart(p,{days,hosp:h,extra:{train:1}});out.push(`${p.name}: 개인 훈련 중 가벼운 부상(약 ${p.injOut}일)`); continue; }
    const d=Math.round(rnd(.3,1.2)*10)/10; growYearBase(p); const gr0={...p.r}; p.r[k]=clamp(p.r[k]+d,20,80); growYearCap(p,gr0); /* 한 해 육성 상한 */ out.push(`${p.name}: 미국·일본에서 자비로 개인 훈련. ${OVS_TOOLN[k]} 감각을 끌어올렸습니다`); }
  const lead=V.filter(p=>out.some(t=>t.startsWith(p.name+': 미국')))[0];
  if(lead&&young.length){ for(const y of young)y.mor=clamp((y.mor??60)+3,0,100); lead.mor=clamp((lead.mor??60)+2,0,100); out.push(`${lead.name}이(가) 연수생 ${young.map(y=>y.name).join(', ')}와(과) 함께 훈련하며 후배들을 챙겼습니다. 연수생 기분 상승.`); }
  return out; }

/* 지금 해외 연수·파견으로 나가 있는 선수(우리: 출발한 예약, AI: 그해 파견 명단) */
/* ovsAbroad: 위(연수 기간 창으로 판정)로 옮김 */
/* 신청 알림(질수없뜸 11-12: 매번 신청 기간을 놓침): 가을 교육리그는 신청이 열린 날(9/1)과 마감 사흘 전, 해외 연수는 신청이 열린 날과 프로그램마다 마감 사흘 전에 아직 아무도 안 보냈으면 알린다 */
/* 가을 교육리그 안내 본문: 효과가 큰 참가 예정 선수와 신청 기간 */
function fallMailBody(lead){ const n=fallPool(G.user).length, B=fallBest(G.user,8); return `${lead}\n\n25세 이하 국내 선수 ${n}명(능력이 낮은 순 최대 22명)이 10월 11일부터 한 달 실전을 치르고 11월 15일 돌아옵니다.${B.length?`\n효과가 클 선수(더 클 여지가 큰 순): ${B.map(p=>`${p.name}(${p.age}세·${posLabel(p)})`).join(', ')}`:'\n지금은 참가할 25세 이하 선수가 없습니다.'}\n\n${Object.values(FALL).map(v=>`${v.l} ${money(v.c)}: ${v.d}`).join('\n')}\n\n신청 기간: 9월 1일~10월 10일. 정하지 않으면 불참합니다. 설정 > 권한의 '가을 교육리그 자동 신청'을 켜면 육성팀이 대신 신청합니다.`; }
function devRemindDaily(){ if(G.unemp||G.user==null)return; const o=dobj(G.day), y=G.year, fallD=fallApplicationDates(o.y), act=[{l:'해외 연수·교육리그 보기',a:'go',v:'staff:dev'}], fAct=[{l:'가을 교육리그 신청하기',a:'fallGo',v:''}];
  if(G.day===fallD.open){ const done=G.fall&&G.fall.y===y; let auto=''; if(!done&&autoOn('fall')){ auto=fallAutoApply(); if(auto)autoLogAdd('가을 교육리그(육성팀)',auto,'',[{k:'fall'}]); }
    const cur=G.fall&&G.fall.y===y?(G.fall.k?FALL[G.fall.k].l+' 참가':'불참'):'';
    mail('육성팀',`${y} 가을 교육리그 신청`,fallMailBody(auto?`맡기신 대로 ${auto}을(를) 했습니다. 기간 안에는 직접 바꿀 수 있습니다.`:cur?`올해 가을 교육리그는 ${cur}으로 정해져 있습니다. 기간 안에는 바꿀 수 있습니다.`:`가을 교육리그 신청이 오늘 열렸습니다(10월 10일까지).${autoOn('fall')?' 쓸 수 있는 돈이 모자라거나 참가할 선수가 없어 자동 신청은 하지 않았습니다.':''}`),{kind:'육성',imp:!auto&&!cur,acts:fAct}); }
  if(o.m===9&&o.d===1){ mail('육성팀',`${y} 해외 연수·아카데미 신청 시작`,`해외 연수·아카데미 신청이 오늘 시작됐습니다(가을 교육리그는 따로 보낸 안내를 확인해 주세요). 프로그램마다 마감이 다릅니다: ${OVSK.map(k=>`${OVS[k].l} ${OVS[k].close[0]}/${OVS[k].close[1]}`).join(', ')}.`,{kind:'육성',acts:act}); return; }
  if(G.day===fallD.warn&&!(G.fall&&G.fall.y===y)){ const auto=autoOn('fall')?fallAutoApply():''; if(auto){ autoLogAdd('가을 교육리그(육성팀)',auto,'',[{k:'fall'}]); note('육성',`맡기신 대로 ${auto}을(를) 했습니다(마감 10월 10일).`); }
    else mail('육성팀','가을 교육리그 신청 마감 사흘 전',fallMailBody('가을 교육리그 신청이 10월 10일에 닫힙니다. 아직 참가 여부를 정하지 않았습니다(정하지 않으면 불참).'),{kind:'육성',imp:true,acts:fAct}); }
  for(const k of OVSK){ const c=OVS[k].close; const dd=dnum(y,c[0],c[1])-G.day; if(dd!==3)continue; const n=(G.ovs||[]).filter(x=>x.prog===k).length; if(n>=ovsLim(OVS[k]))continue;
    mail('육성팀',`${OVS[k].l} 신청 마감 사흘 전`,`${OVS[k].l} 신청이 ${c[0]}월 ${c[1]}일에 닫힙니다. 지금 ${n}/${ovsLim(OVS[k])}명 신청했습니다.`,{kind:'육성',acts:act}); } }
