/* ===== 선수 기분과 성향 ===== */
/* 성격·기분 첫 값. 선수를 만들 때(newPlayer) 한 번 난수로 뽑는다(roll). 그 뒤 읽기(리더 고르기·분위기·면담 등)에서 빈 값을 만나면(옛 저장)
   선수 번호로 정해진 잡음(hn)으로 채운다: 읽는 순서가 난수를 소비해 결과가 호출 순서에 따라 달라지지 않게(안정화 11-14) */
function initPers(p,roll){ const g=roll?(m,sd)=>N(m,sd):(m,sd,k)=>m+hn('pers:'+k,p.id)*sd; if(p.mor==null)p.mor=clamp(Math.round(g(62,8,'mor')),35,85); if(!p.pers){ const q=(m,sd,k)=>clamp(Math.round(g(m,sd,k)),3,20); p.pers={pro:q(9.5,3.5,'pro'),amb:q(11,3.8,'amb'),loy:q(10,3.8,'loy'),temp:q(10.5,3.8,'temp')}; } /* 멘탈 좋은 선수는 드물다(사용자 11-12): 고른 분포(4~20) 대신 중간~낮음에 몰리게. 프로의식 15 이상 약 10%, 7 이하 약 25% */ }
/* 옛 저장 불러오기: 성격·리더십이 없는 선수를 정해진 값으로 한 번에 채운다(난수 소비 없음) */
function persMigrate(){ for(const p of Object.values(G.players||{})){ if(p&&(p.pers==null||p.mor==null))initPers(p); } }
/* 히든 멘탈(사용자 11-12): 성실성·야망·충성심·기질은 숫자로 보이지 않는다. 우리 선수는 감독(함께한 시간·안목), 다른 구단·아마추어는 그 지역 스카우트(실력)가 간접적으로 전한다.
   정보원이 없으면 '알 수 없음'. 추정 오차가 크면 '(불확실)' */
function mentalRead(p,k){ if(!p||!p.pers)return {t:'알 수 없음',src:'',sd:99}; const v=p.pers[k];
  let sd=99, src='';
  if(p.team===G.user&&!G.unemp){ const m=G.mgr&&G.mgr[G.user]; const kn=m?mgrKnow(m,p):0; sd=(1.6+(1-kn)*4.5)*(m?1-(((staffOff()?50:m.eye)||50)-50)/160:1.3); src=m?`${m.name} 감독과 코치진이 본 훈련 태도`:'코치진이 본 훈련 태도'; }
  else { const ref=p.team!=null?p.team:p.prospect?null:p.faFrom; let sc=null; try{ sc=ref!=null?coverOf(ref).sc:(p.prospect&&p.region?scoutOf('am',p.region):null); }catch(e){} if(sc){ sd=Math.max(3.5,8.5-(sc.skill||2)*1.0); src=`${sc.name} 스카우트가 들은 이야기`; } if(p.prospect&&p.gmSchV&&p.gmSchV.y===G.year&&p.gmSchV.t===G.user){ const s2=p.gmSchV.n>=2?2.6:3.2; if(s2<sd){ sd=s2; src="단장이 직접 만나 본 인상"; } } } /* 다른 구단 선수의 훈련 태도는 밖에서 보기 어렵다: 최고 스카우트도 오차가 크다 */
  if(sd>=99)return {t:'알 수 없음',src:'정보원 없음',sd};
  if(p.rsMind?.[k]!=null&&p.rsMind[k]===v)return {t:'보통(기본)',src:'로스터에 성격 정보 없음',sd};
  const e=v+hn('mr'+k+(src||'')+halfK(),p.id)*sd; const t=k==='temp'?(e>=15.5?'매우 예민':e>=12?'예민한 편':e>=8.5?'보통':e>=5.5?'무던한 편':'매우 무던'):k==='amb'?(e>=15.5?'매우 강함':e>=12?'강한 편':e>=8.5?'보통':e>=5.5?'약한 편':'거의 없음'):(e>=15.5?'매우 좋음':e>=12?'좋은 편':e>=8.5?'보통':e>=5.5?'아쉬운 편':'나쁨');
  return {t:t+(sd>=4?' 같음':''),src,sd}; }
/* 스카우트 성향 평(카페 11-23 날두날두맥도날두·구단주: 다른 구단 선수의 프로의식·야망·예민도·부상 빈도를 숫자 대신 스카우트 말로).
   mentalRead와 같은 정보원·오차(담당 스카우트 실력, 반기마다 바뀌는 고정 난수)를 쓴다. 부상은 체질(p.inj)에 같은 오차를 줄여 얹고, 최근 3년 실제 부상 횟수도 본다. 주 난수 불변 */
const SC_TR={pro:{'매우 좋음':'훈련장에 가장 먼저 나오는 성실한 선수라는 평','좋은 편':'성실한 편','아쉬운 편':'훈련 태도가 들쭉날쭉하다는 말이 있다','나쁨':'성실하지 않다는 평이 돈다'},
  amb:{'매우 강함':'더 큰 무대와 대우를 강하게 원한다','강한 편':'욕심이 있는 편','약한 편':'지금 자리에 만족하는 편','거의 없음':'승부욕이 거의 안 보인다'},
  temp:{'매우 예민':'작은 일에도 크게 흔들린다는 평','예민한 편':'예민한 편','무던한 편':'무던한 편','매우 무던':'어떤 상황에도 흔들리지 않는다'}};
function scoutTraitRead(p){ if(!p)return null; initPers(p); const r=mentalRead(p,'pro'); if(r.sd>=99)return null;
  const L=[]; for(const k of ['pro','amb','temp']){ const t=SC_TR[k][mentalRead(p,k).t.replace(' 같음','')]; if(t)L.push({k,t}); }
  const y0=G.year-2, nI=(p.injHist||[]).filter(h=>(h.y??G.year)>=y0).length, e=(p.inj||0)+hn('mrinj'+r.src+halfK(),p.id)*r.sd/60+Math.max(0,nI-1)*.04;
  const it=e>=.3?'부상이 잦은 체질이라는 평':e>=.2?'잔부상이 있는 편':e<=.08?'몸이 튼튼하다는 평':''; if(it)L.push({k:'inj',t:it});
  return {src:r.src,conf:r.sd<=4?'높음':r.sd<=6.5?'보통':'낮음',L,txt:L.length?L.map(x=>x.t).join(' · '):'눈에 띄는 성향은 없다는 평'}; }
function mentalSum(p){ const r=mentalRead(p,'pro'), t=mentalRead(p,'temp'); if(r.sd>=99)return '성향 정보 없음'; const a=mentalRead(p,'amb'); return `${r.src}: 프로의식 ${r.t} · 야망 ${a.t} · 예민도 ${t.t}`; }
const moodLabel=m=>m>=80?'매우 좋음':m>=65?'좋음':m>=45?'보통':m>=30?'불만':'매우 불만';
const moodClass=m=>m>=65?'good':m>=45?'':m>=30?'warn':'bad';
/* 출전 약속: 약속한 날의 출전량(타석·아웃·경기)을 기준으로 저장하고, 그 뒤 늘어난 만큼으로 판정한다(약속 전 기록은 세지 않는다) */
function playPromNow(p,y=G.year,tid=p.team){ const h=seasonTotalT(p,y,'1군',tid)||{}; return {y,tid,pa:h.pa||0,outs:h.outs||0,g:h.g||0}; }
function mkPromise(p,days){if(p.promise&&(p.promise.tid??p.team)===p.team)return p.promise;const n=p.playPromN=(p.playPromN||0)+1;return {until:G.day+(days||30),b:playPromNow(p),tid:p.team,d:G.day,n};}
/* 옛 기준은 시즌 전체 합계였다. 약속 구단 밖의 확정 기록만 빼 같은 구단 기준으로 복원한다. */
function playPromBase(p,P){const b={...P.b},tid=P.tid??p.team,y=Number.isInteger(b.y)?b.y:G.year;if(b.tid==null){const all=seasonTotal(p,y,'1군')||{},here=playPromNow(p,y,tid);for(const k of ['pa','outs','g'])b[k]=Math.max(0,(b[k]||0)-Math.max(0,(all[k]||0)-here[k]));b.tid=tid;}b.y=y;return b;}
function playPromKept(p,P=p.promise){if(!P||(P.tid??p.team)!==p.team)return false;if(!P.b)return isRegular(p);const b=playPromBase(p,P),n={pa:0,outs:0,g:0};for(const h of p.hist||[])if(h.y>=b.y&&h.y<=G.year&&!h.y2&&h.lvl==='1군'&&h.t===b.tid)for(const k of ['pa','outs','g'])n[k]+=h[k]||0;return p.isP?((n.outs-b.outs)>=15||(n.g-b.g)>=4):(n.pa-b.pa)>=25;}
/* cafe 12-18 (냐옹지마): playing-time waiting counts only days the player could play. ptRet = the latest day (after `from`, up to today) his waiting
   clock restarted: discharge, back from injury or long rehab, back from the national team or a dispatch, joining a club, and the day after a
   promise holder was last out (P.ab, marked daily). Same rule for every club; reads stored data only (no RNG); off during the world build. */
const PT_GRACE=14;
function ptOut(p){ return p.injOut>0||!!p.frehab||p.fLeave>G.day||milServing(p)||isAway(p); }
function ptRet(p,from=-1e9){ if(!p||WORLD_BUILD)return null; let r=null; const f=x=>{ if(Number.isFinite(x)&&x>from&&x<=G.day&&(r==null||x>r))r=x; };
  const m=milPeriod(p); if(m)f(m.until); for(const h of p.injHist||[])if(h&&h.bk!=null)f(h.bk); if(p.ntFrom!=null)f(p.ntAway); if(p.sisFlAway)f(p.sisFlAway.until); f(p.mvD);
  const P=p.promise; if(P&&P.ab!=null)f(P.ab+1); return r; }
/* the first PT_GRACE days back are not counted as waiting (no new discontent) */
function ptGrace(p){ const r=ptRet(p); return r!=null&&G.day<r+PT_GRACE; }
/* a promise restarts its own length (30 days, squad-status 18) from the day he was back; idempotent (max) */
function playPromRestart(p,P=p&&p.promise){ if(!P||!Number.isFinite(P.until))return; const len=P.sq?SQ_PT_D:30, r=ptRet(p,P.d??(P.until-len)); if(r!=null&&P.until<r+len)P.until=r+len; }
function playPromiseFix(p0){for(const p of p0?[p0]:Object.values(G.players||{})){if(p.sqD&&p.sqU&&p.team!=null&&p.sqU.tid!==p.team)delete p.sqD; /* 12-18: discontent built at a former club does not follow him (old saves) */const P=p.promise;if(!P)continue;if(P.tid==null)P.tid=p.team;if(p.team==null||P.tid!==p.team){delete p.promise;delete p.pdProm;continue;}if(P.b&&P.b.tid==null)P.b=playPromBase(p,P);if(P.n==null)P.n=(p.playPromN||0)+1;p.playPromN=Math.max(p.playPromN||0,P.n);playPromRestart(p,P);}}
function playPromFinish(p,kept){const P=p.promise;if(!P)return 0;const tid=P.tid??p.team,d=kept?5:-12;p.playPromLast={d:G.day,tid,kept,until:P.until,n:P.n};try{relPlGm(p,tid,kept?'kpt':'brp',kept?12:-12);}catch(e){}try{morLog(p,'prom',d,'club:'+tid);if(kept)pdPromKept(p);else pdPromBroken(p);}catch(e){}delete p.promise;if(tid===G.user&&!G.unemp){if(kept)note('면담',`${p.name}: 감독님께 말씀해 주셔서 기회를 얻었습니다. 감사합니다.`,p.id);else stop('면담',`${p.name}이(가) ${P.sq?'약속한 기간 안에':'한 달이 지나도'} 기회를 얻지 못해 실망했습니다. 감독은 다른 선수를 기용하고 있습니다.`,p.id);}return d;}
/* 실제 출전이 늘어난 날 이행한다. 조회에서는 기분·약속·난수를 바꾸지 않는다. */
function playPromiseTick(){playPromiseFix();for(const p of Object.values(G.players||{})){if(p.promise&&playPromKept(p))p.mor=clamp((p.mor??60)+playPromFinish(p,true),0,100);if(p.promise&&!WORLD_BUILD&&ptOut(p))p.promise.ab=G.day; /* 12-18: a day he could not play */}}
function isRegular(p){ if(p.team==null)return false; const d=depth(p.team); return [...d.start,...d.sp,...d.pen.slice(0,4)].some(x=>x.id===p.id); }
function playedReg(p){ if(p.team==null)return false; const r=G.sea&&G.sea.rec[p.team]; const g=r?r.w+r.l+(r.t||0):0; if(g<10)return false; const h=seasonTotalT(p,G.year,'1군',p.team); if(!h)return false;
  return p.isP?((h.gs||0)>=g/7||(h.g||0)>=g/3):(h.pa||0)>=g*2.5; }
/* 팀 안에서의 역할 한 줄: 감독 배치(depth)와 능력 성향으로 */
function squadRole(p){ if(!p||p.team==null||p.prospect)return ''; if(p.mil&&p.mil.from<=G.day&&p.mil.until>G.day)return '군 복무 중'; if(p.injOut>0)return `부상 회복 중(${p.injOut}일)`; if(isAway(p))return '국가대표 차출 중';
  let d=null; try{ d=depth(p.team); }catch(e){ return ''; } const has=L=>L.some(x=>x.id===p.id);
  if(p.isP){ const i=d.sp.findIndex(x=>x.id===p.id); if(i>=0)return `${i+1}선발`; const j=d.pen.findIndex(x=>x.id===p.id); if(j===0)return '마무리'; if(j>0&&j<=3)return '필승조'; if(j>3){ const b=bproleOf(p.team,p); return b==='lr'?'롱릴리프':b==='mr'?'추격조':p.r.sta>=55?'롱릴리프':'추격조'; } return p.age<=24?'2군 육성(투수)':'2군 대기(투수)'; }
  if(has(d.start)){ const k=Object.keys(d.ln).find(k=>d.ln[k].id===p.id); return `주전 ${POSK[k]||posLabel(p)}`; } /* 실제 라인업 자리로(검수 11-09zi) */
  if(has(d.bench)){ if(p.pos==='C')return '백업 포수'; const r=p.r; const t=[[r.pow,'장타 대타 후보'],[r.con,'컨택 대타'],[r.spd,'대주자 요원'],[r.def,'수비 강화 요원']].sort((a,b)=>b[0]-a[0])[0]; return t[0]>=55?t[1]:`백업 ${posLabel(p)}`; }
  return p.age<=24?'2군 육성':'2군 대기'; }
/* 올해 1군 출전이 없는 선수를 왜 데리고 있는지(시즌 10경기 이후) */
function keepWhy(p){ if(!p||p.team==null||p.prospect)return ''; const per=period(); if(!(per==='season'||per==='post'))return ''; const r=G.sea.rec[p.team]; if(!r||r.w+r.l<10)return ''; const h=seasonTotal(p,G.year,'1군'); if(h&&((h.pa||0)+(h.outs||0)))return '';
  if(p.mil&&p.mil.from<=G.day&&p.mil.until>G.day)return '군 복무 중입니다. 전역하면 다시 전력에 들어옵니다.';
  if(p.injOut>0)return `부상으로 빠져 있습니다(복귀까지 ${p.injOut}일).`;
  if(p.hold)return '연봉 미계약으로 계약할 때까지 훈련·경기(퓨처스 포함)에 나설 수 없습니다.';
  if(p.age<=24&&(p.pot||0)-ovr(p)>=6)return '성장 여지가 커서 2군에서 출전 시간을 받으며 키우는 중입니다.';
  if(p.pos==='C'&&!p.isP)return '포수 부상에 대비한 셋째 포수입니다.';
  if(p.sal>=300)return `계약(연봉 ${money(p.sal)})이 남아 있어 쉽게 정리하기 어렵습니다. 반등을 기다리거나 트레이드를 검토할 수 있습니다.`;
  return '1군 자리가 막혀 있습니다. 부상 대비 자원이지만, 트레이드·방출 후보로 검토할 수 있습니다.'; }
/* 기분과 출전 기회 만족은 다르다: 기회 만족은 기대(주전급·나이)와 실제 기용으로만 본다 */
function oppSat(p){ if(!p||p.team==null||p.prospect)return null; const per=period(); if(!(per==='season'||per==='post'))return null; const reg=isRegular(p)||playedReg(p); const star=ovr(p)>=55||p.sal>=500; const m=p.mor??60; let lv,why;
  if(p.promise&&playPromKept(p)){lv='만족';why='약속한 출전 기회를 받았습니다';}else if(p.promise){ lv='기다리는 중'; why='약속한 출전 기회를 기다립니다'; } else if(!healthy(p)||isAway(p)){ lv='보류'; why=isAway(p)?'국가대표 차출로 빠져 있어 기회를 따지지 않습니다':'부상·징계로 빠져 있어 기회를 따지지 않습니다'; } else if(sqOn()&&sqShare(p)!=null){ const S=sqSat(p), w=sqWhy(p); lv=S.v<=-2?'불만':S.v===-1?'아쉬움':'만족'; why=(w||(lv==='만족'?(reg?'원하는 만큼 뛰고 있습니다':'지금 위치를 받아들이고 있습니다'):'기대만큼 뛰지 못하고 있습니다')).replace(/[.]$/,''); } /* 12-06p: same model as the squad status view */ else if(star&&!reg){ lv='불만'; why='주전을 기대하는데 주전이 아닙니다'; } else if(!reg&&p.age>=27){ lv='아쉬움'; why='나이가 있어 1군 기회를 더 원합니다'; } else { lv='만족'; why=reg?'원하는 만큼 뛰고 있습니다':'지금 위치를 받아들이고 있습니다'; }
  const gap=lv==='만족'&&m<45?'기분이 나쁜 이유는 출전 기회가 아닙니다(위 이유 참고).':(lv==='불만'||lv==='아쉬움')&&m>=65?'지금 기분은 좋지만 기회가 계속 없으면 떨어집니다.':''; return {lv,why,gap}; }
function moraleWhy(p){
  const per=period(); const live=per==='season'||per==='post';
  const reg=!live||isRegular(p)||playedReg(p); const star=ovr(p)>=55||p.sal>=500;
  if(p.promise)return playPromKept(p)?'약속한 출전 기회를 받았습니다.':'건의해 주신 출전 기회를 기다리고 있습니다.';
  const ok=healthy(p)&&!isAway(p);
  const sq=live&&ok&&sqOn(); if(sq){ const d=sqDef(p), k=sqOf(p); if(d!=null&&d>.1&&k)return sqDefK(p)==='dev'?'주전 경쟁에서 밀려 있다는 건 압니다. 2군에서라도 꾸준히 뛰고 싶습니다.':`${SQ_L[k]} 선수로서 기대만큼 뛰지 못해 답답합니다.`; } /* squad status (30b_squad_status); 12-06p: the realistic expectation replaces the star/age rule while it runs */
  if(star&&!reg&&ok&&!sq)return '주전으로 뛰지 못해 답답합니다.';
  if(!reg&&p.age>=27&&ok&&!sq)return '나이가 있어서 더 많은 기회가 필요합니다.';
  const r=G.sea.rec[p.team]; if(r&&r.w+r.l>20&&r.w/(r.w+r.l)<.44)return '팀 성적이 좋지 않아 분위기가 무겁습니다.';
  if(!p.foreign&&!p.faC&&p.svc>=faSvc(p)-1)return 'FA를 앞두고 미래가 신경 쓰입니다.';
  if(p.mor>=65)return '요즘 야구가 즐겁습니다.';
  return '특별한 고민은 없습니다.';
}
/* 감독의 투수 보직 결정: 부진한 선발은 불펜으로, 잘 던지는 불펜은 선발 기회. 매주 다시 본다 */
function roleWeek(){ if(period()!=='season')return; const y=G.year;
  for(const t of G.teams){ const m=mgrFx(t.id); const thr=rpThr(t.id); const before=new Set(playersOf(t.id).filter(p=>p.isP&&(p.roleW??p.role)==='SP').map(p=>p.id)); /* 화면에서 depth()를 불러 보직이 미리 바뀌어도 지난주 기준으로 비교(검수 11-07) */
    for(const p of playersOf(t.id)){ if(!p.isP)continue; p.rAdj=(p.rAdj||0)*.85; const h=seasonTotal(p,y,'1군'); if(!h||!h.outs)continue; const era=h.er*27/h.outs;
      if(p.role==='SP'&&(h.gs||0)>=5&&era>=6.2)p.rAdj=Math.min(p.rAdj,-7);
      else if(p.role==='RP'&&(h.g||0)>=12&&h.outs>=60&&era<=2.6&&p.r.sta>=thr-9)p.rAdj=Math.max(p.rAdj,6); }
    if(t.id!==G.user||G.unemp||!m)continue; roleSync(t.id); const after=playersOf(t.id).filter(p=>p.isP&&p.role==='SP'); const up=after.filter(p=>!before.has(p.id)&&before.size), down=[...before].map(id=>G.players[id]).filter(p=>p&&p.team===t.id&&p.role==='RP'&&healthy(p)); for(const p of playersOf(t.id))if(p.isP)p.roleW=p.role;
    if(up.length||down.length){ const ln=[...up.map(p=>`${p.name}: 불펜 → 선발`),...down.map(p=>`${p.name}: 선발 → 불펜`)];
      mail('감독실',`투수 보직 변경 (${ln.length}명)`,`${m.name} 감독: 이번 주부터 선발진을 바꿉니다.\n\n${ln.join('\n')}\n\n체력과 최근 투구 내용을 보고 정했습니다. 내용이 바뀌면 다시 조정합니다.`,{kind:'감독'}); } } }
function moraleWeek(){
  try{captainReconcileAll(false,true,!!(G.cal&&G.cal.camp&&period()==='pre'&&G.day<G.cal.camp));}catch(e){} /* review 12-05: a new game fills empty captaincies in January; stay silent until the camp vote (campStart) announces the real election */
  const per=period();
  for(const t of G.teams){
    const d=depth(t.id); const reg=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id));
    const st=G.sea.rec[t.id]; const wp=(st.w+st.l)?st.w/(st.w+st.l):.5; const m=G.mgr[t.id]; const disc=staffOff()?50:m?m.disc:45; /* 12-16 staff off: average manager */
    const cap=captainOf(t.id); /* 주장 효과는 모든 구단(사용자 11-13) */ const capB=cap&&healthy(cap)?((cap.pers&&cap.pers.pro)||10)>=14?.4:.2:0;
    const hcC=G.coach&&coachesWork(t.id).hc; const comB=staffOff()?0:hcC?(cAb(hcC).com-50)/80:-.1; /* 수석코치 소통: 주에 ±0.3 안팎 */ const gmK=G.rels&&relPlOn()?relGmKeyC(t.id):null; /* 12-03: feelings about the club's GM (84c) */
    for(const p of playersOf(t.id)){ initPers(p); const cb=captainAvailable(p,t.id)?capB:0;let dd=cb+comB; const star=ovr(p)>=55||p.sal>=500; const r=reg.has(p.id)||(per==='season'&&playedReg(p)); const MP={}; if(cb){MP.cap=cb;MP.capSrc={id:cap.id,n:cap.name,t:t.id,d:G.day,acting:team(t.id).cap!==cap.id};} if(comB)MP.hc=Math.round(comB*100)/100; if(gmK){ const gv=relMoodWk(p,gmK); if(gv){ dd+=gv; MP.gm=gv; } } /* 이번 주에 실제로 더한 몫(기분 이유 목록, 30_chemistry) */
      if(per==='season'){ let a=0; if(sqOn())a=sqMoodPt(p); /* squad status vs actual playing time (30b_squad_status) */ else if(star&&!r&&healthy(p))a=-3*(p.pers.temp>=14?1.3:1); else if(!r&&healthy(p)&&p.age>=27&&ovr(p)>=46)a=-1; else if(r)a=1; const b=wp>.56?1:wp<.44?-1:0; dd+=a+b; if(a)MP.pt=a; if(b)MP.res=b; const bv=bondMoodWk(p); if(bv){ dd+=bv; MP.bd=bv; } /* 동기·선후배·스승 on the club (84d) */ }
      if(Object.keys(MP).length)p.morP=MP; else delete p.morP;
      if(p.promise&&playPromKept(p))dd+=playPromFinish(p,true);
      if(p.promise)playPromRestart(p); /* 12-18: the waiting clock restarts the day he is back (discharge, injury, dispatch) */
      if(p.promise&&G.day>=p.promise.until&&!healthy(p)&&per==='season'){ p.promise.until=G.day+Math.min(30,Math.max(7,p.injOut||7)); p.promise.inj=(p.promise.inj||0)+1; } /* 아직 채우지 못한 약속만 부상으로 평가를 미룬다 */
      if(p.promise&&G.day>=p.promise.until&&per!=='season'){ p.promise.until=G.day+30; p.promise.off=1; } /* 경기가 없는 기간은 약속 기한에서 빼고 시즌 경기로 평가한다 */
      if(p.promise&&G.day>=p.promise.until)dd+=playPromFinish(p,false);
      const tgt=60+(disc-50)/8; p.mor=clamp(p.mor+dd+(tgt-p.mor)*(per==='season'?.08:.03),0,100); /* 비시즌에는 기분이 천천히 평소로 돌아온다(카페 11-09: 시즌 끝 100이 개막 때 60이 되던 문제). 시즌 중에는 그대로 */
      if(t.id===G.user)requestCheck(p);
    }
  }
  try{ chemWeek(); }catch(e){} /* 팀 분위기(30_chemistry): 모든 구단 같은 식 */
}
/* 출전 시간 때문에 생긴 불만인가(주전에서 밀린 스타·고참) */
function ptWhyP(p){ const per=period(); if(per!=='season'&&per!=='post')return false; if(p.promise)return false; const reg=isRegular(p)||playedReg(p); if(reg||!healthy(p)||isAway(p))return false; if(sqOn()&&p.team!=null){ const d=sqDef(p); if(d==null||d<=SQ_D0||sqDefK(p)==='dev')return false; } /* 12-06p: only a real shortfall against his (realistic) expectation */ return ovr(p)>=55||p.sal>=500||p.age>=27; }
const teamGP=tid=>{ const r=G.sea&&G.sea.rec&&G.sea.rec[tid]; return r?r.w+r.l+(r.t||0):0; };
function requestCheck(p){
  if(p.mor>=34||(p.reqDay!=null&&p.reqDay>G.day-45))return;
  /* 출전 시간 불만은 시즌 100경기가 지나야 말이 나오고, 단장이 아니라 감독에게 먼저 간다(25_gm_events의 pt: 감독과 갈등 기사 → 단장 후속 조치) */
  if(ptWhyP(p)){if(G.unemp||teamGP(p.team)<100||(p.ptDay>G.day-60)||(G.ptLast!=null&&G.day-G.ptLast<30)||evOpen().some(e=>e.k==='pt'))return;try{if(EVH.pt.make(p)){p.reqDay=G.day;G.ptLast=G.day;}}catch(e){}return;} /* 실제 면담·결정이 생긴 뒤에만 재발 방지 기간을 시작한다. */
  p.reqDay=G.day; const why=moraleWhy(p);
  if(p.mor<22&&p.pers.amb>=13&&!p.listed&&!p.foreign&&p.pers.temp>=13&&R()<.5)prLeak('p',p);
  if(p.mor<22&&p.pers.amb>=13&&!p.listed&&!p.foreign&&postTradeRisk(p)<2){ p.treq={day:G.day}; } /* 12-06d review (parity): only the formal demand (pdDemand, every club) marks wants-out; this request exists for the user club only */ if(p.mor<22&&p.pers.amb>=13&&!p.listed&&!p.foreign) mail(p.name,'트레이드 요청',`${why} 이대로라면 다른 팀에서 뛰고 싶습니다. 트레이드를 요청드립니다.`,{imp:true,ref:p.id,face:p.id,kind:'선수',acts:[{l:'트레이드 명단에 올리기',a:'listP',v:p.id},{l:'남아 달라고 설득',a:'keepP',v:p.id},{l:'선수 보기',a:'player',v:p.id}]});
  else mail(p.name,'면담 요청',`${why} 단장님과 이야기하고 싶습니다.`,{imp:true,ref:p.id,face:p.id,kind:'선수',acts:[{l:'면담하기',a:'player',v:p.id},...(!isRegular(p)&&healthy(p)?[{l:'감독에게 기용 건의',a:'meetOpen',v:`mgr|use:${p.id}`}]:[])]});
}
const TALK={praise:'칭찬하기',push:'분발 촉구',promise:'출전 기회 건의',futreq:'2군 주전 기용 요청',contract:'계약 이야기',ask:'고민 묻기'};
/* 감독과의 대화: 단장이 자주 묻고, 감독이 현황과 원하는 보강을 말한다 */
function mgrForeignAvailable(p){ if(!p||p.team!=null||p.foreign!=='용병'||!foreignOpen()||!fKnows(G.user,p))return false; const ask=period()==='season'?Math.min(p.ask,fNewCap()):p.ask; return !foreignCheck(G.user,ask===p.ask?p:{...p,ask}); }
function mgrWantForeign(){ const m=G.mgr[G.user]; if(!m||m.interim||G.unemp)return null; const rk=slotRanks(G.user); const f=fStayOf(G.user).filter(p=>p.foreign==='용병'); const fp=f.filter(p=>p.isP).length, fb=f.length-fp;
  const fieldW=PSLOTS.filter(k=>k!=='SP'&&k!=='RP').sort((a,b)=>rk[b].rank-rk[a].rank)[0];
  let want; if(f.length>=fMaxYB(G.user))want=null; else if(fp<2&&(rk.SP.rank>=4||fp===0))want={isP:true,k:'SP'}; else if(fb<1||rk[fieldW].rank>=6)want={isP:false,k:fieldW}; else want={isP:true,k:rk.RP.rank>rk.SP.rank?'RP':'SP'};
  if(!want)return {want:null,txt:`일반 외국인 ${fMaxYB(G.user)}자리는 다 찼습니다. 지금 선수들로 가겠습니다.`};
  if(!foreignOpen())return {want:null,txt:'지금은 외국인 영입·등록 기간이 아닙니다. 다음 시장에서 필요한 자리를 다시 의논하겠습니다.'};
  if(period()==='season'&&fReplLeft(G.user,'용병')<=0)return {want:null,txt:'일반 외국인 교체 횟수를 다 써 이번 시즌은 새로 등록할 수 없습니다. 지금 선수들로 가겠습니다.'};
  const blocked=rosterN(G.user)-(foreignOf(G.user).length-fStayOf(G.user).length)>=ROSTER_MAX?'선수단 정원이 차 있어 먼저 자리를 비워야 영입할 수 있습니다. ':'';
  const style=want.isP?(m.pen>=60&&want.k==='RP'?'구위로 윽박지르는 불펜':m.arm>=60?'이닝을 길게 먹어 주는 선발':'제구가 되는 선발'):(m.small>=60?'출루와 주루가 되는 타자':'담장을 넘길 수 있는 거포');
  want.style=style; return {want,blocked,txt:blocked+(want.isP?`${SLOTK[want.k]}이(가) 급합니다. ${style}이면 좋겠습니다. 우리 ${SLOTK[want.k]}은(는) 리그 ${rk[want.k].rank}위입니다.`:`${SLOTK[want.k]} 쪽 타자를 원합니다. ${style}이면 좋겠습니다. 지금 우리 ${SLOTK[want.k]}은(는) 리그 ${rk[want.k].rank}위입니다.`)}; }
function mgrFitF(p,W){ if(!W||!W.want||!p)return false; if(W.want.isP!==!!p.isP)return false; if(p.isP)return W.want.k==='SP'?isSPr(p):true; return p.pos===W.want.k||(W.want.k==='DH'&&['1B','LF','RF'].includes(p.pos))||subsOf(p).includes(W.want.k); }
/* 감독은 직접 본 만큼만 안다. 우리 선수는 함께 지낸 날·1군 출장으로 알아 가고, 외국인 후보는 영상과 스카우트 보고서뿐이다.
   안목이 낮거나 아직 못 본 선수일수록 판단이 빗나가고, 스카우트와 다르게 볼 때도 있다 */
function mgrKnow(m,p){ if(!m||!p)return 0; if(p.team==null)return 0; if(p.team!==G.user)return .35; const days=m.hD==null?999:G.day-m.hD; const h=seasonTotal(p,G.year,'1군'), h0=seasonTotal(p,G.year-1,'1군');
  const g=(h?(p.isP?h.outs/90:h.pa/150):0)+(m.hD==null&&h0?(p.isP?h0.outs/120:h0.pa/200):0); return clamp(.15+clamp(days/120,0,1)*.45+g*.4,0,1); }
function mgrEst(m,p){ const k=mgrKnow(m,p); const sd=(2+(85-(m.eye||50))/6)*(1.1-k*.7); const base=p.foreign&&p.team==null?(()=>{ const f=fScout(p); return f.raw??ovr(p); })():ovr(p); return base+hn('me'+(m.id||'')+halfK(),p.id)*sd; }
const mgrFresh=m=>m&&m.hD!=null&&G.day-m.hD<45&&!(period()==='season'||period()==='post'); /* 부임한 지 얼마 안 됐고 아직 경기를 못 봤다 */
function mgrTalk(topic){ const m=G.mgr[G.user]; if(!m||m.interim)return {a:'감독이 없습니다.'}; mgrAttr(m); const nm=m.name; let a='';const memory=mvMemory(m),key=mvDialogueKey(m,topic),previous=memory.last[topic],cached=previous&&previous.d===G.day&&previous.key===key;
  if(!['now','foreign','need','young',...MV_DETAIL_TOPICS].includes(topic))return {a:'지금은 그 화제에 답할 수 없습니다.'};
  if(cached)a=previous.a;
  else if(topic==='now'){ a=mgrNowTalk(m); }
  else if(MV_DETAIL_TOPICS.includes(topic)){a=mvDetailed(m,topic);}
  else if(topic==='foreign'){ const W=mgrWantForeign(); a=W?W.txt:''; G.mgrWant=W&&W.want&&!W.blocked?{y:G.year,tid:G.user,mid:m.id,day:G.day,...W.want}:null;
    const L=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>mgrForeignAvailable(p)&&mgrFitF(p,W)).sort((x,y)=>{ const v=r=>(r.ofp??r.cur+6)+r.cur*.2; return v(scoutReport(y))-v(scoutReport(x)); }).slice(0,3);
    if(L.length)a+=` 시장에서 눈에 띄는 건 ${L.map(p=>`${p.name}(${posLabel(p)}, ${p.nat||''})`).join(', ')} 정도입니다.`; }
  else if(topic==='need'){ const R=slotRanks(G.user); const k=PSLOTS.filter(x=>x!=='DH').sort((x,y)=>R[y].rank-R[x].rank)[0]; const d=depth(G.user); const cur=k==='SP'?d.sp[4]:k==='RP'?d.pen[3]:d.ln[k];
    const ce=cur?mgrEst(m,cur):null; const cv=ce==null?'':ce>=ovr(cur)+3?' 그래도 저는 좀 더 해 줄 선수라고 봅니다':ce<=ovr(cur)-3?' 제가 보기엔 그 이상은 어렵습니다':'';
    a=`${mgrFresh(m)?'아직 선수들을 다 보지는 못했지만 기록상으로는 ':''}${SLOTK[k]}입니다. 리그 ${R[k].rank}위${cur?`이고 지금은 ${cur.name}이(가) 맡고 있습니다${cv?'.'+cv:''}`:''}. \n\n${mvNeedOpinion(m,k)}`; }
  else if(topic==='young'){ /* 감독 눈으로 본 지금 실력 + 2군 보고서의 성장 여지. 성향(젊은 선수 선호)에 따라 고르는 기준도 다르다 */ const ys=playersOf(G.user).filter(p=>!p.foreign&&p.age<=24).map(p=>{ const rp=scoutReport(p); const e=mgrEst(m,p); return {p,rp,s:e+((rp.ofp||e)-e)*(m.youth>=60?.6:.3)}; }).sort((x,y)=>y.s-x.s).slice(0,3);
    const up=x=>{ const h=seasonTotal(x.p,G.year,'1군'); return !!(h&&(x.p.isP?h.outs>=45:h.pa>=60)); }; const inU=ys.filter(up), outU=ys.filter(x=>!up(x));
    a=mgrFresh(m)&&ys.length?`아직 캠프 전이라 어린 선수들을 직접 보지 못했습니다. 2군 감독 보고로는 ${ys.slice(0,2).map(x=>x.p.name).join(', ')}이(가) 좋다고 합니다. 캠프에서 보고 다시 말씀드리겠습니다.`:ys.length?`눈여겨보는 선수는 ${ys.map(x=>`${x.p.name}(${posLabel(x.p)}, ${x.p.age}세)`).join(', ')}입니다.${inU.length?` ${inU.map(x=>x.p.name).join(', ')}은(는) 이미 1군에서 자리를 잡아 가고 있습니다.`:''}${outU.length?` ${outU.map(x=>x.p.name).join(', ')}은(는) ${m.youth>=60?'기회를 더 주고 싶습니다.':'아직 1군에서 쓰기엔 이릅니다.'}`:''}`:'당장 1군에 올릴 만한 젊은 선수는 안 보입니다.'; }
  if(!cached){if(topic==='young'&&!mgrFresh(m))a+='\n\n'+mvYoungOpinion(m);if(topic==='foreign')a=mvWrap(m,topic,a);memory.last[topic]={d:G.day,key:mvDialogueKey(m,topic),a};} /* 같은 날 같은 사실은 다시 조립하지 않고, 선수 상태가 바뀌면 새로 답한다 */
  const wk=Math.floor(G.day/7); let warm=false; if(G.mgrTalkW!==wk){ G.mgrTalkW=wk; m.rel=clamp(m.rel+1,0,100); warm=true; }
  (G.mgrChat=G.mgrChat||[]).unshift({d:G.day,t:topic,a:a.replace(/^/,'')}); if(G.mgrChat.length>8)G.mgrChat.length=8; return {a:`${nm} 감독: "${a}"`,warm}; }
/* 감독이 보는 외국인 후보 한 명: 원하는 유형과 맞는지 + 감독 눈으로 본 실력 + 감독 성향 */
function mgrOnForeign(p,short){ const m=G.mgr[G.user]; if(!m||!p)return '...'; mgrAttr(m); const W=mgrWantForeign(); const fit=mgrFitF(p,W);
  const f=fScout(p); const est=mgrEst(m,p); const scv=f.raw??est; const dif=est-scv; /* 감독은 외국인 후보를 직접 본 적이 없다: 영상과 스카우트 보고서(종합 추정)에 자기 눈을 얹는다 */
  const src=f.n<=0?'영상 몇 개와 에이전트 자료만 봐서 장담은 못 합니다. ':f.n===1?'영상과 스카우트 보고서로만 봤습니다. ':''; const opin=Math.abs(dif)>=3?(dif>0?' 스카우트 평가보다 저는 좀 더 높게 봅니다.':' 스카우트 평가만큼 좋아 보이지는 않습니다.'):''; const lv=est>=63?'1군에서 바로 통할 실력입니다':est>=57?'쓸 만한 선수입니다':est>=52?'우리 리그에서 버틸지 반반입니다':'우리 팀에 큰 도움은 안 될 것 같습니다';
  const tyk=mgrType(m).k; const sty=!p.isP&&(tyk==='dfn'||tyk==='combo_d')?(p.r.def>=58?' 수비가 돼서 좋습니다.':' 수비가 불안해서 걱정입니다.'):!p.isP&&(tyk==='big'||tyk==='bat'||tyk==='combo_o')?(p.r.pow>=60?' 한 방이 있어서 마음에 듭니다.':''):p.isP&&tyk==='pen_all'&&!isSPr(p)?' 불펜이 두꺼워지는 건 환영입니다.':p.isP&&(tyk==='sp_care')&&isSPr(p)?' 긴 이닝 막아 줄 선발이면 좋겠습니다.':'';
  const good=est>=57, bad=est<52; const need=W&&W.want?(W.want.isP?(W.want.k==='SP'?'선발':'불펜'):SLOTK[W.want.k]||W.want.k):'';
  /* 원하는 유형인지(자리)와 실력 판단을 한 문장으로 잇는다: 둘이 엇갈리면 '그런데'로 이유를 붙인다 */
  const head=!need?lv+'.':fit?(good?`딱 제가 원하던 ${need} 유형이고, ${lv}.`:bad?`${need} 유형이라 자리는 맞는데, 실력이 아쉽습니다. ${lv}.`:`${need} 유형이라 자리는 맞습니다. 다만 ${lv}.`)
    :(good?`제가 급하다고 보는 자리는 ${need} 쪽이라 우선순위는 아닙니다. 그래도 ${lv}.`:`제가 급하다고 보는 자리는 ${need} 쪽입니다. 이 선수는 자리도 안 맞고, ${lv}.`);
  const age=p.age>=34?' 다만 나이가 있어서 한 시즌을 버틸지 걱정입니다.':p.age<=26?' 젊어서 적응만 하면 더 좋아질 수 있습니다.':'';
  return short?`${fit?'원하던 유형, ':''}${lv}`:`${src}${head}${sty}${opin}${age}\n\n${mvForeignView(m,p,fit)}`; }
/* 면담 제한: 고민 묻기(상태 확인)는 언제든, 칭찬·분발 촉구는 함께 한 주에 한 번, 출전 건의·계약 이야기는 각자 한 주에 한 번 */
const TALK_MOR_CAP=85;
/* Routine conversations may restore mood, but cannot manufacture perfect morale. */
const talkMoraleLimit=(p,d)=>d>0?Math.max(0,Math.min(d,TALK_MOR_CAP-(p.mor??60))):d;
const TALK_GRP={praise:'pp',push:'pp',promise:'promise',futreq:'futreq',contract:'contract',ask:null};
const TALK_GRPL={pp:'칭찬·분발 촉구',promise:'출전 기회 건의',futreq:'2군 주전 기용 요청',contract:'계약 이야기'};
function talkUsed(p,kind){ const g=TALK_GRP[kind]; return !!(g&&p&&p.tk&&p.tk[g]===Math.floor(G.day/7)); }
/* 최근 사건: 이 선수가 나온 우리 팀 마지막 경기(2일 안)에서 눈에 띈 일 */
/* runs as said aloud: runs allowed, with earned runs when they differ (cafe review 11-22: 2 runs/1 earned was told as '1실점'). Old boxes without r keep er */
const runTxt=x=>x.r==null?`${x.er}실점`:`${x.r}실점${x.r!==x.er?`(${x.er}자책)`:''}`;
function talkEvent(p){ const L=G.games||[]; for(let i=0;i<L.length;i++){ const g=L[i]; /* 최근 2일 안에서 이 선수의 마지막 출전을 찾는다. 팀의 직전 경기 결장은 건너뛴다. */ if(g.home!==p.team&&g.away!==p.team)continue; if(G.day-g.day>2)return null;if(g.day>G.day||!g.box)continue; const B=g.box[g.home===p.team?'h':'a']; if(!B)continue;
    if(p.isP){ const x=(B.pit||[]).find(q=>q.id===p.id); if(!x)continue; const ip=ipStr(x.outs); if(x.er>=4||(x.d==='패'&&x!==B.pit[0]))return {d:g.day,k:'bad',t:`지난 경기 ${ip}이닝 ${runTxt(x)}${x.d==='패'?' 패전':''}`}; if(x.d==='세')return {d:g.day,k:'good',t:'지난 경기 세이브'}; if(x.outs>=18&&x.er<=1)return {d:g.day,k:'good',t:`지난 경기 ${ip}이닝 ${runTxt(x)}`}; return null; }
    const x=(B.bat||[]).find(q=>q.id===p.id); if(!x)continue; if(x.hr>=1||x.h>=3)return {d:g.day,k:'good',t:`지난 경기 ${x.ab}타수 ${x.h}안타${x.hr?` ${x.hr}홈런`:''}`}; if(x.ab>=4&&x.h===0)return {d:g.day,k:'bad',t:`지난 경기 ${x.ab}타수 무안타`}; return null; }
  return null; }
/* 같은 사건도 성격대로 받아들인다: 무던함(temp 낮음)·예민함(temp 높음)·자신감(amb 높음) */
function eventLine(p,ev){ const s=p.pers||{}; const nx=p.isP?'등판':'경기';
  if(ev.k==='bad'){ if(s.temp>=15)return `${ev.t}... 마지막 ${p.isP?'타구':'타석'}가 계속 생각납니다.`; if(s.amb>=15)return `${ev.t}. 그래도 다음에도 같은 상황이면 저한테 맡겨 주십시오.`; if(s.temp<=7)return `${ev.t}, 아쉽지만 털어 버렸습니다. 다음 ${nx}에서 만회하겠습니다.`; return `${ev.t}, 제 책임입니다. 다음 ${nx}에서 만회하겠습니다.`; }
  return s.temp>=15?`${ev.t}. 이제야 마음이 좀 놓입니다.`:`${ev.t}. 감이 좋습니다. 이 흐름 이어 가겠습니다.`; }
function talkLogPush(p,kind,a){ (p.talkLog=p.talkLog||[]).unshift({d:G.day,k:kind,a}); if(p.talkLog.length>5)p.talkLog.length=5; }
/* 주간 면담 횟수 기록(우리·AI 구단 공통). 반환: 이번 주 이미 고민을 물었는지(askAgain) */
function talkMark(p,kind){ const wk=Math.floor(G.day/7), grp=TALK_GRP[kind]; p.tk=p.tk||{}; const askAgain=kind==='ask'&&p.tk.ask===wk; if(grp)p.tk[grp]=wk; else p.tk.ask=wk; p.talkWk=wk; return askAgain; }
/* 다른 구단 단장의 면담(99b_ai_people): 우리와 같은 주간 횟수·같은 talkOutcome·같은 기분 적용. 말투·연락 기록·면담 기록만 남기지 않는다 */
function aiTalk(id,kind,delegated=false){ const p=G.players[id]; if(!p||p.team==null||p.team===ME()&&!delegated||kind==='futreq')return null;
  return aiTalkApply(p,kind);
}
function aiTalkApply(p,kind){
  initPers(p); if(talkUsed(p,kind))return null; const askAgain=talkMark(p,kind);
  const {d}=talkOutcome(p,kind,{askAgain}); p.mor=clamp(p.mor+d,0,100); return {d}; }
function talk(id,kind){
  if(userRole()!=='pro')return {msg:'맡은 프로 구단이 없어 면담할 수 없습니다.'}; /* cafe 12-13: out of a job (HS director included) */
  const p=G.players[id]; if(!p||p.team!==G.user)return {msg:'우리 선수만 면담할 수 있습니다.'};
  initPers(p); const grp=TALK_GRP[kind];
  if(talkUsed(p,kind))return {msg:`${p.name}: 이번 주 ${TALK_GRPL[grp]}는 이미 했습니다. 다음 주에 다시 이야기하세요.`};
  const askAgain=talkMark(p,kind); G.tutFlags.talk=true;
  const O=talkOutcome(p,kind,{askAgain}); let {d,line}=O; const {out,rep,ex,ev}=O;
  /* 여기부터는 문장만(효과는 talkOutcome에서 끝났다). 고민 묻기는 실제 고민(29d_player_concerns.js)으로: 친분에 따라 털어놓는 깊이가 다르다 */
  if(kind==='ask'){ try{ const t=pvAsk(p,ev,contactRecord('pl:'+p.id).bond??30); if(t)line=t; }catch(e){} }
  if(out)line=pvTalk(p,kind,out,rep,line,ex); /* 같은 결과도 선수 말투·지금 상황에 맞춰 다른 문장(효과는 그대로) */
  line=personalTalkReply(p,kind,line);{const C=contactRecord('pl:'+p.id);C.seen=G.day;/* 대화도 교류: 친분이 식는 시계를 멈춘다(83_personal_life) */if(d)C.bond=clamp(C.bond+(d>0?1:-2),0,100);}p.mor=clamp(p.mor+d,0,100); talkLogPush(p,kind,line);
  return {msg:`${p.name}: "${line}"`,d,ext:kind==='contract'&&out==='ct_fa_loy'}; /* ext: 다년계약 제안이면 듣겠다고 함 → 화면이 연장 협상 버튼(또는 열 수 없는 이유)을 보인다(피드백 11-17 연장) */
}
/* 면담 결과(효과)만 정한다: 기분 변화 d(아직 적용 전)·출전 약속·분발(form)·2군 기용 요청·칭찬 체감 감소 기록(tkH).
   문장(out·rep·ex는 말투 문장 고르기용 결과 이름, line은 기본 문장)은 talk()가 고른다. AI 구단 면담도 같은 결과 계산을 쓸 수 있게 나눠 둔다.
   o.askAgain: 이번 주 이미 고민을 물었음(기분 변화 없음). 호출한 쪽이 p.mor에 d를 더한다 */
function talkOutcome(p,kind,o){ o=o||{}; initPers(p); const askAgain=!!o.askAgain, tid=p.team;
  const h=curLine(p); const pf=perfOf(h,p.isP); const good=pf==null?null:pf>=ovr(p)+1.5?true:pf<=ovr(p)-3?false:null;
  let d=0, line='', out='', rep='', ex={}; /* out: 결과 이름(말투 문장 고르기용, 29c_player_voice.js). 효과(d·약속·분발)는 여기서만 정한다 */
  if(kind==='praise'){ if(good===true){d=rnd(6,10);line='고맙습니다. 계속 잘하겠습니다.';out='pr_good';} else if(good===false){ if(p.pers.temp>=14){d=-3;line='요즘 못하는 건 저도 압니다. 빈말은 괜찮습니다.';out='pr_bad_t';} else {d=2;line='감사합니다. 분발하겠습니다.';out='pr_bad';} } else {d=3;line='감사합니다. 힘이 됩니다.';out='pr_mid';} }
  if(kind==='push'){ if(good===false){ if(p.pers.pro>=12){d=4;p.form={until:G.day+21,b:1};line='맞는 말씀입니다. 훈련량을 늘리겠습니다.';out='pu_ok';} else {d=-7;line='저도 최선을 다하고 있습니다.';out='pu_no';} } else {d=-9;line='제가 뭘 더 해야 합니까? 납득하기 어렵습니다.';out='pu_unfair';} }
  if(kind==='promise'){ if(isRegular(p)){d=0;line='이미 주전으로 뛰고 있습니다. 마음만 받겠습니다.';out='pm_reg';} else if(p.promise){d=-2;line='지난번 약속부터 지켜 주세요.';out='pm_dup';} else {d=8;p.promise=mkPromise(p,30);line='감독님께 말씀해 주신다니 감사합니다. 기회가 오면 보여 드리겠습니다.';out='pm_new';} }
  if(kind==='futreq'){ const n=futReqList(tid).filter(q=>q.id!==p.id).length;
    ex.fmax=FUTREQ_MAX; if(p.e1){ d=0; line='지금은 1군에 있습니다. 2군 감독님께 따로 말씀하실 필요는 없을 것 같습니다.'; out='fr_e1'; }
    else if(!futReqAvailable(p)){d=0;line=period()!=='season'||G.flOn===false?'지금은 퓨처스리그를 치르는 기간이 아닙니다. 시즌에 다시 말씀해 주십시오.':p.boy>G.day?'훈련에 복귀한 뒤 기용을 이야기하겠습니다.':p.injOut>0||!healthy(p)?'지금은 경기에 나갈 수 없습니다. 회복한 뒤 기용을 이야기하겠습니다.':'지금은 2군 경기에 나갈 수 없는 상태입니다. 복귀한 뒤 다시 이야기하겠습니다.';}
    else if(n>=FUTREQ_MAX){ d=0; line=`2군 감독님이 이미 ${FUTREQ_MAX}명을 챙기고 계신다고 들었습니다. 자리가 나면 다시 말씀해 주십시오.`; out='fr_full'; }
    else { const seq=Math.max(0,...playersOf(tid).filter(q=>q.id!==p.id).map(q=>q.futReq?.seq||0))+1;p.futReq={until:G.day+FUTREQ_DAYS,d:G.day,tid,up:p.upDay??null,seq};if(G.futLn)delete G.futLn[tid];d=3; line=`2군에서 꾸준히 ${p.isP?'선발로 던지면서':'주전으로 나가면서'} 보여 드리겠습니다.`; out='fr_ok'; } }
  if(kind==='contract'){ d=1;
    if(p.foreign){line='재계약은 성적으로 말씀드리겠습니다.';out='ct_for';}
    else if(p.faC&&p.yrs>1){line='계약 기간이 남았으니 야구에만 집중하겠습니다.';out='ct_multi';ex.yrs=p.yrs;}
    else if(p.svc>=faSvc(p)-2){const next=faUpcoming(p)[0],need=Math.max(0,faSvc(p)-(p.svc||0)),re=p.lastFA!=null?Math.max(0,faRqY(p)-G.year):0,rl=ovsRetYLeft(p);ex.faTxt=rl?`해외 복귀 선수라 FA까지 ${rl}시즌을 더 뛰어야 합니다`:next?.sure?'이번 시즌이 끝나면 FA입니다':next?.why==='svc'?'올해 1군 등록 연차를 채우면 시즌 뒤 FA입니다':re?`FA 재자격까지 ${re}시즌이 더 필요합니다`:need?`FA 자격까지 1군 등록 연차 ${need}시즌이 더 필요합니다`:'FA 자격을 갖췄습니다'; line=`${ex.faTxt}. ${p.pers.loy>=13?'가능하면 이 팀에서 오래 뛰고 싶습니다. 다년계약 제안이면 진지하게 듣겠습니다.':'솔직히 시장 평가도 받아 보고 싶습니다.'}`; out=p.pers.loy>=13?'ct_fa_loy':'ct_fa_mkt'; }
    else {line=p.age<=24?'아직은 1군에서 자리 잡는 게 먼저입니다.':'좋은 대우를 받으려면 성적부터 내야죠.';out=p.age<=24?'ct_young':'ct_other';} }
  let ev=null; if(kind==='ask'){ d=askAgain?0:2; ev=talkEvent(p); const why=moraleWhy(p); const plain=/즐겁습니다|특별한 고민은 없습니다/.test(why);
    if(ev){ line=eventLine(p,ev)+(plain?'':` 그리고 ${why}`); if(ev.k==='bad'&&p.pers.temp>=15&&d)d=1; } else line=why;
 }
  if(d<0&&p.pers.temp>=15)d*=1.4;
  /* 면담만으로 기분 100 만들기 막기(카페 11-11 고양스톰 20년차): 칭찬·고민·계약·분발·2군 기용 상담의 기분 상승은 최근 4주 안에 기분이 오른 면담 횟수만큼 줄고(1·0.6·0.35·0.2배), 85를 넘기지 못한다.
     출전 기회 건의는 감독 요청·약속 이행이 따르는 일이라 그대로 둔다 */
  if(d>0&&kind!=='promise'){ p.tkH=(p.tkH||[]).filter(x=>G.day-x<28); const n=p.tkH.length; const f=[1,.6,.35,.2][Math.min(n,3)]; const cap=TALK_MOR_CAP;
    let d2=Math.round(d*f*10)/10; if(p.mor>=cap)d2=0; else d2=Math.min(d2,cap-p.mor); if(d2>0)p.tkH.push(G.day);
    /* 줄어든 효과는 숫자 안내 대신 선수의 말투로 드러난다(사용자 11-13) */
    if(d2<d){ if(kind==='praise'){ line=p.mor>=cap?'말씀은 감사합니다. 지금도 충분히 좋습니다.':n>=2?'자꾸 그러시면 민망합니다. 경기로 보여 드리겠습니다.':n?line+' 지난번에도 같은 말씀을 해 주셨습니다.':line; rep=p.mor>=cap?'cap':n>=2?'rep2':n?'rep1':''; } } d=d2; }
  return {d,line,out,rep,ex,ev};
}
function listPlayer(id){ const p=G.players[id]; if(!p||p.team!==G.user||userRole()!=='pro')return; if(p.foreign)return; /* 외국인 선수는 트레이드 대상이 아니다(커뮤니티 제보 11-11) */ p.listed=true; const req=p.treq&&!p.treq.done; if(req){ p.treq.done=true; p.mor=clamp(p.mor+6,0,100); relPlGm(p,G.user,'hon'); } /* 기분은 트레이드 요청에 응했을 때 한 번만 */ note('면담',`${p.name}을(를) 트레이드 명단에 올렸습니다. 다른 구단이 관심을 보이면 제안이 올 수 있습니다.`,id); }
function keepPlayer(id){ const p=G.players[id]; if(!p||p.team!==G.user||userRole()!=='pro')return; if(!(p.treq&&!p.treq.done)){ note('면담',`${p.name}: "이미 말씀 나눴습니다."`,id); return; } p.treq.done=true; const ok=p.pers.loy>=11||R()<.35; p.mor=clamp(p.mor+(ok?8:-6),0,100); if(!ok)relPlGm(p,G.user,'ign',-3); note('면담',ok?`${p.name}: "단장님 말씀을 믿고 한 번 더 해 보겠습니다."`:`${p.name}: "생각은 달라지지 않았습니다."`,id); }
/* 후보 선수의 트레이드 요청(피드백 11-09k): 실력은 주전과 비슷한데 출전이 적은 백업이 단장실을 찾아온다. 구단 전체로 30일에 한 번, 한 해 3번까지.
   시즌 중에는 evWeek가 check()로 고르고, 시즌 밖(스토브리그·캠프)에는 treqWeek가 따로 본다 */
/* 그 시즌을 우리 구단에서 보내지 않은 선수(시즌 중간 이후·시즌 뒤 합류)는 그 시즌 출전으로 불만을 말하지 않는다 */
function treqNewHere(p,y){ const C=G.cal; const end=y<G.year?dnum(y,10,1):(C?C.end:dnum(y,10,1)), open=y<G.year?dnum(y,3,25):(C?C.open:dnum(y,3,25)); let j=null; for(const m of p.tLog||[])if(m.t===G.user&&m.d!=null)j=Math.max(j??-1e9,m.d); if(j==null&&p.mvD!=null&&p.team===G.user)j=p.mvD; return j!=null&&j>open+Math.round((end-open)/2); }
/* 그 시즌에 아직 프로가 아니었던 선수(그해 가을 지명·다음 해 입단)는 그 시즌 출전으로 불만을 말하지 않는다(카페 11-17: 1월 1일 입단한 신인이 바로 트레이드 요청). 우리·AI 구단 같은 규칙 */
function treqRookie(p,y){ const d=p.draft&&+p.draft.y; return (p.joinY!=null&&+p.joinY>y)||(d&&d>=y); }
/* cafe 12-05 (뉴비곰): a player who was in the army for much of season y (discharged after June 1, or still serving) could not play in 1군; no trade request for low playing time that year. RNG-free */
function treqMil(p,y){ const m=p&&p.mil; if(!m)return false; const u=m.until??m.pu; return u!=null&&u>dnum(y,6,1); }
function treqLowPT(p,y,gp){ const h=(p.team===G.user?seasonTotalT(p,y,'1군',G.user):seasonTotal(p,y,'1군'))||{}; /* 우리 구단에서 뛴 몫만(커뮤니티 11-13 질수없뜸: 12월에 데려온 선수가 전 구단 시절 0타석을 이유로 트레이드 요청) */ return p.isP?(h.outs||0)<gp*.6:(h.pa||0)<gp*1.1; }
function treqCands(){ if(G.unemp||!G.mgr[G.user])return []; const per=period(), live=per==='season', y=per==='off'||live?G.year:G.year-1; const gp=live?teamGP(G.user):144; if(live&&gp<20)return [];
  const d=depth(G.user); const rv=p=>(p.isP?[d.sp[4],d.pen[3]]:[d.ln[p.pos]]).filter(Boolean);
  return playersOf(G.user).filter(p=>{ initPers(p); if(p.foreign||p.ys||!healthy(p)||isAway(p)||p.listed||p.promise||(p.treq&&(!p.treq.done||G.day-p.treq.day<120))||p.joinY>G.year||p.age<23||p.age>33||p.pers.amb<10||(p.mor??60)>=70)return false;
    if(postTradeRisk(p)===2||treqRookie(p,y)||treqMil(p,y)||(p.mvD!=null&&G.day-p.mvD<60)||treqNewHere(p,y)||(p.tLog||[]).some(x=>x.t===G.user&&G.day-x.d<60)||isRegular(p)||(live&&playedReg(p))||!treqLowPT(p,y,gp))return false;
    const f=seasonTotal(p,y,'퓨처스'); const farm=f&&(p.isP?f.outs>=60&&f.er*27/f.outs<=3.6:f.pa>=60&&bRate(f).ops>=.8);
    return farm||rv(p).some(q=>q.id!==p.id&&ovr(p)>=ovr(q)-3); }); }
function treqWeek(){ const per=period(), L=(G.treqLog||{}).last; if(per==='season'||per==='post'||G.gameOver||(L!=null&&G.day-L<90)||evOpen().some(e=>e.k==='treq')||R()>.3)return; /* 시즌 밖은 석 달에 한 번까지(같은 해 시즌 몫을 캠프 때 다 쓰지 않게) */ const p=EVH.treq.check(); if(p)EVH.treq.make(p); }
function treqRealLog(T){ return {ry:T.ry===undefined?T.y??null:T.ry,rn:T.rn??T.n??0,rl:T.rl===undefined?T.last??null:T.rl}; }
EVH.treq={ w:.7, check(){ const T=G.treqLog||{}; if(T.last!=null&&G.day-T.last<30)return null; if(T.y===G.year&&T.n>=3)return null;
    const L=treqCands(); if(!L.length)return null; const w=L.map(p=>(p.pers.amb-6)*(p.pers.temp>=14?1.4:1)*(p.age>=26&&p.age<=31?1.5:1)*(p.pers.loy>=15?.5:1)); let x=R()*sum(w); let pk=L[0]; for(let i=0;i<L.length;i++){ x-=w[i]; if(x<=0){ pk=L[i]; break; } }
    return pk; },
  make(p,hard){ if(postTradeRisk(p)===2)return false; const T=G.treqLog||{}; const {ry,rn,rl}=treqRealLog(T);
    const capped=(ry===G.year&&rn>=1)||(rl!=null&&G.day-rl<120);
    if(hard&&capped)return false;
    /* Keep the legacy lottery slot for a selected request, even when the meeting is capped. */
    G.treqLog=T; if(T.y!==G.year){ T.y=G.year; T.n=0; } T.n++; T.last=G.day;
    if(capped){ Object.assign(T,{ry,rn,rl}); return false; }
    T.ry=G.year; T.rn=1; T.rl=G.day; p.treq={day:G.day,ev:1}; p.treqN=(p.treqN||0)+1;
    const per=period(), live=per==='season', young=live&&p.age<=24; const h=seasonTotal(p,live||per==='off'?G.year:G.year-1,'1군')||{}; const pt=p.isP?`${ipStr(h.outs||0)}이닝`:`${h.pa||0}타석`;
    const say=hard?'지난번에 감독님께 말씀해 주신다고 해서 기다렸습니다. 그런데 달라진 게 없었습니다. 이번에는 정말 부탁드립니다. 저를 보내 주십시오.'
      :live?`바쁘신데 시간 내 주셔서 감사합니다. 돌려 말하지 않겠습니다. 올해 1군에서 ${pt}밖에 못 나갔습니다. 몸은 준비돼 있는데 벤치에만 있으니 감이 자꾸 떨어집니다. 저를 쓰려는 팀이 있으면 거기서 뛰고 싶습니다. 트레이드를 생각해 주셨으면 합니다.`
      :`쉬는 기간에 찾아와서 죄송합니다. 지난 시즌 1군에서 ${pt}밖에 못 나갔습니다. ${per==='pre'?'올해도':'내년에도'} 같은 자리라면 제 나이에 시간이 아깝습니다. 저를 원하는 팀이 있으면 보내 주셨으면 합니다.`;
    const O=[['list','트레이드 매물로 올려 주겠다',`기분이 오르고 다른 구단이 매물로 봅니다.${tradeOpen()?'':' 거래는 트레이드 기간이 열리면 시작됩니다.'}`],
      ['promise','감독에게 기회를 더 주라고 말하겠다',`기분이 조금 오르고 감독 관계가 조금 내려갑니다. ${live?'한 달':'개막 뒤 한 달'} 안에 출전이 늘지 않으면 더 강하게 다시 요청합니다.`],
      ...(young?[['farm','2군에서 꾸준히 뛰게 해 주겠다','기분이 조금 오릅니다. 한 달 뒤 2군 출전을 확인하고, 거의 못 뛰었으면 실망합니다.']]:[]),
      ['wait','지금은 팀에 필요하다, 기다려 달라','기분이 내려갑니다. 불만이 바깥으로 새어 나갈 수 있고, 거듭 거절하면 다른 후보 선수들도 동요합니다.']];
    evNew('treq',`${p.name}${hard?'의 두 번째 트레이드 요청':' 트레이드 요청 면담'}`,`${p.name}(${posLabel(p)}, ${p.age}세, ${squadRole(p)||'후보'})이(가) 단장실을 찾아왔습니다.\n\n"${say}"\n\n${live?'올해':'최근'} 기록: ${evLine(p)}`,O.map(o=>({l:o[1],fx:o[2]})),{ref:p.id,face:p.id,from:p.name,data:{pid:p.id,ks:O.map(o=>o[0]),hard:!!hard},def:O.length-1,exp:5}); return true; },
  pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.'; initPers(p); const k=e.data.ks[i]; const m=G.mgr[G.user];
    if(k==='list'){ listPlayer(p.id); return `${p.name}: "들어주셔서 감사합니다. 가기 전까지는 여기서 최선을 다하겠습니다." 기분 상승, 트레이드 명단 등록.`; }
    if(p.treq)p.treq.done=true;
    if(k==='promise'){ p.promise=mkPromise(p,30); p.mor=clamp(p.mor+4,0,100); if(m)m.rel=clamp(m.rel-1,0,100); evFollow(32,'treq',{pid:p.id,ev:e.id,c:k,b:p.promise.b}); return `${p.name}: "한 번만 더 믿어 보겠습니다." 기분 상승, 감독 관계 조금 악화.`; }
    if(k==='farm'){ const f=seasonTotal(p,G.year,'퓨처스')||{}; p.mor=clamp(p.mor+3,0,100); evFollow(30,'treq',{pid:p.id,ev:e.id,c:k,g:f.g||0}); return `${p.name}: "알겠습니다. 2군에서라도 매일 뛰면서 보여 드리겠습니다." 기분 상승.`; }
    const dn=(p.pers.temp>=14?8:5)+(e.data.hard?4:0); p.mor=clamp(p.mor-dn,0,100); p.treqNo=(p.treqNo||0)+1; relPlGm(p,G.user,'ign',e.data.hard?-8:-6); let x='';
    if(p.treqNo>=2){ let n=0; for(const q of playersOf(G.user))if(q!==p&&!isRegular(q)&&q.pers&&q.pers.amb>=13){ q.mor=clamp((q.mor??60)-2,0,100); n++; } if(n)x=` 거듭된 거절 소식에 후보 선수 ${n}명도 동요합니다. 기분 조금 하락.`; }
    evFollow(21,'treq',{pid:p.id,ev:e.id,c:k,hard:!!e.data.hard}); return `${p.name}: "...알겠습니다." 기분 하락.${x}`; },
  follow(d,tid){ if(G.unemp||tid!==G.user)return; const p=evP(d.pid); if(!p||p.team!==G.user)return;
    if(d.c==='promise'){ if(p.promise){ evFollow(7,'treq',d); return; } /* 약속 판정(moraleWeek)이 끝난 뒤에 본다 */
      if(playPromKept(p,{b:d.b}))evResult(d.ev,`${p.name}은(는) 약속대로 출전 기회를 얻었습니다.`); else { const requested=!p.listed&&healthy(p)&&EVH.treq.make(p,true);
        evResult(d.ev,requested?`${p.name}은(는) 기회를 얻지 못해 다시 트레이드를 요청했습니다.`:`${p.name}은(는) 약속한 출전 기회를 얻지 못했습니다.`); } return; }
    if(d.c==='farm'){ const g=(seasonTotal(p,G.year,'퓨처스')||{}).g||0; if(g-d.g>=8||period()!=='season'){ evResult(d.ev,`${p.name}은(는) 2군에서 꾸준히 뛰고 있습니다.`); return; } p.mor=clamp(p.mor-5,0,100); const t=`${p.name}: "2군에서도 못 뛰면 저는 어디서 뛰어야 합니까." 2군 ${g-d.g}경기 출전, 기분 하락.`; evResult(d.ev,t); note('면담',t,p.id); return; }
    if(p.listed||(p.mor??60)>=45){ evResult(d.ev,`${p.name}은(는) 묵묵히 훈련하고 있습니다.`); return; }
    if(R()<(d.hard||p.pers.temp>=13?.6:.35)){ prLeak('p',p); evResult(d.ev,`${p.name}의 불만이 기사로 새어 나갔습니다.`); } else evResult(d.ev,`${p.name}은(는) 아직 불만이 있지만 말을 아끼고 있습니다.`); } };


/* 2군 주전 기용 요청(카페 11-11 고양스톰 20년차): 단장이 2군 감독에게 6주 동안 이 선수를 꾸준히 써 달라고 한다.
   타자는 2군 라인업에 먼저 넣고(제 포지션, 이미 찬 자리면 다음으로 잘 맞는 자리), 투수는 2군 선발 로테이션에 먼저 넣는다. 한 번에 4명까지 */
const FUTREQ_MAX=4, FUTREQ_DAYS=42; /* slots, request length in days (6 weeks) */
function futReqAvailable(p){return !!(p&&p.team!=null&&!p.e1&&!p.prospect&&!(p.joinY>G.year)&&period()==='season'&&G.flOn!==false&&!(p.injOut>0)&&healthy(p)&&!isAway(p)&&!(p.boy>G.day));}
function futReqCandidate(p){if(p&&p.team!=null&&cpIds(p.team).includes(p.id)&&futReqAvailable(p))return true; /* 핵심 유망주는 2군에 있는 동안 상시 주전 기용 요청(카페 11-28) */ const r=p?.futReq;if(!r||!Number.isFinite(r.until)||r.until<G.day||!futReqAvailable(p)||r.tid!=null&&r.tid!==p.team)return false;
  if(Object.prototype.hasOwnProperty.call(r,'up'))return r.up===(p.upDay??null);
  return p.upDay==null||p.upDay<(r.d??r.until-FUTREQ_DAYS); /* 옛 6주 요청도 그 뒤 콜업된 이력이 있으면 되살리지 않는다. */
}
function futReqList(tid){return playersOf(tid).filter(futReqCandidate).sort((a,b)=>(+cpIds(b.team).includes(b.id))-(+cpIds(a.team).includes(a.id))||(b.futReq?.seq||0)-(a.futReq?.seq||0)||((b.futReq?.d??b.futReq?.until-FUTREQ_DAYS)||0)-((a.futReq?.d??a.futReq?.until-FUTREQ_DAYS)||0)||a.id-b.id).slice(0,FUTREQ_MAX);}
/* 12-06c (cafe): slots in use for the 2군 주전 기용 요청 count shown next to the action. The same list the 2군 manager uses, so a club's core prospects (cpIds, standing requests) take slots too */
function futReqUsed(tid,exceptId){ return futReqList(tid).filter(q=>q.id!==exceptId).length; }
function futReqOn(p){return !!(futReqCandidate(p)&&futReqList(p.team).some(q=>q.id===p.id));}
