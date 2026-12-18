/* 투구 동작은 선수 고정 속성이다. 기존 저장은 식별자 기반으로 복원하며 경기 난수를 소비하지 않는다. */
const DELIVERY_LABEL={overhand:'오버핸드',three_quarter:'스리쿼터',sidearm:'사이드암',submarine:'언더핸드'};
const DELIVERY_KEY=Object.fromEntries(Object.entries(DELIVERY_LABEL).map(([k,v])=>[v,k]));
/* cafe 12-17: pitchers made after world build roll sidearm/submarine about 12% (was about 19%). World build and older pitchers keep their stored look; display only, hash only (no main R()) */
function pitchDeliveryNew(p){ if(typeof WORLD_BUILD!=="undefined"&&WORLD_BUILD)return pitchDelivery(p); if(p&&DELIVERY_LABEL[p.delivery])return p.delivery; const n=seededRand("delivery:"+(p?.id||0))(); return n<.04?"submarine":n<.12?"sidearm":n<.45?"three_quarter":"overhand"; }
function pitchDelivery(p){if(p&&DELIVERY_LABEL[p.delivery])return p.delivery;const n=seededRand('delivery:'+(p?.id||0))();return n<.055?'submarine':n<.19?'sidearm':n<.52?'three_quarter':'overhand';}
/* ===== 세부 능력: 화면에 보이는 세부 능력과 경기 시뮬레이션이 같은 값을 쓴다 =====
   선수 상세의 세부 능력(좌·우 상대, 삼진 회피, 갭 파워, 도루, 주루 센스, 수비 범위, 포구, 송구, 병살·중계, 도루 저지,
   무브먼트, 구종, 견제, 땅볼·뜬공 성향)은 모두 같은 고정 성향 값(trt)에서 나오고, 1군·퓨처스 경기 결과에 똑같이 반영된다 */
const trt=(p,k,s)=>hn('dt'+k,p.id)*(s||4);

/* Preferred plays are derived on demand. Positive values mean patience at the
   plate or pull on contact, depending on the axis. World generation uses neither. */
const plateOf=b=>b?.rsStyle&&WORLD_BUILD===0?b.rsStyle.ap*1.25:trt(b,'approach',1);
function batterPlatePreference(b){
  if(WORLD_BUILD>0)return 0;
  const patience=plateOf(b);
  return Math.abs(patience)>=1.15?Math.sign(patience):0;
}
function batterSprayPreference(pull){
  return WORLD_BUILD===0&&Math.abs(pull)>=1.15?Math.sign(pull):0;
}
const PITCHES=['슬라이더','커브','체인지업','포크','커터','투심','스위퍼'];
/* New pitch types (cafe 12-14): sinker, splitter, knuckle curve, knuckleball. PITCHES (and so every hash-drawn base arsenal) is unchanged.
   Only pitchers made after the new-game world is built get them: xpAssign (called by newPlayer) stores p.xpt=[[new, replaced base pitch]]
   from rngHash on the id (no main R()); a knuckleballer is [['너클볼','*']] (knuckleball + his first two base pitches). Old players never change.
   Camps can teach the first three (79_camps addPitch); the editor offers all four (PITCHES_ALL). XP_OFF>0 turns assignment off (newGame, harness).
   A brand-new save starts them after its first regular season (xpLive): the start world, its founding draft, foreign market and first season stay as on main. */
function xpLive(){ if(!G||G.startY==null)return true; return G.year>G.startY||(G.year===G.startY&&!!G.cal&&G.cal.y===G.year&&G.day>G.cal.end); } /* startY = the first season */
const PITCHES_X=['싱커','스플리터','너클커브','너클볼'], PITCHES_ALL=[...PITCHES,...PITCHES_X];
const XP_SWAP=[['싱커','투심',.45,.10],['스플리터','포크',.40,.10],['너클커브','커브',.18,0]]; /* [new, its usual base pitch, chance when that base pitch is owned, chance to replace another non-base pitch otherwise] */
const XP_KN=.004; /* knuckleballers are very rare: about 1 in 250 new pitchers */
let XP_OFF=0;
function xpAssign(p){ if(!p||!p.isP||WORLD_BUILD>0||XP_OFF||Array.isArray(p.ars)||!xpLive())return; const u=k=>(rngHash('xpt1214',p.id,k)>>>0)/4294967296, own=pitchOwnK0(p), L=[];
  if(u('kn')<XP_KN){ p.xpt=[['너클볼','*']]; return; }
  const base=new Set(XP_SWAP.map(x=>x[1]));
  for(const [n,o,a,b] of XP_SWAP){ if(own.includes(o)){ if(u(n)<a)L.push([n,o]); } else if(b&&u(n)<b){ const t=[...own].reverse().find(k=>!base.has(k)&&!L.some(x=>x[1]===k)); if(t)L.push([n,t]); } }
  if(L.length)p.xpt=L; }
/* Match the live repertoire. Relievers leave later pitches unused, development can
   replace one, and a lost pitch should no longer affect contact or wild pitches. */
function xpHas(p,k){
  if(Array.isArray(p.ars)){
    if(!p.ars.some(x=>x.k===k))return false;
  }else{
    if(p.addP&&p.addP.some(x=>x.k===k))return pitchDnOf(p,k)>AGCL_LOST;
    if(!p.xpt||!p.xpt.some(x=>x[0]===k))return false;
  }
  return pitchActiveK(p).includes(k);
}
/* ground-ball lean of the new pitches (MLB: sinkerballers ~52% GB vs ~43% league; splitters a little above average). 0 for every player without one */
function xpGb(p){ if(!p.xpt&&!p.ars&&!p.addP)return 0; return (xpHas(p,'싱커')?.8:0)+(xpHas(p,'스플리터')?.25:0)+(xpHas(p,'너클볼')?.2:0); }
/* knuckleball share 0..1: 1 for a knuckleballer, editor arsenals by the usage share (70% or more counts fully) */
function knShare(p){ if(!p||(!p.ars&&!p.xpt)||!xpHas(p,'너클볼'))return 0;
  return Array.isArray(p.ars)?clamp((pitchUseOf(p,'너클볼')||0)/70,0,1):1; }
const knWP=p=>1+1.5*knShare(p), knPB=p=>1+4*knShare(p); /* knuckleballers: wild pitches x2.5, passed balls x5 (MLB knuckleball catchers) */
function naturalGbT(p){ return clamp(hn('gb',p.id)+xpGb(p),-1.6,1.6); }
function gbT(p){ return clamp(naturalGbT(p)+rxD(p,'gb')/15,-2,2); } /* cafe 12-15: editor offset on top of the clamped natural value (shown 20~80 internal), see mentalOf */ /* +면 땅볼형 */
/* 삼진 회피(세부 능력): 경기 계산의 삼진 확률과 같은 비중(컨택 .7·선구 .3, 11-15)과 삼진 성향 */
function kAvoidV(p){ return p.r.con*.7+p.r.eye*.3+trt(p,'k'); }
/* 구종: 상세 화면과 같은 규칙으로 고른다 */
/* 구종: 선수마다 보유 구종(직구 + 변화구 3~4개)과 완성도는 고정이고, 보직은 '쓰는 구종'만 정한다.
   선발은 보유 구종을 모두 쓰고, 계투는 주로 쓰는 1~2개만 던진다(나머지는 보유로 남아 선발로 돌아가면 다시 쓴다). 쓰는 구종 수가 경기 계산(타순 세 바퀴째)에 들어간다 */
/* editor arsenal override (owner 12-12 구종 tab): p.ars=[{k,q,u}] replaces the hash-drawn pitches (q = grade offset vs 구위, u = usage share), p.fbU = fastball share. Absent = unchanged. */
const pitchArsE=(p,k)=>Array.isArray(p.ars)?p.ars.find(x=>x.k===k):null;
/* Camp pitches in older edited saves may lack u. Use the old fallback weight,
   then normalize once to the same 100 points used by the editor, without writing on read. */
function pitchShares(p){
  const d=100/(p.ars.length+1);
  const weights=[p.fbU,...p.ars.map(x=>x.u)].map(u=>Number.isFinite(u)&&u>=0?u:d);
  return edrArsNorm(weights)||edrArsNorm(weights.map(()=>1));
}
function pitchUseOf(p,name,shares){
  if(!Array.isArray(p.ars))return null;
  if(name==='직구')return (shares||pitchShares(p))[0];
  const i=p.ars.findIndex(x=>x.k===name);
  return i<0?null:(shares||pitchShares(p))[i+1];
}
function pitchQ(p,k,stfV){ const e=pitchArsE(p,k); return e?stfV+(+e.q||0)+pitchDnOf(p,k):stfV+trt(p,'p'+k,6)+pitchDnOf(p,k)+pitchHsGain(p,k)+(k==='너클볼'?5:0); } /* a knuckleballer's knuckleball is his best pitch */
// Only the original draw is a pure function of the id. Give every caller a copy
// so role changes, training and pitch swaps never modify the cached order.
const pitchBaseOrder=new WeakMap();
function pitchOwnK0(p){
  const id=p.id, old=pitchBaseOrder.get(p);
  if(old&&old.id===id)return old.keys.slice();
  const keys=[...PITCHES].sort((a,b)=>hn('pt'+a,id)-hn('pt'+b,id)).slice(0,3+(u01('np',id)>.5?1:0));
  pitchBaseOrder.set(p,{id,keys});
  return keys.slice();
}
function pitchOwnK(p){ if(Array.isArray(p.ars))return p.ars.map(x=>x.k);
  let own=pitchOwnK0(p);
  if(p.xpt)for(const [n,o] of p.xpt){ if(o==='*'){ own=[n,...own.slice(0,2)]; break; } const i=own.indexOf(o); if(i>=0)own[i]=n; }
  if(p.hsChange&&!own.includes('체인지업'))own[own.length-1]='체인지업';
  return own;
}
const pitchHsGain=(p,k)=>k==='체인지업'?(p.hsChange||0):0;
function pitchUseN(p){ return isSPr(p)?99:1+(u01('np',p.id)>.4?1:0); }
function arsenalAll(p,stfV){ const velo=veloSim(p); const own=pitchOwnK(p); const add=Array.isArray(p.ars)?[]:(p.addP||[]).filter(x=>!own.includes(x.k)).map(x=>[x.k,stfV+x.q+pitchDnOf(p,x.k)]); return [['직구',stfV+(velo-145)*.8+trt(p,'fb',3)],...own.map(k=>[k,pitchQ(p,k,stfV)]),...add]; } /* 보유 구종 전체 */
// Use the same active repertoire for pitch selection, matchup bonuses,
// ground-ball tendencies and knuckleball effects. A disabled pitch must
// not occupy one of a reliever's limited slots.
function pitchActiveK(p,shares){
  const weights=shares||(Array.isArray(p.ars)?pitchShares(p):null);
  return pitchOwnK(p).filter(k=>pitchDnOf(p,k)>AGCL_LOST&&pitchUseOf(p,k,weights)!==0).slice(0,pitchUseN(p));
}
function arsenal(p,stfV){ const velo=veloSim(p);
  const shares=Array.isArray(p.ars)?pitchShares(p):null;
  const pool=pitchActiveK(p,shares);
  const add=Array.isArray(p.ars)?[]:(p.addP||[]).filter(x=>!pool.includes(x.k)&&!(pitchDnOf(p,x.k)<=AGCL_LOST)).map(x=>[x.k,stfV+x.q+pitchDnOf(p,x.k)]); /* 캠프에서 새로 익힌 구종 */
  const list=[...pool.map(k=>[k,pitchQ(p,k,stfV)]),...add];
  /* Keep one usable pitch if all edited nonzero pitches were lost to aging. */
  if(pitchUseOf(p,'직구',shares)!==0||!list.length)list.unshift(['직구',stfV+(velo-145)*.8+trt(p,'fb',3)]);
  return list; }
const _ak=new Map();
function arsenalK(p){ const key=p.r.stf+':'+isSPr(p)+':'+(p.velo||0)+':'+(p.hsChange||0)+':'+JSON.stringify(p.addP||[])+(p.pitchDn?JSON.stringify(p.pitchDn):'')+(p.ars?JSON.stringify(p.ars)+':'+p.fbU:''); const c=_ak.get(p.id); if(c&&c.k===key)return c.v;
  const best=Math.max(...arsenal(p,p.r.stf).map(x=>x[1])); const v=clamp((best-p.r.stf-4)*.0016,-.012,.025); _ak.set(p.id,{k:key,v}); return v; }
/* 구종 수: 타순이 돌수록 타자가 공에 익숙해진다. 구종이 많을수록 덜하다(기본 2구종 1.6 → 6구종 0.4, 두 바퀴째 0.6배 · 세 바퀴째 1.4배 · 네 바퀴째 2.4배) */
const _pn=new Map();
function pitchN(p){ const k=(p.addP||[]).length+':'+isSPr(p)+(p.pitchDn?JSON.stringify(p.pitchDn):'')+(p.ars?JSON.stringify(p.ars)+':'+p.fbU:''); /* 구종 수는 isSPr(선발형) 기준이라 캐시 키도 같게(검수 11-07) */ const c=_pn.get(p.id); if(c&&c.k===k)return c.v; const v=arsenal(p,p.r.stf).length; _pn.set(p.id,{k,v}); return v; }
function ttoPenalty(n,bf){ if(!(bf>=9))return 0; return (bf>=27?2.4:bf>=18?1.4:.6)*(WORLD_BUILD>0?1:3)*clamp(1.6-.3*(n-2),.4,1.6); }
function ttoPen(p,bf){ return bf>=9?ttoPenalty(pitchN(p),bf)*playStyleTto(p):0; } /* engine audit 11-30: 측정 출루율 .325/.329/.335(타순 바퀴)로 약했고 1.7배에서도 .326/.328/.333 → 3배 */ /* 11-15 투수 감사: 두 바퀴째에 불이익이 없어 타순 첫·두 바퀴 성적이 같았다(실제는 바퀴마다 wOBA 약 +.010). 두 바퀴째 0.6배, 세 바퀴째 1.4배, 네 바퀴째 2.4배 */
/* 좌우 상대: 타자 쪽 절반, 투수 쪽 절반을 반영해 같은 손 대결이 불리해진다 */
function platB(b,p){ const vsL=p.th==='좌'; const L=b.bt==='좌'?-4:b.bt==='양'?0:2, Rr=b.bt==='좌'?2:b.bt==='양'?0:-1; return vsL?L+trt(b,'vl',3)+rxD(b,'vl'):Rr+trt(b,'vr',3)+rxD(b,'vr'); }
const platB0=(b,vsL)=>vsL?(b.bt==='좌'?-4:b.bt==='양'?0:2):(b.bt==='좌'?2:b.bt==='양'?0:-1); /* hand part of platB (screens) */
function platP(p,b){ const side=b.bt==='양'?(p.th==='좌'?'우':'좌'):b.bt; const Lp=p.th==='좌'?3:-2; return side==='좌'?Lp+trt(p,'vl',3)+rxD(p,'vl'):-Lp/2+trt(p,'vr',3)+rxD(p,'vr'); }
/* 수비 쪽 세부 값 */
const holdOf=p=>50+trt(p,'hold',8)+rxD(p,'hold');
function catArm(c){ return c?c.r.def+(DEF_SPLIT?dsubRel(c,'C','arm'):trt(c,'arm'))+playStyleCArm(c)+rxD(c,'cs'):50; } /* 도루 저지는 포수 송구(어깨). 11-15 전에는 블로킹 값(cat)을 썼는데 화면의 '송구(어깨)'는 경기에 안 쓰였다. 블로킹은 포수 리드(catLead)에 15% */
const OF0=50, CA0=55, IF0=52;
/* ===== 멘탈·기복·포수 리드 (2026-11-02) — 모두 리그 평균이 0이라 리그 전체 성적은 그대로 두고 선수 사이 차이만 만든다 =====
   멘탈(승부처 집중): 득점권·경기 후반 접전·포스트시즌에서만 능력에 더해진다. 해결사 타자·위기에 강한 투수. 프로의식이 높고 기질이 안정될수록 조금 높다.
   기복(일관성): 경기마다의 컨디션 흔들림과 몇 주 단위 슬럼프·상승세의 폭. 프로의식이 높을수록 기복이 적다.
   포수 리드: 포수 수비·리드 감각·블로킹이 투수 전원의 안정감(투구 결과)에 더해진다. 같은 투수와 많이 호흡을 맞출수록 조금 더 좋아진다(배터리 호흡) */
const persV=(p,k)=>p.pers&&p.pers[k]!=null?p.pers[k]:12;
/* cafe 12-15 (editor stuck at 90/87): the natural value keeps its old clamp; an editor offset (rx) goes on top, up to +-2.5 (= internal 20~80 on
   screen). Unedited players (no rx) are unchanged */
function mentalOf(p){ return clamp(clamp(hn('dtmen',p.id)*.8+(persV(p,'pro')-12)/8*.35-(persV(p,'temp')-12)/8*.25,-2.2,2.2)+rxD(p,'cmp')/12,-2.5,2.5); }
function consOf(p){ return clamp(clamp(hn('dtcons',p.id)*.7+(persV(p,'pro')-12)/8*.6,-2,2)+rxD(p,'cns')/12,-2.5,2.5); }
const volF=p=>clamp(1-.22*consOf(p),.55,1.5)*(p.isP?1+.35*knShare(p):1); /* knuckleball: a wider swing from game to game */
const mentalRt=p=>Math.round(clamp(50+mentalOf(p)*12,20,85)), consRt=p=>Math.round(clamp(50+consOf(p)*12,20,85)); /* 화면용 0~100 */
function catLead(c){ return c?c.r.def*.55+(50+trt(c,'lead',7))*.3+(50+blkOff(c))*.15+Math.min(4,Math.max(0,(c.age||25)-24)*.4):50; } /* 수비 55% · 리드 감각 30% · 블로킹 15% · 경험(나이) */
const CL0=57, CLW=.14; /* 주전 포수 평균 리드(리그 평균 성적을 그대로 두는 기준점, 11-15 측정 56.4)와 리드 1점당 투수 능력 보정.
   11-15 수비 감사(세계 16개): 예전 무게 .28에서 포수 리드만으로 팀 실점 표준편차 12점(포수 수비 1점당 리드로 약 1.5점 + 도루 저지 0.5점, 유격수 수비 1점은 약 1.35점). ABS(자동 볼 판정)로 프레이밍이 없는 리그라 절반으로 */
function chemOf(p,cid){ if(!p||cid==null||!p.chem)return 0; const n=p.chem[cid]||0; if(!n)return 0; return (Math.min(1,n/40)-.5)*1.2; } /* 배터리 호흡: 같이 몇 경기 안 맞췄으면 -0.6 쪽, 40경기 넘게 맞추면 +0.6(처음 만나는 짝은 0). 한 시즌 평균은 0 안팎 */
let CLUTCH=0, SIMDAY=null; /* 지금 타석의 승부처 정도(0~1.1), 지금 시뮬 중인 경기 날짜 */
function sideTraits(fs){ let c=null, of=[], inf=[]; for(const q of fs.order){ const k=fs.posOf[q.id]; if(k==='C')c=q; else if(k==='LF'||k==='CF'||k==='RF')of.push(defBase(q,k)+(k==='RF'?3:0)+(DEF_SPLIT?dsubRel(q,k,'arm')+DSUB_OFARM:trt(q,'arm'))); else if(k==='SS'||k==='2B')inf.push(dpV(q,k)); }
  fs.cArm=catArm(c); fs.cLead=catLead(c); fs.cId=c?c.id:null; fs.ofArm=of.length?sum(of)/of.length:OF0; fs.ifD=inf.length?sum(inf)/inf.length:IF0; }
function stealTry(fs){ return clamp(1-((fs.cArm??CA0)-CA0)*.012-(fs.cur&&RT2_ON()?(quickV(fs.cur)-50)*.006:0),.6,1.4)*playStylePick(fs.cur); } /* ratings-1213: quick delivery (time to plate) also stops runners going */
function stealAdj(r,fs){ return (trt(r,'sb')+rxD(r,'sb'))*.004-((fs.cArm??CA0)-CA0)*.006-(holdOf(fs.cur)-50)*.003-(fs.cur&&RT2_ON()?(quickV(fs.cur)-50)*.003:0); }
function runAdj(r,fs){ return (trt(r,'br')+rxD(r,'br'))*.004-((fs.ofArm??OF0)-OF0)*.005; }
function dpF(b,p,fs){ return clamp(1+(50-b.r.spd)*.012+gbT(p)*.18+((fs.ifD??IF0)-IF0)*.008,.35,2); }
/* 수비 범위·포구까지 넣은 개인 수비 값 */
function fieldV(p,pos){ return DEF_SPLIT?defBase(p,pos)+(dsubRel(p,pos,'rng')+dsubRel(p,pos,'fld'))*.5:defAt(p,pos)+(trt(p,'rng')+trt(p,'fld'))*.5; }
/* 병살·중계(유격·2루): 고정 성향(dp)에 송구(어깨) 절반. dpShow는 화면용(종합 수비 자리에 스카우트 추정을 넣을 수 있다) */
function dpShow(p,def){ return (def??p.r.def)+(DEF_SPLIT?trt(p,'dp')*.7+dsubRel(p,p.pos,'arm')*.5:trt(p,'dp'))+rxD(p,'dp'); }
function dpV(p,pos){ return (DEF_SPLIT?defBase(p,pos)+trt(p,'dp')*.7+dsubRel(p,pos,'arm')*.5:defAt(p,pos)+trt(p,'dp'))+rxD(p,'dp'); }
/* 세부 수비 능력이 이름대로 쓰인다(11-15 수비 감사: 수비 범위와 포구가 똑같이 섞여 안타·실책 모두에 반씩 들어가고, 내야 송구는 어디에도 안 쓰였다)
   - 수비 범위(rng): 인플레이 타구를 아웃으로 만드는 확률(46b_bip). 투수 앞 땅볼은 투수의 '견제·수비'
   - 포구(fld): 실책. 내야 땅볼 실책은 절반 가까이가 송구 실책이라 포구 60% · 송구(어깨) 40%
   - 송구(어깨): 내야 땅볼 송구 실책, 외야 주자 진루 억제(runAdj), 포수 도루 저지(catArm)
   - 병살·중계(dp): 유격·2루 병살(dpF). 리그 평균은 세부 값 평균이 0이라 그대로다 */
function rngV(p,pos){ return pos==='P'?DEF0+(holdOf(p)-50)*.5:DEF_SPLIT?defBase(p,pos)+dsubRel(p,pos,'rng'):defAt(p,pos)+trt(p,'rng'); }
function errV(p,pos,gb){ if(pos==='P')return DEF0+(holdOf(p)-50)*.5; const ifl=gb&&(pos==='SS'||pos==='3B'||pos==='2B'||pos==='1B'); if(DEF_SPLIT)return defBase(p,pos)+(ifl?dsubRel(p,pos,'fld')*.6+(dsubRel(p,pos,'arm')+accOff(p))*.4:dsubRel(p,pos,'fld')); /* ratings-1213: infield throwing errors read throwing accuracy */ return defAt(p,pos)+(ifl?trt(p,'fld')*.6+trt(p,'arm')*.4:trt(p,'fld')); }
/* ===== 퓨처스(2군) 주간 경기: 같은 확률식에 부상·투구 부하·후유증 회복까지 적용 ===== */
function futBoost(p){ try{ return boostOf(p)*.6; }catch(e){ return 0; } }
const futUpToday=p=>p.downDay===G.day||!!(p.gl&&p.gl.y===G.year&&p.gl.g.some(x=>x[0]===G.day));
/* 주간 소급 기록도 그 날짜에 이 구단에서 실제 참가할 수 있었는지 확인한다. */
function futEligibleDay(p,t,d){if(!p||p.team!==t||p.prospect||p.joinY>G.year||!healthy(p)||ovsAbroad(p)||G.cal&&d<G.cal.open)return false;
  let joined=-Infinity;if(p.acq&&p.acq.tid===t&&p.acq.d!=null)joined=p.acq.d;
  for(const m of p.tLog||[])if(m.t===t&&m.f!==t&&m.d!=null)joined=Math.max(joined,m.d);
  for(const m of G.moves||[])if(m.pid===p.id&&m.to===t&&m.from!==t&&m.d!=null)joined=Math.max(joined,m.d);
  if(joined===-Infinity){const m=(p.story||[]).filter(x=>x.k==='move'&&x.y===G.year&&/이적|입단|복귀/.test(x.t)).pop();if(m)joined=m.d;}
  if(d<joined||p.downDay!=null&&d<=p.downDay||p.susp>d||p.ntFrom!=null&&p.ntFrom<=d&&p.ntAway>d)return false;
  if(p.gl&&p.gl.y===G.year&&p.gl.g.some(x=>x[0]===d))return false;
  const m=milPeriod(p);if(milServing(p)){if(m.unit!=='상무'||!milOn(p,d))return false;}else if(milOn(p,d))return false;
  for(const h of p.injHist||[])if(h.d!=null&&h.d<=d&&d<(h.bk??(p.injOut>0&&h===(p.injHist||[]).at(-1)?Infinity:h.d+h.days)))return false;
  const a=p.sisFlAway;if(a&&a.from<=d&&d<a.until&&(a.tid==null||a.tid===p.team) /* 12-18 QC #4: only for the sending club */&&!(d===G.day&&p.team!=null&&typeof sisPsAlive==='function'&&sisPsAlive(p.team)))return false; /* 가을야구 중인 구단은 파견 선수도 쓴다 */if(d===G.day&&typeof sisFlAwayOn==='function'&&sisFlAwayOn(p))return false;
  return true;}
function futBat(p,t,pos,games){ games=games||3; if(futUpToday(p))return;const days=Array.from({length:games},(_,i)=>G.day-games+1+i).filter(d=>futEligibleDay(p,t,d));if(!days.length)return;games=days.length;const pa=games>=3?ri(9,14):games===2?ri(6,10):ri(3,6);
  const o=simBat(p,pa,7+futBoost(p)); const h=lineFor(p,G.year,t,'퓨처스',futSv(p)); addTo(h,Object.assign({g:games},o,WORLD_BUILD>0?{}:{qe:games})); /* review 7: qe = games in this line drawn from ratings by this quick tally (no futures game played); the sheet tags such lines 추정 / 추정 포함 */ futUse(p,pos||null,games,{mil:milServing(p)&&milPeriod(p).unit==='상무',days}); /* 지명타자 출장도 포지션별로 센다(검수 11-06) */ { const u=p.fuse; const top=Object.entries(u.pos).sort((a,b)=>b[1]-a[1])[0]; h.pos=top?top[0]:(pos||p.pos); }
  if(p.injFx)injRecover(p,pa);
  if(injHit(p,G.day,1-Math.pow(1-p.inj*.026*injMult(p),games),'futS','fbat'))injure(p,G.day,{farm:1,hbp:o.hbp||0,tag:'futS',st:'fbat'}); }
function futPit(p,t){ const sp=isSPr(p);
  const had=d=>(p.ld||[]).some(x=>x[0]===d); /* 그날 이미(1군 등) 던졌으면 퓨처스 등판을 겹쳐 넣지 않는다(검수 11-07) */
  const days=sp?[G.day]:(p.downDay!=null&&p.downDay>G.day-2)?[G.day]:[G.day-2,G.day]; /* 이틀 전에 아직 1군이었으면 그날 퓨처스 등판은 넣지 않는다 */
  const D=days.filter(d=>!had(d)&&!(d===G.day&&futUpToday(p))&&futEligibleDay(p,t,d)); if(!D.length)return; /* 실제로 던질 날을 먼저 정하고 기록·재활을 그만큼만(검수 11-08: 중복 막고도 성적·재활 진척이 들어감, 1회 등판이 2경기로 기록) */
  let outs=sp?ri(12,18):ri(4,8); if(!sp)outs=Math.max(1,Math.round(outs*D.length/2)); let o=simPit(p,outs,7+futBoost(p)); o.g=sp?1:D.length; o.gs=sp?1:0;
  /* 투구 수 = 상대 타자 수 × 타석당 3.9구(KBO 평균 수준). 예전 식(아웃당 5.4구 + 출루당 4구)은 출루를 두 번 세어 퓨처스 선발이 130~200구를 던진 것으로 잡혔다 */
  const pc=Math.min(sp?110:45,Math.round((outs+(o.h||0)+(o.bb||0)+(o.hbp||0))*3.9));
  if(!(WORLD_BUILD>0))o.qe=o.g; /* review 7: rating-drawn quick tally (see futBat) */
  if(sp){ injRecover(p,outs); addTo(lineFor(p,G.year,t,'퓨처스',futSv(p)),o); const cd=pitchApp(p,G.day,pc,true); p.fat=clamp((p.fat||0)+pitFatGain(p,pc,true),0,100); if(injHit(p,G.day,p.inj*.075*pc/95*injMult(p)*loadMult(p,cd,G.day)/LOAD_NORM,'futS','fsp'))injure(p,G.day,{sp:true,pc,farm:1,tag:'futS',st:'fsp'}); return; }
  const parts=D.length===2?[[D[0],Math.round(pc/2)],[D[1],pc-Math.round(pc/2)]]:[[D[0],pc]];
  let k=0; for(const [d,q] of parts){ k++; injRecover(p,parts.length===2?(k===1?Math.round(outs/2):outs-Math.round(outs/2)):outs); /* 재활 진척은 실제로 던진 경기만(검수 11-09) */ const cd=pitchApp(p,d,q,false); p.fat=clamp((p.fat||0)+pitFatGain(p,q,false)*(d===G.day?1:.5),0,100); /* 이틀 전 등판 피로도 절반 남는다(검수 11-07) */ if(!(p.injOut>0)&&injHit(p,d,p.inj*.026*q/17*injMult(p)*loadMult(p,cd,d)/LOAD_NORM,'futS','frp')){ injure(p,d,{pc:q,farm:1,tag:'futS',st:'frp'}); break; } }
  if(k<parts.length){ o=simPit(p,Math.max(1,Math.round(outs*k/parts.length)),7+futBoost(p)); o.g=k; o.gs=0; if(!(WORLD_BUILD>0))o.qe=k; } /* 첫 등판에 다치면 그 한 경기만 기록(검수 11-08) */ addTo(lineFor(p,G.year,t,'퓨처스',futSv(p)),o); }
const arsenal_=arsenal;

/* 화면과 경기가 공유하는 구종 자료. 추정 구위로 볼 때는 원본 선수를 변경하지 않는다. */
function pitchProfile(p,stf){
  if(!p||!p.isP)return null; const v={...p,r:{...p.r,stf:stf??p.r.stf}}, a=arsenal(v,v.r.stf), used=new Map(a);
  const shares=Array.isArray(p.ars)?pitchShares(p):null;
  const all=arsenalAll(v,v.r.stf), best=Math.max(...a.map(x=>x[1]));
  return {velo:veloOf(v),max:veloMax(v),activeCount:a.length,third:ttoPenalty(a.length,18), /* 세 바퀴째 불이익(ttoPen과 같은 식) */bonus:clamp((best-v.r.stf-4)*.0016,-.012,.025),
    pitches:all.map(([name,value])=>({name,value:used.has(name)?used.get(name):value,active:used.has(name),...(shares?{use:pitchUseOf(p,name,shares)}:{})})),tendency:gbT(v)};
}
/* 저장된 현재 상태만 읽는다. depth()를 호출해 보직을 새로 배정하지 않는다. */
function playerState(p,rp){
  const labels=[]; if(p.joinY>G.year)labels.push(p.joinY+'시즌 합류 예정'); if(p.injOut>0)labels.push('부상 · 복귀까지 '+p.injOut+'일');
  if(milServing(p))labels.push('군 복무 중'); else if(isAway(p))labels.push('국가대표 차출 중'); if(p.susp>G.day)labels.push('출장정지 · '+(p.susp-G.day)+'일 남음'); if(p.hold)labels.push('연봉 미계약 · 계약 전까지 훈련·경기 불가'); if(p.frehab)labels.push('재활 선수 명단');
  const blocked=labels.length>0; labels.push(p.team==null?'미소속':p.e1?'1군 등록':p.ys?'육성선수':entryOn()?'1군 미등록':'등록 준비');
  if(p.isP){
    const slot=scoutPitchSlot(p,rp);
    labels.push(p.role?(slot==='SP'?'현재 선발':'현재 계투'):slot==null?'보직 미배정':slot==='SP'?'선발 자원 · 보직 미배정':'계투 자원 · 보직 미배정');
  }
  const rest=p.lastApp==null?null:Math.max(0,G.day-p.lastApp);
  return {labels,blocked,rest,lastPc:p.lastPc??null,fat:p.fat||0,morale:p.mor??null,arm:p.isP?armRatio(p):null};
}
