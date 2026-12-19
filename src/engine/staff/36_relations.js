/* ===== 감독이 먼저 하는 요청: 보강·정리·외국인 교체·FA·드래프트 ===== */
const MREQK={fit:'원하는 선수 유형 요청',slot:'보강 요청',out:'정리 요청',frep:'외국인 교체 요청',fa:'FA 영입 요청',draft:'드래프트 기조 추천'};
function mreqs(){ return G.mreq=G.mreq||[]; }
/* 감독이 보는 '잠시 빠진 선수'(사용자 11-16: 군입대·부상·대표팀·외국인 교체를 확인하고 요청). 모든 감독 요청·회의 안건이 같은 판정을 쓴다.
 mgrBackIn: 며칠 뒤 뛸 수 있는지(0=지금, Infinity=올해 합류 전). 부상·출장 정지·귀국 휴가·훈련 거부·대표팀 차출·자매구단 연수·군 복무(상무 전역 임박 포함)
 mgrLeaving: h일 안에 입대해 빠지는 선수(곧 돌아와도 '답'으로 세지 않는다) */
function mgrLeaving(p,h){ const m=milPeriod(p); return !!(m&&m.from>G.day&&m.from-G.day<=h); }
function mgrBackIn(p){ if(!p||p.joinY>G.year)return Infinity; let d=0; const up=x=>{ if(x>d)d=x; };
  if(p.injOut>0)up(p.injOut); if(p.susp>G.day)up(p.susp-G.day); if(p.fLeave>G.day)up(p.fLeave-G.day); if(p.boy>G.day)up(p.boy-G.day);
  if(p.ntAway&&p.ntAway>G.day&&p.ntFrom<=G.day)up(p.ntAway-G.day);
  if(typeof sisFlAwayOn==='function'&&sisFlAwayOn(p)){ const a=p.sisFlAway; up(a&&a.until>G.day?a.until-G.day:Math.max(1,dnum(G.year,11,15)-G.day)); }
  const m=milPeriod(p); if(m&&m.from<=G.day&&G.day<m.until)up(m.until-G.day);
  return d; }
function mgrSoonBack(p,h=45){ const d=mgrBackIn(p); return d>0&&d<=h&&!mgrLeaving(p,h); }
/* 그 자리 주전감(지금 그 자리보다 3 이상 나은 선수)이 h일 안에 돌아오는지. 소속 선수 전체에서 찾는다(playersOf는 차출·복무 선수를 뺀다) */
function mgrSlotBack(tid,sk,v,h=45){ return Object.values(G.players).find(p=>p.team===tid&&!p.ys&&!p.prospect&&pSlot(p)===sk&&ovr(p)>=v+3&&mgrSoonBack(p,h))||null; }
/* cafe 12-12: a starter out 7 days made the manager ask for a LF upgrade ('리그 10위'), because the slot rank only saw today's lineup. For this request
   the slot is valued with the lineup the manager would field once players back within MGR_SLOT_BACK days return (entry players plus those returning,
   same 14-day lens as projected strength), never lower than today. Ranked against other clubs as they stand. Batting slots; read-only, no RNG */
const MGR_SLOT_BACK=14;
function mgrSlotNow(tid,sk){ const L=leagueSlots(), cur=L[tid]&&L[tid][sk]; if(!cur)return null; let v=cur.v;
  if(sk!=='SP'&&sk!=='RP'){ try{ const pool=actOf(tid).slice(), ids=new Set(pool.map(p=>p.id)); let add=0;
    for(const p of Object.values(G.players))if(p.team===tid&&!p.isP&&!p.ys&&!p.prospect&&!ids.has(p.id)&&mgrSoonBack(p,MGR_SLOT_BACK)){ pool.push(p); add++; }
    if(add){ let ln; PROJ_LENS=1; try{ ln=makeLineup(tid,pool); } finally { PROJ_LENS=0; } const q=ln&&ln[sk]; if(q)v=Math.max(v,posScore(q,sk)); } }catch(e){} }
  return {rank:L.filter((s,i)=>i!==tid&&s[sk].v>v).length+1,v,v0:cur.v}; }
/* 감독 요청 시기: 기한(트레이드·외국인 등록 마감)까지 일주일은 남아야 부탁한다 */
const MREQ_MIN_DAYS=7;
function mreqOpen(k){ return mreqs().filter(r=>r.st==='open'&&(!k||r.k===k)); }
/* 외국인 교체 판정(감독 요청·구단주 지원금 공통): 기존 선수가 떠났는지(out)와 그 뒤 새 외국인을 데려왔는지(inn). 둘 다면 교체 완료 */
function fRepAcq(p){const a=p&&p.ftmpFormal;return a&&a.tid===p.team&&a.joined===p.fjD&&(!p.acq||a.n>p.acq.n)?a:p&&p.acq;}
function fRepState(pid,an,d0,until,kind0){ const p=G.players[pid]; const out=!p||p.team!==G.user; const kind=kind0||(p&&p.foreign); const inn=foreignOf(G.user).some(q=>{const a=fRepAcq(q);return a&&a.tid===G.user&&(a===q.ftmpFormal||a.k==='외국인')&&!q.ftmp&&(!kind||q.foreign===kind)&&(a.n!=null?a.n>(an||0):a.d>(d0||0))&&(until==null||a.d<=until);}); return {out,inn,ok:out&&inn}; } /* 같은 쿼터(일반·아시아)를 마감 안에 채워야 교체(검수 11-08) */
function mreqAdd(k,data,until){ const r={id:'r'+(G.mreqSeq=(G.mreqSeq||0)+1),k,day:G.day,y:G.year,until,data,an:G.acqSeq||0,ids:Object.values(G.players).filter(p=>p.team===G.user).map(p=>p.id),st:'ask',mid:(G.mgr[G.user]||{}).id,tid:G.user}; mreqs().unshift(r); if(G.mreq.length>40)G.mreq.length=40; return r; }
function mgrSays(m){ return `${m.name} 감독`; }
function mreqAsk(r,title,sit,opts,def,face){ const m=G.mgr[G.user]; evNew('mreq',title,sit,opts,{from:'감독실',face:null,ref:face??null,data:{rid:r.id},def:def??opts.length-1,exp:7}); }
const DPOL={P:'투수 위주',C:'포수',IF:'내야수',OF:'외야수',HS:'고졸 유망주',COL:'대졸 즉시 전력'};
/* 감독 드래프트 기조: 수락한 그 구단·그해에만(검수 11-09d: 이직 뒤에도 전 구단 기조가 남음) */
function draftPolK(){ const P=G.draftPol; const m=G.mgr&&G.mgr[G.user]; return P&&P.y===G.year&&P.tid===G.user&&!G.unemp&&(P.mid==null||m&&!m.interim&&P.mid===m.id)?P.k:null; } /* 요청의 귀속은 현재 감독과 구단이다. 인물 정보가 없는 옛 기록은 기존 호환 규칙을 따른다. */
function mreqSame(r,m){return !!r&&!!m&&(r.mid==null||r.mid===m.id)&&(r.tid==null||r.tid===G.user);}
function mreqEndEvent(e,msg){if(!e)return 0;let n=0;if(!e.done){e.done=true;n++;}if(!e.res){e.res=msg;n++;}const ml=(G.mail||[]).find(x=>x.id===e.mid);if(ml){if((ml.acts||[]).length||ml.imp||!ml.read){ml.acts=[];ml.imp=false;ml.read=true;n++;}const text='[종료] '+msg;if(!(ml.body||'').includes(text)){ml.body=(ml.body||'')+'\n\n'+text;n++;}}const stops=(G.stops||[]).filter(x=>x.id!==e.mid);if(stops.length!==(G.stops||[]).length){G.stops=stops;n++;}return n;}
/* 옛 직접 완료 요청에 남은 버튼·진행 정지만 복원한다. 이미 닫힌 결정은 다시 기록하지 않는다. */
function mreqDoneFix(){let n=0;for(const r of G.mreq||[])if(r.st==='done'||r.st==='void')for(const e of G.evs||[])if(e.k==='mreq'&&e.data&&e.data.rid===r.id){const ml=(G.mail||[]).find(x=>x.id===e.mid);if(!e.done||(ml&&((ml.acts||[]).length||ml.imp))||(G.stops||[]).some(x=>x.id===e.mid))n+=mreqEndEvent(e,r.st==='void'?'요청한 감독이 팀을 떠나 이 요청은 끝났습니다.':'요청한 선수 정리를 완료했습니다.');}return n;}
/* 감독이 바뀌면 전임 추천도 끝(검수 11-09m) */
function draftFit(p,k){ if(!k||!p)return false; return k==='P'?p.isP:k==='C'?p.pos==='C':k==='IF'?['1B','2B','3B','SS'].includes(p.pos)&&!p.isP:k==='OF'?['LF','CF','RF'].includes(p.pos)&&!p.isP:k==='HS'?!p.college:k==='COL'?p.college:false; }
/* 요청은 생성·수락 시 실제 규정과 필요를 확인한다. 수락 후 자금·정원을 소비해 약속을 지우지는 않는다. */
const MREQ_PLAYER=new Set(['fit','slot','frep','fa']);
const mreqFaReady=p=>!!p&&!p.prospect&&!p.ys&&!isAway(p)&&healthy(p)&&!(p.joinY>ctSeason());
/* 이 감독과 이미 진행 중인 선수 보강 요청(면담 부탁·감독 요청)이 있는지: 같은 부탁을 겹쳐 하지 않는다 */
function mreqBusy(m,r){ if(!m)return false; const q=G.mgrReq;if(q&&['rp','sp','bat','def'].includes(q.k)&&q.mid===m.id&&(q.tid==null||q.tid===G.user)&&q.until>=G.day)return true;
  return mreqs().some(x=>x!==r&&['ask','open'].includes(x.st)&&MREQ_PLAYER.has(x.k)&&(x.tid==null||x.tid===G.user)&&(x.mid==null||x.mid===m.id)); }
function mreqGate(k,d,r){
  const m=G.mgr&&G.mgr[G.user],per=period();if(!m||m.interim||G.unemp||G.gameOver)return '요청한 감독이 지금 구단을 맡고 있지 않습니다.';
  if(r&&((r.mid!=null&&r.mid!==m.id)||(r.tid!=null&&r.tid!==G.user)||G.day>r.until))return '요청한 감독·구단이 바뀌었거나 기한이 지나 요청을 끝냅니다.';
  if(MREQ_PLAYER.has(k)){
    if(mreqBusy(m,r))return '이미 선수 보강 요청을 진행 중입니다.';
    if(k!=='frep'&&rosterN(G.user)>=ROSTER_MAX)return '정식 선수 정원이 찼습니다. 선수단 정리 후 보강을 의논하겠습니다.';
  }
  if(k==='fit'){const role=d&&(d.role||d.k);G._rg=null;if(!MROLE[role]||roleGap(G.user,role)<=0)return '필요한 역할을 이미 갖추고 있습니다.';if(!(per==='season'&&tradeOpen()||G.fa&&G.fa.open&&!G.fa.closed))return '지금은 선수 보강을 약속할 수 있는 시기가 아닙니다.';}
  if(k==='slot'){const sk=d&&(d.sk||d.k);if(per!=='season'||!tradeOpen()||!PSLOTS.includes(sk)||sk==='DH')return '지금은 트레이드로 이 자리를 보강할 수 없습니다.';const w=mgrSlotNow(G.user,sk);if(!w||w.rank<8)return '이 자리는 아직 보강을 조를 만큼 약하지 않습니다.';if(mgrSlotBack(G.user,sk,w.v0))return '같은 자리의 주전이 곧 돌아옵니다(부상·대표팀·연수·전역).';}
  if(k==='frep'){const p=d&&G.players[d.pid||d.id];if(per!=='season'||!foreignOpen()||!p||p.team!==G.user||!p.foreign||fReplLeft(G.user,p.foreign)<=0)return '지금은 외국인 선수를 교체할 수 없습니다.';}
  if(k==='fa'){const F=G.fa;if(!F||!F.open||F.closed)return 'FA 시장이 닫혀 있습니다.';if(d&&d.pid){const p=G.players[d.pid];if(!mreqFaReady(p)||p.team!=null||!(F.pool||[]).includes(p.id)||faOutBlocked(G.user,p)||!p.ask||p.ask.annual>capOf(sponSeason())-capPayNext(G.user)||(p.relBan&&p.relBan[G.user]>G.day))return '지금 계약할 수 있는 FA가 아닙니다.';const w=slotRanks(G.user)[pSlot(p)];if(w&&w.rank<7)return '이 FA가 맡을 자리는 이미 갖춰져 있습니다.';}}
  if(k==='out'){const p=d&&G.players[d.pid||d.id];if(per!=='season'||!tradeOpen()||!p||p.team!==G.user||p.ys||!p.e1)return '지금은 트레이드나 말소로 정리할 수 없는 선수입니다.';}
  if(k==='draft'&&(G.day>G.cal.draft||G.draft&&G.draft.done&&G.draft.y===G.year))return '이번 신인 드래프트는 이미 끝났습니다.';
  return '';
}
function mreqAcquired(p,r){const a=r.k==='frep'?fRepAcq(p):p&&p.acq;return !!(p&&p.team===G.user&&a&&a.tid===G.user&&a.d>=r.day&&a.d<=r.until&&(r.an==null||a.n>r.an)&&(!(r.ids||[]).includes(p.id)||r.k==='frep'&&a===p.ftmpFormal));}
/* 정리 요청을 해도 공정한 선수인지: 지금 뛰고 있고, 부상에서 막 돌아온 게 아니고(3주), 막 데려온 선수가 아니며(3주), 이미 매물로 내놓았거나 곧 입대할 선수가 아니다 */
function mgrOutFair(p){ if(!p||!healthy(p)||isAway(p)||p.listed||mgrLeaving(p,30))return false; const h=(p.injHist||[]).slice(-1)[0]; if(h&&h.bk!=null&&G.day-h.bk<21)return false; const a=p.acq; if(a&&a.tid===G.user&&G.day-a.d<21)return false; if(mgrOwnPlan(p))return false; return true; }
/* 12-05 playtest: the manager asked to release a pitcher he had lined up as his own next starter. He does not call a player dead weight while his own
   plan still uses him: a lineup regular, a rotation member (depth, the remembered order spO, an agreed starter role) or a top-4 reliever. Same depth()
   the games use; no RNG */
function mgrOwnPlan(p){ const tid=p&&p.team; if(tid==null)return false; try{ const d=depth(tid); if(!p.isP)return d.start.includes(p);
  if(d.sp.includes(p)||d.pen.slice(0,4).includes(p)||rpPlanOf(tid,p)==='sp')return true; const o=team(tid)&&team(tid).spO; return !!(o&&o.y===G.year&&(o.ids||[]).includes(p.id)); }catch(e){ return false; } }
/* 외국인 교체 후보(우리 스카우트가 아는 시장 선수, 지금 계약할 수 있는 선수만), 감독 눈으로 좋은 순 */
function mgrFrepAlts(p,thr){ return (G.fmarket||[]).map(id=>G.players[id]).filter(q=>{ if(!q||q.team!=null||q.foreign!==p.foreign||q.isP!==p.isP||!fKnows(G.user,q)||foHeld(q))return false; try{ if(foreignCheck(G.user,{...q,ask:Math.min(q.ask,fNewCap())},p.id))return false; return fAiEst(G.user,q)>=thr; }catch(e){ return false; } }).sort((a,b)=>fAiEst(G.user,b)-fAiEst(G.user,a)); }
/* 외국인 교체를 부탁할 이유: 'bad'(기록 부진) · 'inj'(45일 넘는 부상, AI 구단과 같은 기준). 짧은 부상이면 돌아오길 기다리고, 교체 횟수가 없거나 같은 쿼터 새 외국인을 막 데려왔거나 시장에 나은 대안이 없으면 부탁하지 않는다 */
function mgrFrepWhy(p){ if(!p||!p.foreign||p.ftmp||p.frehab||fReplLeft(G.user,p.foreign)<=0)return '';
  if(foreignOf(G.user).some(q=>q!==p&&q.foreign===p.foreign&&!q.ftmp&&q.acq&&q.acq.tid===G.user&&q.acq.k==='외국인'&&G.day-q.acq.d<=21))return ''; /* 이미 새 외국인이 왔다 */
  const longInj=p.injOut>45; if(!longInj&&!healthy(p))return ''; /* 짧은 부상·휴가: 돌아와서 다시 본다 */
  const h=seasonTotal(p,G.year,'1군'); const bad=!!h&&(p.isP?(h.outs>=90&&pRate(h).era>5.4):(h.pa>=130&&bRate(h).ops<fOpsBar(p,.690))); if(!longInj&&!bad)return '';
  if(!mgrFrepAlts(p,longInj?ovr(p)-5:ovr(p)).length)return ''; return longInj?'inj':'bad'; }
/* 매주: 새 요청을 꺼내고, 진행 중인 요청을 점검한다 */
function mreqWeek(){ const m=G.mgr[G.user]; if(!m||m.interim||staffOff()||G.gameOver||G.unemp)return; mgrFix(m); mreqCheck();
  const mine=mreqs().filter(r=>mreqSame(r,m)),per=period(); const open=mine.filter(r=>r.st==='open'||r.st==='ask'); if(open.length>=2)return;
  const recent=mine.filter(r=>r.day>G.day-28).length; if(recent)return;
  const C=[];
  const tradeT=per==='season'&&tradeOpen()&&tradeDL()-G.day>=MREQ_MIN_DAYS; /* 트레이드 마감 직전에는 트레이드 보강을 조르지 않는다 */
  if(tradeT&&!open.some(r=>r.k==='slot')&&!mine.some(r=>r.k==='slot'&&r.day>G.day-50)){ const rk=slotRanks(G.user); const w0=PSLOTS.filter(k=>k!=='DH').map(k=>({k,r:rk[k].rank})).sort((a,b)=>b.r-a.r)[0]; const wn=w0&&w0.r>=8?mgrSlotNow(G.user,w0.k):null; const w=w0&&{k:w0.k,r:wn?wn.rank:w0.r}; /* 곧 돌아올 주전을 넣은 순위(cafe 12-12) */
    const back=w&&mgrSlotBack(G.user,w.k,rk[w.k].v); /* 그 자리 주전이 곧 돌아오면(부상·대표팀 차출·자매구단 연수·상무 전역 임박) 보강을 조르지 않는다(커뮤니티 11-07·11-16 중견수). 곧 입대할 선수는 답이 아니다 */ if(w&&w.r>=8&&!back)C.push(['slot',w,1.2+(m.ego-50)/60]); }
  if(tradeT&&G.day>G.cal.open+25&&!open.some(r=>r.k==='out')){ const bad=domestic(G.user).filter(p=>{ if(p.ys||p.age<29||!p.e1||!mgrOutFair(p))return false; const h=seasonTotal(p,G.year,'1군'); if(!h)return false; return p.isP?(h.outs>=60&&pRate(h).era>6):(h.pa>=90&&bRate(h).ops<posOpsBar(p,.600)); }).sort((a,b)=>b.sal-a.sal) /* owner 11-29: a good defender at C/SS/2B/CF is not called dead weight for a low OPS */.find(p=>!mine.some(r=>r.k==='out'&&r.data&&r.data.pid===p.id)); if(bad)C.push(['out',bad,.8+(m.disc-50)/80]); }
  if(per==='season'&&foreignDL()-G.day>=MREQ_MIN_DAYS&&!open.some(r=>r.k==='frep')){ const f=foreignOf(G.user).find(p=>mgrFrepWhy(p)); if(f)C.push(['frep',f,1]); }
  if((tradeT||G.fa&&G.fa.open&&!G.fa.closed)&&!open.some(r=>r.k==='fit')&&G.day-(G.mgrFitD??-99)>=50){ const nd=mgrNeedRole(G.user); if(nd)C.push(['fit',nd,1.3+(m.ego-50)/80]); }
  if(G.day>=KD(8,20)&&G.day<KD(9,10)&&!mine.some(r=>r.k==='draft'&&r.y===G.year&&(r.tid==null||r.tid===G.user)))C.push(['draft',null,3]); /* 이직한 구단 감독은 따로 낸다 */
  if(G.fa&&G.fa.open&&!G.fa.closed&&!mine.some(r=>r.k==='fa'&&r.y===G.year))C.push(['fa',null,3]);
  const ready=C.filter(c=>!mreqGate(c[0],c[1]));if(!ready.length||R()>.45)return;C.length=0;C.push(...ready); let x=R()*sum(C.map(c=>Math.max(.2,c[2]))); for(const c of C){ x-=Math.max(.2,c[2]); if(x<=0){ mreqMake(c[0],c[1]); return; } } }
/* 현실적으로 데려오기 어려운 선수: 그 구단 핵심(능력 상위 3명)·프랜차이즈 스타·트레이드 거부권 보유·우리 상한 여유로 감당 못 할 연봉(커뮤니티 피드백 11-07: 다른 구단 간판을 자꾸 요구) */
function mgrUnreal(p){ try{ const top=domestic(p.team).filter(q=>!q.ys).map(ovr).sort((a,b)=>b-a); if(ovr(p)>=(top[2]??99))return true; if(p.ntc||franId(p.team)===p.id)return true; if(p.sal>Math.max(0,capOf(sponSeason())-capPay(G.user))+3000)return true; }catch(e){} return false; }
function mreqMake(k,d){ const m=G.mgr[G.user]; if(mreqGate(k,d))return;const nm=mgrSays(m);
  if(k==='fit'){ G.mgrFitD=G.day; const R0=MROLE[d.k]; const cs=roleCands(G.user,d.k,3).filter(p=>!isAway(p)); if(!cs.length&&!mgrMarketN(p=>roleOk(p,d.k),0,1))return; /* cafe 12-17: nobody in the league or foreign market fits; do not ask */ const ins=roleInside(G.user,d.k); const ty=mgrType(m); const until=period()==='season'?Math.min(G.day+35,tradeDL()):G.day+40; const bk=roleBack(G.user,d.k); /* 다친·차출된 역할 선수도 곧 돌아오면 있는 것으로 센다(없다고 말하지 않는다) */
    const r=mreqAdd('fit',{role:d.k,have:d.have,cands:cs.map(p=>p.id)},until);
    mreqAsk(r,`${nm}: ${R0.l}이(가) 필요합니다`,`"제 야구는 ${ty.n}입니다. 지금 주전 중 ${R0.l}이(가) ${d.have}명뿐입니다${bk?`(곧 돌아올 ${bk}명 포함)`:''}(${R0.tgt}명은 있어야 합니다). ${R0.need}이(가) 좋은 선수를 찾아 주십시오. ${R0.acc}은(는) 감수하겠습니다. 쓰임새는 ${R0.role}입니다."
기준: ${crTxt(d.k)}${cs.length?`\n예: ${cs.map(p=>`${p.name}(${p.team!=null?tshort(p.team):'FA'}, ${posLabel(p)}, ${roleTags(p,d.k)})`).join(' / ')}`:''}\n내부 대안: ${ins?`${ins.name}(${posLabel(ins)}, ${roleTags(ins,d.k)})`:'없음'}. 꼭 이 선수들이 아니어도 조건에 맞는 선수면 됩니다.`,
      [{l:'맞는 선수를 찾아보겠다',fx:`${dmd(until)}까지 조건에 맞는 선수를 데려오면 감독과 사이가 좋아지고, 감독은 그 선수를 원하는 자리에 씁니다. 못 하면 감독이 실망합니다.`},{l:'지금 선수로 간다',fx:`감독 관계 악화.`}],1,cs[0]?cs[0].id:null); return; }
  if(k==='slot'){ if(G.day-(G.mgrReqD??-99)<45)return; G.mgrReqD=G.day; const sk=d.k; const cur=slotRanks(G.user)[sk]; const rv=cur.v;
    const cands=Object.values(G.players).filter(p=>p.team!=null&&p.team!==G.user&&!p.foreign&&!p.ys&&!(p.joinY>G.year)&&pSlot(p)===sk&&ovr(p)>=rv+4&&healthy(p)&&!isAway(p)&&!mgrLeaving(p,60)&&!mgrUnreal(p)).sort((a,b)=>(ovr(b)+mgrFitB(G.user,b)*3)-(ovr(a)+mgrFitB(G.user,a)*3)).slice(0,8); /* 같은 자리라도 감독 야구에 맞는 선수를 먼저 */
    if(!cands.length&&!mgrMarketN(p=>pSlot(p)===sk,rv+4,1))return; /* cafe 12-17: no realistic upgrade anywhere (other clubs minus their core, FA, unsigned, foreign market) */ const t=cands.find(p=>{ try{ return findPackages(p.id).length>0; }catch(e){ return false; } })||null; const until=Math.min(G.day+30,tradeDL());
    const r=mreqAdd('slot',{sk,rank:d.r,v:rv,target:t?t.id:null},until);
    mreqAsk(r,`${nm}: ${SLOTK[sk]} 보강 요청`,`"${SLOTK[sk]} 자리가 리그 ${d.r}위입니다. 이대로는 버티기 어렵습니다.${t?` ${tname(t.team)}의 ${t.name}(${posLabel(t)}, ${t.age}세) 같은 선수가 필요합니다.`:''}" ${dmd(until)}까지 ${SLOTK[sk]}을(를) 보강해 달라고 합니다.`,
      [{l:'알겠다, 보강하겠다',fx:`${dmd(until)}까지 ${SLOTK[sk]} 자리에 지금보다 나은 선수를 데려오면 감독과 사이가 좋아집니다. 못 하면 감독이 크게 실망합니다.`},{l:'지금 전력으로 간다',fx:`감독 관계 악화.`}],1,t?t.id:null); return; }
  if(k==='out'){ const p=d; const h=seasonTotal(p,G.year,'1군'); const r=mreqAdd('out',{pid:p.id},G.day+30);
    mreqAsk(r,`${nm}: ${p.name} 정리 요청`,`"${p.name}은(는) ${statLine(h,p)}입니다. 엔트리 한 자리가 아깝습니다. 정리하고 그 자리를 다른 선수에게 주고 싶습니다." 연봉 ${money(p.sal)}${p.faC?` · 잔여 ${p.yrs}년`:''}.`,
      [{l:'트레이드 매물로 내놓는다',fx:'30일 안에 내보내면 감독 관계 개선. 매물로 내놓기만 해도 감독은 일단 받아들입니다.'},{l:'방출한다',fx:`바로 정리합니다. ${relCost(p).tot?`방출 정산 ${money(relCost(p).tot)}을 지급합니다(당해 잔여 연봉${relCost(p).fut||relCost(p).next?' + 향후 확정 보장액의 80%':''}). `:''}감독 관계 개선, 선수단 분위기 조금 하락.`},{l:'2군으로 내린다',fx:'1군에서 말소합니다(계약은 그대로 두고 엔트리만 정리). 감독 관계 조금 개선, 선수 기분 조금 하락.'},{l:'더 기회를 준다',fx:`감독 관계 악화. 선수 기분은 오릅니다.`}],3,p.id); return; }
  if(k==='frep'){ const p=d; const why=mgrFrepWhy(p); const mk=mgrFrepAlts(p,ovr(p)-5).slice(0,2); const alt=(G.fwatch||[]).map(w=>G.players[w.id]).filter(q=>q&&q.team==null&&q.isP===p.isP&&q.foreign===p.foreign); const dl=foreignDL(); const r=mreqAdd('frep',{pid:p.id,foreign:p.foreign},Math.min(G.day+21,dl)); r.an=G.acqSeq||0; const left=Math.max(0,r.until-G.day); /* 기한: 21일과 외국인 등록 마감 중 빠른 날 */
    mreqAsk(r,`${nm}: 외국인 ${p.name} 교체 요청`,`"${why==='inj'?`${p.name}이(가) 부상으로 ${p.injOut}일은 더 빠집니다. 기다릴 수가 없으니 바꿔 주십시오.`:`${p.name}로는 안 됩니다. 시즌을 포기할 수 없으니 바꿔 주십시오.`}"${alt.length?` 관찰 명단의 ${alt.map(q=>q.name).join(', ')}을(를) 언급합니다.`:mk.length?` 시장의 ${mk.map(q=>q.name).join(', ')} 같은 선수를 언급합니다.`:' 관찰 명단에 같은 유형 후보가 없습니다.'}`,
      [{l:'교체를 추진한다',fx:`${dmd(r.until)}까지(${left}일${r.until===dl?', 외국인 등록 마감':''}) 기존 선수를 내보내고 새 외국인을 데려오면 감독과 사이가 좋아집니다. 못 하면 감독이 실망합니다. 내보내기만 하고 새 외국인을 데려오지 않으면 고마워하지 않습니다.`},{l:'좀 더 지켜본다',fx:'감독 관계 악화.'}],1,p.id); return; }
  if(k==='fa'){ const rk=slotRanks(G.user); const hz=Math.max(45,dnum(G.year+(dobj(G.day).m>=10?1:0),3,25)-G.day); const weak=PSLOTS.filter(s=>s!=='DH'&&rk[s].rank>=7&&!mgrSlotBack(G.user,s,rk[s].v,hz)) /* 개막 전에 돌아올 주전(전역·재활)이 있는 자리는 약점으로 보지 않는다 */.sort((a,b)=>rk[b].rank-rk[a].rank).slice(0,3);
    const capRoom=capOf(sponSeason())-capPayNext(G.user); /* 연봉 상한 여유 안에서 잡을 수 있는 FA만 요청(커뮤니티 피드백 11-07: 돈만 보고 상한을 넘는 FA를 요구) */
    const pool=G.fa.pool.map(id=>G.players[id]).filter(p=>mreqFaReady(p)&&!mgrLeaving(p,hz+30)&&p.team==null&&weak.includes(pSlot(p))&&!faOutBlocked(G.user,p)&&!(p.relBan&&p.relBan[G.user]>G.day)&&p.ask&&p.ask.annual<=capRoom).sort((a,b)=>ovr(b)-ovr(a)); const p=pool[0]; if(!p)return;
    const o=dobj(G.day); const close=o.m<=2?KD(1,23):dnum(G.year+1,1,23); if(!G.fa||G.fa.closed||close-G.day<7)return;
    const r=mreqAdd('fa',{pid:p.id},Math.min(close,G.day+21)); const b=budget();
    mreqAsk(r,`${nm}: FA ${p.name} 영입 요청`,`"${SLOTK[pSlot(p)]}이(가) 우리 약점입니다. FA ${p.name}(${posLabel(p)}, ${p.age}세)만 잡아 주시면 내년은 다르게 싸울 수 있습니다." 선수 요구는 ${p.ask.years}년 연 ${money(p.ask.annual)}, 우리 예산 여유는 ${money(b.roomGoal)}, 연봉 상한 여유는 ${money(capRoom)}입니다.`,
      [{l:'영입에 나서겠다',fx:`${dmd(r.until)}까지 잡으면 감독과 사이가 크게 좋아집니다. 다른 팀에 뺏기거나 기한을 넘기면 감독이 실망합니다.`},{l:'예산상 어렵다',fx:'감독 관계 조금 악화. 감독도 사정은 압니다.'}],1,p.id); return; }
  if(k==='draft'){ const hz=dnum(G.year+1,3,25)-G.day; const ps=Object.values(G.players).filter(p=>p.team===G.user&&!(p.joinY>G.year+1)&&(p.joinY>G.year||mgrBackIn(p)<=hz)&&!mgrLeaving(p,hz)); /* 드래프트는 내년 전력: 내년 봄까지 전역·복귀할 선수는 세고, 그 전에 입대할 선수는 뺀다 */ const pit=ps.filter(p=>p.isP).length; const C=ps.filter(p=>p.pos==='C'&&!p.isP).length; const rk=slotRanks(G.user);
    let pol=m.youth>=62?'HS':teamCtx(team(G.user)).contend?'COL':'HS'; if(pit<15||rk.SP.rank>=7)pol='P'; else if(C<3||rk.C.rank>=8)pol='C'; else if(['2B','SS','3B'].some(s=>rk[s].rank>=8))pol='IF'; else if(['LF','CF','RF'].some(s=>rk[s].rank>=8))pol='OF';
    const why={P:`투수가 ${pit}명뿐이고 선발진이 리그 ${rk.SP.rank}위입니다`,C:`포수가 ${C}명이고 포수 자리가 리그 ${rk.C.rank}위입니다`,IF:'내야가 약합니다',OF:'외야가 약합니다',HS:'당장보다 몇 년 뒤를 봐야 합니다',COL:'바로 쓸 선수가 필요합니다'}[pol];
    const r=mreqAdd('draft',{pol},G.cal.draft+1);
    mreqAsk(r,`${nm}: 드래프트는 ${DPOL[pol]}(으)로`,`"${why}. 이번 드래프트는 ${DPOL[pol]}(으)로 가 주셨으면 합니다." 스카우트팀 판단과는 다를 수 있습니다.`,
      [{l:'감독 의견대로 간다',fx:`드래프트 화면에 "감독 추천" 표시가 붙습니다. 4라운드 안에서 이 기조 선수를 뽑으면 감독 관계 개선.`},{l:'스카우트 판단을 따른다',fx:'감독 관계 조금 악화. 감독은 크게 개의치 않습니다.'}],0); return; } }
/* 감독이 바뀌면 전임 감독이 보낸 미응답 요청을 끝낸다(소식은 기록으로 남고 결정 버튼만 사라진다) */
function mreqCloseOld(){ const m=G.mgr[G.user]; const mid=m&&!m.interim?m.id:null; if(G.dirFr&&G.dirFr.mid!==mid)G.dirFr=null; /* 지시 충돌 횟수도 감독마다 */ const end=e=>mreqEndEvent(e,'요청한 감독이 팀을 떠나 이 요청은 끝났습니다.');
  for(const r of mreqs())if((r.st==='ask'||r.st==='open')&&r.mid!==mid){ r.st='void'; const e=(G.evs||[]).find(x=>x.k==='mreq'&&!x.done&&x.data&&x.data.rid===r.id); if(e)end(e); } /* 수락해 진행 중인 요청도 전임 감독 것(검수 11-09m: 전임 정리 요청을 새 감독 요청처럼 처리) */
  for(const e of (G.evs||[]))if(e.k==='mpick'&&!e.done&&(e.data||{}).mid!==mid)end(e); }
/* 감독이 이 선수를 정리하고 싶어 하는지(피드백 11-18): 지금 감독이 45일 안에 정리 요청을 했으면(대기·수락·거절·기한 넘김 모두) 그 뜻은 그대로다.
 정리 요청 메일·주간 회의 안건·엔트리 말소 건의가 모두 이 판정으로 감독 반응을 정한다: 감독이 원한 쪽(말소·방출)을 고르면 관계가 떨어지지 않는다 */
const MGR_OUT_WIN=45;
function mgrOutReq(p){ const m=G.mgr[G.user]; if(!p||!m||m.interim||p.team!==G.user)return null; return mreqs().find(r=>r.k==='out'&&r.data&&r.data.pid===p.id&&(r.mid==null||r.mid===m.id)&&(r.tid==null||r.tid===G.user)&&['ask','open','no','half'].includes(r.st)&&G.day-(r.day??G.day)<=MGR_OUT_WIN)||null; }
/* 감독이 정리를 원하던 선수를 정리했다: 요청을 끝내고(대기 중인 요청 결정도 닫는다) 관계를 올린다. how: down(말소)·rel(방출) */
function mgrOutGrant(p,how){ const m=G.mgr[G.user];if(!m||m.interim||!p||p.team!==G.user)return 0;const ids=new Set();for(const r of mreqs())if(r.k==='out'&&r.data&&r.data.pid===p.id&&mreqSame(r,m)&&G.day-(r.day??G.day)<=MGR_OUT_WIN&&['ask','open','no','half'].includes(r.st)){r.st='done';r.end=G.day;ids.add(r.id);}if(!ids.size)return 0;
  for(const e of G.evs||[])if(e.k==='mreq'&&!e.done&&e.data&&ids.has(e.data.rid))mreqEndEvent(e,how==='rel'?'요청한 선수 방출을 완료했습니다.':'요청한 선수 말소를 완료했습니다.');const d=how==='rel'?4:2;m.rel=clamp(m.rel+d,0,100);return d;}
/* 감독 요청을 비서가 맡았을 때(구단주 결정 11-21, 카페 야구화이팅): 비용 없는 요청은 수락, 돈·선수 이동·계약·다른 구단 선수가 걸린 요청은 단장 대신 약속하지 않고 기본안.
   요청 종류 · 수락하면 · 분류
   fit   역할 선수 영입 약속(트레이드·FA로 데려와야 함)        비용
   slot  약한 자리 보강 약속(트레이드로 다른 구단 선수)         비용
   out   부진 선수 정리(매물·방출·말소 = 선수 이동, 방출 정산금) 비용
   frep  외국인 교체 약속(방출·새 계약)                         비용
   fa    FA 영입 약속(연봉·계약)                                비용
   draft 드래프트 기조를 감독 의견대로(표시만, 돈·이동 없음)     무비용 → 수락
   mpick 감독이 미는 선수 함께 밀어주기(EVH.mpick, 돈·이동 없음) 무비용 → 수락
   사용자 구단 비서 전용(AI 구단은 99_ai_parity 기준). 난수 없음 */
const MREQ_FREE=new Set(['draft']);
function mreqDelegWhy(e,i){ const r=(G.mreq||[]).find(x=>x.id===(e.data&&e.data.rid)); const free=!!r&&MREQ_FREE.has(r.k); const l=(e.opts[i]||{}).l||'';
  return free&&i===0?'비서: 비용 없는 요청이라 수락했습니다.':`비서: 돈이나 선수 이동이 드는 요청이라 단장 대신 약속하지 않고 "${l}"(으)로 답했습니다. 직접 답하면 감독 관계를 챙길 수 있습니다.`; }
EVH.mreq={ canAuto:true,autoPick(e){ const r=(G.mreq||[]).find(x=>x.id===(e.data&&e.data.rid)); return r&&MREQ_FREE.has(r.k)?0:e.def; },autoWhy:mreqDelegWhy,can(e,i){const r=(G.mreq||[]).find(x=>x.id===e.data.rid),m=G.mgr[G.user];return r&&r.st==='ask'&&mreqSame(r,m)&&r.k==='out'&&i===2?entryDownWhy(G.players[r.data.pid]):'';},pick(e,i){ const r=mreqs().find(x=>x.id===e.data.rid); const m=G.mgr[G.user]; if(!r||!m)return ''; if((r.mid!=null&&r.mid!==m.id)||(r.tid!=null&&r.tid!==G.user)){ r.st='void'; return '요청한 감독·구단이 달라 이 요청은 끝났습니다. 아무것도 바꾸지 않았습니다.'; }if(r.st!=='ask')return '이미 처리한 감독 요청입니다.';const gate=mreqGate(r.k,r.data,r);if(gate){r.st='void';return gate+' 감독 관계 변화는 없습니다.';} /* 응답 때도 요청한 감독인지 다시 본다 */ const L=e.opts.length;
    const neg=d=>{ m.rel=clamp(m.rel-d,0,100); return `감독 관계 악화.`; };
    if(r.k==='fit'){ if(i===0){ r.st='open'; return `${dmd(r.until)}까지 ${MROLE[r.data.role].l}을(를) 찾기로 했습니다.`; } r.st='no'; return neg(m.ego>=70?4:2); }
    if(r.k==='slot'){ if(i===0){ r.st='open'; return `${dmd(r.until)}까지 ${SLOTK[r.data.sk]} 보강을 약속했습니다.`; } r.st='no'; return neg(m.ego>=70?5:3); }
    if(r.k==='out'){ const p=G.players[r.data.pid]; if(!p||p.team!==G.user){ r.st='done'; return ''; }
      if(i===0){r.until=Math.min(r.until,tradeDL()); p.listed=true; p.mor=clamp((p.mor??60)-4,0,100); r.st='open'; m.rel=clamp(m.rel+1,0,100); return `${p.name}을(를) 트레이드 매물로 내놓았습니다. 감독 관계 조금 개선.`; }
      if(i===1){ const nm=p.name; r.st='no'; mgrOutGrant(p,'rel'); releasePlayer(p.id); for(const q of playersOf(G.user))q.mor=clamp((q.mor??60)-1,0,100); return `${nm}을(를) 방출했습니다. 감독 관계 개선.`; }
      if(i===2){const why=entryDownWhy(p);if(why)return why;r.st='no';mgrOutGrant(p,'down'); p.mor=clamp((p.mor??60)-2,0,100); if(p.e1){ p.e1=false; p.downDay=G.day; try{ entryManage(G.user,false,true,[p]); }catch(e){} } return `${p.name}을(를) 2군으로 내렸습니다(${dmd(G.day+10)}부터 재등록 가능). 감독 관계 조금 개선.`; } /* 감독이 정리를 요청한 선수는 말소로도 요청을 들어준다(카페 11-08) */
      r.st='no'; p.mor=clamp((p.mor??60)+5,0,100); return `${p.name}에게 기회를 더 줍니다. 기분 상승. `+neg(m.ego>=70?5:3); }
    if(r.k==='frep'){ if(i===0){ r.st='open'; return `${dmd(r.until)}까지 교체를 추진합니다(기존 선수 정리 + 새 외국인 영입). 외국인 시장과 관찰 명단을 확인하세요.`; } r.st='no'; return neg(3); }
    if(r.k==='fa'){ if(i===0){ r.st='open'; return 'FA 협상에 나섭니다.'; } r.st='no'; return neg(2); }
    if(r.k==='draft'){ if(i===0){ r.st='open'; G.draftPol={y:G.year,k:r.data.pol,tid:G.user,mid:m.id}; return `드래프트 기조: ${DPOL[r.data.pol]}.`; } r.st='no'; if(draftPolK())G.draftPol=null; /* 다른 구단 기조는 건드리지 않는다 */ return neg(1); }
    return ''; } };
/* 약속을 지켰는지 */
function mreqCheck(){ const m=G.mgr[G.user]; if(!m)return; for(const r of mreqs()){ if(r.st!=='open')continue; if((r.mid!=null&&r.mid!==m.id)||(r.tid!=null&&r.tid!==G.user)){ r.st='void'; continue; } /* 그 감독·그 구단과 한 약속 */ let ok=false, fail=false;
    if(r.k==='fit'){ const got=Object.values(G.players).some(p=>mreqAcquired(p,r)&&mgrReinforceReady(p)&&roleOk(p,r.data.role)); G._rg=null; ok=got||(G.day<=r.until&&roleGap(G.user,r.data.role)===0); if(!ok&&G.day>r.until)fail=true; }
    else if(r.k==='slot'){ const cur=slotRanks(G.user)[r.data.sk]; const tg=r.data.target&&G.players[r.data.target]; const got=tg&&mreqAcquired(tg,r)&&mgrReinforceReady(tg); const sk=r.data.sk, fits=p=>sk==='SP'||sk==='RP'?p.isP&&pSlot(p)===sk:!p.isP&&(p.pos===sk||subsOf(p).includes(sk)); const AQ=Object.values(G.players).filter(p=>mreqAcquired(p,r)&&mgrReinforceReady(p)&&fits(p)); const acq=AQ.length>0; ok=!!(got&&fits(tg))||(acq&&(cur.v>r.data.v||AQ.some(p=>ovr(p)>=r.data.v))); /* 그 자리 선수를 데려왔고 그 자리가 나아졌거나 데려온 선수가 지금 주전급이면 약속을 지킨 것(사용자 피드백 11-06: 보강했는데 안 됐다고 함) */ /* 요청한 자리의 선수를 데려와야 약속을 지킨 것(검수 11-05: 선발 요청을 야수 영입으로 충족) */ if(!ok&&G.day>r.until)fail=true; }
    else if(r.k==='out'){ const p=G.players[r.data.pid]; ok=!p||p.team!==G.user; if(!ok&&G.day>r.until){ r.st='half'; continue; } }
    else if(r.k==='frep'){ const s=fRepState(r.data.pid,r.an,r.day,r.until,r.data.foreign); ok=s.ok&&foreignOf(G.user).some(p=>mreqAcquired(p,r)&&!p.ftmp&&(!r.data.foreign||p.foreign===r.data.foreign)&&mgrReinforceReady(p)); if(s.out&&!s.inn&&!r.outD){ r.outD=G.day; } if(!ok&&G.day>r.until){ if(s.out){ r.st='half'; r.end=G.day; mail('감독실',`${m.name} 감독: 정리는 됐는데 빈자리가 남았습니다`,`외국인 교체 요청 중 기존 선수 정리는 끝났지만 새 선수가 오지 않았습니다. 감독 관계 변화 없음.`,{kind:'감독'}); continue; } fail=true; } } /* 내보내기만 하면 '정리 완료', 새 외국인까지 와야 '교체 완료'. 수락 후 다른 선수에 교체 횟수를 쓰는 것으로 기존 약속을 지우지는 않는다 */
    else if(r.k==='fa'){ const p=G.players[r.data.pid]; const signed=(G.fa&&G.fa.results||[]).some(x=>x.id===r.data.pid&&x.to===G.user&&x.day>=r.day&&x.day<=r.until);ok=p&&p.team===G.user&&(mreqAcquired(p,r)||signed)&&mreqFaReady(p); if(!ok&&(p&&p.team!=null&&p.team!==G.user||G.fa&&G.fa.closed||G.day>r.until))fail=true; } /* 요청 화면의 기한까지(검수 11-09m) */
    else if(r.k==='draft'){ if(G.draft&&G.draft.done&&G.draft.y===G.year){ const mine=G.draft.picks.filter(x=>x.tid===G.user&&x.pid>0&&x.rd<=4) /* cafe 12-05 (뉴비곰): 2 rounds rarely had a fitting high-upside player; rounds 1-4 count */.map(x=>G.players[x.pid]).filter(Boolean); ok=mine.some(p=>draftFit(p,r.data.pol)); fail=!ok; } }
    const gain={fit:5,slot:6,out:4,frep:5,fa:7,draft:4}[r.k], loss={fit:3,slot:5,out:0,frep:4,fa:4,draft:1}[r.k];
    if(ok){ r.st='done'; r.end=G.day; m.rel=clamp(m.rel+gain,0,100); mail('감독실',`${m.name} 감독: "고맙습니다"`,`${MREQK[r.k]}을(를) 들어주셨습니다. 감독 관계 개선.${r.k==='slot'||r.k==='fa'?' 선수단 분위기도 좋아졌습니다.':''}`,{kind:'감독'}); if(r.k==='slot'||r.k==='fa'){ if(!G.form||G.day>G.form.until)G.form={until:G.day+10,b:.4}; } }
    else if(fail){ r.st='fail'; r.end=G.day; m.rel=clamp(m.rel-loss,0,100); if(loss)mail('감독실',`${m.name} 감독: "약속은 어떻게 된 겁니까"`,`${MREQK[r.k]}이(가) 지켜지지 않았습니다. 감독 관계 악화.`,{kind:'감독',imp:true}); } } }

/* ===== 구단주와의 소통: 단장이 돈을 요청하고, 구단주가 먼저 주문하기도 한다 ===== */
/* 지원금 기록: 받는 순간의 영입 순번(an)을 함께 남긴다(그 뒤 영입만 '목적대로 씀') */
function grantAdd(g){ if(g&&g.an==null)g.an=G.acqSeq||0; if(g&&g.tid==null)g.tid=G.user; /* 어느 구단 구단주에게 받은 지원인지 */ grants().unshift(g); }
function grants(){ const L=G.grants=G.grants||[]; for(const g of L)if(g.an==null)g.an=G.acqSeq||0; return L; } /* an: 지원금을 받을 때까지의 영입 순번(그 뒤 영입만 '목적대로 씀'으로 센다) */
function grantAmt(y){ return sum(grants().filter(g=>g.y===(y??G.year)&&g.ok&&g.st!=='void'&&(g.tid==null||g.tid===G.user)).map(g=>g.amt)); } /* 지금 구단이 받은 것만(이직 전 구단 지원금 제외, 검수 11-08) */
/* 구단주 자금 요청 달력(우리·AI 같은 규칙, 공략 방지): 한 시즌(sponSeason) 3번까지, 지난 요청 뒤 45일은 쉰다 */
const OWN_ASK_N=3, OWN_ASK_GAP=45;
function ownAskGate(L,sy){ L=(L||[]).filter(g=>g&&g.d!=null); if(L.filter(g=>g.y===sy).length>=OWN_ASK_N)return 'season'; const last=Math.max(-1e9,...L.map(g=>g.d)); return G.day-last<OWN_ASK_GAP?'gap':''; }
function ownAskMine(){ return grants().filter(g=>g.by==='gm'&&(g.tid==null||g.tid===G.user)); }
function ownAskLeft(){ return ownAskGate(ownAskMine(),sponSeason())?0:1; } /* 이직하면 새 구단주에게는 처음 요청 */
function ownAskNote(){ const k=ownAskGate(ownAskMine(),sponSeason()); return k==='season'?'이번 시즌 요청은 다 했습니다. 다음 시즌에 다시 요청할 수 있습니다.':k==='gap'?'얼마 전에 요청했습니다. 시간을 두고 다시 요청할 수 있습니다.':''; }
/* 성사 가능성: 신뢰, 구단주 성향, 순위, 목적 */
function ownOdds(amt,pur){ return ownOddsT(G.user,amt,pur); }
/* 어느 구단 단장이든 같은 승인 식(사용자 11-13: AI 단장도 구단주에게 자금을 요청한다). 우리 구단만 쓰는 몫: 예산 외 수입 여유·구단주 동석 친밀도 */
function ownOddsT(tid,amt,pur){ const t=team(tid); if(t.indie)return 0; const me=tid===G.user&&!G.unemp; const ow=t.owner; const rk=raceEq(tid,me?uRank():rankNowT(tid)); /* two leagues: league place on the 10-club scale (plan stage 2) */ let p=.35+(t.trust-50)/80;
  const contend=rk<=5||teamCtx(t).contend; if(ow==='win')p+=contend?.2:-.05; if(ow==='profit')p-=.18; if(austOn(t)?.strict)p-=.1; if(ow==='pr')p+=.05;
  if(pur&&(pur.k==='fa'||pur.k==='keep')){ const q=G.players[pur.pid]; if(q){ if(ovr(q)>=62)p+=ow==='pr'?.2:.1; } p+=.08; } /* 12-18: 내부 FA 잔류 weighs like an FA signing */ if(pur&&pur.k==='frep')p+=.05;
  if(me){ const ex=budgetExtra(); if(ex>0)p+=clamp(ex/Math.max(500,amt),0,1)*.2; } /* 예상보다 수입이 늘었으면(관중·광고) 구단주도 더 내줄 여유가 있다 */
  p-=Math.max(0,amt-1000)/4000; const asked=me?grants().filter(g=>g.y===sponSeason()&&g.by==='gm'&&(g.tid==null||g.tid===G.user)).length:(t.ownAsk||[]).filter(g=>g.y===sponSeason()).length; p-=asked*.08; if(me)p+=cwRapMod(); /* 구단주·사장 친밀도(동석 관람) */ return clamp(p,.03,.92); }
function rankNowT(tid){ try{ const i=standingsNow().findIndex(x=>x.tid===tid); return i>=0?i+1:5; }catch(e){ return 5; } }
function oddsShort(p){ return p>=.7?'가능성 높음':p>=.45?'반반':p>=.25?'가능성 낮음':'거의 어려움'; }
function oddsTxt(p){ return p>=.7?'받아들일 가능성이 큽니다':p>=.45?'반반입니다':p>=.25?'쉽지 않습니다':'거의 어렵습니다'; }
/* w: 사유를 고른 요청(ownWhy 결과). 승인 확률·목적·구단주 대답이 사유에 따라 정해진다. 없으면 예전 방식(면담·동석 관람) */
/* 화면 '가능성'과 실제 승인 확률을 같은 계산으로(사용자 제보 11-15: '가능성 높음'인데 계속 반려) */
function ownAskP(amt,pur,w){ const rec=grants().filter(g=>g.by==='gm'&&(g.tid==null||g.tid===G.user)&&G.day-(g.d||0)<=120).length; const base=(w?w.p:ownOdds(amt,pur))*(HARD()?.75:SOFT()?1.15:1)*Math.pow(.85,rec)*(amt>=2000?.9:1); return mgrOffice.bonus(G.user,pur,base); }
function ownerAsk(amt,pur,w){ const t=team(G.user); if(t.indie)return '독립구단이라 모기업 지원이 없습니다. 스폰서와 자체 수익으로 운영합니다.'; if(pur&&pur.k==='frep'&&G.day>foreignDL())return '외국인 등록 마감이 지나 교체 자금을 요청할 수 없습니다.'; if(pur&&pur.k==='fa'){ const q=G.players[pur.pid]; const why=faSupportTargetWhy(q); if(why)return '지금 계약할 수 있는 FA가 아니라 영입 자금을 요청할 수 없습니다. '+why; } if(pur&&pur.k==='keep'){ const q=G.players[pur.pid]; const why=keepWhyNot(q); if(why)return '잔류 자금을 요청할 수 없습니다. '+why; pur=keepPur(q); } /* 시장이 닫혔거나 외부 FA 한도를 채운 선수(검수 11-09zzd) */ /* 이행할 수 없는 요청은 받지 않는다(검수 11-08) */ if(!ownAskLeft())return ownAskNote(); if(w&&w.block)return w.block;
  /* 자주·크게 요청할수록 더 자주 거절한다(설문 11-12: 좋은 구단주는 너무 쉽게 내준다): 최근 120일 요청 1건마다 ×0.85, 2천만 원 단위 이상 큰 요청 ×0.9 */ const rec=grants().filter(g=>g.by==='gm'&&(g.tid==null||g.tid===G.user)&&G.day-(g.d||0)<=120).length;
  const p=ownAskP(amt,pur,w); /* 하드 모드: 구단주 승인이 더 어렵다 */ const ok=R()<p; const B=bossOf(G.user); const o=dobj(G.day); const g={y:sponSeason(),mk:o.y*100+o.m,d:G.day,amt,pur:pur||null,ok,by:'gm', /* y: 이 돈이 들어가는 시즌(겨울 승인분은 다음 시즌, 검수 11-08) */st:ok?'open':'no',until:pur&&pur.k==='fa'?grantFaEnd():pur&&pur.k==='keep'?keepUntil(G.players[pur.pid]):pur&&pur.k==='frep'?Math.min(G.day+30,foreignDL()):pur&&(pur.k==='boost'||pur.k==='fac')?(w&&w.until):null};
  const help=mgrOffice.used(G.user,pur,ok); if(help)g.mgrPoints=help.points; if(w)g.why=w.k; grantAdd(g); if(G.grants.length>40)G.grants.length=40; const what=w?`${OWN_WHY[w.k].l} 자금${pur&&(pur.k==='fa'||pur.k==='frep'||pur.k==='keep')?`(${G.players[pur.pid]?.name||''})`:''}`:pur?pur.k==='fa'?`FA ${G.players[pur.pid]?.name||''} 영입 자금`:pur.k==='keep'?`${G.players[pur.pid]?.name||''} 잔류 자금`:pur.k==='frep'?'외국인 교체 자금':'운영 자금':'운영비 증액';
  const say=w?(ok?w.lineOk:w.lineNo):null; if(w)w.said=say;
  if(ok){ const dst=grantPay(amt,pur,w&&w.k,g); if(!pur)g.st='done'; mail('구단주실',`구단주 승인: ${what} ${money(amt)}`,`${B.own.name} 구단주가 ${what} ${money(amt)}을(를) 승인했습니다.${say?` "${say}"`:''} ${pur?pur.k==='fac'?'두 달 안에 공사를 시작하지 않으면 돌려받습니다. ':pur.k==='keep'?`${dmd(g.until)}까지 이 선수와 재계약하지 못하면 돌려받고 신뢰가 깎입니다. `:'목적대로 쓰지 않으면 신뢰가 깎입니다. ':''}${dst.b>0?`${g.y>G.year?`${g.y}시즌`:'올해'} 모기업 지원 한도와 구단주 목표가 ${money(dst.b)}만큼 늘었습니다. `:''}${dst.mail}`,{kind:'구단주'}); return `승인됐습니다. ${what} ${money(amt)}(${dst.l}).`; }
  t.trust=clamp(t.trust-1,0,100); { const sj=`구단주 반려: ${what}`, bd=`${B.own.name} 구단주가 요청을 반려했습니다. "${say||(t.owner==='profit'?'지금 적자부터 줄이세요.':t.owner==='win'?'성적으로 먼저 증명하세요.':'지금은 때가 아닙니다.')}" 구단주 신뢰 조금 하락.`; if(!ownPushOffer({k:'fund',amt},sj,bd,g))mail('구단주실',sj,bd,{kind:'구단주'}); } /* 7일 안에 다시 설득하기(94_owner_push) */ return `반려됐습니다. 구단주 신뢰 조금 하락.`; }
/* ===== 사유를 들고 가는 자금 요청: 사유 × 상황(구단주 성향·신뢰·순위·시기·재정·지난 지원의 결과)으로 확률과 대답이 달라진다 ===== */
const OWN_WHY={fa:{l:'FA 영입',d:'FA 시장에서 데려올 선수 몫'},frep:{l:'외국인 교체',d:'부진한 외국인을 바꿀 돈'},fac:{l:'시설 투자',d:'훈련·구장 시설에 쓸 돈'},dev:{l:'육성·스카우트',d:'2군·스카우트에 쓸 돈. 금액이 작다'},push:{l:'우승 도전 보강',d:'트레이드·외국인으로 당장 전력을 채울 돈'},deficit:{l:'재정 적자 메우기',d:'구멍 난 살림을 메울 돈. 승인되면 보유 현금에 바로 들어간다'},keep:{l:'내부 FA 잔류',d:'우리 FA·연장 대상 선수를 붙잡을 돈. 그 선수 요구 연봉만큼, 영입 예산에 들어간다'}};
const OWN_AMT={fac:[1000,2000,3000],dev:[500,1000,1500],push:[1000,2000,3000],deficit:[1000,2000,3000],fa:[1000,2000,3000]};
function ownWhyFA(){
  if(!G.fa?.open||G.fa.closed)return [];
  const top=G.fa.pool.map(id=>G.players[id]).filter(p=>!faSupportTargetWhy(p)).sort((a,c)=>ovr(c)-ovr(a)).slice(0,3);
  // Keep the agreed player selectable alongside the three suggested targets.
  const deal=mgrOffice.active(G.user);
  if(deal?.k==='fa'&&!top.some(p=>p.id===deal.pid))top.push(G.players[deal.pid]);
  return top;
}
function ownWhyBadF(){ return foreignOf(G.user).filter(p=>{ const h=seasonTotal(p,G.year,'1군'); return h&&(p.isP?(h.outs>=60&&pRate(h).era>5):(h.pa>=100&&bRate(h).ops<fOpsBar(p,.700))); }); }
/* owner 12-18 (cafe peppsi): 내부 FA 잔류 자금. Targets: our own FA still unsigned in the market (until the market's grant deadline), or before the market
   a player of ours we can still extend (canExtend/extWhy) who becomes FA this winter or is a core player. Amount = his current demand (FA ask, or the
   extension demand for a usual term): a stable figure the screen shows, unlike the offer gap, which is 0 before any offer. The money goes to the 영입 예산
   (b3GrantKind 's'): an own-FA signing (faFundsCheck) and an extension (offerExtension0, b3RenewChange + bonus) both spend it. Deadline: grantFaEnd()
   in the market, otherwise 60 days but before the FA assessment day. Unused money is returned and trust drops (grantCheck). AI: 99_ai_parity aiOwnerAsk 'keep'. No RNG here. */
const KEEP_CORE_O=58, KEEP_DAYS=60;
function keepMkt(p,tid=G.user){ return !!(p&&G.fa&&G.fa.open&&!G.fa.closed&&p.team==null&&p.faFrom===tid&&p.ask&&(G.fa.pool||[]).includes(p.id)); }
function keepUp(p){ try{ const u=faUpcoming(p)[0]; return !!(u&&(u.sure||u.why!=='svc')); }catch(e){ return false; } }
function keepWhyNot(p){ if(G.unemp)return '단장으로 재임 중일 때 요청할 수 있습니다.'; if(!p)return '선수가 없습니다.'; if(team(G.user).indie)return '독립구단이라 모기업 지원이 없습니다.';
  if(keepMkt(p))return faSupportTargetWhy(p)||'';
  if(p.team!==G.user)return p.team==null&&p.faFrom===G.user?'FA 시장이 열려 있을 때만 원소속 FA 잔류 자금을 요청할 수 있습니다.':'우리 구단 선수만 잔류 자금을 요청할 수 있습니다.';
  const e=extWhy(p); if(e)return e;
  if(ovr(p)<KEEP_CORE_O&&!keepUp(p))return '이번 겨울 FA가 되는 선수나 핵심 선수만 잔류 자금을 요청할 수 있습니다.';
  return ''; }
function keepYears(p){ return Math.max(extMinY(p)||1,p.age<=29?4:p.age<=32?3:2); }
function keepAmt(p){ if(!p)return 0; if(p.team==null&&p.ask)return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),p.ask.annual))); let d=0; try{ d=keepQuiet(()=>extDemandAll(p,keepYears(p))); }catch(e){} return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),d||p.sal||0))); }
/* the extension demand reads the winter FA mood; in season that draw (faMktOf, main R()) may not exist yet. Preview it on a side stream and put the
   world back (mood record, market caches), so looking at the list never changes the game */
function keepQuiet(fn){ const n=o=>o?Object.keys(o).length:-1, a=G.faMkR, b=G.faMkt, na=n(a), nb=n(b), A=a?{...a}:null, B=b?{...b}:null;
  try{ return withRng(rngHash('keepAmt',G.day),fn); }finally{ if(n(G.faMkR)!==na||n(G.faMkt)!==nb){ if(A)G.faMkR=A; else delete G.faMkR; if(B)G.faMkt=B; else delete G.faMkt; try{ _mkP.k=null; _mkD.k=null; _mkS.k=null; }catch(e){} } } }
function keepUntil(p){ if(keepMkt(p))return grantFaEnd(); let end=1e9; if(keepUp(p)){ try{ end=Math.max(G.day+1,faAssessDay()-1); }catch(e){} } return Math.min(G.day+KEEP_DAYS,end); }
function keepPur(p){ return {k:'keep',pid:p.id,ey0:p.extY??null,mkt:keepMkt(p)?1:0}; }
/* meeting/request list: up to 3 by rating, plus the own FA the manager agreed to back */
function ownWhyKeep(){ if(G.unemp||team(G.user).indie)return [];
  const mk=G.fa&&G.fa.open&&!G.fa.closed?(G.fa.pool||[]).map(id=>G.players[id]).filter(p=>keepMkt(p)&&!faSupportTargetWhy(p)):[];
  const ex=Object.values(G.players).filter(p=>p.team===G.user&&canExtend(p)&&!keepWhyNot(p));
  const top=[...mk,...ex].sort((a,c)=>ovr(c)-ovr(a)).slice(0,3);
  const deal=mgrOffice.active(G.user), q=deal&&deal.k==='fa'?G.players[deal.pid]:null;
  if(q&&keepMkt(q)&&!top.includes(q))top.push(q);
  return top; }
function keepPhase(p){ return keepMkt(p)?'FA 원소속 협상':keepUp(p)?'이번 겨울 FA 예정 · 연장 협상':'연장 협상'; }
function ownChance(p){ return p>=.6?'높음':p>=.35?'보통':'낮음'; }
function ownWhy(k,amt,pid){ const t=team(G.user); const W=OWN_WHY[k]; if(!W)return null; const ow=t.owner, per=period(), inS=per==='season', rk0=uRank(), rk=raceEq(G.user,rk0), rkT=raceTxt(G.user,rk0), tr=t.trust; /* two leagues: thresholds on the 10-club scale (rk), lines say the league rank (rkT) (plan stage 2) */ const F=[]; const f=(d,txt)=>F.push([d,txt]); let block=null, pur=null, until=null;
  const lastRk0=G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===G.user)+1||5:5, lastRk=lastEq(G.user,lastRk0), lastT=G.last?seasonTxt(G.last,G.user,lastRk0):lastRk0+'위'; let room=0; try{ room=budget().roomGoal; }catch(e){}
  if(k==='fa'){ const p=pid!=null?G.players[pid]:null; if(p&&p.team==null&&ownWhyFA().includes(p)){ amt=faGrantAmt(p,p.ask.annual); pur={k:'fa',pid:p.id}; f(.05,'FA 철이니 지금 아니면 못 잡겠죠.'); { const h=homeTie(p,G.user); if(h)f(h.vet?.08:.05,`${h.sch} 나온 고향 선수라, 지역 팬들한테 명분은 서겠어요.`); } }
    else { amt=amt||1000; block=G.fa&&G.fa.open&&!G.fa.closed?'데려올 수 있는 FA를 골라야 요청할 수 있습니다(외부 FA 영입 한도를 채웠으면 원 소속 FA만).':'FA 영입 자금은 FA 시장이 열려 있을 때만 요청할 수 있습니다.'; } } /* 대상 없는 FA 자금은 조건 없이 끝나 버린다(검수 11-09zzd) */
  if(k==='frep'){ const p=pid!=null?G.players[pid]:null; if(!inS||G.day>foreignDL())block='외국인 교체 자금은 시즌 중 외국인 등록 마감 전에만 요청할 수 있습니다.'; else if(!p||!ownWhyBadF().includes(p))block='교체할 만큼 부진한 외국인 선수가 없습니다.'; else { amt=frepAmtOf(p); pur={k:'frep',pid:p.id}; f(G.day>KD(7,1)?-.08:.04,G.day>KD(7,1)?'시즌 후반에 바꿔서 얼마나 달라지겠어요.':'일찍 바꾸면 남은 시즌이 기니 해 볼 만해요.'); } }
  if(k==='keep'){ const p=pid!=null?G.players[pid]:null; const why=p?keepWhyNot(p):'붙잡을 선수를 골라야 요청할 수 있습니다.'; if(why){ block=why; amt=amt||1000; } else { amt=keepAmt(p); pur=keepPur(p); until=keepUntil(p); f(.05,'키운 선수를 지키겠다니 명분은 서요.'); if(keepMkt(p))f(.03,'시장에 나간 선수를 지금 놓치면 다시 못 데려와요.'); } }
  if(k==='push'){ if(inS&&G.day>tradeDL())block='트레이드 마감이 지나 지금은 보강할 방법이 없습니다.'; else { pur={k:'boost'}; until=inS?tradeDL():G.day+60;
      if(inS){ if(rk<=3)f(.25,`지금 ${rkT}예요. 이럴 때 밀어줘야죠.`); else if(rk<=5)f(.06,`${rkT}면 가을야구는 보이지만 우승은 아직 멀었어요.`); else if(rk>=7)f(-.28,`${rkT}에서 우승 보강이라니, 꿈이 크시군요.`); }
      else { if(lastRk<=3)f(.12,`지난해 ${lastT}였으니 한 번 더 노려 볼 만해요.`); else if(lastRk>=7)f(-.2,`지난해 ${lastT} 팀이 우승 보강이라니 순서가 틀렸어요.`); }
      if(ow==='win')f(.08,'우승이라면 내가 마다할 리 있어요.'); if(ow==='profit')f(-.06,'우승도 좋지만 돈은 돌아와야 해요.'); } }
  if(k==='fac'){ pur={k:'fac'}; until=G.day+FAC_GRANT_DAYS; if(!inS)f(.06,'공사는 비시즌에 하는 게 맞아요.'); else f(-.04,'시즌 한복판에 공사판을 벌이자는 거예요?'); if(tr>=60)f(.06,'그동안 맡긴 일은 해냈으니 믿어 보겠어요.'); if((t.cash||0)<0)f(-.12,'통장이 마이너스인데 시설부터 짓자는 거예요?'); if(ow==='pr')f(.05,'팬들이 좋아할 시설이면 환영이에요.'); if(ow==='profit')f(-.06,'시설은 돈 먹는 하마예요.'); }
  if(k==='dev'){ if(t.mode==='rebuild'||rk>=7||lastRk>=7)f(.12,'멀리 보는 건 좋아요. 이번엔 씨앗에 투자합시다.'); else if(ow==='win'&&rk<=3)f(-.06,'우승 경쟁 중에 2군 걱정이에요?'); if(ow==='profit')f(.06,'적은 돈으로 오래 쓸 선수를 만든다니 마음에 들어요.'); f(.04,'액수가 크지 않으니 부담은 덜해요.'); }
  if(k==='deficit'){ const hole=(t.cash||0)<0||room<0; if(!hole)block='지금은 메울 적자가 없습니다(보유 현금과 예산 여유가 모두 플러스). 적자일 때만 요청할 수 있습니다.'; /* cafe 12-13: an invalid request is blocked before it is sent, so it never uses one of the season's requests (was a near-certain refusal that did) */ else if(tr<40)f(-.3,'구멍을 낸 사람에게 또 돈을 맡기라는 거예요?'); else if(tr>=65)f(.06,'살림 사정은 알아요. 이번엔 막아 줄게요.'); if(ow==='profit')f(-.12,'적자는 메우는 게 아니라 안 내는 거예요.'); if(ow==='pr')f(.04,'팬들 앞에서 구단이 휘청이는 건 보기 싫어요.'); }
  /* 지난 1년 지원금의 결과: 목적을 지킨 돈은 믿음, 못 지킨 돈은 의심 */
  const past=grants().filter(g=>g.by==='gm'&&g.ok&&g.pur&&(g.tid==null||g.tid===G.user)&&g.d>G.day-365); const nf=past.filter(g=>g.st==='fail').length, nd=past.filter(g=>g.st==='done').length;
  if(nf)f(-Math.min(.3,nf*.12),`지난번 받아 간 돈은 목적대로 못 썼잖아요(${nf}건).`); else if(nd)f(Math.min(.15,nd*.05),`지난번 돈은 제대로 썼더군요(${nd}건).`);
  const base=ownOdds(amt,pur&&pur.k!=='boost'&&pur.k!=='fac'?pur:null); const p=clamp(base+sum(F.map(x=>x[0])),.03,.92);
  if(tr>=65)F.push([0,'단장을 믿는 편이에요.']); else if(tr<35)F.push([0,'요즘 단장 하는 일이 영 미덥지 않아요.']);
  const pos=F.filter(x=>x[0]>=0).sort((a,b)=>b[0]-a[0])[0], neg=F.filter(x=>x[0]<0).sort((a,b)=>a[0]-b[0])[0];
  const ok0=ow==='win'?'좋아요. 대신 결과로 보여 주세요.':ow==='profit'?'...이번만이에요. 쓴 만큼 벌어 오세요.':'알겠어요. 팬들을 실망시키지 마세요.', no0=(()=>{ const per=period(), live=per==='season'||per==='post', rk=live?raceEq(G.user,uRank()):null, N=lg2Split()?10:G.teams.length; const L=ow==='profit'?(G.last&&G.last.net<0?['지난해 적자부터 메우고 다시 얘기해요.','살림이 빠듯해요. 지금은 안 돼요.']:['지금 쓸 돈이 아니에요. 다음 결산 보고 다시 봐요.','당장 급한 돈이 아니면 미뤄요.']):ow==='win'?(live&&rk!=null&&rk>Math.ceil(N/2)?['순위부터 끌어올려 봐요. 그다음에 얘기해요.','지금 성적으로는 설득이 안 돼요.']:live?['지금 전력으로도 해 볼 만하잖아요. 그걸로 먼저 보여 줘요.','이번 달은 그냥 넘어가요.']:['아직 시즌 전이에요. 준비한 걸로 먼저 보여 줘요.','이번엔 넘어가요. 개막하고 다시 봐요.']):['지금은 때가 아니에요.','이번엔 넘어가죠. 다음에 다시 얘기해요.']; return L[Math.floor(u01('ownNo'+G.day,G.user)*L.length)]; })(); /* 반려 대사는 시기·순위·재정에 맞게(사용자 제보 11-15: 비시즌인데 '성적으로 증명하라') */
  const name=pur&&pur.pid!=null?G.players[pur.pid]?.name:''; const my=`${mySay('ask')||'구단주님, 요청드릴 것이 있습니다.'} ${k==='fa'?`FA ${name||'영입'}에 ${money(amt)}이(가) 필요합니다.${(()=>{ const c=pur&&pur.pid!=null?faGrantComp(G.players[pur.pid]):0; return c>0?` 보상금 ${money(c)}이(가) 포함된 금액입니다.`:''; })()}`:k==='frep'?`외국인 ${name}을(를) 바꾸려면 ${money(amt)}이(가) 필요합니다.`:k==='keep'?`${name}을(를) 붙잡으려면 ${money(amt)}이(가) 더 필요합니다.`:`${W.l}에 ${money(amt)}을(를) 부탁드립니다.`}`;
  return {k,amt,pur,until,p,base,f:F,block,my,lineOk:(pos&&pos[0]>0?pos[1]+' ':'')+ok0,lineNo:(neg?neg[1]+' ':'')+no0}; }
function frepAmtOf(p){ return round5(Math.max(500,p.sal*.6)); }
/* 사유 요청 실행 */
function ownerAskWhy(k,amt,pid){ const w=ownWhy(k,amt,pid); if(!w)return {msg:'사유를 고르세요.'}; if(w.block)return {msg:w.block,w}; const r=ownerAsk(w.amt,w.pur,w); return {msg:r,w,ok:/^승인/.test(r),said:w.said}; }
/* 겨울(결산 뒤)에 받은 지원금은 다음 시즌 몫이다. FA 자금 기한은 FA 시장이 닫히는 1월 24일 */
function grantFaEnd(){ return dnum(G.year+(dobj(G.day).m>=10?1:0),1,24); }
/* 보고는 달력 연도가 아니라 같은 FA 겨울에 한 번이다. 과거 승인·반려 기록도 함께 읽는다. */
function faPitchKey(pid,tid=G.user,until=grantFaEnd()){ return tid+':'+pid+':'+until; }
function faPitchReported(pid){ const until=grantFaEnd(); return !!(G.pitched||{})[faPitchKey(pid)]||(G.grants||[]).some(g=>g&&g.pitch&&g.pur&&g.pur.k==='fa'&&g.pur.pid===pid&&(g.tid??G.user)===G.user&&g.until===until); }
function faGrantSeason(g){ if(g&&g.pitch&&g.pur&&g.pur.k==='fa'&&Number.isFinite(g.d)&&Number.isFinite(g.until)){ const a=dobj(g.d),z=dobj(g.until); if(z.m===1&&z.d===24&&a.y===z.y-1&&a.m>=11&&g.y===a.y)return z.y; } return g&&g.y; }
function faGrantMigrate(){ for(const g of G.grants||[]){ if(!g||!g.pitch||!g.pur||g.pur.k!=='fa')continue; g.y=faGrantSeason(g); if(Number.isFinite(g.d)&&Number.isFinite(g.until))(G.pitched=G.pitched||{})[faPitchKey(g.pur.pid,g.tid??G.user,g.until)]=true; } } /* 잘못된 옛 기록의 시즌만 보정한다. 이미 승인한 돈·현금·목표는 다시 더하지 않는다. */
const BOOST_SAL=.5, FAC_GRANT_DAYS=60;
/* d~until 사이에 착공한 시설·구장 공사비 합(우리 구단) */
function grantFacSpent(d,until){ const F=(G.fac&&G.fac.hist||[]).filter(h=>h.d>=d&&h.d<=until&&h.k!=='acad'); const S=(stadOf(G.user).build||[]).filter(b=>b.st!=null&&b.st>=d&&b.st<=until); return sum(F.map(h=>h.c||0))+sum(S.map(b=>b.totalC??b.c??0)); }
/* 목적대로 쓰지 않은 지원금 반납: 아직 그 시즌이면 지원 한도에서, 결산이 끝났으면 구단 현금에서 */
function grantReturn(g){ const t=team(g.tid??G.user); if(g.y===sponSeason()&&t.grant&&t.grant.y===g.y)grantApply(-Math.min(g.amt,t.grant.amt),b3GrantKind(g.pur,g.why)); else t.cash=(t.cash||0)-g.amt; }
/* owner 12-13 (cafe): where approved owner money goes. 적자 메우기 pays the cash hole now (보유 현금, like a loan: 19b loanTake), up to the hole;
   only what is above the hole goes to 운영비 as before. Other reasons stay budget headroom (19d b3GrantKind). The cash part does not raise t.grant
   (support cap), so the settlement does not cover the same hole twice. AI owners use the same grantDeficitCash (99_ai_parity aiOwnerAsk). No RNG. */
function grantDeficitCash(tid,amt){ const t=team(tid), c=Math.max(0,Math.min(Math.round(amt),-Math.round(t.cash||0))); if(c>0)t.cash=(t.cash||0)+c; return c; }
const GRANT_DST={s:'영입 예산',o:'운영비 예산',x:'시설 투자 자금'};
function grantFy(){ return (G.last&&G.last.y>=G.year)?G.year+1:G.year; } /* fiscal year whose settlement comes next (19 finYearEnd) */
function grantPay(amt,pur,why,g){ const k=b3GrantKind(pur,why), c=why==='deficit'?grantDeficitCash(G.user,amt):0, b=amt-c; if(c>0&&g){ g.cash=c; g.fy=grantFy(); } if(b>0)grantApply(b,k);
  const L=[...(c>0?[`보유 현금 +${money(c)}`]:[]),...(b>0?[`${GRANT_DST[k]} +${money(b)}`]:[])];
  return {c,b,l:L.join(', '),mail:c>0?`적자를 메우는 돈이라 보유 현금에 바로 들어갔습니다(+${money(c)}).${b>0?` 적자를 넘는 ${money(b)}은(는) 운영비 예산에 넣었습니다.`:''}`:`${GRANT_DST[k]}에 들어갑니다.`}; }
/* cash already paid in this fiscal year by 적자 메우기 grants (shown in 수입·지출; not in the settlement income) */
function grantCashIn(){ const fy=grantFy(); return sum(grants().filter(g=>g.cash>0&&g.fy===fy&&(g.tid==null||g.tid===G.user)).map(g=>g.cash)); }
function grantApply(amt,k){ try{ b3Grant(G.user,amt,k||'s'); }catch(e){} /* owner 12-02 (19d): approved money goes to the 영입 예산, running-cost requests to 운영비, facility money stays capex */ const t=team(G.user),sy=sponSeason(),g=G.goals,base=g&&g.y===sy?goalSupportBase(t,g,sy):null;t.grant={y:sy,amt:(t.grant&&t.grant.y===sy?t.grant.amt:0)+amt};if(base!=null){const cap=supportCap(t);g.sup=clamp((base*(cap-t.grant.amt)+t.grant.amt)/Math.max(1,cap),0,1.5);} } /* 기본 지원 목표율과 추가 승인 금액을 따로 보관한다. 평가에는 총 한도 대비 목표율을 쓴다. */
/* 목적이 있는 지원금: 지켰는지 */
/* 12-18 내부 FA 잔류: kept = signed with tid as FA by the deadline, or extended (extMark) after the grant. Missed = deadline passed, signed elsewhere, left the club, or the market closed. Same rule for AI (aiGrantCheck) */
function keepCheck(g,tid){ const pur=g.pur||{k:g.k,pid:g.pid,ey0:g.ey0,mkt:g.mkt}, q=G.players[pur.pid]; const M=(G.moves||[]).filter(m=>m.t==='FA'&&m.pid===pur.pid&&m.d>=g.d);
  const ok=M.some(m=>m.to===tid&&m.d<=g.until)||!!(q&&q.team===tid&&q.extY!=null&&q.extY!==(pur.ey0??null)&&G.day<=g.until+7); /* grantCheck runs weekly */
  const fail=!ok&&(!q||G.day>g.until||M.some(m=>m.to!==tid)||q.team!=null&&q.team!==tid||!!(pur.mkt&&G.fa&&G.fa.closed));
  return {ok,fail}; }
function grantCheck(){ const t=team(G.user); for(const g of grants()){ if(g.st!=='open'||!g.pur)continue; let ok=false, fail=false;
    if(g.pur.k==='fa'){ const tid=g.tid??G.user; const M=(G.moves||[]).filter(m=>m.t==='FA'&&m.pid===g.pur.pid&&m.d>=g.d); ok=M.some(m=>m.to===tid&&m.d<=g.until); fail=!ok&&(M.some(m=>m.to!==tid)||G.fa&&G.fa.closed||G.day>g.until); } /* FA 계약 기록으로 판정: 점검 날 소속(뒤이은 트레이드)이 아니라 실제 FA 계약 상대(검수 11-09zzd) */
    else if(g.pur.k==='keep'){ const r=keepCheck(g,g.tid??G.user); ok=r.ok; if(r.fail){ grantReturn(g); g.st='fail'; t.trust=clamp(t.trust-3,0,100); const q=G.players[g.pur.pid]; mail('구단주실','구단주: "잔류시키라던 돈은 돌려받겠습니다"',`기한(${dmd(g.until)})까지 ${q?q.name:'그 선수'}와(과) 재계약하지 못했습니다. 잔류 자금 ${money(g.amt)}은(는) 모기업으로 돌아갔고 구단주 신뢰가 떨어졌습니다.`,{kind:'구단주',imp:true}); continue; } }
    else if(g.pur.k==='frep'){ const s=fRepState(g.pur.pid,g.an,g.d,g.until); ok=s.ok; fail=!ok&&G.day>g.until; } /* 내보내고 새로 데려와야 교체(감독 요청과 같은 판정) */
    else if(g.pur.k==='boost'){ const fit=(o,q)=>o&&o.tid===G.user&&(o.k==='트레이드'||o.k==='외국인')&&!o.tmp&&!(q&&q.ftmp)&&(o.n!=null?o.n>(g.an||0):o.d>g.d)&&(g.until==null||o.d<=g.until); const got=new Map(); for(const x of (G.mineL||[])){ const q=G.players[x.id]; if(fit(x.o,q))got.set(x.id,q?q.sal||0:0); } for(const q of Object.values(G.players))if(q.team===G.user&&fit(q.acq,q))got.set(q.id,q.sal||0); ok=got.size>0&&sum([...got.values()])>=g.amt*BOOST_SAL; /* 데려온 선수 연봉 합이 지원금의 절반은 돼야 보강(공략 방지: 아무 트레이드나 1건으로 끝나지 않게) */ /* 영입 기록으로 판정(점검 날 로스터에 남았는지와 무관), 부상 대체 임시 계약은 보강이 아니다(검수 11-08) */ /* 구단주가 요구한 대로: 마감 전 트레이드·외국인 교체만 */ /* 자금을 받은 뒤 실제로 데려온 선수(트레이드·FA·외국인·무적 영입 등)가 있어야 한다 */ fail=!ok&&G.day>g.until; }
    else if(g.pur.k==='fac'){ const c=grantFacSpent(g.d,g.until); ok=c>=g.amt*BOOST_SAL; if(!ok&&G.day>g.until){ grantReturn(g); g.st='back'; t.trust=clamp(t.trust-1,0,100); mail('구단주실','구단주: "시설에 쓰라던 돈은 돌려받겠습니다"',`시설 투자 자금을 받고도 기한 안에 공사를 시작하지 않았습니다. 지원금은 모기업으로 돌아갔고 구단주 신뢰가 조금 떨어졌습니다.`,{kind:'구단주',imp:true}); continue; } }
    if(ok){ g.st='done'; trustUp(t,g.by==='own'?2:1,'ev'); /* owner 12-03: was +4/+2 */ note('구단주',`구단주가 지원한 돈이 목적대로 쓰였습니다. 구단주 신뢰 상승.`); }
    else if(fail){ g.st='fail'; t.trust=clamp(t.trust-(g.by==='own'?4:3),0,100); mail('구단주실','구단주: "지원한 목적이 이뤄지지 않았습니다"',`기한까지 지원 목적(${g.pur.k==='fa'?'FA 영입':g.pur.k==='frep'?'외국인 교체':'전력 보강'})을 이루지 못했습니다. 돈을 다른 데 썼다고 보지는 않지만, 약속한 보강이 없었던 점을 문제 삼습니다. 구단주 신뢰 하락.`,{kind:'구단주',imp:true}); } } }
/* 구단주가 먼저: FA 기간 스타 영입 주문, 7월 우승 보강 자금 */
function ownerPush(){ const t=team(G.user); if(t.indie||G.gameOver||G.unemp)return; const B=bossOf(G.user); const o=dobj(G.day); const mk=o.y*100+o.m; { const faOn=G.fa&&G.fa.open&&!G.fa.closed; if(grants().some(g=>g.by==='own'&&(g.tid==null||g.tid===G.user)&&(faOn?g.kind==='fa'&&g.until===grantFaEnd():g.kind==='boost'&&g.y===G.year)))return; } /* FA 주문은 그 FA 시장(마감일)마다 한 번, 보강 자금은 그 구단에서 한 해 한 번(검수 11-08: 새해에 같은 주문 반복·이직 뒤 막힘) */
  if(G.fa&&G.fa.open&&!G.fa.closed&&t.trust>=35&&(t.owner==='pr'||t.owner==='win')&&R()<.5){ /* 데려올 수 있는 선수만: 외부 FA 영입 한도(2~3명)를 다 채웠으면 원 소속(우리) FA만 남는다 */ const room=faOutN(G.user)<faCapN(); const d=depth(G.user); const need=p=>{ const o=ovr(p)-3; if(!p.isP){ const c=d.ln&&d.ln[p.pos]; return !c||ovr(c)<o; } const L=isSPr(p)?d.sp:d.pen; return !L||!L.length||Math.min(...L.map(ovr))<o; };
    const star=G.fa.pool.map(id=>G.players[id]).filter(p=>p&&p.ask&&!faSupportTargetWhy(p)&&ovr(p)>=60&&(room||p.faFrom===G.user)&&faSupportCap(p).ok&&need(p)).sort((a,b)=>ovr(b)-ovr(a))[0]; if(!star)return; /* 샐러리캡 여유 안에서, 지금 주전보다 확실히 나은 포지션만 주문한다(커뮤니티 피드백 11-08) */
    const amt=faGrantAmt(star,round5(star.ask.annual*(t.owner==='pr'?1:.8))); const g={y:sponSeason(),mk,d:G.day,amt,pur:{k:'fa',pid:star.id},ok:true,by:'own',kind:'fa',st:'open',until:grantFaEnd()}; grantAdd(g); grantApply(amt);
    mail('구단주실',`구단주 주문: "${star.name}을(를) 잡으세요"`,`${B.own.name} 구단주가 직접 연락했습니다. "${t.owner==='pr'?'팬들이 원하는 스타가 필요합니다':'우승하려면 저런 선수가 있어야 합니다'}. ${star.name} 영입 자금으로 ${money(amt)}을(를) 더 내겠습니다." 영입하면 구단주 신뢰가 오르고, 놓치면 떨어집니다.`,{imp:true,kind:'구단주',ref:star.id,acts:[{l:`${star.name} 협상실`,a:'faOpen',v:star.id}]}); return; }
  if(period()==='season'&&G.day>=KD(7,1)&&G.day<=KD(7,10)&&t.owner==='win'&&t.trust>=40&&raceEqT(G.user,uRank())<=4&&R()<.6) /* two leagues: 10-club scale (plan stage 4) */{ const amt=1500; const g={y:G.year,mk,d:G.day,amt,pur:{k:'boost'},ok:true,by:'own',kind:'boost',st:'open',until:tradeDL()}; grantAdd(g); grantApply(amt);
    mail('구단주실','구단주: "올해 우승을 노립시다"',`${B.own.name} 구단주가 보강 자금 ${money(amt)}을(를) 내놨습니다. 7월 31일까지 트레이드나 외국인 교체로 전력을 보강하면 구단주 신뢰가 오르고, 아무것도 안 하면 떨어집니다.`,{imp:true,kind:'구단주',acts:[{l:'트레이드 센터',a:'go',v:'trade:market'}]}); } }

function uRank(){ try{ const i=standingsNow().findIndex(x=>x.tid===G.user); return i>=0?i+1:5; }catch(e){ return 5; } }

/* ===== 감독과의 공생: 선수 보는 눈 · 미는 선수 · 휴식/투수 관리 성향과 단장 지시 ===== */
function mgrAttr(m){ if(!m)return m; const k=m.id||'x'; if(m.rest==null)m.rest=Math.round(clamp(30+u01('mrest',k)*55+(m.youth-50)*.25,20,90)); if(m.arm==null)m.arm=Math.round(clamp(25+u01('marm',k)*60-(m.pen-50)*.2,20,90)); if(m.dfn==null)m.dfn=Math.round(clamp(22+u01('mdfn',k)*62+((m.small??50)-50)*.2,20,90)); if(m.eye==null)m.eye=Math.round(clamp(m.tac*.45+(m.youth||50)*.2+m.fame*.15+u01('meye',k)*25,25,90)); return m; }
function mgrDir(){ return G.mgrDir=G.mgrDir||{}; }
/* 단장 지시가 반영된 실제 성향 */
function mgrRestEff(m){ mgrAttr(m); const d=mgrDir(); return d.rest&&d.rest.ok&&m.id===d.rest.mid?Math.max(m.rest,70):m.rest; }
/* 우리 구단에 '투수 혹사 금지' 지시가 걸려 있나(지금 감독이 받아들인 지시) */
function armOkM(m){ const d=mgrDir(); return !!(m&&!m.interim&&d.arm&&d.arm.ok&&d.arm.mid===m.id); }
function armDirOn(tid){ return armOkM(G.mgr&&G.mgr[tid]); } /* 지시를 받아들인 그 감독이면 이직한 전 구단에서도 투구 수 제한과 성향 보정을 함께(검수 11-09m) */
function mgrArmEff(m){ mgrAttr(m); return armOkM(m)?Math.min(m.arm,35):m.arm; }
/* 거절된 지시는 관계가 5 이상 오르거나 30일이 지나야 다시 꺼낼 수 있다(같은 날 다시 눌러 관계만 깎이지 않게) */
function mgrDirWait(k){ const m=G.mgr[G.user]; const x=mgrDir()[k]; if(!m||!x||x.ok||x.mid!==m.id)return null; const dd=x.day+30-G.day, need=(x.rel0??m.rel)+5; if(dd<=0||m.rel>=need)return null; const lv=relLabel(need); return `관계가 ${lv!==relLabel(m.rel)?lv+'에 이르거나':'조금 더 나아지거나'} ${dmd(x.day+30)}부터 재논의`; }
function setMgrDir(k,on){ const m=G.mgr[G.user]; if(!m||m.interim)return '감독이 없습니다.'; mgrAttr(m); mgrFix(m); const d=mgrDir(); G._push=null; /* 그날 캐시된 투수 운용 값을 버린다(검수 11-09m) */
  if(on){ const w=mgrDirWait(k); if(w)return `${m.name} 감독이 얼마 전 거절한 지시입니다. ${w}.`; }
  if(!on){ delete d[k]; return k==='arm'?'투수 관리 지시를 풀었습니다. 감독 본래 성향대로 운영합니다.':'휴식 보장 지시를 풀었습니다.'; }
  if(!G.dirFr||G.dirFr.y!==G.year||G.dirFr.mid!==m.id)G.dirFr={y:G.year,mid:m.id}; /* 충돌 횟수는 감독마다 센다 */ const fr=G.dirFr[k]||0; /* 같은 해 같은 사안으로 거절당한 횟수: 많을수록 감독이 더 굳어진다(이 사안 수용도) */
  const gap=k==='arm'?Math.max(0,m.arm-35)/55:Math.max(0,70-m.rest)/50; const s=1-gap*.45-(m.ego-50)/70+(m.rel-60)/80-fr*.08; const ok=R()<clamp(s,.15,.97);
  d[k]={ok,mid:m.id,day:G.day}; if(ok){ m.rel=clamp(m.rel-(gap>.5?2:0),0,100); return `${m.name} 감독: "알겠습니다. ${k==='arm'?'투수들 무리시키지 않겠습니다':'주전도 쉬게 하면서 가겠습니다'}."${gap>.5?' (본래 성향과 달라 관계 조금 악화)':''}${k==='arm'?' 선발은 100구에 도달한 타석을 마치면 교체합니다. 체력·빌드업·경기 상황에 따라 더 일찍 바뀔 수 있고, 건강한 대체 투수가 없으면 비상 계속 투구를 기록합니다.':''}`; }
  G.dirFr[k]=fr+1; const rep=fr>=1; if(rep)m.rel=clamp(m.rel-3,0,100); d[k].rel0=m.rel;
  return `${m.name} 감독: "${k==='arm'?'이길 수 있는 경기는 잡아야 합니다. 투수 운용은 제게 맡겨 주십시오':'주전은 뛰어야 주전입니다'}." 지시를 따르지 않습니다. ${rep?`올해 같은 문제로 ${fr+1}번째 부딪혀 감독 관계 악화(선수단 분위기에도 영향).`:'첫 의견 충돌이라 관계는 그대로입니다. 올해 다시 부딪히면 관계가 나빠집니다.'}`; }
/* 감독의 눈: 잠재력 예측. 안목이 좋을수록 실제와 가깝다 */
function mgrView(p){ const m=G.mgr[G.user]; if(!m||m.interim||!p||p.team!==G.user)return null; mgrAttr(m); if(m.rel<30)return {mute:true}; return mgrPotentialRead(p,m); }
/* A second look blends in an independent, season-stable observation.
   A regular report keeps exactly the original draw, age cap and bias. */
function mgrPotentialRead(p,m,weight=0){
  let sd=Math.max(1.5,9.5-m.eye/10); const cur=Math.round(ovr(p));
  const first=hn('meye'+m.id+':'+G.year,p.id);
  const z=weight?first*(1-weight)+hn('mwatch'+m.id+':'+G.year,p.id)*weight:first;
  let fut=potFix(p,clamp(Math.round(p.pot-hidPen(p,null,true)+z*sd),20,80),cur);
  if(weight)sd*=Math.hypot(1-weight,weight); /* cafe 12-13 pot-est: same center and age rule as the scout (potCtr) */
  const pk=pastPeak(p); if(pk.old){ fut=Math.min(fut,cur+(pk.decl?-2:1)); sd=Math.min(sd,3.5); } /* cafe 12-09: a 35-year-old whose ratings fall was told "조금 더 올라옵니다" (46~56). Display only */
  const line=pk.old&&pk.decl?'내려가는 중입니다. 지금이 최선입니다':fut-cur>=8?(fut>=62?'2~3년 안에 팀의 기둥이 됩니다':'꾸준히 쓰면 1군 주전감입니다'):fut-cur>=3?'조금 더 올라옵니다':p.age>=31?'내려가는 길입니다. 길게 보지 않는 게 좋습니다':'지금이 거의 다 큰 모습입니다';
  return {fut,line,sd,eye:m.eye}; }
/* Past his peak (31+, or 29+ and falling) and whether his ratings fell since the last snapshot (this season's start, else last season's).
   Falling = key ratings dropped by 3+ in total with at least two of them down. Read-only (display of the potential reads). */
function pastPeak(p){ if(!p||!p.r)return {old:false,decl:false,d:0}; const R0=p.rh&&(p.rh[G.year]||p.rh[G.year-1]); let d=0,n=0;
  if(R0)for(const k of (p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def'])){ if(R0[k]==null||p.r[k]==null)continue; const x=p.r[k]-R0[k]; if(x<=-.5){ d+=x; n++; } else if(x>0)d+=x; }
  const decl=n>=2&&d<=-3; return {old:p.age>=31||(p.age>=29&&decl),decl,d:Math.round(d*10)/10}; }
/* 코치진의 잠재력 추정(카페 12-06e): 매일 보는 담당 코치(투수=투수코치, 타자=타격코치)의 눈. 오차는 그 코치의 평가(ana)·육성(yng)·지도력(sk)에서, 같이 보낸 해가 길수록 줄어든다.
   조회 전용: 난수·저장 없음(hn 해시). 감독 추정(mgrView)과 같은 방식이다 */
function coachPotView(p){ if(!p||p.team!==G.user||G.unemp||p.prospect||p.foreign||!p.r)return null; const k=p.isP?'pc':'bc', c=coachesWork(G.user)[k]; if(!c||!coachActiveNow(c))return null; const a=cAb(c); if(!a)return null;
  const ys=new Set(); for(const h of (p.hist||[]))if(h.t===G.user&&h.y!=null)ys.add(h.y); const n=Math.max(ys.size,p.joinY!=null?Math.max(0,G.year-p.joinY):0);
  const q=a.ana*.5+a.yng*.3+(c.sk||50)*.2, sd=Math.max(3.5,(9.5-q/10)*(1-.08*Math.min(5,n)))+(p.age<=21?2:p.age<=23?1.2:p.age<=25?.5:0); /* 바닥 ±3.5: 코치도 틀린다. 어리고 덜 자란 선수일수록 더 넓다. 상한(도달 가능한 최대치) 추정이라 실제로 그만큼 클지는 알려 주지 않는다 */
  const cur=Math.round(ovr(p)); let fut=potFix(p,clamp(Math.round(p.pot-hidPen(p,null,true)+hn('cpot'+c.id+':'+G.year,p.id)*sd),20,80),cur), sdS=sd; /* cafe 12-13 pot-est: same center and age rule as the scout (potCtr) */ const pk=pastPeak(p); if(pk.old){ fut=Math.min(fut,cur+(pk.decl?-2:1)); sdS=3.5; } /* same age/trend read as mgrView (cafe 12-09) */
  return {fut,sd:sdS,n,coach:c,role:CROLE[k].l,q:Math.round(q)}; }
/* 감독이 미는 선수: 시즌마다 1~2명. 단장이 함께 밀어주면 성장이 빨라진다 */
function mpickPlan(){ try{ aiMpickPlan(); }catch(e){} try{ aiCpPlan(); }catch(e){} try{ aiPactWeek(); }catch(e){} try{ aiMentorPick(); }catch(e){} /* 다른 구단 감독도 미는 선수를 정하고, 단장이 받아 준다(99_ai_parity) */ const m=G.mgr[G.user]; if(!m||m.interim)return; mgrAttr(m); const P=G.mpick; if(P&&P.y===G.year&&P.mid===m.id)return;
  const last=P&&P.y===G.year-1&&P.mid===m.id?new Set(P.ids||[]):new Set(); /* 작년에 민 선수는 빼고(플레이 테스트 11-13: 해마다 같은 선수·같은 문장) */
  const cands=domestic(G.user).filter(p=>p.age<=26&&!p.ys&&!(p.joinY>G.year)&&!last.has(p.id)).map(p=>({p,v:mgrView(p)})).filter(x=>x.v&&!x.v.mute&&x.v.fut-ovr(x.p)>=5).sort((a,b)=>(b.v.fut-ovr(b.p)*.3)-(a.v.fut-ovr(a.p)*.3)).slice(0,2);
  G.mpick={y:G.year,mid:m.id,ids:cands.map(x=>x.p.id),back:null,day:G.day}; if(!cands.length)return;
  evNew('mpick',`${m.name} 감독이 미는 선수`,`"${cands.map(x=>`${x.p.name}(${posLabel(x.p)}, ${x.p.age}세)`).join(', ')}. 제가 보기엔 ${cands[0].v.line.replace(/[.]$/,'')}. 올해 출전 기회와 훈련을 몰아주고 싶습니다." 감독의 선수 보는 눈(안목) ${dv(m.eye)}.`,
    [{l:'함께 밀어준다',fx:`올해 이 선수들의 성장이 눈에 띄게 빨라지고 기분이 오릅니다. 감독 관계 개선. 대신 같은 자리 경쟁자${(()=>{ const L=[]; for(const x of cands)for(const q of playersOf(G.user))if(q!==x.p&&!cands.some(c=>c.p===q)&&q.isP===x.p.isP&&pSlot(q)===pSlot(x.p)&&!q.ys&&!L.includes(q.name))L.push(q.name); return L.length?`(${L.slice(0,3).join('·')}${L.length>3?' 등':''})`:''; })()}는 출전 기회가 줄어 기분이 내려가고, 시즌 중 이 선수를 트레이드하면 감독이 크게 서운해합니다(-6).`},{l:'성적이 먼저다',fx:'변화 없음. 감독 관계 조금 악화.'}],{from:'감독실',ref:cands[0].p.id,data:{ids:cands.map(x=>x.p.id),mid:m.id},def:0,exp:7}); }
EVH.mpick={ autoPick(){ return 0; },autoWhy(e,i){ return i===0?'비서: 비용 없는 요청이라 수락했습니다.':''; },pick(e,i){ const m=G.mgr[G.user]; if(!m)return ''; const P=G.mpick; if(m.interim||!P||P.mid!==m.id||(e.data.mid!==undefined?e.data.mid!==m.id:String(P.ids)!==String(e.data.ids)))return '제안한 감독이 팀을 떠나 이 제안은 끝났습니다. 아무것도 바꾸지 않았습니다.'; /* 전임 감독 제안(검수 11-09m) */
  /* The mail is a snapshot; departed or no-longer-eligible players cannot grant benefits or create rival penalties. */
  const eligible=id=>{const p=G.players[id];return !!p&&p.team===G.user&&!p.foreign&&p.age<=26&&!p.ys&&!(p.joinY>G.year)&&!isAway(p);},ids=(P.ids||[]).filter(id=>(e.data.ids||[]).includes(id)&&eligible(id));
  if(G.unemp||P.y!==G.year||!ids.length){ if(!G.unemp&&P.y===G.year){P.ids=(P.ids||[]).filter(eligible);if(!P.ids.length)P.back=false;}e.void=true;return '현재 함께 밀어줄 추천 선수가 없어 이 제안은 끝났습니다. 아무것도 바꾸지 않았습니다.'; }
  P.ids=ids; if(i===0){ P.back=true; m.rel=clamp(m.rel+4,0,100); for(const id of ids){ const p=G.players[id]; if(p)p.mor=clamp((p.mor??60)+5,0,100); } const hurt=[]; for(const id of ids){ const p=G.players[id]; if(!p)continue; for(const q of playersOf(G.user))if(q!==p&&!e.data.ids.includes(q.id)&&q.isP===p.isP&&pSlot(q)===pSlot(p)&&!q.ys){ q.mor=clamp((q.mor??60)-3,0,100); hurt.push(q.name); } } /* 같은 자리 경쟁자는 출전 기회가 줄어 기분이 내려간다 */ return '감독과 함께 밀어주기로 했습니다. 감독 관계 개선.'; } P.back=false; m.rel=clamp(m.rel-2,0,100); return '감독 관계 조금 악화.'; } };
function mpickMult(p){ if(p.team!=null&&(p.team!==G.user||G.unemp))return aiMpickMult(p); const P=G.mpick; const m=G.mgr[G.user]; return P&&P.back&&P.y===G.year&&P.ids.includes(p.id)&&p.team===G.user&&m&&!m.interim&&(P.mid==null||P.mid===m.id)?1.3:1; } /* 그 감독이 밀던 선수: 감독이 바뀌거나 대행 체제면 끝 */
/* ===== 핵심 유망주 지정 (cafe 11-28 kimkimz: "real clubs single out core prospects and raise them step by step"; owner 11-28 approved) =====
 Every club's GM may name up to CP_N domestic players aged 26 or younger as this season's core prospects (not 육성선수, not away/military).
 Owner 11-28: no growth multiplier. Core prospects are managed more, through the existing systems: coaches train them one step harder
 (trnIAuto, policy caps and injury risk unchanged), the manager leans toward playing them in the 1st team (polBonus +1.2 = mgrFitB), in the 2nd team they are a
 standing 2군 regular request (futReqCandidate), and they come first for overseas programs (our list order/default, AI top-up x1.8). Mood +3, rivals at the slot -3. Picks are locked for the season (no swap). Stored as team.core = {y, ids}.
 AI GMs pick the same way a week after opening (aiCorePlan: own estimate = pot + hashed GM error, no RNG); off while the world is built. */
const CP_N=2;
function cpOk(p,tid){ return !!p&&p.team===tid&&!p.foreign&&!p.prospect&&p.age<=26&&!p.ys&&!(p.joinY>G.year)&&!isAway(p); }
function cpIds(tid){ const t=team(tid), C=t&&t.core; return C&&C.y===G.year?(C.ids||[]):[]; }
function cpApply(tid,p){ const t=team(tid); if(!t.core||t.core.y!==G.year)t.core={y:G.year,ids:[]}; t.core.ids.push(p.id); p.mor=clamp((p.mor??60)+3,0,100);
  const hurt=[]; for(const q of playersOf(tid))if(q!==p&&!t.core.ids.includes(q.id)&&q.isP===p.isP&&pSlot(q)===pSlot(p)&&!q.ys){ q.mor=clamp((q.mor??60)-3,0,100); hurt.push(q.name); } return hurt; }
function cpWhyNot(pid){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const p=G.players[+pid]; if(!p||p.team!==G.user)return '우리 선수가 아닙니다.';
  if(cpIds(G.user).includes(p.id))return `${p.name}은(는) 이미 올해 핵심 유망주입니다.`;
  if(!cpOk(p,G.user))return p.foreign?'외국인 선수는 지정할 수 없습니다.':p.age>26?'26세 이하 선수만 지정할 수 있습니다.':p.ys?'육성선수는 정식 선수로 등록한 뒤 지정할 수 있습니다.':'지금은 지정할 수 없는 선수입니다(입대·이탈·합류 전).';
  if(cpIds(G.user).length>=CP_N)return `올해 핵심 유망주는 ${CP_N}명까지입니다(${cpIds(G.user).map(id=>G.players[id]?.name).filter(Boolean).join(', ')}). 지정은 시즌 끝까지 유지됩니다.`;
  return ''; }
function corePick(pid){ const e=cpWhyNot(pid); if(e)return e; const p=G.players[+pid]; const hurt=cpApply(G.user,p);
  return `${p.name}을(를) ${G.year} 핵심 유망주로 지정했습니다. 올해 코치진이 훈련을 한 단계 더 시키고, 감독은 기용 쪽으로 기울며, 2군에 있으면 2군 주전으로 꾸준히 뜁니다. 해외 연수 신청 목록에서도 먼저 나옵니다. 기분이 오릅니다.${hurt.length?` 같은 자리 ${hurt.slice(0,3).join(', ')}의 기분은 조금 내려갑니다.`:''} 지정은 시즌 끝까지 유지됩니다(${cpIds(G.user).length}/${CP_N}).`; }
function aiCpPlan(){ if(WORLD_BUILD)return; for(const t of G.teams){ if(t.id===ME()||(t.core&&t.core.y===G.year))continue; t.core={y:G.year,ids:[]};
    const mp=t.mpick&&t.mpick.y===G.year&&t.mpick.back?new Set(t.mpick.ids||[]):new Set();
    const active=aiRecruitOn(t.id);
    const C=domestic(t.id).filter(p=>cpOk(p,t.id)&&!mp.has(p.id)&&(!active||!(p.injOut>90)&&!p.hold))
      .map(p=>({p,fut:active?aiYouthGrade(t,p):clamp(Math.round(p.pot+hn('gcore'+t.id+':'+G.year,p.id)*4),20,80)}))
      .filter(x=>x.fut-ovr(x.p)>=5).sort((a,b)=>(active?aiYouthValue(b)-aiYouthValue(a):
        (b.fut-ovr(b.p)*.3)-(a.fut-ovr(a.p)*.3))||a.p.id-b.p.id).slice(0,CP_N);
    for(const x of C)cpApply(t.id,x.p); } }
/* 감독 안목 성적표: 예측과 실제 성장 비교 (시즌 끝에) */
function mgrEyeReport(){ const m=G.mgr[G.user]; const P=G.mpick; if(!m||!P||P.y!==G.year||!P.ids.length)return; const L=P.ids.map(id=>G.players[id]).filter(Boolean); if(!L.length)return;
  const txt=L.map(p=>{ const h=(p.oh||[]).slice(-2); const d=h.length===2?h[1].o-h[0].o:0; return `${p.name} ${d>=0?'+':''}${d}`; }).join(', '); (G.mpickLog=G.mpickLog||[]).unshift({y:G.year,mid:m.id,txt,back:P.back}); if(G.mpickLog.length>10)G.mpickLog.length=10; }
/* 관계가 주는 것: 선수단 분위기(경기력), 좋으면 공개 지지, 나쁘면 언론 불화설·사퇴 */
function mgrRelBoost(p){ if(p.team==null)return 0; const m=G.mgr[p.team]; if(!m||m.interim)return 0; const rel=p.team===G.user?m.rel:65; /* AI 구단은 프런트·감독이 무난한 관계(65)로 본다: 우리만 받던 보정의 비대칭(검수 11-05) */ return clamp((rel-55)/60,-.5,.4); }
function mgrRelWeek(){ const m=G.mgr[G.user]; if(!m||m.interim||staffOff()||period()!=='season')return; mgrFix(m); prInit();
  /* 도움말은 관계 단계 말(relLabel)로 안내한다(11-14): 예전 78 이상·25 이하를 가장 가까운 단계 경계(막역한 사이 80 이상·껄끄러운 사이 30 미만)로 맞췄다 */
  if(m.rel>=80&&R()<.08){ news('언론',`${m.name} 감독 "단장님과 호흡 최고"`,'프런트와 현장이 한 방향을 보고 있다는 평가입니다.',2); G.pr.press=clamp(G.pr.press+1,0,100); }
  if(m.rel<30&&R()<.15){ news('언론',`${tshort(G.user)} 감독-단장 불화설`,`${m.name} 감독이 프런트 결정에 불만을 드러냈습니다.`,-2); G.pr.fan=clamp(G.pr.fan-1,0,100); G.pr.press=clamp(G.pr.press-2,0,100);
    if(m.ego>=65&&m.rel<=15&&R()<.3){ const nm=m.name; resignMgr(); mail('감독실',`${nm} 감독 자진 사퇴`,`${nm} 감독이 "더는 함께하기 어렵다"며 물러났습니다. ${interimWho(G.mgr[G.user])}이(가) 감독대행을 맡습니다. 새 감독을 선임하세요.`,{imp:true,kind:'감독',acts:[{l:'감독 후보',a:'go',v:'staff:mgr'}]}); } } }
/* ===== 스타 파워: 수상·기록·활약이 마케팅 수입이 된다 ===== */
function starPower(p){
  let feats=0;
  for(const x of G.feats||[])if(x.pid===p.id&&x.maj&&x.y>=G.year-1)feats++;
  return starPowerOf(p,feats,seasonTotal(p,G.year,'1군'));
}
function starPowerOf(p,feats,h){ let s=0; for(const a of (p.aw||[])){ const y=+String(a).slice(0,4); const age=G.year-y; if(age>2||isNaN(y))continue; const w=age===0?1:age===1?.7:.4;
    s+=(a.includes('대표팀 영웅')?22:a.includes('MVP')?40:a.includes('신인왕')?20:a.includes('골든')?15:5)*w; }
  s+=feats*8; if(h){ const w=warOf(h,p); if(w>=4)s+=(w-3)*5; } if(p.hype&&p.hype.until>=G.day)s+=p.hype.v||0; /* 언론 플레이로 띄운 선수 */ s+=ovsStar(p); /* 해외파 복귀 이름값(카페 11-14) */ if(p.foreign)s*=.6; return Math.round(s); }
/* 해외파 이름값(카페 11-14: MLB에서 돌아온 스타가 이름값 28점으로 떨어짐). 돌아온 뒤 세 시즌 동안 해외에서 뛴 리그·시즌·성적만큼 더한다(돌아온 해 1, 다음 해 .7, 그다음 .4).
   빅리그는 1군에서 뛴 시즌마다 크게, 마이너·2군 시즌은 조금. 국내 성적이 쌓이면 원래 계산이 그 몫을 이어받는다 */
function ovsStar(p){ let v=0;
  for(const a of G.abroad||[]){
    if(a.id!==p.id||!a.back||a.backY==null||!(G.year-a.backY<=2))continue;
    const w=[1,.7,.4][G.year-a.backY]||0; const big=(a.lines||[]).filter(l=>l.lvl===a.lg&&((l.pa||0)>=200||(l.outs||0)>=240)).length, minor=(a.lines||[]).length-big;
    v+=w*Math.min(60,(a.lg==='MLB'?14:9)*big+3*minor+(big>0&&a.lg==='MLB'?12:0)); }
  return v; }
// One roster pass for the top three and the attendance milestone. The daily
// attendance cache and the uncached fan snapshot deliberately stay separate.
function clubStarReport(tid){
  const feats=new Map(), leaders=[], c=G.cal;
  const season=c&&G.day>=c.open&&G.day<=c.end;
  let milestone=false;
  for(const x of G.feats||[])if(x.maj&&x.y>=G.year-1)feats.set(x.pid,(feats.get(x.pid)||0)+1);
  for(const p of playersOf(tid??G.user)){
    const h=seasonTotal(p,G.year,'1군'), s=starPowerOf(p,feats.get(p.id)||0,h);
    if(s>0)leaders.push({p,s});
    if(season&&(p.hstk>=25||h?.hr>=42||h?.h>=180))milestone=true;
  }
  const L=leaders.sort((a,b)=>b.s-a.s).slice(0,3);
  return {top:{v:sum(L.map(x=>x.s)),L},milestone};
}
function teamStar(tid){ return clubStarReport(tid).top; }

/* ===== FA 영입 설득: 꼭 잡아야 하는 FA를 위해 구단주에게 근거를 들고 가서 자금을 받아 온다 =====
   샐러리캡(경쟁균형세 상한) 안에서만 요청할 수 있다. 근거는 실제 데이터로 힘이 정해지고, 구단주 성향마다 귀에 들어오는 근거가 다르다.
   목표를 약속하면 승인 가능성이 오르지만, 그 약속은 다음 시즌 구단주 목표에 그대로 들어간다 */
const PITCH_ARG={
  win:{l:'전력 보강',d:'이 자리가 약점이고, 이 선수가 오면 순위가 오른다'},
  star:{l:'흥행·마케팅',d:'스타가 오면 관중·광고·상품 수입이 오른다'},
  value:{l:'계약 가치',d:'나이와 기량을 보면 이 금액이 오히려 싸다'},
  keep:{l:'우리 선수 지키기',d:'떠나면 전력과 팬심을 함께 잃는다'}};
const PITCH_W={win:{win:1,star:.45,value:.35,keep:.6},profit:{win:.35,star:.55,value:1,keep:.45},pr:{win:.5,star:1,value:.3,keep:.9}};
const PITCH_CMT={rank:{l:'시즌 목표 순위 한 계단 상향',v:1},fan:{l:'팬 여론 목표 +5',v:5},sup:{l:'모기업 적자 보전 목표 5%p 축소',v:.05}};
function pitchInfo(pid){ const p=G.players[pid]; const t=team(G.user); if(!p||!p.ask)return null; const annual=p.ask.annual,amt=faGrantAmt(p,annual),C=faSupportCap(p,annual),block=faSupportTargetWhy(p);
  const capRoom=C.room,capOK=C.ok; let room=0; try{ room=budget().roomGoal; }catch(e){}
  const k=pSlot(p); const sr=slotRanks(G.user)[k]; const cur=k==='SP'||k==='RP'?null:depth(G.user).ln[k]; const gap=cur?ovr(p)-ovr(cur):ovr(p)-50;
  const own=p.faFrom===G.user; const S={
    win:clamp((sr.rank-2)/7,0,1)*clamp((gap+2)/9,0,1)*(raceEqT(G.user,uRank())<=7?1:.7),
    star:clamp((ovr(p)-53)/10,0,1)+(p.aw&&p.aw.length?.15:0)+(p.fr?.1:0),
    value:clamp((31-p.age)/6,0,1)*clamp(1.15-annual/Math.max(1,faWorth(t,p)),0,1)+(p.age<=28?.15:0),
    keep:own?(p.fr?1:.6):0};
  for(const x in S)S[x]=Math.round(clamp(S[x],0,1)*100)/100;
  const w=PITCH_W[t.owner]||PITCH_W.win; return {p,annual,amt,capOK,capRoom,capSeason:C.s,capAfter:C.pay,block,room,need:Math.max(0,annual-room),S,w,own,done:faPitchReported(pid),mgrPoints:mgrOffice.backing(G.user,{k:'fa',pid})?.points,slot:SLOTK[k]||posLabel(p),rank:sr.rank,gap}; }
function pitchOdds(pid,args,cmts){ const I=pitchInfo(pid); if(!I)return 0; const t=team(G.user); let o=ownOdds(I.amt,{k:'fa',pid});
  for(const a of (args||[]).slice(0,2))o+=.22*(I.w[a]||0)*(I.S[a]||0);
  for(const c of (cmts||[]))o+=c==='rank'?(t.owner==='win'?.12:.06):c==='fan'?(t.owner==='pr'?.1:.04):c==='sup'?(t.owner==='profit'?.12:.05):0;
  return mgrOffice.bonus(G.user,{k:'fa',pid},clamp(o,.03,.95)); }
function ownerPitch(pid,args,cmts){ const I=pitchInfo(pid); const t=team(G.user); const B=bossOf(G.user); if(!I)return '대상 선수가 없습니다.';
  if(t.indie)return '독립구단이라 모기업 지원이 없습니다.'; if(I.block)return I.block; if(!I.capOK)return `샐러리캡 안에서만 요청할 수 있습니다. 남은 캡 ${money(I.capRoom)}, 필요 ${money(I.annual)}.`;
  if(I.done)return '이 선수 건은 이번 FA 시장에서 이미 구단주에게 보고했습니다.'; if(!ownAskLeft())return ownAskNote();
  args=(args||[]).filter(a=>PITCH_ARG[a]).slice(0,2); cmts=(cmts||[]).filter(c=>PITCH_CMT[c]); if(!args.length)return '설득할 근거를 하나 이상 고르세요.';
  const pr=pitchOdds(pid,args,cmts); const ok=R()<pr; (G.pitched=G.pitched||{})[faPitchKey(pid)]=true; const o=dobj(G.day);
  const best=[...args].sort((a,b)=>I.w[b]*I.S[b]-I.w[a]*I.S[a])[0]; const weak=args.filter(a=>I.S[a]<.35);
  const g={y:sponSeason(),mk:o.y*100+o.m,d:G.day,amt:I.amt,pur:{k:'fa',pid},ok,by:'gm',st:ok?'open':'no',until:grantFaEnd(),pitch:{args,cmts}};
  const help=mgrOffice.used(G.user,g.pur,ok);
  if(help)g.mgrPoints=help.points;
  grantAdd(g); if(G.grants.length>40)G.grants.length=40;
  if(ok){ grantApply(I.amt); const ny=G.year+(period()==='off'||period()==='post'?1:0); for(const c of cmts)(G.pitchCommit=G.pitchCommit||[]).push({y:ny,k:c,v:PITCH_CMT[c].v,l:PITCH_CMT[c].l});
    mail('구단주실',`구단주 승인: FA ${I.p.name} 영입 자금 ${money(I.amt)}`,`${B.own.name} 구단주: "${PITCH_ARG[best].l} 이야기가 설득력 있었습니다. ${I.p.name}을(를) 꼭 잡으세요."\n\n${g.y}시즌 모기업 지원 한도가 ${money(I.amt)} 늘었습니다.${cmts.length?`\n약속한 목표: ${cmts.map(c=>PITCH_CMT[c].l).join(', ')}. 다음 시즌 구단주 목표에 들어갑니다.`:''}\n영입하지 못하면 구단주 신뢰가 깎입니다.`,{kind:'구단주',imp:true,acts:[{l:'FA 시장',a:'go',v:'transfer:fa'}]});
    return `승인: ${money(I.amt)}을(를) 받았습니다.`; }
  t.trust=clamp(t.trust-1,0,100);
  const why=weak.length?`${weak.map(a=>PITCH_ARG[a].l).join(', ')} 근거가 약합니다.`:t.owner==='profit'?'숫자로 보면 아직 확신이 안 섭니다.':t.owner==='win'?'그 돈이면 다른 데 쓰는 게 낫겠습니다.':'지금은 때가 아닙니다.';
  { const sj=`구단주 반려: FA ${I.p.name} 영입 자금`, bd=`${B.own.name} 구단주: "${why}" 구단주 신뢰 조금 하락.`; if(!ownPushOffer({k:'fund',amt:I.amt},sj,bd,g))mail('구단주실',sj,bd,{kind:'구단주'}); }
  return `반려: ${why}`; }
