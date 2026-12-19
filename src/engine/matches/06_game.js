/* ===== 경기: 타석·주자·투수 교체 ===== */
const LGP={bb:.083,k:.198,hr:.024,babip:.312};
const comb=(pb,pp,pl)=>{ const x=pb*pp/pl, y=(1-pb)*(1-pp)/(1-pl); return x/(x+y); };
const bz=()=>({pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,r:0,rbi:0,sb:0,cs:0,e:0});
/* 실책을 범한 야수: 타구가 많이 가는 자리(유격수·3루·2루)일수록, 그 자리 수비력이 낮을수록 잦다 */
/* 병살: 1루 주자가 있는 땅볼 아웃 가운데 병살이 되는 기본 확률, 병살이 아닌 포스 땅볼에서 야수 선택(앞 주자 아웃·타자 1루)의 비율.
   11-15 수비 감사(세계 16개): 예전 .225로 팀당 시즌 병살 57개(KBO·MLB 실제 팀당 100~120개), 땅볼 아웃 때 1루 주자가 진루하지 않아 포스 진루가 빠져 있었다. 둘을 함께 고쳐 경기당 득점은 그대로 */
const DP_GB=.38, FC_GB=.3;
/* 수비 보정(11-22): KBO 2026 팀 평균(시즌 실책 97 · 병살 121 · 도루 시도 119, 성공률 74% · 견제사 6 · 포일 8)에 맞춘다. 견제·포일·송구 실책은 본 난수를 쓰지 않는 별도 난수(cR)로 정하고, 새 게임 세계(사전 경기)에서는 모두 끈다. 득점 환경(경기당 득점·타율·출루율·장타율)은 그대로 둔다 */
/* 보정 장면의 수비 실력 배수: 실책 확률과 같은 식(보통 수비=1, 잘하면 0.4배까지, 못하면 2.2배까지). 투수는 견제 능력(holdOf). 실력과 상관없는 같은 확률이면 강팀·약팀 차이가 줄어든다 */
function calSk(fs,pos){ const q=fielderAt(fs,pos); return q?clamp(1+((ERRN[pos]||DEF0)-errV(q,pos,false))/20,.4,2.2)*(BP_OF[pos]&&playStyleHas(q,'arm')?1.12:1)*(pos==='C'?playStylePB(q)*pbBlk(q):1):1; } /* ratings-1213: catcher blocking (48r) */
const CAL={dp:.465,sbT:.845,sbS:.06,gbE:1.35,pko:.0042,pkoE:.0021,sbE:.08,pb:.0036,ofE:.018,phys:1,wp:.021}; /* wp: engine audit 11-30 (KBO ~0.4 wild pitches per team-game; here only with 3rd base open, like PB) */ /* phys: batted-ball physics (46c_bip_phys, 11-24) */
const ERRW={SS:1.5,'3B':1.2,'2B':1,'1B':.5,C:.5,LF:.35,CF:.35,RF:.35}, ERRN={SS:60,'2B':60,CF:63,C:56,'3B':52,'1B':49,LF:47,RF:46}; /* 실제 KBO 자리별 실책 비율에 맞춘 무게, 자리별 보통 수비력 */
/* 실책: 먼저 공이 어느 자리로 갔는지(자리별 실책 비율 무게) 고르고, 그 자리 수비수의 실력으로 실책 확률을 정한다. 수비가 약한 유격수는 실책이 크게 는다 */
function errLoc(fs){ const L=[]; let t=0; for(const p of fs.order){ const k=fs.posOf[p.id]; if(!k||!ERRW[k])continue; L.push([p,k,ERRW[k]]); t+=ERRW[k]; } if(!t)return null; let x=R()*t; for(const e of L){ x-=e[2]; if(x<=0)return e; } return L[L.length-1]; }
/* 자리별 실책 배수(타구 하나당): 강한 타구가 많은 3루가 가장 높고 1루가 가장 낮다(MLB 수비율 3루 .955 · 유격 .970 · 2루 .983 · 1루 .994).
   11-15 전에는 모든 자리가 같아 3루 실책이 시즌 5개로 2루(13개)의 절반도 안 됐다. 땅볼 기회 수로 가중한 평균이 1이라 리그 실책 수는 그대로 */
const EPOS={'3B':1.6,SS:1.15,'2B':.75,'1B':.6};
const errChance=(e,gb)=>.022*(e&&EPOS[e[1]]||1)*(e&&(ERRN[e[1]]||e[1]==='P')?clamp(1+((ERRN[e[1]]||DEF0)-errV(e[0],e[1],gb))/20,.4,2.2):1)*(playStyleHas(e?.[0],'dive')?1.08:1); /* 그 자리 보통 수비력(ERRN)보다 20 낮으면 실책 2배. 투수는 수비 능력치가 없어 기본 확률 */
const pz=()=>({outs:0,h:0,hr:0,bb:0,hbp:0,so:0,r:0,er:0,pc:0,bf:0,e:0});
/* 체력 배수: 체력 45를 1로, 높을수록 피로가 덜 쌓이고 부상 위험이 낮다(0.8~1.2) */
const staF=p=>clamp(1+(45-(p.r.sta||45))*.006,.8,1.2);
const staI=p=>clamp(1+(40-(p.r.sta||40))*.006,.8,1.2); /* 부상 배수: 리그 투수 평균 체력(약 40)을 1로 둬 전체 부상 빈도는 그대로 */
function pitFatGain(p,pc,isSP){ return (pc*(isSP?.55:.9)+(isSP?0:6))*staF(p); } /* 한 경기 등판 피로(원정 이동 피로는 따로 곱한다) */
const FAT_REST_POLICY={active:{label:'적극',bat:32,catcher:27,pen:22},normal:{label:'보통',bat:48,catcher:39,pen:38},minimal:{label:'최소',bat:72,catcher:60,pen:60}};
const fatigueOn=()=>!(WORLD_BUILD>0);
function fatiguePolicy(tid){
  const k=G.teams[tid]?.restPolicy;
  if(Object.hasOwn(FAT_REST_POLICY,k))return k;
  if(tid===ME())return 'normal';
  const m=mgrFx(tid), rest=m.interim?50:mgrRestEff(m);
  return rest>=66?'active':rest<=38?'minimal':'normal';
}
function fatigueStartStreak(p,previousGame){
  return previousGame!=null&&p.fatStart?.tid===p.team&&p.fatStart?.year===G.year&&p.fatStart.game===previousGame?p.fatStart.n:0;
}
function fatigueWeekRest(p,day){
  return fatigueOn()&&p.fatRest?.tid===p.team&&p.fatRest.until>=day;
}
/* An active policy rests susceptible players before they reach the ordinary threshold. */
function fatigueRestLimit(key,p,limit){
  return key==='active'?limit*clamp(1/Math.sqrt(injGameDurF(p.inj)),.75,1):limit;
}
function fatigueBatterRest(tid,p,pos,day){
  if(!fatigueOn())return false;
  const key=fatiguePolicy(tid), policy=FAT_REST_POLICY[key];
  const limit=fatigueRestLimit(key,p,pos==='C'?policy.catcher:policy.bat);
  return (p.fat||0)>=limit-(rainDh2(tid,day)?8:0);
}
function fatigueReliefRest(p,day){
  if(!fatigueOn())return false;
  const key=fatiguePolicy(p.team), limit=fatigueRestLimit(key,p,FAT_REST_POLICY[key].pen);
  const recent=p.lastApp===day-1;
  return (p.fat||0)>=limit || (recent&&(p.lastPc||0)>=limit);
}
function fatigueGameRisk(p,legacy,exposure=p.fat||0){
  if(!fatigueOn())return 1+Math.max(0,(p.fat||0)-60)/legacy;
  return .16+1.85*Math.min(1.30,Math.max(0,exposure)/56)**2.5;
}
/* Hard rest rules also apply to reserve searches. A long outing six days ago
   alone does not make a rested pitcher unavailable for another whole week. */
function relPitchLimit(p,day,multi,ae){
  const workload=Math.max((p.fat||0)/4,pc7(p,day)/8);
  return Math.floor(clamp(18+(p.r.sta||45)*.32+(multi?12:0)+(ae-50)/8-workload,16,65));
}
function armReliefRest(p,day){ const cd=consecDays(p,day),ago=p.lastApp==null?99:day-p.lastApp;return cd<2&&ago>0&&!(cd>=1&&(p.lastPc||0)>25)&&!(ago<=2&&pc7(p,day)>60)&&!(p.lastStart!=null&&day-p.lastStart<4)&&(p.fat||0)<=70; }
function relAvail(p,day,ps,clubPolicy=true,memo=null){ const ae=mgrPush(p.team,false,memo)+(ps?18:0); /* 가을야구: 연투·혹사를 더 감수한다 */ if(mcfPitchRest(p,day)||!healthy(p)||p.lastApp===day||(p.fat||0)>72+(ae-50)*.4+((p.r.sta||45)-45)*.4)return false; /* 체력이 좋은 불펜은 연투를 더 버틴다 */
  const cd=consecDays(p,day); /* 연투: 이틀은 보통, 3연투는 밀어붙이는 감독만, 4연투는 강행군 감독만 */
  if(clubPolicy&&(fatigueWeekRest(p,day)||fatigueReliefRest(p,day))||armDirOn(p.team)&&!armReliefRest(p,day))return false;
  if(cd>=1&&(p.lastPc||0)>25+(ae-50)*.4)return false; if(cd>=2&&(ae<55||(p.lastPc||0)>22))return false; if(cd>=3&&ae<72)return false; if(cd>=4)return false;
  if(ae<=38&&pc7(p,day)>60)return false;
  if(psOn(ps)&&psPc3(p,day)>=((typeof ps==='object'&&(ps.elimT?ps.elimT.includes(p.team):ps.elim))?PS_PC3_EL:PS_PC3))return false; /* 가을야구: 최근 사흘 투구 수가 많으면 쉰다(psArmCarry 주석) */
  { let n7=0; for(const x of (p.ld||[]))if(x[0]>=day-7&&x[0]<day)n7++; if(n7>=4+(ae>=68?1:0))return false; } /* 지난 7일에 네 번 던졌으면 쉰다(강행군 감독·가을야구 총력전은 다섯 번). 11-15 투수 감사: 불펜 등판 1위가 해마다 81~92경기, 70경기 이상이 시즌마다 12명(KBO는 1위가 대개 70~80경기) */
  return true; }
/* 가을야구 총력전: 좋은 선발 셋으로 돌리고(4일 휴식이면 등판), 탈락 위기면 에이스가 3일만 쉬고도 나온다 */
/* A long relief appearance also needs recovery before the next start. */
function psReliefStartGap(p){ return (p.lastPc||0)>=40?4:(p.lastPc||0)>=25?3:2; }
function psStarter(tid,d,day,ps){ const rest=p=>p.lastStart==null?99:day-p.lastStart; const top=[...d.sp].filter(p=>healthy(p)&&!mcfPitchRest(p,day)).sort((a,b)=>spV(b)-spV(a)); const regularRest=4, shortRest=(ps.elimT?ps.elimT.includes(tid):ps.elim)?3:regularRest;
  const ok=p=>p.lastApp!==day&&!(p.lastApp!=null&&p.lastApp!==p.lastStart&&day-p.lastApp<psReliefStartGap(p)); /* 어제 불펜으로 던진 투수는 쉬어 온 선발 뒤로(정규시즌과 같은 기준, 검수 11-08) */ return top.slice(0,3).find(p=>ok(p)&&rest(p)>=shortRest)||top.find(p=>ok(p)&&rest(p)>=regularRest)||null; }
/* 최종전 접전 7회 이후: 오늘 선발이 아닌 에이스(선발 상위 2명, 2일 이상 쉼)를 불펜으로 */
function psAceRelief(fs,inn,lead,day,ps){ if(!ps||!(ps.fin||(ps.elimT?ps.elimT.includes(fs.tid):ps.elim))||inn<7||Math.abs(lead)>3||!fs.spAll)return null; const top=[...fs.spAll].filter(p=>p!==fs.sp&&!fs.used.has(p.id)&&relAvail(p,day,ps)).sort((a,b)=>spV(b)-spV(a)).slice(0,2);
  return top.find(p=>p.lastApp==null||day-p.lastApp>=2)||null; } /* '2일 이상 쉼'은 구원 등판까지 센 마지막 등판일 기준(검수 11-09zh) */
function pickStarter(tid,d,day,ps,o){
  const t=team(tid); const sp=d.sp.filter(p=>!mcfPitchRest(p,day)); const rested=sp.filter(p=>!fatigueWeekRest(p,day)); if(ps&&sp.length){ const c=psStarter(tid,rested.length&&rested.length!==sp.length?{...d,sp:rested}:d,day,ps); if(c)return c; }
  const fresh=p=>!fatigueWeekRest(p,day)&&!mcfPitchRest(p,day)&&p.lastApp!==day&&!(p.lastApp!=null&&p.lastApp!==p.lastStart&&day-p.lastApp<(psOn(ps)?psReliefStartGap(p):2)); /* 오늘 던졌거나 어제·그제 불펜으로 던진 투수는 선발 순번을 넘긴다(새로 들어온 선발 포함, 검수 11-07) */
  if(!sp.length){ const el=playersOf(tid).filter(p=>p.isP&&!mcfPitchRest(p,day)&&psOk(p)&&!(p.susp>day)&&!isAway(p)&&(!entryOn()||p.e1||canUp(p))), td=p=>!mcfPitchRest(p,day)&&p.lastApp!==day; const c=d.pen.find(fresh)||el.find(p=>healthy(p)&&fresh(p))||d.pen.find(td)||el.find(p=>healthy(p)&&td(p))||null; /* 오늘 던진 투수는 비상 선발로도 쓰지 않는다(검수 11-09zh) */
    if(o?.preview&&c&&entryOn()&&!c.e1)return null;
    if(c&&entryOn()&&!c.e1){ const ent=playersOf(tid).filter(p=>p.e1); if(ent.length>=entryLimit()){ const lean=teamLean(tid), out=ent.filter(p=>!d.start.includes(p)&&!cProt(p,c,ent)&&pos9Ok(ent,p,c)).sort((a,b)=>(healthy(a)-healthy(b))||(entryVal(tid,a,lean)-entryVal(tid,b,lean)))[0]; if(!out)return null; out.e1=false; out.downDay=G.day; } } /* 1군 정원이 차 있으면 다친 선수부터 한 명 말소하고 올린다(검수 11-09zh) */ /* 재활 선수 명단·연봉 미계약 투수는 마지막 수단으로도 쓰지 않는다. 아무도 없으면 null: 경기를 미루는 기존 처리(playDay)로(검수 11-09t) */ if(c&&entryOn()&&!c.e1){ c.e1=true; c.upDay=G.day; } return c; } /* 마지막 후보도 출장정지·재등록 제한·2군 선발 수업은 빼고, 2군에서 올리면 등록한다(검수 11-08) */ /* 건강한 투수가 없으면 기존 경기 연기 경로로 보낸다. 부상자를 강제로 선발 등판시키지 않는다. */
  for(let k=0;k<sp.length;k++){ const i=((t.rot||0)+k)%sp.length; const p=sp[i]; if((p.lastStart==null||day-p.lastStart>=5)&&fresh(p)){ if(o)o.rot=(i+1)%sp.length; return p; } } /* 순번은 경기를 저장할 때(applyGame) 넘긴다: 실패·재시도로 두 칸 넘지 않게(검수 11-09zh) */
  const pool=[...sp].sort((a,b)=>(a.lastStart||0)-(b.lastStart||0)); return pool.find(fresh)||d.pen.find(fresh)||pool.find(p=>!mcfPitchRest(p,day)&&p.lastApp!==day)||d.pen.find(p=>!mcfPitchRest(p,day)&&p.lastApp!==day)||null; /* 당일 등판은 모든 선발 경로의 하드 제외 조건이다. 오늘 던진 투수만 남으면 후보 없음: gameSide의 경기 연기 경로로 보낸다. */
}
/* 타순(카페 11-14: 외국인 거포·최고 타자가 1번에 몰림. 감독마다 달라야 한다). 실제로 쓰이는 짜임새를 감독 성향으로 고른다(같은 감독은 늘 같은 짜임새).
   - 클래식(KBO 전통): 1번 출루·발, 2번 맞히기·번트, 3번 최고 타자, 4번 최고 거포, 5번 다음 거포, 6~9번은 잘 치는 순
   - 세이버(The Book): 가장 좋은 타자 셋을 1·2·4번에(1번 출루 최고, 2번 팀 최고 타자, 4번 장타 최고), 다음 둘을 3·5번
   - OPS 순: 출루+장타가 높은 순서대로 1번부터
   - 스몰볼: 발 빠른 출루형 1번, 번트·밀어치기 2번, 장타 3~5번 / 빅볼: 출루형 1번, 최고 타자 2번, 장타자 몰아 놓기
   출루율·OPS는 능력치에 올해 1군 성적(100타석 이상)을 섞는다. 어느 짜임새든 출루가 좋은 타자가 위쪽에 온다 */
function orderList(start,tid){
  const s=[...start]; const by=f=>s.sort((a,b)=>f(b)-f(a)); const take=(f,n)=>{ by(f); return s.splice(0,n); };
  const m=tid!=null?mgrFx(tid):null; const ok=m&&!m.interim; const sm=ok?m.small:50, tac=ok?(m.tac??50):50;
  const h=ok?[...String(m.id||m.name||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%100:50; /* 감독마다 고정된 버릇 */
  const C=new Map(); const st=p=>{ if(C.has(p.id))return C.get(p.id); let o=null; try{ const t=seasonTotal(p,G.year,'1군'); if(t&&t.pa>=100){ const r=bRate(t); o={obp:r.obp,ops:r.ops,w:Math.min(.6,t.pa/500)}; } }catch(e){} C.set(p.id,o); return o; };
  const obpR=p=>.24+(p.r.eye-20)*.0022+(p.r.con-20)*.0018, opsR=p=>obpR(p)+.25+(p.r.pow-20)*.0055+(p.r.con-20)*.002;
  const obp=p=>{ const o=st(p); return o?obpR(p)*(1-o.w)+o.obp*o.w:obpR(p); }, ops=p=>{ const o=st(p); return o?opsR(p)*(1-o.w)+o.ops*o.w:opsR(p); };
  const lead=p=>obp(p)*100+p.r.spd*.25-p.r.pow*.18, two=p=>p.r.con*1.2+p.r.eye*.4+p.r.spd*.3-p.r.pow*.25, slug=p=>p.r.pow+p.r.con*.45;
  if(lnMgrOn())return orderCore(s,tid,{obp,ops,lead,two,slug,sm,tac,h}); /* 12-04: top five hitters bat 1-5 (47b orderCore); 12-05: spring games too (lnMgrOn) */
  if(sm>=62){ const a=take(p=>obp(p)*80+p.r.spd*.6-p.r.pow*.2,1), b=take(p=>p.r.con*1.3+p.r.eye*.3+p.r.spd*.3-p.r.pow*.5,1), mid=take(slug,3); by(ops); return [...a,...b,...mid,...s]; }
  if(sm<=38){ const a=take(lead,1), b=take(ops,1), mid=take(slug,3); by(ops); return [...a,...b,...mid,...s]; }
  if(tac>=64&&h<50){ const top3=take(ops,3); const one=top3.sort((x,y)=>obp(y)-obp(x)).shift(); const four=top3.sort((x,y)=>slug(y)-slug(x)).shift(); const twoP=top3[0]; const nx=take(ops,2).sort((x,y)=>slug(x)-slug(y)); by(ops); return [one,twoP,nx[0],four,nx[1],...s]; }
  if(h>=82){ by(ops); return [...s]; }
  const four=take(slug,1), three=take(ops,1), five=take(slug,1); const a=take(lead,1), b=take(two,1); by(ops);
  return [...a,...b,...three,...four,...five,...s]; }
function gameSide(tid,day,ps){
  const d=depth(tid); const ln=Object.assign({},d.ln); const bench=[...d.bench];
  const ov={}, rest=new Set(), restWrites=tid===G.user&&!G.unemp&&!WORLD_BUILD?[]:null;
  const reportRest=(...args)=>{ if(restWrites)restWrites.push(Object.assign(()=>restLog(...args),{pid:args[2]&&args[2].id})); }; /* pid: gpLnApply drops the note when the agreed lineup keeps him in (cafe 1165) */
  const twc=twDHCands(tid,d), ro0={}, sp0=twc?pickStarter(tid,d,day,ps,ro0):null; /* 이도류(47_two_way): 오늘 선발을 먼저 알아야 지명타자로 쓸 수 있다. 이도류가 없는 구단은 예전 순서 그대로 */
  for(const pos of ORDER){ const p=ln[pos]; if(!p||ov[pos]===p.id)continue; if(!bench.length){ if(rrOn(tid,ps)&&rrKey(tid,ps,pos,p))rrFail(tid,day,ps,pos,p,restWrites); continue; } /* QC 12-18 #2: a GM rest rule with nobody on the bench is reported (no main RNG draw) */
    const m=mgrFx(tid), re=m.interim?50:mgrRestEff(m); const dh2=!ps&&rainDh2(tid,day); /* 더블헤더 2경기: 주전 포수는 대개 쉬고, 지친 주전도 더 쉽게 뺀다(93_rain, 모든 구단 같은 규칙) */ const fat=p.fat||0, thr=(pos==='C'?55:66)+(50-re)*.35-(dh2?12:0); const c0=R()<(.004+re/4000+(re>=60?(re-55)/500:0))*(lnNewOn()?restFatW(fat):1)||(dh2&&pos==='C'&&R()<clamp(.72+(re-50)/250,.5,.92))||(fat>thr&&R()<clamp((fat-thr)/30+(re-50)/150,.12,.95))||platRest(tid,day,p,pos,bench,rest,re,ps); const rk=rrKey(tid,ps,pos,p); /* cafe 12-12: the GM slot rule belongs to the agreed lineup's starter (47b rrKey) */ if(fatigueWeekRest(p,day)||(rk?rrRest(tid,day,ps,pos,p,c0||fatigueBatterRest(tid,p,pos,day),fat):c0||fatigueBatterRest(tid,p,pos,day))){ /* OOTP2 12-02: the user club rest rule (47b_rest_rules) decides after the same draws; other clubs return c0 */ const bc=pos==='C'?bench.filter(q=>isC(q)&&!rest.has(q.id)):null; if(bc&&!bc.length){ if(rk)rrFail(tid,day,ps,pos,p,restWrites); continue; } /* 주전 포수 휴식은 백업 포수로만(외야수를 포수로 넣지 않는다, 검수 11-09t) */ let best=null,bs=-1e9; for(const q of (bc||bench)){ if(fatigueWeekRest(q,day)||rest.has(q.id)||(!bc&&isC(q)&&bench.filter(isC).length<=1))continue; /* 하나뿐인 백업 포수는 다른 자리에 쓰지 않는다(검수 11-09zh) */ const s=posScore(q,pos)+mgrForm(tid,q)*.7-(lnNewOn()?posFitPen(q,pos)/1.25:0)-posOnlyPen(tid,q,pos); /* cafe 12-15 주 포지션만 (user club setting, 03a) */ /* 12-05 form (mgrForm, 0 outside season/postseason) */ if(s>bs){bs=s;best=q}} let bqU=false; { const bq=rk?rrBack(tid,ps,pos):null; if(bq&&!fatigueWeekRest(bq,day)&&(bc||bench).includes(bq)&&!rest.has(bq.id)&&!(!bc&&isC(bq)&&bench.filter(isC).length<=1)){ best=bq; bqU=true; } } /* the GM-picked backup for this slot, when he can play it */ if(!best){ if(rk)rrFail(tid,day,ps,pos,p,restWrites); continue; } rest.add(p.id); if(lnNewOn()&&!ps&&!bqU&&restDhMove(tid,day,ln,bench,rest,pos,p,best,reportRest))continue; /* QC 12-18 #3: the named backup plays the slot himself, before any DH move */ if(!bqU&&restOutGrp(best,pos)){ rest.delete(p.id); if(rk)rrFail(tid,day,ps,pos,p,restWrites); continue; } /* cafe 1165 (12-19): when the bench has no one of the group left (several infield regulars resting the same day), the regular plays instead of an untrained outfielder, as with the catcher rule above */ ln[pos]=best; bench.splice(bench.indexOf(best),1,p); reportRest(tid,day,p,best,pos,fat); } } /* 쉬는 주전은 벤치에 남아 대타·대수비로 나갈 수 있다(검수 11-08) */
  const gpRr=!!(G.gplan&&typeof gpCur==='function'&&gpOn()&&gpCur(tid)); /* review 12-07: with an agreed lineup the streak records wait for the actual starters (simGame0 after gpSideApply) */
  const twB=twc?twDHSet(ln,bench,twc,sp0,day):null; /* 선발하지 않는 날·선발 다음 날이 아닌 날 지명타자(모든 구단 같은 규칙) */
  const posOf={}; for(const k in ln)posOf[ln[k].id]=k;
  const order=orderList(ORDER.filter(k=>ln[k]).map(k=>ln[k]),tid); if(order.length<9)throw new Error('건강한 야수 9명 미만'); /* 8인 타순으로 경기하지 않는다: 감독이 엔트리를 고친 뒤 다시, 안 되면 연기(검수 11-09zh) */
  const ro=twc?ro0:{}, sp=twc?sp0:pickStarter(tid,d,day,ps,ro);
  if(!sp){ if(tid===ME()&&!playersOf(tid).some(p=>p.isP&&canUp(p))&&!(G.pitchShortNotice?.tid===tid&&G.pitchShortNotice?.y===G.year)){ G.pitchShortNotice={tid,y:G.year,d:day}; stop('엔트리',`${tname(tid)}에 등판 가능한 건강한 투수가 없어 경기를 미룹니다. 부상자를 강제 투입하지 않습니다. 건강한 투수를 영입하거나, 출장·등록 조건을 확인해 투수 엔트리를 보충해 주세요.`); } throw new Error('등판 가능한 건강한 투수가 없습니다. 투수 엔트리 보충이 필요합니다.'); }
  if(G.pitchShortNotice?.tid===tid)delete G.pitchShortNotice;
  const s={tid,rot:ro.rot,twB,...(twB&&twB.bk?{twSD:sp,twRule:twRuleOf(tid)}:{}),order,posOf,bench,out:[],defv:teamDefV(ln),spAll:twB?d.sp.filter(p=>p.id!==twB.id):d.sp,short:!!(ps&&sp&&sp.lastStart!=null&&day-sp.lastStart<5),pen:(ps?[...d.pen,...[...d.sp].filter(healthy).sort((a,b)=>spV(b)-spV(a)).slice(3).filter(p=>!d.pen.includes(p))]:d.pen).filter(p=>p!==sp&&!(twB&&p.id===twB.id)), /* 가을야구: 선발 3명만 돌리므로 4·5선발은 불펜 뒤쪽(롱릴리프)에 넣는다(커뮤니티 11-12) */used:new Set(sp?[sp.id]:[]),cur:sp,sp,curIsSP:true,idx:0,box:new Map(),pitchers:sp?[sp.id]:[],entry:{},exit:{}};
  s.start=order.map((p,o)=>({id:p.id,n:p.name,o,pos:posOf[p.id]}));s.changes=[]; if(G.gplan&&gpCur(tid))s.gpRest=rest; if(gpRr||rrOn(tid,ps))s.gpRr={day,ps,ln:d.ln,rest}; if(restWrites)s.restWrites=restWrites; /* 12-06g: today's rested starters stay out of the agreed lineup */
  if(fatigueOn()&&rest.size)s.fatRested=Object.entries(d.ln).filter(([,p])=>rest.has(p.id)).map(([pos,p])=>[p.id,pos]);
  if(sp)s.box.set(sp.id,pz()); order.forEach(p=>s.box.set(p.bk||p.id,bz())); sideTraits(s); /* cafe 12-19: p.bk = an 이도류 starter's batting line on his pitching day */
  return s;
}
function boostOf(p){ const tm=milServing(p)?null:p.team; /* 상무 복무 중에는 원소속 구단 코치·감독·분위기를 받지 않는다(검수 11-09zk) */ let b=(tm!=null&&G.coach)?coachBoost(p):0; if(SIMDAY!=null&&p.gcD===SIMDAY)b+=(p.gc||0)*(WORLD_BUILD>0?1:p.isP?4:1.8); /* engine audit 11-30: 그날 컨디션이 1점 남짓이라 '오늘 공이 좋은 투수'가 없었다. 같은 값(난수 그대로)을 투수 4배·타자 1.8배로(평균 0). 새 게임 세계 생성 중은 예전 */ if(tm!=null)b+=mgrRelBoost(p); const f=G.form; if(f&&tm!=null&&tm===G.user&&!G.unemp&&G.day<=f.until)b+=f.b; else if(tm!=null&&tm!==ME()){ const tf=G.teams[tm]&&G.teams[tm].form; if(tf&&G.day<=tf.until)b+=tf.b; } /* 다른 구단도 캠프 실전 감각 효과(사용자 11-13) */ if(tm!=null&&p.form&&G.day<=p.form.until)b+=p.form.b; if(tm!=null){ b+=tpBoost(p)+tpXtr(p); } /* weekly team plan + approved special training (76b) */ if(p.mor!=null)b+=clamp((p.mor-60)/36,-1.1,.8); /* 사기: 이기는 팀일수록 오르므로 효과가 크면 강팀이 더 강해진다(되먹임). 폭을 줄였다 */ if(tm!=null){ b+=(mgrFx(tm).tac-50)/60; b+=climateOf(tm).boost; if(p.e1)b+=chemPerf(tm); /* dressing room + cohesion (30_chemistry, owner 11-26) */ if(BDA!=null)b+=bondRivB(p); /* facing his rival's club: hashed focus swing, mean 0 (84d) */ } if(p.foreign&&p.fy===G.year&&p.adapt!=null)b+=(p.adapt-50)/22; if(p.foreign)b+=fBoost(p); /* 숨은 KBO 적합도·태업(73_foreign_drama) */
  if(p.sf&&p.sf.y===G.year)b+=p.sf.v+(p.sf.m||0)*(WORLD_BUILD>0?1:1.8); /* engine audit 11-30: 주간 상승세·슬럼프 폭 1.8배(평균 0) */
  if(p.fat>45)b-=(p.fat-45)/18; b-=adaptPen(p); /* ratings-1213: a new club costs low-adaptability players a little form for 30 days (48r) */
  if(p.wear){ const cap=p.isP?40+p.r.sta*1.7:70+(p.r.vit||52)*1.0; if(p.wear>cap)b-=Math.min(3,(p.wear-cap)/25); }
  return b; }
/* 선수 능력 차이가 타석 결과에 반영되는 폭. 1이면 능력 그대로, 낮을수록 운의 비중이 커진다.
   능력치 게임이라 능력 그대로(1) 반영한다. 0.75일 때는 한 시즌 OPS를 능력치가 45~58%밖에 설명하지 못해,
   파워가 평균인 타자가 장타율 .514를 치는 식으로 기록과 능력이 어긋났다. 1과 시즌 운 0.4(FORM_K)에서 66~71%(실제 야구의 실력 설명력 수준).
   리그 평균(타율·장타율·평균자책점)은 그대로이고, 팀 승률 편차는 약 0.07 → 0.077로 조금 커진다 */
const TALENT_W=1;
/* 능력별 결과 폭: 실제 KBO 기록 분포에 맞춘다(사용자 2026-11-01 "실제 kbo 성적의 비율을 체크해서 매칭").
   KBO 2026 규정 타석 wRC+(FanGraphs, 64명): 1위 175·5위 149·10위 140·20위 125·30위 110. 평균자책점 1위는 해마다 1.9~2.7 안팎.
   예전 폭(타자 k2.0·bb1.3·hr1.25·babip2.0, 투수 k1.5·bb1.5·hr2.3·babip1.4)은 MLB 안정화 지점에 맞춘 값이라 KBO보다 실력 차가 커서
   5위 wRC+ 172~213, 1위 200~300, 평균자책점 1위 0.9~1.7이 흔했다. 지금 폭에서 측정(세계 3개 × 2~6시즌): wRC+ 1위 152~189·5위 138~161·10위 124~140·20위 114~125·30위 104~114,
   평균자책점 1위 2.0~2.6·5위 2.8~3.2·10위 3.2~3.4. 한 시즌 OPS를 능력 기대치가 설명하는 정도는 약 60%(실력 폭 wRC+ 약 24, 600타석 운 약 18 — KBO 실력 폭에서 나올 수 있는 수준).
   타자·투수 결합(log5)이 극단 대결에서 안타를 늘리는 만큼 QOF로 되돌려 리그 평균(타율 .265 안팎·경기당 득점 4.6 안팎)은 그대로 둔다 */
/* 11-12 재조정(커뮤니티: 파워 98인데 홈런 20개대·0점대 평균자책점): 타자 홈런 폭 .69→.85, 투수 폭 축소. 측정 홈런 1위 37~42·평균자책점 1위 2.15~2.35(KBO 실제 홈런왕 30 후반~40대, 평균자책점 1위 1.9~2.7) */
const TWB={k:1.1,bb:.8,hr:.82,babip:.9}, TWP={k:.7,bb:.85,hr:.9,babip:.4}; /* 11-15 타자 균형: 볼넷 .72→.80·홈런 .85→.82(02_records batProbs, 홈런 1위가 30 중후반에 남게) */ /* 플레이 테스트 3차: 타율·안타 1위가 .390·210안타까지, 평균자책점 1위가 1점대로 자주 나와 인플레이 안타율 폭만 조금 좁혔다(홈런 폭은 그대로) */ /* 11-15 밸런스(KBO 2015~2025 기준: 타격왕 중앙값 .355·보통 .335~.380, 평균자책점 1위 중앙값 2.4·보통 2.0~3.0, 1점대 1위는 5~10년에 한 번).
   예전 측정(AI만, 세계 4개 × 16시즌): 평균자책점 1위 중앙값 1.98, 1점대 1위 23/44시즌, 규정 2.50 미만 시즌당 3.2명, 1~5위 평균 1.95·2.24·2.41·2.57·2.70.
   같은 능력대 선발끼리 평균자책점 운 폭(표준편차 약 0.8)은 실제와 비슷했고, 상위 능력대가 리그 평균보다 1.6~2.0 낮아 폭이 컸다.
   투수 폭: 인플레이 안타 .7→.4(실제 투수가 다스리는 인플레이 안타율 차이는 작다), 홈런 1.1→.9, 삼진 .85→.7, 볼넷 .85 그대로(구위·제구 WAR 기여 비율을 맞추려고 삼진을 더 줄였다).
   국내 선수층이 커진 뒤(10_draft LV_UP) 타격왕 .380+가 잦아져 타자 인플레이 안타 폭도 1.0→.9 */
const QCB={k:.207,bb:.0825,hr:.0248,babip:.320}, QCP={k:.204,bb:.0818,hr:.025,babip:.310}, QOF={babip:-.003,hr:-.0004,bb:.001,k:-.001};
function shrinkQ(q,W,C,F){ const o=Object.assign({},q); for(const k of ['bb','k','hr','babip']){ const c=C?C[k]:LGP[k]; o[k]=clamp(c+(q[k]-c)*TALENT_W*(W?W[k]:1)+(F&&F[k]||0),.002,.6); } return o; }
/* 홈 어드밴티지 크기(능력 보정 단위). 같은 전력이면 홈 승률 약 53~54%(MLB 장기 평균 약 .54, KBO도 비슷한 수준)에 맞춘 값 */
/* 타석 길이(engine audit 11-30): 예전에는 결과와 무관한 N(3.9-제구,1.3)이라 초구 타격 2.5%(실제 ~12%), 7구 이상 2%(실제 ~10%).
   같은 N() 값을 분위(정규 누적)로 바꿔 결과별 실제 분포에서 길이를 고른다: 타격 평균 3.6구(초구 20%), 삼진 5.0구, 볼넷 5.8구. 제구가 좋으면 분위가 낮아 짧다.
   같은 정수 안은 타석 해시로 고르게 펼친다(주 난수 없음). 새 게임 세계를 만드는 동안은 예전 길이 */
const PALEN={bip:[1,[.16,.20,.19,.15,.11,.08,.06,.03,.015,.005]],K:[3,[.22,.26,.22,.15,.09,.04,.015,.005]],BB:[4,[.20,.27,.26,.16,.08,.025,.005]],HBP:[1,[.25,.22,.2,.15,.1,.08]],SAC:[1,[.55,.3,.1,.05]]};
const nCdf=z=>{ const t=1/(1+.2316419*Math.abs(z)), d=.3989423*Math.exp(-z*z/2), p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return z>0?1-p:p; };
function paLen(o,t,h){ if(WORLD_BUILD>0)return Math.max(o==='BB'?4:o==='K'?3:1,t); const T=PALEN[o==='BB'||o==='K'||o==='HBP'||o==='SAC'?o:'bip'], u=((h>>>0)%100000)/100000, q=nCdf((t-.5+u-3.9)/1.3); let c=0; for(let i=0;i<T[1].length;i++){ c+=T[1][i]; if(q<=c)return T[0]+i; } return T[0]+T[1].length-1; }
let HOME_ADV=1.5; const HOME_ADV_K=1.9; /* engine audit 11-30: measured home win 50.2% (bottom-9 skip costs the home side); x2.2 gave 54.7%, x1.9 targets ~53.5% outside the world build (pre-season sims keep 1.5, new-game world unchanged) */
let RSP0=false; let MGQ=null; /* manager mode (06m_mgr_mode): outcome multipliers of the ordered play for this PA, null otherwise */
/* 타석의 의미는 엔진이 한 번 정해 둔다. 18번 칸이 없는 옛 기록은 저장된 번트 공·주자 아웃만 읽는다. */
function gamePA(row){const o=row?.[3],m=row?.[18]&&typeof row[18]==='object'?row[18]:{},pitch=row?.[15]?.pitches?.slice(-1)[0],bip=typeof row?.[17]==='string'?row[17].split(':'):[],error=m.error??!!row?.[9],out=(row?.[14]||[]).find(x=>x.result==='out'),fc=m.fc??(!error&&o==='OUT'&&(!!row?.[16]||row?.[5]?.[0]===row?.[1]));let bunt=m.bunt||null;if(!bunt&&(o==='SAC'||row?.[16]||pitch?.res==='번트'))bunt=o==='SAC'?'sac':o==='1B'?'hit':fc?'fc':'out';
  const outBase=m.outBase??(fc?(out?.to??null):bunt&&bunt!=='hit'?1:null),outRunner=m.outRunner??(fc?(row?.[16]??out?.id??null):bunt&&bunt!=='hit'?row?.[1]:null),sf=row?.[13]||0;return {...m,bunt,kind:bunt?'bunt':error?'error':fc?'fc':'ordinary',outcome:bunt?({sac:'sac',hit:'hit',out:'batterOut',fc:'force'})[bunt]:null,fc,error,fielder:m.fielder??bip[1]??(Array.isArray(row?.[19])?row[19][3]:null)??null,bipType:m.bipType??bip[0]??(Array.isArray(row?.[19])?row[19][2]:null)??null,spray:Array.isArray(row?.[19])?{a:row[19][0],d:row[19][1]}:null,outBase,outRunner,ab:m.ab??(['BB','HBP','SAC'].includes(o)||sf?0:1),bb:o==='BB'?1:0,hbp:o==='HBP'?1:0,sf};}
/* 실책을 아웃으로 바꾼 이닝의 주자 진행. 실제 주루 판단만 재사용하며 가상의 주루 난수를 새로 뽑지 않는다.
   key는 같은 선수가 한 이닝에 다시 타석에 서도 서로 다른 주자임을 구별한다. */
function earnedBasesStep(previous,play){const B=previous.slice(),scored=[],score=r=>{if(r)scored.push(r);},move=(r,from,to)=>r&&(play.moves||[]).find(m=>m.id===r.id&&m.from===from&&m.to===to),forced=()=>{if(B[0]){if(B[1]){score(B[2]);B[2]=B[1];}B[1]=B[0];}B[0]=play.b;};
  if(play.error)return {base:B,scored};
  if(play.o==='CS'){for(let i=0;i<3;i++)if(B[i]?.key===play.runner.key)B[i]=null;return {base:B,scored};}
  if(play.o==='SB'){const i=B.findIndex(r=>r?.key===play.runner.key);if(i===play.from-1&&!B[play.to-1]){B[play.to-1]=B[i];B[i]=null;}return {base:B,scored};}
  const advanceBuntRunners=()=>{
    if(B[1]&&!B[2]){B[2]=B[1];B[1]=null;}
    if(B[0]&&!B[1]){B[1]=B[0];B[0]=null;}
  };
  if(play.squeeze){
    const home=move(B[2],3,4);
    if(home?.result==='safe')score(B[2]);
    if(home||move(B[2],3,3)?.result==='out')B[2]=null;
    if(play.o==='1B'&&B[2]){score(B[2]); B[2]=null;}
    if(play.o!=='OUT'||(play.fc&&home)){
      advanceBuntRunners();
      if(play.o==='1B'||play.fc)B[0]=play.b;
    }
    return {base:B,scored};
  }
  if(play.bunt){if(play.bunt==='hit'){
    if(WORLD_BUILD>0)forced();
    else {score(B[2]); B[2]=B[1]; B[1]=B[0]; B[0]=play.b;}
  }else if(play.bunt==='sac')advanceBuntRunners();else if(play.bunt==='fc'){const i=play.outBase===3?1:0;if(B[i]){B[i]=null;if(i===1){B[1]=B[0];B[0]=null;}B[0]=play.b;}}return {base:B,scored};}
  if(play.o==='BB'||play.o==='HBP'){forced();return {base:B,scored};}
  if(play.o==='K')return {base:B,scored};
  if(play.o==='HR'){B.forEach(score);score(play.b);return {base:[null,null,null],scored};}
  if(play.o==='3B'){B.forEach(score);return {base:[null,null,play.b],scored};}
  if(play.o==='2B'){score(B[2]);score(B[1]);const r=B[0],m=move(r,1,4);if(m?.result==='safe')score(r);return {base:[null,play.b,r&&m?.result!=='out'&&m?.result!=='safe'?r:null],scored};}
  if(play.o==='1B'){score(B[2]);B[2]=null;const r2=B[1],m2=move(r2,2,4);if(m2?.result==='safe')score(r2);else if(r2&&m2?.result!=='out')B[2]=r2;B[1]=null;const r1=B[0],m1=move(r1,1,3);if(r1){if(!B[2]&&m1?.result==='safe')B[2]=r1;else if(m1?.result!=='out')B[1]=r1;}B[0]=play.b;return {base:B,scored};}
  if(play.o==='OUT'){if(play.triple)return {base:[null,null,null],scored};if(play.dp){if((play.actualScored||[]).length)score(B[2]);B[2]=B[1];B[0]=B[1]=null;}
    else if(play.bipType==='GB'&&B[0]){const full=!!(B[1]&&B[2]),r1=B[0];if(full||move(B[2],3,4)?.result==='safe'){score(B[2]);B[2]=null;}if(B[1]&&!B[2]){B[2]=B[1];B[1]=null;}if(play.fc)B[0]=play.b;else{B[1]=r1;B[0]=null;}}
    else{if(play.sf||move(B[2],3,4)?.result==='safe'){score(B[2]);B[2]=null;}else if(move(B[2],3,4)?.result==='out')B[2]=null;if(B[1]&&!B[2]){const m=move(B[1],2,3);if(m){if(m.result==='safe')B[2]=B[1];B[1]=null;}}}}
  return {base:B,scored};}
/* 성능: 경기 한 판 동안 변하지 않는 값(배터리 코치 계획, 구단별 전력분석 효과)은 수비 쪽 객체마다 한 번만 계산한다. 저장되지 않게 WeakMap에 둔다 */
const _sideMemo=new WeakMap();
function sideMemo(fs){ let M=_sideMemo.get(fs); if(!M){ M={cbp:coachBatteryPlan(fs.tid),def:coachDefenseV(fs.tid),ana:new Map()}; _sideMemo.set(fs,M); } return M; }
let SIM_NEUT=0; /* 12-19: 1 while a national-team game is simulated (options.neutral): club coaching and analytics staff do not follow a player to the national team, the same for every country */
function sideAna(M,tid){ if(!M)return anaEff(tid); let v=M.ana.get(tid); if(!v){ v=anaEff(tid); M.ana.set(tid,v); } return v; }
/* Keep the historical length draw for the main-stream control. Live PA
   probabilities start at the first real delivery. Within the PA, velocity
   reads the exact pitch index, including every two-strike foul. */
function paArmLoad(p,day,pc0,estimate,follow){
  const carry=psCy(p,day), limit=PW.ft0+p.r.sta*PW.fts;
  const prior=playStyleFp(p,Math.max(0,estimate+carry-limit)/PW.ftd);
  if(peOn()){
    const excess=pc0+carry-limit, slope=playStyleFp(p,1)/PW.ftd;
    follow.arm={excess,slope,delta:Math.max(0,excess+1)*slope-prior};
  }
  return prior;
}
function outcome(b,p,dv,fp,fs,pcd=0,follow){ /* fp: 경기 중 피로(투구 수와 체력, 평균만큼 뺀 값) */
  const SM=fs?sideMemo(fs):null; const lead=fs?((fs.cLead??CL0)-CL0)*CLW+chemOf(p,fs.cId)+SM.cbp:0; /* 포수 리드·블로킹·배터리 호흡 */ const cb=(CLUTCH?CLUTCH*2.0*mentalOf(b):0)+(PSG?1.2*bigOf(b):0), cp=(CLUTCH?CLUTCH*2.0*mentalOf(p):0)+(PSG?1.2*bigOf(p):0); /* 승부처: 멘탈 · 포스트시즌: 큰 경기(48r) */ const pmx=RT2_ON()?pitchMatch(b,p,fs)*RT2M.k:0; /* ratings-1213: batter's skill vs this pitcher's pitch mix (48r) */ const HAe=HOME_ADV*(WORLD_BUILD>0?1:HOME_ADV_K), ha=fs&&PARK!=null&&HOME_ADV?(fs.tid===PARK?-(HAe+PSH):HAe+PSH):0; /* 홈 어드밴티지(사용자 11-11): 수비 쪽이 홈이면 투수에, 아니면 타자에 */
  const qb=shrinkQ(batProbs(gpApB(b),boostOf(b)+platB(b,p)*.5+cb+pmx+Math.max(0,ha)),TWB,QCB,QOF);
  const form=boostOf(p)+platP(p,b)*.5, pm=parkHRM(PARK,bipSide(b,p))*LRULE.ball;
  const style=playStylesOn()?playStyleRates(b,p,fs):null;
  let qp,bb,k,hr,babip,hrA,hbp;
  const rates=fatigue=>{
    qp=shrinkQ(pitProbs(p,form-fatigue+lead+cp+Math.max(0,-ha)),TWP,QCP,QOF);
    bb=comb(qb.bb,qp.bb,LGP.bb)*(1-LRULE.zone*.06);
    k=comb(qb.k,qp.k,LGP.k)*(1+LRULE.zone*.04);
    hr=comb(qb.hr,qp.hr,LGP.hr);
    babip=comb(qb.babip,qp.babip,LGP.babip)-(G.coach&&p.team!=null&&!SIM_NEUT?((SM&&fs.tid===p.team?SM.def:coachDefenseV(p.team))-55)*.0006:0)-(p.team!=null&&!SIM_NEUT?sideAna(SM,p.team).bab-.0016:0)+(b.team!=null&&!SIM_NEUT?sideAna(SM,b.team).bat-.0012:0); /* SIM_NEUT: national-team games, no club staff on either side */
    if(MGQ){ bb*=MGQ.bb; k*=MGQ.k; hr*=MGQ.hr; babip*=MGQ.bab; }
    if(style){ bb*=style.bb; k*=style.k; hr*=style.hr; babip+=style.bab; }
    hrA=hr*pm*(BPH?BP.hrK:1);
    hbp=clamp((WORLD_BUILD>0?.0085:.0125)+(50-(p.r.ctl||50))*.00010+fatigue*.00008,.004,.018);
  };
  LBIP=null;
  rates(fp||0);
  const x=R(), cE=bb+k+Math.max(hr,hrA), res0=x<bb?'BB':x<bb+k?'K':x<bb+k+hrA?'HR':x>=cE&&x<cE+hbp?'HBP':pm<1&&x<bb+k+hr?'WALL':'BIP'; /* 제구·피로에 따른 사구는 볼넷/삼진/홈런 구간과 분리 */
  // Keep the park's original direction draw when both paths produce
  // the same drive. Only the live trajectory sees the contact point.
  let drive;
  const fin=(c,bab,prior,pitch,spot)=>{
    if(c==='BB'||c==='K'||c==='HBP')return c;
    if(c==='HR'||c==='WALL'){
      const wall=c==='WALL', side=bipSide(b,p);
      LBIP=spot||(wall?{t:'FB',pos:bipPos('FB',parkHRDir(PARK,side),side),side,wall:true}:bipHR(b,p));
      if(!BPH||!fs)return wall?'2B':'HR';
      const control=!pitch&&peOn();
      if(control)drive=LBIP;
      const offset=pitch?bpDriveOffset(b,side,pitch):0;
      const seed=rngHash(wall?'bpwall1124':'bphr1124',x,b.id,p.id);
      const r=(wall?bpWallBall:bpHRBall)(LBIP,fs,seed,control,offset);
      LBIP=bpLBIP(r,side,fs,b);
      if(wall){LBIP.wall=true;return '2B';}
      return r.ct===BCT.ROBBED?'OUT':'HR';
    }
    return bipResolve(b,p,bab,qb,qp,fs,prior,pitch); }; /* 인플레이: 타구 유형·방향 → 그 자리 야수 수비(46b_bip) */
  const o0=fin(res0,babip,follow); /* always resolve the legacy PA on the main stream */
  const preference=batterPlatePreference(b);
  if(!peOn()&&!preference&&!playStylePE(b,p,fs))return o0; /* traits 12-12: pitch-level traits also play the PA in the pitch engine */
  const arm=peOn()&&follow?.arm;
  if(arm?.delta)rates((fp||0)+arm.delta);
  const pe=peResolve(b,p,fs,{bb,k,hbp,hrA,wall:pm<1?Math.max(0,hr-hrA):0},x,pcd,preference,arm);
  // Only the live physics path uses the recorded contact location. The
  // main-stream play above and all historical worlds keep their own draws.
  const contact=peOn()&&BPH&&fs&&(pe==='BIP'||pe==='HR'||pe==='WALL')?PE_SEQ?.at(-1):null;
  if(!pe||pe===res0&&!contact&&!(pe==='BIP'&&(PE_BAB||arm?.delta)))return o0;
  if(follow){
    if(follow.seed==null){follow.original=o0;follow.ball=LBIP;}
    follow.seed=rngHash('peFollow1212',x,b.id,p.id);
  }
  LBIP=null; return withRng(rngHash('pe2out',x,b.id,p.id),()=>fin(pe,pe==='BIP'?babip+PE_BAB:babip,null,contact,pe===res0?drive:null)); /* an outcome the engine changed (class, or contact-quality BABIP of a ball in play) is drawn on a side stream */
}
let PARK=null; /* 지금 경기 구장(홈 팀) */ let BDA=null; /* away club of the game being simulated (player bonds, 84d) */
/* 가을야구 불펜·선발 피로(cafe 11-27 뿌꾸; owner 11-27: real arm fatigue, no flat ability drop). Korean Series upsets were ~54% because a pitcher's fatigue (fat, 15/day recovery)
   never carried between rounds. In postseason games a pitcher starts with a decaying share of the pitches he threw over the previous five days.
   That load affects in-game fatigue without changing recorded pitch counts. A reliever with PS_PC3+ pitches over the last 3 days
   rests (PS_PC3_EL in his club's elimination game). So a club that climbed through 와일드카드/준PO/PO arrives with a worn bullpen and starters on short rest, the waiting club with fresh arms.
   Postseason home crowd: HOME_ADV + PS_HOME_ADV in every postseason game. Every club alike, no RNG; off while the new-game world is built. */
const PS_CARRY_W=[0,.6,.4,.25,.15,.1], PS_PC3=50, PS_PC3_EL=70, PS_HOME_ADV=1.5; let PSH=0, PSCY=null;
function psArmCarry(p,day){ let c=0; for(const x of (p&&p.ld)||[]){ const a=day-x[0]; if(a>=1&&a<PS_CARRY_W.length)c+=(x[1]||0)*PS_CARRY_W[a]; } return c; }
function psPc3(p,day){ let c=0; for(const x of (p&&p.ld)||[])if(x[0]<day&&x[0]>=day-3)c+=x[1]||0; return c; }
const psOn=ps=>!!ps&&!(WORLD_BUILD>0)&&!!G&&!!G.ps;
function psCy(p,day){ if(!PSCY)return 0; let v=PSCY.get(p.id); if(v==null){ v=psArmCarry(p,day); PSCY.set(p.id,v); } return v; }
let LRULE={ball:1,zone:0};
/* Perf (11-21): one game never changes who is on a roster (team, joinY, military, national-team or sister-club leave), so roster lists are read once per game. */
function simGame(day,hid,aid,ps,options){ if(_rosM)return simGame0(day,hid,aid,ps,options); rosterMemoOn(); try{ return simGame0(day,hid,aid,ps,options); } finally{ rosterMemoOff(); BPH=0; BDA=null; } }
/* sim review 12-06: wild pitch / passed ball with a runner on 3rd (keyed side stream, no main R()) */
function wp3Tag(d,fs,k){ return d('pb',...k)<CAL.pb*calSk(fs,'C')*knPB(fs.cur)?'PB':d('wp',...k)<CAL.wp*playStyleWP(fs)*knWP(fs.cur)*clamp(1+(55-((fs.cur&&fs.cur.r&&fs.cur.r.ctl)||50))*.03,.4,2)?'WP':''; }
/* 12-06g2 tactics (47d GP_TAC levels, 1 = the manager's way; every club, user and AI, through the same rules) */
const TAC_ST=[.45,1,1.7], TAC_BU=[.25,1,1.8], TAC_HOOK=[-12,0,10];
/* 12-07 v5 per-player steal light (47d 'pi'): 금지 = never, 그린라이트 = at least the aggressive level; same R() draw either way */
const gpStM=(s,r)=>{ if(gpSitAction(s,'st')==='ban')return 0; const t=TAC_ST[gpLevel(s,'st')], x=s&&s.gpPI&&r&&s.gpPI[r.id]; return playStyleSteal(s,r,x&&x.st===0?0:x&&x.st===2?Math.max(t,TAC_ST[2]):t,x?.st); };
/* intentional walk: first base open, a runner in scoring position, the batter clearly better than the next one; level 1 late and close or two out, level 2 earlier and wider. u: hashed roll (no main R) */
function tacIbb(lv,b,nx,inn,outs,before,u){ if(!lv||!nx||!b)return false; const v=offV(b), d=v-offV(nx), A=Math.abs(before);
  if(lv===2)return ((inn>=5&&A<=3&&v>=50&&d>=2)||(outs===2&&inn>=3&&A<=4&&v>=52&&d>=3)||(inn>=6&&A<=2&&d>=0))&&u<.42;
  return ((inn>=6&&outs<2&&A<=2&&v>=53&&d>=4)||(outs===2&&inn>=3&&A<=3&&v>=54&&d>=5))&&u<.6; }
/* defensive alignment for one PA (46c bpStart reads fs.align; the broadcast reads the key the pbp row keeps). dl: the fielding side's lead.
   in: infield in (runner on 3rd, <2 out; level 1 from the 7th when the run ties or puts them behind, level 2 from the 5th, -1..+2) · dp: double-play depth (runner on 1st, <2 out)
   ln: guard the lines (late lead) · deep: no-doubles outfield (late lead, nobody in scoring position) · shallow: outfield in for a play at the plate (9th on, tie, runner on 2nd) */
function tacAlign(lv,inn,outs,base,dl){ const A={}, k=[];
  const inW=lv===2?inn>=5&&dl>=-1&&dl<=2:lv===1?inn>=7&&dl>=0&&dl<=1:false;
  if(base[2]&&outs<2&&inW){ A.ifIn=1; k.push('in'); } else if(base[0]&&outs<2){ A.dp=1; k.push('dp'); }
  if(lv>0&&!A.ifIn&&inn>=(lv===2?7:8)&&dl>=1&&dl<=(lv===2?3:2)){ A.ln=1; k.push('ln'); }
  if(lv>0&&inn>=8&&dl>=1&&dl<=3&&!base[1]&&!base[2]){ A.of=6; k.push('deep'); }
  else if(lv>0&&inn>=(lv===2?8:9)&&dl>=0&&dl<=(lv===2?1:0)&&base[1]&&outs<2){ A.of=-8; k.push('shallow'); }
  return k.length?{A,k:k.join('+')}:null; }
/* Chemistry credit follows the catcher who received most of a pitcher's outing.
   A resumed game keeps the pitch counts in its sides. Older stopped games can
   reconstruct pairings from the actual PA rows and lineup changes. */
function gameBatteryAdd(s,id,n,c=s.cId){ if(!s.battery||!(n>0)||c==null||c===id)return; const P=s.battery[id]||(s.battery[id]={}); P[c]=(P[c]||0)+n; }
function gameBatteryRestore(s,k,pbp){ s.battery={}; if(!pbp?.length)return; const changes=s.changes||[], fielding=k==='h'?0:1;
  let j=0,c=(s.start||[]).find(q=>q.pos==='C')?.id;
  for(let i=0;i<pbp.length;i++){ while(j<changes.length&&changes[j].at<=i)c=(changes[j++].lineup||[]).find(q=>q.pos==='C')?.id;
    const a=pbp[i]; if((a?.[0]&1)!==fielding||typeof a?.[1]!=='number'||typeof a[2]!=='number'||a[18]?.ibb)continue; gameBatteryAdd(s,a[2],a[15]?.pitches?.length??a[22]?.n??1,c??null); }
}
function gameBatteryCatcher(s,id){ if(!s.battery)return s.cId; const L=Object.entries(s.battery[id]||{}); if(!L.length)return null;
  const first=(s.start||[]).find(p=>p.pos==='C')?.id; L.sort((a,b)=>b[1]-a[1]||(Number(b[0])===first)-(Number(a[0])===first)||Number(a[0])-Number(b[0])); return Number(L[0][0]); }
function simGame0(day,hid,aid,ps,options){ const CALON=!(WORLD_BUILD>0); PSG=ps&&CALON?1:0; SIM_NEUT=options&&options.neutral?1:0; /* ratings-1213: postseason game (big-game rating, 48r) */ BPH=CAL.phys&&CALON?1:0; let calN=0,calS=null; const calSd=()=>{ if(calS==null)calS=rngHash(day,hid,aid,ps?1:0,...['h','a'].flatMap(k=>S[k].order.map(q=>(q.gc||0).toFixed(6)))); return calS; }, cR=t=>withRng(rngHash('cal1122',calSd(),t,++calN),R), cR3=(t,...k)=>withRng(rngHash('wp3',calSd(),t,...k),R); /* sim review 12-06: runner on 3rd WP/PB draws its own keyed stream (cal1122 counter unchanged) */ /* 경기마다 그날 컨디션(본 난수로 이미 정해진 값)을 씨앗에 섞어 같은 대진도 돌릴 때마다 다르게 */ try{ LRULE=lgRuleNow(); }catch(e){ LRULE={ball:1,zone:0}; } PARK=hid; BDA=aid; SIMDAY=day; PSH=0; PSCY=null; if(psOn(ps)&&!(options&&options.sides)){ PSH=HOME_ADV>0?PS_HOME_ADV:0; PSCY=new Map(); }
  const RS=options&&options.resume?suspThaw(options.resume):null; /* 93b_incidents: a suspended game resumes from its saved state (sides, score, records) */ if(RS){ calN=RS.calN||0; calS=RS.calS??null; }
  const active={}; if(RS){
    for(const k of ['h','a']){ const fs=RS.S[k], ids=active[k]=new Set(actOf(fs.tid).map(p=>p.id));
      if(!suspFix(fs,day,RS.pbp.length,(RS.inn-1)*2,ids)){ const err=new Error(`중단 경기 재개에 필요한 등록 야수가 없습니다(${tshort(fs.tid)}).`); err.resumeBatTid=fs.tid; throw err; } } }
  if(options&&options.sides){ for(const k of ['h','a']){ const s=options.sides[k]; for(const q of [...s.order,...s.bench,...s.pen,...(s.sp?[s.sp]:[])]){ q.gc=N(0,.55*volF(q)); q.gcD=day; } } } else for(const tid of [hid,aid])for(const q of playersOf(tid)){ q.gc=N(0,.55*volF(q)); q.gcD=day; } /* 그날 컨디션: 기복이 큰 선수일수록 흔들림이 크다 */
  const S=RS?RS.S:options&&options.sides?options.sides:{h:gameSide(hid,day,ps),a:gameSide(aid,day,ps)}; /* 퓨처스리그: 2군 라인업을 넘겨받는다(92_futures_league) */
  if(!WORLD_BUILD&&!WORLD_WINTER)for(const k of ['h','a'])if(!S[k].battery)gameBatteryRestore(S[k],k,RS?.pbp);
  if(G.gplan&&!(options&&options.sides)&&!RS){ gpSideApply(S.h,S.a,day,ps); gpSideApply(S.a,S.h,day,ps); } const fieldBoard=BPH&&(!options?.sides||!!(S.h.dtac||S.a.dtac))&&!options?.farm; /* owner 12-19 ladder v5: deck sides that carry a game plan (l5SidePlan) use the same field board as the career club */ gpApSet(S);
  const restDone=[];
  if(!RS)for(const s of [S.h,S.a]){
    if(s.restWrites){restDone.push(...s.restWrites); delete s.restWrites;}
    if(!s.gpRr)continue; const r=s.gpRr,first=s.order.slice(); delete s.gpRr;
    const ln=s.gpLn?(s.gpRrLn||Object.fromEntries(first.map(p=>[s.posOf[p.id],p]))):r.ln; delete s.gpRrLn;
    restDone.push(()=>rrTrack(s.tid,r.day,r.ps,ln,rrSat(ln,first),first));
  } if(CALON)for(const k of ['h','a']){ const s=S[k]; s.tac=options&&options.sides?(s.dtac||null):s.farm?null:RS&&s.gpTrace?.tac||tacOf(s.tid); s.tacN=RS&&s.tacN||{}; } /* 12-06g2: tactics levels (user plan or the manager's defaults) */ /* 12-06g agreed game plan (47d_game_plan): the user club's lineup by the other starter's hand, late relief, pitch cap */
  if(fieldBoard&&!WORLD_BUILD)for(const s of [S.h,S.a])if(s.dfield)s.gpField=s.dfield; else if(s.tid!==G.user||G.unemp)s.gpField=GP_FIELD_MANAGER[s.tac.al];
  if(CALON&&!RS&&!options?.sides&&!options?.farm)gpTraceStart(S);
  const SCN=injSceneOn(S,options)&&(!RS||S.h.injTag!=null); if(SCN&&!RS){ const tg=injGameTag(hid,aid,day,ps); injSceneInit(S.h,tg,day); injSceneInit(S.a,tg,day); } /* 12-12 contact injuries judged in the game (06i_inj_scene) */
  const broadcast=RS?RS.broadcast:options?.pitchRecords===false?null:gameBroadcastContext(day,S,!ps);
  const psx=ps&&typeof ps==='object'?ps:null;
  const score=RS?RS.score:{h:0,a:0}, line=RS?RS.line:{h:[],a:[]}, hits=RS?RS.hits:{h:[],a:[]}, ev=RS?RS.ev:[], pbp=RS?RS.pbp:[];
  if(!RS)for(const k of ['a','h']){ const s0=S[k]; if(s0.short&&s0.sp)ev.push({h:0,t:`${s0.sp.name}, ${day-s0.sp.lastStart}일 휴식 후 선발 등판(총력전)`}); }
  const wc=RS?RS.wc:{}, lc=RS?RS.lc:{},pitchProfiles=new Map(), W=RS?RS.W:[]; let walk=false; const trackPitches=CALON&&!ps&&!options?.farm&&!options?.sides;
  if(RS&&trackPitches)try{ pitchResumeFix(RS); }catch(e){ console.error(e); }
  let pitchStats=trackPitches&&RS?.pitchStats||null,batPitch=trackPitches&&RS?.batPitch||null; /* 선수 기록(좌우·타구)은 경기 반영(applyGame)에서 쓴다: 실패·연기된 경기의 타구가 남지 않게(검수 11-09zh, 11-09zt) */
  const trace=(half,b,p,o,n)=>{if(options?.pitchRecords===false)return null;if(!pitchProfiles.has(p.id))pitchProfiles.set(p.id,pitchProfile(p));return gamePitchRecord(day,hid,aid,half,pbp.length,b.id,p.id,o,n,{...pitchProfiles.get(p.id),batterHand:b.bt==='양'?(p.th==='좌'?'우':'좌'):b.bt});};
  const opp=k=>k==='h'?'a':'h';
  const MG=options&&options.mgr||null; if(MG){ MG.S=S; MG.sd=S[MG.side]||null; MG.day=day; const k0=rngHash('mg1125',day,hid,aid,ps?1:0,...['h','a'].flatMap(k=>S[k].order.map(q=>(q.gc||0).toFixed(6)))); let n0=0; MG.R=t=>withRng(rngHash(k0,t,++n0),R); } /* manager mode (06m_mgr_mode): decisions per PA; null answers keep every line below on its AI path */
  /* 혹사 금지는 선발의 원래 목표·빌드업에 100구 상한만 더한다. 진행 중인 타석은 끝내고, 대체할 건강한 등록 투수가 없으면 명시된 비상 계속 투구로 전환한다. */
  /* engine audit 11-30 (교체 다양화): 경기·투수 해시로 고르는 값(주 난수 없음). 새 게임 세계 생성 중에는 쓰지 않는다 */
  const hU=(...a)=>((rngHash('pv1130',day,hid,aid,...a)>>>0)%100000)/100000, VAR=!(WORLD_BUILD>0); const tv=gpLevel, tacHit=(s,k,t,h)=>{ if(!s||!s.tacN)return; s.tacN[k]=(s.tacN[k]||0)+1; if(s.gpTrace&&k!=='al')s.gpTrace.events.push([k,h,pbp.length]); if(s.gpNow&&k!=='al'&&k!=='cl')gpSitUsed(s,k,pbp.length); if(t&&ev.length<400)ev.push({h,t:'작전: '+t,tac:k}); }; /* 12-06g2: a tactic fired (post-game '작전 반영' counts, and a play-by-play line) */
  const relOuts=(fs,p)=>{ if(!VAR||p===fs.pen[0]||(fs.gpOne&&fs.gpOne.has(p.id)))return 3; const u=hU('ro',fs.tid,p.id); return u<.70?3:u<.82?4:u<.92?5:6; }; /* 구원 길이: 3아웃 70%, 4~6아웃 30% */
  const lim=(fs)=>{ const mm=mgrFx(fs.tid), managed=fs.curIsSP&&armDirOn(fs.tid); const ae=mgrPush(fs.tid,managed); if(fs.curIsSP){ let v=PW.l0+fs.cur.r.sta*PW.ls+(50-mm.pen)/6+(ae-50)/5-(fs.short?15:0)+(VAR?(hU('sl',fs.tid,fs.cur.id)-.5)*16:0); /* 선발 교체 기준 ±8구(경기마다) */ /* 감독 성향 폭: KBO 구단별 선발 평균 80~91구 수준 */ v+=TAC_HOOK[tv(fs,'hook')]; /* review 12-07: the tactic moves the manager's target first; build-up, plan and abuse caps stay hard */ if(!ps){ const rc=spRampCap(fs.cur,day); if(rc!=null)v=Math.min(v,rc); } /* 선발 빌드업 */ { const cp=gpCapOf(fs); if(cp)v=Math.min(v,cp); } /* 12-06g agreed pitch cap (12-07 v5: the starter's own cap first) */ return managed?Math.min(v,100):v; } if(VAR&&!fs.farm&&!fs.fest)return relPitchLimit(fs.cur,day,!armDirOn(fs.tid)&&fs.multi?.[fs.cur.id],ae); return 18+fs.cur.r.sta*.3+(ae-50)/8+(!armDirOn(fs.tid)&&fs.multi&&fs.multi[fs.cur.id]?12:0); };
  /* 이닝 도중의 기존 6구 여유는 유지하되, 관리 지시가 있으면 100구를 채운 타석 뒤에 새 타자를 받지 않는다. */
  /* Regular-season starters need four runs in the inning for this shortcut; two walks and a three-run HR alone must not end a low-count start (cafe11-24).
     Relievers/postseason keep the existing manager-dependent threshold. No new RNG; world construction and farm games remain excluded. */
  const blowHook=fs=>{ if(WORLD_BUILD>0||fs.farm||!fs.cur)return false; const x=fs.box.get(fs.cur.id); if(!x)return false; const H=fs.rH; if(!H||H.id!==fs.cur.id||H.h!==fs.hNow){ fs.rH={id:fs.cur.id,r:x.r,h:fs.hNow}; return false; } const mm=mgrFx(fs.tid), q=(!fs.curIsSP||ps)&&mm&&!mm.interim&&(mm.pen||50)>=62?1:0; return x.r-H.r>=4-q; };
  const overLimit=fs=>fs.box.get(fs.cur.id).pc>lim(fs)+6||(VAR&&!fs.farm&&!fs.fest&&!fs.curIsSP&&fs.box.get(fs.cur.id).pc>=lim(fs))||(fs.curIsSP&&gpCapOf(fs)&&fs.box.get(fs.cur.id).pc>=gpCapOf(fs))|| /* review 12-06 #1: an agreed cap holds at the next batter, no +6 slack */(armDirOn(fs.tid)&&(fs.curIsSP?fs.box.get(fs.cur.id).pc>=100:fs.box.get(fs.cur.id).outs>=3));
  function needChange(fs,lead){ const x=fs.box.get(fs.cur.id); const mm=mgrFx(fs.tid); if(fs.fest)return !!x&&x.outs>=3; /* all-star festival game (owner 12-03): every pitcher works one inning */
    if(fs.curIsSP){ const hl=tv(fs,'hook'), hk0=!mm.interim&&(mm.pen>=62||mgrPush(fs.tid)>=72)&&x.bf>=18&&x.er>=3&&(ps||WORLD_BUILD>0||fs.farm||(x.outs>=15&&lead<=3)), hook=hl===2?false:hk0||(hl===0&&x.bf>=15&&x.er>=3&&lead<=4); /* 12-06g2 hook: quick = also any 3 ER after 15 batters, long = no shortcut */ /* Regular-season third-order/3ER shortcut: five innings completed and a close game or deficit. Large leads retain count, ramp and collapse exits. */ return x.pc>=lim(fs)||x.er>=6||(x.er>=4&&x.pc>=lim(fs)-25)||hook; }
    return (armDirOn(fs.tid)&&(x.bf>0||x.outs>0))||x.outs>=(!armDirOn(fs.tid)&&fs.multi&&fs.multi[fs.cur.id]?6:relOuts(fs,fs.cur))||x.pc>=lim(fs); }
  /* 경기 후반 불 끄기(카페 11-20 요청: '9회 리드가 따라잡히는데 한 이닝을 그냥 맡긴다'): 8회부터 수비 쪽 구원 투수가 흔들리면 타석 사이에 바꾼다.
     sv: 큰 리드로 올라왔다가 세이브 상황(리드 1~3점 또는 동점 주자가 누상·타석·대기 타석)이 됐거나, 세이브 상황에 올라와 2점 이상 줬다 → 마무리(없으면 필승조)
     run: 2점 이상 줘서 동점~4점 리드로 좁혀졌다 → 필승조 · cl: 마무리가 동점을 허용했거나 3점 이상 줬다 → 필승조
     게임 상태로만 정한다(난수 없음). 바꿀 필승조·마무리가 없으면(이미 던졌거나 연투·피로 한도) 그대로 둔다. 모든 구단 같은 규칙, 퓨처스 제외 */
  function lateFire(fs,L,nr){ const c=fs.cur, x=c&&fs.box.get(c.id); if(!x||fs.farm||fs.curIsSP||WORLD_BUILD>0)return null; /* 새 게임 시작 세계(2025 사전 경기)에서는 쓰지 않는다 */ const e0=fs.entry[c.id]??L, r0=(fs.entryR||{})[c.id]||0, drop=e0-L, svs=(l,n)=>l>=1&&(l<=3||l<=n+2);
    if(c===fs.pen[0])return (e0>=1&&L<=0)||drop>=3?'cl':null;
    if(svs(L,nr)&&(!svs(e0,r0)||drop>=2))return 'sv';
    if(drop>=2&&L>=0&&L<=4)return 'run';
    return null; }
  function bringIn(fs,inn,lead,half,nr,fire,want,gpF,inj,order,mustResume){
    const registered=fs.farm?[]:actOf(fs.tid).filter(p=>p.isP),roster=fs.farm?(fs.pitchPool||new Set([fs.sp,...fs.pen,...(fs.spAll||[])].filter(Boolean).map(p=>p.id))):new Set(registered.map(p=>p.id));
    const eligible=p=>p&&p.isP&&!mcfPitchRest(p,day)&&roster.has(p.id)&&p!==fs.cur&&p.id!==fs.twB?.id&&p.id!==fs.twPH?.id&&!fs.used.has(p.id)&&p.lastApp!==day&&healthy(p)&&!(p.susp>day)&&!(p.boy>day)&&(fs.farm||psOk(p));
    { const ace=want||gpF||order?null:psAceRelief(fs,inn,lead,day,psx); if(ace&&eligible(ace)&&(!armDirOn(fs.tid)||relAvail(ace,day,ps))){ fs.exit[fs.cur.id]=lead; fs.cur=ace; fs.curIsSP=false; fs.used.add(ace.id); (fs.multi=fs.multi||{})[ace.id]=1; fs.box.set(ace.id,pz()); fs.entry[ace.id]=lead; (fs.entryR=fs.entryR||{})[ace.id]=nr||0; fs.pitchers.push(ace.id); if(ev.length<400)ev.push({h:half,t:`총력전: 선발 ${ace.name} 불펜 등판`}); if(pbp.length<1000)pbp.push([half,'PC',ace.id]); return true; } }
    let av=fs.pen.filter(p=>eligible(p)&&relAvail(p,day,ps,!fs.fest));
    if(fs.gpPI&&Math.abs(lead)>3){ const f=av.filter(p=>!(fs.gpPI[p.id]&&fs.gpPI[p.id].cd)); if(f.length||order)av=f; } /* 12-07 v5 '접전만' relievers sit out games beyond 3 runs while anyone else can pitch */
    if(gpSitAction(fs,'cl')==='less'&&!(inn>=9&&lead>=1&&(lead<=3||lead<=nr+2))){
      const others=av.filter(p=>p!==fs.pen[0]);
      if(others.length||order||fire||gpF)av=others;
    }
    if((fire||want||gpF||order)&&!av.length)return false; if(gpF&&!gpLateDue(fs,inn,av))return false; /* 리뷰 11-30: 좌우 상대 교체 시도는 불펜이 비면 그냥 실패(비상 계속 투구 기록 없이) */ /* 불 끄기는 쉬어 있는 불펜이 있을 때만(비상 계속 투구·선발 대체로 넓히지 않는다) */
    const resumeReserve=!av.length&&mustResume;
    if(resumeReserve)av=registered.filter(p=>eligible(p)&&p.team===fs.tid&&!isAway(p)&&relAvail(p,day,ps)&&armReliefRest(p,day));
    else if(!av.length&&armDirOn(fs.tid))av=[...new Map([...fs.pen,...(fs.spAll||[]),...registered].map(p=>[p.id,p])).values()].filter(p=>eligible(p)&&armReliefRest(p,day)); /* The reserve search retains hard rest rules; fully rested reserves may replace a starter at his cap. */
    else if(!av.length&&VAR&&!fs.farm&&!fs.fest&&!fs.curIsSP&&fs.box.get(fs.cur.id).pc>=lim(fs))av=registered.filter(p=>eligible(p)&&relAvail(p,day,ps)&&armReliefRest(p,day));
    else if(!av.length&&fs.curIsSP){ const x0=fs.box.get(fs.cur.id); if(x0&&x0.pc>=lim(fs)+25)av=fs.pen.filter(eligible); }
    if(!av.length&&mustResume)return false;
    if(!av.length){ if(!(fs.armEmergency||[]).some(x=>x.id===fs.cur.id)){ const x=fs.box.get(fs.cur.id), e={id:fs.cur.id,half,startPc:x.pc,reason:'noHealthyReplacement'}; (fs.armEmergency=fs.armEmergency||[]).push(e); if(ev.length<400)ev.push({h:half,t:`비상 계속 투구: ${fs.cur.name} · ${fs.farm?'이번 퓨처스 명단에서':'등록 명단에서'} 등판 가능한 대체 투수가 없어${armDirOn(fs.tid)?fs.curIsSP?' 100구 관리 상한의 예외로':' 휴식 관리의 비상 예외로':''} 경기를 이어갑니다.`}); } return false; }

    const closer=fs.pen[0], setup=fs.gpSu?fs.pen.filter(p=>p!==closer&&fs.gpSu.includes(p.id)):fs.pen.slice(1,4);
    const chase=fs.gpMu;
    const mid=fs.gpSu?fs.pen.filter(p=>p!==closer&&!setup.includes(p)&&!chase?.includes(p.id)&&p.id!==fs.gpLr):fs.pen.slice(4);
    let nxt=null;
    if(order==='cl'){
      if(!av.includes(closer))return false;
      nxt=closer;
      tacHit(fs,'cl',`${inn}회 상황별 지시 → 마무리 ${closer.name} 조기 투입`,half);
    }
    if(want){ nxt=av.find(p=>p!==closer&&p.th===want); if(!nxt)return false; } /* 좌우 상대 교체(engine audit 11-30) */
    if(!nxt&&fire&&fire!=='sv9'){ const svs=lead>=1&&(lead<=3||lead<=(nr||0)+2); nxt=(fire==='sv'||fire==='run'&&svs)&&av.find(p=>p===closer)||av.find(p=>setup.includes(p))||(fire!=='cl'&&lead===0&&inn>=9?av.find(p=>p===closer):null); if(!nxt)return false; } /* 불 끄기(lateFire): 마무리·필승조만, 없으면 바꾸지 않는다 */
    let gpPick=false; if(!nxt&&fs.gpL&&inn>=7&&lead>=1&&lead<=3){ const c=gpLatePick(fs,inn,av); if(c){ nxt=c; gpPick=true; (fs.gpOne=fs.gpOne||new Set()).add(c.id); tacHit(fs,'late',`${inn}회 ${lead}점 차 리드 → ${c===fs.pen[0]?'마무리':'필승조'} ${c.name} 투입`,half); } } /* 12-06g agreed late relief: A 7th, B 8th, closer 9th; tired arms pass on */
    if(!nxt&&fire==='sv9'){ nxt=av.find(p=>p===closer); if(!nxt){ const cs=setup.includes(fs.cur), su=cs?null:av.filter(p=>setup.includes(p)).sort((a,b)=>penV(b)-penV(a))[0]; if(closer&&!fs.used.has(closer.id)&&(su||cs)&&ev.length<400)ev.push({h:half,t:`마무리 휴식: ${closer.name} 대신 ${(su||fs.cur).name}`}); if(!su)return false; nxt=su; } } /* cafe 12-07: the 9th of a save situation starts with the closer (rested setup man if he must rest) */
    const svX=VAR&&!fs.farm; if(!nxt&&inn>=9&&lead>=1&&(lead<=3||svX&&lead<=(nr||0)+2)){ nxt=av.find(p=>p===closer); if(!nxt&&svX&&closer&&!fs.used.has(closer.id)){ const su=av.filter(p=>setup.includes(p)).sort((a,b)=>penV(b)-penV(a))[0]; if(su){ nxt=su; if(ev.length<400)ev.push({h:half,t:`마무리 휴식: ${closer.name} 대신 ${su.name}`}); } } } /* cafe 12-07: save situation = lead 1-3 or the tying run on base, at bat or on deck */
    { const cv=tv(fs,'cl'); if(!nxt&&VAR&&!ps&&inn>=9&&lead===0&&cv>0&&(cv===2||fs.tid===hid&&hU('tc',half)<.6)){ nxt=av.find(p=>p===closer); if(nxt&&cv===2)tacHit(fs,'cl',`동점 ${inn}회 마무리 ${nxt.name} 투입`,half); } } /* 12-06g2 closer use: save situations only (0) / the manager's 60% at home (1) / every tie from the 9th (2) */ /* 동점 9회 이후 홈 팀 마무리(60%) */
    if(!nxt&&inn>=7&&lead>=0&&lead<=3) nxt=av.find(p=>setup.includes(p));
    /* 가을야구 접전(3점 차 이내)은 총력전(커뮤니티 11-13 하꼼: 접전인데 추격조·롱릴리프만 썼다): 6회부터 지고 있어도 필승조, 선발이 일찍 무너지면 롱릴리프보다 4·5선발을 먼저 길게 */
    const psClose=ps&&Math.abs(lead)<=3;
    if(!nxt&&psClose&&inn>=6) nxt=av.find(p=>setup.includes(p))||(inn>=8?av.find(p=>p===closer):null);
    if(!nxt&&psClose&&inn<=5&&fs.curIsSP){ const S=av.filter(p=>(fs.spAll||[]).includes(p)).sort((a,b)=>spV(b)-spV(a))[0]; if(S){ nxt=S; (fs.multi=fs.multi||{})[S.id]=1; } }
    if(!nxt&&!ps&&inn>=8&&lead>=-1&&lead<0) nxt=av.find(p=>setup.includes(p)); /* 정규시즌도 8회 이후 1점 차로 지고 있으면 필승조 */
    if(!nxt&&VAR&&!fs.farm){ const lr=gpLrOf(fs); if(lr&&av.includes(lr)&&((fs.curIsSP&&inn<=5&&(lead<=-3||lead>=6))||lead<=-4)){ nxt=lr; (fs.multi=fs.multi||{})[lr.id]=1; } } /* 12-07 v5 패전조·롱릴리프 (every club): first in when the starter leaves by the 5th with the game out of reach (trail 3+ / lead 6+) or the club trails by 4+ */
    if(!nxt&&VAR&&!fs.farm&&fs.curIsSP&&inn<=5&&lead>=-2&&lead<=5){ const lr=gpLrOf(fs), low=av.length>1?[...av].sort((a,b)=>penV(a)-penV(b))[0]:null; const B=av.filter(p=>p!==closer&&!setup.includes(p)&&p!==lr&&p!==low&&bproleOf(fs.tid,p)!=='lr').sort((a,b)=>penV(b)-penV(a))[0]||av.filter(p=>p!==closer&&setup.includes(p)).sort((a,b)=>penV(b)-penV(a))[0]; if(B){ nxt=B; (fs.multi=fs.multi||{})[B.id]=1; } } /* cafe 12-07: a close or leading game after an early starter exit goes to the best rested middle arm (multi-inning), never the mop-up or the weakest arm */
    if(!nxt&&inn<=5&&fs.curIsSP&&(!VAR||fs.farm||lead<=-3||lead>=6)){ const L=av.find(p=>bproleOf(fs.tid,p)==='lr'); if(L){ nxt=L; (fs.multi=fs.multi||{})[L.id]=1; } } /* 롱릴리프: 선발이 일찍 내려가면 먼저, 여러 이닝 */
    if(!nxt&&lead<0&&lead>=-3&&!psClose) nxt=av.find(p=>chase?p!==closer&&chase.includes(p.id):bproleOf(fs.tid,p)==='mr'); /* 추격조: 따라가는 경기(가을야구 접전은 제외) */
    if(!nxt&&(lead<-3||lead>(VAR&&!fs.farm?5:4))) nxt=[...av].reverse().find(p=>p!==closer);
    if(!nxt&&VAR){ const M3=av.filter(p=>mid.includes(p)).slice(0,3); if(M3.length)nxt=M3[Math.floor(hU('mr',half,fs.pitchers.length)*M3.length)]; } /* 중간계투: 대기 상위 3명 중에서(늘 같은 투수가 나오지 않게) */
    if(!nxt) nxt=av.find(p=>mid.includes(p))||av.find(p=>p!==closer)||av[0];
    if(fs.gpNow?.cl&&nxt===closer)gpSitUsed(fs,'cl',pbp.length);
    if(order==='hook'&&ev.length<400)ev.push({h:half,t:`작전: ${inn}회 상황별 지시 → 선발 ${fs.cur.name} 교체`,tac:'hook'});
    if(fs.curIsSP){ const x0=fs.box.get(fs.cur.id); const cp=gpCapOf(fs); if(cp&&x0&&x0.pc>=cp)tacHit(fs,'pc',`선발 투구 수 한도 ${cp}구 → ${fs.cur.name} 교체`,half); else if(tv(fs,'hook')!==1)tacHit(fs,'hook',null,half); } fs.exit[fs.cur.id]=lead; fs.cur=nxt; fs.curIsSP=false; fs.used.add(nxt.id); { const pu=mgrPush(fs.tid); if(nxt!==closer&&inn<=7&&(inj||order||resumeReserve?withRng(rngHash(inj?'injMulti1212':order?'gpMulti1215':'resumeReserve1218',G.year,fs.tid,nxt.id,half),()=>R()):R())<clamp((pu-52)/45,0,.6)*(Math.abs(lead)<=3?1:.5)&&!gpPick)(fs.multi=fs.multi||{})[nxt.id]=1; } /* 멀티이닝 */ fs.box.set(nxt.id,pz()); fs.entry[nxt.id]=lead; (fs.entryR=fs.entryR||{})[nxt.id]=nr||0; fs.pitchers.push(nxt.id);
    if(ev.length<400)ev.push({h:half,t:`투수 교체: ${nxt.name}`}); if(pbp.length<1000)pbp.push([half,'PC',nxt.id]);
    return true;
  }
  function half(bk,inn){
    const bs=S[bk], fs=S[opp(bk)], isBot=bk==='h', half=(inn-1)*2+(isBot?1:0);
    const lead=()=>score[bk]-score[opp(bk)];
    let outs=0; const base=[null,null,null];
    const planPitch=()=>fs.gpSitu&&!mgMan(MG,fs,'pc')&&gpSitPitch(bs,fs,inn,outs,base,lead(),half,bringIn);
    const planTurn=(k,preview)=>gpSitTurn(k,bs,fs,inn,outs,base,lead(),half,MG,preview);
    if(fs.gpNow){fs.gpNow.hook=null;fs.gpNow.cl=null;}
    if(fs.injPend!=null){ const hurt=fs.cur&&fs.cur.id===fs.injPend; fs.injPend=null; if(hurt)bringIn(fs,inn,-lead(),half,0,null,null,false,true); } /* review10 12-12: deferred injury change (third out), side-seeded multi-inning draw */
    if(fs.cur&&!(MG&&mgPcHold(MG,fs))){
      const margin=-lead(); let changed=planPitch();
      if(!changed&&inn>=7&&margin>=1&&margin<=3){
        if(fs.gpL)changed=bringIn(fs,inn,margin,half,0,null,null,true);
        if(!changed&&VAR&&!fs.farm&&inn>=9&&fs.cur!==fs.pen[0])changed=bringIn(fs,inn,margin,half,0,'sv9');
      }
      if(!changed&&needChange(fs,margin))bringIn(fs,inn,margin,half);
    }
    if(bs.twSD&&!bs.twSDx){ const v=bs.twB, q=twSdLeave(bs); if(q){ bs.changes.push({at:pbp.length,half,lineup:bs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:bs.posOf[p.id]}))}); if(ev.length<400)ev.push({h:half,t:`${v.name} 강판으로 교체: ${q.name}`}); } } /* cafe 12-19: rule 'out' (47_two_way twSdLeave) */
    fs.hNow=half; if(fs.cur){ const x0=fs.box.get(fs.cur.id); fs.rH={id:fs.cur.id,r:x0?x0.r:0,h:half}; }
    if(fs.pinch&&!(MG&&mgMan(MG,fs,'sub'))){ const n=dfxFollow(fs); if(n){fs.changes.push({at:pbp.length,half,lineup:fs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:fs.posOf[p.id]}))});if(ev.length<400)ev.push({h:half,t:`수비 위치 조정: ${n}`});} } /* 12-17 대수비: a pinch hitter/runner left at another group's spot */
    if(inn>=8&&-lead()>=1&&-lead()<=3&&!fs.dsub&&!(MG&&mgMan(MG,fs,'sub'))){ const n=defSub(fs); if(n){fs.dsub=1;fs.changes.push({at:pbp.length,half,lineup:fs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:fs.posOf[p.id]}))});if(ev.length<400)ev.push({h:half,t:`수비 강화: ${n}`});} }
    if(inn>=7&&Math.abs(lead())>=7&&!fs.bsub&&!(MG&&mgMan(MG,fs,'sub'))){ fs.bsub=1; const n=blowSub(fs); if(n){fs.changes.push({at:pbp.length,half,lineup:fs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:fs.posOf[p.id]}))});if(ev.length<400)ev.push({h:half,t:`주전 휴식 교체: ${n}`});} }
    let runs=0,hh=0,runnerSeq=0;const ueR=new Set(),resp=new Map(),runnerRefs=new Map(),earnedViews=new Map(),pendingRuns=new Map();
    const earnedBase=()=>base.map(r=>r?runnerRefs.get(r.id):null);
    /* 각 책임 투수의 가상 이닝을 별도로 잇는다. 구원투수는 실제 등판 당시의 아웃·주자로 시작한다. */
    function earnedPlay(play){for(const v of earnedViews.values()){
      if(!v.error&&!play.error){v.base=earnedBase();v.outs=outs;for(const r of play.actualScored||[])v.scored.add(r.key);continue;}
      if(v.outs>=3)continue;v.error=true;const before=v.base;
      const batOut=play.error||play.o==='K'||play.o==='SAC'?1:play.o==='OUT'?(play.dp&&before[0]?2:1):play.o==='CS'&&before.some(r=>r?.key===play.runner.key)?1:0;
      const z=earnedBasesStep(before,play);v.outs+=batOut;if(v.outs<3)for(const r of z.scored)v.scored.add(r.key);
      for(const m of play.moves||[])if(m.result==='out'&&!(play.fc&&m.id===play.outRunner)&&before[m.from-1]?.id===m.id)v.outs++;
      v.base=z.base;
    }}
    function awardEarned(){const q=[];for(const [key,r] of pendingRuns){if(!earnedViews.get(r.q)?.scored.has(key))continue;const box=fs.box.get(r.q);if(box){box.er++;q.push(r.q);}pendingRuns.delete(key);}return q;}
    const errAdv=()=>{for(const v of earnedViews.values()){if(v.outs>=3)continue;if(!v.error){v.base=earnedBase();v.outs=outs;}v.error=true;}}; /* 실책·포일로 한 베이스 더 간 주자: 실책이 없던 가상 이닝은 원래 베이스에 남긴다(자책점) */
    const calAdv=(tag,mv,pos,play=null)=>{ if(tag!=='WP')errAdv(); /* 폭투는 실책이 아니다(자책점) */ else { const ids=mv.map(([f])=>base[f]&&base[f].id).filter(x=>x!=null); for(const v of earnedViews.values()){ if(v.outs>=3||!v.error)continue; const B=[...v.base], J=ids.map(id=>B.findIndex(r=>r&&r.id===id)).filter(j=>j>=0).sort((a,b)=>b-a); for(const j of J){ if(j===2){ if(B[2]&&B[2].key!=null)v.scored.add(B[2].key); B[2]=null; } else if(!B[j+1]){ B[j+1]=B[j]; B[j]=null; } } v.base=B; } } /* 리뷰 11-30: 앞선 실책·포일로 갈라진 가상 이닝에서도 폭투 진루는 남긴다(단타-포일-삼진-폭투-2루타는 1자책) */ const lead=base[mv[0][0]]; for(const [f,t] of mv){ if(t<3)base[t]=base[f]; base[f]=null; } if(tag==='PB')fdAt(fs,'C','pb'); else if(tag!=='WP') { const q=fielderAt(fs,pos); if(q){ const eb=fs.box.get(q.id); if(eb)eb.e=(eb.e||0)+1; fdAdd(fs,q,pos,'e'); } } if(lead&&pbp.length<1000){
      const row=[half,'SB',lead.id,outs,base.map(x=>x?x.id:0),tag];
      if(play)row[24]=play;
      if(tag==='OFE'&&BP_OF[pos]){
        const prev=pbp[pbp.length-1];
        row[24]={pos,error:'ofe'};
        // The outfielder has not yet returned the ball on this single.
        if(prev?.[1]===lead.id&&prev[0]===half&&prev[24]?.relay?.result==='return')delete prev[24].relay;
      }
      pbp.push(row);
    } if(lead&&ev.length<400)ev.push({h:half,t:`${RUNK[tag]}: ${lead.name} 한 베이스 진루`}); };
    let ofeP=null; let psCSNext=null; /* review 12-12: after a trait-created caught stealing, the next pass's steal checks (which the no-trait flow never made) use a side stream */ /* 외야 안타 처리 실책(타자 2루까지): 그 타석 기록이 끝난 뒤 따로 붙인다 */
    const mgX=MG?{S,bs,fs,base,inn,half,isBot,score,line,hits,pbp,ev,day,lead,resp,runnerRefs,pendingRuns,ueR,earnedPlay,calAdv,get outs(){ return outs; },set outs(v){ outs=v; },get runs(){ return runs; }}:null;
    const injC=()=>({live:true,day,half,inn,ev,pbp,base,outs,lead:lead(),runnerRefs,resp,ueR,bs,fs,bring:z=>outs>=3?(z.injPend=z.cur&&z.cur.id,'later'):bringIn(z,inn,-lead(),half,base.filter(Boolean).length,null,null,false,true)!==false}); /* review10 12-12: after the third out the hurt pitcher is replaced when his club next takes the field (no appearance for a reliever who faces nobody) */
    while(outs<3){
      if(CALON&&ofeP){ const q=ofeP; ofeP=null; if(base[0]&&base[0].id===q.id&&!base[1])calAdv('OFE',[[0,1]],q.pos); }
      if(MG&&mgPA(MG,mgX)==='c')continue; /* manager mode: ask, then subs / pitching change / alignment / pickoff (an out restarts the loop) */
      const calledIbb=!!(MG&&MG.sd===fs&&MG.cur?.ibb); /* A dugout IBB call puts the named batter on immediately, with no pitch, pickoff or automatic steal. */
      if(!calledIbb){
      if(CALON&&base[0]&&!base[1]){ const u=cR('pk'), pk=calSk(fs,'P'), pO=CAL.pko/pk*(MG&&MG.sd===fs&&MG.hold?1.6:1)*playStylePkM(base[0],fs.cur), pE=CAL.pkoE*pk; /* 견제: 1루 주자만 있을 때(2루가 비었을 때). 견제를 잘하는 투수는 견제사가 늘고 악송구가 준다 */
        if(u<pO){ const r=base[0]; base[0]=null; if(playStyleHas(r,'rattle'))playStyleEvent(bs,r,'pkOut'); outs++; fs.box.get(fs.cur.id).outs++; const trap=fdPickOut(fs,r,2,u/pO); earnedPlay({o:'CS',runner:runnerRefs.get(r.id),from:1,to:2}); if(pbp.length<1000){const x=[half,'CS',r.id,outs,base.map(x=>x?x.id:0),'PK'];if(trap)x[24]=trap;pbp.push(x);} if(ev.length<400)ev.push({h:half,t:`견제사: ${r.name}`}); continue; }
        else if(u<pO+pE)fdPickError(fs,base[0],2,(u-pO)/pE,calAdv); }
      if(CALON&&(base[0]||base[1])&&!base[2]&&cR('pb')<CAL.pb*calSk(fs,'C')*knPB(fs.cur))calAdv('PB',base[1]?(base[0]?[[1,2],[0,1]]:[[1,2]]):[[0,1]],'C');
      else if(CALON&&(base[0]||base[1])&&!base[2]&&cR('wp')<CAL.wp*playStyleWP(fs)*knWP(fs.cur)*clamp(1+(55-((fs.cur&&fs.cur.r&&fs.cur.r.ctl)||50))*.03,.4,2))calAdv('WP',base[1]?(base[0]?[[1,2],[0,1]]:[[1,2]]):[[0,1]],'P'); /* 폭투(engine audit 11-30): 제구가 나쁠수록. 포일과 같은 진루(3루가 빈 때) */ /* 포일: 3루가 빈 때만(주자 득점 없이 한 베이스씩) */
      else if(CALON&&!fs.farm&&base[2]){ const k3=[half,outs,bs.idx,base.map(x=>x?x.id:0).join('.')], tag=wp3Tag(cR3,fs,k3); /* sim review 12-06: WP/PB with a runner on 3rd score him (WP earned, PB unearned) */
        if(tag){ const r=base[2], ref=runnerRefs.get(r.id); if(tag==='WP'&&ref)for(const v of earnedViews.values())if(v.outs<3&&!v.error)v.scored.add(ref.key);
          const at=pbp.length;
          calAdv(tag,[[2,3],[1,2],[0,1]].filter(([f])=>base[f]),tag==='PB'?'C':'P');
          const before=lead(), q=resp.get(r.id)??fs.cur.id, pb=fs.box.get(q); bbx(bs,r).r++; if(pb)pb.r=(pb.r||0)+1; if(!ueR.has(r.id)&&ref)pendingRuns.set(ref.key,{q}); ueR.delete(r.id);
          const earned=awardEarned(); score[bk]++; runs++;
          if(bs.gpTrace)bs.gpTrace.scored.push([half,at,r.id]);
          const row=pbp[at]; /* Scoring WP/PB: score, responsible pitcher, then any earned runs confirmed by this play. */
          if(row){ row[6]=[score.a,score.h]; row[7]=q; row[8]=earned; }
          const after=lead(); if(after>=0){ const B=fs.blown=fs.blown||{}; B[fs.cur.id]=1; if(before<0)B[q]=1; } if(before<=0&&after>0){ wc[bk]=bs.cur; lc[opp(bk)]=fs.pitchers.includes(q)?G.players[q]||fs.cur:fs.cur; }
          if(ev.length<400)ev.push({h:half,t:`${RUNK[tag]}: ${r.name} 홈인 · ${score.a}:${score.h}`,run:true}); if(isBot&&inn>=9&&score.h>score.a){ walk=true; break; } } }
      if(bs.gpSitu?.pr)planTurn('pr');
      if(inn>=(WORLD_BUILD>0?7:6)&&!(MG&&mgMan(MG,bs,'sub'))){ const d=prSub(bs,inn,lead(),base); /* 리뷰 11-30: prSub는 6회부터(호출부도 맞춤) */ if(d){ tacHit(bs,'pr',null,half); const {k,p:o,q}=d; base[k]=q; const ref=runnerRefs.get(o.id); if(ref){ ref.id=q.id; runnerRefs.set(q.id,ref); runnerRefs.delete(o.id); } if(resp.has(o.id)){ resp.set(q.id,resp.get(o.id)); resp.delete(o.id); } if(ueR.delete(o.id))ueR.add(q.id); /* the pinch runner inherits the runner's scoring responsibility (pitcher, earned/unearned) */
        bs.changes.push({at:pbp.length,half,runner:[k,o.id,q.id],lineup:bs.order.map((p,o2)=>({id:p.id,n:p.name,o:o2,pos:bs.posOf[p.id]}))}); if(ev.length<400)ev.push({h:half,t:`대주자: ${o.name} → ${q.name}`}); } } /* 대주자(47_mgr_style prSub, 카페 11-24) */

      if(bs.gpSitu?.bu)planTurn('bu',true);
      if(fs.gpSitu?.al)planTurn('al',true);
      const fieldBat=bs.order[bs.idx%bs.order.length], fieldBuntLikely=fieldBoard&&!WORLD_BUILD&&fs.gpField&&gpFieldExpectedBunt(bs,fieldBat,inn,outs,base,lead(),tv(bs,'bu'),bs.idx%9);
      const fieldHold=fieldBoard&&!WORLD_BUILD&&!fs.alU&&(base[0]||base[1])&&(fs.gpField?.rules.some(r=>r.sp==='hold')||gpSitAction(fs,'al')==='hold')&&
        gpSitField(fs,tv(fs,'al'),gpFieldContext(fieldBat,fs.cur,inn,outs,base,-lead(),isBot,fieldBuntLikely)).axes.sp==='hold';
      /* 견제 강화 (review 12-11, post-review 12-11): every steal attempt (AI or the user's order) is called off 24% of the time on a keyed stream. Main R() stays as without the cancel: the attempt and success draws are made, and a called-off steal of 3rd also makes the 2nd-base steal draws the uncalled flow would have made next */
      const psCS=psCSNext; psCSNext=null; const fieldHoldOn=to=>fieldHold&&withRng(rngHash('hold1211',day,hid,aid,half,inn,outs,pbp.length,to),()=>R())<.24;
      const st2F=o=>()=>playStyleStealTry(bs,base[0],()=>(base[0].r.spd>=45&&R()<(CALON&&inn>=8&&Math.abs(lead())>=5?0:1)*gpStM(bs,base[0])*Math.min(.36,(base[0].r.spd-41)*.0105)*(.65+mgrFx(bs.tid).small/100*.9)*stealTry(fs)*(o<2?.85:.45)*(CALON?CAL.sbT:1)*(MG?mgHoldT(MG,fs):1)),o);
      let st3Extra=null; /* A new third-base attempt also keeps its follow-on second-base draws off main. */
      /* 도루: KBO 2024~25 구단 평균 시즌 120~140개, 성공률 72~75%, 1위 50~65개 수준에 맞춘다. 2루 도루가 대부분이고 빠른 주자는 3루도 노린다 */
      if(bs.gpSitu?.st&&base[1]&&!base[2])planTurn('st');
      if(base[1]&&!base[2]&&playStyleStealFollow(psCS,'try3',()=>mgSt(MG,bs,3,()=>playStyleStealTry(bs,base[1],()=>(base[1].r.spd>=60&&R()<(CALON&&inn>=8&&Math.abs(lead())>=5?0:1)*gpStM(bs,base[1])*(base[1].r.spd-57)*.0045*(.65+mgrFx(bs.tid).small/100*.9)*stealTry(fs)*(outs<2?1:.3)*(CALON?CAL.sbT:1)*(MG?mgHoldT(MG,fs):1)),outs)))){ st3Extra=_playStyleStealExtra!=null&&!(!!(MG&&MG.sd===bs&&MG.cur?.st!=null))?_playStyleStealExtra:null;const stR=playStyleStealFollow(psCS,'roll3',()=>playStyleStealRoll(!!(MG&&MG.sd===bs&&MG.cur?.st!=null))), r3=base[1], sp3=clamp(.6+(r3.r.spd-60)*.008+coachRunAdj(bs.tid)+stealAdj(r3,fs)+(CALON?CAL.sbS:0)-(MG?mgHoldS(MG,fs):0)-(fieldHold?.045:0),.4,.92); if(fieldHoldOn(3)){ const o2=stR<sp3?outs:outs+1; if(o2<3&&base[0]&&playStyleStealFollow(st3Extra??psCS,'try',()=>mgSt(MG,bs,2,st2F(o2))))playStyleStealFollow(st3Extra??psCS,'success',()=>playStyleStealRoll(!!(MG&&MG.sd===bs&&MG.cur?.st!=null))); } else { /* 2아웃 3루 도루는 드물다(안타 하나면 2루에서도 홈인), 검수 11-09zt */
        tacHit(bs,'st',null,half); const r=r3,rb=bbx(bs,r);if(stR<sp3){rb.sb++;base[2]=r;base[1]=null;fdAt(fs,'C','sb');earnedPlay({o:'SB',runner:runnerRefs.get(r.id),from:2,to:3});if(pbp.length<1000)pbp.push([half,'SB',r.id,outs,base.map(x=>x?x.id:0)]);}else{if(st3Extra!=null||psCS!=null)psCSNext=rngHash('styles-cs1212',st3Extra??psCS,3,outs);rb.cs++;base[1]=null;outs++;fs.box.get(fs.cur.id).outs++;const trap=fdRundown(fs,r,3,(stR-sp3)/(1-sp3));fdCS(fs,3,trap);earnedPlay({o:'CS',runner:runnerRefs.get(r.id),from:2,to:3});if(pbp.length<1000){const x=[half,'CS',r.id,outs,base.map(x=>x?x.id:0)];if(trap)x[24]=trap;pbp.push(x);}continue;}}}
      if(bs.gpSitu?.st&&base[0]&&!base[1])planTurn('st');
      if(base[0]&&!base[1]&&playStyleStealFollow(st3Extra??psCS,'try',()=>mgSt(MG,bs,2,st2F(outs))) /* 2아웃 도루도 시도(검수 11-09zt). 시즌 도루 수는 전과 같게 무게를 나눴다 */){ const k2=_playStyleStealExtra, man2=!!(MG&&MG.sd===bs&&MG.cur?.st!=null); const stR=playStyleStealFollow(st3Extra??psCS,'success',()=>playStyleStealRoll(!!(MG&&MG.sd===bs&&MG.cur?.st!=null))); if(fieldHoldOn(2)){} else {
        tacHit(bs,'st',null,half); const r=base[0],rb=bbx(bs,r),cover=fdStealCover(fs,fieldBat);const sp2=clamp(.65+(r.r.spd-50)*.007+coachRunAdj(bs.tid)+stealAdj(r,fs)+(CALON?CAL.sbS:0)-(MG?mgHoldS(MG,fs):0)-(fieldHold?.045:0),.35,.92);if(stR<sp2){rb.sb++;base[1]=r;base[0]=null;fdAt(fs,'C','sb');earnedPlay({o:'SB',runner:runnerRefs.get(r.id),from:1,to:2});if(pbp.length<1000)pbp.push(fdStealRow(half,'SB',r.id,outs,base,cover));if(CALON&&!base[2]&&cR('sbe')<CAL.sbE*calSk(fs,'C'))calAdv('SBE',[[1,2]],'C');}else{if(st3Extra!=null||psCS!=null||k2!=null&&!man2)psCSNext=rngHash('styles-cs1212',st3Extra??psCS??k2,2,outs);rb.cs++;base[0]=null;outs++;fs.box.get(fs.cur.id).outs++;const trap=fdRundown(fs,r,2,(stR-sp2)/(1-sp2),false,cover);fdCS(fs,2,trap,cover);earnedPlay({o:'CS',runner:runnerRefs.get(r.id),from:1,to:2});if(pbp.length<1000)pbp.push(fdStealRow(half,'CS',r.id,outs,base,cover,trap));continue;}}}
      if(SCN&&outs<3)injScenePA(injC(),false); /* review10 12-12: a slide injury on a steal / caught stealing is judged now, before the next play (its runner cannot advance or score in that PA) */
      if(bs.gpSitu?.ph)planTurn('ph');
      { const n=MG&&mgMan(MG,bs,'sub')?'':phSub(bs,inn,lead(),fs.cur); if(n){ tacHit(bs,'ph',null,half); if(bs.phDes){ tacHit(bs,'php','대타 1순위 '+bs.phDes.name,half); bs.phDes=null; } bs.changes.push({at:pbp.length,half,lineup:bs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:bs.posOf[p.id]}))}); if(ev.length<400)ev.push({h:half,t:`대타: ${n}`}); } } /* 대타(47_mgr_style phSub, 카페 11-23) */
      } else psCSNext=null;
      if(bs.gpSitu?.bu)planTurn('bu');
      if(fs.gpSitu?.ibb)planTurn('ibb');
      if(fs.gpSitu?.al&&fieldBoard)planTurn('al');
      const b=bs.order[bs.idx%bs.order.length]; bs.idx++;
      const p=fs.cur; const xb=bbx(bs,b), xp=fs.box.get(p.id);
      const pc0=xp.pc;xb.pa++;xp.bf++;xp.pc+=Math.min(Math.max(1,Math.round(N(3.9-(cc(p.r.ctl,0)-.5)*PW.eff,1.3))),99);resp.set(b.id,p.id);let eRun=false;ueR.delete(b.id);const batterRef={id:b.id,key:++runnerSeq,q:p.id};runnerRefs.set(b.id,batterRef);if(!earnedViews.has(p.id))earnedViews.set(p.id,{base:earnedBase(),outs,error:false,scored:new Set()});
      fs.psRattle=playStyleRattle(base);const before=lead();const sc=[];let dp=false,ldDp=false,o=null,xFO=null,xFB=0,bunt=null;RSP0=!!(base[1]||base[2]);/* 모든 타석의 시작 상황. 번트도 직전 타석의 값을 쓰지 않는다. */
      /* 희생번트: 스몰볼 감독이 무사 1루(1·2루) 접전에서 하위 타선에게 시킨다. 빅볼 감독은 거의 대지 않는다 */
      const mgS=MG?mgPlay(MG,mgX,b):null, mgIbb=!!(mgS&&mgS.ibb)||(VAR&&!fs.farm&&!mgMan(MG,fs,'pc')&&!base[0]&&(base[1]||base[2])&&tacIbb(tv(fs,'ibb'),b,bs.order[bs.idx%bs.order.length],inn,outs,before,hU('ib',half,pbp.length))), /* 12-06g2: tacIbb (plan level, same rule for every club) */ /* AI 고의4구(engine audit 11-30): 7회 이후 1점 차 이내, 1루가 비고 득점권 주자, 강타자 다음이 크게 약하면 45%. 유저 감독 모드와 같은 처리(투구 없이 볼넷) */ mgSq=!mgIbb&&mgS&&mgS.sq&&!mgS.sq.again?mgS.sq:null; let mgB=null; if(mgIbb&&!(mgS&&mgS.ibb))tacHit(fs,'ibb',`${b.name} 거르고 다음 타자 승부`,half); /* manager mode: this PA's orders (null = AI) */
      if(!mgIbb&&mgS&&mgS.sq&&mgS.sq.again){ if(mgS.sq.cs){ const r=base[2],rb=bbx(bs,r); rb.cs++; base[2]=null; outs++; xp.outs++; fdCS(fs,4); earnedPlay({o:'CS',runner:runnerRefs.get(r.id),from:3,to:4}); if(pbp.length<1000)pbp.push([half,'CS',r.id,outs,base.map(x=>x?x.id:0)]); if(ev.length<400)ev.push({h:half,t:`스퀴즈 실패: ${b.name} 헛스윙, ${r.name} 홈에서 아웃`}); } else if(ev.length<400)ev.push({h:half,t:`${b.name} 번트 파울`}); bs.idx--; xb.pa--; xp.bf--; continue; } /* missed squeeze: the PA goes on (same batter) */
      let buT=null;
      if(!mgIbb&&!mgSq&&outs===0&&base[0]&&!base[2]&&inn<=10){ const mm=mgrFx(bs.tid), sm=mm.interim?50:mm.small, slot=(bs.idx-1)%9; const close=before>=-2&&before<=1;
        const pr0=sm<=40?0:(sm-40)/60*(close?(inn>=7?.85:.36):.07)*(slot>=6||offV(b)<45?1:.25)*(base[1]?.7:1), pr=VAR?Math.min(.9,pr0*3.6+(close&&inn>=6&&(slot>=6||offV(b)<45)?.05:0)):pr0; /* engine audit 11-30: 경기당 희생번트 0.08(실제 ~0.3) → 3.6배, 스몰볼이 아닌 감독도 접전 후반 하위 타순은 가끔. 같은 난수 한 번, 기준만 바뀐다 */
        const bl=tv(bs,'bu'), prB=bl===2?Math.max(pr*TAC_BU[2],close?(inn>=7?.5:inn>=4?.2:.06)*(slot>=6||offV(b)<45?1:.5)*(base[1]?.7:1):0):pr*TAC_BU[bl]; if(R()<Math.min(.9,prB*playStyleBunt(b))*(gpSitAction(bs,'bu')==='ban'||bs.gpPI&&bs.gpPI[b.id]&&bs.gpPI[b.id].bu===0?0:1))buT='sac'; } /* 12-07 v5 번트 금지: same draw, never bunts */ /* 12-06g2 bunt level: aggressive also when the manager seldom bunts (close games, weak hitters, mostly late) */
      if(mgS&&!mgIbb&&!mgSq)buT=mgBunt(mgS,buT); if(buT==='sac')tacHit(bs,'bu',null,half);

      if(fieldBoard&&!fs.alU){
        const buntLikely=fs.gpField&&gpFieldExpectedBunt(bs,b,inn,outs,base,before,tv(bs,'bu'),(bs.idx-1)%9);
        const C=gpFieldContext(b,p,inn,outs,base,-before,isBot,buntLikely);
        fs.gpPosition=gpSitField(fs,tv(fs,'al'),C,true,pbp.length);
        const {axes,active,pick}=fs.gpPosition;
        // Preserve the broadcast's per-PA depth markers with the tactics board, too.
        const align=[];
        if(axes.id==='in'||axes.id==='dp')align.push(axes.id);
        if(axes.sp==='line')align.push('ln');
        if(axes.od==='deep')align.push('deep');
        else if(axes.od==='in')align.push('shallow');
        fs.alK=align.join('+');
        const key=active?Object.values(axes).join('/'):pick;
        if(!buT&&key!==fs.gpPosLast){
          fs.gpPosLast=key;
          if(active){
            const labels=Object.entries(axes).filter(([,v])=>!['none','normal'].includes(v)).map(([k,v])=>GP_FIELD_AXES[k][1][v]);
            const shift=['left','right'].includes(axes.ia), spray=shift?C.spray():null;
            const reason=spray?.known&&spray.n?b.name+" 당겨 친 타구 "+spray.pull+"/"+spray.n+" · ":"";
            if(labels.length)tacHit(fs,'al',inn+"회 → "+reason+labels.join(' · '),half);
          }else if(pick!=='base'){
            const spray=pick==='right'||pick==='left'?C.spray():null;
            tacHit(fs,'al',spray?b.name+" 당겨 친 타구 "+spray.pull+"/"+spray.n+" → "+GP_FIELD[pick]:inn+"회 → "+GP_FIELD[pick],half);
          }
        }
      } else if(fieldBoard){ fs.gpPosition=null; fs.alK=null; }
      if(buT){ { const r=R()-coachBuntAdj(bs.tid,!!options?.farm)-(playStyleHas(b,'bunt')?.045:0)-buntAdj(b), cut=buT==='bh'?mgBhCut(b,base):null, charge=fieldBoard&&fs.gpPosition?.axes?.sp==='bunt'?.07:0;
          if(cut?r>=cut[0]&&r<cut[1]:r<.7){o='SAC';bunt='sac';outs++;xp.outs++;xb.sh=(xb.sh||0)+1;base[2]=base[1];base[1]=base[0];base[0]=null;}
          else if(r<(cut?cut[0]:.8)-charge){o='1B';bunt='hit';xb.ab++;xb.h++;xp.h++;hh++;base[2]=base[1];base[1]=base[0];base[0]=b;}
          else if(cut?r<cut[2]:r<.9){o='OUT';bunt='out';xb.ab++;outs++;xp.outs++;}
          else{o='OUT';bunt='fc';xb.ab++;outs++;xp.outs++;const fo=base[1]||base[0],fb=base[1]?3:2;if(base[1])base[1]=base[0];base[0]=b;if(fo){resp.set(b.id,resp.get(fo.id)??p.id);if(ueR.has(fo.id)){ueR.delete(fo.id);ueR.add(b.id);}xFO=fo;xFB=fb;if(ev.length<400)ev.push({h:half,t:`${b.name} 번트 실패 · ${fo.name} ${fb}루 포스아웃`});}}}}
      if(o){fdBunt(fs,bunt,xFB);batterRef.q=resp.get(b.id)??p.id;earnedPlay({o,b:batterRef,bunt,fc:bunt==='fc',outBase:xFB||1,outRunner:xFO?.id});const correction=awardEarned();if(!ps){W.push([splAdd,b,p,o==='SAC'?'SAC':o,null,RSP0,b.team===PARK],[sprAdd,b,p,o==='1B'?'1B':'OUT',{pos:'3B',t:'GB'}]);}const nSac=paLen('SAC',xp.pc-pc0,rngHash('paLen',day,hid,aid,half,pbp.length));const rec=trace(half,b,p,'SAC',nSac);xp.pc=pc0+(rec?rec.pitches.length:nSac);gameBatteryAdd(fs,p.id,xp.pc-pc0);if(pbp.length<1000){const row=[half,b.id,p.id,o,outs,base.map(x=>x?x.id:0),0,score.a,score.h];if(correction.length){row[9]=0;row[10]=[];row[11]=correction;row[12]=row[13]=0;}if(rec)row[15]=rec;if(playStylesOn())row[22]={n:rec?.pitches.length??nSac};if(xFO){row[16]=xFO.id;row[14]=[{id:xFO.id,from:xFB-1,to:xFB,result:'out'}];}row[18]={bunt,fc:bunt==='fc',error:false,fielder:'3B',bipType:'GB',outBase:bunt==='hit'?null:xFB||1,outRunner:bunt==='hit'?null:xFO?.id??b.id,ab:o==='SAC'?0:1};
          if(fs.alK!=null)row[21]=fs.alK;
          if(broadcast)broadcastSetField(row,fs,b,p,hid,broadcast);
          if(fs.gpTrace)gpTraceField(fs,row,pbp.length);
          pbp.push(row);}if(ev.length<400&&o==='SAC')ev.push({h:half,t:`${b.name} 희생번트`});if(outs<3&&!(MG&&mgPcHold(MG,fs))&&!planPitch()&&overLimit(fs))bringIn(fs,inn,-lead(),half,base.filter(Boolean).length);continue;}
      if(!fieldBoard&&CALON&&!fs.farm&&!fs.alU){ if(fs.al0===undefined)fs.al0=fs.align||null; const al=tacAlign(tv(fs,'al'),inn,outs,base,-before); fs.align=al?Object.assign({},fs.al0||{},al.A):fs.al0; fs.alK=al?al.k:''; if(al&&al.A.ifIn&&fs.alIn!==half){ fs.alIn=half; tacHit(fs,'al',`${inn}회 ${-before>0?-before+'점 앞선 채':-before<0?before+'점 뒤진 채':'동점'} 3루 주자 → 내야 전진 수비`,half); } } /* 12-06g2 situational alignment (tacAlign) unless the manager-mode user set his own (fs.alU) */
      CLUTCH=Math.min(1.1,((base[1]||base[2])?.5:0)+(inn>=7&&Math.abs(before)<=2?.4:0)+(ps?.4:0)); /* 득점권 · 7회 이후 2점 차 이내 · 포스트시즌 */
      PE_SEQ=null;
      const follow={};
      if(mgIbb){ o='BB'; LBIP=null; } else if(mgSq)o='SAC'; else if(mgS){ let fp=paArmLoad(p,day,pc0,xp.pc,follow)-PW.fm+ttoPen(p,WORLD_BUILD>0?xp.bf:xp.bf-1); if(mgS.fp)fp+=mgS.fp; const alT=mgS.alT, al0=fs.align; if(alT)fs.align=Object.assign({},al0||{},alT); MGQ=mgS.q||null; try{ o=outcome(b,p,fs.defv,fp,fs,mgS.pcd,follow); }finally{ MGQ=null; if(alT)fs.align=al0; } } /* manager mode: IBB (no pitch), squeeze (resolved below), ordered play */
      else o=outcome(b,p,fs.defv,paArmLoad(p,day,pc0,xp.pc,follow)-PW.fm+ttoPen(p,WORLD_BUILD>0?xp.bf:xp.bf-1)+(WORLD_BUILD>0||fs.ratP!==p.id||fs.ratH!==half?0:Math.min(2.1,Math.max(0,(fs.rat||0)-1)*.7)),fs,0,follow); if(!(WORLD_BUILD>0)){ if(fs.ratP!==p.id||fs.ratH!==half){ fs.ratP=p.id; fs.ratH=half; fs.rat=0; } fs.rat=/^(BB|HBP|1B|2B|3B|HR)$/.test(o)?(fs.rat||0)+1:0; } /* engine audit 11-30: 같은 이닝·같은 투수가 연속 출루를 내주면 두 번째부터 흔들린다(능력 -0.7씩, 최대 -2.1). 아웃·이닝·투수가 바뀌면 풀린다. 난수 없음 */playStyleAfterPA(bs,b,o,LBIP,half,inn,pbp.length,ev,fs); /* traits stage 3: head-first slides, call arguments (keyed side stream) */let eFld=0,ePos=null,paFC=false,paOutBase=null,paOutRunner=null;
      const peS=mgIbb?null:PE_SEQ;PE_SEQ=null; /* pitch engine (46e): the real pitch list replaces the drawn length and the rebuilt sequence */const nPa=mgIbb?0:peS?peS.length:Math.max(o==='BB'?4:o==='K'?3:1,paLen(o,xp.pc-pc0,rngHash('paLen',day,hid,aid,half,pbp.length))+(mgS?.pcd||0));const rec=nPa?(peS?(options?.pitchRecords===false?null:{v:1,simulated:1,pitches:peS}):trace(half,b,p,o,nPa)):null;xp.pc=pc0+nPa; gameBatteryAdd(fs,p.id,nPa); /* 고의4구: 투구 없이(KBO 자동 고의4구) */ /* 공별 기록을 꺼도 볼넷 4구·삼진 3구 최소 투구 수는 같게(buildPitchSequence와 같은 규칙): 기록 옵션이 경기 결과를 바꾸지 않게(검수 11-09zt) */
      let chg=null,chgE=null,rbiN=0,sfN=0,fieldPlay=null;const moves=[],holds=[];const PB=()=>{if(pbp.length<1000){const r=[half,b.id,p.id,dp?'DP':o,outs,base.map(x=>x?x.id:0),sc.length,score.a,score.h];if(eFld||chg)r.push(eFld||0);if(chg)r.push(chg,chgE,rbiN,sfN);if(moves.length)r[14]=moves;if(rec)r[15]=rec;if(playStylesOn())r[22]=!WORLD_WINTER&&peS?.length===1?{n:1,first:1}:{n:nPa};if(options&&options.bipLog&&LBIP&&o!=='K'&&o!=='BB'&&o!=='HBP')r[17]=LBIP.t+':'+LBIP.pos;if(LBIP&&!(WORLD_BUILD>0)&&!['K','BB','HBP','SAC'].includes(o)){if(LBIP.a==null){const q=sprGeo(LBIP,dp?'DP':o,rngHash('spr1123',G.year,G.day,b.id,p.id,pbp.length,outs));LBIP.a=q[0];LBIP.d=q[1];}r[19]=[LBIP.a,LBIP.d,LBIP.t,LBIP.pos];if(LBIP.ph){const q=LBIP.ph;if(LBIP.rn)q[13]=LBIP.rn;r[20]=q;}} /* r[20]: physics record (46c_bip_phys bpLBIP) for the broadcast */ /* 타구 좌표(사용자 11-23): 중계 화면이 이 각도·거리로 공을 보낸다(기록용 별도 난수) */if(o==='OUT')r[18]={fc:paFC,error:eRun,fielder:ePos||LBIP?.pos||null,bipType:LBIP?.t||null,outBase:paFC?paOutBase:!eRun&&!dp?1:null,outRunner:paFC?paOutRunner:!eRun&&!dp?b.id:null,ab:sfN?0:1};if(mgB)r[18]=Object.assign(r[18]||{},mgB);
        if(o==='OUT'&&LBIP?.k?.foul)r[18].foulOut=true;
        if(mgS?.go&&!mgIbb)r[18]=Object.assign(r[18]||{},{runPlay:mgS.pl});
        if(fs.alK!=null)r[21]=fs.alK;
        if(broadcast)broadcastSetField(r,fs,b,p,hid,broadcast,mgS?.alT);
        if(fs.gpTrace)gpTraceField(fs,r,pbp.length);
        if(fieldPlay&&(options?.pitchRecords!==false||fieldPlay.triple||fieldPlay.relay?.trap))r[24]=fieldPlay;
        if(fieldPlay?.triple)r[18].triple=true;
        pbp.push(r);}}; /* r[21]: the fielding alignment key (tacAlign) the broadcast stands the fielders on */
      const b0=base.slice(); /* 타석 전 주자 위치: 끝내기 결승 주자가 몇 루에서 출발했는지 */const outs0=outs; /* DRS 12-12: outs before the PA (double-play chance), read-only */
      const settle=(o,LBIP,base,outs,xb,xp,sc,moves,dry=false,side=false)=>{
        let hh=0,dp=false,ldDp=false,eRun=false,eFld=0,ePos=null,paFC=false,paOutBase=null,paOutRunner=null,mgB=null,sfN=0,ofe=null;
        const advanceRunner=(r,from,to,chance,spd,tag)=>{
          // There is no further advance after a walk-off.
          if(isBot&&inn>=9&&score[bk]+sc.length>score[opp(bk)])return 'hold';
          let ph=0,base0=null,drawBase=null;
          if(BPH&&LBIP?.k){
            const q=!dry&&BP_OF[LBIP.pos]&&fielderAt(fs,LBIP.pos);
            const c=bpAdv(LBIP,r,from,to,outs,q);
            if(c!=null){
              chance=c;spd=0;ph=1;
              // The scratch PA uses the pre-relay throw clock. If only the
              // runner's odds changed, preserve its draw count locally.
              if(q&&!side)drawBase=bpAdv({pos:LBIP.pos,k:LBIP.k},r,from,to,outs);
              if(playStyleHas(q,'arm')){
                const plain={...LBIP.k,arm:LBIP.k.arm-3*BP.armK};
                base0=bpAdv({pos:LBIP.pos,k:plain},r,from,to,outs,q,true);
              }
            }
          }
          const going=mgS&&mgS.go===r.id&&from===1;
          const ifIn=from===3&&to===4&&bpFieldIn(fs)&&(!LBIP||LBIP.t==='GB');
          const adjusted=v=>going?Math.min(.97,v+.3):ifIn?v*.55:v;
          chance=adjusted(chance);
          if(drawBase!=null)drawBase=adjusted(drawBase);
          if(base0!=null)base0=adjusted(base0);
          const z=runAdvance(r,fs,{base:chance,base0,drawBase,from,to,spd,outs,phys:ph,ifIn,pos:LBIP?.pos,tag:!!tag},undefined,!dry);
          if(!z.send){if(!dry&&ph)holds.push({id:r.id,from,to});return 'hold';}
          const result=z.safe?'safe':'out';moves.push({id:r.id,from,to,result});
          if(!z.safe){outs++;xp.outs++;}
          if(!dry&&ev.length<400)ev.push({h:half,t:`주루 판단: ${r.name} ${from}루 → ${to===4?'홈':to+'루'} ${z.safe?'진루':'아웃'}`});
          return result;
        };
        if(mgSq){ const r3=base[2]; LBIP=null; /* squeeze (06m mgPlay rolled it on its own stream): suicide = runner breaks, safety = runner goes once the bunt is down */
          if(mgSq.down){ const go=!!mgSq.safe; moves.push({id:r3.id,from:3,to:4,result:go?'safe':'out'}); base[2]=null; if(go)sc.push(r3); else { outs++; xp.outs++; }
            if(!go){ o='OUT'; xb.ab++; paFC=true; paOutBase=4; paOutRunner=r3.id; base[2]=base[1]; base[1]=base[0]; base[0]=b;
              resp.set(b.id,resp.get(r3.id)??p.id);
              if(ueR.delete(r3.id))ueR.add(b.id);
            }
            else if(mgSq.hit){ o='1B'; xb.ab++; xb.h++; xp.h++; hh++; base[2]=base[1]; base[1]=base[0]; base[0]=b; }
            else { o='SAC'; xb.sh=(xb.sh||0)+1; outs++; xp.outs++; base[2]=base[1]; base[1]=base[0]; base[0]=null; }
            mgB={bunt:o==='1B'?'hit':o==='SAC'?'sac':'fc',sq:mgSq.pl,fc:o==='OUT',error:false,fielder:'P',bipType:'GB',outBase:o==='1B'?null:o==='OUT'?4:1,outRunner:o==='1B'?null:o==='OUT'?r3.id:b.id,ab:o==='SAC'?0:1};
            if(!dry&&ev.length<400)ev.push({h:half,t:`${b.name} ${mgSq.pl==='sq'?'스퀴즈':'세이프티 스퀴즈'} ${go?'성공':`· ${r3.name} 홈에서 아웃`}`}); }
          else { o='OUT'; xb.ab++; outs++; xp.outs++; if(mgSq.dbl&&outs<3){ moves.push({id:r3.id,from:3,to:3,result:'out'}); base[2]=null; outs++; xp.outs++; dp=true; } mgB={bunt:'out',sq:mgSq.pl,fc:false,error:false,fielder:'C',bipType:'PU',outBase:1,outRunner:b.id,ab:1}; if(!dry&&ev.length<400)ev.push({h:half,t:`스퀴즈 실패: ${b.name} 번트 뜬공${dp?`, ${r3.name}까지 아웃`:''}`}); } }
        else if(o==='BB'||o==='HBP'){ const key=o==='HBP'?'hbp':'bb';xb[key]++; xp[key]++; if(mgIbb){ xb.ibb=(xb.ibb||0)+1; xp.ibb=(xp.ibb||0)+1; mgB={ibb:1}; if(!dry&&ev.length<400)ev.push({h:half,t:`고의4구: ${b.name}`}); } if(base[0]){ if(base[1]){ if(base[2])sc.push(base[2]); base[2]=base[1]; } base[1]=base[0]; } base[0]=b; }
        else { xb.ab++;
          if(o==='K'){ xb.so++; xp.so++; outs++; xp.outs++; if(mgS&&mgS.go&&base[0]&&base[0].id===mgS.go&&!base[1]&&outs<3){ const r=base[0],rb=dry?{}:bbx(bs,r); base[0]=null; if(mgS.ksb){ rb.sb++; base[1]=r; if(!dry)fdAt(fs,'C','sb'); moves.push({id:r.id,from:1,to:2,result:'safe'}); } else { rb.cs++; outs++; xp.outs++; if(!dry)fdCS(fs,2); moves.push({id:r.id,from:1,to:2,result:'out'}); } } } /* hit-and-run strikeout: the runner is stealing */
          else if(o==='OUT'){
            const BT=LBIP&&LBIP.t; const eL=LBIP&&(ERRW[LBIP.pos]||LBIP.pos==='P')&&fielderAt(fs,LBIP.pos)?[fielderAt(fs,LBIP.pos),LBIP.pos]:errLoc(fs); if(R()<errChance(eL,BT==='GB')*(BT?({GB:CALON?1.75*CAL.gbE:1.75,LD:.27,FB:.44,PU:.27})[BT]:1)*(BPH&&LBIP&&LBIP.k?(LBIP.k.eM||1)/(BP.eNorm[BT]||1):1)&&!LBIP?.k?.foul){ xp.roe=(xp.roe||0)+1;eRun=true;if(!dry)ueR.add(b.id);{ const ef=eL; if(!dry&&ef){eFld=ef[0].id;ePos=ef[1]; const eb=fs.box.get(ef[0].id); if(eb)eb.e=(eb.e||0)+1; fdAdd(fs,ef[0],ef[1],'e'); if(!dry&&ev.length<400)ev.push({h:half,t:`실책: ${POSK[ef[1]]||(ef[1]==='P'?'투수':ef[1])} ${ef[0].name}`}); } } if(base[2])sc.push(base[2]); base[2]=base[1]; base[1]=base[0]; base[0]=b; }
            else if(base[0]&&outs<2&&(!BT||BT==='GB')&&!(mgS&&mgS.go===base[0].id)&&playStyleDPRoll(R(),(BPH&&LBIP&&LBIP.k?bpDP(LBIP,base[0],b,fs):(BT?(CALON?CAL.dp:DP_GB):.11)*dpF(b,p,fs)),base[0],dry?null:bs)){ if(_psDpBreak){ _psDpBreak=false; outs++; xp.outs++; const r1=base[0]; paFC=true;paOutBase=2;paOutRunner=r1.id;if(!dry){resp.set(b.id,resp.get(r1.id)??p.id);if(ueR.has(r1.id)){ueR.delete(r1.id);ueR.add(b.id);}} moves.push({id:r1.id,from:1,to:2,result:'out'}); if(base[2]){ sc.push(base[2]); moves.push({id:base[2].id,from:3,to:4,result:'safe'}); } if(base[1])moves.push({id:base[1].id,from:2,to:3,result:'safe'}); base[2]=base[1]; base[1]=null; base[0]=b; } /* 거친 슬라이딩이 병살 연결을 끊음: 2루 포스아웃, 타자 1루 (same draw, no new branch) */ else if(!dry&&(fieldPlay=fdTriplePlay(fs,LBIP?.k,b,base,outs))){
                // A third force cancels every run, including a runner from third
                // on a bases-loaded grounder. One batter out, two runner outs.
                moves.push({id:base[1].id,from:2,to:3,result:'out'},{id:base[0].id,from:1,to:2,result:'out'});
                outs+=3;xp.outs+=3;base[0]=base[1]=base[2]=null;
                if(ev.length<400)ev.push({h:half,t:b.name+'의 땅볼, 3루에서 2루로, 다시 1루! 5-4-3 삼중살'});
              } else { dp=true; outs+=2; xp.outs+=2; base[0]=null; if(outs<3){ if(base[2])sc.push(base[2]); base[2]=base[1]; base[1]=null; } } } /* 2루·1루 병살(6-4-3): 3루 주자는 홈인, 2루 주자는 3루로(병살 득점은 타점 아님, 9.04(b)) */
            else if(outs<2&&BT==='GB'&&base[0]){ outs++; xp.outs++; const r1=base[0]; /* 땅볼 아웃의 1루 주자는 포스: 2루로 가거나(타자 1루 아웃), 2루에서 잡히고 타자가 1루에 남는다(야수 선택). 11-15 전에는 1루에 그대로 서 있었다 */
              if(base[1]){ if(base[2]){ sc.push(base[2]); moves.push({id:base[2].id,from:3,to:4,result:'safe'}); } moves.push({id:base[1].id,from:2,to:3,result:'safe'}); base[2]=base[1]; base[1]=null; } /* 1·2루(만루)면 앞 주자도 밀려 간다 */
              else if(base[2]){ const z=advanceRunner(base[2],3,4,.22,.003); if(z==='safe')sc.push(base[2]); if(z!=='hold')base[2]=null; } /* 1·3루: 3루 주자는 포스가 아니라 예전처럼 판단 */
              if(R()<(BPH&&LBIP&&LBIP.k?bpFC(LBIP,fs):FC_GB)*(mgS&&mgS.go===r1.id?.25:1)){paFC=true;paOutBase=2;paOutRunner=r1.id;if(!dry){resp.set(b.id,resp.get(r1.id)??p.id);if(ueR.has(r1.id)){ueR.delete(r1.id);ueR.add(b.id);}}moves.push({id:r1.id,from:1,to:2,result:'out'});base[0]=b;}
              else { moves.push({id:r1.id,from:1,to:2,result:'safe'}); base[1]=r1; base[0]=null; } }
            else { outs++; xp.outs++; if(mgS&&mgS.go&&mgS.dbl&&BT==='LD'&&base[0]&&base[0].id===mgS.go&&outs<3){ moves.push({id:base[0].id,from:1,to:2,result:'out'}); base[0]=null; outs++; xp.outs++; dp=true; ldDp=true; } /* hit-and-run line-drive out: runner doubled off */
              // A caught foul is live. A deep catch uses the same tag-up
              // clock and outfielder arm as a fair fly ball.
              const allowTag=LBIP?.k?.foul?!!BP_OF[LBIP.pos]:BT!=='PU'||!G.coach;
              if(outs<3&&base[2]&&allowTag){const z=advanceRunner(base[2],3,4,BT==='PU'?0:BT==='GB'?.22:BT==='LD'?.6:BT?.9:.4,.003,BT!=='GB');if(z==='safe'){sc.push(base[2]);if(BT!=='GB'){xb.ab--;xb.sf=(xb.sf||0)+1;sfN=1;}}if(z!=='hold')base[2]=null;} /* 희생플라이는 실제 득점한 때만 기록한다. 태그업 아웃은 추가 수비 아웃 */ if(outs<3&&base[1]&&!base[2]&&allowTag){const z=advanceRunner(base[1],2,3,.3,.003,BT!=='GB');if(z==='safe')base[2]=base[1];if(z!=='hold')base[1]=null;} }
          } else { xb.h++; xp.h++; hh++;
            if(o==='HR'){ xb.hr++; xp.hr++; sc.push(...[base[2],base[1],base[0]].filter(Boolean),b); /* 앞 주자부터 홈인: 결승 주자·패전 판정 */ base[0]=base[1]=base[2]=null; }
            else if(o==='3B'){ xb.tr++; sc.push(...[base[2],base[1],base[0]].filter(Boolean)); /* 앞 주자부터 홈인(끝내기 결승 주자 판정) */ base[0]=base[1]=null; base[2]=b; }
            else if(o==='2B'){ xb.d++; if(base[2])sc.push(base[2]); if(base[1])sc.push(base[1]); const r1=base[0]; base[0]=base[1]=base[2]=null; if(r1){const z=advanceRunner(r1,1,4,.46,.006);if(z==='safe')sc.push(r1);else if(z==='hold')base[2]=r1;} base[1]=b; }
            else { if(base[2])sc.push(base[2]); base[2]=null;
              if(base[1]){const z=advanceRunner(base[1],2,4,.66,.006);if(z==='safe')sc.push(base[1]);else if(z==='hold')base[2]=base[1];base[1]=null;}
              if(base[0]){if(outs<3&&!base[2]){const z=advanceRunner(base[0],1,3,.31,.005);if(z==='safe')base[2]=base[0];else if(z==='hold')base[1]=base[0];}else base[1]=base[0];base[0]=null;}
              base[0]=b; if(CALON&&LBIP&&(LBIP.pos==='LF'||LBIP.pos==='CF'||LBIP.pos==='RF')&&!base[1]&&(side?R():cR('ofe'))<CAL.ofE*calSk(fs,LBIP.pos))ofe={id:b.id,pos:LBIP.pos}; }
          }
        }
        return {o,LBIP,outs,hh,dp,ldDp,eRun,eFld,ePos,paFC,paOutBase,paOutRunner,mgB,sfN,ofe};
      };
      // Keep the legacy PA's conditional draws on the main stream, with only scratch runners and counters.
      let settled;
      if(follow.seed!=null){
        const ball=follow.ball;
        settle(follow.original,ball&&{...ball,rn:ball.rn?.slice()},base.slice(),outs,{...xb},{...xp},[],[],true);
        settled=withRng(follow.seed,()=>settle(o,LBIP,base,outs,xb,xp,sc,moves,false,true));
      }else settled=settle(o,LBIP,base,outs,xb,xp,sc,moves);
      ({o,LBIP,outs,dp,ldDp,eRun,eFld,ePos,paFC,paOutBase,paOutRunner,mgB,sfN}=settled);
      if(peS&&LBIP?.k?.foul)peS[peS.length-1].foulOut=1;
      hh+=settled.hh;
      if(settled.ofe)ofeP=settled.ofe;
      if(mgSq){
        if(o==='SAC')fdThrow(fs,'P','1B');
        else if(paFC)fdThrow(fs,'P','C');
        else if(o==='OUT'){ fdAt(fs,'C','po'); if(dp){fdThrow(fs,'C','3B');fieldPlay={pos:'C',appeal:3};} }
      }else{
        // A caught liner can retire both runners on appeal. No extra draw:
        // keep the original advance checks and only consider two held runners.
        if(o==='OUT'&&outs0===0&&outs===1&&!dp&&!paFC&&!eRun&&!sc.length&&!moves.length&&LBIP?.t==='LD'){
          const linePlay=fdLineTriple(LBIP.k,base,outs0);
          if(linePlay){
            fieldPlay=linePlay;
            for(const n of [2,1]){
              moves.push({id:base[n-1].id,from:n,to:n,result:'out'});
              base[n-1]=null;
            }
            outs+=2;xp.outs+=2;
            if(ev.length<400)ev.push({h:half,t:b.name+'의 직선타, 2루와 1루 귀루 아웃! 삼중살'});
          }
        }
        if(!fieldPlay)fieldPlay=fdFieldPlay(fs,b,LBIP,o,dp,eRun,paFC,moves,holds,outs0,outs===3,base);
        fdPA(fs,o,dp,eRun,paFC,moves,LBIP,fieldPlay);
      }
      if(sc.length&&isBot&&inn>=9&&o!=='HR'){ const need=score[opp(bk)]-score[bk]+1; { const hb={'1B':1,'2B':2,'3B':3}[o], wr=need>=1&&sc[need-1], adv=wr?3-b0.indexOf(wr):9; if(hb>adv){ if(o==='2B')xb.d--; else xb.tr--; o=adv>=2?'2B':'1B'; if(o==='2B')xb.d++; const k=adv>=2?2:1, home=sc.slice(0,need); base[0]=base[1]=base[2]=null; b0.forEach((r,i)=>{ if(r&&!home.includes(r))base[Math.min(2,i+k)]=r; }); base[k-1]=b; for(const m of moves)if(m.to===4&&!home.includes(G.players[m.id]))m.to=Math.min(3,m.from+k); } } /* 타자는 정정한 루타의 베이스에, 뒤 주자는 같은 만큼만 진루(검수 11-09zt) */ /* 끝내기 안타: 결승 주자가 전진한 베이스 수까지만 타자 루타(KBO·MLB 기록규칙 9.06(f), 검수 11-09k) */ if(need>=1&&sc.length>need){ sc.length=need; const kept=new Set(sc.map(r=>r.id)); for(let i=moves.length-1;i>=0;i--){ const m=moves[i]; if(m.to===4&&m.result==='safe'&&!kept.has(m.id)){ m.to=Math.min(3,m.from+1); if(m.to<=m.from)moves.splice(i,1); } } } } /* 결승점 뒤 주자의 홈 질주 기록도 정리: 문자·그래픽 중계가 같은 경로(검수 11-08) */ /* 홈런이 아닌 끝내기는 결승점까지만 인정 */
      bxPA(fs,bs,b,p,o,dp,eRun,moves,LBIP,!!b0[0]&&outs0<2,!!sfN); /* batted-ball season aggregates (46d), read-only */
      if(!ps){ if(LBIP)W.push([sprAdd,b,p,o,LBIP]); W.push([splAdd,b,p,o,sfN?'SF':null,RSP0,b.team===PARK]); } /* 타구 지도도 끝내기 루타 조정 뒤(검수 11-09zf) */ /* 박스스코어와 같은 기준으로 좌우 기록(끝내기 루타 조정 뒤) */
      if(trackPitches&&peS){ pitchStatsPA(pitchStats??(pitchStats={}),p.id,peS,o,!!sfN); batPitchPA(batPitch??(batPitch={}),b.id,peS); } /* 12-12: the batter's side of the same pitches */
      batterRef.q=resp.get(b.id)??p.id;earnedPlay({o,b:batterRef,error:eRun,dp:dp&&!mgSq,triple:!!fieldPlay?.triple,squeeze:!!mgSq,fc:paFC,outBase:paOutBase,outRunner:paOutRunner,sf:sfN,bipType:LBIP?.t,moves,actualScored:sc.map(r=>runnerRefs.get(r.id))});
      if(sc.length){
        if(bs.gpTrace)for(const r of sc)bs.gpTrace.scored.push([half,pbp.length,r.id]);
        const n=sc.length;sc.forEach(r=>bbx(bs,r).r++);chg=sc.map(r=>resp.get(r.id)??p.id);const rbiOk=(!dp||ldDp)&&!eRun; /* OBR 9.04(b)(1): no RBI on a ground force double play; a caught line drive with a runner doubled off is not one, so a run that scores on it is an RBI (draft/military review 12-02) */ rbiN=rbiOk?n:0;if(rbiOk)xb.rbi+=n;for(const r of sc){const q=resp.get(r.id)??p.id,pb=fs.box.get(q)||xp;pb.r=(pb.r||0)+1;if(!ueR.has(r.id)){const ref=runnerRefs.get(r.id);pendingRuns.set(ref.key,{q});}ueR.delete(r.id);}chgE=awardEarned();score[bk]+=n;runs+=n;PB();
        const after=lead(); if(after>=0){ const B=fs.blown=fs.blown||{}; B[fs.cur.id]=1; if(-before>=1)B[chg[-before-1]]=1; } /* 동점 주자를 내보낸 앞 투수도 홀드 없음(검수 11-09zt) */ /* 마운드에 있는 동안 리드(동점 포함)를 잃은 투수: 뒤에 타선이 재역전해도 홀드가 없다(검수 11-06) */ if(before<=0&&after>0){ wc[bk]=bs.cur; const gr=sc[-before]; const lp=gr&&resp.has(gr.id)?G.players[resp.get(gr.id)]:null; lc[opp(bk)]=lp&&fs.pitchers.includes(lp.id)?lp:fs.cur; } /* 패전은 결승 주자를 내보낸 투수 */
        const kind={HR:n===4?'만루 홈런':`${n}점 홈런`,'3B':'3루타','2B':'2루타','1B':'적시타',BB:'밀어내기 볼넷',HBP:'밀어내기 사구',SAC:mgSq?'스퀴즈 희생번트':'희생번트',OUT:eRun?'상대 실책':sfN?'희생플라이':'내야 땅볼',K:''}[o]; /* 득점한 땅볼은 희생플라이가 아니다 */
        if(ev.length<400)ev.push({h:half,t:`${b.name} ${kind}${o!=='HR'?` (${n}점)`:''} · ${score.a}:${score.h}`,run:true});
        if(isBot&&inn>=9&&score.h>score.a){ walk=true; break; }
      }else{const correction=awardEarned();if(correction.length){chg=[];chgE=correction;}PB();}
      if(SCN)injScenePA(injC(),true); /* 12-12: contact injuries counted in this PA, judged now (trainer, substitution, broadcast line) */
      const mgH=MG&&mgPcHold(MG,fs); /* manual pitching: no AI change for our pitcher */
      if(outs<3&&!mgH&&planPitch())continue;
      if(outs<3&&!mgH&&overLimit(fs))bringIn(fs,inn,-lead(),half,base.filter(Boolean).length);
      else if(outs<3&&!mgH&&blowHook(fs)){ if(bringIn(fs,inn,-lead(),half,base.filter(Boolean).length)!==false&&ev.length<400)ev.push({h:half,t:'대량 실점: 이닝 중 투수 교체'}); } /* 이닝 중 대량 실점 교체(카페 11-23) */
      else if(outs<3&&!mgH&&VAR&&!fs.farm&&inn>=6&&inn<=8&&Math.abs(lead())<=3&&base.some(Boolean)&&(()=>{ const nb=bs.order[bs.idx%bs.order.length], c=fs.cur, x=c&&fs.box.get(c.id); if(!nb||!c||!x||x.bf<1||c===fs.pen[0]||ovr(nb)<55)return false; const nh=nb.bt==='양'?null:nb.bt, want=nh==='좌'&&c.th==='우'?'좌':nh==='우'&&c.th==='좌'?'우':null; if(!want||hU('mu',half,pbp.length)>=.55)return false; return bringIn(fs,inn,-lead(),half,base.filter(Boolean).length,null,want)!==false; })()){ if(ev.length<400)ev.push({h:half,t:'좌우 상대 투수 교체'}); } /* 이닝 중 좌우 상대 교체(engine audit 11-30): 6~8회 접전·주자 있음·좋은 타자, 손이 반대면 같은 손 구원투수(55%) */
      else if(outs<3&&!mgH&&inn>=8){ const nr=base.filter(Boolean).length, k=lateFire(fs,-lead(),nr); if(k&&bringIn(fs,inn,-lead(),half,nr,k)!==false&&ev.length<400)ev.push({h:half,t:k==='cl'?'마무리 강판: 리드를 지키지 못했습니다':'흔들리는 불펜을 내리고 필승조 투입'}); } /* 경기 후반 불 끄기(lateFire) */
    }
    if(SCN&&!walk)injScenePA(injC(),false); /* 12-12: steals / caught stealing that ended the half */
    fdOuts(fs,outs-(fs.oC||0)); fs.oC=0; /* outs already credited before a mid-inning defensive change (fdOutsAt) are not credited again */ line[bk].push(runs); hits[bk].push(hh);
  }
  const dh9=!WORLD_BUILD&&!WORLD_WINTER&&G.year>=2026&&!!(RS?.dh9||(RAIN_GI?.day===day&&RAIN_GI.h===hid&&RAIN_GI.a===aid&&RAIN_GI.dh)); /* KBO regulation: both regular-season doubleheader games stop at nine. */
  const maxInn=options?.deciding?Infinity:ps?(ps.noTie?99:15):dh9?9:11; let inn=RS?RS.inn:1; const HALT=!ps&&options&&options.halt||null; let haltK=null; /* 93b_incidents: rain stops the game after inning HALT.inn (called game or suspended) */
  if(RS){ if(ev.length<400)ev.push({h:(inn-1)*2,t:`서스펜디드 경기 재개: ${dmd(RS.d0)} ${RS.inn-1}회 종료 시점 ${score.a}:${score.h}에서 이어 갑니다`,susp:1});
    for(const k of ['h','a']){
      const fs=S[k], half0=(inn-1)*2, cur=fs.cur; suspDef(fs);
      const must=!cur||cur.gone||cur.team!==fs.tid||!healthy(cur)||isAway(cur)||!active[k].has(cur.id);
      const swap=cur&&(must||(fs.box.get(cur.id)?.pc||0)>0)?bringIn(fs,inn,score[k]-score[opp(k)],half0,0,null,null,null,null,null,must):false;
      if(must&&!swap){ const err=new Error(`중단 경기 재개에 필요한 등록 투수가 없습니다(${tshort(fs.tid)}).`);err.resumePitchTid=fs.tid;throw err; }
    } } /* an unavailable incumbent can never stay on the mound after the stoppage */
  /* noTie: 무승부가 쌓인 포스트시즌 시리즈의 남은 경기는 승부가 날 때까지(검수 11-09zo) */
  while(true){
    half('a',inn);
    if(inn>=9&&score.h>score.a){ line.h.push('X'); break; }
    half('h',inn);
    if(walk)break;
    if(inn>=9&&score.h!==score.a)break;
    if(inn>=maxInn)break;
    if(HALT&&inn===HALT.inn){ if(inn>=5&&score.h!==score.a){ haltK='called'; if(ev.length<400)ev.push({h:inn*2-1,t:`강우 콜드게임: ${inn}회 종료 후 비로 경기를 끝냅니다 · ${score.a}:${score.h}`,halt:1}); break; }
      if(ev.length<400)ev.push({h:inn*2-1,t:`서스펜디드: ${inn}회 종료 후 비로 중단 · ${score.a}:${score.h}. 다른 날 같은 상황에서 이어 갑니다`,halt:1});
      for(const write of restDone)write(); CLUTCH=0; BPH=0; PSG=0; SIM_NEUT=0; return {susp:true,snap:suspFreeze({S,score,line,hits,ev,pbp,wc,lc,W,pitchStats,batPitch,broadcast,inn:inn+1,calN,calS,d0:RS?RS.d0:day,...(dh9?{dh9:true}:{})}),S,score,line,hits,ev,pbp,inn}; }
    inn++;
  }
  if(SCN)injScenePA({live:false,day,half:Math.max(0,inn*2-1),inn,ev,pbp,base:[],outs:3,lead:score.h-score.a,bs:S.h,fs:S.a,bring:()=>false},false); /* 12-12 final sweep: events of the last play and starters' chances never reached (no substitution) */
  // 승패·세이브·홀드
  const winK=score.h>score.a?'h':score.a>score.h?'a':null; const dec={};
  for(const k of ['h','a']){ const fs=S[k]; if(!(fs.cur.id in fs.exit))fs.exit[fs.cur.id]=score[k]-score[opp(k)]; }
  /* 세이브·홀드 조건(KBO 기록규칙 9.19·홀드 준용): 리드 1~3점에 등판해 1이닝 이상, 또는 동점 주자가 누상·타석·대기 타석일 때 등판해 아웃 1개 이상, 또는 리드한 채 3이닝 이상 효과적으로(3이닝 2실점 이하 비율) */
  const svQ=(s,id)=>{ const el=s.entry[id], x=s.box.get(id)||{}, o=x.outs||0; return el!=null&&el>=1&&((el<=3&&o>=3)||(el<=((s.entryR||{})[id]||0)+2&&o>=1)||(o>=9&&(x.r||0)*9<=o*2)); };
  if(winK){ const loseK=opp(winK); const ws=S[winK]; let w=wc[winK]||ws.sp; let l=lc[loseK]||S[loseK].sp;
    if(w===ws.sp&&ws.box.get(w.id).outs<15&&ws.pitchers.length>1){ const ef=q=>{ const x=ws.box.get(q.id); return x.outs-3*(x.r||0); }, rel=ws.pitchers.slice(1).map(id=>G.players[id]).filter(Boolean).sort((a,b)=>ef(b)-ef(a))[0]; /* 선발이 5이닝 미만: 가장 효과적인 구원(아웃 수에서 실점마다 1이닝을 뺀 값, 야구규칙 9.17(b), 검수 11-09zt) */ if(rel)w=rel; }
    dec.w=w.id; dec.l=l.id;
    const fin=G.players[ws.pitchers[ws.pitchers.length-1]];
    if(fin&&fin.id!==w.id&&fin!==ws.sp&&svQ(ws,fin.id))dec.sv=fin.id; /* 세이브: 끝까지 리드를 지킨 마무리 */
  }
  /* 홀드: 세이브 조건을 채우고 리드를 지킨 채 내려간 중간 투수. 무승부 경기에도 기록한다(KBO 사례) */
  { dec.hld=[]; for(const k of ['h','a']){ const s=S[k]; s.pitchers.slice(1).forEach(id=>{ if(id===dec.w||id===dec.l||id===dec.sv||id===s.pitchers[s.pitchers.length-1])return; /* 패전투수는 홀드 없음 */ const xl=s.exit[id]; if(svQ(s,id)&&xl!=null&&xl>=1&&!(s.blown&&s.blown[id]))dec.hld.push(id); }); } }
  if(!ps&&!options?.farm&&!options?.sides&&playStylesOn())W.push([playStyleGameStats,S,pbp]);
  for(const write of restDone)write(); CLUTCH=0; BPH=0; PSG=0; SIM_NEUT=0; return {S,score,line,hits,ev,dec,inn,walk,pbp,broadcast,W,...(SCN?{injOn:1,injS:[...S.a.injS,...S.h.injS]}:{}),...(pitchStats?{pitchStats}:{}),...(batPitch?{batPitch}:{}),...(haltK?{halt:{k:haltK,inn}}:{}),...(RS?{resumed:{d0:RS.d0,inn:RS.inn}}:{})}; /* W(좌우·타구 기록)는 applyGame에서 쓴다 */
}
/* 실제 수비 위치는 선발·교체표 전체에서 경기당 한 번씩 센다. 선발 g/pos/slot 장부는 그대로 둔다. */
function gameFieldPositions(s){ const M=new Map(),add=(id,pos)=>{ const p=G.players[id]; if(!p||p.isP||!s.box.has(id)||!ORDER.includes(pos))return; if(!M.has(id))M.set(id,new Set()); M.get(id).add(pos); }; for(const x of s.start||[])add(x.id,x.pos); for(const c of s.changes||[])for(const x of c.lineup||[])add(x.id,x.pos); for(const p of s.order||[])add(p.id,s.posOf[p.id]); return M; }
function gameFieldRecord(s,y,fields=gameFieldPositions(s)){ for(const [id,positions] of fields){ const p=G.players[id],u=p.use&&p.use.y===y?p.use:(p.use={y,g:0,pos:{},slot:{}}); if(!u.fpos){ u.fpos=Object.assign({},u.pos); u.fOf=['LF','CF','RF'].reduce((n,k)=>n+(u.pos[k]||0),0); } for(const pos of positions)u.fpos[pos]=(u.fpos[pos]||0)+1; if(['LF','CF','RF'].some(k=>positions.has(k)))u.fOf=(u.fOf||0)+1; } }
function applyGame(day,hid,aid,g,ps){
  if(!ps)relPlayGame(g,day); /* 실제 정규시즌 기용은 당시 감독 개인에게만 귀속(검수 #933). */
  let turfM=1; try{ turfM=stadTurfM(hid); }catch(e){}
  const y=G.year;
  for(const k of ['h','a']){ const s=g.S[k]; const FP=ps?null:gameFieldPositions(s); if(FP)gameFieldRecord(s,y,FP); const bm=(k==='a'?1+BUS[busLv(s.tid)].f:1)*(ps?1:medFatF(s.tid)); /* 원정 이동 피로 · 12-09 S&C late-season fatigue */
    const club=team(s.tid), manageFatigue=fatigueOn(), prev=manageFatigue&&club.fatGame?.year===y?club.fatGame:null;
    const trip=k==='a'?(prev?.trip&&(day-prev.day)<=2?prev.trip+1:1):0;
    const travel=manageFatigue?(trip?Math.min(3,trip-1)+(prev?.park!==hid?2:0):prev&&prev.park!==hid?1:0):0;
    const extra=manageFatigue?Math.max(0,(g.inn||9)-9):0;
    const dh=manageFatigue&&rainDh2(s.tid,day);
    const seq=(prev?.seq||0)+1;
    for(const [id0,x] of s.box){ const sdB=typeof id0==='string', id=sdB?s.twB&&s.twB.id:id0, p=sdB?s.twB:s.twSD&&s.twSD.id===id?G.players[id]:twAs(s,G.players[id]); if(!p)continue; /* 이도류 지명타자는 타자 쪽으로 기록(47_two_way). cafe 12-19: 'b'+id = his batting line on his pitching day */
      const player=G.players[id];
      if(manageFatigue)player.fatPlayed={day,tid:s.tid,travel,extra,dh};
      if(!ps){if(!p.isP)broadcastFormUpdate(p,x);storyGame(p,x,day,g.S[k==='h'?'a':'h'].tid,g.dec,{runsAllowed:g.score[k==='h'?'a':'h'],solo:s.pitchers.length===1});}
      if(p.isP){ const cid=gameBatteryCatcher(s,id); if(cid!=null&&cid!==p.id){ const C=p.chem=p.chem||{}; C[cid]=(C[cid]||0)+1; const ks=Object.keys(C); if(ks.length>6){ ks.sort((a,b2)=>C[a]-C[b2]); delete C[ks[0]]; } } /* 배터리 호흡 기록 */ const xpc=x.pc0?Math.max(0,(x.pc||0)-x.pc0):x.pc; /* 93b_incidents: pitches thrown before a suspension were charged on that day */ const cd=x.pc0&&!xpc?0:pitchApp(p,day,xpc,id===s.sp?.id&&!x.pc0); const lm=loadMult(p,cd,day);
        const starter=id===s.sp?.id;
        const reliefLoad=!starter&&manageFatigue&&!(x.pc0&&!xpc)?(cd>=1?7:0)+Math.max(0,(x.outs||0)-3)*2:0;
        const addedFat=(pitFatGain(p,xpc,starter)+reliefLoad+travel+extra*.5+(dh?3:0))*bm;
        // A full outing tires even a fresh starter. Carry-over counts more than the current outing.
        const exposure=(p.fat||0)+addedFat*.35;
        p.fat=clamp((p.fat||0)+addedFat,0,100); /* 체력이 좋으면 같은 투구 수에도 덜 지친다 */ if(!ps)p.wear=(p.wear||0)+xpc/15; if(!ps){ (p.l10=p.l10||[]).push([x.outs,x.er,x.h,x.bb,x.so]); if(p.l10.length>10)p.l10.shift(); }
        if(!ps){ const h=lineFor(p,y,s.tid,'1군'); const o={g:1,gs:id===s.sp?.id?1:0,outs:x.outs,h:x.h,hr:x.hr,bb:x.bb,hbp:x.hbp||0,so:x.so,er:x.er,r:x.r||0,w:g.dec.w===id?1:0,l:g.dec.l===id?1:0,sv:g.dec.sv===id?1:0,hld:(g.dec.hld||[]).includes(id)?1:0,bf:x.bf||0,roe:x.roe||0,e:x.e||0}; if(h.g&&h.r==null)h.rx=1; /* 12-15 runs allowed: a line begun before r was counted stays partial (rx), shown '-' */ addTo(h,o); fdHist(h,s.fd&&s.fd.get(id),new Set(['P']),x.outs||0); /* 실책 출루도 시즌 기록에(수비 타구 처리율, 검수 11-08) */ glAdd(p,day,x,g.S[k==='h'?'a':'h'].tid,glDecOf(g,id),id===s.sp?.id); }
        /* 부상 빈도: KBO 구단당 시즌 부상 이탈 7~10건 수준. 부상 병동(체질 .3 이상)은 해마다 한두 번 빠진다 */ const risk=p.inj*injGameDurF(p.inj)*(id===s.sp?.id?.075*(x.pc||0)/95:.026*(x.pc||0)/17)*injMult(p)*staI(p)*turfM*fatigueGameRisk(p,50,exposure)*(id===s.sp?.id?1+Math.max(0,(x.pc||0)-100)/60:1)*lm/LOAD_NORM, gtag=injGameTag(hid,aid,day,ps), hit=injHit(p,day,risk,gtag,id===s.sp?.id?'sp':'rp'); const gi={o:g.S[k==='h'?'a':'h'].tid,f:g.score[k],a:g.score[k==='h'?'a':'h'],ps:ps?1:0}; const scn=injSceneOf(g,id), gr=injGameRisk(p,day); if(scn)injure(p,day,{k:scn.k,tag:gtag,st:scn.kind+scn.i,cz:scn.kind,gi,hbp:0}); /* 12-12: hurt in the game (06i); the random draw above still runs */ else if(gr||hit)injure(p,day,{sp:id===s.sp?.id,pc:x.pc||0,load:lm,tag:gtag,st:id===s.sp?.id?'sp':'rp',gi}); else if(injNewOn()&&!g.injOn)injContact(p,day,x,{P:1,tag:gtag,gi}); if(p.injFx&&!(p.injOut>0)){ p.injPlay=day; injRecover(p,x.outs||0); } /* 포스트시즌도 실전량이다. 결장 요청 강행 위험은 실제 등판 때만 적용하고 기존 난수 호출은 보존한다. */
      } else {
        if(!ps){ const h=lineFor(p,y,s.tid,'1군'); addTo(h,Object.assign({g:1},x)); { const ps0=s.posOf[id]||p.pos; h.pp=h.pp||{}; h.pp[ps0]=(h.pp[ps0]||0)+(x.pa||0); h.pos=ppTop(h.pp)||ps0; } fdHist(h,!sdB&&s.fd&&s.fd.get(id),!sdB&&FP&&FP.get(id)); /* 포지션별 타석을 쌓고 대표 포지션은 가장 많이 뛴 자리 */ glAdd(p,day,x,g.S[k==='h'?'a':'h'].tid); }
        /* 선발 출장: 수비 강화로 빠진 선수는 선발로 치고, 교체로 들어온 선수는 선발이 아니다 */
        const sIn=s.subIn&&s.subIn[id]!=null, sOut=s.outI&&s.outI[id]!=null;
        if(!ps){ const i=sIn?-1:sOut?s.outI[id]:s.order.findIndex(q=>q.id===id); if(i>=0){ const u=(p.use&&p.use.y===y)?p.use:(p.use={y,g:0,pos:{},slot:{}}); u.g++; const ps_=(s.start&&(s.start.find(z=>z.id===id)||{}).pos)||s.posOf[id]||'DH'; /* 12-17 대수비: starts count at the starting spot even if he moved later (moves count in fpos) */ u.pos[ps_]=(u.pos[ps_]||0)+1; u.slot[i+1]=(u.slot[i+1]||0)+1; } }
        const streak=!sIn&&manageFatigue?fatigueStartStreak(player,prev?.seq)+1:0;
        if(streak)player.fatStart={year:y,game:seq,n:streak,tid:s.tid};
        const catchLoad=manageFatigue&&(s.posOf[id]==='C'||FP?.get(id)?.has('C'))?1.5:0;
        const batterLoad=manageFatigue?1+Math.min(4,Math.max(0,streak-1)*.6)+catchLoad+travel+extra*.8+(dh?4:0):0;
        const twL=p.twV?(sdB?TW_SD_LOAD:player.lastStart===day-1?TW_ND_LOAD:0)*twLoadF(player):0; /* cafe 12-19: batting on his pitching day / the day after a start tires an 이도류 more (내구성·회복력) */
        if(sOut||s.order.some(q=>q.id===id)){ p.fat=clamp((p.fat||0)+((s.posOf[id]==='C'?15:s.posOf[id]==='DH'?6:10)-(p.r.vit||52)*.04+batterLoad+twL+playStyleFatigue(s,p))*bm*(sIn?.3:sOut?.85:1),0,100); if(!ps&&!sIn)p.wear=(p.wear||0)+1; if(!ps&&(!sIn||(x.pa||0)>0)){ (p.l10=p.l10||[]).push([x.ab,x.h,x.hr,x.bb,x.rbi,x.d+x.tr*2+x.hr*3,x.sf||0,x.hbp||0]); if(p.l10.length>10)p.l10.shift(); } } /* 교체 출전도 타석에 섰으면 최근 경기에 넣는다 */
        const bst=sIn?'sub':sOut?'out':'start', gtag=injGameTag(hid,aid,day,ps), injured=injHit(p,day,p.inj*injGameDurF(p.inj)*.026*injMult(p)*turfM*fatigueGameRisk(p,60)*(sIn?.3:sOut?.85:1)*(injNewOn()?.82:1),gtag,bst), gi={o:g.S[k==='h'?'a':'h'].tid,f:g.score[k],a:g.score[k==='h'?'a':'h'],ps:ps?1:0}; /* 12-06i: .82 because contusions/fractures from pitches and slides now come from injContact */ const scn=injSceneOf(g,id), gr=injGameRisk(p,day); if(scn)injure(p,day,{k:scn.k,tag:gtag,st:scn.kind+scn.i,cz:scn.kind,gi,hbp:scn.kind==='hbp'?1:x.hbp||0}); /* 12-12: hurt in the game (06i); the random draw above still runs, and the box-score reading below is off for the game */
        else if(gr||injured)injure(p,day,{hbp:x.hbp||0,tag:gtag,st:bst,gi});
        else if(injNewOn()&&!g.injOn&&injContact(p,day,x,{tag:gtag,gi,pos:s.posOf[id],start:!sIn})){}
        else if(p.injFx){ p.injPlay=day; injRecover(p,x.pa??((x.ab||0)+(x.bb||0))); } /* 사구·희생타도 실전 타석(검수 11-06) */
        try{ hfGame(p,day,x,s.tid,hid+':'+aid); }catch(e){ console.error(e); } /* 헤드퍼스트 슬라이딩(구단 내규, 따로 씨앗) */
      }
    }
    if(manageFatigue)club.fatGame={year:y,seq,day,park:hid,trip};
  }
  traitScoutGame(g,day);
  if(!ps)bxFlush(g,y,'1군',(p,s)=>lineFor(twAs(s,p),y,s.tid,'1군')); /* 2nd-order defense + contact quality (46d) */
  if(ps)hypePostGame(g); /* 공개 띄우기 평가는 포스트시즌 실전 기록도 포함 */
  for(const [f,...a] of g.W||[])f(...a); for(const k of ['h','a'])if(g.S[k].rot!=null)team(g.S[k].tid).rot=g.S[k].rot; /* 좌우·타구 기록과 선발 순번은 선수 반영이 끝난 뒤: 반영 중 오류로 미룬 경기(boxSnap 되돌림)에 남지 않게(검수 11-09zt) */
  if(!ps){ try{ featGame(day,g); }catch(e){} }
  if(!ps){ const r=G.sea.rec; if(g.score.h>g.score.a){r[hid].w++;r[aid].l++;} else if(g.score.a>g.score.h){r[aid].w++;r[hid].l++;} else {r[hid].t++;r[aid].t++;}
    const tl=G.sea.tl||(G.sea.tl=G.teams.map(()=>[])); const sg=Math.sign(g.score.h-g.score.a); const hrOf=k=>{ let n=0; for(const [id,x] of g.S[k].box)if(!g.S[k].pitchers.includes(id))n+=x.hr||0; return n; }; const hh=hrOf('h'), ha=hrOf('a');
    tl[hid].push([sg,g.score.h,g.score.a,1,aid,day,hh,ha]); tl[aid].push([-sg,g.score.a,g.score.h,0,hid,day,ha,hh]);
    if(g.pitchStats)pitchStatsCommit(y,g.pitchStats); if(g.batPitch)batPitchCommit(y,g.batPitch);
    /* Doubleheaders and resumed games can change the peer pool on the same
       date without increasing the number of retained game replays. */
    if(_pctC.g===G)_pctC={k:null};
    if(_bxPool.g===G)_bxPool={k:null}; }
}
/* 12-06i: the new path generates the injury in a side stream keyed on player, day, check tag and decision signature,
   so a reload gives the same diagnosis and length while a changed decision can give another; buildWorld keeps the legacy path */
function injure(p,day,ctx){ ctx=ctx||{}; day=day??G.day; if(!injNewOn())return injure0(p,day,ctx); const u=k=>withRng(injSeed(k,p,day,ctx.tag||'',ctx.st),()=>R()), c={...ctx,nw:1,day,uK:u('k'),uD:u('d')}; return withRng(injSeed('g',p,day,ctx.tag||'',ctx.st),()=>injure0(p,day,c)); } /* uK/uD: fixed uniforms for type and length (common random numbers, 45b) */
function injure0(p,day,ctx){ ctx=ctx||{}; day=day??G.day; if(ctx.nw&&typeof INJ_MINOR!=='undefined'&&INJ_MINOR===p.id&&!ctx.k)ctx={...ctx,minor:1}; if(typeof INJ_MINOR!=='undefined')INJ_MINOR=null;
  const reg=p.team===G.user&&(period()==='season'||period()==='post')&&!(p.injOut>0)&&isRegular(p); /* 경고와 결정 모두 진단 전에 본 주전 여부를 쓴다. */
  const k=ctx.k&&INJ[ctx.k]?ctx.k:injPick(p,ctx); const I=INJ[k]; /* ctx.k: 원인이 정해진 부상(헤드퍼스트 슬라이딩, 93b_fines) */ let days=ctx.nw&&ctx.uD!=null?I.d[0]+Math.floor(ctx.uD*(I.d[1]-I.d[0]+1)):ri(I.d[0],I.d[1]); days=Math.max(3,Math.round(days*(I.d[0]>=240?Math.sqrt(recMult(p)):recMult(p))*(ctx.nw?injLenF(p,k,ctx):1)));
  let eD=0; if(ctx.nw&&!ctx.farm){ const ef=medEarly(p,k,ctx); if(ef<1){ const d2=Math.max(3,Math.round(days*ef)); eD=days-d2; days=d2; } } /* 12-09: the team doctor caught it early (24m_med_staff) */
  const episode=injStart(p,{days,day,k,hosp:p.team!=null&&!milServing(p)?medOf(p.team).hosp:'none',extra:{farm:!!ctx.farm,...(ctx.nw?{cz:injCz(ctx,p),...(ctx.gi?{g:ctx.gi}:{})}:{}),...(eD>0?{early:1,eD}:{})}}); if(days>=40)p.inj=Math.min(.45,p.inj+.02); /* 퓨처스 소급 진단도 실제 다친 날을 쓴다. */
  if(I.ucl)p.ucl=1; if(I.tj)delete p.ucl; delete p.reInj;
  const fx=injApply(p,k,days);fx.injId=episode.id;
  try{ milSocial(p,k,days); }catch(e){ console.error(e); } /* 미필 선수의 큰 수술: 사회복무요원으로 재활과 복무를 겹친다(20_military, 모든 구단 같은 규칙) */
  const ret=injRetTxt(p), seasonOut=period()==='season'&&G.day+p.injOut>(G.cal.end||KD(10,5));
  if(days>=30)story(p,`${I.n}(으)로 약 ${days>=300?Math.round(days/30)+'개월':days+'일'} 이탈`,'inj');
  if(p.team===G.user&&days>=30&&period()==='season'&&(ovr(p)>=55||p.sal>=800))news('선수',`${tshort(G.user)} 악재, ${p.name} ${I.surg?'수술':'장기 이탈'}`,`${p.name}이(가) ${I.n}(으)로 ${days>=300?Math.round(days/30)+'개월':'약 '+days+'일'} 빠집니다.${seasonOut?' 사실상 시즌 아웃입니다.':''}`,-1,{ref:p.id});
  else if(p.team!==G.user&&I.surg&&days>=200&&ovr(p)>=55)wire('부상',`${tshort(p.team)} ${p.name}, ${I.n}`,{tid:p.team,ref:p.id});
  if(p.team!=null)p.mor=clamp((p.mor??60)-4,0,100); /* 부상 기분 하락은 모든 구단 같은 값(전에는 우리 선수만) */
  let TO=null; if(ctx.nw)try{ TO=injTreatStart(p,episode,days,ctx); }catch(e){ console.error(e); } /* 12-06i treatment: AI clubs decide now by policy, our club in the mail */
  if(p.team===G.user){ const H=HOSP[milServing(p)?'none':G.med.hosp]; const len=days>=300?`약 ${Math.round(days/30)}개월`:`${H.dx?'':'약 '}${days}일`;
    const fxT=I.tj?' 복귀까지 보통 12~16개월이 걸리고, 복귀 첫해에는 제구가 흔들리는 경우가 많습니다. 구속은 떨어지는 선수가 더 많지만 젊으면 오히려 오르기도 합니다.':I.perm&&I.d[0]>=90?' 수술 뒤 예전 몸 상태를 완전히 되찾지 못할 수도 있습니다.':I.re?' 복귀 직후 재발이 잦은 부위입니다.':'';
    const msg=`${p.name}(${posLabel(p)})이(가) ${ctx.nw?injName(k):I.n}(으)로 ${len} 이탈합니다. 예상 복귀 ${ret}.${seasonOut?' 올 시즌은 사실상 끝났습니다.':''}${fxT}${eD>0?` ${(medSeat(p.team,'md')||{}).name||'팀닥터'} 팀닥터가 초기에 발견해 악화를 막았습니다(결장 약 ${eD}일 단축).`:''}${H.c?` ${H.name}에서 치료합니다.`:''}${H.dx?` 정밀 검진 결과 재발 위험은 ${p.inj>.24?'높은':p.inj>.15?'보통':'낮은'} 편입니다.`:''}`;
    const injSummary=injDelegOn()?`${p.name} · ${injName(k)} · 약 ${p.injOut}일 결장 예상`:null;
    const O=TO; if(O){ const e=evNew('inj',`${p.name} 부상`,msg,O.map(o=>({l:INJ_TR_L[o],fx:injTreatFx(p,o,episode)})),{ref:p.id,face:p.id,from:'팀 닥터 · 의무팀',data:{pid:p.id,injId:episode.id,n:(p.injHist||[]).length,opts:O},def:O.indexOf('doc'),exp:1,injSummary}); const m=e&&mailById(e.mid); /* 12-11 post-review: a delegated original may already be pruned from G.mail; mark the kept copy (G.injKept) */ if(m){ m.injId=episode.id; m.injR={pid:p.id,injId:episode.id}; m.kind='부상'; } } /* 12-06i: FM-style injury mail with treatment cards (45c); default team doctor, does not stop the day */
    else { const m=injSummary?mail(FROM.부상,headline(msg),(ctx.farm?'[퓨처스] ':'')+msg,{kind:'부상',ref:p.id,acts:kindActs('부상',p.id),injSummary}):!ctx.farm&&((days>=10&&reg)||days>=30)?stop('부상',msg,p.id):note('부상',(ctx.farm?'[퓨처스] ':'')+msg,p.id); if(m){ m.injId=episode.id; if(ctx.nw&&!ctx.farm)m.injR={pid:p.id,injId:episode.id}; } } }
  if(!ctx.nw&&!I.surg)try{ evInjury(p,days,reg); }catch(e){}
  if(p.team===G.user&&days>=30&&!ctx.farm&&ovr(p)>=58)try{ ivRequest('injury',{pid:p.id,days}); }catch(e){}
}
const PRE_B=['pa','ab','h','d','tr','hr','bb','hbp','so','sf'], PRE_P=['outs','er','h','bb','hbp','so','hr'];
function gameRecord(day,hid,aid,g,kind){
  const side=k=>{ const s=g.S[k]; return {tid:s.tid,lineup:s.start,changes:s.changes||[],armEmergency:(s.armEmergency||[]).map(x=>({...x,finalPc:s.box.get(x.id)?.pc||0})),bat:[...s.order,...(s.out||[])].map((p,i)=>{const x=bbx(s,p);return {id:p.id,n:p.name,bt:p.bt,o:s.outI&&s.outI[p.id]!=null?s.outI[p.id]:i,pos:(s.out||[]).includes(p)?null:s.posOf[p.id],pa:x.pa,ab:x.ab,h:x.h,d:x.d,tr:x.tr,hr:x.hr,rbi:x.rbi,bb:x.bb,hbp:x.hbp||0,so:x.so,r:x.r,sb:x.sb,cs:x.cs||0,sf:x.sf||0,sh:x.sh||0,e:x.e||0,pre:preOf(p.id,PRE_B,x,p)}}),
    pit:s.pitchers.map(id=>{const x=s.box.get(id);const p=G.players[id]||(s.sp?.id===id?s.sp:null)||G.arch?.[id];return {id,n:p?p.name:'',th:p?p.th:undefined,outs:x.outs,h:x.h,hr:x.hr,r:x.r||0,er:x.er,bb:x.bb,hbp:x.hbp||0,so:x.so,pc:x.pc,bf:x.bf||0,e:x.e||0,d:g.dec.w===id?'승':g.dec.l===id?'패':g.dec.sv===id?'세':(g.dec.hld||[]).includes(id)?'홀':'',pre:preOf(id,PRE_P,x)}})}; };
  /* 중계 시점 기록용: 이 경기 직전 시즌 누계를 함께 남긴다(나중에 다른 구단 상대로 쌓은 기록이 옛 경기 중계에 섞이지 않게, 검수 11-08) */
  function preOf(id,K,x,p0){
    if(/차전/.test(kind||''))return undefined;
    const p=p0||G.players[id], y=dobj(day).y;
    // game-qc 12-17 #4: a resumed suspended game keeps the season counts from its first day (broadcast), so games the player
    // played between the stoppage and the resume do not shift this game's counts (HR numbers). Primary role only for two-way players.
    if(g.resumed){ const P=G.players[id], pre=g.broadcast?.players?.[id]?.pre; if(pre&&P?.hist&&(!P.tw||!!P.isP===(K===PRE_P)))return K.map(k=>pre[k]||0); }
    if(!p?.hist){
      // suspGone stores a lightweight player without hist. The original broadcast
      // holds the pre-game counts for the primary role, never the other side of a two-way player.
      const a=G.arch?.[id], other=a&&!!a.isP!==(K===PRE_P);
      const pre=!other&&g.broadcast?.players?.[id]?.pre;
      if(pre)return K.map(k=>pre[k]||0);
      // Older snapshots can lack a broadcast. The archive already includes the pre-halt box once.
      const rows=(other?a.tw?.rows:a?.rows)?.filter(r=>r.y===y&&!r.y2);
      if(!rows?.length)return undefined;
      return K.map(k=>Math.max(0,rows.reduce((n,r)=>n+(r[k]||0),0)-(x[k]||0)));
    }
    const t=seasonTotal(p,y,'1군');
    if(!t)return undefined;
    return K.map(k=>Math.max(0,(t[k]||0)-(x[k]||0)));
  }
  const me=hid===G.user?'h':'a'; const ms=g.score[me], os=g.score[me==='h'?'a':'h'];
  const rec={gid:G.gSeq=(G.gSeq||0)+1,day,kind,home:hid,away:aid,hs:g.score.h,as:g.score.a,line:g.line,hits:g.hits,ev:g.ev,pbp:g.pbp,broadcast:g.broadcast,incidents:gameIncidents(day,hid,aid,g),...(g.injS&&g.injS.length?{injS:g.injS.map(e=>({...e}))}:{}),box:{h:side('h'),a:side('a')},res:ms>os?'승':ms<os?'패':'무',inn:g.inn,min:gameMin(g)}; if(g.S&&(g.S.h.tacN||g.S.a.tacN))rec.tac={h:g.S.h.tacN||{},a:g.S.a.tacN||{}}; /* 12-06g2 post-game '작전 반영' */ /* 경기 시간(95_game_rules: 피치 클락) */
  if(g.S[me].gpTrace)try{ rec.gpReview=gpReviewMake(rec,g.S[me]); }catch(e){ console.error(e); }
  try{ rec.pg=pgSum(rec,true); }catch(e){} /* 경기 후 전광판: 홈런 순서·결승타·승패 투수 시즌 성적을 기록 시점에 남긴다(문자 기록이 지워진 옛 경기도, 사용자 11-18) */
  return rec;
}
/* 경기 후 전광판 요약(사용자 11-18): 이미 남은 타석 기록(pbp)·박스스코어만 읽는다. 난수·경기 진행과 무관.
   hr: [반이닝, 타자, 득점, 시즌 n호|null] · gw: [반이닝, 타자, 결과, 타석 순번] 이긴 팀이 다시는 따라잡히지 않은 리드를 만든 타석(실책·병살 득점은 결승타 아님) · rec: 결정 투수 시즌 [승,패,세,홀](live: 기록 직후 1군 누계) */
function pgSum(g,live){ const L=g.pbp||[], W=g.hs>g.as?'h':g.as>g.hs?'a':null, hi=PRE_B.indexOf('hr'), cnt={}, hr=[]; let prev=0, gw=null;
  const preHr=id=>{ for(const sd of ['h','a']){ const q=((g.box&&g.box[sd]||{}).bat||[]).find(x=>x.id===id); if(q&&q.pre!=null){ const v=Array.isArray(q.pre)?q.pre[hi]:q.pre.hr; if(v!=null)return v; } } return null; };
  L.forEach((x,k)=>{
    // A runner can score the permanent go-ahead run between plate appearances.
    if(W&&x?.[1]==='SB'&&Array.isArray(x[6])){
      const [away,home]=x[6],lead=W==='h'?home-away:away-home;
      if(Number.isFinite(lead)){
        if(prev<=0&&lead>0)gw=null;
        prev=lead;
      }
    }
    if(!x||typeof x[1]!=='number')return; if(x[3]==='HR'){ cnt[x[1]]=(cnt[x[1]]||0)+1; const b=preHr(x[1]); hr.push([x[0],x[1],x[6]||1,b!=null?b+cnt[x[1]]:null]); }
    if(W&&typeof x[7]==='number'){ const ld=W==='h'?x[8]-x[7]:x[7]-x[8]; if(prev<=0&&ld>0){ const sp=x[18]&&typeof x[18]==='object'?x[18]:{}; const ok=x[3]!=='DP'&&!x[9]&&!sp.error&&(x[12]==null||x[12]>0); gw=ok?[x[0],x[1],x[3]==='OUT'?(x[13]?'SF':sp.bipType||'OUT'):x[3],k]:null; } prev=ld; } });
  const o={hr,gw}; if(live&&!/차전/.test(g.kind||'')&&g.box){ const y=dobj(g.day).y; o.rec={}; for(const sd of ['h','a'])for(const q of g.box[sd].pit||[])if(q.d){ const p=G.players[q.id], t=p&&seasonTotal(p,y,'1군'); if(t)o.rec[q.id]=[t.w||0,t.l||0,t.sv||0,t.hld||0]; } }
  return o; }
function keepGame(rec){ G.games.unshift(rec);
  if(rec.gpReview)try{ gpReviewMail(rec); }catch(e){ console.error(e); }
  G.games=G.games.slice(0,25); G.games.forEach((g,i)=>{ if(i>=8&&g.pbp)delete g.pbp; }); }
function ulog(r){ (G.sea.ulog=G.sea.ulog||[]).push({gid:r.gid,d:r.day,h:r.home,a:r.away,hs:r.hs,as:r.as,res:r.res,k:r.kind||'',...(r.dh?{dh:r.dh}:{})});if(r.gid!=null&&!/차전/.test(r.kind||''))for(const tid of [r.home,r.away]){const L=G.sea.tl?.[tid]||[],home=tid===r.home,z=L.find(z=>z[8]===r.gid)||L.find(z=>z[8]==null&&z[5]===r.day&&!!z[3]===home&&z[4]===(home?r.away:r.home)&&z[1]===(home?r.hs:r.as)&&z[2]===(home?r.as:r.hs));if(z){z[8]=r.gid;z[9]=r.dh||0;}} } /* tl 8·9: 이직 뒤에도 경기ID·더블헤더 차전을 복원할 수 있게 남긴다. */


