/* ===== GM job board, applications and interviews (owner 12-16) =====
   Vacancy: gmReplace still picks the successor on the spot (same main R() order and count). With gmVacOn() the successor is announced as
   acting GM (단장대행) and t.gmVac={id,gid,d0,until,old,exit} holds a 14-28 day opening. The acting GM IS the successor object (same id,
   name, traits), so AI play is identical; only the appointment news/wire/chron move to the deadline (gmVacEnd, no RNG).
   If the user is hired there, switchTeam takes the club as with any offer.
   Applications (gmApply) and interviews (gmIv) draw only from withRng(rngHash(...)). New offers carry ivReq: the mail button opens the
   interview instead of accepting; jobs without ivReq (older saves) keep the old direct accept. Engine jobAnswer(ref,true) stays the final
   appointment step. */
const GMOWN={win:'우승 지향',profit:'실속 지향',pr:'화제 지향'};
const GMIVQ={
  dir:{q:'구단을 어떤 방향으로 이끌겠습니까?',o:[['win','우승 도전'],['mid','단계적 강화'],['build','리빌딩']]},
  bud:{q:'예산은 어떻게 쓰겠습니까?',o:[['spend','과감한 투자'],['bal','균형 있게'],['save','아껴 쓰기']]},
  mgr:{q:'지금 감독은 어떻게 하겠습니까?',o:[['keep','유임'],['watch','시즌을 보고 판단'],['change','교체']]},
  kid:{q:'유망주는 어떻게 쓰겠습니까?',o:[['play','과감히 기회'],['comp','경쟁으로'],['now','즉시 전력 우선']]}};
function gmVacOn(){ return typeof WORLD_BUILD!=='undefined'&&!WORLD_BUILD&&!G.gameOver; }
function gmVacLive(t){ const V=t&&t.gmVac; return !!(V&&t.gm&&t.gm.id===V.gid&&!(t.id===G.user&&!G.unemp)); }
function gmVacStart(t,o){ const dur=14+(rngHash('gmVac',G.year,G.day,t.id)>>>0)%15;
  t.gmVac={id:'vac:'+(G.vacSeq=(G.vacSeq||0)+1),gid:t.gm.id,d0:G.day,until:G.day+dur,old:o.old,exit:o.exit}; return t.gmVac; }
/* deadline: the acting GM becomes the permanent GM (text only) */
function gmVacEnd(t,quiet){ const V=t&&t.gmVac; if(!V)return; const live=gmVacLive(t); delete t.gmVac; if(!live||quiet)return; const g=t.gm;
  chron('join',`${g.name} 단장 정식 선임 · 전임 ${V.old} · ${GMT[g.trait]?GMT[g.trait].l:''}`,null,t.id);
  wire('단장',`${tfull(t)}, ${g.name} 단장대행을 정식 단장으로 선임`,{tid:t.id});
  try{ news('리그',`${tshort(t.id)}, ${g.name} 단장 정식 선임`,`${tname(t.id)}이(가) 공석이던 단장 자리에 ${g.name} 단장대행(${g.car||'프런트 출신'})을 정식으로 앉혔습니다. 공모 기간에 다른 후보도 만났지만 대행 체제를 이어 가기로 했습니다.`,0); }catch(e){} }
function gmApps(){ return G.gmApps||[]; }
/* QC 12-17: an application belongs to the GM who sent it (who=legMeK()); a generation change voids pending ones (gmAppsVoid) and a successor
   never inherits one. 12-16 saves have no stamp: an unstamped one sent before the current GM took over (gmP y0/d0) is the predecessor's. No RNG. */
function gmAppMine(a){ if(!a)return false; if(a.who!=null)return a.who===legMeK(); const P=G.gmP; return !(P&&P.y0===G.year&&P.d0!=null&&a.d<P.d0); }
function gmAppsVoid(){ for(const a of gmApps())if(!a.done){ a.done=true; a.res='void'; } }
function gmAppOf(V){ return V?gmApps().find(a=>a.vac===V.id&&gmAppMine(a))||null:null; }
/* a job from an application someone else sent (12-16 saves where the successor already got the offer) */
function gmJobForeign(j){ if(!j||!j.app)return false; const a=gmApps().find(x=>x.id===j.app); return !!a&&!gmAppMine(a); }
const GM_APPLY_CUT=4; /* applications close this many days before the posting ends (documents need 3 days) */
function gmApplyEnd(V){ return V.until-GM_APPLY_CUT; }
/* one row per year for "last 3 seasons" (QC 12-17): the longest stint of that year (most games, ties -> later row), so two moves in one
   season do not push older seasons out. Rank in a split league reads the league standing the way the interview does (seasonEq r10), and a
   postseason club never takes the bottom penalty. */
function gmRecRk(x){ let r=x.rank; if(x.lg!=null&&x.lr!=null){ let e=null; if(!x.part)try{ e=seasonEq(seasonOf(x.y),x.tid,null); }catch(er){ e=null; }
  r=e!=null?e:Math.min(10,x.lr*2); if(x.ps)r=Math.min(r,5); else if(x.ps===0)r=Math.max(r,6); } return r; }
function gmRecYears(L,n){ const by=new Map(); for(const x of L||[]){ if(!x||x.y==null)continue; const g=(x.w||0)+(x.l||0)+(x.t||0), b=by.get(x.y); if(!b||g>=b.g)by.set(x.y,{x,g}); }
  return [...by.keys()].sort((a,b)=>a-b).slice(-n).map(y=>by.get(y).x); }
/* 서류 점수(난수 전): 명성, 최근 3시즌 성적, 그 구단과의 관계, 구단주 성향 */
function gmApplyScore(tid){ const t=team(tid), rep=G.rep??50, own=t.owner||'win';
  const S=gmRecYears(G.myC&&G.myC.seas,3); let res=0; for(const x of S){ const rk=gmRecRk(x); res+=x.ch===1?10:x.ch===2?6:rk!=null&&rk<=5?2:rk>=8?-3:0; }
  const s=3+(rep-50)*(own==='pr'?1.1:.8)+res*(own==='win'?1.4:own==='profit'?.8:1)+((t.rel??50)-50)*.3+(G.unemp?0:4)-(S.length?0:6);
  return {s,res,lv:s>=8?'높음':s>=-4?'보통':'낮음'}; }
function gmApplyWhy(tid){ const t=team(tid); if(!t||!gmVacLive(t))return '지금 단장을 뽑는 구단이 아닙니다.'; const V=t.gmVac;
  if(G.gameOver)return '단장 경력을 마쳤습니다.'; if(typeof gmRetired==='function'&&gmRetired())return '정년이 지난 단장은 지원할 수 없습니다.';
  if(G.unemp&&G.unemp.from===tid)return '얼마 전 물러난 구단입니다.'; if(gmAppOf(V))return '이미 지원했습니다.';
  if((G.jobs||[]).some(j=>!j.done&&j.tid===tid))return '이 구단 제의가 이미 와 있습니다.'; if(G.day>gmApplyEnd(V))return '지원 마감이 지났습니다.'; return ''; }
function gmApply(tid){ tid=+tid; const why=gmApplyWhy(tid); if(why)return why; const t=team(tid), V=t.gmVac, sc=gmApplyScore(tid);
  const noise=withRng(rngHash('gmApply',V.id,legMeK(),G.year),()=>N(0,10)); const app={id:'app:'+(G.gmAppSeq=(G.gmAppSeq||0)+1),tid,vac:V.id,who:legMeK(),d:G.day,resD:G.day+3,pass:sc.s+noise>=0,done:false,emp:!G.unemp};
  if(!G.unemp){ const leak=withRng(rngHash('gmApplyLeak',V.id,legMeK()),()=>R()<((G.rep??50)>=70?.45:.3)); /* 현직 지원은 소문이 날 수 있다 */
    if(leak){ app.leak=1; const u=team(G.user); u.trust=clamp((u.trust??55)-3,0,100);
      try{ news('언론',`${tshort(G.user)} ${meName()?meName()+' ':''}단장, ${tshort(tid)} 단장 공모에 지원설`,`${tname(G.user)} 단장이 공석인 ${tname(tid)} 단장 자리에 지원했다는 이야기가 돌고 있습니다.`,-1); }catch(e){}
      mail('구단주실','구단주: 다른 구단 지원설',`${tname(tid)} 단장 공모에 지원했다는 소문을 들었습니다. 사실이라면 서운합니다. 구단주 신뢰가 조금 떨어졌습니다.`,{kind:'경력'}); } }
  (G.gmApps=G.gmApps||[]).push(app); if(G.gmApps.length>30)G.gmApps.splice(0,G.gmApps.length-30);
  mail(`${tfull(t)} 구단주실`,`${tfull(t)} 단장 공모 지원`,`지원서를 받았습니다. 서류 결과는 ${dmd(app.resD)}쯤 알려 드리겠습니다.${app.leak?'\n지원 사실이 밖으로 새어 나갔습니다.':''}`,{kind:'경력'});
  return ''; }
function gmAppsDaily(){ for(const a of gmApps()){ if(a.done)continue; if(!gmAppMine(a)){ a.done=true; a.res='void'; continue; } if(G.day<a.resD)continue; a.done=true; const t=team(a.tid); if(!t)continue;
    const open=gmVacLive(t)&&t.gmVac.id===a.vac&&!G.gameOver;
    if(a.pass&&open){ const terms=withRng(rngHash('gmApplyTerms',a.id,legMeK()),()=>myCOffer(a.tid,true)); const j=jobOffer(a.tid,true,terms,false,{app:a.id}); a.jid=j&&j.id; a.res='pass'; }
    else { a.res=open?'fail':'closed'; mail(`${tfull(t)} 구단주실`,`${tfull(t)} 서류 결과`,open?'지원해 주셔서 감사합니다. 이번에는 다른 후보와 이야기를 이어 가기로 했습니다.':'단장 공모가 끝나 서류 심사를 마치지 못했습니다.',{kind:'경력'}); } } }
function gmVacDaily(){ for(const t of G.teams){ if(!t.gmVac)continue; if(!gmVacLive(t)){ delete t.gmVac; continue; } const V=t.gmVac;
    if(G.day<V.until||(G.jobs||[]).some(j=>!j.done&&j.tid===t.id)||gmApps().some(a=>a.vac===V.id&&!a.done))continue; gmVacEnd(t); } }
function gmJobsDaily(){ if(G.gmApps)gmAppsDaily(); if(G.teams.some(t=>t.gmVac))gmVacDaily(); }
/* ===== interview ===== */
function jobIvNeed(j){ return !!(j&&j.ivReq&&!j.ivOk&&!j.done); }
function gmIvQs(j){ return ['dir','bud',(rngHash('gmIvQ',j.id)>>>0)%2&&G.mgr&&G.mgr[j.tid]?'mgr':'kid']; }
function gmLastRank(tid){ const o=G.last&&G.last.order; const i=o?o.findIndex(x=>x.tid===tid):-1; return i<0?null:i+1; } /* shown rank (league line) */
function gmIvRank(tid){ const r=gmLastRank(tid); if(r==null)return 5; try{ return lastEq(tid,r); }catch(e){ return r; } }
/* points per answer for this club's owner and situation (0-2) */
function gmIvPref(tid,k){ const t=team(tid), own=t.owner||'win', rk=gmIvRank(tid); let ct=rk<=4; try{ ct=!!teamNeeds(tid).contend; }catch(e){}
  const near=(L,w)=>{ const i=L.indexOf(w), P={}; L.forEach((x,n)=>P[x]=Math.max(0,2-Math.abs(n-i))); return P; };
  if(k==='dir')return near(['win','mid','build'],own==='win'?(ct?'win':'mid'):own==='profit'?(ct?'mid':'build'):(ct?'win':'mid'));
  if(k==='bud')return own==='win'?{spend:2,bal:1,save:0}:own==='profit'?{save:2,bal:1,spend:0}:{bal:2,spend:1,save:0};
  if(k==='mgr'){ const m=G.mgr&&G.mgr[tid]; return !m||m.interim||m.act||rk>=8?{change:2,watch:1,keep:0}:rk<=4?{keep:2,watch:1,change:0}:{watch:2,keep:1,change:1}; }
  return ct?{now:2,comp:1,play:0}:rk>=7?{play:2,comp:1,now:0}:{comp:2,play:1,now:1}; }
function gmIv(ref,ans){ const j=jobGet(ref,true); if(!j||j.done)return {err:'제의가 없습니다.'}; if(!jobIvNeed(j))return {err:'이미 면접을 봤습니다.'}; if(G.day>=j.exp)return {err:'제의 기한이 지났습니다.'};
  if(j.who!=null&&j.who!==legMeK())return {err:'전임 단장에게 온 제의입니다.'};
  if(gmJobForeign(j)){ jobClose(j,'전임 단장이 낸 지원서로 온 제의라 종료됐습니다.'); return {err:'전임 단장이 낸 지원서로 온 제의입니다.'}; }
  const Q=gmIvQs(j); if(!Array.isArray(ans)||ans.length!==Q.length||Q.some((k,i)=>!GMIVQ[k].o.some(o=>o[0]===ans[i])))return {err:'모든 질문에 답해 주세요.'};
  const t=team(j.tid), rep=G.rep??50; let s=0; Q.forEach((k,i)=>{ s+=gmIvPref(j.tid,k)[ans[i]]||0; });
  s+=(rep>=70?1:rep<35?-1:0)+(j.app?0:1)+((t.rel??50)>=65?1:(t.rel??50)<35?-1:0)+withRng(rngHash('gmIv',j.id,legMeK()),()=>ri(-1,1));
  const res=s>=5?'pass':s>=3?'low':'fail'; j.ivRes={s,ans:[...ans],d:G.day,res};
  if(res==='fail')jobAnswer(jobRef(j),false,true); /* same path as declining: an acting GM from an offer is replaced as before */
  const ids=new Set(); for(const m of G.mail||[])if(m.ctx?.jobId===j.id||m.id===j.mid){ m.acts=(m.acts||[]).filter(a=>a.a!=='jobYes'&&a.a!=='jobNo'&&a.a!=='jobMute'); m.read=true; m.imp=false; m.closed={label:'면접 완료',text:res==='fail'?'면접 결과 이번에는 함께하지 못하게 됐습니다.':'면접 결과 소식에서 답해 주세요.'}; ids.add(m.id); }
  G.stops=(G.stops||[]).filter(x=>!ids.has(x.id));
  if(res==='fail'){ mail(`${tfull(t)} 구단주실`,`${tfull(t)} 면접 결과`,'면접에 와 주셔서 감사합니다. 저희 구단과 생각이 달라 이번에는 함께하기 어렵겠습니다.',{kind:'경력'}); return {res,s}; }
  j.ivOk=1; if(res==='low'){ const s0=j.terms.sal, sal=Math.max(GMC_MIN,Math.round(s0*.92/10)*10); if(sal<s0)j.terms={...j.terms,sal,low:s0}; }
  const m=mail(`${tfull(t)} 구단주실`,`${tfull(t)} 면접 결과: 합격`,`면접에 와 주셔서 감사합니다. ${res==='low'?'몇 가지 생각이 달라 조건을 조금 낮췄지만':'처음 말씀드린 조건 그대로'} 단장직을 맡기고 싶습니다.\n제시 조건: 연봉 ${money(j.terms.sal)}, ${j.terms.yrs}년${j.terms.low?` (처음 ${money(j.terms.low)})`:''}\n답변 기한: ${dmd(j.exp-1)}\n${G.unemp?`수락하면 바로 ${tfull(t)}를 맡습니다.`:`수락하면 바로 ${tfull(t)}를 맡게 되고, 지금 구단과는 작별합니다.`}`,
    {imp:true,kind:'경력',acts:[{l:`수락: ${tfull(t)}(으)로 이동`,a:'jobYes',v:j.id},{l:'거절',a:'jobNo',v:j.id}]}); if(m&&m.id)j.mid=m.id;
  return {res,s}; }
/* ===== board data (read-only) ===== */
function gmJobBoard(){ const me=!G.unemp?G.user:null, rows=[];
  for(const t of G.teams){ if(t.id===me)continue; const j=(G.jobs||[]).find(x=>!x.done&&!x.hid&&x.tid===t.id), V=gmVacLive(t)?t.gmVac:null; if(!V&&!j)continue;
    const a=V?gmAppOf(V):null; const dk=j?'job':!a&&G.day<=gmApplyEnd(V)?'apply':'post'; /* QC 12-17: show the real application deadline, not the posting end */
    rows.push({tid:t.id,until:dk==='job'?j.exp-1:dk==='apply'?gmApplyEnd(V):V.until,dk,job:j||null,app:a,why:V?gmApplyWhy(t.id):'',lv:V&&!a&&!j?gmApplyScore(t.id).lv:'',own:GMOWN[t.owner||'win']||'',rk:gmLastRank(t.id)}); }
  rows.sort((x,y)=>x.until-y.until);
  const per=typeof period==='function'?period():'off', live=per==='season'||per==='post';
  let ord=null; try{ ord=live?standingsNow().map(x=>x.tid):G.last&&G.last.order?G.last.order.map(x=>x.tid):null; }catch(e){ ord=null; }
  const shaky=[]; if(ord){ const n=ord.length; ord.forEach((tid,i)=>{ const t=team(tid); if(!t||tid===me||t.gmVac||!t.gm||t.gm.interim||rows.some(r=>r.tid===tid))return; const ten=G.year-(t.gm.since??G.year);
      const h=(i>=n-2?2:i>=n-4?1:0)+((t.trust??55)<35?1:0)+(ten>=1&&i>=n-4?0:-1); if(h>=1)shaky.push({tid,name:t.gm.name,lv:h>=2?'꽤':'조금'}); }); }
  shaky.sort((a,b)=>(b.lv==='꽤')-(a.lv==='꽤'));
  const wire=(G.wire||[]).filter(w=>w.k==='단장'&&G.day-w.d<=60).slice(0,5);
  return {rows,shaky:shaky.slice(0,4),wire}; }
