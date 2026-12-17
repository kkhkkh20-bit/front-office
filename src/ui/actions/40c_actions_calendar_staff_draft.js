/* 동작(이어서): 일정·중계 진행·제안 응답·시설·스태프·계약·방출·드래프트 */
Object.assign(A,{
  fullTg(){ const d=document,e=d.documentElement; try{ const r=fullOn()?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(e.requestFullscreen||e.webkitRequestFullscreen).call(e); if(r&&r.catch)r.catch(()=>toast('이 브라우저에서는 전체 화면을 켤 수 없습니다.')); }catch(x){ toast('이 브라우저에서는 전체 화면을 켤 수 없습니다.'); } },
  calOpen(){ const s=calKeepSel(); UI.calSel=s; UI.calYM=s!=null?(o=>({y:o.y,m:o.m}))(dobj(s)):null; closeSheets(); A.tab('cal'); workspaceReveal(s!=null?'.cal-detail':'.cal-grid'); }, /* 오른쪽 위 달력·F10도 왼쪽 일정 탭처럼 고른 날(또는 '이 날까지 진행' 목표일)을 지킨다. 지났거나 없으면 오늘(국사왕 11-18) */
  calMon(v){ const [y,m]=v.split(':').map(Number); UI.calYM={y,m}; UI.calSel=null; render(); },
  calWk(v){ UI.calSel=(UI.calSel??G.day)+(+v); const o=dobj(UI.calSel); UI.calYM={y:o.y,m:o.m}; render(); }, calAll(){ UI.calAll=!UI.calAll; render(); },
  calDay(v){ UI.calNoteEdit=null; UI.calSel=+v; render(); workspaceReveal('.cal-detail'); },
  calNoteEdit(v){ if(UI.advRun)return; UI.calNoteEdit=+v||null; render();workspaceReveal('.cal-notes'); },
  calNoteSave(v){ if(UI.advRun){toast('진행을 멈춘 뒤 메모를 수정하세요.');return;} const text=document.getElementById('cal-note-text')?.value||'',repeat=document.getElementById('cal-note-repeat')?.value==='yearly',id=calNotesAt(+v).some(n=>n.id===UI.calNoteEdit)?UI.calNoteEdit:0,msg=calNoteSet(id,+v,text,repeat);if(msg){toast(msg);return;}UI.calNoteEdit=null;save();toast('메모를 저장했습니다.');render();workspaceReveal('.cal-notes'); },
  calNoteDelete(v){ if(UI.advRun)return;const msg=calNoteDelete(+v);if(msg){toast(msg);return;}UI.calNoteEdit=null;save();toast('메모를 삭제했습니다.');render();workspaceReveal('.cal-notes'); },
  calJump(v){ const o=dobj(+v); closeSheets(); UI.tab='cal'; UI.calYM={y:o.y,m:o.m}; UI.calSel=+v; render(); workspaceReveal('.cal-detail'); },
  /* 이 날까지 진행: FM의 '~까지 진행'처럼 하루씩 넘기다가 중요한 소식·결정이 생기면 멈춘다 */
  advTo(v){if(UI.advRun){A.advStop();return;}const fa=v==='fa',T=fa?G.day+400:+v;if(!(T>G.day))return;if(!fa)UI.calTgt=T;const essential=G.cfg?.advEssential===true; /* cafe 12-09 쓱붕이: default off again, the essential-only stop skipped stops the user set (injuries, offers...) */if(G.res&&!G.live)G.res=null;const d0=G.day,rk0=userRank();const plan={mode:fa?'fa':'date',target:T,essential,byDay:!fa&&!essential};return advRunStart(advPlanSteps(plan),(paused)=>{if(G.matchAwait&&!paused){A.awaitGo();return;}if(paused)G.matchAwait=null;const stp=!G.live&&G.stops.length>0;if(stp){closeSheets();stopsOpen();}if(!G.live&&!stp&&wkGames(d0+1,G.day).length){G.res=null;closeSheets();UI.wkres={from:d0+1,to:G.day,rk0};}save();render();if(!paused&&G.day<T&&!(fa&&G.fa?.y0===G.year&&G.day>=G.fa.openDay-1)){const b=blocker();toast(!essential&&!fa&&G.day-d0>=200?`한 번에 200일까지 진행합니다. ${dmd(G.day)}에 멈췄습니다.`:b?`${dmd(G.day)}에 멈췄습니다. ${b}`:`${dmd(G.day)}에 멈췄습니다. 확인할 소식이 있습니다.`);}},plan);},
  /* 경기 직전 멈춤: 직관·직접 관전 예약이 없고 '결과만 보기'를 고른 경기면 포스트시즌이어도 결과만(검수 11-08) */
  awaitGo(){ const d=G.matchAwait.day, P=gmPlanAt(d); closeSheets(); UI.tab='home'; if(G.simPlanned?.day===d&&G.watchPlanned?.day!==d&&!(P&&P.k==='attend'&&!P.done)){ A.matchSim(); return; } A.watchNext(); },
  /* 결과를 먼저 보지 않고 다음 경기를 그래픽 중계로 본다 */
  watchPlan(v){ const d=+v, P=gmPlanAt(d), nx=nextGames(1)[0]; if(!P||P.k!=='attend'||P.done||!nx||nx.d!==d||!gmPlanLive(d,P)){ toast('이 직관 일정은 취소됐거나 이미 지난 경기입니다.'); render(); return; } G.watchPlanned={day:d,op:P.op,...(P.gk?{gk:P.gk}:{})}; A.watchNext(); }, /* 직관 알림 버튼: 그 예약이 아직 유효하고 다음 경기가 그 날일 때만(검수 11-06) */
  watchNext(){ const next=nextGames(1)[0],keep=gmWatchLater(next,G.watchPlanned),request=gmWatchChoose(next,gmWatchSaved(next,G.watchPlanned||G.simPlanned)); if(!request){ toast('남은 우리 경기가 없습니다.'); G.matchAwait=null; G.watchPlanned=null; render(); return; } G.simPlanned=null; /* 탈락 뒤 버튼: 다른 팀 경기를 끝까지 넘기지 않는다(검수 11-08) */G.watchPlanned=request;UI.matchPreview=false; if(G.res&&!G.live)G.res=null; if(blocker()){ save();render(); return; } const d0=G.day; advance('watch'); const W=gmWatchPlayed(G.watchPlanned||request,d0), moved=W.other&&G.watchPlanned&&G.watchPlanned!==request&&G.watchPlanned.day>G.day?G.watchPlanned:null; G.res=W.res; if(G.res&&G.games[G.res.i]?.pbp?.length)UI._castHold=1; /* 아래 render가 중계를 열기 전에 우승 장면을 먼저 띄우지 않게(사용자 11-09) */ if(!G.res&&!G.live&&G.stops.length){ closeSheets(); stopsOpen(); save(); render(); return; } /* 경기 전에 핵심 결정 마감 재알림으로 멈춤(검수 11-09z) */ { const g0=G.res&&G.games[G.res.i]; if(G.cwS&&!G.cwS.done&&g0&&G.cwS.day===g0.day&&g0.pbp&&g0.pbp.length)UI.cwAuto=G.cwS.id; } /* 함께 본 경기: 중계를 먼저 보고, 닫을 때 동석 결과(사용자 피드백 11-05: 결과가 중계보다 먼저 떴다) */ setTimeout(()=>dayTick(d0),30); try{ closeSheets(); UI.tab='home'; UI.mail=null; save(); render(); window.scrollTo(0,0); }catch(e){ console.error(e); } /* 홈을 다시 그리다 난 오류가 중계 열기를 막지 않게 */ const g=G.res&&G.games[G.res.i];if(g){G.watchPlanned=moved||(keep&&keep.day>G.day&&gmPlanLive(keep.day,keep)?keep:null);G.matchAwait=null;save();} else if(G.day>=request.day&&!G.live)toast(`${dmd(request.day)} 경기가 미뤄져 열리지 않았습니다. 일정을 확인해 주세요.`); const why=g&&W.other?`${dmd(request.day)} 경기가 미뤄져, 방금 열린 ${dmd(g.day)} ${tshort(g.home===G.user?g.away:g.home)}전을 1회부터 중계합니다.`:'', open=()=>{ try{ UI._castHold=1; A.cast(G.res.i); }catch(e){ castOpenFail(G.res.i,why,e); return; } if(why)toast(why); }; /* 고른 경기 대신 치른 경기면 이유를 알린다. 중계 화면을 여는 데서 오류가 나도 치른 경기를 화면 없이 넘기지 않는다(카페 11-19) */ if(G.cwS&&!G.cwS.done&&g&&G.cwS.day===g.day){ if(g.pbp&&g.pbp.length){ UI.cwAfter=G.cwS.id; open(); return; } A.cwOpen(); return; } if(g&&g.pbp&&g.pbp.length)open(); }, /* hold: 방금 계산한 우리 경기라 중계를 마칠 때까지 결과를 감춘다(spoilG) */
  smon(v){ UI.smon=+v; render(); },
  liveNext(){ if(!G.live)return; G.live.upto+=2; save(); render(); },
  liveEnd(){ if(!G.live)return; G.live.upto=999; save(); render(); },
  liveDone(){ G.live=null; save(); render(); },
  openGame(v){ const sg=spoilG(); if(sg&&G.games[+v]===sg){ if(UI.cast&&G.games[UI.cast.g]===sg){ A.castView('data'); return; } toast('중계를 마친 뒤에 박스스코어를 볼 수 있습니다.'); return; } /* 중계 중에는 어느 화면에서도 최종 박스스코어를 열지 않는다(검수 11-06) */ UI.sheet=null; UI.posSheet=null; UI.game=+v; UI.gtab='box'; renderSheet(); },
  offerYes(v){ const r=answerOffer(v,true); if(!(G.offers||[]).some(x=>x.id===v))offerMailDone(v); /* 불발돼 받은 목록에 남은 제안은 메일도 그대로(검수 11-09v) */ if(!r.ok)UI._cfmWhy=r.msg; note('트레이드',r.msg); G.stops=G.stops.filter(s=>s.oid!==v); /* 이 제안 알림만 정리 */ save(); render(); },
  offerNo(v){ offerMailDone(v); answerOffer(v,false); G.stops=G.stops.filter(s=>s.oid!==v); save(); render(); },
  buildFacItem(v){ UI.facMsg=buildFacItem(v)||null; if(UI._cfmPass)UI._cfmWhy=UI.facMsg; save(); render(); },
  invSel(v,el){
    const y=el?.closest('.fvx-tiles')?.scrollTop||0;
    UI.invSel=v; UI.facMsg=null; UI.stadMsg=null; render();
    const panel=document.querySelector('.fvx-db');
    if(panel)panel.scrollTop=0;
    if(el){
      const current=document.querySelector('.fvx-t[aria-pressed=true]');
      if(current){
        current.closest('.fvx-tiles').scrollTop=y;
        current.focus({preventScroll:true});
        current.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }
  },
  invPreview(v,el){venuePreview(v,el);},
  campZoom(v){
    UI.cpSel=null;
    UI.cpJump=document.activeElement?.matches(':focus-visible')?'key':'map';
    campZoomTo(null);
  },
  buyBus(v){ UI.facMsg=buyBus(v)||null; save(); render(); },
  anaHire(v){ const [aid,rz]=String(v).split(':'); const res=stOffer('an',aid,+rz||0); toast(res.msg); save(); render(); }, /* 명단 반영·기록은 stOffer. 정원이 차 있으면 수락 순간 누구 대신 데려올지 고르는 창이 뜬다(stAccSheet) */
  stAccOut(v){ toast(stAccDecide(v)); save(); render(); }, stAccNo(){ toast(stAccDecide(null)); save(); render(); }, stAccSel(v){ UI.stAccSel=v; render(); },
  stPo(v){ const [k,t,id,r]=String(v).split(':'); toast(stPoach(k,+t,id,+r||.25)); save(); render(); },
  stKeep(v){ const [id,f]=String(v).split(':'); toast(stKeep(id,f==='1')); save(); render(); },
  stBidDrop(v){ toast(stBidDrop(v)); save(); render(); },
  stLet(v){ const r=stRaidFind(v); toast(r?stLeave(r):'이미 끝난 일입니다.'); save(); render(); },
  cmKeep(v){ const f=String(v).split(':')[1]; toast(cmKeep(String(v),f==='1')); save(); render(); }, cmLet(v){ toast(cmLet(String(v))); save(); render(); }, /* 제안 전체 식별값을 검증한다(#502) */
  anaFire(v){ fireAna(v); save(); render(); },
  camp(v){ if(G.camp){G.camp.focus=v; G.camp.seen=true; save(); render();} },
  confirmContracts(){ const r=confirmContracts(); UI.ctMsg=r||''; save(); render(); },
  holdPay(v){ UI.ctMsg=holdPay(+v); toast(UI.ctMsg); save(); render(); },
  holdMid(v){ UI.ctMsg=holdMid(+v); toast(UI.ctMsg); save(); render(); },
  salListOrder(v){
    if(!G.contract||G.contract.done||!['all','war','raise','foreign','risk'].includes(v))return;
    UI.salListOrder=v;
    render();
    const list=document.querySelector('.tf-sal [data-renew-list]');
    if(list)list.scrollTop=0;
  },
  salOff(v){ const [id,a]=v.split(':'); UI.ctMsg=salOffer(+id,+a); save(); render(); },
  salOffAll(){ UI.ctMsg=salOfferAll(); save(); render(); },
  salArbAccept(v){ const C=G.contract; const n=C&&C.neg&&C.neg[+v]; const p=G.players[+v]; if(p&&p.team!==G.user){ toast(`${p.name}은(는) 이제 우리 선수가 아닙니다.`); render(); return; } if(n&&p&&n.st==='arb'){ n.st='ok'; p.newSal=n.arb.player; p.mor=clamp((p.mor??60)+2,0,100); UI.ctMsg=`${p.name}: 선수안 ${money(n.arb.player)}을 받아들여 연봉조정 신청이 취하됐습니다.`; } save(); render(); },
  fneg(v){ UI.ctMsg=fReNeg(+v); save(); render(); },
  ffree(v){ const id=+v; const C=G.contract; if(!C)return; const a=C.fFree=C.fFree||[]; const i=a.indexOf(id); i>=0?a.splice(i,1):a.push(id); save(); render(); },
  fdrop(v){const id=+v; const C=G.contract; const a=C.foreignDrop; const i=a.indexOf(id); const p=G.players[id]; if(!p)return;
    if(i>=0){ if(p.fleft){ toast('선수가 재계약을 거절하고 떠나기로 했습니다.'); return; } const fs=foreignOf(G.user).filter(x=>x.id!==id&&!a.includes(x.id)); const full=p.foreign==='아시아'?fs.filter(x=>x.foreign==='아시아').length>=asiaMax(C.y+1):fs.filter(x=>x.foreign==='용병').length>=fMaxYB(G.user,C.y+1);
      if(full){ toast('그 사이 새 외국인과 계약해 자리가 없습니다. 재계약으로 되돌릴 수 없습니다.'); return; } a.splice(i,1); if(fReMixBad()){ a.splice(i,0,id); toast(`되돌리면 ${fReCapInfo().mix}. 재계약으로 되돌릴 수 없습니다.`); return; } } else a.push(id); save(); render();},
  relAsk(v){UI.confirmRel=+v;renderSheet();},
  relQuick(v){ UI.ptab='mgmt'; UI.confirmRel=+v; renderSheet(); setTimeout(()=>{ const b=document.querySelector('#sheet [data-a="release"]'); if(b)b.scrollIntoView({block:'center'}); },0); }, /* top-row 방출: same confirmation as the 계약 tab button */
  ysQuick(v){ const id=+v, p=G.players[id]; if(!p)return; if(p.ys&&ysSwapOffer(p)){ UI.ysSwapFor=id; UI.ptab='mgmt'; renderSheet(); setTimeout(()=>{ const b=document.querySelector('#sheet .ysw'); if(b)b.scrollIntoView({block:'center'}); },0); return; } /* full roster: the swap list (cafe 12-17) */ const was=!!p.ys; const r=was?fromYS(id):toYS(id); toast(r||(was?'정식 선수로 등록했습니다.':'육성선수로 돌렸습니다.')); if(!r)save(); render(); },
  retSugAsk(v){UI.confirmRetSug=+v;renderSheet();},
  retSugCancel(){UI.confirmRetSug=null;renderSheet();},
  retSug(v){const r=retSuggest(+v);UI.confirmRetSug=null;if(r.now)UI.sheet=null;toast(r.msg);save();render();}, /* 카페 11-21: 36세 이상 은퇴 권유 */
  stfAsk(v){UI.stfOf=+v;UI.stfPick=null;UI.confirmRetSug=null;renderSheet();},
  stfPick(v){UI.stfPick=String(v);renderSheet();},
  stfCancel(){UI.stfOf=null;UI.stfPick=null;renderSheet();},
  stfGo(v){const [k,role]=String(UI.stfPick||'').split(':');const r=stfOffer(+v,k,role||null);UI.stfOf=null;UI.stfPick=null;if(r.now)UI.sheet=null;toast(r.msg);save();render();}, /* cafe 12-05: 은퇴 후 스태프 제안 */
  relCancel(){UI.confirmRel=null;renderSheet();},
  release(v){releasePlayer(+v);UI.sheet=null;UI.confirmRel=null;save();render();},
  advDraft(){ dliveStart('am'); },
  draftMore(){ UI.open=UI.open||{}; UI.open.draftMore=!UI.open.draftMore; render(); if(UI.open.draftMore)document.querySelector('.dhead-pop')?.scrollIntoView({block:'nearest'}); },
  passPick(){const e=passPick(); if(e){ toast(e); return; } save();render();}, /* 대졸 의무 지명이면 막는다(카페 11-21) */ /* 확인 창은 41_guard_boot GUARD.passPick(카페 11-19) */
  dfocusOff(){ UI.dfocusOff=draftFocusKey(); render(); }, dfocusOn(){ UI.dfocusOff=null; render(); }, /* 드래프트 집중 모드 나가기·다시 켜기 */
  draftRest(v){ if(v==='off'){ draftRestSet(null); save(); render(); return; } const [m,n]=String(v).split(':'); draftRestSet(m,+n||3); save(); if(G.draft&&!G.draft.done)dliveStart('am'); else render(); },
  dmove(v){ const [id,d]=v.split(':').map(Number); dbAutoApply(draftRanked()); const L=G.shortlist||[], on=new Set(draftPool().map(p=>p.id)); const i=L.indexOf(id); let j=i+d; while(j>=0&&j<L.length&&!on.has(L[j]))j+=d; /* 보드에 보이는 이웃과 바꾼다(사이의 현역 관심 선수는 제자리) */ if(i<0||j<0||j>=L.length)return; [L[i],L[j]]=[L[j],L[i]]; const S=dbSortOf(); if(S.auto){ S.auto=false; toast('직접 순서를 바꿔 자동 정렬 유지를 껐습니다.'); } save(); render(); },
  dbSort(){ const S=dbSortOf(), nx=dbRankOrder(draftRanked()); if(nx.join()===(G.shortlist||[]).join()){ toast('이미 스카우트 추천순입니다.'); return; } draftBoardRemember(S,G.shortlist||[]); G.shortlist=nx; toast('스카우트 추천순으로 정렬했습니다. 되돌리기로 이전 순서로 돌아갈 수 있습니다.'); save(); render(); },
  dbUndo(){ const S=dbSortOf(); if(!S.undo)return; const cur=G.shortlist||[], has=new Set(cur), U=S.undo.filter(id=>has.has(id)), u=new Set(U); G.shortlist=[...U,...cur.filter(id=>!u.has(id))]; S.undo=null; delete S.undoTid; delete S.undoY; if(S.auto)S.auto=false; toast('정렬 전 순서로 되돌렸습니다.'); save(); render(); },
  dbAuto(){ const S=dbSortOf(); if(S.auto)dbAutoApply(draftRanked()); S.auto=!S.auto; if(S.auto){ const nx=dbRankOrder(draftRanked()); if(nx.join()!==(G.shortlist||[]).join()){ draftBoardRemember(S,G.shortlist||[]); G.shortlist=nx; } } toast(S.auto?'자동 정렬 유지를 켰습니다. 스카우트 추천순을 계속 따릅니다.':'자동 정렬 유지를 껐습니다. 지금 순서를 그대로 둡니다.'); save(); render(); },
  dchk(v){ const [id,k]=v.split(':'); const m=dmemoOf(+id); const r=rchkAsk(+id,k); const q=rchkOf(+id,k), i=m.chk.indexOf(k); if(q&&i<0)m.chk.push(k); if(!q&&i>=0)m.chk.splice(i,1); toast(r); save(); render(); }, /* 재확인 칩: 실제 요청(64_scout_obs rchkAsk) */
  dplan(v){ const [g,r]=String(v).split(':'); const P=dplanOf(); if(+r)P[g]=+r; else delete P[g]; save(); render(); },
  star(v){G.shortlist=G.shortlist||[]; const id=+v,p=G.players[id]; if(p&&p.prospect&&p.team==null)amUserFollow(id,!obsFollowSet(G.user).has(id)); else {const i=G.shortlist.indexOf(id); i>=0?G.shortlist.splice(i,1):G.shortlist.push(id); if(i>=0&&amFollowing(G.user,id))amUserFollow(id,false);} save(); render(); renderSheet();}, /* 후보 관심은 아마추어 명단과 같은 80명을 쓴다 */
  combinePick(v){ UI.combineFocus=+v; (UI.pg=UI.pg||{})['cb-draft']=0; A.dpick('combine'); },
  combineBook(v){
    if(G.unemp)return;
    const err=combineBook(G.user,G.players[v]);
    if(err){ toast(err); return; }
    toast(`개인 테스트를 ${dmd(G.day+1)}에 예약했습니다.`);
    save(); render();
  },
  dset(v){const [k,x]=v.split(':'); UI.df=UI.df||{pos:'all',typ:'all',reg:'all',sort:'rk',seg:'board',more:20}; UI.df[k]=k==='more'?+x:x; if(k!=='more')UI.df.more=30; render();},
  dreset(){UI.df=Object.assign(UI.df||{seg:'board',sort:'rk'},{pos:'all',typ:'all',reg:'all',unseen:false,more:20});render();},
  autoPick(){const id=userAutoPick(); if(id)return A.pick(id); save();render();},
  pick(v){ const id=+v; const pk0=G.draft&&G.draft.picks[G.draft.cur]; { const e=userPick(id); if(e){ toast(e); return; } } if(pk0)dlFeedAdd('am',pk0,id); UI.sheet=null; const p=G.players[id]; if(p&&p.team===G.user&&p.draft&&p.draft.rd<=3){ /* rd 0 incl. the territorial first pick: draftFan ranks it by its place among rd-0 picks and never calls it a reach */ const f=draftFan(p); UI.stamp={title:f.bank==='drSteal'?'스틸 지명':'지명',msg:`${dpkTxt(p.draft)} · ${p.name} (${posLabel(p)}, ${p.school||''}) · 언론 순위 ${p.press||'-'}위`,extra:dlMyChip(id),fans:f.lines}; } /* extra: 지명 즉시 종합 능력·잠재력 별(카페 11-19) */ save(); render(); if(G.draft&&!G.draft.done&&G.draft.picks[G.draft.cur]&&G.draft.picks[G.draft.cur].tid!==G.user)setTimeout(()=>dliveStart('am'),UI.stamp?1600:350); },
});
if(typeof DROOM_A!=='undefined')Object.assign(A,DROOM_A); /* guard: some checks load the actions without 34_draft_room; draft room, mock draft, showcase (34_draft_room) */
