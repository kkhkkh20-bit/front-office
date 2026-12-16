/* FA 등록일수(실제는 시즌 145일 이상 1군 등록): 게임에서는 1군에서 시즌 대부분을 보낸 해를 인정(야수 85경기·260타석, 투수 40경기·90이닝·선발 16경기 중 하나). 팀당 한 해 16명 안팎이 채운다 */
/* KBO 1군 등록일수: 정규시즌 동안 매일 센다. 1군 등록 중이면 1일, 등록 중 다쳐 빠졌으면 부상자 명단으로 시즌 30일까지, 국가대표 차출 기간도 등록으로 인정.
   고액 연봉(3억 원 이상) 선수가 다치지 않았는데 1군에 없으면 하루 연봉의 1/600을 감액한다(타자는 개막부터, 투수는 개막 7경기 뒤부터). */
/* 등록일 하루: 구단별 기록이 없던 옛 저장은 그때까지의 합계를 n0으로 남긴다(검수 11-09ze: 이적 한 번에 51일→0일) */
function regAdd(R,tid){ if(!R.tm){ if(R.n)R.n0=R.n; R.tm={}; } R.n++; R.tm[tid]=(R.tm[tid]||0)+1; }
function regDaily(){ const c=G.cal; if(!c||G.day<c.open||G.day>c.end)return; if(G.day===c.open)G.regTrk=G.year; if(G.regTrk!==G.year||!entryOn())return; G.sea.cut=G.sea.cut||{};
  for(const p of Object.values(G.players)){ if(p.team==null||p.prospect||p.joinY>G.year)continue; const R=p.regD&&p.regD.y===G.year?p.regD:(p.regD={y:G.year,n:0,il:0});
    const nt=p.ntAway>G.day&&p.ntFrom<=G.day; if(milServing(p))continue; /* 복무 중이면 1군 표시가 남아 있어도 등록일 없음(검수 11-07) */ if(p.e1){ regAdd(R,p.team); p.e1L=G.day; p.e1T=p.team; continue; } if(p.ys)continue; /* 육성선수(정식 등록 전)·입대한 선수는 대표 차출·재활 인정 없음 */ if(nt){ regAdd(R,p.team); continue; }
    if(p.injOut>0){ const active=injEpisode(p), credited=(p.injHist||[]).some(h=>!h.farm&&(h.t??p.team)===p.team&&(h.bk==null||h.bk>G.day)&&(h.ret!=null?h.ret>G.day:h===active||h.d+(h.days||0)>G.day)&&p.e1L!=null&&p.e1L>=h.d-1&&(p.e1T??p.team)===p.team); if(credited&&R.il<30){ /* 실제 1군 부상의 열린 재활 기간만 인정한다. 더 짧은 2군 겹진단이 기존 인정을 지우거나 연장하지 않는다(검수 11-18 #453). */ regAdd(R,p.team); R.il++; } continue; }
    if(!p.foreign&&p.sal>=300&&!milServing(p)&&!p.ys&&(!p.isP||regTeamGP(p.team)>=7)){ G.sea.cut[p.team]=(G.sea.cut[p.team]||0)+p.sal/600; R.cut=(R.cut||0)+1; } } }
/* completed regular-season games of the club before today's games (regDaily runs before playDay): the pitcher cut starts after 7 games, not 8 calendar days (draft/military review 12-02: postponements) */
function regTeamGP(tid){ const r=G.sea&&G.sea.rec&&G.sea.rec[tid]; return r?(r.w||0)+(r.l||0)+(r.t||0):0; }
/* 그 구단 소속으로 쌓은 등록일수(2차 드래프트 의무 등록) */
function regNT(p,tid){ const R=p.regD&&p.regD.y===G.year?p.regD:null; return R?(R.tm?(R.tm[tid]||0):(p.team===tid&&!(p.tLog||[]).some(x=>x.y===G.year&&G.cal&&x.d>=G.cal.open&&x.d<=G.cal.end)?R.n:0)):0; } /* 구단별 기록이 없는 옛 저장: 그 정규시즌 중 이적이 없을 때만 전부 그 구단 몫(검수 11-07) */
function regN(p){ return p.regD&&p.regD.y===G.year?p.regD.n:0; }
/* 1시즌 인정: 등록 145일 이상. 모자란 해의 등록일수는 쌓아 두었다가 합쳐서 145일이 되면 1시즌(KBO). 등록일수를 세지 못한 해(예전 저장)는 예전 기준(출전량)으로 본다 */
function svcCredit(p){ if(p.foreign){ p.svc++; return; } if(G.regTrk===G.year){ const n=regN(p); if(n>=145){ p.svc++; return; } p.svcD=(p.svcD||0)+n; if(p.svcD>=145){ p.svcD-=145; p.svc++; } return; } if(faSvcOk(p))p.svc++; }
function faSvcOk(p){ if(G.regTrk===G.year){ const n=regN(p); return n>=145||((p.svcD||0)+n>=145); } const h=seasonTotal(p,G.year,'1군'); if(!h)return false; return p.isP?((h.g||0)>=40||(h.outs||0)>=270||(h.gs||0)>=16):((h.g||0)>=85||(h.pa||0)>=260); }
/* 자격이 있어도 신청은 선수 몫: 시장 가치가 낮거나 나이가 많으면 신청하지 않고 남는다(애매한 선수는 시장에 나가 봐야 헐값 1년이라 대부분 신청하지 않는다) */
/* 불러오기 수리(구단주 11-19 수요·공급 시장가): 열린 FA 시장의 요구액을 새 시장가로 한 번 다시 매긴다(난수 없음, 두 번 불러도 같다). 그 겨울 분위기는 이미 정해져 있다 */
function vetAskLoadFix(){
  if(WORLD_BUILD)return;
  const F=G.fa, C=G.contract;
  if(F&&!F.closed)for(const id of F.pool||[]){
    const p=G.players[id]; if(!p||p.team!=null||!p.ask||p.foreign||p.age<34)continue;
    const cap=vetValue(p,p.ask.years);
    p.ask.annual=Math.min(p.ask.annual,cap);
    if(p.ask0!=null)p.ask0=Math.min(p.ask0,cap);
    const n=F.neg?.[id]; if(n?.counter&&n.counter.annual>vetValue(p,n.counter.years))n.counter=null;
    const final=F.mk?.[id]?.final;
    if(final?.bids)final.bids=final.bids.filter(o=>o.annual<=vetValue(p,o.years));
  }
  if(C&&!C.done)for(const id of C.ended||[]){
    const p=G.players[id], n=C.neg?.[id];
    if(!p||p.foreign||p.age<34||(n&&n.st!=='open')||salMilLocked(p))continue;
    if(p.newSal!=null)p.newSal=vetRenewLimit(p,p.newSal);
    if(n){ n.off=vetRenewLimit(p,n.off); n.ask=vetRenewLimit(p,n.ask); }
  }
}
function faAskMigrate(){ const F=G.fa; if(!F||F.closed||F.askV===2||!Array.isArray(F.pool))return 0; G.faMkt=G.faMkt||{}; { const y=F.y0??G.year; if(G.faMkt[y]==null){ F.askV=2; return 0; } } /* review 12-13: same season as faMktNow (legacy markets have no y0); no stored mood = keep the saved ask, no main R() */ /* 분위기가 아직 없으면(공시 전) 공시 때 새 식으로 매긴다 */
  _mkD.k=null; _mkP.k=null; _mkS.k=null; let n=0; for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null||!p.ask)continue; const a=faAsk(p).annual; p.ask={...p.ask,annual:a}; p.ask0=a; n++; } F.askV=2; return n; }
/* 신청 확률(구단주 11-19 정정): 주전급(종합 52 이상)은 성적이 보통·좋으면 반드시 신청한다(확률 1: 호출부의 R() 한 번은 그대로 두고 문턱만 확정). 미루는 것은 본인 성적이 떨어진 해뿐(faDeclWhy).
   주전급 아래(종합 52 미만)는 미루기가 아니라 '잔류 선택'이다: 시장에 나가도 계약을 얻기 어려워 FA를 신청하지 않고 원소속 구단 보류 선수로 남는다(faStayP: 종합 48+ 34%, 44+ 10%, 그 아래 3% 신청, 35세 이상은 절반, 작년에도 남았으면 +10%p). 예전에는 이 표가 주전급에도 걸려(52~58은 80%, 35세 이상 절반) 멀쩡한 주전이 FA를 건너뛰었다 */
const FA_REG_O=52;
/* 신청 포기(구단주 11-27 "이런 애가 FA 신청은 왜 하냐"): 본인 기량이 1군 언저리인 선수(종합 44 미만, 또는 주전급 아래이면서 최근 2시즌 1군 WAR 합이 0 이하·1군 출전이 거의 없음)는 대부분 신청하지 않는다(신청 6%).
   자기 기량과 기록만 본다(시장·경쟁자 정보 없음, 구단주 11-19). 신청하지 않으면 원소속 구단 보류 선수로 남아 연봉 협상·방출은 구단이 평소대로 정한다. 사용자·AI 같은 식. 시작 세계(buildWorld)에는 쓰지 않는다 */
const FA_FR_O=44, FA_FR_P=.06;
function faFrWar(p){ let w=0; for(const y of [G.year,G.year-1]){ const h=seasonTotal(p,y,'1군'); if(h)w+=warOf(h,p); } return Math.round(w*10)/10; }
function faFringe(p){ if(WORLD_BUILD||!p)return false; const o2=ovr(p)+pvShift(p); if(o2>=FA_REG_O)return false; if(o2<FA_FR_O)return true; let w=0; try{ w=faFrWar(p); }catch(e){ return false; } return w<=0; }
function faStayP(p){ const o2=ovr(p)+pvShift(p); if(o2>=FA_REG_O||woActive(p,p.team))return 1; /* 12-06d: a player who wants out always files (29e) */ let dp=o2>=48?.34:o2>=44?.1:.03; if(p.age>=35)dp*=.5; if(p.faSkip)dp+=.1; if(faFringe(p))dp=Math.min(dp,FA_FR_P); return dp; }
/* FA 계약이 그냥 끝난 선수: 예전처럼 시장에 나가되(확률 1), 1군 언저리 선수만 대부분 신청하지 않고 자격을 다음 해로 넘긴다(faHold) */
function faCtEndP(p){ return woActive(p,p.team)?1:(faFringe(p)?FA_FR_P:1)*legStayK(p); } /* 12-06d review: a player who wants out files here too */
function faDeclP(p,ctx){ const dp=faStayP(p)*(woActive(p,p.team)?1:legStayK(p)); /* club legends mostly stay (29f) */ if(!ctx||woActive(p,p.team))return dp; /* 12-06d review: wants out = files even after a down year (dp is 1) */ return faDeclWhy(p,ctx).k*dp; }
/* 우리 선수가 신청하지 않았을 때 알릴 까닭: 성적 하락으로 미룸 / 주전급 아래의 잔류 선택 */
function faSkipWhy(p,ctx){ const L=[...faDeclWhy(p,ctx).L]; if(legStayK(p)<1)L.push('구단 레전드로 남기를 택함'); if(faFringe(p)){ let w=0; try{ w=faFrWar(p); }catch(e){} L.push(`본인 기량이 1군 경쟁에 못 미친다고 보고 FA 신청 대신 잔류를 택함(최근 2시즌 1군 WAR ${w.toFixed(1)})`); } else if(faStayP(p)<1)L.push('시장에서 계약을 얻기 어렵다고 보고 잔류를 택함'); return L; }
/* FA 신청 미루기(구단주 11-19 정정: "본인 성적이 나쁘지 않으면 미루지 않는다. 나이만 먹기 때문이다. 경쟁 상황은 선수가 미리 알 수 없다"):
   본인 성적만 본다. 올해 성적이 3년 수준보다 뚜렷이 낮은(-2 이상) 선수만 한 해 미루기도 하고, 나이가 많을수록 덜 미룬다(29세 이하 신청 55%, 32세 이하 68%, 34세 이하 85%, 35세부터는 미루지 않음).
   공개된 지난겨울 시장 분위기가 차가웠으면 이 경우에만 조금 더 미룬다(최대 -6%p 안팎). 보통·좋은 성적의 선수는 시장·경쟁자 수와 상관없이 그대로 신청한다.
   자리 경쟁자 수·예상 청산값은 쓰지 않는다. 사용자·AI 같은 식. 난수는 호출부의 R() 한 번 그대로 */
function faDeclWhy(p,ctx){ const c=ctx&&ctx.m&&ctx.m[p.id]; if(!c||!c.down||p.age>=35)return {k:1,L:[]}; const L=['올해 성적이 떨어져 한 해 더 보고 나가려 함']; let k=p.age<=29?.55:p.age<=32?.68:.85;
  if(ctx.mood<.99){ k*=1-Math.min(.1,(.99-ctx.mood)*1.5); if(ctx.mood<=.95)L.push('지난겨울 FA 시장이 차가움'); } return {k:clamp(k,.45,1),L}; }
/* 자격자의 올해 성적 하락 여부만 한 번에 매긴다(본게임 난수 없음). 분위기는 지난겨울 값(공개된 값)만 읽는다: 올해 분위기는 FA 공시 때 정해진다 */
function faDeclPrep(all){ const y=G.year, mood=G.faMkt&&G.faMkt[y-1]!=null?G.faMkt[y-1]:1.08, m={};
  for(const p of all){ if(p.foreign||p.extNext||p.team==null||(p.svc||0)<faSvc(p))continue; let down=false; try{ const a=perfOvr(p,1),c3=perfOvr(p,3); down=a!=null&&c3!=null&&a<=c3-2; }catch(e){} m[p.id]={down}; } return {mood,m}; }
/* 올 시즌 뒤 FA 예정자(시즌 중 미리 보기): FA 계약 마지막 해, 자격을 채우고도 남았던 선수, 올해 1군 등록일수를 채우면 자격을 얻는 선수.
   why: end(계약 만료) · re(자격 보유) · svc(등록일수 필요, sure=지금 이미 채웠나) */
function faAssessDay(y=G.year){ if(y!==G.year)return dnum(y,11,1); const fin=G.ps&&G.ps.finDay, last=G.last&&G.last.y===y&&G.last.d; return Math.max(dnum(y,11,1),fin!=null&&dobj(fin).y===y?fin:0,last||0,G.day>=dnum(y,11,1)?G.day:0); }
function faUpcoming(p0){ if(G.rolled===G.year||(G.fa&&G.fa.y0===G.year))return []; const L=[];
  for(const p of p0?[p0]:Object.values(G.players)){ if(p.team==null||p.foreign||p.extNext||(p.joinY>G.year))continue; if(milOn(p,faAssessDay()))continue; /* 11월에도 복무 중이면 FA 신청 불가 */ /* KBO FA는 나이 제한이 없다: 38세 이상도 은퇴 예상만 빼고 올린다(검수 11-06) */ if(retireVetRule(p))continue; /* 은퇴 예상(은퇴 기준과 같은 함수) */
    let why=null, sure=true; const svcEnd=(p.svc||0)+(faSvcOk(p)?1:0);
    let free=false; /* 옵트아웃·구단 옵션 포기로 나오는 선수: 실제 공시(offseason)와 같은 규칙으로 재자격 기간을 면제하고 신청도 확정(검수 11-09r) */
    if(p.faC){ const out=ctOn(p)&&p.pOut&&!p.pOut.used&&p.pOut.y<=G.year&&(p.yrs||0)>1&&pOutDecide(p,faSvcOk(p)?1:0); /* 스토브리그처럼 올해 등록일수까지 센다(검수 11-09zzb) */ if((p.yrs||0)>1&&!out)continue;
      let opt=false; if(!out&&p.cOpt&&!p.cOpt.used&&ctOn(p)){ if(p.cOpt.dec??cOptAI(p))continue; /* 실행할 구단 옵션: FA가 아니라 계약 연장 */ free=true; opt=true; }
      if(!out&&!opt&&!p.ext&&faRqWait(p,G.year))continue; /* owner 12-04: FA deal ends before re-qualification -> stays a reserve, not an upcoming FA (same rule as offseason) */
      if(out||!p.ext&&(p.yrs||0)<=1)free=true; why=out?'out':'end'; }
    else if((p.svc||0)>=faSvc(p))why='re';
    else if((p.svc||0)===faSvc(p)-1){ why='svc'; sure=faSvcOk(p); if(!sure&&G.regTrk===G.year&&(p.svcD||0)+regN(p)+Math.max(0,(G.cal&&G.cal.end||G.day)-Math.max(G.day,(G.cal&&G.cal.open||G.day)-1))<145)continue; }
    else continue;
    if(why!=='svc'&&svcEnd<faSvc(p))continue; if(p.lastFA!=null&&G.year<faRqY(p)&&!free&&p.faHold==null)continue; { const rk=ovsRetLockUp(p); if(rk===2)continue; if(rk===1)sure=false; } /* posting returnee FA clock: credited seasons back home (cafe 12-03, review C1205-03) */
    L.push({p,why,sure,dp:free?(why==='out'||p.cOpt&&!p.cOpt.used&&ctOn(p)?1:faCtEndP(p)):faDeclP(p)}); }
  return L; }
function faCapLimit(F=G.fa){ if(!F)return 2; if(F.cap===2||F.cap===3)return F.cap; return new Set([...(F.pool||[]),...(F.results||[]).map(r=>r.id)]).size>20?3:2; }
function faCapN(){ const n=faCapLimit(); if(G.fa)G.fa.cap=n; return n; } /* 구버전 한도는 최초 시장 인원을 한 번 복구해 고정한다 */
/* 합의한 다음 시즌 다년계약(extNext)을 지금 계약으로 바꾼다(결산·불러오기 수리 공통). sy: 계약 첫 시즌 */
/* 계약 연차가 멈추면 같은 계약의 기한부 조항도 한 시즌씩 미룬다. */
function ctMilShift(p,y){ if(!ctOn(p))return; if(p.ntc!=null&&p.ntc>=y)p.ntc++; for(const x of [p.capB,p.opt,p.roleProm])if(x&&x.until!=null&&x.until>=y)x.until++; if(p.cOpt&&!p.cOpt.used&&p.cOpt.at!=null&&p.cOpt.at>=y)p.cOpt.at++; if(p.pOut&&!p.pOut.used&&p.pOut.y!=null&&p.pOut.y>=y)p.pOut.y++; }
function ctMilClauseFix(p0){ let n=0; for(const p of p0?[p0]:Object.values(G.players||{})){ if(!p.faC||!ctOn(p)||!(p.milPause>0))continue; const sy=p.ctB&&p.ctB.sy!=null?p.ctB.sy:!p.ext&&p.lastFA!=null?p.lastFA+1:null, m=milPeriod(p); if(sy==null||!m||m.until<=dnum(sy,1,1))continue; const ys=[]; for(let y=Math.max(sy,dobj(m.from).y);y<=Math.min(G.year,dobj(m.until).y);y++)if(milOn(p,dnum(y,11,1)))ys.push(y); const count=Math.min(p.milPause,ys.length), done=p.milClausePause||0; for(let i=done;i<count;i++){ctMilShift(p,ys[i]);n++;} if(count>done)p.milClausePause=count; } return n; } /* 현재 계약 시작일과 실제 복무 기간으로 확인되는 옛 휴지 연차만 복원한다. */
function ctMilPause(p){ if(p.milPauseY===G.year)return; ctMilClauseFix(p); p.milPauseY=G.year; p.milPause=(p.milPause||0)+1; ctMilShift(p,G.year); p.milClausePause=(p.milClausePause||0)+1; }
function extNextApply(p,sy){ const x=p.extNext; if(!x)return; termsClear(p); if(x.terms)termsApply(p,x.terms,'ext',sy,true); else try{ sqSignFix(p,'ext',x.years,sy); }catch(e){} p.sal=x.annual; p.yrs=x.years; p.cyrs=x.years; p.faC=true; p.ext=true; delete p.extNext; }
/* 불러오기 수리(제보 11-16): 결산을 이미 지났는데 시작하지 않은 다년계약(상무 복무 중이라 건너뛴 예전 저장)은 지금 계약으로 되살린다. 우리·다른 구단 선수 같게.
   합의 시점은 선수 이력의 '비FA 다년계약' 기록으로 본다: 시즌 중(10월 전) 합의는 그해 결산에서, 결산 때 합의(AI)는 다음 해 결산에서 시작한다 */
function extStaleFix(){ let n=0; for(const p of Object.values(G.players||{})){ if(!p||!p.extNext||p.foreign||p.team==null)continue; const e=[...(p.story||[])].reverse().find(s=>s&&/^비FA 다년계약/.test(s.t||'')); if(!e||e.y==null)continue;
    const ins=e.d!=null&&e.d<dnum(e.y,10,1); /* 시즌 중 합의 */ const due=G.year-e.y>=2||(G.year-e.y===1&&(G.rolled===G.year||ins))||(G.year===e.y&&G.rolled===G.year&&ins); if(!due)continue; extNextApply(p,ctSeason()); n++; } return n; }
function faOutN(tid){ const F=G.fa; return F&&F.outN?(F.outN[tid]||0):0; }
function faOutBlocked(tid,p){ return tid!==p.faFrom&&faOutN(tid)>=faCapN(); }
/* 우리 제안이 살아 있는지: 선수가 거절한 조건(rej)이나 외부 FA 한도에 걸린 제안은 없는 것과 같다 */
function faOfferLive(id){ const F=G.fa; const o=F&&F.offers&&F.offers[id]; const p=G.players[id]; return !!(o&&!o.rej&&p&&!faOutBlocked(G.user,p)); }
