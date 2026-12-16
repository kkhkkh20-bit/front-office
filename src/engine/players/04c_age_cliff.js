/* Uneven aging and ex-big-leaguer arrival variance (cafe 12-02, owner approved).
   (1) Skill collapse: past the peak one skill can drop sharply in a winter while the rest follow the usual gentle curve.
       Chance by age (age in the season just finished): 31 8% · 32 12% · 33 16% · 34 20% · 35 25% · 36+ 30%, times a fixed
       per-player durability trait (x0.5..x1.5). Drop 6..15 rating points (mean ~9.8). Batters: speed 30% · contact 27% ·
       power 18% · defense 15% · eye 10%. Pitchers: fastball velocity 28% (-2..5 km/h and stuff -35% of the drop) · one pitch
       26% (that pitch's quality; at -12 or worse it leaves the used repertoire) · stuff 18% · control 16% · stamina 12%.
       The overall loss is offset by easing the other skills' declines (deferred June decline first, then this winter's drop;
       never above the start-of-winter value); what this winter cannot absorb is carried (p.agOff, max 6) into later winters,
       Players spared in a winter also age a little more gently (ease = chance x 1.3 overall points, same room rule), so the
       league's average yearly decline stays the same (paired 5-winter runs: mean change per age within about +-0.1).
       A collapsed skill never grows back (develop caps it; velocity is capped at the new value).
   (2) Arrival draw: a foreign or overseas veteran (30+) who signs with one of our clubs gets a one-time deterministic
       decline draw (medical / first camp): severity s = clamp(.25+.12*(age-30)+.35*bigF,.25,1) (bigF from big-league
       games and fame), drop D = ARR_MAX(10)*s*u^2.2 raw overall points (u uniform hash per player; 10 raw is about 15 display points near 60): most mild, a tail heavy.
       Scouting shows only the risk band (aRiskLv), never the draw.
   Both use hash-seeded draws (withRng(rngHash(...))), never the main R() stream, and are off while the world is built. */
const AGCL_P=[[31,.08],[32,.12],[33,.16],[34,.20],[35,.25],[36,.30]], AGCL_MIN=6, AGCL_SPAN=9, AGCL_OFF=1, AGCL_CARRY=6, AGCL_EASE=1.3, AGCL_LOST=-12;
const AGCL_B={spd:.30,con:.27,pow:.18,def:.15,eye:.10}, AGCL_PW={velo:.28,pitch:.26,stf:.18,ctl:.16,sta:.12};
const AGCL_L={con:'컨택',pow:'파워',eye:'선구안',spd:'주력',def:'수비',stf:'구위',ctl:'제구',sta:'체력',velo:'직구 구속'};
const OVR_W={B:{con:.3,pow:.25,eye:.15,spd:.1,def:.2},P:{stf:.44,ctl:.44,sta:.12}};
const hU=function(){ const a=arguments; return withRng(rngHash.apply(null,a),()=>R()); }; /* uniform [0,1) from a hash seed, main stream untouched */
function agDur(p){ return clamp(1-.3*hn('agDur',p.id),.5,1.5); } /* fixed body durability trait (higher = more fragile) */
function agClChance(p,age){ if(age<AGCL_P[0][0])return 0; let c=AGCL_P[AGCL_P.length-1][1]; for(const [a,v] of AGCL_P)if(age<=a){ c=v; break; } return c*agDur(p); }
function agClKeys(p){ return new Set((p.agCl||[]).map(x=>x.k)); }
function agClPick(W,u){ let t=0; for(const k in W)t+=W[k]; let x=u*t; for(const k in W){ x-=W[k]; if(x<=0)return k; } return Object.keys(W).pop(); }
function agPitches(p){ try{ return [...pitchOwnK(p),...(Array.isArray(p.ars)?[]:(p.addP||[]).map(x=>x.k))].filter((k,i,a)=>a.indexOf(k)===i&&!((p.pitchDn||{})[k]<=AGCL_LOST)); }catch(e){ return []; } }
/* ease other declines by up to `need` overall points (weights W), never past the start-of-winter value r0 */
function agOffset(p,need,skip,r0){ const W=p.isP?OVR_W.P:OVR_W.B; const room={}; let tot=0;
  for(const k in W){ if(skip.includes(k)||p.r[k]==null)continue; const dp=Math.max(0,-((p.declP||{})[k]||0)), im=Math.max(0,(r0&&r0[k]!=null?r0[k]:p.r[k])-p.r[k]); room[k]=[dp,im]; tot+=W[k]*(dp+im); }
  if(need<=0||tot<=0)return 0; const f=Math.min(1,need/tot); let got=0;
  for(const k in room){ let [dp,im]=room[k]; let g=(dp+im)*f; const a=Math.min(dp,g); if(a>0){ p.declP[k]+=a; if(Math.abs(p.declP[k])<.05)delete p.declP[k]; g-=a; } if(g>0)p.r[k]=clamp(p.r[k]+Math.min(im,g),20,80); got+=W[k]*(dp+im)*f; }
  if(p.declP&&!Object.keys(p.declP).length)delete p.declP; roundR(p); return got; }
function agCarry(p,need,sk,r0){ const g=agOffset(p,need,[...new Set([...agClKeys(p),...sk])],r0), left=need-g; if(left>.05)p.agOff=Math.round(Math.min(AGCL_CARRY,(p.agOff||0)+left)*100)/100; }
/* called from develop() after the yearly change; age = age in the season just finished */
function ageCliff(p,age,r0,skip){
  if(WORLD_BUILD||skip||!p||!p.r||p.prospect)return null;
  if(p.agOff>0){ const g=agOffset(p,p.agOff,[...agClKeys(p)],r0); p.agOff=Math.round(Math.max(0,p.agOff-g)*100)/100; if(!(p.agOff>.05))delete p.agOff; } /* offset not yet paid by an earlier collapse eases this winter's other declines */
  if(age<AGCL_P[0][0])return null;
  const ch=agClChance(p,age); if(hU('agcl',p.id,G.year)>=ch){ agOffset(p,ch*AGCL_EASE,[...agClKeys(p)],r0); return null; } /* the players spared this winter age a little more gently (league-wide decline stays about the same) */
  const u2=hU('agclK',p.id,G.year), u3=hU('agclD',p.id,G.year), d=Math.round((AGCL_MIN+AGCL_SPAN*Math.pow(u3,1.4))*10)/10;
  let W=p.isP?{...AGCL_PW}:{...AGCL_B}; for(const k of agClKeys(p))if(k!=='pitch')delete W[k];
  const PL=p.isP?agPitches(p):[]; if(p.isP&&!PL.length)delete W.pitch; for(const k in W)if(k!=='velo'&&k!=='pitch'&&!(p.r[k]>=20+AGCL_MIN))delete W[k];
  if(!Object.keys(W).length)return null;
  const k=agClPick(W,u2), o0=ovr(p); let ev=null;
  if(k==='pitch'){ const pk=PL[Math.floor(hU('agclP',p.id,G.year)*PL.length)]; p.pitchDn=p.pitchDn||{}; p.pitchDn[pk]=Math.round(((p.pitchDn[pk]||0)-d)*10)/10;
    ev={y:G.year,k:'pitch',pk,d,lost:p.pitchDn[pk]<=AGCL_LOST}; }
  else if(k==='velo'){ const kv=Math.round(d/3*10)/10; p.velo=Math.round(((p.velo||145)-kv)*10)/10; const s=Math.min(p.r.stf-20,d*.35); p.r.stf=clamp(p.r.stf-s,20,80); roundR(p); ev={y:G.year,k:'velo',d:kv,s:Math.round(s*10)/10,cap:p.velo}; agCarry(p,(o0-ovr(p))*AGCL_OFF,['stf'],r0); }
  else { const v=clamp(p.r[k]-d,20,80), dd=p.r[k]-v; p.r[k]=v; if(p.declP&&p.declP[k]){ delete p.declP[k]; if(!Object.keys(p.declP).length)delete p.declP; } roundR(p); ev={y:G.year,k,d:Math.round(dd*10)/10}; agCarry(p,(o0-ovr(p))*AGCL_OFF,[k],r0); }
  ev.o=Math.round((ovr(p)-o0)*10)/10; (p.agCl=p.agCl||[]).push(ev); if(p.agCl.length>6)p.agCl.shift();
  story(p,`${G.year} 겨울 ${agClTxt(ev)}`,'age');
  if(p.team===G.user&&!G.unemp)try{ mail('코치진',`급격한 노쇠: ${p.name}`,`${p.name}(${posLabel(p)}, ${age+1}세)의 ${agClTxt(ev)}. 다른 능력은 평소처럼 완만하게 떨어졌습니다. 한 번 무너진 능력은 다시 오르지 않습니다.`,{kind:'육성'}); }catch(e){}
  return ev; }
function agClTxt(e){ if(!e)return ''; if(e.k==='pitch')return `${e.pk} 완성도 급감${e.lost?'(실전에서 쓰지 못함)':''}`; if(e.k==='velo')return `직구 구속 급감(-${e.d}km/h)`; return `${AGCL_L[e.k]||e.k} 급감`; }
/* develop() hooks: a collapsed skill never grows back */
function agClCapDk(p,k,dk){ return dk>0&&p.agCl&&p.agCl.some(e=>e.k===k)?0:dk; }
function agClCapVelo(p){ const e=p.agCl&&p.agCl.filter(x=>x.k==='velo').pop(); if(e&&p.velo>e.cap)p.velo=e.cap; if(e&&p.velo<e.cap)e.cap=p.velo; }
function pitchDnOf(p,k){ return (p&&p.pitchDn&&p.pitchDn[k])||0; }

/* ===== (2) arrival draw ===== */
function aBigF(p){ let f=clamp((p.mlbG||0)/300,0,1); try{ if(typeof fameOfP==='function')f=Math.max(f,clamp((fameOfP(p)-300)/500,0,1)); const e=p.ovRecruit&&typeof wpsGet==='function'?wpsGet(p.id):null; if(e&&typeof fameOfE==='function')f=Math.max(f,clamp((fameOfE(e)-300)/500,0,1)); }catch(e){} return f; } /* overseas-roster recruits carry their big-league fame on the compact entry */
function aSev(p){ return clamp(.25+.12*((p.age||0)-30)+.35*aBigF(p),.25,1); }
function aRiskOn(p){ return !!(p&&(p.foreign||p.ovRecruit)&&!p.arrD&&(p.age||0)>=30&&!p.fkbo&&!(p.hist||[]).some(h=>h&&h.lvl==='1군')); } /* players who already played in our league are known quantities */
/* public risk band for scouting (no draw revealed): expected and 90th-percentile overall loss */
function aRiskLv(p){ if(!aRiskOn(p))return null; const s=aSev(p), mx=ARR_MAX*s, ex=mx/3.2, p90=mx*Math.pow(.9,2.2); return {s,ex:Math.round(ex*10)/10,p90:Math.round(p90*10)/10,lv:s>=.7?'high':s>=.45?'mid':'low'}; }
function arrivalDecline(p,tid){
  if(WORLD_BUILD||!aRiskOn(p)||!p.r)return null;
  const s=aSev(p), u=hU('arrD',p.id), D=ARR_MAX*s*Math.pow(u,2.2), o0=ovr(p);
  const W=p.isP?OVR_W.P:OVR_W.B, sh={}; let wt=0; /* body skills fall first */
  for(const k in W){ if(p.r[k]==null)continue; sh[k]=Math.max(.15,(PHYS[k]??.3)+.4)*(1+.3*hn('arrS'+k,p.id)); wt+=W[k]*sh[k]; }
  const f=wt>0?D/wt:0; for(const k in sh)p.r[k]=clamp(p.r[k]-f*sh[k],20,80);
  if(p.isP&&p.velo)p.velo=Math.round((p.velo-D*.2)*10)/10; roundR(p);
  const got=Math.round((o0-ovr(p))*10)/10; p.arrD={y:G.year,fy:p.fy??G.year,d:got,s:Math.round(s*100)/100,tid};
  p.pot=Math.max(ovr(p),Math.min(p.pot||0,(p.pot||0)-got)); if(p.gy&&p.gy.o>ovr(p))p.gy.o=Math.floor(ovr(p)*100+1e-6)/100;
  if(got>=4){ story(p,`${G.year} 입국 후 메디컬·첫 훈련: 예상보다 몸 상태가 떨어져 있었다`,'age');
    if(tid===G.user&&!G.unemp)try{ mail('코치진',`입국 점검: ${p.name}`,`${p.name}(${posLabel(p)}, ${p.age}세)이 입국 후 메디컬과 첫 훈련을 마쳤습니다. 스카우트 보고서보다 기량이 ${got>=9?'크게 ':''}떨어져 있습니다(종합 약 -${dv0d(o0,ovr(p))}). 나이와 빅리그 경력이 많은 선수일수록 이런 위험이 큽니다.`,{kind:'외국인'}); }catch(e){} }
  return p.arrD; }
function dv0d(a,b){ try{ return Math.max(0,dv(a)-dv(b)); }catch(e){ return Math.round(a-b); } }
const ARR_MAX=10;
const AGCL_TIP='31세가 넘으면 겨울마다 능력 하나가 크게 떨어질 수 있습니다(나이가 많을수록, 몸이 약한 선수일수록 잦음). 나머지 능력은 평소처럼 완만하게 떨어지고, 무너진 능력은 다시 오르지 않습니다.';
/* risk text for scouting cards: the band, in display points, never the draw */
function aRiskTxt(p){ const a=aRiskLv(p); if(!a)return ''; const o=ovr(p); return `30세 이상 해외 베테랑은 입국 후 메디컬·첫 훈련에서 실제 기량이 스카우트 평가보다 낮게 나올 수 있습니다. 나이가 많고 빅리그 경력·명성이 클수록 폭이 큽니다. 이 선수: 평균 약 -${dv0d(o,o-a.ex)}, 나쁘면 -${dv0d(o,o-a.p90)}까지(종합). 계약해야 알 수 있습니다.`; }
/* overseas compact rows (G.wps / G.ovr, ratings only): same chance and drop on one rating, the same offset/ease against this
   year's uniform decline (no carry, no pitch/velocity there). Called inside their seeded new-year loops; hU nests its own seed */
function agClCompact(e,r0){
  if(WORLD_BUILD||!e||!e.r||e.ret||!Number.isFinite(e.a))return null; const age=e.a-1; if(age<AGCL_P[0][0])return null;
  const W=e.P?OVR_W.P:OVR_W.B, room=k=>Math.max(0,(r0[k]??e.r[k])-e.r[k]);
  const ease=(need,skip)=>{ let tot=0; for(const k in W)if(k!==skip&&e.r[k]!=null)tot+=W[k]*room(k); if(need<=0||tot<=0)return; const f=Math.min(1,need/tot); for(const k in W)if(k!==skip&&e.r[k]!=null)e.r[k]=Math.round(clamp(e.r[k]+room(k)*f,20,80)*10)/10; };
  const ch=agClChance({id:'c'+e.i},age); if(hU('agclC',e.i,G.year)>=ch){ ease(ch*AGCL_EASE,null); return null; }
  const B=e.P?AGCL_PW:AGCL_B, done=new Set((e.agCl||[]).map(x=>x.k)), Wk={}; for(const k in B)if(W[k]&&e.r[k]>=20+AGCL_MIN&&!done.has(k))Wk[k]=B[k]; if(!Object.keys(Wk).length)return null;
  const k=agClPick(Wk,hU('agclCK',e.i,G.year)), d=Math.round((AGCL_MIN+AGCL_SPAN*Math.pow(hU('agclCD',e.i,G.year),1.4))*10)/10, o0=wpsOvr(e);
  e.r[k]=Math.round(clamp(e.r[k]-d,20,80)*10)/10; ease((o0-wpsOvr(e))*AGCL_OFF,k); const ev={y:G.year,k,d}; (e.agCl=e.agCl||[]).push(ev); if(e.agCl.length>4)e.agCl.shift(); return ev; }
