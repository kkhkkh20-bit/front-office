/* ===== HS director phase 3 (cafe 12-06 FC서울): yearly intake quota (입부 티오), admission choice, walk-on fill, 12-month training plan, month advance =====
   Squad size: real Korean high-school baseball clubs carry roughly 30~45 players over three grades, i.e. about 10~15 a year. Every high school takes
   HSI_Q=12 new first-years a year (36 over three grades) plus at most HSQ_IN_MAX=3 transfers a year (13h), so a full squad is about 36~45 (cap 48).
   Intake (Jan 1, amYearStart right after hsdEnroll), the same rule for every live school (13w), never during world build or replay:
     1. Named first-years who chose the school (pipeline entries, gy = Y+2) up to HSI_Q. Over quota: AI coaches keep their best HSI_Q
        (pot with a hashed coach's error); the director picks by hand until Jan 15 (then the best HSI_Q by our estimate). The rest enroll at the
        area school they value most that still has a place (hsdAppeal, never the director's school), else any school with a place.
     2. Open places: 입부 테스트 for up to HSI_WO_MAX of them. The director sees HSI_WO_PER applicants per place (named, 13f hsfWoGen) and admits
        until Feb 28; AI coaches' walk-ons are seeded depth members (13b), so for them steps 2 and 3 look the same.
     3. Whatever is still open is filled with default members (amFill seeded depth members): G.hsq.fq['school#entryYear']=[batters,pitchers].
        The fill is recomputed whenever a named first-year joins (choice, walk-on, a released recruit) before March, never after.
   Intakes before the system ran keep the old fixed 4+3 default members (AM_FN), so nobody already in a squad is removed.
   No main R() calls (hn / hsqU hashes only); walk-on applicants use withRng as before. */
const HSI_Q=12, HSI_WO_MAX=3, HSI_WO_PER=3, HSI_P_N=5, HSI_CH_D=15;
// A school without returning grades needs actual reserves. Count its named
// freshmen once. Use a separate pair of saved counts so old cohorts retain
// their exact seeded players, including the starting point for pitcher names.
const HSI_FOUND_B=12, HSI_FOUND_P=6;
const hsiOn=()=>hsoLive()||hsfOn()&&!!G.unemp;
const hsiQI=()=>{ const H=G.hsq; return H&&H.qi&&H.qi.y===G.year?H.qi:null; };
/* default (seeded) members per grade for one school and entry year: quota fill, else the old fixed numbers */
function hsiFN(sch,ey,lvl,opening){
  const slots=(lvl==='hs'&&G.hsq?.fq?.[sch+'#'+ey])||AM_FN[lvl];
  if(opening!==ey)return slots;
  if(slots.length===4)return [slots[2],slots[3]];
  return [Math.max(9,slots[0]),Math.max(5,slots[1])];
}
/* named first-years of a school for entry year Y (pipeline; walk-ons and released recruits included) */
function hsiNamed(n,Y){ const out=[]; for(const e of Object.values(amPipe().L))if(!e.c&&e.s===n&&e.gy===Y+2&&!e.pm)out.push(e); return out.sort((a,b)=>String(a.id)<String(b.id)?-1:1); }
/* default members = quota minus named first-years; pitchers first up to HSI_P_N of the grade */
function hsiFill(n,Y){ const H=hsqStore(); H.fq=H.fq||{}; const L=hsiNamed(n,Y), g=Math.max(0,HSI_Q-L.length), nP=L.filter(e=>e.P).length, np=Math.min(g,Math.max(0,HSI_P_N-nP));
  const k=n+'#'+Y, old=H.fq[k], slots=H.fq[k]=[g-np,np];
  // Admission and walk-on choices still share the usual twelve places.
  // On opening or re-entry only, the school recruits enough additional
  // local students to carry substitutes through the first three seasons.
  if(hsoLive()&&amFillY(n,Y)===Y&&(!old||old.length===4)){
    const nB=L.length-nP;
    slots.push(Math.max(slots[0],HSI_FOUND_B-nB),Math.max(slots[1],HSI_FOUND_P-nP));
  }
  _hsqMem=null; try{ _amRos=null; _amFE=null; }catch(e){} return slots; }
/* squad size: named members + default members; grades from before the quota keep the old bench allowance (8 a squad, +-lv) */
function hsiSquadN(n,named){
  const S=G.schools?.[n]; if(!S)return 99;
  const Y=G.year,opening=S.fill?amFillY(n,Y):null;
  let g=0,old=0;
  for(let ey=Y;ey>=Y-2;ey--){
    if(opening!=null&&ey<opening)continue;
    const slots=hsiFN(n,ey,'hs',opening);
    g+=slots[0]+slots[1];
    if(slots===AM_FN.hs)old++;
  }
  return Math.round(named+g+amIncoming(n,Y).filter(m=>!amFConv(n,m.ey,!!m.P,m.j)).length+old*(8+((S.lv||55)-55)*.2)/3); }
const hsiAiV=e=>e.pot+hn('hsiAi',e.id)*4;
const hsiMyV=e=>{ try{ return amEstU(e,G.user).v; }catch(x){ return e.pot; } };
/* a recruit over quota enrolls elsewhere: the area school he values most with a place this year (never the director's school) */
function hsiDest(e,from,Y){ const SL=G.schools||{}, J=hsDir(), me=J&&J.n, A=areaDef(e.a)||areaDef((SL[from]||{}).area), room=n=>SL[n]&&n!==from&&n!==me&&hsiNamed(n,Y).length<HSI_Q;
  let L=((A&&A.hs)||[]).filter(room).map(n=>({n,v:hsdAppeal(n,e,{}).tot+hsqU('qd',e.id,n,Y)*.6})).sort((a,b)=>b.v-a.v||(a.n<b.n?-1:1));
  if(!L.length)L=hsqHs().filter(room).map(n=>({n,v:hsqU('qd',e.id,n,Y)})).sort((a,b)=>b.v-a.v||(a.n<b.n?-1:1)); return L.length?L[0].n:null; }
/* QC 12-18 #3: the quota is a hard cap for every school. A released first-year with no school that has a place is unassigned
   (e.s=null, waiting for a place at another school, e.qw=Y): never counted in any squad. hsiWaitDaily retries daily until Feb 28;
   on Mar 1 (walk-on and fill period over) a kid still waiting gives up high-school baseball (removed). Same rule for AI and the director. */
function hsiRelease(e,from,Y){ const to=hsiDest(e,from,Y), J=hsDir(); if(J&&J.wv)J.wv=J.wv.filter(x=>x.id!==e.id);
  if(!to){ e.s=null; e.qr=from; e.qw=Y; const Q=G.hsq&&G.hsq.qi; if(Q&&Q.y===Y){ Q.qw=Q.qw||[]; if(!Q.qw.includes(e.id))Q.qw.push(e.id); } if(G.hsq&&G.hsq.p)delete G.hsq.p[e.id]; _hsqMem=null; try{ _amRos=null; }catch(x){} return null; }
  e.s=to; e.qr=from; delete e.qw;
  if(G.hsq&&G.hsq.p)delete G.hsq.p[e.id]; const Q=G.hsq&&G.hsq.qi; if(Q&&Q.y===Y&&Q.fx&&Q.fx.includes(to))hsiFill(to,Y); _hsqMem=null; try{ _amRos=null; }catch(x){} return to; }
/* Jan 1 intake, every high school (see header). Idempotent per year */
function hsiIntake(Y){ if(!hsiOn())return null; const H=hsqStore(); if(H.qi&&H.qi.y>=Y)return null; const J=G.unemp?hsDir():null, names=hsqHs().slice().sort();
  const Q=H.qi={y:Y,me:J?.n||null,ch:0,keep:[],wo:0,fx:[]};
  for(const n of names){ if(n===J?.n)continue; const L=hsiNamed(n,Y); if(L.length<=HSI_Q)continue; const s=L.slice().sort((a,b)=>hsiAiV(b)-hsiAiV(a)||(String(a.id)<String(b.id)?-1:1)); for(const e of s.slice(HSI_Q))hsiRelease(e,n,Y); }
  for(const n of names)if(n!==J?.n){ hsiFill(n,Y); Q.fx.push(n); }
  if(!J)return Q;
  const mine=hsiNamed(J.n,Y);
  if(mine.length>HSI_Q){ Q.ch=1; hsiFill(J.n,Y);
    try{ mail(J.n,`입부 티오 초과: ${mine.length}명 중 ${HSI_Q}명`,`올해 우리 학교에 오겠다는 신입생이 ${mine.length}명입니다. 입부 티오는 ${HSI_Q}명이라 ${HSI_D(Y)}까지 받을 학생을 골라야 합니다(고르지 않으면 우리 평가 상위 ${HSI_Q}명). 받지 않은 학생은 같은 권역 다른 학교로 갑니다. 고교·대학 › 내 학교 › 영입.`,{kind:'경력',imp:true,acts:[{l:'고르기',a:'hsdGo',v:'rec'}]}); }catch(e){} }
  else hsiSettle(mine.map(e=>e.id));
  return Q; }
const HSI_D=Y=>`${Y}년 1월 ${HSI_CH_D}일`;
/* the director's final list: release the rest, open walk-on places, fill */
function hsiSettle(ids){ const Q=hsiQI(), J=hsDir(); if(!Q||!J)return; const Y=Q.y, keep=new Set(ids.map(String)); for(const e of hsiNamed(J.n,Y))if(!keep.has(String(e.id)))hsiRelease(e,J.n,Y);
  Q.ch=0; Q.keep=hsiNamed(J.n,Y).map(e=>e.id); Q.wo=Math.max(0,Math.min(HSI_WO_MAX,HSI_Q-Q.keep.length)); hsiFill(J.n,Y);
  const W=hsiWaitL(J.n,Y); if(W.length)try{ mail(J.n,`입부 미배정 ${W.length}명`,`${W.map(e=>e.n).join(', ')}: 같은 권역과 다른 권역 학교의 입부 티오(${HSI_Q}명)가 모두 차서 갈 학교가 없습니다. 미배정(다른 학교 정원 대기)으로 2월 말까지 자리가 나는 학교를 기다리고, 그때까지 자리가 없으면 고교 야구부 입부를 포기합니다. 우리 학교 입부는 ${Q.keep.length}명입니다.`,{kind:'경력'}); }catch(e){} }
/* first-years released by school n in year Y that still wait for a place (QC 12-18 #3) */
function hsiWaitL(n,Y){ const Q=G.hsq&&G.hsq.qi, U=amPipe().L; if(!Q||Q.y!==Y||!Q.qw)return []; return Q.qw.map(id=>U[id]).filter(e=>e&&e.s==null&&e.qw===Y&&(n==null||e.qr===n)); }
function hsiWaitDaily(o){ const Q=G.hsq&&G.hsq.qi; if(!Q||!Q.qw||!Q.qw.length||!o||o.y!==Q.y||WORLD_BUILD>0)return; const Y=Q.y, U=amPipe().L, J=hsDir();
  for(const e of hsiWaitL(null,Y)){ const from=e.qr, mine=!!J&&from===J.n;
    if(o.m<=2){ const to=hsiDest(e,from,Y); if(!to)continue; e.s=to; delete e.qw; if(Q.fx&&Q.fx.includes(to))hsiFill(to,Y); _hsqMem=null; try{ _amRos=null; }catch(x){}
      if(mine)try{ mail(J.n,`${e.n} 입부 학교 결정`,`미배정으로 기다리던 ${e.n}이(가) 자리가 난 ${to}에 입부합니다.`,{kind:'경력'}); }catch(x){} }
    else { delete U[e.id]; _hsqMem=null; try{ _amRos=null; }catch(x){}
      if(mine)try{ mail(J.n,`${e.n} 입부 포기`,`2월 말까지 입부 티오가 남은 학교가 없어 미배정이던 ${e.n}이(가) 고교 야구부 입부를 포기했습니다.`,{kind:'경력'}); }catch(x){} } }
  Q.qw=Q.qw.filter(id=>U[id]&&U[id].s==null&&U[id].qw===Y); }
function hsiWhy(){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const Q=hsiQI(); if(!Q||Q.me!==J.n)return '올해 입부 정리는 없습니다.'; if(!Q.ch)return '입부할 학생을 이미 정했습니다.'; return ''; }
/* toggle a pick (UI); confirm with hsiConfirm */
function hsiPick(id){ const w=hsiWhy(); if(w)return w; const Q=hsiQI(), J=hsDir(), e=hsiNamed(J.n,Q.y).find(x=>String(x.id)===String(id)); if(!e)return '입부 희망 학생이 아닙니다.';
  Q.pk=Q.pk||[]; const i=Q.pk.indexOf(String(e.id)); if(i>=0){ Q.pk.splice(i,1); return ''; } if(Q.pk.length>=HSI_Q)return `입부 티오는 ${HSI_Q}명입니다.`; Q.pk.push(String(e.id)); return ''; }
function hsiConfirm(){ const w=hsiWhy(); if(w)return w; const Q=hsiQI(), J=hsDir(), L=hsiNamed(J.n,Q.y), pk=(Q.pk||[]).filter(id=>L.some(e=>String(e.id)===id)); if(!pk.length)return '받을 학생을 한 명 이상 고르세요.';
  hsiSettle(pk); J.log.push({y:Q.y,t:`신입생 ${Q.keep.length}명 입부 확정`}); return ''; }
/* Jan 15 or leaving the post: the picks so far, topped up with our best estimates */
function hsiAuto(){ const Q=hsiQI(), J=hsDir(); if(!Q||!J||!Q.ch)return; const L=hsiNamed(J.n,Q.y), pk=(Q.pk||[]).filter(id=>L.some(e=>String(e.id)===id));
  for(const e of L.slice().sort((a,b)=>hsiMyV(b)-hsiMyV(a)||(String(a.id)<String(b.id)?-1:1))){ if(pk.length>=HSI_Q)break; if(!pk.includes(String(e.id)))pk.push(String(e.id)); }
  hsiSettle(pk); J.log.push({y:Q.y,t:`신입생 ${Q.keep.length}명 입부(자동)`}); }
/* walk-on admits in a quota year (13f): places and applicants */
function hsiWoN(){ const Q=hsiQI(), J=hsDir(); if(!Q||!J||Q.me!==J.n)return null; return Q.ch?-1:Q.wo; }
function hsiDaily(o){ const Q=hsiQI(); if(!Q)return; if(Q.ch&&o.m===1&&o.d>=HSI_CH_D)hsiAuto(); }
/* old saves (before 12-06h): RNG-free, idempotent, nobody removed. Grades enrolled before the quota keep the fixed default members (no fq entry);
   a walk-on list already open this year keeps its old rules (no quota record for this year); stale or broken records are dropped */
function hsiMigrate(){ const H=G.hsq; if(H){ if(H.fq&&typeof H.fq!=='object')H.fq={}; if(H.qi&&(typeof H.qi!=='object'||!(H.qi.y>=G.year-1)))delete H.qi; }
  const J=G.hsDir; if(J&&J.tpP){ if(typeof J.tpP!=='object')J.tpP={}; else { const k0=G.year*12+dobj(G.day).m; for(const k in J.tpP){ const v=J.tpP[k]; if(+k<k0||+k>k0+11||!Array.isArray(v)||!HSF_TP[v[0]])delete J.tpP[k]; } } } }
/* ---------- 12-month training plan: J.tpP {monthKey:[focus,hard]} for this month and the next 11; applied on the 1st (13f hsfMonth) ---------- */
function hsfPlanMonths(){ const k0=hsfMk(), J=hsDir(), P=J&&J.tpP||{}, out=[]; let cur=hsfPlan(); for(let i=0;i<12;i++){ const k=k0+i, v=i===0?null:P[k]; if(v&&HSF_TP[v[0]])cur={f:v[0],h:v[1]?1:0}; out.push({k,y:Math.floor((k-1)/12),m:(k-1)%12+1,f:cur.f,h:cur.h,set:i===0||!!v}); } return out; }
function hsfPlanSet(k,f,h){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; k=+k; const k0=hsfMk(); if(!(k>=k0&&k<=k0+11))return '앞으로 12개월만 정할 수 있습니다.';
  if(k===k0)return f?hsfSetPlan(f,h):''; J.tpP=J.tpP||{}; if(!f){ delete J.tpP[k]; return ''; } if(!HSF_TP[f])return '없는 훈련 계획입니다.'; J.tpP[k]=[f,h&&f!=='bal'?1:0]; return ''; }
/* ---------- advance to the 1st of next month: stops on a decision or an important mail (UI: A.hsMon) ---------- */
function hsdNextM1(){ const o=dobj(G.day); return o.m===12?dnum(o.y+1,1,1):dnum(o.y,o.m+1,1); }
const hsiNeed=m=>!!m&&!m.read&&(m.imp||m.kind==='경력'&&!!(m.acts&&m.acts.length));
function* hsMonthSteps(T){ T=T??hsdNextM1(); const d0=G.day; let n=0; try{ while(G.day<T&&n++<62){ if(blocker())break; const sq=G.mailSeq||0, d=G.day; advance('day');
    const nw=G.mail.filter(m=>+String(m.id).slice(1)>sq); if(G.stops.length||G.live||nw.some(hsiNeed))break; if(G.day===d)break; if(G.day<T)yield G.day; } }
  finally{ const r=G.lastAdv||{}; G.lastAdv={from:d0,to:G.day,days:G.day-d0,w:r.w||0,l:r.l||0}; } }
function hsAdvMonth(){ const it=hsMonthSteps(); let r; do{ r=it.next(); }while(!r.done); return G.day; }
