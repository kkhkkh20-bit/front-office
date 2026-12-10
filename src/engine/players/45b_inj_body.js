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
function injChronic(p,part,day=G.day,today=0){ if(part==='몸')return false; return injPartEps(p,part,day).filter(h=>day-h.d<=INJ_CHR_DAYS).length+today>=2; }
function injChronicParts(p,day=G.day){ const S=new Set(); for(const h of p.injHist||[]){ if(!h||h.d==null)continue; const pt=injPartOf(h,p); if(!S.has(pt)&&injChronic(p,pt,day))S.add(pt); } return [...S]; }
/* medical damping of recurrence: prevention program, rehab/conditioning coaches, rehab facility (same formula for every club) */
function injMedF(p){ const tm=milServing(p)?null:p.team; if(tm==null)return 1; let rh=55; try{ rh=medRecurV(tm); }catch(e){} /* 12-09: trainer (at trt) shares the rehab staff value */
  const prev=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9, fac=facImpact(facLvK(tm,'rehab'));
  return clamp(prev/.9*clamp(1-(rh-55)/250,.82,1.15)*(1-fac*.05),.55,1.3); }
/* recurrence multiplier of one body part (1 = no history) */
function injPartRisk(p,part,day=G.day){ const E=injPartEps(p,part,day); if(!E.length)return 1; let add=0;
  for(const h of E){ const since=Math.max(0,day-injEnd(h)); add+=[0,.3,.55,.85,1.1][h.sev||injSevOf(h)]*Math.exp(-since/270)*(h.rush?1.6:1); }
  if(injChronic(p,part,day))add+=.35; add*=1+.25*Math.min(3,E.length-1);
  return clamp(1+add*injMedF(p),1,3.5); }
/* whole-body multiplier from history: part risks only partly raise the overall chance (most injury types are other parts) */
function injHistMult(p,day=G.day){ if(!(p.injHist&&p.injHist.length))return 1; const seen=new Set(); let add=0;
  for(const h of p.injHist){ if(!h||h.d==null||h.k==='contus'||injPartInferred(h))continue; const pt=injPartOf(h,p); if(seen.has(pt))continue; seen.add(pt); add+=(injPartRisk(p,pt,day)-1)*.3; }
  return clamp(1+add,1,1.8); }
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
const INJ_MINOR_F=1.9; let INJ_MINOR=null;
function injHitU(p,u,r){ INJ_MINOR=null; if(u<r)return true; if(u<r*INJ_MINOR_F){ INJ_MINOR=p.id; return true; } return false; }
function injHit(p,day,risk,tag,st){ const u0=R(); if(!injNewOn())return u0<risk; if(!(risk>0))return false;
  const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return injHitU(p,u,risk*injExtraM(p,day)); }
/* camp checks run inside their own side stream already: no main draw */
function injHitSide(p,day,risk,tag,st){ if(!(risk>0))return false; const u=withRng(injSeed('u',p,day,tag,st),()=>R()); return injHitU(p,u,risk*injExtraM(p,day)); }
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
  if(tm!=null){ let rh=55; try{ rh=medRehabV(tm); }catch(e){} f*=clamp(1-(rh-55)/300,.88,1.08); const pv=PREV[medOf(tm).prev]?PREV[medOf(tm).prev].m:.9; f*=clamp(1-(.9-pv)*.25,.95,1.03); }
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
  foul:{p:3e-5,t:{footFx:1}},tip:{p:.003,t:{concus:.55,finger:.45}},coll:{p:1.5e-4,t:{concus:.35,shDis:.25,knee:.2,ankle:.2}},liner:{p:5e-5,t:{liner:.7,handFx:.2,concus:.1}}};
function injContactU(p,day,tag,kind,i){ return rngHash('inj1206c',kind,G.year,p.id,day,tag||'',i)/4294967296; }
function injContact(p,day,x,o){ if(!injNewOn()||!p||!x||p.injOut>0)return false; o=o||{};
  const pa=x.pa??((x.ab||0)+(x.bb||0)+(x.hbp||0)), L=p.isP&&o.P?[['liner',x.bf||0]]:[['hbp',x.hbp||0],['slide',(x.sb||0)+(x.cs||0)],['foul',pa],...(o.start&&o.pos==='C'?[['tip',1]]:[]),...(o.start&&o.pos&&o.pos!=='DH'?[['coll',1]]:[])];
  for(const [kind,n] of L){ const E=INJ_CONTACT[kind]; for(let i=0;i<Math.min(n,400);i++){ if(injContactU(p,day,o.tag,kind,i)>=E.p)continue;
      let v=injContactU(p,day,o.tag,kind+'k',i), k=null; for(const [t,w] of Object.entries(E.t)){ k=t; v-=w; if(v<0)break; }
      injure(p,day,{k,tag:o.tag,st:kind+i,cz:kind,gi:o.gi,hbp:kind==='hbp'?1:x.hbp||0}); return true; } }
  return false; }
function injCampRisk(p,base,C){ return base*(p.inj||.15)/.15*(injNewOn()?injCampM(p,C&&C.focus):1); }
/* old saves: fill part, severity and the inferred-part mark. Idempotent and RNG-free (rngHash is a hash, not a draw) */
function injPartMigrate(){ if(!G||!G.players)return 0; let n=0; for(const p of Object.values(G.players))for(const h of p.injHist||[]){ if(!h)continue; if(h.part==null){ h.part=injPartOf(h,p); n++; } if(h.partI==null&&!(INJ[h.k]&&INJ[h.k].part)){ h.partI=1; n++; } if(h.sev==null&&h.days!=null){ h.sev=injSevOf(h); n++; } } return n; }
