/* ===== 12-06i injury overhaul: reload-stable rolls, body parts, history and recurrence =====
   Owner 12-06: reloading must not re-roll an injury; changing a decision may change it, but only in the realistic direction.
   - Common random numbers (Codex review 12-06): every check still draws its one main R() (call count unchanged), but the value
     used is a uniform u keyed only on (player, day, game/context id, role) - never on training/camp settings. The player is hurt
     when u < risk(settings), so a riskier setting hurts him on a superset of the days and a safer one on a subset: switching
     settings after a reload cannot find a fresh roll. Type and length use their own fixed uniforms mapped through a
     severity-ordered CDF, so harsher settings only move the outcome toward more severe/longer, never sideways.
   - During buildWorld the legacy path runs unchanged (new-game world identical).
   - History: each record gets part (body part) and sev (1 minor .. 4 long-term); old saves are filled by injPartMigrate (idempotent, RNG-free).
     A record without a diagnosis gets a position-typical part marked partI (추정): shown on the body map as estimated and left out
     of recurrence/chronic math, whether the record is dated or year-only.
   - Recurrence: a recent, severe or repeated same-part injury raises that part's risk. Chronic (만성) rule: 2 or more diagnosed
     same-part injuries starting within 3 years (1095 days), counting an injury that starts today. Chronic recoveries are longer.
     Prevention, rehab/conditioning staff and the rehab facility damp recurrence; rushed returns raise it. */
const injNewOn=()=>typeof WORLD_BUILD==='undefined'||!WORLD_BUILD;
/* fallback parts for records without a diagnosis (overseas / self training): position-typical */
const INJ_POS_PARTS={P:['어깨','팔꿈치','어깨','팔꿈치','허리'],B:['햄스트링','손목','무릎','허리']};
const INJ_SEV_L=['','경미','보통','심각','장기'];
const INJ_CHR_DAYS=1095;
function injSevOf(h){ const d=h&&h.days||0; return d>=180?4:d>=60?3:d>=15?2:1; }
/* part inferred from position, not diagnosed */
function injPartInferred(h){ return !!h&&(h.partI===1||!(INJ[h.k]&&INJ[h.k].part)); }
function injPartOf(h,p){ if(!h)return '몸'; if(h.part)return h.part; const I=INJ[h.k]; if(I&&I.part)return I.part; const L=INJ_POS_PARTS[p&&p.isP?'P':'B']; return L[rngHash('injPart',p?p.id:0,h.d??h.y??0)%L.length]; }
function injEnd(h){ return h.bk??h.ret??((h.d??0)+(h.days||0)); }
/* diagnosed same-part episodes that started on or before day (contusions from hit-by-pitch never recur; inferred parts are not history) */
function injPartEps(p,part,day=G.day){ return (p.injHist||[]).filter(h=>h&&h.d!=null&&h.d<=day&&h.k!=='contus'&&!injPartInferred(h)&&injPartOf(h,p)===part); }
/* chronic: 2+ diagnosed same-part injuries starting within INJ_CHR_DAYS. today=1 counts an injury being diagnosed today that is not recorded yet */
/* 12-10 editor override per part (p.injChrE[part]): {on:1} forces chronic; {off:day} clears it, so only injuries after that day count again */
function injChronic(p,part,day=G.day,today=0){ if(part==='몸')return false; const E=p.injChrE&&p.injChrE[part]; if(E&&E.on)return true;
  return injPartEps(p,part,day).filter(h=>day-h.d<=INJ_CHR_DAYS&&!(E&&E.off!=null&&h.d<=E.off)).length+today>=2; }
function injChronicParts(p,day=G.day){ const S=new Set(); for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const pt=injPartOf(h,p); if(!S.has(pt)&&injChronic(p,pt,day))S.add(pt); } for(const pt in p.injChrE||{})if(p.injChrE[pt]&&p.injChrE[pt].on)S.add(pt); return [...S]; }
/* medical damping of recurrence: prevention program, rehab/conditioning coaches, rehab facility (same formula for every club) */
function injMedF(p){ const tm=milServing(p)?null:p.team; if(tm==null)return 1; let rh=55; try{ rh=medRecurV(tm); }catch(e){} /* 12-09: trainer (at trt) shares the rehab staff value */
  const prev=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9, fac=facImpact(facLvK(tm,'rehab'));
  return clamp(prev/.9*clamp(1-(rh-55)/250,.82,1.15)*(1-fac*.05),.55,1.3); }
/* recurrence multiplier of one body part (1 = no history) */
function injPartRisk(p,part,day=G.day){ const E=injPartEps(p,part,day); if(!E.length)return p.injChrE&&p.injChrE[part]&&p.injChrE[part].on?clamp(1+.35*injMedF(p),1,3.5):1; let add=0; /* editor-forced chronic part without history */
  for(const h of E){ const since=Math.max(0,day-injEnd(h)); add+=[0,.3,.55,.85,1.1][h.sev||injSevOf(h)]*Math.exp(-since/270)*(h.rush?1.6:1); }
  if(injChronic(p,part,day))add+=.35; add*=1+.25*Math.min(3,E.length-1);
  return clamp(1+add*injMedF(p),1,3.5); }
/* whole-body multiplier from history: part risks only partly raise the overall chance (most injury types are other parts) */
function injHistMult(p,day=G.day){ if(!(p.injHist&&p.injHist.length))return 1; const seen=new Set(); let add=0;
  for(const h of p.injHist){ if(!h||h.d==null||h.k==='contus'||injPartInferred(h))continue; const pt=injPartOf(h,p); if(seen.has(pt))continue; seen.add(pt); add+=(injPartRisk(p,pt,day)-1)*.3; }
  return clamp(1+add,1,1.8); }
/* Extra first-team susceptibility on top of the existing linear constitution term.
   The floor and ceiling keep outliers bounded. World construction keeps the legacy input. */
function injGameDurF(inj){
  return injNewOn()?clamp((inj??.15)/.15,.40,2.35)**.8:1;
}
function injAgeF(p){ return clamp(1+((p.age||27)-29)*.025,.88,1.3); }
/* extra probability factors used only in the new path (age, injury history) */
function injExtraM(p,day){ return injAgeF(p)*injHistMult(p,day); }
/* key of the fixed uniforms: player, date, game/context id and role only. Training, weekly plan, focus and camp settings stay
   out of the key and act only through risk (common random numbers) */
function injSeed(kind,p,day,tag,st){ return rngHash('inj1206',kind,G.year,p.id,day,tag||'',st||'-'); }
/* game id for the key: the home club's games already recorded that day separate the two games of a doubleheader */
function injGameTag(hid,aid,day,ps){ const n=ps?0:((G.sea&&G.sea.tl&&G.sea.tl[hid])||[]).filter(r=>r[5]===day).length; return `g${ps?'p':''}${hid}:${aid}:${n}`; }
/* the injury check: always one main draw (as before); the new path decides from the keyed side stream */
/* owner 12-09 (measured 1-season: ~9 injuries per club vs ~26 real): the same draw also yields extra minor injuries (10-45 days, injPick ctx.minor)
   between risk and risk*INJ_MINOR_F, so serious injury counts stay as they were. INJ_MINOR hands the flag to the injure() call that follows. */
const INJ_MINOR_F=1.9, INJ_RATE_F=.74; let INJ_MINOR=null;
/* Count first-team injuries even after the player is removed from the active roster.
   Use the registration record as a fallback for injuries without a first-team box score. */
function injClubF(tid){
  if(tid==null)return 1;
  let out=0;
  for(const p of playersOf(tid)){
    if(!(p.injOut>0))continue;
    if(!(p.injHist||[]).some(h=>!h.farm&&(h.t??tid)===tid&&h.bk==null&&(h.ret??(h.d+h.days))>G.day&&
      (h.g||p.e1||((p.e1T??tid)===tid&&p.e1L>=h.d-1))))continue;
    if(++out===4)return .45;
  }
  return out===3?.70:1;
}
function injHitLive(p,u,r){
  INJ_MINOR=null;
  const risk=r*INJ_RATE_F;
  return u<risk*INJ_MINOR_F&&injHitU(p,u,risk*injClubF(p.team));
}
function injHitU(p,u,r){ INJ_MINOR=null; if(u<r)return true; if(u<r*INJ_MINOR_F){ INJ_MINOR=p.id; return true; } return false; }
function injHit(p,day,risk,tag,st){ const u0=R(); if(!injNewOn())return u0<risk; if(!(risk>0))return false;
  const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return injHitLive(p,u,risk*injExtraM(p,day)); }
/* camp checks run inside their own side stream already: no main draw */
function injHitSide(p,day,risk,tag,st){ if(!(risk>0))return false; const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return injHitLive(p,u,risk*injExtraM(p,day)); }
/* camp risk inputs besides camp intensity: prevention/facility (teamInjM), stamina, conditioning staff, regular training intensity.
   During camp teamInjM still holds the balanced camp value (the chosen focus becomes the season value at camp end, campEnd),
   so the focus being trained right now is applied here: a fitness/injury-prevention camp also has fewer camp injuries. */
function injCampM(p,focus){ const tm=milServing(p)?null:p.team; let m=teamInjM(tm)*injStam(p); try{ m*=coachCondMult(tm); }catch(e){} try{ m*=trnIRisk(p); }catch(e){}
  if(tm!=null&&focus&&CAMP_INJ[focus])m*=CAMP_INJ[focus]/campInjOf(tm); return m*(1+Math.max(0,(p.fat||0)-60)/60); }
/* injury type weight in the new path: recurrence goes to the same part; severe types follow prevention/medical staff */
function injPickW(p,k,I,ctx){ let w=injPartRisk(p,I.part,ctx.day??G.day); if(I.d[0]>=56){ const tm=milServing(p)?null:p.team; let rh=55; try{ rh=coachRehabV(tm); }catch(e){}
    const prev=tm!=null&&PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9; w*=clamp(prev/.9*(1-(rh-55)/400),.7,1.2)*(ctx.sevW||1); } return w; }
/* recovery length: rehab staff, prevention, chronic part, recent repeat; intensity and fatigue a little */
function injLenF(p,k,ctx){ const I=INJ[k], tm=milServing(p)?null:p.team, day=ctx.day??G.day; let f=1;
  if(tm!=null){ let rh=55; try{ rh=medRehabV(tm); }catch(e){} f*=clamp(1-(rh-55)/300,.88,1.08); const pv=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9; f*=clamp(1-(.9-pv)*.25,.95,1.03); f*=frtRehabM(p,tm); }
  if(I){ const pt=I.part; if(injChronic(p,pt,day,1))f*=1.25; else if(injPartEps(p,pt,day).some(h=>day-injEnd(h)<=365))f*=1.1; } /* today's injury counts toward chronic */
  f*=(ctx.sevM||1)*(1+Math.max(0,(p.fat||0)-70)/250);
  return I&&I.d[0]>=240?Math.sqrt(f):f; }
/* recurrence/chronic text for the body map */
function injRiskWord(m){ return m>=2?'매우 높음':m>=1.5?'높음':m>=1.15?'보통':'낮음'; }
/* risk level of an injury multiplier relative to the standard option */
function injOptLv(m){ return m<.97?['낮음','good']:m<1.04?['보통','']:m<1.6?['높음','warn']:['매우 높음','bad']; }
/* injury-risk level tag for a training/camp option (shared by the camp, weekly plan and policy screens) */
function injLvTag(m){ const [t,c]=injOptLv(m); return `<span class="inj-lv ${c}">부상 위험 ${t}</span>`; }
function sprcIntInjM(k){ return SPRC_INT[k].inj/SPRC_INT.norm.inj; }
/* camp intensity: hard camps also make injuries a little more severe/longer, easy camps a little less */
const INJ_CAMP_SEV={hard:{m:1.08,w:1.15},norm:{m:1,w:1},easy:{m:.93,w:.9}};
/* camp context: intensity sets risk and severity; the key holds only the group (role), never intensity/site */
function injCampFocus(tid,group){ const P=G.scp&&G.scp.t&&G.scp.t[tid]||{}; if(group==='futures')return P.squad&&P.squad.fut&&P.squad.fut.focus||null; const C=G.camp;
  if(!C||C.done)return null; if(tid===ME())return C.focus||null; return C.byT&&C.byT[tid]||campFocusAi(tid,'spring'); }
function injCampCtx(tid,group){ const P=G.scp&&G.scp.t&&G.scp.t[tid]||{}, F=P.squad&&P.squad.fut||{}, fut=group==='futures', k=(fut?F.int:P.int)||'norm', S=INJ_CAMP_SEV[k]||INJ_CAMP_SEV.norm;
  let focus=null; try{ focus=injCampFocus(tid,group); }catch(e){} return {tag:'camp',st:`camp:${group||'all'}`,sevM:S.m,sevW:S.w,focus,camp:1,cz:'camp'}; }
/* cause of an injury for the record (h.cz): contact events pass their own; otherwise from the context tag */
function injCz(ctx,p){ if(ctx.cz)return ctx.cz; const t=ctx.tag||''; return t==='camp'?'camp':/^gp?\d/.test(t)?(p.isP?'pitch':'play'):/^fut/.test(t)?(p.isP?'fpitch':'fplay'):/^nt/.test(t)?'nt':ctx.farm?'fplay':'etc'; }
/* 12-06i contact injuries from events the game engine already records (box score counts). Each event has its own uniform keyed by
   (player, day, game tag, event kind, index): no settings, no main R(). Rates: Camp 2018 hit-by-pitch study (most HBP injuries are
   contusions, then hand/finger and head), catcher foul tips (concussion/finger), slides (ankle/thumb/knee), foul balls off the foot,
   comebackers and fielding collisions. Same rule for every club. */
const INJ_CONTACT={hbp:{p:.012,t:{contus:.55,handFx:.2,finger:.1,wrist:.06,concus:.05,face:.04}},slide:{p:.004,t:{ankle:.45,thumb:.25,thumbS:.05,knee:.15,shDis:.1}},
  foul:{p:3e-5,t:{footFx:1}},tip:{p:.003,t:{concus:.55,finger:.45}},coll:{p:1.5e-4,t:{concus:.35,shDis:.25,knee:.2,ankle:.2}},hfSlide:{p:.004,t:{finger:.35,thumb:.25,shDis:.25,wrist:.15}},liner:{p:5e-5,t:{liner:.7,handFx:.2,concus:.1}}};
function injContactU(p,day,tag,kind,i){ return rngHash('inj1206c',kind,G.year,p.id,day,tag||'',i)/4294967296; }
function injContact(p,day,x,o){ if(!injNewOn()||!p||!x||p.injOut>0)return false; o=o||{};
  const pa=x.pa??((x.ab||0)+(x.bb||0)+(x.hbp||0)), L=p.isP&&o.P?[['liner',x.bf||0]]:[['hbp',x.hbp||0],['slide',(x.sb||0)+(x.cs||0)+(playStylesOn()?x.roughSlides||0:0)],['foul',pa],...(o.start&&o.pos==='C'?[['tip',1]]:[]),...(o.start&&o.pos&&o.pos!=='DH'?[['coll',1]]:[]),...(playStylesOn()&&x.hfSlides?[['hfSlide',x.hfSlides]]:[])]; /* traits stage 3: head-first slides, riskier when tired */
  let clubF;
  for(const [kind,n] of L){ const E=INJ_CONTACT[kind], risk=E.p*INJ_RATE_F*(kind==='slide'&&playStyleHas(p,'slide')?1.04:1)*(kind==='hfSlide'?1+clamp(p.fat||0,0,100)/50:1)*(kind==='coll'&&playStyleHas(p,'dive')?1.25:1); for(let i=0;i<Math.min(n,400);i++){ const u=injContactU(p,day,o.tag,kind,i); if(u>=risk||u>=risk*(clubF??=injClubF(p.team)))continue;
      let v=injContactU(p,day,o.tag,kind+'k',i), k=null; for(const [t,w] of Object.entries(E.t)){ k=t; v-=w; if(v<0)break; }
      injure(p,day,{k,tag:o.tag,st:kind+i,cz:kind,gi:o.gi,hbp:kind==='hbp'?1:x.hbp||0}); return true; } }
  return false; }
function injCampRisk(p,base,C){ return base*(p.inj||.15)/.15*(injNewOn()?injCampM(p,C&&C.focus):1); }
/* old saves: fill part, severity and the inferred-part mark. Idempotent and RNG-free (rngHash is a hash, not a draw) */
function injPartMigrate(){ if(!G||!G.players)return 0; let n=0; for(const p of Object.values(G.players))for(const h of p.injHist||[]){ if(!h)continue; if(h.part==null){ h.part=injPartOf(h,p); n++; } if(h.partI==null&&!(INJ[h.k]&&INJ[h.k].part)){ h.partI=1; n++; } if(h.sev==null&&h.days!=null){ h.sev=injSevOf(h); n++; } } return n; }
/* ===== 12-10 glass body (유리몸, owner 12-10): one reading of the public injury record =====
   Used by scout text, list tags and valuation (trade medTradeF, FA bids mktWTP, draft amDraftAdj): same rule for every club.
   Facts only: injuries of 10+ days that started in the last 3 years (contusions out), diagnosed same-part repeats, chronic parts,
   days lost, peak part recurrence risk. Candidates also carry amateur (p.amInj, school seasons lost) and overseas (flaw inj) records.
   Level 0 none, 1 부상 잦음, 2 유리몸 우려, 3 유리몸. Pure reading: no RNG, no state. */
const INJ_GLASS_L=['','부상 잦음','유리몸 우려','유리몸'];
const INJ_NUMK=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉','열'];
const injJo=(s,a,b)=>{ const c=String(s||'').slice(-1).charCodeAt(0); return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b; };
function injGlass(p,day){ const R0={lv:0,n:0,lost:0,top:null,tn:0,chr:[],rk:1,am:0,ovs:0}; if(!p)return R0; day=day??(G&&G.day)??0;
  const H=(p.injHist||[]).filter(h=>h&&h.d!=null&&h.d<=day&&day-h.d<=INJ_CHR_DAYS&&h.k!=='contus');
  const big=H.filter(h=>(h.days||0)>=10); let lost=0; for(const h of big)lost+=Math.min(365,h.days||0);
  const C={}; for(const h of H){ if(injPartInferred(h))continue; const pt=injPartOf(h,p); if(pt!=='몸')C[pt]=(C[pt]||0)+1; }
  let top=null; for(const k in C)if(!top||C[k]>C[top])top=k; const tn=top?C[top]:0;
  let chr=[], rk=1; try{ chr=injChronicParts(p,day); for(const k of new Set([...Object.keys(C),...chr]))rk=Math.max(rk,injPartRisk(p,k,day)); }catch(e){}
  const amN=(p.amY||[]).filter(r=>r&&r.inj).length, am=p.prospect?(p.amInj?1:0)+(amN>=2?1:0):0, ovs=p.foreign&&p.team==null&&p.flaw==='inj'?1:0;
  const n=big.length; let lv=tn>=3||n>=5||lost>=300||chr.length>=2?3:chr.length||n>=3||lost>=150||rk>=2?2:n>=2||lost>=60||rk>=1.5?1:0;
  if(am)lv=Math.max(lv,am>=2?3:2); if(ovs)lv=Math.max(lv,2);
  return {lv,n,lost,top,tn,chr,rk,am,amN,ovs}; }
/* value factor for clubs (trade value, FA willingness to pay, draft board): same reading for every club; off while the world is built */
const INJ_GLASS_F=[1,.97,.9,.82];
/* valuation stays off while the world is built and through the founding draft (new-game world and opening rosters identical to before) */
const injGlassOn=()=>injNewOn()&&!(G&&G.fd&&!G.fd.done);
function injGlassF(p){ if(!injGlassOn()||!p)return 1; return INJ_GLASS_F[injGlass(p).lv]; }
/* scout sentences: what happened, then the verdict. lv 0 -> '' */
function injGlassTxt(p,g){ g=g||injGlass(p); if(!g.lv)return ''; const L=[];
  if(g.tn>=2)L.push(`최근 3년 ${g.top}${injJo(g.top,'을','를')} ${INJ_NUMK[g.tn]||g.tn} 번 다쳤습니다.`);
  else if(g.n>=2)L.push(`최근 3년 열흘 넘게 빠진 부상만 ${g.n}번입니다.`);
  if(g.lost>=60)L.push(`그동안 부상으로 ${g.lost}일을 빠졌습니다.`);
  if(g.chr.length)L.push(`${g.chr.join('·')}${injJo(g.chr[g.chr.length-1],'은','는')} 이미 만성 부위입니다.`);
  else if(g.rk>=1.5&&g.top)L.push(`${g.top} 재발 위험이 ${injRiskWord(g.rk)}입니다.`);
  if(g.am&&p.amInj)L.push(`학창 시절 기록: ${p.amInj}.`);
  if(g.am&&g.amN>=2)L.push(`아마추어 때 부상으로 ${g.amN}시즌을 제대로 뛰지 못했습니다.`);
  if(g.ovs)L.push('해외에서 최근 부상으로 쉰 기록이 있습니다.');
  L.push(g.lv>=3?'풀타임은 기대하기 어렵습니다. 큰돈이나 긴 계약은 말리고 싶습니다.':g.lv===2?(p.prospect?'프로 훈련량을 버틸지 의문입니다. 높은 순번에 뽑기는 부담스럽습니다.':'같은 곳이 또 탈 날 가능성이 큽니다. 계약은 짧게 잡는 게 안전합니다.'):'몸 관리를 지켜봐야 합니다.');
  return L.join(' '); }
