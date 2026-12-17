/* ===== 12-06i injury treatment decision (FM-style injury mail, medical list, injury tab) =====
   Every first-team injury in season/postseason gets a treatment: 진통제 투혼 (pain: play a few more days, then a longer layoff with an
   aggravation chance), 팀닥터 (doc: standard), 전문 재활 (spec: external hospital, costs money, shorter). Our club decides in the mail
   (default doc, never blocks day advance); AI clubs use injTreatAi (contention, importance, injury type): same options and effects.
   The aggravation uniform is keyed on (player, injury id) only, so choosing differently after a reload changes only what the choice changes.
   No main R() calls. Text helpers here are shared by the mail, the medical list and the player injury tab (UI bundle is not loaded in rule tests). */
const INJ_PAIN_NO=/Fx|^finger$|^wrist$|hamate|^rib$|^face$|concus|thumb|^acl$|achil|disc|labrum|cuff|^ham3$|^knee$|shDis|shB|tos|chips|^uclP$|^tj$/;
const INJ_PAIN_N=3, INJ_PAIN_ADD=7, INJ_PAIN_AGG=.3;
const INJ_TR_L={pain:'진통제 투혼',doc:'팀닥터에게 맡기기',spec:'전문 재활 (외부 병원)'};
const INJ_TR_S={pain:'진통제 투혼',doc:'팀닥터',spec:'전문의',rehab:'재활 중'};
/* pain only for minor non-structural injuries: never fractures, ligaments, concussion or surgery */
function injPainOk(k,days){ const I=INJ[k]; return !!I&&!I.surg&&!I.tj&&!I.ucl&&!INJ_PAIN_NO.test(k)&&days<=35; }
function injSpecOk(k,days){ return !!INJ[k]&&days>=10; }
function injTreatOpts(k,days){ const o=[]; if(injPainOk(k,days))o.push('pain'); o.push('doc'); if(injSpecOk(k,days))o.push('spec'); return o; }
function injSpecF(tid){ let rh=55; try{ rh=medRehabV(tid); }catch(e){} const pv=tid!=null&&PREV[medOf(tid).prev]?PREV[medOf(tid).prev].m:.9; return clamp(.84-(rh-55)/300-(.9-pv)*.3,.68,.9); }
function injSpecCost(days){ return Math.round(4+days*.3); } /* 100만원 units: 30 days = 1300만원 */
function injTreatU(p,h){ return rngHash('inj1206t',p.id,h&&h.id||'')/4294967296; }
function injPainDays(rem,agg){ return Math.round(rem+INJ_PAIN_ADD+(agg?rem*.5:0)); }
/* one-line consequence per option (mail cards) */
function injTreatFx(p,opt){ const rem=p.injOut||0, tid=p.team;
  if(opt==='pain')return `${INJ_PAIN_N}일 더 뛴 뒤 약 ${injPainDays(rem,0)}일 이탈. 악화되면 더 길어지고 그동안 다칠 위험도 커집니다.`;
  if(opt==='spec'){ const n=Math.max(1,Math.round(rem*injSpecF(tid))); return `복귀 약 ${rem}일 → ${n}일. 비용 ${money(injSpecCost(rem))}(의료 예산).`; }
  return `예정대로 약 ${rem}일 치료합니다. 추가 비용 없음.`; }
function injTreatApply(p,opt,injId,tid){ const h=injEpisode(p); if(!h||h.id!==injId||!(p.injOut>0)||!INJ_TR_L[opt])return ''; tid=tid??p.team; h.tr=opt;
  if(opt==='spec'){ const before=p.injOut, n=Math.max(1,Math.round(before*injSpecF(tid))), c=injSpecCost(before); try{ incidentCost(tid,c,undefined,'hosp'); }catch(e){} /* 12-17: treatment fee is a 돌발 비용 outside 운영비 (19_budget incidentCost) */ injSetRemaining(p,n); delete p.injB; try{ injSync(p); }catch(e){}
    return `외부 전문 병원에서 재활합니다. 복귀 예정 ${before}일 → ${n}일, 비용 ${money(c)}.`; }
  if(opt==='pain'){ const rem=p.injOut, agg=injTreatU(p,h)<medPainAgg(tid)?1:0; /* 12-09: the team doctor's judgment */ injSetRemaining(p,0); h.bk=G.day; h.ret=G.day; p.injOut=0; delete p.injB;
    p.pain={id:h.id,k:h.k,end:G.day+INJ_PAIN_N,rem,agg,t:tid}; try{ injSync(p); }catch(e){}
    return `${p.name}이(가) 진통제를 맞고 ${INJ_PAIN_N}일 더 뜁니다. 그 뒤 약 ${injPainDays(rem,0)}일 이탈하며, 악화되면 더 길어집니다.`; }
  return `${p.name}은(는) 팀닥터의 치료를 받습니다.`; }
/* after the pain days: the deferred layoff starts (aggravated: one grade worse and longer). Same for every club. */
function injPainTick(p){ const P=p.pain; if(!P||G.day<P.end)return false; delete p.pain; if(p.injOut>0||p.team==null)return false;
  const k=P.agg&&INJ[P.k]&&INJ[P.k].up&&INJ[INJ[P.k].up]?INJ[P.k].up:P.k, days=injPainDays(P.rem,P.agg);
  injStart(p,{days,day:G.day,k,hosp:p.team!=null&&!milServing(p)?medOf(p.team).hosp:'none',extra:{cz:'pain',tr:'doc',cont:1,agg:P.agg,from:P.id}});
  if(p.team===G.user){
    const t=`${p.name}이(가) 진통제 투혼 뒤 ${injName(k)}${P.agg?'(악화)':''}(으)로 약 ${days}일 이탈합니다. 예상 복귀 ${injRetTxt(p)}.`;
    note('부상',t,p.id,`${p.name} · ${injName(k)} · 약 ${days}일 결장 예상`);
  }
  return true; }
/* AI policy (deterministic): contenders push important players through minor injuries; clubs pay for outside rehab for key players */
function injTreatAi(p,days){ const tid=p.team, O=injTreatOpts(p.injK,days); let imp=false; try{ imp=isRegular(p); }catch(e){}
  let cont=false; try{ cont=period()==='post'||raceEq(tid,rankOf(tid))<=5; /* two leagues: in a league playoff place (plan stage 4) */ }catch(e){}
  if(O.includes('pain')&&imp&&cont&&days<=21)return 'pain';
  if(O.includes('spec')&&imp&&days>=21&&(team(tid).cash??0)>=injSpecCost(days)*3)return 'spec';
  return 'doc'; }
/* called by injure0 (new path, first team, season/postseason). Returns the mail decision data for our club, null otherwise. */
function injTreatStart(p,h,days,ctx){ const per=period(); if(p.team==null||ctx.farm||milServing(p)||(per!=='season'&&per!=='post'))return null;
  const O=injTreatOpts(h.k,days); if(p.team!==G.user){ const o=injTreatAi(p,days); if(o!=='doc')injTreatApply(p,o,h.id,p.team); else h.tr='doc'; return null; }
  h.tr='doc'; return O.length>1?O:null; }
/* ---- shared text ---- */
const INJ_HBP_PART={handFx:'손등',finger:'손가락',wrist:'손목',face:'얼굴',concus:'머리',contus:'몸'};
const INJ_RUN_PARTS=new Set(['햄스트링','종아리','허벅지','사타구니','발목','무릎','발바닥']);
/* cause line from the recorded event (h.cz) */
function injCauseTxt(p,h){ if(!h)return ''; const pt=injPartOf(h,p), cz=h.cz||(h.train?'trn':h.ovs?'ovs':'');
  switch(cz){ case 'hbp':return `사구에 ${INJ_HBP_PART[h.k]||pt}을(를) 맞음`; case 'slide':return '도루 슬라이딩 중 부상'; case 'hf':return '헤드퍼스트 슬라이딩 중 부상';
    case 'foul':return '자신의 파울 타구에 발등을 맞음'; case 'tip':return '파울 타구에 맞음 (포수 수비)'; case 'coll':return '수비 중 충돌'; case 'liner':return '투수 강습 타구에 맞음';
    case 'pitch':return `투구 중 ${pt} 통증`; case 'fpitch':return `퓨처스 경기 투구 중 ${pt} 통증`; case 'camp':return '스프링캠프 훈련 중 부상'; case 'nt':return '대표팀 경기 중 부상';
    case 'pain':return '진통제 투혼 뒤 다시 이탈'; case 'trn':return '훈련 중 부상'; case 'ovs':return '해외 훈련 중 부상';
    case 'play':case 'fplay':{ const f=cz==='fplay'?'퓨처스 경기 ':''; return INJ_RUN_PARTS.has(pt)?`${f}주루 중 ${pt} 통증`:pt==='옆구리'||pt==='손바닥'||pt==='손목'?`${f}스윙 중 ${pt} 통증`:`${f}경기 중 부상`; } }
  return p.isP&&(pt==='팔꿈치'||pt==='어깨')?`투구 중 ${pt} 통증`:'경기 중 부상'; }
/* "오늘 OO전(2-1 승) 경기" style situation for the narrative */
function injSitTxt(p,h){ const g=h&&h.g; if(g&&g.o!=null){ const r=g.f>g.a?'승리':g.f<g.a?'패배':'무승부'; return `${tshort(g.o)}전 ${g.f}-${g.a} ${r} 경기`; }
  const cz=h&&h.cz; return cz==='camp'?'스프링캠프 훈련':cz==='trn'?'훈련':cz==='nt'?'대표팀 경기':cz==='fplay'||cz==='fpitch'?'퓨처스 경기':'경기'; }
/* expected absence as a range */
function injRangeTxt(days,w=1){ if(!(days>0))return '곧 복귀'; const s=x=>1-(1-x)*w, t=x=>1+(x-1)*w; /* 12-09 w: team doctor's diagnosis (medRangeW); the range still contains the true length */
  if(days<14)return `${Math.max(1,Math.min(days,Math.round(days*s(.75))))}~${Math.max(days,Math.round(days*t(1.25))+1)}일`;
  if(days<70){ const a=Math.max(1,Math.min(Math.floor(days/7),Math.floor(days*s(.8)/7))), b=Math.max(a+1,Math.ceil(days/7),Math.ceil(days*t(1.2)/7)); return `${a}~${b}주`; }
  if(days>=240)return `${Math.min(Math.floor(days/30),Math.round(days*s(.85)/30))}~${Math.max(Math.ceil(days/30),Math.round(days*t(1.15)/30))}개월`; return `${Math.max(1,Math.min(Math.floor(days/30),Math.floor(days*s(.85)/30)))}~${Math.max(Math.ceil(days/30),Math.ceil(days*t(1.2)/30))}개월`; }
/* treatment status chip */
function injTrStatus(p,h){ if(!h)return ''; const act=p.injOut>0&&h===injEpisode(p,true)&&h.bk==null; if(p.pain&&p.pain.id===h.id)return INJ_TR_S.pain;
  if(act&&h.d!=null&&G.day-h.d>Math.max(7,(h.days||0)*.5))return INJ_TR_S.rehab; return INJ_TR_S[h.tr]||INJ_TR_S.doc; }
/* role in the squad */
function injRoleTxt(p){ if(p.team==null)return ''; let reg=false; try{ reg=isRegular(p); }catch(e){} let top=false; try{ const L=Object.values(G.players).filter(q=>q.team===p.team&&q.isP===p.isP).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id); top=L.slice(0,3).some(q=>q.id===p.id); }catch(e){}
  if(reg&&top)return '핵심 선수'; if(reg)return '주전'; if(p.prospect||(p.age||30)<=22)return '유망주'; return ovr(p)>=50?'백업':'비상 후보'; }
/* one sentence for the medical list */
function injInfoTxt(p,h){ if(!h)return ''; const o=h.d!=null?dobj(h.d):null, dt=o?`${o.m}월 ${o.d}일 `:'', g=h.g, nm=injName(h.k);
  const where=g&&g.o!=null?`${tshort(g.o)}전 ${g.f}-${g.a} ${g.f>g.a?'승리':g.f<g.a?'패배':'무승부'} 경기에서 `:h.cz==='camp'?'스프링캠프에서 ':h.cz==='trn'?'훈련 중 ':'';
  const how=injCauseTxt(p,h), act=p.injOut>0&&h===injEpisode(p,true)&&h.bk==null, st=injTrStatus(p,h);
  const now=act?(st==='전문의'?'현재 전문의 치료 중':st==='재활 중'?'현재 재활 중':'현재 치료 중'):p.pain&&p.pain.id===h.id?'진통제를 맞고 출전 중':'복귀';
  const lead=/^(퓨처스 )?경기 중 부상$/.test(how)?(where?`${dt}${where.replace(/에서 $/,'')} 중 부상`:`${dt}${how}`):`${dt}${where}${how}`;
  return `${lead}. ${nm} 진단, ${now}.${act?` ${injRangeTxt(p.injOut,medRangeW(p.team))} 결장 예상.`:''}`; }
/* our first-team injured list and its league rank (mail bottom, medical page) */
function injSquadNow(tid){ return Object.values(G.players).filter(q=>q.team===tid&&!(q.joinY>G.year)&&(q.injOut>0||q.pain)&&!milServing(q)); }
function injLeagueRank(tid){ const n=t=>injSquadNow(t).length, me=n(tid); const all=G.teams.map(t=>n(t.id)); return {n:me,rank:1+all.filter(x=>x>me).length,teams:all.length}; }
