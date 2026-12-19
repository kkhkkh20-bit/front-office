/* ---------- 동작 ---------- */
function roleLines(p){ const r=squadRole(p), k=keepWhy(p), o=oppSat(p); const L=[]; if(r)L.push(`<b>팀 내 역할</b> ${esc(r)}`); if(o)L.push(`<b>기회 만족</b> ${esc(o.lv)} · ${esc(o.why)}${o.gap?` <span class="muted">${esc(o.gap)}</span>`:''}`); if(k)L.push(`<b>보유 이유</b> ${esc(k)}`); return L.length?`<p class="small">${L.join('<br>')}</p>`:''; }
function bondCard(p){
  initPers(p); const m=p.mor;
  return `<section class="card"><div class="row between"><span class="eyebrow">성격·관계</span><span class="row wrapr">${(()=>{ const I=p.team===G.user?sqInfo(p):null; return I?`<span class="pill ${I.gc} sq-grade" title="출전 기회 불만 단계">${esc(I.gl)}</span>`:''; })()}<span class="pill ${moodClass(m)}">기분 ${moodLabel(m)}</span></span></div>
  <p class="small">${esc(moraleWhy(p))}</p>${p.team===G.user&&sqInfo(p)?`<p class="small muted sq-line">${esc(sqLine(p))}</p>`:''}${moraleBox(p)}${p.team===G.user?roleLines(p):''}
  <div class="player-personality"><div class="eyebrow">코치진이 본 성격</div>${[['pro','프로의식'],['amb','야망'],['temp','예민도']].map(([k,l])=>`<p class="small"><b>${l}</b> · ${esc(mentalRead(p,k).t)}</p>`).join('')}<p class="small muted keep">${esc(mentalRead(p,'pro').src)} · 관찰에 따른 추정입니다.</p></div>
  <p class="small muted">성향: ${esc(mentalSum(p))}${p.promise?` · 출전 약속 ${dmd(p.promise.until)}까지`:''}${p.listed?' · 트레이드 명단':''}${G.med.hosp==='a'?` · 정밀 검진: 부상 체질 ${p.inj>.24?'취약':p.inj>.15?'보통':'튼튼'}`:''}</p>
  ${p.team===G.user?`<button class="btn small mt-go" data-a="meetOpen" data-v="pl:${p.id}">${avImg(p)}<span><b>개인 면담</b><i>${talkUsed(p,'praise')?`이번 주 칭찬·분발 촉구는 했습니다 · ${dmd(limWeekReset())}부터 다시 · 고민은 언제든`:'칭찬, 분발 촉구, 출전 기회, 계약, 고민'}</i></span></button>`:''}
  ${UI.talkMsg&&UI.talkMsg.id===p.id?`<div class="note ${UI.talkMsg.d>0?'good':UI.talkMsg.d<0?'bad':''}">${esc(UI.talkMsg.msg)}</div>${UI.talkMsg.ext?extTalkBtn(p,'btn small primary'):''}`:''}
  </section>`;
}
/* 면담에서 선수가 다년계약에 응하겠다고 하면: 연장 협상 버튼, 지금 열 수 없으면 그 이유(피드백 11-17 연장) */
function extTalkBtn(p,cls){ const why=extWhy(p); return why?`<p class="small muted ext-why">연장 협상은 지금 열 수 없습니다. ${esc(why)}</p>`:`<button class="${cls}" data-a="extNgt" data-v="${p.id}">연장 협상 시작</button>`; }
function devForm(p){const current=(G.ovs||[]).find(x=>x.pid===p.id);return `<section class="card"><div class="row between"><h2 class="sec">해외연수 · 목표와 결과</h2><button class="btn small" data-a="ovsCenter" data-v="${p.id}">해외 연수 화면에서 선수 고르기 ›</button></div>${current?`<p>${OVS[current.prog].l} · ${current.go?'참가 중':'출발 전 예약'}${ovsSideOk(p)?` · ${ovsSideWord(ovsSideOf(p,current.side))}`:''}</p>${!current.go?`<button class="btn" data-a="ovsSet" data-v="${p.id}:">예약 취소</button>`:''}`:''}${overseasProgramDetails(p)}${UI.devMsg?`<p class="note" role="status">${esc(UI.devMsg)}</p>`:''}${(p.ovsH||[]).length?'<h3>귀국 후 실제 변화</h3>'+overseasHistory(p):''}</section>`;}

/* 중요한 소식으로 멈추면 홈이 아니라 소식함에서 그 소식을 연다(일반 진행·달력 진행·관전 공용) */
function stopsOpen(){ const sm=G.stops.find(s=>s&&s.id&&G.mail.some(m=>m.id===s.id)); UI.mail=null; UI.mf='default'; UI.tab='inbox'; if(sm){ UI.ibSel=sm.id; UI._ibToCur=true; sm.read=true; if(!ibWide())UI.ibOpen=sm.id; } }
function closeSheets(){ if(UI.ovBox&&UI.person==null&&UI.sheet==null)UI.ovBox=null; /* 12-19: a player card opened over an overseas box score closes back to the box (16p) */ UI.ovCardTrail=null; UI.cw=null; UI.ladP=null; UI.ladPos=null;UI.relK=null;UI.matchPreview=false; const kw=UI.wkres&&(UI.game!=null||UI.sheet!=null); /* 결과 창 위에 연 박스스코어·선수 정보만 닫을 때는 결과 창을 남긴다 */ UI.ngt=null; UI.negWin=null; meetKeep(); UI.meet=null; UI.mgrCandidate=null; UI.fmKeys=false; if(UI.cfm){ UI.cfm=null; try{ cfmRender(); }catch(e){} } UI.cer=null;UI.cmpSh=null;UI.pcmpSh=null;UI.ivSh=null;UI.teamSh=null;UI.myRos=false;UI.person=null;UI.personMsg=null;const pk=UI.castRet&&UI.castRet.parked?UI.castRet:null; if(UI.cast||(UI.castRet&&!pk)){CT.tok++;CT.run=false;}UI.cast=null;UI.castRet=pk; /* 다른 화면으로 잠시 나간 중계(parked)는 남긴다 */UI.noEdit=false;UI.noDraft=null;UI.noErr='';UI.cosm=null;UI.edr=null; /* 등번호 정리·이름 일괄 수정 창도 닫는다: 남으면 이동·Esc·정리 모드 뒤에도 창이 화면을 덮었다(카페 11-25) */UI.drawer=false;UI.menu=false;UI.sheet=null;UI.posSheet=null;UI.game=null;UI.mail=null;UI.confirmRel=null;UI.talkMsg=null;UI.devMsg=null;if(!kw)UI.wkres=null;renderSheet();spoilFlush();}
/* 대화 창(면담·인물·동석 관람·인터뷰) 위에 연 선수·인물 창만 닫고 그 대화로 돌아간다(카페 11-09d) */
/* 중계 도중 다른 화면(탭·메뉴·소식)으로 가면 중계를 닫지 않고 그 자리에 멈춰 둔다: 결과는 계속 가리고, '중계 이어 보기'로 돌아온다(플레이테스트 4 #1·#3) */
/* 중계 화면을 여는 데서 오류가 났을 때(카페 11-19): 같은 경기의 문자 중계(1회부터)로, 그것도 안 되면 결과를 홈에 남기고 알린다. 치른 경기가 화면 없이 사라지지 않는다.
   3D를 못 띄우는 경우(파일·WebGL)는 중계 화면 안에서 기본 중계로 바뀌므로 여기까지 오지 않는다 */
function castOpenFail(i,why,err){ try{ console.error(err); }catch(e){} UI._castHold=0; UI.cast=null; try{ CT.tok++; CT.run=false; }catch(e){}
  try{ A.watch(i); toast((why?why+' ':'')+'그래픽 중계를 열지 못해 문자 중계로 보여 드립니다.'); return; }catch(e){ try{ console.error(e); }catch(x){} }
  UI.game=null; UI.pbp=null; try{ render(); }catch(e){} toast(`중계 화면을 열지 못했습니다(${String(err&&err.message||err||'알 수 없는 오류').slice(0,60)}). 경기 결과는 홈의 '최근 경기 다시 보기'에서 볼 수 있습니다.`); }
function castPark(){ const c=UI.cast, g=c&&G.games[c.g]; if(!c||!c.hold||c.fin||!g||(c.k||0)>=(g.pbp||[]).length)return false; try{ sndStopAll(); }catch(e){} c.wasPlay=!!c.play&&!c.pre; c.play=false; CT.tok++; CT.run=false; c.parked=1; UI.castRet=c; UI.cast=null; try{ save(); }catch(e){} return true; }
function closeTop(){ if(meetOver()){ UI.sheet=null; UI.person=null; renderSheet(); return true; } if(UI.sheet!=null&&(UI.person||UI.cw||UI.ivSh)){ UI.sheet=null; renderSheet(); return true; } return false; }
const A={
  teamInspect(v){ const tid=Number(v); if(!G.teams.some(t=>t.id===tid))return; if(tid===G.user&&!G.unemp){ UI.clubInspect=null; return A.go('club:info'); } if(UI.clubInspect!==tid)UI.clubInspectTab='overview'; /* owner 12-02: entering a club always starts on its home */ if(!(UI.tab==='club'&&UI.clubInspect===tid))clubPageFrom(); /* owner 12-03: ‹ 이전 returns here (16h_club_page.js) */ closeSheets(); UI.fromMail=null; UI.clubExt=null; UI.clubInspect=tid; UI.tab='club'; clubFaceAssign(tid); render(); window.scrollTo(0,0); },
  teamInspectTab(v){ if(!CLUB_PROFILE_TABS.some(x=>x[0]===v)||UI.clubInspect==null)return; UI.clubInspectTab=v; UI.clubInspectTabs=UI.clubInspectTabs||{}; UI.clubInspectTabs[UI.clubInspect]=v; if(v==='roster'||v==='dc'||v==='lineup'||v==='moves')clubFaceAssign(UI.clubInspect); if(v==='staff')clubStaffFaceAssign(UI.clubInspect); closeSheets(); render(); },
  teamInspectExit(){ A.clubBack(); }, /* owner 12-03: back to where the club was opened from */
  clubRecordSort(v){ const [tid,kind,sort]=String(v).split(':'); const allowed=kind==='bat'?['war','h','hr','rbi','sb']:kind==='pit'?['war','w','sv','so','outs']:[]; if(!allowed.includes(sort))return; UI.clubRecordViews=UI.clubRecordViews||{}; const view=UI.clubRecordViews[tid]=UI.clubRecordViews[tid]||{}; view[kind]={sort,page:0}; const y=document.querySelector('.club-profile-body')?.scrollTop||0; render(); const el=document.querySelector('.club-profile-body'); if(el)el.scrollTop=y; },
  clubRecordPage(v){ const [tid,kind,page]=String(v).split(':'); if(!['bat','pit'].includes(kind))return; UI.clubRecordViews=UI.clubRecordViews||{}; const view=UI.clubRecordViews[tid]=UI.clubRecordViews[tid]||{}; view[kind]=Object.assign({sort:'war'},view[kind],{page:Math.max(0,+page||0)}); const y=document.querySelector('.club-profile-body')?.scrollTop||0; render(); const el=document.querySelector('.club-profile-body'); if(el)el.scrollTop=y; },
  clubChronFilter(v){ const [tid,key,val]=String(v).split(':'); if(!['year','kind'].includes(key))return; UI.clubArchive=UI.clubArchive||{}; UI.clubArchive[tid]=Object.assign({},clubArchiveState(+tid),{[key]:val,page:0}); render(); },
  clubChronPage(v){ const [tid,page]=String(v).split(':'); UI.clubArchive=UI.clubArchive||{}; UI.clubArchive[tid]=Object.assign({},clubArchiveState(+tid),{page:Math.max(0,+page||0)}); render(); },
  staffTalk(v){const [kind,id,topic]=v.split(':');UI.staffMsgs=UI.staffMsgs||{};UI.staffMsgs[id]=staffTalk(kind,id,topic);save();if(UI.person)renderSheet();else render();},
homePage(v){UI.homePage=Math.max(0,(UI.homePage||0)+(+v));UI.homeFocus=null;render();},homeOpenCard(v){UI.homeFocus={view:UI.homePanel||'overview',index:+v};render();},homeCloseCard(){UI.homeFocus=null;render();},
homeTasks(){UI.homePanel='work';UI.homePage=0;UI.homeFocus={view:'work',index:0};render();},

 matchOpen(){UI.matchPreview=true;renderSheet();},
 matchLater(){UI.matchPreview=false;renderSheet();},
 sideFoldG(v){const i=+v,o=sideFold();if(!o.on||!FM_SIDE_L[i])return;o.c=o.c.includes(i)?o.c.filter(x=>x!==i):o.c.concat(i);sideFoldSet(o);render();}, /* 12-11 menu groups (01b fmSide): only the clicked group changes */
 sideFoldMode(v){const o=sideFold();o.on=v==='1';if(!o.on)o.c=[];sideFoldSet(o);render();},
 matchPlan(){UI.matchPreview=false;renderSheet();A.gpPrepOpen();}, /* 12-11 pre-game briefing link */
 matchWatch(){UI.matchPreview=false;A.watchNext();},
 matchSim(){const next=nextGames(1)[0],keep=gmWatchLater(next,G.watchPlanned),request=gmWatchChoose(next,gmWatchSaved(next,G.simPlanned||G.watchPlanned));if(!request){toast('남은 우리 경기가 없습니다.');G.matchAwait=null;render();return;}G.simPlanned=request;UI.matchPreview=false;G.watchPlanned=keep;G.matchAwait=null;if(G.res&&!G.live)G.res=null;if(blocker()){save();render();return;}const day=G.day;advance('next',{skipMatchStop:true});const W=gmWatchPlayed(G.simPlanned||request,day);G.res=W.res;if(G.res&&!(W.other&&G.simPlanned!==request&&G.simPlanned?.day>G.day))G.simPlanned=null; /* 순연으로 옮겨진 예약은 남긴다 */closeSheets();UI.tab='home';save();render();setTimeout(()=>dayTick(day),30);}
,
  prepSide(v,el,e,auto){const [sd,d]=v.split(':');if(!auto)UI.prepManual=true;UI.prepAt=Date.now();UI.prepSide=sd;UI.prepSideG=+d;document.querySelectorAll('.cs-pcard').forEach(e=>{e.hidden=e.dataset.side!==sd;});document.querySelectorAll('.cs-prep-side button').forEach(b=>{const on=b.dataset.v.startsWith(sd+':');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});},
  prepPage(){const el=document.querySelector('.cs-prep');if(!el)return;el.dataset.page=el.dataset.page==='0'?'1':'0';const b=el.querySelector('[data-a="prepPage"]');if(b)b.textContent=el.dataset.page==='0'?'6~9번 보기':'1~5번 보기';},
  homePanel(v){UI.homePanel=v;UI.homePage=0;UI.homeFocus=null;render();},
  homeNews(v){UI.homeNews=+v;render();},homeSbd(v){if(v!=='')UI.homeSbd=+v;render();},homeLg(v){UI.homeLg=v;render();},
  detailBack(){if(UI.fmKeys){UI.fmKeys=false;render();return;}if(UI.cosm&&UI.sheet==null&&typeof A.cosmClose==='function'){A.cosmClose();return;}if(UI.edr&&UI.sheet==null&&typeof A.edrClose==='function'){A.edrClose();return;} /* 에디터 창(72b_editor.js) */ /* 이름·얼굴 일괄 수정 창(72_cosmetic.js): 뒤로·Esc로 닫는다 */if(UI.noEdit&&UI.sheet==null){A.noEditClose();return;} /* 등번호 정리 창도 같다(카페 11-25) */if(closeTop())return;if(typeof ovCardBack==='function'&&ovCardBack())return;if(UI.meet){A.meetClose();return;}if(UI.ngt){UI.ngt=null;renderSheet();render();return;}if(UI.negWin){UI.negWin=null;renderSheet();render();return;}if(UI.castRet&&!UI.castRet.parked&&(UI.sheet!=null||UI.tab==='player'||UI.pid!=null)){const c=UI.castRet;UI.sheet=null;UI.castRet=null;UI.cast=c;c.play=!!c.wasPlay&&c.k<G.games[c.g].pbp.length;renderSheet();return;}closeSheets();},
  mgrCandidate(v){UI.mgrCandidate=v;UI.mgrMsg=null;renderSheet();},
  mgrSel(v){UI.mgrSel=v;UI.mgrMsg=null;render();},
  analysisY(v){ UI.analysisY=+v; renderSheet(); },
  analysisSpray(v){
    if(v!=='hits'&&v!=='all')return;
    UI.analysisSpray=v;
    try{ localStorage.setItem('fo_analysis_spray',v); }catch(e){}
    renderSheet();
  },
  svView(v){ savantReport.switchView(v==='report'); },
  svMode(v){ savantReport.pick('mode',v); },
  svVoice(v){ savantReport.pick('voice',v); },
  svDiscuss(v){ managerRoom.fromReport(v); },
  svPlayer(v){ savantReport.pick('other',v); },
  svChange(){ savantReport.pick('edit'); },
  svTip(v,el){ tipShow(el); },
  smkGo(v){ UI.smkK=v; UI.smkSrc='free'; A.go('staff:smkt'); }, smkK(v){ UI.smkK=v; render(); }, smkSrc(v){ UI.smkSrc=v; render(); }, /* 스태프 시장 */
  dlSpd(v){ UI.dspeed=v; render(); },
  dlStop(){ dliveStop(); },
  dlSkip(){ const L=UI.dl; if(L){ L.on=false; clearTimeout(L.t); } if(G.fd&&!G.fd.done)fdAdvance(true); else if(G.draft&&!G.draft.done)advanceDraft(true); save(); render(); },
  shuffleS(){ UI.shuffleS=!UI.shuffleS; if(UI.shuffleS)UI.weakS=false; render(); },
  weakS(v){ if(v==='1')UI.shuffleS=false; UI.weakS=v==='1'; render(); },
  sdiff(v){ UI.diff=v==='hard'||v==='soft'?v:'norm'; render(); },
  spop(v){ UI.popTr=v==='dec'||v==='flat'||v==='boom'?v:'grow'; render(); }, /* 12-11 population trend (new game) */
  seasy(v){ UI.easy=v==='1'; render(); }, sguide(v){ UI.guideNo=v==='0'; render(); }, /* 새 게임 진행 방식(첫 시즌 안내, 55_guide_bar.js) */
  softOff(){ if(G&&G.cfg&&G.cfg.soft){ G.cfg.soft=false; G.cfg.softOffY=G.year; save(); toast('난이도를 보통으로 올렸습니다. 이 게임에서는 다시 쉬움으로 낮출 수 없습니다.'); render(); } },
  /* owner 11-26: difficulty can only go up during a game (easy -> normal -> hard); lowering hard was removed. Two taps arm then apply (irreversible). */
  hardOn(){ if(!G||HARD())return; if(!UI.hardArm){ UI.hardArm=1; render(); return; } UI.hardArm=0; G.cfg=G.cfg||{}; if(G.cfg.soft){ G.cfg.soft=false; G.cfg.softOffY=G.year; } G.cfg.hard=true; G.cfg.hardOnY=G.year; save(); toast('난이도를 어려움으로 올렸습니다. 이 게임에서는 다시 낮출 수 없습니다.'); render(); },
  startView(v){ startClassic=v==='1'; try{localStorage.setItem('fo-start-view',startClassic?'classic':'gallery');}catch{} render(); },
  scnLevel(v){ UI.scnLevel=+v; render(); },
  scnMode(){ UI.scnLevel=0; UI.smode='take'; UI.scn=null; UI.scnSel=null; UI.weakS=false; UI.shuffleS=false; UI.shufflePreview=null; UI.fdTid=null; UI.sstep='scn'; render(); window.scrollTo(0,0); }, /* scenarios 12-12 */
  scnPick(v){ UI.scnSel=v&&SCN[v]?v:null; render(); window.scrollTo(0,0); }, /* scenario-first (12-12): pick the story, then a club that fits it */
  scnClub(v){ const id=UI.scnSel, tid=+v, P=UI.world&&UI.world.scnPick; if(!id||!SCN[id]||!P||!scnFit(id,tid,P))return; UI.smode="take"; UI.scn=id; UI.weakS=false; UI.shuffleS=false; UI.pickT=tid; UI.gp=UI.gp||gpDefault(); UI.gpMsg=""; UI.sstep="prof"; render(); window.scrollTo(0,0); },
  smode(v){ UI.ovgmPick=null;UI.ovgmLeague='';UI.hsPick=null;UI.freePick=null;UI.scn=null; if(UI.smode!==v)UI.fdTid=null; UI.smode=v; UI.sstep='team'; UI.fdNeed=false; render(); window.scrollTo(0,0); },
  tsGo(v){
    if(v!=='prof'){UI.ovgmPick=null;UI.hsPick=null;UI.freePick=null;}
    if(v==='mode'&&(UI.sstep||'main')==='main'&&G&&SAVE_CONFL&&!confDrop('title-new'))return false;
    slotPromptClear();
    if(v!=='prof'&&v!=='scn')UI.scn=null; if(UI.patchStart&&(v==='main'||v==='mode')){UI.world=UI.patchStart.original;UI.worldJ=UI.patchStart.originalJ;UI.patchStart=null;} if(UI.rsStart&&(v==='main'||v==='mode'||v==='roster'))rsRestore(); if(v==='main'||v==='mode')rsClear(); UI.sstep=v; if(v==='main'||v==='slots'){ UI.newSlot=null; UI.newSlotStamp=null; } if(v==='main')UI.slotMsg=''; render(); window.scrollTo(0,0); },
  toTitle(){ if(G&&!saveOK()){ toast(`지금 게임(${dstr(G.day)})을 저장하지 못해 처음 화면으로 가지 않았습니다. 그대로 닫으면 마지막 저장 이후 진행이 사라집니다. ${SAVE_ERR||''}`.trim(),{error:true}); return; } if(saveHold(()=>A.toTitle(),'처음 화면으로 가지'))return; /* 보조 저장소에 쓰는 중이면 확정을 기다린다(외부 검수 11-17) */ /* 검수 11-07 */ closeSheets(); slotPromptClear();
    if(SAVE_CONFL)document.querySelector?.('#toast.toast-error')?.classList.remove('on');
    UI.slotMsg=''; UI.title=true; UI.sstep='main'; render(); window.scrollTo(0,0); },
  async tsCont(v){
    const m=meta(), n=SLOT_IDS.includes(+v)?+v:titleResumeSlot(m);
    if(n==null){UI.slotMsg='이어 할 저장이 없습니다.';render();return false;}
    if(m.slots[n]?.pending||m.slots[n]?.deleting){
      UI.slotMsg='다른 탭에서 이 슬롯을 저장하거나 삭제하는 중입니다. 잠시 뒤 다시 시도하세요.';render();return false;
    }
    if(m.slots[n]?.lock)return A.slotLoadNew(n);
    if(slotIsLive(n,m)){slotPromptClear();UI.newSlot=null;UI.newSlotStamp=null;UI.title=false;render();return true;}
    return A.slotLoad(n);
  },
  fdPick(v){ const pk0=G.fd&&G.fd.picks[G.fd.cur]; const id=+v; const n0=G.fd?G.fd.cur+1:0; const g0=fdGrade(G.players[id]); const r=fdPick(id); UI.sheet=null; renderSheet(); if(!r&&pk0){ dlFeedAdd('fd',pk0,id); UI.rev=revMake(id,pk0,n0); if(UI.rev&&g0)UI.rev.g0=g0.g; } UI.fdMsg=r; save(); render(); },
  fdBegin(){ if(!G.fdWait)return; G.fdWait=false; G.mail.forEach(m=>{ if(m.from==='구단주실'&&(m.acts||[]).some(a=>a.a==='fdBegin')){ m.read=true; } }); fdStart(); UI.mail=null; UI.tab='home'; save(); render(); window.scrollTo(0,0); },
  fdOpen(){ if(G.fd){ G.fd.open=true; G.stops=(G.stops||[]).filter(m=>!String(m.subj||'').startsWith('창단 드래프트: 모든')); G.mail.forEach(m=>{ if(String(m.subj||'').startsWith('창단 드래프트: 모든'))m.read=true; }); closeSheets(); save(); render(); window.scrollTo(0,0); const pk=G.fd.picks[G.fd.cur]; if(pk&&pk.tid!==G.user)setTimeout(()=>dliveStart('fd'),300); /* 시작하면 다른 구단 지명이 바로 흐른다 */ } },
  fdHide(){ UI.fdHide=!(UI.fdHide==null?true:UI.fdHide); UI.fdMore=60; render(); },
  dlSpdC(){ const o=['live','norm','fast']; const i=o.indexOf(UI.dspeed||'live'); A.dlSpd(o[(i+1)%3]); },
  fdTab(v){ UI.fdTab=v; render(); window.scrollTo(0,0); },
  fdSlot(v){ UI.fdTab='list'; if(v==='P'){ UI.fdG='P'; UI.fdF='all'; } else { UI.fdG='B'; UI.fdF=v==='DH'?'all':v; } UI.fdSub=1; UI.fdMore=60; UI.fdS=''; UI.fdAb=[]; render(); const el=document.querySelector('.fdt-w'); if(el)el.closest('.card').scrollIntoView({behavior:'smooth',block:'start'}); },
  revClose(){ UI.fdJust=UI.rev?UI.rev.pid:null; UI.rev=null; render(); if(G.fd&&!G.fd.done&&G.fd.picks[G.fd.cur]&&G.fd.picks[G.fd.cur].tid!==G.user)setTimeout(()=>dliveStart('fd'),250); },
  fdAdv(){ dliveStart('fd'); },
  fdListMore(){ UI.fdMore=(UI.fdMore||60)+60; render(); },
  fdPlus(){ const F=G.fd; if(!F||F.done)return; F.man=Math.min(FD_ROUNDS,(F.man||FD_MAN)+FD_MORE); save(); render(); dliveStart('fd'); },
  fdAuto(){ fdAdvance(false,true); save(); render(); window.scrollTo(0,0); },
  fdV(v){ UI.fdV=v; render(); }, fdY3(v){ UI.fdY3=v==='1'; render(); }, /* 성적 탭: 지난 시즌 ↔ 최근 3년(1군 합산) */ /* 탭은 보이는 열만 바꾼다. 정렬·필터·선수 순서는 그대로 */
  meetOpen(v){ const [h,ask]=String(v).split('|'); const [k,id]=h.split(':'); meetOpen(k,id!=null?+id:null,{ask}); },
  meetDo(v){ if(UI.meet){UI.meet.optsY=document.querySelector('.mt-opts')?.scrollTop||0;UI.meet.topic=v;}meetDo(v);render(); },
  ngtOpen(v){ const [k,id]=String(v).split(':'); UI._ngtY=0; ngtOpen(k,+id); },
  ngtSet(v){ const s=document.querySelector('#sheet .sheet.ngt'); UI._ngtY=sheetScrollY(); ngtSet(v); renderSheet(); },
  ngtBeat(){ const N=UI.ngt; if(!N||N.k!=='fa')return; UI._ngtY=sheetScrollY(); const T=faBeatTerms(N.id); if(!T){ N.msg='넘길 다른 구단 제안이 없습니다.'; renderSheet(); return; } N.T=ngtClean({...T,optC:N.T.optC,pm:{...(N.T.pm||{})}}); N.ed='beat'; N.kept=false; N.msg=`다른 구단 최고 조건보다 앞서는 조건으로 채웠습니다(${termsTxt(N.T,true)}).`; renderSheet(); },
  ngtDemand(){ const N=UI.ngt; if(!N)return; const s=document.querySelector('#sheet .sheet.ngt'); UI._ngtY=sheetScrollY(); const D=ngtDemand(N); N.T=ngtClean({...D,years:N.T.years===D.years||N.k==='fa'||N.k==='ext'&&D.years>N.T.years?D.years:N.T.years,optC:N.T.optC}); if(N.k==='ext')N.T.role=null; N.ed='dem'; N.kept=false; renderSheet(); },
  ngtSubmit(){ if(!contractMoneyValid())return; const s=document.querySelector('#sheet .sheet.ngt'); UI._ngtY=0; ngtSubmit(); save(); render(); renderSheet(); },
  ngtCounter(){ UI._ngtY=0; ngtCounter(); save(); render(); renderSheet(); },
  ngtLock(v){ UI._ngtY=sheetScrollY(); ngtLock(v); renderSheet(); },
  ngtCtrNo(){ ngtCtrNo(); save(); renderSheet(); },
  ngtCtrEdit(){ ngtCtrEdit(); renderSheet(); },
  ngtChat(){ const N=UI.ngt; if(!N)return; N.chatOpen=!N.chatOpen; renderSheet(); },
  ngtTab(v){ const N=UI.ngt; if(!N)return; N.tab=v==='prom'?'prom':'terms'; renderSheet(); }, /* 협상 조건 · 약속 탭(계약 2단계) */
  ngtWithdraw(){ const N=UI.ngt; if(!N)return; N.msg=faFinalWithdraw(N.id); save(); render(); renderSheet(); },
  ngtKeepAsk(){ UI.ngt=null; renderSheet(); meetOpen('own'); }, /* 12-18: re-sign screen -> owner meeting (내부 FA 잔류 자금 요청) */
  ngtClose(v,el,e){ if(el&&el.classList.contains('scrim')&&e&&e.target.closest('[data-stop]'))return; UI.ngt=null; renderSheet(); render(); },
  meetClose(){ const M=UI.meet,y=M?.returnY||0;meetKeep();UI.meet=null;if(M){UI.sheet=M.bs;UI.person=M.bp;if(M.reportReturn)Object.assign(UI,M.reportReturn);}render();if(M?.returnDetail&&document.documentElement.classList.contains('detail-page-open'))sheetScrollTo(y);else scrollTo(0,y); },
  annClose(){ (UI.annQ||[]).shift(); annRender(); },
  annPlayer(v){ (UI.annQ||[]).shift(); annRender(); A.player(+v); },
  pactSel(v){ const id=+v; let L=UI.pactSel||[]; L=L.includes(id)?L.filter(x=>x!==id):L.concat(id).slice(-2); UI.pactSel=L; render(); },
  pactGo(){ UI.pactMsg=pactPropose(UI.pactSel||[]); UI.pactSel=[]; save(); render(); },
  pactKeep(){ try{ toast('유망주 기회 합의를 그대로 이어갑니다.'); }catch(e){} render(); },
  pactEnd(){ if(G.pact)G.pact.on=false; UI.pactMsg='합의를 끝냈습니다. 감독은 본래 판단대로 기용합니다.'; save(); render(); },
  rqSlot(v){ const k=v==='SP'||v==='RP'?v:v==='DH'?'1B':v; UI.rec=Object.assign({type:'now',age:'',sal:''},UI.rec||{},{k}); A.rqGo(); A.go('trade:req'); },
  rqGo(v,el,e){
    const game=G,day=G.day,request=UI.rec;
    const run=()=>{
      const c=Object.assign({k:'SS',type:'now',age:'',sal:''},request||{});
      const R=requestTradeReport({k:c.k,type:c.type,age:+c.age||0,sal:+c.sal||0});
      UI._rec=Object.assign(R,{k:c.k,type:c.type});
      render();
    };
    // Direct requests from roster needs complete before routing to the desk.
    if(!el)return run();
    if(el.disabled)return;
    const label=el.textContent,keyboard=e?.detail===0;
    el.disabled=true;
    el.setAttribute('aria-busy','true');
    el.textContent='분석 중…';
    // Give the browser a paint before the synchronous search. A changed
    // filter or a closed page invalidates the old button and its pending job.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{
        if(!el.isConnected||G!==game||G.day!==day||UI.rec!==request)return;
        run();
        if(keyboard)document.querySelector('.trade-rec-form [data-a=rqGo]')?.focus({preventScroll:true});
      }finally{
        if(el.isConnected){
          el.textContent=label;el.disabled=false;el.removeAttribute('aria-busy');
        }
      }
    }));
  },
  plEx(v){ const id=+v; if(!G.plEx||G.plEx.y!==G.year)G.plEx={y:G.year,ids:[]}; if(!G.plEx.ids.includes(id))G.plEx.ids.push(id); save(); render(); },
  plExClear(){ if(G.plEx)G.plEx.ids=[]; save(); render(); },
  planPick(v){ const [k,p]=String(v).split(':'); if(k!=='')UI.planK=+k; if(p){ UI.planPos=p; UI.it=UI.it||{}; UI.it.spnc='pos'; } render(); }, /* UI audit 12-12 item 13: picking a position opens its candidate card */
  evDelegOff(){ G.deleg={}; save(); render(); try{ toast('이제 일상 결정은 단장이 직접 정합니다.'); }catch(err){} },
  fdAutoN(v){ const F=G.fd; if(!F||F.done)return; const c0=fdAutoRun(+v||5); if(c0==null)return;
    for(const x of F.picks.slice(c0,F.cur))if(x.pid)dlFeedAdd('fd',x,x.pid); /* 상황판 최근 지명도 맡긴 지명까지(검수 11-09zd) */
    UI.rev=null; save(); render(); const M=F.done?null:fdMoney(); try{ toast(F.done?'창단 드래프트가 끝났습니다.':fdManDone()?`${F.man}라운드 직접 지명을 마쳤습니다. 나머지를 맡기거나 더 뽑을지 고르세요.`:`자동 지명을 마쳤습니다. 다시 우리 차례입니다.${M&&M.room<0?` 연봉 한도를 ${money(-M.room)} 넘었습니다.`:''}`); }catch(e){} },
  fdF(v){ UI.fdF=v; UI.fdSub=0; UI.fdMore=60; render(); }, fdPos(v){ const [g,k]=String(v).split(':'); UI.fdSub=0; if(UI.fdG!==g){ UI.fdG=g; UI.fdS=''; UI.fdD=0; UI.fdAb=[]; } UI.fdF=k; UI.fdMore=60; render(); }, fdAb(v){ const a=new Set(UI.fdAb||[]); a.has(v)?a.delete(v):a.add(v); UI.fdAb=[...a]; UI.fdMore=60; render(); }, fdS(v){ if(UI.fdS===v&&v!=='rec')UI.fdD=UI.fdD?0:1; else { UI.fdS=v; UI.fdD=0; } UI.fdMore=60; render(); },
  fdG(v){ UI.fdG=v; UI.fdF='all'; UI.fdSub=0; UI.fdS=''; UI.fdAb=[]; UI.fdMore=60; render(); }, fdY(){ UI.fdY=!UI.fdY; render(); }, fdLog(){ UI.fdLog=!UI.fdLog; render(); }, fdLogT(v,el){ UI.fdLogT=el&&el.value!=null?el.value:v; render(); }, fdFilt(){ UI.fdFiltOpen=!UI.fdFiltOpen; render(); }, fdNeed(){ UI.fdNeed=!UI.fdNeed; render(); }, fdQ(){ UI.fdQ=!UI.fdQ; UI.fdMore=60; render(); }, fdPol(v){ G.fdPol=v; save(); render(); }, fdPolB(v){ A.fdPol(v); }, fdAgeR(v){ const [x,y]=String(v).split('-').map(Number); UI.fdA0=x; UI.fdA1=y; UI.fdMore=60; render(); }, fdLogTB(v){ UI.fdLogT=v; render(); }, drdB(v){ const [id,r]=String(v).split(':').map(Number); dmemoOf(id).rd=r; save(); render(); }, fdO(){ UI.fdO=!UI.fdO; render(); }, fdMore(){ UI.fdMore=(UI.fdMore||60)+60; render(); },
  nsTalk(){ UI.stadMsg=newStadTalk(); save(); render(); },
  stadXpTalk(v){ UI.stadMsg=stadXpTalk(G.user,v); save(); render(); },
  stadXpStart(){ UI.stadMsg=stadXpStart(G.user); save(); render(); },
  nsPick(v){ UI.stadMsg=newStadPick(v); save(); render(); },
  nsDrop(){ UI.stadMsg=newStadDrop(); save(); render(); },
  retireGM(){ retireGM(); save(); render(); },
  dhy(v){ UI.dhy=+v; render(); }, dhMode(v){ UI.dhMode=v==='club'?'club':'me'; render(); }, /* 12-18 draft card: 내 지명 / 지금 구단 */
  dealOpen(v){ UI.dealOpen=+v; render(); },
  stadPrice(v){ stadOf(G.user).price=+v; save(); render(); },
  buildBudgetMove(v){ buildBudgetRequest(v); },
  stadBuild(v){ UI.stadMsg=stadStart(v); if(UI._cfmPass)UI._cfmWhy=UI.stadMsg; save(); render(); },
};
