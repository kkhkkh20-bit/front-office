/* 당시 소식의 업무 상태. 읽음과 완료는 별개이며, 기록을 여는 링크는 계속 쓸 수 있다. */
const MAIL_TASK_ACTS=new Set(['evPick','ivOpen','ivSkip','faOpen','faMatch','faFinalKeep','faFinalDrop','faLL','faLLDrop','agPitchOk','faInt','faRaise','faQuit','renewMgr','mdRep','mdGoal','posReqOk','posReqNo','posConv','proleSet','keepP','listP','fcampSet','stKeep','stLet','cmKeep','cmLet','jobYes','jobNo','pactKeep','pactEnd','scoutPlanGo','tripPlanGo','handOff','retNo','cwOpen','fdBegin','pmgmt','expGmCancel','stRenew','stRenewAll','holdPay','holdMid','sntYes','sntNo']);
const mailStamp=m=>m.day0??m.day;
const mailEnd=(text,expired=false)=>({label:expired?'기한 종료':'처리 완료',text,expired});
/* 이전 구단 업무: 같은 구단으로 돌아오면 다시 열리므로 종료 상태로 저장하지 않는다(검수 11-09za) */
const MAIL_CLUB_TXT='이전 구단에서 받은 업무입니다. 현재 구단에서는 처리할 수 없습니다.';
const MAIL_CONTRACT_ENDED='이미 연봉 계약을 확정했거나 협상 기간이 끝났습니다.';
const mailHoldAction=a=>a.a==='holdPay'||a.a==='holdMid';
const mailOldYear=m=>dobj(mailStamp(m)).y!==G.year;
function mailActionStatus(m,a){
  if(m.gpBrief){
    if(G.unemp||m.ctx?.tid!==G.user)return mailEnd(MAIL_CLUB_TXT,true);
    if(a.a==='gpReviewBox'&&!(G.games||[]).some(g=>g.gid===m.sgid))
      return {label:'보관 종료',text:'이 경기의 박스스코어 보관 기간이 지났습니다.'};
    if(m.gpBrief.type==='pre'&&m.gpBrief.playoff&&!gpSeriesContains(m.gpBrief))return {label:'지난 경기',text:'해당 차전의 준비 기간이 지났습니다.'};
    if(m.gpBrief.type==='pre'&&m.gpBrief.series&&!gpSeriesContains(m.gpBrief))return {label:'지난 시리즈',text:'이 시리즈의 준비 기간이 지났습니다.'};
    if(m.gpBrief.type==='pre'&&!m.gpBrief.series&&m.gpBrief.d<=G.day)return {label:'지난 경기',text:'이 경기의 준비 기간이 지났습니다.'};
  }
  if(a.a==='medRest'){ if(!injRiskMailRestOpen(m,a))return mailEnd('보고일로부터 7일이 지나 휴식 요청 기간이 끝났습니다.',true);
    if(!a.done&&(G.unemp||(m.ctx?.tid!=null&&m.ctx.tid!==G.user)))return mailEnd(MAIL_CLUB_TXT,true); /* report from a former club (job change) */
    if(!a.done){ const b=injRiskRestBlock(G.players[+a.v]); if(b)return mailEnd(b,true); } }
  if(a.done)return mailEnd(a.done==='skip'?'다른 안을 선택해 처리했습니다.':a.res||'이미 처리했습니다.');
  const id=String(a.v??'').split(':')[0],p=G.players[+id],d=mailStamp(m),old=mailOldYear(m),c=m.ctx||{};
  if(MAIL_TASK_ACTS.has(a.a)&&!['jobYes','jobNo','expGmCancel'].includes(a.a)&&(G.unemp||(c.tid!=null&&c.tid!==G.user)))return mailEnd(MAIL_CLUB_TXT,true);
  if(mailHoldAction(a)){
    if(!/^\d+$/.test(String(a.v??''))||!p||p.team!==G.user)return mailEnd('대상 선수가 우리 구단을 떠났거나 더 이상 처리할 수 없습니다.',true);
    const h=p.hold,y=+(c.contract??(dobj(d).m<=2?dobj(d).y-1:dobj(d).y));
    if(!h||typeof h!=='object'||!Number.isFinite(h.off)||!Number.isFinite(h.ask)||h.off<=0||h.ask<=0)return mailEnd('이미 연봉 계약을 마쳤거나 미계약 상태가 아닙니다.');
    if(h.d!==d||G.day<h.d||!Number.isFinite(y)||G.year<y||G.year>y+1||(G.contract?.y!=null&&G.contract.y>y))return mailEnd('당시 연봉 미계약 협상은 끝났습니다.',true);
    return null; /* 일괄 마감(C.done) 뒤에도 이 선수의 미계약 협상은 계속된다. */
  }
  if(a.a==='watchPlan'){const d=+a.v,P=gmPlanAt(d),nx=nextGames(1)[0];if(!P||P.k!=='attend'||P.done||!nx||nx.d!==d||!gmPlanLive(d,P))return mailEnd('열리지 않거나 이미 지난 경기입니다.',true);return null;} /* 시리즈가 끝나 열리지 않는 경기의 직관 버튼(검수 11-08) */
  if(a.a==='evPick'){const e=(G.evs||[]).find(x=>String(x.id)===id);if(!e)return mailEnd('이미 처리했거나 끝난 결정입니다.');if(e.done)return mailEnd(e.fovsDone?'이직으로 후임 단장이 처리했습니다.':e.auto?(e.deleg?'맡긴 대로 담당 부서가 처리했습니다.':'답변 기한이 지나 기본안으로 처리했습니다.'):'이미 결정을 마쳤습니다.');if(evExpired(e)&&!evCanLate(e))return mailEnd('결정 답변 기한이 지났습니다.',true);return null;}
  if(a.a==='ivOpen'||a.a==='ivSkip'){const v=G.iv;if(!v||String(v.id)!==String(a.v))return mailEnd('이 인터뷰 요청은 끝났습니다.',true);if(v.done)return mailEnd(v.ans?.length?'이미 인터뷰를 마쳤습니다.':'이미 인터뷰를 거절했습니다.');return G.day>v.exp?mailEnd('인터뷰 응답 기한이 지났습니다.',true):null;}
  if(['faOpen','faMatch','faFinalKeep','faFinalDrop','faLL','faLLDrop','agPitchOk','faInt','faRaise','faQuit'].includes(a.a)){
    if(p?.team!=null)return mailEnd(p.team===G.user?'이미 우리 구단과 계약한 선수입니다.':'이미 다른 구단과 계약한 선수입니다.');
    const F=G.fa,fy=c.fa??dobj(d).y;if(!p||!F||F.closed||F.y0!==fy)return mailEnd('이 FA 협상 기간은 끝났습니다.',true);
    if(a.a==='faFinalKeep'||a.a==='faFinalDrop'){
      const x=faFinalRecord(+id),rev=+(String(a.v).split(':')[1]??0);
      if(!x||rev!==faFinalActionRev(x.q))return mailEnd('당시 최종 답변은 끝났습니다. 현재 협상실에서 변경된 조건을 확인하세요.',true);
    }
    if(a.a==='agPitchOk'){const why=agPitchBlock(+id);if(why)return mailEnd(why,true);}
    if(a.a==='faLL'||a.a==='faLLDrop'){const why=agLastLookBlock(+id,String(a.v));if(why)return mailEnd(why,true);}return null;
  }
  if(a.a==='renewMgr'){const [,tid,mid]=String(a.v).split(':'),M=G.mgr[G.user];if(!M||M.interim||old||(tid!=null&&+tid!==G.user)||(mid&&mid!==M.id))return mailEnd('당시 감독의 재계약 요청은 끝났습니다.',true);return M.yrs>0?mailEnd('이미 감독 계약을 확정했습니다.'):null;}
  if(a.a==='mdGoal'){const D=G.md;if(!D||old||D.y!==G.year||d>D.day||G.day>=D.day)return mailEnd('미디어데이가 지났습니다.',true);return D.gp?mailEnd('이미 출사표 방향을 정했습니다.'):null;}
  if(a.a==='mdRep'){const D=G.md;if(!D||old||D.y!==G.year||d>D.day||G.day>=D.day)return mailEnd('이 미디어데이의 참석자 결정 기간이 지났습니다.',true);return D.res?mailEnd('이미 미디어데이 참석 선수를 확정했습니다.'):null;}
  if(['posReqOk','posReqNo','keepP','listP','posConv','proleSet','pmgmt'].includes(a.a)){
    if(!p||p.team!==G.user)return mailEnd('대상 선수가 우리 구단을 떠났거나 더 이상 처리할 수 없습니다.',true);
    if(a.a==='pmgmt')return !canExtend(p)?mailEnd('이미 계약을 정했거나 지금은 다년계약 대상이 아닙니다.'):null;
    if(a.a==='posReqOk'||a.a==='posReqNo'){const r=p.posReq;return !r?.open||r.d>d?mailEnd('이미 답했거나 끝난 포지션 도전 요청입니다.'):null;}
    if(a.a==='keepP'||a.a==='listP'){const r=p.treq;return !r||r.done||r.day>d?mailEnd('이미 답했거나 끝난 트레이드 요청입니다.'):null;}
    if(a.a==='posConv'){const pos=String(a.v).split(':')[1];if(p.pos===pos||p.pconv?.pos===pos)return mailEnd('이미 그 포지션으로 바꿨거나 전환 훈련 중입니다.');return old?mailEnd('지난 시즌의 포지션 전환 제안입니다.',true):null;}
    if(a.a==='proleSet')return !G.prole?.[id]||G.prole[id].k!=='sp2'||old?mailEnd('이미 투수 보직을 정했거나 지난 시즌의 제안입니다.'):null;
  }
  if(a.a==='fcampSet')return !G.fcamp||G.fcamp.done||G.fcamp.y!==dobj(d).y?mailEnd('이 마무리캠프는 끝났습니다.',true):null;
  if(a.a==='stKeep'||a.a==='stLet'){const r=(G.stRaid||[]).find(x=>x.id===id&&(c.raid!=null?x.exp===c.raid:x.exp===d+7));return !r?mailEnd('이미 직원 잔류·이적을 결정한 제안입니다.'):G.day>r.exp?mailEnd('직원 영입 제안의 답변 기한이 지났습니다.',true):null;} /* 마감일 당일까지 답할 수 있다(자동 처리는 다음 날, 검수 11-07) */
  if(a.a==='cmKeep'||a.a==='cmLet'){const r=cmRaidFind(String(a.v));return !r?mailEnd('이미 코치 잔류·이적을 결정한 제안입니다.'):G.day>r.exp?mailEnd('코치 영입 제안의 답변 기한이 지났습니다.',true):null;}
  if(a.a==='sntYes'||a.a==='sntNo'){const s=G.fa?.snt?.[id];if(!s||G.fa.closed)return mailEnd('이 사인 앤 트레이드 제안은 끝났습니다.',true);return s.st==='ask'?null:mailEnd(s.st==='yes'?'사인 앤 트레이드를 수락해 처리했습니다.':s.st==='no'?'사인 앤 트레이드 제안을 거절했습니다.':'이 사인 앤 트레이드 제안은 무산됐습니다.');} /* cafe 11-23 */
  if(a.a==='jobYes'||a.a==='jobNo'){const j=jobMailOffer(m,a);return !j||j.done?mailEnd('이미 답했거나 끝난 단장직 제의입니다.'):G.day>=j.exp?mailEnd('단장직 제의의 답변 기한이 지났습니다.',true):null;}
  if(a.a==='goalTalk'){const g=G.goals;return !g||g.y!==G.year||!g.pre||g.talk?mailEnd(g&&g.talk?'올해 목표는 구단주와 상의를 마쳤습니다.':'목표 상의 기간이 끝났습니다.'):null;} /* 플레이 테스트 11-13: 수락한 뒤에도 버튼이 살아 있었다 */
  if(a.a==='pactKeep'||a.a==='pactEnd'){const P=G.pact;return !P?.on||old||(c.mid&&G.mgr[G.user]?.id!==c.mid)||(c.pact!=null&&P.day!==c.pact)||dobj(d).m!==dobj(G.day).m?mailEnd('이 유망주 기회 점검은 끝났습니다.'):null;}
  if(a.a==='easyMode'&&typeof guideEasy==='function'&&guideEasy())return mailEnd('쉬운 진행을 켰습니다. 설정 › 업무 권한 또는 스태프 화면에서 하나씩 되돌릴 수 있습니다.'); /* 첫 시즌 안내(55_guide_bar.js) */
  if(a.a==='handOff'&&typeof autoOn==='function'&&autoOn(a.v))return mailEnd(`${AUTO_WHO[a.v]||'비서'}에게 맡겼습니다. 설정 › 업무 권한 또는 스태프 화면에서 되돌릴 수 있습니다.`); /* 사용자 11-17 */
  { const tg=(m.acts||[]).find(x=>x.a==='tripPlanGo'); if(tg&&(a===tg||a.a==='handOff'&&a.v==='scout'||a.a==='go')){ /* 출장 안 메일: 세 버튼 모두 이 안(구단·주·번호)이 지금 걸린 안일 때만(리뷰② 11-17) */
    if(m.closed)return m.closed; const why=tripGoWhy(tg.v), k=String(tg.v||''), kt=k.includes(':')?k.split(':')[0]:'';
    if(kt!==''&&+kt!==G.user)return mailEnd(MAIL_CLUB_TXT,true);
    if(a.a==='handOff'&&autoOn('scout'))return mailEnd(`${AUTO_WHO.scout||'스카우트팀장'}에게 맡겼습니다. 설정 › 업무 권한 또는 스태프 화면에서 되돌릴 수 있습니다.`);
    if(tripAutoOn())return mailEnd(why&&why.startsWith('지난')?why:'스카우트팀장에게 출장을 맡겼습니다. 따로 승인하지 않아도 됩니다.',!!why&&why.startsWith('지난'));
    if(why)return mailEnd(why,!why.startsWith('이 출장 안은 이미'));
    return null; } }
  if(a.a==='scoutPlanGo'){
    if(scoutWorkStatus().delegated)return mailEnd('스카우트팀장에게 배치를 맡겼습니다. 따로 승인하지 않아도 됩니다.');
    if(old)return mailEnd('새 배치 제안이 있습니다. 스카우트팀에서 확인하세요.',true); /* 같은 제안은 다시 보내지 않으므로 달이 바뀌어도 내용이 그대로면 그대로 적용할 수 있다(아래에서 지금 배치안과 대조) */
    const P=c.scout;if(P){if(P.every(x=>G.scouts.some(s=>s.id===x.id&&(s.role||'am')===x.role&&s.region===x.key)))return mailEnd('이미 제안한 스카우트 배치를 마쳤습니다.');const now=scoutPlan().filter(x=>x.move);if(P.some(x=>!now.some(z=>z.s.id===x.id&&z.role===x.role&&z.key===x.key)&&!G.scouts.some(s=>s.id===x.id&&(s.role||'am')===x.role&&s.region===x.key)))return mailEnd('직원·배치 상황이 바뀌었습니다. 새 제안을 확인하세요.',true);}
    else if(!scoutPlan().some(x=>x.move))return mailEnd('이미 스카우트 배치를 마쳤습니다.');return null;
  }
  if(a.a==='retNo'){const r=String(a.v)[0]==='p'?(G.legends||[]).find(r=>'p'+r.pid===String(a.v)):(G.legends||[])[+a.v];return !r||r.retNo||!r.canRetNo||(r.tid!=null&&r.tid!==G.user)?mailEnd('이미 영구결번을 지정했거나 지정 대상이 아닙니다.'):null;}
  if(a.a==='cwOpen'){const S=G.cwS,id=c.cw??a.v,same=!!S&&(id!=null?String(S.id)===String(id):S.day===d);if(same&&S.done)return mailEnd('구단주와 함께 본 경기 이야기를 마쳤습니다.'); /* 마친 건의를 '기한 종료'로 표시하던 문제(플레이테스트 4 #23) */return !same||G.day>S.until?mailEnd('이 경기 관전 뒤 건의 기간은 끝났습니다.',true):null;}
  if(a.a==='expGmCancel')return expGmCanCancel()?null:mailEnd(G.exp&&!G.exp.userGm&&G.exp.gmBack!=null?'창단 단장 수락을 취소했습니다.':'부임한 뒤에는 되돌릴 수 없습니다.');
  if(a.a==='stRenew'){const f=staffRenewFind(a.v);if(!f)return mailEnd('이미 떠났거나 바뀐 사람입니다.',true);if(f.s.yrs>1)return mailEnd('이미 재계약했습니다.');const w=staffRenewWhy(a.v);return w?mailEnd(w,true):null;}
  if(a.a==='stRenewAll'){const K=String(a.v||'').split(',');if(K.every(k=>{const f=staffRenewFind(k);return f&&f.s.yrs>1;}))return mailEnd('모두 재계약했습니다.');return K.some(k=>!staffRenewWhy(k))?null:mailEnd('지금 재계약할 수 있는 사람이 없습니다.',true);}
  if(a.a==='fdBegin')return !G.fdWait?mailEnd('이미 창단 드래프트를 시작했습니다.'):null;
  return null;
}
/* 12-12 long save: inbox renders call mailStatus several times per mail (auto-read, row, open body, each button). Memo only inside one render pass (same UI._rN and G); outside a render it always recomputes. */
let _msMemo={g:null,r:null,m:null};
function mailStatus(m){
  const r=typeof UI!=='undefined'&&UI._rendering?UI._rN:null;
  if(r==null||!m||typeof m!=='object')return mailStatus0(m);
  if(_msMemo.g!==G||_msMemo.r!==r)_msMemo={g:G,r,m:new WeakMap()};
  const M=_msMemo.m;if(M.has(m))return M.get(m);
  const v=mailStatus0(m);M.set(m,v);return v;
}
function mailStatus0(m){
  if(m.gpBrief)return mailActionStatus(m,{a:'gpPrepOpen'})||null;
  const H=(m.acts||[]).filter(mailHoldAction);
  if(m.closed&&m.closed.text!==MAIL_CLUB_TXT&&!(H.length&&m.closed.text===MAIL_CONTRACT_ENDED))return m.closed; /* 이전 저장에 잘못 캐시된 미계약 완료 상태도 실제 대상과 다시 대조한다. */
  if(m.done)return mailEnd('이미 처리한 소식입니다.');
  const A=m.acts||[],s=m.subj||'',d=mailStamp(m),old=mailOldYear(m),c=m.ctx||{},M=G.mgr[G.user],end=mailEnd;
  if(/^\[인터뷰 요청\]/.test(s)&&!A.some(a=>a.a==='ivOpen'||a.a==='ivSkip')){const v=G.iv;return !v||v.done||d<v.day?end('이미 끝난 인터뷰 요청입니다.'):G.day>v.exp?end('인터뷰 응답 기한이 지났습니다.',true):null;}
  if(!A.length&&m.kind==='결정'&&/\n\[(결정|종료)\] /.test(m.body||'')){const e=(G.evs||[]).find(x=>x.mid===m.id);return end(e&&e.fovsDone?'이직으로 후임 단장이 처리했습니다.':e&&e.void?'적용하지 않고 끝난 결정입니다.':e&&e.auto?(e.deleg?'맡긴 대로 담당 부서가 처리했습니다.':'답변 기한이 지나 기본안으로 처리했습니다.'):'이미 결정을 마쳤습니다.');} /* 답한 결정은 버튼을 지우고 본문에 기록하므로 그 기록으로 완료를 본다(검수 11-09za) */
  if(m.oid){const o=(G.offers||[]).find(x=>x.id===m.oid);return !o?end('이미 답했거나 끝난 트레이드 제안입니다.'):G.day>o.exp?end('트레이드 제안의 답변 기한이 지났습니다.',true):null;}
  /* 제목은 이전 저장의 업무에도 사용한다. 단순 보고/기록의 이동 링크는 끝난 업무로 보지 않는다. */
  const task=/감독 자리가 비어|감독 계약이 끝납니다|코치 자리가 비어|부상 방지 프로그램과 병원 제휴|훈련 방향과 해외 연수 안내|스카우트 담당 지역에 공백|감독이 정한 선수단 배치|개막 준비가 끝났습니다|외국인 선수를 구성|연봉 협상이 시작|연봉 미계약|연봉 계약 마감|연봉조정 신청|신인 드래프트가 열립니다|스프링캠프가 시작|스폰서 제안|상무 지원 기간|보호선수 명단|보상선수 지명|영입 보상: 보호선수|FA 승인 선수|FA 협상이 열립니다|스토브리그가 시작|트레이드 마감|마감 보강안|내일 직관|개막합니다/.test(s);
  if(task&&(G.unemp||(c.tid!=null&&c.tid!==G.user)))return end(MAIL_CLUB_TXT,true);
  if(H.length){const S=H.map(a=>mailActionStatus(m,a));return S.every(Boolean)?S[0]:null;}
  if(/감독 자리가 비어/.test(s)){if(M&&!M.interim)return end('이미 감독을 선임했습니다.');if(old)return end('지난 시즌의 감독 선임 안내입니다.',true);}
  if(/감독 계약이 끝납니다/.test(s)){if(old||G.unemp||!M||M.interim||(c.mid&&M.id!==c.mid))return end('당시 감독의 재계약 요청은 끝났습니다.',true);if(M.yrs>0)return end('이미 감독 재계약 또는 후임 선임을 마쳤습니다.');}
  if(/코치 자리가 비어/.test(s)&&G.coach&&!CKEYS.some(k=>!coachesOf(G.user)[k]))return end('이미 코치진을 모두 구성했습니다.');
  if(/부상 방지 프로그램과 병원 제휴/.test(s)&&G.medSet)return end('이미 의무 운영안을 설정했습니다.');
  if(/훈련 방향과 해외 연수 안내/.test(s)&&Object.keys(G.trn||{}).length)return end('이미 선수 훈련 방향을 지정했습니다.');
  if(/스카우트 담당 지역에 공백/.test(s)){const S=scoutWorkStatus();if(!S.needs)return end(S.delegated?'팀장이 시기에 맞게 스카우트를 배치하고 있습니다.':scoutDraftSea()?'이미 필요한 아마추어 담당을 배치했습니다.':'지금은 해외·프로 관찰을 먼저 하는 시기이고, 필요한 스카우트는 갖췄습니다.');}
  if(/감독이 정한 선수단 배치/.test(s)&&(G.tutFlags?.roster||(G.cal&&G.day>G.cal.open+7)))return end('이미 선수단 배치를 확인했거나 안내 기간이 지났습니다.');
  if(/개막 준비가 끝났습니다/.test(s)&&(old||G.day>=G.cal.camp))return end('스프링캠프가 이미 시작됐습니다.');
  if(/창단 드래프트(가 끝|: 모든)/.test(s)&&G.fd?.done)return end('이미 창단 드래프트를 마쳤습니다.');
  if(/외국인 선수를 구성/.test(s)){const F=foreignOf(G.user);if(F.filter(p=>p.foreign==='용병').length>=fMaxYB(G.user)&&F.filter(p=>p.foreign==='아시아').length>=asiaMax())return end(`이미 외국인 ${fMaxYB(G.user)}명과 아시아쿼터 ${asiaMax()}명을 영입했습니다.`);if(old||G.day>=G.cal.open)return end('개막 전 외국인 구성 안내 기간이 지났습니다.',true);}
  if(/연봉 협상이 시작|연봉 미계약|연봉 계약 마감|연봉조정 신청/.test(s)){const C=G.contract,y=c.contract??(dobj(d).m<=2?dobj(d).y-1:dobj(d).y);return !C||C.done||C.y!==y?end(MAIL_CONTRACT_ENDED):null;}
  if(/신인 드래프트가 열립니다/.test(s))return !G.draft||G.draft.done||G.draft.y!==dobj(d).y?end('이 신인 드래프트는 끝났습니다.'):null;
  if(/스프링캠프가 시작/.test(s))return old||!G.camp||G.camp.done?end('이 스프링캠프는 끝났습니다.',true):G.camp.seen?end('이미 스프링캠프 훈련 방향을 확인했습니다.'):null;
  if(/스폰서 제안/.test(s)){const L=(G.spon?.off||[]).filter(x=>c.spon?c.spon.includes(x.id):(x.day??x.exp-21)<=d);return !L.length?end('이 소식의 스폰서 제안은 모두 처리했거나 끝났습니다.'):L.every(x=>G.day>x.exp)?end('스폰서 제안 기한이 지났습니다.',true):null;}
  if(/상무 지원 기간/.test(s)&&(!sangmuWave()||old||sangmuWave()!==(dobj(d).m>=9?'dec':'jun')))return end('이 상무 지원 기간은 끝났습니다.',true);
  if(/보호선수 명단|보상선수 지명|영입 보상: 보호선수/.test(s)){const L=(G.comp||[]).filter(x=>((x.stage==='protect'&&x.to===G.user)||(x.stage==='pick'&&x.from===G.user))&&(c.comp!=null?x.id===c.comp:x.day==null||x.day<=d));if(!L.length)return end('이미 보상 절차를 마쳤거나 지명 기간이 끝났습니다.');if(L.every(x=>G.day>x.exp))return end('보상 절차의 답변 기한이 지났습니다.',true);}
  if(/FA 승인 선수|FA 협상이 열립니다|스토브리그가 시작/.test(s)&&(!G.fa||G.fa.closed||G.fa.y0!==(c.fa??dobj(d).y)))return end('이 FA 협상 기간은 끝났습니다.',true);
  if(/관심 FA|우리 FA|시장 보고/.test(s)){const a=A.find(a=>a.a==='player'),p=a&&G.players[+a.v];if(p?.team!=null)return end('이미 계약을 마친 선수의 FA 소식입니다.');}
  if(/트레이드 마감|마감 보강안/.test(s)&&!/^\[인터뷰|^\[기사/.test(s)&&(old||!tradeOpen()||G.day>tradeDL()))return end('이 시즌의 트레이드 마감일이 지났습니다.',true);
  if(/내일 직관|개막합니다/.test(s)&&G.day>d+1)return end('이미 지난 일정입니다.',true);
  const tasks=A.filter(a=>MAIL_TASK_ACTS.has(a.a)||a.done);if(tasks.length){const S=tasks.map(a=>mailActionStatus(m,a));if(S.every(Boolean))return S[0];}
  return null;
}
function mailButtonStatus(m,a,thread){
  if(a.done)return mailActionStatus(m,a);
  if(a.a==='fbOpen'&&m.fth&&(a.v!==m.fth||!(thread===undefined?fanMailThread(m):thread)))
    return {text:'이 글은 더 이상 팬 게시판에 없습니다. 당시 내용은 소식함에서 확인하세요.',label:'원문 없음'};
  if(typeof proLocked==='function'&&proLocked()&&PRO_GM_ACTS.includes(a.a))return proLockNotice(); /* cafe 12-13: decisions for the old club end with the job */const st=mailActionStatus(m,a);if(st)return st;if(a.a==='evPick'){const [id,i]=String(a.v).split(':'),e=(G.evs||[]).find(x=>String(x.id)===id),no=evOptWhy(e,+i);if(no)return {text:no,label:no};} /* QC 12-18 #1: same check as evPick */return /^(player|fbOpen|cerOpen|wkOpen|leagueEvents|asgHub|asgWatch|fdEvalGo)$/.test(a.a)||/^mgr\|use:/.test(a.v)?null:mailStatus(m);} /* 선수 기용 건의는 양해를 구한 뒤에도 할 수 있다(11-09w) */
function mailActionHTML(m,a,i,plain=false,thread){const st=mailButtonStatus(m,a,thread);return `<span class="ibm-act${st?' ended':''}"><button class="btn${st?' ibm-act-done':plain?' small':i===0?' primary':''}" ${st?`disabled aria-disabled="true" title="${esc(st.text)}"`:`data-a="mailAct" data-v="${m.id}:${i}"`}>${esc(a.l)}</button>${st?`<span class="ibm-act-state">${esc(st.label)}</span>`:''}</span>`;}
