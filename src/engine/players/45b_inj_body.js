/* ===== 12-06i injury overhaul: decision-keyed rolls, body parts, history and recurrence =====
   Owner 12-06: reloading must not re-roll an injury, but changing a decision that applies to the player that day
   (camp intensity, regular training intensity, team weekly plan, training focus, playing role) can.
   - Every injury check still draws its one main R() (call count unchanged); the value used comes from a side stream
     keyed on (player, day, check tag, decision signature). Generation (type, length, after-effects) runs in a side stream
     keyed the same way, so injury outcomes never shift the main stream.
   - During buildWorld the legacy path runs unchanged (new-game world identical).
   - History: each record gets part (body part) and sev (1 minor .. 4 long-term); old saves are filled by injPartMigrate (idempotent, RNG-free).
   - Recurrence: a recent, severe or repeated same-part injury raises that part's risk; 2+ episodes in three years mark it chronic (만성),
     which also lengthens recovery. Prevention, rehab/conditioning staff and the rehab facility damp it; rushed returns raise it. */
const injNewOn=()=>typeof WORLD_BUILD==='undefined'||!WORLD_BUILD;
/* fallback parts for records without a diagnosis (overseas / self training): position-typical */
const INJ_POS_PARTS={P:['어깨','팔꿈치','어깨','팔꿈치','허리'],B:['햄스트링','손목','무릎','허리']};
const INJ_SEV_L=['','경미','보통','심각','장기'];
function injSevOf(h){ const d=h&&h.days||0; return d>=180?4:d>=60?3:d>=15?2:1; }
function injPartOf(h,p){ if(!h)return '몸'; if(h.part)return h.part; const I=INJ[h.k]; if(I&&I.part)return I.part; const L=INJ_POS_PARTS[p&&p.isP?'P':'B']; return L[rngHash('injPart',p?p.id:0,h.d??h.y??0)%L.length]; }
function injEnd(h){ return h.bk??h.ret??((h.d??0)+(h.days||0)); }
/* same-part episodes that started before day (contusions from hit-by-pitch never recur) */
function injPartEps(p,part,day=G.day){ return (p.injHist||[]).filter(h=>h&&h.d!=null&&h.d<day&&h.k!=='contus'&&injPartOf(h,p)===part); }
function injChronic(p,part,day=G.day){ if(part==='몸')return false; const E=injPartEps(p,part,day); return E.length>=3||E.filter(h=>day-h.d<=1095).length>=2; }
function injChronicParts(p,day=G.day){ const S=new Set(); for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const pt=injPartOf(h,p); if(!S.has(pt)&&injChronic(p,pt,day))S.add(pt); } return [...S]; }
/* medical damping of recurrence: prevention program, rehab/conditioning coaches, rehab facility (same formula for every club) */
function injMedF(p){ const tm=milServing(p)?null:p.team; if(tm==null)return 1; let rh=55; try{ rh=coachRehabV(tm); }catch(e){}
  const prev=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9, fac=facImpact(facLvK(tm,'rehab'));
  return clamp(prev/.9*clamp(1-(rh-55)/250,.82,1.15)*(1-fac*.05),.55,1.3); }
/* recurrence multiplier of one body part (1 = no history) */
function injPartRisk(p,part,day=G.day){ const E=injPartEps(p,part,day); if(!E.length)return 1; let add=0;
  for(const h of E){ const since=Math.max(0,day-injEnd(h)); add+=[0,.3,.55,.85,1.1][h.sev||injSevOf(h)]*Math.exp(-since/270)*(h.rush?1.6:1); }
  if(injChronic(p,part,day))add+=.35; add*=1+.25*Math.min(3,E.length-1);
  return clamp(1+add*injMedF(p),1,3.5); }
/* whole-body multiplier from history: part risks only partly raise the overall chance (most injury types are other parts) */
function injHistMult(p,day=G.day){ if(!(p.injHist&&p.injHist.length))return 1; const seen=new Set(); let add=0;
  for(const h of p.injHist){ if(!h||h.d==null||h.k==='contus')continue; const pt=injPartOf(h,p); if(seen.has(pt))continue; seen.add(pt); add+=(injPartRisk(p,pt,day)-1)*.3; }
  return clamp(1+add,1,1.8); }
function injAgeF(p){ return clamp(1+((p.age||27)-29)*.025,.88,1.3); }
/* extra probability factors used only in the new path (age, injury history) */
function injExtraM(p,day){ return injAgeF(p)*injHistMult(p,day); }
/* decision signature: the settings that apply to him that day plus his status */
function injSig(p,st){ let a='-',w='-'; try{ if(p.team!=null&&trnActive(p))a=trnI(p); }catch(e){} try{ const P=p.team!=null&&tpLive()&&tpPlan(p.team); if(P)w=P.i+(P.f||''); }catch(e){}
  return `${a}|${w}|${p.trnF||'-'}|${st||'-'}`; }
function injSeed(kind,p,day,tag,st){ return rngHash('inj1206',kind,G.year,p.id,day,tag||'',injSig(p,st)); }
/* the injury check: always one main draw (as before); the new path decides from the keyed side stream */
function injHit(p,day,risk,tag,st){ const u0=R(); if(!injNewOn())return u0<risk; if(!(risk>0))return false;
  const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return u<risk*injExtraM(p,day); }
/* camp checks run inside their own side stream already: no main draw */
function injHitSide(p,day,risk,tag,st){ const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return u<risk*injExtraM(p,day); }
/* camp risk inputs besides camp intensity: prevention/facility/camp focus (teamInjM), stamina, conditioning staff, regular training intensity */
function injCampM(p){ const tm=milServing(p)?null:p.team; let m=teamInjM(tm)*injStam(p); try{ m*=coachCondMult(tm); }catch(e){} try{ m*=trnIRisk(p); }catch(e){} return m*(1+Math.max(0,(p.fat||0)-60)/60); }
/* injury type weight in the new path: recurrence goes to the same part; severe types follow prevention/medical staff */
function injPickW(p,k,I,ctx){ let w=injPartRisk(p,I.part,ctx.day??G.day); if(I.d[0]>=56){ const tm=milServing(p)?null:p.team; let rh=55; try{ rh=coachRehabV(tm); }catch(e){}
    const prev=tm!=null&&PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9; w*=clamp(prev/.9*(1-(rh-55)/400),.7,1.2)*(ctx.sevW||1); } return w; }
/* recovery length: rehab staff, prevention, chronic part, recent repeat; intensity and fatigue a little */
function injLenF(p,k,ctx){ const I=INJ[k], tm=milServing(p)?null:p.team, day=ctx.day??G.day; let f=1;
  if(tm!=null){ let rh=55; try{ rh=coachRehabV(tm); }catch(e){} f*=clamp(1-(rh-55)/300,.88,1.08); const pv=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9; f*=clamp(1-(.9-pv)*.25,.95,1.03); }
  if(I){ const pt=I.part; if(injChronic(p,pt,day))f*=1.25; else if(injPartEps(p,pt,day).some(h=>day-injEnd(h)<=365))f*=1.1; }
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
function injCampCtx(tid,group){ const P=G.scp&&G.scp.t&&G.scp.t[tid]||{}, F=P.squad&&P.squad.fut||{}, fut=group==='futures', k=(fut?F.int:P.int)||'norm', S=INJ_CAMP_SEV[k]||INJ_CAMP_SEV.norm;
  const st=`camp:${group||'all'}:${k}/${fut?(F.site||'home'):(P.s1??'-')}`; return {tag:'camp',st,sevM:S.m,sevW:S.w}; }
function injCampRisk(p,base){ return base*(p.inj||.15)/.15*(injNewOn()?injCampM(p):1); }
/* old saves: fill part and severity. Idempotent and RNG-free (rngHash is a hash, not a draw) */
function injPartMigrate(){ if(!G||!G.players)return 0; let n=0; for(const p of Object.values(G.players))for(const h of p.injHist||[]){ if(!h)continue; if(h.part==null){ h.part=injPartOf(h,p); n++; } if(h.sev==null&&h.days!=null){ h.sev=injSevOf(h); n++; } } return n; }
