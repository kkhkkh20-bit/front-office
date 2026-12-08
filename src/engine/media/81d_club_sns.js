/* ===== 구단 공식 SNS (owner 12-08 뉴스 허브) =====
 Short posts by a club's official account, rebuilt on every call from records the game already keeps: player moves (G.moves),
 the club chronicle (G.clubHist: manager hires, awards, honors, titles) and this season's results (G.sea.tl: score, win streak).
 Nothing is stored and no number is made up. Only the wording varies, picked on a hashed side stream (withRng(rngHash(..))), never the main R(). */
const SNS_DAYS=45, SNS_N=14;
const SNS_T={
  win:['{MN} 승리! {OP}전 {RS}:{RA}','오늘도 이겼습니다. {OP}전 {RS}:{RA} 승리','{RS}:{RA} 승리! 끝까지 함께해 주신 팬 여러분 감사합니다'],
  loss:['{OP}전 {RS}:{RA} 패배. 다음 경기에서 다시 뛰겠습니다','아쉬운 {RS}:{RA}. 다음 경기도 응원 부탁드립니다'],
  tie:['{OP}전 {RS}:{RA} 무승부'],
  streak:[' {N}연승 질주!',' 어느덧 {N}연승입니다.'],
  fa:['[오피셜] {P}({POS}) FA 영입{NOTE}','환영합니다! {P}({POS}) 선수와 FA 계약을 맺었습니다{NOTE}'],
  stay:['[오피셜] {P} 선수 잔류 계약{NOTE}','{P} 선수가 {MN}에 남습니다{NOTE}'],
  trade:['[오피셜] 트레이드로 {P}({POS}) 영입','{P}({POS}) 선수가 트레이드로 합류합니다. 환영합니다!'],
  frn:['[오피셜] 외국인 선수 {P}({POS}) 영입{NOTE}','새 외국인 선수 {P}({POS})를 소개합니다{NOTE}'],
  join:['[오피셜] {P}({POS}) 영입 · {K}'],
  bye:['{P} 선수, 그동안 고마웠습니다. 새 출발을 응원합니다','{P} 선수와 작별합니다. 함께한 시간 감사했습니다'],
  mgr:['[오피셜] {T}'],
  award:['축하합니다! {T}','{T}. 축하합니다!'],
  honor:['{T}']};
const SNS_ACQ={'FA':'fa','트레이드':'trade','외국인':'frn','보상선수':'join','2차 드래프트':'join','웨이버 양수':'join','무적 영입':'join','해외 복귀':'join','트라이아웃':'join','특별지명':'join'};
function snsFill(k,key,V){ const L=SNS_T[k]||['{T}']; const s=L.length>1?withRng(rngHash('sns1208',key),()=>pick(L)):L[0];
  return s.replace(/\{([A-Z]+)\}/g,(m,x)=>V[x]!=null?String(V[x]):''); }
/* posts for club tid, newest first: {id,d,k,t,ref} (k: game|move|staff|award|honor) */
function snsFeed(tid,n){ if(tid==null||!G||!G.teams||!G.teams[tid])return []; const out=[], d0=G.day-SNS_DAYS, MN=tnick(tid);
  /* results of the last few games and the win streak at that game */
  const TL=((G.sea&&G.sea.tl)||[])[tid]||[]; let run=0, prev=0; const st=TL.map(x=>{ const s=x[0]>0?1:x[0]<0?-1:0; run=s===prev?run+1:1; prev=s; return run; });
  for(let i=TL.length-1;i>=0&&i>=TL.length-4;i--){ const x=TL[i], d=x[5]; if(d==null||d<d0)break; const k=x[0]>0?'win':x[0]<0?'loss':'tie', key=tid+':g:'+d+':'+i;
    let t=snsFill(k,key,{MN,OP:tnick(x[4]),RS:x[1],RA:x[2]}); if(k==='win'&&st[i]>=3)t+=snsFill('streak',key+'s',{N:st[i]}); out.push({id:'g'+d+'_'+i,d,k:'game',t,ref:null}); }
  /* player moves: arrivals (signings, trades, foreigners), re-signings and notable departures */
  for(const m of G.moves||[]){ if(m.d==null||m.d<d0)break; if(m.to!==tid&&m.from!==tid)continue; const key=tid+':m:'+m.seq, V={MN,P:m.n,POS:m.pos,K:m.t,NOTE:m.note?` · ${m.note}`:''};
    if(m.to===tid&&m.from===tid){ if(m.t==='FA')out.push({id:'m'+m.seq,d:m.d,k:'move',t:snsFill('stay',key,{...V,NOTE:m.note?` · ${String(m.note).replace(/^잔류\s*/,'')}`:''}),ref:m.pid}); continue; }
    if(m.to===tid&&SNS_ACQ[m.t]){ out.push({id:'m'+m.seq,d:m.d,k:'move',t:snsFill(SNS_ACQ[m.t],key,V),ref:m.pid}); continue; }
    if(m.from===tid&&m.to!=null&&(m.t==='FA'||m.t==='트레이드')&&(m.o||0)>=50)out.push({id:'m'+m.seq,d:m.d,k:'move',t:snsFill('bye',key,V),ref:m.pid}); }
  /* club chronicle: manager hires and renewals, awards, honors, titles */
  const C=((G.clubHist||{})[tid]||[]);
  for(let i=C.length-1;i>=0;i--){ const c=C[i]; if(c.d==null||c.d<d0)break; const key=tid+':c:'+c.id, V={T:c.t};
    if(c.k==='mgr'&&/선임|재계약|승격/.test(c.t))out.push({id:c.id,d:c.d,k:'staff',t:snsFill('mgr',key,V),ref:null});
    else if(c.k==='award')out.push({id:c.id,d:c.d,k:'award',t:snsFill('award',key,V),ref:c.ref??null});
    else if(['champ','honor','star','legend'].includes(c.k))out.push({id:c.id,d:c.d,k:'honor',t:snsFill('honor',key,V),ref:c.ref??null}); }
  out.sort((a,b)=>b.d-a.d||String(b.id).localeCompare(String(a.id))); return out.slice(0,n||SNS_N); }
