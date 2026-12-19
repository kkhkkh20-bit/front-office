/* ===== 외국인 선수 ===== */
/* KBO: 시즌 중 교체 외국인은 남은 기간 월 10만 달러까지. 지급은 남은 경기 비율(remainFrac)이라 연봉 기준 60만 달러(6개월)로 묶는다. shortcut: 시즌 6개월 고정 — 일정 길이가 바뀌면 남은 달 수로 */
const fNewCap=()=>Math.round((period()==='season'?Math.min(F_NEW_CAP,60*USD):F_NEW_CAP)*fEcoK());
/* Market package, in USD units: guaranteed pay includes any signing bonus;
   the existing negotiation splits that guarantee from performance incentives.
   Evidence and career drive prices; nationality never supplies a discount.
   Keep historical world generation byte-for-byte and consume no new main RNG. */
function fMarketAsk(p,o){ const k=fEcoK(),lv=p.prevLvl||p.prev?.lvl||'',rec=fRecEst(p),v=rec?rec.m:(o??ovr(p));
  const league=lv==='MLB'?8:lv==='더블A'?-14:/독립리그/.test(lv)?-25:lv==='멕시코리그'||/윈터리그/.test(lv)?-9:0;
  const career=(p.mlbG||0)>=50?5:(p.mlbG||0)>0?2:0, risk=(p.flaw==='inj'||p.inj>=.3?6:0)+(p.age>=34?4:0)+(p.flaw==='adapt'?3:0);
  const dollars=clamp(80+(v-50)*3+league+career-risk,35,100);
  return Math.min(fNewCap(),Math.round(dollars)*USD*k);
}
/* Future agency convenience lists are ordinary alternatives to finding a real
   overseas opportunity. Execute the legacy generator draws first, then use an
   independent record seed; existing people and historical worlds are untouched. */
/* Foreign hitter 'not working' OPS bar by position (cafe 11-28 리아네트: a foreign catcher kept for his defense got replacement requests).
   Catchers and shortstops earn their place with the glove: the bar drops (C -.08, SS -.05, CF/2B -.025) and a good glove (C/SS def above 55) lowers it up to .04 more.
   One helper for every judge (our manager/owner, AI replacement, drama, GM events). Pure: no RNG */
const F_OPS_POS={C:.08,SS:.05,CF:.025,'2B':.025};
function fOpsBar(p,base){ const pos=p&&p.pos, d=(p&&p.r&&p.r.def)||0; if(!WORLD_BUILD){ if(pos==='C')return base-.12-clamp(d-50,0,20)*.006; if(pos==='SS'||pos==='2B'||pos==='CF')return base-F_OPS_POS[pos]-clamp(d-55,0,15)*.005; } return base-(F_OPS_POS[pos]||0)-((pos==='C'||pos==='SS')?clamp(d-55,0,10)*.004:0); }
/* owner 11-29 (cafe 리아네트): a catcher is judged mostly on defense, so a good defensive catcher is not called a bust for a low OPS. Catcher bar: base -.12, and -.006 per defense point above 50 (up to -.12): defense 70 -> .690 base becomes .450. Same for every club (manager requests, AI release, cowatch, news). Owner 11-29 (later): SS/2B/CF too: -.005 per defense point above 55 (up to -.075). posOpsBar applies the same bar to domestic players (entry decisions, manager release requests). Old rule kept during world build so the start world is unchanged */
function posOpsBar(p,base){ return WORLD_BUILD?base:fOpsBar(p,base); }
function fImportFutureOn(){return !WORLD_BUILD&&!(G.year===(G.startY??G.year)&&period()==='pre');}
function fImportShape(p){
  if(p.isP||!['1B','DH'].includes(p.pos)||p.r.pow<62||p.r.spd<57||rngHash('f-import-athlete',p.id)/4294967296<.025)return 0;
  const before=ovr(p),drop=Math.min(10,Math.max(0,p.r.spd-53)*.8);p.r.spd-=drop;
  for(const [key,weight]of [['eye',.15],['con',.3],['def',.2]]){const need=before-ovr(p);if(need<=0)break;p.r[key]=Math.min(80,p.r[key]+need/weight);}roundR(p);return drop;
}
function fAgencyBalance(p,src){
  if(!fImportFutureOn()||p.foreign!=='용병'||src!=='agent')return 0;const before=ovr(p),rare=rngHash('f-agency-exception',p.id)/4294967296<.07,target=rare?before:Math.min(before,Math.max(35,before-1.2-Math.max(0,before-59)*.25));
  setOvr(p,target);fImportShape(p);p.pot=Math.max(ovr(p),Math.min(p.pot,ovr(p)+2.5));
  fRecResim(p,'f-agency-record');
  p.ask=fAsk(p);p.sal=p.ask;p.fpkg=1;return before-ovr(p);
}
/* Re-draw a fresh candidate's public overseas lines after a post-generation ability change (seeded, no main RNG). */
function fRecResim(p,tag){ for(const key of ['prev','prev2']){const old=p[key];if(!old)continue;const lv=old.lvl||p.prevLvl,A=lgAdjF(lv);p[key]=withRng(rngHash(tag,p.id,key),()=>{const env=N(0,lgEnv(lv)??2),h=p.isP?simPit(p,old.outs,A[1]+env*1.6):simBat(p,old.pa,A[0]+env);return {...h,lvl:lv,g:old.g,...(old.y!=null?{y:old.y}:{}),...(old.c!=null?{c:old.c}:{})};});} }
/* cafe 12-05 (10-season player): import bats at C/SS/2B/CF were as good as 1B/corner bats (scout focus on 포수/유격수 gave a 56~59 C/SS, ~6 above a
   domestic regular C/SS), so premium spots never needed developing. Real KBO imports at those spots are rare and glove-first: a C/SS who also
   hits stays in an MLB organization. Batting tools (con/pow/eye) drop so the overall drops by F_POS_BAT; defense, speed and records follow the
   same player. Every club alike (agency, scout finds, focus, pool). RNG-free except seeded record re-draws; off in world build and the first preseason. */
const F_POS_BAT={C:5,SS:3.5,'2B':3,CF:2};
function fPosBat(p){ if(!p||p.isP||p.foreign!=='용병'||!fImportFutureOn())return 0; const pen=F_POS_BAT[p.pos]; if(!pen)return 0;
  const before=ovr(p); for(const k of ['con','pow','eye'])p.r[k]=clamp(p.r[k]-pen/.7,20,80); roundR(p); const drop=before-ovr(p); if(drop<=0)return 0;
  p.pot=Math.max(ovr(p),p.pot-drop); fRecResim(p,'f-pos-record'); p.ask=fAsk(p); p.sal=p.ask; return drop; }
/* cafe 12-09 마인2라 (D-grade Asian-quota players asked high): the old ask had a 1억 floor (about 7만 달러) and its slope stopped at overall 44,
   so every D/E-grade candidate asked 1억 while domestic players of that grade earn 3,000~4,000만. The same slope (16 per overall point) now runs
   on down to the league minimum salary; 44 and up is unchanged (still capped at asiaCap). A steeper slope was tried and dropped: the ±3.5 ask
   noise then let C-grade players ask the minimum. Same for every club; off while the world is built and through the first preseason (aqCapOn). */
function aqAsk(o,k){ const b=round5((100+(o-44)*16)*k); return aqCapOn()?clamp(b,(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),asiaCap()):clamp(b,round5(100*k),asiaCap()); }
function fAsk(p,o){ o=o??ovr(p); const k=fEcoK(); if(p.foreign==='아시아')return aqAsk(o,k);
  if(!WORLD_BUILD)return Math.round(fMarketAsk(p,o));
  return clamp(round5((980+(o-46)*55)*k),round5(700*k),fNewCap()); }
/* Existing signed deals and active talks are never repriced. Loading is idempotent,
   RNG-free, and only refreshes previously unquoted unsigned market candidates. */
function fMarketPriceFix(){
  if(!G||WORLD_BUILD)return 0;
  const openingDay=dnum(G.startY??G.year,1,2);
  let n=0;
  for(const id of G.fmarket||[]){
    const p=G.players[id];
    if(!p||p.team!=null||p.foreign!=='용병'||p.fneg||p.fprice===1&&p.fpkg===1)continue;
    if(p.fprice!==1){
      // World-build opening quotes predate the price marker.
      const openingQuote=p.fsrc==='agent'&&p.fday===openingDay&&Number.isFinite(p.ask)&&p.ask>0&&p.sal===p.ask;
      if(!openingQuote){ p.ask=fAsk(p); p.sal=p.ask; }
      p.fprice=1;
    }
    p.fpkg=1; n++;
  }
  return n;
}
function wpick(ws){ let tot=0; for(const k in ws)tot+=ws[k]; let x=R()*tot; for(const k in ws){ x-=ws[k]; if(x<=0)return k; } return Object.keys(ws)[0]; }
/* 외국인 후보는 두 경로로 나온다.
   에이전트 제안: 리그 전체에 돌리는 공용 후보. 대부분 트리플A 출신(MLB 콜업 경력이 있는 선수가 많다)이고, 이름값 있는 선수는 이유(부상·나이·적응)가 있다.
   스카우트 발굴: 구단 스카우트가 직접 찾은 선수. 처음엔 찾은 구단만 알고, 시간이 지나면 소문이 나서 다른 구단도 알게 된다.
   해외 스카우트망과 파견 스카우트 수준이 높을수록 더 자주, 더 좋은 선수를 찾는다 */
const FFLAW={inj:'부상 이력',age:'나이 많음',adapt:'적응 우려'};
/* 직전 리그 수준 보정(KBO=0), 화면 리그 수준 말, 리그 환경 편차는 모두 LEAGUE_LV(src/engine/league/01b_league_lv.js) 한 표에서 읽는다(lgAdjF·LG_LV·lgEnv).
   기준(능력 60, 고치기 전 수치): 타자 OPS 트리플A .85 · 더블A .92 · MLB .72(MLE 더블A→MLB 약 0.78배), 투수 ERA 트리플A 3.6 · 더블A 2.9 · MLB 5.2 안팎. 멕시코리그·CPBL은 타고투저, NPB 2군은 투고타저 */
const AQ_SOFT=52.5, AQ_HARD=56.5, AQ_POT=58, AQ_K=.25, AQ_PAY_X=3; /* Asian-quota ceiling (cafe 11-23; cafe 11-27 tomseaver: 75+ Asian-quota players on a 15만 달러 deal are unrealistic, display 70+ must be very rare). old 57/61/62 x.35 */
/* 12-19 (cafe 1166: an AI club signed a display-85 NPB regular as its Asia-quota player). The capped market draw above never goes past
   AQ_HARD, but direct overseas-roster inquiries (NPB/CPBL people), returning KBO alumni and the overseas pool carry their own level. A new
   Asia-quota deal is capped at asiaCap, so a player clearly above the market ceiling (a home-league first-team regular) or a top prospect
   does not take it. He can still sign in a free general foreign slot (fAsYB, 용병 rules and pay). New signings only, same for every club,
   off with aqCapOn (world build and the first preseason). Pure, no RNG. Re-signing (asiaReCap) is unchanged. */
const AQ_SIGN_OVR=AQ_HARD+2, AQ_SIGN_POT=66;
function aqLevelWhy(p){ if(!p||p.foreign!=='아시아'||p.team!=null||!aqCapOn())return ''; const o=ovr(p), pot=Number.isFinite(p.pot)?p.pot:o;
  return o>AQ_SIGN_OVR?`${p.name}은(는) 원 리그 1군 주전급이라 아시아쿼터 상한 연봉으로는 한국행을 생각하지 않습니다. 일반 외국인 자리가 비어 있으면 일반 외국인 규정으로 협상할 수 있습니다.`
    :pot>AQ_SIGN_POT?`${p.name}은(는) 원 구단이 키우는 상위 유망주라 아시아쿼터 상한 연봉으로는 한국행을 생각하지 않습니다. 일반 외국인 자리가 비어 있으면 일반 외국인 규정으로 협상할 수 있습니다.`:''; }
function aqCapOn(){ return !WORLD_BUILD&&!(G.year===(G.startY??G.year)&&period()==='pre'); } /* off while the new game is built and through its first preseason, so new worlds (and their first preseason) match main */
/* owner + cafe 12-12 ("아시아 용병도 너무 약하고 매력 없는 경우가 많다"): measured on 3 seeds the rostered Asia-quota median was internal 50 (display ~51)
   vs 용병 57.5 (62) and a domestic regular ~52 (54); candidates were plain, evenly weak players. Every new Asia-quota candidate (fresh agency/scout draw
   and the resident overseas pool) now gets one role type with one clear strength and one or two clear weaknesses, and a level near a domestic regular:
   pen 불펜 투수 (stuff, short stamina) · heat 호주 강속구 (velocity/stuff, poor control; ABL/일본 독립리그) · glove 수비형 (SS/C/2B/CF glove, weak bat)
   · tbl 컨택·주루 (contact + speed, no power) · pros 2군 유망주 (21~23, NPB farm / CPBL, lower now, real growth room, signs a 2-season deal).
   The ask follows the (higher) overall through aqAsk, still inside the Asia cap. Seeded by person (withRng), no main R() calls. Off in world build and
   through the first season (aqCapOn + fWinterOn), so new worlds and their first season match main. Same for every club; AI teams sign from the same market. */
const AQ_TY={pen:{l:'불펜 투수',d:'구위가 강점, 긴 이닝은 어렵습니다'},heat:{l:'강속구',d:'빠른 공과 구위가 강점, 제구가 불안합니다'},
  glove:{l:'수비형',d:'수비가 강점, 타격이 약합니다'},tbl:{l:'컨택·주루',d:'정확한 타격과 빠른 발이 강점, 장타가 없습니다'},
  pros:{l:'유망주',d:'어리고 성장 여지가 큽니다. 지금은 덜 완성됐고, 2시즌 계약으로 들어옵니다'}};
const AQ_LV={'NPB 1군':2,'NPB 2군':0,'일본 독립리그':-1.5,'CPBL':-.5,'ABL':-.5};
const AQ_MU={pen:53,heat:52.5,glove:53,tbl:53,pros:48.5}, AQ_TOP=54.5, AQ_PROS_POT=62; /* ceiling stays AQ_HARD (cafe 11-27: display 70+ very rare; 11-23: potential <= 62), so the best Asia-quota player stays a bit below the median 용병 */
/* 12-12 changes start from the first winter: an in-game season has ended (G.history rows written at season end carry d; the world-build row does not),
   or, in a founding-draft game (G.startY), from Oct of the start year. The first season, like the new world itself, matches main. G.startY alone is
   not enough: normal new games never set it. */
const fWinterOn=()=>!WORLD_BUILD&&((G.startY!=null&&(G.year>G.startY||G.day>=dnum(G.startY,10,1)))||(G.history||[]).some(h=>h&&h.d!=null));
function aqTyOf(p){ return p&&p.foreign==='아시아'&&AQ_TY[p.aqTy]?p.aqTy:''; }
function aqTyLabel(p){ const k=aqTyOf(p); if(!k)return ''; if(k==='glove'&&!p.isP)return '수비형 '+({SS:'유격수',C:'포수','2B':'2루수',CF:'중견수'}[p.pos]||''); return AQ_TY[k].l; }
function aqShape(p,reg,lv,fixAge){
  if(!p||p.foreign!=='아시아'||!aqCapOn()||!fWinterOn()||p.aqTy)return '';
  return withRng(rngHash('aq-type',p.id,p.name,p.age),()=>{
    const young=(lv==='NPB 2군'||lv==='CPBL')&&!fixAge&&p.age<33&&!p.flaw, u=R(); /* fixAge: a scout focus asked for an age band; 33+ is an age-flaw draw */
    let ty;
    if(p.isP)ty=reg==='au'||lv==='ABL'?(u<.75?'heat':'pen'):lv==='일본 독립리그'?(u<.4?'heat':'pen'):young&&u<.15?'pros':'pen';
    else { const prem=['SS','2B','C','CF'].includes(p.pos); ty=young&&u<.12?'pros':prem?(R()<.62?'glove':'tbl'):(R()<.75?'tbl':'glove'); }
    const r=p.r, b=(k,d)=>{ if(r[k]!=null)r[k]=clamp(r[k]+d,20,80); };
    if(!p.isP&&(ty==='glove'||ty==='tbl')){ const ok=ty==='glove'?['SS','2B','C','CF']:['2B','SS','CF','LF','RF'];
      if(!ok.includes(p.pos)){ p.pos=ty==='glove'?(R()<.6?'SS':R()<.6?'C':'2B'):(R()<.5?'CF':R()<.5?'LF':'RF'); if(['C','2B','SS'].includes(p.pos))p.th='우'; delete p.dsb; dsubBase(p); } }
    if(ty==='pen'){ p.role='RP'; b('stf',9); b('sta',-12); b('ctl',-2); }
    else if(ty==='heat'){ if(R()<.6)p.role='RP'; b('stf',12); b('ctl',-9); p.velo=Math.round(((p.velo||0)+1.5+R())*100)/100; }
    else if(ty==='glove'){ b('def',12); b('pow',-8); b('con',-3); }
    else if(ty==='tbl'){ b('con',8); b('spd',8); b('pow',-10); }
    else { p.age=ri(21,23); if(p.isP){ b('stf',7); b('ctl',-6); } else { b('pow',7); b('con',-5); b('eye',-3); } }
    const gap=(a,w,d)=>{ if(r[a]-r[w]<d){ const m=(r[a]+r[w])/2; r[a]=clamp(m+d/2,20,80); r[w]=clamp(m-d/2,20,80); } }; /* the strength stays clearly above the weakness whatever the base draw */
    if(ty==='pen')gap('stf','sta',16); else if(ty==='heat')gap('stf','ctl',14); else if(ty==='glove')gap('def','pow',15); else if(ty==='tbl'){ gap('con','pow',12); gap('spd','pow',12); }
    roundR(p); if(p.isP){ delete p.delivery; p.delivery=pitchDeliveryNew(p); }
    let T=clamp(N(AQ_MU[ty]+(AQ_LV[lv]||0),3),44,66)+(p.sx||0); /* p.sx (hidden game sense) rides on top of the tools, as in newForeign */ if(T>AQ_TOP)T=AQ_TOP+(T-AQ_TOP)*.5;
    setOvr(p,Math.min(ty==='pros'?52:AQ_HARD-.05,T)); 
    p.pot=ty==='pros'?Math.min(AQ_PROS_POT,ovr(p)+ri(7,11)):Math.max(ovr(p),Math.min(p.pot,ovr(p)+1));
    p.aqTy=ty; return ty; }); }
function newForeign(kind,opts){
  opts=opts||{};
  const asia=kind==='아시아'; const src=opts.src||(opts.market?'agent':null); const flv=opts.flv||0; const mineFind=src==='scout'&&opts.finder===G.user;
  const reg=opts.reg||(asia?(mineFind?wpick({jp:.4+2*intlLv('jp'),tw:.3+2*intlLv('tw'),au:.3+2*intlLv('au')}):pick(['jp','jp','tw','au'])):(mineFind?wpick({us:.6+2*intlLv('us'),la:.4+2*intlLv('la')}):pick(['us','us','us','la'])));
  const nk=reg==='la'?pick(['la','la','ve']):reg;
  const isP=opts.isP??(R()<.65);
  let base=asia?clamp(N(48.5,4),40,60):reg==='la'?clamp(N(52,5),43,66):clamp(N(54,5),44,69); /* 중남미 리그(멕시코·윈터리그) 후보는 대개 트리플A에서 밀려난 선수라 평균이 조금 낮고 최상위가 드물다 */
  if(src==='scout'){ const fon=fImportFutureOn(); base=clamp(base+flv*(fon?1:1.3)+(R()<.07*flv?(fon?ri(2,4):ri(3,6)):0),40,72); } /* cafe 11-27: a scout's find is better, not routinely elite (old 1.3/level, jump 3~6; same draw count, off through the first preseason) */
  /* 리그 수준 보정은 lgAdjF(LEAGUE_LV 후보 값, 타자·투수 따로). 일본은 1군·2군·독립리그로 나눈다 */
  const lvl=[opts.lvl&&!asia?opts.lvl:asia?{jp:wpick({'NPB 1군':.1,'NPB 2군':.55,'일본 독립리그':.35}),tw:'CPBL',au:'ABL'}[reg]:reg==='la'?pick(['멕시코리그','도미니카 윈터리그','베네수엘라 윈터리그']):{AAA:'트리플A',AA:'더블A',IND:'독립리그',MLB:'MLB'}[wpick({AAA:6,AA:1.2,IND:.6,MLB:src==='scout'?.2:.45})]];
  lvl.push(...lgAdjF(lvl[0]));
  if(lvl[0]==='NPB 1군')base=clamp(base+5,40,66); if(lvl[0]==='일본 독립리그')base=clamp(base-1.5,40,60);
  if(lvl[0]==='더블A'||lvl[0]==='독립리그')base=clamp(base-2.5,40,72); if(lvl[0]==='MLB')base=clamp(base+2,44,72); /* KBO 시장 후보는 트리플A가 중심이고, 더블A·독립리그 출신은 드물고 한 수 아래다. MLB에서 뛰던 선수는 평균이 조금 높다 */
  if(opts.bq)base+=opts.bq; /* owner 12-12 winter top-up (fPoolTop): a better-scouted agency draw; the squeezes and caps below still apply */
  if(asia&&base>54)base=54+(base-54)*.5; /* 아시아쿼터(연봉 상한 20만 달러): 대부분 평범하고 용병보다 센 선수는 아주 드물게(커뮤니티 제안 11-11) */
  if(base>59)base=59+(base-59)*.55; /* 최상위 꼬리를 눌러 '폰세급' 에이스가 해마다 나오지 않게: 화면 80 이상은 몇 해에 한 번(커뮤니티 피드백 11-08) */
  /* 좋아 보이는 선수일수록 이유가 있다 */
  const fp=lvl[0]==='MLB'||base>=61?.7:base>=57?.28:.1; const flaw=R()<fp?pick(['inj','inj','age','adapt']):null;
  const age=flaw==='age'?ri(33,35):opts.age??ri(25,32);
  /* 포지션: KBO 외국인 타자는 거포 1루수·코너 외야수가 대부분이고, 2루·유격·포수는 드물다(2024~25 개막 명단 기준 1루·외야가 9할 안팎).
     아시아쿼터 타자는 내야·중견수 비중이 더 높다 */
  const fpos=isP?undefined:opts.pos||wpick(asia?{'1B':14,LF:14,RF:14,CF:15,'3B':12,'2B':13,SS:13,C:5}:{'1B':28,LF:21,RF:21,CF:13,'3B':10,'2B':4,SS:3,C:.5});
  const p=newPlayer({age,isP,base,pos:fpos,pot:base+(age<28?ri(0,3):0),team:opts.team??null,foreign:asia?'아시아':'용병',nat:FN[nk].nat,name:genFName(nk)});
  /* 외국인 타자는 장타로 뽑는다: 1루·코너 외야·3루는 더 거포 쪽, 중견·2루·유격·포수는 수비·컨택 쪽(거포가 드물다). 종합 능력은 거의 그대로 */
  if(!isP&&!asia){ const b=(k,d)=>p.r[k]=clamp(p.r[k]+d,20,80); if(['1B','LF','RF','3B'].includes(fpos)){ b('pow',5); b('con',-1); b('def',-3); b('spd',-2); } else { b('pow',-4); b('def',2); b('con',2); } roundR(p); }
  /* 실전 감각(숨은 값): 툴(능력치 측정)로는 안 보이고 경기 기록에만 묻어나는 부분. 스카우트는 툴을 보고, 기록은 실전을 보여 준다.
     그래서 스카우트 평가만 믿으면 '툴은 좋은데 실전에서 약한 선수'를 고르기도 하고, 기록을 잘 읽으면 스카우트가 낮게 본 진짜를 건진다 */
  { const sx=Math.round(clamp(N(0,3.2),-6,6)*10)/10; if(sx){ for(const k in p.r)p.r[k]=clamp(p.r[k]+sx,20,80); p.pot=clamp(p.pot+sx,20,80); roundR(p); } p.sx=sx; }
  /* review10 12-12: the role type is applied after the past-record sims below. simPit/simBat draw main R() a number of times that depends on the
     ability, so the main stream keeps running them on the plain capped ability (as before the role type); the typed candidate's public lines are then
     re-drawn on a person-seeded stream (fRecResim), same pa/outs/games. */
  const aqRaw=asia&&aqCapOn()&&fWinterOn()&&!p.aqTy?{r:{...p.r},pot:p.pot}:null;
  if(asia&&aqCapOn()){ const o=ovr(p); if(o>AQ_SOFT)setOvr(p,Math.min(AQ_HARD,AQ_SOFT+(o-AQ_SOFT)*AQ_K)); p.pot=Math.min(p.pot,Math.max(ovr(p)+1,AQ_POT)); } /* cafe 11-23 (owner): Asian-quota players are mostly 50~60 on the 20-80 scale, but scouting found Golden-Glove-level ones (scout lv6: 1 in 8 above 60, max 67). Above AQ_SOFT is squeezed hard and capped at AQ_HARD (display ~72), potential at AQ_POT; same for user and AI. No RNG; off through the first preseason (aqCapOn) so new worlds match */
  if(!isP&&!asia)fSpdShape(p); /* import bats: speed by position, not by the overall (22e_body; cafe 11-25, RNG-free, off while the world is built) */
  p.orig=reg; p.adapt=Math.round(clamp(N(50,13),20,80)); if(flaw==='adapt')p.adapt=ri(16,30); if(flaw==='inj')p.inj=clamp(.3+R()*.12,.3,.42); if(flaw)p.flaw=flaw;
  p.prevLvl=lvl[0];
  /* MLB 출신은 대부분 백업·콜업 선수라 출전이 적다(경기 수와 타석·이닝을 맞춘다) */
  const mlb=lvl[0]==='MLB'; const mg=mlb?(isP?ri(10,32):ri(25,80)):0;
  /* 리그 환경 편차: 구장·공인구·상대 수준이 들쭉날쭉한 리그일수록 같은 실력이라도 기록이 크게 흔들린다(트리플A·MLB 기록이 가장 믿을 만하다) */
  const env=N(0,lgEnv(lvl[0])??2), win=/윈터리그/.test(lvl[0]); /* 윈터리그는 시즌이 짧아 표본도 작다 */
  p.prev=isP?Object.assign({lvl:lvl[0]},simPit(p,mlb?Math.round(mg*rnd(2.6,4.2)):win?ri(90,200):ri(150,420),lvl[2]+env*1.6)):Object.assign({lvl:lvl[0]},simBat(p,mlb?Math.round(mg*rnd(2.4,3.6)):win?ri(150,260):ri(280,520),lvl[1]+env));
  p.prev.g=mlb?mg:isP?(win?ri(10,22):ri(18,40)):Math.round(p.prev.pa/4.1);
  /* 그 전 시즌 기록(같은 리그, 한 살 어릴 때·그해 리그 환경으로): 두 시즌 기록이면 실력이 더 또렷하다. 공개 기록이라 우리와 AI 구단이 같은 줄을 본다(fRecEst) */
  if(R()<.8){ const dy=age<=26?-1.5:age>=32?1:0, e2=N(0,lgEnv(lvl[0])??2), n2=mlb?(isP?ri(20,80):ri(40,180)):win?(isP?ri(90,200):ri(150,260)):(isP?ri(120,380):ri(220,480));
    p.prev2=isP?Object.assign({lvl:lvl[0]},simPit(p,n2,lvl[2]+dy+e2*1.6)):Object.assign({lvl:lvl[0]},simBat(p,n2,lvl[1]+dy+e2)); p.prev2.g=isP?Math.max(1,Math.round(n2/(isSPr(p)?17:3.5))):Math.round(n2/4.1); }
  /* 메이저 경력(통산 경기 수): 실력이 좋을수록 콜업 경험이 많다. KBO 구단이 MLB 경력을 반기는 데에는 이유가 있다 */
  { const o0=ovr(p); let g=0; if(mlb)g=mg+(R()<.5?ri(0,120):0);
    else if(!asia){ const ch=lvl[0]==='트리플A'?clamp(.12+(o0-52)*.045,.04,.75):lvl[0]==='더블A'?.04:clamp(.06+(o0-52)*.02,.02,.3); if(R()<ch)g=Math.round(ri(4,60)*(1+Math.max(0,o0-52)*.08)); }
    p.mlbG=g; }
  if(aqRaw){ const capR=p.r,capPot=p.pot; p.r=aqRaw.r; p.pot=aqRaw.pot; if(aqShape(p,reg,lvl[0],opts.age!=null)){ fRecResim(p,'aq-new-record'); if(p.isP&&p.prev2)p.prev2.g=Math.max(1,Math.round((p.prev2.outs||0)/(isSPr(p)?17:3.5))); } else { p.r=capR; p.pot=capPot; } }
  /* 몸값은 시장이 보는 가치(기록·경력·소문)라 실제 능력과 어긋난다. 몸값만 보고 실력을 알 수는 없다 */
  p.ask=fAsk(p,ovr(p)+N(0,3.5)+(p.mlbG>=30?1.5:p.mlbG>0?.7:0)); if(WORLD_BUILD||asia){ if(reg==='la')p.ask=round5(p.ask*.8); if(lvl[0]==='MLB')p.ask=round5(Math.min(fNewCap(),p.ask*1.2)); if(flaw)p.ask=round5(p.ask*.88); if(asia&&aqCapOn())p.ask=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),p.ask); } else if(!asia)p.fprice=1; p.sal=p.ask;
  if(src){ p.fsrc=src; p.fday=G.day; if(src==='scout'){ p.fknow=[opts.finder]; p.fpub=G.day+ri(14,45)-(base>=60?10:0); } else p.fpub=G.day; }
  fPosBat(p);fAgencyBalance(p,src);fEliteCap(p,src,flv);if(fImportFutureOn())p.fpkg=1;return p;
}
/* 우리 스카우트가 직접 찾은 후보인가 */
/* 외국인 후보 조사 단계: 무엇으로 얼마나 알고 있는가.
   추정 범위(화면 점수)는 실제 능력의 약 85%가 들어가게 맞췄다(시드 8개·후보 약 5천 건 측정: 단계마다 84~86%).
   평균 폭은 조사 전 약 21점, 기초 조사 15점, 정밀 조사 12점, 확인 완료 8점 */
const FSTEP=[{l:'조사 전',cls:'bad',d:'에이전트가 보낸 영상과 기록만 봤습니다. 추정이 크게 빗나갈 수 있으니 지난 리그 기록을 더 믿으세요.'},
  {l:'기초 조사',cls:'warn',d:'현지에서 경기를 몇 번 본 수준입니다. 대략적인 수준만 압니다.'},
  {l:'현지 조사',cls:'acc',d:'현지에서 여러 번 봤습니다. 지난 리그 기록과 합쳐 판단하세요.'},
  {l:'확인 완료',cls:'good',d:'거의 정확합니다. 실전 감각 같은 숨은 변수만 남았습니다.'}];
/* 기록 해석표: 리그·투타별로 지난 리그 기록(타자 OPS, 투수 WHIP·K-BB/9·HR/9)과 MLB 통산 경기 수로 실제 능력을 추정하는 식.
   [절편, 계수…, 남는 오차]. 후보 2만 7천 명을 만들어 최소제곱으로 맞췄다(node tools/fit-frec.js. 후보 생성을 바꾸면 다시 맞춘다). 트리플A·MLB 기록이 가장 덜 흔들린다 */
const FREC={'ABL':[[27.031, 25.306, 0, 3.36],[49.783, -5.356, 0.985, -0.063, 0, 3.29]],'CPBL':[[25.32, 28.196, 0, 3.31],[50.113, -3.766, 1.062, -0.321, 0, 3.36]],'MLB':[[38.639, 27.467, -0.322, 4.16],[58.179, -0.861, 0.981, -0.554, 0.028, 3.78]],'NPB 1군':[[33.265, 29.684, 0, 3.15],[55.522, -3.131, 1.244, -0.386, 0, 2.95]],'NPB 2군':[[27.354, 31.048, 0, 3.27],[47.961, -3.449, 1.217, -0.749, 0, 3.1]],'더블A':[[24.897, 29.487, -0.094, 3.64],[50.494, -7.252, 1.323, -0.395, 0.025, 3.28]],'도미니카 윈터리그':[[33.016, 21.761, 0.754, 4.13],[50.067, -2.641, 0.993, -0.868, 0.748, 3.93]],'독립리그':[[30.831, 22.172, 0.76, 3.59],[46.813, -5.254, 1.355, -0.515, 0.785, 3.58]],'멕시코리그':[[28.923, 24.212, 0.584, 4.01],[53.853, -3.904, 0.945, -0.102, 0.722, 3.76]],'베네수엘라 윈터리그':[[33.132, 21.823, 0.95, 4.21],[52.218, -4.521, 0.953, -0.242, 0.843, 4.09]],'일본 독립리그':[[25.343, 27.255, 0, 3.45],[44.652, -3.011, 1.199, -1.162, 0, 3.37]],'트리플A':[[29.3, 29.461, 0.628, 3.29],[55.057, -5.182, 1.199, -0.566, 0.561, 3.06]]};
function fRecEst(p){ if(!p.prev&&p.now&&p.now.y===G.year)return fRecEst({...p,prevLvl:p.now.lvl||p.prevLvl,prev:p.now,prev2:null,now:null}); /* 첫 해외 시즌은 현재 공개 기록만 해석한다. 지난 시즌을 만들거나 같은 표본을 두 번 섞지 않는다. */ const c=(FREC[p.prevLvl]||[])[p.isP?1:0]; if(!c||!p.prev)return null; const g=Math.log1p(p.mlbG||0);
  const one=h=>{ if(!h)return null; let x; if(p.isP){ if(!h.outs)return null; x=[1,(h.h+h.bb)*3/h.outs,(h.so-h.bb)*27/h.outs,h.hr*27/h.outs,g]; } else { if(!h.pa)return null; x=[1,bRate(h).ops,g]; } return {m:x.reduce((s,v,i)=>s+v*c[i],0),n:p.isP?h.outs:h.pa}; };
  const a=one(p.prev); if(!a)return null; const sd=c[c.length-1];
  /* 그 전 시즌(한 해 묵어 0.7배)·올해 기록(같은 리그에서 쌓는 중)이 있으면 표본만큼 섞고, 범위는 조금(최대 10%) 좁힌다. 해석식은 지난 시즌 한 줄로 맞춘 것이라 남는 오차는 그대로 둔다 */
  const L=[[a,1]], b=one(p.prev2), nw=p.now&&p.now.y===G.year&&(p.now.lvl||p.prevLvl)===p.prevLvl?one(p.now):null; if(b)L.push([b,.7]); if(nw)L.push([nw,1]); if(L.length===1)return {m:a.m,sd};
  const W=L.map(([e,w])=>Math.max(1,e.n)*w), tw=W.reduce((s,v)=>s+v,0); return {m:L.reduce((s,[e],i)=>s+e.m*W[i],0)/tw,sd:sd*clamp(Math.sqrt(Math.max(1,a.n)/tw),.9,1),k:L.length}; }
/* KBO 경력 후보의 KBO 1군 기록 한 줄(공개 기록) */
function fKboTxt(p){ if(!p||!p.fkbo)return ''; const H=(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군'&&!h.y2); if(!H.length)return 'KBO 경력'; const t={}; for(const h of H)for(const k of ARCH_K)t[k]=(t[k]||0)+(h[k]||0); const ys=new Set(H.map(h=>h.y)).size;
  return `KBO ${ys}시즌 · ${p.isP?`ERA ${(t.outs?t.er*27/t.outs:0).toFixed(2)}`:`OPS ${fmt3(bRate(t).ops)}`}`; }
const fRelL=lg=>{ const e=lgEnv(lg)??2; return e<=1?'믿을 만함':e<=1.5?'보통':'흔들림 큼'; };
/* 조사 단계(스카우트가 얼마나 봤나)와 종합 추정(스카우트 평가 + 기록 해석). 종합 추정은 두 정보를 믿을 만한 만큼 섞는다.
   예상 능력순은 종합 추정 그대로 줄 세운다(화면에 보이는 숫자와 순서가 같게). 얼마나 믿을지는 조사 단계와 범위로 본다 */
/* 화면에 보여 줄 종합 능력: 계약 전 외국인 후보는 목록·상세·협상 창 모두 같은 '예상'(스카우트+기록 종합)과 범위를 쓴다 */
function curView(p,rp){ rp=rp||scoutReport(p); if(p&&p.foreign&&p.team==null){ const f=fScout(p,rp); if(f.raw!=null&&!edrRevealOn())return {v:f.raw,est:true,lo:f.lo,hi:f.hi,sd:f.ms}; } return {v:rp?rp.cur:null,est:false,ex:!!(rp&&rp.exact),sd:rp&&!rp.exact?rp.sd:0}; }
/* 종합 평가 신뢰도: 스카우트 평가와 기록을 합친 최종 범위의 폭으로(관찰 진행률과 별개) */
function fRel(f){ const b=f&&f.band; return b==null?'판단 불가':b<=5?'매우 높음':b<=7?'높음':b<=10?'보통':'낮음'; }
/* Adaptation as the user's scouts know it (display only, no RNG, no state). Known = the public flaw tag, our own find note, or a scout report tight enough (sd<=7.5) that the report text already states adaptation.
   Same thresholds as that report text: >=62 fast, <45 worry. AI clubs never read p.adapt when signing, so showing only scout-known info keeps both sides equal (cafe report 12-11) */
function fAdaptView(p,rp){ if(!p||!p.foreign||p.adapt==null)return {known:false}; if(p.flaw!=='adapt'&&!fMineFind(p)){ rp=rp||scoutReport(p); if(!(rp&&rp.sd!=null&&rp.sd<=7.5))return {known:false}; }
  const a=p.adapt; return {known:true,worry:a<45,l:a>=62?'적응 빠를 성격':a<45?'적응 우려':'적응 보통'}; }
function fUnknown(p,f){ const L=[]; if(f.n<3)L.push('실전 감각(현지 경기 감각)'); if(!fAdaptView(p).known)L.push('한국 생활·리그 적응'); if(!p.prev)L.push('지난 리그 기록'); return L; }
/* 외국인 후보 정보 수준(구단별): 우리와 AI 구단이 같은 식(fCandSd·fCandCur·fCandMix)으로 후보를 본다. 다른 것은 정보 수준뿐이다.
   Both use their own network level, regional scout, watch progress and direct finds. The GM may also get a partner referral.
   예전 AI는 실제 능력(ovr)에 작은 오차를 얹어 봐서 우리 화면(조사 전 흐림·실전 감각 착시)보다 훨씬 정확했다(해외 리그 검수: AI도 우리보다 많이 알면 안 된다) */
/* 같은 나라의 담당자는 평가·보고·관찰 속도 모두 같은 최상위 직원으로 고른다. 동률도 명단 순서에 의존하지 않는다. */
function intlScoutFor(r,tid=G.user){ return scClubScouts(tid).filter(s=>s.role==='intl'&&s.region===r).sort((a,b)=>effSkill(b)-effSkill(a)||(b.skill||0)-(a.skill||0)||(()=>{ const x=String(a.id??a.name??''), y=String(b.id??b.name??''); return x<y?-1:x>y?1:0; })())[0]; }
function fInfo(tid,p){ const r=origOf(p); if(tid==null||tid===G.user){ const fresh=intlScoutFor(r), isc0=scAdapting(fresh)?null:fresh;
    return {r,lv:intlLv(r),k:fwatchK(p.id),mine:fMineFind(p),sis:!!p.fsis,isc0,isc:isc0,weak:scAdapting(fresh),tag:'',kbo:!!p.fkbo}; }
  const fresh=scRulesOn()?intlScoutFor(r,tid):null, isc0=scAdapting(fresh)?null:fresh;
  return {r,lv:scRulesOn()?intlLv(r,tid):Math.min(2,Math.floor(fScoutLv(tid)||0)),k:fwatchKT(tid,p.id), /* AI 관찰 명단 파악도(사용자 11-17: 3-3, 우리와 같은 식) */mine:!!(p.fsrc==='scout'&&(p.fknow||[])[0]===tid),sis:false,isc0,isc:isc0,weak:scAdapting(fresh),tag:'t'+tid,kbo:!!p.fkbo}; }
/* KBO 경력 후보(해외 활성화 1-1): 모든 구단이 KBO에서 직접 본 선수라 툴 오차·실전 감각 착시·조사 전 흐림이 작다. 우리와 AI가 같은 배율 */
const F_KBO_K={sd:.65,bias:.4,fog:.4};
/* 툴 평가 오차와 실전 감각(sx)을 못 보는 정도 */
function fCandSd(p,I){ return (I.kbo?F_KBO_K.sd:1)*INET[I.lv].sd*(1-I.k/100*.7)*(I.mine?.7:1)*(I.sis?.8:1)*(I.weak?SC_ADAPT_SD:1)*(I.isc0?1-(effSkill(I.isc0)-1)*.06*(I.r?scFamF(I.isc0,I.r):1):1); } /* 현지 이해도(35h)가 낮으면 스카우트 몫이 줄어든다 */
function fCandBias(p,I){ return -(I.kbo?F_KBO_K.bias:1)*(p.sx||0)*(I.lv>=3?.6:1)*(1-I.k/100*.6)*(I.mine?.6:1); }
/* 스카우트가 본 현재 능력: 구단마다 자기 스카우트 오차(같은 크기, 다른 난수). 우리 구단(own)은 선수마다 고정된 인상(potZc, 12-06c)이다. 스카우트 리포트·화면·공용 추정이 모두 이 함수 하나를 쓴다(리포트와 100% 잔여 범위는 own을 직접 넘긴다) */
function fCandCur(p,I,sd,own=I.tag===''&&scRulesOn()){
  sd=sd??fCandSd(p,I);
  const impression=own?potZc(p):hn('c'+'intl'+I.r+I.lv+I.tag+G.year+halfK(),p.id);
  return clamp(r5(ovr(p)+fCandBias(p,I)+impression*sd*.55),20,80);
}
/* 스카우트 평가(sc, 오차 sd)와 지난 리그 기록 해석(fRecEst)을 섞고 조사 전 흐림을 얹는다 */
function fCandMix(p,I,sd,sc){ const {lv,k,mine,isc}=I;
  const bf=(lv>=3?.6:1)*(1-k/100*.6)*(mine?.6:1); const ss=Math.sqrt((sd*.55)**2+(3.2*bf)**2+2.2), rc=fRecEst(p);
  let m=null, ms=null; if(sc!=null&&rc){ const ws=1/ss**2, wr=1/rc.sd**2; m=(sc*ws+rc.m*wr)/(ws+wr); ms=1/Math.sqrt(ws+wr); } else if(sc!=null){ m=sc; ms=ss; } else if(rc){ m=rc.m; ms=rc.sd; }
  /* 조사 전 흐림(사용자 피드백 11-09f: 처음부터 예상이 거의 정확해 하위 후보를 안 봄): 선수마다 고정된 착시를 얹고 범위도 넓힌다. 관찰 파악도·스카우트망·파견 스카우트 능력·직접 발굴로 줄어든다. 드물게 '예상 60인데 실제 70'(또는 그 반대)이 나온다. 착시는 영상·소문이라 구단이 같이 속는다 */
  const m0=m, fog=(I.kbo?F_KBO_K.fog:1)*3.5*(1-k/100*.8)*(lv>=3?.5:lv>=2?.75:1)*(isc?1-(isc.skill||0)*.08:1)*(mine?.6:1); if(m!=null&&fog>.3){ m+=clamp(hn('fblur',p.id),-2.5,2.5)*fog; ms=Math.sqrt(ms**2+fog**2); }
  return {m,ms,m0,rc}; }
/* 구단 tid가 보는 후보 종합 추정(우리 화면의 '예상'과 같은 값: tid가 우리면 fScout(p).raw와 같다) */
function fCandEst(tid,p){
  const saved=scRulesOn()&&p.team==null?p.scRanges?.[tid??G.user]:null;
  if(saved?.ai)return saved.ai;
  const I=fInfo(tid,p);
  if(saved?.wide){
    const {raw:m,ms,m0}=saved.wide;
    return {m,ms,m0,rc:fRecEst(p),sd:saved.report.sd,lv:I.lv};
  }
  const sd=fCandSd(p,I);
  return Object.assign(fCandMix(p,I,sd,fCandCur(p,I,sd)),{sd,lv:I.lv});
}
// Clamp only the displayed endpoints. The estimate and its uncertainty
// also feed scouting confidence and must stay on their original scales.
function scoutBounds(mid,band){
  if(mid==null)return {lo:null,hi:null};
  return {lo:Math.max(20,mid-band),hi:Math.min(dv20()?80:100,mid+band)};
}
function fScout(p,rp){ rp=rp||scoutReport(p); const sd=rp.sd||0; const n=sd>=8?0:sd>=5.5?1:sd>=3.5?2:3; const S=FSTEP[n];
  const I=fInfo(G.user,p), {r,lv,k,mine}=I, isc=I.isc, sc=rp.cur; let {m,ms,m0,rc}=fCandMix(p,I,sd,sc);
  const mid=m==null?null:dv(m), band=m==null?null:dvSd(m,ms*1.3);
  const h=p.prev, plv=ovlCandLvl(p), rec=h?(p.isP?`${plv} ${ipStr(h.outs||0)}이닝`:`${plv} ${h.pa||0}타석`)+(p.prev2?' 외 1시즌':'')+(p.now&&p.now.y===G.year?' · 올해 기록 포함':''):'';
  const why=[]; if(rec)why.push(`기록: ${rec}(리그 기록 ${fRelL(p.prevLvl)})`); if(p.mlbG)why.push(`MLB 통산 ${p.mlbG}경기`); if(p.ovp>=2)why.push(`예전에도 한국행을 알아본 선수(${p.ovp}번째 · 지난 기록이 이어짐)`); /* 해외 후보군에서 다시 나온 후보(해외 활성화 3-3) */
  why.push(`스카우트: ${IREG[r].l} ${INET[lv].l}${isc?` · ${isc.name} 파견`:''}${fwatchOn(p.id)?` · 관찰 파악도 ${k}%`:''}${mine?' · 직접 발굴':''}`);
  let tip=''; if(n<3){ if(!fwatchOn(p.id))tip='관찰 명단에 올리면 매주 보고가 쌓여 범위가 좁아집니다.'; else if(k<100)tip=`관찰 중입니다. 파악도가 오를수록 범위가 좁아집니다.`; if(lv<3)tip+=(tip?' ':'')+`${IREG[r].l} 스카우트망을 넓히거나 스카우트를 파견해도 정확해집니다.`; }
  const saved=scRulesOn()&&p.team==null?p.scRanges?.[G.user]?.wide:null;
  if(saved){
    const mid=dv(saved.raw), band=dvSd(saved.raw,saved.ms*1.3);
    return {...saved,mid,band,...scoutBounds(mid,band),
      sc:rp.cur==null?null:dvG(rp.cur),why:[...saved.why,'기존 리포트 · 새 관찰을 기다립니다.']};
  }
  return {n,l:S.l,cls:S.cls,d:S.d,mid,...scoutBounds(mid,band),band,why,tip,
    sc:sc==null?null:dvG(sc),rec:rc?dv(rc.m):null,raw:m,m0,ms,score:m==null?-99:m}; }
/* 관찰을 다 마쳐도(파악도 100%) 남는 종합 범위 폭(±): 지금 스카우트망·파견 스카우트 그대로 파악도만 100%로 놓고 같은 식으로 계산한다(표시용, 계산식은 그대로).
   툴로는 안 보이는 실전 감각(KBO 적응)과 기록 해석 오차가 남아서다(리아네트 11-16: 100% 찍어도 범위가 보임) */
function scHoldForeign(tid,r){
  if(!scRulesOn()||!IREG[r])return;
  scHoldWorld(tid,r);
  const away=(G.scAway=G.scAway||{});
  (away[tid]=away[tid]||{})[r]=G.day;
  for(const id of G.fmarket||[]){
    const p=G.players[id];
    if(!p||p.team!=null||origOf(p)!==r||p.scRanges?.[tid])continue;
    const report=tid===ME()?scoutReportBase(p):null;
    const snap=report?{wide:fScout(p,report),report}:{ai:fCandEst(tid,p)};
    (p.scRanges=p.scRanges||{})[tid]=snap;
  }
}
function scNewForeignInfo(tid,r){
  if(!scRulesOn()||G.scAway?.[tid]?.[r]==null)return true;
  const s=intlScoutFor(r,tid);
  return !!s&&!scAdapting(s);
}
function fResid(p){ const I=Object.assign({},fInfo(G.user,p),{k:100}), sd=fCandSd(p,I), sc=fCandCur(p,I,sd,true), x=fCandMix(p,I,sd,sc); return x.m==null?null:dvSd(x.m,x.ms*1.3); } /* 12-07: our current-ability impression is the fixed potZc one since 12-06c (17_scouting scoutReport), so the 100% residual uses it too, or it drifted 1 off the shown range. Display only, RNG-free */
/* 화면에 보일 평가 숫자(선수 정보·소식함 공통, 리아네트 11-16: 소식함은 스카우트 평가만 범위 없이 보여 선수 정보와 숫자가 달랐다).
   우리 선수는 확인된 능력. 그 밖은 스카우트 추정: 외국인 후보 종합은 fScout(스카우트 평가+기록 종합) 중앙값과 범위, 툴과 그 밖의 종합은 스카우트 오차(sd×0.9) 범위 */
// Exact means exact on the day of this report. A departure snapshot keeps
// its recorded grades even if the player has developed since then.
function scoutSaved(rp){ return !!rp?.historical&&!rp.reveal; }
function scoutToolValue(p,rp,t){
  if(t?.cur==null)return null;
  return rp.exact&&!scoutSaved(rp)&&!rp.historicalTools?(p?.r?.[t.k]??t.cur):t.cur;
}
// A public assignment takes priority. Without an assignment, classify
// projected starters using only the stamina in this report.
function scoutPitchSlot(p,rp){
  if(!p?.isP)return null;
  if(p.role||!rp)return isSPr(p)?'SP':'RP';
  const sta=scoutToolValue(p,rp,rp.tools?.find(t=>t.k==='sta'));
  if(!Number.isFinite(sta))return null;
  return isSP({isP:true,r:{sta}})?'SP':'RP';
}
function scoutShow(p,rp){ rp=rp||scoutReport(p); const fc=p.foreign&&p.team==null?fScout(p,rp):null, rsd=rp.exact?0:(rp.sd||0)*.9;
  const rg=v=>{ if(v==null)return null; const mid=dvG(v,rp.exact), b=rsd>=1.5?dvSd(v,rsd):0; return b>=2?{v,mid,...scoutBounds(mid,b)}:{v,mid}; };
  const cur=fc&&fc.mid!=null?{v:fc.raw,mid:fc.mid,lo:fc.lo,hi:fc.hi}:rg(rp.cur);
  const tools=(rp.tools||[]).map(t=>Object.assign({k:t.k,fut:t.fut},rg(scoutToolValue(p,rp,t))));
  return {cur,tools,fc,exact:!!rp.exact,rg}; }
/* owner 12-12 (cafe 마스터쉐프): the overall a list, dialog or mail may print for any player. Our own players show the true value (dvo);
   everyone else shows what our scouting sees (scoutShow cur.mid, the same number as the inbox mail's '현재 종합(추정)'), '?' when unseen.
   ovrSeen is the matching raw-scale sort key (null when unseen). Display only, RNG-free. Allowed true-value sites: tools/data/ovr-true-ok.json */
function ovrMine(p){ return !!(p&&G&&p.team===G.user&&!p.prospect); }
function ovrSeen(p){ if(!p)return null; if(ovrMine(p))return ovr(p); try{ const c=scoutShow(p).cur; return c==null?null:c.v; }catch(e){ return null; } }
/* label + number as the inbox mail prints it: '현재 종합 61' (ours or exact report) / '현재 종합(추정) 43' / '종합 추정 70' (foreign candidate) */
function ovrSeenTxt(p){ if(!p)return '-'; if(ovrMine(p))return `현재 종합 ${dvo(p)}`; try{ const S=scoutShow(p), c=S.cur; return `${S.fc?'종합 추정':S.exact?'현재 종합':'현재 종합(추정)'} ${c==null?'?':c.mid}`; }catch(e){ return '현재 종합(추정) ?'; } }
function dvSeen(p){ if(!p)return '-'; if(ovrMine(p))return dvo(p); try{ const c=scoutShow(p).cur; return c==null?'?':c.mid; }catch(e){ return '?'; } }
const fResidTxt=b=>`관찰을 100% 마쳐도 실전 감각(KBO 적응)은 툴로 보이지 않아 종합 ±${b} 안팎의 범위가 남습니다. 영입해 경기를 치러야 확정됩니다.`;
/* 범위 글자: '73~83' 또는 숫자 하나 */
const showRg=x=>x==null?'?':x.lo!=null?`${x.lo}~${x.hi}`:x.mid;
/* 외국인 후보 목록 정렬: {p,rp,fs} 목록에 쓴다. 예상 능력순(rk)은 종합 추정만 본다 */
function fSortBy(k){ const st=p=>{ const h=p.prev; if(!h)return -9; return p.isP?(h.outs?1.6-(h.er*27/h.outs)/5:-9):bRate(h).ops; };
  return ({stat:(a,b)=>st(b.p)-st(a.p),ask:(a,b)=>a.p.ask-b.p.ask,age:(a,b)=>a.p.age-b.p.age})[k]||((a,b)=>b.fs.score-a.fs.score); }
/* 우리만 아는 발굴 후보가 곧 다른 구단에 알려질 때·알려졌을 때 알린다(기다리는 동안 기회가 어떻게 바뀌는지) */
function fPubDaily(){ if(G.unemp)return; for(const id of (G.fmarket||[])){ const p=G.players[id]; if(!p||p.team!=null||!fMineFind(p)||p.fpub==null||!fNewsOk(p))continue; const d=p.fpub-G.day;
    if(d===3){ const xm=mail('스카우트팀',`독점 발굴 후보 공개 임박: ${p.name}`,`우리 스카우트가 찾은 ${p.name}(${posLabel(p)}, ${p.age}세)을 다른 구단도 3일쯤 뒤(${dmd(p.fpub)})에 알게 됩니다. 그 전에 계약하면 경쟁 없이 협상할 수 있습니다.`,{kind:'외국인',acts:[{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); if(xm)xm.read=true; }
    if(d===0){ const xm=mail('스카우트팀',`${p.name} 정보가 경쟁 구단에 퍼졌습니다`,`이제 다른 구단도 ${p.name}을(를) 압니다. 관심 구단이 생기면 몸값이 오를 수 있습니다.`,{kind:'외국인',acts:[{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); if(xm)xm.read=true; } } }
/* 예상 종합 65 이하 후보는 소식함에 알리지 않는다: 좋은 선수가 나와야 소식(사용자 11-08) */
const fNewsOk=p=>{ try{ const s=fScout(p); return (s.raw!=null?dvL(s.raw):(s.mid??0))>65; }catch(e){ return false; } }; /* 65 on the pre-11-28 display curve (rule unchanged) */
function fMineFind(p){ return !!(p&&p.fsrc==='scout'&&(p.fknow||[]).includes(G.user)&&p.fknow[0]===G.user); }
/* 우리가 찾은 후보의 관찰 메모(외국인 시장 카드): 언제 찾았는지, 강점·약점, 한국 적응, 몸 상태, 다른 구단이 알게 되는 때 */
function fFindNote(p,rp){ if(!fMineFind(p))return ''; const T=(rp&&rp.tools||[]).slice().sort((a,b)=>b.cur-a.cur); const nm=k=>TOOLK[k]||k;
  const good=T.slice(0,2).filter(t=>t.cur>=55).map(t=>nm(t.k)), bad=T.slice(-1).filter(t=>t.cur<=45).map(t=>nm(t.k));
  const ad=fAdaptView(p,rp).l||'적응 보통'; const body=p.inj>=.3?'부상 이력 있음(유리몸 우려)':p.inj>.24?'부상 체질':'몸 상태 양호'; /* 카드의 '부상 체질' 표시와 같은 기준 */
  const sec=G.day<(p.fpub||0)?`다른 구단은 ${dmd(p.fpub)}쯤 알게 됩니다`:'소문이 퍼져 다른 구단도 압니다';
  return `${p.fday!=null?dmd(p.fday)+' 발굴':'우리 발굴'} · 강점 ${good.join('·')||'두드러진 툴 없음'}${bad.length?` · 약점 ${bad.join('·')}`:''} · ${ad} · ${body} · ${sec}`; }
/* 이 구단이 이 후보를 아는가 */
function fKnows(tid,p){ return !p||p.fsrc!=='scout'||G.day>=(p.fpub||0)||(p.fknow||[]).includes(tid); }
function fScoutLv(tid){ if(tid===G.user)return null; const sd=team(tid).scoutSd||6; return clamp((9-sd)/1.6,0,3); }
/* 해외 스카우트 포지션 지정(커뮤니티 11-13 마스터쉐프): 지역마다 찾을 포지션을 정하면 그 지역 우리 발굴의 약 75%가 그 포지션이다 */
const FFOC=[['all','전체'],['P','투수'],['SP','선발'],['RP','불펜'],['C','포수'],['IF','내야수'],['OF','외야수'],['1B','1루수'],['2B','2루수'],['3B','3루수'],['SS','유격수'],['LF','좌익수'],['CF','중견수'],['RF','우익수']];
function fFocusMatch(p,f){ if(!p||!f||f==='all')return true; if(f==='P')return !!p.isP; if(f==='SP')return !!p.isP&&isSPr(p); if(f==='RP')return !!p.isP&&!isSPr(p); if(p.isP)return false; if(f==='IF')return ['1B','2B','3B','SS'].includes(p.pos); if(f==='OF')return ['LF','CF','RF'].includes(p.pos); return p.pos===f; }
function fFocusOpts(f){ if(!f||f==='all'||R()>=.75)return {}; if(f==='P'||f==='SP'||f==='RP')return {isP:true,_f:f}; return {isP:false,pos:f==='IF'?pick(['1B','2B','3B','SS']):f==='OF'?pick(['LF','CF','RF']):f}; }
function setIntlFocus(r,f){ if(!IREG[r]||!FFOC.some(x=>x[0]===f))return; (G.intlFocus=G.intlFocus||{})[r]=f; if(f==='all')delete G.intlFocus[r]; }
/* Shared with the scouting panel; this is a probability, not a guaranteed arrival. */
const scFindChance=(lv,s)=>lv>=1?.13*lv+(s?s.skill*.04:0):.03;
// Both sides use the same focus, regional skill, player generator and
// exclusive period. A focus steers the search, never the player's grade.
function fRegionLead(tid,r,lv,isc,focus){
  const fo=fFocusOpts(focus);
  const q=newForeign(IREG[r].asia?'아시아':'용병',{
    src:'scout',finder:tid,flv:lv+(isc?isc.skill/3:0),reg:r,
    ...(fo.isP!=null?{isP:fo.isP}:{}),...(fo.pos?{pos:fo.pos}:{})
  });
  if(fo._f==='SP'){ q.r.sta=Math.max(q.r.sta,60); q.role='SP'; }
  else if(fo._f==='RP'){ q.r.sta=Math.min(q.r.sta,44); q.role='RP'; }
  G.fmarket.push(q.id);
  return q;
}
function aiImportWeak(plan){
  return plan.incumbents.filter(p=>p.fBad||ovr(p)<=(plan.race?58:55))
    .sort((a,b)=>Number(!!b.fBad)-Number(!!a.fBad)||ovr(a)-ovr(b)||a.id-b.id)[0];
}
function aiImportAssignment(tid){
  const preview=!foreignOpen();
  if(preview&&(period()!=='off'||G.day<KD(10,1)))return null;
  if(!fReplLeft(tid))return null;
  // Fall assignments can anticipate an expiring contract, even when the
  // player is still registered. Only count commitments for the target year.
  const y=preview?G.year+1:sponSeason();
  const players=fStayOf(tid).filter(p=>p.foreign==='용병'&&(!preview||foreignCommitSalary(p,y)>0));
  let out;
  if(players.length>=fMaxYB(tid,y)){
    const plan=aiImportPlan(tid,true), old=plan&&aiImportWeak(plan);
    if(!old)return null;
    if(old.isP)return 'SP';
    out=old.id;
  }else if(players.filter(p=>p.isP).length<2)return 'SP';
  const {bar}=aiRecruitBoard(tid,out);
  return FIELD.reduce((a,b)=>bar[b]<bar[a]?b:a);
}
// Use the existing participation roll once. The best staffed regular
// import region can cover the gap above the general department's chance.
// One outstanding regional lead per club protects the shared pool. Keep
// the main-stream weekly limit independent, as with winter agency top-ups.
function aiRegionFind(t,roll){
  if(!aiRecruitOn(t.id)||!(t.cash>0)||planOf(t)==='tight')return;
  let best=null;
  for(const r of ['us','la']){
    const lv=intlLv(r,t.id), staff=intlScoutFor(r,t.id);
    if(!lv||!scNewForeignInfo(t.id,r))continue;
    const isc=scAdapting(staff)?null:staff, chance=scFindChance(lv,isc);
    if(roll<chance&&(!best||chance>best.chance))best={r,lv,isc,chance};
  }
  if(!best||G.fmarket.some(id=>{
    const p=G.players[id];
    return p?.fRegional&&p.team==null&&p.fknow?.[0]===t.id;
  }))return;
  const focus=aiImportAssignment(t.id);
  if(!focus)return;
  const {r,lv,isc}=best;
  return withRng(rngHash('importRegion',G.day,t.id,r),()=>{
    const p=fRegionLead(t.id,r,lv,isc,focus);
    p.fRegional=1;
    if(aiImportGrade(t.id,p)>=50)aiImportTrack(t.id,p);
    return p;
  });
}
// Regional finds should neither displace a GM's sister-club tip nor
// suppress the usual roster refresh. Winter agency previews and top-ups
// have a separate exemption for the weekly 70-candidate threshold.
function fScoutPoolCount(weekly=false){
  return (G.fmarket||[]).filter(id=>{
    const p=G.players?.[id];
    return !p||!p.fRegional&&!(weekly&&(p.fpt||p.fge));
  }).length;
}
function scoutFindWeek(silent){
  const o=dobj(G.day);
  if(!(foreignOpen()||o.m===10||o.m===11))return;
  G.fmarket=G.fmarket||[];
  if(fScoutPoolCount(true)>=70)return;
  const found=[], assignments=[];
  if(!G.unemp){
    for(const r of Object.keys(IREG)){
      const lv=intlLv(r), isc=intlScoutFor(r);
      if(R()<scFindChance(lv,isc))found.push(fRegionLead(G.user,r,lv,isc,G.intlFocus?.[r]));
    }
    try{ sisLeadWeek(found); }catch(e){}
  }
  for(const t of G.teams){
    if(t.id===G.user)continue;
    const lv=fScoutLv(t.id), roll=R();
    if(roll<.12+lv*.05){
      const q=newForeign(R()<.25?'아시아':'용병',{src:'scout',finder:t.id,flv:lv});
      G.fmarket.push(q.id);
    }else if(!silent&&aiRecruitOn(t.id))assignments.push({t,roll});
  }
  // Finish every legacy draw before allocating new player IDs.
  for(const {t,roll} of assignments)aiRegionFind(t,roll);
  return found;
}
function refreshFMarket(n,drop){
  /* 에이전트 공용 후보를 최소 인원으로 유지하고, 오래 팔리지 않은 후보는 시장을 떠난다(관찰 중이면 남김) */
  G.fmarket=(G.fmarket||[]).filter(id=>G.players[id]&&G.players[id].team==null); const W=new Set((G.fwatch||[]).concat(...Object.values(G.fwatchT||{})).map(w=>String(w&&w.id)));for(const w of G.ovw||[])if(!(G.fwNo||[]).some(id=>String(id)===String(w.id)))W.add(String(w.id)); /* 이직 전 구단에 남겨 둔 관찰 명단도 보호(검수 11-09b) */ for(const id of G.fmarket){ const q=G.players[id]; if(q&&((q.fneg&&q.fneg.dl)||q.fExitD===G.day))W.add(String(id)); } /* 우리 답을 기다리는(협상 기한이 남았거나, 지났지만 아직 결과를 처리하지 않은) 후보도 정리·교체에서 뺀다(검수 11-09zl: 월초 정리가 마감 처리보다 먼저 돌아 삭제) */
  for(const id of [...G.fmarket]){ const q=G.players[id]; if(q.fday==null)q.fday=G.day; if(!W.has(String(id))&&G.day-q.fday>80){ G.fmarket=G.fmarket.filter(x=>x!==id); try{ ovpBack(q); }catch(e){} dropP(id); } } /* 팔리지 않은 후보는 해외 후보군으로 돌아간다(해외 활성화 3-3) */
  const ag=()=>G.fmarket.map(id=>G.players[id]).filter(q=>q&&q.fsrc!=='scout'&&!q.fpt&&!q.fge); /* fgn-guide 12-12: early agent offers (fge, seeded) are not counted either until Dec 1 (73b_fgn_guide) */ /* review6 12-12 (main RNG): top-up candidates (fpt) are outside the agency counts and drops, so fCandNew() main draws are as before carry-foreign */
  for(let i=0;i<(drop||0);i++){ const old=ag().filter(q=>!W.has(String(q.id))).sort((a,b)=>a.fday-b.fday)[0]; if(!old)break; G.fmarket=G.fmarket.filter(x=>x!==old.id); try{ ovpBack(old); }catch(e){} dropP(old.id); }
  /* 비시즌에는 후보가 넉넉해야 고르는 재미가 있다. 창단 첫해 겨울은 10개 구단이 한꺼번에 찾으므로 더 많이 */
  const fd0=G.startY===G.year&&period()!=='season'; const min=period()==='season'?12:fd0?54:32; /* 풀을 넉넉히(사용자 피드백 11-09f) */ let g=0;
  while(ag().length<min&&g++<40){ const ps=ag(); const asiaN=ps.filter(p=>p.foreign==='아시아').length; const yb=ps.filter(p=>p.foreign==='용병'); const batN=yb.filter(p=>!p.isP).length, pitN=yb.filter(p=>p.isP).length;
    const aMin=Math.round(min*.2), bMin=Math.round(min*.3), pMin=Math.round(min*.42);
    if(asiaN<aMin)G.fmarket.push(fCandNew('아시아').id); else if(pitN<pMin)G.fmarket.push(fCandNew('용병',{isP:true}).id); else if(batN<bMin)G.fmarket.push(fCandNew('용병',{isP:false}).id); else G.fmarket.push(fCandNew('용병').id); } /* fCandNew: 해외 후보군에서 먼저(해외 활성화 3-3) */
  try{ fPoolTop(); }catch(e){}
}
/* owner 12-12 (player suggestion: too few good foreign / Asia-quota candidates). 3 seeds x 3 winters on main: the December market held about 57 용병 candidates
   but only ~4 were clear upgrades (>= rostered median + 2) over the league's median 용병, and Asia-quota 2~4 (docs/claude/carry-foreign-1212.md).
   Winter only: keep at least FPT.n clear upgrades of each kind on the agency market. A top-up candidate is an ordinary agency candidate (same newForeign
   pipeline: flaws, asks, elite cap, agency balance, public records) drawn until one clears the bar, so prices and willingness stay those of the market;
   only the count of good ones rises (top-up draws start from a slightly higher base, FPT.bq). At most FPT.max per kind each winter and FPT.per per refresh. Seeded (withRng), no main RNG; off in world build and the first preseason (fImportFutureOn). Same market for every club */
const FPT={'용병':{n:6,max:6,per:2,d:2,tries:40,bq:5},'아시아':{n:4,max:3,per:1,d:2,tries:30,bq:2}}; /* per: at most this many per market refresh, so top-ups arrive through the winter (Dec 1 / Feb 1 / Mar 1 refreshes) instead of all on the first day, when AI renewals and weekly upgrades take them at once */ /* bq: base bump for top-up draws (without it a 용병 draw cleared median+2 under 1 in 40: agency balance and the import tail cap it) */
function fPoolMed(kind){ const a=[]; for(const p of Object.values(G.players))if(p.team!=null&&p.foreign===kind&&!p.ret)a.push(ovr(p)); if(a.length<5)return null; a.sort((x,y)=>x-y); return a[Math.floor(a.length/2)]; }
function fPoolTop(){ if(!fImportFutureOn()||period()==='season'||!G.fmarket)return 0; const wk=ovpWk(), Q=G.fpTop&&G.fpTop.wk===wk?G.fpTop:(G.fpTop={wk,'용병':0,'아시아':0}); let add=0;
  for(const kind of ['용병','아시아']){ const C=FPT[kind], med=fPoolMed(kind); if(med==null)continue; const bar=med+C.d;
    let have=G.fmarket.map(id=>G.players[id]).filter(q=>q&&q.team==null&&q.foreign===kind&&q.fsrc!=='scout'&&ovr(q)>=bar).length;
    let k0=0; while(have<C.n&&Q[kind]<C.max&&k0++<C.per){ const i=Q[kind]++; const p=withRng(rngHash('fpool-top',wk,kind,i,G.day),()=>{ for(let k=0;k<C.tries;k++){ const n0=G.nextId, q=newForeign(kind,{market:true,bq:C.bq}); if(ovr(q)>=bar)return q; delete G.players[q.id]; apDirty(); G.nextId=n0; } return null; });
      if(!p)continue; p.fpt=1; G.fmarket.push(p.id); have++; add++; } }
  return add; }
function foreignOpen(){ const per=period(); if(per==='post')return false; if(per==='season')return G.day<=foreignDL(); return G.day>=KD(12,1)||per==='pre'; }
/* 재계약 기간에 결별하기로 한 선수는 자리를 비운 것으로 본다(계약 확정 때 떠난다). 영입 검사·영입 화면·재정 표시가 같은 기준(검수 11-09c: 결별 선수까지 4명으로 셈) */
const fDropIds=tid=>{ const C=G.contract; return tid===G.user&&C&&!C.done?(C.foreignDrop||[]):[]; };
const fStayOf=tid=>{ const d=fDropIds(tid); return foreignOf(tid).filter(x=>!d.includes(x.id)); };
function foreignCheck(tid,p,excludeId,tmp){
  if(!p||!p.foreign)return '외국인 계약 대상이 아닙니다.';
  if(p.team!=null)return '이미 소속 구단이 있는 선수입니다.';
  if(p.ovRecruit&&!p.ovRecruit.joined){ovqRecruitSync(p);const e=wpsGet(p.id),q=p.ovRecruit,why=ovqRosterWhy(e),st=WORLD_BUILD?'':ovqRecruitStale(p);if(WORLD_BUILD&&e&&(e.lg!==q.lg||e.c!==q.c||JSON.stringify(e.ct)!==q.ct))return '문의 뒤 해외 소속·계약이 바뀌었습니다. 현재 원 구단 계약을 다시 확인하세요.';/* cafe 12-09: same-club contract/window changes refresh the snapshot (ovqRecruitSync); a club move asks again (ovqReask) */if(st==='gone')return '해외 리그 명단에서 빠져(은퇴·방출) 이 문의로는 계약할 수 없습니다.';if(st==='move')return `문의 뒤 해외 소속이 ${ovlNm(q.lg,q.c)}에서 ${ovlNm(e.lg,e.c)}(으)로 바뀌었습니다. 새 소속 조건으로 다시 문의해야 합니다.`;if(why)return why;if(q.window&&q.window!==e.kop?.id)return '이전 영입 검토 기회가 끝났습니다. 새 기회에서는 현재 조건을 다시 확인해야 합니다.';}
  const held=foResFor(p); if(held&&held.tid!==tid)return `${tname(held.tid)}의 보류권이 남아 있어 계약할 수 없습니다(${held.until}년까지).`;
  if(!tmp&&period()==='season'&&fReplLeft(tid,p.foreign)<=0)return `이번 시즌 ${p.foreign==='아시아'?'아시아쿼터':'일반 외국인'} 교체 ${fReplMax(p.foreign)}회를 다 썼습니다.`;
  if(!excludeId&&rosterN(tid)-(foreignOf(tid).length-fStayOf(tid).length)>=ROSTER_MAX)return `선수단이 ${ROSTER_MAX}명이라 더 등록할 수 없습니다. 먼저 한 명을 정리하세요.`; /* 교체가 아니면 한 자리가 늘어난다. 결별하기로 한 외국인 자리는 비는 것으로 본다(검수 11-09zl) */
  const fs=fStayOf(tid).filter(x=>x.id!==excludeId);
  if(p.foreign==='아시아'){ const am=asiaMax(); if(fs.filter(x=>x.foreign==='아시아').length>=am)return am?`아시아쿼터는 ${am}명까지입니다. 먼저 한 명을 방출하세요.`:`${sponSeason()}시즌에는 아시아쿼터가 없습니다(선수협·리그 합의). 일반 외국인 슬롯으로 계약할 수 있습니다.`; if((p.ask||0)>asiaCap())return `아시아쿼터 연봉은 ${money(asiaCap())}까지입니다.`; /* 기본 계약 경로도 상한(검수 11-06) */ return aqLevelWhy(p); }
  const yb=fs.filter(x=>x.foreign==='용병');
  if(yb.length>=fMaxYB(tid))return `외국인 선수(아시아쿼터 제외)는 ${fMaxYB(tid)}명까지입니다. 먼저 한 명을 방출하세요.`;
  { const mx=fYBMixErr(tid,[...yb,p]); if(mx)return mx+'.'; } /* 구단 유형별 구성 규정(신생 구단 4명은 같은 유형 3명까지, 검수 11-17 #229) */
  if(tid===G.user&&G.contract&&!G.contract.done&&p.foreign==='용병'){ const f=fReCapInfo(); if(f&&f.tot+p.ask>f.cap)return `재계약 중인 선수 조건까지 합치면 외국인 총액이 한도를 ${money(f.tot+p.ask-f.cap)} 넘습니다.`; return ''; } /* 재계약 확정 검사와 같은 기준(재계약 연봉으로 본다. 아래 옛 연봉 검사는 하지 않음) */
  const cap=fCap(tid,tmp?null:excludeId); const tot=sum(yb.map(fCommit))+p.ask; /* 교체는 기존 선수를 뺀 한도로(부상 대체는 원 선수가 재활 명단에 남아 가산 유지) */ if(tot>cap)return `외국인 3명 연봉 총액이 한도 ${Math.round(cap/USD)}만 달러(약 ${money(cap)})를 넘습니다.`;
  return '';
}
function remainFrac(tid=G.user){ const c=G.cal; if(!c||!c.sched||G.day<c.open)return 1; let total=0,left=0; const slots={};
  for(const [date,L] of Object.entries(c.sched))for(const [h,a] of L)if(h===tid||a===tid){ total++; if(+date>G.day)left++; const k=date+':'+h+':'+a; slots[k]=(slots[k]||0)+1; }
  const used={},ids=new Set(); const pending=(r,d,id)=>{ if(r.y!==G.year||r.h!==tid&&r.a!==tid)return; if(id!=null){if(ids.has(id))return;ids.add(id);} const k=d+':'+r.h+':'+r.a,n=used[k]=(used[k]||0)+1;
    if(n<=(slots[k]||0)){if(d<=G.day)left++;}else{total++;left++;} };
  for(const r of G.makeup||[])pending(r,r.sourceDay??r.d,r.rid==null?null:'r:'+r.rid);
  for(const r of G.suspG||[])pending(r,r.sourceDay??r.d0??r.day,r.id==null?null:'u:'+r.id);
  return total?clamp(left/total,0,1):0; } /* 실제 구단 경기 수: DH는 두 경기, 재처리 대기는 원 편성을 중복 합산하지 않는다. 조회는 무변경·무난수. */
/* 12-17 scout NaN (cafe 재밌게하는중): a rostered player holds finite core ratings. A missing or broken one is filled per person: the overseas
   row's own value if it has one, 체력(vit) exactly as playerLoadDefaults fills it on load (same seed), otherwise near his other tools (hash RNG).
   Never the main R(); same for every club. rateBadKeys = core keys missing or not finite, plus any other rating saved as NaN/null */
const RATE_CORE={B:['con','pow','eye','spd','def','vit'],P:['stf','ctl','sta']};
function rateBadKeys(p){ if(!p||!p.r||typeof p.r!=='object')return ['r']; const out=RATE_CORE[p.isP?'P':'B'].filter(k=>!Number.isFinite(p.r[k])); for(const k in p.r){ const v=p.r[k]; if(!out.includes(k)&&(v===null||typeof v==='number'&&!Number.isFinite(v)))out.push(k); } return out; } /* a saved NaN reads back as null */
function rateFix(p){ if(!p)return 0; if(!p.r||typeof p.r!=='object')p.r={}; const bad=rateBadKeys(p); if(!bad.length){ if(!Number.isFinite(p.pot))p.pot=Math.round(ovr(p)*10)/10; return 0; }
  let e=null; try{ e=typeof wpsGet==='function'?wpsGet(p.id):null; }catch(x){}
  const have=Object.values(p.r).filter(Number.isFinite), base=have.length?have.reduce((a,b)=>a+b,0)/have.length:50, inj=Number.isFinite(p.inj)?p.inj:.14;
  for(const k of bad){ const ev=e&&e.r&&Number.isFinite(e.r[k])?e.r[k]:null;
    p.r[k]=ev!=null?ev:k==='vit'?playerLoadValue(p,'vit',()=>Math.round(clamp(N(55-(inj-.14)*90,8),25,80))):withRng(rngHash('rateFix',p.id,k),()=>Math.round(clamp(N(base,4),20,80)*10)/10); }
  if(!Number.isFinite(p.pot))p.pot=Math.round(ovr(p)*10)/10; return bad.length; }
function rateFixAll(){ let n=0; for(const p of Object.values(G.players||{}))if(p&&(rateBadKeys(p).length||!Number.isFinite(p.pot)))n+=rateFix(p)||1; return n; } /* load: old saves (idempotent; hash RNG only) */
function signForeign(tid,id){
  const p=G.players[id];
  if(p&&(period()==='post'||(period()==='season'&&G.day>foreignDL())))return '8월 15일이 지나 이번 시즌에는 외국인 선수를 새로 등록할 수 없습니다.'; if(p&&!foreignOpen())return '지금은 외국인 선수 영입 기간이 아닙니다(12월부터).'; /* 시장이 닫힌 11월(검수 11-06) */ /* 기본 계약 함수도 등록 마감을 지킨다(검수 11-06) */
  const ask0=p&&p.ask; if(period()==='season'&&p&&p.foreign!=='아시아'&&p.ask>fNewCap())p.ask=fNewCap(); /* 시즌 중 교체는 KBO 상한(월 10만 달러)으로 계약 */
  const err=foreignCheck(tid,p); if(err){ if(p)p.ask=ask0; return err; } /* 실패한 시도는 시장 요구액을 바꾸지 않는다 */
  if(rateBadKeys(p).length){ rateFix(p); if(rateBadKeys(p).length){ p.ask=ask0; return '선수 능력 자료를 확인하지 못해 계약할 수 없습니다. 잠시 뒤 다시 시도해 주세요.'; } } /* 12-17 scout NaN: never a roster player with NaN/missing ratings */
  const mid=period()==='season';
  foreignSigningLine(p);
  if(p.ovRecruit)ovqRosterJoin(p,tid);
  { const h=foResFor(p); if(!(h&&h.tid===tid))p.rsy=0; } /* 재계약 연차는 그 구단에서 쌓은 것만: 다른 구단이 새로 데려오면 한도 가산 없음(검수 11-06) */
  story(p,`${tname(tid)} 입단 (${p.foreign==='아시아'?'아시아쿼터':'외국인 선수'}, ${money(p.ask)})`,'move'); p.team=tid; p.sal=p.ask; p.yrs=1; p.fjD=G.day; delete p.fMulti; /* 새 구단 계약은 1년부터. shortcut: 2년 계약 도중 방출해도 다음 해 보장분은 따로 물리지 않는다, 방출 정산을 다년으로 넓힐 때 함께 */ if(G.formY===G.year&&!(p.sf&&p.sf.y===G.year))p.sf={y:G.year,v:clamp(N(0,3),-5,5),m:0}; p.fy=dobj(G.day).m>=10?G.year+1:G.year; if(aqTyOf(p)==='pros'&&p.age<=24&&!mid)p.fMulti=p.fy+1; /* 12-12: a young Asia-quota prospect signs for two seasons at this salary (no re-sign talk next winter); same for every club */ if(p.adapt==null)p.adapt=Math.round(clamp(N(50,13),20,80)); try{ arrivalDecline(p,tid); }catch(e){ console.error(e); } /* cafe 12-02: a 30+ overseas veteran's real shape shows after the medical (04c_age_cliff, hash-seeded, off in world build) */
  const cost=Math.round(p.ask*remainFrac(tid));
  if(mid||G.day>=G.cal.open){ G.sea.fspend[tid]=(G.sea.fspend[tid]||0)+cost; }
  if(mid){ const key=p.foreign==='아시아'?'asiaRepl':'repl'; G.sea[key]=G.sea[key]||{}; G.sea[key][tid]=(G.sea[key][tid]||0)+1; try{ gmInc(tid,'fRep'); }catch(e){} }
  G.fmarket=(G.fmarket||[]).filter(x=>x!==id); mvLog('외국인',p,null,tid,`${p.nat||''} ${money(p.ask)}${mid?' · 시즌 중 교체':''}`,p.ask);
  if(!mid)teamMeetingSigning('foreign',p,tid);
  if(tid===G.user)addLog(`외국인 선수 ${p.name}(${p.nat}·${posLabel(p)})와(과) 연 ${money(p.ask)}에 계약했습니다.${mid?` 남은 기간분 ${money(cost)} 지급.`:''}`);
  return '';
}
/* 방출해도 남은 보장 연봉은 낸다: 개막 전(또는 결산 뒤 다음 시즌 계약)에 방출하면 그 시즌 외국인 지출에 따로 남겨 개막 때 더한다. 개막 뒤 방출은 이미 시즌 지출에 들어 있다 */
function fDeadOf(tid,y){ const D=G.fDead; return D&&D.y===y?(D.by[tid]||0):0; }
function fDeadAdd(tid,amt){ const y=sponSeason(); if(G.sea&&G.sea.y===y&&G.cal&&G.day>=G.cal.open)return; if(!G.fDead||G.fDead.y!==y)G.fDead={y,by:{}}; G.fDead.by[tid]=(G.fDead.by[tid]||0)+amt; }
function fNextOwed(p){ if(sponSeason()===G.year)return true; /* 결산 뒤 겨울: 다음 시즌 계약(재계약 확정·이번 겨울 신규 계약)이 있는 선수만 연봉을 낸다 */ const C=G.contract; if(p.fy===sponSeason()||Math.max(p.fMulti||0,p.fCtY||0)>=sponSeason())return true; /* 2년 계약 둘째 해·확정된 재계약(AI 포함)도 보장(검수 11-09a) */ if(C&&C.y===G.year&&C.done&&(C.foreignEnd||[]).includes(p.id)&&!(C.foreignDrop||[]).includes(p.id))return true; return false; }
/* Guaranteed salary in a fiscal season, including a renewal agreed before the roster rolls over. */
function foreignCommitSalary(p,y){
  if(p.joinY>y||p.fy>y)return null;
  const C=G.contract;
  if(C&&!C.done&&(C.tid??G.user)===p.team&&(C.foreignEnd||[]).includes(p.id)&&y>=C.y+1){
    if((C.foreignDrop||[]).includes(p.id)||!C.fre?.[p.id]?.ok)return null;
    if(y===C.y+1||p.fMulti>=y)return p.newSal??p.sal??0;
  }
  const fy=sponSeason();
  const owed=(y===fy&&fNextOwed(p))||p.fy===y||Math.max(p.fMulti||0,p.fCtY||0)>=y;
  return owed?(p.sal||0):null;
}
function releaseForeign(id){ const p=G.players[id]; if(!p)return; if(p.ftmp){ fTmpEnd(p,'선수 방출'); return; } if(p.team!=null&&!(p.joinY>sponSeason())&&fNextOwed(p))fDeadAdd(p.team,p.sal||0); { let oa=0; try{ if(p.team!=null&&G.sea&&G.sea.fspend&&optEarnedNow(p)&&p.opt.paidY!==G.year)oa=p.opt.a; /* 결산에서 이미 준 옵션은 다시 주지 않는다(검수 11-08) */ }catch(e){} if(oa){ optPaid(p.team,oa); p.opt.paidY=G.year; /* 기본 연봉이 아니라 계약 옵션 지급으로(검수 11-09zzb) */ if(p.team===G.user)addLog(`${p.name}이(가) 이미 달성한 성과 옵션 ${money(oa)}도 지급합니다.`); } } /* 방출해도 달성한 옵션은 준다(검수 11-06) */ termsClear(p); mvLog('방출',p,p.team,null,'외국인 선수'); if(p.team===G.user)addLog(`외국인 선수 ${p.name}을(를) 방출했습니다. 남은 연봉은 그대로 지급합니다.`); for(const k in G.lineup)if(G.lineup[k]===id)delete G.lineup[k]; dropP(id); }
/* 외국인 시장은 10개 구단이 함께 쓴다. 구단마다 스카우트 오차를 안고 후보를 평가한다 */
function fNeed(tid){ const fs=fStayOf(tid); const yb=fs.filter(x=>x.foreign==='용병'); if(yb.length<fMaxYB(tid)&&fReplLeft(tid)>0){ const needP=yb.filter(x=>x.isP).length<2, needB=yb.filter(x=>!x.isP).length<1;
    // With vacancies on both sides a premium bat can be the first signing.
    // As soon as one need is filled, preserve the other role.
    const flexible=needP&&needB&&aiRecruitOn(tid);
    return {kind:'용병',isP:flexible?null:needP?true:needB?false:null};
  } if(fs.filter(x=>x.foreign==='아시아').length<asiaMax()&&fReplLeft(tid,'아시아')>0)return {kind:'아시아',isP:null};
  /* 겨울 교체(사용자 피드백 11-05: AI가 약한 외국인을 그대로 두고, 시장 상위 후보는 경쟁 없이 우리에게 왔다): 자리가 다 찼어도 가장 약한 선수가 54 미만이면 더 나은 후보를 노린다 */
  if(tid!==ME()&&period()!=='season'&&period()!=='post'&&yb.length>=fMaxYB(tid)&&team(tid).cash>-2000){ const w=yb.slice().sort((a,b)=>ovr(a)-ovr(b))[0]; if(w&&ovr(w)<54&&(WORLD_BUILD||(aiRecruitOn(tid)?aiImportAvailable(team(tid),w,false):aiWinterSwapOk(team(tid),w))))return {kind:'용병',isP:w.isP,up:w.id,upO:ovr(w)}; }
  return null; }
/* 후보 점수: 자기 추정과 몸값만 본다. 예전에는 우리 관찰 후보에 +2점을 얹어 관찰할수록 후보를 먼저 빼앗겼다(해외 활성화 1-2: AI 관찰은 우리에게 같은 효과가 없어 한쪽만이었다) */
function fScoreBy(tid,q,estimate=fAiEst(tid,q)){ return estimate-q.ask/(fAiHard()?800:600)+fPosNeed(tid,q)+teamMeetingAiBonus('foreign',tid,q)*2; } /* foreign meeting direction (53b) */ /* owner 11-26: hard AI pays more readily for a better foreign player */
/* Owner 12-05 (positional holes): a batter who plays a premium spot (C, SS, 2B, CF, 3B) where the club's current starter is weak scores up to +4
   (when a position dries up league-wide, clubs look abroad for it). Same for every club and our delegated pick; no RNG; off while the world is built */
const F_POS_NEED=new Set(['C','SS','2B','CF','3B']);
function fPosNeed(tid,q){ if(WORLD_BUILD||!q||q.isP||!F_POS_NEED.has(q.pos)||tid==null)return 0; let d=null; try{ d=mktDepth(tid); }catch(e){ return 0; } const s=d&&d.ln&&d.ln[q.pos]; const cur=s&&s.id!==q.id?posScore(s,q.pos):40; return clamp((50-cur)*.5,0,4)*clamp((fAiEst(tid,q)-cur)/4,0,1); } /* the gain is judged on the club's own estimate of the candidate, not his true ratings */
/* AI 구단의 외국인 후보 평가: 계약 전 후보는 우리 화면과 같은 종합 추정(fCandEst: 스카우트 툴 평가 + 지난 리그 기록 해석 + 조사 전 흐림)을 자기 정보 수준으로 본다.
   KBO 소속 선수는 우리처럼 현재 능력이 공개돼 있으니 그대로 본다(구단마다 약간의 취향 차이) */
/* Owner 11-26: on hard, AI clubs judge foreign players by their true ability (same omniscience as G.aiTruth for potential). Off in world build and before the first processed day, so the start world is unchanged. Scouting exclusivity (fKnows) is kept. */
function fAiHard(){ return !WORLD_BUILD&&!!G.aiTruth&&HARD(); }
function fAiEst(tid,q,report){ if(fAiHard())return ovr(q); if(q.team!=null||!q.foreign){ const sd=(team(tid)||{}).scoutSd||6; return ovr(q)+hn('fv'+tid,q.id)*sd*.6; } const e=report||fCandEst(tid,q); return e.m??ovr(q); }
/* 이 구단이 노리는 후보 상위 3명: 계약할 수 있는 후보만(보류권·총액 한도·교체 기준), 우리와 협상 중인 다른 후보는 뺀다. AI 영입·경쟁 구단·관심 집계가 같은 목록을 쓴다(검수 11-09zl: 계약 불가 후보가 상위 칸을 차지) */
// A noisy early impression gets a second check against the public seasonal
// lines. The extra weight fades with the uncertainty in the scout report.
// Do not read hidden tools, the unblurred mean, or the player's true ceiling.
function aiImportGrade(tid,q){
  if(q.foreign!=='용병'||fAiHard()||!aiRecruitOn(tid))return fAiEst(tid,q);
  const report=fCandEst(tid,q), scout=fAiEst(tid,q,report);
  const {rc,ms}=report;
  if(!Number.isFinite(rc?.m)||!(ms>2))return scout;
  const weight=clamp((ms-2)*.2,0,.45);
  return scout+clamp((rc.m-scout)*weight,-3,3);
}

// February 1 is the existing mandatory fill. In the first weeks of winter
// keep scouting a borderline lead instead of guaranteeing a full salary and
// then paying it again at replacement. Stay in the race for premium players.
function aiImportWait(tid,q){
  if(q.foreign!=='용병'||!aiRecruitOn(tid)||period()==='season')return false;
  const days=dnum(sponSeason(),2,1)-G.day;
  if(days<=7)return false;
  const floor=days>21?56:days>14?55:53;
  const grade=aiImportGrade(tid,q), relief=q.isP&&!isSPr(q);
  if(grade<floor+(relief?3:0))return true;
  // Ask for one report on an unproven lead. Do not delay a premium bid,
  // a returning player or a promising lead from the club's own scouts.
  return days>10&&grade<59&&!fAiHard()&&!q.fkbo&&
    !(q.fsrc==='scout'&&q.fknow?.[0]===tid&&grade>=57)&&!fwatchKT(tid,q.id);
}

// Keep the published scouting/price score separate from the value of the job.
// A fifth starter is usually worth more innings than another middle reliever.
function aiImportOrder(tid,list,out,upgrade=false,board=null){
  if(!list.length||!aiRecruitOn(tid))return list.sort((a,b)=>fScoreBy(tid,b)-fScoreBy(tid,a));
  board=board||aiRecruitBoard(tid,out);
  const old=upgrade&&G.players[out];
  const floor=old?Math.max(0,aiRecruitFit(board,old).wins)+.2:-Infinity;
  const targets=[], day=G.day+projBack(), year=dobj(day).y;
  const needStart=!board.squad.some(p=>p.foreign==='용병'&&isSPr(p));
  for(const p of list){
    if(p.fge||!aiRecruitReady(p,day,tid,year))continue;
    const estimate=aiImportGrade(tid,p), fit=aiRecruitFit(board,p,0,estimate);
    if(fit.wins<floor)continue;
    // When no regular import can start, favor a comparable arm that can
    // carry a starter's load. A clearly better reliever can still win.
    const innings=needStart&&p.foreign==='용병'&&isSPr(p)?2.5:0;
    const value=fScoreBy(tid,p,estimate)+clamp(fit.wins*2.8,-4,6)+innings;
    targets.push({p,value});
  }
  return targets.sort((a,b)=>b.value-a.value||a.p.id-b.p.id).map(x=>x.p);
}

function fTop3(tid,nd,q){ const L=(G.fmarket||[]).map(id=>G.players[id]).filter(x=>x&&x.team==null&&!x.fge&&(x===q||!foHeld(x))&&fKnows(tid,x)&&x.foreign===nd.kind&&(nd.isP==null||x.isP===nd.isP)&&(!nd.up||fAiEst(tid,x)>=nd.upO+6));
  const out=[]; for(const x of aiImportOrder(tid,L,nd.up,!!nd.up)){ if(!foreignCheck(tid,x,nd.up))out.push(x); if(out.length>=3)break; } return out; }
/* 아시아쿼터 후보를 일반 외국인 슬롯으로(카페 11-21 전자포): KBO 일반 외국인 슬롯은 국적 제한이 없어 아시아 선수도 일반 외국인으로 계약할 수 있다.
   그러면 일반 외국인 규정(1인 상한·3명 총액·교체 2회)을 따르고 아시아쿼터 자리는 쓰지 않는다. 슬롯 종류는 p.foreign에 남기고(계약 뒤 '용병'), 아시아쿼터 대상이었음은 p.fAsia.
   fAsYB(q,fn): 시장 후보 q를 일반 외국인으로 보고 fn을 돌린다. 계약하면 그대로 두고, 못 하면 원래(아시아쿼터·요구액)로 되돌린다. 난수 없음 */
function fYBAsk(q){ const o=ovr(q)+hn('fyb',q.id)*3.5+(q.mlbG>=30?1.5:q.mlbG>0?.7:0); let a=fAsk(Object.assign({},q,{foreign:'용병'}),o); if(WORLD_BUILD&&q.flaw)a=round5(a*.88); return Math.max(q.ask||0,a); } /* 신규 일반 외국인과 같은 몸값 식: 아시아쿼터 상한이 없어지니 요구액이 일반 시장 수준으로 오른다 */
function fAsYB(q,fn){ if(!q||q.foreign!=='아시아'||q.team!=null)return fn(); const a0=q.ask; q.foreign='용병'; q.ask=fYBAsk(q); q._fyb=1;
  try{ return fn(); } finally{ delete q._fyb; if(q.team!=null){ q.fAsia=1; try{ story(q,'아시아쿼터 대상 선수지만 일반 외국인 슬롯으로 계약(일반 외국인 규정 적용)','move'); }catch(e){} } else { q.foreign='아시아'; q.ask=a0; } } }
/* AI(우리 위임 포함)도 같은 판단: 일반 외국인 자리를 채울 때 아시아쿼터 후보가 일반 슬롯 몸값으로도 일반 후보 1순위보다 확실히(점수 +F_YB_EDGE) 나으면 그 선수를 고른다. 새 게임 세계 생성 중에는 하지 않는다 */
const F_YB_EDGE=5;
function fAiYBPick(tid,nd,best){ if(WORLD_BUILD>0||!nd||nd.kind!=='용병'||!best||best.foreign!=='용병')return null; let top=null, ts=fScoreBy(tid,best)+F_YB_EDGE;
  for(const id of G.fmarket||[]){ const x=G.players[id]; if(!x||x.team!=null||x.foreign!=='아시아'||foHeld(x)||!fKnows(tid,x)||(nd.isP!=null&&x.isP!==nd.isP))continue;
    if(aiRecruitOn(tid)&&(x.fge||!aiRecruitReady(x,G.day+projBack(),tid)))continue;
    fAsYB(x,()=>{ if(nd.up&&(fAiEst(tid,x)<nd.upO+6||aiRecruitOn(tid)&&!aiImportOrder(tid,[x],nd.up,true).length))return; const s=fScoreBy(tid,x); if(s>=ts&&!foreignCheck(tid,x,nd.up)){ top=x; ts=s; } }); }
  return top; }
const fAiYB=(tid,q)=>!!(q&&q.foreign==='아시아'&&q.team==null&&(fNeed(tid)||{}).kind==='용병'); /* aiForeignPick이 일반 자리에 고른 아시아쿼터 후보 */
function aiForeignPick(tid){ const nd=fNeed(tid); const q=nd&&fTop3(tid,nd)[0]||null; return q&&fAiYBPick(tid,nd,q)||q; } /* 일반 외국인 자리: 아시아쿼터 후보가 확실히 나으면 일반 슬롯으로(카페 11-21). 일반 후보가 있을 때만 바꿔 난수 순서는 그대로 */
function fInterest(q){ return !q||q.team!=null?0:foRivalTeams(q).length; } /* 보류권으로 다른 구단이 못 데려가는 선수는 관심도 0이라 몸값이 오르지 않는다 */
// Registration can still fail after a successful quote (e.g. the club is
// already over the roster limit). Keep the incumbent, transaction log, dead
// salary and replacement allowance together on a failed signing.
function aiImportExchange(tid,p,sign){
  if(!aiRecruitOn(tid)){ releaseForeign(p.id); return sign(); }
  if(p.team!==tid||p.frehab||p.ftmp)return '현재 교체할 수 없는 선수입니다.';
  const undo=settlementUndo();
  let done=false;
  try{
    releaseForeign(p.id);
    const err=sign();
    done=!err;
    return err;
  }finally{
    if(!done){ undo(); apDirty(); worldReset(); }
  }
}
function aiForeignSign(tid,q,why,T){ const c=q.fneg&&q.fneg.cut, nd=fNeed(tid); const up=T&&Object.hasOwn(T,'up')?T.up:c&&c.tid===tid?foUp(tid,q):nd&&nd.up&&fAiEst(tid,q)>=nd.upO+6?nd.up:null;
  if(T&&T.total0!=null){
    if(!foreignOpen()||q.team!=null||q.fge||!fKnows(tid,q)||foOtherBid(tid,q))return '이미 조건이 바뀐 제안입니다.';
    if(up!=null&&(G.players[up]?.team!==tid||rosterN(tid)-(foreignOf(tid).length-fStayOf(tid).length)>ROSTER_MAX))return '교체할 선수 또는 등록 인원이 바뀌었습니다.';
    if(!foBidLegal(tid,q,up,foBidPlan(tid,up),T.g,T.i))return '외국인 선수 예산 또는 등록 한도를 넘습니다.';
  }
  const sign=()=>T?signForeignT(tid,q.id,T.g,T.i):signForeign(tid,q.id);
  let err;
  if(up&&G.players[up]){
    const w=G.players[up], a0=q.ask;
    try{
      if(T)q.ask=T.g+T.i;
      else if(!WORLD_BUILD&&period()==='season')q.ask=Math.min(q.ask,fNewCap());
      const e=foreignCheck(tid,q,w.id);
      if(e)return e;
    }finally{ q.ask=a0; }
    if(T){ const pw=foPackageWhy(q,T.g,T.i); if(pw)return pw; }
    err=aiImportExchange(tid,w,()=>{
      wire('외국인',`${tshort(tid)}, 외국인 ${w.name} 대신 ${q.name} 영입 추진`,{tid,ref:q.id});
      return sign();
    });
  }else err=sign();
  if(err)return err;
  if(fwatchOn(q.id)&&!G._foNegSign)mail('스카우트팀장',`관찰 후보 ${q.name}, ${tshort(tid)}와(과) 계약`,`관찰 명단에 있던 ${q.name}(${posLabel(q)})을(를) ${tname(tid)}이(가) ${T?`보장 ${money(T.g)}${T.i?` + 인센티브 ${money(T.i)}`:''}`:`연 ${money(q.sal)}`}에 먼저 데려갔습니다.${why||''}`,{kind:'외국인',acts:[{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); else if(ovr(q)>=60)wire('외국인',`${tshort(tid)}, 외국인 ${posLabel(q)} ${q.name} 영입 (${money(q.sal)})`,{tid,ref:q.id}); }
/* 스토브리그·캠프 기간: 구단들이 하루하루 시장에서 데려간다. 인기 선수는 몸값이 오른다 */
function aiForeignDaily(){
  if(!WORLD_BUILD)fMarketPriceFix();
  if(!foreignOpen())return;
  aiImportFollow();
  if(period()==='season')return;
  const o=dobj(G.day), pr=G.startY===G.year&&o.m===1?.45:o.m===1||o.m===2?.12:.06;
  // A new career starts on January 2, after the annual network tick.
  // Finish the review before the first real bids. Never run it in newGame.
  if(G.startY===G.year&&o.m===1&&o.d===3&&aiWinOn())
    for(const t of G.teams)if(aiRecruitOn(t.id))aiImportNetwork(t,scNetEnsure(t.id,G.year));
  for(const t of G.teams)if(t.id!==ME())aiForeignDailyBid(t.id,pr);
  delegatedForeignRun('daily',tid=>aiForeignDailyBid(tid,pr));
}
function aiForeignDailyBid(tid,pr){
  if(!fNeed(tid))return;
  const q=aiForeignPick(tid);
  if(!q)return;
  const roll=R();
  if(aiImportWait(tid,q)){ aiImportTrack(tid,q); return; }
  if(roll>=pr){
    // Act on a strong new arrival before another team takes him. Keep the
    // normal participation draw and the watch-list response window below.
    if(!aiRecruitOn(tid)||q.foreign!=='용병'||aiImportGrade(tid,q)<58||roll>=.65)return;
  }
  const go=()=>{
    if(tid!==ME()){
      if(foCutIn(tid,q))return;
      if(fwatchOn(q.id)&&!G.unemp){
        if(!WORLD_BUILD&&!foRivals(q).some(r=>r.tid===tid))return;
        const w=q.fwarn;
        if(!w||w.tid!==tid||w.y!==G.year){
          q.fwarn={tid,d:G.day,y:G.year};
          stop('외국인',`${tname(tid)}이(가) 우리가 관찰 중인 외국인 후보 ${q.name}(${posLabel(q)})과(와) 협상에 들어갔습니다. 3일쯤 뒤 계약할 것으로 보입니다. 잡으려면 외국인 시장에서 먼저 제안하세요.`);
          return;
        }
        if(G.day-w.d<3)return;
      }
    }
    foAiContest(tid,q);
  };
  if(roll>=pr)withRng(rngHash('importEarly',G.day,tid,q.id),go);
  else if(fAiYB(tid,q))fAsYB(q,go); else go();
}
/* 트리플A 옵트아웃 후보(해외 활성화 2-2): 6월 1일~7월 10일 매주 2~3명. 실제로 MLB 경력 베테랑의 마이너 계약에는 6월 1일·7월 1일 옵트아웃이 흔하고(노사협약 XX(B) 선수는 6월 1일, 날짜는 계약마다 달라 불확실),
   KBO 시즌 중 교체 외국인이 이 무렵에 몰린다. 올해 트리플A 기록(p.now)을 그 주까지 채워서 낸다. 같은 시장이라 AI 교체 판단(aiForeignReview)도 같은 후보를 본다 */
const F_OPT={d0:[6,1],d1:[7,10],max:24};
function fOptWeek(){ if(period()!=='season'||G.day<KD(...F_OPT.d0)||G.day>KD(...F_OPT.d1))return []; const ag=(G.fmarket||[]).filter(id=>{ const q=G.players[id]; return q&&q.team==null&&q.fsrc!=='scout'; }).length; const n=Math.min(Math.max(0,F_OPT.max-ag),ri(2,3)); const out=[];
  for(let i=0;i<n;i++){ const q=fCandNew('용병',{lvl:'트리플A',age:ri(28,33),amin:28,amax:33}); q.mlbG=Math.max(q.mlbG||0,ri(20,220)); const o=dobj(G.day); q.fopt=KD(o.m,G.day<KD(o.m,15)?1:15); /* 이번 달 1일 또는 15일(이미 지난 날짜) */
    const wk=Math.max(4,(G.day-G.cal.open)/7), LA=lgAdjF('트리플A'); q.now=Object.assign({y:G.year,lvl:'트리플A'},q.isP?simPit(q,Math.round(wk*(isSPr(q)?15:6)*rnd(.8,1.1)),LA[1]):simBat(q,Math.round(wk*21*rnd(.8,1.1)),LA[0])); q.now.g=q.isP?Math.max(1,Math.round((q.now.outs||0)/(isSPr(q)?17:3.5))):Math.round((q.now.pa||0)/4.1);
    G.fmarket.push(q.id); out.push(q); } return out; }
/* 매주 한국행에 새로 관심을 보인 후보가 시장에 들어온다(사용자 피드백 11-09f: 첫 주에 안 잡으면 남은 선수만 고르게 됨). 겨울 주 3~5명·시즌 중 2~3명, 에이전트 공용 후보는 겨울 48명·시즌 중 18명까지. 좋은 후보(예상 65 초과)만 소식 */
function fNewWeek(){ G.fmarket=G.fmarket||[]; const ag=G.fmarket.filter(id=>{ const q=G.players[id]; return q&&q.team==null&&q.fsrc!=='scout'; }).length; const n=Math.min(Math.max(0,(period()==='season'?18:48)-ag),period()==='season'?ri(2,3):ri(3,5)); const hot=[];
  for(let i=0;i<n;i++){ const k=R()<.22?'아시아':'용병'; let q=fCandNew(k); if(dvLegacy(ovr(q))>65&&R()<.45){ if(q.ovp){ try{ ovpBack(q); }catch(e){} } delete G.players[q.id]; apDirty(); q=fCandNew(k); } /* 시즌 준비가 한창일 때 새로 한국행을 알아보는 선수는 대체로 중하위권: 상위권은 일부만 다시 뽑아 줄인다 */ G.fmarket.push(q.id); if(fNewsOk(q))hot.push(q); }
  if(period()!=='season'){ let K=[]; try{ K=ovsRetWinter(); }catch(e){} /* KBO 경력 외국인 재등장: 겨울에 한 번(해외 활성화 1-1) */
    if(K.length&&!G.unemp)mail('스카우트팀',`KBO 경력 외국인 후보: ${K.map(q=>q.name).join(', ')}`,`KBO에서 뛰었던 선수가 다시 한국행을 알아봅니다. 우리 리그 기록과 떠난 뒤 해외 기록을 함께 보세요.\n${K.map(q=>`${q.name}(${posLabel(q)}, ${q.age}세 · ${fKboTxt(q)} · 전 소속 ${tshort(q.fkbo.from)} · 지난해 ${q.prevLvl} · 요구 ${Math.round(q.ask/USD)}만 달러)`).join('\n')}`,{kind:'외국인',acts:[...K.slice(0,2).map(q=>({l:`${q.name} 보기`,a:'player',v:q.id})),{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); }
  { const O=fOptWeek(); if(O.length&&!G.unemp)mail('스카우트팀',`트리플A 옵트아웃 후보: ${O.map(q=>q.name).join(', ')}`,`마이너 계약의 옵트아웃 날짜가 지나 빅리그에 오르지 못한 선수가 한국행을 알아봅니다. 올해 트리플A 기록이 붙어 있습니다. 다른 구단도 같은 후보를 봅니다.\n${O.map(q=>`${q.name}(${posLabel(q)}, ${q.age}세 · 옵트아웃 ${dmd(q.fopt)} · 요구 ${Math.round(Math.min(q.ask,fNewCap())/USD)}만 달러)`).join('\n')}`,{kind:'외국인',acts:[...O.slice(0,2).map(q=>({l:`${q.name} 보기`,a:'player',v:q.id})),{l:'외국인 시장',a:'go',v:'transfer:foreign'}]}); }
  if(hot.length&&!G.unemp)mail('스카우트팀',`새 외국인 후보: ${hot.map(q=>q.name).join(', ')}`,`이번 주 한국행에 관심을 보인 선수가 시장에 나왔습니다.\n${hot.map(q=>`${q.name}(${posLabel(q)}, ${q.nat||''}, ${q.age}세 · ${q.prevLvl} · 요구 ${Math.round(q.ask/USD)}만 달러)`).join('\n')}`,{kind:'외국인',acts:[...hot.slice(0,2).map(q=>({l:`${q.name} 보기`,a:'player',v:q.id})),{l:'외국인 시장',a:'go',v:'transfer:foreign'}]});
  return n; }
function fBidWeek(){ try{ scoutFindWeek(); }catch(err){} if(!foreignOpen())return; fNewWeek(); try{ aiForeignUpgrade(); }catch(e){} rosterMemoOn(); try{ for(const id of (G.fmarket||[])){ const q=G.players[id]; if(!q||q.team!=null)continue; const n=fInterest(q); q.fint=n; if(q.ask0==null)q.ask0=q.ask; if(q.ask>foCap(q))q.ask=foCap(q); /* 요구액도 지금 제안 상한 안에서: 우리는 막히고 AI는 상한액으로 잘려 계약하던 차이(검수 11-08) */ const nn=new Set([...foRivalTeams(q),...fWatchers(q)]).size; /* 관찰 소문(사용자 11-17): 3주 넘게 지켜본 구단도 관심으로 친다. 우리 관찰·AI 관찰 같은 규칙 */ if(nn>=2&&q.ask<q.ask0*1.3)q.ask=round5(Math.min(q.ask*1.04,foCap(q))); /* 시즌 중 줄어든 신규 상한까지만(검수 11-08) */ else if(nn===0)aqAskDrop(q); } } finally { rosterMemoOff(); } } /* 시장 선수 관심도 평가는 구단 명단을 바꾸지 않는다: 명단 거르기를 한 번만(성능 11-18) */
/* Supply and demand for Asian-quota asks (owner: overpriced players wait, then sign lower): an unsigned Asian-quota candidate no club wants
   (no rival interest, no watchers) who has waited AQ_WAIT days drops AQ_DROP a week, down to AQ_FLOOR of his first weekly ask (never below the
   league minimum). Interest still raises it (+4% a week, above). Active talks (q.fneg) are never repriced. Same for every club, no RNG, off with aqCapOn. */
const AQ_WAIT=21, AQ_DROP=.95, AQ_FLOOR=.75;
function aqAskDrop(q){ if(!q||q.team!=null||q.foreign!=='아시아'||q.fneg||!aqCapOn()||G.day-(q.fday??G.day)<AQ_WAIT)return 0; const fl=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5((q.ask0??q.ask)*AQ_FLOOR));
  if(!(q.ask>fl))return 0; const a0=q.ask; q.ask=Math.max(fl,round5(q.ask*AQ_DROP)); return a0-q.ask; }
function aiForeignFillAll(tid){ for(let i=0;i<4;i++)aiForeignFill(tid); }
function aiForeignFill(tid){
  if(!WORLD_BUILD&&foOtherBid(tid,null))return;
  const q=aiForeignPick(tid);
  if(q){
    const fill=()=>{
      if(WORLD_BUILD)return aiForeignSign(tid,q);
      if(!foCutIn(tid,q))foAiContest(tid,q);
    };
    if(fAiYB(tid,q))fAsYB(q,fill);else fill();
    return;
  }
  const fs=foreignOf(tid); const yb=fs.filter(x=>x.foreign==='용병');
  if(yb.length<fMaxYB(tid)&&fReplLeft(tid)>0){ const needP=yb.filter(x=>x.isP).length<2, needB=yb.filter(x=>!x.isP).length<1;
    const want=needP?true:needB?false:R()<.6;
    const p=newForeign('용병',{isP:want}); while(foreignCheck(tid,p)&&p.ask>300)p.ask=round5(p.ask*.85);
    if(!foreignCheck(tid,p))signForeign(tid,p.id); else dropP(p.id); return; }
  { const an=fs.filter(x=>x.foreign==='아시아').length; if(an<asiaMax()&&fReplLeft(tid,'아시아')>0){ const mk=()=>{ const p=newForeign('아시아'); if(signForeign(tid,p.id))dropP(p.id); }; if(an)withRng(rngHash('aq2fill',tid,G.year,G.day),mk); else mk(); } } /* 12-16: a second place (asiaMax 2) draws off the main RNG */
}
/* 외국인 교체 결심(AI 판단 점검 #8): 사용자가 따질 것과 같다. 남은 교체 횟수, 가을야구 경쟁(시즌 초반이거나 7위 안), 남은 시즌, 후보와의 차이.
   - 장기 부상(45일 넘게)은 바꾼다.
   - 부진·태업: 바꾼다. 다만 8월부터 가을야구가 멀고(8위 아래) 교체 카드가 하나만 남았으면 아껴 둔다.
   - 기록은 괜찮지만 시장에 확실히 나은 후보(추정 +10 이상)가 있으면: 경쟁 중이고 교체 카드가 둘 다 남았을 때만 바꾼다(하나는 부상 대비) */
function aiFoSwap(tid,p,bad,up,q){ if(p.injOut>45)return true; const left=F_REPL_MAX-((G.sea.repl&&G.sea.repl[tid])||0); let rk=null; try{ const st=standingsNow(); rk=st.findIndex(x=>x.tid===tid)+1||null; if(rk)rk=raceEq(tid,rk); /* two leagues: 10-club scale (plan stage 4) */ }catch(e){}
  const early=G.day<=G.cal.open+60, race=early||rk==null||rk<=7, late=G.day>=KD(8,1);
  if(bad)return !(late&&!race&&left<=1); return !!(up&&q&&race&&(left>=2?fScoreBy(tid,q)>=ovr(p)+8:left>=1&&G.day<KD(7,1)&&fScoreBy(tid,q)>=ovr(p)+12)); } /* owner 11-30: AI keeps trying to upgrade imports (+8 with two swaps left, +12 with the last one before July) */
/* Check every occupied role each winter week, with one funded switch at
   most. Existing commitments and the watch-list response window survive. */
function aiForeignUpgrade(){ if(WORLD_BUILD||!foreignOpen()||period()==='season'||period()==='post')return 0; let n=0;
  for(const t of G.teams)if(t.id!==ME())n+=aiForeignUpgradeClub(t);
  n+=delegatedForeignRun('upgrade',tid=>aiForeignUpgradeClub(team(tid)))||0;
  return n;
}
function aiForeignUpgradeClub(t){
  if(WORLD_BUILD||t.id===ME()&&!delegatedForeignActive()||!foreignOpen()||period()==='season'||foOtherBid(t.id,null))return 0;
  const tid=t.id;
  if(aiRecruitOn(tid)&&!(tid===G.user&&!G.unemp))return aiImportPursue(tid);
  return withRng(rngHash('foUp',G.year,G.day,tid),()=>{
    const pair=aiWinterUpgrade(t);
    if(!pair)return 0;
    const {p,q}=pair;
    if(foCutIn(tid,q,p.id))return 0;
    foAiContest(tid,q,p.id);
    if(q.team!==tid)return 0;
    return 1;
  });
}
// Give most imports a month. A clearly weak opening roster spot can be
// reviewed after two weeks, with one change still in reserve for injuries.
// Check the same protection again when a delayed offer resolves.
function aiImportOpening(){ return G.day<=G.cal.open+30; }
function aiImportEarly(t,p){
  if(G.day<G.cal.open+14||p.fjD>G.day-14||ovr(p)>=53||
     fReplLeft(t.id)<2||planOf(t)==='tight'||spendable(t.id)-loanDebt(t.id)<1000)return false;
  const h=seasonCounts(p,G.year,'1군');
  if(!h)return true;
  return p.isP?!(h.outs>=24&&pRate(h).era<=4.0):!(h.pa>=30&&bRate(h).ops>=.800);
}
// In winter the guaranteed cost of all departed imports counts together,
// including the daily low-grade route.
function aiImportAvailable(t,p,mid,watch=false){
  const y=sponSeason();
  if(p.ftmp||p.frehab||p.injOut>0||p.fMulti>=y||p.fCtY>y||p.joinY>y||
     !watch&&aiImportPending(t.id,p.id))return false;
  if(!watch){
    if(mid&&aiImportOpening())return aiImportEarly(t,p);
    if(p.fjD>G.day-28)return false;
  }
  if(!mid){
    const free=aiCashFree(t);
    if(free<=0||G.ownership?.clubs?.[t.id]?.review)return false;
    const salary=foreignCommitSalary(p,y)||0, sunk=fDeadOf(t.id,y);
    if(salary+sunk<=free*.30)return true;
    // If the first signing is clearly below a regular, spending one guarantee
    // is defensible only when the club can keep a reserve after its loans.
    if(sunk||ovr(p)>=53)return false;
    const debt=loanDebt(t.id);
    // At the last preseason review a debt-free team can spend a little
    // more to correct a weak first signing. Still fund his entire guarantee.
    const reserve=!debt&&G.day>=KD(3,1)&&G.day<G.cal.open?1000:1500;
    return free-debt-salary>=reserve;
  }
  const h=seasonCounts(p,G.year,'1군');
  return !h||!(p.isP?h.outs>=90&&pRate(h).era<=4:h.pa>=120&&bRate(h).ops>=.800);
}

function aiImportPlan(tid,watch=false){
  if(!aiRecruitOn(tid)||tid===G.user&&!G.unemp||!foreignOpen())return null;
  const t=team(tid), mid=period()==='season', left=fReplLeft(tid);
  if(!t||!aiMarketReady(t)||!left||planOf(t)==='tight'||!watch&&foOtherBid(tid,null))return null;
  const early=mid&&!watch&&aiImportOpening();
  if(early&&(G.day<G.cal.open+14||left<2))return null;
  const all=fStayOf(tid).filter(p=>p.foreign==='용병');
  if(all.length<fMaxYB(tid)||!watch&&all.some(p=>p.fjD===G.day))return null;
  const incumbents=all.filter(p=>aiImportAvailable(t,p,mid,watch));
  if(!incumbents.length)return null;
  const race=planOf(t)==='win'||aiWinLv(t)===2||mid&&teamCtx(t).contend;
  if(mid&&left===1&&!race)return null;
  const margin=early?7:mid&&left===1?(G.day<KD(7,1)?9:7):race?4:5;
  return {incumbents,mid,left,race,margin,early};
}

// Keep evaluating candidates close to the signing threshold as scouting
// improves. The watch list cannot discover a private candidate by itself.
function aiImportWatch(tid){
  // Scout throughout adaptation. Inquiries and bids need the full review.
  const plan=aiImportPlan(tid,true);
  if(!plan)return [];
  const {incumbents,margin}=plan, day=G.day+projBack(), year=dobj(day).y;
  return (G.fmarket||[]).map(id=>G.players[id]).filter(q=>{
    if(!q||q.team!=null||q.foreign!=='용병'||q.fge||foHeld(q)||!fKnows(tid,q)||
       !aiRecruitReady(q,day,tid,year))return false;
    const estimate=fAiEst(tid,q);
    const ownLead=q.inq?.tid===tid&&G.day-q.inq.d<=14;
    const offer=plan.mid&&q.ask>fNewCap()?{...q,ask:fNewCap()}:q;
    return incumbents.some(p=>p.isP===q.isP&&estimate>=ovr(p)+(ownLead?-1:margin-2)&&
      !foreignCheck(tid,offer,p.id));
  }).map(q=>({q,s:fScoreBy(tid,q)})).sort((a,b)=>b.s-a.s||a.q.id-b.q.id)
    .slice(0,FW_AI.max).map(x=>x.q);
}

// Look at every occupied job. A negotiated player may receive rival bids
// but cannot be signed directly during the GM's response window.
function aiImportOpportunity(tid,list,negotiating=false){
  if(!list.length)return null;
  const plan=aiImportPlan(tid);
  if(!plan)return null;
  const {incumbents,mid,left,race,margin,early}=plan;
  const season=sponSeason(), day=G.day+projBack(), year=dobj(day).y, pool=[];
  for(const q of list){
    if(!q||q.team!=null||q.foreign!=='용병'||q.fge||!fKnows(tid,q)||
       !negotiating&&foHeld(q)||!aiRecruitReady(q,day,tid,year))continue;
    const estimate=aiImportGrade(tid,q);
    if(estimate>=(early?56:52))pool.push({q,estimate});
  }
  if(!pool.length)return null;
  let best=null;
  for(const old of incumbents){
    const dead=mid?0:foreignCommitSalary(old,season)||0;
    const o=ovr(old), options=pool.filter(x=>x.q.isP===old.isP&&x.estimate>=o+margin);
    if(!options.length)continue;
    const board=aiRecruitBoard(tid,old.id), base=Math.max(0,aiRecruitFit(board,old).wins);
    for(const {q,estimate} of options){
      const gain=aiRecruitFit(board,q,0,estimate).wins-base;
      if(gain<(mid&&left===1?1.25:early?1:.65))continue;
      const price=mid?Math.min(q.ask,fNewCap()):q.ask;
      if(early&&spendable(tid)-loanDebt(tid)<1000+price)continue;
      if(foreignCheck(tid,price===q.ask?q:{...q,ask:price},old.id))continue;
      const score=gain+(estimate-o)*.055-(price+dead)/Math.max(1,capOf(season))*(race?3:5);
      if(score>.2&&(!best||score>best.score||score===best.score&&q.id<best.q.id))
        best={old,q,score};
    }
  }
  return best;
}

// The regular review runs before this week's inquiries and scout finds.
// Some releases and private leads expire before next week's review. Give
// the club one follow-up the next day. Use the same full-roster checks,
// auction and GM response period as any other upgrade.
function aiImportFollow(){
  if(!aiWinOn())return;
  const leads=new Map();
  for(const id of G.fmarket||[]){
    const p=G.players[id];
    if(!p||p.foreign!=='용병'||p.team!=null||p.fge||foHeld(p))continue;
    const tid=p.inq?.d===G.day-1?p.inq.tid:
      p.fsrc==='scout'&&p.fday===G.day-1?p.fknow?.[0]:null;
    if(!aiRecruitOn(tid)||!team(tid)||!fKnows(tid,p)||aiImportWait(tid,p))continue;
    if(!leads.has(tid))leads.set(tid,[]);
    leads.get(tid).push(p);
  }
  for(const [tid,list] of leads)aiImportPursue(tid,list);
}
function aiImportPursue(tid,list){
  return withRng(rngHash('importSearch',G.day,tid),()=>{
    const target=aiImportOpportunity(tid,list||(G.fmarket||[]).map(id=>G.players[id]));
    if(!target)return 0;
    const {old,q}=target;
    if(foCutIn(tid,q,old.id))return 0;
    foAiContest(tid,q,old.id);
    return q.team===tid?1:0;
  });
}

// A rough first month is not enough to spend a replacement. Compare both
// players against the same roster, after removing the incumbent. Long injuries
// use the temporary list first (aiForeignTemp), then the best legal cover.
function aiImportReplacement(tid,p,bad,h){
  const injured=p.injOut>45;
  if(!foreignOpen()||!fReplLeft(tid)||(!injured&&(p.injOut>0||aiImportOpening()||!aiImportAvailable(team(tid),p,true))))return null;
  const board=aiRecruitBoard(tid,p.id);
  const form=bad?Math.min(0,seenDelta(team(tid),p))-(p.fBad?3:0):0;
  const old=aiRecruitFit(board,p,form);
  const list=(G.fmarket||[]).map(id=>G.players[id]).filter(q=>q&&q.team==null&&!q.fge&&
    q.foreign==='용병'&&q.isP===p.isP&&fKnows(tid,q)&&!foHeld(q));
  for(const q of aiImportOrder(tid,list,p.id,false,board)){
    if(!injured){
      // A meeting bonus or a cheap contract improves the bid, not the scouting grade.
      const estimate=aiImportGrade(tid,q), score=fScoreBy(tid,q,estimate);
      const fit=aiRecruitFit(board,q,0,estimate);
      if(score<ovr(p)+form||fit.wins<Math.max(0,old.wins)+.2)continue;
      if(!bad&&!aiFoSwap(tid,p,false,true,q)&&!aiImportRunIn(tid,p,q,h))continue;
    }
    if(!foreignCheck(tid,{...q,ask:Math.min(q.ask,fNewCap())},p.id))return q;
  }
  return null;
}

function aiForeignReview(tid){
  try{ if(aiForeignTemp(tid))return; }catch(e){} /* 시즌 안에 돌아올 부상은 교체 횟수를 쓰지 않는 부상 대체로 */
  { const a=foreignOf(tid).find(x=>x.foreign==='아시아'&&x.injOut>45); /* 아시아쿼터 장기 부상도 별도 교체권으로 바꾼다(검수 11-09c: 일반 외국인만 검토) */
    const list=a&&fReplLeft(tid,'아시아')>0?(G.fmarket||[]).map(id=>G.players[id]).filter(x=>x&&x.team==null&&x.foreign==='아시아'&&(WORLD_BUILD||!x.fge)&&fKnows(tid,x)&&!foHeld(x)&&!foreignCheck(tid,x,a.id)):[];
    const q=aiImportOrder(tid,list,a?.id)[0];
    if(q){ if(foCutIn(tid,q,a.id))return;
      if(!WORLD_BUILD){foAiContest(tid,q,a.id);return;}
      const nm=a.name; releaseForeign(a.id); if(!signForeign(tid,q.id)){ wire('외국인',`${tname(tid)}이(가) 부상 중인 아시아쿼터 ${nm}을(를) ${q.name}(으)로 교체했습니다.`,{tid,ref:q.id}); return; } } }
  if((G.sea.repl[tid]||0)>=F_REPL_MAX)return;
  for(const p of foreignOf(tid).filter(x=>x.foreign==='용병')){
    const h=seasonTotal(p,G.year,'1군');
    const ub=!(p.injOut>45)&&p.fBad?R():1; /* 예전 무작위(태업 50%) 자리: 난수 순서만 지킨다 */ const good0=!!h&&(p.isP?(h.outs>=90&&pRate(h).era<=4.0):(h.pa>=120&&bRate(h).ops>=.800));
    const bad=p.injOut>45||(p.fBad&&!good0)||(G.day>G.cal.open+40&&h&&!(p.injOut>0)&&(p.isP?(h.outs>=120&&pRate(h).era>4.9):(h.pa>=160&&bRate(h).ops<fOpsBar(p,.730)))); /* 태업 소식(fBad)은 모두에게 공개: 잘하고 있지 않으면 바꾼다 */ /* 짧게 다친 선수는 기록으로 바꾸지 않고 돌아온 뒤 다시 본다(우리 감독 요청과 같은 기준, 사용자 11-16) */
    /* 기록이 아직 나쁘지 않아도 시장에 확실히 나은 후보가 있으면 바꾼다(교체 한도 안에서) */
    let q=G.day>G.cal.open+30?(G.fmarket||[]).map(id=>G.players[id]).filter(x=>x&&x.team==null&&x.foreign==='용병'&&x.isP===p.isP&&fKnows(tid,x)&&!foHeld(x)).sort((a,b)=>fScoreBy(tid,b)-fScoreBy(tid,a))[0]:null; const good=!!h&&(p.isP?(h.outs>=90&&pRate(h).era<=4.0):(h.pa>=120&&bRate(h).ops>=.800)); /* 올해 잘하고 있는 선수는 시장에 더 좋아 보이는 후보가 있어도 바꾸지 않는다(안정화 점검: 리그 홈런 1위 외국인 타자를 5월에 내보냈다) */ const up=!bad&&!good&&q&&fScoreBy(tid,q)>ovr(p)+6;
    { const u1=bad?R():1; if((!bad||u1>=.7)&&up)R(); } /* 예전 무작위(부진 70%·더 나은 후보 10%) 자리: 난수 순서만 지킨다 */
    // Keep the original draw slots above. The leading scout score can
    // belong to an ineligible player. Try the next legal offer first.
    if(!WORLD_BUILD&&(foOtherBid(tid,null)||p.ftmp||!bad&&(p.injOut>0||p.fjD!=null&&G.day-p.fjD<21||p.fMulti>G.year||p.fCtY>G.year||foreignOf(tid).some(x=>x.foreign==='용병'&&x.fjD===G.day))))continue;
    if(aiRecruitOn(tid)){
      if(!bad&&good)continue;
      q=aiImportReplacement(tid,p,bad,h);
      if(!q)continue;
    }else if(!WORLD_BUILD&&(bad||q)&&(!q||q.fge||foreignCheck(tid,{...q,ask:Math.min(q.ask,fNewCap())},p.id)))
      q=aiImportInSeason(tid,p);
    const improve=!bad&&!good&&!!q;
    if(aiFoSwap(tid,p,bad,improve,q)||!WORLD_BUILD&&improve&&aiImportRunIn(tid,p,q,h)){ const nm=p.name; const qOk=q&&!foreignCheck(tid,Object.assign({},q,{ask:Math.min(q.ask,fNewCap())}),p.id); if(!qOk&&!bad)continue; if(!qOk&&fReplLeft(tid)<=0)continue; if(!qOk&&fCap(tid,p.id)-sum(foreignOf(tid).filter(x=>x.foreign==='용병'&&x!==p).map(fCommit))<300)continue; /* 내보낸 뒤 줄어든 총액 한도로 대체 선수를 구할 여지가 없으면 방출하지 않는다(검수 11-09zl) */ if(qOk&&foCutIn(tid,q,p.id))return; /* 우리 관찰 후보면 바로 데려가지 않고 끼어들 기한부터 */ /* 새 선수를 데려올 수 있는지 먼저 본다(검수 11-06: 보류권 후보 때문에 기존 선수만 잃음) */
      if(qOk&&!WORLD_BUILD){foAiContest(tid,q,p.id);return;}
      const before=new Set(playersOf(tid).filter(x=>x.foreign==='용병').map(x=>x.id)); releaseForeign(p.id); if(!qOk||signForeign(tid,q.id))aiForeignFill(tid); const signed=foreignOf(tid).some(x=>x.foreign==='용병'&&!before.has(x.id)); wire('외국인',signed?`${tname(tid)}이(가) 외국인 선수 ${nm}을(를) 교체했습니다.`:`${tname(tid)}이(가) 외국인 선수 ${nm}을(를) 방출했습니다.`,{tid}); return; }
  }
  if(aiRecruitOn(tid))aiImportPursue(tid);
}

