/* 동작(이어서): 선수 화면·선수단·등번호·매물·병역·명단 저장·스폰서·인터뷰·정리 */
Object.assign(A,{
  traitBookGo(v){ UI.traitFocus=v||null; if(typeof closeSheets==='function')closeSheets(); UI.rosterTeam=null; A.go('cfg:traits'); if(v)requestAnimationFrame(()=>{ const el=document.getElementById('tb-'+v); if(el)el.scrollIntoView({block:'start'}); }); }, /* owner 12-13 (mobile-fix 8) */
  player(v,el){peopleCapture('p:'+v,el);UI.myRos=false;UI.drawer=false;UI.mail=null;UI.posSheet=null;if(UI.fpos){ UI.fpos=null; document.querySelectorAll('.fdd').forEach(e=>e.remove()); } /* 전력 구성의 포지션 펼침도 닫는다. 선수 창은 화면 위에만 그려 아래 펼침이 남으므로 바로 지운다(유저 제보 11-07: 선수 창 위에 떠서 닫히지 않음) */UI.game=null;if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':'abil';UI.sheet=+v;UI.talkMsg=null;UI.devMsg=null;UI.offer=null;UI.fmsg='';UI.confirmRel=null;if(!UI.ext||UI.ext.id!==+v)UI.ext=null;renderSheet();},
  fpos(v){ UI.fpos=(v&&UI.fpos!==v)?v:null; render(); if(UI.fpos){ const el=document.querySelector('.fdd'); if(el)el.scrollIntoView({behavior:'smooth',block:'nearest'}); } },
  diagLevel(v){ UI.diagFutures=v==='1'; render(); },
  posSheet(v){UI.sheet=null;UI.game=null;UI.posSheet=v;renderSheet();},
  tposSheet(v){UI.sheet=null;UI.game=null;UI.posSheet=v;renderSheet();},
  seg(v){if(v!==UI.seg)UI.rPair=null;UI.seg=v;render();},
  rviewMode(v){
    if(!['table','classic','rate','card','entry','growth'].includes(v))return;
    if((UI.rosterTeam??G.user)!==G.user&&['entry','growth'].includes(v))return;
    if(v==='table'||v==='classic')rosterClassic(v==='classic');
    UI.rlayout=v==='classic'?'table':v;
    render();
  },
  rcntMore(){ UI.rcntMore=!UI.rcntMore; render(); }, /* 낮은 화면에서 접힌 정원 내역 펼치기(11-20) */
  fview2(v){ UI.fview2=v; render(); }, mdTab(v){ UI.mdTab=v; render(); }, cmkView(v){ UI.cmkView=v; render(); }, cmkOpen(v){ v=String(v); UI.cmkOpen=String(UI.cmkOpen)===v?null:v; render(); }, cslotOpen(v){ UI.cslotOpen=UI.cslotOpen===v?null:v; render(); },
  tcFocus(v){
    const board=document.querySelector('.tc-board');
    if(!board)return;
    const buttons=[...board.querySelectorAll('[data-a="tcFocus"]')], now=buttons.find(b=>b.dataset.v===v);
    if(!now)return;
    const split=!!board.querySelector('.tc-matrix.split');
    if(split)UI.tcFocus=v;
    else{
      UI.tcPhone=v;
      UI.tcListY=board.scrollTop;
      board.classList.add('showing-detail');
    }
    for(const b of buttons){
      const open=b===now;
      b.setAttribute(split?'aria-pressed':'aria-expanded',String(open));
      b.closest('.tc-item').classList.toggle('selected',open);
      document.getElementById(b.getAttribute('aria-controls')).hidden=!open;
    }
    const panel=document.getElementById(now.getAttribute('aria-controls'));
    panel.scrollTop=0;
    if(!split){
      board.scrollTop=0;
      panel.querySelector('[data-a="tcBack"]').focus({preventScroll:true});
    }
  },
  tcBack(){
    const board=document.querySelector('.tc-board.showing-detail');
    if(!board)return;
    const selected=board.querySelector('[data-a="tcFocus"][aria-expanded="true"]');
    UI.tcPhone=null;
    board.querySelectorAll('.tc-detail').forEach(e=>{e.hidden=true;});
    board.classList.remove('showing-detail');
    if(selected){
      selected.setAttribute('aria-expanded','false');
      selected.closest('.tc-item').classList.remove('selected');
      selected.focus({preventScroll:true});
    }
    board.scrollTop=UI.tcListY||0;
  },
  sfCards(){ UI.coachCards=!UI.coachCards; render(); }, sfPost(v){ UI.sfPost=UI.sfPost===v?null:v; render(); }, cvac2(){ const m=cvac2Set(!cvac2On()); UI.cMsg=m; toast(m); save(); render(); }, /* owner 12-08 (34b, 89c) */ sfCoach(v){
    if(!CKEYS.includes(v))return;
    UI.coachCards=1; UI.cslotOpen=v;
    if(UI.tab!=='staff'||curSub('staff')!=='coach')A.go('staff:coach');
    else A.coachSlot(v);
    requestAnimationFrame(()=>{
      const el=document.querySelector(`[data-a="cslotOpen"][data-v="${v}"]`);
      if(el){el.scrollIntoView({block:'start'});el.focus({preventScroll:true});}
    });
  },
  coachSlot(v){const C=coachesOf(G.user),slots=[...CKEYS.filter(k=>C[k]),...CKEYS.filter(k=>!C[k])];if(!slots.includes(v))return;UI.cslot=v;UI.pg=UI.pg||{};UI.pg.coachSlots=Math.floor(slots.indexOf(v)/cardPageSize());render();},
  coachFind(v){ UI.crole=v; UI.coachRet=true; UI.cMsg=null; UI.cfire=null; UI.smkK='coach'; UI.smkSrc='free'; A.go('staff:smkt'); }, /* 빈자리 채용은 스태프 시장(코치)으로 */
  crole(v){ UI.crole=v; render(); },
  cfireAsk(v){ UI.cfire=v; render(); },
  wk(v){ UI.wk=v||null; render(); },
  kbt(v){ UI.kbt=+v; UI.wk='team'; render(); }, /* 리그 뉴스 구단별(16f_kbo_news) */
  kwc(v){ UI.kwc=v||'all'; render(); }, /* 해외 뉴스 분류 */ kwl(v){ UI.kwl=v||''; render(); }, /* 해외 뉴스 리그 (12-19) */
  stRenew(v){ const r=staffRenewOffer(v); toast(r.msg); save(); render(); }, /* 계약 만료 알림의 재계약 제안(24_coaches staffExpNote) */
  stRenewAll(v){ const r=staffRenewAll(v?String(v).split(','):null); toast(r.msg); save(); render(); },
  extCoachAll(){ const n=extendCoachesAll(); toast(n?`코치 ${n}명과 1년씩 연장했습니다.`:'연장할 코치가 없습니다.'); save(); render(); },
  extCoach(v){ const [k,a]=v.split(':'); const r=extendCoach(k,+a); toast(r||`${CROLE[k].l} 계약을 ${a}년 연장했습니다.`); save(); render(); },
  cpromAsk(v){ UI.cprom=v; render(); }, cpromCancel(){ UI.cprom=null; render(); },
  coachMove(v){ const [k,to]=String(v).split(':'); const r=coachMove(k,to); UI.cmv=null; UI.cMsg=typeof r==='string'?r:r.msg; toast(UI.cMsg); save(); render(); },
  promoteCoach(v){ const r=promoteCoach(v); UI.cprom=null; UI.cMsg=typeof r==='string'?r:r.msg; toast(UI.cMsg); save(); render(); },
  extMgr(v){ const r=extendMgr(+v); toast(r||`감독 계약을 ${v}년 연장했습니다.`); save(); render(); },
  hireAsst(v){ const [id,y]=v.split(':'); const e=hireAsst(id,+y); UI.cMsg=e||'보조 코치를 영입했습니다.'; save(); render(); },
  fireAsst(v){ const e=fireAsst(v); UI.cMsg=e||'보조 코치를 내보냈습니다.'; save(); render(); },
  homeRos(v){ const [sc,seg,grp]=String(v).split(':'); UI.rscope=sc; UI.seg=seg; UI.rpos=UI.rpos||{bat:'all',pit:'all'}; UI.rpos[seg==='pit'?'pit':'bat']=({포수:'C',내야수:'IF',외야수:'OF'})[grp]||'all'; A.tab('roster'); }, /* the group on the button sets the position filter (cafe review 11-22: 포수 opened all hitters) */ /* 홈 선수단 현황 칸을 누르면 그 묶음(1군·2군 투수·야수) 선수단으로(사용자 11-07) */
  postGM(v){ toast(postGM(+v)); save(); render(); },
  pgoAsk(v){ toast(pgoAsk(v)); save(); render(); }, /* 12-19 club posting offer (61q) */
  fireCoach(v){ fireCoach(v); UI.cfire=null; UI.cMsg=`${CROLE[v].l} 자리를 비웠습니다.`; save(); render(); },
  cmPrem(v){ UI.cmPrem=+v||0; render(); }, cmRoleOf(v){ const [id,k]=String(v).split(':'); UI.cmRole={id,k}; render(); }, hireCoach(v){ const [id,y,pr,rl]=v.split(':'); const c=(G.cmarket||[]).find(x=>x.id===id); const e=hireCoach(id,+y,{prem:+pr||0,role:rl&&CROLE[rl]?rl:undefined}); UI.cMsg=e||(c?`${CROLE[c.role].l} ${c.name} 영입 (${y}년)`:''); if(!e&&c){ UI.it=UI.it||{}; UI.it.coach=CROLE[c.role].g===2?'g2':'g1'; if(UI.coachRet){ UI.coachRet=null; save(); A.go('staff:coach'); return; } } save(); render(); }, /* 보직의 '교체'로 시장에 왔으면 영입 뒤 코치 보직 화면으로 돌아간다(사용자 피드백 11-07) */
  hy(v){UI.hy=+v;render();},
  fmBack(){ fmBack(); }, fmFwd(){ fmFwd(); }, fmKeysX(){ UI.fmKeys=false; render(); }, fmKeysOpen(){ UI.fmKeys=true; render(); }, fmPlan(){ UI.tab='roster'; UI.rosterTeam=null; UI.it=UI.it||{}; UI.it.roster='depth'; UI.it.rdepth='glance'; closeSheets(); render(); },
  retNo(v){ note('기록',retireNumber(v)); save(); render(); },
  retNoDisc(v){ note('기록',retireNumberDisc(v)); save(); render(); },
  pEditOpen(v){ UI.pEdit=v===''||v==null?null:+v; UI.pEditErr=''; UI.pEditD=null; renderSheet(); },
  noEditOpen(){ if(UI.trimOn){ UI.trimOn=false; UI.trimHidden=true; UI.trimSel=[]; UI.trimN=0; } closeSheets(); UI.noEdit=true; UI.noDraft={}; UI.noErr=''; UI.noMsg=''; UI.noSel=null; render(); },
  noEditClose(){ UI.noEdit=false; UI.noDraft=null; UI.noErr=''; UI.noMsg=''; UI.noSel=null; render(); },
  /* 빈 번호 칩·선호 번호(카페 11-25): 고치는 중인 칸 값을 먼저 모아 두고 다시 그린다(목록 스크롤 유지) */
  noCollect(){ const M=Object.assign({},UI.noDraft||{}); document.querySelectorAll('.ne-in').forEach(el=>{ M[el.dataset.pid]=el.value; }); UI.noDraft=M; return M; },
  noRedraw(){ const el=document.querySelector('.ne-list'), st=el?el.scrollTop:0; render(); const e2=document.querySelector('.ne-list'); if(e2)e2.scrollTop=st; },
  noSel(v){ UI.noSel=v; document.querySelectorAll('.ne-r.sel').forEach(e=>e.classList.remove('sel')); const r=document.querySelector(`.ne-r[data-v="${CSS.escape(String(v))}"]`); if(!r)return; r.classList.add('sel'); const i=r.querySelector('.ne-in'); if(i&&document.activeElement!==i)try{ i.focus({preventScroll:true}); }catch(e){} const h=document.querySelector('.ne-fh .muted'), p=G.players[v]; if(h&&p)h.textContent=`${p.name}에게 넣을 번호를 누르세요`; },
  noPick(v){ if(UI.noSel==null||!document.querySelector(`.ne-in[data-pid="${CSS.escape(String(UI.noSel))}"]`)){ toast('먼저 번호를 바꿀 선수 칸을 누르세요.'); return; } const M=A.noCollect(); M[UI.noSel]=String(+v); UI.noErr=''; UI.noMsg=''; A.noRedraw(); },
  noPrefFill(){ const M=A.noCollect(); const ch=noPrefPlan(G.user,{draft:M}); for(const c of ch)M[c.p.id]=String(c.to); UI.noErr=''; UI.noMsg=ch.length?`${ch.length}명에게 선호 번호를 넣었습니다. '모두 저장'을 눌러야 바뀝니다.`:'선호 번호로 바꿀 선수가 없습니다(이미 그 번호이거나 원하는 번호를 다른 선수가 씁니다).'; A.noRedraw(); },
  noAutoTog(){ A.noCollect(); G.noPrefOff=!G.noPrefOff; save(); A.noRedraw(); },
  noEditSave(){ const M={}; document.querySelectorAll('.ne-in').forEach(el=>{ M[el.dataset.pid]=el.value; }); UI.noDraft=M; const r=setPlayerNos(M); if(r.err){ UI.noErr=r.err; render(); return; } UI.noEdit=false; UI.noDraft=null; UI.noErr=''; note('선수',`등번호 ${r.n}명을 바꿨습니다.`); save(); render(); },
  pEditSave(v){ const id=+v, p=G.players[id]||(G.arch&&G.arch[id]); if(!p)return; const nm=$('#pe-nm'), no=$('#pe-no'); /* 이름·등번호만(능력 에디터 없음, 구단주 결정 11-17). 얼굴은 고르는 즉시 저장(cosmFace) */
    /* 모두 먼저 검사하고, 통과하면 한꺼번에 바꾼다: 등번호가 틀렸는데 이름만 바뀌던 문제(외부 검수 11-17) */
    const noCh=!!(no&&G.players[id]&&String(no.value).trim()!==String(jno(p))), nmCh=!!(nm&&cosmNameClean(nm.value)!==p.name);
    const live=G.players[id], bm=$('#pe-bm'), bdd=$('#pe-bdd'), ar=$('#pe-ar'), sc=$('#pe-sc'), b0=live?bdOf(live):null; /* 생일(월·일)·고향(카페 12-01) */
    const bdCh=!!(live&&bm&&bdd&&b0&&(+bm.value!==b0.m||+bdd.value!==b0.d)), ar0=live?(areaOf(live)??''):'', sc0=live?(homeSchool(live)??''):'', scV=sc?cosmSchoolClean(sc.value):'', hmCh=!!(live&&ar&&sc&&(ar.value!==ar0||(String(sc.value).trim()!==sc0&&scV!==sc0))), htI=$('#pe-ht'), wtI=$('#pe-wt'), bo0=live?bodyOf(live):null, boCh=!!(live&&htI&&wtI&&bo0&&(+htI.value!==bo0.ht||+wtI.value!==bo0.wt)); /* 권역을 알 수 없는 선수(빈 칸)·14자를 넘는 원래 학교 이름은 손대지 않았으면 바꾼 것으로 보지 않는다 */
    const race=$('#pe-race'), raceCh=live&&race&&race.value!==cRaceKey(live.race);
    let e=(raceCh&&race.value&&!cRaceKey(race.value)?'경기 외형을 다시 선택하세요.':'')||(nmCh?cosmNameErr(nm.value):'')||(noCh?playerNoErr(id,no.value):'')||(bdCh?cosmBdErr(live,bm.value,bdd.value):'')||(boCh?cosmBodyErr(htI.value,wtI.value):'')||(hmCh?(cosmHomeWhy(live)||(!areaDef(ar.value)?'권역을 고르세요.':'')||(!scV?'출신 학교를 입력하세요.':'')||(cosmBadWord(scV)?'쓸 수 없는 낱말이 들어 있습니다.':'')):''); /* cosmSetHome이 거르는 것을 모두 먼저 본다(뒤 단계가 실패해 이름·등번호만 바뀌는 일 없게) */
    if(!e&&noCh)e=setPlayerNo(id,no.value); if(!e&&nmCh)e=setPlayerName(id,nm.value); if(!e&&bdCh)e=cosmSetBd(id,bm.value,bdd.value); if(!e&&boCh)e=cosmSetBody(id,htI.value,wtI.value); if(!e&&hmCh)e=cosmSetHome(id,ar.value,sc.value);
    if(!e&&raceCh){
      if(live.race&&typeof portraitReservePreset==='function')portraitReservePreset(live,true);
      if(race.value){
        live.race=race.value;
        if(typeof portraitReservePreset==='function')portraitReservePreset(live);
      }else delete live.race;
    }
    if(e){ pEditGrab(); UI.pEditErr=e; renderSheet(); return; } UI.pEdit=null; UI.pEditErr=''; UI.pEditD=null; note('선수',`${p.name}${G.players[id]&&p.team!=null?' · '+jno(p)+'번':''} 저장했습니다.`); save(); render(); },
  noTrade(v){ const p=G.players[+v]; if(!p||p.team!==G.user)return; p.noTrade=!p.noTrade; if(p.noTrade&&p.listed){ try{ blockRemove(p.id); }catch(e){ p.listed=false; } } toast(p.noTrade?`${p.name}을(를) 트레이드 불가로 지정했습니다. 다른 구단이 묻지 않습니다.`:`${p.name} 트레이드 불가를 풀었습니다.`); save(); render(); try{ if(UI.sheet!=null)renderSheet(); }catch(e){} },
  ovFiltFold(v,el){ const d=el&&el.closest('details'); if(!d)return; UI.ovFiltOpen=!d.open; setTimeout(()=>{ d.open=UI.ovFiltOpen; },0); }, /* 해외 구단 선수단 검색 옵션 접기(휴대폰, 카페 11-28) */
  corePick(v){ toast(corePick(+v)); save(); render(); }, /* 핵심 유망주 지정(카페 11-28) */
  blkOn(v){ const q=G.players[+v]; if(q&&hasNtc(q)){ toast(`${q.name}은(는) 트레이드 거부권이 있어 매물로 올릴 수 없습니다(${q.ntc}년까지).`); return; } blockAdd(+v,'any'); UI.sheet=null; save(); A.go('trade:block'); },
  blkOff(v){ blockRemove(+v); save(); render(); },
  blkUrg(v){ const p=G.players[+v]; if(p){ p.urgent=!p.urgent; save(); render(); } },
  blkF(v){ UI.blkF=v; render(); },
  mktEdit(v){ const x=(UI._mkt||[])[+v], m=UI.findM; if(!x||m==null)return; const q=G.players[x.give[0]]; UI.trade={tid:x.tid,give:[m],get:[...x.give],cash:0,msg:'시장 가치 조건을 담았습니다. 선수·현금·지명권을 바꿔 제안해 보세요.',seg:q&&q.isP?'pit':'bat',side:'give',sort:'cur'}; A.go('trade:table'); }, /* 시장 가치 조건을 출발점으로 협상(사용자 요청 11-09) */
  blkSwap(v){ const [a,b]=v.split(':').map(Number); const q=G.players[a], m=G.players[b]; if(!q||!m)return; UI.trade={tid:q.team,give:[m.id],get:[q.id],msg:'',seg:q.isP?'pit':'bat',side:'give',sort:'cur'}; A.go('trade:table'); },
  offerMore(v){ UI.blkMsg={id:v,t:offerMore(v)}; save(); render(); },
  offerRevert(v){ UI.blkMsg={id:v,t:offerRevert(v)}; save(); render(); },
  sangmu(v){ UI.milMsgD=G.day; UI.milMsg=sangmuApply(+v)||`${G.players[+v].name} 상무 지원을 마쳤습니다. 합격자는 ${sangmuWave()==='dec'?'10월 15일':'4월 15일'}에 발표됩니다.`; save(); render(); },
  sangmuRec(){ UI.milMsgD=G.day; const ok=sangmuApplyRec(); UI.milMsg=ok.length?`코치 의견대로 ${ok.length}명(${ok.map(id=>G.players[id].name).join(', ')}) 상무 지원을 마쳤습니다. 합격자는 ${sangmuWave()==='dec'?'10월 15일':'4월 15일'}에 발표됩니다.`:'코치가 상무 지원을 권한 선수가 없습니다.'; save(); render(); }, /* cafe 12-15b: bulk apply by staff advice */
  enlist(v){ UI.milMsgD=G.day; UI.milMsg=enlistNow(+v)||`${G.players[+v].name} 현역 입대를 예약했습니다(2주 뒤 입대, 그 전까지 취소 가능).`; save(); render(); },
  sangmuCancel(v){ UI.milMsgD=G.day; UI.milMsg=sangmuCancel(+v)||`${G.players[+v].name} 상무 지원을 취소했습니다.`; save(); render(); },
  enlistCancel(v){ UI.milMsgD=G.day; UI.milMsg=enlistCancel(+v)||`${G.players[+v].name} 입대 예약을 취소했습니다.`; save(); render(); },
  entSort(v){ const [k,c]=String(v).split(':'); UI.entSort=UI.entSort||{bat:'ops',pit:'era'}; UI.entSort[k]=c; render(); },
  reqUp(v){ UI.entMsg={id:+v,t:reqEntry(+v,true)}; save(); render(); },
  sp2Up(v){ const p=G.players[+v]; if(!sp2UpOk(p)){ toast('2군 선발 수업 중인 우리 2군 투수만 바꿀 수 있습니다.'); return; } rpSp2End(p); const t=`${p.name}의 2군 선발 수업을 마쳤습니다(이제 ${p.role==='SP'?'선발':'계투'}로 경쟁합니다). `+reqEntry(p.id,true); UI.entMsg={id:p.id,t}; toast(t); save(); if(UI.sheet!=null)renderSheet(); render(); }, /* cafe 12-18 */
  wishTalk(v){ const [id,k]=String(v).split(':'); UI.entMsg={id:+id,t:callWishTalk(+id,k)}; save(); render(); },
  reqDown(v){ UI.entMsg={id:+v,t:reqEntry(+v,false)}; save(); render(); },
  /* 12-19 player-screen 감독에게 건의: a greyed ask answers with its reason; the rest go through the existing requests */
  askUp(v){ const it=mgrAskItems(G.players[+v]).find(x=>x.a==='askUp'); if(!it||it.off){ toast(it?it.s:'건의할 수 없는 선수입니다.'); return; } const t=reqEntry(+v,true); UI.entMsg={id:+v,t}; toast(t); save(); render(); },
  askDown(v){ const it=mgrAskItems(G.players[+v]).find(x=>x.a==='askDown'); if(!it||it.off){ toast(it?it.s:'건의할 수 없는 선수입니다.'); return; } const t=reqEntry(+v,false); UI.entMsg={id:+v,t}; toast(t); save(); render(); },
  askUse(v){ const it=mgrAskItems(G.players[+v]).find(x=>x.a==='askUse'); if(!it||it.off){ toast(it?it.s:'건의할 수 없는 선수입니다.'); return; } meetOpen('mgr',null,{ask:'use:'+(+v)}); },
  askFm(v){ const it=mgrAskItems(G.players[+v]).find(x=>x.a==='askFm'); if(!it||it.off){ toast(it?it.s:'건의할 수 없는 선수입니다.'); return; } const r=fmAsk(+v); toast(r.t); save(); render(); },
  toYS(v){ UI.entMsg={id:+v,t:toYS(+v)||'육성선수로 돌렸습니다.'}; save(); render(); },
  fromYS(v){ UI.entMsg={id:+v,t:fromYS(+v)||'정식 선수로 등록했습니다.'}; save(); render(); },
  ysSwapPick(v){ const id=+v; UI.ysSwapFor=UI.ysSwapFor===id?null:id; render(); }, /* cafe 12-17: open/close the formal-player list for a swap */
  ysSwap(v){ const [up,dn]=String(v).split(':').map(Number), a=G.players[up], b=G.players[dn]; const r=ysSwapUser(up,dn); UI.entMsg={id:up,t:r||`${a?a.name:'선수'} 정식 등록 · ${b?b.name:'선수'} 육성 전환을 마쳤습니다.`}; if(!r)UI.ysSwapFor=null; save(); render(); },
  ysNow(v){ const r=toYS(+v); if(r)UI.trimMsg=r; save(); render(); },
  blkBatch(){ const ok=[], bad=[]; for(const id of (UI.trimSel||[])){ const q=G.players[id]; if(!q||q.team!==G.user)continue; if(hasNtc(q)){ bad.push(`${q.name}: 트레이드 거부권`); continue; } if(q.foreign){ bad.push(`${q.name}: 외국인 선수는 트레이드 대상이 아님`); continue; } try{ blockAdd(id,'any'); ok.push(q.name); }catch(e){ bad.push(q.name); } } UI.trimMsg=[ok.length?`트레이드 매물로 올림: ${ok.join(', ')} (트레이드 > 매물에서 확인)`:'',...bad].filter(Boolean).join(' / '); save(); render(); }, /* 여러 명 한 번에 매물 등록(커뮤니티 11-12) */
  ysBatch(){ const ids=(UI.trimSel||[]).slice(); const ok=[], bad=[], okIds=new Set(); const L=ids.map(id=>G.players[id]).filter(Boolean); const nm=p=>L.filter(q=>q.name===p.name).length>1?`${p.name}(${posLabel(p)} ${p.age}세)`:p.name; /* QC 12-17: same-name players — clear the selection by id and tell them apart in the result */ for(const id of ids){ const p=G.players[id]; if(!p||p.ys||p.foreign||p.faC||p.sal>100)continue; const r=toYS(id); if(r)bad.push(`${nm(p)}: ${r}`); else { ok.push(nm(p)); okIds.add(id); } } UI.trimSel=(UI.trimSel||[]).filter(id=>!okIds.has(id)); UI.trimMsg=[ok.length?`육성선수로 전환: ${ok.join(', ')}`:'',...bad].filter(Boolean).join(' / '); save(); render(); }, /* 고른 선수 한 번에 육성 전환(커뮤니티 11-12) */
  setPol(v){ const r=setPolicy(v); UI.polMsg=r.msg; save(); render(); },
  rcolPick(id){ rcolPickerOpen(id); },
  colEdit(key){ colEditOpen(key); }, /* shared column editor (54c_col_editor.js) */
  rcolCfg(){ UI.rcolOpen=!UI.rcolOpen; render(); },
  cgSort(v){ UI.cgS=v; render(); }, splP(){ UI.splP=!UI.splP; renderSheet(); }, sprP(){ UI.sprP=!UI.sprP; renderSheet(); },
  dsPick(v){ const id=+v; UI.dsSel=UI.dsSel===id?null:id; render(); }, dsCmp(v){ const id=+v; const p=G.players[id]; UI.pcmp=(UI.pcmp||[]).filter(x=>G.players[x]&&!!G.players[x].isP===!!(p&&p.isP)); const i=UI.pcmp.indexOf(id); if(i>=0)UI.pcmp.splice(i,1); else { if(UI.pcmp.length>=3)UI.pcmp.shift(); UI.pcmp.push(id); } render(); },
  dsSave(v){ const els=document.querySelectorAll('#dsName'); const el=els[els.length-1]; const C=G.dsCharts||[]; const cfg=dsCfg();
    if(v==='over'){
      // A name can be reused in another save or after deleting a chart.
      const c=C.find(x=>x===UI.dsOverChart&&x.name===UI.dsOver); if(c){ Object.assign(c,cfg,{used:(G.dsSeq=(G.dsSeq||0)+1)}); UI.dsCur=c.id; UI.dsCurG=G; save(); toast(`'${c.name}' 차트를 덮어썼습니다.`); } UI.dsOver=UI.dsOverChart=null; UI.dsSaveOn=false; render(); return; }
    const nm=(el&&el.value||'').trim().slice(0,30); if(!nm){ toast('차트 이름을 적어 주세요.'); return; } const match=C.find(x=>x.name===nm); if(match){ UI.dsOver=nm; UI.dsOverChart=match; render(); return; }
    if(C.length>=20){ toast('내 차트는 20개까지입니다. 하나를 지운 뒤 저장해 주세요.'); return; } const seq=(G.dsSeq=(G.dsSeq||0)+1); const c=Object.assign({v:1,id:'c'+seq,name:nm},cfg,{at:G.day,used:seq}); G.dsCharts=C; C.push(c); UI.dsCur=c.id; UI.dsCurG=G; UI.dsOver=UI.dsOverChart=null; UI.dsSaveOn=false; save(); /* 안내 전에 실제 저장 예약: 예약이 있어야 탭 종료 때도 남는다(검수 11-09zg) */ toast(`'${nm}' 차트를 저장했습니다.`); render(); },
  dsOverNo(){ UI.dsOver=UI.dsOverChart=null; render(); },
  dsLoad(v){ const c=(G.dsCharts||[]).find(x=>x.id===v); if(!c)return; UI.dsOver=UI.dsOverChart=null; const g=c.g==='P'?'P':'B'; UI.dsG=g; UI.dsAx=null; UI.dsSel=null; UI.dsCur=c.id; UI.dsCurG=G; c.used=(G.dsSeq=(G.dsSeq||0)+1); UI.dsY=c.sea==='prev'?'prev':null;
    if(!DS_M[g].includes(c.x)||!DS_M[g].includes(c.y)||c.x===c.y){ UI.dsX=null; UI.dsYk=null; toast(`'${c.name}'에 지금 없는 지표가 있어 기본 차트로 엽니다.`); } else { UI.dsX=c.x; UI.dsYk=c.y; }
    UI.dsPos=c.pos||null; UI.dsMin=c.min!=null?+c.min:null; UI.dsLv=c.lv==='퓨처스'?'퓨처스':null; save(); render(); },
  dsDel(v){ if(UI.dsOverChart?.id===v)UI.dsOver=UI.dsOverChart=null; G.dsCharts=(G.dsCharts||[]).filter(x=>x.id!==v); if(UI.dsCur===v)UI.dsCur=null; save(); render(); },
  dsAx(v){ UI.dsAx=v||null; UI.dsX=null; UI.dsYk=null; UI.dsSel=null; render(); },
  dsSaveOpen(){ UI.dsSaveOn=!UI.dsSaveOn; render(); if(UI.dsSaveOn){ const e=document.getElementById('dsName'); if(e)e.focus(); } },
  dsNamesTg(){ UI.dsNames=!UI.dsNames; render(); },
  dsCmpOpen(){ UI.pcSea=UI.dsY==='prev'?'prev':null; UI.pcLvl=UI.dsLv==='퓨처스'?'퓨처스':'1군'; A.pcmpOpen(); }, /* 차트에서 보던 시즌·1/2군 그대로 비교(리뷰 2026-11-01) */
  dsLoosen(){ UI.dsMin=0; UI.dsPos=null; render(); },
  fanLeague(v,el,event){ UI.fanLeague=v; fanReportRender(el,event); },
  fanLeagueYear(v){ UI.fanLeagueYear=+v; render(); },
  fanMapT(v){ UI.fanMapT=+v; UI.fanMapR=null; render(); }, /* 12-16 지역별 팬 */
  fanMapR(v,el,event){ UI.fanMapR=v; fanReportRender(el,event); },
  ggYear(v){ UI.ggY=+v; render(); },
  dsSet(v){ const [k,x]=v.split(':'); if(k==='G'){ UI.dsG=x; UI.dsAx=null; UI.dsX=null; UI.dsYk=null; UI.dsPos=null; UI.dsSel=null; UI.dsMin=null; } else if(k==='Y')UI.dsY=x==='prev'?'prev':null; else if(k==='L')UI.dsLv=x; else if(k==='M')UI.dsMin=+x; render(); },
  pfFocus(v,el){ /* 12-17 포지션 강조: per player; a two-way player's other-side choice also flips the 투수/타자 능력 view (39d twSide) */
    const p=G.players[+el?.dataset.listX]; if(!p)return;
    const side=posHiSides(p).find(s=>posHiList(s).includes(v)); if(v!=='off'&&!side)return;
    UI.pfFocus={id:p.id,k:v};
    if(side&&side!==posHiSide(p))UI.twSide={id:p.id,s:side};
    renderSheet();
  },
  rPairStart(){
    UI.rPair={team:G.user,seg:UI.seg==='pit'?'pit':'bat',ids:[]};render();
  },
  rPairPick(v){
    const s=UI.rPair,p=G.players[+v];
    if(!s||!p||s.team!==G.user||p.team!==G.user)return;
    const i=s.ids.indexOf(p.id);
    if(i>=0)s.ids.splice(i,1);
    else if(s.ids.length<2)s.ids.push(p.id);
    else {toast('선택한 선수 한 명을 먼저 빼 주세요.');return;}
    const list=document.querySelector('.roster-list'), wrap=list?.querySelector('.rpair');
    if(!wrap)return;
    // Leave the current row, keyboard focus and both scroll offsets untouched.
    for(const row of list.querySelectorAll('[data-a="rPairPick"]')){
      const on=s.ids.includes(+row.dataset.v);
      row.setAttribute('aria-pressed',String(on));row.classList.toggle('rpair-on',on);
    }
    wrap.innerHTML=rosterPairControls(s);
  },
  rPairExit(){ UI.rPair=null;render(); },
  rPairCompare(){
    const s=UI.rPair;
    if(!s||s.ids.length!==2||s.team!==G.user||!s.ids.every(id=>G.players[id]?.team===G.user))return;
    UI.pcmp=s.ids.slice();UI.rPair=null;
    UI.pcLvl=UI.rscope==='two'?'퓨처스':'1군';
    UI.pcSea=UI.rsea==='prev'?'prev':null;
    render();A.pcmpOpen();
  },
  pcmpTg(v){ const id=+v; if(!G.players[id])return; UI.pcmp=pcmpIds(); const i=UI.pcmp.indexOf(id); if(i>=0)UI.pcmp.splice(i,1); else { if(UI.pcmp.length>=3)UI.pcmp.shift(); UI.pcmp.push(id); } renderSheet(); },
  pcmpOpen(){ UI.sheet=null; UI.pcmpSh=true; renderSheet(); }, pcmpMine(v){ const p=G.players[+v]; if(!p||G.unemp)return; const role=p.isP?scoutPitchSlot(p,scoutReport(p)):null; const same=q=>q.id!==p.id&&!q.ys&&q.isP===p.isP&&(p.isP?role==null||scoutPitchSlot(q)===role:q.pos===p.pos); const ours=ownedOf(G.user).filter(same).sort((x,y)=>ovr(y)-ovr(x)).slice(0,2); UI.pcmp=[...ours.map(q=>q.id),p.id]; A.pcmpOpen(); }, /* cafe 12-02: compare an outside player with our top two at his position in one click */ pcOpt(v){ const [k,x]=v.split(':'); if(k==='sea')UI.pcSea=x==='prev'?'prev':null; else UI.pcLvl=x; renderSheet(); },
  rvSave(){ const el=document.getElementById('rvName'); const nm=(el&&el.value||'').trim().slice(0,12); if(!nm){ toast('보기 이름을 적어 주세요.'); return; } const pit=UI.seg==='pit'; const U=rvUser(); (U[pit?'pit':'bat']=U[pit?'pit':'bat']||{})[nm]=rcolKeys(pit).slice(); rvUserSave(U); toast(`'${nm}' 보기를 저장했습니다.`); render(); },
  rvUse(v){ const pit=UI.seg==='pit'; const k=pit?'pit':'bat'; const L=(rvUser()[k]||{})[v]; if(!L)return; rcolLoad(); UI.rcols[k]=L.slice(); rcolSave(); UI.rview=UI.rview||{}; UI.rview[k]='u:'+v; render(); },
  rvDel(v){ const k=UI.seg==='pit'?'pit':'bat'; const U=rvUser(); if(U[k])delete U[k][v]; rvUserSave(U); render(); },
  rscope(v){ UI.rscope=v; render(); }, rsea(v){ UI.rsea=v==='cur'?null:v; render(); },
  rcolReset(){ const k=UI.seg==='pit'?'pit':'bat'; rcolLoad(); delete UI.rcols[k]; rcolSave(); render(); },
  sponAcc(v){ toast(sponAccept(+v)); save(); render(); },
  sponG(v){ UI.sponG=v==='all'?null:v; render(); }, /* sponsor-1213 group filter */
  sponRej(v){ toast(sponReject(+v)); save(); render(); },
  sponCnt(v){ const [id,p]=String(v).split(':'); toast(sponCounter(+id,+p)); save(); render(); },
  mvF(v){ const [k,x]=String(v).split(':'); UI.mvf=UI.mvf||{}; if(k==='t')UI.mvf.t=x||null; else UI.mvf.tm=x===''?null:+x; render(); },
  cerOpen(v){ const [y,k]=String(v).split(':'); if(!G.awards||!G.awards[+y]||!awShown(G.awards[+y],k))return toast('아직 발표 전입니다.'); if(G.cerNew&&G.cerNew.y===+y&&G.cerNew.k===k)G.cerNew.seen=true; UI.cer={y:+y,k,i:0,rev:false}; renderSheet(); },
  cerRev(){ if(UI.cer){ UI.cer.rev=true; renderSheet(); } },
  cerNext(){ if(UI.cer){ UI.cer.i++; UI.cer.rev=false; renderSheet(); } },
  cerAll(){ if(UI.cer){ UI.cer.i=99; renderSheet(); } },
  sponPitch(v){ toast(sponPitch(v)); save(); render(); },
  ivOpen(v){ const iv=G.iv; if(!iv||iv.id!==+v)return toast('지난 인터뷰 요청입니다.'); if(iv.done&&!iv.ans.length)return toast('이미 거절한 인터뷰입니다.'); if(iv.exp<G.day&&!iv.done)return toast('기한이 지났습니다.'); UI.ivSh=true; renderSheet(); },
  mdRep(v){ toast(mdSuggest(v)); save(); render(); },
  mdGoal(v){ const t=mdGoalPick(String(v)); if(t)toast(t); save(); render(); },
  ivSkip(v){ if(G.iv&&G.iv.id===+v&&!G.iv.done){ ivSkip(); toast('인터뷰를 거절했습니다. 단장 침묵 기사가 나갑니다.'); save(); render(); } },
  ivAns(v){ ivAnswer(+v); save(); if(G.iv&&G.iv.done){ try{ render(); }catch(e){} } /* 마치면 바로 소식 상태·확인할 소식 수를 갱신(플레이테스트 4 #15) */ renderSheet(); try{ const sh=document.querySelector('#sheet .sheet'), q=document.querySelector('#sheet .iv-q.now,#sheet .iv-end'); if(sh&&q){if(document.documentElement.classList.contains('detail-page-open'))sheetScrollTo(Math.max(0,sheetScrollY()+q.getBoundingClientRect().top-$('#sheet').getBoundingClientRect().top-12));else sh.scrollTop=Math.max(0,q.offsetTop-sh.offsetTop-12);} }catch(e){} }, /* 다시 그리면 창이 맨 위로 튀던 것: 새 질문(또는 끝 안내)이 보이게 */
  gmPlan(v){ const [d,k,x]=String(v).split(':'); toast(gmPlanSet(+d,k||null,x||null)); save(); render(); },
  gmSchR(v){ UI.gmSchR=UI.gmSchR===v?null:v; render(); }, /* 고교 방문: 지역을 고르면 그 지역 학교 버튼이 열린다 */
  gplEdit(){ UI.gplEdit=!UI.gplEdit; UI.gplSel=[]; render(); }, /* 이달 단장 일정 일괄 취소(카페 다다고 11-19) */
  gplPick(v){ const a=+v, L=UI.gplSel=UI.gplSel||[]; const i=L.indexOf(a); if(i>=0)L.splice(i,1); else L.push(a); render(); },
  gplAll(){ const can=gplMonthSpans().filter(s=>gplCanDays(s).length); UI.gplSel=gplPicked(can).length===can.length?[]:can.map(s=>s.a); render(); },
  gplCancel(){ const L=gplPicked(gplMonthSpans()); let n=0; for(const s of L)for(const d of gplCanDays(s)){ gmPlanSet(d,null,null); n++; } UI.gplSel=[]; UI.gplEdit=false; if(n)toast(`단장 일정 ${L.length}건(${n}일)을 취소했습니다.`); save(); render(); },
  gmPlanBulk(v){ const [d,x,m]=String(v).split(':'); toast(gmPlanBulk(+d,x,m)); save(); render(); },
  gplCancel1(v){ const s=gplMonthSpans().find(x=>x.a===+v); if(!s)return; const D=gplCanDays(s); for(const d of D)gmPlanSet(d,null,null); if(D.length)toast(`${gplLong({...s,days:D})} 일정${D.length>1?`(${D.length}일)`:''}을 취소했습니다.`); save(); render(); }, /* 줄마다 취소(카페 11-19) */
  gplScope(v){ UI.gplScope=v==='season'?'season':null; UI.gplSel=[]; render(); }, /* 취소 범위: 이번 달까지 / 시즌 끝까지 */
  gmAuto(v){ const [k,x]=String(v).split(':'); const on=gmAutoSet(k,x); const l=k==='sch'?`${x} 고교 방문`:k==='scout'?`${x} 대회 출장`:`2군 ${x==='home'?'홈 ':''}경기 관전`; const n=on?gmAutoFill():0; toast(on?`${l}을 매주 자동으로 잡습니다.${n?` 앞으로 한 주에 ${n}일을 잡았습니다.`:''}`:`${l} 자동 잡기를 껐습니다. 이미 잡은 일정은 그대로 둡니다.`); save(); render(); }, /* 매주 자동 잡기(카페 11-19) */
  capex(v){ const [k,x]=String(v).split(':'); const r=capexAsk(k,x); toast(r||'공사를 시작했습니다.'); save(); render(); },
  offerAsk(v){ const [id,k]=String(v).split(':'); const o=(G.offers||[]).find(x=>String(x.id)===id); if(!o)return toast('끝난 제안입니다.'); offerAdvise(o,k); save(); render(); },
  offerCounter(v){ const o=(G.offers||[]).find(x=>String(x.id)===String(v)); if(!o)return toast('끝난 제안입니다.'); UI.trade={tid:o.from,give:[...o.get],get:[...o.give],cash:0,msg:'',seg:'bat',side:'give',sort:'cur'}; A.go('trade:table'); },
  champSeen(){ if(G.champNew)G.champNew.seen=true; save(); render(); },
  devPS(){ toast('정규시즌을 끝까지 치르는 중입니다…'); setTimeout(()=>{ const r=devToPostseason(); UI.devMsg=r; save(); render(); toast(r); },60); },
  devSeed(){ const r=devSeedUser(); UI.devMsg=r; save(); render(); toast(r); },
  rcolTg(v){ if(v==='pos')return; const pit=UI.seg==='pit'; const k=pit?'pit':'bat'; const L=rcolRosterOrder(rcolKeys(pit)); const i=L.indexOf(v); if(i>=0){ if(L.length<=1)return; L.splice(i,1); } else L.push(v); rcolLoad()[k]=L; rcolSave(); render(); },
  rcolMv(v){ const pit=UI.seg==='pit'; const k=pit?'pit':'bat'; const [c,d]=v.split(':'); const L=rcolRosterOrder(rcolKeys(pit)); const i=L.indexOf(c), j=i+(+d); if(i<0||j<0||j>=L.length)return; [L[i],L[j]]=[L[j],L[i]]; rcolLoad()[k]=L; rcolSave(); render(); },
  salSort(v){ const c=UI.salSort; UI.salSort={k:v,d:c&&c.k===v?-c.d:(v==='name'?1:-1)}; render(); },
  rstf(v){ UI.rstf=v||'all'; render(); },
  rmil(v){ UI.rmil=v==='hide'?'hide':null; render(); }, /* cafe 12-18: 군 복무 제외 */
  rsort(v){ const k=UI.seg==='pit'?'pit':'bat'; UI.rs=UI.rs||{}; if(!v){UI.rs[k]=null;} else { const c=UI.rs[k]; UI.rs[k]={k:v,dir:c&&c.k===v?-c.dir:-1}; } render(); },
  rpos(v){ UI.rpos=UI.rpos||{bat:'all',pit:'all'}; UI.rpos[UI.seg==='pit'?'pit':'bat']=v; render(); },
  relNow(v){releasePlayer(+v);save();render();},
  autoTrim(){const n=rosterN(G.user)-ROSTER_MAX; trimCands(n).forEach(p=>releasePlayer(p.id)); save(); render();},
  rShowFarm(){
    UI.rscope='all';
    if(UI.rs)UI.rs[UI.seg==='pit'?'pit':'bat']=null;
    render();
    const target=[...document.querySelectorAll('#app .roster-list :is(.rt-section,.grp-h)')].find(e=>e.textContent.startsWith('2군'));
    if(target){
      const sc=target.closest('.ws-scroll')||target.closest('.tw');
      wsTarget(sc,target);
      if(sc)sc.scrollTop-=target.closest('table')?.tHead?.offsetHeight||0;
    }
  },
  depthCards(v){depthCards(v);render();},
  depthJump(v){
    const el=[...document.querySelectorAll('#app [data-wsl]')].find(e=>e.dataset.wsl===v);
    if(!el)return;
    workspaceReveal('[data-wsl="'+el.dataset.wsl+'"]');
    const panel=el.closest('.ws-panel'), deck=panel?.parentElement;
    if(deck?.classList.contains('ws-stack'))wsStackJump(deck,panel);
    else if(el===panel)wsTarget(el.querySelector(':scope > .ws-scroll'));
    else wsTarget(el.closest('.ws-scroll'),el);
  },
  rosterCard(v){
    closeSheets();UI.it=UI.it||{};UI.it.roster='depth';UI.wsTop=String(v||'');
    render();A.depthJump(v);UI.wsTop=null;
  },
  trimOn(){ closeSheets(); /* 열린 등번호 정리 창 등을 닫고 정리 모드로(카페 11-25) */ UI.trimOn=!UI.trimOn; UI.trimHidden=!UI.trimOn; UI.trimSel=[]; UI.trimN=0; render(); if(UI.trimOn)workspaceReveal('.trimc'); },
  trimClose(){ UI.trimOn=false;UI.trimHidden=true;UI.trimSel=[];UI.trimN=0;UI.it=UI.it||{};UI.it.roster='list';UI.tab='roster';UI.rosterTeam=null;closeSheets();render();window.scrollTo(0,0); },
  trimSel(v){ const id=+v, S=UI.trimSel=UI.trimSel||[]; const i=S.indexOf(id); if(i>=0)S.splice(i,1); else S.push(id); render(); },
  trimPot(v){ const n=+v===1?1:2, ids=trimPotIds(n); UI.trimSel=ids; UI.trimMsg=ids.length?`잠재력 ★${n} 이하 ${ids.length}명을 골랐습니다. 카드를 눌러 빼거나 더할 수 있고, '고른 ${ids.length}명 방출'을 눌러 결재해야 방출됩니다.`:`잠재력 ★${n} 이하인 선수가 없습니다.`; render(); }, /* 잠재력 별로 미리 고르기만(카페 11-19). 방출은 relBatch 결재 */
  trimMore(){ UI.trimN=(UI.trimN||10)+10; render(); },
  trimClr(){ UI.trimSel=[]; UI.trimYsSel=[]; render(); },
  trimYsSel(v){ const id=+v, S=UI.trimYsSel=UI.trimYsSel||[]; const i=S.indexOf(id); if(i>=0)S.splice(i,1); else S.push(id); render(); }, /* 정리 모드 육성선수 고르기(카페 11-18) */
  trimYsUp(v){ const p=G.players[+v]; if(p&&ysSwapOffer(p)){ A.player(p.id); UI.ysSwapFor=p.id; UI.ptab='mgmt'; renderSheet(); setTimeout(()=>{ const b=document.querySelector('#sheet .ysw'); if(b)b.scrollIntoView({block:'center'}); },0); return; } /* full roster: open the swap list on the player's 계약 tab (cafe 12-17) */ const r=fromYS(+v); UI.trimMsg=r||`${p?p.name:'선수'}을(를) 정식 선수로 등록했습니다.`; if(!r)UI.trimYsSel=(UI.trimYsSel||[]).filter(id=>id!==+v); save(); render(); },
  ysRelBatch(){ const L=(UI.trimYsSel||[]).map(id=>G.players[id]).filter(p=>p&&p.ys&&p.team===G.user); L.forEach(p=>releasePlayer(p.id)); UI.trimYsSel=[]; UI.trimMsg=L.length?`육성선수 ${L.length}명을 방출했습니다.`:''; save(); render(); },
  relBatch(){ releaseMany(UI.trimSel||[]); UI.trimSel=[]; save(); render(); },
  tpartnerGo(v){UI.trade={tid:+v,give:(UI.trade&&UI.trade.give)||[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'}; A.go('trade:table');},
  lseg(v){ if(v==='find'){ A.go('trade:find'); return; } UI.lseg=lsegFix(v);render();window.scrollTo(0,0);},
  gtab(v){ UI.gtab=v; renderSheet(); },
  pbpGo(v){ const [g,k]=v.split(':').map(Number); UI.pbp={g,k:Math.max(0,k)}; UI.gtab='pbp'; renderSheet(); },
});
