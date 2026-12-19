/* 동작(이어서): 중계 화면·리그 기록·공개 선수단·트레이드 */
Object.assign(A,{
  /* 휴대폰 중계: 덜 쓰는 버튼(박스스코어·화면 전환)을 접었다 편다. */
  castMore(v){const el=document.querySelector('.match-dashboard');if(!el)return;const on=v==='0'?false:v==='1'?true:!el.hasAttribute('data-more');el.toggleAttribute('data-more',on);el.querySelector('.md-more-btn')?.setAttribute('aria-expanded',on);
    /* 더보기 바깥(경기장 등)을 누르면 닫는다(사용자 'ddddddd' 11-17: 더보기·기록이 안 꺼짐) */ if(on)setTimeout(()=>{ const off=e=>{ const d=document.querySelector('.match-dashboard'); if(!d||!d.hasAttribute('data-more')){ document.removeEventListener('pointerdown',off,true); return; } if(e.target.closest&&e.target.closest('.cs-top'))return; document.removeEventListener('pointerdown',off,true); A.castMore('0'); }; document.addEventListener('pointerdown',off,true); },0);},
  /* 기록·선수단 화면은 뒤로 가기(휴대폰 뒤로 제스처·Esc·'중계 화면' 버튼)로 경기 화면에 돌아온다 */
  castView(v,fromPop){if(UI.cast&&['field','data','teams'].includes(v)){const prev=UI.cast.view||'field';UI.cast.view=v;const el=document.querySelector('.match-dashboard');if(el){el.dataset.view=v;castHudPlace(el);}el?.removeAttribute('data-more');el?.querySelector('.md-more-btn')?.setAttribute('aria-expanded','false');document.querySelectorAll('[data-a="castView"]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
    try{ if(v!=='field'&&prev==='field'&&!(history.state&&history.state.foCastView))history.pushState({...(history.state||{}),foCastView:1},''); else if(v==='field'&&!fromPop&&history.state&&history.state.foCastView){ UI._castPop=1; history.back(); } /* our own pop: the back-button handler must not treat it as the user's back (41_guard_boot) */ }catch(e){} }},
  castPitchDetail(){const detail=document.getElementById('md-pitch-detail');if(detail){detail.dataset.user='1';detail.open=!detail.open;detail.querySelector('summary').focus();}},
  castTeam(v){if(UI.cast&&['a','h'].includes(v)){UI.cast.team=v;const g=G.games[UI.cast.g];castDashboardRoster(g,castDashboardSnapshot(g,UI.cast.k));}},
  castSeek(v){if(UI.cast)castJump(+v,false);},
  castInning(){
    const c=UI.cast,L=c&&G.games[c.g]?.pbp; if(!L?.[c.k])return;
    const next=replayNextInning(L,c.k);
    castJump(next<0?L.length:next,false);
  },
  castEvent(v){const c=UI.cast;if(c&&(+v<c.k||+v===c.k&&c.completed===c.k)){castJump(+v,true);if((c.view||'field')!=='field')A.castView('field');}}, /* replay from the box score opens the field view too (Codex play review 12-02) */
  cast(v){ const gi=+v; const g=G.games[gi]; if(!g||!g.pbp||!g.pbp.length)return; if(UI.castRet&&UI.castRet.parked&&UI.castRet.g===gi)return A.castResume(); UI.sheet=null;UI.posSheet=null;UI.game=null;UI.menu=false;UI.castRet=null; UI.cast={g:gi,k:0,play:true,pre:1,spd:UI.castSpd||castDef().spd, /* 배속은 마지막에 고른 값을 이어 쓴다(사용자 요청 11-07: 다시 넣음; 12-15b: 새로고침 뒤에도) */mode:castDef().mode,hold:UI._castHold?1:0}; UI._castHold=0; render(); }, /* 상단 위치·하위 탭도 '경기 중계'로 바꾼다 */
  castExit(){ const c=UI.cast||UI.castRet, g=c&&G.games[c.g]; if(c&&c.hold&&!c.fin&&g&&(c.k||0)<(g.pbp||[]).length){ UI.cfm={k:'castClose',v:'',doc:{head:'중계',subj:'중계를 끝내고 결과를 볼까요?',lines:['나가면 이 경기의 최종 결과가 홈·순위·일정·소식에 바로 반영됩니다.','다른 화면만 잠깐 보려면 아래 메뉴를 누르세요. 중계는 그 자리에서 멈췄다가 \'중계 이어 보기\'로 다시 볼 수 있습니다.'],ok:'결과 보고 나가기',no:'계속 보기',noMail:true}}; cfmRender(); return; } A.castClose(); }, /* 끝나지 않은 중계는 나가기 전에 묻는다(플레이테스트 4 #3) */
  castResume(){ const c=UI.castRet; if(!c||!c.parked||!G.games[c.g])return; delete c.parked; UI.sheet=null;UI.posSheet=null;UI.game=null;UI.menu=false;UI.mail=null; UI.castRet=null; UI.cast=c; c.play=!!c.wasPlay&&c.k<G.games[c.g].pbp.length; renderSheet(); render(); window.scrollTo(0,0); },
  castClose(noCw){ const ul=!!((UI.cast&&UI.cast.ul)||(UI.castRet&&UI.castRet.ul)), asg=!!((UI.cast&&UI.cast.asg)||(UI.castRet&&UI.castRet.asg)); if(ul){ try{ ulcClear(); }catch(e){} } sndStopAll(); CT.tok++; CT.run=false; UI.cast=null; try{ if(history.state&&history.state.foCastView){ UI._castPop=1; history.back(); } }catch(e){} /* 기록 화면에서 나가면 넣어 둔 뒤로 가기 한 칸도 지운다 */ UI.castRet=null; if(asg){ try{ asgCastBack(); }catch(e){} } /* 올스타전 중계: 빌린 기록·진영을 돌려준다(77b_all_star_hub) */ if(G&&G.castHold){ delete G.castHold; save(); } /* 닫은 중계가 새로고침 뒤 다시 열리지 않게 저장(검수 11-07) */ render(); if(ul)ulcBack(); /* 래더 3D 지휘: 빌려 둔 경기·선수를 돌려준다 */ spoilFlush(); const cw=UI.cwAfter; UI.cwAfter=null; if(!noCw&&cw&&G.cwS&&G.cwS.id===cw)A.cwOpen(); }, /* 함께 본 경기: 중계를 닫으면 동석 결과 */
  castStart(){ const c=UI.cast; if(!c||!c.pre)return; cPrepClose(c); c.play=true; const pb=document.getElementById('cs-play'); if(pb){pb.textContent='일시정지';pb.dataset.playing=String(pb.textContent==='일시정지');} castResumePitch(); castLoop(); }, /* 경기 전 화면의 '경기 시작'(3D 준비 뒤 활성) */
  castDugout(){const open=!castPref('dugout');try{localStorage.setItem('fo-cast-dugout2',open?'1':'0');}catch(e){}const d=document.querySelector('.match-dashboard');if(d)d.dataset.dugout=open?'open':'closed';const b=document.querySelector('.md-dugout-toggle');if(b){b.setAttribute('aria-expanded',String(open));b.textContent=open?'선수단 ▾':'선수단 ▴';}},
  castTrace(){
    const on=!castPref('trace');
    try{localStorage.setItem('fo-cast-trace',on?'1':'0');}catch(e){}
    if(c3DActive())Match3D.ballTrace?.(on);
    const btn=document.getElementById('cs-trace');
    if(btn){btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'공 궤적 켬':'공 궤적 끔';}
  },
  castZoom(v){ const L=CAST_ZOOM, z=castZoomPref(); let i=L.reduce((b,x,k)=>Math.abs(x-z)<Math.abs(L[b]-z)?k:b,0); i=Math.max(0,Math.min(L.length-1,i+(+v>0?1:-1))); castZoomSet(L[i]); },
  castLens(v){
    if(!['broadcast','hitter','plate','wide','park'].includes(v))return;
    try{localStorage.setItem('fo_pitch_view',v);}catch(e){}
    if(c3DActive())Match3D.pitchView?.(v);
    if(typeof cPitchRefresh==='function')cPitchRefresh(); /* the zone panel follows the lens side (cafe 12-17) */
    for(const btn of document.querySelectorAll('.cs-lens button'))btn.setAttribute('aria-pressed',String(btn.dataset.v===v));
  },
  castMgr(){const open=!castPref('mgr');try{localStorage.setItem('fo-cast-mgr',open?'1':'0');}catch(e){}const d=document.querySelector('.match-dashboard');if(d)d.dataset.mgr=open?'open':'closed';const b=document.querySelector('.cs-mgr-h');if(b){b.setAttribute('aria-expanded',String(open));b.textContent='감독 운영 '+(open?'▾':'▴');}},
  castEndTab(v){const r=document.querySelector('.cs-result');if(!r)return;r.dataset.tab=v==='num'?'num':v==='board'?'board':'box';r.querySelectorAll('.cs-rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===r.dataset.tab));},
  castFaces(){const open=!castPref('faces');try{localStorage.setItem('fo-cast-faces',open?'1':'0');}catch(e){}const d=document.querySelector('.match-dashboard');if(d)d.dataset.faces=open?'open':'closed';const b=document.querySelector('.cs-faces-view');if(b){b.textContent=open?'선수 카드 접기':'선수 카드 보기';b.setAttribute('aria-pressed',String(open));}},
  castLineups(){const open=!castLineupsOpen();try{localStorage.setItem('fo-cast-lineups',open?'1':'0');}catch(e){}const d=document.querySelector('.match-dashboard');if(d)d.dataset.lineups=open?'open':'closed';const b=document.querySelector('.cs-lineup-view');if(b){b.textContent=open?'라인업 접기':'라인업 보기';b.setAttribute('aria-pressed',String(open));}},
  /* 3D 다시 시도: 기본 중계(재생 중이면 그대로)를 보여 주며 뒤에서 다시 받는다. 준비되면 같은 장면에서 3D로 넘어간다(사용자 11-17) */
  async castRetry3d(){const c=UI.cast,host=document.getElementById('cs-3d');if(!c||!host||typeof Match3D==='undefined'||host.dataset.bg)return;try{const f=globalThis.__fo3d;if(f)f.tries=(f.tries||0)+1;}catch(e){}const ok=await Match3D.mount(host,{...castMountOptions(G.games[c.g]),background:true});if(UI.cast!==c||!host.isConnected||!ok)return;if(c.play){CT.tok++;CT.run=false;cBallHide();castResumePitch();cDraw(c.k,0);castLoop();}else cDraw(c.k,0);},
  castReload3d(){return reloadSavedGame();},
  castPlay(){ const c=UI.cast; if(!c)return; if(c.pre){ if(document.querySelector('.cs-prep-start')?.disabled===false)A.castStart(); else castStart2D(c); return; } /* 3D 준비 중에 재생을 누르면 기본 중계로 바로 시작 */ const L=G.games[c.g].pbp; if(c.k>=L.length)return castJump(0,true); if(c.play&&c.completed===c.k)return castJump(c.k+1,false); c.play=!c.play; CT.tok++; CT.run=false; cBallHide(); if(c.play){castResumePitch();castLoop();} else { cDraw(c.k,250); sndStopAll(); } const pb=document.getElementById('cs-play'); if(pb){pb.textContent=c.play?'일시정지':'재생';pb.dataset.playing=String(pb.textContent==='일시정지');} },
  castStep(v){ const c=UI.cast; if(!c)return; if(c.recap)return castRecapMove(c,+v); const L=G.games[c.g].pbp, pa=i=>i>=0&&i<L.length&&typeof L[i][1]==='number'; let i=c.k; if(+v>0){ i++; while(i<L.length&&!pa(i))i++; } else { i--; while(i>0&&!pa(i))i--; } castJump(i); }, /* 다음·이전 '타석'으로(도루·교체 줄은 건너뜀), 재생 상태는 그대로(검수 11-07) */
  castWin(){ const c=UI.cast; if(!c)return; const L=G.games[c.g].pbp, sc=i=>{ const r=pbpRunnerScore(L[i]); return r?r.sa+':'+r.sh:typeof L[i][7]==='number'&&typeof L[i][8]==='number'?L[i][7]+':'+L[i][8]:null; }; const start=c.k+(c.completed===c.k?1:0); let prev='0:0'; for(let i=0;i<start&&i<L.length;i++){ const v=sc(i); if(v)prev=v; } let to=-1; for(let i=start;i<L.length;i++){ const v=sc(i); if(v&&v!==prev){ to=i; break; } } if(to<0)return toast('지금 장면 뒤로는 건너뛸 득점 장면이 없습니다.'); castJump(to,true); }, /* '결승 장면'은 승패를 미리 알려 줘서 '다음 득점'으로 바꿨다(플레이테스트 4 #2) */
  cmkFold(v,el){ const d=el&&el.closest('details'); UI.cmkFoldOpen=d?!d.open:!UI.cmkFoldOpen; render(); document.querySelectorAll(".cmk-det").forEach(x=>x.open=UI.cmkFoldOpen); }, /* 휴대폰에서 펼친 상태를 다시 그려도 유지 */
  attrCmp(v){ UI.attrCmp=v; render(); },
  champSceneClose(){ const C=G.champScene; if(C){ C.seen=true; save(); } document.getElementById('champScene')?.remove(); if(C)A.champMoment(C.y); }, /* 우승 장면을 닫으면 우승 순간 사진(사이트에서만) */
  psOpen(){ UI.it=UI.it||{}; UI.it.stand='ps'; A.go('league:stand'); },
  homeChamp(v){ const y=+v; UI.it=UI.it||{}; if(typeof bkYears==='function'&&bkYears().includes(y)){ UI.it.stand='ps'; UI.psY=y; UI.psSel='ks'; A.go('league:stand'); } else { UI.it.histv='champs'; A.go('league:hist'); } }, /* home recent champions (12-11): that year's bracket, else the champions history */
  castSnd(){ const on=!sndPref(); try{ localStorage.setItem('fo_snd',on?'1':'0'); }catch(e){} if(!on)sndStopAll(); else { sndInit(); if(UI.cast&&UI.cast.play)sndLoop('amb','amb',.33,1.2); } const b=document.getElementById('cs-snd'); if(b){ b.textContent=on?'소리 켬':'소리 끔'; b.setAttribute('aria-pressed',on); } },
  castSpd(){ const c=UI.cast; if(!c)return; const L=[1,1.5,2,3]; c.spd=L[(L.indexOf(c.spd)+1)%L.length]; UI.castSpd=c.spd; castDefSet('spd',c.spd); const b=document.getElementById('cs-spd'); if(b)b.textContent=c.spd+'배속'; if(c.play)castRestart(); },
  castMode(v){
    const c=UI.cast;if(!c||c.ul||c.recap||c.mode===v)return;
    c.mode=castPace(v); castDefSet('mode',c.mode);
    document.querySelectorAll('.cs-mode button').forEach(b=>{
      b.classList.toggle('on',b.dataset.v===c.mode);b.setAttribute('aria-pressed',b.dataset.v===c.mode);
    });
    if(c.pitch?.k===c.k&&c.pitch.shown&&c.completed!==c.k)c.continueAt=c.k;
    castReelProgress(G.games[c.g],c.k);
    if(c.play&&!c.pre)castRestart();
    if(c.hold)save();
  },
  castReplay(){
    const c=UI.cast,g=c&&G.games[c.g];
    if(!g||c.ul||c.recap||c.k!==g.pbp?.length)return;
    if(c.hold)c.fin=true;
    if(c.view&&c.view!=='field')A.castView('field');
    c.recap={...castRecapState([c.g],0,false),log:c.log,mode:c.mode};
    c.mode='key';c.hlOpen=0;c.log=[];
    castJump(c.recap.edit.scenes[0].s,true);
  },
  castWeek(){
    const w=UI.wkres;
    if(!w||UI.cast||UI.castRet||G.live||UI.advRun)return;
    const games=castRecapGames(wkGames(w.from,w.to)).map(q=>q.i);
    // Keep the unacknowledged results sheet underneath the broadcast.
    if(games.length)castRecapNext(games,0);
  },
  castReturn(){castRecapReturn(UI.cast);},
  castFinal(){ const c=UI.cast,g=c&&G.games[c.g];if(g&&c.k===g.pbp.length&&castTitleSeries(g))castJump(g.pbp.length-1,true); },
  castEnd(){ const c=UI.cast; if(c)castJump(G.games[c.g].pbp.length,false); },
  castBox(){ const c=UI.cast, g=c&&G.games[c.g]; if(g&&g.pbp&&(c.k<g.pbp.length||c.ul)){ A.castView('data'); return; } /* 중계 도중에는 지금까지 기록만(전체 박스스코어는 최종 결과를 미리 보여 줌) */ const gi=c?c.g:null, cw=UI.cwAfter; A.castClose(true); if(gi!=null)A.openGame(gi); if(cw&&G.cwS&&G.cwS.id===cw){ UI.cwAfter=null; A.cwOpen(); } }, /* 함께 본 경기는 박스스코어로 나가도 동석 결과 창(검수 11-07) */
  castPlayer(v){ const c=UI.cast; if(!c||c.ul)return; /* 래더 경기 선수는 커리어 선수 화면이 없다 */ c.wasPlay=!!c.play&&!c.pre; c.play=false; CT.tok++; CT.run=false; UI.castRet=c; UI.cast=null; A.player(v); },
  watch(v){ UI.sheet=null; UI.posSheet=null; UI.game=+v; UI.gtab='pbp'; UI.pbp={g:+v,k:0}; renderSheet(); },
  async slotCopy(){
    if(!G||UI._slotCopyBusy)return false;
    slotPromptClear();
    const source=saveActionSource(),m=meta(),to=SLOT_IDS.find(n=>!slotUsed(n,m));
    const finish=(msg,ok=false)=>{
      if(G!==source.g)return ok;
      UI.slotMsg=msg;
      render();
      if(SAVE_CONFL&&(!UI.title||!['main','slots'].includes(UI.sstep)))toast(msg,{error:!ok});
      return ok;
    };
    if(!to)return finish('빈 슬롯이 없습니다. 슬롯 하나를 지운 뒤 다시 누르세요.');
    const info=slotInfo(),memo=m.slots[source.slot]?.memo;
    if(memo!=null)info.memo=memo;
    UI._slotCopyBusy=true;
    try{
      UI.slotMsg='빈 슬롯에 저장하는 중입니다.';render();
      const ok=await writeSlotConfirmed(to,packJ(source.j),info,0,{replace:true,body:null});
      if(!ok)return finish(`따로 저장하지 못했습니다. ${SAVE_ERR||''}`.trim());
      const next=SAVE_CONFL?`불러오기에서 슬롯 ${to}의 이어하기를 누르세요.`:`계속 진행하는 곳은 슬롯 ${source.slot}입니다.`;
      return finish(`슬롯 ${to}에 지금 상황(${info.date})을 따로 저장했습니다. ${next}`,true);
    }finally{UI._slotCopyBusy=false;}
  },
  /* 지금 진행을 이미 쓰는 다른 슬롯에 덮어 저장(커뮤니티 제보 11-11): 한 번 더 눌러야 덮는다. 계속 진행하는 곳은 지금 슬롯 */
  async slotOver(v){if(!G)return false;const n=+v;if(n===curSlot()||!SLOT_IDS.includes(n))return false;if(sbFlag(meta(),n)&&!await sbRefresh([n])&&!sbLostRow(n)){UI.slotMsg=`슬롯 ${n}의 최신 저장을 읽지 못해 덮어쓰지 않았습니다.`;render();return false;}const m=meta(),source=saveActionSource(),old=slotPromptCurrent('overAsk'),body=sbGet(n),lost=sbFlag(m,n)&&body==null; /* 본문을 못 읽는 칸도 덮어쓸 수 있다(카페 11-21) */if(m.slots[n]?.lock){UI.slotMsg=`슬롯 ${n}은(는) 보관 중입니다.`;render();return false;}
    if(!old||old.n!==n||!saveActionSame(old.source)){const info=slotInfo(),memo=m.slots[source.slot]?.memo;if(memo!=null)info.memo=memo;slotPrompt('overAsk',{n,rev:revOf(m,n),body,lost,source,data:packJ(source.j),info},`슬롯 ${n}의 저장(${m.slots[n]?.name||''})을 지우고 지금 진행(${dstr(G.day)})으로 덮어씁니다. 되돌릴 수 없습니다. 한 번 더 누르면 덮어씁니다.`);render();return false;}
    slotPromptClear();if(revOf(m,n)!==old.rev||body!==old.body){UI.slotMsg=`슬롯 ${n}에 다른 탭(창)이 그사이 저장해 덮어쓰지 않았습니다. 다시 확인해 주세요.`;render();return false;}const ok=await writeSlotConfirmed(n,old.data,old.info,old.rev,{replace:true,body:old.body,lost:!!old.lost&&lost});UI.slotMsg=ok?`슬롯 ${n}에 지금 상황(${old.info.date})을 덮어 저장했습니다. 계속 진행하는 곳은 슬롯 ${old.source.slot}입니다.`:`덮어쓰지 못했습니다. ${SAVE_ERR||''}`.trim();render();return ok;},
  slotAll(){ slotPromptClear(); UI.slotAll=!UI.slotAll; render(); },
  dpick(v){ UI.open=UI.open||{}; UI.open.dviewMenu=false; if(v==='hist'||v==='fd'||v==='rsPicks'){ UI.drv=v; render(); return; } UI.drv=null; UI.df=UI.df||{pos:'all',typ:'all',reg:'all',sort:'rk',seg:'board',more:20}; UI.df.seg=v==='card'?'board':v; if(v==='card'||v==='board')UI.dview=v==='card'?'card':'list'; render(); }, /* 드래프트 '보기 ▾'(33_scouting_train draftViewMenu) */
  jumpTo(v){ const e=document.getElementById(v); if(e)e.scrollIntoView({block:'start',behavior:'smooth'}); }, /* 긴 화면 바로 가기(jumpBar) */
  tpSquad,
  tpOpen(v,el){ const c=el&&el.closest('.tmk'); if(c){ c.classList.toggle('open');const open=c.classList.contains('open');(UI.teamOpen=UI.teamOpen||{})[v]=open;el.textContent=open?'접기':'자세히';el.setAttribute('aria-expanded',String(open)); } },
  lrAll(){ UI.lrAll=!UI.lrAll; render(); },
  extOpen(v){ A.player(v); A.jump('ext'); },
  /* 연장 협상 창 바로 열기(연장 요구 소식·면담 계약 이야기·소식 버튼): 열 수 없으면 이유를 알린다(피드백 11-17 연장) */
  extNgt(v){ const p=G.players[+v]; const why=extWhy(p); if(why){ toast(`연장 협상을 열 수 없습니다. ${why}`,{error:true}); if(p&&p.team===G.user&&!UI.meet){ A.player(p.id); UI.ptab='mgmt'; renderSheet(); } render(); return; } if(!UI.meet&&UI.sheet!==p.id)A.player(p.id); UI.ptab='mgmt'; UI._ngtY=0; if(extNgSettle(p))save(); /* 12-18: an expired window folds before the screen opens */ ngtOpen('ext',p.id); render(); },
  jump(v){ UI.ptab=v==='bond'?'sit':'mgmt'; renderSheet(); const el=document.getElementById('s-'+v); if(el)el.scrollIntoView({block:'start'}); },
  ptab(v){ UI.ptab=v; renderSheet(); const sh=document.querySelector('#sheet .sheet'); if(sh)sheetScrollTo(0); if(v==='analysis')savantReport.align(); },
  lsort(v){ const [id,k]=v.split(':'); UI.ls=UI.ls||{}; const c=UI.ls[id]; const asc=['era','whip','ra','hra','bb','so','name','tm','pos','role'].includes(k)&&!(id==='bat'&&k==='bb')&&!(id==='pit'&&k==='so')&&!(id==='team'&&k==='so'); UI.ls[id]={k,dir:c&&c.k===k?-c.dir:(asc?1:-1)}; render(); },
  lrec(v){ UI.lrec=v; render(); },
  stxQual(){ UI.stx={...UI.stx,qual:!UI.stx?.qual}; render(); },
  stxSort(k){
    const tab=UI.lrec||'bat', old=UI.ls?.[tab]||
      {k:STX_DEFAULT[tab],dir:STX_LOW.has(STX_DEFAULT[tab])?1:-1};
    (UI.ls??={})[tab]={k,dir:old.k===k?-old.dir:STX_LOW.has(k)?1:-1};
    const left=document.querySelector('.stx-scroll')?.scrollLeft||0;
    render();
    const table=document.querySelector('.stx-scroll');
    if(table)table.scrollLeft=left;
  },
  fuF(v){ UI.fuF=v; render(); }, fuAll(){ UI.fuAll=!UI.fuAll; render(); },
  lrfQ(){ UI.lrf=Object.assign({q:true,t:'all'},UI.lrf); UI.lrf.q=!UI.lrf.q; render(); },
  sbd(v){ if(v==='')return; UI.sbd=+v; render(); },
  nseg(v){ UI.nseg=v; UI.fbo=null; render(); },
  milAll(){ UI.milAll=!UI.milAll; render(); },
  milRosterGroup(v){if(!['needs','urgent','free','applied','pending','serving','done','all'].includes(v))return;UI.milRoster={...(UI.milRoster||{}),group:v};render();},
  milRosterPos(v){if(!['all','bat','pit'].includes(v))return;UI.milRoster={...(UI.milRoster||{}),pos:v};render();},
  milRosterSort(v){if(!['priority','cur','fut','return','age','name'].includes(v))return;UI.milRoster={...(UI.milRoster||{}),sort:v};render();},
  publicRosterMode(v){publicRosterChange('mode',v);},
  publicRosterSeg(v){publicRosterChange('seg',v);},
  publicRosterScope(v){publicRosterChange('scope',v);},
  publicRosterPos(v){publicRosterChange('pos',v);},
  publicRosterSeason(v){publicRosterChange('season',v);},
  publicRosterPreset(v){publicRosterChange('preset',v);},
  publicRosterSort(v){publicRosterChange('sort',v);},
  fbOpen(v){ UI.fbo=v; UI.fbf='all'; A.go('club:fans'); UI.it=UI.it||{}; UI.it.mg_club_fans='fans'; render(); galFocus(v?'post':'start'); }, /* the board itself (팬·언론 now opens on 뉴스 허브) */
  fbo(v){ UI.fbo=UI.fbo===v?null:v; render(); },
  fbf(v){ UI.fbf=UI.fbf===v&&v!=='all'?'all':v; UI.fbo=null; render(); }, /* 12-08 gallery: the chip toggles off */
  nco(v){ UI.nco=UI.nco||{}; UI.nco[v]=!UI.nco[v]; render(); },
  lteam(v){ if(v!==''&&(+v!==G.user||G.unemp)&&G.teams.some(t=>t.id===+v)){ UI.clubInspectTab='overview'; UI.clubInspect=null; return A.teamInspect(v); } /* owner 12-02: any other-club link opens that club's home (구단 정보) first; players from its 선수단 tab */
    return A.lteamRos(v); },
  lteamRos(v){ UI.clubInspect=null; if(v===''){UI.leagueTeam=null;render();return;} UI.rosterTeam=+v; closeSheets(); UI.tab='roster'; render(); window.scrollTo(0,0); },
  lteamGo(v){ if(+v===G.user&&!G.unemp){ UI.rosterTeam=null; UI.tab='roster'; closeSheets(); render(); window.scrollTo(0,0); return; } return A.lteam(String(v)); }, /* owner 12-02: club home first (was the quick team sheet) */
  trhF(v){ const i=String(v).indexOf(':'), k=String(v).slice(0,i), x=String(v).slice(i+1); if(!['c','y','s'].includes(k))return; UI.trh=Object.assign({c:'all',y:'all',s:'new'},UI.trh||{},{[k]:x}); render(); }, /* 역대 트레이드 filters (owner 12-09) */
  tradeNews(){UI.it=UI.it||{};UI.it.mkv='news';A.go('trade:market');},
  tradeReview(){UI.trade.stage='review';render();window.scrollTo(0,0);},
  tradePick(){UI.trade.stage='pick';render();window.scrollTo(0,0);},
  tradeGm(){const ts=G.teams.filter(t=>t.id!==G.user),i=ts.findIndex(t=>t.id===UI.trade.tid);UI.pg=UI.pg||{};UI.pg.gms=Math.max(0,Math.floor(i/(innerWidth<700?1:3)));A.go('trade:gms');},
  tpartner(v){ if(UI.trade.tid===+v)return; const o=UI.trade, P=pkNorm(o.pk), cs=(o.cash||0)>0?o.cash:0; const lost=(o.cash||0)<0||P.get.length; /* 우리 쪽 자산(선수·주는 현금·우리 지명권)은 그대로, 상대에게 받기로 한 현금·지명권만 뺀다(검수 11-09v) */
    UI.trade={tid:+v,give:o.give||[],get:[],cash:cs,pk:P.give.length?{give:P.give,get:[],y:P.y}:null,msg:lost&&o.tid!=null?'상대 구단을 바꿔 받기로 한 현금·지명권은 뺐습니다. 보낼 선수·현금·지명권은 그대로입니다.':'',seg:o.seg||'bat',side:'get',sort:o.sort||'cur'};render();},
  tseg(v){UI.trade.seg=v;render();},
  tside(v){UI.trade.side=v;render();},
  tpool(v){const [a,b]=String(v).split(':');UI.trade.side=a;UI.trade.seg=b;render();}, /* 상대/우리 × 야수/투수를 한 줄로(UI 3단계 3-9) */
  tsideGo(v){ UI.trade.side=v;if(tradePhoneDesk()){UI.trade.stage='pick';render();return;} render(); requestAnimationFrame(()=>{ const e=document.getElementById('tpick'); if(e)e.scrollIntoView({behavior:'smooth',block:'start'}); }); },
  tsort(v){UI.tsortBy=Object.assign({},UI.tsortBy,{[UI.trade.side||'get']:v});UI.trade.sort=v;render();}, /* 상대·우리 선수 정렬을 따로 기억(제보 11-17) */
  tradeSeg(v){ UI.trade.seg=v; render(); },
  tradeDet(v){ UI.trade.det=v==='1'; render(); },
  lsDay(v){ if(v==='')return; UI.lsd=+v; render(); },
  tpick(v){const [side,id]=v.split(':');const arr=UI.trade[side];const i=arr.indexOf(+id);i>=0?arr.splice(i,1):arr.push(+id);UI.trade.msg='';UI.trade.want=null;render();},
  pkT(v){ const tr=UI.trade; const i=v.indexOf(':'), side=v.slice(0,i), k=v.slice(i+1); tr.pk=pkNorm(tr.pk); const L=tr.pk[side]; const j=L.indexOf(k); if(j>=0)L.splice(j,1); else L.push(k); render(); },
  treset(){UI.trade.give=[];UI.trade.get=[];UI.trade.pk=null;UI.trade.cash=0;UI.trade.counters=null; /* 현금·지난 역제안도 비운다(검수 11-08c) */UI.trade.msg='';UI.trade.want=null;render();},
  tcash(v){ UI.trade.cash=+v||0; render(); },
  ntcAsk(v){ const [id,tid,b]=String(v).split(':'); const r=ntcAsk(+id,+tid,b==='1'); toast(r); if(UI.trade)UI.trade.msg=r; save(); render(); },
  tpropose(v){const tr=UI.trade; try{ const nm=ids=>ids.map(id=>G.players[id]?G.players[id].name:'').filter(Boolean).join(', '); const cs=tr.cash||0; tr.log=(tr.log||[]).filter(x=>x.tid===tr.tid).slice(-10); const pk=pkNorm(tr.pk), pn=L=>(L||[]).length?'지명권 '+L.map(pkName).join(', '):''; const gvT=[nm(tr.give),pn(pk.give),cs>0?'현금 '+money(cs):''].filter(Boolean).join(', '), gtT=[nm(tr.get),pn(pk.get),cs<0?'현금 '+money(-cs):''].filter(Boolean).join(', '); /* 지명권·현금도 문장에, 한쪽만 있을 때도 말이 되게 */ tr.log.push({tid:tr.tid,w:'me',t:gvT&&gtT?`${gvT}을(를) 보내고 ${gtT}을(를) 받고 싶습니다.`:gvT?`${gvT}을(를) 넘기겠습니다.`:`${gtT}을(를) 받고 싶습니다.`}); }catch(e){} const r=proposeTrade(tr.tid,tr.give,tr.get,tr.cash||0,tr.pk,v==='ys'?{ysRoom:true}:null); try{ tr.log=tr.log||[]; const m=String(r.msg||''), gm=r.ok||/단장(대행)?(:|이 |가 )/.test(m); /* 로스터·상한·육성선수 자리 같은 안내문은 단장 말풍선이 아니라 안내로 */ if(m)tr.log.push({tid:tr.tid,w:gm?'gm':'sys',t:m,f:r.ok?'smile':(r.counters&&r.counters.length)?'flat':'angry'}); for(const c of (r.counters||[]).slice(0,2))tr.log.push({tid:tr.tid,w:'gm',t:'이렇게라면 생각해 보겠습니다'+(c&&c.why?': '+String(c.why):'.'),f:'flat'}); }catch(e){} /* v='ys': 우리 육성선수 정리를 확인하고 제안(카페 11-25) */tr.msg=r.msg;tr.ok=r.ok;tr.counters=r.counters||null;if(r.ok){tr.give=[];tr.get=[];tr.cash=0;tr.pk=null;UI.stamp={fans:(()=>{ try{ return tradeFanLines(); }catch(e){ return []; } })(),msg:r.msg,grade:r.grade};sfx('cheer_hit',.5);sfx('confirm',.7);G.tsug=null;} else sfx('mitt',.4); save();render();},
  tctrNo(){ const tr=UI.trade; if(galDeskDecline(tr))save(); tr.counters=null; tr.ok=false; tr.msg=`${tshort(tr.tid)} 단장의 수정 제안을 거절했습니다. 조건을 바꿔 다시 제안할 수 있습니다.`; render(); },
  tctrEdit(v){ const tr=UI.trade; const c=(tr.counters||[])[+v]; if(!c)return; tr.give=[...c.give]; tr.get=[...c.get]; tr.cash=c.cash||0; tr.pk=c.pk||null; tr.counters=null; tr.ok=false; tr.msg='상대 단장의 수정 제안을 불러왔습니다. 고쳐서 다시 제안하세요(그대로 내면 그 조건을 수락하는 것과 같습니다).'; render(); }, /* 상대 조건을 출발점으로 다시 짠다 */
  tcounter(v){ const tr=UI.trade; const c=(tr.counters||[])[+v]; if(!c)return; const bk={give:[...tr.give],get:[...tr.get],cash:tr.cash,pk:tr.pk,counters:tr.counters,msg:tr.msg,ok:tr.ok,want:tr.want}; tr.give=[...c.give]; tr.get=[...c.get]; if(c.cash!=null)tr.cash=c.cash; if(c.pk)tr.pk=c.pk; tr.counters=null; A.tpropose();
    if(UI.cfm&&UI.cfm.k==='tpropose')UI.cfm.doc.noGo=()=>{ Object.assign(UI.trade,bk); render(); }; }, /* 상대가 낸 조건 그대로(현금·지명권 포함). 결재를 취소하면 작성하던 안과 역제안 카드로 돌아간다(검수 11-09v) */
  stampOff(){ UI.stamp=null; render(); },
});
