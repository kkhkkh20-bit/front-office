/* ===== 12-09 medical & performance department, stage 1 (owner 12-09) =====
   Real, hireable people: 팀닥터 (의무팀장, md) and 트레이너·물리치료사 (at). The S&C coach is the existing 컨디셔닝코치 seat (cn, coach
   system, relabelled S&C 코치), with a derived 근력 강화 rating (cStr); 2군 S&C (fn) and 재활군 코치 (rh) stay coaches too.
   Why a separate store (G.medSt) and not CKEYS seats: more than twenty coach systems (monthly market churn, raids, clans, interim
   manager, AI vacancy fill, school ties...) walk every coach seat and draw the main RNG per seat or candidate. Medical staff follow
   the same person shape (ratings, salary, contract, age, career, history) but are made and moved only with hashes: no main R(), no
   withRng streams, nothing during buildWorld (the new-game world is identical; seats appear on the first played day / old-save load).
   Effects (same formulas for every club, all modest; see medFxTxt for the card text):
     md dx  -> chance to catch a serious injury early (layoff x.82, recorded on the episode) and the width of the shown 결장 예상 range
     md trt -> pain-injection aggravation chance (진통제 투혼)
     at rehab -> share (30%) of the rehab value that sets recovery length / outside rehab / form regain (replaces part of coachRehabV, no double count)
     at trt   -> share (40%) of the recurrence damping (injMedF)
     cn/fn S&C -> strength growth (pow/stf training value blend) and late-season (Aug+) fatigue gain
   Vacant seat = 45 (like a vacant coach seat); before the department exists every function returns the old value. */
const MEDROLE={md:{l:'팀닥터',sub:'의무팀장',d:'진단 · 큰 부상 조기 발견 · 치료 판단'},at:{l:'트레이너·물리치료사',sub:'트레이닝 파트',d:'재활 기간 · 재발 예방'}};
const MEDKEYS=['md','at'];
const MEDAB={dx:'진단',trt:'치료·처치',rehab:'재활 지도',com:'소통'};
const MEDDOM={md:['dx','trt'],at:['trt','rehab']};
const MED_SALF={md:{b:90,k:5,lo:60,hi:320},at:{b:50,k:3.5,lo:35,hi:190}};
const MED_CAP={md:[110,150,200,280],at:[60,85,115,170]}; /* AI salary room by prevention tier (budget proxy) */
const MED_EARLY_F=.82, MED_MKT_N=5, MED_RET_AGE=68;
const medU=(...a)=>rngHash('med1209',...a)/4294967296; /* hash uniform [0,1) */
const medZ=(...a)=>{ const u=medU(...a,'z1'), v=medU(...a,'z2'); return Math.sqrt(-2*Math.log(Math.max(1e-9,u)))*Math.cos(2*Math.PI*v); };
function medOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)&&!!(typeof G!=='undefined'&&G&&G.medSt&&G.medSt.t); }
const medSt=()=>G.medSt;
function medSeatsOf(tid){ return medOn()&&G.medSt.t[tid]||{}; }
function medSeat(tid,k){ return medSeatsOf(tid)[k]||null; }
function medDom(c){ return c?Math.round(MEDDOM[c.role].reduce((s,k)=>s+c.ab[k],0)/MEDDOM[c.role].length):45; }
function medSalOf(role,dom,z){ const F=MED_SALF[role]; return round5(clamp(F.b+(dom-50)*F.k+z*8,F.lo,F.hi)); }
const MED_CAR={md:['정형외과 전문의','재활의학과 전문의','스포츠의학 전문의','대학병원 스포츠의학센터 출신','국가대표팀 주치의 출신'],at:['재활병원 물리치료사 출신','운동처방학 전공 · 대학 팀 트레이너 출신','미국 공인 AT 자격','국가대표팀 트레이너 출신','프로 구단 트레이닝 파트 10년']};
/* one person from a key (hash only). o.boost shifts the domain, o.young makes a cheaper younger candidate */
function mkMed(role,key,o){ o=o||{}; const z=t=>medZ(key,t), u=t=>medU(key,t), b=o.boost||0, L=52+z('L')*6+b, ab={};
  for(const k in MEDAB)ab[k]=42+z(k)*6; for(const k of MEDDOM[role])ab[k]=L+z('d'+k)*4; ab.com=50+z('com')*8;
  for(const k in ab)ab[k]=clamp(Math.round(ab[k]),25,85);
  const age=o.young?(role==='md'?33:26)+Math.floor(u('a')*7):(role==='md'?37:28)+Math.floor(u('a')*(role==='md'?27:31));
  const c={id:'ms'+(rngHash('med1209id',key)%1e9),name:nameH('med:'+key),age,role,ab,car:MED_CAR[role][Math.floor(u('car')*MED_CAR[role].length)],yrs:0,hist:[]};
  c.sal=medSalOf(role,medDom(c),z('sal')); if(o.young)c.sal=round5(Math.max(MED_SALF[role].lo,c.sal*.75)); if(b>=9)c.star=1; return c; }
/* candidate tiers like the coach market: rare stars, veterans, ordinary, young */
function mkMedCand(role,key){ const x=medU(key,'tier'); return x<.1?mkMed(role,key,{boost:9+Math.floor(medU(key,'b')*7)}):x<.32?mkMed(role,key,{boost:3+Math.floor(medU(key,'b')*5)}):x<.78?mkMed(role,key):mkMed(role,key,{boost:-2-Math.floor(medU(key,'b')*5),young:1}); }
/* retired players can become trainers (ecosystem): a free OB from the coach/media path, ratings of a young trainer, players trust him */
function medObCand(key){ let L=[]; try{ L=(G.ob||[]).filter(o=>o.age<=58&&o.age>=30&&obWhere(o).k==='free'&&!medAllPeople().some(c=>c.ob===o.id)); }catch(e){ return null; } if(!L.length)return null;
  const ob=L[Math.floor(medU(key,'ob')*L.length)], c=mkMed('at',key,{young:1}); c.name=ob.name; c.age=ob.age; c.ob=ob.id; c.ab.com=clamp(c.ab.com+6,25,85); c.ab.rehab=clamp(c.ab.rehab-3,25,85);
  let tm=''; try{ tm=tshort(ob.team)+' '; }catch(e){} c.car=`${tm}${ob.pos||'선수'} 출신 · 은퇴 뒤 트레이닝 자격 취득`; return c; }
function medAllPeople(){ const S=G.medSt; if(!S)return []; return [...Object.values(S.t).flatMap(x=>MEDKEYS.map(k=>x&&x[k])),...(S.mkt||[])].filter(Boolean); }
function medObWhere(obid){ if(!G.medSt)return null; for(const tid in G.medSt.t){ const x=G.medSt.t[tid]; for(const k of MEDKEYS)if(x&&x[k]&&x[k].ob===obid){ let t=''; try{ t=tshort(+tid)+' '; }catch(e){} return {k:'med',tid:+tid,role:k,t:`${t}${MEDROLE[k].l}`}; } } return null; }
function medHist(c,tid,a,d){ (c.hist=c.hist||[]).push({y:G.year,d:G.day,t:tid,a,...(d?{x:d}:{})}); if(c.hist.length>20)c.hist.shift(); }
function medSal(tid){ const x=medSeatsOf(tid); return MEDKEYS.reduce((s,k)=>s+(x[k]?x[k].sal:0),0); }
/* ---- init / old-save migration: idempotent, RNG-free (hash only). The current name-only team doctor becomes the hired md ---- */
function medInit(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return 0; if(!G||!G.teams||!G.players)return 0; const o=dobj(G.day);
  const S=G.medSt=G.medSt||{v:1,t:{},mkt:[],ctY:o.m>=11?o.y:o.y-1,ageY:o.y,mon:null}; let n=0;
  for(const t of G.teams){ if(S.t[t.id])continue; const X=S.t[t.id]={};
    for(const k of MEDKEYS){ const key=`seat:${t.id}:${k}:${G.startY??G.year}`, c=mkMed(k,key); if(k==='md'){ const s='doc'+t.id+':'+(t.code||t.id); c.name=nameH(s); c.age=40+Math.floor(u01(s,'da')*20); c.car=['정형외과 전문의','스포츠의학 전문의','재활의학 전문의','대학병원 스포츠의학센터 출신'][Math.floor(u01(s,'dc')*4)]; c.face='doc'+t.id; } /* the name-only doctor of teamDoc (49_person_cards) becomes this person */
      c.yrs=1+Math.floor(medU(key,'yrs')*3); medHist(c,t.id,'재직 중'); X[k]=c; n++; } }
  medMktFill(); return n; }
function medMktFill(tag){ const S=G.medSt; if(!S)return; const ids=new Set(medAllPeople().map(c=>c.id)), mon=tag||S.mon||'0';
  for(const k of MEDKEYS){ let i=0; while(S.mkt.filter(c=>c.role===k).length<MED_MKT_N+stPoolX(MED_MKT_N)&&i<40){ const key=`mkt:${mon}:${k}:${i++}`; const c=k==='at'&&medU(key,'obp')<.3&&medObCand(key)||mkMedCand(k,key); if(ids.has(c.id))continue; ids.add(c.id); S.mkt.push(c); } } }
/* ---- user actions ---- */
function medSev(c){ return c?Math.round(c.sal*Math.max(0,(c.yrs||0)-1)*.5+c.sal*.25):0; }
function medHireWhy(tid,c,years){ if(!c)return '후보가 없습니다.'; if(!(years>=1&&years<=3))return '계약 기간은 1~3년입니다.'; if(c.age>=MED_RET_AGE-1)return `${c.name}은(는) 은퇴를 앞두고 있어 계약하지 않습니다.`;
  if(c.ob){ try{ const ob=(G.ob||[]).find(o=>o.id===c.ob); if(ob&&obWhere(ob).k!=='free')return `${c.name}은(는) 이미 다른 자리를 맡았습니다.`; }catch(e){} } return ''; }
function medPut(tid,c,years,why){ const S=G.medSt, X=S.t[tid]=S.t[tid]||{}, old=X[c.role], pay=medSev(old); S.mkt=S.mkt.filter(x=>x.id!==c.id);
  if(old){ if(pay)ledger(tid,'coach',pay,{ho:'의무 스태프 정산'}); medHist(old,tid,'계약 종료',why||'교체'); old.yrs=0; if(old.age<MED_RET_AGE-1)S.mkt.push(old); }
  c.yrs=years; c.sgY=G.year; X[c.role]=c; medHist(c,tid,'영입',`${years}년 · 연 ${money(c.sal)}`); return {old,pay}; }
function medHire(id,years){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; if(!medOn())return '의무 파트가 아직 꾸려지지 않았습니다.'; years=Math.round(+years); const c=G.medSt.mkt.find(x=>x.id===id);
  const why=medHireWhy(G.user,c,years); if(why)return why; const {old,pay}=medPut(G.user,c,years,'단장 결정에 따른 교체');
  addLog(`${MEDROLE[c.role].l}(으)로 ${c.name}을(를) ${years}년 연 ${money(c.sal)}에 영입했습니다.${old?` 기존 ${old.name}와(과) 결별했습니다(정산 ${money(pay)}).`:''}`); return ''; }
function medFire(role){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp||!medOn())return '구단을 맡고 있지 않습니다.'; const X=G.medSt.t[G.user], c=X&&X[role]; if(!c)return '그 자리에 사람이 없습니다.';
  const pay=medSev(c); if(pay)ledgerMe('coach',pay); X[role]=null; medHist(c,G.user,'계약 종료','단장 해임'); c.yrs=0; if(c.age<MED_RET_AGE-1)G.medSt.mkt.push(c);
  addLog(`${MEDROLE[role].l} ${c.name}을(를) 내보냈습니다(잔여 연봉 정산 ${money(pay)}).`); return ''; }
function medExtTerms(role){ const c=medSeat(G.user,role); if(!c)return null; const sal=round5(Math.max(c.sal,medSalOf(c.role,medDom(c),0))*1.05);
  return {c,add:2,sal,why:c.yrs>=3?'계약이 3년 넘게 남아 있어 지금은 연장하지 않습니다.':c.age>=MED_RET_AGE-2?'은퇴를 앞두고 있어 연장하지 않습니다.':''}; }
function medExtend(role){ if(staffOff())return STAFF_OFF_MSG; const T=medExtTerms(role); if(!T)return '그 자리에 사람이 없습니다.'; if(T.why)return T.why; const c=T.c; c.yrs+=T.add; c.sal=T.sal; medHist(c,G.user,'연장 계약',`${T.add}년 · 연 ${money(c.sal)}`);
  addLog(`${MEDROLE[role].l} ${c.name}와(과) ${T.add}년 연장했습니다(연 ${money(c.sal)}).`); return ''; }
/* ---- AI: same people, same market. Room from budget (prevention tier, plan, cash), raised by contention and injury load;
   vacancies are filled the same day; upgrades monthly when a clearly better affordable candidate exists. Deterministic. ---- */
function medInjLoad(tid,y=G.year){ let d=0; for(const p of Object.values(G.players))for(const h of p.injHist||[])if(h&&h.y===y&&(h.t??p.team)===tid)d+=h.days||0; return d; }
function medLoadRatio(tid){ const L=G.teams.map(t=>medInjLoad(t.id)), a=L.reduce((s,x)=>s+x,0)/Math.max(1,L.length); return a>0?medInjLoad(tid)/a:1; }
function medAiRoom(tid,k,ratio){ const t=team(tid), pl=planOf(t)||'next'; let cap=MED_CAP[k][medOf(tid).prev]||MED_CAP[k][1];
  cap*=pl==='win'||pl==='star'?1.15:pl==='build'?.92:pl==='tight'?.75:1; let cont=false; try{ cont=period()==='post'||rankOf(tid)<=5; }catch(e){} if(cont)cap*=1.08;
  if(ratio>=1.25)cap*=1.2; if((t.cash??0)<0)cap*=.8; return cap; }
function medAiPick(tid,k,cap,min){ const L=(G.medSt.mkt||[]).filter(c=>c.role===k&&!medHireWhy(tid,c,2)&&medDom(c)>min);
  const fit=L.filter(c=>c.sal<=cap).sort((a,b)=>medDom(b)-medDom(a)||a.sal-b.sal||(a.id<b.id?-1:1)); if(fit.length)return fit[0];
  return min<0?L.sort((a,b)=>a.sal-b.sal||medDom(b)-medDom(a)||(a.id<b.id?-1:1))[0]||null:null; } /* never leave a seat empty: cheapest if nothing fits */
function medAiTeam(tid,upgrade){ const X=G.medSt.t[tid]=G.medSt.t[tid]||{}; let ratio=null; const R0=()=>ratio??(ratio=medLoadRatio(tid));
  for(const k of MEDKEYS){ const cur=X[k];
    if(!cur){ let c=medAiPick(tid,k,medAiRoom(tid,k,R0()),-1); if(!c){ medMktFill(); c=medAiPick(tid,k,medAiRoom(tid,k,R0()),-1); } if(c){ medPut(tid,c,2,'공백 보강'); c.aiW=G.day; } continue; }
    if(!upgrade||cur.upY===G.year||cur.sgY===G.year)continue; const need=R0()>=1.25?3:6, c=medAiPick(tid,k,medAiRoom(tid,k,R0()),medDom(cur)+need);
    if(c){ medPut(tid,c,2,R0()>=1.25?'부상 누적에 따른 의무 파트 보강':'더 나은 후보 영입'); c.upY=G.year; c.aiW=G.day; } } }
/* A hire after the regular season already counts toward next season, even if he starts work before Nov 1. Use the existing hire history so pending contracts in saves follow the same rule. */
function medHiredForNextSeason(c,tid,y){ const end=G.cal?.end, cutoff=dnum(y,11,1); if(WORLD_WINTER||!Number.isFinite(end)||end>=cutoff)return false; return (c.hist||[]).some(e=>e.a==='영입'&&e.t===tid&&e.y===y&&e.d>end&&e.d<cutoff); }
/* ---- daily: contracts (Nov 1), ages (Jan 1), market (monthly), AI fill/upgrade ---- */
function medDaily(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; if(!G.medSt)medInit(); const S=G.medSt; if(!S)return; const o=dobj(G.day), me=G.unemp?null:G.user;
  for(const t of G.teams)if(!S.t[t.id])medInit();
  if(S.ageY!==o.y){ S.ageY=o.y; for(const c of medAllPeople())c.age++; S.mkt=S.mkt.filter(c=>c.age<MED_RET_AGE); }
  if(o.m>=11&&S.ctY!==o.y){ S.ctY=o.y; for(const t of G.teams){ const X=S.t[t.id]; if(!X)continue; for(const k of MEDKEYS){ const c=X[k]; if(!c||medHiredForNextSeason(c,t.id,o.y))continue; c.yrs=Math.max(0,(c.yrs||0)-1); if(c.yrs>0)continue;
        if(t.id!==me&&c.age<MED_RET_AGE-2&&medDom(c)>=50){ c.yrs=2; c.sal=round5(Math.max(c.sal,medSalOf(k,medDom(c),0))); medHist(c,t.id,'재계약','2년'); continue; }
        X[k]=null; medHist(c,t.id,'계약 만료'); if(c.age<MED_RET_AGE-1)S.mkt.push(c);
        if(t.id===me)try{ mail('운영팀',`${MEDROLE[k].l} 계약이 끝났습니다`,`${MEDROLE[k].l} ${c.name}의 계약이 끝나 자리가 비었습니다. 의무실 화면에서 새 사람을 뽑아 주세요. 빈자리면 ${k==='md'?'진단과 치료 판단':'재활과 재발 예방'}이 약해집니다.`,{imp:true,kind:'감독'}); }catch(e){} } } }
  const mk=o.y*100+o.m; let up=false; if(S.mon!==mk){ S.mon=mk; up=true; S.mkt=S.mkt.filter(c=>!(medU('leave',mk,c.id)<.15)); S.mkt=S.mkt.filter(c=>{ if(!c.ob)return true; try{ const ob=(G.ob||[]).find(x=>x.id===c.ob); return !ob||obWhere(ob).k==='free'; }catch(e){ return true; } }); medMktFill(String(mk)); }
  for(const t of G.teams)if(t.id!==me)medAiTeam(t.id,up); }
/* ---- effect values ---- */
function medAb(tid,k,ab){ if(!medOn()||staffOff())return 55; if(tid==null)return 55; const c=medSeat(tid,k); return c?c.ab[ab]:45; }
function medEarlyP(tid){ return clamp(.1+(medAb(tid,'md','dx')-55)*.005,.02,.22)+(HOSP[medOf(tid).hosp]&&HOSP[medOf(tid).hosp].dx?.03:0); }
/* serious non-contact injuries (21+ days) caught early. Keyed only on the injury decision key: the same roll after a reload */
function medEarly(p,k,ctx){ if(!medOn()||p.team==null||milServing(p))return 1; const I=INJ[k]; if(!I||I.ev||I.d[0]<21||ctx.cz&&ctx.k)return 1;
  return medU('early',p.id,ctx.day??G.day,ctx.tag||'',ctx.st||'-',G.year)<medEarlyP(p.team)?MED_EARLY_F:1; }
/* width of the shown 결장 예상 range (1 = old text). The range always contains the true length */
function medRangeW(tid){ if(!medOn()||tid==null)return 1; return clamp(1-(medAb(tid,'md','dx')-55)*.018,.55,1.5); }
function medPainAgg(tid){ if(!medOn()||tid==null)return INJ_PAIN_AGG; return clamp(INJ_PAIN_AGG-(medAb(tid,'md','trt')-55)*.004,.2,.4); }
function medRehabV(tid){ let rh=55; try{ rh=coachRehabV(tid); }catch(e){} if(!medOn()||tid==null)return rh; return rh*.7+medAb(tid,'at','rehab')*.3; }
function medRecurV(tid){ let rh=55; try{ rh=coachRehabV(tid); }catch(e){} if(!medOn()||tid==null)return rh; return rh*.6+medAb(tid,'at','trt')*.4; }
/* S&C: the conditioning seats. 근력 강화 is derived from the coach's ratings (no stored field, no RNG) */
/* c.strUp: 근력 강화 gained in club-supported coach study (cafe 12-17 부올; 24_coaches coachStudyGrow). Absent = 0, so existing coaches keep their value */
function cStr(c){ return cStrAt(c,c.strUp||0); }
/* cStr with a given study gain up (coach study preview, 24_coaches coachStudyShownAfter) */
function cStrAt(c,up){ const a=cAb(c); return clamp(Math.round(a.sta*.55+a.pow*.25+a.teach*.2+hn('cstr',String(c.id))*4+(up||0)),25,85); }
function medSncV(tid,farm){ if(tid==null||!G.coach||!G.coach[tid]||staffOff())return 55; const c=coachesWork(tid)[farm?'fn':'cn']; if(!coachActiveNow(c))return 45; let q=1; try{ q=staffQuality(c,'coach',tid); }catch(e){} return clamp((cStr(c)*.6+cAb(c).sta*.4)*q,25,90); }
/* late season (Aug 1 on): fatigue gain of a game */
function medFatF(tid){ if(!medOn()||tid==null)return 1; const o=dobj(G.day); if(o.m<8)return 1; return clamp(1-(medSncV(tid)-55)/500,.95,1.04); }
/* strength growth: pow/stf training value blends in the S&C strength value (12%) */
function coachToolV(p,k,week){ const v=coachToolV0(p,k,week); if((k!=='pow'&&k!=='stf')||!medOn()||p.team==null)return v; return v*.88+(medSncV(p.team)*.7+medSncV(p.team,true)*.3)*.12; }
/* plain Korean effect lines for the person card (numbers from the same formulas) */
function medFxTxt(c,tid){ if(!c)return []; const L=[]; const pct=x=>Math.round(x*100);
  if(c.role==='md'){ const p=clamp(.1+(c.ab.dx-55)*.005,.02,.22), w=clamp(1-(c.ab.dx-55)*.018,.55,1.5), a=clamp(INJ_PAIN_AGG-(c.ab.trt-55)*.004,.2,.4);
    L.push(`21일 넘는 부상의 ${pct(p)}%를 초기에 잡아 결장을 약 ${pct(1-MED_EARLY_F)}% 줄입니다(리그 평균 의사 10%).`); L.push(`결장 예상 범위가 평균의 ${pct(w)}% 폭으로 ${w<.95?'좁습니다':w>1.05?'넓습니다':'보통입니다'}.`); L.push(`진통제 투혼 뒤 악화 확률 ${pct(a)}%(평균 30%).`); }
  else { const r=(c.ab.rehab-55)*.3, t=(c.ab.trt-55)*.4; L.push(`재활 지도 ${dv(c.ab.rehab)}: 부상 회복 기간을 정하는 재활 평가에 30% 반영(평균 대비 ${r>=0?'+':''}${r.toFixed(1)}점).`); L.push(`치료·처치 ${dv(c.ab.trt)}: 같은 부위 재발 위험을 낮추는 평가에 40% 반영(평균 대비 ${t>=0?'+':''}${t.toFixed(1)}점).`); }
  return L; }
function cnFxTxt(c,tid,farm){ if(!c)return []; const s=cStr(c), a=cAb(c).sta, v=s*.6+a*.4, f=clamp(1-(v-55)/500,.95,1.04), pc=Math.round(Math.abs(1-f)*1000)/10;
  return [`근력 강화 ${s}·체력 관리 ${a}: 파워·구위 훈련 평가의 ${farm?'3.6':'8.4'}%를 맡습니다(${v>=55?'평균보다 좋음':'평균보다 낮음'}).`,...(farm?[]:[f<1?`8월부터 경기 피로가 ${pc}% 덜 쌓입니다.`:f>1?`8월부터 경기 피로가 ${pc}% 더 쌓입니다.`:'8월 이후 경기 피로는 평균 수준입니다.'])]; }
