/* cafe 12-13 (스루2500): an out-of-work GM (G.unemp: fired, resigned, or running a high-school program as 운영 이사) keeps G.user pointing at
   the old club (unempAuto runs it as AI, prOf/history read it), so every check of the form p.team===G.user still passed and the old club's
   GM actions (면담, 방출, 육성선수 전환, 트레이드, 매물 목록, 계약, 위임) stayed live. One lock for all of them: while G.unemp these actions do nothing
   but say why, wherever they are triggered from (player page, roster, FA, trade, contracts, inbox decision buttons via mailAct).
   Engine paths used by AI/auto (unempAuto declining offers, events) call engine functions directly and are not affected. */
const PRO_GM_ACTS=['talk','keepP','listP','fireMgr','hireMgr','renewMgr','setHosp','setIntl','franSet','loanGo','loanPay','loanSet','spendLoan','medOk',
  'anaFire','anaHire','buildFacItem','buildBudgetMove','facFund','buyBus','camp','cmKeep','cmLet','combineBook','combinePick','confirmContracts','fdrop','ffree','fneg','holdMid','holdPay',
  'relAsk','relQuick','release','relNow','relBatch','salArbAccept','salOff','salOffAll','stAccNo','stAccOut','stAccSel','stBidDrop','stKeep','stLet','stPo',
  'stfAsk','stfGo','stfPick','ysQuick','pick','autoPick','passPick','offerYes',
  'autoTrim','blkBatch','blkOff','blkOn','blkSwap','blkUrg','capex','cfireAsk','coachMove','coachSlot','corePick','cpromAsk','cvac2','enlist','extCoach','extCoachAll',
  'extMgr','fireAsst','fireCoach','fromYS','toYS','ysSwap','ysSwapPick','gmAuto','gmPlan','gmPlanBulk','hireAsst','hireCoach','noTrade','offerAsk','offerCounter','offerRevert','promoteCoach',
  'reqDown','reqUp','retNo','sangmu','setPol','sponAcc','sponCnt','sponPitch','sponRej','stRenew','stRenewAll','trimSel','trimYsUp','wishTalk','ysBatch','ysNow','ysRelBatch',
  'galInquire','tcash','tcounter','tpick','tpropose','tpartner','treset','tside','tradePick','extNgt','extOpen',
  'extA','extAcc','extOffer','faAccept','faBid','faFinalDrop','faFinalKeep','faMatch','faRaise','offA','offer','unoffer','poach','protSubmit','compPick','signFree',
  'trySign','toTrade','toTradeGive','ownAsk','ownerBudgetMove','mkt','injDelegTg','evDelegOff','stadBuild','stadPrice','smkGo'];
const PRO_LOCK_MSG='맡은 프로 구단이 없어 할 수 없습니다. 고교 운영 이사·야인 동안에는 프로 구단 선수와 계약을 다룰 수 없습니다.'; /* same text as USER_ROLE_MSG (07_gm_career) */
function proLocked(){ return typeof userRole==='function'?userRole()!=='pro':!!(typeof G!=='undefined'&&G&&G.unemp); } /* audit 12-13: the shared role rule (07_gm_career userRole) */
function proLockNotice(){
  if(typeof userRole==='function'&&userRole()==='overseas')return {text:'국내 구단의 인사는 해당 구단 단장이 결정합니다. 해외 구단은 홈 단장실에서 운영하세요.',label:'국내 구단 권한 없음'};
  return {text:PRO_LOCK_MSG,label:'프로 구단 권한 없음'};
}
function proLockInstall(A0){ const A1=A0||A; let n=0; for(const k of PRO_GM_ACTS){ const f=A1[k]; if(typeof f!=='function'||f.__proLock)continue;
  const w=function(...a){ if(proLocked()){ try{ toast(proLockNotice().text); }catch(e){} return; } return f.apply(this,a); }; w.__proLock=1; A1[k]=w; n++; } return n; }
proLockInstall();
