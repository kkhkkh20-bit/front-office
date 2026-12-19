/* 동작(이어서): 소식함·메일·화면 이동·메뉴·진행 */
/* cafe 12-16: the sidebar / bottom-bar entry (data-first) always opens the section's first tab (리그 > 순위 > 순위표, 고교·대학 > 요약), never the sub tab last seen. In-page tabs and back keep their place */
function navFirstTab(v){ UI.it=UI.it||{}; if(v==='league'||v==='league:stand'){ UI.lseg='stand'; delete UI.it.stand; } else if(v==='league:am'){ UI.it.amhub='sum'; UI.amSch=null; UI.amP=null; UI.amRet=null; } }
Object.assign(A,{
  openMail(v){ if(!v)return; const m=ibEntry(v); if(!m||ibSpoiled(m))return; v=m.id; ibRevealMail(m); UI.mailFocus=v; UI.tab='inbox'; closeSheets(); save(); render(); },
  mailJump(v){ if(!v)return;if(UI.cast&&!castPark())A.castClose(true); /* 중계 위에서 다른 화면·진행을 누르면 중계를 닫고 간다(사용자 제보 11-06: 경기 끝난 중계에서 '계속'을 눌러도 화면이 그대로) */  const m=ibEntry(v); if(!m||ibSpoiled(m))return; v=m.id; ibRevealMail(m); UI.ibSel=v; UI._ibToCur=true; UI._ibDay=G.day; if(!ibWide()){ if(!UI.ibOpen)UI.ibY=window.scrollY; UI.ibOpen=v; } UI.tab='inbox'; save(); render(); if(!ibWide())window.scrollTo(0,0); },
  ibBack(){ UI.ibOpen=null; render(); },
  phoneBack(){ UI.backExit=0; foAppBack(); },
  ibMore(){ UI.ibN=(UI.ibN||80)+80; UI._ibLS=0; UI._ibEnd=false; render(); },
  ibDecideGo(){ const m=ibDecideList()[0]; if(!m)return toast('결정할 일이 없습니다.'); UI.mf='default'; const F=G.ibFold; if(F?.[m.day])delete F[m.day]; A.mailJump(m.id); },
  ibUnreadGo(){ const m=ibUnreadOrder()[0]; if(!m)return toast('안 읽은 소식이 없습니다.'); UI.mf='default'; const F=G.ibFold; if(F?.[m.day])delete F[m.day]; A.mailJump(m.id); },
  ibReturn(){ if(!fmOn()&&UI.navH?.includes('inbox'))UI._navSkip=true; const m=ibEntry(UI.fromMail); UI.fromMail=null; UI.tab='inbox'; UI.mf='all'; UI.mfPriority='all'; UI.mfFrom=null; UI.mfUnread=false; if(m){ UI.ibSel=m.id; UI._ibToCur=true; if(!ibWide())UI.ibOpen=m.id; } closeSheets(); render(); },
  inbox(){ UI.fromMail=null; UI.tab='inbox'; UI._ibFirst=true; UI.ibOpen=null; closeSheets(); render(); },
  ibFold(v){ const F=ibFolds(); const d=+v; if(F[d])delete F[d]; else F[d]=true; save(); render(); },
  ibFoldOld(){
    secMenuClose();
    // Match the days used by the visible toggle. Hidden and deleted dates cannot flip its meaning.
    const F=ibFolds(), days=[...new Set(ibList(ibFilterKey()).map(m=>m.day))];
    if(days.some(d=>F[d]))days.forEach(d=>delete F[d]);
    else days.slice(1).forEach(d=>F[d]=true);
    save(); render();
  },
  ibTop(){ const L=document.querySelector('.ibx-list'); if(L)L.scrollTo({top:0,behavior:'smooth'}); },
  ibNeedGo(){ const n=ibNeedList(); if(!n.length)return; UI.mf='default'; A.mailJump(n[0].id); },
  psSel(v){ UI.psSel=v; render(); },
  loanSet(v){ const i=v.indexOf(':'), k=v.slice(0,i), x=v.slice(i+1); UI.loanF=Object.assign({src:'bank',amt:3000,yrs:3},UI.loanF||{}); UI.loanF[k]=k==='src'?x:+x; render(); }, /* 대출 양식(38b_fin_report) */
  spendLoan(){ UI.it=UI.it||{}; UI.it.fin='loan'; A.go('club:fin'); }, /* cash-display 12-12: way out from a construction refusal (38d) */
  loanGo(){ const F=UI.loanF||{src:'bank',amt:3000,yrs:3}; const r=loanTake(G.user,F.src,F.amt,F.yrs); toast(typeof r==='string'?r:`${money(r.amt)}을(를) 빌렸습니다. ${r.y1}시즌 결산부터 ${r.n}년 동안 나눠 갚습니다.`); save(); render(); },
  loanPay(v){ const [id,a]=v.split(':'); const l=loanList(G.user).find(x=>x.id===+id); const r=loanRepay(G.user,+id,a==='all'?(l?l.bal:0):+a); toast(typeof r==='string'?r:'대출을 미리 갚았습니다. 그동안 쌓인 이자는 결산 때 냅니다.'); save(); render(); },
  franSet(v){ toast(franSet(v===''||v==null?null:+v)); save(); render(); }, /* 프랜차이즈 예외 지정(38_finance_tab) */
  itab(v){ if(v!=='roster:list')UI.rPair=null; UI.diagFocus=null; /* 12-19: the depth chart's rank chip marks one 포지션 진단 card until the next tab move */ if(v==='roster:traits')return A.go('cfg:traits'); const [k,t]=v.split(':'); UI.it=UI.it||{}; if(k==='scoutpg'&&t==='am'&&fmOn())return A.go('league:am'); /* owner 12-03: 아마추어 야구 is the 고교·대학 section on PC */ if(k==='mkv'&&t==='sell')return A.go('trade:sell'); if(k==='blkv'&&['off','mine','lg'].includes(t)){ if(t==='mine'){UI.it.tsv='listed';return A.go('trade:sell');} if(t==='lg'){UI.it.mkv='listed';return A.go('trade:market');} return A.go('trade:block'); } UI.it[k]=t; if(k==='roster'&&ROSTER_PAGES.includes(t)&&(UI.rosterTeam==null||UI.rosterTeam===G.user)){ try{ localStorage.setItem(ROSTER_LAST_KEY,t); }catch(e){} } render(); },
  pgGo(v){ const i=v.lastIndexOf(':'); const k=v.slice(0,i), n=+v.slice(i+1); UI.pg=UI.pg||{}; UI.pg[k]=Math.max(0,n); render(); const el=document.querySelector(`[data-pg="${k}"]`); if(el){ for(const s of [el,...el.querySelectorAll('.tw,.ws-scroll,.ws-flow')])if(s.scrollTop)s.scrollTop=0; el.scrollIntoView({block:'start'}); } else window.scrollTo(0,0); }, /* 12-06c: a new page starts at its first row (re-renders now keep the list's inner scroll) */
  blkTg(v,el){ const b=el&&el.closest('.blk'); if(!b)return; UI.blkOpen=!b.classList.contains('open'); b.classList.toggle('open',UI.blkOpen); el.setAttribute('aria-expanded',UI.blkOpen?'true':'false'); }, /* UI audit 12-10: phone warning band is one line; tap shows the whole sentence */
  help(){ const on=!helpOn(); try{ localStorage.setItem('danjang-help',on?'1':'0'); }catch(e){} render(); try{ toast(on?'설명을 화면에 펼쳐 보입니다.':'설명을 접었습니다. 제목 옆 i를 누르면 볼 수 있습니다.'); }catch(e){} },
  nk(v){ UI.nk=v; A.go('club:news'); },
  recGo(v){ const [seg,k]=v.split(':'); UI.lrec=seg; UI.ls=UI.ls||{}; UI.ls[seg]={k,dir:['era','whip','bb9'].includes(k)?1:-1}; A.go('league:rec'); },
  pmgmt(v){ A.player(v); UI.ptab='mgmt'; renderSheet(); },
  mailAct(v){ const [id,i]=v.split(':'); const m=mailById(id); if(!m)return; const a=m.acts[+i]; m.read=true; if(!a)return; if(a.a==='meetOpen'&&a.v==='mgr'&&m.ref!=null&&/약속은 어디 갔습니까/.test(m.subj))a.v=`mgr|use:${m.ref}`; /* 예전 저장의 약속 위반 메일도 그 선수 건의로(카페 11-09) */const status=mailButtonStatus(m,a);if(status){toast(status.text);render();return;} UI.actRes=null; UI.actFail=null; if(a.a==='meetOpen'&&m.subj.includes('감독이 단장실에 들렀습니다'))meetOpen('mgr',null,{visit:true}); else if(a.a==='goWork'&&a.v==='스카우트팀'&&/스카우트 빈자리/.test(m.subj)){ UI.sbHi='gap'; A.goSc('board'); } /* 12-06: the vacancy mail opens the placement board with the empty regions marked */ else if(a&&A[a.a])A[a.a](a.v); else render(); if(UI.actFail&&UI.actRes)try{ toast(UI.actRes); }catch(e){} if(a&&(MAIL_ONCE.test(a.a)||a.a==='pactKeep'||a.a==='tripPlanGo')&&!UI.actFail){ a.done=true; a.res=UI.actRes||'처리했습니다.'; if(a.a==='pactKeep')m.closed=mailEnd('유망주 기회 합의를 유지하기로 했습니다.'); if(a.a==='tripPlanGo')m.closed=mailEnd(a.res); /* 보낸 출장 안 메일은 세 버튼 모두 완료로(리뷰② 11-17) */ if(/^(posReq|fcampSet)/.test(a.a)){ const g=a.a.startsWith('posReq')?/^posReq/:/^fcampSet$/; m.acts.forEach(x=>{ if(g.test(x.a))x.done=x.done||x!==a&&'skip'; }); } save(); render(); } if(UI.tab!=='inbox'){ UI.fromMail=id; render(); } }, /* 소식의 버튼으로 다른 화면에 가면 '소식함으로' 돌아오는 버튼을 띄운다 */
  expGmCancel(){ const r=expGmCancel(); save(); toast(r); render(); }, /* 창단 단장 수락 취소(부임 전까지, 12-12부터 한국시리즈 다음 날) */
  evPick(v){ const [id,i]=v.split(':'); const e=(G.evs||[]).find(x=>x.id===id); if(e?.k==='expProtect'&&+i===0)return expProtectOpen(id); const r=evPick(id,+i); save(); if(e&&!e.done){ if(r)toast(r); render(); return; } /* 고를 수 없는 선택이면 이유만 알린다(검수 11-09z) */ sfx('confirm',.6); if(e&&e.res)toast(e.res.split('\n')[0].slice(0,140)); /* 결정 결과를 바로 알린다(본문도 전부 펼침) */ if(e&&e.k==='agent'&&+i===0&&G.players[e.data.pid]){ A.extNgt(e.data.pid); return; } /* 다년계약 요구를 받아들이면 바로 연장 협상 창을 연다. 열 수 없으면 이유를 알리고 선수 화면만(피드백 11-17 연장) */ if(e&&e.k==='fx'&&+i===0){ const fp=G.players[e.data&&e.data.pid]; UI.ff=Object.assign({t:'yb',r:'all',s:'cur'},UI.ff||{}); UI.ff.t=fp&&fp.foreign==='아시아'?'asia':'yb'; UI.ff.r='all'; A.go('transfer:foreign'); return; } /* 그 선수 종류의 후보 탭으로(플레이 테스트 11-13: 일반 외국인인데 아시아쿼터 탭이 열림) */ if(e&&e.k==='ret'&&/코치 우선 협상/.test((e.opts[+i]||{}).l||'')){ A.go('staff:coach'); return; } /* 은퇴 선수를 코치 후보로: 바로 코치진 계약 화면으로 */ render(); },
  readAll(){ mailAllList().forEach(m=>m.read=true); save(); render(); },
  ibDelRead(){ secMenuClose(); const open=new Set((G.evs||[]).filter(e=>e&&e.mid!=null&&!e.done).map(e=>e.mid)); const del=G.mail.filter(m=>m.read&&!ibMust(m)&&!ibDecide(m)&&!open.has(m.id)); /* cafe 12-14 (owner): delete read mail; decisions and open events stay */
    if(!del.length)return toast('지울 읽은 소식이 없습니다.'); if(typeof confirm==='function'&&!confirm(`읽은 소식 ${del.length}건을 지웁니다. 지운 소식은 되돌릴 수 없습니다.`))return;
    const S=new Set(del.map(m=>m.id)); G.mail=G.mail.filter(m=>!S.has(m.id)); G.stops=(G.stops||[]).filter(m=>!S.has(m.id)); if(S.has(UI.ibSel))UI.ibSel=null; if(S.has(UI.ibOpen))UI.ibOpen=null; if(S.has(UI.mailFocus))UI.mailFocus=null; save(); render(); toast(`읽은 소식 ${del.length}건을 지웠습니다.`); },
  readReference(){
    for(const m of mailAllList())if(!ibSpoiled(m)&&mailImportance(m)==='reference'&&!ibDecide(m))m.read=true;
    save(); render();
  },
  mfPriority(v){ UI.mfPriority=v; UI.ibSel=null; UI.ibOpen=null; UI._ibFirst=true; render(); },
  ibDigestLink(v){
    const m=mailById(v);
    if(!m||ibSpoiled(m))return;
    const pid=m.ref??m.face;
    if(G.players[pid])A.player(pid);
    else{ A.go('cfg:auth'); UI.fromMail=v; render(); }
  },
  mf(v){ UI.mf=v; UI.ibSel=null; UI.ibOpen=null; UI._ibFirst=true; render(); },
  mfFrom(v){ UI.mfFrom=v||null; UI.ibSel=null; UI.ibOpen=null; UI._ibFirst=true; render(); }, mfUnread(){ UI.mfUnread=!UI.mfUnread; UI.ibSel=null; UI.ibOpen=null; UI._ibFirst=true; render(); }, /* 보낸이·읽지 않음 필터(카페 11-19): 화면 상태만 */
  goWork(v){ const g=GW[v]||['home']; A.go(g.join(':')); },
  go(v,el){ if(el?.dataset?.first)navFirstTab(String(v));
    if(v==='league:players'&&el?.classList?.contains('gsearch-all')){ globalSearchClose(false); playerDirectory.reset(); }
    if(v==='club:owner'&&el?.dataset?.ownerBudget){ UI.ownView='main'; if(UI.it)delete UI.it.mg_club_owner; }
    slotPromptClear(); UI.rPair=null; UI.tcPhone=null; UI.clubInspect=null; UI.clubExt=null; UI.clubFrom=[]; v=String(v);if(v==='roster:traits')v='cfg:traits';if(UI.cast&&!castPark())A.castClose(true); /* 중계 위에서 다른 화면·진행을 누르면 중계를 닫고 간다(사용자 제보 11-06: 경기 끝난 중계에서 '계속'을 눌러도 화면이 그대로) */  UI.it=UI.it||{}; if(v==='club:uld'||v==='uld')v='uld:lobby'; /* 예전 자리(구단 › 유저 래더) → 래더 로비(사용자 11-17) */ if(v==='league:news')v='club:news'; if(v==='league:fans')v='club:fans'; if(v==='staff:mil'||v==='roster:mil'){ UI.it.roster='mil'; UI.rosterTeam=null; UI.tab='roster'; closeSheets(); render(); window.scrollTo(0,0); return; } /* cafe 12-15b (디오): A.tab('roster') reset the page to the 선수단 start page, so 병역 관리 from mail/todo opened the list */ /* cafe 12-08: on the roster page tab('roster') meant '정리 종료' and dropped back to the list */ if(v==='club:set'||v==='club:auth')v='cfg:'+v.split(':')[1]; if(v==='train'||v==='train:camp'||v==='train:dev'||v==='train:lead')v='staff:'+(v.split(':')[1]||'camp'); else if(v==='staff:fac'||v==='train:fac'){ UI.it.inv='train'; v='club:inv'; } else if(v==='club:stad'){ UI.it.inv='home'; v='club:inv'; } else if(v==='club:bus'){ UI.it.inv='bus'; v='club:inv'; } if(v==='scout'||v==='scout:draft')v='transfer:draft'; else if(v==='scout:scouts')v='staff:scouts'; else if(v==='scout:intl'){ UI.it=UI.it||{}; UI.it.fview='net'; v='transfer:foreign'; }
    { const [t0,s0]=String(v).split(':'); const par=ALIAS[t0]&&ALIAS[t0][s0]; UI.it=UI.it||{}; if(par){ if(par===s0)delete UI.it['mg_'+t0+'_'+par]; else UI.it['mg_'+t0+'_'+par]=s0; } } /* 묶음 탭 자체로 가면 그 탭의 기본 안쪽 화면(PC 구단 정보는 개요) */
    { const IG={'club:mkt':['club:fin','fin','bud'],'club:cap':['club:fin','fin','lim'] /* 샐러리캡·프랜차이즈 지정 */,'league:abroad':['league:hist','histv','abroad'],'league:teams':['league:stand','stand','map'],'trade:find':['trade:market','mkv','find'],'trade:req':['trade:market','mkv','req'],'transfer:watch':['transfer:foreign','fview','watch'],'transfer:net':['transfer:foreign','fview','net'],'league:find':['trade:market','mkv','find']}; if(IG[v]){ UI.it=UI.it||{}; UI.it[IG[v][1]]=IG[v][2]; v=IG[v][0]; } }
    if(v==='staff:mil')v='roster:mil'; /* cafe 12-07: 병역 관리 lives under 선수단 now; old mail/todo buttons pointed at staff:mil */
    /* Explicit squad shortcuts open our roster. Opponents use lteamRos or their own history entry. */
    if(v==='roster'||v==='roster:list'||v==='roster:plan'||v==='roster:gplan'||v==='roster:mil')UI.rosterTeam=null;
    if(v==='staff:pact'||v==='staff:mreq'){ UI.it=UI.it||{}; UI.it.mgrv='rel'; v='staff:mgr'; }
    if(v==='league:ovs')v='overseas'; if(v==='league:find')v='trade:find'; if(v==='trade:fa')v='transfer:fa'; if(v==='transfer:trade')v='trade:table'; if(v==='transfer:block')v='trade:offers'; const [t,s]=v.split(':'); closeSheets(); UI.tab=t; if(t==='roster'&&s){ UI.it=UI.it||{}; UI.it.roster=s; } else if(v==='roster'&&!G.unemp){ UI.it=UI.it||{}; UI.it.roster=rosterStartSub(); } /* owner 12-19: a bare 선수단 shortcut (home, reviews) opens the start page like the menu, never the last 뎁스 차트 */ if(s){ if(t==='league')UI.lseg=s; else {UI.sub=UI.sub||{}; UI.sub[t]=s;} } render(); window.scrollTo(0,0); },
  sub(v){ A.go(v); },
  cafeGo(){ if(!FEEDBACK_URL)return; try{ window.open(FEEDBACK_URL,'_blank','noopener'); }catch(e){} }, /* owner 12-19: left menu / 전체 메뉴 cafe link */
  menu(){ UI.sheet=null;UI.mail=null;UI.game=null;UI.posSheet=null; UI.menu=true; renderSheet(); },
  ffset(v){ const [k,x]=v.split(':'); UI.ff=Object.assign({t:'yb',r:'all',s:'cur'},UI.ff||{}); UI.ff[k]=x; if(k==='t'){ UI.ff.r='all'; const on=document.querySelector('[data-a="itab"][data-v^="fview:"].on'); if(on)(UI.it=UI.it||{}).fview=on.dataset.v.split(':')[1]; } /* 외국인↔아시아쿼터를 바꿔도 보던 탭(후보·우리 선수 등)을 그대로(카페 11-09b) */ UI.fmsg2=''; render(); },
  setIntl(v){
    if(G.unemp)return;
    const [r,l]=String(v).split(':'), lv=Number(l);
    const before=intlNet(r), why=scNetSet(G.user,r,lv);
    if(why){ toast(why); return; }
    if(before!==lv){
      addLog(`${r==='dom'?'국내':IREG[r].l} 정보망 ${lv}단계 · ${scNetYear()}년 비용 확정`);
      save();
    }
    render();
  },
  tutSkip(){ tutSkip(); save(); render(); },
  hireMgr(v){ const [id,y,c]=v.split(':'); { const blk=mgrHireBlk(mgrCandOf(id)); if(blk){ UI.mgrMsg=blk; toast(blk); render(); return; } } /* 현 감독 경질을 뜻하는 선임은 구단주 동의가 먼저(검수 11-17 #244) */ const err=hireMgr(id,+y,c==='1',UI.mplSel||[]); if(err){ UI.mgrMsg=err; toast(err); render(); return; } UI.mplSel=[]; UI.mgrCandidate=null; UI.confirmFire=false; if(G.mgrPre&&G.mgrPre.id===id)toast('후임 감독 계약 완료: 11월 1일 부임합니다'); save(); render(); const m=G.mgr[G.user]; if(m&&m.id===id&&!m.interim)meetOpen('mgr',null,{first:true}); },
  fireAsk(){ const r=mgrFireAsk(); if(r.k==='ok')UI.confirmFire=true; else { UI.confirmFire=false; try{ toast(r.msg); }catch(e){} } save(); render(); }, fireCancel(){ UI.confirmFire=false; render(); }, /* 감독 경질은 구단주 동의가 먼저(11-12) */
  fireMgr(){ if(!mgrFireOk()){ UI.confirmFire=false; try{ toast('구단주 동의가 있어야 경질할 수 있습니다.'); }catch(e){} render(); return; } fireMgr(); if(G.mcf)G.mcf.fire=null; UI.confirmFire=false; save(); render(); },
  renewMgr(v){ const [y,tid,mid]=String(v||2).split(':'); const r=renewMgr(+y,tid,mid); if(r)toast(r); save(); render(); },
  setPrev(v){ G.med.prev=+v; G.medSet=true; save(); render(); },
  setHosp(v){ const L=setHospital(v); if(L&&L.length)note('의무',`재활 중인 선수 남은 기간: ${L.join(', ')}`); save(); render(); },
  medOk(){ G.medSet=true; save(); render(); },
  talk(v){ const [id,k]=v.split(':'); const r=talk(+id,k); UI.talkMsg={id:+id,msg:r.msg,d:r.d||0,ext:!!r.ext}; save(); render(); },
  ovsSet(v){ const [id,k,sd]=v.split(':'); UI.devOk=false; UI.devMsg=setOvs(+id,k||null,sd||(UI.ovsSd&&UI.ovsSd[id])||undefined); save(); if(UI.sheet!=null)renderSheet(); render(); },
  fallSet(v){ UI.devMsg=setFall(v||null); save(); render(); },
  fallGo(){ UI.it=Object.assign(UI.it||{},{devv:'ovs',ovsMode:'support'}); closeSheets(); A.go('staff:dev'); }, /* 소식·안내의 '가을 교육리그 신청하기': 육성 > 해외연수 > 교육리그·지원으로 바로 */
  listP(v){ listPlayer(+v); save(); render(); },
  tsugGo(v){ const [src,i]=v.split(':'); const s=(src==='k'?UI._tsugK:src==='f'?UI._find:src==='r'?((UI._rec&&UI._rec.list)||[]):UI._tsug||[])[+i]; if(!s||!tsugValid(s)){ UI.deskMsg='상황이 바뀌어 다시 찾아야 합니다.'; UI.deskOk=false; render(); return; }
    const r=proposeTrade(s.tid,s.give,[s.id]); UI.deskMsg=r.msg; UI.deskOk=r.ok; if(r.ok){ sfx('cheer_hit',.5); UI.stamp={fans:(()=>{ try{ return tradeFanLines(); }catch(e){ return []; } })(),msg:r.msg,grade:r.grade}; G.tsug=null; UI.cmpK=null; if(src==='f')UI.findT=null; } save(); render(); },
  tsugEdit(v){ const [src,i]=v.split(':'); const s=(src==='k'?UI._tsugK:src==='f'?UI._find:src==='r'?((UI._rec&&UI._rec.list)||[]):UI._tsug||[])[+i]; if(!s)return; const p=G.players[s.id]; UI.trade={tid:s.tid,give:[...s.give],get:[s.id],msg:'',seg:p&&p.isP?'pit':'bat',side:'give',sort:'cur'}; A.go('trade:table'); },
  tsugMore(){ tradeSuggest(true); UI.deskMsg=null; UI.dealOpen=null; render(); },
  cmpT(v){ if(v!=='')UI.cmpT=+v; UI.cmpSh=true; renderSheet(); return; },
  cmpGo(v){ UI.cmpK=v; A.cmpT(''); },
  cmpK(v){ UI.cmpK=UI.cmpK===v?null:v; render(); },
  keepP(v){ keepPlayer(+v); save(); render(); },
  tab(v,el){ if(el?.dataset?.first)navFirstTab(String(v));
    if(ovgmJob()&&['roster','trade','transfer'].includes(v)){
      UI.ovgmTab={roster:'players',trade:'trade',transfer:'extend'}[v];v='home';
    }else if(v==='home'&&ovgmJob())UI.ovgmTab=ovgmDraftDue()?'draft':'main';
    UI.rPair=null; UI.dcAdd=null; UI.tcPhone=null; UI.clubInspect=null; UI.clubExt=null; UI.clubFrom=[]; if(v==='overseas'){UI.it=UI.it||{};UI.it.ovlv='stand';} if(v==='roster'&&UI.tab==='roster'&&(UI.trimOn||document.querySelector('.trimc')))return A.trimClose();if(UI.cast&&!castPark())A.castClose(true); /* 중계 위에서 다른 화면·진행을 누르면 중계를 닫고 간다(사용자 제보 11-06: 경기 끝난 중계에서 '계속'을 눌러도 화면이 그대로) */ if(v==='inbox'){ A.inbox(); return; } if(v==='train'){ A.go('staff:camp'); return; } if(v==='scout'){ A.go('transfer:draft'); return; } if(v==='roster'){ UI.rosterTeam=null; /* owner 12-07: 경기 운영 has its own side item, so 선수단 leaves it. cafe 12-11 (iPhone): tapping 선수단 while already on a roster page (전력 구성·엔트리, or another club's roster) did nothing; it now always returns to our roster's start page */ if(!G.unemp){ UI.it=UI.it||{}; UI.it.roster=rosterStartSub(); } } UI.tab=v;closeSheets();render();window.scrollTo(0,0);},
  startGo(v){ RT2_OFF++; try{ return A.startGo0(v); }finally{ RT2_OFF--; } }, /* ratings-1213: start world made with the new ratings off (as newGame) */
  startGo0(v){ const m=meta(); const to=UI.newSlot||SLOT_IDS.find(n=>!slotUsed(n,m)); if(UI.newSlot&&(((m.slots[UI.newSlot]||{}).rev||0)!==UI.newSlotRev||slotUsed(UI.newSlot,m)!==UI.newSlotUsed||UI.newSlotStamp!=null&&sbStamp(m.slots[UI.newSlot])!==UI.newSlotStamp)){ UI.slotMsg=`슬롯 ${UI.newSlot}에 다른 탭(창)이 그사이 저장했습니다. 덮어쓰지 않았습니다. 처음 화면에서 슬롯을 다시 고르세요.`; UI.newSlot=null; UI.sstep='main'; render(); window.scrollTo(0,0); return false; } if(!to){ UI.slotMsg=`슬롯 ${SLOTS}개가 모두 찼습니다.`+' 덮어쓸 슬롯의 "덮어쓰고 새 게임"을 먼저 누르세요.'; render(); window.scrollTo(0,0); return false; } UI.newSlotStamp=null; CUR_SLOT=to; slotRevSync(to,m); SLOT_NEW=true; /* 실제 저장 대상도 새 슬롯으로(검수 11-07: 활성 표시만 바뀌고 기존 슬롯을 덮어씀). 활성 슬롯은 첫 저장이 성공할 때 writeSlot이 바꾼다(검수 11-09 #9) */ UI.newSlot=null; UI.slotMsg=''; UI.title=false; UI.sstep='main'; UI.photo26Fresh=true; try{ if(UI.world){ if(UI.rsStart)rsNameSet(); UI.scnPk=UI.world.scnPick||null; G=UI.worldJ?UI.world:JSON.parse(JSON.stringify(UI.world)); UI.world=null; UI.worldJ=false; { const Wn=G.win; delete G.win; if(Wn&&UI.smode==='take'&&!UI.rsStart&&!UI.patchStart){ const rs0=G.realSw; G=Wn; G.realSw=rs0; } } /* winter-start 12-12: 단장 취임 starts in the November world (worldForPick W.win); 창단 드래프트, roster and patch starts keep the January world */ /* Worker 세계는 이미 JSON에서 막 풀어 낸 사본이라 한 번 더 복사하지 않는다(11-21) */ if(UI.smode!=='take'&&UI.fdStr)G.fdStraight=true; const rs=G.realSw; delete G.realSw; delete G.previewTake; delete G.scnPick; const sc=UI.smode==='take'&&UI.scn&&SCN[UI.scn]&&!UI.rsStart&&!UI.patchStart?UI.scn:null; /* scenarios 12-12 */ /* 창단 drops the take-mode rebalance list: its world stays as built */ if(UI.smode==='take'&&rs)realSwApply(rs); if(sc==='league16')scnL16Apply(); /* league16 (12-14): six clubs join before claimTeam, so a new club can be taken */ if(UI.smode==='take'&&UI.shuffleS)newGameShuffle(); const wk=UI.smode==='take'&&!!UI.weakS; if(wk)weakStartApply(+v); const patchOrigin=UI.patchStart?.original; const patchStaff=patchOrigin?patchBeforeClaim(patchOrigin):null; const patchPlayers=patchOrigin?foreignOf(+v).filter(p=>Object.hasOwn(G.patchEdits?.players||{},p.id)):null; if(UI.rsStart)rsClaimTeam(+v,JSON.parse(RS_WORLDS[G.year].j)); else claimTeam(+v,UI.smode==='take'?0:UI.fdPk,ovgmStartPick()?true:hsStartSchool()?'hs':freeStartLv()?'free':false); if(UI.rsStart){UI.rsStart=null;rsClear();} if(patchOrigin){patchClaimPlayers(patchPlayers);patchClaimStaff(patchStaff,patchOrigin);UI.patchStart=null;} if(wk)weakStartAfter(+v); if(sc)scnStart(sc,+v,scnFit(sc,+v,UI.scnPk||undefined)); try{ lgTopBase(lgTopDom()); }catch(e){} try{ ovsWorldStart(); }catch(e){} } /* 미리 보기(구단별 창단 지명 순서)를 계산한 것과 같은 저장 형태에서 시작해야 순서가 똑같다 */ else newGame(+v,UI.smode==='take'?(UI.scn&&SCN[UI.scn]?{real:true,scn:UI.scn}:{real:true,weak:!!UI.weakS,shuffle:!!UI.shuffleS,overseas:!!ovgmStartPick(),...(hsStartSchool()?{hs:hsStartSchool()}:{}),...(freeStartLv()?{free:freeStartLv()}:{})}):null); if(typeof foreign26Prepare==='function')foreign26Prepare(G,true); }finally{UI.photo26Fresh=false;} if(UI.diff==='hard'){ G.cfg=G.cfg||{}; G.cfg.hard=true; } if(UI.diff==='soft'){ G.cfg=G.cfg||{}; G.cfg.soft=true; try{ const tU=team(G.user); if(tU&&!tU.indie&&!G.unemp)tU.cash=Math.round((tU.cash||0)*1.15); }catch(e){} } /* 쉬움: 창단 자금(시작 현금) +15%, 독립구단 제외 */ if(G&&UI.expPace&&UI.expPace!=='base')try{ expPaceSet(UI.expPace,true); }catch(e){} /* 12-07 expansion pace */ if(UI.popTr==='dec'||UI.popTr==='flat'||UI.popTr==='boom')(G.cfg??={}).popTr=UI.popTr; UI.popTr=null; /* 12-11 population trend */ if(G&&UI.staffOff)try{ staffOffSet(false); }catch(e){ console.error(e); } UI.staffOff=null; /* 12-16 staff management off (24n) */ UI.diff=null; UI.sLg=null; UI.hsPick=null; UI.scn=null; UI.scnSel=null; UI.scnPk=null; UI.weakS=false; UI.shuffleS=false; UI.expPace=null; UI.shufflePreview=null; /* 다음 새 게임은 다시 보통에서 시작(사용자 11-21) */ /* 새 게임 난이도 */ if(G){ if(G.startY==null)G.guideY=(G.tut&&G.tut.win)||G.year; /* winter start: the first season is next year */ if(UI.guideNo){ G.cfg=G.cfg||{}; G.cfg.guideOff=true; } if(UI.easy)try{ autoAll(true); }catch(e){} } if(G){ G.auto=G.auto||{}; G.auto.iv??='imp'; } /* cafe 12-14: new games hand routine interviews to the PR team; old saves (no field) stay direct */ /* 진행 방식: 첫 시즌 안내 해·쉬운 진행(반복 업무 위임) */ const tk=UI.smode==='take'; if(G&&!G.unemp)clubLoreStart(tk); if(G&&!tk)G.dr1F={y:G.year}; /* 1년차 신인 드래프트 순번은 고르지 않는다(구단주 11-21): 창단은 창단 지명 순서의 역순, 취임은 지난 시즌 순위의 역순. 예전 저장의 G.dr1은 그대로 */ UI.fdPk=0; UI.fdStr=0; UI.fdTid=null; UI.gpWait=false; if(!tk)fdWelcome(); UI.smode=null; UI.tab='inbox'; UI._ibFirst=true; const svFail=()=>{ try{ toast(`새 게임을 슬롯 ${to}에 저장하지 못했습니다. 기존 세이브의 이어하기는 그대로입니다. ${SAVE_ERR||''}`.trim(),{error:true}); }catch(e){} };
    if(UI._sgQuick){ /* 단장 소개에서 시작(gpStart): 첫 화면을 먼저 그리고 첫 저장(압축 0.5초, 휴대폰 2초)은 그 뒤에 한다. 단장 정보까지 담긴다(구단주 11-21) */ const g0=G; let dn=false; const go=()=>{ if(dn)return; dn=true; if(G===g0&&!saveNow())svFail(); }; try{ requestAnimationFrame(()=>setTimeout(go,0)); }catch(e){} setTimeout(go,400); } else { if(!saveNow())svFail(); render(); } window.scrollTo(0,0); return true;}, /* 소식함이 게임의 중심: 시작하면 소식함 */
  rosterRecovery(){closeSheets();A.go('transfer:free');workspaceReveal('[data-a=signFree]');},
  advStop(){if(UI.advRun)advRunStop(UI.advRun);},
  adv(v,el){ if(UI.advRun){A.advStop();return;}if(ovgmDraftDue())return A.ovgmTask('draft');if(UI.cast){toast('중계를 보는 중입니다. 위의 "나가기"를 누른 뒤 진행하세요.');return;}if(UI.castRet&&UI.castRet.parked){toast('멈춰 둔 중계가 있습니다. "중계 이어 보기"로 마저 보거나 "결과 보기"로 끝낸 뒤 진행하세요.');return;}
    if(el&&!UI._cfmPass){const nd=ibNeedList(),sig=nd.map(m=>m.id).join('|');if(nd.length&&UI._ibJumpSig!==sig){UI._ibJumpSig=sig;UI.mf='default';A.mailJump(nd[nd.length-1].id);toast(`확인할 소식 ${nd.length}건: 가장 오래된 것부터 엽니다. 한 번 더 누르면 그대로 진행합니다`);return;}}
    const nw=Date.now();if(el){if(UI._advT&&nw-UI._advT<450)return;UI._advT=nw;}if(G.res&&!G.live)G.res=null;{const bk=blocker();if(bk){if(el)toast(String(bk));return;}} /* say why instead of silently not advancing (cafe 11-28) */
    const ev0=(G.evs||[]).filter(e=>!e.done&&evStops(e)).length;
    return advRunStart(advanceSteps(v),(paused)=>{if(ovgmDraftDue()){closeSheets();UI.tab='home';UI.ovgmTab='draft';UI.ovgmDTab='board';UI.ovgmDFilter='all';UI.ovgmDRound=null;UI.mail=null;save();render();return;}if(G.dig&&G.dig.games?.length&&!G.dig.mailed){try{digestMail();}catch(e){}G.dig.mailed=true;}if(G.matchAwait&&!paused){A.awaitGo();return;}if(paused)G.matchAwait=null;
      if((G.evs||[]).filter(e=>!e.done&&evStops(e)).length>ev0)sfx('alert',.7);else if(G.res&&G.games[G.res.i]?.res==='승')sfx('cheer_hit',.45);
      if(G.res||G.live){closeSheets();UI.tab='home';UI.mail=null;}else if(G.stops.length){closeSheets();stopsOpen();}else{closeSheets();UI.mail=null;UI.fromMail=null;UI.tab=ovgmJob()?'home':'inbox';UI.mf='default';UI._ibEnd=true;UI.ibSel=null;UI.ibOpen=null;}
      if(G.dig&&G.dig.games?.length&&!G.res&&!G.live)UI.wkres={from:G.dig.from,to:G.dig.to,rk0:G.dig.rk};save();render();window.scrollTo(0,0);},v==='ovNext'&&ovgmJob()?{mode:v,target:ovgmNextDay()}:{mode:v});},
});

/* owner 12-04 (탭 정리): fixed section row actions (01b secRow / secMenuOpen / ovsRow) */
Object.assign(A,{ ovGo(v){ const [k,x]=String(v).split(':'); UI.it=UI.it||{}; if(k==='h'){ UI.it.ovlv='stand'; UI.it.ovlh=x; } else UI.it.ovlv=x; render(); },
  secgo(v,el){ const [tab,s,a,x]=String(v).split('|'); const here=UI.tab===tab&&(!SUBS[tab]||!s||curSub(tab)===s);
    if(!a&&here&&secItems(tab,s)&&secHovPC()&&!(el&&el.closest&&el.closest('.sec-menu,.sec-row2'))){ const b=el&&el.closest?el.closest('button'):null; return secMenuOpen(tab,s,b); } /* the active tab with a ▾ opens its menu */
    secMenuClose(); if(!here){ if(!SUBS[tab]||!s)A.tab(tab); else if(tab==='league'&&UI.tab==='league')A.lseg(s); else A.go(tab+':'+s); } /* 12-05: from another tab (screen search) league pages go through A.go */ if(a&&A[a])A[a](x); },
  secmenu(v,el){ const [tab,s]=String(v).split('|'); if(!secHovPC())return; secMenuOpen(tab,s,el&&el.closest?el.closest('button'):null); },
  castPrefMode(v){ castDefSet('mode',castPace(v)); render(); }, castPrefSpd(v){ const s=+v; if(CAST_SPDS.includes(s)){ castDefSet('spd',s); UI.castSpd=s; } render(); }, /* 설정 > 관전 기본값 (12-15b, per device) */
  rosterStart(v){ try{ localStorage.setItem(ROSTER_START_KEY,ROSTER_START_OPTS.some(x=>x[0]===v)?v:'list'); }catch(e){} render(); }, /* 설정 > 선수단 첫 화면 (12-06, per device) */
  moneyView(v){ moneyRealSet(v==='real'); render(); }, /* 설정 › 금액 표시 (owner 12-11, per device, display only) */
  foSkinChoose,foSkinTone,foSkinFromTeam,foRatingChoose,foButtonsChoose,
  cfgLayout:setCfgLayout,
  moneyCfg(){
    UI.it=Object.assign(UI.it||{},{setg:fmOn()||cfgLegacy()?'view':'menu'});
    A.go('cfg:set');
    document.querySelector('.cfg-hub [data-a="moneyView"]')?.closest('.card')?.scrollIntoView({block:'nearest'});
  },
  foWallChoose:foBackground.choose,foWallPick:foBackground.pick,foWallDelete:foBackground.remove,
  foWallFit:foBackground.fit,foWallReset:foBackground.reset,foWallPreview:foBackground.preview,
  tabStyle(v){ try{ localStorage.setItem(TAB_STYLE_KEY,v==='fold'?'fold':'flat'); }catch(e){} secMenuClose(); render(); }, /* 설정 › 상위 탭 보기 (owner 12-06, per device) */
  secsel(v){ const [a,x]=String(v).split('|'); if(A[a])A[a](x); } });
Object.assign(A,{ ibOpts(v,el){ const b=el&&el.closest?el.closest('button'):null; menuShow(b,ibOptItems()); } }); /* 소식함 옵션 ▾ (owner 12-04) */
Object.assign(A,{ /* folder tabs (01b SEC_FOLD, owner 12-04) */
  secfold(v,el){ const [key,i]=String(v).split('|'), def=SEC_FOLD[key]&&SEC_FOLD[key](), x=def&&def[+i]; if(!x)return; const a=UI._foldAct||{}, b=el&&el.closest?el.closest('button'):null;
    if(a.key===key&&a.i===+i&&!(el&&el.closest&&el.closest('.sec-menu')))return secHovPC()?foldMenu(key,+i,b):undefined; /* owner 12-05: phones show the pages in the second row; no duplicate ▾ menu */ const mem=foldMembers(x); const j=Math.min(mem.length-1,Math.max(0,((UI._foldLast||{})[key+'|'+i])??0)); A.secgo(refEnc(mem[j]),null); },
  secfoldm(v,el){ const [key,i]=String(v).split('|'); if(!secHovPC())return A.secfold(v,null); foldMenu(key,+i,el&&el.closest?el.closest('button'):null); } });
Object.assign(A,{ rkDev(v){ A.player(+v); UI.ptab='dev'; renderSheet(); }, rkHide(){ G.rkHide=G.year; render(); }, schRename(v){ A.edrOpen('sch'); if(UI.edr&&UI.edr.v==='sch'){ UI.edr.sch=String(v); renderSheet(); } } }); /* cafe 12-17: school page → editor school-name page with that school picked */ /* cafe 12-16: inbox rookie card → the player's 육성 tab */
