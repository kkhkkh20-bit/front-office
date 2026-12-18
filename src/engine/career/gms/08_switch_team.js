/* 경질되면 야인이 된다. 시간은 계속 흐르고, 다른 구단에서 단장이 바뀔 때 명성에 따라 제의가 온다 */
/* 단장이 구단을 떠날 때(이직·경질·사임): 단장 개인에게 걸린 진행 중인 일은 끝내고, 그 구단 선수에게 단장이 건 표시는 지운다.
   구단에 남는 것(시설·신구장·계약)은 그 구단 몫으로 둔다 */
/* 캠프 부상 효과도 그 구단 것: 떠나는 구단에 남기고(AI가 이어받음), 새 구단은 그 구단 캠프 효과를 이어받는다 */
/* 실전 감각 효과(G.form→t.form)·감독이 미는 선수(G.mpick→t.mpick)도 같은 구단 효과: AI 구단은 t.form·t.mpick을 같은 값으로 쓴다(99_ai_parity, 검수 11-14) */
function campInjLeave(old){ const t=team(old); if(!t)return; if(G.campInj>0)t.campInj=G.campInj; else delete t.campInj;
  if(G.form&&G.day<=G.form.until)t.form=G.form; else delete t.form; if(G.mpick)t.mpick=G.mpick; else delete t.mpick; }
/* 새 구단의 시즌 효과를 이어받는다 */
function campInjJoin(nt){ G.campInj=nt.campInj>0?nt.campInj:null; G.form=nt.form&&G.day<=nt.form.until?nt.form:null; G.mpick=nt.mpick&&nt.mpick.y===G.year?nt.mpick:null; }
/* rehire: 야인에서 부임할 때 다시 부른다. 경질 때 남긴 그 구단 몫(훈련 방침 등)을 기본값으로 덮어쓰지 않는다 */
function leaveTeamState(old,rehire){playPromiseFix();champGiftHandOff(old);
  fovsHandOff(old);
  if(G.unemp)trainingLeave(old);
  ciDecisionLeave(old);
  gmPlanLeave(old); draftClubLeave(old,rehire);
  for(const m of (G.mail||[]))if(m.acts)m.acts=m.acts.filter(a=>a.a!=='renewMgr'); /* 소속을 떠나면 옛 재계약 요청의 실행 권한도 끝난다 */
  if(G.fa){ G.fa.offers={}; G.fa.neg={}; G.fa.warned={}; } /* 옛 구단 이름으로 낸 FA 제안·협상 */
  if(G.faFund&&!G.faFund.done)G.faFund.tid=G.faFund.tid??old; else G.faFund=null; /* 우승 FA 특별자금 상환 의무는 구단에 남는다(검수 11-09zn) */ for(const g of (G.grants||[]))if(g.st==='open'){ g.st='void'; g.vd=1; } /* vd: 이직으로 멈춘 건. 같은 시즌 복귀하면 다시 연다(검수 11-09zzd) */ for(const r of (G.mreq||[]))if(r.st==='open'||r.st==='ask'){ r.st='void'; }
  G.ownOrder=null; G.watchPlanned=null; G.simPlanned=null; G.matchAwait=null; G.pitchCommit=[]; G.ivNewsQ=[]; G.ivFollowQ=[]; G.evf=(G.evf||[]).filter(f=>f.k==='inj'||f.k==='scandal'&&f.data&&f.data.c>=2||f.k==='owncut'); for(const f of G.evf)if(f.tid==null)f.tid=old; /* 부상 경과는 원 결정 기록에 남기고(검수 430-463), 후원사 복귀는 구단 몫이라 남긴다(검수 11-09za). 구단주 비용 절감 재확인도 그 구단 회장이 같은 기준으로 본다(검수 11-17 #254) */ G.cwS=null; for(const g of (G.pledges||[]))if(!g.done){ g.done=true; g.void=true; }
  if(!rehire){ const T=G.trnT=G.trnT||{}; T[old]={pol:G.trnPol||'bal',I:G.trnI||{},IS:Object.fromEntries(Object.keys(G.trnI||{}).map(id=>{ const p=G.players[id]; return [id,(G.trnIS&&G.trnIS[id])??(old+':'+(p?.acq?.n??0))]; })),y:G.year}; } /* devplan QC 12-17: each order keeps the signing (영입 회차) it was given under */ /* 육성 방침·선수별 강도 건의는 그 구단 것: 같은 해 돌아오면 이어받는다(PR #4 검수) */
  G.trn={}; G.trnI={}; G.trnPol='bal'; G.trnIS={}; /* 훈련 지시는 그 구단 선수에게 내린 것 */
  { const T=G.trnT, B=T&&!G.unemp&&G.user!==old?T[G.user]:null; if(B&&B.y===G.year){ G.trnPol=B.pol; G.trnI=Object.fromEntries(Object.entries(B.I).filter(([id])=>G.players[id]&&G.players[id].team===G.user&&(B.IS?B.IS[id]!=null:G.players[id].acq?.y!==G.year))); G.trnIS=Object.fromEntries(Object.keys(G.trnI).filter(id=>B.IS&&B.IS[id]!=null).map(id=>[id,B.IS[id]])); } /* devplan QC 12-17: the signing key comes back with the order, so trnICommand ends an order from before a re-signing; a stash from before this fix has no keys and keeps only players not signed this year */ if(B)delete T[G.user]; }
  for(const c of Object.values(G.gmc||{}))c.neg=0; if(G.fa&&G.fa.mk)for(const mk of Object.values(G.fa.mk))if(mk&&mk.ll){ delete mk.ll; mk.done=true; } /* 전 구단 라스트 룩은 새 구단에서 쓸 수 없다(검수 11-08) */ /* 월 협상 횟수는 구단끼리의 것: 새 구단 이름으로는 다시 센다(검수 11-08) */ for(const id of (G.fmarket||[])){ const q=G.players[id]; if(q&&q.team==null)delete q.fneg; } /* 전 구단의 외국인 협상 횟수·대기 기한·경쟁 보류도 끝(검수 11-08) */
  G.supPlan=null; if(G.fanOps){ (G.fanYrT=G.fanYrT||{})[old]=G.fanOps; } /* 팬 운영 상태 전체(응원단·채널·쿨다운·미청구 요금)를 그 구단에 남긴다(검수 11-09j) */ G.fanOps=null; /* 응원단·채널·이벤트는 그 구단 것 */ G.campInj=null; G.form=null;leadAdjLeave(old);G.pact=null;G.mpick=null;
  if(!rehire){ const t=team(old); if(t){ delete t.plan; try{ const k=planOf(t); if(k){ aiPlanSet(t,k==='next'&&t.owner==='pr'?'star':k,'',true); if(t.plan)t.plan.free=1; } }catch(e){} } } /* 떠난 구단은 단장이 바뀐다: 사람 단장 이전의 오래된 계획(시작 시즌 y)으로 '몇 년째 리빌딩'을 세지 않고, 다음 계획 때 새로 짠다(검수 11-14) */
  for(const p of Object.values(G.players)){ if(p.team!==old)continue; delete p.listed; delete p.urgent; delete p.treq; } } /* 출전 약속과 포지션 전환 훈련은 선수·구단에 남는다 */
/* 떠난 구단이 걸려 있는 FA 보상 절차는 그 구단(이제 AI)이 마무리한다 */
/* old를 직접 받는다: 경질 때는 G.user가 아직 old라 'G.user가 아닌 쪽'으로 가리면 옛 구단 절차가 멈춘 채 남았다(검수 11-14) */
function compHandOff(old){ for(const c of [...(G.comp||[])]){ if(c.stage==='done')continue; if(c.to!==old&&c.from!==old)continue; compAiStep(c,old); } }
/* 떠나는 구단의 일회성 지출·수입(FA 보상금·계약금·방출 정산금·단장 결정 지출, 보상금 수령)은 그 구단 현금에서 바로 정산한다.
   스태프 연봉·프로그램 비용은 AI 구단처럼 운영비 안에서 처리한다 */
/* 그 구단 팬·언론 여론: 맡은 구단(야인이면 전 구단)은 G.pr, 이직으로 떠난 구단은 그 시즌 남긴 여론(돌아오면 이어받는 것과 같은 기준, 검수 11-09zza) */
function prOf(tid){ if(tid===G.user)return G.pr||null; const K=G.clubT&&G.clubT[tid]; return K&&K.pr||null; }
function spendHandOff(old){ const S=G.spend||{}; const t=team(old); try{ const fy=fyNow(); let sm=0; for(const e of (G.smkL||[]))if(e.fy===fy&&e.tid===old){ const end=e.end??G.day; sm+=Math.round((e.a||0)*Math.max(0,end-e.d)/365); if(e.end==null){ e.end=G.day; const p=G.players[e.pid]; if(p&&p.smk&&p.smk.d===e.d)delete p.smk; } e.paid=1; } G.smkL=(G.smkL||[]).filter(e=>!e.paid); if(t&&sm>0){ t.cash+=sm; hoBook(old,[['스타 마케팅',sm]],[]); } }catch(e){} /* 이미 진행한 스타 마케팅 몫은 옛 구단 수입으로(검수 11-08: 이직하면 사라짐) */ if(t){ const out=(S.comp||0)+(S.rel||0)+(S.faB||0)+(S.etc||0)+(S.xinc||0)+(S.dev||0)+(S.fan||0)+(S.sev||0)+(S.coach||0), /* 감독 경질 정산금(sev)·코치 해지 정산금(coach)도 옛 구단 몫(검수 11-08) */ inn=(S.compIn||0)+(S.coachCompIn||0)+(S.tradeIn||0)+(S.postIn||0)+(S.devRef||0)+(S.fanIn||0); /* 연수는 옛 구단 소속으로 계속되므로 연수비·환급도 옛 구단 몫 */ t.cash+=Math.round(inn-out);  hoBook(old,[['보상금·양도금 수령',S.compIn],['코치 보상금',S.coachCompIn],['트레이드 현금 수령',S.tradeIn],['포스팅 수입',S.postIn],['연수비 환급',S.devRef],...fanInRows(S)],[['FA 보상금·양도금',S.comp],['방출 정산금',S.rel],['FA·다년 계약금',S.faB],['단장 결정 지출',S.etc],[INC_L,S.xinc],['해외 연수',S.dev],['팬 마케팅·구단 이벤트',S.fan],['감독 경질 정산금',S.sev],['코치진 연봉',S.coach]]);
    if(!G.unemp0){ const st=[['감독 연봉',(S.mgr||0)-(S.sev||0)],['부상 방지 프로그램',S.med],['병원 제휴',S.hosp],['해외 스카우트망',scNetSeasonCost(old,G.year)==null?S.intl:0],['스태프 운영비(평균)',S.staff],['전력분석원 연봉',S.data],['프런트 부서 연봉',S.front],['훈련 시설 유지비',S.fac],['스카우트 운영',scoutSpent()]]; t.cash-=Math.round(sum(st.map(x=>Math.max(0,x[1]||0)))); hoBook(old,[],st); if(G.fac)G.fac.hoD=G.day; /* 이날까지 시설 유지비는 냈다: AI 결산 증설분은 이 뒤부터(검수 11-09zza) */ } } /* 이미 쌓인 감독·스태프·시설 비용도 옛 구단 몫(검수 11-09x: 떠났다 돌아오면 결산에서 빠짐). 야인 기간에 쌓인 몫은 AI 운영비 안이라 넣지 않는다 */
  if(Object.keys(SPEND_PAID).some(k=>(S[k]||0)>0)){ const I=G.invT=G.invT||{}, fy=fyNow(), o=I[old]&&I[old].fy===fy?I[old]:{fy}; for(const k of Object.keys(SPEND_PAID))o[k]=(o[k]||0)+(S[k]||0); I[old]=o; } /* 현금에서 바로 낸 운영 지출(opsP)도 같은 길 */ /* 보유 현금으로 낸 시설·구장 공사비는 그 구단의 그해 투자: 같은 해 돌아오면 다시 보인다(검수 152) */
  G.spend={mgr:0,coach:0,med:0,hosp:0,dev:0,intl:0,fac:0,etc:0,faB:0,scout:0}; G.spEp=(G.spEp||0)+1; /* 장부 회차: 웨이버 환급이 넘긴 장부 몫이면 현금으로(검수 11-09g) */ }
/* 이직 때 현금으로 먼저 정산한 항목도 그해 그 구단 결산 명세에 총액으로 남긴다(검수 11-09h). net은 이미 현금에 넣은 몫: 결산이 되돌린 뒤 명세대로 다시 넣는다 */
function hoBook(tid,inc,exp){ const k=fyNow()+':'+tid, H=G.hoL=G.hoL||{}, E=H[k]=H[k]||{inc:{},exp:{},net:0}; for(const [l,v] of inc)if(v>0){ E.inc[l]=(E.inc[l]||0)+Math.round(v); E.net+=Math.round(v); } for(const [l,v] of exp)if(v>0||(l==='팬 마케팅·구단 이벤트'||l==='단장 결정 지출')&&v<0){ E.exp[l]=(E.exp[l]||0)+Math.round(v); E.net-=Math.round(v); } }
function firedFlow(y,msg,kind,overseas=false){ draftClubInit(); rchkInit(); try{ if(typeof teleEv==='function')teleEv('gm_out',{kind:kind||'fired',rep:G.rep}); }catch(e){} gmInit(); const old=G.user; const ot=team(old); let loyL=[]; try{ loyL=meLoyalLeave(old,kind||'fire'); }catch(e){} /* 단장을 좋아하던 직원 동반 사임(89b_staff_loyalty) */
  let pay=''; try{ if(kind){ if(G.myC&&G.myC.tid!=null)myCEnd(kind==='leave'?'재계약 고사':kind==='resign'?'자진 사임':'계약 만료',y); } else pay=myCFired(y); }catch(e){}
  chron('fired',`${meName()||'단장'} 단장 · ${kind==='leave'?'재계약 고사':kind==='expire'?'계약 만료':kind==='resign'?'자진 사임':'단장 경질'}: ${msg}`,null,old); G.unemp={y,msg,since:G.day,from:old,k:kind||'fired'}; try{ if(!overseas)jobUnmute(); }catch(e){} mentorLeave(old); (G.mktT=G.mktT||{})[old]={fy:sponSeason(),v:G.marketing}; /* 시즌 중 물러나도 그해 마케팅 설정은 그 구단 결산에(검수 11-09h). 결산 뒤면 다음 시즌 설정으로 남긴다(검수 11-09x) */ { const O=G.orgT=G.orgT||{}; O[old]=Object.assign(O[old]||{},{coachX:G.coachX||[]}); G.coachX=[]; } try{ const L=stInit(); L[old]={sc:G.scouts||[],an:anaList()}; stSync(old); G.scouts=[]; G.analysts=[]; }catch(e){} { const W=G.fwatchT=G.fwatchT||{}; W[old]=G.fwatch||[]; G.fwatch=[]; const X=G.fwNoT=G.fwNoT||{}; X[old]=G.fwNo||[]; G.fwNo=[]; } /* 스카우트·분석원도 구단에 남겨 후임 AI가 운영 */ /* 보조 코치는 구단 계약: 구단에 남긴다(돌아오면 이어받음, 새해엔 나이·계약이 흐름). 이직 때 새 구단 코치를 풀어 버리던 순서 문제도 없앤다(검수 11-08) */ ot.gm=mkGM(old); ot.rel=55;chron('join',`${ot.gm.name} 단장 취임 · 전임 ${meName()||'단장'} 퇴임 후 선임`,null,old); try{ contractHandOff(old); }catch(e){} try{ if(G.franSel&&G.franSel[old]){ delete G.franSel[old]; } }catch(e){} /* 떠난 구단은 AI가 맡아 프랜차이즈 지정이 자동으로(검수 11-17 #189) */ /* 합의한 연봉은 후임이 바로 반영(이직과 같게, 검수 11-09zzb) */ try{ spendHandOff(old); }catch(e){} campInjLeave(old); try{ leaveTeamState(old); compHandOff(old); }catch(e){}
  if(loyL.length)try{ aiCoachFill(old,'단장을 따라 떠난 코치 후임',loyRoles(loyL)); }catch(e){}
  wire('단장',`${tname(old)}, ${kind==='leave'?'단장 재계약 불발':kind==='expire'?'단장과 계약 만료로 결별':kind==='resign'?`${meName()?meName()+' ':''}단장 자진 사임`:'단장 경질'}. 후임에 ${ot.gm.name} 단장`,{tid:old});
  // A signed overseas job is an immediate handoff. Do not announce unemployment
  // or displace other domestic GMs for an unemployed applicant.
  if(overseas)return;
  mail('야인','단장직에서 물러났습니다',`${msg}${pay}\n\n이제 야인입니다. 시간은 그대로 흐르고, 다른 구단이 단장을 바꿀 때 단장 명성(${gmFame()}점)을 보고 제의가 올 수 있습니다. 명성이 높을수록 제의가 자주 옵니다. 제의는 소식함과 홈에 뜹니다. 단장 프로필의 [단장 구인]에서 단장을 뽑는 구단에 먼저 지원할 수도 있습니다.${G.hsNoPro?' 지금은 고교 운영 이사 설정 \'프로 구단 단장 제의 받지 않기\'가 켜져 있어 제의가 오지 않습니다. 고교·대학 › 운영 이사에서 끌 수 있습니다.':''}\n\n그동안 리그 탭에서 판도를 지켜보세요. 단장 경력을 끝내려면 홈의 '단장 경력 마치기'를 누르면 됩니다.`,{imp:true,kind:'경력'});
  /* 명성이 높으면 곧바로 연락이 오기도 한다 */
  const cands=G.teams.filter(t=>t.id!==old&&!(G.jobs||[]).some(j=>!j.done&&j.tid===t.id)).map(t=>({t,rk:G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===t.id)+1:5})).sort((a,b)=>b.rk-a.rk);
  const n=G.rep>=70?2:G.rep>=55?1:0; for(const c of cands.slice(0,n)){ const og0=gmOf(c.t.id), og=og0.name; gmExAdd(og0,c.t.id); try{ gmLoyalAI(c.t.id,og0,'fire'); }catch(e){} c.t.gm={...mkGM(c.t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장과 결별 · 후임 물색`,null,c.t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,c.t.id); wire('단장',`${tfull(c.t)}, ${og} 단장과 결별`,{tid:c.t.id}); jobOffer(c.t.id,true); } }
/* 야인 기간: 전 소속 구단은 새 단장(AI)이 운영한다 */
function unempAuto(){ if(!G.unemp)return; G.res=null;G.live=null; if(G._unD===G.day)return; G._unD=G.day; /* 하루 한 번. 옛 결과·중계는 같은 날 재호출에도 먼저 비운다. */ const u=G.user;
  for(const e of (G.evs||[]))if(!e.done){ try{ evPick(e.id,e.def,true); }catch(x){ e.done=true; } }
  if(G.offers&&G.offers.length){ for(const o of [...G.offers])try{ answerOffer(o.id,false); }catch(x){} }
  if(!G.mgr[u])try{ const n=mgrNew(u,false); wire('감독',`${tname(u)}이(가) ${n.name} 감독을 새로 선임했습니다.`,{tid:u,x:{mid:n.id,hire:1}}); }catch(x){} /* 야인은 hireMgr을 쓸 수 없다: 전 구단(AI)이 직접 선임(검수 11-09z) */
  if(G.contract&&!G.contract.done&&G.day>=KD(12,10))try{ { let g=0; while(fReCapInfo().over>0&&g++<4){ const C=G.contract; const k=C.foreignEnd.map(id=>G.players[id]).filter(p=>p&&p.foreign==='용병'&&!C.foreignDrop.includes(p.id)).sort((a,b)=>b.newSal-a.newSal)[0]; if(!k)break; C.foreignDrop.push(k.id); } } confirmContracts(true); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} });
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  if(G.camp&&!G.camp.done&&!G.camp.focus)G.camp.focus='balance';
  if(foreignOpen()&&foreignOf(u).length<4&&dobj(G.day).w===2)try{ aiForeignFill(u); }catch(x){}
  if(rosterN(u)>ROSTER_MAX)try{ trimRoster(u,ROSTER_MAX); }catch(x){}
  G.medSet=true;
  const o=dobj(G.day); if(o.d===1&&!ovgmJob()&&gmFame(400)<500)gmFameSet(Math.min(500,gmFame(400)+10));
  /* 7월 1일: 하위권 구단이 단장을 바꾸며 연락해 오기도 한다 */
  if(o.m===7&&o.d===1&&!(G.jobs||[]).some(j=>!j.done)){ const st=standingsNow(); const t=team(st[st.length-1-ri(0,2)].tid); if(t.id!==u&&R()<clamp((G.rep-15)/80,.08,.6)){ const og0=gmOf(t.id), og=og0.name; gmExAdd(og0,t.id); try{ gmLoyalAI(t.id,og0,'fire'); }catch(e){} t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장 시즌 중 경질 · 하위권 성적`,null,t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); wire('단장',`${tfull(t)}, ${og} 단장 시즌 중 경질`,{tid:t.id}); try{ news('리그',`${tshort(t.id)}, ${og} 단장 시즌 중 경질`,`최하위권으로 처진 ${tname(t.id)}이(가) 시즌 도중 ${og} 단장을 경질했습니다. 후임을 물색 중입니다.`,0); }catch(e){} jobOffer(t.id,true); } }
  /* 구단주 11-26 (카페 불꽃남자정대만): 야인 30일 이상이고 열린 제의가 없으면 매달 15일 하위권 구단이 쇄신을 이유로 연락한다. 확률은 명성 따라 20~70%.
     새 난수는 고정 씨앗(withRng)만 써서 주 R() 흐름은 그대로. 7월 1일 경로와 같은 날이 겹치지 않는다 */
  if(o.d===15&&G.day-(G.unemp.since??G.day)>=30&&!(G.jobs||[]).some(j=>!j.done)){ const ex=G.unemp.from;
    const ord=(period()==='season'||period()==='post')?standingsNow().map(x=>x.tid):(G.last&&G.last.order?G.last.order.map(x=>x.tid):G.teams.map(t=>t.id));
    const pool=ord.filter(tid=>tid!==u&&tid!==ex&&team(tid)&&!(gmOf(tid)||{}).interim).slice(-4);
    const [hit,pick]=withRng(rngHash('unempJob',G.year,o.m,G.rep),()=>[R()<clamp((G.rep-5)/80,.2,.7),R()]);
    if(hit&&pool.length)withRng(rngHash('unempJobGo',G.year,o.m),()=>{ const t=team(pool[Math.min(pool.length-1,Math.floor(pick*pool.length))]); const og0=gmOf(t.id), og=og0.name; gmExAdd(og0,t.id); try{ gmLoyalAI(t.id,og0,'fire'); }catch(e){} t.gm={...mkGM(t.id),name:'단장대행',interim:true};chron('fired',`${og} 단장과 결별 · 구단 쇄신`,null,t.id);chron('join','단장대행 취임 · 정식 후임 물색',null,t.id); wire('단장',`${tfull(t)}, ${og} 단장과 결별 · 쇄신`,{tid:t.id}); try{ news('리그',`${tshort(t.id)}, ${og} 단장과 결별`,`하위권에 머문 ${tname(t.id)}이(가) 구단 쇄신을 이유로 ${og} 단장과 결별했습니다. 야인 단장들에게도 연락하고 있다는 이야기가 나옵니다.`,0); }catch(e){} jobOffer(t.id,true); }); } } /* the whole hit branch (mkGM, jobOffer terms) draws from the seeded stream, never the main R() */
/* 자진 사임: 남은 계약 연봉은 받지 않는다. 계약 기간 중이면 명성이 조금 깎인다(시즌 중이면 더). 야인이 되어 다른 구단 제의를 기다린다 */
function resignGM(overseas=false){ if(G.unemp)return '지금은 맡은 구단이 없습니다.'; const C=myCInit(); if(!C||C.tid==null)return '지금은 맡은 구단이 없습니다.'; const left=Math.max(0,C.y1-G.year); const mid=period()==='season'||period()==='post';
  const pen=(left>0?2:0)+(mid?3:0); gmFameAdd(-pen*10); try{ meInc('resign'); }catch(e){}
  const t=team(G.user); news('언론',`${tshort(G.user)} ${meName()?meName()+' ':''}단장 자진 사임`,`${mid?'시즌 도중 ':''}${tname(G.user)} 단장이 스스로 물러났습니다.${left>0?` 계약은 ${left}년 남아 있었습니다.`:''}`,-1);
  firedFlow(G.year,`${tname(G.user)} 단장직에서 스스로 물러났습니다.${left>0?` 남은 계약 ${left}년 치 연봉은 받지 않습니다.`:''}${pen?` 명성 하락${mid?'(시즌 도중 사임)':''}.`:''}`,'resign',overseas); void t; return ''; }
function retireGM(){ if(!G.unemp||ovgmJob())return; G.gameOver={y:G.year,msg:`${G.unemp.y}시즌 뒤 야인으로 지내다 단장 경력을 마쳤습니다.`}; }
/* 구단을 옮기면 '우리 경기' 기록(최근 경기·월별 성적·상세 경기)을 새 구단 것으로 다시 만든다. 리그 경기 기록(tl)에서 새 구단 경기만 꺼낸다(옛 구단 경기가 섞여 '승 1:2'처럼 보이던 문제) */
function userLogMetaFix(tid=G.user){ const S=G.sea; if(!S||!S.ulog)return; const pool=new Map(),seen=new Set();
  const key=(d,h,a,hs,as)=>[d,h,a,hs,as].join(':');
  const all=[...(G.games||[]),...(G.gamesOff||[])].filter(g=>g.home===tid||g.away===tid).sort((a,b)=>a.day-b.day||(a.gid!=null&&b.gid!=null?a.gid-b.gid:(a.dh||0)-(b.dh||0)));
  for(const g of all){ if(g.gid!=null&&seen.has(g.gid))continue; if(g.gid!=null)seen.add(g.gid); const k=key(g.day,g.home,g.away,g.hs,g.as),L=pool.get(k)||[];L.push(g);pool.set(k,L); }
  for(const x of S.ulog){ const L=pool.get(key(x.d,x.h,x.a,x.hs,x.as));if(!L||!L.length)continue;const i=x.gid==null?0:L.findIndex(g=>g.gid===x.gid);if(i<0)continue;const g=L.splice(i,1)[0];if(g.gid!=null)x.gid=g.gid;if(g.dh)x.dh=g.dh;if(g.rmk!=null)x.rmk=g.rmk;if(g.kind)x.k=g.kind; }
}
function userMonthRebuild(log){ const S=G.sea; if(!S)return;const cm=dobj(G.day).m,closed=G.day>=G.cal.end,by={};
  for(const x of log||S.ulog||[]){const o=dobj(x.d);if(/차전|결정전|시범|친선|연습|올스타/.test(x.k||'')||o.y!==S.y||!closed&&o.m>=cm)continue;const b=by[o.m]=by[o.m]||{w:0,l:0,t:0};b[x.res==='승'?'w':x.res==='패'?'l':'t']++;}
  S.months=Object.keys(by).map(Number).sort((a,b)=>a-b).map(m=>({m:m+'월',...by[m]}));S.mark={w:sum(S.months.map(x=>x.w)),l:sum(S.months.map(x=>x.l)),t:sum(S.months.map(x=>x.t))};
}
function userLogLine(tid,z){
  const [result,us,them,home,op,d]=z;
  return {d,h:home?tid:op,a:home?op:tid,hs:home?us:them,as:home?them:us,res:result>0?'승':result<0?'패':'무',k:''};
}
// An old suspended game could finish and count for both clubs but fail to save its box.
// Only insert missing results. Keep all existing entries and never invent a box or a game ID.
function userLogFillMissing(){
  const S=G.sea,tid=G.user,L=S.tl?.[tid],r=S.rec?.[tid],U=S.ulog;
  if(G.unemp||S.y!==G.year||!r||!Array.isArray(U)||!Array.isArray(L)||!L.length||L.length!==(r.w||0)+(r.l||0)+(r.t||0))return;
  const regular=U.filter(x=>!/차전|결정전|시범|친선|연습|올스타/.test(x.k||''));
  if(regular.length>=L.length)return;
  const add=[]; let i=0,w=0,l=0,prev=-Infinity;
  for(const z of L){
    if(!Array.isArray(z))return;
    const [result,us,them,home,op,d,,,gid,dh]=z;
    if(![us,them,op].every(v=>Number.isSafeInteger(v)&&v>=0)||op===tid||!(home===0||home===1)||
       !Number.isInteger(d)||d<prev||d>G.day||dobj(d).y!==S.y||result!==Math.sign(us-them))return;
    prev=d; if(result>0)w++;else if(result<0)l++;
    const row=userLogLine(tid,z),next=regular[i];
    if(next&&['d','h','a','hs','as','res'].every(k=>row[k]===next[k])){i++;continue;}
    if(d>=G.day)return; // Today's result may still be pending.
    const mirror=S.tl[op];
    if(!Array.isArray(mirror)||mirror.filter(t=>t&&t[5]===d&&t[4]===tid&&t[3]===1-home&&t[2]===us&&t[1]===them&&t[0]===-result).length!==1)return;
    if(L.some(t=>t&&t!==z&&t[5]===d&&t[4]===op&&t[3]===home&&t[2]===them&&t[1]===us))return;
    if(gid!=null){ if(!Number.isSafeInteger(gid)||U.some(x=>x.gid===gid)||add.some(x=>x.row.gid===gid))return; row.gid=gid; }
    if(dh)row.dh=dh;
    add.push({row,next});
  }
  if(i!==regular.length||w!==(r.w||0)||l!==(r.l||0))return;
  for(const {row,next} of add){
    const at=U.findIndex(x=>x===next||x.d>row.d);
    U.splice(at<0?U.length:at,0,row);
  }
}
function userLogMigrate(){if(!G.sea)return;userLogFillMissing();userLogMetaFix();const L=G.sea.tl?.[G.user],r=G.sea.rec?.[G.user],n=r?(r.w||0)+(r.l||0)+(r.t||0):0,old=sum((G.sea.months||[]).map(x=>(x.w||0)+(x.l||0)+(x.t||0)));
  if(G.cal&&G.day>=G.cal.end&&Array.isArray(L)&&L.length&&L.length>=Math.max(n,old)&&L.every(x=>Number.isFinite(x[5])))userMonthRebuild(L.map(x=>({d:x[5],res:x[0]>0?'승':x[0]<0?'패':'무'})));} /* 날짜가 없거나 일부만 남은 옛 로그로 이미 마감한 합계를 지우지 않는다. */
function userLogRebuild(tid){ const S=G.sea; if(!S)return; const L=((S.tl||[])[tid])||[];
  const seenBox=new Set(),boxes=[...(G.games||[]),...(G.gamesOff||[])].filter(g=>{const k=g.gid??JSON.stringify([g.day,g.home,g.away,g.hs,g.as,g.dh]);if(seenBox.has(k))return false;seenBox.add(k);return true;}).sort((a,b)=>(a.day??0)-(b.day??0)||(a.dh??0)-(b.dh??0)||(a.gid??0)-(b.gid??0)),usedBox=new Set();
  S.ulog=L.filter(z=>z[5]!=null).map(z=>{const r=userLogLine(tid,z),b=boxes.find(b=>!usedBox.has(b)&&b.day===r.d&&b.home===r.h&&b.away===r.a&&b.hs===r.hs&&b.as===r.as&&(z[8]==null||b.gid===z[8]));if(b)usedBox.add(b);const gid=z[8]??b?.gid,dh=z[9]??b?.dh;if(gid!=null){r.gid=gid;z[8]=gid;}if(dh){r.dh=dh;z[9]=dh;}return r;});
  { const P=G.ps; if(P&&P.order&&dobj((P.cur&&P.cur.days[0])||Object.values(P.resD||{})[0]||G.day).y===G.year){ const add=(k,hi,lo,v)=>{ if(!v||!v.p||(hi!==tid&&lo!==tid))return; v.d.forEach((d,i)=>{ const sc=v.p[i]; if(!sc||i>=v.p.length)return; const h=v.h[i], a=h===hi?lo:hi, hs=sc[0], as=sc[1], my=h===tid?hs-as:as-hs; S.ulog.push({d,h,a,hs,as,res:my>0?'승':my<0?'패':'무',k:`${ROUNDK[k.replace(/\d+$/,'')]||ROUNDK[k]} ${i+1}차전`}); }); };
    for(const [k,r] of Object.entries(P.res||{}))if(r)add(k,r[0],r[1],(P.days||{})[k]); for(const T of (P.tbRes||[]))add('tb',T.w,T.l,(P.days||{})['tb'+(T.pos-1)]); /* 순위 결정전도(검수 11-08) */ if(P.cur&&P.cur.pts)add(P.cur.round,P.cur.hi,P.cur.lo,{d:P.cur.days,h:P.cur.homes,p:P.cur.pts}); S.ulog.sort((x,y)=>x.d-y.d); } } /* 새 구단이 이미 치른 포스트시즌 경기도 달력·최근 경기에(검수 11-07) */
  userLogMetaFix(tid);userMonthRebuild(); /* 시즌 종료 때 이미 마감한 당월도 유지하고 실제 경기 ID·DH 차전을 복원한다(검수 11-18 #582·583). */
  { const mine=g=>g.home===tid||g.away===tid; const all=(G.games||[]).concat(G.gamesOff||[]); const seen=new Set(); const uniq=all.filter(g=>{ const k=g.gid??(g.day+':'+g.home+':'+g.away); /* 같은 날 같은 상대 두 경기(밀린 경기·더블헤더)는 경기 번호로 가른다(검수 11-09zs) */ if(seen.has(k))return false; seen.add(k); return true; }); G.games=uniq.filter(mine).sort((a,b)=>(b.day??0)-(a.day??0)).slice(0,25); G.gamesOff=uniq.filter(g=>!mine(g)&&g.day!=null&&dobj(g.day).y>=G.year-1).sort((a,b)=>a.day-b.day).slice(-300); /* 최근 경기 목록에 남은 지난 시즌 경기도 보관(검수 11-09zs) */ } /* 다른 구단 경기 상세는 버리지 않고 보관: 돌아오면 박스스코어가 되살아난다(검수 11-08) */ for(const g of G.games){ if(g.hs==null||g.as==null)continue; const my=g.home===tid?g.hs-g.as:g.as-g.hs; g.res=my>0?'승':my<0?'패':'무'; } /* 승패를 새 구단 기준으로(검수 11-07) */ G.res=null; }
/* 단장직 제의 요약: 맡기 전에 얼마나 어려운 팀인지(지금 순위·연봉 상한 대비·장기 부상·내년 연봉·구단주 성향) */
function jobBrief(tid){ const t=team(tid); const L=[]; const per=period(); const r=G.sea&&G.sea.rec&&G.sea.rec[tid];
  if((per==='season'||per==='post')&&r&&r.w+r.l>0){ const st=standingsNow(); L.push(`지금 ${tieRank(st,tid)}위(${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''})`); } else { const lr=G.last&&G.last.order?G.last.order.findIndex(o=>o.tid===tid)+1:0; L.push(lr?`지난 시즌 ${lr}위`:'지난 시즌 기록 없음'); } /* QC 12-17: a new club is not in last year's table (was '0위') */
  try{ const cap=capOf(sponSeason()), pay=capPay(tid); L.push(`선수 연봉 ${money(pay)} / 상한 ${money(cap)}(${pay>cap?'초과 '+money(pay-cap):'여유 '+money(cap-pay)})`); }catch(e){}
  const inj=playersOf(tid).filter(p=>(p.injOut||0)>=30).sort((a,b)=>b.injOut-a.injOut); L.push(inj.length?`장기 부상 ${inj.length}명(${inj.slice(0,3).map(p=>`${p.name} ${p.injOut}일`).join(', ')})`:'장기 부상 없음');
  try{ L.push(`내년 예상 연봉 총액 ${money(capPayNext(tid))}`); }catch(e){}
  L.push(`구단주 ${OWNER[t.owner]?OWNER[t.owner].label:''}${t.indie?' · 모기업 없음':''}`); return L; }
/* FA 기간에 구단을 옮기면: 전 구단 FA는 이제 '우리 FA'가 아니다. 다른 구단과 계약하면 보상은 전 구단이 받는다. 남은 명단과 효력이 끝난 제안을 알린다(사용자 제보 11-14: 보상 창 없이 '우리 제안은 밀렸습니다'만 떴다) */
function faSwitchNote(old,cancel){ const F=G.fa; if(!F||F.closed)return; F.prevU=old;
  const L=(F.pool||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom===old), C=(cancel||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null);
  if(!L.length&&!C.length)return;
  const a=L.length?`${tname(old)}에서 FA를 신청해 아직 계약하지 않은 선수 ${L.length}명:\n${L.map(p=>`· ${p.name}(${posLabel(p)}, ${p.age}세, ${p.faGrade}등급${p.ask?`, 요구 연 ${money(p.ask.annual)} ${p.ask.years}년`:''})`).join('\n')}\n\n이 선수들은 이제 우리 구단 FA가 아닙니다. 다른 구단과 계약하면 등급 보상(보상선수·보상금)은 원소속 ${tname(old)}이(가) 받습니다. 우리 구단이 영입하면 외부 FA 영입이 되어 ${tname(old)}에 보상해야 합니다.`:'';
  const b=C.length?`${tname(old)} 이름으로 낸 FA 제안 ${C.length}건은 이직으로 효력이 끝나 거둬들였습니다: ${C.map(p=>p.name).join(', ')}. 새 구단 조건으로 다시 제안하려면 FA 시장을 여세요.`:'';
  mail('운영팀',L.length?`전 소속 구단 FA ${L.length}명: 보상은 ${tshort(old)} 몫`:`FA 제안 ${C.length}건 효력 종료`,[a,b].filter(Boolean).join('\n\n'),{imp:true,kind:'FA',acts:[{l:'FA 시장',a:'goWork',v:'FA시장'}]}); }
function switchTeam(tid){ if(G.ovgm?.offer)ovcClose('국내 구단에 취임했습니다.'); if(G.ovgm?.job)ovgmLeave('국내 복귀'); try{ gmClubMigrate(); }catch(e){} draftClubInit(); rchkInit(); champEventsInit(); const old=G.user,oldActive=!G.unemp,oldName=meName()||'단장';let oldNewGM=null; G.unemp0=!!G.unemp; /* 야인에서 부임: 사임 때 옛 구단에 남긴 스태프를 덮어쓰지 않는다 */ const faW=G.fa&&!G.fa.closed?{cancel:oldActive?Object.keys(G.fa.offers||{}).map(Number).filter(id=>G.players[id]&&G.players[id].team==null):[]}:null; /* FA 기간 이직: 거둬지는 제안을 먼저 적어 둔다(검수 11-14) */ if(G.spon)G.spon.press=G.pr?G.pr.press:50; /* 떠나는 구단 언론 지수를 초기화 전에 계약서에 남긴다(검수 11-07) */ const ot=team(old), nt=team(tid),previousGM=nt.gm; if(myCOver()){gmSeasonPayCapture(old,oldActive?null:ot.gm);gmSeasonPayCapture(tid,previousGM);} sponBeforeJoin(tid); if(oldActive)campInjLeave(old); try{ contractHandOff(old); }catch(e){} try{ if(G.franSel&&G.franSel[old]){ delete G.franSel[old]; } }catch(e){} /* 떠난 구단은 AI가 맡아 프랜차이즈 지정이 자동으로(검수 11-17 #189) */ spendHandOff(old); /* 옛 구단에서 쓴 돈은 옛 구단이 내고, 새 구단 결산에 섞이지 않게 */ { const I=G.invT&&G.invT[tid]; if(I){ if(I.fy===fyNow()){ for(const k of Object.keys(SPEND_PAID))if(I[k]!=null)G.spend[k]=I[k]; } delete G.invT[tid]; } }
  champGiftHandOff(old);
  facMoveTeam(old,tid); /* 시설·공사·버스는 구단에 남는다: 떠나는 구단은 그대로 갖고, 가는 구단 것을 그대로 이어받는다 */
  /* 부상 방지 프로그램·병원 제휴·해외 스카우트망·전력분석 수준·영구결번도 구단 것이다: 옛 구단에 두고, 새 구단 것(처음이면 기본 수준)을 이어받는다 */
  { const O=G.orgT=G.orgT||{}; O[old]={med:G.med,intl:G.intl,data:G.data,acad:G.acad||null,retNos:G.retNos||[],capex:G.capex||null,truck:G.truck||null,coachX:G.unemp&&O[old]&&O[old].coachX?O[old].coachX:(G.coachX||[])}; /* 야인이면 사임 때 남겨 둔 보조 코치 */ const n=O[tid]; delete O[tid]; G.coachX=n&&n.coachX?n.coachX:[]; /* 보조 코치도 구단 것(검수 11-07) */ G.retNos=n&&n.retNos?n.retNos:[]; G._capexN=n?n.capex:null; G.truck=n&&n.truck?n.truck:null; /* 시설 투자 요청 제한·트럭 시위 이력도 구단 것 */ /* 영구결번도 그 구단 것 */
    { const W=G.fwatchT=G.fwatchT||{}; if(!(G.unemp&&W[old]))W[old]=G.fwatch||[]; G.fwatch=fwatchTeam(tid).map(w=>({...w})); delete W[tid]; if(G.fwAI)delete G.fwAI[tid]; const X=G.fwNoT=G.fwNoT||{}; if(!(G.unemp&&X[old]))X[old]=G.fwNo||[]; G.fwNo=X[tid]||[]; delete X[tid]; } /* 자동 관찰 제외 기록도 구단별(검수 11-09b) */ /* 외국인 관찰 명단·파악도는 구단 스카우트의 것(검수 11-08) */ G.med=n&&n.med?n.med:{prev:1,hosp:'none'}; G.acad=n&&n.acad?n.acad:null; /* 아카데미 제휴도 비용을 낸 구단 것(검수 11-09zza) */ G.intl=n&&n.intl?n.intl:{us:1,la:0,jp:0,tw:0,au:0}; G.data=n&&n.data?n.data:{lv:1}; }
  { const m=G.mgr[tid]; if(m&&m.act){ m.interim=true; m.sal=m.sal||150; } } /* AI 구단 감독대행은 부임하면 우리 대행과 같은 대행으로(정식 감독처럼 면담·경질되지 않게, 검수 11-07) */
  if(!G.unemp||!ot.gm||ot.gm.interim){ ot.gm=mkGM(old); ot.rel=60;oldNewGM=ot.gm; } /* 야인이던 때 전 구단은 이미 후임이 있다(검수 11-07) */ try{ stRaidSettle(); }catch(e){} /* 다른 구단이 낸 우리 스태프 영입 제안은 아직 옛 구단 단장일 때 정리: 그 구단으로 이직해도 스태프가 시장으로 새지 않게(검수 11-08) */ gmExAdd(previousGM,tid); nt.gm=null; const tr0=nt.trust; try{ rrTagLegacy(old); }catch(e){} /* 12-06x: an old save's untagged rest set stays with the old club */ if(G.agc)ot.agency=G.agc; G.agc=nt.agency; delete nt.agency; if(!G.agc)delete G.agc; G.user=tid; try{ if(!G.unemp)rrSync(); }catch(e){} /* 12-05: rest rules/log follow their club (47b_rest_rules) */ try{ gmClubMigrate(); }catch(e){} try{ rmSnap(true); }catch(e){} /* 새 구단 선수 능력치 기록 시작 */ champAdopt(tid); nt.trust=55; nt.rel=50;
  { const K=G.clubT=G.clubT||{}; K[old]={goals:G.goals,mentor:oldActive?G.mentor:K[old]?.mentor,pr:G.pr,fy:sponSeason()}; } /* 구단주 시즌 목표·멘토 지정·팬/언론 여론은 그 구단 것: 같은 시즌에 돌아오면 이어받는다(검수 11-09zs) */ G.goals=null; G.policy=null; G.devProg=[]; try{ ovsHandOff(old,tid); }catch(e){ G.ovs=[]; } G.lineup={}; G.offers=[]; G.offerContact={}; /* 제안 연락 제한도 전 구단 것(검수 11-08c). 보드는 아래 draftClubLeave가 원구단에 남기고 새 구단 것을 복원합니다. */ G.tsug=null; const KB=G.clubT[tid]; delete G.clubT[tid]; const back=KB&&KB.fy===sponSeason()?KB:null; if(back&&!back.ai&&tr0!=null)nt.trust=tr0; /* ai: AI 구단 멘토만 적힌 기록(사람 단장이 떠나며 남긴 것이 아님) */ /* 같은 시즌에 돌아오면 그 구단 구단주 신뢰도 그대로(진행 중인 신구장 협상 결과가 바뀌지 않게, 검수 11-09zza) */ G.mentor=back&&back.mentor&&back.mentor.y===G.year?back.mentor:null;
  /* 캠프: 옛 구단 훈련 방향·시작 기록은 두고, 새 구단 캠프를 합류 시점 기준으로 이어받는다(방향은 기본 '균형', 결산 비교는 합류일부터) */
  G.camp=G.camp&&!G.camp.done?(B=>{ const f=B[tid]||'balance'; delete B[tid]; const S=Object.assign({},G.camp.snT||{},{[old]:{snap:G.camp.snap,join:G.camp.join}}), r=S[tid]; delete S[tid]; return {focus:f,done:false,snap:r?r.snap:campSnap(),join:r?r.join:G.day,byT:B,snT:S}; })(Object.assign({},G.camp.byT||{},G.camp.focus?{[old]:G.camp.focus}:{})):null; /* 같은 캠프 중 돌아온 구단은 그 구단에 남긴 방향을 되살린다(검수 11-09o) */
  /* 마무리캠프도 같은 방식: 옛 구단은 정해 둔 방향으로 캠프를 마치고(byT), 새 구단은 기본 방향·합류일 기준 시작 기록으로 이어받는다 */
  if(G.fcamp&&!G.fcamp.done&&G.fcamp.y===G.year){ const F=G.fcamp; const B=Object.assign({},F.byT||{},{[old]:F.focus}), fk=FCAMP[B[tid]]?B[tid]:'skill'; delete B[tid]; const S=Object.assign({},F.snT||{},{[old]:{snap:F.snap,join:F.join}}), r=S[tid]; delete S[tid]; G.fcamp={y:F.y,focus:fk,done:false,snap:r?r.snap:campSnap(),join:r?r.join:G.day,byT:B,snT:S}; /* 캠프 중 돌아오면 비교 기준은 처음 캠프 시작 기록(검수 11-09zs) */
    mail('코칭스태프',`마무리캠프 합류 (${dmd(KD(11,25))}까지)`,`${tname(tid)} 마무리캠프는 이미 진행 중입니다. 훈련 방향은 ${fk==='skill'?'기본(기술 훈련)으로':`전에 정해 둔 ${FCAMP[fk]}(으)로`} 이어지며, 성장 결산은 오늘(${dmd(G.day)}) 기준으로 비교합니다. 방향을 바꾸려면 아래에서 고르세요.`,{kind:'캠프',acts:Object.entries(FCAMP).map(([k,l])=>({l,a:'fcampSet',v:k}))}); }
  for(const e of (G.evs||[]))if(!e.done){ if(e.k==='fineFund')try{ fineFundAway(e.data||{}); }catch(x){} /* old club's players' fund: the new GM decides (review 11-24) */ if(e.k==='ovsback'){ const q=G.players[e.data&&e.data.pid]; if(q&&q.retAsk)try{ ovsBackAI(q); }catch(x){} } if(e.k==='sd2back'){ const q=G.players[e.data&&e.data.pid], o=e.data&&e.data.o; if(q&&o&&q.team===o.to)try{ sdBackDo(q,o,sdBackAI(q,o)); }catch(x){} } /* 2차 드래프트 복귀 결정 대기 중 이직: 옛 구단(이제 AI)이 한 번 정한다(검수 11-06) */ e.done=true; } /* 미결 해외 복귀 협상은 옛 구단(이제 AI)이 계약하거나 거절하고 닫는다 */ { const MK=G.mktT=G.mktT||{}, fy=sponSeason(); if(!G.unemp)MK[old]={fy,v:G.marketing}; const n=MK[tid]; G.marketing=n&&n.fy===fy?n.v:2000; delete MK[tid]; } /* 결산 뒤 겨울에 떠났다 돌아와도 다음 시즌 마케팅 설정을 이어받는다(검수 11-09x) */ /* 마케팅 예산도 그 구단 그해 설정: 떠난 구단 결산에 남고, 같은 해 돌아오면 이어받는다(검수 11-09h) */ G.pr=KB&&KB.pr?KB.pr:{fan:55,press:50,hist:[]};
  for(const p of Object.values(G.players)){ if(p.team===old)delete p.listed; }
  G.unemp=null; G.gameOver=null; G.stops=[]; champGiftAdopt(tid); if(G.contract&&G.contract.done)G.contract.tid=tid; if(G.day>G.cal.end&&G.rolled!==G.year)try{ cOptAsk(); }catch(e){} /* 정규시즌 뒤 부임: 새 구단(돌아온 구단 포함)의 아직 안 정한 구단 옵션을 다시 묻는다(검수 11-09zzb) */
  { const r=G.sea&&G.sea.rec&&G.sea.rec[tid], per=period(); G.gmJoin=r&&(per==='season'||per==='post'||G.rolled!==G.year)?{y:G.year,tid,w:r.w||0,l:r.l||0,t:r.t||0,psDone:!!(G.ps&&G.ps.done&&G.ps.finDay!=null&&dobj(G.ps.finDay).y===G.year)}:null; } /* 결산 전이면(한국시리즈 뒤 포함) 부임 시점 승패를 빼고, 가을야구가 끝난 뒤 부임했으면 그해 우승·준우승도 남의 것(검수 11-08) */ /* 부임 시점 승패: 단장 통산에서 뺀다 */
  /* 스태프는 구단에 남는다: 우리 스카우트·분석원은 옛 구단 몫으로, 새 구단의 스태프를 이어받는다 */
  try{ const L=stInit(); if(!(G.unemp0&&L[old]))L[old]={sc:G.scouts||[],an:anaList()}; stSync(old); const nl=L[tid]||stMakeTeam(nt); delete L[tid]; G.scouts=nl.sc; G.analysts=nl.an; }catch(e){} delete G.unemp0;
  /* 옛 구단에 묶인 계약·약속·진행 중인 일은 넘어오지 않는다 */
  { const O=G.sponT=G.sponT||{}; /* shortcut: 떠날 때 언론 지수로 이미지 조항 판단(AI 구단엔 언론 지수가 없음) */ O[old]=G.spon||null; G.spon=O[tid]||null; delete O[tid]; if(G.spon){ if(!(back&&back.pr)&&G.spon.press!=null&&G.pr)G.pr.press=G.spon.press; /* 돌아온 구단은 떠날 때 언론 논조를 이어받는다(이미지 조항 회피 방지, 검수 11-09i) */ G.spon.off=(G.spon.off||[]).filter(x=>x.exp>=G.day); /* 떠난 사이 만료된 제안은 버린다(검수 11-09i) */ } } /* 스폰서 계약도 구단 것: 떠나도 금액·기간·만료일 그대로 두고, 돌아오면 이어받는다 */
  G.capex=G._capexN||null; delete G._capexN; G.ivProm=[]; G.iv=null; G.stRaid=[]; G.stPo=null; gmPlanLeave(old); G.gmPlan={}; if(G.fa&&G.fa.pitch)G.fa.pitch={}; /* 전 구단에 온 FA 우선 제안은 이직하면 끝 */
  try{ leaveTeamState(old,!oldActive); compHandOff(old); }catch(e){ console.error(e); } campInjJoin(nt); faDelegateClean(tid,true); if(G.fa&&G.fa.tgt)delete G.fa.tgt[tid]; /* 전임 구단주가 찍은 FA 웃돈(faTgt)은 사람 단장에게 넘어오지 않는다 */ if(faW)try{ faSwitchNote(old,faW.cancel); }catch(e){ console.error(e); } if(back&&!back.ai)for(const g of (G.grants||[]))if(g.vd&&g.st==='void'&&g.tid===tid){ g.st='open'; delete g.vd; } /* 지원금과 그 목적은 구단에 남는다: 같은 시즌 돌아오면 점검을 이어 간다(검수 11-09zzd) */ if((G.fanYrT||{})[tid])try{ fanOps(); }catch(e){} /* 돌아온 구단 팬 운영은 바로 이어서 청구·효과(검수 11-09j) */ /* 인터뷰 기사 대기열·동석 관람 건의 기회·공개 약속도 옛 구단 몫이다 */
  { const keep=G.bLocks&&G.bLocks[tid]; if(back&&back.goals&&back.goals.y===G.year)G.goals=back.goals; else try{ const per=period(); if(per==='pre'){ if(G.day>=G.cal.exh)goalsPreseason(`${tname(tid)} 부임에 맞춰 구단주께서 올 시즌 목표를 제시하셨습니다.`); } else if(per!=='off')setGoals(); }catch(e){} /* 개막 전 부임: 지난 개막 때 예상(G.proj)으로 정하지 않고 지금 예상으로, 개막 전 상의도 가능하게. 시범경기 전이면 시범경기 첫날 다른 단장처럼 받는다(검수 11-14) */ if(keep&&keep.fy===sponSeason())G.bLocks[tid]=keep; } /* 같은 시즌 같은 구단에 돌아오면 그때 확정한 예산 기준 그대로(검수 11-09h) */
  try{ userLogRebuild(tid); }catch(e){} try{ tbTakeSnap(); }catch(e){} G.relHist=[]; try{ relSnap(); }catch(e){} /* 최근 관계 변화는 새 구단 기준에서 다시 잰다(검수 11-09zs) */
  if(previousGM)chron('gm',`${previousGM.name}${previousGM.interim?' 임무 종료':nt.gmVac?' 단장대행 임무 종료':' 단장 퇴임'} · ${oldName} 단장에게 업무 인계`,null,tid);if(oldActive)chron('gm',`${oldName} 단장 이직 · ${tname(tid)}으로 이동`,null,old);if(oldNewGM)chron('join',`${oldNewGM.name} 단장 취임 · 전임 ${oldName} 퇴임 후 선임`,null,old);addLog(`${tname(old)}을(를) 떠나 ${tname(tid)} 단장으로 취임했습니다.`); chron('join',`${oldName} 단장 취임${oldActive?' · '+tname(old)+'에서 이직':''}`,null,tid); try{ G.tgrow=[]; ovrSnap(); growSnap(); }catch(e){}
  mail('구단주실',`${tfull(nt)} 단장 취임`,`${tname(tid)} 단장으로 취임하셨습니다. 선수단과 코치진, 감독은 그대로 이어받습니다. 재정과 목표는 이 구단 기준으로 새로 시작합니다.\n${needText(tid)}`,{kind:'경력'});
  try{ ivAppoint({from:oldActive?old:null,pred:previousGM&&!previousGM.interim?previousGM.name:'',wasU:!oldActive}); }catch(e){ console.error(e); } /* 12-16 inauguration interview (52_interviews, off the main RNG) */ }


