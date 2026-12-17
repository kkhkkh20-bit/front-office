/* 직원 성격·희망 보직·관계. 조회는 난수를 쓰거나 저장 상태를 바꾸지 않는다. */
const STAFF_MENTAL={pro:'프로의식',pat:'인내심',adapt:'적응력'};
const STAFF_BIOS=new WeakMap();
function staffProfile(s,kind){
  if(s.staff&&(s.staff.identity==null||s.staff.identity===s.id))return personNetworkStaffProfile(s,kind,s.staff);
  const cached=STAFF_BIOS.get(s);if(cached?.kind===kind&&cached.id===s.id)return personNetworkStaffProfile(s,kind,cached.profile);
  const val=k=>Math.round(30+u01('staff:'+k,s.id)*55),mental={pro:val('pro'),pat:val('pat'),adapt:val('adapt')},office={};
  for(const k of ['pitch','bat','potential','opp','trk','vid'])office[k]=Math.round((u01('staff:office:'+k,s.id)-.5)*16);
  const role=s.role||(kind==='scout'?'am':'opp'),promotion={fp:'pc',fb:'bc',pc:'hc',bc:'hc',cc:'hc',rc:'hc',dc:'hc',fm:'hc',hc:'mgr',ap:'pc',ic:'dc',oc:'dc',fh:'fm',fr:'r1',fn:'cn',rd:'fd'};
  const pref=kind==='coach'&&u01('staff:pref',s.id)>.78?(promotion[role]||role):role;
  const profile={v:1,identity:s.id,mental,office,pref,rels:{}};STAFF_BIOS.set(s,{kind,id:s.id,profile});return personNetworkStaffProfile(s,kind,profile);
}
/* 성격·성향은 숫자를 숨기고 정도만 말로 보여 준다(사용자 11-13) */
function staffTraitWord(v){v=+v||0;return v>=78?'매우 강함':v>=62?'강함':v>=42?'보통':v>=28?'약함':'매우 약함';}
function staffLoyWord(v){v=+v||0;return v>=75?'구단 애착 큼':v>=55?'애착 있음':v>=35?'무난함':'떠날 마음 있음';}
function mgrYouthWord(v){v=v??50;return v>=65?'젊은 선수 적극 기용':v<=35?'경험 많은 선수 선호':'기용 균형';}
function staffAttach(s,kind){if(s)s.staff=staffProfile(s,kind);return s;}
/* 단장과의 관계는 사람 사이의 관계라 구단이 바뀌어도 따라간다(rels.me, 카페 11-09: 전 구단에서 쌓은 관계가 다시 영입하면 초기화). 감독 관계는 그 구단 감독 기준 그대로 */
function staffRel(s,tid,who){if(who!=='mgr'&&tid===G.user){const R0=s?.staff?.rels;if(R0){if(R0.me!=null)return R0.me;const V=Object.keys(R0).map(k=>R0[k]&&R0[k].gm).filter(v=>v!=null);if(V.length)return Math.max(...V);}const linked=personNetworkWorkBond(s);if(linked!=null)return linked;} /* 옛 저장: 구단별로 남은 단장 관계 중 가장 높은 값 */const key=who==='mgr'?'mgr:'+(G.mgr[tid]?.id||'none'):'gm';return s?.staff?.rels?.[tid]?.[key]??50;}
function staffRelAdd(s,kind,tid,who,delta){staffAttach(s,kind);const P=s.staff;if(who!=='mgr'&&tid===G.user){P.rels.me=clamp(staffRel(s,tid,'gm')+delta,0,100);personNetworkRememberStaff(s,kind);return;}const key=who==='mgr'?'mgr:'+(G.mgr[tid]?.id||'none'):'gm';P.rels[tid]=P.rels[tid]||{};P.rels[tid][key]=clamp((P.rels[tid][key]??50)+delta,0,100);personNetworkRememberStaff(s,kind);}
function staffQuality(s,kind,tid){if(!s)return 1;const P=staffProfile(s,kind),M=P.mental;return clamp(1+(M.pro-50)/2000+(M.adapt-50)/5000+(M.pat-50)/6000+(staffRel(s,tid,'mgr')-50)/5000+(staffRel(s,tid,'gm')-50)/10000-(P.pref!==(s.role||(kind==='scout'?'am':'opp'))?(100-M.adapt)/5000:0),.94,1.06);}
function staffOfficeV0(s,kind,key){const P=staffProfile(s,kind);return clamp(25+s.skill*11+(P.office[key]||0),20,90);}
/* cafe 11-27: a 투수/타자 감별 scout reads that side one skill step better (scSd: skill+1, up to 5), but the shown 투수/타자 평가 left the step out, so a 타자 감별 scout could show 투수 75 / 타자 73.
   The step (~25% less error) outweighs any office spread (<7%), so the specialty side is shown one step higher and always above the other side. Display only (UI), no RNG */
function scSpecStep(s,key){return !!(s&&s.spec&&(key==='pitch'||key==='bat')&&(s.spec==='P')===(key==='pitch')&&(s.skill||0)<5);}
function staffOfficeV(s,kind,key){const v=staffOfficeV0(s,kind,key);if(kind!=='scout'||!scSpecStep(s,key))return v;return clamp(Math.max(v+11,staffOfficeV0(s,kind,key==='pitch'?'bat':'pitch')+1),20,90);}
function staffScoutFactor(s,p,tid){if(!G.coach)return 1;const P=staffProfile(s,'scout'),key=p?.isP?'pitch':'bat',type=P.office[key]||0,pot=P.office.potential||0;return clamp((1-(type*(p?.prospect ? .45 : .8)+pot*(p?.prospect ? .55 : .2))/200)/staffQuality(s,'scout',tid??G.user),.88,1.12);}
function anaRoleQuality(tid,role){if(!G.coach)return 1;const L=tid===G.user&&!G.unemp?anaList():(G.lgStaff?.[tid]?.an||[]),S=anaRank(L,role);let sumV=0,w=0;S.slice(0,3).forEach((s,i)=>{const z=[1,.6,.3][i]*anaNow(s);sumV+=z*(1+(staffProfile(s,'analyst').office[role]||0)/200)*staffQuality(s,'analyst',tid);w+=z;});return w?clamp(sumV/w,.9,1.1):1;}
function staffOwned(kind,id){const L=kind==='coach'?Object.values(coachesOf(G.user)).concat(G.coachX||[]):kind==='scout'?G.scouts:kind==='analyst'?anaList():[];return (L||[]).find(s=>s&&s.id===id);}
/* 일괄 처리도 단일 면담과 같은 조건을 실행 시 다시 확인한다. */
function staffTalkCheck(kind,id,topic,expectedTid=G.user){
  if(G.unemp)return '지금은 면담할 수 없습니다.';
  if(expectedTid!==G.user)return '선택한 뒤 소속 구단이 바뀌었습니다. 명단을 다시 선택하세요.';
  if(!['listen','coord'].includes(topic))return '지금은 면담할 수 없습니다.';
  const L=kind==='coach'?Object.values(G.coach?.[G.user]||{}).concat(G.coachX||[]):kind==='scout'?G.scouts||[]:kind==='analyst'?G.analysts||[]:[],s=L.find(s=>s&&s.id===id);
  if(!s)return '우리 구단 직원만 면담할 수 있습니다.';
  if(topic==='coord'&&!G.mgr?.[G.user])return '먼저 감독을 선임해 주세요.';
  if(s.staff?.talk?.tid===G.user&&G.day-s.staff.talk.day<14)return '다음 면담은 '+dmd(s.staff.talk.day+14)+'부터 가능합니다.';
  return '';
}
function staffTalk(kind,id,topic){
  const why=staffTalkCheck(kind,id,topic);if(why)return why;const s=staffOwned(kind,id);
  staffAttach(s,kind);s.staff.talk={tid:G.user,day:G.day,topic};staffRelAdd(s,kind,G.user,'gm',topic==='listen'?4:2);
  if(topic==='coord')staffRelAdd(s,kind,G.user,'mgr',3);
  const msg=s.name+' 직원과 '+(topic==='listen'?'업무·희망 보직을 논의했습니다. 단장 관계 개선.':'감독과의 업무 조율을 진행했습니다. 단장 관계 조금 개선 · 감독 관계 개선.');addLog(msg);return msg;
}
function bulkTalkResult(kind,topic,expectedTid,rows){const success=rows.filter(r=>r.ok),skipped=rows.filter(r=>!r.ok);return {kind,topic,day:G.day,tid:G.user,expectedTid,rows,results:rows,success,skipped,counts:{selected:rows.length,success:success.length,skipped:skipped.length},cost:0};}
/* perf 12-10 (cafe 16-club 2103 save: 3024 rows, 13.6 MB): the bulk-meeting ledger has no reader in the game; keep the latest BULK_TALK_CAP rows. bulkTalkTrim runs on load (idempotent, no RNG). */
const BULK_TALK_CAP=60;
function bulkTalkTrim(){ const L=G&&G.bulkTalkHistory; if(Array.isArray(L)&&L.length>BULK_TALK_CAP)L.splice(0,L.length-BULK_TALK_CAP); }
function bulkTalkRecord(result){const id='bulkTalk'+(G.bulkTalkSeq=(G.bulkTalkSeq||0)+1);result.id=id;const row={id,kind:result.kind,topic:result.topic,day:G.day,y:G.year,tid:G.user,expectedTid:result.expectedTid,counts:{...result.counts},cost:result.cost,results:result.results.map(r=>({...r}))};(G.bulkTalkHistory=G.bulkTalkHistory||[]).push(row);bulkTalkTrim();return result;}
function staffTalkBulkView(targets,topic,expectedTid=G.user){const seen=new Set(),rows=(Array.isArray(targets)?targets:[]).map((t,index)=>{const kind=t?.kind,id=t?.id,key='staff:'+kind+':'+id,L=kind==='coach'?Object.values(G.coach?.[G.user]||{}).concat(G.coachX||[]):kind==='scout'?G.scouts||[]:kind==='analyst'?G.analysts||[]:[],s=L.find(s=>s&&s.id===id);let reason='';if(!t||id==null||!['coach','scout','analyst'].includes(kind))reason='면담 대상을 다시 선택하세요.';else if(seen.has(id))reason='중복 선택한 직원은 한 번만 면담합니다.';else {seen.add(id);reason=staffTalkCheck(kind,id,topic,t.tid??expectedTid);if(expectedTid!==G.user)reason='선택한 뒤 소속 구단이 바뀌었습니다. 명단을 다시 선택하세요.';}const talk=s?.staff?.talk;return {key,kind,id:id??null,tid:t?.tid??expectedTid,name:s?.name||t?.name||'선택한 직원',topic,ok:!reason,reason,msg:reason,cost:0,...(talk?.tid===G.user&&G.day-talk.day<14?{nextDay:talk.day+14}:{})};});return bulkTalkResult('staff',topic,expectedTid,rows);}
function staffTalkBulk(targets,topic,expectedTid=G.user){const rows=staffTalkBulkView(targets,topic,expectedTid).rows;for(const row of rows){if(!row.ok)continue;const why=staffTalkCheck(row.kind,row.id,topic,row.tid);if(why){row.ok=false;row.reason=row.msg=why;continue;}try{row.msg=staffTalk(row.kind,row.id,topic);}catch(e){row.ok=false;row.reason=row.msg='이 직원의 면담을 처리하지 못했습니다. 다른 대상은 계속 처리했습니다.';}}return bulkTalkRecord(bulkTalkResult('staff',topic,expectedTid,rows));}

/* 분야별 지도: 1·2군 출전 비중과 담당 코치의 실제 세부 능력으로 계산한다. */
function coachToolV0(p,k,week){ /* 12-09: coachToolV (24m_med_staff) adds the S&C strength share */
  if(p.team==null||!G.coach||staffOff())return 55;const tid=p.team,C=coachesWork(tid),a=seasonCounts(p,G.year,'1군'),f=seasonCounts(p,G.year,'퓨처스'),n=p.isP?'outs':'pa';
  const share=SPRC_GROW_CTX?.id===p.id?(SPRC_GROW_CTX.group==='first'?1:0):(a?.[n]||0)+(f?.[n]||0)>0?oneShare(p):trnFirstInWeek(p,week)?1:0;
  const v=(role,tool)=>{const c=C[role];if(!coachActiveNow(c))return 45;const M=staffProfile(c,'coach').mental;return trnCoachV(c,tid,tool,p)+(p.age<=25?(M.pat-50)*.025:0);};
  let first,farm;
  if(p.isP&&k==='sta'){first=v('pc','sta')*.6+v('ap','sta')*.15+v('cn','sta')*.25;farm=v('fp','sta')*.5+v('fn','sta')*.4+v('fh','sta')*.1;}
  else if(p.isP){const main=isSPr(p)?v('pc',k)*.8+v('ap',k)*.2:v('pc',k)*.5+v('bp',k)*.35+v('ap',k)*.15;first=k==='ctl'?main*.8+v('cc',k)*.2:main;farm=v('fp',k)*.7+v('rs',k)*.1+v('fm',k)*.1+v('fh',k)*.1;}
  else if(k==='def'){const tool=['LF','CF','RF'].includes(p.pos)?'ofd':'ifd';first=p.pos==='C'?v('cc','cat')*.8+v('dc','def')*.2:v('dc','def')*.6+v(tool==='ofd'?'oc':'ic',tool)*.4;farm=p.pos==='C'?v('fc','cat')*.65+v('fm','def')*.25+v('fh','def')*.1:v('fd',tool)*.55+v('rd',tool)*.25+v('fm','def')*.1+v('fh','def')*.1;}
  else if(k==='spd'){first=v('rc','spd')*.8+v('r1','spd')*.2;farm=v('fr','spd')*.6+v('fd','spd')*.2+v('fm','spd')*.1+v('fh','spd')*.1;}
  else if(k==='vit'||k==='sta'){first=v('cn','sta')*.75+v('hc','sta')*.25;farm=v('fn','sta')*.7+v('fm','sta')*.2+v('fh','sta')*.1;}
  else{first=v('bc',k)*.8+v('ab',k)*.2;farm=v('fb',k)*.7+v('rb',k)*.15+v('fm',k)*.05+v('fh',k)*.1;}
  { /* 11-25 3군·육성 (03c_third_squad): the 잔류군 coach of the field leads (rs pitching, rb batting, rd fielding); 체력·주루 stay with the 2군 coaches. 0 share without that coach */
    const tool=['LF','CF','RF'].includes(p.pos)?'ofd':'ifd', role=p.isP?(k==='sta'?null:'rs'):k==='def'?'rd':['spd','vit','sta'].includes(k)?null:'rb', f3=role?sq3DevShare(p,role):0;
    if(f3>0){ const f3v=role==='rs'?v('rs',k)*.7+v('fp',k)*.1+v('fm',k)*.1+v('fh',k)*.1:role==='rd'?(p.pos==='C'?v('fc','cat')*.5+v('rd','def')*.3+v('fm','def')*.1+v('fh','def')*.1:v('rd',tool)*.6+v('fd',tool)*.2+v('fm','def')*.1+v('fh','def')*.1):v('rb',k)*.7+v('fb',k)*.1+v('fm',k)*.1+v('fh',k)*.1; farm=farm*(1-f3)+f3v*f3; } }
  return clamp(first*share+farm*(1-share),25,90);
}
/* 세부 능력은 실제 근무 중인 담당자만 반영한다. 미합류·연수 중은 빈자리45. */
function coachSpecialtyV(c,tid,k){if(staffOff())return STAFF_AVG;if(!coachActiveNow(c))return 45;return clamp((cAb(c)[k]+effC(c,tid,'sk')-c.sk)*staffQuality(c,'coach',tid),25,90);}
function coachRehabV(tid){if(tid==null||!G.coach?.[tid])return 55;const C=coachesWork(tid);return coachSpecialtyV(C.rh,tid,'rehab')*.6+coachSpecialtyV(C.cn,tid,'rehab')*.25+coachSpecialtyV(C.fn,tid,'rehab')*.15;}
function coachBuntAdj(tid,farm=false){if(tid==null||!G.coach?.[tid])return 0;const C=coachesWork(tid),v=farm?coachSpecialtyV(C.fr,tid,'bnt')*.7+coachSpecialtyV(C.fd,tid,'bnt')*.2+coachSpecialtyV(C.fm,tid,'bnt')*.1:coachSpecialtyV(C.rc,tid,'bnt')*.65+coachSpecialtyV(C.r1,tid,'bnt')*.2+coachSpecialtyV(C.hc,tid,'bnt')*.15;return clamp((v-55)*.0012,-.04,.04);}
function coachDefenseV(tid){if(tid==null||!G.coach?.[tid])return 55;const C=coachesWork(tid);return coachSpecialtyV(C.dc,tid,'def')*.6+coachSpecialtyV(C.ic,tid,'ifd')*.2+coachSpecialtyV(C.oc,tid,'ofd')*.2;}
/* Range kept .85~1.18 (ratings S2 12-16, tools/measure-coach-mult-1216.cjs, 3 seeds x 3 seasons, all clubs AI): the clamp never binds because coachToolV is
   already 25~90 (= .85~1.175). Seen at winter develop: .92~1.09 (p1 .95, p99 1.04); on 1 July: .91~1.10 (p1 .95, p99 1.06); club means .970~.988.
   Widening changes nothing and narrowing to the seen band would only cap future coaches, so neither; the slope (/200) is the balance lever (owner call). */
function coachToolMult(p,k){return clamp(1+(coachToolV(p,k)-55)/200,.85,1.18);}
function coachBatteryPlan(tid){if(tid==null||!G.coach||staffOff())return 0;const c=coachesWork(tid).cc;if(!coachActiveNow(c))return -.2;const a=cAb(c);return clamp(((a.cat*.6+a.ana*.25+a.ctl*.15+(effC(c,tid)-c.sk))*staffQuality(c,'coach',tid)-55)*.025,-.75,.75);}
function coachRunAdj(tid){if(tid==null||!G.coach?.[tid]||staffOff())return 0;const f=c=>{if(!coachActiveNow(c))return 45;const a=cAb(c);return (a.spd*.65+a.ana*.2+a.com*.15+(effC(c,tid)-c.sk))*staffQuality(c,'coach',tid);};const C=coachesWork(tid);return clamp((f(C.rc)*.8+f(C.r1)*.2-55)*.0012,-.035,.035);}
/* 진루는 보내기/정지와 송구 승부를 분리한다. 강제 진루·홈런에는 적용하지 않는다. */
function runAdvance0(r,fs,ctx,roll){
  /* 사전 기록 생성처럼 코치진 구성 전인 단계는 검증된 중립 진루 모형을 유지한다. */
  const ra=(ctx.phys?trt(r,'br')*.004:runAdj(r,fs))+(playStyleHas(r,'run')?.025:0)+(ctx.tag&&playStyleHas(r,'tagup')?.04:0)+playStyleHomeThrow(fielderAt(fs,ctx.pos),ctx.to)-(!ctx.noArm&&playStyleHas(fielderAt(fs,ctx.pos),'arm')?.025:0); /* physics (46c): speed and the fielder's arm are already in ctx.base */
  if(!G.coach){const chance=ctx.phys?ctx.base+ra:ctx.from===3?ctx.base+ra:ctx.from===2&&ctx.to===3?ctx.base:ctx.base+(r.r.spd-50)*(ctx.spd??.006)+ra;return {send:(roll||R)()<chance,safe:true};}
  const next=roll||R,op=clamp(ctx.base+(r.r.spd-50)*(ctx.spd??.006)+ra+(ctx.outs===2&&ctx.to===4?.015:0),0,1),coach=coachRunAdj(r.team);
  /* 유리한 송구 승부를 읽고 보낸다. 낮은 판단력은 불리한 기회도 드물게 잘못 보낸다. */
  const favourable=next()<op,send=next()<clamp(favourable?.97+coach:.025-coach+(playStyleHas(r,'run')?.045:0)+(ctx.tag&&playStyleHas(r,'tagup')?.05:0),.002,.995);
  if(!send)return {send:false,safe:false};
  return {send:true,safe:next()<clamp((favourable?.97:.35)+coach*.3-(ctx.ifIn?.45:0),.1,.995)}; /* 12-06g2 infield in (06_game advanceRunner): the drawn-in infield throws home */
}

/* Consume exactly the old decision's draws. Reuse them for changed decisions;
   if a newly sent runner needs a success draw, it is drawn on a keyed side stream. */
function runAdvance(r,fs,ctx,roll,record=true){
  const retimed=ctx.drawBase!=null&&ctx.drawBase!==ctx.base;
  if(!playStylesOn()&&!retimed)return runAdvance0(r,fs,ctx,roll);
  const arm=fielderAt(fs,ctx.pos), changed=retimed||playStyleHas(r,'run')||playStyleHas(arm,'arm')||ctx.tag&&playStyleHas(r,'tagup')||playStyleHas(arm,'homeThrow');
  let result;
  if(changed){
    const prior=retimed?{...ctx,base:ctx.drawBase}:ctx;
    const draws=[],next=roll||R; _playStyleLegacy++;
    try{ runAdvance0(r,fs,prior,()=>{ const v=next(); draws.push(v); return v; }); }finally{ _playStyleLegacy--; }
    let i=0;result=withRng(rngHash('style-run1211',r.id,SIMDAY,ctx.from,ctx.to,...draws),()=>runAdvance0(r,fs,ctx,()=>i<draws.length?draws[i++]:R()));
    /* review 12-12: an advance 강견 prevented = the same draws and runner traits with only the 강견 correction removed (also from the physics throw, ctx.base0) */
    if(record&&playStyleHas(arm,'arm')&&!result.send){ let j=0; const cf=withRng(rngHash('style-armcf1212',r.id,SIMDAY,ctx.from,ctx.to,...draws),()=>runAdvance0(r,fs,{...ctx,base:ctx.base0??ctx.base,noArm:true},()=>j<draws.length?draws[j++]:R())); if(cf.send)playStyleEvent(fs,arm,'armHold'); }
  }else result=runAdvance0(r,fs,ctx,roll);
  if(record)playStyleEvent(fs,r,'runChances');
  if(record&&ctx.tag&&result.send)playStyleEvent(fs,r,result.safe?'tagSafe':'tagOut');
  if(record&&ctx.to===4&&result.send&&!result.safe&&playStyleHas(arm,'homeThrow'))playStyleEvent(fs,arm,'homeOut');
  if(record&&result.send){playStyleEvent(fs,r,'runTry');playStyleEvent(fs,r,result.safe?'runExtra':'runOut');}
  return result;
}

/* 홈 보살 선호 (traits 12-12): throws home more. A strong arm (psFit) cuts down runners at home, a weak one gives the base away;
   the trailing runner takes an extra base on the throw either way. With 강견 과시 the home throw is stronger still. */
function playStyleHomeThrow(q,to){ if(!playStyleHas(q,'homeThrow'))return 0; return to===4?-.03*psFit(q,'homeThrow')-(playStyleHas(q,'arm')?.02:0):.03; }
