/* ===== 단장 경력: 명성과 다른 구단 제의 ===== */
/* rank: place on the 10-club scale (two leagues: raceEq / seasonEq). made: really in the postseason; omitted = top 5 as before (plan stage 2) */
function repSeason(y,rank,champ,runner,trustD,made){ G.rep=G.rep??50; { const J=G.gmJoin; if(J&&J.y===y&&J.tid===G.user&&J.psDone)return 0; } /* 시즌이 끝난 뒤 부임: 그해 성적은 전임 몫(검수 11-09zb) */ let d=0; if(champ)d+=10; else if(runner)d+=6; else if(made!=null?made:rank<=5)d+=3; else if(rank>=8)d-=4; d+=clamp(trustD/3,-3,3);
  const net=sum((G.trades||[]).filter(t=>t.y===y&&t.gi&&(t.me==null||t.me===G.user)).map(t=>{ const r=tradeReport(t); return r?r.net:0; })); d+=clamp(net,-4,4);
  const prior=gmFame();gmFameAdd(d*10);
  ovcRep(prior,y,champ?'국내 우승':runner?'국내 준우승':'국내 시즌 평가');return d; }
function repLabel(r){ return r>=950?'전설적인 단장':r>=800?'리그 최고의 단장':r>=650?'유능한 단장':r>=450?'평범한 단장':r>=300?'흔들리는 단장':'평판이 나쁜 단장'; }
function gmTurnover(){ gmInit(); const st=G.last&&G.last.order?G.last.order:null;
  for(const t of G.teams){ if(t.id===ME())continue; /* 야인일 때 전 소속 구단도 새 단장이 성적으로 평가받는다 */ const g=gmOf(t.id); if(!g)continue; g.age++; const rk=st?st.findIndex(o=>o.tid===t.id)+1:5; const ten=G.year-g.since;
    const fx=gmFireCheck(t,g,ten); const fire=!!fx; /* 구단주 인내심·기대치로 판정(86b_dynasty). 창단 유예 중인 신생 구단 단장은 성적으로 경질하지 않는다(89_league_expansion) */ if(!fire){
      const evaluation=t.ownerResult, expired=gmCon(g)?.y1<=G.year;
      if(expired&&evaluation?.y===G.last?.y&&evaluation?.earned===false&&!ownerTitleSeason(evaluation,t.id,G.last?.ps?.champ)){ /* same title rule as ours (19f ownerTitleSeason) */
        withRng(rngHash('owner-goal-expire',evaluation.y,t.id),()=>gmReplace(t,g,{expired:true,rk,ten,why:'시즌 목표를 3개 이상 달성하지 못해 계약이 만료됐습니다'}));
      } else if(expired&&!WORLD_BUILD&&!((t.trust??55)>=45||!!expYr(t.id,G.year+1)&&!expFinDisaster(t.id))){ /* 12-18 parity: an owner below trust 45 does not renew at contract end, like ours (myCSeasonEnd) */
        withRng(rngHash('owner-trust-expire',G.year,t.id),()=>gmReplace(t,g,{expired:true,rk,ten,why:'구단주 신뢰가 낮아 계약 만료 뒤 재계약하지 않았습니다'}));
      } else gmConRenew(g,lastEq(t.id,rk),!!(G.last&&G.last.ps&&G.last.ps.champ===t.id),G.last?seasonTxt(G.last,t.id,rk):null); /* two leagues: league place on the 10-club scale, league rank in the record line (plan stage 2) */
      continue;
    }
    gmReplace(t,g,{fx,rk,ten,chron:`${g.name} 단장 경질 · ${G.year}시즌 ${rk}위 · 재임 ${ten}년 · ${g.age}세`}); } }
/* AI 구단 단장 교체 공통(성적 경질 gmTurnover·구단주 신뢰 경질 aiOwnerYear): 물러난 단장 후보 명단(gmExAdd), OB·내부 승격·개혁 단장, 사용자 단장직 제의까지 같은 길로(검수 11-14).
   o: fx(gmFireCheck 결과), rk·ten(기사용), chron(연표 문구), why(기사 사유, 없으면 성적 기사) */
function gmReplace(t,g,o){ o=o||{}; if(t.gmVac)gmVacEnd(t,true); /* replaced while acting (12-16): no permanent appointment news */ const fx=o.fx||{}, exit=o.expired?'계약 만료':'경질', old=g.name, rk=o.rk??5, ten=o.ten??(G.year-(g.since??G.year)); try{ gmLoyalAI(t.id,g,fx.age?'retire':o.expired?'expire':'fire'); }catch(e){} /* 단장을 좋아하던 직원 동반 사임(89b_staff_loyalty) */
  const fn=(succ)=>{ try{ if(o.why)news('리그',`${tshort(t.id)}, ${old} 단장 ${exit}${succ?` · 후임 ${succ.name}`:''}`,`${tname(t.id)}이(가) ${old} 단장과 결별했습니다. ${o.why}. ${succ?`새 단장은 ${succ.name}(${succ.car||'프런트 출신'}, ${GMT[succ.trait]?GMT[succ.trait].l:''})입니다.`:'후임을 물색 중이며, 다른 구단 출신이나 야인 단장에게도 연락하고 있다는 이야기가 나옵니다.'}`,0); else gmFireNews(t,old,rk,ten,g.age,succ); }catch(e){} };
  chron(o.expired?'gm':'fired',o.chron||`${old} 단장 ${exit}`,null,t.id); gmExAdd(g,t.id); const want=G.unemp?R()<clamp((G.rep+5)/60,.3,.95):(G.rep>=45&&R()<clamp((G.rep-35)/50,.2,.7)); /* 현직이어도 명성 45부터 다른 구단이 빼 오려 한다. 야인 확률은 구단주 11-26에 올렸다(15~85% → 30~95%, 같은 R() 한 번) */
  if(want&&!G.gameOver&&!(G.unemp&&G.unemp.from===t.id)&&!(G.jobs||[]).some(j=>!j.done)){ t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); jobOffer(t.id,false); wire('단장',`${tfull(t)}, ${old} 단장 ${exit}. 후임을 물색 중입니다.`,{tid:t.id}); fn(null); return null; }
  const og=fx.run?null:(()=>{ try{ return obAiGM(t.id); }catch(e){ return null; } })(); t.gm=gmAppoint(t.id,og||(fx.run?gmReformPick(t,fx.run):typeof ipGM==='function'?ipGM(t,mkGM(t.id)):mkGM(t.id))); /* 성적 경질이면 능력을 따져 개혁 단장을 데려온다 */
  const vac=gmVacOn()?gmVacStart(t,{old,exit}):null; /* owner 12-16: the same successor runs the club as acting GM until the opening closes (07b_gm_jobs) */
  if(vac)chron('join',`${t.gm.name} 단장대행 취임${t.gm.inner?' · 내부 승격':''} · 전임 ${old} · 단장 공모`,null,t.id); else chron('join',`${t.gm.name} 단장 취임${t.gm.inner?' · 내부 승격':''} · 전임 ${old} · ${GMT[t.gm.trait].l}`,null,t.id); if(!og)t.rel=clamp(Math.round(N(50,6)),35,65); if(t.plan)t.plan.free=1; /* 새 단장은 전임의 계획에 묶이지 않고 다음 점검 때 새로 짠다 */
  if(vac){ wire('단장',`${tfull(t)}, ${old} 단장 ${exit}. ${t.gm.name} 단장대행 체제로 ${dmd(vac.until)}까지 새 단장 공모`,{tid:t.id}); fn(null); }
  else { wire('단장',`${tfull(t)}, ${old} 단장 후임으로 ${t.gm.inner?'내부 승격한 ':''}${t.gm.name} 단장 선임`,{tid:t.id}); fn(t.gm); } try{ gmLoyalJoin(t.id,t.gm); }catch(e){} /* 새 단장을 따라오는 직원 */ if(fx.run){ t.reformY=G.year; try{ domLog('gmFire'); gmReformStaff(t,fx.run); }catch(e){} } return t.gm; }
/* 제의는 구단이 아니라 당시 조건 한 건에 연결한다. 옛 숫자 버튼은 과거 제의와 구분할 수 있을 때만 호환한다. */
function jobRef(j){return j?.id??j?.tid;}
function jobGet(ref,auto){const L=G.jobs||[];if(String(ref).startsWith('job:'))return L.find(j=>j.id===ref)||null;const A=L.filter(j=>j.tid===+ref),live=A.filter(j=>!j.done);if(live.length!==1)return null;if(!auto&&A.length>1&&A.some(j=>j.legacyRef||!j.id))return null;return live[0];}
function jobMailOffer(m,a){a=a||(m.acts||[]).find(x=>x.a==='jobYes'||x.a==='jobNo');if(!a)return null;const ref=m.ctx?.jobId??a.v;if(String(ref).startsWith('job:'))return (G.jobs||[]).find(j=>j.id===ref)||null;const d=m.day0??m.day,ex=m.ctx?.job,L=(G.jobs||[]).filter(j=>j.tid===+ref&&(ex!=null?j.exp===ex:j.exp===d+(j.fired||j.exp0?20:12)));return L.length===1?L[0]:null;}
function jobClose(j,text){j.done=true;const ids=new Set();for(const m of G.mail||[])if(m.id===j.mid||jobMailOffer(m)===j){m.acts=(m.acts||[]).filter(a=>a.a!=='jobYes'&&a.a!=='jobNo'&&a.a!=='jobMute');m.read=true;m.imp=false;m.closed={label:'제의 종료',text:text||'이미 답했거나 끝난 단장직 제의입니다.',expired:true};ids.add(m.id);}G.stops=(G.stops||[]).filter(m=>!ids.has(m.id));}
function jobMigrate(){
  let seq=G.jobSeq||0;
  for(const j of G.jobs||[]){const n=Number(String(j.id||'').split(':')[1]);if(Number.isFinite(n))seq=Math.max(seq,n);}
  for(const j of G.jobs||[])if(!j.id){j.id='job:'+(++seq);j.legacyRef=1;}
  if(seq)G.jobSeq=seq;
  const closed=new Set();
  for(const m of G.mail||[]){
    const acts=(m.acts||[]).filter(a=>a.a==='jobYes'||a.a==='jobNo');if(!acts.length)continue;
    const j=jobMailOffer(m,acts[0]);
    if(j){
      m.ctx={...(m.ctx||{}),jobId:j.id,job:j.exp};for(const a of acts)a.v=j.id;if(!j.mid)j.mid=m.id;
      if(!j.done&&G.day<j.exp)continue;
      m.closed={label:'제의 종료',text:'이미 답했거나 끝난 단장직 제의입니다.',expired:true};
    }else m.closed={label:'제의 종료',text:'당시 조건을 확인할 수 없어 제의를 종료했습니다. 새 제의가 오면 그 소식에서 답해 주세요.',expired:true};
    m.acts=(m.acts||[]).filter(a=>a.a!=='jobYes'&&a.a!=='jobNo');m.imp=false;closed.add(m.id);
  }
  if(closed.size)G.stops=(G.stops||[]).filter(m=>!closed.has(m.id));
  try{myCStartMigrate();}catch(e){} try{myCProMigrate();}catch(e){}
}
/* audit 12-13 (owner "역할 경계 하나로"): one role rule for user-only actions. 'pro' = domestic club, 'overseas' = overseas club; 'hs' = out of a pro job and running a
   high-school program (13c); 'none' = out of a job. G.user keeps pointing at the old club while unemployed (AI runs it), so user-only pro actions
   (release, trade, contracts, talks, UI 98_pro_lock) ask userRole()==='pro' and HS director actions ask userRole()==='hs'. AI/auto paths that name
   a club explicitly (signFree(id,tid), trims in unempAuto) are not user actions and stay unaffected. */
function userRole(){ if(typeof G==='undefined'||!G)return 'none'; if(!G.unemp)return 'pro'; return G.hsDir?'hs':ovgmJob()?'overseas':'none'; }
const USER_ROLE_MSG='맡은 프로 구단이 없어 할 수 없습니다. 고교 운영 이사·야인 동안에는 프로 구단 선수와 계약을 다룰 수 없습니다.';
function proRoleWhy(){ const role=userRole(); return role==='pro'?'':role==='overseas'?'국내 구단의 계약과 인사는 해당 구단 단장이 담당합니다.':USER_ROLE_MSG; }
function jobOffer(tid,fired,terms,exp0,o){ o=o||{}; jobMigrate();const t=team(tid); terms={...(terms||myCOffer(tid,fired))}; if(personalBroke()){ const s=Math.max(GMC_MIN,Math.round(terms.sal*.9/10)*10); if(s<terms.sal)terms={...terms,sal:s,broke:terms.sal}; } /* 하한에 걸려 그대로면 낮췄다고 하지 않는다(검수 11-09zc). broke=원래 금액 */ /* 야인 생활비가 바닥나면 구단이 사정을 알고 10% 낮춰 부른다(11-09) */for(const old of G.jobs||[])if(old.tid===tid&&!old.done)jobClose(old,'새 조건의 제의가 와 이전 제의는 종료됐습니다.');const j={id:'job:'+(G.jobSeq=(G.jobSeq||0)+1),tid,day:G.day,exp:G.day+(fired?20:exp0?20:12),fired:!!fired,done:false,terms,exp0:!!exp0,who:legMeK(),ivReq:1};if(o.app)j.app=o.app;G.jobs.push(j); /* ivReq (12-16): the owner interviews first (07b_gm_jobs) */
  if(hsNoPro()&&!j.app){ j.hid=1; return j; } /* cafe 12-06h review: 'no pro offers' (13c hsNoPro) only hides the offer; firing, interim GM, terms draws and the expiry (= an ignored offer) stay as they are */
  if(jobMuted()&&!j.app){ j.hid=1; j.muted=1; return j; } /* owner 12-12 setting: same hide-only pattern for an employed GM */
  return jobMail(j); }
function jobMail(j){ const tid=j.tid,t=team(tid),terms=j.terms,exp0=j.exp0,iv=jobIvNeed(j);
  mail(`${tfull(t)} 구단주실`,j.app?`${tfull(t)} 서류 합격 · 면접 안내`:`${tfull(t)} 단장직 제의`,`${tfull(t)} 구단주실입니다. ${j.app?'단장 공모 서류 심사를 통과하셨습니다. 구단주님과 면접을 보러 와 주십시오.':`단장님의 운영을 지켜봐 왔습니다. 저희 구단의 새 단장을 맡아 주실 수 있겠습니까?${exp0?' 계약이 끝나는 때라 미리 연락드립니다.':''}`}\n제시 조건: 연봉 ${money(terms.sal)}, ${terms.yrs}년${terms.broke?` (생활비가 바닥난 사정을 알고 평소 ${money(terms.broke)}보다 낮게 불렀습니다)`:''}${!G.unemp&&G.myC&&G.myC.tid!=null&&G.myC.sal?` (지금 연봉 ${money(G.myC.sal)})`:''}${(x=>x?`\n${x}. 다음 해부터는 계약 연봉 전액입니다.`:'')(myCProText(terms.sal))}\n${tname(tid)} · ${(r=>r!=null?`지난 시즌 ${r}위`:'지난 시즌 기록 없음')(gmLastRank(tid))} · ${needText(tid)}\n${iv?`먼저 구단주 면접(질문 3개)을 봅니다. 답에 따라 조건이 조금 낮아지거나 떨어질 수 있습니다. 면접 기한: ${dmd(j.exp-1)}\n`:''}${iv?'합격해 ':''}${G.unemp?`수락하면 바로 ${tfull(t)}를 맡아 단장 경력을 다시 시작합니다.`:`수락하면 바로 ${tfull(t)}를 맡게 되고, 지금 구단과는 작별합니다.`}\n${jobBrief(tid).join(' · ')}`,
    {imp:true,kind:'경력',acts:[{l:iv?`면접 보기: ${tfull(t)}`:`수락: ${tfull(t)}(으)로 이동`,a:'jobYes',v:j.id},{l:'거절',a:'jobNo',v:j.id},...(G.unemp&&!ovgmJob()?[]:[{l:'앞으로 제의 받지 않기',a:'jobMute',v:j.id}])]});const m=G.mail.find(m=>m.ctx?.jobId===j.id);if(m)j.mid=m.id;return j; }
/* owner 12-12 (cafe): setting '다른 구단 단장 제의 받기' (G.noJobOffer=1 means OFF). OFF hides new offers to an employed GM only. The offer is still generated
   (same myCOffer main R() draws, same pending/expiry that firing, interim GM and unemployed-offer logic check), so firing, owner trust, AI and RNG are identical ON vs OFF.
   An unemployed GM always gets offers (the only way back). */
function jobMuted(){ return !!(typeof G!=='undefined'&&G&&G.noJobOffer&&(!G.unemp||ovgmJob())); }
function jobMuteSet(on){ if(on)G.noJobOffer=1; else delete G.noJobOffer; return ''; }
/* fired while a muted offer is still pending: show it now, an unemployed GM gets offers */
function jobUnmute(){ if(hsNoPro())return; for(const j of G.jobs||[])if(!j.done&&j.muted&&G.day<j.exp){ delete j.hid; delete j.muted; try{ jobMail(j); }catch(e){} } }
function jobsDaily(){ jobMigrate();for(const j of G.jobs||[]){ if(j.done||G.day<j.exp)continue; jobAnswer(jobRef(j),false,true); } try{ gmJobsDaily(); }catch(e){ console.error(e); } }
function jobAnswer(ref,yes,auto){ jobMigrate();const j=jobGet(ref,auto); if(!j||j.done)return '제의가 없습니다.';if(yes&&j.hid)return '제의가 없습니다.';if(j.who!=null&&j.who!==legMeK()&&(yes||!auto))return '전임 단장에게 온 제의라 답할 수 없습니다.';const tid=j.tid;if(yes&&G.day>=j.exp){ jobAnswer(jobRef(j),false,true); return '제의 기한이 지났습니다.'; }if(yes&&typeof gmJobForeign==='function'&&gmJobForeign(j)){ jobClose(j,'전임 단장이 낸 지원서로 온 제의라 종료됐습니다.'); return '전임 단장이 낸 지원서로 온 제의입니다.'; }if(yes&&typeof gmRetired==='function'&&gmRetired())return '정년이 지난 단장은 새로 취임할 수 없습니다. 후임 단장으로 이어 가세요.'; /* 일일 처리 전에 눌러도 만료 제의는 받지 않는다(검수 11-06) */jobClose(j); const t=team(tid);
  if(yes){ const wasU=!!G.unemp, old=G.user; let loyL=[]; if(!wasU)try{ loyL=meLoyalLeave(old,'move'); }catch(e){} /* 단장을 좋아하던 직원은 따라 나온다(89b_staff_loyalty) */ if(!G.unemp&&G.myC&&G.myC.tid!=null){ myCEnd('이직'); myCRenewClose(); }
    G.gmSince=G.year; G.gmSinceD=G.day; switchTeam(tid); delete t.gmVac; if(G.hsDir)try{ hsDirLeave('pro'); }catch(e){ console.error(e); } /* audit 12-13: no day holding both jobs (hsDirDaily still heals old saves) */ if(loyL.length)try{ aiCoachFill(old,'단장을 따라 떠난 코치 후임',loyRoles(loyL)); }catch(e){} try{ meLoyalOffer(tid); }catch(e){} try{ myCStart(tid,j.terms,wasU?'':'이직'); }catch(e){}if(G.gmP?.bgOnJoin)try{gmBgApply();delete G.gmP.bgOnJoin;}catch(e){} if(G.gmP?.studyOnJoin)try{unempStudyApply();}catch(e){} /* 12-19 야인 활동 해외 연수 */ for(const o of [...G.jobs])if(!o.done&&o.tid!==tid)jobAnswer(jobRef(o),false,true); return `${tname(tid)} 단장으로 취임했습니다. 연봉 ${money(G.myC.sal)}, ${G.myC.y0}~${G.myC.y1}년.`; }
  if(t.gm&&t.gm.interim){ t.gm=mkGM(tid); t.rel=50;chron('join',`${t.gm.name} 단장 취임 · 정식 후임 선임`,null,tid); wire('단장',`${tfull(t)}, ${t.gm.name} 단장 선임 (${GMT[t.gm.trait].l})`,{tid}); }
  return auto?'':`${tfull(t)}의 제의를 거절했습니다.`; }
