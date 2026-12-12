/* ===== 구단 내규 벌금 제도 (구단주 11-24) =====
 Same rules for the user club and AI clubs. Amounts follow press reports (sources in the PR):
 - KIA banned head-first slides into first base for injury prevention; Kim Do-yeong texted the GM that the game mattered more than the 10M KRW fine (2024-08).
   KBSA bans head-first slides into first/home in U12/U15 play since 2024 (runner is out) for injury prevention.
 - Doosan internal rule: up to 1M KRW for poor self-management (2010). Samsung manager Ryu: 100k KRW per lazy grounder, pooled and returned to players (2011).
 - Kiwoom curfew/drinking breach: Han Hyun-hee 10M KRW + 15 games, Ahn Woo-jin 5M KRW, fines donated (2021).
 Units here: 만원. The fund belongs to the players (선수단 기금), not to club cash.
 Effects: discipline (climateOf S), incident chance (climateWeekT, aiDisc, scandal), weekly mood cost for players who dislike strict rules,
 head-first slide attempts/injuries (hfGame, regular season and postseason only).
 New randomness only through rngHash('fine1124',...). Everything is off during WORLD_BUILD. Missing fields (old saves) mean "no rules". */
const FINE_R=[
  {k:'hf',l:'1루·홈 헤드퍼스트 슬라이딩 금지',s:'헤드퍼스트',d:'부상 방지. 손가락·어깨·손목 부상이 잦은 플레이를 막습니다.',amt:[0,100,1000],src:'KIA: 1루 헤드퍼스트 금지, 벌금 1,000만원(2024 보도) · 협회 유소년 대회 1루·홈 금지'},
  {k:'late',l:'지각·훈련·미팅 불참·규율 위반',s:'지각·규율',d:'기강이 서고 훈련 지각·더그아웃 언쟁이 줄어듭니다.',amt:[0,10,100],src:'두산 내규: 자기 관리 소홀 100만원 이하(2010) · 삼성: 성의 없는 플레이 10만원(2011)'},
  {k:'priv',l:'음주·통금·SNS 등 사생활 사고',s:'사생활',d:'늦은 귀가·음주 소란·SNS 물의가 줄어듭니다. 음주운전은 따로 KBO 징계를 받습니다.',amt:[0,500,1000],src:'키움: 숙소 무단 이탈 술자리 1,000만원·500만원(2021, 벌금은 기부)'}];
const FINE_TIER=['없음','낮음','높음'];
const FINE_KIND={'늦은 귀가':'priv','SNS 논란':'priv','훈련 지각':'late','더그아웃 언쟁':'late','훈련 불참':'late'};
const FINE_USE=[['선수단 회식','선수 기분이 오릅니다.'],['기부','팬 여론이 오릅니다.'],['장비 구입(슬라이딩 장갑 등)','다음 시즌 헤드퍼스트 슬라이딩 부상 위험이 줄어듭니다.']];
function fineOff(){ return typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0; }
function fineTier(tid,k){ const r=G.fineR&&G.fineR[tid], v=r&&r[k]; return v===1||v===2?v:0; }
function fineAny(tid){ return FINE_R.some(x=>fineTier(tid,x.k)>0); }
function fineAmt(k,t){ const x=FINE_R.find(r=>r.k===k); return x?x.amt[t]||0:0; }
function fineWon(m){ m=Math.round(mvAdj(m||0)); if(m>=10000){ const e=Math.floor(m/10000), r=m%10000; return e+'억'+(r?' '+r.toLocaleString('ko-KR')+'만원':'원'); } return m.toLocaleString('ko-KR')+'만원'; }
function fineCanEdit(){ if(G.unemp)return false; const p=period(); return p==='pre'||p==='off'; }
/* 기강 지수 가산: 지각·규율 2점/단계, 사생활 1점/단계(최대 +6). climateOf가 타석마다 부르므로 가볍게 */
function fineAdjS(tid){ const r=G.fineR&&G.fineR[tid]; if(!r)return 0; return 2*fineTier(tid,'late')+fineTier(tid,'priv'); }
/* 사고 확률 배수: 기강 사고(지각·늦은 귀가·SNS·언쟁)와 큰 물의(음주·도박·SNS 막말) */
function fineChMul(tid){ return (1-.1*fineTier(tid,'late'))*(1-.1*fineTier(tid,'priv')); }
function fineScandMul(tid){ return 1-.15*fineTier(tid,'priv'); }
function fineFund(tid){ const F=G.fineF=G.fineF||{}; let f=F[tid]; if(!f||typeof f!=='object')f=F[tid]={y:G.year,fund:0,n:0,tot:{},byM:{},log:[]}; return f; }
/* 위반 한 건: 내규가 있으면 벌금을 걷어 기금에 넣는다. 선수 기분 조금 하락 */
function fineHit(tid,p,k,what){ if(fineOff()||!p||tid==null)return 0; const t=fineTier(tid,k); if(!t)return 0; return fineCase(tid,p,k,what,fineAmt(k,t),false); }
/* One club fine with an explicit amount. dn: donated (Kiwoom 2021 donated its fines) instead of going to the players' fund. Same for user and AI clubs. */
function fineCase(tid,p,k,what,amt,dn){ if(fineOff()||!p||tid==null||!(amt>0))return 0; const F=fineFund(tid), m=dobj(G.day).m;
  if(dn)F.don=(F.don||0)+amt; else F.fund+=amt; F.n++; F.tot[k]=(F.tot[k]||0)+1; const b=F.byM[m]=F.byM[m]||[0,0]; b[0]++; b[1]+=amt;
  F.log.unshift([G.day,p.id,k,amt,(what||'')+(dn?' · 전액 기부':'')]); if(F.log.length>30)F.log.length=30;
  p.mor=clamp((p.mor??60)-1,0,100); story(p,`${G.year} 구단 징계(${what||FINE_R.find(x=>x.k===k).s}) 벌금 ${fineWon(amt)}${dn?'(전액 기부)':''}`,''); return amt; }
/* Club fine amount for a decision: the club rule amount when the rule is on, else the given fallback */
function fineFor(tid,k,fb){ const t=fineTier(tid,k); return t?fineAmt(k,t):fb; }
/* 엄격한 내규를 싫어하는 선수: 프로의식 낮은 선수·베테랑(32세 이상), 헤드퍼스트 금지는 승부욕 강한 선수. 프로의식 14 이상은 개의치 않는다.
   감독이 엄하면(규율 65 이상) 선수들이 이미 익숙해 덜 반발하고, 느슨한 감독(40 미만)과 엇갈리면 더 반발한다. 정규시즌 매주 */
function fineMoodCost(tid,p){ const st=fineTier(tid,'late')+fineTier(tid,'priv')+.5*fineTier(tid,'hf'); if(!st||!p.pers)return 0; const pro=p.pers.pro??10; if(pro>=14)return 0;
  let dis=pro<=8?1:.5; if(p.age>=32)dis+=.5; if(fineTier(tid,'hf')&&(p.pers.temp??10)>=14&&!p.isP)dis+=.25;
  const m=G.mgr&&G.mgr[tid], mf=m&&!m.interim&&m.disc!=null?(m.disc>=65?.7:m.disc<40?1.3:1):1; return .06*st*dis*mf; }
function fineWeekMood(tid,ps){ if(fineOff()||period()!=='season'||!fineAny(tid))return; for(const p of ps){ const c=fineMoodCost(tid,p); if(c>0)p.mor=clamp((p.mor??60)-c,0,100); } }
/* 헤드퍼스트 슬라이딩: 경기 엔진에는 슬라이딩 장면이 없어 경기 뒤 타자마다 따로 씨앗을 둔 판정으로 센다(본 난수 그대로).
   시도율은 타석당 0.25% × 성향(주력·다혈질·야망). 평균 주전 시즌 1회 안팎, 빠르고 다혈질이면 3~4회. 시도 5%가 부상(손가락 골절·어깨 탈구·손목·뇌진탕).
   금지 내규: 낮음이면 시도 절반, 높음이면 5분의 1(그래도 승부처에서는 한다: 김도영 사례). 장비(기금 사용)는 시도당 부상 30% 감소 */
const HF_PA=.0025, HF_INJ=.05, HF_COMPLY=[1,.5,.2];
function hfLean(p){ const spd=(p.r&&p.r.spd)||50, ps=p.pers||{}, temp=ps.temp??10, amb=ps.amb??10; return clamp((spd-40)/20,.25,2)*(temp>=14?1.6:temp<=7?.6:1)*(amb>=15?1.2:1); }
function hfChance(p,tid,pa){ return HF_PA*hfLean(p)*pa*HF_COMPLY[fineTier(tid,'hf')]; }
function fineEqOn(tid){ return !!(G.fineEq&&G.fineEq[tid]===G.year); }
function hfInjP(tid){ return HF_INJ*(fineEqOn(tid)?.7:1); }
function hfGame(p,day,x,tid,gk){ if(fineOff()||!p||p.isP||!x||p.injOut>0)return null; const per=period(); if(per!=='season'&&per!=='post')return null;
  const pa=x.pa??((x.ab||0)+(x.bb||0)); if(!(pa>0))return null; if(rngHash('fine1124','hf',G.year,day,gk,p.id)/4294967296>=hfChance(p,tid,pa))return null;
  const F=fineFund(tid); F.hfA=(F.hfA||0)+1; if(fineTier(tid,'hf'))fineHit(tid,p,'hf','헤드퍼스트 슬라이딩');
  if(rngHash('fine1124','hfi',G.year,day,gk,p.id)/4294967296>=hfInjP(tid))return 'slide';
  F.hfI=(F.hfI||0)+1; withRng(rngHash('fine1124','hfk',G.year,day,gk,p.id),()=>{ injure(p,day,{k:wpick({finger:.5,shDis:.25,wrist:.1,concus:.15}),cz:'hf'}); }); story(p,`${G.year} 헤드퍼스트 슬라이딩 중 부상`,'inj'); return 'inj'; }
/* AI 구단 내규(결정적, 난수 없음): 감독 규율과 단장 성향. 빠르고 다혈질인 주축 타자가 있으면 헤드퍼스트를 더 막는다 */
function fineAiRules(tid){ const m=G.mgr&&G.mgr[tid], d=m&&m.disc!=null?m.disc:45, tr=typeof gmTrait==='function'?gmTrait(tid):null;
  let hf=d>=60?1:0; if(tr==='data'||tr==='prospect')hf=Math.max(hf,1);
  try{ const top=domestic(tid).filter(p=>!p.isP).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,3); if(top.some(p=>hfLean(p)>=1.5))hf=d>=50?2:Math.max(hf,1); }catch(e){}
  return {hf,late:d>=65?2:d>=40?1:0,priv:d>=55?2:1}; }
function fineAiSet(){ if(fineOff()||!G.teams)return; const R0=G.fineR=G.fineR||{}; for(const t of G.teams){ if(t.id===ME())continue; R0[t.id]={...fineAiRules(t.id),y:G.year,ai:1}; } G._cl=null; }
function fineSet(k,t){ if(!fineCanEdit())return '내규는 시즌 전(스토브리그·시즌 준비 기간)에만 바꿀 수 있습니다.'; if(!FINE_R.some(x=>x.k===k)||![0,1,2].includes(t))return '고를 수 없는 항목입니다.';
  const R0=G.fineR=G.fineR||{}, r=R0[G.user]={...(R0[G.user]||{hf:0,late:0,priv:0}),[k]:t,y:G.year,d:G.day}; delete r.ai; G._cl=null; G.fineMailY=G.year; return ''; }
function fineSetAll(pre){ const v={none:[0,0,0],rec:[1,1,1],strict:[2,2,2]}[pre]; if(!v)return '고를 수 없는 항목입니다.'; for(let i=0;i<FINE_R.length;i++){ const w=fineSet(FINE_R[i].k,v[i]); if(w)return w; } return ''; }
/* 미리 보기: 지금 선수단 기준 기강 변화, 사고 확률, 싫어할 선수 수 */
function finePreview(tid){ const ps=domestic(tid).filter(p=>!p.ys); ps.forEach(initPers); const unhappy=ps.filter(p=>fineMoodCost(tid,p)>=.1).length; /* 주당 0.1 이상(시즌 약 2.5 이상) 기분이 깎이는 선수 */
  const hit=domestic(tid).filter(p=>!p.isP&&!p.ys); return {S:fineAdjS(tid),ch:fineChMul(tid),sc:fineScandMul(tid),unhappy,hf:HF_COMPLY[fineTier(tid,'hf')],lean:hit.filter(p=>hfLean(p)>=1.5).map(p=>p.id)}; }
function fineMonthTxt(tid,m){ const F=G.fineF&&G.fineF[tid], b=F&&F.byM&&F.byM[m]||[0,0]; if(!fineAny(tid)&&!b[0])return ''; return ` 내규 벌금 ${b[0]}건 · 선수단 기금 ${fineWon(F?F.fund:0)}.`; }
/* 시즌 결산 뒤: 기금 쓰임새. 우리 구단은 결정 메일, AI는 결정적으로 고른다(같은 효과) */
function fineUse(tid,i,fund){ const amt=Math.max(0,fund||0), k=Math.min(5,1+amt/500);
  if(i===0){ for(const p of playersOf(tid))p.mor=clamp((p.mor??60)+Math.round(k),0,100); return `선수단 회식: 선수 기분 +${Math.round(k)}.`; }
  if(i===1){ if(tid===G.user)prInit(); const pr=prOf(tid); if(pr)pr.fan=clamp(pr.fan+Math.round(k),0,100); return `기부: 팬 여론 +${Math.round(k)}.`; }
  (G.fineEq=G.fineEq||{})[tid]=G.year+1; return `장비 구입: ${G.year+1} 시즌 헤드퍼스트 슬라이딩 부상 위험 30% 감소.`; }
function fineClose(tid,y,i,fund,n){ const F=G.fineF&&G.fineF[tid]; const H=(G.fineH=G.fineH||{})[tid]=(G.fineH[tid]||[]).filter(x=>x.y!==y); H.push({y,n,fund,use:i,tot:F&&F.y===y?{...F.tot}:{},hfA:F&&F.y===y?F.hfA||0:0,hfI:F&&F.y===y?F.hfI||0:0}); if(H.length>8)H.shift();
  if(F&&F.y===y)G.fineF[tid]={y:y+1,fund:0,n:0,tot:{},byM:{},log:[]}; }
function fineAiUse(tid){ const F=G.fineF[tid], pr=prOf(tid); return (F.hfI||0)>=1&&F.fund>=300?2:pr&&pr.fan<45?1:0; }
function fineSeasonEnd(){ if(fineOff()||!G.fineF)return; const y=G.year; if(G.fineEndY===y)return; G.fineEndY=y;
  for(const t of G.teams){ let F=G.fineF[t.id]; if(F&&F.y<y&&!(G.evs||[]).some(e=>e.k==='fineFund'&&!e.done&&e.data&&e.data.tid===t.id))F.y=y; /* stale fund never closed (see fineFundAway): fold it into this season's close */ if(!F||F.y!==y)continue; if(!(F.fund>0)){ fineClose(t.id,y,-1,0,F.n); continue; }
    if(t.id===ME()){ const fund=F.fund,n=F.n;
      evNew('fineFund',`선수단 기금 ${fineWon(fund)}: 쓰임새를 정해 주세요`,`${y} 시즌 구단 내규 벌금 ${n}건 · 선수단 기금 ${fineWon(fund)}가 모였습니다(${FINE_R.map(x=>`${x.s} ${F.tot[x.k]||0}건`).join(', ')}). 실제 구단들은 벌금을 선수단 회식·보너스로 돌려주거나 기부합니다.`,FINE_USE.map(([l,fx])=>({l,fx})),{data:{tid:t.id,y,fund,n},def:0,from:'운영팀',exp:7}); }
    else{ const i=fineAiUse(t.id); fineUse(t.id,i,F.fund); fineClose(t.id,y,i,F.fund,F.n); } } }
/* Review 11-24: a fund decision left open when the GM moves to another club (job change marks pending events done without pick) or answered late
   used to leave that club's fund unclosed for good (F.y stays old: never closed again, fines keep piling up). The old club (now AI) decides it like any AI club. No RNG. */
function fineFundAway(d){ const F=G.fineF&&G.fineF[d.tid]; if(!F||F.y!==d.y)return ''; const i=fineAiUse(d.tid); fineUse(d.tid,i,d.fund); fineClose(d.tid,d.y,i,d.fund,d.n); return `${tshort(d.tid)} 새 단장이 선수단 기금 쓰임새를 정했습니다(${FINE_USE[i][0]}).`; }
EVH.fineFund={ pick(e,i){ const d=e.data||{}; if(d.tid!==G.user)return fineFundAway(d)||'이미 떠난 구단의 기금입니다.'; const r=fineUse(d.tid,i,d.fund); fineClose(d.tid,d.y,i,d.fund,d.n); return r; } };
/* 하루: 시즌 준비 기간 안내 메일(우리), 캠프 출국 날 AI 구단 내규 */
function fineDaily(day){ if(fineOff()||!G.cal)return; const c=G.cal, o=dobj(day);
  if(day===c.camp)fineAiSet();
  if(!G.unemp&&period()==='pre'&&o.m===1&&o.d===6&&G.fineMailY!==G.year){ G.fineMailY=G.year; const cur=FINE_R.map(x=>`${x.s} ${FINE_TIER[fineTier(G.user,x.k)]}`).join(' · ');
    mail('운영팀','시즌 전 구단 내규(벌금)를 정해 주세요',`개막 전에 선수단 내규를 정합니다. 지금: ${cur}.\n${FINE_R.map(x=>`· ${x.l}: 낮음 ${fineWon(x.amt[1])} / 높음 ${fineWon(x.amt[2])}. ${x.d}`).join('\n')}\n엄격할수록 기강이 서고 사고가 줄지만, 프로의식이 낮은 선수와 베테랑은 불만이 쌓입니다. 걷은 벌금은 선수단 기금으로 모아 시즌 뒤 쓰임새를 정합니다. 개막 뒤에는 바꿀 수 없습니다.`,
      {kind:'감독',acts:[{l:'권장안(모두 낮음)',a:'fineMail',v:'rec'},{l:'엄격안(모두 높음)',a:'fineMail',v:'strict'},{l:'내규 없이',a:'fineMail',v:'none'},{l:'리더십 화면에서 정하기',a:'goWork',v:'구단내규'}]}); } }
