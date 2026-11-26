/* A final market report is a decision, not permission to sign before the GM replies. */
function faFinalSnapshot(p,mk,day){const F=G.fa,o=F.offers[p.id];return {tid:G.user,day,round:mk.round,state:'pending',turn:0,bid:{annual:o.annual,years:o.years},bids:Object.entries(F.ai?.[p.id]||{}).map(([tid,b])=>({tid:+tid,annual:b.annual,years:b.years}))};}
function faFinalRecord(id){const F=G.fa,p=G.players[id],mk=F?.mk?.[id];if(WORLD_BUILD||G.unemp||!F||F.closed||!p||p.team!=null||!(F.pool||[]).includes(+id)||!mk)return null;let q=mk.final;const legacy=!q&&!!F.offers?.[id]&&mk.need>0&&mk.round>=mk.need&&!F.neg?.[id]?.closed;if(legacy)q=faFinalSnapshot(p,mk,G.day);if(!q||q.tid!==G.user||q.state!=='pending')return null;{const n=F.neg?.[id];if(!F.offers?.[id]&&(n?.closed||n?.fold>G.day))return null;}return {p,mk,q,legacy};}
/* cafe 11-26 (총체적난국): grace/fold or a breakdown deleted our offer while a final reply was pending -> no offer to keep and no new offer allowed until the fold ends, so it must not block the day (the market goes on without us; after the fold the reply is asked again) */
function faFinalWait(){if(WORLD_BUILD||G.unemp||!G.fa||G.fa.closed)return null;for(const id of G.fa.pool||[]){const x=faFinalRecord(id);if(x)return x;}return null;}
function faFinalBlock(){const x=faFinalWait();return x?`${x.p.name} FA 최종 입찰에 답해주세요. 현재 제안 확정·조건 수정·영입 포기 중 결정해야 진행할 수 있습니다.`:'';}
function faFinalArm(p,mk,day){const F=G.fa,n=F?.neg?.[p.id];if(WORLD_BUILD||G.unemp||p.team!=null||!F?.offers?.[p.id]||n?.closed)return false;if(mk.final?.tid===G.user)return mk.final.state==='pending';mk.final=faFinalSnapshot(p,mk,day);mk.done=false;return true;}
function faFinalAnswer(id,choice,turn){const x=faFinalRecord(+id);if(!x)return '이미 답했거나 지금 구단에 유효한 최종 입찰이 아닙니다.';if(turn!=null&&turn!==(x.q.turn||0))return '경쟁 조건이 바뀌었습니다. 최신 추가 입찰 보고를 확인한 뒤 다시 답해주세요.';if(!['keep','drop'].includes(choice))return '현재 제안 확정 또는 영입 포기를 선택하세요.';const F=G.fa,o=F.offers[id];
  if(choice==='keep'){if(!o)return '현재 제안이 없습니다. 조건을 제시하거나 영입 포기를 선택하세요.';const n=F.neg?.[id];if(n?.closed)return '협상이 결렬되어 현재 조건을 확정할 수 없습니다. 결렬 안내를 확인하거나 영입 포기를 선택하세요.';const why=faUserBlock(x.p,{tid:G.user,...o});if(why)return why;if(x.legacy)x.mk.final=x.q;if(faFinalCounter(x,o))return `${x.p.name}에게 경쟁 구단의 추가 입찰이 들어왔습니다. 새 보고를 확인하고 다시 입찰하거나 현재 조건을 유지하거나 영입을 포기하세요. 답변 전에는 진행되지 않습니다.`;}
  if(x.legacy)x.mk.final=x.q;x.q.state=choice;x.q.answered=G.day;if(choice==='drop'){delete F.offers[id];if(F.neg?.[id])delete F.neg[id].cutO;}if(x.mk.ll&&x.mk.ll.tid===G.user){x.mk.llEnd=choice==='drop'?'단장이 영입 포기를 선택했습니다.':'단장이 현재 제안을 최종 입찰로 확정했습니다.';delete x.mk.ll;}x.mk.done=true;return choice==='keep'?`${x.p.name}의 현재 제안을 최종 입찰로 확정했습니다. 다른 구단 조건과 비교해 결정합니다.${o?.rej?' 선수가 거절한 조건을 유지하므로 사인을 보장하지 않습니다.':''}`:`${x.p.name} 영입을 포기하고 제안을 거뒀습니다.`;}
/* The old save may already contain a still-open last-look invitation. Require a reply before skipping its deadline. */
function faLastLookWait(){if(WORLD_BUILD||G.unemp||!G.fa||G.fa.closed)return null;for(const id of G.fa.pool||[]){const p=G.players[id],mk=G.fa.mk?.[id],ll=mk?.ll;if(p&&p.team==null&&ll&&ll.tid===G.user&&G.day<=ll.until&&!G.fa.neg?.[id]?.closed)return {p,mk,ll};}return null;}
function faDecisionBlock(){const why=faFinalBlock();if(why)return why;const x=faLastLookWait();return x?`${x.p.name}의 마지막 계약 제안에 답해주세요. 수락하거나 영입 포기를 선택해야 진행할 수 있습니다.`:'';}
function faLastLookDrop(id){const F=G.fa,p=G.players[id],mk=F?.mk?.[id];{const n=F?.neg?.[id];if(n)delete n.cutO;}if(G.unemp||!p||p.team!=null||!mk?.ll||mk.ll.tid!==G.user)return '이미 끝났거나 이전 구단의 제안입니다.';if(faFinalRecord(id))return faFinalAnswer(id,'drop');delete F.offers[id];mk.llEnd='단장이 영입 포기를 선택했습니다.';delete mk.ll;mk.done=true;return `${p.name}의 마지막 계약 제안을 거절하고 영입을 포기했습니다.`;}

/* Final competitors are the ones the GM actually saw. New daily AI bidding must not overtake the explicit final reply. */
function faFinalSettle(p,day,closing=false){const mk=G.fa?.mk?.[p.id],q=mk?.final;if(WORLD_BUILD||G.unemp||!q||q.tid!==G.user)return false;if(q.state==='pending')return true;if(!['keep','drop'].includes(q.state))return false;const offers=(q.bids||[]).map(o=>({...o})),mine=G.fa.offers[p.id];if(q.state==='keep'&&mine&&(!mine.rej||day>=faDL()&&mine.annual>=freeAsk(p)))offers.push({tid:G.user,...mine});if(offers.length){if(closing)faSign(p,offers);else faTrySign(p,offers,1);}q.state=p.team!=null?'settled':'failed';q.finished=day;return true;}
function faFinalReopen(id){const mk=G.fa?.mk?.[id],q=mk?.final;if(q&&q.tid===G.user&&['keep','drop','failed'].includes(q.state)){q.state='pending';delete q.answered;mk.done=false;}}

/* One explicit user raise earns one real rival response. An unchanged bid is
   an informed decision to stop raising, never an excuse for a hidden new bid. */
function faFinalCounter(x,o){const p=x.p,F=G.fa,q=x.q,previous=q.bid;if(o.rej||!previous||offScore(o)<=offScore(previous)+.001)return false;
  faPruneAi(p.id);const before=new Map(Object.entries(F.ai[p.id]||{}).map(([tid,b])=>[+tid,b.annual]));faBidUp(p,1,true);
  const bids=Object.entries(F.ai[p.id]||{}).filter(([tid,b])=>faAiOk(+tid,p,b)).map(([tid,b])=>({tid:+tid,annual:b.annual,years:b.years})),mine={tid:G.user,...o};
  q.bid={annual:o.annual,years:o.years};q.bids=bids;const changed=bids.filter(b=>b.annual>(before.get(b.tid)||0)&&faScore(p,b)>faScore(p,mine));if(!changed.length)return false;
  q.turn=(q.turn||0)+1;q.reported=G.day;delete q.answered;x.mk.done=false;if(x.mk.ll?.tid===G.user){x.mk.llEnd='추가 입찰을 제출해 이전 마지막 계약 제안은 끝났습니다. 새 경쟁 보고를 확인해 주세요.';delete x.mk.ll;}
  const n=F.neg?.[p.id];if(n){ctReset(n);n.counter=null;n.log.push({d:G.day,w:'시장',t:`추가 입찰 ${q.turn}: 경쟁 구단이 조건을 올렸습니다. 단장의 답변을 기다립니다.`});}
  const body=`${p.name} 건 추가 입찰 보고입니다.\n우리 제안: ${o.years}년 연 ${money(o.annual)}\n\n경쟁 구단이 실제 평가액·자금·상한 안에서 조건을 올렸습니다.\n${changed.sort((a,b)=>faScore(p,b)-faScore(p,a)).map(b=>`${tname(b.tid)}: ${b.years}년 연 ${money(b.annual)}`).join('\n')}\n\n조건을 올려 다시 입찰하거나, 현재 조건으로 경쟁을 마무리하거나, 영입을 포기할 수 있습니다. 새 조건에 답하기 전에는 날짜와 계약이 넘어가지 않습니다.`;
  const ag=agNeg(p);mail(ag.self?p.name:`${ag.name} 에이전트`,`${p.name} 건: 경쟁 구단 추가 입찰 ${q.turn}`,body,{imp:true,kind:'FA',ref:p.id,acts:[{l:'추가 입찰·조건 확인',a:'faOpen',v:p.id},{l:'현재 조건 유지·경쟁 마무리',a:'faFinalKeep',v:p.id+':'+q.turn},{l:'영입 포기',a:'faFinalDrop',v:p.id+':'+q.turn}]});return true;}

/* Legacy completed rounds and first bids made after a report still get an
   explicit reply; read-only blocker/UI calls never mutate old saves. */
function faFinalOnOffer(p,mk,previous){if(!mk||!mk.need||mk.round<mk.need||mk.final?.tid===G.user)return;if(faFinalArm(p,mk,G.day))mk.final.bid={annual:previous?.annual||0,years:previous?.years||G.fa.offers[p.id].years};}

function faFinalWithdraw(id){id=+id;{const n=G.fa?.neg?.[id];if(n)delete n.cutO;}if(faFinalRecord(id))return faFinalAnswer(id,'drop');const mk=G.fa?.mk?.[id];if(mk?.ll?.tid===G.user)return faLastLookDrop(id);if(G.fa?.offers)delete G.fa.offers[id];return '제안을 거둬들였습니다.';}
