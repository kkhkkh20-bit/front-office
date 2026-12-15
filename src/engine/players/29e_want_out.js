/* ===== Stars who want out (cafe/owner 12-06: after one title the game got easy; unhappy stars should act, trust is hard-earned) =====
 Same rules for every club (user and AI). A domestic player who goes public with a trade demand (29b pdDemand) or files a formal trade
 request (29 requestCheck) is marked p.wantOut={tid,d,k}. While the mark stands:
  - he will not sign a non-FA multi-year deal with that club (user offerExtension0, AI aiExtNeg);
  - he files for FA when eligible (faStayP) and will not re-sign with that club in FA (faScore -1 for it);
  - a core player weighs on the dressing room: chemistry trouble (30_chemistry chemCalc) and ambitious teammates' mood (woWeek).
 The mark heals only with time and calm: WO_HEAL days after it was last set, grievance heat under 4 and mood 55+ (weekly, in season).
 It clears when he plays for another club.
 New grievance sources (weekly in season, core players only): 'sal' for an underpaid core player with 3+ years of service (salary under
 35% of his market value while the club could pay more), heavier on the top-2 clubs (the winner's spotlight); 'dir' for a core player
 27+ on a club far out of the race. Salary talks that end well below a core player's ask also leave a 'sal' grievance (woSalShort).
 Winner's ask (winAskMul): core players of last season's champion / 1st / 2nd clubs ask for more in salary talks, extensions and FA.
 All RNG-free; nothing runs during world build. */
const WO_HEAL=120;
function woOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0); }
function woActive(p,tid){ const w=p&&p.wantOut; return !!(w&&(tid==null||w.tid===tid)); }
function woCore(p){ if(!p||p.foreign||p.ys)return false; return pdCore(p)||((p.pot||0)>=60&&p.age<=26); }
function woEvent(k,p){ return k; } /* counting hook for tools (check-dynasty-1206) */
function woMark(p,k){ if(!p||p.team==null||p.foreign||!woOn())return; const w=p.wantOut; if(w&&w.tid===p.team)w.d=G.day; else p.wantOut={tid:p.team,d:G.day,k}; woEvent(k,p); }
/* a core player who settled well below his ask remembers it */
function woSalShort(p,ask,v){ if(!woOn()||!p||p.foreign||p.extNext|| /* cafe 12-12: a player who already agreed a next-season deal is not short-changed */!(v>0)||!(ask>v*1.05))return; let war=0; try{ const h=seasonTotal(p,G.contract&&G.contract.y!=null?G.contract.y:G.year-1,'1군'); war=h?warOf(h,p):0; }catch(e){} if(war<2)return;
  try{ grvAdd(p,'sal',clamp(Math.round((ask/v-1)*250)/10,1,5)); }catch(e){} }
/* An agreed raise addresses salary complaints as soon as it is signed. */
function woSalRaise(p,pay){
  const salGrievance=p.grv?.sal||0;
  if(!woOn()||!salGrievance||!(pay>p.sal))return;
  grvCut(p,Math.max(0,Math.min(p.sal/pay,(salGrievance-.1)/salGrievance)),'sal');
}
/* weekly (pdWeek, season): heal or clear marks, add the contract and direction grievances, and the dressing-room drag */
function woWeek(t,L,reg){ if(!woOn())return; let S=null; try{ S=standingsNow(); }catch(e){} const row=S&&S.find(x=>x.tid===t.id), g=row?row.w+row.l:0, rk0=S?S.indexOf(row)+1:9, rk=rk0>0?raceEqT(t.id,rk0):rk0; /* two leagues (plan stage 4): league place on the 10-club scale, the gap to the league's last seed */
  const fifth=S&&(row?raceCutRow(t.id,S):S[4]), gb5=row&&fifth?((fifth.w-row.w)+(row.l-fifth.l))/2:0, out=g>=50&&row&&row.w/g<.44&&gb5>=7;
  let drag=0;
  for(const p of L){ const w=p.wantOut;
    if(w&&w.tid!==t.id){ delete p.wantOut; continue; }
    if(w&&G.day-w.d>=WO_HEAL&&grvHeat(p)<4&&(p.mor??60)>=55){ delete p.wantOut; if(woCore(p))news('선수',`${tshort(t.id)} ${p.name}, 마음을 돌렸다`,`트레이드를 요구했던 ${p.name}이(가) 구단과 관계를 회복했다는 소식입니다. 다년계약 협상도 다시 열립니다.`,0,{ref:p.id,tid:t.id}); continue; }
    if(p.foreign||p.ys||!reg.has(p.id)||!healthy(p)||(p.joinY>G.year))continue; const o=ovr(p); if(!(o>=54))continue; initPers(p);
    if(w&&!(p.boy>G.day))drag++;
    if((p.svc||0)>=3&&!p.faC){ let mv=0; try{ mv=marketSal(o+pvShift(p)); }catch(e){} const pay=Math.max(p.sal,p.extNext?.annual||0);
      const room=(p.svc||0)>=faSvc(p)||pay<preCap(p)*.9;
      if(o>=56&&room&&pay<mv*.35)grvAdd(p,'sal',(rk>0&&rk<=2?1.1:.5)*(p.pers.amb>=13?1.2:1)); /* 12-06d review: top-2 .75 -> 1.1 so a very ambitious underpaid star can reach a formal demand on this alone (plateau ~11, x1.8 temperament ~20 >= 16) */ }
    if(out&&p.age>=27&&p.pers.amb>=11)grvAdd(p,'dir',p.pers.amb>=14?.8:.6); }
  if(drag){ const cap=(()=>{ try{ return captainOf(t.id); }catch(e){ return null; } })(); const damp=cap&&cap.pers&&cap.pers.pro>=14?.5:1;
    for(const q of L){ if(q.wantOut||!q.pers||q.pers.amb<12||q.ys)continue; q.mor=clamp((q.mor??60)-.3*Math.min(2,drag)*damp,0,100); } } }
/* FA: a player who wanted out leaves for another club */
function woFaLeft(p,from,to){ if(!woActive(p,from)||to===from)return; woEvent('faLeft',p); const core=woCore(p)||ovr(p)>=54; delete p.wantOut;
  if(core)news('선수',`${p.name}, 끝내 ${tshort(from)}와 결별`,`트레이드를 요구했던 ${p.name}이(가) FA 시장에서 ${tshort(from)}의 잔류 제안을 뿌리치고 ${tshort(to)} 유니폼을 입었습니다.`,from===G.user&&!G.unemp?-2:0,{ref:p.id,tid:from}); }
/* extension refused because he wants out (user and AI the same) */
function woExtNo(p,tid){ if(!woActive(p,tid))return false; woEvent('extNo',p); return true; }
// Credit only the player's own work for this club. A recent acquisition,
// a one-off title, or a title earned elsewhere does not change the quote.
// Use the last completed season even when negotiations run into January.
function winRepeatShare(p){
  if(!p||p.foreign||p.team==null||!aiWinOn()||G.unemp?.k==='world'||!p.hist?.length)return 0;
  const h=winAskY(), tid=p.team;
  if(!h||h.champ!==tid||h.y<G.year-1)return 0;
  const previous=(G.history||[]).filter(q=>q?.champ===tid&&q.y<h.y&&q.y>=h.y-2);
  if(!previous.length)return 0;
  const value=y=>{
    const s=seasonTotalT(p,y,'1군',tid);
    return s&&(p.isP?s.outs>=75:s.pa>=120)?warOf(s,p):0;
  };
  const now=value(h.y);
  if(!(now>=2)||!previous.some(q=>value(q.y)>=1.5))return 0;
  return clamp((now-1)/2,0,1);
}
// The team assessment and the player's demand share one 15% ceiling.
// An extension starts from market value without a separate team premium.
function winAskY(){ const H=(G.history||[]).filter(h=>h&&h.champ!=null&&h.y<=G.year); return H.length?H[H.length-1]:null; }
let _waC={k:null,g:null,m:null};
function winAskMul(p,dom){ if(!woOn()||!p||p.foreign)return 1; const k=G.year+':'+G.day+':'+(G.history||[]).length; if(_waC.k!==k||_waC.g!==G)_waC={k,g:G,m:new Map()}; let b0=_waC.m.get(p.id); if(b0==null){ b0=winAskBase(p); _waC.m.set(p.id,b0); }
  const m=1+b0+(dom==null?.05*winRepeatShare(p):0), d=dom||1;
  return Math.min(m,Math.max(1,1.15/d)); }
function winAskBase(p){ const h=winAskY(); if(!h)return 0; let s=null; try{ s=seasonTotal(p,h.y,'1군'); }catch(e){} if(!s||s.t==null)return 0;
  const war=warOf(s,p); const share=clamp((war-1)/2,0,1); if(!(share>0))return 0; const tid=s.t;
  const fin=hh=>{ if(!hh)return 0; if(hh.champ===tid)return .06; const o=hh.order||[]; const i=o.findIndex(x=>(x.tid??x)===tid); return i===0?.04:i===1||hh.runner===tid?.03:0; };
  let b=fin(h); if(!b)return 0; for(const hh of (G.history||[]).filter(x=>x&&x.y<h.y&&x.y>=h.y-2))if(fin(hh))b+=.02;
  return Math.min(.1,b)*share; }
