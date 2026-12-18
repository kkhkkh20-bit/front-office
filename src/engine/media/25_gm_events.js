/* ===== 단장 결정 사건 =====
 시즌 중 1~2주에 한 번, 단장이 직접 정해야 하는 일이 생긴다. 선택지마다 대가가 있고, 일부는 몇 주 뒤 결과가 돌아온다.
 기한 안에 정하지 않으면 기본 선택으로 처리된다. */
function evInit(){ G.evs=G.evs||[]; G.evf=G.evf||[]; G.evlog=G.evlog||[]; }
function evOpen(){ evInit(); return G.evs.filter(e=>!e.done); }
/* 12-11 meddeleg fix: a team-doctor-delegated injury decision counts as open until its deadline, like the undelegated one (cleanup and evWeek see the same set, so main R() use is identical) */
function evHeld(e){ return !!e&&(!e.done||(!!e.medDeleg&&G.day<=e.exp)); }
/* 핵심 결정: 나타나면 진행을 멈추고, 기한 하루 전에 한 번 더 멈춘다. 나머지 일상 결정은 알림 뒤 기한이 지나면 기본안으로 처리하고 결과를 보고한다 */
const EV_KEY=new Set(['scandal','reinf','clash','agent','fx','dline','fovs','post','mreq','mpick']); /* 12-06i: injury treatment mail does not stop the day (default team doctor) */
const EV_GM=new Set(['gmRenew','cmt','asEl']); /* 단장 계약·협회 표결: 비서에게 넘길 수 없고 진행 멈춤 설정과 상관없이 멈춘다(검수 11-09zb) */
const EV_NAME={lead:'기강 문제',pt:'출전 기회 면담',call:'콜업 여론',press:'연패 기자회견',vet:'베테랑 제안',fan:'팬 행사',slump:'부진 선수 면담',ret:'은퇴 행사'};
/* 나중에 일상 결정에 넣은 종류(사용자 'ddddddd' 11-17: 일상 결정을 맡겼는데 응원가·기념 유니폼 제안이 시뮬을 멈춤).
   예전 저장에서 일상 결정을 모두 맡긴 단장은 따로 정하지 않아도 함께 맡긴 것으로 본다. 직접 가져오면 false로 남긴다 */
const EV_LATE=new Set(['memo','song','flower']); EV_NAME.memo='기념 유니폼 제작 제안'; EV_NAME.song='응원가 제작 제안'; EV_NAME.flower='기록 축하'; /* cafe 12-16 리아네트: record congratulations can be delegated with a default (EV_POL.flower) */
/* 종류별 비서 기준(국사왕 11-18: 일상 결정을 맡기면 멘토 제안을 늘 거절). G.evPol[k]: yes 자동 승낙 · judge 자동 판단 · no 자동 거절 · self 직접 결정(맡겨도 소식함 결정으로 남김).
   정하지 않았으면 일상 결정 위임(G.deleg)을 따르고, 맡긴 경우 자동 판단으로 처리한다. 결과 계산은 손으로 고를 때와 같다 */
const EV_POL={vet:[['yes','자동 승낙'],['judge','자동 판단'],['no','자동 거절'],['self','직접 결정']],flower:[['big','늘 꽃다발'],['judge','자동 판단'],['msg','늘 축하 메시지'],['self','직접 결정']]};
function evPolOf(k){ const v=G&&G.evPol&&G.evPol[k]; return EV_POL[k]&&EV_POL[k].some(o=>o[0]===v)?v:null; }
/* 비서가 고르는 선택지: 종류마다 기준(autoPick)이 있으면 그 판단, 없으면 기본안 */
function evAutoIdx(e){ const h=e&&EVH[e.k]; if(h&&h.autoPick){ let i=null; try{ i=h.autoPick(e,evPolOf(e.k)||'judge'); }catch(err){ i=null; } if(Number.isInteger(i)&&i>=0&&i<e.opts.length)return i; } return e.def; }
function evDelegOn(k){ if(!G||EV_KEY.has(k)||!EV_NAME[k])return false; { const P=evPolOf(k); if(P)return P!=='self'; } const D=G.deleg; const v=D&&D[k]; if(v!=null)return !!v; return !!D&&EV_LATE.has(k)&&Object.keys(EV_NAME).every(x=>EV_LATE.has(x)||D[x]); }
/* 일상 종류(EV_NAME)라도 이번 건은 단장이 직접 정하는 결정: 비서 위임·일괄 맡기기에서 빠진다. 레전드 급 은퇴 결정은 예전 저장의 미결 건도 같은 기준(피드백 11-18) */
function evOwn(e){ return !!e&&(!!e.key||(e.k==='ret'&&!!e.data&&(!!e.data.leg||e.data.rn!=null||(G.ob||[]).some(o=>o.id===e.data.ob&&o.ys>=5)))); }
function evChoiceLabel(e,i=e.pick??e.def){ return e.actualChoice&&e.actualChoice.i===i?e.actualChoice.l:e.opts[i]?.l||''; }
function evNew(k,title,sit,opts,o){ evInit(); o=o||{};
  const e={id:'e'+(G.evSeq=(G.evSeq||0)+1),k,day:G.day,exp:G.day+(o.exp===0?0:(o.exp||5)),title,sit,opts:opts.map(x=>({l:x.l,fx:x.fx})),def:o.def??opts.length-1,data:o.data||{},ref:o.ref??null,from:o.from||'운영팀',done:false}; if(o.key)e.key=true; /* 일상 종류라도 이번 건은 단장이 직접(레전드 은퇴 결정, 피드백 11-18) */
  { const pid=e.data&&e.data.pid!=null?e.data.pid:null; const q=pid!=null?G.players[pid]:null; if(q&&q.team===G.user)e.pt=G.user; } /* 우리 선수에 대한 결정: 결정할 때도 그 선수가 우리 소속인지 다시 본다(evPick) */
  G.evs.push(e); for(let i=0;G.evs.length>40&&i<G.evs.length;)if(!evHeld(G.evs[i]))G.evs.splice(i,1); else i++; /* 한도는 끝난 결정부터 지운다. 미결 결정은 남긴다(검수 11-09za) */ { const rid=e.ref!=null?e.ref:(e.data&&e.data.pid); if(rid!=null){ G.evRecent=G.evRecent||{}; G.evRecent[k+':'+rid]=G.day; G.evRecent['p:'+rid]=G.day; } }
  const lines=opts.map((x,i)=>`${i+1}. ${x.l}: ${x.fx}`).join('\n');
  const m=mail(e.from,title,`${sit}\n\n${lines}\n\n${dmd(e.exp)}까지 정하지 않으면 "${opts[e.def].l}"(으)로 처리됩니다.`,{imp:true,kind:k==='inj'&&injDelegOn()?'부상':'결정',injSummary:o.injSummary,cat:o.cat,ref:e.ref,face:o.face??null,acts:opts.map((x,i)=>({l:x.l,a:'evPick',v:e.id+':'+i}))});
  e.mid=m.id; if(EV_GM.has(k))m.cat='must'; if(k==='inj'&&injDelegOn()){ e.medDeleg=true; evPick(e.id,e.def,true); }
  else if((!evOwn(e)&&evDelegOn(k))||((k==='mreq'||k==='mpick')&&typeof autoOn==='function'&&autoOn('mgr'))){ e.deleg=true; evPick(e.id,evAutoIdx(e),true); }
  else if(k==='gmInv'&&typeof autoOn==='function'&&autoOn('inv')){ e.deleg=true; evPick(e.id,G.auto&&G.auto.inv==='yes'?0:e.def,true); } /* 다른 단장의 식사·통화 초대: 업무 권한 '식사·모임 초대'(일상 결정을 맡겼으면 함께). 기본은 정중히 거절(난수 없음) */
  return e; }
/* 답변 기한이 지난 미결 결정: 소식함·홈 결정 카드·직접 선택이 같은 판정을 쓴다(다음 날 처리 때 기본안으로, 검수 11-09zzc #26) */
function evExpired(e){ return !!e&&!e.done&&e.exp!=null&&G.day>e.exp; }
/* QC 12-18 #1: kinds marked canBtn show their can() reason on the decision buttons (home card and mail), the same check evPick runs */
function evOptWhy(e,i){ const H=e&&!e.done&&EVH[e.k]; if(!H||!H.canBtn||!H.can)return ''; try{ return H.can(e,i)||''; }catch(err){ return ''; } }
function evCanLate(e){ return !!(e&&!e.done&&EVH[e.k]?.canLate&&e.waitLegal); }
function evPick(id,i,auto){ const e=(G.evs||[]).find(x=>x.id===id); if(!e||e.done)return '이미 정한 일입니다.'; if(!auto&&evExpired(e)&&!evCanLate(e))return '결정 답변 기한이 지났습니다. 다음 날 기본안으로 처리됩니다.';
  if(!Number.isInteger(i)||i<0||i>=e.opts.length)return '선택할 수 없는 항목입니다.';
  if(e.pt!=null){ const q=G.players[e.data.pid]; if(!q||q.team!==e.pt||G.user!==e.pt){ e.done=true; e.void=true; e.res='선수가 우리 구단을 떠나 결정이 끝났습니다.'; const m=mailById(e.mid); if(m){ m.acts=[]; m.read=true; m.imp=false; m.body+=`\n\n[종료] ${q?q.name:'선수'}이(가) 우리 구단을 떠나 이 결정은 적용하지 않았습니다.`; } return e.res; } } /* 실행 시점 소속 재검사: 떠난 선수에게 옛 결정(징계·면담 등)을 적용하지 않는다 */
  if((!auto||EVH[e.k]?.canAuto)&&EVH[e.k]&&EVH[e.k].can){ const why=EVH[e.k].can(e,i); if(why){ if(auto&&EVH[e.k].canLate&&!e.done&&!e.waitLegal){ e.waitLegal={d:G.day,why}; const m=mailById(e.mid); if(m)m.body+=`\n\n[대기] ${why}. 대체 계약은 유지합니다. 선수 구성을 조정한 뒤 이 메일에서 다시 선택해 주세요.`; } return why; } } /* 지금 고를 수 없는 선택은 결정으로 남기지 않고 이유를 알린다. canAuto 종류는 자동 실행도 같은 사전 검사를 한다. */
  e.done=true; e.pick=i; if(auto)e.auto=true;
  let r=''; try{ r=(EVH[e.k]&&EVH[e.k].pick(e,i))||''; }catch(err){ r=''; } if(Number.isInteger(e.pick)&&e.pick!==i&&e.opts[e.pick])i=e.pick; /* 처리 중 실제로 바뀐 선택(정원이 차 복귀 불가 등)으로 기록(검수 11-07) */
  e.res=r; const choice=evChoiceLabel(e,i); let dw=''; if(auto&&e.deleg&&!e.why&&EVH[e.k]&&EVH[e.k].autoWhy)try{ dw=EVH[e.k].autoWhy(e,i)||''; }catch(err){ dw=''; } /* 비서가 무엇을 왜 골랐는지(카페 11-21) */ const m=mailById(e.mid); if(m){ m.acts=[]; try{ if(EVH[e.k]&&EVH[e.k].acts)m.acts=EVH[e.k].acts(e,i)||[]; }catch(err){} /* 결정 뒤에도 남는 버튼(창단 단장 수락 취소) */ m.read=true; m.imp=false; m.body+=`\n\n[결정] ${choice}${e.medDeleg?' (팀닥터에게 위임)':e.deleg?' (비서가 맡은 일)':auto?' (기한이 지나 자동 처리)':''}${e.deleg&&(e.why||dw)?`\n${e.why||dw}`:''}${r?`\n${r}`:''}`; }
  if(auto&&!G.unemp&&!e.medDeleg){ (G.autoLog=G.autoLog||[]).unshift({d:G.day,t:e.title,c:choice,r:(dw?dw+' ':'')+(r||''),k:e.k,why:e.deleg?'deleg':'exp'}); if(G.autoLog.length>20)G.autoLog.length=20; } /* 자동 처리 결과는 따로 메일을 보내지 않고 주간 요약에 한 줄로 모은다 */
  G.stops=(G.stops||[]).filter(x=>x.id!==e.mid);
  G.evlog.unshift({d:G.day,y:G.year,t:e.title,c:choice,r,k:e.k,id:e.id,auto:!!auto}); if(G.evlog.length>80)G.evlog.length=80;
  return r; }
// A grievance belongs to one stint. Checking the club only on the due
// date would revive it after a return. Keep club settlements and injury care.
function evEndMeetings(pid,from){
  const related=(k,data)=>data?.pid===pid&&(k==='treq'||k==='pmed'||k==='pdem'||k==='pboy');
  for(const e of G.evs||[]){
    if(e.done||e.pt!==from||!related(e.k,e.data))continue;
    e.done=true; e.void=true; e.res='선수가 구단을 떠나 면담이 종료됐습니다.';
    const m=mailById(e.mid);
    if(m){
      m.acts=[]; m.read=true; m.imp=false;
      m.closed={label:'면담 종료',text:e.res};
      m.body=(m.body||'')+'\n\n[종료] '+e.res;
    }
    if(G.stops&&e.mid!=null)G.stops=G.stops.filter(x=>x.id!==e.mid);
  }
  if(G.evf?.length)G.evf=G.evf.filter(f=>(f.tid??G.user)!==from||!related(f.k,f.data));
}
function evFollow(days,k,data){ evInit(); G.evf.push({day:G.day+days,k,data,tid:G.user}); } /* tid: 결정한 구단(이직해도 구단 몫 후속은 그 구단에, 검수 11-09za) */
function evResult(evId,txt){ const L=(G.evlog||[]).find(x=>x.id===evId); if(L)L.f=txt; }
function evDaily(){ if(!G.evs)return;
  for(const e of G.evs)if(!e.done&&G.day>e.exp)evPick(e.id,e.def,true); /* 안내한 기한 날짜까지는 고를 수 있고, 다음 날 처리를 시작할 때 기본안(검수 11-06) */
  const due=(G.evf||[]).filter(f=>f.day<=G.day); if(due.length){ G.evf=G.evf.filter(f=>f.day>G.day); for(const f of due){ try{ EVH[f.k]&&EVH[f.k].follow&&EVH[f.k].follow(f.data,f.tid??G.user); }catch(err){} } } }
function aiScandalWeek(){ if(period()!=='season'||R()>.025)return; const t=pick(G.teams.filter(x=>x.id!==G.user)); const L=playersOf(t.id).filter(p=>!(p.susp>G.day)); if(!L.length)return; const p=pick(L); if(fineTier(t.id,'priv')&&rngHash('fine1124','scand',G.day,t.id,p.id)/4294967296>=fineScandMul(t.id))return; /* 사생활 내규 억제: 우리 구단과 같은 배수, 따로 씨앗(93b_fines) */ const ty=wpick({gamble:.25,drink:.3,sns:.3,dui:.15}); const S=SCAND[ty]; const cl=ty!=='sns'?R()<.5:false; /* same main R() calls as before (club roll only for the old kbo>0 kinds) */
  const v=scandLv(ty,p), LV=S.lv[v], kt=scandKbo(p,LV), pr=prOf(t.id), dn=!!(pr&&pr.fan<45); fineCase(t.id,p,'priv',LV.t,fineFor(t.id,'priv',S.cf[v]),dn); if(cl)p.susp=Math.max(p.susp||0,G.day)+gDays(S.club[v]); /* AI: same options as the user's decision (fine, fine+suspension, donation) */
  story(p,`${LV.t}로 징계`,'inj'); wire('징계',`${tshort(t.id)} ${p.name}, ${LV.t}로 ${ASSOC.s} ${kt}${cl?` · 구단 출장정지 ${S.club[v]}경기`:''}${dn?' · 구단 벌금 전액 기부':''}`,{tid:t.id,ref:p.id}); }
function evWeek(){ try{ aiScandalWeek(); }catch(err){} try{ aiTeamWeek(); }catch(err){} if(period()!=='season'||G.gameOver||!G.mgr[G.user])return; evInit(); if(G.evs.some(evHeld))return; if(R()>.8)return;
  const recent=new Set(G.evlog.filter(x=>x.d>G.day-35&&x.y===G.year).map(x=>x.k));
  /* 같은 선수에게 같은 종류 일이 90일 안에 또 생기지 않게, 어떤 선수든 개인 일상 사건은 45일에 한 번 */
  const RC=G.evRecent||{}; const pidOf=d=>d&&(d.r&&d.name&&d.id!=null?d.id:d.p&&d.p.id!=null?d.p.id:d.a&&d.a.id!=null?d.a.id:null);
  const cands=[]; for(const k in EVH){ const h=EVH[k]; if(recent.has(k)||!h.check)continue; let d=null; try{ d=h.check(); }catch(err){} if(!d)continue; const pid=pidOf(d); if(pid!=null&&((RC[k+':'+pid]||-999)>G.day-90||(!EV_KEY.has(k)&&(RC['p:'+pid]||-999)>G.day-45)))continue; cands.push([k,d,h.w||1]); }
  if(!cands.length)return; let x=R()*sum(cands.map(c=>c[2])); for(const c of cands){ x-=c[2]; if(x<=0){ EVH[c[0]].make(c[1]); return; } } }
const evP=id=>G.players[id];
const evLine=p=>{ const h=curLine(p); return h?yrTag(h)+' '+statLine(h,p):'기록 없음'; }; const evRec=p=>{ const h=curLine(p); return `${h&&h.y===G.year?'올해':'최근'} 기록: ${evLine(p)}`; }; /* 시즌 초 표본이 작아 지난 시즌 기록을 보여 줄 때 '올해 기록'이라 쓰지 않는다(봄 리뷰 12-02) */
function evSince(day){ return playersOf(G.user).filter(p=>(p.story||[]).some(s=>s.k==='move'&&s.y===G.year&&s.d>=day&&/이적|입단/.test(s.t))); }
/* Player scandals. lv[0..2]: the same kind grows with the size of the case; KBO (상벌위, 규약 151조 품위손상) penalty follows real rulings:
   gamble: casino visits at camp 50G (2026), overseas gambling 72G (2016). drink: fine 300~500 + service (2018, 2023 WBC), leaving the hotel for a drinking party 36G (2021),
   group party breaking quarantine 72G + 10M KRW (NC 2021). sns: strict warning (2021), service 120h (2015). dui: licence suspension 70G, revocation 1-year ban.
   kbo: games, dq: ban days, kf: KBO fine (만원, paid by the player), svc: service hours. club[v]: suggested club suspension, cf[v]: club fine fallback (만원). */
const SCAND={gamble:{t:'도박',kbo:30,club:[10,20,30],cf:[500,1000,2000],sp:400,fan:9,press:12,d:'시즌 전 해외 전지훈련 기간에 원정 도박을 한 사실이 보도됐습니다.',
    lv:[{kbo:30,kf:500,svc:40,t:'도박장 출입',d:'전지훈련지에서 도박장에 드나든 사실이 보도됐습니다.'},{kbo:50,kf:1000,svc:80,t:'상습 도박장 출입',d:'전지훈련 기간 여러 차례 도박장에 드나든 사실이 드러났습니다.'},{kbo:72,kf:1000,svc:120,t:'해외 원정 도박',d:'거액의 해외 원정 도박 혐의로 수사를 받고 있습니다.'}]},
  drink:{t:'음주 소란',kbo:10,club:[5,15,20],cf:[300,700,1000],sp:150,fan:6,press:8,d:'원정 숙소 근처 술집에서 시비 끝에 소란을 피워 경찰이 출동했습니다.',
    lv:[{kbo:0,kf:300,svc:40,t:'음주 소란',d:'원정 숙소 근처 술집에서 시비 끝에 소란을 피워 경찰이 출동했습니다.'},{kbo:36,kf:500,svc:0,t:'숙소 무단 이탈 술자리',d:'원정 숙소를 무단으로 빠져나가 외부인과 새벽까지 술자리를 가졌습니다.'},{kbo:72,kf:1000,svc:0,t:'집단 숙소 이탈 술자리',d:'동료들과 숙소 규정을 어기고 외부인과 술자리를 가진 사실이 드러나 리그 전체가 들끓고 있습니다.'}]},
  sns:{t:'SNS 막말',kbo:0,club:[5,15,50],cf:[100,500,2000],sp:50,fan:5,press:5,d:'개인 SNS에 팬을 비하하는 글을 올렸다가 지웠지만 캡처가 퍼졌습니다.',
    lv:[{kbo:0,kf:0,svc:0,warn:1,t:'SNS 논란',d:'개인 SNS에 올린 부적절한 글이 논란이 됐습니다.'},{kbo:0,kf:0,svc:80,t:'SNS 막말',d:'개인 SNS에 팬을 비하하는 글을 올렸다가 지웠지만 캡처가 퍼졌습니다.'},{kbo:0,kf:0,svc:120,t:'메신저 비하 유출',d:'동료·구단 관계자를 비하한 메신저 대화가 통째로 유출됐습니다.'}]},
  dui:{t:'음주운전',kbo:70,club:[10,20,30],cf:[1000,2000,3000],sp:500,fan:12,press:14,d:'음주운전으로 적발됐습니다.',
    lv:[{kbo:70,kf:0,svc:0,t:'음주운전(면허 정지)',d:'음주운전 단속에 걸려 면허 정지 처분을 받았습니다.'},{dq:365,kf:0,svc:0,t:'음주운전(면허 취소)',d:'면허 취소 수준의 음주운전으로 적발됐습니다.'},{dq:365,kf:0,svc:120,t:'음주운전 사고·은폐',d:'음주운전 사고를 내고도 구단에 알리지 않은 사실이 뒤늦게 드러났습니다.'}]}};
const SCX=[.7,1,1.6]; /* fan/press/sponsor hit by case size */
function scandLv(ty,p){ const h=rngHash('scand1124',ty,G.day,p?p.id:0)%100; return h<60?0:h<90?1:2; } /* own seed: main RNG untouched */
function scandKbo(p,L){ if(L.dq)p.susp=Math.max(p.susp||0,G.day+L.dq); else if(L.kbo)p.susp=Math.max(p.susp||0,G.day+gDays(L.kbo));
  const a=[]; if(L.dq)a.push(`실격 ${Math.round(L.dq/365)}년`); if(L.kbo)a.push(`출장정지 ${L.kbo}경기`); if(L.kf)a.push(`제재금 ${fineWon(L.kf)}`); if(L.svc)a.push(`사회봉사 ${L.svc}시간`); if(L.warn&&!a.length)a.push('엄중 경고'); return a.join(' · ')||'엄중 경고'; }
const gDays=g=>Math.round(g*1.15);
const EVH={
  /* 선수 물의: KBO 징계는 자동, 구단 자체 징계는 단장이 정한다 */
  scandal:{ w:.5, check(){ if((G.evlog||[]).some(x=>x.k==='scandal'&&x.y>=G.year-1))return null; /* 사건 다음 해는 쉰다(커뮤니티 피드백 11-11: 매 시즌 반복) */
      const L=playersOf(G.user).filter(p=>!(p.susp>G.day)&&!(p.joinY>G.year)); if(!L.length)return null; L.forEach(initPers);
      const w=L.map(p=>(p.pers.pro<=6?4:p.pers.pro<=9?1.5:.25)*(p.pers.temp>=14?2:1)); /* 프로의식 낮고 다혈질인 선수가 사고를 낸다. 성실한 선수단은 거의 없다 */
      if(R()>.2*clamp(sum(w)/L.length,.15,1.5)*fineScandMul(G.user))return null; /* 사생활 내규가 있으면 덜 생긴다(93b_fines) */ /* 선수단 성향에 따라 0.03~0.3 */
      let x=R()*sum(w), pk=L[0]; for(let i=0;i<L.length;i++){ x-=w[i]; if(x<=0){ pk=L[i]; break; } }
      return {p:pk,ty:wpick({gamble:.12,drink:.36,sns:.4,dui:.12})}; },
    make(d){ const p=d.p, S=SCAND[d.ty], v=d.v??scandLv(d.ty,p), L=S.lv[v], x=SCX[v], sp=Math.round(S.sp*x), cg=S.club[v], fa=fineFor(G.user,'priv',S.cf[v]); prInit(); G.pr.fan=clamp(G.pr.fan-Math.round(S.fan*x),0,100); G.pr.press=clamp(G.pr.press-Math.round(S.press*x),0,100); incidentCost(G.user,sp,{me:true}); /* 12-17: sponsor loss is a 돌발 비용 paid at settlement, outside 운영비 */
      const kt=scandKbo(p,L); story(p,`${L.t}로 ${ASSOC.s} 징계 (${kt})`,'inj'); news('구단',`${tshort(G.user)} ${p.name}, ${L.t} 파문`,`${L.d} ${ASSOC.s} 상벌위원회는 규약 151조(품위손상행위)를 들어 ${kt} 징계를 내렸습니다. 후원사 일부가 광고를 중단해 약 ${money(sp)}의 손실이 예상됩니다.`,-3,{ref:p.id});
      const rule=fineTier(G.user,'priv')?' (구단 내규)':'';
      evNew('scandal',`${p.name} ${L.t}: 구단 징계를 정해 주세요`,`${p.name}(${posLabel(p)}, ${p.age}세) ${L.d}\n${ASSOC.s} 징계: ${kt}\n후원 손실 약 ${money(sp)}, 팬 여론 악화, 언론 논조 악화가 이미 반영됐습니다. 구단 자체 징계 수위에 따라 여론과 후원사 반응이 달라집니다. 벌금은 선수단 기금으로 쌓거나, 실제 구단들처럼 전액 기부할 수 있습니다.`,
        [{l:'협회 징계만 따르기',fx:'선수 기분은 지키지만 "봐주기" 비판으로 팬 여론과 언론 논조가 더 떨어집니다.'},
         {l:`벌금 ${fineWon(fa)}${rule} + 출장정지 ${cg}경기`,fx:'여론은 조금 더 떨어지고 선수 기분이 내려갑니다. 무난한 선택입니다. 벌금은 선수단 기금으로 갑니다.'},
         {l:`벌금 ${fineWon(fa)} 전액 기부 + 출장정지 ${cg}경기`,fx:'벌금을 사회에 기부합니다. 같은 징계보다 팬 여론과 언론 논조가 낫습니다.'},
         {l:`벌금 ${fineWon(fa)}${rule}만 (출장정지 없음)`,fx:'선수는 계속 뜁니다. 가볍다는 말이 조금 나옵니다.'},
         {l:'시즌 아웃 (무기한 출장정지)',fx:'올 시즌 더 쓸 수 없습니다. 여론이 회복되고, 후원사 일부가 돌아올 수 있습니다.'},
         {l:'방출',fx:'남은 연봉은 그대로 주고 팀을 떠납니다. 여론은 가장 빨리 회복됩니다.'}],{ref:p.id,face:p.id,from:'운영팀',data:{pid:p.id,ty:d.ty,v,sp,fa,cg},def:1,exp:4}); },
    pick(e,i){ const p=evP(e.data.pid); const S=SCAND[e.data.ty]; if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.'; initPers(p); const base=Math.max(G.day,p.susp||0);
      const D=e.data; if(D.v==null&&i>=2)i+=2; /* old saves: 4 options (follow, club, season out, release) */ const v=D.v??0, cg=D.cg??(S.club[v]), fa=D.fa??fineFor(G.user,'priv',S.cf[v]), what=(S.lv[v]||{}).t||S.t, f={pid:p.id,ty:D.ty,sp:D.sp};
      if(i===0){ G.pr.fan=clamp(G.pr.fan-4,0,100); G.pr.press=clamp(G.pr.press-6,0,100); p.mor=clamp((p.mor??60)+4,0,100); evFollow(21,'scandal',{...f,c:0}); return '팬 여론 악화, 언론 논조 크게 악화. 선수는 구단에 고마워합니다.'; }
      if(i===1||i===2){ const dn=i===2; p.susp=base+gDays(cg); fineCase(G.user,p,'priv',what,fa,dn); G.pr.fan=clamp(G.pr.fan+(dn?1:-1),0,100); if(dn)G.pr.press=clamp(G.pr.press+2,0,100); p.mor=clamp((p.mor??60)-8,0,100); evFollow(21,'scandal',{...f,c:1});
        if(dn)news('구단',`${tshort(G.user)}, ${p.name} 벌금 ${fineWon(fa)} 전액 기부`,`구단은 ${p.name}에게 출장정지 ${cg}경기와 벌금 ${fineWon(fa)}의 자체 징계를 내리고 벌금 전액을 기부하기로 했습니다.`,1,{ref:p.id});
        return `${p.name} 출장정지가 ${cg}경기 늘고${base>G.day?` (협회 징계가 끝나는 ${dmd(base)} 다음부터 이어서, 복귀 예정 ${dmd(p.susp)})`:''} 벌금 ${fineWon(fa)}을(를) 물렸습니다${dn?'. 벌금은 전액 기부해 여론이 조금 나아졌습니다':' (선수단 기금)'}. 선수 기분 크게 하락.`; }
      if(i===3){ fineCase(G.user,p,'priv',what,fa,false); G.pr.fan=clamp(G.pr.fan-2,0,100); G.pr.press=clamp(G.pr.press-3,0,100); p.mor=clamp((p.mor??60)-3,0,100); evFollow(21,'scandal',{...f,c:1}); return `${p.name}에게 벌금 ${fineWon(fa)}만 물렸습니다(선수단 기금). 징계가 가볍다는 말이 조금 나옵니다.`; }
      if(i===4){ p.susp=Math.max(base,G.cal?G.cal.end+1:base+120); G.pr.fan=clamp(G.pr.fan+3,0,100); G.pr.press=clamp(G.pr.press+4,0,100); p.mor=clamp((p.mor??60)-20,0,100); evFollow(21,'scandal',{...f,c:2}); return `${p.name}은(는) 올 시즌 뛸 수 없습니다. 팬 여론 호전, 언론 논조 호전.`; }
      const nm=p.name; if(p.foreign)releaseForeign(p.id); else releasePlayer(p.id); G.pr.fan=clamp(G.pr.fan+4,0,100); G.pr.press=clamp(G.pr.press+5,0,100); evFollow(21,'scandal',{...f,pid:null,c:3,nm}); return `${nm}을(를) 방출했습니다. 팬 여론 호전, 언론 논조 호전.`; },
    follow(d,tid){ const S=SCAND[d.ty], here=!G.unemp&&tid===G.user; if(!here&&d.c<2)return; if(d.c>=2){ const back=Math.round((d.sp??S.sp)*.5), xk=G.spend&&G.spend.xinc>0?'xinc':'etc', led=here?Math.min(back,(G.spend&&G.spend[xk])||0):0; if(led)ledgerMe(xk,-led); /* 12-17: won back on the line the loss was booked on (old saves: 'etc') */ if(back>led)ledger(tid,'etc',-(back-led),{me:false,ho:[[['후원사 복귀',back-led]],[]]}); /* 이직으로 손실이 옛 장부에서 구단 현금으로 넘어갔으면 만회도 구단 현금으로(검수 11-09za) */ if(here)mail('마케팅팀','후원사 일부 복귀',`강한 자체 징계 뒤 광고를 중단했던 후원사 일부가 돌아왔습니다. 손실 ${money(back)}을(를) 만회했습니다.`,{kind:'재정'}); }
      else if(d.c===0){ G.pr.fan=clamp(G.pr.fan-2,0,100); mail('마케팅팀','징계 논란이 이어집니다',`"구단이 감싼다"는 비판이 계속되고 있습니다. 팬 여론이 조금 더 떨어졌습니다.`,{kind:'재정'}); } } },
  /* 출전 시간 불만: 시즌 100경기가 지난 뒤에만 생긴다. 선수는 먼저 감독에게 따지고, 그게 기사로 나오면 단장이 후속 조치를 정한다.
     감독이 스스로 수습하면(자존심이 낮을수록) 단장에게 올라오지 않고 '기회 약속' 기사로 끝난다 */
  pt:{ w:1.2, check(){ const r=G.sea&&G.sea.rec&&G.sea.rec[G.user]; if(!r||r.w+r.l+(r.t||0)<100||!G.mgr[G.user])return null;
      const reg=new Set((()=>{ const d=depth(G.user); return [...d.start,...d.sp,...d.pen.slice(0,4)].map(p=>p.id); })());
      const regs=playersOf(G.user).filter(p=>reg.has(p.id)); const bar=regs.length?avg(regs.map(ovr))-4:50;
      const L=playersOf(G.user).filter(p=>{ initPers(p); return healthy(p)&&!reg.has(p.id)&&!p.ys&&(ovr(p)>=bar||p.sal>=400||(p.age>=27&&ovr(p)>=bar-3))&&p.mor<66&&!p.promise&&!p.listed&&p.age>=22&&!(p.ptDay>G.day-60); }).sort((a,b)=>ovr(b)-ovr(a)); return L[0]||null; },
    make(p){const m=G.mgr[G.user];if(!m||evOpen().some(e=>e.k==='pt'))return null;const tn=tshort(G.user);
      if(R()<clamp((70-m.ego)/100,.1,.45)){ p.promise=mkPromise(p,30); p.mor=clamp(p.mor+5,0,100);
        news('선수',`${tn} ${p.name}, ${m.name} 감독과 면담 뒤 "기회 받겠다"`,`출전 시간 문제로 감독실을 찾은 ${p.name}에게 ${m.name} 감독이 남은 시즌 기회를 약속했습니다. 감독이 직접 수습한 일이라 프런트 개입은 없었습니다.`,0,{ref:p.id});p.ptDay=G.day;return true;}
      const hot=m.ego>=65; news('선수',`${tn} ${p.name}, ${m.name} 감독과 출전 문제로 ${hot?'언쟁':'충돌'}`,`${p.name}(${posLabel(p)}, ${p.age}세)이(가) 출전 시간 문제로 ${m.name} 감독을 찾아갔다가 ${hot?'고성이 오갔다는 이야기가 나옵니다':'서로 입장 차이만 확인했습니다'}. ${evRec(p)}.`,-1,{ref:p.id});
      const made=evNew('pt',`${p.name}-${m.name} 감독 갈등: 후속 조치`,`[기사] ${tn} ${p.name}이(가) 출전 시간 문제로 ${m.name} 감독과 ${hot?'언쟁을 벌였다':'부딪쳤다'}는 기사가 났습니다.\n선수 말: "${moraleWhy(p)}"\n감독 쪽: "${hot?'기용은 감독이 정합니다. 선수가 감독실에 와서 따질 일은 아닙니다.':'팀 사정상 지금은 어렵다고 설명했습니다.'}"\n${evRec(p)}`,
      [{l:'감독 편에 서기',fx:'감독 관계가 오르고 기강이 섭니다. 선수 기분은 크게 떨어집니다.'},
       {l:'선수 면담 뒤 감독에게 기용 건의',fx:'선수 기분이 오르고 감독 관계는 내려갑니다. 한 달 안에 기회를 못 얻으면 선수가 크게 실망합니다.'},
       p.foreign?{l:'통역과 함께 따로 면담하기',fx:'선수 기분이 조금 오릅니다. 출전은 그대로입니다. 외국인 선수는 트레이드 명단에 올릴 수 없어 교체는 외국인 화면에서 직접 정합니다.'}
        :{l:'트레이드 명단에 올리기',fx:tradeOpen()?'선수 기분이 조금 오르고, 다른 구단 제안이 올 수 있습니다.':'선수 기분이 조금 오릅니다. 트레이드는 포스트시즌 뒤에 다시 열립니다.'},
       {l:'지켜보기',fx:'둘이 알아서 풀게 둡니다. 선수 기분이 조금 떨어지고 언론은 프런트가 손 놓았다고 봅니다.'}],{ref:p.id,face:p.id,from:'홍보팀',data:{pid:p.id,hot,promN:p.playPromN||0},def:3});if(made)p.ptDay=G.day;return made;},
    pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.'; const m=G.mgr[G.user];
      if(i===0){if(m)m.rel=clamp(m.rel+4,0,100);p.mor=clamp(p.mor-9,0,100);leadAdjBoost(G.user,3,30);return `감독 관계 개선. ${p.name} 기분 크게 하락. 감독 권한을 존중한다는 메시지로 선수단 기강이 잡혔습니다.`;}
      if(i===1){playPromiseFix(p);const stale=e.data.promN!=null?e.data.promN!==(p.playPromN||0):p.playPromLast&&p.playPromLast.tid===p.team&&e.day!=null&&e.day<=p.playPromLast.d;if(p.promise||stale)return `${p.name}의 출전 약속이 이미 진행되었거나 끝났습니다. 이전 갈등으로 출전 기준과 기한을 다시 시작하지 않았습니다.`;p.promise=mkPromise(p,30); p.mor=clamp(p.mor+8,0,100); const d=m&&m.ego>=70?5:3; if(m)m.rel=clamp(m.rel-d,0,100); return `${p.name} 기분 크게 상승, 감독 관계 악화. 한 달 뒤 기회를 얻었는지 알려 드립니다.`; }
      if(i===2&&p.foreign){ p.mor=clamp(p.mor+3,0,100); return `${p.name}과(와) 통역을 두고 따로 이야기했습니다. 기분 상승. 출전은 감독 결정 그대로입니다.`; } /* 외국인은 트레이드 명단에 오르지 않는데 '올렸다'고만 나오던 문제(꺼끼꺼 11-12) */
      if(i===2){ listPlayer(p.id); p.mor=clamp(p.mor+3,0,100); return `${p.name}을(를) 트레이드 명단에 올렸습니다. 기분 상승.`; }
      p.mor=clamp(p.mor-4,0,100); prInit(); G.pr.press=clamp(G.pr.press-1,0,100); return `${p.name} 기분 하락, 언론 조금 악화.`; } },
  /* 2군 유망주 콜업 여론 */
  call:{ w:1.1, check(){ if(!entryOn())return null;
      const L=playersOf(G.user).filter(p=>!p.e1&&!p.ys&&healthy(p)&&canUp(p)).map(p=>{ const h=seasonTotal(p,G.year,'퓨처스'); if(!h)return null;
        if(p.isP){ if(h.outs<75)return null; const era=h.er*27/h.outs; return era<=3.2?{p,h,s:3.2-era}:null; }
        if(h.pa<50)return null; const ops=bRate(h).ops; return ops>=.84?{p,h,s:ops-.84}:null; }).filter(Boolean).sort((a,b)=>b.s-a.s); return L[0]||null; },
    make(x){ const p=x.p; evNew('call',`${p.name} 콜업 여론`,`2군에서 ${p.name}(${posLabel(p)}, ${p.age}세)이(가) ${statLine(x.h,p)}로 활약 중입니다. 팬 커뮤니티에서 1군에 올리라는 목소리가 커지고 있습니다.`,
      [{l:'감독에게 콜업 요청',fx:'감독이 받아들이면 바로 1군에 등록됩니다. 거절하면 감독 관계가 조금 내려갑니다. 한 달 뒤 1군 성적을 보고합니다.'},
       {l:'2군에서 더 키운다',fx:'팬 여론이 조금 내려갑니다. 야망이 큰 선수는 실망합니다.'}],{ref:p.id,face:p.id,from:'스카우트팀장',data:{pid:p.id},def:1}); },
    pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '이미 팀을 떠난 선수입니다.';
      if(i===0){ const r=reqEntry(p.id,true); if(p.e1){ G.pr.fan=clamp(G.pr.fan+2,0,100); const h=seasonTotal(p,G.year,'1군'); evFollow(30,'call',{pid:p.id,ev:e.id,pa:h?h.pa:0,outs:h?h.outs:0}); } return r; }
      G.pr.fan=clamp(G.pr.fan-2,0,100); initPers(p); if(p.pers.amb>=13){ p.mor=clamp(p.mor-6,0,100); return `팬 여론 조금 악화. ${p.name}은(는) 실망한 기색입니다. 기분 하락.`; } return '팬 여론 조금 악화. 선수는 묵묵히 준비하겠다고 합니다.'; },
    follow(d){ const p=evP(d.pid); if(!p||p.team!==G.user)return; const h=seasonTotal(p,G.year,'1군');
      const t=h?`${p.name} 콜업 한 달: 1군 ${statLine(h,p)}${p.e1?'':' · 지금은 2군으로 내려가 있습니다'}`:`${p.name} 콜업 한 달: 1군 기회를 거의 얻지 못했습니다.`; evResult(d.ev,t); note('엔트리',t,p.id); } },
  /* 감독의 보강 요청 */
  reinf:{ w:1, check(){ const m=G.mgr[G.user]; if(!m||m.interim||G.day>KD(7,24)||!tradeOpen()||rosterN(G.user)>=ROSTER_MAX)return null; if(mreqBusy(m))return null; /* 진행 중인 감독 보강 요청이 있거나 정원이 찼으면 또 조르지 않는다 */ if(G.day-(G.mgrReqD??-99)<45)return null; /* 감독 보강 요청(자리 요청)과 겹치지 않게 */
      const all=G.teams.map(t=>({t:t.id,d:depth(t.id)})); const rk=f=>{ const vs=all.map(x=>({t:x.t,v:f(x.d)})).sort((a,b)=>b.v-a.v); return vs.findIndex(x=>x.t===G.user)+1; };
      const L=[['선발진',rk(d=>avg(d.sp.slice(0,5).map(spV)))],['불펜',rk(d=>avg(d.pen.slice(0,5).map(penV)))],['타선',rk(d=>avg(d.start.map(offV)))]].sort((a,b)=>b[1]-a[1]);
      if(L[0][1]<8)return null; const area=L[0][0]; const d=all.find(x=>x.t===G.user).d; const cur={선발진:d.sp.slice(0,5),불펜:d.pen.slice(0,5),타선:d.start}[area]; const fl=cur.length?Math.min(...cur.map(ovr)):0; const inA=p=>area==='타선'?!p.isP:p.isP&&pSlot(p)===(area==='선발진'?'SP':'RP');
      if(Object.values(G.players).some(p=>p.team===G.user&&!p.ys&&inA(p)&&ovr(p)>=fl+3&&mgrSoonBack(p,30)))return null; /* 그 쪽 주전이 곧 돌아오면(부상·대표팀·연수·전역) 보강을 조르지 않는다(사용자 11-16, 감독 요청과 같은 판정) */
      return {area,rank:L[0][1]}; },
    make(x){ const m=G.mgr[G.user]; G.mgrReqD=G.day; evNew('reinf',`감독의 ${x.area} 보강 요청`,`${m.name} 감독: "우리 ${x.area}이(가) 리그 ${x.rank}위입니다. 이대로는 버티기 어렵습니다. 보강을 부탁드립니다."`,
      [{l:'30일 안에 보강 약속',fx:'감독 관계가 오릅니다. 30일 안에 트레이드·외국인 교체 등으로 선수를 데려오지 못하면 크게 떨어집니다.'},
       {l:'지금 전력으로 버티자',fx:'감독 관계가 내려갑니다.'},
       {l:'내부에서 해결하겠다',fx:'2군 유망주·백업을 올려 그 자리를 맡기겠다고 답합니다. 감독이 우리 선수단을 보고 맡길 선수가 있다고 보면 약속이 되고(30일 안에 그 선수가 그 자리를 맡으면 관계 개선), 없다고 보면 거절로 받아들여 관계가 내려갑니다.'}],{from:'감독실',data:{area:x.area},def:1}); },
    pick(e,i){ const m=G.mgr[G.user]; if(!m)return ''; if(i===0){ m.rel=clamp(m.rel+4,0,100); evFollow(30,'reinf',{ev:e.id,day:G.day,area:e.data.area,mid:m.id}); return '감독 관계 개선. 30일 안에 선수를 데려와야 합니다.'; }
      if(i===2){ const c=reinfInner(e.data.area,m); if(!c){ m.rel=clamp(m.rel-7,0,100); return `${m.name} 감독: "우리 선수단에 그 자리를 맡길 선수가 보이지 않습니다." 감독은 거절로 받아들였습니다. 감독 관계 악화.`; }
        m.rel=clamp(m.rel+2,0,100); const mv=reinfMove(c,e.data.area); evFollow(30,'reinf',{ev:e.id,day:G.day,area:e.data.area,mid:m.id,inner:c.id}); return `${m.name} 감독: "${c.name}(${posLabel(c)})라면 맡겨 볼 만합니다. 30일 안에 그 자리에서 쓰겠습니다." 약속이 됐습니다.${mv}`; }
      m.rel=clamp(m.rel-5,0,100); return '감독 관계 악화. 감독은 아쉬운 표정입니다.'; },
    follow(d){ const m=G.mgr[G.user]; if(!m||m.id!==d.mid)return;
      if(d.inner!=null){ const c=G.players[d.inner], on=!!c&&c.team===G.user&&reinfGroup(d.area,depth(G.user)).some(q=>q.id===c.id);
        if(on){ m.rel=clamp(m.rel+5,0,100); const t=`${m.name} 감독: "${c.name}이(가) 그 자리를 잘 맡아 주고 있습니다. 내부에서 해결한다는 말씀이 맞았습니다." 감독 관계 개선.`; evResult(d.ev,t); note('감독',t); }
        else { m.rel=clamp(m.rel-8,0,100); const t=`${m.name} 감독: "내부에서 해결하겠다고 하셨는데 ${c?c.name+'은(는) ':''}그 자리에 오지 않았습니다." 약속 불이행으로 감독 관계 악화.`; evResult(d.ev,t); stop('감독',t); } return; }
      const got=evSince(d.day);
      if(got.length){ m.rel=clamp(m.rel+6,0,100); if(!G.form||G.day>G.form.until)G.form={until:G.day+14,b:.6}; const t=`${m.name} 감독: "약속을 지켜 주셨습니다. ${got.slice(0,2).map(p=>p.name).join(', ')} 합류로 선수단 분위기가 살아났습니다." 감독 관계 개선, 2주간 팀 분위기 상승.`; evResult(d.ev,t); note('감독',t); }
      else { m.rel=clamp(m.rel-10,0,100); const t=`${m.name} 감독: "보강 약속은 어떻게 된 겁니까?" 30일이 지났지만 데려온 선수가 없습니다. 감독 관계 크게 악화.`; evResult(d.ev,t); stop('감독',t); } } },
  /* 더그아웃 충돌 */
  clash:{ w:.8, check(){ if(R()>.4)return null; const ps=playersOf(G.user).filter(p=>{ initPers(p); return healthy(p)&&p.pers.temp>=15&&p.mor<70&&isRegular(p); }); if(!ps.length)return null;
      const a=ps[Math.floor(R()*ps.length)]; const others=playersOf(G.user).filter(p=>p.id!==a.id&&healthy(p)&&isRegular(p)); if(!others.length)return null; return {a,b:others[Math.floor(R()*others.length)]}; },
    make(x){ evNew('clash',`더그아웃 충돌: ${x.a.name}`,`${x.a.name}이(가) ${x.b.name}와(과) 더그아웃에서 언성을 높였습니다. 기사로 나가기 전에 정리해야 합니다.`,
      [{l:'경고로 끝낸다',fx:'조용히 넘어갑니다. 언론에 새어 나갈 수 있습니다.'},
       {l:'출장 정지 5일',fx:`${x.a.name}은(는) 5일간 못 뛰고 기분이 크게 떨어집니다. 기강이 서서 2주간 팀 분위기가 오릅니다.`},
       x.a.foreign?{l:'벌금 징계(구단 내규)',fx:`${x.a.name}에게 구단 내규로 벌금을 매깁니다. 출전은 그대로이고 기분이 떨어집니다. 외국인 선수는 트레이드할 수 없어 매물로 올리지 않습니다.`}
        :{l:'트레이드 명단에 올리기',fx:tradeOpen()?'갈등을 정리합니다. 다른 구단이 싸게 보려 할 수 있습니다.':'갈등을 정리합니다. 트레이드는 포스트시즌 뒤에 다시 열립니다.'}],{ref:x.a.id,face:x.a.id,from:'수석코치',data:{a:x.a.id,b:x.b.id},def:0}); },
    pick(e,i){ const a=evP(e.data.a); if(!a||a.team!==G.user)return '';
      if(i===0){ a.mor=clamp(a.mor-3,0,100); if(R()<.4){ news('선수',`${tshort(G.user)} 더그아웃 불화설`,`${a.name}이(가) 동료와 충돌했다는 이야기가 흘러나왔습니다. 구단은 "별일 아니다"라고 밝혔습니다.`,-2,{ref:a.id}); return '경고로 마무리했지만 이야기가 언론에 새어 나갔습니다. 언론 논조 하락.'; } return '조용히 마무리했습니다.'; }
      if(i===1){ a.susp=G.day+5; a.mor=clamp(a.mor-12,0,100); G.form={until:G.day+14,b:.5}; for(const p of playersOf(G.user))if(p.id!==a.id&&p.pers&&p.pers.pro>=13)p.mor=clamp(p.mor+2,0,100); return `${a.name} 5일 출장 정지(기분 크게 하락). 2주간 팀 분위기 상승.`; }
      if(a.foreign){ a.mor=clamp(a.mor-6,0,100); for(const p of playersOf(G.user))if(p.id!==a.id&&p.pers&&p.pers.pro>=13)p.mor=clamp(p.mor+1,0,100); return `${a.name}에게 구단 내규에 따라 벌금을 매겼습니다. 기분 하락. 출전은 그대로입니다.`; } /* 외국인 선수는 트레이드 대상이 아니다(커뮤니티 제보 11-11) */
      listPlayer(a.id); return `${a.name}을(를) 트레이드 명단에 올렸습니다.`; } },
  /* 연패 기자회견 */
  press:{ w:1.3, check(){ const L=(G.sea.tl&&G.sea.tl[G.user])||[]; if(L.length<6)return null; const last=L.slice(-5); return last.every(x=>x[0]<0)?{n:(()=>{ let n=0; for(let i=L.length-1;i>=0&&L[i][0]<0;i--)n++; return n; })()}:null; },
    make(x){ const r=G.sea.rec[G.user]; evNew('press',`${x.n}연패, 기자회견`,`${x.n}연패로 시즌 ${r.w}승 ${r.l}패가 됐습니다. 기자들이 단장의 입장을 묻고 있습니다.`,
      [{l:'감독 신임 표명',fx:'감독 관계가 크게 오릅니다. 그래도 계속 지면 언론이 단장 책임론을 꺼냅니다.'},
       {l:'선수단 분발 촉구',fx:'프로의식이 높은 선수는 2주간 분발하고, 나머지는 기분이 내려갑니다.'},
       {l:'말을 아낀다',fx:'언론 논조가 조금 내려갑니다.'}],{from:'홍보팀',data:{n:x.n},def:2,exp:3}); },
    pick(e,i){ const m=G.mgr[G.user]; const r=G.sea.rec[G.user]; const base={w:r.w,l:r.l,ev:e.id,i};
      if(i===0){ if(m)m.rel=clamp(m.rel+8,0,100); news('언론',`단장 "${m?m.name:'감독'} 감독 믿는다"`,`연패 속에서도 단장은 감독에게 힘을 실어 줬습니다.`,1); evFollow(10,'press',base); return '감독 관계 크게 개선. 10일 뒤 성적에 따라 여론이 갈립니다.'; }
      if(i===1){ let up=0,dn=0; for(const p of playersOf(G.user)){ initPers(p); if(p.pers.pro>=13){ p.form={until:G.day+14,b:.8}; up++; } else { p.mor=clamp(p.mor-5,0,100); dn++; } } evFollow(10,'press',base); return `${up}명은 분발(2주), ${dn}명은 기분 하락.`; }
      G.pr.press=clamp(G.pr.press-3,0,100); return '언론 논조 악화.'; },
    follow(d){ const r=G.sea.rec[G.user]; const w=r.w-d.w, l=r.l-d.l; const good=w>l;
      let t=`기자회견 뒤 10일: ${w}승 ${l}패.`; if(d.i===0&&!good){ news('언론',`연패 탈출 실패… 단장 책임론`,`단장이 감독을 공개적으로 신임했지만 반등은 없었습니다.`,-2); t+=' 반등이 없어 단장 책임론 기사가 나왔습니다.'; } else if(good)t+=' 분위기 반전에 성공했습니다.';
      evResult(d.ev,t); note('언론',t); } },
  /* 베테랑 멘토 */
  vet:{ w:.6, check(){ if(ME()<0||mentorWasPaid(ME())||vetProposalYear(ME())===G.year)return null; const L=playersOf(G.user).filter(p=>{ initPers(p); return p.age>=33&&p.pers.pro>=13&&!p.foreign; }).sort((a,b)=>b.age-a.age); return L[0]||null; },
    make(p){ (G.vetAskByClub=G.vetAskByClub||{})[ME()]=G.year; evNew('vet',`${p.name}의 제안`,`베테랑 ${p.name}(${p.age}세)이(가) 젊은 선수들을 따로 챙기고 싶다고 합니다. 코치진도 반기는 분위기입니다.`,
      [{l:'멘토 역할 맡기기 (수당 5천만)',fx:'올 시즌 24세 이하 선수 성장이 조금 빨라지고, 본인 기분이 오릅니다.'},
       {l:'선수로 집중해 달라',fx:'변화가 없습니다. 본인은 조금 서운해합니다.'}],{ref:p.id,face:p.id,from:p.name,data:{pid:p.id},def:1}); },
    /* 비서 기준: 자동 판단은 AI 구단 멘토 지정과 같은 함수(mentorWhy: 긴축·쓸 수 있는 돈·24세 이하 선수) */
    autoPick(e,pol){ if(pol==='yes')return 0; if(pol==='no')return 1; const why=mentorWhy(G.user); e.why=why?`자동 판단: ${why}`:'자동 판단: 수당을 낼 여유가 있고 24세 이하 선수가 있음'; return why?1:0; },
    pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '';
      if(i===0){ mentorRemember(ME(),{id:p.id,y:G.year}); team(ME()).mentorDoneY=G.year; ledgerMe('etc',50); p.mor=clamp(p.mor+8,0,100); return `${p.name} 멘토 지정. 올 시즌 젊은 선수들 성장에 도움이 됩니다. 수당 5천만.`; }
      p.mor=clamp(p.mor-3,0,100); return `${p.name} 기분 하락.`; } },
  /* 마케팅 행사 */
  fan:{ w:.6, check(){ const n=(G.evlog||[]).filter(x=>x.k==='fan'&&x.y===G.year).length; return n<2&&G.pr.fan<56&&!team(G.user).indie?{fan:Math.round(G.pr.fan)}:null; },
    make(x){ evNew('fan','팬 행사 제안',`마케팅팀이 팬 행사를 제안했습니다. 현재 팬 여론은 ${x.fan}입니다.`,
      [{l:'팬 사인회·할인 주간 (2억)',fx:'팬 여론이 크게 오르고 구단 인기도 조금 오릅니다.'},
       {l:'유니폼 증정 경기 (8천만)',fx:'팬 여론이 조금 오릅니다.'},
       {l:'하지 않는다',fx:'변화가 없습니다.'}],{from:'마케팅팀',def:2}); },
    pick(e,i){ const t=team(G.user);
      if(i===0){ ledgerMe('etc',200); G.pr.fan=clamp(G.pr.fan+8,0,100); t.pop=clamp(t.pop+.01,0,1.5); return '2억 지출. 팬 여론 크게 호전, 구단 인기 소폭 상승.'; }
      if(i===1){ ledgerMe('etc',80); G.pr.fan=clamp(G.pr.fan+3,0,100); return '8천만 지출. 팬 여론 호전.'; } return ''; } },
  /* FA 앞둔 주축의 다년계약 요구 */
  agent:{ w:.8, check(){ const top=playersOf(G.user).map(ovr).sort((a,b)=>b-a); const bar=top[11]||50; const L=playersOf(G.user).filter(p=>canExtend(p)&&p.age<=34&&!p.faC&&p.svc===faSvc(p)-1&&faUpcoming(p).length>0&&ovr(p)>=bar&&!p.agentY); /* cafe 12-16: the season-end FA check itself (faUpcoming, same rule as the offseason): re-qualification waits and posting returnees no longer get '올 시즌 뒤 FA' mail */ /* 다년계약을 실제로 협상할 수 있는 선수만(피드백 11-17 연장: 35세 이상은 요구만 오고 협상 버튼이 없었다) */ return L.sort((a,b)=>ovr(b)-ovr(a))[0]||null; },
    make(p){ p.agentY=G.year; evNew('agent',`${p.name} 측, 다년계약 요구`,`${(faUpcoming(p)[0]||{}).sure===false?'올해 1군 등록일수를 채우면 시즌 뒤 FA가 되는':'올 시즌 뒤 FA가 되는'} ${p.name}(${posLabel(p)}, ${p.age}세)의 에이전트가 시즌 중 다년계약 협상을 원합니다.\n${evRec(p)}`,
      [{l:'다년계약 협상하기',fx:'연장 협상 화면이 열리고 조건을 제시합니다. 협상이 틀어지면 기분이 내려갈 수 있습니다.'},
       {l:'시즌 끝나고 이야기하자',fx:'선수 기분이 조금 내려가고, FA 시장에 나갈 가능성이 커집니다.'}],{ref:p.id,face:p.id,from:'에이전트',data:{pid:p.id},def:1}); },
    pick(e,i){ const p=evP(e.data.pid); if(!p)return ''; if(i===0){ const why=extWhy(p); return why?`연장 협상을 열 수 없습니다: ${why}`:'연장 협상 화면에서 다년계약 조건을 제시하세요. 이 소식의 \'연장 협상 열기\'나 선수 화면 위 \'연장 협상\' 버튼으로 다시 열 수 있습니다.'; } p.mor=clamp(p.mor-5,0,100); return `${p.name} 기분 하락.`; },
    acts(e,i){ const p=evP(e.data.pid); return i===0&&p&&canExtend(p)?[{l:'연장 협상 열기',a:'extNgt',v:p.id}]:[]; } }, /* 결정 뒤에도 소식에 협상 버튼을 남긴다(피드백 11-17 연장) */
  /* 주전 슬럼프 */
  slump:{ w:1.1, check(){ const d=depth(G.user); const L=d.start.filter(p=>(p.l10||[]).length>=8).map(p=>{ const L=p.l10; const ab=sum(L.map(x=>x[0])),h=sum(L.map(x=>x[1])),bb=sum(L.map(x=>x[3])),xb=sum(L.map(x=>x[5]||0)),sf=sum(L.map(x=>x[6]||0)); if(ab<25)return null; const hp=sum(L.map(x=>x[7]||0)); const ops=(h+bb+hp)/(ab+bb+hp+sf)+(h+xb)/ab; return ops<.5?{p,ops,avg:h/ab}:null; }).filter(Boolean).sort((a,b)=>a.ops-b.ops); return L[0]||null; },
    make(x){ const p=x.p; evNew('slump',`${p.name}, 깊은 슬럼프`,`주전 ${p.name}(${posLabel(p)})이(가) 최근 10경기(${dmd(G.day)} 기준) 타율 ${fmt3(x.avg)}, OPS ${fmt3(x.ops)}에 그치고 있습니다. 전력분석팀은 타격 밸런스가 무너졌다고 봅니다.\n시즌 기록: ${evLine(p)}`,
      [{l:'2군에서 조정 (말소 요청)',fx:'감독이 받아들이면 10일 이상 2군에서 조정합니다. 돌아오면 2주간 컨디션이 좋아집니다. 본인 기분은 내려갑니다.'},
       {l:'면담으로 다잡기',fx:'프로의식이 높은 선수는 2주간 분발합니다. 아니면 기분만 내려갑니다.'},
       {l:'믿고 기다린다',fx:'변화가 없습니다. 선수 기분이 조금 오릅니다.'}],{ref:p.id,face:p.id,from:'전력분석팀',data:{pid:p.id},def:2}); },
    pick(e,i){ const p=evP(e.data.pid); if(!p||p.team!==G.user)return '';
      if(i===0){ const r=reqEntry(p.id,false); if(!p.e1){ p.mor=clamp(p.mor-6,0,100); p.form={until:G.day+24,b:.9}; evFollow(25,'slump',{pid:p.id,ev:e.id}); } return r; }
      if(i===1){ initPers(p); if(p.pers.pro>=12){ p.form={until:G.day+14,b:.9}; p.mor=clamp(p.mor+2,0,100); evFollow(15,'slump',{pid:p.id,ev:e.id}); return `${p.name}: "다시 준비하겠습니다." (2주간 분발)`; } p.mor=clamp(p.mor-6,0,100); return `${p.name}: "저도 답답합니다." 기분 하락.`; }
      p.mor=clamp(p.mor+3,0,100); return `${p.name} 기분 상승.`; },
    follow(d){ const p=evP(d.pid); if(!p)return; const L=p.l10||[]; const ab=sum(L.map(x=>x[0])),h=sum(L.map(x=>x[1])); const t=ab?`${p.name} 조정 이후 최근 10경기 타율 ${fmt3(h/ab)}.`:`${p.name}은(는) 아직 1군 경기에 나오지 않았습니다.`; evResult(d.ev,t); note('경기',t,p.id); } },
  /* 외국인 선수 부진 */
  fx:{ w:1, check(){ if(G.day>foreignDL())return null; const L=foreignOf(G.user).filter(p=>!p.fxAsk&&fReplLeft(G.user,p.foreign)>0).map(p=>{ const h=seasonTotal(p,G.year,'1군'); if(!h)return null;
        if(p.isP){ if(h.outs<120)return null; const era=h.er*27/h.outs; return era>=5.4?{p,h,s:era}:null; } if(h.pa<120)return null; const ops=bRate(h).ops; return ops<fOpsBar(p,.7)?{p,h,s:1-ops}:null; }).filter(Boolean).sort((a,b)=>b.s-a.s); return L[0]||null; },
    make(x){ const p=x.p; p.fxAsk=G.year; evNew('fx',`외국인 ${p.name} 부진`,`${p.name}이(가) ${statLine(x.h,p)}에 머물고 있습니다. 교체 여론이 나옵니다. 교체 기한은 8월 15일입니다.`,
      [{l:'교체 후보 보기',fx:'외국인 시장으로 이동합니다. 교체하면 남은 연봉을 정산합니다.'},
       {l:'한 달 더 지켜본다',fx:'한 달 뒤 성적을 다시 보고합니다. 그사이 교체 기한이 지날 수 있습니다.'}],{ref:p.id,face:p.id,from:'전력분석팀',data:{pid:p.id},def:1}); },
    pick(e,i){ const p=evP(e.data.pid); if(!p)return ''; if(i===0)return '외국인 시장에서 교체 후보를 확인하세요.'; const h=seasonTotal(p,G.year,'1군'); evFollow(30,'fx',{pid:p.id,ev:e.id}); return '한 달 뒤 다시 보고합니다.'; },
    follow(d){ const p=evP(d.pid); if(!p||p.team!==G.user)return; const h=seasonTotal(p,G.year,'1군'); const t=`${p.name} 한 달 뒤: ${h?statLine(h,p):'기록 없음'}.`; evResult(d.ev,t); note('경기',t,p.id); } },
  /* 부상 조기 복귀 (부상 순간에 발생) */
  inj:{ pick(e,i){ const p=evP(e.data.pid); if(!p)return ''; if(e.data.opts){ const o=e.data.opts[i]; if(injToken(p)!==e.data.injId)return '이 결정 이후 새 진단이 있어 적용하지 않았습니다.'; return injTreatApply(p,o,e.data.injId,G.user)||'예정대로 치료합니다.'; } /* 12-06i treatment (45c) */ if(!injMatches(p,{...e.data,day:e.day}))return '이 결정 이후 새 진단이 있어 이전 복귀 계획은 적용하지 않았습니다.'; if(i===0&&p.injOut>0){ const before=p.injOut; injSetRemaining(p,Math.max(2,Math.round(p.injOut*.6))); p.rush=G.day+p.injOut+30; p.rushRet=1;p.rushId=injToken(p);delete p.injB;injSync(p);evFollow(p.injOut+30,'inj',{pid:p.id,n:p.injHist.length,injId:injToken(p),ev:e.id}); return `복귀 예정 ${before}일 → ${p.injOut}일. 예상 복귀 ${injRetTxt(p)}. 복귀 후 한 달은 부상 위험 3배.`; } return '예정대로 재활합니다.'; },
    follow(d,tid){ const p=evP(d.pid); if(!p){evResult(d.ev,'조기 복귀 뒤 선수가 리그를 떠났습니다.');return;} if(injMatches(p,d)&&(p.rushRet||p.rush>G.day)){ (G.evf=G.evf||[]).push({day:G.day+(p.rushRet?p.injOut+30:p.rush-G.day),k:'inj',data:d,tid:tid??G.user}); return; } const t=!injMatches(p,d)||p.injOut>0?`${p.name} 조기 복귀 뒤 다시 다쳤습니다.`:p.team!==(tid??G.user)?`${p.name}은(는) 조기 복귀 뒤 팀을 떠났습니다.`:`${p.name} 조기 복귀 뒤 한 달 동안 탈 없이 지냈습니다.`;evResult(d.ev,t);if(!G.unemp&&tid===G.user)note('복귀',t,p.id); } }
};
function evInjury(p,days,reg){ if(p.team!==G.user||period()!=='season'||days<12||days>70||evOpen().some(e=>e.k==='inj'&&e.data.pid===p.id&&injMatches(p,{...e.data,day:e.day})))return; if(!(reg??isRegular(p)))return; /* 각 주전·진단마다 한 결정 */
  evNew('inj',`${p.name} 복귀 시점`,`${p.name}이(가) 부상으로 약 ${days}일 빠집니다. 의무팀은 무리하면 일찍 돌아올 수 있다고 합니다.`,
    [{l:'조기 복귀',fx:'빨리 돌아오지만, 복귀 후 한 달 동안 부상 위험이 3배입니다.'},
     {l:'정상 재활',fx:'예정대로 복귀합니다.'}],{ref:p.id,face:p.id,from:'팀 닥터 · 의무팀',data:{pid:p.id,injId:injToken(p),n:(p.injHist||[]).length},def:1,exp:2}); injSync(p); }
/* cafe 11-26 (질수없뜸): '내부에서 해결하겠다' for the manager's reinforcement request. The group is the area's current core in depth():
   선발진 = top-5 SP, 불펜 = top-5 pen, 타선 = starting nine. A candidate outside it is credible when close to the weakest member (ovr >= floor - 1),
   or a younger arm/bat with clear upside (age <= 25, ovr >= floor - 3, pot >= floor + 8). A youth-minded manager (youth >= 60) accepts 2 points lower. No RNG */
/* cafe 12-16: the manager who says "I'll use him there" now puts it into the pitching plan at once (the club role request the GM page uses, 77_pitch_role),
   so a starter named for the bullpen leaves the rotation instead of the promise quietly failing. No RNG; batters keep the manager's lineup as before. */
function reinfMove(c,area){ if(!c||!c.isP||area==='타선')return ''; const k=area==='불펜'?'rp':'sp'; if(rpPlanOf(G.user,c)===k)return '';
  (G.prole=G.prole||{})[c.id]={k,d:G.day,tid:G.user}; if(k==='rp')c.role='RP'; else try{ roleSync(G.user); }catch(x){}
  return k==='rp'?` ${c.name}은(는) 불펜으로 옮깁니다.`:` ${c.name}은(는) 선발 경쟁에 들어갑니다.`; }
function reinfGroup(area,d){ return area==='선발진'?d.sp.slice(0,5):area==='불펜'?d.pen.slice(0,5):d.start; }
function reinfInner(area,m){ const d=depth(G.user), cur=reinfGroup(area,d); if(!cur.length)return null; const fl=Math.min(...cur.map(ovr)), ids=new Set(cur.map(p=>p.id)), slack=(m&&(m.youth||0)>=60)?2:0;
  const fits=p=>area==='타선'?!p.isP:area==='선발진'?p.isP&&(p.r&&p.r.sta||0)>=45:p.isP;
  const L=playersOf(G.user).filter(p=>!ids.has(p.id)&&!p.ys&&!p.foreign&&healthy(p)&&fits(p)).filter(p=>ovr(p)>=fl-1-slack||(p.age<=25&&ovr(p)>=fl-3-slack&&(p.pot||0)>=fl+8));
  return L.sort((a,b)=>ovr(b)-ovr(a))[0]||null; }
