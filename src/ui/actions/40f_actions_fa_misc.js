/* 동작(이어서): FA·보상·보호 명단·기타 */
Object.assign(A,{
  faPhoneView(){ UI.faPhoneDetail=!UI.faPhoneDetail; render(); },
  faSel(v){
    UI.faSel=UI.faSel===+v?null:+v; UI.offer=null; render();
    const market=document.querySelector('.fa-phone-market');
    const room=document.querySelector('.faroom');
    if(!market){if(UI.faSel&&room)room.scrollIntoView({block:'start'});return;}
    const deck=market.closest('.ws-stack.ws-scroll');
    const target=UI.faSel?room:market.querySelector(`[data-rowtap][data-v="${+v}"]`);
    if(deck){
      if(deck._wsJ)deck._wsJ.stop(true);
      wsTarget(deck,target||market);
      // Leave the sticky comparison header above the returning player.
      if(!UI.faSel&&target)deck.scrollTop-=market.querySelector('thead')?.offsetHeight||0;
    }
  },
  faPos(v){ UI.faPos=v; render(); }, faPP(v){ UI.faPP=v; render(); },
  agSel(v){ UI.agSel=+v; if(UI.tab==='transfer'&&curSub('transfer')==='agents'){ render(); return; } A.go('transfer:agents'); }, /* 에이전트 명단에서 담당자 고르기 */
  agPitchOk(v){ const r=agPitchOk(+v); note('FA',r); UI.faMsg={id:+v,t:r}; save(); render(); },
  faFinalKeep(v){const [raw,rev]=String(v).split(':'),id=+raw,r=faFinalAnswer(id,'keep',+(rev??0));UI.faMsg={id,t:r};note('FA',r);save();render();},
  faFinalDrop(v){const [raw,rev]=String(v).split(':'),id=+raw,r=faFinalAnswer(id,'drop',+(rev??0));UI.faMsg={id,t:r};note('FA',r);save();render();},
  faLLDrop(v){const s=String(v),id=+(s.split(':')[0]),r=faLastLookDrop(id,s);UI.faMsg={id,t:r};note('FA',r);save();render();},
  faLL(v){ const s=String(v),id=+(s.split(':')[0]),r=agLastLook(id,s); note('FA',r); UI.faMsg={id,t:r}; save(); render(); },
  faMatch(v){ const id=+v; const o=agMatchOffer(id); UI.faSel=id; if(!o){ UI.faMsg={id,t:'맞출 다른 구단 제안이 없습니다.'}; A.go('transfer:fa'); return; } const r=faNegotiate(id,o); UI.faMsg={id,t:r.msg}; save(); A.go('transfer:fa'); },
  faOpen(v){ UI.faSel=+v; UI.offer=null; A.go('transfer:fa'); },
  faInt(v){ const id=+v, t=faRzInt(id); UI.faSel=id; UI.faMsg={id,t}; save(); A.go('transfer:fa'); },
  faBid(v){ const id=+v, r=faRzAct(id,'open'); UI.faSel=id; UI.faMsg={id,t:r.msg}; save(); A.go('transfer:fa'); },
  faRaise(v){ const id=+v, r=faRzAct(id,'raise'); UI.faSel=id; UI.faMsg={id,t:r.msg}; save(); A.go('transfer:fa'); },
  faQuit(v){ const id=+v, t=faRzQuit(id); UI.faSel=id; UI.faMsg={id,t}; UI.offer=null; save(); A.go('transfer:fa'); },
  sntYes(v){ toast(sntAnswer(+v,true)); save(); render(); }, sntNo(v){ toast(sntAnswer(+v,false)); save(); render(); }, /* sign-and-trade mail (09c) */
  sntReq(v){ const r=sntAsk(+v); UI.faMsg={id:+v,t:r.msg}; toast(r.msg); save(); render(); },
  myRos(){ UI.myRos=true; renderSheet(); },
  csort(v){ UI.csort=v; render(); },
  protTog(v){ const [cid,pid]=String(v).split(':'); const c=(G.comp||[]).find(x=>x.id===cid); if(!c)return; const L=protOf(c), i=L.indexOf(+pid); if(i>=0)L.splice(i,1); else L.push(+pid); render(); }, /* 명단은 카드별(검수 11-09r) */
  protAuto(v){ const [cid,k]=String(v).split(':'); const c=(G.comp||[]).find(x=>x.id===cid); if(!c)return; protOf(c); UI.prot[c.id]=k==='ovr'?protByOvr(c):aiProtect(G.user,COMP[c.grade].prot,compWinter(c)); render(); },
  protSubmit(v){ if(G.unemp){ toast('지금은 맡은 구단이 없습니다.'); return; } const c=(G.comp||[]).find(x=>x.id===v); if(!c)return; const g=COMP[c.grade]; const ids=protOf(c); if(ids.length>g.prot)return; const r=compSubmit(v,ids); if(c.stage==='protect'){ toast(r); render(); return; } /* 제출이 안 됐으면 완료 도장 대신 안내만(검수 11-08) */ delete UI.prot[c.id]; UI.stamp={title:'보호명단 제출',msg:r}; save(); render(); },
  cpOpt(v){ const [k,x]=String(v).split(':'); UI['cp'+k]=x; render(); },
  cpPos(v){ UI.cpPos=v||'all'; render(); }, /* 구단 프로필 선수단 포지션 칩 */
  protOpt(v){ const [k,x]=String(v).split(':'); UI[k==='s'?'prS':'prF']=x; render(); }, /* 보호명단 정렬·필터 칩 */ /* 보상선수 후보 정렬·필터 칩 */
  compPick(v){ if(G.unemp){ toast('지금은 맡은 구단이 없습니다.'); return; } /* 야인은 전 구단 보상선수를 고를 수 없다 */ const [id,pid]=v.split(':'); const c=(G.comp||[]).find(x=>x.id===id); if(!c||c.stage!=='pick'||c.from!==G.user)return; if(+pid&&!compCands(c).some(q=>q.id===+pid)){ toast('지명할 수 없는 선수입니다(보호선수이거나 소속이 바뀜).'); return; } const check=compPickCheck(c,+pid||null); if(!check.ok){ toast(check.msg); render(); return; } if(!compResolve(c,+pid||null)||c.stage!=='done'||(+pid&&G.players[+pid].team!==G.user)){ toast('지명하지 못했습니다. 보호 대상이거나 지명할 수 없는 선수입니다.'); render(); return; } /* 실제로 끝났을 때만 완료 화면(검수 11-06) */ UI.stamp={title:+pid?'보상선수 지명':'보상금 선택',msg:+pid?`${G.players[+pid].name}을(를) 보상선수로 데려옵니다. 보상금 ${money(c.cash)}.`:`선수 대신 보상금 ${money(c.cash)}을(를) 받습니다.`}; save(); render(); },
  cmode(v){ UI.cmode=v; UI.it=UI.it||{}; UI.it.coach=v==='other'?'po':'mk'; UI.poachMsg=null; render(); },
  poach(v){ const [t,k,to]=v.split(':'); UI.poachMsg=poachCoach(+t,k,to); note('감독',UI.poachMsg); save(); render(); },
  mgrDir(v){ const [k,on]=v.split(':'); UI.dirMsg=setMgrDir(k,on==='1'); note('감독',UI.dirMsg); save(); render(); },
  spRotationSize(v,el){ if(UI.advRun){ if(el)el.value=String(spRotationSize(G.user)); toast('진행을 먼저 멈춰 주세요.'); return; } const msg=setSpRotationSize(+v); note('감독',msg); save(); render(); },
  pitchArg(v){ const st=UI.pitch; if(!st)return; const i=st.args.indexOf(v); if(i>=0)st.args.splice(i,1); else { st.args.push(v); if(st.args.length>2)st.args.shift(); } renderSheet(); },
  pitchCmt(v){ const st=UI.pitch; if(!st)return; const i=st.cmts.indexOf(v); if(i>=0)st.cmts.splice(i,1); else st.cmts.push(v); renderSheet(); },
  pitchGo(v){
    const st=UI.pitch,prev=G.grants?.[0];
    const r=ownerPitch(+v,st?st.args:[],st?st.cmts:[]),g=G.grants?.[0];
    UI.pitchMsg={id:+v,t:g!==prev&&g?.mgrPoints?G.mgr[G.user].name+' 감독과 함께 보고했습니다. '+r:r};
    save();renderSheet();
  },
  owWhy(v){ const S=UI.ow=UI.ow||{}; S.k=S.k===v?null:v; S.amt=null; S.pid=null; S.res=null; render(); }, owAmt(v){ UI.ow.amt=+v; UI.ow.res=null; render(); }, owPid(v){ UI.ow.pid=+v; UI.ow.res=null; render(); },
  owGo(){
    const S=UI.ow;if(!S||!S.k)return;
    const prev=G.grants?.[0],r=ownerAskWhy(S.k,S.amt,S.pid),g=G.grants?.[0];
    S.res={ok:r.ok,said:r.said,msg:r.msg};
    // An extra FA disappears from the shortlist when the opinion is spent.
    // Anchor the reply to the actual request before rebuilding the picker.
    if(g!==prev&&g?.mgrPoints){
      S.res.joint=g;S.res.manager=G.mgr[G.user].name;
      S.k=S.pid=S.amt=null;
    }
    note('구단주',r.msg);save();render();
    if(S.res?.joint)requestAnimationFrame(()=>document.querySelector('.ow-joint')?.scrollIntoView({block:'nearest'}));
  },
  ownAsk(v){ const [k,x]=v.split(':'); let r; if(k==='gen')r=ownerAsk(+x,null); else if(k==='fa'){ const p=G.players[+x]; r=ownerAsk(p.ask.annual,{k:'fa',pid:+x}); } else { const p=G.players[+x]; r=ownerAsk(round5(Math.max(500,p.sal*.6)),{k:'frep',pid:+x}); } UI.ownMsg=r; note('구단주',r); save(); render(); },
  featF(v){ UI.ftf=v; render(); },
  atM(v){ UI.atv=Object.assign(UI.atv||{},{m:v,n:20}); render(); }, atP(v){ UI.atv=Object.assign(UI.atv||{},{p:v,k:'war',n:20}); render(); }, atK(v){ UI.atv=Object.assign(UI.atv||{},{k:v,n:20}); render(); }, atF(v){ UI.atv=Object.assign(UI.atv||{},{f:v,n:20}); render(); }, atT(v){ UI.atv=Object.assign(UI.atv||{},{t:v,n:20}); render(); }, atMore(){ UI.atv=Object.assign(UI.atv||{},{n:50}); render(); }, /* 통산·단일 시즌 기록 순위(27_history allTimeView) */
  retF(v){ UI.retv=Object.assign(UI.retv||{},{f:v,n:100}); render(); }, retT(v){ UI.retv=Object.assign(UI.retv||{},{t:v,n:100}); render(); }, retP(v){ UI.retv=Object.assign(UI.retv||{},{p:v,n:100}); render(); }, retS(v){ UI.retv=Object.assign(UI.retv||{},{s:v,n:100}); render(); }, retMore(){ UI.retv=Object.assign(UI.retv||{},{n:((UI.retv||{}).n||100)+100}); render(); }, /* 은퇴 선수 탭(27_history retiredView) */
  abf(v){ UI.abf=v; render(); },
  fwatch(v){ UI.fmsg2=null; const r=fwatchToggle(+v); UI.fwMsg=r; save(); render(); if(r&&typeof toast==='function')toast(r,watchFullAct(r)); }, /* 후보 줄 '관찰' 단추(카페 11-17)도 결과를 바로 알린다 */
  featY(v){ UI.fy=v==='all'?'all':+v; render(); },
  retWar(v){ G.cfg=G.cfg||{}; G.cfg.retWar=+v; save(); render(); },
  goalTalk(v){ const r=goalTalk(v); if(r)toast(r); save(); render(); },
  ivFolNow(){ if(G.iv&&G.iv.k==='follow'&&!G.iv.done){ ivAuto(); toast('홍보팀이 후속 질문에 대신 답했습니다.'); save(); try{ renderSheet(); }catch(e){} render(); } },
  jobOfferCfg(v){ jobMuteSet(v==='0'); save(); render(); }, /* 설정 › 진행 › 다른 구단 단장 제의 받기 (owner 12-12) */
  jobMute(){ jobMuteSet(true); toast('앞으로 다른 구단 단장 제의를 받지 않습니다. 설정 › 진행에서 다시 켤 수 있습니다.'); save(); render(); },
  psNoCast(v){ G.cfg=G.cfg||{}; G.cfg.psNoCast=v==='1'; save(); render(); },
  ivFolDel(v){ G.cfg=G.cfg||{}; G.cfg.ivFolDel=v==='1'; if(v==='1'&&G.iv&&G.iv.k==='follow'&&!G.iv.done)ivAuto(); save(); render(); try{ if(UI.sheet!=null)renderSheet(); }catch(e){} },
  actMode(v){ try{ localStorage.setItem(ACT_MODE_KEY,v==='compact'?'compact':'all'); }catch(e){} render(); if(UI.sheet!=null)try{ renderSheet(); }catch(e){} }, /* 선수 화면 버튼 표시(기기마다) */
  ratScale(v){ G.cfg=G.cfg||{}; G.cfg.scale=v==='2080'?'2080':'100'; save(); render(); if(UI.sheet!=null)try{ renderSheet(); }catch(e){} }, /* 능력치 표기 */
  obCer(v){ const ob=obOf(v); if(!ob)return; const r=obLateCer(ob.id); save(); toast(r); render(); },
  obAct(v){ const [id,k]=v.split(':'); const ob=obOf(id); if(!ob)return;
    if(k!=='mgr'&&obcAway(ob)){ toast('야구를 떠나 있어 지금은 영입할 수 없습니다.',{error:true}); render(); return; } /* 33c: same pool rule as AI clubs */
    if(k==='front'){
      const why=obFrontWhy(ob);
      if(why){ toast('프런트에 영입할 수 없습니다. '+why,{error:true}); render(); return; }
    }
    G.obFace=G.obFace||{};
    if(k==='coach'){ let c=(G.cmarket||[]).find(x=>x.ob===id); if(!c){ c=obCoach(ob); G.cmarket.unshift(c); } UI.crole=c.role; UI.smkK='coach'; UI.smkSrc='free'; A.go('staff:smkt'); return; }
    if(k==='mgr'){ if(!(G.mmarket||[]).some(m=>m.ob===id))G.mmarket.unshift(obMgr(ob)); A.go('staff:mgr'); return; }
    if(k==='scout'){ if(scCount()>=scoutMax())return; const s=(G.scoutMarket||[]).find(x=>x.ob===id)||obScout(ob); G.scoutMarket=(G.scoutMarket||[]).filter(x=>x.ob!==id); s.since=G.day; G.scouts.push(s); staffHistory('scout',s,'선임',G.user,'OB 출신 영입 · 연 '+money(s.sal)); obHireBonus(id,'스카우트'); addLog(`OB ${ob.name}을(를) 스카우트로 영입했습니다.`); save(); render(); return; }
    if(k==='front'){ ob.alt={k:'front',tid:G.user,t:`${tshort(G.user)} 프런트`}; ob.bond+=5; obHireBonus(id,'프런트'); if(typeof frtOn==='function'&&frtOn()){ addLog(`OB ${ob.name}이(가) 우리 프런트 부서 후보에 올랐습니다.`); save(); toast(`${ob.name}을(를) 프런트 후보에 올렸습니다. 부서의 팀장·팀원 교체에서 자리를 정해 주세요.`); A.go('staff:front'); return; } /* cafe 12-14: the OB front path only set a label; with front departments the OB joins as a seat candidate (frtObCands) */ addLog(`OB ${ob.name}이(가) 우리 프런트에 합류했습니다.`); save(); render(); } },
  reroll(){ UI.world=null; render(); },
  psTab(v){ UI.psTab=v; renderSheet(); }, /* 인물 카드 구역 탭(UI 3단계 3-0) */
  tsTab(v){ UI.tsTab=v; renderSheet(); }, /* 구단 정보 창 구역 탭(UI 3단계 3-0) */
  ownerBudgetMove(){
    if(G.unemp)return;
    const from=document.getElementById('ownerMoveFrom'), to=document.getElementById('ownerMoveTo'), amount=document.getElementById('ownerMoveAmount');
    const why=ownerTransfer(G.user,from?.value,to?.value,Math.round((amount?.valueAsNumber??NaN)*100));
    if(why){ toast(why); return; }
    save(); render(); toast(team(G.user).indie?'예산을 옮겼습니다.':'구단주가 예산 전용을 승인했습니다.');
  },
  ownView(v){ UI.ownView=v; render(); }, ownGo(v){ UI.it=UI.it||{}; if(v==='rel')UI.it.mg_club_owner='rel'; else { delete UI.it.mg_club_owner; UI.ownView=v==='rec'?'rec':'main'; } render(); }, /* owner 12-04: 구단주 세 칸 한 줄 */ /* 구단주 화면 구역(UI 3단계 3-0) */
  person(v,el){ peopleCapture(v,el);UI.sheet=null; UI.person=v; UI.personMsg=null; UI.teamSh=null; renderSheet(); }, /* 선수 정보 안의 인물 링크(11-09r)와 구단 정보 창의 감독·코치(카페 11-09c)도 인물 창으로 */
  peopleStep(v){peopleStep(v);},
  relGo(v){ peopleCapture(v);const [a,id]=relKey({k:v}); UI.relK=v; A[a](id); }, /* 관계도 인물·선수 이전/다음(카페 11-10) */
  gmCall(v){ const r=gmContact(+v,'call'); UI.gmRes={t:+v,m:r.msg,ok:r.ok}; UI.personMsg=r.msg; if(r.ok)sfx('confirm',.5); save(); render(); },
  gmMeal(v){ const r=gmContact(+v,'meal'); UI.gmRes={t:+v,m:r.msg,ok:r.ok}; UI.personMsg=r.msg; if(r.ok)sfx('confirm',.5); save(); render(); },
  findMore(v){ UI.findMore=v?v==='open':!UI.findMore; render(); }, /* owner 12-05: trade-finder detail filters */
  findT(v){ UI.findT=v===''?null:+v; UI.deskMsg=null; A.go('trade:find'); },
  findMine(v){ UI.findM=v===''?null:+v; UI.deskMsg=null; UI.it=UI.it||{}; UI.it.tsv='value'; A.go('trade:sell'); }, /* 가치 보기는 '보낼 선수' 탭에서 바로 결과를(플레이 테스트 11-13: 선수 검색 탭으로 튕겼다) */
  findPos(v){ UI.findPos=v; render(); },
  gmFix(v){ UI.findPos=v; UI.findT=null; UI.castRet=null; delete G.castHold; if(UI.cast){ UI.cast.play=false; CT.tok++; CT.run=false; UI.cast=null; } A.go('trade:find'); spoilFlush(); },
  watchOff(v){ const id=+v; G.shortlist=(G.shortlist||[]).filter(x=>x!==id); G.pwatch=(G.pwatch||[]).filter(x=>x!==id); try{ if(amFollowing(G.user,id))amUserFollow(id,false); }catch(e){} toast('관심 선수에서 뺐습니다.'); save(); render(); renderSheet(); }, /* own player (cafe 12-16): clear a 관심 mark from before he joined */
  pwatch(v){ pwatchToggle(+v); save(); const c=UI.cast; if(c&&G.games[c.g]){ cSide(G.games[c.g],c.k); } else { render(); renderSheet(); } },
  mktGo(v){ const x=(UI._mkt||[])[+v]; const m=UI.findM; if(!x||m==null)return; const r=proposeTrade(x.tid,[m],x.give); UI.deskMsg=r.msg; UI.deskOk=r.ok; if(r.ok){ UI.stamp={fans:(()=>{ try{ return tradeFanLines(); }catch(e){ return []; } })(),msg:r.msg,grade:r.grade}; sfx('cheer_hit',.5); UI.findM=null; G.tsug=null; } save(); render(); },
  jobYes(v){ { const j=jobGet(v); if(jobIvNeed(j)){ UI.cfm=null; UI.gmIv={id:j.id,ans:[]}; gmIvRender(); return; } } /* 12-16: the owner interviews first (71c_gm_jobs) */ const r=jobAnswer(v,true); UI.tab='home'; closeSheets(); UI.calSel=null; UI.calTgt=null; UI.calYM=null; UI.mail=null; UI.game=null; /* 옛 구단 화면 상태(달력 선택·열린 경기)를 남기지 않는다 */ UI.gmMsg=r; save(); render(); window.scrollTo(0,0); },
  jobNo(v){ jobAnswer(v,false); save(); render(); },
  toTrade(v,el){const p=G.players[+v]; if(UI.trade.tid!==p.team)UI.trade={tid:p.team,give:UI.trade.give||[],get:[],msg:'',sort:UI.trade.sort||'cur'}; else if(el&&el.closest&&el.closest('.bk-c'))UI.trade.get=[]; /* 매물 목록에서 누르면 새로 시작 */ if(!UI.trade.get.includes(p.id))UI.trade.get.push(p.id); UI.trade.seg=p.isP?'pit':'bat'; UI.trade.side='give'; UI.trade.msg=''; closeSheets(); A.go('trade:table');},
  toTradeGive(v){const p=G.players[+v]; if(p&&hasNtc(p))toast(`${p.name}은(는) 트레이드 거부권이 있습니다(${p.ntc}년까지). 상대 구단을 고른 뒤 선수에게 동의를 구해야 보낼 수 있습니다.`); if(!UI.trade.give.includes(p.id))UI.trade.give.push(p.id);UI.trade.seg=p.isP?'pit':'bat';UI.trade.side='get';closeSheets(); A.go('trade:table');},
  anF(v){ UI.anF=v; render(); }, medF(v){ UI.medF=v; render(); },
  ctF(v){ UI.ctF=v; render(); },
  signFree(v){ const r=signFree(+v); if(r){ if(UI._cfmPass)UI._cfmWhy=r; try{ toast(r); }catch(e){} } save(); render(); },
  trySign(v){ const [id,ys,quoted,qc]=String(v).split(':'), p=G.players[+id], developing=ys==='1', c=p?tryCost(p,developing,G.user):null; /* QC 12-18 #1/#2: the quoted salary and compensation are the club's own price */ const changed=p&&!tryWhy(p,G.user,developing)&&((quoted!=null&&Number.isFinite(+quoted)&&+quoted!==c.sal)||(qc!=null&&Number.isFinite(+qc)&&+qc!==c.comp)); const r=changed?'요구 연봉 또는 보상금이 달라졌습니다. 새 금액을 확인한 뒤 다시 계약해 주세요.':trySign(+id,G.user,developing); if(r&&UI._cfmPass)UI._cfmWhy=r; try{ toast(r||'계약했습니다.'); }catch(e){} save(); render(); },
  tryF(v){ UI.tryF=v; render(); },
  scF(v){ UI.scF=v; render(); },
  hireScout(v){ const [sid,rz]=String(v).split(':'); const res=stOffer('sc',sid,+rz||0); toast(res.msg); save(); render(); }, /* 명단 반영·기록은 stOffer가 한다(화면에서 넣다가 빠뜨려 후보가 사라졌다, 카페 11-15) */
  fireScout(v){ scoutFire(v); save();render();},
  signF(v){const p=G.players[+v]; const err=foreignCheck(G.user,p); if(err){UI.fmsg=err;renderSheet();return;} signForeign(G.user,p.id); UI.sheet=null; save(); render();},
  offA(v,el){UI.offer={id:+v,annual:+el.value,years:(UI.offer&&UI.offer.id===+v?UI.offer.years:(G.fa.offers[+v]||G.players[+v].ask).years)};
    const a=document.getElementById('offAv'), t=document.getElementById('offTot'); if(a)a.textContent=money(UI.offer.annual); if(t)t.textContent='총액 '+money(UI.offer.annual*UI.offer.years);},
  offY(v){const [id,y]=v.split(':').map(Number);const base=UI.offer&&UI.offer.id===id?UI.offer:(G.fa.offers[id]||G.players[id].ask);UI.offer={id,annual:base.annual,years:y};render();},
  offer(v){const id=+v;const o=UI.offer&&UI.offer.id===id?UI.offer:(G.fa.offers[id]||G.players[id].ask); if(faOutBlocked(G.user,G.players[id])){ UI.faMsg={id,t:`이번 겨울 다른 구단 FA는 ${faCapN()}명까지만 영입할 수 있습니다(${ASSOC.s} 규약 제173조).`}; render(); return; } if(G.day<G.fa.openDay){G.fa.offers[id]={annual:o.annual,years:o.years}; UI.faMsg={id,t:dmd(G.fa.openDay)+' 협상이 열리면 에이전트가 답합니다.'};} else { const r=faNegotiate(id,{annual:o.annual,years:o.years}); UI.faMsg={id,t:r.msg}; } UI.offer=null; save(); render();},
  faAccept(v){ UI.faMsg={id:+v,t:faAcceptCounter(+v)}; save(); render(); },
  unoffer(v){faFinalWithdraw(+v);UI.offer=null;UI.sheet=null;save();render();},
  extA(v,el){ if(!UI.ext)return; UI.ext.annual=+el.value; UI.ext.msg=''; const a=document.getElementById('extAv'), t=document.getElementById('extTot'); if(a)a.textContent=money(UI.ext.annual); if(t)t.textContent='총액 '+money(UI.ext.annual*UI.ext.years); },
  extY(v){ const [,y]=v.split(':').map(Number); if(UI.ext){UI.ext.years=y;UI.ext.msg='';} renderSheet(); },
  extAcc(v){ const p=G.players[+v]; const c=p&&p.extCounter; if(!c)return; const r=offerExtension(+v,c.annual,c.years,true,c.terms||null); if(UI.ext){ UI.ext.msg=r.msg; UI.ext.ok=r.ok; } save(); render(); },
  extDlg(v){ if(typeof delegateExtOne!=='function')return; const r=delegateExtOne(+v); if(UI.ext&&UI.ext.id===+v){ UI.ext.msg=r.msg; UI.ext.ok=r.ok; } save(); render(); if(typeof toast==='function')toast(r.msg); }, /* 12-19 운영팀 연장 지시 */
  extOffer(v){ const e=UI.ext; if(!e)return; const r=offerExtension(+v,e.annual,e.years); e.msg=r.msg; e.ok=r.ok; save(); render(); },
  mkt(v,el){marketingChange(+el.value);}, b3sl(v,el){ const r=b3Set(G.user,+el.value); if(typeof r==='string')toast(r); save(); render(); }, b3pop(v,el){ const b=el&&el.closest?el.closest('button'):null; if(document.querySelector('.b3pop')){ b3PopClose(); return; } b3PopOpen(b); }, /* owner 12-04 예산 조정 ▾ (41_guard_boot) */ b3so(v,el){ const r=b3OpsSet(G.user,+el.value); if(typeof r==='string')toast(r); save(); render(); }, /* owner 12-02: 영입 ↔ 연봉 예산 슬라이더 (19d) */ mktStep(v){ if(Math.abs(+v)===100)marketingChange(G.marketing+(+v)); }, /* 1억 단위 조정(플레이 테스트 11-13: 트랙을 누르면 한 번에 12억씩 바뀌었다) */
  askNew(){UI.confirmNew=true;render();},
  newgame(){ if(G&&!saveOK()){ toast(`지금 게임(${dstr(G.day)})을 저장하지 못해 새 구단을 시작하지 않았습니다. ${SAVE_ERR||''}`.trim(),{error:true}); return; } if(saveHold(()=>A.newgame(),'새 구단을 시작하지'))return; if(!confDrop('new'))return; /* 저장 실패면 현재 게임을 닫지 않는다(검수 11-06) */ slotClearConflict(); G=null; UI.confirmNew=false; UI.newSlot=null; UI.tab='home'; closeSheets(); render(); window.scrollTo(0,0); },
  /* 보관(읽기 전용) 표시: 자동 저장과 덮어쓰기가 이 슬롯에 쓰지 않는다. 진행 중 슬롯은 보관할 수 없다(플레이테스트 3) */
  slotLock(v){ const n=+v, m=meta(), s=m.slots[n]; if(!s)return; if(G&&n===curSlot()){ UI.slotMsg=`슬롯 ${n}은(는) 지금 진행 중이라 보관할 수 없습니다. "빈 슬롯에 따로 저장"으로 사본을 만든 뒤 그 사본을 보관하세요.`; render(); return; } s.lock=!s.lock; if(!setMeta(m)){ UI.slotMsg='저장 공간이 가득 차 보관 표시를 바꾸지 못했습니다.'; render(); return; } UI.slotMsg=s.lock?`슬롯 ${n}을(를) 보관했습니다. 이 슬롯은 덮어쓰지 않으며, 불러오면 빈 슬롯에 사본을 만들어 이어 합니다.`:`슬롯 ${n}의 보관을 풀었습니다.`; render(); },
  /* 새 슬롯에 이어하기: 고른 슬롯의 본문을 빈 슬롯에 복사한 뒤 그 사본을 연다. 원본은 그대로 남는다(플레이테스트 3) */
  async slotLoadNew(v){const n=+v,source=saveActionSource();if(!SLOT_IDS.includes(n))return false;if(!await saveCanLeave(source,'copy:'+n))return false;if(sbFlag(meta(),n)&&!await sbRefresh([n])){UI.slotMsg=`슬롯 ${n}의 최신 저장을 읽지 못해 복사하지 않았습니다.`;render();return false;}if(!saveActionSame(source,false))return false;const m=meta(),body=sbGet(n),src=m.slots[n],g=unpack(body);if(!g||!src){slotBad(n,'저장 본문을 읽을 수 없습니다');UI.slotMsg=`슬롯 ${n}을(를) 불러오지 못했습니다. 저장 본문이 비었거나 손상됐습니다.`;render();return false;}let prepared;try{prepared=savePrepareGame(g);}catch(e){UI.slotMsg=`슬롯 ${n}의 데이터를 복원하지 못해 복사하지 않았습니다.`;render();return false;}const to=SLOT_IDS.find(k=>!slotUsed(k,m));if(!to){UI.slotMsg='빈 슬롯이 없어 새 슬롯에 이어 할 수 없습니다. 슬롯 하나를 지운 뒤 다시 누르세요.';render();return false;}if(src.memo!=null)prepared.info.memo=src.memo;if(revOf(meta(),n)!==revOf(m,n)||sbGet(n)!==body){UI.slotMsg=`슬롯 ${n}이(가) 그사이 다시 저장돼 복사하지 않았습니다.`;render();return false;}UI.slotMsg='새 슬롯에 저장하는 중입니다.';render();const liveBeforeWrite=JSON.stringify(G);const ok=await writeSlotConfirmed(to,prepared.data,prepared.info,0,{replace:true,body:null,activate:true});if(!ok){UI.slotMsg=`새 슬롯에 복사하지 못했습니다. ${SAVE_ERR||''}`.trim();render();return false;}if(source.g!==G||source.slot!==curSlot()||source.title!==!!UI.title||JSON.stringify(G)!==liveBeforeWrite){if(meta().active===to&&curSlot()!==to&&slotHas(curSlot()))setActive(curSlot());UI.slotMsg=`슬롯 ${to}에 사본을 저장했지만 게임이 바뀌어 자동으로 열지 않았습니다.`;render();return false;}saveOpenGame(g,to,meta());UI.slotMsg=`슬롯 ${n}의 저장을 슬롯 ${to}에 복사해 이어 합니다. 슬롯 ${n}은(는) 그대로 남습니다.`;render();window.scrollTo(0,0);return true;},
  async slotLoad(v){const n=+v;if(!SLOT_IDS.includes(n))return false;if(meta().slots[n]?.lock)return A.slotLoadNew(n);const source=saveActionSource();if(!await saveCanLeave(source,'open:'+n))return false;if(sbFlag(meta(),n)&&!await sbRefresh([n])){UI.slotMsg=`슬롯 ${n}의 최신 저장을 읽지 못해 열지 않았습니다.`;render();return false;}if(!saveActionSame(source,false))return false;const m=meta(),g=unpack(sbGet(n));if(!g){slotBad(n,'저장 본문을 읽을 수 없습니다');UI.slotMsg=`슬롯 ${n}을(를) 불러오지 못했습니다. 저장 본문이 비었거나 손상됐습니다. 내보내기 백업이 있으면 그걸로 가져오세요.`;render();return false;}try{savePrepareGame(g);}catch(e){slotBad(n,'복원 오류');UI.slotMsg=`슬롯 ${n}의 데이터를 복원하다 오류가 나 열지 않았습니다(${String(e?.message||e).slice(0,60)}).`;render();return false;}if(!setActive(n)){UI.slotMsg=`슬롯 ${n}(으)로 바꾸는 기록을 저장하지 못해 열지 않았습니다. 지금 게임은 그대로입니다.`;render();return false;}saveOpenGame(g,n,m);UI.slotMsg=slotRollbackNotice(n,g);render();window.scrollTo(0,0);return true;},
  slotContinue(v){
    const n=+v;
    if(!UI.title||!SLOT_IDS.includes(n))return false;
    return A.tsCont(n);
  },
  slotNew(v){
    const n=+v;
    if(!SLOT_IDS.includes(n))return false;
    if(G&&!saveOK()){
      UI.slotMsg=`지금 게임을 저장하지 못해 새 게임을 시작하지 않았습니다. ${SAVE_ERR||''}`.trim(); render(); return false;
    }
    if(saveHold(()=>A.slotNew(n),'새 게임을 시작하지')||!confDrop('new'+n))return false;
    const m=meta(), row=m.slots[n], used=slotUsed(n,m), rev=revOf(m,n), stamp=sbStamp(row), source=G, title=UI.title;
    const start=()=>{
      const cur=meta();
      if(G!==source||UI.title!==title||revOf(cur,n)!==rev||slotUsed(n,cur)!==used||sbStamp(cur.slots[n])!==stamp||cur.slots[n]?.lock){
        UI.slotMsg=`슬롯 ${n} 또는 진행 상태가 바뀌어 새 게임을 시작하지 않았습니다. 다시 확인해 주세요.`;
        render(); return false;
      }
      UI.newSlot=n; UI.newSlotRev=rev; UI.newSlotUsed=used; UI.newSlotStamp=stamp;
      slotClearConflict(); G=null; UI.slotMsg=''; UI.title=true; UI.sstep='mode'; render(); window.scrollTo(0,0); return true;
    };
    if(!used)return start();
    if(row?.lock){ UI.slotMsg=`슬롯 ${n}은(는) 보관 중입니다. 보관을 푼 뒤 새 게임을 시작하세요.`;render();return false; }
    const info=row?.date?row:slotInfoOf(unpack(sbGet(n))||{});
    saveConfirm({subj:'슬롯을 덮어쓰고 새 게임을 시작할까요?',lines:saveSlotDetails(n,info),
      warn:'새 게임을 저장하면 이 슬롯의 기존 진행이 바뀝니다.',ok:'덮어쓰고 새 게임'},start);
    return false;
  },
  async slotDel(v){ v=+v; if((meta().slots[v]||{}).lock){ UI.slotMsg=`슬롯 ${v}은(는) 보관 중입니다. 보관을 푼 뒤 지우세요.`; render(); return false; } if(G&&v===curSlot()){ UI.slotMsg=`슬롯 ${v}은(는) 이 탭에서 진행 중이라 지울 수 없습니다.`; render(); return false; } let claimed=null;const body=()=>{ try{ return claimed?sbBaseGet(v,claimed):sbGet(v); }catch(e){ return undefined; } };
    const ask=slotPromptCurrent('delAsk');
    if(!ask||ask.n!==v){ slotPrompt('delAsk',{n:v,rev:revOf(meta(),v),body:body()},`슬롯 ${v}을(를) 지우려면 삭제를 한 번 더 누르세요.`); render(); return; }
    slotPromptClear(); const busy=()=>{ UI.slotMsg=`슬롯 ${v}에 다른 탭(창)이 그사이 저장해 지우지 않았습니다. 목록을 확인하고 다시 누르세요.`; render(); };
    /* 본문 전체와 판번호를 지우기 직전에 다시 확인하고, 목록에 새 판번호를 먼저 적어 슬롯을 차지한 뒤 지운다: 그 뒤 다른 탭 저장은 충돌로 막힌다(검수 11-09 #2, 11-09zr #2: 본문 길이만 비교, 확인과 삭제 사이 저장) */
    const m0=meta(); if(revOf(m0,v)!==ask.rev||body()!==ask.body)return busy(); const oldInfo=m0.slots[v], r=revNext(ask.rev); m0.slots[v]=Object.assign({},m0.slots[v]||{name:''},{rev:r,deleting:{old:oldInfo,at:Date.now()}}); /* at: 지우다 멈춘 표시를 나중에 풀 수 있게 */ if(!setMeta(m0)){ UI.slotMsg=`슬롯 ${v}을(를) 지우지 못했습니다. 저장 목록을 기록하지 못했습니다.`; render(); return false; }claimed=oldInfo||{rev:ask.rev};
    if(body()!==ask.body){ slotFix(v,r); return busy(); }
    let gone=false; try{ gone=await sbRemove(v,r)&&sbGet(v)==null; }catch(e){} if(!gone){ let alive=true; try{ alive=await sbAlive(v,oldInfo); }catch(e){} if(!alive&&revOf(meta(),v)===r)gone=true; /* 본문이 이미 없으면 목록을 되돌리지 않는다(예전: 빈 본문을 가리키는 항목이 되살아나 지울 수 없게 됨) */ else{ try{ const m=meta(); if(revOf(m,v)===r&&body()===ask.body){ if(oldInfo)m.slots[v]=oldInfo; else delete m.slots[v]; setMeta(m); } }catch(e){} UI.slotMsg=`슬롯 ${v}을(를) 지우지 못했습니다. 브라우저 저장소가 삭제를 막았습니다. 잠시 뒤 다시 눌러 보세요.`; render(); return false; } } /* 실제로 지워졌을 때만 목록에서 뺀다(검수 11-06) */
    const m=meta(); if(revOf(m,v)===r)delete m.slots[v]; delete SLOT_BAD[v]; if(m.active===v){ const k=contSlot(m); if(k!=null)m.active=k; } /* 다른 탭이 활성으로 만든 슬롯을 지우면 남은 슬롯으로(검수 11-09 #11) */ UI.slotMsg=setMeta(m)?`슬롯 ${v}을(를) 지웠습니다.`:`슬롯 ${v}의 저장 내용은 지웠지만 저장 목록을 갱신하지 못했습니다. 목록 정보만 남은 칸은 삭제를 다시 눌러 정리하세요.`; render(); },
  async expFile(){ if(!G)return; slotPromptClear(); const g0=G, n0=curSlot(), d0=G.day, bk0=G.bkAt; G.bkAt=d0; let code; try{ code=LZString.compressToBase64(prepG()); }finally{ G.bkAt=bk0; } /* 파일에는 백업일을 넣어 두고, 게임에는 내려받기가 끝난 뒤에만 적는다(검수 11-09zr #16) */ /* 로컬 저장과 같은 내용(중계 재개 위치 포함, 검수 11-06) */
    const done=()=>{ backupMark(g0,d0); if(G===g0&&curSlot()===n0){ try{ saveNow(); }catch(e){} } }; /* 완료 순서가 뒤집혀도 더 최근 파일의 백업일을 보존한다. */
    if(!DL){ try{ const blob=new Blob([code],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`danjang-${(()=>{ try{ return g0.unemp?'야인':tshort(g0.user); }catch(e){ return ''; } })()}-${g0.year}.txt`.replace('--','-'); document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); done(); UI.impMsg='파일을 내려받았습니다. 내려받기가 막혀 있으면 "코드 만들기"를 쓰세요.'; }catch(err){ UI.impMsg='이 화면에서는 파일 저장을 쓸 수 없습니다. "코드 만들기"를 쓰세요.'; } if(UI.title&&G===g0)UI.slotMsg=UI.impMsg; render(); return; }
    try{ await DL.save({filename:`danjang-${tshort(g0.user)}-${g0.year}.txt`,data:code}); done(); UI.impMsg='파일을 저장했습니다.'; }catch(err){ UI.impMsg=err&&err.code==='declined'?'파일 저장을 취소했습니다.':err&&err.code==='rate_limited'?'잠시 뒤 다시 눌러 주세요.':'파일로 저장하지 못했습니다. "코드 만들기"를 쓰세요.'; } if(UI.title&&G===g0)UI.slotMsg=UI.impMsg; render(); },
  /* 12-16 owner: slot ⋯ › 파일로 내보내기. The open slot goes through expFile (live game, backup day). Another slot exports its stored body as is (same text a backup file carries; importText reads it). */
  async slotExp(v){ const n=+v; if(!SLOT_IDS.includes(n))return; if(G&&curSlot()===n&&slotHas(n))return A.expFile();
    const say=t=>{ UI.slotMsg=t; render(); };
    if(sbFlag(meta(),n)&&!await sbRefresh([n]))return say(`슬롯 ${n}의 저장을 읽지 못해 내보내지 않았습니다.`);
    const s=meta().slots[n], body=sbGet(n); let txt=null;
    try{ txt=!body?null:body[0]==='{'?body:body[0]===ZMK?new TextDecoder().decode(fflate.inflateSync(unz15(body))):LZString.decompressFromUTF16(body); }catch(e){ txt=null; }
    if(!s||!txt||!unpack(body))return say(`슬롯 ${n}의 저장 본문을 읽지 못해 내보내지 않았습니다.`);
    const code=LZString.compressToBase64(txt), name=`danjang-${String(s.name||'slot'+n).replace(/[\\/:*?"<>|\s]+/g,'')}-${s.y||''}.txt`.replace(/-\.txt$/,'.txt');
    const dl=typeof DL!=='undefined'&&DL;
    if(!dl){ try{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([code],{type:'text/plain'})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); return say(`슬롯 ${n}을(를) 파일로 내려받았습니다.`); }catch(e){ return say('이 화면에서는 파일 저장을 쓸 수 없습니다. 슬롯을 연 뒤 고급 › 코드 만들기를 쓰세요.'); } }
    try{ await dl.save({filename:name,data:code}); say(`슬롯 ${n}을(를) 파일로 저장했습니다.`); }catch(err){ say(err&&err.code==='declined'?'파일 저장을 취소했습니다.':'파일로 저장하지 못했습니다.'); } },
  expCode(){ if(G)G.bkAt=G.day; UI.expCode=LZString.compressToBase64(prepG()); saveNow(); render(); A.expCopy(true); }, /* 만들자마자 자동 복사도 시도 */
  async expCopy(auto){ const t=UI.expCode||''; if(!t)return; let ok=false; try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(t); ok=true; } }catch(e){ ok=false; /* 권한이 막힌 곳(일부 iframe)은 아래 방식으로 */ }
    if(!ok){ const el=document.getElementById('expCodeBox'); if(el){ el.focus(); el.select(); try{ ok=document.execCommand('copy'); }catch(e){ ok=false; } } }
    toast(ok?'코드를 복사했습니다. 메모장이나 메신저에 붙여 넣어 보관하세요.':(auto?'코드를 만들었습니다. 코드 복사하기를 눌러 주세요.':'자동 복사가 막혀 있습니다. 코드 칸이 선택돼 있으니 Ctrl+C(휴대폰은 길게 눌러 복사)로 복사하세요.')); },
  async impPaste(){ const el=document.getElementById('impCode'); let t=''; try{ if(navigator.clipboard&&navigator.clipboard.readText)t=await navigator.clipboard.readText(); }catch(e){ t=''; } if(t&&el){ el.value=t.trim(); toast('붙여 넣었습니다. 코드로 불러오기를 누르세요.'); } else { if(el)el.focus(); toast('브라우저가 붙여넣기를 막았습니다. 칸을 눌러 Ctrl+V(휴대폰은 길게 눌러 붙여넣기)로 넣어 주세요.'); } },
  bkLater(){ if(G){ G.bkAt=G.day-30; save(); } render(); },
  lgOpen(v){ tnKeep(); const id=+v; UI.lgEdit=UI.lgEdit===id?null:id; UI.lgMsg=''; render(); },
  lgCapMode(v){
    if(!KIT_CAP_MODES.includes(v)||kitCapMode===v)return;
    tnKeep();
    kitCapMode=v;
    try{localStorage.setItem(KIT_CAP_KEY,v);}catch(e){toast('모자 로고 설정을 지금 열린 창에만 적용했습니다.');}
    render();
  },
  lgEmb(v){ const i=v.indexOf(':'); const tid=+v.slice(0,i), k=v.slice(i+1); lgApply(tid,{emb:k},''); },
  lgImgDel(v){ lgApply(+v,{img:null},'로고 이미지를 지웠습니다.'); },
  lgReset(v){ for(const [k] of LOGO_PARTS)setTeamLogoPart(+v,k,null); lgApply(+v,null,'기본 로고로 되돌렸습니다.'); },
  lgPartDel(v){ const [tid,k]=String(v).split(':'); lgPartApply(+tid,k,null); },
  injDelegTg(){ G.injDeleg=G.injDeleg!==true; UI.mf='default'; save(); render(); },
 stopTg(v){ if(!STOP_DEF.hasOwnProperty(v))return; G.stopCfg=G.stopCfg||{}; const cur=G.stopCfg[v]!=null?!!G.stopCfg[v]:STOP_DEF[v]; G.stopCfg[v]=!cur; save(); render(); },
  cfgTeamPage(v){ cfgNames().page=Math.max(0,Number(v)|0); render(); },
  secSave(){ delete cfgNames().secretary; const el=document.getElementById('secNameIn'); const v=String(el&&el.value||'').trim().slice(0,6); if(v&&v!==SEC_DEF)G.secName=v; else delete G.secName; UI.secMsg='비서 이름을 '+secName()+'(으)로 바꿨습니다. 이미 받은 소식의 이름은 그대로입니다.'; save(); render(); },
  tnSave(){ const r=applyTeamNames(tnRead()); if(!r)delete cfgNames().teams; UI.tnMsg=r||'구단 이름을 바꿨습니다.'; if(!r){ let on=false; try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); on=!!(o&&o.on); }catch(e){} if(on)tnStore(true); save(); } render(); },
  tnReset(){ resetTeamNames(); delete cfgNames().teams; UI.tnMsg='기본 이름으로 되돌렸습니다.'; let on=false; try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); on=!!(o&&o.on); }catch(e){} if(on)tnStore(true); save(); render(); },
  tnPre(){ let on=false; try{ const o=JSON.parse(localStorage.getItem(TN_KEY)||'null'); on=!!(o&&o.on); }catch(e){} if(on){ tnStore(false); UI.tnMsg='새 게임에는 기본 이름을 씁니다.'; } else { tnStore(true); UI.tnMsg='새 게임에도 지금 이름을 씁니다.'; } render(); },
  impCode(){ const el=document.getElementById('impCode'); const t=(el&&el.value||'').trim(); if(!t||!G||UI.title)return importText(t); /* 12-16 owner: the overwrite warning left the button label; in a game it is a confirm window */
    const to={title:false,slot:curSlot(),g:G,rev:SLOT_REV,j:prepG()}; saveConfirm({subj:'코드로 불러올까요?',lines:[`지금 슬롯 ${to.slot} · ${dstr(G.day)}`],warn:`가져온 저장이 지금 슬롯 ${to.slot}에 덮어씁니다. 남기려면 취소한 뒤 슬롯 ⋯ › 파일로 내보내기를 먼저 하세요.`,ok:'덮어쓰고 불러오기'},()=>importText(t,to)); },
});

Object.assign(A,{ psy(v){ UI.psy=+v; render(); }, ybY(v){ if(v===''||v==null)return; UI.ybY=+v; render(); } }); /* 리그 역사 > 포스트시즌 기록 연도, 리그 연감 연도 */

/* 능력치 설명 펼치기(선수 상세 i) */
Object.assign(A,{attrHelp(){ UI.attrHelpOpen=!UI.attrHelpOpen; render(); try{ if(UI.sheet!=null)renderSheet(); }catch(e){} }});
/* 12-14 player profile: '세부' unfolds the detail rows; on phones the core-tool box switches between current and potential */
Object.assign(A,{pfDet(){ UI.pfDet=!UI.pfDet; render(); try{ if(UI.sheet!=null)renderSheet(); }catch(e){} }});

/* 구장 이름 바꾸기(카페 11-30) */
Object.assign(A,{stadRename(){ const el=document.querySelector('.stad-rn-in'); const e=stadRenameSet(G.user,el?el.value:''); if(e){ toast(e); return; } save(); render(); toast('구장 이름을 바꿨습니다.'); }});

/* 스카우트 센터(owner 11-30) */
Object.assign(A,{scgFocus(v){ const r=scgFocus(+v); save(); render(); if(r)toast(r); }, scgOff(){ scgSet('off'); save(); render(); }, scgOpen(){ UI.ff=Object.assign({t:'yb',r:'all',s:'rk'},UI.ff||{}); UI.it=UI.it||{}; UI.it.fview='center'; A.go('transfer:foreign'); }});
Object.assign(A,{scgdFocus(v){ const r=scgdFocus(+v); save(); render(); if(r)toast(r); }, scgdOff(){ scgdSet('off'); save(); render(); }});
/* 선수 1:1 비교(owner 11-30) */
Object.assign(A,{ pcmpSwap(){ const L=UI.pcmp||[]; if(L.length===2)UI.pcmp=[L[1],L[0]]; renderSheet(); }, pcmpB(v){ const L=UI.pcmp=(UI.pcmp||[]).slice(0,1); L.push(+v); renderSheet(); } });
/* cafe 12-02: 관심 명단 빼기 kept jumping back to the top of the list; the list keeps its scroll position across the re-render */
{ const keepWatch=f=>function(...a){ const e=document.querySelector('.scn-watch .sf-tw'), y=e?e.scrollTop:null; const r=f.apply(A,a); if(y!=null){ const n=document.querySelector('.scn-watch .sf-tw'); if(n)n.scrollTop=y; } return r; }; A.star=keepWatch(A.star); A.fwatch=keepWatch(A.fwatch); }
